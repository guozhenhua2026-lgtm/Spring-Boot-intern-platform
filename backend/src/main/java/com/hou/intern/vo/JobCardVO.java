package com.hou.intern.vo;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
public class JobCardVO {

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
    private String salaryText;
    private String eduRequire;
    private Integer daysPerWeek;
    private Integer durationMonths;
    private List<String> tags = new ArrayList<>();
    private LocalDateTime publishTime;
    private Integer mergedCount;
    private Integer viewCount;
    private Integer status;
    /** 原始岗位页，投递弹窗里可以直接跳过去 */
    private String sourceUrl;
    /** 企业招聘官网；有值时前端优先跳这里，不把学生送回招聘平台 */
    private String careerUrl;
    /** 企业官网首页，没有招聘站时兜底 */
    private String officialUrl;
    /** 是否已收录该企业官网；false 说明只能回源站看原帖 */
    private Boolean officialKnown = false;

    private Boolean favorited = false;
    private Boolean applied = false;

    /** 以下字段仅在推荐场景返回 */
    private Double score;
    private Map<String, Double> parts;
    private Map<String, Double> fullMarks;
    private List<String> reasons = new ArrayList<>();
}
