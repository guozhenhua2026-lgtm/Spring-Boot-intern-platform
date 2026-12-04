package com.hou.intern.config;

import com.hou.intern.entity.Favorite;
import com.hou.intern.entity.Job;
import com.hou.intern.entity.StudentProfile;
import com.hou.intern.entity.Subscription;
import com.hou.intern.entity.User;
import com.hou.intern.entity.UserSkill;
import com.hou.intern.mapper.FavoriteMapper;
import com.hou.intern.mapper.JobMapper;
import com.hou.intern.mapper.StudentProfileMapper;
import com.hou.intern.mapper.SubscriptionMapper;
import com.hou.intern.mapper.UserMapper;
import com.hou.intern.mapper.UserSkillMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * 首次启动时初始化演示账号与样例简历。
 * 密码统一为 123456。
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "app.demo-data.enabled", havingValue = "true")
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserMapper userMapper;
    private final StudentProfileMapper profileMapper;
    private final UserSkillMapper userSkillMapper;
    private final FavoriteMapper favoriteMapper;
    private final SubscriptionMapper subscriptionMapper;
    private final JobMapper jobMapper;
    private final BCryptPasswordEncoder encoder;

    @Override
    public void run(String... args) {
        initUsers();
    }

    private void initUsers() {
        Long count = userMapper.selectCount(null);
        if (count != null && count > 0) {
            return;
        }
        log.info("首次启动，初始化演示账号...");

        User admin = new User();
        admin.setUsername("admin");
        admin.setPassword(encoder.encode("123456"));
        admin.setNickname("管理员");
        admin.setRole("ADMIN");
        admin.setStatus(1);
        userMapper.insert(admin);

        User student = new User();
        student.setUsername("student");
        student.setPassword(encoder.encode("123456"));
        student.setNickname("侯佳奕");
        student.setRole("STUDENT");
        student.setStatus(1);
        userMapper.insert(student);

        StudentProfile profile = new StudentProfile();
        profile.setUserId(student.getId());
        profile.setRealName("侯佳奕");
        profile.setSchool("浙江某大学");
        profile.setMajor("计算机科学与技术");
        profile.setDegree("本科");
        profile.setGrade("大三");
        profile.setExpectCity("杭州");
        profile.setExpectSalaryMin(200);
        profile.setExpectSalaryMax(300);
        profile.setExpectPosition("Java 后端开发");
        profile.setExpectDays(4);
        profile.setSelfIntro("做过几个 Spring Boot 项目，熟悉 Java 后端开发，想找一份能真正参与业务的后端实习。");
        profileMapper.insert(profile);

        // 技能：Java / Spring Boot / MySQL / Redis / Vue / JavaScript
        List<Long> skills = List.of(1L, 2L, 3L, 4L, 7L, 9L);
        for (Long tagId : skills) {
            UserSkill us = new UserSkill();
            us.setUserId(student.getId());
            us.setTagId(tagId);
            userSkillMapper.insert(us);
        }

        List<Job> jobs = jobMapper.selectList(new LambdaQueryWrapper<Job>().eq(Job::getStatus, 1));
        if (jobs.size() >= 2) {
            for (int i = 0; i < 2; i++) {
                Favorite f = new Favorite();
                f.setUserId(student.getId());
                f.setJobId(jobs.get(i).getId());
                favoriteMapper.insert(f);
            }
        }

        Subscription sub = new Subscription();
        sub.setUserId(student.getId());
        sub.setKeyword("Java");
        sub.setCity("杭州");
        sub.setSalaryMin(180);
        sub.setEnabled(1);
        subscriptionMapper.insert(sub);

        log.info("演示账号创建完成：admin/123456（管理员）、student/123456（学生）");
    }

    /**
     * 说明：岗位浏览量不再随机填充。
     * 早期为了演示「热度」维度，曾给浏览量为 0 的岗位补随机数；
     * 改用真实岗位数据后，热度应当是站内真实访问累计的结果，随机值会污染推荐排序，已移除。
     */
}
