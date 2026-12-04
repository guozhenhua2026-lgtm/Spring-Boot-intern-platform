package com.hou.intern.llm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Consumer;
import java.util.stream.Stream;

/**
 * 对接 OpenAI 兼容格式的大模型接口（DeepSeek / 通义 / Kimi 均可）。
 * <p>
 * 两种用法：
 * 1. {@link #chat} 同步一次性返回，给标签抽取、推荐理由这类单句任务用。
 * 2. {@link #stream} 流式 + 工具调用，给对话用；增量文本通过回调吐出去。
 * <p>
 * 设计要点：所有调用失败都返回 null，由上层回退到本地规则，
 * 保证断网或欠费时系统仍然可用 —— 答辩现场不会因为没网而崩。
 */
@Slf4j
@Component
public class LlmClient {

    /** 模型要求调用的工具。arguments 是模型边生成边吐的 JSON 片段，已在 stream 里拼好 */
    public record ToolCall(String id, String name, String arguments) {}

    /** 流式一轮的结果：正文、要调用的工具、结束原因 */
    public record StreamResult(String content, List<ToolCall> toolCalls, String finishReason) {
        public boolean wantsTools() {
            return toolCalls != null && !toolCalls.isEmpty();
        }
    }

    @Value("${llm.enabled:false}")
    private boolean enabled;

    @Value("${llm.base-url:https://api.deepseek.com/v1}")
    private String baseUrl;

    @Value("${llm.api-key:}")
    private String apiKey;

    @Value("${llm.model:deepseek-chat}")
    private String model;

    @Value("${llm.timeout-seconds:20}")
    private int timeoutSeconds;

    @Value("${llm.stream-timeout-seconds:60}")
    private int streamTimeoutSeconds;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private RestTemplate restTemplate;
    private HttpClient httpClient;

    public boolean available() {
        return enabled && StringUtils.hasText(apiKey);
    }

    public String modelName() {
        return model;
    }

    /**
     * 同步单轮对话。
     *
     * @return 模型回复文本；未开启或调用失败返回 null
     */
    public String chat(String systemPrompt, String userPrompt) {
        if (!available()) {
            return null;
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            Map<String, Object> body = Map.of(
                    "model", model,
                    "temperature", 0.3,
                    "messages", List.of(
                            Map.of("role", "system", "content", systemPrompt),
                            Map.of("role", "user", "content", userPrompt)
                    )
            );

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            String resp = template().postForObject(baseUrl + "/chat/completions", entity, String.class);
            if (resp == null) {
                return null;
            }
            JsonNode root = objectMapper.readTree(resp);
            JsonNode content = root.path("choices").path(0).path("message").path("content");
            return content.isMissingNode() ? null : content.asText();
        } catch (Exception e) {
            log.warn("大模型调用失败，回退本地规则: {}", e.getMessage());
            return null;
        }
    }

    /**
     * 流式对话，支持工具调用。
     *
     * @param messages 完整消息数组（含 system / 历史 / 工具结果）
     * @param tools    工具声明，可为 null
     * @param onDelta  每收到一段正文就回调一次，用于 SSE 增量推送
     * @return 本轮结果；未开启或失败返回 null
     */
    public StreamResult stream(List<Map<String, Object>> messages, List<Map<String, Object>> tools,
                               Consumer<String> onDelta) {
        if (!available()) {
            return null;
        }
        // 这条链路是长连接流式返回，网络抖一下就是 Connection reset。
        // 一个字都还没吐给前端时重试一次，用户完全无感；已经吐过字就不能重试，否则同一句话会出现两遍。
        StringBuilder content = new StringBuilder();
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                return streamOnce(messages, tools, onDelta, content);
            } catch (Exception e) {
                boolean partial = content.length() > 0;
                log.warn("大模型流式调用异常（第 {} 次）: {}{}", attempt, e.getMessage(),
                        partial ? "，已输出的内容保留" : "");
                if (partial || attempt == 2) {
                    return null;
                }
                try {
                    Thread.sleep(400);
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                    return null;
                }
            }
        }
        return null;
    }

    private StreamResult streamOnce(List<Map<String, Object>> messages, List<Map<String, Object>> tools,
                                    Consumer<String> onDelta, StringBuilder content) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("stream", true);
        body.put("temperature", 0.4);
        body.put("messages", messages);
        if (tools != null && !tools.isEmpty()) {
            body.put("tools", tools);
            body.put("tool_choice", "auto");
        }

        HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/chat/completions"))
                .header("Content-Type", "application/json")
                .header("Accept", "text/event-stream")
                .header("Authorization", "Bearer " + apiKey)
                .timeout(Duration.ofSeconds(streamTimeoutSeconds))
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<Stream<String>> response = client().send(request, HttpResponse.BodyHandlers.ofLines());
        if (response.statusCode() != 200) {
            String detail = response.body().limit(5).reduce("", (a, b) -> a + b);
            log.warn("大模型流式调用失败 {}: {}", response.statusCode(), detail);
            return null;
        }

        Map<Integer, ToolCallAcc> calls = new TreeMap<>();
        String[] finish = {null};

        try (Stream<String> lines = response.body()) {
            for (String line : (Iterable<String>) lines::iterator) {
                if (line == null || !line.startsWith("data:")) {
                    continue;
                }
                String payload = line.substring(5).trim();
                if (payload.isEmpty()) {
                    continue;
                }
                if ("[DONE]".equals(payload)) {
                    break;
                }
                JsonNode chunk = objectMapper.readTree(payload);
                JsonNode choice = chunk.path("choices").path(0);
                if (choice.isMissingNode()) {
                    continue;
                }
                JsonNode delta = choice.path("delta");
                JsonNode textNode = delta.path("content");
                if (textNode.isTextual() && !textNode.asText().isEmpty()) {
                    content.append(textNode.asText());
                    if (onDelta != null) {
                        onDelta.accept(textNode.asText());
                    }
                }
                JsonNode toolCalls = delta.path("tool_calls");
                if (toolCalls.isArray()) {
                    for (JsonNode item : toolCalls) {
                        int index = item.path("index").asInt(0);
                        ToolCallAcc acc = calls.computeIfAbsent(index, k -> new ToolCallAcc());
                        if (item.hasNonNull("id")) {
                            acc.id = item.get("id").asText();
                        }
                        JsonNode fn = item.path("function");
                        if (fn.hasNonNull("name")) {
                            acc.name = fn.get("name").asText();
                        }
                        if (fn.hasNonNull("arguments")) {
                            acc.arguments.append(fn.get("arguments").asText());
                        }
                    }
                }
                if (choice.hasNonNull("finish_reason")) {
                    finish[0] = choice.get("finish_reason").asText();
                }
            }
        }

        List<ToolCall> result = new ArrayList<>();
        calls.forEach((k, acc) -> {
            if (StringUtils.hasText(acc.name)) {
                result.add(new ToolCall(acc.id, acc.name, acc.arguments.toString()));
            }
        });
        return new StreamResult(content.toString(), result, finish[0]);
    }

    private static final class ToolCallAcc {
        private String id;
        private String name;
        private final StringBuilder arguments = new StringBuilder();
    }

    private HttpClient client() {
        if (httpClient == null) {
            httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();
        }
        return httpClient;
    }

    private RestTemplate template() {
        if (restTemplate == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(timeoutSeconds * 1000);
            factory.setReadTimeout(timeoutSeconds * 1000);
            restTemplate = new RestTemplate(factory);
        }
        return restTemplate;
    }
}
