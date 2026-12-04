package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("t_subscription")
public class Subscription {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private String keyword;
    private String city;
    private Integer salaryMin;
    private Integer enabled;
    private LocalDateTime createTime;
}
