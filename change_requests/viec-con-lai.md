# Việc còn lại

Cập nhật 28/12/2026. Xong việc nào thì xóa dòng đó, ghi kết quả vào file CR tương ứng.

## Đang làm: API cho bot Zalo (CR-078)

- [x] API `GET /api/bot/hang` đã có trên trang dev.
- [x] Chủ dự án tạo khóa, khai `KAMY_BOT_TOKEN` ở hPanel (runbook mục 6d).
- [x] Gọi trang dev không kèm khóa: ra 401.
- [x] Mã nguồn bot đã vào `zalo_bot/`, đã có phần gọi API.
- [ ] Điền `KAMY_URL`, `KAMY_BOT_TOKEN` vào `.env` của bot, gọi thử bằng khóa thật, so giá với app.
- [ ] Đổi khóa Cloudflare của bot (khóa cũ nằm ở dòng ghi chú trong `.env`).
- [ ] Chuyển `.env`, `bot.db` sang `zalo_bot/`, chạy bot từ đó, bỏ thư mục cũ.
- [ ] Bỏ bảng giá thử và danh sách tồn chép tay trong `shop.md`.

## Để sau: chờ chủ dự án

- [ ] Bot khách hàng: cấu hình từ app, đã có kế hoạch `docs/superpowers/plans/2026-12-28-bot-khach-cau-hinh-tu-app.md`, chủ dự án để làm sau (CR-081).
- [ ] Bật Bán vải trên trang dev: khai `VAI_MYSQL_*` ở hPanel, rồi chuyển dữ liệu Kamy vải cũ (CR-037, runbook mục 6b).
- [ ] Khóa Cloudflare để bật AI (CR-035).
- [ ] Thử trên điện thoại thật: quét QR (CR-072), mở ứng dụng ngân hàng (CR-073), in tem.
- [ ] Nguyên vật liệu cũ: tích nơi giao là may hay hoàn thiện (CR-068).
- [ ] Lên bản chính thức: chờ chủ dự án báo.

## Để sau: chờ khách trả lời

- [ ] Lương chưa trả có tính vào chi phí của tháng không (CR-077, CR-079).
- [ ] Ngày công mặc định một tháng là 26 hay 30 (CR-077).
- [ ] Khóa máy sau 15 phút không dùng, email báo cáo hằng ngày: có cần không (CR-003).

## Để sau: làm được ngay khi có yêu cầu

- [ ] Mục 61: tắt bật mật mã, ô Sửa hàng ở bảng bù trừ, sửa ngay trên bảng công nợ; khách đã chốt 29/12/2026 (CR-082).
- [ ] Phiếu chuyển công đoạn chỉ hiện đúng màu đã tích, đúng mã đã chọn; bước chọn lô cho Nhập hàng thành phẩm (CR-082).
- [ ] So phần Bán vải với mockup ở máy tính (CR-080 chưa làm phần này).
- [ ] Nút đính kèm đôi khi hiện dấu + thay vì ghim giấy, do thứ tự tải trang (`kep` trong `local/kamy-man.js`).
