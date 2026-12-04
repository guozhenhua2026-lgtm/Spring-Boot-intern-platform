package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("t_apply_record")
public class ApplyRecord {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private Long jobId;
    private String status;
    private LocalDateTime applyTime;
    private String remark;
    private String coverLetter;
    private String contact;
    private String resumeSnapshot;
}
