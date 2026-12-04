package com.hou.intern.controller;

import com.hou.intern.algorithm.MatchWeights;
import com.hou.intern.common.PageResult;
import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.entity.Tag;
import com.hou.intern.service.JobService;
import com.hou.intern.service.StatsService;
import com.hou.intern.vo.JobCardVO;
import com.hou.intern.vo.JobDetailVO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobService jobService;
    private final StatsService statsService;
    private final com.hou.intern.service.JobHealthService sync;

    @GetMapping("/sync-sources")
    public Result<List<Map<String,Object>>> syncSources() { return Result.ok(sync.sources()); }

    @GetMapping
    public Result<PageResult<JobCardVO>> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long tagId,
            @RequestParam(required = false) Integer daysPerWeek,
            @RequestParam(required = false) Integer salaryMin,
            @RequestParam(required = false) Boolean onlyWithSalary,
            @RequestParam(required = false) Integer freshDays,
            @RequestParam(defaultValue = "latest") String sort,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "9") long size) {
        return Result.ok(jobService.search(keyword, city, category, tagId, sort, daysPerWeek, salaryMin,
                onlyWithSalary, freshDays, page, size, UserContext.userId()));
    }

    @GetMapping("/{id}")
    public Result<JobDetailVO> detail(@PathVariable Long id) {
        return Result.ok(jobService.detail(id, UserContext.userId()));
    }

    /**
     * 个性化推荐。权重可由前端滑块传参，用于演示不同权重下的排序差异。
     */
    @GetMapping("/recommend")
    public Result<List<JobCardVO>> recommend(
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) Double wSkill,
            @RequestParam(required = false) Double wCity,
            @RequestParam(required = false) Double wSalary,
            @RequestParam(required = false) Double wDays,
            @RequestParam(required = false) Double wFresh,
            @RequestParam(required = false) Double wHeat) {

        MatchWeights weights = MatchWeights.defaults();
        if (wSkill != null) weights.skill = wSkill;
        if (wCity != null) weights.city = wCity;
        if (wSalary != null) weights.salary = wSalary;
        if (wDays != null) weights.days = wDays;
        if (wFresh != null) weights.freshness = wFresh;
        if (wHeat != null) weights.popularity = wHeat;

        return Result.ok(jobService.recommend(limit, weights, UserContext.userId()));
    }

    @GetMapping("/filters")
    public Result<Map<String, Object>> filters() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("cities", jobService.cities());
        data.put("officialTitles", jobService.officialTitles());
        data.put("categories", jobService.categories());
        List<Tag> tags = jobService.hotTags();
        data.put("tags", tags);
        data.put("allTags", jobService.allSkillTags());
        return Result.ok(data);
    }

    @GetMapping("/overview")
    public Result<Map<String, Object>> overview() {
        return Result.ok(statsService.overview());
    }
}
