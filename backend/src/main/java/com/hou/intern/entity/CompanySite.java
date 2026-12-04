package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 企业官网映射。
 * 招聘平台的岗位页只能算“转载页”，学生真正要投的是企业自己的官网/校招站，
 * 所以单独存一张表，按公司名找可跳转的官方地址。
 */
@Data
@TableName("t_company_site")
public class CompanySite {

    @TableId(type = IdType.AUTO)
    private Long id;
    private String companyName;
    /** 企业招聘官网（校招/社招入口），优先使用 */
    private String careerUrl;
    /** 企业官网首页，没有招聘站时兜底 */
    private String officialUrl;
    /** verified=已用 HTTP 校验可达；manual=后台手工补录 */
    private String source;
    private LocalDateTime updateTime;
}
