package com.hou.intern.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.hou.intern.entity.ChatSession;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface ChatSessionMapper extends BaseMapper<ChatSession> {
}
