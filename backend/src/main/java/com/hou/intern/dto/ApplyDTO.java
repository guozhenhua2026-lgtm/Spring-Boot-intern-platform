package com.hou.intern.dto;

import lombok.Data;

/** 投递岗位时提交的材料 */
@Data
public class ApplyDTO {

    /** 自荐语，最多 500 字，服务端会截断 */
    private String coverLetter;

    /** 联系方式，手机号或邮箱 */
    private String contact;
}
