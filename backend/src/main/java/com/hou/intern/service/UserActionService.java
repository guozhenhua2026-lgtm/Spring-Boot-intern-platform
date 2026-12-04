package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.common.BizException;
import com.hou.intern.dto.ApplyDTO;
import com.hou.intern.entity.ApplyRecord;
import com.hou.intern.entity.Favorite;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.Notice;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.entity.Subscription;
import com.hou.intern.entity.Tag;
import com.hou.intern.mapper.ApplyRecordMapper;
import com.hou.intern.mapper.FavoriteMapper;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.NoticeMapper;
import com.hou.intern.mapper.SubscriptionMapper;
import com.hou.intern.vo.ApplyVO;
import com.hou.intern.vo.JobCardVO;
import com.hou.intern.vo.ProfileVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class UserActionService {

    private final FavoriteMapper favoriteMapper;
    private final ApplyRecordMapper applyRecordMapper;
    private final JobMapper jobMapper;
    private final SubscriptionMapper subscriptionMapper;
    private final NoticeMapper noticeMapper;
    private final JobService jobService;
    private final ProfileService profileService;

    // ---------------- 收藏 ----------------

    public void favorite(Long userId, Long jobId) {
        Long exists = favoriteMapper.selectCount(new LambdaQueryWrapper<Favorite>()
                .eq(Favorite::getUserId, userId).eq(Favorite::getJobId, jobId));
        if (exists != null && exists > 0) {
            return;
        }
        Favorite favorite = new Favorite();
        favorite.setUserId(userId);
        favorite.setJobId(jobId);
        favoriteMapper.insert(favorite);
    }

    public void unfavorite(Long userId, Long jobId) {
        favoriteMapper.delete(new LambdaQueryWrapper<Favorite>()
                .eq(Favorite::getUserId, userId).eq(Favorite::getJobId, jobId));
    }

    public List<JobCardVO> favorites(Long userId) {
        List<Long> jobIds = favoriteMapper.selectList(new LambdaQueryWrapper<Favorite>()
                        .eq(Favorite::getUserId, userId)
                        .orderByDesc(Favorite::getCreateTime))
                .stream().map(Favorite::getJobId).toList();
        return jobService.cardsByIds(jobIds, userId);
    }

    // ---------------- 投递记录 ----------------

    /**
     * 投递岗位。平台没有企业端，这里做的是「提交一份带简历摘要和自荐语的求职申请」，
     * 生成一条可追踪的投递记录，同时发一条站内通知。
     */
    @Transactional
    public Long apply(Long userId, Long jobId, ApplyDTO dto) {
        Job job = jobMapper.selectById(jobId);
        if (job == null) {
            throw new BizException(404, "岗位不存在");
        }
        if (job.getStatus() != null && job.getStatus() == 0) {
            throw new BizException(400, "这个岗位已经从源站撤下了，投递通道已关闭");
        }
        Long exists = applyRecordMapper.selectCount(new LambdaQueryWrapper<ApplyRecord>()
                .eq(ApplyRecord::getUserId, userId).eq(ApplyRecord::getJobId, jobId));
        if (exists != null && exists > 0) {
            throw new BizException(400, "这个岗位你已经投过了");
        }
        ApplyRecord record = new ApplyRecord();
        record.setUserId(userId);
        record.setJobId(jobId);
        record.setStatus("SUBMITTED");
        record.setApplyTime(LocalDateTime.now());
        if (dto != null) {
            record.setCoverLetter(truncate(dto.getCoverLetter(), 600));
            record.setContact(truncate(dto.getContact(), 120));
        }
        record.setResumeSnapshot(buildResumeSnapshot(userId));
        applyRecordMapper.insert(record);

        Notice notice = new Notice();
        notice.setUserId(userId);
        notice.setTitle("申请已记录：" + job.getTitle());
        notice.setContent(job.getCompanyName() + " · " + job.getCity()
                + "。这条申请只存在你的投递清单里，平台不代企业收简历，"
                + "记得去企业页面正式投一份，进展才会更新");
        notice.setType("APPLY");
        notice.setIsRead(0);
        notice.setCreateTime(LocalDateTime.now());
        noticeMapper.insert(notice);
        return record.getId();
    }

    /** 把简历压成一行摘要存进投递记录，岗位下架后也能看出当时投的是什么条件 */
    private String buildResumeSnapshot(Long userId) {
        ProfileVO pv = profileService.get(userId);
        StudentProfile p = pv.getProfile();
        List<String> parts = new ArrayList<>();
        if (isNotBlank(p.getRealName())) {
            parts.add(p.getRealName());
        }
        String edu = Stream.of(p.getSchool(), p.getMajor(), p.getDegree())
                .filter(this::isNotBlank)
                .collect(Collectors.joining(" · "));
        if (!edu.isBlank()) {
            parts.add(edu);
        }
        if (pv.getSkills() != null && !pv.getSkills().isEmpty()) {
            parts.add("技能：" + pv.getSkills().stream().limit(6)
                    .map(Tag::getName).collect(Collectors.joining("、")));
        }
        if (isNotBlank(p.getExpectPosition())) {
            parts.add("期望：" + p.getExpectPosition());
        }
        String snapshot = String.join(" | ", parts);
        return snapshot.isBlank() ? null : truncate(snapshot, 500);
    }

    private boolean isNotBlank(String s) {
        return s != null && !s.isBlank();
    }

    private String truncate(String s, int max) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        if (t.isEmpty()) {
            return null;
        }
        return t.length() > max ? t.substring(0, max) : t;
    }

    public void updateApplyStatus(Long userId, Long id, String status, String remark) {
        ApplyRecord record = applyRecordMapper.selectById(id);
        if (record == null || !record.getUserId().equals(userId)) {
            throw new BizException(404, "投递记录不存在");
        }
        record.setStatus(status);
        record.setRemark(remark);
        applyRecordMapper.updateById(record);
    }

    public void deleteApply(Long userId, Long id) {
        applyRecordMapper.delete(new LambdaQueryWrapper<ApplyRecord>()
                .eq(ApplyRecord::getUserId, userId).eq(ApplyRecord::getId, id));
    }

    public List<ApplyVO> applies(Long userId) {
        List<ApplyRecord> records = applyRecordMapper.selectList(new LambdaQueryWrapper<ApplyRecord>()
                .eq(ApplyRecord::getUserId, userId)
                .orderByDesc(ApplyRecord::getApplyTime));
        if (records.isEmpty()) {
            return new ArrayList<>();
        }
        List<Long> jobIds = records.stream().map(ApplyRecord::getJobId).toList();
        Map<Long, JobCardVO> jobMap = jobService.cardsByIds(jobIds, userId).stream()
                .collect(Collectors.toMap(JobCardVO::getId, Function.identity(), (a, b) -> a));

        List<ApplyVO> list = new ArrayList<>();
        for (ApplyRecord r : records) {
            ApplyVO vo = new ApplyVO();
            vo.setId(r.getId());
            vo.setStatus(r.getStatus());
            vo.setApplyTime(r.getApplyTime());
            vo.setRemark(r.getRemark());
            vo.setCoverLetter(r.getCoverLetter());
            vo.setContact(r.getContact());
            vo.setResumeSnapshot(r.getResumeSnapshot());
            vo.setJob(jobMap.get(r.getJobId()));
            list.add(vo);
        }
        return list;
    }

    /** 投递漏斗统计，给个人看板用 */
    public Map<String, Long> applyFunnel(Long userId) {
        List<ApplyRecord> records = applyRecordMapper.selectList(new LambdaQueryWrapper<ApplyRecord>()
                .eq(ApplyRecord::getUserId, userId));
        Map<String, Long> funnel = new LinkedHashMap<>();
        funnel.put("SUBMITTED", 0L);
        funnel.put("VIEWED", 0L);
        funnel.put("INTERVIEW", 0L);
        funnel.put("OFFER", 0L);
        funnel.put("REJECTED", 0L);
        for (ApplyRecord r : records) {
            funnel.merge(r.getStatus(), 1L, Long::sum);
        }
        return funnel;
    }

    // ---------------- 订阅 ----------------

    public List<Subscription> subscriptions(Long userId) {
        return subscriptionMapper.selectList(new LambdaQueryWrapper<Subscription>()
                .eq(Subscription::getUserId, userId)
                .orderByDesc(Subscription::getCreateTime));
    }

    public void saveSubscription(Long userId, Subscription subscription) {
        subscription.setUserId(userId);
        if (subscription.getId() == null) {
            subscription.setEnabled(1);
            subscriptionMapper.insert(subscription);
        } else {
            subscriptionMapper.updateById(subscription);
        }
    }

    public void deleteSubscription(Long userId, Long id) {
        subscriptionMapper.delete(new LambdaQueryWrapper<Subscription>()
                .eq(Subscription::getUserId, userId).eq(Subscription::getId, id));
    }

    // ---------------- 通知 ----------------

    public List<Notice> notices(Long userId) {
        return noticeMapper.selectList(new LambdaQueryWrapper<Notice>()
                .eq(Notice::getUserId, userId)
                .orderByDesc(Notice::getCreateTime)
                .last("limit 50"));
    }

    public long unreadCount(Long userId) {
        Long count = noticeMapper.selectCount(new LambdaQueryWrapper<Notice>()
                .eq(Notice::getUserId, userId).eq(Notice::getIsRead, 0));
        return count == null ? 0 : count;
    }

    @Transactional
    public void readAll(Long userId) {
        Notice notice = new Notice();
        notice.setIsRead(1);
        noticeMapper.update(notice, new LambdaQueryWrapper<Notice>()
                .eq(Notice::getUserId, userId).eq(Notice::getIsRead, 0));
    }
}
