package com.hou.intern.algorithm;

import com.hou.intern.entity.Job;
import com.hou.intern.entity.StudentProfile;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 多维加权匹配打分器。
 * <p>
 * 六个维度：技能重合度、城市、薪资、出勤天数、发布新鲜度、岗位热度。
 * 每个维度单独计算 0~1 的分值，再乘以权重，相加得到总分。
 * 分开算的好处是：用户能看懂为什么推荐这条，也方便做对比实验。
 */
@Component
public class MatchScorer {

    public ScoreDetail score(Job job,
                             Map<Long, Integer> jobTags,
                             Map<Long, String> tagNames,
                             Set<Long> userSkillIds,
                             StudentProfile profile,
                             MatchWeights weights) {

        MatchWeights w = weights == null ? MatchWeights.defaults() : weights.normalize();
        Map<String, Double> parts = new LinkedHashMap<>();
        List<String> reasons = new ArrayList<>();

        // ---------- 1. 技能重合度 ----------
        double skillPart;
        boolean userHasSkill = !userSkillIds.isEmpty();
        if (userHasSkill && !jobTags.isEmpty()) {
            double totalWeight = 0;
            double hitWeight = 0;
            int hits = 0;
            List<String> hitNames = new ArrayList<>();
            for (Map.Entry<Long, Integer> e : jobTags.entrySet()) {
                int weight = e.getValue() == null ? 1 : e.getValue();
                totalWeight += weight;
                if (userSkillIds.contains(e.getKey())) {
                    hitWeight += weight;
                    hits++;
                    hitNames.add(tagNames.getOrDefault(e.getKey(), "技能"));
                }
            }
            // 覆盖率：岗位要求的技能里，学生会多少
            double coverage = totalWeight == 0 ? 0 : hitWeight / totalWeight;
            // 命中强度：会 1 项 0.33、2 项 0.5、3 项 0.6……用饱和函数避免
            // “岗位写的技能越多，学生越吃亏”这种反直觉结果
            double strength = hits / (hits + 2.0);
            double ratio = 0.5 * coverage + 0.5 * strength;
            skillPart = ratio * w.skill;
            if (!hitNames.isEmpty()) {
                reasons.add("技能匹配 " + String.join("、", hitNames.subList(0, Math.min(3, hitNames.size()))));
            }
        } else if (userHasSkill) {
            // 学生填了技能，但这条岗位没抽到标签：只能靠标题相关性兜底，最高给 22%
            double rel = titleRelevance(profile, job);
            skillPart = rel * 0.22 * w.skill;
            if (rel >= 0.75) {
                reasons.add("岗位方向接近你的期望");
            }
        } else {
            // 冷启动：学生完全没填技能，用期望岗位/专业做粗筛
            double base = titleRelevance(profile, job);
            if (base >= 0.75 && profile != null) {
                reasons.add("岗位方向符合你的期望：" + profile.getExpectPosition());
            }
            skillPart = base * w.skill;
        }
        parts.put("技能", round(skillPart));

        // ---------- 2. 城市 ----------
        double cityPart;
        if (profile == null || !notBlank(profile.getExpectCity())) {
            cityPart = w.city * 0.6;
        } else if (profile.getExpectCity().contains(job.getCity()) || job.getCity().contains(profile.getExpectCity())) {
            cityPart = w.city;
            reasons.add("在期望城市 " + job.getCity());
        } else {
            cityPart = 0;
        }
        parts.put("城市", round(cityPart));

        // ---------- 3. 薪资 ----------
        double salaryPart;
        Integer expectMin = profile == null ? null : profile.getExpectSalaryMin();
        Integer jobMax = job.getSalaryMax();
        if (expectMin == null || expectMin <= 0) {
            salaryPart = w.salary * 0.6;
        } else if (jobMax == null) {
            // 岗位没公开薪资（企业官网基本都不写），属于“信息缺失”而非“薪资不达标”，
            // 给中性分不扣分，否则这类岗位会被硬生生压到后面
            salaryPart = w.salary * 0.6;
            reasons.add("薪资未公开");
        } else if (jobMax >= expectMin) {
            salaryPart = w.salary;
            reasons.add("日薪 " + jobMax + " 元，达到你的期望");
        } else if (jobMax >= expectMin * 0.8) {
            salaryPart = w.salary * 0.6;
        } else {
            salaryPart = w.salary * 0.15;
        }
        parts.put("薪资", round(salaryPart));

        // ---------- 4. 出勤天数 ----------
        double daysPart;
        Integer expectDays = profile == null ? null : profile.getExpectDays();
        Integer jobDays = job.getDaysPerWeek();
        if (expectDays == null || jobDays == null) {
            daysPart = w.days * 0.7;
        } else if (jobDays <= expectDays) {
            daysPart = w.days;
            if (jobDays <= 3) {
                reasons.add("每周仅需 " + jobDays + " 天，课业压力小");
            }
        } else {
            daysPart = w.days * Math.max(0, 1 - (jobDays - expectDays) * 0.4);
        }
        parts.put("出勤", round(daysPart));

        // ---------- 5. 新鲜度 ----------
        double freshPart;
        long daysSince = daysSince(job.getPublishTime());
        if (daysSince <= 1) {
            freshPart = w.freshness;
            reasons.add("今天刚发布");
        } else if (daysSince <= 3) {
            freshPart = w.freshness * 0.9;
        } else if (daysSince <= 7) {
            freshPart = w.freshness * 0.7;
        } else if (daysSince <= 30) {
            freshPart = w.freshness * 0.45;
        } else {
            freshPart = w.freshness * 0.2;
        }
        parts.put("新鲜度", round(freshPart));

        // ---------- 6. 热度 ----------
        int views = job.getViewCount() == null ? 0 : job.getViewCount();
        double heat = Math.min(1.0, views / 600.0);
        if (job.getMergedCount() != null && job.getMergedCount() > 1) {
            heat = Math.min(1.0, heat + 0.15);
            reasons.add("多平台重复发布，关注度高");
        }
        parts.put("热度", round(heat * w.popularity));

        double total = parts.values().stream().mapToDouble(Double::doubleValue).sum();
        return new ScoreDetail(round(Math.min(100, total)), parts, reasons, ScoreDetail.fullMarksOf(w));
    }

    /** 标题与期望岗位/专业的文本相关性，用于无标签岗位的兜底打分 */
    private static double titleRelevance(StudentProfile profile, Job job) {
        if (profile == null || job.getTitle() == null) {
            return 0.25;
        }
        if (notBlank(profile.getExpectPosition()) && containsAny(job.getTitle(), profile.getExpectPosition())) {
            return 0.9;
        }
        if (notBlank(profile.getMajor()) && containsAny(job.getTitle(), profile.getMajor())) {
            return 0.75;
        }
        return 0.25;
    }

    private static long daysSince(LocalDateTime time) {        if (time == null) {
            return 30;
        }
        return Math.max(0, Duration.between(time, LocalDateTime.now()).toDays());
    }

    private static boolean containsAny(String text, String keyword) {
        if (keyword == null) {
            return false;
        }
        for (String k : keyword.split("[，,、/\\s]+")) {
            if (k.length() >= 2 && text.contains(k)) {
                return true;
            }
        }
        return false;
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private static double round(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
