package com.hou.intern.controller;

import com.hou.intern.common.PageResult;
import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.service.CrawlerService;
import com.hou.intern.service.DedupService;
import com.hou.intern.service.JobHealthService;
import com.hou.intern.service.JobService;
import com.hou.intern.service.StatsService;
import com.hou.intern.service.SubscribeTask;
import com.hou.intern.vo.JobCardVO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final StatsService statsService;
    private final DedupService dedupService;
    private final CrawlerService crawlerService;
    private final JobService jobService;
    private final SubscribeTask subscribeTask;
    private final JobHealthService jobHealthService;

    @GetMapping("/stats")
    public Result<Map<String, Object>> stats() {
        UserContext.requireAdmin();
        Map<String, Object> data = new LinkedHashMap<>(statsService.overview());
        data.put("crawlerEnabled", crawlerService.isEnabled());
        return Result.ok(data);
    }

    @PostMapping("/dedup")
    public Result<DedupService.DedupResult> dedup(@RequestParam(defaultValue = "0.78") double threshold) {
        UserContext.requireAdmin();
        return Result.ok(dedupService.run(threshold));
    }

    @PostMapping("/reextract")
    public Result<Integer> reextract() {
        UserContext.requireAdmin();
        return Result.ok(crawlerService.extractAllTags());
    }

    @PostMapping("/import")
    public Result<Map<String, Object>> importCsv(@RequestPart("file") MultipartFile file) {
        UserContext.requireAdmin();
        return Result.ok(crawlerService.importCsv(file));
    }

    @PostMapping("/crawl")
    public Result<Map<String, Object>> crawl(@RequestParam String url,
                                             @RequestParam String itemSelector,
                                             @RequestParam String titleSelector,
                                             @RequestParam String companySelector,
                                             @RequestParam(required = false) String citySelector) {
        UserContext.requireAdmin();
        return Result.ok(crawlerService.crawl(url, itemSelector, titleSelector, companySelector, citySelector));
    }

    @GetMapping("/jobs")
    public Result<PageResult<JobCardVO>> jobs(@RequestParam(defaultValue = "1") long page,
                                              @RequestParam(defaultValue = "10") long size,
                                              @RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) Integer status) {
        UserContext.requireAdmin();
        return Result.ok(jobService.adminPage(page, size, keyword, status));
    }

    @PostMapping("/subscribe/run")
    public Result<Integer> runSubscribe() {
        UserContext.requireAdmin();
        return Result.ok(subscribeTask.run());
    }

    /** 立即回源巡检一遍，后台跑，接口马上返回当前状态 */
    @PostMapping("/sync")
    public Result<Map<String, Object>> sync() {
        UserContext.requireAdmin();
        return Result.ok(jobHealthService.checkAsync());
    }

    @GetMapping("/sync/status")
    public Result<Map<String, Object>> syncStatus() {
        UserContext.requireAdmin();
        return Result.ok(jobHealthService.status());
    }
}
