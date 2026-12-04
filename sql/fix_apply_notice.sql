-- 清掉测试投递产生的通知，给演示投递补上对应的站内通知
USE intern_platform;

DELETE FROM t_notice WHERE user_id = 2 AND type = 'APPLY';

INSERT INTO t_notice (user_id, title, content, type, is_read, create_time)
SELECT 2, CONCAT('投递成功：', j.title), CONCAT(j.company_name, ' · ', j.city, '，可在「投递记录」里跟进进展'),
       'APPLY', 0, r.apply_time
FROM t_apply_record r
JOIN t_job j ON j.id = r.job_id
WHERE r.user_id = 2
ORDER BY r.id;

-- 最早那条当作已读，铃铛上留三条未读更像日常使用
UPDATE t_notice SET is_read = 1
WHERE user_id = 2 AND type = 'APPLY'
ORDER BY id LIMIT 1;
