package com.hou.intern.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.hou.intern.entity.ResumeEdu;
import com.hou.intern.entity.ResumeExp;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.entity.Tag;
import com.hou.intern.entity.UserSkill;
import com.hou.intern.mapper.ResumeEduMapper;
import com.hou.intern.mapper.ResumeExpMapper;
import com.hou.intern.mapper.StudentProfileMapper;
import com.hou.intern.mapper.TagMapper;
import com.hou.intern.mapper.UserSkillMapper;
import com.hou.intern.mapper.UserMapper;
import com.hou.intern.vo.ProfileVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final StudentProfileMapper profileMapper;
    private final UserSkillMapper userSkillMapper;
    private final TagMapper tagMapper;
    private final ResumeEduMapper eduMapper;
    private final ResumeExpMapper expMapper;
    private final UserMapper users;

    @Transactional
    public void importResume(Long userId, StudentProfile profile, List<Long> tagIds, List<ResumeEdu> edus, List<ResumeExp> exps) {
        users.lockForResumeImport(userId);
        var current = get(userId);
        profile.setId(null);
        saveProfile(userId, profile);
        saveSkills(userId, tagIds);
        for (var row : edus) {
            if (current.getEdus().stream().anyMatch(e -> Objects.equals(e.getSchool(), row.getSchool())
                    && Objects.equals(e.getMajor(), row.getMajor())
                    && Objects.equals(e.getDegree(), row.getDegree())
                    && Objects.equals(e.getStartDate(), row.getStartDate())
                    && Objects.equals(e.getEndDate(), row.getEndDate()))) continue;
            row.setId(null);
            saveEdu(userId, row);
            current.getEdus().add(row);
        }
        for (var row : exps) {
            if (current.getExps().stream().anyMatch(e -> Objects.equals(e.getCompany(), row.getCompany())
                    && Objects.equals(e.getPosition(), row.getPosition())
                    && Objects.equals(e.getStartDate(), row.getStartDate())
                    && Objects.equals(e.getEndDate(), row.getEndDate())
                    && Objects.equals(e.getExperienceType(), row.getExperienceType()))) continue;
            row.setId(null);
            saveExp(userId, row);
            current.getExps().add(row);
        }
    }

    public ProfileVO get(Long userId) {
        ProfileVO vo = new ProfileVO();
        StudentProfile profile = profileMapper.selectOne(new LambdaQueryWrapper<StudentProfile>()
                .eq(StudentProfile::getUserId, userId));
        if (profile == null) {
            profile = new StudentProfile();
            profile.setUserId(userId);
        }
        vo.setProfile(profile);

        List<Long> tagIds = userSkillMapper.selectList(new LambdaQueryWrapper<UserSkill>()
                        .eq(UserSkill::getUserId, userId))
                .stream().map(UserSkill::getTagId).toList();
        if (!tagIds.isEmpty()) {
            vo.setSkills(tagMapper.selectBatchIds(tagIds));
        }
        vo.setEdus(eduMapper.selectList(new LambdaQueryWrapper<ResumeEdu>()
                .eq(ResumeEdu::getUserId, userId)));
        vo.setExps(expMapper.selectList(new LambdaQueryWrapper<ResumeExp>()
                .eq(ResumeExp::getUserId, userId)));
        vo.setCompleteness(calcCompleteness(vo, tagIds.size()));
        return vo;
    }

    public void saveProfile(Long userId, StudentProfile incoming) {
        StudentProfile exists = profileMapper.selectOne(new LambdaQueryWrapper<StudentProfile>()
                .eq(StudentProfile::getUserId, userId));
        incoming.setUserId(userId);
        if (exists == null) {
            profileMapper.insert(incoming);
        } else {
            incoming.setId(exists.getId());
            profileMapper.updateById(incoming);
        }
    }

    @Transactional
    public void saveSkills(Long userId, List<Long> tagIds) {
        userSkillMapper.delete(new LambdaQueryWrapper<UserSkill>().eq(UserSkill::getUserId, userId));
        if (tagIds == null) {
            return;
        }
        for (Long tagId : tagIds.stream().distinct().toList()) {
            UserSkill skill = new UserSkill();
            skill.setUserId(userId);
            skill.setTagId(tagId);
            userSkillMapper.insert(skill);
        }
    }

    public void saveEdu(Long userId, ResumeEdu edu) {
        edu.setUserId(userId);
        if (edu.getId() == null) {
            eduMapper.insert(edu);
        } else {
            eduMapper.updateById(edu);
        }
    }

    public void deleteEdu(Long userId, Long id) {
        eduMapper.delete(new LambdaQueryWrapper<ResumeEdu>()
                .eq(ResumeEdu::getUserId, userId).eq(ResumeEdu::getId, id));
    }

    public void saveExp(Long userId, ResumeExp exp) {
        exp.setUserId(userId);
        if (exp.getId() == null) {
            expMapper.insert(exp);
        } else {
            expMapper.updateById(exp);
        }
    }

    public void deleteExp(Long userId, Long id) {
        expMapper.delete(new LambdaQueryWrapper<ResumeExp>()
                .eq(ResumeExp::getUserId, userId).eq(ResumeExp::getId, id));
    }

    private int calcCompleteness(ProfileVO vo, int skillCount) {
        StudentProfile p = vo.getProfile();
        int score = 0;
        if (p.getRealName() != null && !p.getRealName().isBlank()) score += 10;
        if (p.getSchool() != null && !p.getSchool().isBlank()) score += 15;
        if (p.getMajor() != null && !p.getMajor().isBlank()) score += 10;
        if (p.getExpectCity() != null && !p.getExpectCity().isBlank()) score += 15;
        if (p.getExpectPosition() != null && !p.getExpectPosition().isBlank()) score += 15;
        if (p.getExpectSalaryMin() != null) score += 10;
        if (p.getSelfIntro() != null && !p.getSelfIntro().isBlank()) score += 10;
        if (skillCount > 0) score += 10;
        if (!vo.getEdus().isEmpty()) score += 5;
        return Math.min(100, score);
    }
}
