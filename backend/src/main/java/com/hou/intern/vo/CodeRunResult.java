package com.hou.intern.vo;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * 判题结果：前端直接照着渲染「执行结果」面板。
 */
@Data
public class CodeRunResult {

    private boolean ok;

    /** 全部通过 / 未通过 / 编译失败 / 不可运行 */
    private String label;

    private String message;

    private List<Case> cases = new ArrayList<>();

    @Data
    public static class Case {
        private boolean ok;
        private String name;
        private String expected;
        private String actual;
        private String error;
    }

    public static CodeRunResult of(boolean ok, String label, String message) {
        CodeRunResult result = new CodeRunResult();
        result.setOk(ok);
        result.setLabel(label);
        result.setMessage(message);
        return result;
    }
}
