package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.hou.intern.algorithm.MatchScorer;
import com.hou.intern.algorithm.MatchWeights;
import com.hou.intern.algorithm.ScoreDetail;
import com.hou.intern.algorithm.TagExtractor;
import com.hou.intern.common.BizException;
import com.hou.intern.common.PageResult;
import com.hou.intern.entity.ApplyRecord;
import com.hou.intern.entity.Favorite;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.JobSource;
import com.hou.intern.entity.JobTag;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.entity.Tag;
import com.hou.intern.entity.UserSkill;
import com.hou.intern.mapper.ApplyRecordMapper;
import com.hou.intern.mapper.FavoriteMapper;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.JobSourceMapper;
import com.hou.intern.mapper.JobTagMapper;
import com.hou.intern.mapper.StudentProfileMapper;
import com.hou.intern.mapper.TagMapper;
import com.hou.intern.mapper.UserSkillMapper;
import com.hou.intern.vo.JobCardVO;
import com.hou.intern.vo.JobDetailVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class JobService {

    private final JobMapper jobMapper;
    private final JobTagMapper jobTagMapper;
    private final TagMapper tagMapper;
    private final JobSourceMapper jobSourceMapper;
    private final FavoriteMapper favoriteMapper;
    private final ApplyRecordMapper applyRecordMapper;
    private final StudentProfileMapper studentProfileMapper;
    private final UserSkillMapper userSkillMapper;
    private final TagExtractor tagExtractor;
    private final MatchScorer matchScorer;
    private final CompanySiteService companySiteService;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    // ---------------------------------------------------------------
    // 岗位检索
    // ---------------------------------------------------------------
    public PageResult<JobCardVO> search(String keyword, String city, String category,
                                        Long tagId, String sort, Integer daysPerWeek,
                                        Integer salaryMin, Boolean onlyWithSalary,
                                        Integer freshDays,
                                        long pageNum, long pageSize, Long userId) {

        LambdaQueryWrapper<Job> wrapper = new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1);

        if (StringUtils.hasText(keyword)) {
            wrapper.and(w -> w.like(Job::getTitle, keyword)
                    .or().like(Job::getCompanyName, keyword)
                    .or().like(Job::getDescription, keyword));
        }
        if (StringUtils.hasText(city)) {
            wrapper.eq(Job::getCity, city);
        }
        if (StringUtils.hasText(category)) {
            wrapper.eq(Job::getCategory, category);
        }
        if (daysPerWeek != null && daysPerWeek > 0) {
            wrapper.le(Job::getDaysPerWeek, daysPerWeek);
        }
        // 日薪筛选：看岗位能给到的上限，学生填 200 就只出日薪上限 >= 200 的岗位。
        // 没有公开薪资的岗位（企业官网普遍不写）不参与这个筛选，避免被一刀切掉。
        if (salaryMin != null && salaryMin > 0) {
            wrapper.ge(Job::getSalaryMax, salaryMin);
        }
        // 只看有明确薪资的岗位。企业官网那批岗位确实不公示薪资，
        // 想知道能拿多少钱的学生可以直接把“面议”的都过滤掉。
        if (Boolean.TRUE.equals(onlyWithSalary)) {
            wrapper.isNotNull(Job::getSalaryMax);
        }
        // 只看近期更新的岗位。聚合站最容易堆的就是几个月前的老岗位，
        // 默认给一个时间窗，学生看到的基本都是还能投的。
        if (freshDays != null && freshDays > 0) {
            wrapper.ge(Job::getPublishTime, LocalDateTime.now().minusDays(freshDays));
        }
        if (tagId != null) {
            List<Long> jobIds = jobTagMapper.selectList(
                            new LambdaQueryWrapper<JobTag>().eq(JobTag::getTagId, tagId))
                    .stream().map(JobTag::getJobId).toList();
            if (jobIds.isEmpty()) {
                return PageResult.of(0, Collections.emptyList());
            }
            wrapper.in(Job::getId, jobIds);
        }

        switch (sort == null ? "latest" : sort) {
            case "hot" -> wrapper.orderByDesc(Job::getViewCount);
            case "salary" -> wrapper.orderByDesc(Job::getSalaryMax).orderByDesc(Job::getPublishTime);
            default -> wrapper.orderByDesc(Job::getPublishTime);
        }

        Page<Job> page = jobMapper.selectPage(new Page<>(pageNum, pageSize), wrapper);
        List<JobCardVO> list = toCards(page.getRecords(), userId);
        return PageResult.of(page.getTotal(), list);
    }

    // ---------------------------------------------------------------
    // 岗位详情
    // ---------------------------------------------------------------
    public JobDetailVO detail(Long id, Long userId) {
        Job job = jobMapper.selectById(id);
        if (job == null) {
            throw new BizException(404, "岗位不存在或已下架");
        }
        job.setViewCount((job.getViewCount() == null ? 0 : job.getViewCount()) + 1);
        jobMapper.updateById(job);

        JobDetailVO vo = new JobDetailVO();
        copyBase(job, vo, userId);

        // 详情页也要带上“我是否收藏/投递过”，否则按钮状态和列表页对不上
        if (userId != null) {
            vo.setFavorited(favoriteMapper.selectCount(new LambdaQueryWrapper<Favorite>()
                    .eq(Favorite::getUserId, userId).eq(Favorite::getJobId, id)) > 0);
            vo.setApplied(applyRecordMapper.selectCount(new LambdaQueryWrapper<ApplyRecord>()
                    .eq(ApplyRecord::getUserId, userId).eq(ApplyRecord::getJobId, id)) > 0);
        }

        vo.setDescription(job.getDescription());
        vo.setRequirement(job.getRequirement());
        vo.setExpRequire(job.getExpRequire());
        vo.setSourceUrl(job.getSourceUrl());
        vo.setOfflineReason(job.getOfflineReason());
        if (job.getSourceId() != null) {
            JobSource source = jobSourceMapper.selectById(job.getSourceId());
            vo.setSourceName(source == null ? "未知来源" : source.getName());
        }

        Map<Long, String> names = tagNameMap();
        List<JobDetailVO.TagWeightVO> tagWeights = jobTagMapper.selectList(
                        new LambdaQueryWrapper<JobTag>().eq(JobTag::getJobId, id)).stream()
                .map(t -> new JobDetailVO.TagWeightVO(t.getTagId(),
                        names.getOrDefault(t.getTagId(), "标签" + t.getTagId()), t.getWeight()))
                .sorted(Comparator.comparing(JobDetailVO.TagWeightVO::getWeight).reversed())
                .toList();
        vo.setTagWeights(tagWeights);
        vo.setTags(tagWeights.stream().map(JobDetailVO.TagWeightVO::getName).toList());

        // 详情页也带上匹配分，方便学生判断值不值得投
        StudentProfile profile = studentProfileMapper.selectOne(
                new LambdaQueryWrapper<StudentProfile>().eq(StudentProfile::getUserId, userId));
        Set<Long> skills = userSkillIds(userId);
        Map<Long, Integer> jobTags = jobTagMapper.selectList(
                        new LambdaQueryWrapper<JobTag>().eq(JobTag::getJobId, id)).stream()
                .collect(Collectors.toMap(JobTag::getTagId, JobTag::getWeight, (a, b) -> a));
        ScoreDetail detail = matchScorer.score(job, jobTags, names, skills, profile, MatchWeights.defaults());
        vo.setScore(detail.getTotal());
        vo.setParts(detail.getParts());
        vo.setFullMarks(detail.getFullMarks());
        vo.setReasons(detail.getReasons());
        return vo;
    }

    // ---------------------------------------------------------------
    // 个性化推荐
    // ---------------------------------------------------------------
    public List<JobCardVO> recommend(int limit, MatchWeights weights, Long userId) {
        StudentProfile profile = studentProfileMapper.selectOne(
                new LambdaQueryWrapper<StudentProfile>().eq(StudentProfile::getUserId, userId));
        Set<Long> skills = userSkillIds(userId);
        Map<Long, String> names = tagNameMap();

        List<Job> jobs = jobMapper.selectList(new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1));
        if (jobs.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, Map<Long, Integer>> tagsByJob = tagsOf(jobs.stream().map(Job::getId).toList());
        List<JobCardVO> cards = toCards(jobs, userId);
        Map<Long, Job> jobMap = jobs.stream().collect(Collectors.toMap(Job::getId, j -> j));

        for (JobCardVO card : cards) {
            Job job = jobMap.get(card.getId());
            ScoreDetail detail = matchScorer.score(job,
                    tagsByJob.getOrDefault(job.getId(), Collections.emptyMap()),
                    names, skills, profile, weights);
            card.setScore(detail.getTotal());
            card.setParts(detail.getParts());
            card.setFullMarks(detail.getFullMarks());
            card.setReasons(detail.getReasons());
        }

        return cards.stream()
                .sorted(Comparator.comparing(JobCardVO::getScore).reversed())
                .limit(limit)
                .toList();
    }

    /** 给已经查出来的少量岗位补匹配分，供对话等场景使用，避免全表打分 */
    public List<JobCardVO> scoreCards(List<JobCardVO> cards, Long userId) {
        if (cards == null || cards.isEmpty() || userId == null) {
            return cards;
        }
        StudentProfile profile = studentProfileMapper.selectOne(
                new LambdaQueryWrapper<StudentProfile>().eq(StudentProfile::getUserId, userId));
        Set<Long> skills = userSkillIds(userId);
        Map<Long, String> names = tagNameMap();
        List<Long> ids = cards.stream().map(JobCardVO::getId).toList();
        Map<Long, Map<Long, Integer>> tagsByJob = tagsOf(ids);
        Map<Long, Job> jobMap = jobMapper.selectBatchIds(ids).stream()
                .collect(Collectors.toMap(Job::getId, j -> j));

        for (JobCardVO card : cards) {
            Job job = jobMap.get(card.getId());
            if (job == null) {
                continue;
            }
            ScoreDetail detail = matchScorer.score(job,
                    tagsByJob.getOrDefault(job.getId(), Collections.emptyMap()),
                    names, skills, profile, MatchWeights.defaults());
            card.setScore(detail.getTotal());
            card.setReasons(detail.getReasons());
        }
        return cards;
    }

    // ---------------------------------------------------------------
    // 筛选条件
    // ---------------------------------------------------------------
    public List<String> cities() {
        return jobMapper.selectList(new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1))
                .stream().map(Job::getCity).distinct().sorted().toList();
    }

    /** 职能方向，真实岗位数据里这是最有效的筛选维度 */
    public Map<String, List<String>> officialTitles() {
        var rows = jobMapper.selectList(new LambdaQueryWrapper<Job>()
                .select(Job::getTitle, Job::getCategory)
                .eq(Job::getStatus, 1)
                .and(q -> q.likeRight(Job::getSourceUrl, "https://hr.163.com/position/detail?id=")
                        .or().likeRight(Job::getSourceUrl, "https://www.amazon.jobs/en/jobs/")
                        .or().likeRight(Job::getSourceUrl, "https://jobs.continental.com/en/detail-page/job-detail/")
                        .or().likeRight(Job::getSourceUrl, "https://www.sika.com/en/career/jobs/job-posting-page/"))
                .orderByAsc(Job::getCategory, Job::getTitle));
        Map<String, List<String>> titles = new java.util.LinkedHashMap<>();
        for (Job row : rows) {
            var group = titles.computeIfAbsent(row.getCategory(), key -> new java.util.ArrayList<>());
            if (!group.contains(row.getTitle())) group.add(row.getTitle());
        }
        return titles;
    }

    public List<String> categories() {
        return jobMapper.selectList(new LambdaQueryWrapper<Job>()
                        .eq(Job::getStatus, 1)
                        .isNotNull(Job::getCategory))
                .stream().map(Job::getCategory).distinct().sorted().toList();
    }

    public List<Tag> hotTags() {
        return tagMapper.selectList(new LambdaQueryWrapper<Tag>()
                        .eq(Tag::getCategory, "SKILL")
                        .orderByDesc(Tag::getUseCount))
                .stream().limit(14).toList();
    }

    /**
     * 全部技能标签，供简历页选择用。
     * 不能复用 hotTags：热门标签只取前 14 个，学生已选的技能一旦不在其中，
     * 下拉框就会显示成标签 id。真实数据里最热的标签是运营/短视频，技术词会掉出前 14。
     */
    public List<Tag> allSkillTags() {
        return tagMapper.selectList(new LambdaQueryWrapper<Tag>()
                .eq(Tag::getCategory, "SKILL")
                .orderByDesc(Tag::getUseCount)
                .orderByAsc(Tag::getName));
    }

    // ---------------------------------------------------------------
    // 工具方法
    // ---------------------------------------------------------------
    public Map<Long, String> tagNameMap() {
        return tagMapper.selectList(null).stream()
                .collect(Collectors.toMap(Tag::getId, Tag::getName, (a, b) -> a));
    }

    public Set<Long> userSkillIds(Long userId) {
        return userSkillMapper.selectList(new LambdaQueryWrapper<UserSkill>()
                        .eq(UserSkill::getUserId, userId))
                .stream().map(UserSkill::getTagId).collect(Collectors.toSet());
    }

    private Map<Long, Map<Long, Integer>> tagsOf(List<Long> jobIds) {
        if (jobIds.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<Long, Map<Long, Integer>> result = new HashMap<>();
        for (JobTag jt : jobTagMapper.selectList(new LambdaQueryWrapper<JobTag>().in(JobTag::getJobId, jobIds))) {
            result.computeIfAbsent(jt.getJobId(), k -> new LinkedHashMap<>()).put(jt.getTagId(), jt.getWeight());
        }
        return result;
    }

    /** 管理端列表，包含已下架（被去重合并）的岗位 */
    public PageResult<JobCardVO> adminPage(long pageNum, long pageSize, String keyword, Integer status) {
        LambdaQueryWrapper<Job> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(keyword)) {
            wrapper.and(w -> w.like(Job::getTitle, keyword).or().like(Job::getCompanyName, keyword));
        }
        if (status != null) {
            wrapper.eq(Job::getStatus, status);
        }
        wrapper.orderByDesc(Job::getId);
        Page<Job> page = jobMapper.selectPage(new Page<>(pageNum, pageSize), wrapper);
        return PageResult.of(page.getTotal(), toCards(page.getRecords(), null));
    }

    /** 按 id 批量取卡片，用于收藏列表、投递列表 */
    public List<JobCardVO> cardsByIds(List<Long> ids, Long userId) {
        if (ids == null || ids.isEmpty()) {
            return new ArrayList<>();
        }
        Map<Long, Job> map = jobMapper.selectBatchIds(ids).stream()
                .collect(Collectors.toMap(Job::getId, j -> j, (a, b) -> a));
        List<Job> ordered = ids.stream().map(map::get).filter(java.util.Objects::nonNull).toList();
        return toCards(ordered, userId);
    }

    private List<JobCardVO> toCards(List<Job> jobs, Long userId) {
        if (jobs.isEmpty()) {
            return new ArrayList<>();
        }
        List<Long> jobIds = jobs.stream().map(Job::getId).toList();
        Map<Long, Map<Long, Integer>> tagsByJob = tagsOf(jobIds);
        Map<Long, String> names = tagNameMap();

        Set<Long> favorites = new HashSet<>();
        Set<Long> applied = new HashSet<>();
        if (userId != null) {
            favorites = favoriteMapper.selectList(new LambdaQueryWrapper<Favorite>()
                            .eq(Favorite::getUserId, userId).in(Favorite::getJobId, jobIds))
                    .stream().map(Favorite::getJobId).collect(Collectors.toSet());
            applied = applyRecordMapper.selectList(new LambdaQueryWrapper<ApplyRecord>()
                            .eq(ApplyRecord::getUserId, userId).in(ApplyRecord::getJobId, jobIds))
                    .stream().map(ApplyRecord::getJobId).collect(Collectors.toSet());
        }

        List<JobCardVO> list = new ArrayList<>();
        for (Job job : jobs) {
            JobCardVO vo = new JobCardVO();
            copyBase(job, vo, userId);
            Map<Long, Integer> tags = tagsByJob.getOrDefault(job.getId(), Collections.emptyMap());
            vo.setTags(tags.entrySet().stream()
                    .sorted((a, b) -> b.getValue() - a.getValue())
                    .map(e -> names.getOrDefault(e.getKey(), null))
                    .filter(java.util.Objects::nonNull)
                    .toList());
            vo.setFavorited(favorites.contains(job.getId()));
            vo.setApplied(applied.contains(job.getId()));
            list.add(vo);
        }
        return list;
    }

    private void copyBase(Job job, JobCardVO vo, Long userId) {
        vo.setId(job.getId());
        vo.setTitle(job.getTitle());
        vo.setCompanyName(job.getCompanyName());
        vo.setCompanySize(job.getCompanySize());
        vo.setIndustry(job.getIndustry());
        vo.setCity(job.getCity());
        vo.setCategory(job.getCategory());
        vo.setDistrict(job.getDistrict());
        vo.setSalaryMin(job.getSalaryMin());
        vo.setSalaryMax(job.getSalaryMax());
        vo.setSalaryText(salaryText(job));
        vo.setEduRequire(job.getEduRequire());
        vo.setDaysPerWeek(job.getDaysPerWeek());
        vo.setDurationMonths(job.getDurationMonths());
        vo.setPublishTime(job.getPublishTime());
        vo.setMergedCount(job.getMergedCount());
        vo.setViewCount(job.getViewCount());
        vo.setStatus(job.getStatus());
        vo.setSourceUrl(job.getSourceUrl());
        vo.setCareerUrl(companySiteService.resolveCareerUrl(job));
        vo.setOfficialUrl(companySiteService.resolveOfficialUrl(job.getCompanyName()));
        vo.setOfficialKnown(StringUtils.hasText(vo.getCareerUrl()) || StringUtils.hasText(vo.getOfficialUrl()));
        if (job.getCompanySize() == null) {
            vo.setCompanySize("未标注");
        }
    }

    public static String salaryText(Job job) {
        if (job.getSalaryMin() == null || job.getSalaryMax() == null) {
            return "面议";
        }
        if ("MONTH".equals(job.getSalaryUnit())) {
            return job.getSalaryMin() + "-" + job.getSalaryMax() + " 元/月";
        }
        return job.getSalaryMin() + "-" + job.getSalaryMax() + " 元/天";
    }
}
