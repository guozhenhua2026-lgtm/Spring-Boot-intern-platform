USE intern_platform;

-- 之前的演示数据挂到了 admin（user_id=1）名下，学生账号看不到，先清掉
DELETE FROM t_favorite WHERE user_id = 1;
DELETE FROM t_apply_record WHERE user_id = 1;
DELETE FROM t_favorite WHERE user_id = 2;
DELETE FROM t_apply_record WHERE user_id = 2;

INSERT INTO t_favorite (user_id, job_id)
SELECT 2, id FROM t_job WHERE status = 1
   AND (category = '技术' OR title LIKE '%开发%' OR title LIKE '%算法%')
 ORDER BY salary_max IS NULL, salary_max DESC LIMIT 4;

INSERT INTO t_apply_record (user_id, job_id, status, remark)
SELECT 2, id, 'OFFER', '两轮面试后拿到口头 offer' FROM t_job
 WHERE status = 1 AND category = '技术' AND salary_max >= 300 ORDER BY id DESC LIMIT 1;

INSERT INTO t_apply_record (user_id, job_id, status, remark)
SELECT 2, id, 'INTERVIEW', '约了下周一面' FROM t_job
 WHERE status = 1 AND category = '技术' AND salary_max >= 200
   AND id NOT IN (SELECT job_id FROM t_apply_record WHERE user_id = 2)
 ORDER BY id DESC LIMIT 1;

INSERT INTO t_apply_record (user_id, job_id, status, remark)
SELECT 2, id, 'SUBMITTED', '按官网链接提交了简历' FROM t_job
 WHERE status = 1 AND category = '技术'
   AND id NOT IN (SELECT job_id FROM t_apply_record WHERE user_id = 2)
 ORDER BY id DESC LIMIT 1;

INSERT INTO t_apply_record (user_id, job_id, status, remark)
SELECT 2, id, 'REJECTED', '简历关没过，方向不太匹配' FROM t_job
 WHERE status = 1 AND category = '技术'
   AND id NOT IN (SELECT job_id FROM t_apply_record WHERE user_id = 2)
 ORDER BY id DESC LIMIT 1;

SELECT (SELECT COUNT(*) FROM t_favorite WHERE user_id = 2) AS fav,
       (SELECT COUNT(*) FROM t_apply_record WHERE user_id = 2) AS applies;
