-- 给演示投递补上真实的投递材料，方便展示「投递材料」查看效果
USE intern_platform;

SET @snap = '侯佳奕 | 浙江某大学 · 计算机科学与技术 · 本科 | 技能：Java、Spring Boot、MySQL、Redis、Vue、JavaScript | 期望：Java 后端开发';

UPDATE t_apply_record
SET contact = 'houjiayi@example.com',
    resume_snapshot = @snap,
    cover_letter = '您好，我是在校大三学生，熟悉 Java 与 Spring Boot，做过岗位数据聚合与推荐的项目，对后端开发和数据处理都有实操经验。看到这个实习岗和我的方向很契合，希望能有一次面试机会，谢谢！'
WHERE id = 19;

UPDATE t_apply_record
SET contact = 'houjiayi@example.com',
    resume_snapshot = @snap,
    cover_letter = '您好，我在课程项目里做过基于 Spring Boot 的接口开发，也写过爬虫和简单的推荐算法，动手能力比较强。这个岗位的工作内容和我想深入的方向一致，希望能有机会参与。'
WHERE id = 18;

UPDATE t_apply_record
SET contact = 'houjiayi@example.com',
    resume_snapshot = @snap,
    cover_letter = '您好，我熟悉 Java、MySQL 和 Redis，做过完整的增删改查与权限模块，代码习惯比较规范。看到贵司在招这个岗位，很想在实际业务里再练一练，期待您的回复。'
WHERE id = 17;

UPDATE t_apply_record
SET contact = 'houjiayi@example.com',
    resume_snapshot = @snap,
    cover_letter = '您好，我对这个岗位很感兴趣，虽然经验不算多，但学习速度快，也愿意从基础做起。附上我的简历摘要，期待有机会进一步沟通。'
WHERE id = 20;
