-- AI 对话：会话与消息
-- 说明：消息里除了 user / assistant，还存 tool 角色，用于刷新后重建工具调用痕迹

CREATE TABLE IF NOT EXISTS t_chat_session (
  id           BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id      BIGINT       NOT NULL,
  title        VARCHAR(60)  NOT NULL DEFAULT '新对话',
  create_time  DATETIME     NOT NULL,
  update_time  DATETIME     NOT NULL,
  KEY idx_user (user_id, update_time)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = 'AI 会话';

CREATE TABLE IF NOT EXISTS t_chat_message (
  id           BIGINT PRIMARY KEY AUTO_INCREMENT,
  session_id   BIGINT      NOT NULL,
  role         VARCHAR(16) NOT NULL COMMENT 'user / assistant / tool',
  content      TEXT        NULL,
  tool_name    VARCHAR(40) NULL,
  tool_payload JSON        NULL COMMENT '工具返回的岗位卡片等，供前端重建',
  create_time  DATETIME    NOT NULL,
  KEY idx_session (session_id, id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT = 'AI 会话消息';
