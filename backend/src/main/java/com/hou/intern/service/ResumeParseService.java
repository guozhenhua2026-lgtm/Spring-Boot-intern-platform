package com.hou.intern.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hou.intern.common.BizException;
import com.hou.intern.entity.Tag;
import com.hou.intern.llm.LlmClient;
import com.hou.intern.mapper.TagMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 简历识别。
 * <p>
 * 用户传一份简历上来，先抽出纯文字，再让模型按固定字段整理成 JSON，前端拿去做预览和确认。
 * 这里只负责“认出来”，不写库 —— 落库由用户点确认后走原来的简历保存接口，认错了随时能改。
 * <p>
 * 支持 PDF / Word（.docx）/ 纯文本三种。老版 .doc 是二进制复合文档，纯 Java 解不动，
 * 直接提示另存为，不硬猜。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeParseService {

    private final LlmClient llmClient;
    private final TagMapper tagMapper;
    private final ObjectMapper json = new ObjectMapper();

    private static final long MAX_SIZE = 6 * 1024 * 1024L;
    /** 简历给模型 8000 字足够，再长多半是附件杂项，切掉省 token */
    private static final int MAX_CHARS = 8000;

    private static final List<String> DEGREES = List.of("大专", "本科", "硕士", "博士");
    private static final List<String> GRADES = List.of("大一", "大二", "大三", "大四",
            "研一", "研二", "研三");

    /** 解析结果：draft 里的字段和简历页表单一一对应 */
    public record Parsed(String fileName, int textLength, String source,
                         Map<String, Object> fields,
                         List<Map<String, Object>> edus,
                         List<Map<String, Object>> exps,
                         List<Map<String, Object>> skills,
                         List<String> unmatchedSkills,
                         List<String> notes) {}

    public Parsed parse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BizException("请先选择一份简历文件");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new BizException("文件超过 6MB，简历一般不会这么大，确认一下选对了没");
        }
        String fileName = StringUtils.hasText(file.getOriginalFilename())
                ? file.getOriginalFilename() : "简历";
        String text;
        try {
            text = extractText(fileName, file.getBytes());
        } catch (BizException e) {
            throw e;
        } catch (Exception e) {
            log.warn("简历取文字失败 {}: {}", fileName, e.getMessage());
            throw new BizException("这份文件读不出来，可能加密了或者格式不对，换个 PDF 试试");
        }
        text = normalize(text);
        if (text.length() < 30) {
            throw new BizException("没从文件里读到文字。如果是扫描件或图片版简历，导出成文字版 PDF 再传");
        }
        if (text.length() > MAX_CHARS) {
            text = text.substring(0, MAX_CHARS);
        }

        List<String> notes = new ArrayList<>();
        JsonNode draft = askModel(text);
        String source = "LLM";
        if (draft == null) {
            draft = heuristic(text);
            source = "LOCAL";
            notes.add("模型这会儿没响应，下面这些是按关键词先认的，建议逐条核对。");
        }

        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("realName", text(draft, "realName"));
        fields.put("school", text(draft, "school"));
        fields.put("major", text(draft, "major"));
        fields.put("degree", pick(text(draft, "degree"), DEGREES));
        fields.put("grade", pick(text(draft, "grade"), GRADES));
        fields.put("expectCity", text(draft, "expectCity"));
        fields.put("expectPosition", text(draft, "expectPosition"));
        fields.put("expectSalaryMin", number(draft, "expectSalaryMin"));
        fields.put("expectSalaryMax", number(draft, "expectSalaryMax"));
        fields.put("expectDays", days(draft));
        fields.put("selfIntro", text(draft, "selfIntro"));

        List<Map<String, Object>> edus = rows(draft.path("edus"),
                List.of("school", "major", "degree", "startDate", "endDate", "description"));
        List<Map<String, Object>> exps = rows(draft.path("exps"),
                List.of("company", "position", "startDate", "endDate", "description", "experienceType"));
        for (var exp : exps) {
            if (!List.of("INTERNSHIP", "PROJECT").contains(exp.get("experienceType"))) {
                exp.put("experienceType", "UNCLASSIFIED");
            }
        }

        List<Map<String, Object>> skills = new ArrayList<>();
        List<String> unmatched = new ArrayList<>();
        matchSkills(draft.path("skills"), skills, unmatched);

        if (fields.get("realName") == null || ((String) fields.get("realName")).isEmpty()) {
            notes.add("没认出姓名，可能简历里没写或排版特殊，手动补一下。");
        }
        if (skills.isEmpty() && !unmatched.isEmpty()) {
            notes.add("认出的技能（" + String.join("、", unmatched) + "）不在技能库里，导入后手动选一下。");
        }

        return new Parsed(fileName, text.length(), source, fields, edus, exps,
                skills, unmatched, notes);
    }

    // ---------------------------------------------------------------
    // 取文字
    // ---------------------------------------------------------------
    private String extractText(String fileName, byte[] bytes) throws Exception {
        String name = fileName.toLowerCase(Locale.ROOT);
        if (name.endsWith(".pdf")) {
            return pdf(bytes);
        }
        if (name.endsWith(".docx")) {
            return docx(bytes);
        }
        if (name.endsWith(".txt") || name.endsWith(".md")) {
            return plain(bytes);
        }
        if (name.endsWith(".doc")) {
            throw new BizException("老版 .doc 读不了，用 Word 打开另存为 .docx 再传");
        }
        if (name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
            throw new BizException("图片简历暂时认不了，导出成 PDF 或 Word 再传");
        }
        throw new BizException("只支持 PDF、Word（.docx）、纯文本（.txt）三种格式");
    }

    private String pdf(byte[] bytes) throws Exception {
        try (PDDocument doc = PDDocument.load(new ByteArrayInputStream(bytes))) {
            if (doc.isEncrypted()) {
                throw new BizException("这份 PDF 有密码，先解开再传");
            }
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            return stripper.getText(doc);
        }
    }

    /** docx 就是个 zip，正文在 word/document.xml 里，按段落抽 w:t 就行，不必拉 POI */
    private String docx(byte[] bytes) throws Exception {
        String xml = null;
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if ("word/document.xml".equals(entry.getName())) {
                    xml = new String(zip.readAllBytes(), StandardCharsets.UTF_8);
                    break;
                }
            }
        }
        if (xml == null) {
            throw new BizException("这个 docx 里没找到正文，文件可能损坏了");
        }
        // 段落和换行先换成 \n，再把 <w:t> 里的文字拼起来
        String body = xml.replaceAll("(?i)</w:p>", "\n")
                .replaceAll("(?i)<w:br[^>]*/>", "\n")
                .replaceAll("(?i)<w:tab[^>]*/>", " ");
        Matcher m = Pattern.compile("(?is)<w:t[^>]*>(.*?)</w:t>").matcher(body);
        StringBuilder sb = new StringBuilder();
        int last = 0;
        while (m.find()) {
            // 段落标签之间的换行要保留，所以按位置补 \n
            String between = body.substring(last, m.start());
            long breaks = between.chars().filter(ch -> ch == '\n').count();
            if (breaks > 0 && sb.length() > 0 && sb.charAt(sb.length() - 1) != '\n') {
                sb.append('\n');
            }
            sb.append(unescape(m.group(1)));
            last = m.end();
        }
        return sb.toString();
    }

    private String plain(byte[] bytes) {
        String text = new String(bytes, StandardCharsets.UTF_8);
        // UTF-8 解出来全是问号，说明原本是 GBK
        if (text.indexOf('\uFFFD') >= 0) {
            text = new String(bytes, java.nio.charset.Charset.forName("GBK"));
        }
        return text;
    }

    private static String unescape(String s) {
        return s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"")
                .replace("&apos;", "'").replace("&amp;", "&");
    }

    /** 去掉多余空格、连续空行，PDF 抽出来常有大量孤立字符 */
    private String normalize(String text) {
        if (text == null) {
            return "";
        }
        return text.replace('\u00A0', ' ').replace("\r\n", "\n").replace('\r', '\n')
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    // ---------------------------------------------------------------
    // 交给模型整理
    // ---------------------------------------------------------------
    private JsonNode askModel(String text) {
        if (!llmClient.available()) {
            return null;
        }
        String system = """
                你是简历解析助手。把用户给的简历正文整理成 JSON，只输出 JSON，不要解释、不要代码块围栏。
                字段如下，认不出来的填空字符串或空数组，绝对不要编造：
                {
                  "realName":"", "school":"", "major":"", "degree":"", "grade":"",
                  "expectCity":"", "expectPosition":"", "expectSalaryMin":0, "expectSalaryMax":0,
                  "expectDays":0, "selfIntro":"",
                  "skills":["Java","Spring Boot"],
                  "edus":[{"school":"","major":"","degree":"","startDate":"","endDate":"","description":""}],
                  "exps":[{"experienceType":"","company":"","position":"","startDate":"","endDate":"","description":""}]
                }
                要求：
                1. degree 只能是 大专/本科/硕士/博士 之一；grade 只能是 大一/大二/大三/大四/研一/研二/研三 之一，
                   从入学年份和毕业年份推算，算不出来就留空。
                2. 日期统一写成 YYYY.MM，例如 2024.07；只有年份就写 YYYY。
                3. skills 只放技术、工具、方法类名词，去重，最多 12 个，不要放“沟通能力”这种软素质。
                4. 按原简历章节和内容区分经历，实习经历标记 INTERNSHIP，项目经历标记 PROJECT，无法判断标记 UNCLASSIFIED。company 写公司或项目名，同一段经历只列一次。
                5. selfIntro 提取原文的自我评价或自我介绍，保留原意。未填写则留空。
                6. expectSalaryMin/Max 是日薪（元），简历没写就填 0；expectDays 是每周可实习天数，没写就填 0。
                """;
        String resp = llmClient.chat(system, text);
        if (!StringUtils.hasText(resp)) {
            return null;
        }
        try {
            int start = resp.indexOf('{');
            int end = resp.lastIndexOf('}');
            if (start < 0 || end <= start) {
                return null;
            }
            return json.readTree(resp.substring(start, end + 1));
        } catch (Exception e) {
            log.warn("简历 JSON 解析失败: {}", e.getMessage());
            return null;
        }
    }

    /** 模型不可用时的兜底：正则捞姓名、学校、电话这类格式固定的信息 */
    private JsonNode heuristic(String text) {
        var node = json.createObjectNode();
        Matcher school = Pattern.compile("([\\u4e00-\\u9fa5]{2,10}(?:大学|学院|学校))").matcher(text);
        if (school.find()) {
            node.put("school", school.group(1));
        }
        Matcher major = Pattern.compile("(计算机科学与技术|软件工程|人工智能|数据科学|信息安全|"
                + "电子信息|通信工程|自动化|数学|统计学|信息管理|电子商务|数字媒体)").matcher(text);
        if (major.find()) {
            node.put("major", major.group(1));
        }
        for (String degree : DEGREES) {
            if (text.contains(degree)) {
                node.put("degree", degree);
                break;
            }
        }
        node.putArray("skills");
        node.putArray("edus");
        node.putArray("exps");
        return node;
    }

    // ---------------------------------------------------------------
    // 字段清洗
    // ---------------------------------------------------------------
    private String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) {
            return "";
        }
        String s = value.asText("").trim();
        // 模型偶尔会把“未提及”当值填进来
        if (s.matches("(?i)null|无|未知|未提及|未提供|n/?a|-+")) {
            return "";
        }
        return s.length() > 500 ? s.substring(0, 500) : s;
    }

    private String pick(String value, List<String> allowed) {
        if (!StringUtils.hasText(value)) {
            return "";
        }
        for (String item : allowed) {
            if (value.contains(item)) {
                return item;
            }
        }
        return value.length() <= 6 ? value : "";
    }

    private int number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isNumber()) {
            return Math.max(0, Math.min(value.asInt(), 5000));
        }
        try {
            return Math.max(0, Math.min(Integer.parseInt(value.asText("0").replaceAll("\\D", "")), 5000));
        } catch (Exception e) {
            return 0;
        }
    }

    private int days(JsonNode node) {
        int d = number(node, "expectDays");
        return d > 7 ? 0 : d;
    }

    private List<Map<String, Object>> rows(JsonNode array, List<String> keys) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (!array.isArray()) {
            return out;
        }
        for (JsonNode item : array) {
            Map<String, Object> row = new LinkedHashMap<>();
            boolean hasContent = false;
            for (String key : keys) {
                String value = text(item, key);
                row.put(key, value);
                if (StringUtils.hasText(value) && !"description".equals(key) && !"experienceType".equals(key)) {
                    hasContent = true;
                }
            }
            if (hasContent) {
                out.add(row);
            }
        }
        return out;
    }

    /**
     * 把模型认出的技能名对到技能库上。
     * <p>
     * 只有对上了 id 才能参与匹配打分，对不上的返回给前端让用户手动选。
     */
    private void matchSkills(JsonNode array, List<Map<String, Object>> matched, List<String> unmatched) {
        if (!array.isArray()) {
            return;
        }
        List<Tag> tags = tagMapper.selectList(null);
        Map<String, Tag> byName = new LinkedHashMap<>();
        for (Tag tag : tags) {
            byName.put(tag.getName().toLowerCase(Locale.ROOT), tag);
        }
        for (JsonNode item : array) {
            String name = item.asText("").trim();
            if (name.length() < 1 || name.length() > 20) {
                continue;
            }
            Tag tag = byName.get(name.toLowerCase(Locale.ROOT));
            if (tag == null) {
                String lower = name.toLowerCase(Locale.ROOT);
                for (Tag candidate : tags) {
                    String tagName = candidate.getName().toLowerCase(Locale.ROOT);
                    if (tagName.contains(lower) || lower.contains(tagName)) {
                        tag = candidate;
                        break;
                    }
                }
            }
            if (tag == null) {
                if (!unmatched.contains(name)) {
                    unmatched.add(name);
                }
                continue;
            }
            final Tag hit = tag;
            boolean exists = matched.stream().anyMatch(m -> m.get("id").equals(hit.getId()));
            if (!exists) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", hit.getId());
                row.put("name", hit.getName());
                matched.add(row);
            }
        }
    }
}
