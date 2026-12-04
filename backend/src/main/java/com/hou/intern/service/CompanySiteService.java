package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.entity.CompanySite;
import com.hou.intern.entity.Job;
import com.hou.intern.mapper.CompanySiteMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 企业官网映射查询。
 *
 * 招聘平台上抓到的岗位，sourceUrl 指向的是平台自己的详情页（比如实习僧），
 * 学生点「去企业投递」不该被送回平台。这里按公司名查企业自己的招聘官网，
 * 如果岗位原页和企业官网同域（例如网易 hr.163.com），直接用岗位直达页。
 *
 * 映射表只有一百多行，全量缓存在内存里，5 分钟过期一次。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CompanySiteService {

    private static final long TTL_MS = 5 * 60 * 1000L;

    private final CompanySiteMapper companySiteMapper;

    private volatile Map<String, CompanySite> cache = Collections.emptyMap();
    private volatile long loadedAt = 0L;

    public CompanySite of(String companyName) {
        if (!StringUtils.hasText(companyName)) {
            return null;
        }
        Map<String, CompanySite> map = load();
        CompanySite site = map.get(companyName.trim());
        if (site != null) {
            return site;
        }
        // 公司名偶尔带后缀或括号说明，做一次模糊匹配兜底
        String key = companyName.trim();
        for (Map.Entry<String, CompanySite> e : map.entrySet()) {
            String name = e.getKey();
            if (name.length() >= 2 && (key.startsWith(name) || name.startsWith(key))) {
                return e.getValue();
            }
        }
        return null;
    }

    /** 学生点「去企业投递」时应该打开的地址；没有企业官网返回 null */
    public String resolveCareerUrl(Job job) {
        if (job == null) {
            return null;
        }
        CompanySite site = of(job.getCompanyName());
        String career = site == null ? null : site.getCareerUrl();
        String sourceUrl = job.getSourceUrl();
        if (!StringUtils.hasText(career)) {
            return null;
        }
        // 岗位原页就在企业官网域名下（网易 hr.163.com），跳具体岗位更准
        if (StringUtils.hasText(sourceUrl) && sameHost(sourceUrl, career)) {
            return sourceUrl;
        }
        return career;
    }

    public String resolveOfficialUrl(String companyName) {
        CompanySite site = of(companyName);
        if (site == null) {
            return null;
        }
        return StringUtils.hasText(site.getOfficialUrl()) ? site.getOfficialUrl() : site.getCareerUrl();
    }

    /** 是否已收录该企业的官网 */
    public boolean known(String companyName) {
        return of(companyName) != null;
    }

    public void refresh() {
        reload(true);
    }

    private Map<String, CompanySite> load() {
        if (System.currentTimeMillis() - loadedAt < TTL_MS) {
            return cache;
        }
        synchronized (this) {
            if (System.currentTimeMillis() - loadedAt >= TTL_MS) {
                reload(false);
            }
            return cache;
        }
    }

    private void reload(boolean force) {
        try {
            List<CompanySite> rows = companySiteMapper.selectList(new LambdaQueryWrapper<>());
            Map<String, CompanySite> map = new HashMap<>();
            for (CompanySite row : rows) {
                if (StringUtils.hasText(row.getCompanyName())) {
                    map.put(row.getCompanyName().trim(), row);
                }
            }
            cache = map;
            loadedAt = System.currentTimeMillis();
            log.debug("企业官网映射已加载 {} 条", map.size());
        } catch (Exception e) {
            log.warn("企业官网映射加载失败：{}", e.getMessage());
            if (force) {
                cache = Collections.emptyMap();
                loadedAt = System.currentTimeMillis();
            }
        }
    }

    private boolean sameHost(String a, String b) {
        try {
            String ha = URI.create(a).getHost();
            String hb = URI.create(b).getHost();
            return ha != null && ha.equalsIgnoreCase(hb);
        } catch (Exception e) {
            return false;
        }
    }
}
