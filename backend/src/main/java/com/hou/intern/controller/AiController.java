package com.hou.intern.controller;

import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.service.ProfileService;
import com.hou.intern.llm.AiService;
import com.hou.intern.llm.InterviewPrepService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;
    private final InterviewPrepService interviews;
    private final ProfileService profiles;

    @PostMapping("/interview-turn")
    public Result<InterviewPrepService.Turn> interviewTurn(@RequestParam long jobId,
            @RequestParam(defaultValue = "false") boolean useResume,
            @RequestBody List<InterviewPrepService.Answer> history) {
        var resume = useResume && history != null && history.isEmpty() ? profiles.get(UserContext.userId()) : null;
        return Result.ok(interviews.nextTurn(jobId, history, resume));
    }

    @PostMapping("/interview-review")
    public Result<InterviewPrepService.Review> interviewReview(@RequestParam long jobId,
            @RequestBody List<InterviewPrepService.Answer> answers) {
        return Result.ok(interviews.review(jobId, answers));
    }

    @PostMapping("/interview-prep")
    public Result<InterviewPrepService.Guide> interviewPrep(@RequestParam long jobId) {
        return Result.ok(interviews.prepare(jobId));
    }

    /** 从一段岗位描述里抽技能标签 */
    @PostMapping("/tags")
    public Result<Map<String, Object>> tags(@RequestBody Map<String, String> body) {
        return Result.ok(aiService.extractTags(body.get("text")));
    }
}
