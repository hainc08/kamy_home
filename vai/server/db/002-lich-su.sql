-- Bản cũ của mỗi bản ghi trước khi bị ghi đè hoặc xóa, kèm người làm (docs/06-THIET-KE-DB.md)
CREATE TABLE IF NOT EXISTS doc_history (
  seq     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  coll    VARCHAR(64)  NOT NULL,
  id      VARCHAR(200) NOT NULL,
  op      VARCHAR(8)   NOT NULL,
  data    JSON         NOT NULL,
  by_uid  VARCHAR(40)  NOT NULL DEFAULT '',
  by_name VARCHAR(80)  NOT NULL DEFAULT '',
  at      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY ban_ghi (coll, id, seq),
  KEY luc (at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
