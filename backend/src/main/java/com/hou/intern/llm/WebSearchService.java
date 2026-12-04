package com.hou.intern.llm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.parser.Parser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BiFunction;

/**
 * 联网搜索。
 * <p>
 * 对话里给模型补一份“平台库之外”的信息：公司招聘时间、面经、口碑、行情。
 * <p>
 * 两条通道：
 * 1. 有 key 就走搜索 API（智谱 / 博查），结果稳定、摘要完整，这是首选；
 * 2. 没 key 就去解析结果页，主力是必应的 RSS 输出（XML 格式，不会因为改版整段失效），
 *    再拿搜狗 / 360 / 百度 / 神马 兜底 —— 这几家对同一台机器反复请求会直接甩验证码页。
 * <p>
 * 抓取通道有两个关键经验，写在 {@link #variants(String)} 和 {@link #relevant} 里：
 * 查询词要砍到两三个核心词（必应对整句中文会退化成品牌词），相关性要按「命中词 + 是否招聘话题」打分。
 * <p>
 * 另外结果缓存 10 分钟，同一句话反复问不会重复请求；任何异常都只返回空列表，绝不让联网问题打断对话主流程。
 */
@Slf4j
@Service
public class WebSearchService {

    /** 一条搜索结果。site 是给人看的站点名，url 必须能直接打开 */
    public record Hit(String title, String url, String site, String snippet) {}

    private record Cached(List<Hit> hits, long at) {}

    private static final String UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    private static final long TTL_MS = 10 * 60 * 1000L;
    private static final int CACHE_MAX = 200;
    private static final int MAX_QUERY = 60;

    /** 摘要里混进来的页面内联数据尾巴，例如 }],"clamp":2}], */
    private static final String[] JUNK = { "\"}]", "}],", "],\"", "\",\"clamp", "\"clamp\"", "{\"", "}", "]" };

    /** 命中这些就认定是被反爬拦了，换下一家引擎 */
    private static final String[] BLOCKED = { "seccaptcha", "wappass", "antispider",
            "请输入验证码", "安全验证", "unusual traffic" };

    /** 疑问词、时间词、导航词：对检索没帮助，反而是必应把整句降级成品牌词的诱因 */
    private static final String[] META = { "什么时候", "什么时间", "何时", "几月", "开启", "开始",
            "截止", "时间", "官网", "入口", "网址", "怎么样", "如何", "哪些", "哪个", "有没有", "吗", "呢" };

    /** 实质内容词：出现任意一个，才认为这条结果真在聊实习招聘，而不是品牌首页 */
    private static final String[] CORE = { "实习", "校招", "秋招", "春招", "面经", "内推",
            "投递", "简历", "笔试", "面试", "岗位", "offer", "hc" };

    /** 切词用的话题词，长的排前面，不然「暑期实习」会先被「实习」截断 */
    private static final String[] TOPIC_SPLIT = { "暑期实习", "暑假实习", "寒假实习", "日常实习",
            "校园招聘", "实习生", "校招", "秋招", "春招", "实习", "招聘", "面经", "内推",
            "投递", "简历", "笔试", "面试", "岗位" };

    @Value("${search.enabled:true}")
    private boolean enabled;

    /** 有搜索 API 的 key 就走 API，稳定；没有才去解析结果页 */
    @Value("${search.zhipu-key:}")
    private String zhipuKey;

    @Value("${search.bocha-key:}")
    private String bochaKey;

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .build();

    private final Map<String, Cached> cache = new ConcurrentHashMap<>();
    /** 引擎被封后的冷却时间，避免越试越黑 */
    private final Map<String, Long> cooldown = new ConcurrentHashMap<>();
    private final ObjectMapper json = new ObjectMapper();

    private static final long COOLDOWN_MS = 5 * 60 * 1000L;

    public boolean enabled() {
        return enabled;
    }

    public List<Hit> search(String query, int limit) {
        if (!enabled || !StringUtils.hasText(query)) {
            return List.of();
        }
        String q = query.trim();
        if (q.length() > MAX_QUERY) {
            q = q.substring(0, MAX_QUERY);
        }
        int size = Math.min(Math.max(limit, 1), 6);

        Cached hit = cache.get(q);
        if (hit != null && System.currentTimeMillis() - hit.at() < TTL_MS) {
            return hit.hits();
        }

        List<Hit> results = apiSearch(q, size);
        if (results.isEmpty()) {
            results = scrapeSearch(q, size);
        }

        put(q, results);
        return results;
    }

    // ---------------------------------------------------------------
    // 一、有 key 的搜索 API（智谱 / 博查）
    // ---------------------------------------------------------------
    private List<Hit> apiSearch(String q, int limit) {
        if (StringUtils.hasText(zhipuKey)) {
            List<Hit> hits = zhipu(q, limit);
            if (!hits.isEmpty()) {
                return hits;
            }
        }
        if (StringUtils.hasText(bochaKey)) {
            List<Hit> hits = bocha(q, limit);
            if (!hits.isEmpty()) {
                return hits;
            }
        }
        return List.of();
    }

    /** 智谱 Web Search：POST /api/paas/v4/web_search，返回 search_result[] */
    private List<Hit> zhipu(String q, int limit) {
        try {
            String body = json.writeValueAsString(Map.of(
                    "search_engine", "search_std",
                    "search_query", q,
                    "count", Math.min(limit, 10),
                    "content_size", "medium"));
            JsonNode root = postJson("https://open.bigmodel.cn/api/paas/v4/web_search", zhipuKey, body);
            List<Hit> out = new ArrayList<>();
            for (JsonNode item : root.path("search_result")) {
                String url = item.path("link").asText("");
                String title = clean(item.path("title").asText(""));
                if (!usable(url, title)) {
                    continue;
                }
                out.add(new Hit(title, url, site(url),
                        trim(clean(item.path("content").asText("")), 150)));
                if (out.size() >= limit) {
                    break;
                }
            }
            log.debug("智谱搜索命中 {} 条", out.size());
            return out;
        } catch (Exception e) {
            log.warn("智谱搜索失败: {}", e.getMessage());
            return List.of();
        }
    }

    /** 博查 Web Search：POST /v1/web-search，返回 data.webPages.value[] */
    private List<Hit> bocha(String q, int limit) {
        try {
            String body = json.writeValueAsString(Map.of(
                    "query", q,
                    "count", Math.min(limit, 10),
                    "summary", true));
            JsonNode root = postJson("https://api.bochaai.com/v1/web-search", bochaKey, body);
            List<Hit> out = new ArrayList<>();
            for (JsonNode item : root.path("data").path("webPages").path("value")) {
                String url = item.path("url").asText("");
                String title = clean(item.path("name").asText(""));
                if (!usable(url, title)) {
                    continue;
                }
                String snippet = item.path("summary").asText("");
                if (!StringUtils.hasText(snippet)) {
                    snippet = item.path("snippet").asText("");
                }
                out.add(new Hit(title, url, site(url), trim(clean(snippet), 150)));
                if (out.size() >= limit) {
                    break;
                }
            }
            log.debug("博查搜索命中 {} 条", out.size());
            return out;
        } catch (Exception e) {
            log.warn("博查搜索失败: {}", e.getMessage());
            return List.of();
        }
    }

    private JsonNode postJson(String url, String key, String body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + key)
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> response = http.send(request,
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() != 200) {
            throw new IllegalStateException("HTTP " + response.statusCode() + " " + trim(response.body(), 120));
        }
        return json.readTree(response.body());
    }

    // ---------------------------------------------------------------
    // 二、没有 key 时解析结果页
    // ---------------------------------------------------------------
    private List<Hit> scrapeSearch(String q, int limit) {
        // 主力：必应 RSS。原句和砍短后的查询都跑一遍，再合并按命中词数排序 ——
        // 只试一个变体的话，原句往往只能捞到「官网首页」这种弱相关结果，就把后面真正对口的挡掉了。
        Map<String, Hit> byUrl = new LinkedHashMap<>();
        Map<String, Integer> scores = new HashMap<>();
        for (String variant : variants(q)) {
            List<String> keys = keys(variant);
            List<Hit> raw = bingRss(variant, limit * 2);
            List<Hit> relevant = relevant(raw, variant);
            log.debug("必应RSS 查询「{}」命中 {} 条，相关 {} 条：{}", variant, raw.size(), relevant.size(),
                    raw.stream().map(Hit::title).toList());
            for (Hit h : relevant) {
                int score = score(h, keys);
                Integer old = scores.get(h.url());
                if (old == null || score > old) {
                    byUrl.put(h.url(), h);
                    scores.put(h.url(), score);
                }
            }
        }
        if (!byUrl.isEmpty()) {
            List<Hit> sorted = new ArrayList<>(byUrl.values());
            sorted.sort((a, b) -> Integer.compare(scores.get(b.url()), scores.get(a.url())));
            return sorted.size() > limit ? sorted.subList(0, limit) : sorted;
        }

        List<Hit> results = List.of();
        for (Provider provider : PROVIDERS) {
            Long until = cooldown.get(provider.name());
            if (until != null && System.currentTimeMillis() < until) {
                continue;
            }
            List<Hit> hits = provider.search().apply(q, limit);
            List<Hit> relevant = relevant(hits, q);
            log.debug("引擎 {} 命中 {} 条，相关 {} 条", provider.name(), hits.size(), relevant.size());
            // 一条相关结果，胜过五条“官网首页 / 品牌导航”。全都不相关就换下一家引擎
            if (!relevant.isEmpty()) {
                results = relevant;
                break;
            }
            // 抓空多半是被拦了，让这家歇五分钟再试
            cooldown.put(provider.name(), System.currentTimeMillis() + COOLDOWN_MS);
        }
        return results;
    }

    /**
     * 把查询砍成必应能消化的样子。
     * <p>
     * 必应处理中文长句时会把整句降级成品牌词：搜「字节跳动 2026 暑期实习 开启时间」，
     * 一页全是字节跳动官网、「字节」百度百科、CSDN 的 bit/byte 换算文章；
     * 砍成「字节跳动 暑期实习」之后，知乎的暑期实习攻略、实习僧的招聘页才浮上来。
     * 所以第二版查询去掉年份和「什么时候 / 开启 / 官网」这类疑问和时间词，最多留三个词。
     */
    private static List<String> variants(String query) {
        List<String> out = new ArrayList<>();
        out.add(query);
        List<String> tokens = tokens(query);
        if (tokens.isEmpty()) {
            return out;
        }
        String shortQuery = String.join(" ", tokens.subList(0, Math.min(tokens.size(), 3)));
        if (!shortQuery.equals(query)) {
            out.add(shortQuery);
        }
        return out;
    }

    private static List<String> keys(String query) {
        return tokens(query);
    }

    /**
     * 把查询切成能在结果里比对的关键词。
     * <p>
     * 模型给的经常是一整句没有空格的中文，甚至是黏在一起的一个词（「字节跳动2026暑期实习开启时间」）。
     * 整串丢给必应，它只会认「字节跳动」这个品牌，返回一页官网和「字节」百科。
     * 所以先按空格和「和 / 与 / 的」这类连接词切开，再削掉疑问词和时间词，
     * 最后在「暑期实习 / 招聘 / 面经」这类话题词处把主体和话题分开 —— 必应要的是「字节跳动 暑期实习」这种两三个词的短语。
     */
    private static List<String> tokens(String query) {
        List<String> tokens = new ArrayList<>();
        for (String raw : query.split("[\\s,，。、和与及跟的/?!？！]+")) {
            String token = raw.trim();
            for (String meta : META) {
                token = token.replace(meta, "");
            }
            for (String part : splitByTopic(token)) {
                String cleaned = part.replaceFirst("^20\\d{2}", "").replaceAll("\\d+$", "").trim();
                if (cleaned.length() >= 2 && !tokens.contains(cleaned)) {
                    tokens.add(cleaned);
                }
            }
        }
        return tokens;
    }

    /** 在第一个话题词处切开，「字节跳动2026暑期实习」→「字节跳动」「暑期实习」 */
    private static List<String> splitByTopic(String token) {
        List<String> out = new ArrayList<>();
        if (token.length() <= 4) {
            out.add(token);
            return out;
        }
        for (String word : TOPIC_SPLIT) {
            int at = token.indexOf(word);
            if (at > 0) {
                out.add(token.substring(0, at));
                out.add(word);
                return out;
            }
        }
        out.add(token);
        return out;
    }

    /**
     * 按「关键词覆盖率 + 是否招聘话题」打分筛结果。
     * <p>
     * 引擎对「网易 暑期实习」这种查询，经常整页都是网易官网、163 邮箱、网易云音乐 —— 对本系统毫无信息量。
     * 规则是只要命中一个检索词、并且正文里带招聘/实习类字眼就算相关，命中两个词以上的排前面：
     * 「字节跳动招聘官网」留，「字节_百度百科」这种只碰上一个泛词的丢掉。
     */
    private static List<Hit> relevant(List<Hit> hits, String query) {
        List<String> keys = keys(query);
        if (keys.isEmpty()) {
            return hits;
        }
        List<Hit> out = new ArrayList<>();
        List<Integer> scores = new ArrayList<>();
        for (Hit h : hits) {
            int matched = score(h, keys);
            if (matched == 0) {
                continue;
            }
            String text = h.title() + " " + h.snippet() + " " + h.site();
            // 硬性门槛：必须真聊到实习/招聘批次，光命中品牌名不算
            // （「网易新闻」页脚写着「招聘信息」，以前就是靠这四个字混进来的）
            if (!hasCore(text)) {
                continue;
            }
            // 单检索词（「暑期实习」这类）命中一个就算；多检索词要求覆盖两个以上，
            // 不然「字节跳动 + 暑期实习」只要出现品牌名的页面全都能过
            if (keys.size() > 1 && matched < 2) {
                continue;
            }
            // 命中的词多的排前面，同分时保留引擎原本的顺序（它自己也有排序逻辑）
            int at = 0;
            while (at < scores.size() && scores.get(at) >= matched) {
                at++;
            }
            scores.add(at, matched);
            out.add(at, h);
        }
        return out;
    }

    /** 这条结果覆盖了几个检索词 */
    private static int score(Hit h, List<String> keys) {
        String text = h.title() + " " + h.snippet() + " " + h.site();
        int matched = 0;
        for (String key : keys) {
            if (text.contains(key)) {
                matched++;
            }
        }
        return matched;
    }

    /** 实质内容词：谈招聘批次、投递流程的词。只有这些出现了，这条结果才算有信息量 */
    private static boolean hasCore(String text) {
        for (String word : CORE) {
            if (text.contains(word)) {
                return true;
            }
        }
        return false;
    }

    private record Provider(String name, BiFunction<String, Integer, List<Hit>> search) {}

    /**
     * HTML 解析兜底，顺序是实测调出来的：
     * 神马（移动端）偶尔能用且链接直给；搜狗时好时坏，经常只回空壳；
     * 360 和百度对反复请求直接甩验证页，所以垫底 —— 前面的必应 RSS 拿不到结果时才轮到它们。
     */
    private final List<Provider> PROVIDERS = List.of(
            new Provider("神马", this::shenma),
            new Provider("搜狗", this::sogou),
            new Provider("360", this::so360),
            new Provider("百度", this::baidu)
    );

    /** 必应 RSS：format=rss 走的是同一套索引，但输出是干净的 XML，不用担心改版 */
    private List<Hit> bingRss(String q, int limit) {
        Document doc = fetchXml("https://cn.bing.com/search?format=rss&q=" + enc(q), "https://cn.bing.com/");
        if (doc == null) {
            return List.of();
        }
        List<Hit> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (Element item : doc.select("item")) {
            if (out.size() >= limit) {
                break;
            }
            Element titleEl = item.selectFirst("title");
            Element linkEl = item.selectFirst("link");
            Element descEl = item.selectFirst("description");
            String title = clean(titleEl == null ? "" : titleEl.text());
            String url = linkEl == null ? "" : linkEl.text().trim();
            String desc = clean(descEl == null ? "" : descEl.text());
            if (!usable(url, title) || !seen.add(site(url) + "|" + title)) {
                continue;
            }
            out.add(new Hit(title, url, site(url), trim(desc, 150)));
        }
        return out;
    }

    // ---------------------------------------------------------------
    // 神马（360 移动端）：div.res-list，真实链接在 data-pcurl
    // ---------------------------------------------------------------
    private List<Hit> shenma(String q, int limit) {
        Document doc = fetch("https://m.so.com/s?q=" + enc(q), "https://m.so.com/");
        if (doc == null) {
            return List.of();
        }
        List<Hit> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (Element block : doc.select("div.res-list")) {
            if (out.size() >= limit) {
                break;
            }
            // og 是广告位，标题上方带「广告」角标
            if (block.className().contains(" og") || block.text().startsWith("广告")) {
                continue;
            }
            Element h3 = block.selectFirst("h3");
            if (h3 == null) {
                continue;
            }
            String url = block.attr("data-pcurl").trim();
            if (url.isEmpty()) {
                url = jumpTarget(block.selectFirst("a[href*=jump]"));
            }
            String title = clean(h3.text());
            if (!usable(url, title) || !seen.add(site(url) + "|" + title)) {
                continue;
            }
            Element summary = block.selectFirst(".summary, .res-con");
            Element siteName = block.selectFirst(".res-site-name");
            String site = siteName != null && StringUtils.hasText(siteName.text())
                    ? clean(siteName.text()) : site(url);
            out.add(new Hit(title, url, site, snippet(summary, title)));
        }
        return out;
    }

    /** 从 /jump?u=<编码后的真实地址> 里把真实地址解出来 */
    private static String jumpTarget(Element a) {
        if (a == null) {
            return "";
        }
        String href = a.attr("href");
        try {
            String query = URI.create(href.startsWith("http") ? href : "https://m.so.com" + href).getRawQuery();
            if (query == null) {
                return "";
            }
            for (String pair : query.split("&")) {
                if (pair.startsWith("u=")) {
                    return java.net.URLDecoder.decode(pair.substring(2), StandardCharsets.UTF_8);
                }
            }
        } catch (Exception ignored) {
            // 解不出来就当没有，交给上层跳过
        }
        return "";
    }

    // ---------------------------------------------------------------
    // 360：li.res-list > h3 > a[data-mdurl]，摘要 p.res-desc
    // ---------------------------------------------------------------
    private List<Hit> so360(String q, int limit) {
        Document doc = fetch("https://www.so.com/s?q=" + enc(q), "https://www.so.com/");
        if (doc == null) {
            return List.of();
        }
        List<Hit> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (Element block : doc.select("li.res-list")) {
            if (out.size() >= limit) {
                break;
            }
            Element a = block.selectFirst("h3 a");
            if (a == null) {
                continue;
            }
            String url = a.attr("data-mdurl").trim();
            if (url.isEmpty()) {
                url = absolute(a.attr("href"), "https://www.so.com", "so.com/link");
            }
            String title = clean(a.text());
            if (!usable(url, title) || !seen.add(site(url) + "|" + title)) {
                continue;
            }
            Element desc = block.selectFirst("p.res-desc");
            out.add(new Hit(title, url, site(url), snippet(desc, title)));
        }
        return out;
    }

    // ---------------------------------------------------------------
    // 搜狗：div.vrwrap > h3 > a，部分结果是 /link? 跳转
    // ---------------------------------------------------------------
    private List<Hit> sogou(String q, int limit) {
        Document doc = fetch("https://www.sogou.com/web?query=" + enc(q), "https://www.sogou.com/");
        if (doc == null) {
            return List.of();
        }
        List<Hit> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (Element block : doc.select("div.vrwrap, div.rb")) {
            if (out.size() >= limit) {
                break;
            }
            Element a = block.selectFirst("h3 a");
            if (a == null) {
                continue;
            }
            String url = absolute(a.attr("href"), "https://www.sogou.com", "sogou.com/link");
            String title = clean(a.text());
            if (!usable(url, title) || !seen.add(site(url) + "|" + title)) {
                continue;
            }
            Element desc = block.selectFirst(".str_info, .fz-mid, .space-txt, .str-text-info");
            out.add(new Hit(title, url, site(url), snippet(desc, title)));
        }
        if (out.isEmpty()) {
            log.debug("搜狗结构探测 vrwrap={} rb={} h3={}",
                    doc.select("div.vrwrap").size(), doc.select("div.rb").size(), doc.select("h3").size());
        }
        return out;
    }

    // ---------------------------------------------------------------
    // 百度：div.result，真实链接在 mu 属性
    // ---------------------------------------------------------------
    private List<Hit> baidu(String q, int limit) {
        Document doc = fetch("https://www.baidu.com/s?ie=utf-8&rn=10&wd=" + enc(q), "https://www.baidu.com/");
        if (doc == null) {
            return List.of();
        }
        List<Hit> out = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (Element block : doc.select("div.result, div.result-op")) {
            if (out.size() >= limit) {
                break;
            }
            Element h3 = block.selectFirst("h3");
            if (h3 == null || block.className().contains("ec_result")) {
                continue;
            }
            // 广告位没有真实 mu，标题上方带「广告」角标
            if (block.text().startsWith("广告")) {
                continue;
            }
            String url = block.attr("mu").trim();
            if (url.isEmpty()) {
                Element a = h3.selectFirst("a");
                url = a == null ? "" : a.absUrl("href");
            }
            String title = clean(h3.text());
            if (!usable(url, title) || !seen.add(site(url) + "|" + title)) {
                continue;
            }
            Element desc = block.selectFirst("[class*=content-right], [class*=c-abstract], [class*=content-abstract]");
            out.add(new Hit(title, url, site(url), snippet(desc, title)));
        }
        return out;
    }

    // ---------------------------------------------------------------
    // 必应已经走 RSS 通道（见 bingRss），不再解析 li.b_algo 的 HTML
    // ---------------------------------------------------------------

    // ---------------------------------------------------------------
    // 抓取与清洗
    // ---------------------------------------------------------------
    /**
     * 抓页面。走 jsoup 的 HTTP/1.1 连接而不是 java.net.http ——
     * 360、百度这类站点对 HTTP/2 长连接和 TLS 指纹敏感，用 java.net.http 直接请求会被丢进验证页；
     * 另外这几次会按 UA 回 GBK 页面，jsoup 会按 meta charset 自己判断，不用手动猜编码。
     */
    private Document fetch(String url, String referer) {
        return fetch(url, referer, null);
    }

    /** RSS/XML 通道：必须用 xml 解析器，默认的 HTML 解析器会把 <item> 揉成奇怪的节点 */
    private Document fetchXml(String url, String referer) {
        return fetch(url, referer, Parser.xmlParser());
    }

    private Document fetch(String url, String referer, Parser parser) {
        Document doc;
        try {
            var connection = Jsoup.connect(url)
                    .userAgent(UA)
                    .referrer(referer)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                    .header("Accept-Language", "zh-CN,zh;q=0.9")
                    .timeout(9000)
                    .maxBodySize(3 * 1024 * 1024)
                    .ignoreContentType(true)
                    .ignoreHttpErrors(true);
            if (parser != null) {
                connection.parser(parser);
            }
            doc = connection.get();
        } catch (Exception e) {
            log.debug("搜索请求失败 {}: {}", url, e.getMessage());
            return null;
        }

        String title = doc.title() == null ? "" : doc.title();
        String head = doc.head() == null ? "" : doc.head().html();
        for (String mark : BLOCKED) {
            if (title.contains(mark) || head.contains(mark)) {
                log.debug("命中反爬，跳过 {}（标题「{}」）", url, title);
                return null;
            }
        }
        return doc;
    }

    /** 优先取正文容器，取不到就用整块文本剪掉标题，再去掉开头的日期 */
    private String snippet(Element block, String title) {
        if (block == null) {
            return "";
        }
        String text = block.text();
        if (title.length() > 6 && text.startsWith(title)) {
            text = text.substring(title.length());
        }
        text = text.replaceFirst("^\\s*\\d{4}年\\d{1,2}月\\d{1,2}日\\s*[-–—]?\\s*", "");
        return trim(clean(text), 150);
    }

    /** 相对跳转链接拼成绝对地址；直连链接原样返回 */
    private static String absolute(String href, String base, String redirectMark) {
        if (!StringUtils.hasText(href)) {
            return "";
        }
        String value = href.trim();
        if (value.startsWith("//")) {
            return "https:" + value;
        }
        if (value.startsWith("/")) {
            return base + value;
        }
        if (value.contains(redirectMark)) {
            return "";
        }
        return value;
    }

    private String clean(String raw) {
        if (raw == null) {
            return "";
        }
        String s = raw.replace("&nbsp;", " ").replace("&ensp;", " ").replace("&quot;", "\"")
                .replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">");
        s = s.replaceAll("\\s+", " ").trim();
        for (String junk : JUNK) {
            int at = s.indexOf(junk);
            if (at > 20) {
                s = s.substring(0, at);
            }
        }
        return s.trim();
    }

    private static String trim(String text, int limit) {
        if (text == null) {
            return "";
        }
        return text.length() <= limit ? text : text.substring(0, limit) + "…";
    }

    private static boolean usable(String url, String title) {
        return StringUtils.hasText(url)
                && url.startsWith("http")
                && StringUtils.hasText(title)
                && title.length() >= 2
                && !url.contains("javascript:")
                && !url.contains("so.com/link")
                && !url.contains("sogou.com/link")
                && !url.contains("baidu.com/link")
                && !url.contains("bing.com/aclick");
    }

    private static String site(String url) {
        try {
            String host = URI.create(url).getHost();
            if (host == null) {
                return "网页";
            }
            return host.startsWith("www.") ? host.substring(4) : host;
        } catch (Exception e) {
            return "网页";
        }
    }

    private static String enc(String q) {
        return URLEncoder.encode(q, StandardCharsets.UTF_8);
    }

    private void put(String q, List<Hit> hits) {
        if (cache.size() > CACHE_MAX) {
            long now = System.currentTimeMillis();
            cache.entrySet().removeIf(e -> now - e.getValue().at() > TTL_MS);
            if (cache.size() > CACHE_MAX) {
                cache.clear();
            }
        }
        cache.put(q, new Cached(hits, now()));
    }

    private static long now() {
        return System.currentTimeMillis();
    }
}
