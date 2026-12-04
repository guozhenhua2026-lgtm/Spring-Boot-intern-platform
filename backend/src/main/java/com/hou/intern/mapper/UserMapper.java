package com.hou.intern.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.hou.intern.entity.User;

public interface UserMapper extends BaseMapper<User> {
    @org.apache.ibatis.annotations.Select("select id from t_user where id = #{id} for update")
    Long lockForResumeImport(Long id);
}
