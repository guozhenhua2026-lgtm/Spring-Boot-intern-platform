package com.hou.intern.controller;

import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.entity.ChatMessage;
import com.hou.intern.entity.ChatSession;
import com.hou.intern.llm.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    public record ChatRequest(Long sessionId, String content, String pageContext) {}

    /** 流式对话：meta / tool / delta / cards / done / error */
    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestBody ChatRequest request) {
        SseEmitter emitter = new SseEmitter(120_000L);
        chatService.stream(UserContext.userId(), request.sessionId(), request.content(),
                request.pageContext(), emitter);
        return emitter;
    }

    @GetMapping("/sessions")
    public Result<List<ChatSession>> sessions() {
        return Result.ok(chatService.sessions(UserContext.userId()));
    }

    @GetMapping("/sessions/{id}/messages")
    public Result<List<ChatMessage>> messages(@PathVariable Long id) {
        return Result.ok(chatService.messages(UserContext.userId(), id));
    }

    @DeleteMapping("/sessions/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        chatService.delete(UserContext.userId(), id);
        return Result.ok();
    }
}
