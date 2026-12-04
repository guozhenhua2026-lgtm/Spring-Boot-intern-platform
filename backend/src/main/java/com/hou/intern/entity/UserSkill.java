package com.hou.intern.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

@Data
@TableName("t_user_skill")
public class UserSkill {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private Long tagId;
}
