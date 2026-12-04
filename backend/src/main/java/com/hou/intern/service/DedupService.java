package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.algorithm.SimHash;
import com.hou.intern.entity.Job;
import com.hou.intern.mapper.JobMapper;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * 岗位去重服务。
 * <p>
 * 同一个实习岗位经常在多个平台重复发布，标题措辞还不完全一样。
 * 直接入库会导致首页出现大量重复内容，所以要先算文本指纹再合并。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DedupService {

    private final JobMapper jobMapper;

    /** 公司名不同时，要求的相似度要更高，避免把不同公司的相似岗位误合并 */
    private static final double COMPANY_MISMATCH_EXTRA = 0.10;

    /**
     * 标题相似度下限。
     * <p>
     * 只算整体指纹会误合并：同公司同城市的实习岗，JD 往往是同一套模板，
     * 整体相似度能到 0.8 以上，但岗位本身完全不同（实测「数读内容实习生」把
     * 「城漫内容实习生」合并了）。所以再加一道标题硬约束。
     */
    private static final double TITLE_MIN_SIMILARITY = 0.70;

    /**
     * @param threshold 相似度阈值，0.85 表示指纹 64 位里最多差 9 位
     */
    public DedupResult run(double threshold) {
        DedupResult result = new DedupResult();
        result.setThreshold(threshold);

        // 按“字段完整度”排序后再去重：同一岗位在多个源出现时，保留信息最全的那条。
        // 典型场景：企业官网不公示薪资，招聘平台上同一个岗位带日薪——
        // 如果按 id 顺序保留，会把带薪资的那条合并掉，留下一条什么都不知道的。
        List<Job> jobs = jobMapper.selectList(new LambdaQueryWrapper<Job>()
                .eq(Job::getStatus, 1)
                .orderByAsc(Job::getId));
        jobs.sort(Comparator.comparingInt(this::completeness).reversed()
                .thenComparing(Job::getId));
        result.setScanned(jobs.size());

        // 1. 重算指纹（标题 + 公司 + 城市 + 描述），保证指纹与当前文本一致；
        //    合并计数也重置，让去重可以重复执行而结果一致
        for (Job job : jobs) {
            long fp = SimHash.hash(fingerprintSource(job));
            job.setFingerprint(String.format("%016x", fp));
            job.setMergedCount(1);
            jobMapper.updateById(job);
        }

        // 2. 逐个比对，留下第一条，后面的标记为重复
        List<Job> kept = new ArrayList<>();
        for (Job job : jobs) {
            long fp = Long.parseUnsignedLong(job.getFingerprint(), 16);
            Job hit = null;
            double best = 0;
            for (Job k : kept) {
                if (titleSimilarity(job.getTitle(), k.getTitle()) < TITLE_MIN_SIMILARITY) {
                    continue;
                }
                double sim = SimHash.similarity(fp, Long.parseUnsignedLong(k.getFingerprint(), 16));
                boolean sameCompany = sameText(job.getCompanyName(), k.getCompanyName());
                double required = sameCompany
                        ? threshold
                        : Math.min(0.99, threshold + COMPANY_MISMATCH_EXTRA);
                if (sim >= required && sim > best) {
                    best = sim;
                    hit = k;
                }
            }
            if (hit == null) {
                // 参与比较的都是在架岗位，不需要改状态
                kept.add(job);
            } else {
                job.setStatus(0);
                jobMapper.updateById(job);
                hit.setMergedCount((hit.getMergedCount() == null ? 1 : hit.getMergedCount()) + 1);
                jobMapper.updateById(hit);

                DedupPair pair = new DedupPair();
                pair.setKeepId(hit.getId());
                pair.setKeepTitle(hit.getTitle());
                pair.setDuplicateId(job.getId());
                pair.setDuplicateTitle(job.getTitle());
                pair.setSimilarity(Math.round(best * 1000) / 1000.0);
                result.getPairs().add(pair);
                result.setMerged(result.getMerged() + 1);
            }
        }
        result.setUnique(kept.size());
        log.info("去重完成：扫描 {} 条，合并 {} 条，剩余 {} 条", result.getScanned(), result.getMerged(), result.getUnique());
        return result;
    }

    private String fingerprintSource(Job job) {
        return nullToEmpty(job.getTitle()) + "|"
                + nullToEmpty(job.getCompanyName()) + "|"
                + nullToEmpty(job.getCity()) + "|"
                + nullToEmpty(job.getDescription());
    }

    /**
     * 字段完整度打分：合并同类岗位时优先保留分高的那条。
     * 薪资权重最高，因为这是学生最关心、也最容易因数据源不同而缺失的字段。
     */
    private int completeness(Job job) {
        int score = 0;
        if (job.getSalaryMin() != null && job.getSalaryMax() != null) {
            score += 6;
        }
        if (job.getDaysPerWeek() != null) {
            score += 2;
        }
        if (job.getDurationMonths() != null) {
            score += 1;
        }
        if (job.getCompanySize() != null) {
            score += 1;
        }
        if (job.getIndustry() != null) {
            score += 1;
        }
        String desc = job.getDescription();
        if (desc != null && desc.length() > 50) {
            score += 2;
        }
        return score;
    }

    private boolean sameText(String a, String b) {
        return nullToEmpty(a).trim().equalsIgnoreCase(nullToEmpty(b).trim());
    }

    /**
     * 标题相似度：字符 bigram 的 Jaccard 系数。
     * 中文标题短，用 bigram 比用字符集合更稳，也不需要引入分词。
     */
    private double titleSimilarity(String a, String b) {
        String x = normalizeTitle(a);
        String y = normalizeTitle(b);
        if (x.isEmpty() || y.isEmpty()) {
            return 0;
        }
        if (x.equals(y)) {
            return 1.0;
        }
        java.util.Set<String> setX = bigrams(x);
        java.util.Set<String> setY = bigrams(y);
        java.util.Set<String> inter = new java.util.HashSet<>(setX);
        inter.retainAll(setY);
        java.util.Set<String> union = new java.util.HashSet<>(setX);
        union.addAll(setY);
        return union.isEmpty() ? 0 : (double) inter.size() / union.size();
    }

    private String normalizeTitle(String title) {
        return nullToEmpty(title).toLowerCase()
                .replaceAll("[\\s\\p{Punct}，。、；：？！“”‘’（）【】《》·…]+", "");
    }

    private java.util.Set<String> bigrams(String s) {
        java.util.Set<String> set = new java.util.HashSet<>();
        if (s.length() <= 2) {
            set.add(s);
            return set;
        }
        for (int i = 0; i + 2 <= s.length(); i++) {
            set.add(s.substring(i, i + 2));
        }
        return set;
    }

    private String nullToEmpty(String s) {
        return s == null ? "" : s;
    }

    @Data
    public static class DedupResult {
        private int scanned;
        private int unique;
        private int merged;
        private double threshold;
        private List<DedupPair> pairs = new ArrayList<>();
    }

    @Data
    public static class DedupPair {
        private Long keepId;
        private String keepTitle;
        private Long duplicateId;
        private String duplicateTitle;
        private Double similarity;
    }
}
