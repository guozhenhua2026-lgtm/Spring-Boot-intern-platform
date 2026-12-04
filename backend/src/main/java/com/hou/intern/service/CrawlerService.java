package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.algorithm.SimHash;
import com.hou.intern.algorithm.TagExtractor;
import com.hou.intern.common.BizException;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.JobTag;
import com.hou.intern.entity.JobSource;
import com.hou.intern.entity.Tag;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.JobSourceMapper;
import com.hou.intern.mapper.JobTagMapper;
import com.hou.intern.mapper.TagMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 岗位采集与导入。
 * <p>
 * 两条通道：
 * 1. 网页采集（Jsoup）—— 受 app.crawler.enabled 开关控制，默认关闭，避免答辩现场被网络问题拖累。
 * 2. CSV 导入 —— 稳定可控，现场演示走这条。
 * <p>
 * 采集只取公开可见的岗位信息，控制频率，不用于商业用途。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CrawlerService {

    private final JobMapper jobMapper;
    private final JobTagMapper jobTagMapper;
    private final JobSourceMapper jobSourceMapper;
    private final TagMapper tagMapper;
    private final TagExtractor tagExtractor;

    @Value("${app.crawler.enabled:false}")
    private boolean crawlerEnabled;

    @Value("${app.crawler.interval-ms:800}")
    private long intervalMs;

    public boolean isEnabled() {
        return crawlerEnabled;
    }

    // ---------------------------------------------------------------
    // CSV 导入
    // ---------------------------------------------------------------
    public Map<String, Object> importCsv(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BizException("请选择要导入的文件");
        }
        int success = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            int lineNo = 0;
            while ((line = reader.readLine()) != null) {
                lineNo++;
                if (line.isBlank() || lineNo == 1 && line.contains("岗位")) {
                    continue;
                }
                String[] parts = line.split(",", -1);
                if (parts.length < 5) {
                    errors.add("第 " + lineNo + " 行字段不足，已跳过");
                    skipped++;
                    continue;
                }
                try {
                    Job job = new Job();
                    job.setTitle(parts[0].trim());
                    job.setCompanyName(parts[1].trim());
                    job.setCity(parts[2].trim());
                    job.setSalaryMin(parseInt(parts[3]));
                    job.setSalaryMax(parseInt(parts[4]));
                    job.setDescription(parts.length > 5 ? parts[5].trim() : "");
                    job.setRequirement(parts.length > 6 ? parts[6].trim() : "");
                    job.setSalaryUnit("DAY");
                    job.setDaysPerWeek(5);
                    job.setDurationMonths(3);
                    job.setEduRequire("本科");
                    job.setCompanySize("未标注");
                    job.setSourceId(3L);
                    job.setPublishTime(LocalDateTime.now());
                    job.setStatus(1);
                    job.setViewCount(0);
                    job.setMergedCount(1);
                    job.setFingerprint(SimHash.hashHex(job.getTitle() + "|" + job.getCompanyName()
                            + "|" + job.getCity() + "|" + job.getDescription()));
                    jobMapper.insert(job);
                    extractAndSaveTags(job);
                    success++;
                } catch (Exception e) {
                    errors.add("第 " + lineNo + " 行解析失败: " + e.getMessage());
                    skipped++;
                }
            }
        } catch (Exception e) {
            throw new BizException("文件读取失败: " + e.getMessage());
        }

        refreshSourceCount();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", success);
        result.put("skipped", skipped);
        result.put("errors", errors);
        return result;
    }

    // ---------------------------------------------------------------
    // 网页采集
    // ---------------------------------------------------------------
    public Map<String, Object> crawl(String url, String itemSelector,
                                     String titleSelector, String companySelector, String citySelector) {
        if (!crawlerEnabled) {
            throw new BizException("采集开关未开启，请在 application.yml 中设置 app.crawler.enabled=true");
        }
        Map<String, Object> result = new LinkedHashMap<>();
        int inserted = 0;
        try {
            Document doc = Jsoup.connect(url)
                    .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) InternPlatform/1.0")
                    .timeout(10_000)
                    .get();
            Elements items = doc.select(itemSelector);
            Set<String> exists = jobMapper.selectList(new LambdaQueryWrapper<Job>())
                    .stream().map(j -> j.getTitle() + "|" + j.getCompanyName()).collect(Collectors.toSet());

            for (Element item : items) {
                String title = text(item, titleSelector);
                String company = text(item, companySelector);
                String city = text(item, citySelector);
                if (title.isBlank() || company.isBlank()) {
                    continue;
                }
                if (!exists.add(title + "|" + company)) {
                    continue;
                }
                Job job = new Job();
                job.setTitle(title);
                job.setCompanyName(company);
                job.setCity(city.isBlank() ? "未知" : city);
                job.setDescription(item.text());
                job.setSalaryUnit("DAY");
                job.setSourceId(1L);
                job.setSourceUrl(url);
                job.setPublishTime(LocalDateTime.now());
                job.setStatus(1);
                job.setViewCount(0);
                job.setMergedCount(1);
                job.setFingerprint(SimHash.hashHex(job.getTitle() + "|" + job.getCompanyName()
                        + "|" + job.getCity() + "|" + job.getDescription()));
                jobMapper.insert(job);
                extractAndSaveTags(job);
                inserted++;
                Thread.sleep(intervalMs);
            }
            result.put("inserted", inserted);
            result.put("total", items.size());
            refreshSourceCount();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            throw new BizException("采集失败: " + e.getMessage());
        }
        return result;
    }

    // ---------------------------------------------------------------
    // 标签重抽
    // ---------------------------------------------------------------
    public int extractAllTags() {
        List<Job> jobs = jobMapper.selectList(new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1));
        int count = 0;
        for (Job job : jobs) {
            extractAndSaveTags(job);
            count++;
        }
        tagExtractor.refresh();
        refreshTagUsage();
        return count;
    }

    /** 重新统计每个标签被多少个岗位引用，供“热门标签”排序使用 */
    private void refreshTagUsage() {
        Map<Long, Integer> counts = new HashMap<>();
        for (JobTag jt : jobTagMapper.selectList(null)) {
            counts.merge(jt.getTagId(), 1, Integer::sum);
        }
        for (Tag tag : tagMapper.selectList(null)) {
            tag.setUseCount(counts.getOrDefault(tag.getId(), 0));
            tagMapper.updateById(tag);
        }
    }

    private void extractAndSaveTags(Job job) {
        jobTagMapper.delete(new LambdaQueryWrapper<JobTag>().eq(JobTag::getJobId, job.getId()));
        Map<Long, Integer> tags = tagExtractor.extract(job.getTitle(), job.getDescription(), job.getRequirement());
        tags.forEach((tagId, weight) -> {
            JobTag jt = new JobTag();
            jt.setJobId(job.getId());
            jt.setTagId(tagId);
            jt.setWeight(weight);
            jobTagMapper.insert(jt);
        });
    }

    private void refreshSourceCount() {
        List<JobSource> sources = jobSourceMapper.selectList(null);
        for (JobSource source : sources) {
            Long count = jobMapper.selectCount(new LambdaQueryWrapper<Job>()
                    .eq(Job::getSourceId, source.getId()));
            source.setJobCount(count == null ? 0 : count.intValue());
            jobSourceMapper.updateById(source);
        }
    }

    private String text(Element element, String selector) {
        if (selector == null || selector.isBlank()) {
            return "";
        }
        Element e = element.selectFirst(selector);
        return e == null ? "" : e.text().trim();
    }

    private Integer parseInt(String s) {
        try {
            return Integer.parseInt(s.trim());
        } catch (Exception e) {
            return null;
        }
    }
}
