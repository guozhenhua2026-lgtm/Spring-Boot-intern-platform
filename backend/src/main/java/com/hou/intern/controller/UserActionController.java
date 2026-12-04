package com.hou.intern.controller;

import com.hou.intern.common.Result;
import com.hou.intern.common.UserContext;
import com.hou.intern.dto.ApplyDTO;
import com.hou.intern.entity.Notice;
import com.hou.intern.entity.Subscription;
import com.hou.intern.service.UserActionService;
import com.hou.intern.vo.ApplyVO;
import com.hou.intern.vo.JobCardVO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UserActionController {

    private final UserActionService userActionService;

    // ---------------- 收藏 ----------------

    @PostMapping("/favorites/{jobId}")
    public Result<Void> favorite(@PathVariable Long jobId) {
        userActionService.favorite(UserContext.userId(), jobId);
        return Result.ok();
    }

    @DeleteMapping("/favorites/{jobId}")
    public Result<Void> unfavorite(@PathVariable Long jobId) {
        userActionService.unfavorite(UserContext.userId(), jobId);
        return Result.ok();
    }

    @GetMapping("/favorites")
    public Result<List<JobCardVO>> favorites() {
        return Result.ok(userActionService.favorites(UserContext.userId()));
    }

    // ---------------- 投递记录 ----------------

    @PostMapping("/applies/{jobId}")
    public Result<Long> apply(@PathVariable Long jobId,
                              @RequestBody(required = false) ApplyDTO dto) {
        return Result.ok(userActionService.apply(UserContext.userId(), jobId, dto));
    }

    @GetMapping("/applies")
    public Result<List<ApplyVO>> applies() {
        return Result.ok(userActionService.applies(UserContext.userId()));
    }

    @PutMapping("/applies/{id}")
    public Result<Void> updateApply(@PathVariable Long id,
                                    @RequestParam String status,
                                    @RequestParam(required = false) String remark) {
        userActionService.updateApplyStatus(UserContext.userId(), id, status, remark);
        return Result.ok();
    }

    @DeleteMapping("/applies/{id}")
    public Result<Void> deleteApply(@PathVariable Long id) {
        userActionService.deleteApply(UserContext.userId(), id);
        return Result.ok();
    }

    @GetMapping("/applies/funnel")
    public Result<Map<String, Long>> funnel() {
        return Result.ok(userActionService.applyFunnel(UserContext.userId()));
    }

    // ---------------- 订阅 ----------------

    @GetMapping("/subscriptions")
    public Result<List<Subscription>> subscriptions() {
        return Result.ok(userActionService.subscriptions(UserContext.userId()));
    }

    @PostMapping("/subscriptions")
    public Result<Void> saveSubscription(@RequestBody Subscription subscription) {
        userActionService.saveSubscription(UserContext.userId(), subscription);
        return Result.ok();
    }

    @DeleteMapping("/subscriptions/{id}")
    public Result<Void> deleteSubscription(@PathVariable Long id) {
        userActionService.deleteSubscription(UserContext.userId(), id);
        return Result.ok();
    }

    // ---------------- 通知 ----------------

    @GetMapping("/notices")
    public Result<List<Notice>> notices() {
        return Result.ok(userActionService.notices(UserContext.userId()));
    }

    @GetMapping("/notices/unread")
    public Result<Long> unread() {
        return Result.ok(userActionService.unreadCount(UserContext.userId()));
    }

    @PutMapping("/notices/read-all")
    public Result<Void> readAll() {
        userActionService.readAll(UserContext.userId());
        return Result.ok();
    }
}
