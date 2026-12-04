package com.hou.intern.llm;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hou.intern.entity.Job;
import com.hou.intern.mapper.JobMapper;
import org.junit.jupiter.api.Test;
import com.hou.intern.common.BizException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class InterviewPrepServiceTest {
    private final JobMapper jobs = mock(JobMapper.class);
    private final LlmClient model = mock(LlmClient.class);
    private final InterviewPrepService service = new InterviewPrepService(jobs, model, new ObjectMapper());

    InterviewPrepServiceTest() {
        Job job = new Job();
        job.setTitle("数据分析实习生");
        job.setDescription("分析用户留存");
        when(jobs.selectById(1L)).thenReturn(job);
    }

    @Test
    void acceptsStructuredModelQuestions() {
        when(model.available()).thenReturn(true);
        when(model.modelName()).thenReturn("test-model");
        when(model.chat(anyString(), contains("分析用户留存"))).thenReturn("""
                [{"question":"如何定义留存？","hint":"明确分母和时间窗"},
                 {"question":"如何做分群？","hint":"选择分组维度"},
                 {"question":"如何排除干扰？","hint":"说明验证方法"}]
                """);
        var guide = service.prepare(1L);
        assertEquals("LLM", guide.source());
        assertEquals("test-model", guide.model());
        assertEquals("如何做分群？", guide.questions().get(1).question());
    }

    @Test
    void incompleteReplyUsesJobSpecificLocalPractice() {
        when(model.available()).thenReturn(true);
        when(model.chat(anyString(), anyString())).thenReturn("[{},{},{}]");
        var guide = service.prepare(1L);
        assertEquals("LOCAL", guide.source());
        assertEquals(3, guide.questions().size());
        assertTrue(guide.questions().get(1).question().contains("分析用户留存"));
    }

    private final List<InterviewPrepService.Answer> answers = List.of(
            new InterviewPrepService.Answer("如何定义留存？", "我会先明确时间窗"),
            new InterviewPrepService.Answer("如何分群？", "按注册渠道分组"),
            new InterviewPrepService.Answer("怎么验证？", "我会比较次日留存率"));

    @Test
    void reviewUsesJobRequirementsAndExactAnswerEvidence() {
        String reply = """
                {"summary":"先说明分母","feedback":[
                {"evidence":"明确时间窗","gap":"还需定义分母","nextStep":"列出分子和分母"},
                {"evidence":"按注册渠道","gap":"还需解释原因","nextStep":"说明渠道差异"},
                {"evidence":"次日留存率","gap":"还需说明基线","nextStep":"选一个对照组"}]}
                """;
        when(model.available()).thenReturn(true);
        when(model.chat(anyString(), argThat(s -> s.contains("分析用户留存") && s.contains("按注册渠道分组"))))
                .thenReturn(reply, reply.replace("明确时间窗", "编造的引用"));
        var review = service.review(1L, answers);
        assertEquals("LLM", review.source());
        assertEquals("次日留存率", review.feedback().get(2).evidence());
        var fallback = service.review(1L, answers);
        assertEquals("LOCAL", fallback.source());
        assertEquals(answers.get(0).answer(), fallback.feedback().get(0).evidence());
    }

    @Test
    void opensWithSavedExperienceThenFallsBackToSkillOrRole() {
        var resume = new com.hou.intern.vo.ProfileVO();
        var skill = new com.hou.intern.entity.Tag();
        skill.setName("SQL");
        resume.setSkills(List.of(skill));
        var exp = new com.hou.intern.entity.ResumeExp();
        exp.setDescription("按渠道分析七日留存");
        resume.setExps(List.of(exp));
        var turn = service.nextTurn(1L, List.of(), resume);
        assertEquals("简历提问", turn.stage());
        assertTrue(turn.question().contains("按渠道分析七日留存"));
        resume.setExps(List.of());
        assertTrue(service.nextTurn(1L, List.of(), resume).question().contains("SQL"));
        resume.setSkills(List.of());
        assertEquals("开场", service.nextTurn(1L, List.of(), resume).stage());
    }

    @Test
    void rejectsIncompleteInterview() {
        assertThrows(BizException.class, () -> service.review(1L, answers.subList(0, 2)));
        assertThrows(BizException.class, () -> service.review(1L, List.of(answers.get(0), answers.get(1),
                new InterviewPrepService.Answer("最后一题", " "))));
        verifyNoInteractions(model);
    }

    @Test
    void completesTenRoundsWithContextualProbesAndGroundedReview() {
        var history = new java.util.ArrayList<InterviewPrepService.Answer>();
        var statements = List.of("我做过留存分析", "我想了解分析方法", "我们一起做了渠道分析",
                "我设计了对照，留存提高了12%", "按注册渠道对照", "会先做用户访谈",
                "对照行为记录", "我会查采集日志", "先查活跃用户", "日常主要做什么？");
        for (String statement : statements) {
            var turn = service.nextTurn(1L, history, null);
            assertEquals(10, turn.total());
            switch (history.size()) {
                case 1 -> assertTrue(turn.question().contains("次日留存"));
                case 2 -> assertTrue(turn.question().contains("看板"));
                case 3 -> assertTrue(turn.question().contains("渠道分析"));
                case 4 -> assertTrue(turn.question().contains("12%"));
                case 5 -> assertTrue(turn.question().contains("边界条件"));
                case 6 -> assertTrue(turn.question().contains("访谈"));
                case 8 -> assertTrue(turn.question().contains("半天"));
            }
            history.add(new InterviewPrepService.Answer(turn.question(), statement));
        }
        var report = service.review(1L, history);
        assertEquals(10, report.feedback().size());
        assertTrue(report.closing().contains("分析用户留存"));
        assertThrows(BizException.class, () -> service.nextTurn(1L, history, null));
    }

    @Test
    void passesHistoryToModelAndReplacesRepeatedQuestion() {
        when(model.available()).thenReturn(true);
        String followup = "为什么优先比较这个渠道？";
        when(model.chat(anyString(), contains("我会先明确时间窗"))).thenReturn(followup, answers.get(0).question());
        assertEquals(followup, service.nextTurn(1L, answers, null).question());
        assertEquals("LOCAL", service.nextTurn(1L, answers, null).source());
    }
}
