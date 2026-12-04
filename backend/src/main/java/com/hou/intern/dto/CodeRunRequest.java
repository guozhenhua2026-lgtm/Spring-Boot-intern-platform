package com.hou.intern.dto;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;

import java.util.List;

/**
 * 在线编程判题请求。
 * tests 里的 args / expected 用 JSON 表达，和前端题库里的用例结构保持一致。
 */
@Data
public class CodeRunRequest {

    /** javascript / python / sql / shell / java / cpp / verilog */
    private String language;

    private String code;

    private List<Case> tests;

    @Data
    public static class Case {

        /** 参数数组，例如 [[1,2,3], 9] */
        private JsonNode args;

        /** 期望返回值 */
        private JsonNode expected;

        /** 标准输入（Shell / SQL 用） */
        private String stdin;

        /** 期望的标准输出（Shell 用） */
        private String expectedText;

        /** 用例展示名，可选 */
        private String name;
    }
}
