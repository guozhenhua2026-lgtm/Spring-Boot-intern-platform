-- ============================================================
-- 标签库扩充：面向真实实习岗位（运营/策划/设计/市场类占比高）
-- 原有 24 个 SKILL 标签以技术词为主，覆盖不到真实数据
-- ============================================================
USE intern_platform;

INSERT IGNORE INTO t_tag (name, category) VALUES
  ('游戏策划', 'SKILL'),
  ('文案策划', 'SKILL'),
  ('数值策划', 'SKILL'),
  ('游戏体验', 'SKILL'),
  ('游戏美术', 'SKILL'),
  ('内容运营', 'SKILL'),
  ('社区运营', 'SKILL'),
  ('用户增长', 'SKILL'),
  ('电商运营', 'SKILL'),
  ('活动策划', 'SKILL'),
  ('游戏运营', 'SKILL'),
  ('市场营销', 'SKILL'),
  ('品牌营销', 'SKILL'),
  ('广告投放', 'SKILL'),
  ('商务拓展', 'SKILL'),
  ('短视频', 'SKILL'),
  ('视频剪辑', 'SKILL'),
  ('摄影摄像', 'SKILL'),
  ('直播运营', 'SKILL'),
  ('视觉设计', 'SKILL'),
  ('交互设计', 'SKILL'),
  ('动效设计', 'SKILL'),
  ('用户研究', 'SKILL'),
  ('竞品分析', 'SKILL'),
  ('客户端开发', 'SKILL'),
  ('服务端开发', 'SKILL'),
  ('AI应用', 'SKILL'),
  ('Excel', 'SKILL'),
  ('数据结构', 'SKILL');

SELECT COUNT(*) AS skill_tags FROM t_tag WHERE category = 'SKILL';
