package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.JobSource;
import com.hou.intern.entity.JobTag;
import com.hou.intern.entity.Tag;
import com.hou.intern.entity.User;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.JobSourceMapper;
import com.hou.intern.mapper.JobTagMapper;
import com.hou.intern.mapper.TagMapper;
import com.hou.intern.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StatsService {

    private final JobMapper jobMapper;
    private final JobTagMapper jobTagMapper;
    private final TagMapper tagMapper;
    private final UserMapper userMapper;
    private final JobSourceMapper jobSourceMapper;

    public Map<String, Object> overview() {
        List<Job> jobs = jobMapper.selectList(new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1));
        Map<String, Object> data = new LinkedHashMap<>();

        data.put("jobCount", jobs.size());
        data.put("userCount", userMapper.selectCount(new LambdaQueryWrapper<User>().eq(User::getRole, "STUDENT")));
        data.put("cityCount", jobs.stream().map(Job::getCity).distinct().count());
        data.put("tagCount", tagMapper.selectCount(null));
        // 被去重合并掉的条数：这些岗位 status=0 但没有下线原因，和“源站撤下”区分开
        Long mergedFromDedup = jobMapper.selectCount(new LambdaQueryWrapper<Job>()
                .eq(Job::getStatus, 0).isNull(Job::getOfflineReason));
        data.put("mergedCount", mergedFromDedup == null ? 0 : mergedFromDedup);

        double avg = jobs.stream()
                .filter(j -> j.getSalaryMin() != null && j.getSalaryMax() != null)
                .mapToInt(j -> (j.getSalaryMin() + j.getSalaryMax()) / 2)
                .average().orElse(0);
        data.put("avgSalary", Math.round(avg));
        // 公开了日薪的岗位数：看板上用来标注“薪资分布”的样本口径
        data.put("salaryKnown", jobs.stream().filter(j -> j.getSalaryMin() != null).count());

        // 实时性指标：被巡检判下线的、以及挂着但两个月没更新过的
        LocalDateTime staleLine = LocalDateTime.now().minusDays(60);
        data.put("offlineCount", jobMapper.selectCount(new LambdaQueryWrapper<Job>()
                .eq(Job::getStatus, 0).isNotNull(Job::getOfflineTime)));
        data.put("staleCount", jobs.stream()
                .filter(j -> j.getPublishTime() != null && j.getPublishTime().isBefore(staleLine))
                .count());
        data.put("freshCount", jobs.stream()
                .filter(j -> j.getPublishTime() != null
                        && j.getPublishTime().isAfter(LocalDateTime.now().minusDays(7)))
                .count());

        data.put("cityDist", cityDist(jobs));
        data.put("salaryBuckets", salaryBuckets(jobs));
        data.put("categoryDist", categoryDist(jobs));
        data.put("categoryCount", jobs.stream()
                .map(Job::getCategory).filter(c -> c != null && !c.isBlank()).distinct().count());
        data.put("tagTop", tagTop());
        data.put("trend", publishTrend(jobs));
        data.put("sourceDist", sourceDist(jobs));
        return data;
    }

    private List<Map<String, Object>> cityDist(List<Job> jobs) {
        Map<String, Long> counts = jobs.stream()
                .collect(Collectors.groupingBy(Job::getCity, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(8)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("name", e.getKey());
                    m.put("value", e.getValue());
                    return m;
                }).toList();
    }

    /** 职能分布：真实岗位数据里比薪资区间更能反映岗位结构（官网不公开薪资） */
    private List<Map<String, Object>> categoryDist(List<Job> jobs) {
        Map<String, Long> counts = jobs.stream()
                .map(j -> j.getCategory() == null || j.getCategory().isBlank() ? "未标注" : j.getCategory())
                .collect(Collectors.groupingBy(c -> c, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(8)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("name", e.getKey());
                    m.put("value", e.getValue());
                    return m;
                }).toList();
    }

    private List<Map<String, Object>> salaryBuckets(List<Job> jobs) {        int[] edges = {0, 150, 200, 250, 300, 1000};
        String[] labels = {"150 以下", "150-200", "200-250", "250-300", "300 以上"};
        long[] counts = new long[labels.length];
        for (Job job : jobs) {
            if (job.getSalaryMin() == null) continue;
            int mid = job.getSalaryMax() == null ? job.getSalaryMin() : (job.getSalaryMin() + job.getSalaryMax()) / 2;
            for (int i = 0; i < labels.length; i++) {
                if (mid >= edges[i] && mid < edges[i + 1]) {
                    counts[i]++;
                    break;
                }
            }
        }
        List<Map<String, Object>> list = new ArrayList<>();
        for (int i = 0; i < labels.length; i++) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("name", labels[i]);
            m.put("value", counts[i]);
            list.add(m);
        }
        return list;
    }

    private List<Map<String, Object>> tagTop() {
        List<JobTag> links = jobTagMapper.selectList(null);
        Map<Long, Long> counts = links.stream()
                .collect(Collectors.groupingBy(JobTag::getTagId, Collectors.counting()));
        Map<Long, String> names = tagMapper.selectList(null).stream()
                .collect(Collectors.toMap(Tag::getId, Tag::getName));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<Long, Long>comparingByValue().reversed())
                .limit(10)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("name", names.getOrDefault(e.getKey(), "未知"));
                    m.put("value", e.getValue());
                    return m;
                }).toList();
    }

    private List<Map<String, Object>> publishTrend(List<Job> jobs) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MM-dd");
        Map<String, Long> counts = new LinkedHashMap<>();
        LocalDate today = LocalDate.now();
        for (int i = 6; i >= 0; i--) {
            counts.put(today.minusDays(i).format(fmt), 0L);
        }
        for (Job job : jobs) {
            if (job.getPublishTime() == null) continue;
            String key = job.getPublishTime().format(fmt);
            if (counts.containsKey(key)) {
                counts.merge(key, 1L, Long::sum);
            }
        }
        List<Map<String, Object>> list = new ArrayList<>();
        counts.forEach((k, v) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("name", k);
            m.put("value", v);
            list.add(m);
        });
        return list;
    }

    /** 数据源分布：来源名从 t_job_source 读，别在代码里硬编码顺序 */
    private List<Map<String, Object>> sourceDist(List<Job> jobs) {
        Map<Long, String> sourceNames = jobSourceMapper.selectList(null).stream()
                .collect(Collectors.toMap(JobSource::getId, JobSource::getName, (a, b) -> a));
        Map<Long, Long> counts = jobs.stream()
                .filter(j -> j.getSourceId() != null)
                .collect(Collectors.groupingBy(Job::getSourceId, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<Long, Long>comparingByValue().reversed())
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("name", sourceNames.getOrDefault(e.getKey(), "来源" + e.getKey()));
                    m.put("value", e.getValue());
                    return m;
                }).toList();
    }
}
