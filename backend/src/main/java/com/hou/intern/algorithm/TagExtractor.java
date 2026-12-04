package com.hou.intern.algorithm;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.entity.Tag;
import com.hou.intern.mapper.TagMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 基于词典的岗位技能标签抽取。
 * <p>
 * 做法：把标签库里的每个标签名（含别名）当作关键词，在岗位标题和描述里扫描。
 * 标题命中权重高（+2），正文命中权重 +1。
 * 这是规则法，优点是稳定、可解释、不依赖网络；缺点是同义词覆盖要靠人工维护词表。
 */
@Component
@RequiredArgsConstructor
public class TagExtractor {

    private final TagMapper tagMapper;

    /** 别名表：同一技能的不同写法 */
    private static final Map<String, List<String>> ALIASES = new HashMap<>();

    static {
        // ---------- 技术类 ----------
        ALIASES.put("Java", List.of("java", "j2ee"));
        ALIASES.put("Spring Boot", List.of("spring boot", "springboot", "spring"));
        ALIASES.put("MySQL", List.of("mysql", "关系型数据库"));
        ALIASES.put("Redis", List.of("redis", "缓存"));
        ALIASES.put("微服务", List.of("微服务", "spring cloud", "服务治理"));
        ALIASES.put("前端开发", List.of("前端", "web 前端", "web前端"));
        ALIASES.put("Vue", List.of("vue", "vue3", "vue2"));
        ALIASES.put("React", List.of("react", "react.js"));
        ALIASES.put("JavaScript", List.of("javascript", "js", "es6", "typescript"));
        ALIASES.put("Python", List.of("python", "flask", "django"));
        ALIASES.put("SQL", List.of("sql", "取数", "查询语句"));
        ALIASES.put("机器学习", List.of("机器学习", "深度学习", "模型训练", "pytorch", "tensorflow"));
        ALIASES.put("算法", List.of("算法", "推荐算法", "策略优化"));
        ALIASES.put("软件测试", List.of("测试", "用例", "接口测试", "自动化测试", "测试开发", "测试用例"));
        ALIASES.put("嵌入式", List.of("嵌入式", "单片机", "驱动", "c 语言"));
        ALIASES.put("Go", List.of("golang", "go 语言"));
        ALIASES.put("Linux", List.of("linux", "shell", "服务器"));
        ALIASES.put("大数据", List.of("大数据", "数仓", "spark", "hadoop"));
        ALIASES.put("分布式", List.of("分布式", "高并发", "消息队列", "限流"));
        ALIASES.put("客户端开发", List.of("客户端", "ios", "android", "unity", "ue4", "ue5"));
        ALIASES.put("服务端开发", List.of("服务端", "后端", "后台开发", "服务架构"));
        ALIASES.put("AI应用", List.of("大模型", "llm", "aigc", "prompt", "智能体", "agent", "ai 产品"));
        ALIASES.put("数据结构", List.of("数据结构", "算法基础", "leetcode", "刷题"));

        // ---------- 产品与数据 ----------
        ALIASES.put("产品经理", List.of("产品经理", "需求文档", "prd", "需求分析"));
        ALIASES.put("数据分析", List.of("数据分析", "数据运营", "报表", "指标", "数据监控"));
        ALIASES.put("用户研究", List.of("用户研究", "用户调研", "问卷", "访谈", "用户画像"));
        ALIASES.put("竞品分析", List.of("竞品", "行业研究", "市场分析", "行业分析"));
        ALIASES.put("Excel", List.of("excel", "表格", "数据透视", "vlookup"));

        // ---------- 运营与市场 ----------
        ALIASES.put("运营", List.of("运营"));
        ALIASES.put("内容运营", List.of("内容运营", "内容策略", "内容策划", "选题", "内容质量"));
        ALIASES.put("社区运营", List.of("社区运营", "社区", "创作者运营", "社群", "论坛", "用户社群"));
        ALIASES.put("用户增长", List.of("用户增长", "拉新", "留存", "转化率", "增长策略"));
        ALIASES.put("电商运营", List.of("电商运营", "店铺运营", "商品运营", "上架", "店铺"));
        ALIASES.put("游戏运营", List.of("游戏运营", "版本运营", "赛事运营", "活动排期"));
        ALIASES.put("活动策划", List.of("活动策划", "活动方案", "线下活动", "活动执行"));
        ALIASES.put("市场营销", List.of("市场营销", "市场推广", "营销策划", "营销方案", "市场部"));
        ALIASES.put("品牌营销", List.of("品牌营销", "品牌传播", "品牌", "传播策略"));
        ALIASES.put("广告投放", List.of("广告投放", "投放", "信息流", "竞价", "roi", "广告优化"));
        ALIASES.put("商务拓展", List.of("商务拓展", "bd", "渠道合作", "商务合作", "异业合作"));

        // ---------- 内容与视频 ----------
        ALIASES.put("新媒体", List.of("新媒体", "公众号", "双微"));
        ALIASES.put("短视频", List.of("短视频", "抖音", "快手", "视频号", "b站", "bilibili"));
        ALIASES.put("视频剪辑", List.of("剪辑", "pr", "剪映", "后期制作", "调色"));
        ALIASES.put("摄影摄像", List.of("拍摄", "摄影", "摄像", "灯光"));
        ALIASES.put("直播运营", List.of("直播", "主播", "带货"));

        // ---------- 设计 ----------
        ALIASES.put("UI设计", List.of("ui", "界面设计", "figma", "sketch"));
        ALIASES.put("视觉设计", List.of("视觉设计", "视觉", "平面设计", "海报", "kv", "photoshop", "ps"));
        ALIASES.put("交互设计", List.of("交互设计", "交互", "原型", "axure", "线框图", "用户体验设计"));
        ALIASES.put("动效设计", List.of("动效", "ae", "after effects", "动画", "特效"));
        ALIASES.put("游戏美术", List.of("游戏美术", "美术", "原画", "3d", "建模", "场景设计"));
        ALIASES.put("游戏策划", List.of("游戏策划", "系统策划", "关卡策划", "玩法策划", "战斗策划"));
        ALIASES.put("数值策划", List.of("数值策划", "数值", "经济模型", "数值平衡"));
        ALIASES.put("文案策划", List.of("文案策划", "文案", "剧情", "世界观", "脚本撰写"));
        ALIASES.put("游戏体验", List.of("游戏体验", "游戏测评", "体验评测", "体验报告"));
    }

    private volatile Map<Long, String> tagNameMap;
    private volatile Map<Long, List<String>> keywordMap;

    /** 标签 id -> 名称，供上层展示 */
    public Map<Long, String> tagNames() {
        loadIfNeeded();
        return tagNameMap;
    }

    /**
     * 从文本中抽取标签，返回 标签id -> 权重
     */
    public Map<Long, Integer> extract(String title, String description, String requirement) {
        loadIfNeeded();
        String titleLower = title == null ? "" : title.toLowerCase();
        String bodyLower = ((description == null ? "" : description) + " " + (requirement == null ? "" : requirement))
                .toLowerCase();

        Map<Long, Integer> result = new LinkedHashMap<>();
        for (Map.Entry<Long, List<String>> entry : keywordMap.entrySet()) {
            int weight = 0;
            for (String word : entry.getValue()) {
                if (hit(titleLower, word)) {
                    weight += 2;
                }
                if (hit(bodyLower, word)) {
                    weight += 1;
                }
            }
            if (weight > 0) {
                result.put(entry.getKey(), Math.min(weight, 5));
            }
        }
        // 只保留权重最高的 8 个，避免标签噪音
        return result.entrySet().stream()
                .sorted((a, b) -> b.getValue() - a.getValue())
                .limit(8)
                .collect(LinkedHashMap::new,
                        (m, e) -> m.put(e.getKey(), e.getValue()),
                        LinkedHashMap::putAll);
    }

    public synchronized void refresh() {
        tagNameMap = null;
        keywordMap = null;
    }

    private void loadIfNeeded() {
        if (keywordMap != null) {
            return;
        }
        synchronized (this) {
            if (keywordMap != null) {
                return;
            }
            List<Tag> tags = tagMapper.selectList(new LambdaQueryWrapper<Tag>().eq(Tag::getCategory, "SKILL"));
            Map<Long, String> names = new ConcurrentHashMap<>();
            Map<Long, List<String>> keywords = new LinkedHashMap<>();
            for (Tag tag : tags) {
                names.put(tag.getId(), tag.getName());
                List<String> words = new ArrayList<>();
                words.add(tag.getName().toLowerCase());
                List<String> alias = ALIASES.get(tag.getName());
                if (alias != null) {
                    words.addAll(alias);
                }
                keywords.put(tag.getId(), words);
            }
            tagNameMap = names;
            keywordMap = keywords;
        }
    }

    /**
     * 英文/数字关键词加边界判断，避免 "go" 命中 "google" 这类误伤
     */
    private boolean hit(String text, String word) {
        if (text.isEmpty() || word.isBlank()) {
            return false;
        }
        if (word.matches("[a-z0-9+#. ]+")) {
            int from = 0;
            while (true) {
                int idx = text.indexOf(word, from);
                if (idx < 0) {
                    return false;
                }
                boolean leftOk = idx == 0 || !isAsciiWordChar(text.charAt(idx - 1));
                int end = idx + word.length();
                boolean rightOk = end >= text.length() || !isAsciiWordChar(text.charAt(end));
                if (leftOk && rightOk) {
                    return true;
                }
                from = idx + 1;
            }
        }
        return text.contains(word);
    }

    private boolean isAsciiWordChar(char c) {
        return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9');
    }
}
