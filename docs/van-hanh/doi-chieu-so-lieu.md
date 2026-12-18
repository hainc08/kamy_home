# Đối chiếu số liệu khi chuyển dữ liệu từ claude.ai

Dùng ở hai lần: diễn tập trên máy (Task 8 kế hoạch production) và lúc go-live (Task 10). **Không ghi số thật của khách vào file này.** Chép bảng dưới sang `local/data/doi-chieu-<YYYYMMDD>.md` (ngoài git) rồi điền.

Nguyên tắc: cùng một file dữ liệu, số trên bản web phải khớp số trên claude.ai **tới từng đồng, từng cái**. Lệch một ô là dừng, không đi tiếp.

## 1. Lấy số trên claude.ai (chủ shop làm)

1. Mở app trên claude.ai, bấm ⚙ → **Tải toàn bộ dữ liệu (JSON)**. Giữ file `kamyhome-*.json`, không gửi qua kênh công khai.
2. Ngay sau đó, **không ai ghi thêm gì**, chụp màn hình các ô ở mục 3 (cột "claude.ai").
3. Tải ảnh sản phẩm nếu có (đặt tên `<id>.<đuôi>`, xem Câu hỏi mở 3 của kế hoạch).

## 2. Nạp vào bản web

Tắt server trước khi nạp (server chỉ đọc dữ liệu lúc khởi động). Nạp vào production: xem `runbook.md` mục 0 (dừng app, `--env-file`).

```
node local/import-json.mjs <file.json> --replace
node local/import-assets.mjs <thư-mục-ảnh> <file.json>   # in danh sách ảnh còn thiếu
```

Kiểm bảng in ra của `import-json`: cột "đã nạp" bằng cột "file ghi" ở mọi nhóm (không có dấu `← lệch`). File xuất từ claude.ai không chứa mật khẩu bảo mật và mật mã thao tác (`secure`, `pin`): chủ shop đặt lại trên bản web sau khi đối chiếu đạt.

Bật server, mở app, ghi số vào cột "Web".

## 3. Bảng đối chiếu

Ngày dữ liệu: ……  Người đối chiếu: ……  File: `kamyhome-….json` (số bản ghi theo nhóm: chép bảng in ra của import-json)

### Kho

| Ô trên app | claude.ai | Web | Khớp |
| --- | --- | --- | --- |
| Kho: số mã hàng | | | |
| Kho: tổng tồn (cái) | | | |
| Kho: tiền vốn trong kho | | | |
| Chi tiết hàng tồn kho: tổng | | | |

### Khách (6 ô công nợ, màn Khách)

| Ô trên app | claude.ai | Web | Khớp |
| --- | --- | --- | --- |
| khách xưởng đang nợ | | | |
| đang nợ NCC hàng | | | |
| khách chi nhánh đang nợ | | | |
| đang nợ NCC vải | | | |
| đang nợ NCC nguyên phụ liệu | | | |
| đang nợ tiền công gia công | | | |

### Báo cáo (chọn kỳ **Tất cả**)

| Ô trên app | claude.ai | Web | Khớp |
| --- | --- | --- | --- |
| TỒN QUỸ · tiền đang có | | | |
| Tiền mặt | | | |
| Trong tài khoản | | | |
| VỐN BAN ĐẦU | | | |
| VỐN THỰC TẾ | | | |
| Còn nợ NCC, xưởng | | | |
| Sau khi trả hết nợ | | | |
| So với vốn ban đầu (lãi/lỗ) | | | |
| Kho tổng: bán ra / doanh thu | | | |

### 5 mã hàng nhiều giao dịch nhất

Mỗi mã: gõ mã ở ô tìm kiếm, mở chi tiết, ghi tồn từng màu × size và giá vốn.

| Mã | Màu × size | Tồn claude.ai | Tồn Web | Giá vốn claude.ai | Giá vốn Web | Khớp |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

### Chi nhánh, vải (nếu shop dùng)

| Ô trên app | claude.ai | Web | Khớp |
| --- | --- | --- | --- |
| Chi nhánh cửa hàng: tồn từng chi nhánh | | | |
| Nhập vải · tồn vải: tổng mét / tiền | | | |

## 4. Khi lệch

1. Ghi ô lệch, số hai bên, chênh bao nhiêu.
2. Kiểm lại bảng in ra của `import-json` (thiếu nhóm hay thiếu bản ghi?).
3. Nếu dữ liệu nạp đủ mà số vẫn lệch: nguyên nhân nằm ở lớp shim/server (ngữ nghĩa `set merge`, `update`, thứ tự `orderBy('at')`). Mở ticket, **không** sửa logic trong `index.html`.
4. Go-live: lệch thì giữ khách ở claude.ai, không mở bản web cho nhân viên.

## 5. Kết quả diễn tập trên máy (18/12/2026, dữ liệu demo Excel)

Chưa có file xuất thật từ claude.ai, nên diễn tập kiểm phần web tự làm được: code mới (nhánh `dev`, P1) không làm đổi số so với code đã duyệt ở bản demo, và sao lưu tự động khôi phục ra đúng dữ liệu.

| Bài kiểm | Cách làm | Kết quả |
| --- | --- | --- |
| Code mới so với code bản demo | Nạp `local/data/seed-demo.json` vào hai kho trống, chạy code `main` (d271768) và code `dev`, chụp chữ 11 màn (Kho, Khách, Thu chi, Báo cáo, Đơn hàng, Nhập/Xuất, Chi tiết hàng tồn kho, Tổng quan kinh doanh, Nhập vải · tồn vải, Chi nhánh cửa hàng, Kết sổ cuối ngày) | 11/11 màn giống từng ký tự |
| Khôi phục từ sao lưu tự động | Lấy file `backups/kamyhome-*.json.gz` server vừa tạo, `import-json --replace` vào kho trống, chạy server, chụp lại 11 màn | 11/11 màn giống từng ký tự; 5 nhóm, số bản ghi khớp |

Dữ liệu demo ít (2 mã hàng, công nợ và tiền đều 0 đ) nên chưa thay được bài đối chiếu thật: bảng ở mục 3 vẫn phải làm với file xuất thật của khách trước go-live.
