package com.hou.intern;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@MapperScan("com.hou.intern.mapper")
@EnableScheduling
public class InternApplication {

    public static void main(String[] args) {
        SpringApplication.run(InternApplication.class, args);
        System.out.println("""

                ================================================
                  实习岗位聚合与个性化推荐系统 已启动
                  接口地址: http://localhost:8090/api
                  前端地址: http://localhost:5173
                ================================================
                """);
    }
}
