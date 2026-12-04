package com.hou.intern.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.NullNode;
import com.hou.intern.dto.CodeRunRequest;
import com.hou.intern.vo.CodeRunResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 在线编程判题。
 *
 * 支持的语言都走「本机真实执行」：
 *  - JavaScript：浏览器 Worker（前端直接跑，不经过这里）
 *  - Python：写临时文件，每个用例一次进程，stdin 传 JSON 参数，stdout 取 JSON 结果
 *  - SQL：在 MySQL 里执行用户语句，取最后一条查询的结果集和期望比对
 *  - Shell：bash 执行脚本，stdin 传输入，比对标准输出
 *  - Java：javac 编译，有 main 时运行并按输出比对，没 main 只报编译结果
 *
 * 不支持的语言（本机没装编译器/仿真器）会返回明确原因，而不是笼统的「未接入」。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CodeRunService {

    private final ObjectMapper objectMapper;
    private final DataSource dataSource;

    private static final int TIMEOUT_SECONDS = 6;

    private static final Pattern JAVA_CLASS = Pattern.compile("(?:public\\s+)?(?:final\\s+)?class\\s+(\\w+)");
    private static final Pattern CREATE_TABLE = Pattern.compile("(?i)create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?`?(\\w+)`?");

    /* ────────────────────────── 语言探测 ────────────────────────── */

    private volatile Map<String, Object> cachedLanguages;
    private volatile long cachedAt;

    public Map<String, Object> languages() {
        long now = System.currentTimeMillis();
        if (cachedLanguages != null && now - cachedAt < 60_000) {
            return cachedLanguages;
        }
        boolean python = available("python", "--version") || available("python3", "--version");
        boolean java = available("javac", "-version") && available("java", "-version");
        String shellPath = shellExecutable();
        boolean shell = shellPath != null;
        boolean cpp = available("g++", "--version");
        boolean verilog = available("iverilog", "-V");
        boolean node = available("node", "--version");

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("javascript", entry(node, "浏览器直接运行", true));
        map.put("python", entry(python, python ? "本机 Python 执行" : "本机未安装 python", python));
        map.put("java", entry(java, java ? "本机 javac 编译" : "本机未找到 javac", java));
        map.put("sql", entry(true, "在项目数据库里执行", true));
        map.put("shell", entry(shell, shell ? "本机 bash 执行" : "本机未找到 bash", shell));
        map.put("cpp", entry(false, cpp ? "已装 g++，但 C++ 判题还没实现" : "本机未安装 g++，无法编译 C++", false));
        map.put("verilog", entry(false, verilog ? "已装 iverilog，但 Verilog 判题还没实现" : "本机未安装 iverilog，无法仿真 Verilog", false));
        cachedLanguages = map;
        cachedAt = now;
        return map;
    }

    private Map<String, Object> entry(boolean enabled, String note, boolean judge) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("enabled", enabled);
        item.put("judge", judge);
        item.put("note", note);
        return item;
    }

    /**
     * 找可用的 bash。Windows 上 System32\bash.exe 是 WSL 的，未安装 WSL 时会直接失败，
     * 所以候选要挨个试一遍，最后才认 PATH 里的 bash。
     */
    private String shellExecutable() {
        for (String candidate : shellCandidates()) {
            if (Files.isRegularFile(Path.of(candidate)) || "bash".equals(candidate)) {
                if (available(candidate, "--version")) {
                    return candidate;
                }
            }
        }
        return null;
    }

    private List<String> shellCandidates() {
        List<String> list = new ArrayList<>();
        list.add("bash");
        list.add("C:/Program Files/Git/bin/bash.exe");
        list.add("C:/Program Files (x86)/Git/bin/bash.exe");
        list.add("C:/Program Files/Git/usr/bin/bash.exe");
        list.addAll(findBash(System.getProperty("user.home") + "/.workbuddy/binaries/PortableGit"));
        String localAppData = System.getenv("LOCALAPPDATA");
        if (localAppData != null) {
            list.addAll(findBash(localAppData + "/Programs/Git"));
        }
        return list;
    }

    private List<String> findBash(String root) {
        List<String> list = new ArrayList<>();
        Path dir = Path.of(root);
        if (!Files.isDirectory(dir)) {
            return list;
        }
        try (var stream = Files.walk(dir, 5)) {
            stream.filter(Files::isRegularFile)
                    .filter(path -> path.getFileName().toString().equalsIgnoreCase("bash.exe"))
                    .filter(path -> {
                        String normalized = path.toString().replace('\\', '/');
                        return normalized.contains("/bin/bash.exe");
                    })
                    .sorted((a, b) -> a.toString().compareToIgnoreCase(b.toString()))
                    .forEach(path -> list.add(path.toString().replace('\\', '/')));
        } catch (Exception ignored) {
            // 目录不可读就当没找到
        }
        return list;
    }

    private boolean available(String... command) {
        try {
            ProcessBuilder builder = new ProcessBuilder(command);
            builder.redirectErrorStream(true);
            builder.redirectOutput(ProcessBuilder.Redirect.DISCARD);
            Process process = builder.start();
            boolean finished = process.waitFor(4, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                return false;
            }
            return process.exitValue() == 0;
        } catch (Exception e) {
            return false;
        }
    }

    /* ────────────────────────── 入口 ────────────────────────── */

    public CodeRunResult run(CodeRunRequest request) {
        String language = normalize(request.getLanguage());
        String code = request.getCode() == null ? "" : request.getCode();
        List<CodeRunRequest.Case> tests = request.getTests() == null ? List.of() : request.getTests();

        if (code.isBlank()) {
            return CodeRunResult.of(false, "不可运行", "代码是空的，先写点东西再运行。");
        }
        return switch (language) {
            case "python" -> runPython(code, tests);
            case "sql" -> runSql(code, tests);
            case "shell" -> runShell(code, tests);
            case "java" -> runJava(code, tests);
            case "cpp" -> CodeRunResult.of(false, "不可运行",
                    available("g++", "--version")
                            ? "本机有 g++，但 C++ 判题还没接上，可以对照左侧示例自己核对输出。"
                            : "本机没有安装 g++，C++ 代码无法编译。装好 MinGW 后重启后端，这里会显示为已安装。");
            case "verilog" -> CodeRunResult.of(false, "不可运行",
                    available("iverilog", "-V")
                            ? "本机有 iverilog，但 Verilog 判题需要给每道题配 testbench，这一版还没实现，可以对照示例波形自查。"
                            : "本机没有安装 iverilog，Verilog 无法仿真。装好 Icarus Verilog 后重启后端，这里会显示为已安装。");
            case "javascript" -> CodeRunResult.of(false, "不可运行", "JavaScript 由浏览器直接执行，不走后端。");
            default -> CodeRunResult.of(false, "不可运行", language + " 暂不支持在线判题。");
        };
    }

    private String normalize(String language) {
        if (language == null) {
            return "";
        }
        String value = language.toLowerCase().trim();
        return switch (value) {
            case "js", "javascript", "node" -> "javascript";
            case "python", "python 3", "python3", "py" -> "python";
            case "java" -> "java";
            case "sql", "mysql" -> "sql";
            case "shell", "bash", "sh" -> "shell";
            case "c++", "cpp" -> "cpp";
            case "verilog", "systemverilog" -> "verilog";
            default -> value;
        };
    }

    /* ────────────────────────── Python ────────────────────────── */

    private CodeRunResult runPython(String code, List<CodeRunRequest.Case> tests) {
        String python = available("python", "--version") ? "python"
                : available("python3", "--version") ? "python3" : null;
        if (python == null) {
            return CodeRunResult.of(false, "不可运行", "本机没有找到 python，无法执行 Python 代码。");
        }
        List<CodeRunRequest.Case> cases = tests.isEmpty()
                ? List.of(new CodeRunRequest.Case())
                : tests;
        CodeRunResult result = CodeRunResult.of(true, "全部通过", "");

        Path dir = null;
        try {
            dir = Files.createTempDirectory("judge-py-");
            Files.writeString(dir.resolve("user_solution.py"), code, StandardCharsets.UTF_8);
            Files.writeString(dir.resolve("runner.py"), PYTHON_RUNNER, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return CodeRunResult.of(false, "不可运行", "准备运行环境失败：" + e.getMessage());
        }

        int passed = 0;
        for (int i = 0; i < cases.size(); i++) {
            CodeRunRequest.Case item = cases.get(i);
            String stdin = item.getArgs() == null ? "[]" : item.getArgs().toString();
            ExecResult exec = exec(dir, List.of(python, "-X", "utf8", "runner.py"), stdin);
            CodeRunResult.Case current = new CodeRunResult.Case();
            current.setName(item.getName() == null ? "用例 " + (i + 1) : item.getName());

            JsonNode payload = readJson(exec.output());
            if (exec.timedOut()) {
                current.setError("运行超时（超过 " + TIMEOUT_SECONDS + " 秒）");
            } else if (payload == null) {
                current.setError(shorten(exec.output()));
            } else if (payload.hasNonNull("error")) {
                current.setError(payload.get("error").asText());
            } else {
                JsonNode actual = payload.get("result");
                current.setActual(actual == null ? "null" : actual.toString());
                JsonNode expected = item.getExpected() == null ? NullNode.getInstance() : item.getExpected();
                current.setExpected(expected.toString());
                boolean same = item.getExpected() == null || jsonEquals(expected, actual);
                current.setOk(same);
                if (same) {
                    passed++;
                }
            }
            result.getCases().add(current);
        }

        cleanup(dir);
        int total = result.getCases().size();
        boolean ok = passed == total;
        result.setOk(ok);
        result.setLabel(ok ? "全部通过" : "未通过");
        result.setMessage(ok ? "通过 " + passed + " / " + total + " 个用例" : "通过 " + passed + " / " + total + " 个用例");
        return result;
    }

    /** 子进程里包装用户代码：读 stdin 的 JSON 参数，调用 solution，把返回值以 JSON 打出来。 */
    private static final String PYTHON_RUNNER = """
            import json
            import sys
            import traceback

            def main():
                try:
                    source = open("user_solution.py", encoding="utf-8").read()
                    scope = {"__name__": "user_solution"}
                    exec(compile(source, "user_solution.py", "exec"), scope)
                except Exception as error:
                    print(json.dumps({"error": "代码无法执行：" + type(error).__name__ + ": " + str(error)}, ensure_ascii=False))
                    return
                fn = scope.get("solution") or scope.get("solve")
                if not callable(fn):
                    print(json.dumps({"error": "没有找到 solution 函数，请保留模板里的函数名"}, ensure_ascii=False))
                    return
                raw = sys.stdin.read() or "[]"
                try:
                    args = json.loads(raw)
                except Exception:
                    args = []
                if not isinstance(args, list):
                    args = [args]
                try:
                    print(json.dumps({"result": fn(*args)}, ensure_ascii=False, default=str))
                except Exception as error:
                    print(json.dumps({"error": type(error).__name__ + ": " + str(error)}, ensure_ascii=False))

            main()
            """;

    /* ────────────────────────── Shell ────────────────────────── */

    private CodeRunResult runShell(String code, List<CodeRunRequest.Case> tests) {
        String shell = shellExecutable();
        if (shell == null) {
            return CodeRunResult.of(false, "不可运行", "本机没有找到 bash，无法执行 Shell 脚本。");
        }
        List<CodeRunRequest.Case> cases = tests.isEmpty() ? List.of(new CodeRunRequest.Case()) : tests;
        CodeRunResult result = CodeRunResult.of(true, "全部通过", "");
        int passed = 0;

        Path dir;
        try {
            dir = Files.createTempDirectory("judge-sh-");
            Files.writeString(dir.resolve("main.sh"), code, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return CodeRunResult.of(false, "不可运行", "准备运行环境失败：" + e.getMessage());
        }

        for (int i = 0; i < cases.size(); i++) {
            CodeRunRequest.Case item = cases.get(i);
            ExecResult exec = exec(dir, List.of(shell, "main.sh"), item.getStdin() == null ? "" : item.getStdin());
            CodeRunResult.Case current = new CodeRunResult.Case();
            current.setName(item.getName() == null ? "用例 " + (i + 1) : item.getName());
            String actual = exec.output().replace("\r\n", "\n").trim();
            current.setActual(actual.isEmpty() ? "（无输出）" : actual);
            if (exec.timedOut()) {
                current.setError("运行超时");
            } else if (item.getExpectedText() != null) {
                String expected = item.getExpectedText().replace("\r\n", "\n").trim();
                current.setExpected(expected);
                boolean same = normalizeText(actual).equals(normalizeText(expected));
                current.setOk(same);
                if (same) {
                    passed++;
                }
            } else if (exec.exitCode() != 0) {
                current.setError("退出码 " + exec.exitCode() + "：" + shorten(actual));
            } else {
                current.setOk(true);
                passed++;
            }
            result.getCases().add(current);
        }

        cleanup(dir);
        int total = result.getCases().size();
        boolean ok = passed == total;
        result.setOk(ok);
        result.setLabel(ok ? "全部通过" : "未通过");
        result.setMessage("通过 " + passed + " / " + total + " 个用例");
        return result;
    }

    private String normalizeText(String text) {
        return text.replaceAll("[ \\t]+\\n", "\n").replaceAll("\\s+$", "").trim();
    }

    /* ────────────────────────── SQL ────────────────────────── */

    private CodeRunResult runSql(String code, List<CodeRunRequest.Case> tests) {
        List<String> statements = splitSql(code);
        if (statements.isEmpty()) {
            return CodeRunResult.of(false, "不可运行", "没有找到可执行的 SQL 语句。");
        }
        Set<String> createdTables = new LinkedHashSet<>();
        for (String statement : statements) {
            Matcher matcher = CREATE_TABLE.matcher(statement);
            if (matcher.find()) {
                createdTables.add(matcher.group(1));
            }
        }

        CodeRunResult.Case current = new CodeRunResult.Case();
        current.setName("查询结果");
        CodeRunRequest.Case expectedCase = tests.isEmpty() ? null : tests.get(0);
        JsonNode expected = expectedCase == null ? null : expectedCase.getExpected();
        if (expected != null) {
            current.setExpected(describeExpected(expected));
        }

        try (Connection connection = dataSource.getConnection()) {
            dropQuietly(connection, createdTables);
            QueryResult query = null;
            for (String statement : statements) {
                try (Statement stmt = connection.createStatement()) {
                    boolean hasResult = stmt.execute(statement);
                    if (hasResult) {
                        try (ResultSet rs = stmt.getResultSet()) {
                            query = readResultSet(rs);
                        }
                    }
                } catch (Exception e) {
                    current.setError(cleanMessage(e.getMessage()));
                    dropQuietly(connection, createdTables);
                    CodeRunResult result = CodeRunResult.of(false, "未通过", "SQL 执行出错");
                    result.getCases().add(current);
                    return result;
                }
            }
            dropQuietly(connection, createdTables);

            if (query == null) {
                current.setError("语句执行完了，但没有返回结果集。题目需要一条 SELECT 查询。");
                CodeRunResult result = CodeRunResult.of(false, "未通过", "没有查询结果");
                result.getCases().add(current);
                return result;
            }
            current.setActual(query.describe());
            boolean same = expected == null || sameTable(expected, query);
            current.setOk(same);
            CodeRunResult result = CodeRunResult.of(same, same ? "全部通过" : "未通过",
                    same ? "查询结果与期望一致" : "查询结果与期望不一致");
            result.getCases().add(current);
            return result;
        } catch (Exception e) {
            CodeRunResult result = CodeRunResult.of(false, "不可运行", "连不上数据库：" + cleanMessage(e.getMessage()));
            return result;
        }
    }

    private void dropQuietly(Connection connection, Set<String> tables) {
        for (String table : tables) {
            try (Statement stmt = connection.createStatement()) {
                stmt.execute("DROP TABLE IF EXISTS `" + table + "`");
            } catch (Exception ignored) {
                // 清理失败不影响判题结果
            }
        }
    }

    private QueryResult readResultSet(ResultSet rs) throws Exception {
        ResultSetMetaData meta = rs.getMetaData();
        int count = meta.getColumnCount();
        List<String> columns = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            columns.add(meta.getColumnLabel(i));
        }
        List<List<String>> rows = new ArrayList<>();
        while (rs.next()) {
            List<String> row = new ArrayList<>();
            for (int i = 1; i <= count; i++) {
                Object value = rs.getObject(i);
                row.add(value == null ? "NULL" : String.valueOf(value));
            }
            rows.add(row);
        }
        return new QueryResult(columns, rows);
    }

    private boolean sameTable(JsonNode expected, QueryResult actual) {
        JsonNode columns = expected.get("columns");
        JsonNode rows = expected.get("rows");
        if (columns != null && columns.size() != actual.columns.size()) {
            return false;
        }
        if (rows == null || rows.size() != actual.rows.size()) {
            return false;
        }
        for (int r = 0; r < rows.size(); r++) {
            JsonNode row = rows.get(r);
            List<String> actualRow = actual.rows.get(r);
            if (row.size() != actualRow.size()) {
                return false;
            }
            for (int c = 0; c < row.size(); c++) {
                String want = row.get(c).isNull() ? "NULL" : row.get(c).asText();
                String got = actualRow.get(c);
                if (!want.trim().equalsIgnoreCase(got == null ? "NULL" : got.trim())) {
                    return false;
                }
            }
        }
        return true;
    }

    private String describeExpected(JsonNode expected) {
        JsonNode columns = expected.get("columns");
        JsonNode rows = expected.get("rows");
        StringBuilder builder = new StringBuilder();
        if (columns != null) {
            List<String> names = new ArrayList<>();
            columns.forEach(node -> names.add(node.asText()));
            builder.append(String.join(" | ", names)).append('\n');
        }
        if (rows != null) {
            for (JsonNode row : rows) {
                List<String> values = new ArrayList<>();
                row.forEach(node -> values.add(node.isNull() ? "NULL" : node.asText()));
                builder.append(String.join(" | ", values)).append('\n');
            }
        }
        return builder.toString().trim();
    }

    /** 按分号切语句，跳过注释行和空语句。 */
    private List<String> splitSql(String code) {
        List<String> statements = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuote = false;
        char quoteChar = 0;
        for (char ch : code.toCharArray()) {
            if (inQuote) {
                current.append(ch);
                if (ch == quoteChar) {
                    inQuote = false;
                }
                continue;
            }
            if (ch == '\'' || ch == '"') {
                inQuote = true;
                quoteChar = ch;
                current.append(ch);
                continue;
            }
            if (ch == ';') {
                addStatement(statements, current.toString());
                current.setLength(0);
                continue;
            }
            current.append(ch);
        }
        addStatement(statements, current.toString());
        return statements;
    }

    private void addStatement(List<String> statements, String raw) {
        String text = raw.strip();
        if (text.isEmpty()) {
            return;
        }
        // 整段都是注释的语句直接丢掉
        StringBuilder meaningful = new StringBuilder();
        for (String line : text.split("\n")) {
            String trimmed = line.strip();
            if (trimmed.startsWith("--") || trimmed.startsWith("#")) {
                continue;
            }
            meaningful.append(line).append('\n');
        }
        String cleaned = meaningful.toString().strip();
        if (!cleaned.isEmpty()) {
            statements.add(cleaned);
        }
    }

    /* ────────────────────────── Java ────────────────────────── */

    private CodeRunResult runJava(String code, List<CodeRunRequest.Case> tests) {
        if (!available("javac", "-version") || !available("java", "-version")) {
            return CodeRunResult.of(false, "不可运行", "本机没有找到 javac，无法编译 Java 代码。");
        }
        Matcher matcher = JAVA_CLASS.matcher(code);
        String className = matcher.find() ? matcher.group(1) : "Solution";

        Path dir;
        try {
            dir = Files.createTempDirectory("judge-java-");
            Files.writeString(dir.resolve(className + ".java"), code, StandardCharsets.UTF_8);
            Files.createDirectories(dir.resolve("out"));
        } catch (Exception e) {
            return CodeRunResult.of(false, "不可运行", "准备运行环境失败：" + e.getMessage());
        }

        ExecResult compile = exec(dir, List.of("javac", "-encoding", "UTF-8", "-d", "out", className + ".java"), "");
        if (compile.exitCode() != 0 || compile.timedOut()) {
            cleanup(dir);
            CodeRunResult result = CodeRunResult.of(false, "编译失败", "javac 报错如下");
            CodeRunResult.Case item = new CodeRunResult.Case();
            item.setName("编译");
            item.setError(shorten(compile.output()));
            result.getCases().add(item);
            return result;
        }

        boolean hasMain = code.contains("static void main");
        if (!hasMain) {
            cleanup(dir);
            CodeRunResult result = CodeRunResult.of(true, "编译通过", "代码编译通过了。想逐用例判分，请在类里加上 main 方法，把结果打印到标准输出。");
            CodeRunResult.Case item = new CodeRunResult.Case();
            item.setName("编译");
            item.setOk(true);
            item.setActual("编译通过");
            result.getCases().add(item);
            return result;
        }

        List<CodeRunRequest.Case> cases = tests.isEmpty() ? List.of(new CodeRunRequest.Case()) : tests;
        CodeRunResult result = CodeRunResult.of(true, "全部通过", "");
        int passed = 0;
        for (int i = 0; i < cases.size(); i++) {
            CodeRunRequest.Case test = cases.get(i);
            String stdin = test.getArgs() == null ? "[]" : test.getArgs().toString();
            ExecResult exec = exec(dir, List.of("java", "-Dfile.encoding=UTF-8", "-cp", "out", className), stdin);
            CodeRunResult.Case current = new CodeRunResult.Case();
            current.setName(test.getName() == null ? "用例 " + (i + 1) : test.getName());
            String actual = exec.output().replace("\r\n", "\n").trim();
            current.setActual(actual.isEmpty() ? "（无输出）" : actual);
            if (exec.timedOut()) {
                current.setError("运行超时");
            } else if (exec.exitCode() != 0) {
                current.setError("运行出错：" + shorten(actual));
            } else if (test.getExpected() != null) {
                String expected = test.getExpected().isTextual() ? test.getExpected().asText() : test.getExpected().toString();
                current.setExpected(expected);
                boolean same = normalizeText(actual).equals(normalizeText(expected));
                current.setOk(same);
                if (same) {
                    passed++;
                }
            } else {
                current.setOk(true);
                passed++;
            }
            result.getCases().add(current);
        }
        cleanup(dir);
        int total = result.getCases().size();
        boolean ok = passed == total;
        result.setOk(ok);
        result.setLabel(ok ? "全部通过" : "未通过");
        result.setMessage("通过 " + passed + " / " + total + " 个用例");
        return result;
    }

    /* ────────────────────────── 通用工具 ────────────────────────── */

    private record ExecResult(String output, int exitCode, boolean timedOut) {
    }

    private record QueryResult(List<String> columns, List<List<String>> rows) {
        String describe() {
            StringBuilder builder = new StringBuilder();
            builder.append(String.join(" | ", columns)).append('\n');
            for (List<String> row : rows) {
                builder.append(String.join(" | ", row)).append('\n');
            }
            return builder.toString().trim();
        }
    }

    private ExecResult exec(Path dir, List<String> command, String stdin) {
        Path outFile = dir.resolve("stdout_" + System.nanoTime() + ".log");
        try {
            ProcessBuilder builder = new ProcessBuilder(command);
            builder.directory(dir.toFile());
            builder.redirectErrorStream(true);
            builder.redirectOutput(outFile.toFile());
            Process process = builder.start();
            if (stdin != null && !stdin.isEmpty()) {
                try (var writer = process.getOutputStream()) {
                    writer.write(stdin.getBytes(StandardCharsets.UTF_8));
                }
            } else {
                process.getOutputStream().close();
            }
            boolean finished = process.waitFor(TIMEOUT_SECONDS, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                String partial = readQuietly(outFile);
                return new ExecResult(partial, -1, true);
            }
            return new ExecResult(readQuietly(outFile), process.exitValue(), false);
        } catch (Exception e) {
            return new ExecResult(e.getClass().getSimpleName() + ": " + e.getMessage(), -1, false);
        } finally {
            try {
                Files.deleteIfExists(outFile);
            } catch (Exception ignored) {
                // 临时文件清理失败可以忽略
            }
        }
    }

    private String readQuietly(Path file) {
        try {
            return Files.readString(file, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }

    private JsonNode readJson(String text) {
        String value = text == null ? "" : text.trim();
        if (value.isEmpty()) {
            return null;
        }
        // 用户代码可能打印了日志，取最后一行能解析成 JSON 的内容
        String[] lines = value.split("\n");
        for (int i = lines.length - 1; i >= 0; i--) {
            String line = lines[i].trim();
            if (line.startsWith("{") || line.startsWith("[")) {
                try {
                    return objectMapper.readTree(line);
                } catch (Exception ignored) {
                    // 继续往上找
                }
            }
        }
        try {
            return objectMapper.readTree(value);
        } catch (Exception e) {
            return null;
        }
    }

    private boolean jsonEquals(JsonNode a, JsonNode b) {
        if (a == null) {
            return b == null || b.isNull();
        }
        if (b == null) {
            return a.isNull();
        }
        if (a.isNumber() && b.isNumber()) {
            return Math.abs(a.asDouble() - b.asDouble()) < 1e-9;
        }
        if (a.isArray() && b.isArray()) {
            if (a.size() != b.size()) {
                return false;
            }
            for (int i = 0; i < a.size(); i++) {
                if (!jsonEquals(a.get(i), b.get(i))) {
                    return false;
                }
            }
            return true;
        }
        if (a.isObject() && b.isObject()) {
            Set<String> keys = new LinkedHashSet<>();
            a.fieldNames().forEachRemaining(keys::add);
            Set<String> otherKeys = new LinkedHashSet<>();
            b.fieldNames().forEachRemaining(otherKeys::add);
            if (!keys.equals(otherKeys)) {
                return false;
            }
            for (String key : keys) {
                if (!jsonEquals(a.get(key), b.get(key))) {
                    return false;
                }
            }
            return true;
        }
        return a.equals(b);
    }

    private String shorten(String text) {
        if (text == null) {
            return "";
        }
        String value = text.strip();
        return value.length() > 1200 ? value.substring(0, 1200) + "\n…（已截断）" : value;
    }

    private String cleanMessage(String message) {
        if (message == null) {
            return "未知错误";
        }
        return shorten(message);
    }

    private void cleanup(Path dir) {
        if (dir == null) {
            return;
        }
        try (var stream = Files.walk(dir)) {
            stream.sorted((a, b) -> b.getNameCount() - a.getNameCount())
                    .map(Path::toFile)
                    .forEach(File::delete);
        } catch (Exception ignored) {
            // 临时目录清理失败不影响结果
        }
    }

    /** 供前端兜底构造空用例用 */
    public JsonNode emptyArgs() {
        ArrayNode array = JsonNodeFactory.instance.arrayNode();
        return array;
    }
}
