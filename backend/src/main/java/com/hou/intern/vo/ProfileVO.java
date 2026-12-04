package com.hou.intern.vo;

import com.hou.intern.entity.ResumeEdu;
import com.hou.intern.entity.ResumeExp;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.entity.Tag;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ProfileVO {

    private StudentProfile profile;
    private List<Tag> skills = new ArrayList<>();
    private List<ResumeEdu> edus = new ArrayList<>();
    private List<ResumeExp> exps = new ArrayList<>();

    /** 简历完整度 0~100，用于前端提示 */
    private int completeness;
}
