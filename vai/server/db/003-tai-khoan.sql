-- Tài khoản đăng nhập bằng tên (CR-004). Bảng users, sessions, meta cũ giữ nguyên, không dùng nữa.
CREATE TABLE IF NOT EXISTS accounts (
  uid        VARCHAR(40)  NOT NULL PRIMARY KEY,
  username   VARCHAR(30)  NOT NULL UNIQUE,
  name       VARCHAR(80)  NOT NULL DEFAULT '',
  email      VARCHAR(190) NOT NULL DEFAULT '',
  role       VARCHAR(16)  NOT NULL,
  locked     TINYINT      NOT NULL DEFAULT 0,
  salt       CHAR(32)     NOT NULL,
  hash       CHAR(64)     NOT NULL,
  created_at BIGINT       NOT NULL DEFAULT 0,
  created_by VARCHAR(80)  NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS account_sessions (
  token      CHAR(64)     NOT NULL PRIMARY KEY,
  uid        VARCHAR(40)  NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY theo_nguoi (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
