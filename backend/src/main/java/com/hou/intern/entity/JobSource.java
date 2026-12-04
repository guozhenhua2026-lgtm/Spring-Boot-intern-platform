package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("t_job_source")
public class JobSource {

    @TableId(type = IdType.AUTO)
    private Long id;
    private String name;
    private String baseUrl;
    private String type;
    private LocalDateTime lastCrawlTime;
    private Integer jobCount;
}
