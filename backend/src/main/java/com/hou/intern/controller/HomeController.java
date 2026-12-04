package com.hou.intern.controller;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 后端根路径的落地页。
 * 直接访问 http://localhost:8090 时不至于看到一个 404，方便演示时确认服务是否活着。
 */
@RestController
public class HomeController {

    @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public String index() {
        return """
                <!DOCTYPE html>
                <html lang="zh-CN">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>实习岗位聚合与个性化推荐系统 · 后端服务</title>
                  <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                      min-height: 100vh; display: flex; align-items: center; justify-content: center;
                      font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
                      background: linear-gradient(135deg, #fdf2f8 0%, #eef7f4 55%, #f1efff 100%);
                      padding: 24px; color: #3d3a4a;
                    }
                    .card {
                      width: 100%; max-width: 520px; background: #ffffff;
                      border-radius: 20px; padding: 40px 36px;
                      box-shadow: 0 18px 48px rgba(158, 136, 196, 0.16);
                      border: 1px solid #f3eaf7;
                    }
                    .badge {
                      display: inline-flex; align-items: center; gap: 8px;
                      background: #eafaf3; color: #1f9d76; font-size: 13px;
                      padding: 6px 14px; border-radius: 999px; margin-bottom: 20px;
                    }
                    .dot { width: 7px; height: 7px; border-radius: 50%; background: #25c08b; }
                    h1 { font-size: 21px; font-weight: 600; line-height: 1.5; margin-bottom: 8px; }
                    .sub { font-size: 13px; color: #9b93a8; margin-bottom: 28px; }
                    .row {
                      display: flex; justify-content: space-between; align-items: center;
                      padding: 14px 16px; border-radius: 12px; background: #faf8fd;
                      font-size: 14px; margin-bottom: 10px;
                    }
                    .label { color: #9b93a8; }
                    .value { font-family: ui-monospace, Consolas, monospace; color: #5b4b7a; font-weight: 500; }
                    a.value { text-decoration: none; color: #7c5cd6; }
                    a.value:hover { text-decoration: underline; }
                    .tip { margin-top: 24px; font-size: 12px; color: #b0a8bd; line-height: 1.8; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <div class="badge"><span class="dot"></span>后端服务运行中</div>
                    <h1>实习岗位聚合与个性化推荐系统</h1>
                    <p class="sub">Spring Boot 3.2 · MyBatis-Plus · MySQL 8</p>

                    <div class="row">
                      <span class="label">接口前缀</span>
                      <span class="value">/api</span>
                    </div>
                    <div class="row">
                      <span class="label">前端页面</span>
                      <a class="value" href="http://127.0.0.1:5173">http://127.0.0.1:5173</a>
                    </div>
                    <div class="row">
                      <span class="label">服务端口</span>
                      <span class="value">8090</span>
                    </div>

                    <p class="tip">
                      这个地址只是后端服务的状态页，具体功能请打开前端页面。<br>
                      接口能用不代表页面能开，页面要用 5173 那个地址。
                    </p>
                  </div>
                </body>
                </html>
                """;
    }

    /** 浏览器会自动请求 favicon，直接回 204，避免进异常流程 */
    @GetMapping("/favicon.ico")
    public ResponseEntity<Void> favicon() {
        return ResponseEntity.noContent().build();
    }
}
