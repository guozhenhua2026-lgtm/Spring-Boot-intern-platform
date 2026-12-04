package com.hou.intern.vo;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ApplyVO {

    private Long id;
    private String status;
    private LocalDateTime applyTime;
    private String remark;
    private String coverLetter;
    private String contact;
    private String resumeSnapshot;
    private JobCardVO job;
}
