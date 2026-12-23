-- VIEW báo cáo đọc từ docs, tạo lại mỗi lần server khởi động. Giờ Việt Nam (UTC+7), chi_nhanh rỗng = cửa hàng chính.
-- Chỉ trình bày lại dữ liệu. Công nợ, vốn, lãi lỗ tính ở web/js/10-cong-thuc.js.
CREATE OR REPLACE VIEW v_mau_vai AS
SELECT id, JSON_VALUE(data,'$.code') AS ma, JSON_VALUE(data,'$.name') AS ten, COALESCE(JSON_VALUE(data,'$.unit'),'m') AS don_vi,
  CAST(JSON_VALUE(data,'$.cost') AS DECIMAL(18,2)) AS gia_nhap, CAST(JSON_VALUE(data,'$.price') AS DECIMAL(18,2)) AS gia_ban
FROM docs WHERE coll = 'fabrics';

CREATE OR REPLACE VIEW v_cay_vai AS
SELECT id, COALESCE(JSON_VALUE(data,'$.br'),'') AS chi_nhanh, JSON_VALUE(data,'$.fab') AS mau_vai, COALESCE(JSON_VALUE(data,'$.color'),'') AS mau,
  JSON_VALUE(data,'$.lot') AS lo, CAST(JSON_VALUE(data,'$.len') AS DECIMAL(18,2)) AS dai, CAST(COALESCE(JSON_VALUE(data,'$.left'),'0') AS DECIMAL(18,2)) AS con_lai,
  CAST(COALESCE(JSON_VALUE(data,'$.cost'),'0') AS DECIMAL(18,2)) AS gia_von, JSON_VALUE(data,'$.src') AS phieu,
  CASE WHEN JSON_VALUE(data,'$.bulk') IS NULL THEN 0 ELSE 1 END AS ton_ky_truoc
FROM docs WHERE coll = 'rolls';

CREATE OR REPLACE VIEW v_ton_kho AS
SELECT c.chi_nhanh, c.mau_vai, m.ma, m.ten, c.mau, m.don_vi, SUM(CASE WHEN c.ton_ky_truoc = 0 THEN 1 ELSE 0 END) AS so_cay,
  SUM(c.con_lai) AS so_luong, SUM(ROUND(c.con_lai * c.gia_von)) AS gia_tri
FROM v_cay_vai c LEFT JOIN v_mau_vai m ON m.id = c.mau_vai WHERE c.con_lai > 0
GROUP BY c.chi_nhanh, c.mau_vai, m.ma, m.ten, c.mau, m.don_vi;

CREATE OR REPLACE VIEW v_doi_tac AS
SELECT id, COALESCE(JSON_VALUE(data,'$.br'),'') AS chi_nhanh, JSON_VALUE(data,'$.kind') AS loai, JSON_VALUE(data,'$.name') AS ten, JSON_VALUE(data,'$.phone') AS dien_thoai,
  CAST(COALESCE(JSON_VALUE(data,'$.ob'),'0') AS DECIMAL(18,2)) AS no_dau_ky
FROM docs WHERE coll = 'partners';

CREATE OR REPLACE VIEW v_phieu AS
SELECT id, COALESCE(JSON_VALUE(data,'$.br'),'') AS chi_nhanh, JSON_VALUE(data,'$.type') AS loai, JSON_VALUE(data,'$.no') AS so_phieu,
  TIMESTAMPADD(SECOND, FLOOR(CAST(JSON_VALUE(data,'$.at') AS DECIMAL(20,0)) / 1000) + 25200, '1970-01-01 00:00:00') AS luc,
  JSON_VALUE(data,'$.partner') AS doi_tac, CAST(COALESCE(JSON_VALUE(data,'$.total'),'0') AS DECIMAL(18,2)) AS tong_tien,
  JSON_VALUE(data,'$.to') AS noi_nhan, JSON_VALUE(data,'$.st') AS trang_thai, JSON_VALUE(data,'$.by') AS nguoi_lap
FROM docs WHERE coll = 'moves';

CREATE OR REPLACE VIEW v_phieu_dong AS
SELECT d.id AS phieu, j.dong, j.mau_vai, j.mau, j.so_luong, j.don_gia, j.thanh_tien
FROM docs d, JSON_TABLE(d.data, '$.lines[*]' COLUMNS (dong FOR ORDINALITY, mau_vai VARCHAR(200) PATH '$.fab', mau VARCHAR(200) PATH '$.color',
  so_luong DECIMAL(18,2) PATH '$.qty', don_gia DECIMAL(18,2) PATH '$.price', thanh_tien DECIMAL(18,2) PATH '$.amt')) j
WHERE d.coll = 'moves';

CREATE OR REPLACE VIEW v_thu_chi AS
SELECT id, COALESCE(JSON_VALUE(data,'$.br'),'') AS chi_nhanh, JSON_VALUE(data,'$.dir') AS chieu, JSON_VALUE(data,'$.method') AS cach_tra,
  CAST(COALESCE(JSON_VALUE(data,'$.amount'),'0') AS DECIMAL(18,2)) AS so_tien, JSON_VALUE(data,'$.partner') AS doi_tac, JSON_VALUE(data,'$.move') AS phieu,
  TIMESTAMPADD(SECOND, FLOOR(CAST(JSON_VALUE(data,'$.at') AS DECIMAL(20,0)) / 1000) + 25200, '1970-01-01 00:00:00') AS luc
FROM docs WHERE coll = 'payments';

CREATE OR REPLACE VIEW v_chi_phi AS
SELECT id, COALESCE(JSON_VALUE(data,'$.br'),'') AS chi_nhanh, JSON_VALUE(data,'$.cat') AS loai,
  CAST(COALESCE(JSON_VALUE(data,'$.amount'),'0') AS DECIMAL(18,2)) AS so_tien, JSON_VALUE(data,'$.partner') AS doi_tac, JSON_VALUE(data,'$.move') AS phieu,
  TIMESTAMPADD(SECOND, FLOOR(CAST(JSON_VALUE(data,'$.at') AS DECIMAL(20,0)) / 1000) + 25200, '1970-01-01 00:00:00') AS luc
FROM docs WHERE coll = 'expenses';
