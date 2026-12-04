package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

@Data
@TableName("t_job_tag")
public class JobTag {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long jobId;
    private Long tagId;
    private Integer weight;
}
