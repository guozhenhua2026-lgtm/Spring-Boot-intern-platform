package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.Notice;
import com.hou.intern.entity.Subscription;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.NoticeMapper;
import com.hou.intern.mapper.SubscriptionMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 订阅提醒任务。
 * 每天早九点跑一次，把昨天以来命中订阅条件的新岗位汇总成一条站内信。
 * 也可以由管理端手动触发，方便答辩演示。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SubscribeTask {

    private final SubscriptionMapper subscriptionMapper;
    private final JobMapper jobMapper;
    private final NoticeMapper noticeMapper;

    @Scheduled(cron = "0 0 9 * * ?")
    public void daily() {
        int count = run();
        log.info("订阅提醒任务执行完成，生成 {} 条通知", count);
    }

    public int run() {
        List<Subscription> subscriptions = subscriptionMapper.selectList(
                new LambdaQueryWrapper<Subscription>().eq(Subscription::getEnabled, 1));
        int created = 0;
        LocalDateTime since = LocalDateTime.now().minusDays(1);

        for (Subscription sub : subscriptions) {
            LambdaQueryWrapper<Job> wrapper = new LambdaQueryWrapper<Job>()
                    .eq(Job::getStatus, 1)
                    .ge(Job::getPublishTime, since);

            if (StringUtils.hasText(sub.getKeyword())) {
                wrapper.and(w -> w.like(Job::getTitle, sub.getKeyword())
                        .or().like(Job::getDescription, sub.getKeyword()));
            }
            if (StringUtils.hasText(sub.getCity())) {
                wrapper.eq(Job::getCity, sub.getCity());
            }
            if (sub.getSalaryMin() != null) {
                wrapper.ge(Job::getSalaryMax, sub.getSalaryMin());
            }

            List<Job> hits = jobMapper.selectList(wrapper);
            if (hits.isEmpty()) {
                continue;
            }

            Notice notice = new Notice();
            notice.setUserId(sub.getUserId());
            notice.setType("SUBSCRIBE");
            notice.setTitle("为你找到 " + hits.size() + " 个新岗位");
            notice.setContent(hits.stream().limit(3)
                    .map(j -> j.getTitle() + " · " + j.getCompanyName())
                    .reduce((a, b) -> a + "；" + b).orElse(""));
            notice.setIsRead(0);
            noticeMapper.insert(notice);
            created++;
        }
        return created;
    }
}
