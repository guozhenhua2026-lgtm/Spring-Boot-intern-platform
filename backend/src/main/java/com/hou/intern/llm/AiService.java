package com.hou.intern.llm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hou.intern.algorithm.TagExtractor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 大模型增强能力。
 * <p>
 * 目前只有一个用法：标签抽取 —— 模型比词典更懂同义表达，但词典更快更稳，所以做成可回退。
 * <p>
 * 岗位点评已迁移到 AI 对话（{@code /api/chat/stream}），详情页不再单独生成。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private final LlmClient llmClient;
    private final TagExtractor tagExtractor;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public Map<String, Object> extractTags(String text) {
        Map<String, Object> result = new LinkedHashMap<>();
        if (llmClient.available() && text != null && !text.isBlank()) {
            String system = "你是招聘信息解析助手。从岗位描述中提取技能关键词，"
                    + "只输出 JSON 数组，例如 [\"Java\",\"Spring Boot\"]，不要任何解释。";
            String resp = llmClient.chat(system, text);
            List<String> tags = parseArray(resp);
            if (!tags.isEmpty()) {
                result.put("source", "LLM");
                result.put("model", llmClient.modelName());
                result.put("tags", tags);
                return result;
            }
        }
        Map<Long, Integer> local = tagExtractor.extract("", text, "");
        Map<Long, String> names = tagExtractor.tagNames();
        List<String> tags = local.entrySet().stream()
                .sorted((a, b) -> b.getValue() - a.getValue())
                .map(e -> names.getOrDefault(e.getKey(), "标签" + e.getKey()))
                .limit(8)
                .toList();
        result.put("source", "LOCAL");
        result.put("model", "词典规则");
        result.put("tags", tags);
        return result;
    }

    private List<String> parseArray(String resp) {
        if (resp == null) {
            return new ArrayList<>();
        }
        try {
            String json = resp.substring(resp.indexOf('['), resp.lastIndexOf(']') + 1);
            JsonNode node = objectMapper.readTree(json);
            List<String> list = new ArrayList<>();
            node.forEach(n -> list.add(n.asText()));
            return list;
        } catch (Exception e) {
            log.warn("解析模型返回失败: {}", e.getMessage());
            return new ArrayList<>();
        }
    }
}
