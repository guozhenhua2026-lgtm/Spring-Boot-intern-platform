-- =============================================================
-- 实习岗位聚合与个性化推荐系统 - 数据库结构
-- MySQL 8.0
-- =============================================================

DROP DATABASE IF EXISTS intern_platform;
CREATE DATABASE intern_platform DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE intern_platform;

-- -------------------------------------------------------------
-- 用户表
-- -------------------------------------------------------------
CREATE TABLE t_user (
    id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    username     VARCHAR(50)  NOT NULL COMMENT '登录名',
    password     VARCHAR(100) NOT NULL COMMENT '密码(BCrypt)',
    nickname     VARCHAR(50)           DEFAULT NULL COMMENT '昵称',
    role         VARCHAR(20)  NOT NULL DEFAULT 'STUDENT' COMMENT '角色 STUDENT/ADMIN',
    email        VARCHAR(100)          DEFAULT NULL,
    phone        VARCHAR(20)           DEFAULT NULL,
    status       TINYINT      NOT NULL DEFAULT 1 COMMENT '1正常 0禁用',
    create_time  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_username (username)
) ENGINE = InnoDB COMMENT '用户表';

-- -------------------------------------------------------------
-- 学生档案（求职意向）
-- -------------------------------------------------------------
CREATE TABLE t_student_profile (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    user_id          BIGINT      NOT NULL COMMENT '所属用户',
    real_name        VARCHAR(50)          DEFAULT NULL,
    school           VARCHAR(100)         DEFAULT NULL,
    major            VARCHAR(100)         DEFAULT NULL,
    degree           VARCHAR(20)          DEFAULT NULL COMMENT '大专/本科/硕士',
    grade            VARCHAR(20)          DEFAULT NULL COMMENT '大二/大三/研一',
    expect_city      VARCHAR(50)          DEFAULT NULL,
    expect_salary_min INT                 DEFAULT NULL COMMENT '期望日薪下限',
    expect_salary_max INT                 DEFAULT NULL,
    expect_position  VARCHAR(100)         DEFAULT NULL COMMENT '期望岗位方向',
    expect_days      INT                  DEFAULT NULL COMMENT '每周可实习天数',
    self_intro       VARCHAR(1000)        DEFAULT NULL,
    update_time      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_user (user_id)
) ENGINE = InnoDB COMMENT '学生档案';

-- -------------------------------------------------------------
-- 简历 - 教育经历
-- -------------------------------------------------------------
CREATE TABLE t_resume_edu (
    archived    TINYINT NOT NULL DEFAULT 0,
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL,
    school      VARCHAR(100)         DEFAULT NULL,
    major       VARCHAR(100)         DEFAULT NULL,
    degree      VARCHAR(20)          DEFAULT NULL,
    start_date  VARCHAR(20)          DEFAULT NULL,
    end_date    VARCHAR(20)          DEFAULT NULL,
    description VARCHAR(500)         DEFAULT NULL,
    PRIMARY KEY (id),
    KEY idx_user (user_id)
) ENGINE = InnoDB COMMENT '教育经历';

-- -------------------------------------------------------------
-- 简历 - 项目/实习经历
-- -------------------------------------------------------------
CREATE TABLE t_resume_exp (
    archived    TINYINT NOT NULL DEFAULT 0,
    experience_type VARCHAR(16) NOT NULL DEFAULT 'UNCLASSIFIED',
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL,
    company     VARCHAR(100)         DEFAULT NULL,
    position    VARCHAR(100)         DEFAULT NULL,
    start_date  VARCHAR(20)          DEFAULT NULL,
    end_date    VARCHAR(20)          DEFAULT NULL,
    description VARCHAR(1000)        DEFAULT NULL,
    PRIMARY KEY (id),
    KEY idx_user (user_id)
) ENGINE = InnoDB COMMENT '项目/实习经历';

-- -------------------------------------------------------------
-- 技能标签
-- -------------------------------------------------------------
CREATE TABLE t_tag (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    name       VARCHAR(50) NOT NULL COMMENT '标签名',
    category   VARCHAR(20) NOT NULL DEFAULT 'SKILL' COMMENT 'SKILL/INDUSTRY/CITY',
    use_count  INT         NOT NULL DEFAULT 0 COMMENT '被引用次数',
    PRIMARY KEY (id),
    UNIQUE KEY uk_name_category (name, category)
) ENGINE = InnoDB COMMENT '标签库';

-- -------------------------------------------------------------
-- 学生技能（简历标签）
-- -------------------------------------------------------------
CREATE TABLE t_user_skill (
    id      BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    tag_id  BIGINT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_tag (user_id, tag_id),
    KEY idx_tag (tag_id)
) ENGINE = InnoDB COMMENT '学生技能标签';

-- -------------------------------------------------------------
-- 数据来源
-- -------------------------------------------------------------
CREATE TABLE t_job_source (
    id              BIGINT      NOT NULL AUTO_INCREMENT,
    name            VARCHAR(50) NOT NULL COMMENT '来源名称',
    base_url        VARCHAR(200)         DEFAULT NULL,
    type            VARCHAR(20) NOT NULL DEFAULT 'IMPORT' COMMENT 'CRAWL/IMPORT/MANUAL',
    last_crawl_time DATETIME             DEFAULT NULL,
    job_count       INT         NOT NULL DEFAULT 0,
    PRIMARY KEY (id)
) ENGINE = InnoDB COMMENT '岗位数据来源';

-- -------------------------------------------------------------
-- 岗位
-- -------------------------------------------------------------
CREATE TABLE t_job (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    title            VARCHAR(120) NOT NULL COMMENT '岗位名称',
    company_name     VARCHAR(120) NOT NULL,
    company_size     VARCHAR(20)           DEFAULT NULL COMMENT '如 100-499人',
    industry         VARCHAR(50)           DEFAULT NULL,
    city             VARCHAR(50)  NOT NULL,
    category         VARCHAR(30)           DEFAULT NULL COMMENT '职能方向',
    district         VARCHAR(50)           DEFAULT NULL,
    salary_min       INT                   DEFAULT NULL COMMENT '日薪下限',
    salary_max       INT                   DEFAULT NULL COMMENT '日薪上限',
    salary_unit      VARCHAR(10)  NOT NULL DEFAULT 'DAY' COMMENT 'DAY/MONTH',
    edu_require      VARCHAR(20)           DEFAULT NULL,
    exp_require      VARCHAR(20)           DEFAULT NULL,
    days_per_week    INT                   DEFAULT NULL,
    duration_months  INT                   DEFAULT NULL,
    description      TEXT COMMENT '岗位描述',
    requirement      TEXT COMMENT '任职要求',
    source_id        BIGINT                DEFAULT NULL,
    source_url       VARCHAR(300)          DEFAULT NULL,
    publish_time     DATETIME              DEFAULT NULL,
    fingerprint      VARCHAR(32)           DEFAULT NULL COMMENT 'SimHash 文本指纹',
    status           TINYINT      NOT NULL DEFAULT 1 COMMENT '1上架 0下架',
    view_count       INT          NOT NULL DEFAULT 0,
    merged_count     INT          NOT NULL DEFAULT 1 COMMENT '合并了几条同源岗位',
    last_check_time  DATETIME              DEFAULT NULL COMMENT '最近一次有效性校验时间',
    offline_time     DATETIME              DEFAULT NULL COMMENT '下线时间',
    offline_reason   VARCHAR(120)          DEFAULT NULL COMMENT '下线原因',
    create_time      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_city (city),
    KEY idx_publish (publish_time),
    KEY idx_fingerprint (fingerprint),
    KEY idx_status (status)
) ENGINE = InnoDB COMMENT '岗位表';

-- -------------------------------------------------------------
-- 岗位-标签
-- -------------------------------------------------------------
CREATE TABLE t_job_tag (
    id       BIGINT NOT NULL AUTO_INCREMENT,
    job_id   BIGINT NOT NULL,
    tag_id   BIGINT NOT NULL,
    weight   INT    NOT NULL DEFAULT 1 COMMENT '权重',
    PRIMARY KEY (id),
    UNIQUE KEY uk_job_tag (job_id, tag_id),
    KEY idx_tag (tag_id)
) ENGINE = InnoDB COMMENT '岗位标签';

-- -------------------------------------------------------------
-- 收藏
-- -------------------------------------------------------------
CREATE TABLE t_favorite (
    id          BIGINT   NOT NULL AUTO_INCREMENT,
    user_id     BIGINT   NOT NULL,
    job_id      BIGINT   NOT NULL,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_job (user_id, job_id)
) ENGINE = InnoDB COMMENT '岗位收藏';

-- -------------------------------------------------------------
-- 投递记录（自用追踪，无企业端）
-- -------------------------------------------------------------
CREATE TABLE t_apply_record (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL,
    job_id      BIGINT      NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED' COMMENT 'SUBMITTED/VIEWED/INTERVIEW/REJECTED/OFFER',
    apply_time  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    remark      VARCHAR(300)         DEFAULT NULL,
    cover_letter    VARCHAR(600)     DEFAULT NULL COMMENT '投递时写的自荐语',
    contact         VARCHAR(120)     DEFAULT NULL COMMENT '投递时留下的联系方式',
    resume_snapshot VARCHAR(500)     DEFAULT NULL COMMENT '投递时的简历摘要快照',
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_job (user_id, job_id),
    KEY idx_user (user_id)
) ENGINE = InnoDB COMMENT '投递记录';

-- -------------------------------------------------------------
-- 订阅条件
-- -------------------------------------------------------------
CREATE TABLE t_subscription (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     BIGINT      NOT NULL,
    keyword     VARCHAR(100)         DEFAULT NULL,
    city        VARCHAR(50)          DEFAULT NULL,
    salary_min  INT                  DEFAULT NULL,
    enabled     TINYINT     NOT NULL DEFAULT 1,
    create_time DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_user (user_id)
) ENGINE = InnoDB COMMENT '岗位订阅';

-- -------------------------------------------------------------
-- 站内通知
-- -------------------------------------------------------------
CREATE TABLE t_notice (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    user_id     BIGINT       NOT NULL,
    title       VARCHAR(120) NOT NULL,
    content     VARCHAR(500)          DEFAULT NULL,
    type        VARCHAR(20)  NOT NULL DEFAULT 'SYSTEM' COMMENT 'SYSTEM/SUBSCRIBE',
    is_read     TINYINT      NOT NULL DEFAULT 0,
    create_time DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_user_read (user_id, is_read)
) ENGINE = InnoDB COMMENT '站内通知';
