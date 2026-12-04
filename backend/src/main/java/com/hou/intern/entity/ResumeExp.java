package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

@Data
@TableName("t_resume_exp")
public class ResumeExp {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    @com.baomidou.mybatisplus.annotation.TableLogic
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Integer archived;
    private String experienceType;
    private String company;
    private String position;
    private String startDate;
    private String endDate;
    private String description;
}
