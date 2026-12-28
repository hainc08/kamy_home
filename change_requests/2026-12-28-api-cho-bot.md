# CR-078: API chỉ đọc cho bot Zalo tra mã hàng

- Ngày yêu cầu: 28/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (28/12/2026, `docs/spec/06-he-thong.md` mục 6.13)
- Trạng thái dev: Đã merge vào dev — commit f3bb221, ngày 28/12/2026 (khóa đã khai trên trang dev 28/12/2026). Phần bot trong `zalo_bot/`: Đã merge vào dev — commit 4ac8ff6, ngày 28/12/2026

## Yêu cầu (nguyên văn, phần chính)

> Thêm vào repo này một API chỉ đọc để bot Zalo của shop tra mã hàng: GET /api/bot/hang.

> API KHÔNG BAO GIỜ trả: giá vốn (cost, costPrev, costLock), giá buôn (priceW), số lượng tồn, khách, phiếu, công nợ. Chỉ chép từng trường được phép, không spread object sản phẩm.

> API chỉ đọc: không ghi database, không tạo phiên đăng nhập, không mở quyền cho API nào khác.

> Bot Zalo (Python, repo khác, chạy trên máy khác) gọi API này mỗi khi khách hỏi giá hoặc hỏi còn hàng, rồi đọc kết quả cho khách. Trả thừa trường là lộ dữ liệu ra ngoài.

Yêu cầu ghi mã CR-077; mã đó đã dùng cho chấm công, lương nên việc này là CR-078.

## Đã đổi

- `GET /api/bot/hang?ma=<mã>` hoặc `?tim=<từ khóa>`: trả mã, tên, giá lẻ, từng màu còn hay hết, các size còn hàng ở cửa hàng chính. Luật ở `local/bot.mjs`, route trong `local/server.mjs`.
- Bot gửi khóa riêng `KAMY_BOT_TOKEN` trong header, không dùng tài khoản đăng nhập. Chưa khai khóa thì API coi như không có (404).
- Khóa này không mở được API nào khác.
- Cách tạo, đổi khóa: `docs/van-hanh/runbook.md` mục 6d.
- Mã nguồn bot chuyển từ thư mục riêng vào `zalo_bot/` của repo này (chủ dự án yêu cầu 28/12/2026). Bot vẫn chạy riêng.
- Bot có thêm `zalo_bot/kamy.py` và tool `tra_hang`: khách hỏi mã, giá, màu, size thì tra API trước khi trả lời. Lỗi mạng hoặc 5xx thử lại một lần; không tra được, không thấy mã, chưa có giá, hỏi giá sỉ thì báo nhân viên.

## Tự quyết

- `ma` chỉ có khoảng trắng mà có `tim` thì tra theo `tim`.
- Ô tồn âm coi như hết hàng.
- Size xếp theo thứ tự khai ở mã hàng.

## Đã kiểm

- `test/bot-api.test.mjs` 9/9: đúng nguyên JSON mẫu (thừa một trường là hỏng), tìm bỏ dấu, 11 mã khớp, các mã lỗi, khóa bot gọi `/api/snapshot` vẫn 401.
- `npm test`: 698/698.
- Trang dev sau khi khai khóa: gọi không kèm khóa trả 401.
- `zalo_bot`: pytest 65/65 (16 ca mới); `kamy.py` gọi server chạy thật trên máy ra đúng giá, màu, size, sai khóa thì báo lỗi.

## Còn lại

- Khai `KAMY_URL`, `KAMY_BOT_TOKEN` trong `.env` của bot, gọi thử trang dev bằng khóa thật.
- `shop.md` còn bảng giá thử và danh sách tồn chép tay: bỏ khi đã đối chiếu giá thật.
- Chưa tính hàng ở chi nhánh: mã chỉ còn ở chi nhánh thì bot báo hết.
