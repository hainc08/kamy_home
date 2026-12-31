# CR-081: Đặc tả hai bot Zalo, một cho khách, một cho chủ shop

- Ngày yêu cầu: 28/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Chưa (6 câu chờ chốt ở `docs/zalo-ai-bot-spec/README.md` mục 5)
- Trạng thái dev: Đã merge một phần vào dev — commit 58bcc36, ngày 31/12/2026 (bot khách hàng, phần cấu hình từ app; bot chủ shop chưa làm)

## Yêu cầu (nguyên văn, phần chính)

> viết spec tách thành 2 bot
> 1- hỗ trợ trả lời khách hàng
> 2- trả lời chủ shop

> có bổ sung cho tôi đi
> cấu hình api key trên phần admin luôn nhé

Kèm bản yêu cầu dài về API cho Zalo AI Bot; bảng đối chiếu từng mục ở `docs/zalo-ai-bot-spec/README.md` mục 8.

## Đã làm

- `docs/zalo-ai-bot-spec/`: phần chung, bot khách hàng, bot chủ shop, cấu hình và khóa API từ app. Chỉ tài liệu, không đổi code, dữ liệu.
- 29/12/2026, nhánh `zalo-bot`: bot khách hàng nhận cấu hình từ app, theo kế hoạch `docs/superpowers/plans/2026-12-28-bot-khach-cau-hinh-tu-app.md`. Màn Bot Zalo trong Cài đặt (bật tắt, giờ hoạt động, thông tin shop, hỏi đáp, cách nói, thời gian bot im, 10 bản trước, trạng thái bot); bot tự tải mỗi phút, giữ bản gần nhất khi app chết. Quy tắc ở `docs/spec/06-he-thong.md` mục 6.14.

## Chưa làm

Khóa API trong app, người nhận tin bằng mã (vẫn dùng `STAFF_CHAT_ID`), hỏi thử, gửi ảnh, thanh báo mất tín hiệu ở Trang chủ, bot chủ shop.

## Tự quyết

- Ba file thay cho chín, để không chép lại `docs/spec/`.
- Bot chủ shop: AI chỉ hiểu câu hỏi, server tính và soạn câu trả lời.
- "Đã giữ" gồm phiếu chờ cắt và hàng đã cắt chưa trừ NVL; không cộng hao hụt.
- Khóa API: chỉ Admin nhập, lưu mã hóa, không xem lại được, không vào sao lưu. Khóa để bot gọi app và khóa mã hóa vẫn ở biến môi trường.
