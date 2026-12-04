package com.hou.intern.controller;

import com.hou.intern.common.Result;
import com.hou.intern.dto.CodeRunRequest;
import com.hou.intern.service.CodeRunService;
import com.hou.intern.vo.CodeRunResult;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/code")
@RequiredArgsConstructor
public class CodeRunController {

    private final CodeRunService codeRunService;

    /** 本机有哪些语言能真正跑起来 */
    @GetMapping("/languages")
    public Result<Map<String, Object>> languages() {
        return Result.ok(codeRunService.languages());
    }

    /** 在线判题：Python / SQL / Shell / Java 走本机真实执行 */
    @PostMapping("/run")
    public Result<CodeRunResult> run(@RequestBody CodeRunRequest request) {
        return Result.ok(codeRunService.run(request));
    }
}
