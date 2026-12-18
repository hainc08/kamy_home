-- Cấu trúc bảng cho Kamyhome (chạy tự động lần đầu tạo container)
-- Mọi bảng của app (fabrics, rolls, moves, payments, settings, staff, invites, members, logs...)
-- nằm chung bảng docs: coll = tên bảng app, id = mã bản ghi, data = cả bản ghi dạng JSON.
CREATE TABLE IF NOT EXISTS docs (
  coll       VARCHAR(64)  NOT NULL,
  id         VARCHAR(200) NOT NULL,
  data       JSON         NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (coll, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS users (
  email      VARCHAR(190) NOT NULL PRIMARY KEY,
  uid        VARCHAR(40)  NOT NULL UNIQUE,
  name       VARCHAR(80)  NOT NULL DEFAULT '',
  salt       CHAR(32)     NOT NULL,
  hash       CHAR(64)     NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  token      CHAR(64)     NOT NULL PRIMARY KEY,
  email      VARCHAR(190) NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Cấu hình chung (vd. owners = danh sách email chủ cửa hàng)
CREATE TABLE IF NOT EXISTS meta (
  k VARCHAR(64) NOT NULL PRIMARY KEY,
  v JSON        NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
