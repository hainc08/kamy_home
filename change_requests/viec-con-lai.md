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

- [x] Bot khách hàng: cấu hình từ app, xong trên nhánh `zalo-bot` (CR-081).
- [x] Đưa nhánh `zalo-bot` vào `dev` (31/12/2026).
- [ ] Chép nội dung `shop.md` vào Cài đặt → Bot Zalo rồi lưu, chạy bot từ `zalo_bot/`.
- [ ] Bật Bán vải trên trang dev: khai `VAI_MYSQL_*` ở hPanel, rồi chuyển dữ liệu Kamy vải cũ (CR-037, runbook mục 6b).
- [ ] Khóa Cloudflare để bật AI (CR-035).
- [ ] Thử trên điện thoại thật: quét QR (CR-072), mở ứng dụng ngân hàng (CR-073), in tem.
- [ ] Nguyên vật liệu cũ: tích nơi giao là may hay hoàn thiện (CR-068).
- [ ] Lên bản chính thức: chờ chủ dự án báo.

## Để sau: chờ khách trả lời

- [x] Sai mật khẩu 5 lần thì khóa đăng nhập tài khoản đó 15 phút: giữ nguyên; email báo cáo hằng ngày: không cần (CR-003, chốt 30/12/2026).

## Yêu cầu của khách đã nhận, chưa làm (mục 81 đến 85, nhận 01/01/2027)

Làm theo thứ tự dưới đây. Khi bắt đầu mục nào thì mở file CR, chép nguyên văn yêu cầu và cập nhật `docs/spec/`.

- [x] (CR-111) Mục 85, phần còn lại: màn bán, xuất dùng NVL và vải theo bố cục màn nhập; bán theo đơn vị mua hoặc tự chọn cái, mét, cuộn; ô tích đơn giá; thêm khách ngay tại màn. Phần màn bị kéo ngang đã xong (CR-108).
- [x] (CR-112) Mục 84: ẩn ảnh ở hàng bán nhiều, bán ít trong Báo cáo và ở danh mục hàng, bấm vào mới hiện; đề xuất cách làm app mượt hơn.
- [x] (CR-115) Mục 82: việc bàn giao thành từng dòng tin có giờ đến ở khung trò chuyện, bấm mở thẳng phiếu, làm xong tự ẩn.
- [x] (CR-116) Mục 81: Trang chủ chi nhánh giống cửa hàng chính; ô tìm kiếm của chi nhánh ra hết các mục, kèm các ứng dụng liên quan.
- [x] (CR-114) Mục 83: bỏ hoặc bổ sung tìm kiếm trong Báo cáo; sao lưu mỗi ngày, giữ 30 ngày; khôi phục về một ngày và xóa toàn bộ dữ liệu phải gõ mật mã 3 lần; xóa công nợ về 0 theo khách, NCC, chi nhánh, nhà gia công, không đổi hàng hóa. Khách chốt 01/01/2027: chỉ đưa số nợ về 0, không tính vào lãi lỗ, để chỉnh cho khớp thực tế khi shop chuyển từ cách cũ sang.

## Để sau: làm được ngay khi có yêu cầu

- [ ] Gợi ý làm app mượt hơn: ảnh nhỏ cho danh sách; chốt số dư theo năm để không tải hết phiếu cũ (CR-112).
- [x] Bán vải: sửa giá nhập của phiếu đã có cây bán, lãi các phiếu đã bán tính lại theo (CR-117).
- [x] Mục 64: gõ vài ký tự ra mã vải, NVL đã có; "NCC đã nhân quy đổi" tích sẵn (CR-118).
- [x] Mục 88: công tắc cho phiếu đi chi nhánh chuyển thẳng (CR-123).
- [x] Mục 89: tài khoản chi nhánh mở app nhanh hơn (CR-124).
- [x] Mục 61, 63: sửa ngay trên bảng công nợ nhà gia công, khách, NCC, vận chuyển (CR-082).
- [x] So phần Bán vải với mockup ở máy tính (CR-080).
- [x] Nút đính kèm đôi khi hiện dấu + thay vì ghim giấy, do thứ tự tải trang (`kep` trong `local/kamy-man.js`).
