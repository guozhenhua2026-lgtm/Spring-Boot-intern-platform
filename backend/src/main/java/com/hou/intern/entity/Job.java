package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

@Data
@TableName("t_job")
public class Job {

    @TableId(type = IdType.AUTO)
    private Long id;
    private String title;
    private String companyName;
    private String companySize;
    private String industry;
    private String city;
    private String category;
    private String district;
    private Integer salaryMin;
    private Integer salaryMax;
    private String salaryUnit;
    private String eduRequire;
    private String expRequire;
    private Integer daysPerWeek;
    private Integer durationMonths;
    private String description;
    private String requirement;
    private Long sourceId;
    private String sourceUrl;
    private java.time.LocalDateTime publishTime;
    private String fingerprint;
    private Integer status;
    private Integer viewCount;
    private Integer mergedCount;
    private java.time.LocalDateTime lastCheckTime;
    private java.time.LocalDateTime offlineTime;
    private String offlineReason;
    private java.time.LocalDateTime createTime;
    private java.time.LocalDateTime updateTime;
}
