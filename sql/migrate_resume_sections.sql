ALTER TABLE t_resume_edu ADD COLUMN archived TINYINT NOT NULL DEFAULT 0;
ALTER TABLE t_resume_exp ADD COLUMN archived TINYINT NOT NULL DEFAULT 0,
    ADD COLUMN experience_type VARCHAR(16) NOT NULL DEFAULT 'UNCLASSIFIED';

START TRANSACTION;
UPDATE t_resume_exp SET experience_type = CASE
    WHEN position LIKE '%实习%' OR company REGEXP '有限公司|公司$' THEN 'INTERNSHIP'
    WHEN company REGEXP '项目|平台$|论坛$|管理系统$' OR position LIKE '%独立开发%' THEN 'PROJECT'
    ELSE 'UNCLASSIFIED' END;

UPDATE t_resume_edu a JOIN t_resume_edu b
    ON a.user_id=b.user_id AND a.id>b.id
    AND BINARY a.school <=> BINARY b.school AND BINARY a.major <=> BINARY b.major
    AND BINARY a.degree <=> BINARY b.degree AND BINARY a.start_date <=> BINARY b.start_date
    AND BINARY a.end_date <=> BINARY b.end_date AND BINARY a.description <=> BINARY b.description
SET a.archived=1;
UPDATE t_resume_exp a JOIN t_resume_exp b
    ON a.user_id=b.user_id AND a.id>b.id
    AND BINARY a.company <=> BINARY b.company AND BINARY a.position <=> BINARY b.position
    AND BINARY a.start_date <=> BINARY b.start_date AND BINARY a.end_date <=> BINARY b.end_date
    AND BINARY a.description <=> BINARY b.description
SET a.archived=1;
COMMIT;
