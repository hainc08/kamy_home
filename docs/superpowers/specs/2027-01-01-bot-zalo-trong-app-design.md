# Thiết kế: bot Zalo cho khách chạy trong app (CR-114)

## Ý định

Bot cho khách đang chạy bằng Python trên máy chủ dự án: máy tắt là bot tắt (01/01/2027 đã xảy ra). Gói web của Hostinger không chạy được Python. Đưa bot vào server Node của app để bot chạy 24/24 cùng app, không thuê thêm máy.

**Mục tiêu:** khách và nhân viên thấy bot cư xử y như bản Python ngày 31/12/2026 (commit `2613661`).
**Không làm đợt này:** tính năng mới cho bot, gợi ý câu hỏi đánh số, bot chủ shop, nhập khóa API trong app.
**Coi là hỏng nếu:** bot chậm hoặc lỗi kéo app chậm theo; lộ token, số điện thoại ra log; trả lời một tin hai lần; câu trả lời an toàn kém bản Python.

## Cách đã chọn

| Cách | Được, mất |
| --- | --- |
| Thuê VPS, giữ bot Python | Không viết lại, thêm tiền hằng tháng và một máy phải trông |
| **Viết lại bằng Node, nhận tin qua webhook** (chủ dự án chọn 01/01/2027) | Không thêm tiền, push là cập nhật; phải viết và kiểm lại toàn bộ |
| Viết lại bằng Node, vẫn hỏi `getUpdates` | Zalo khuyên chỉ dùng khi thử; server ngủ hoặc khởi động lại thì sót tin. Bỏ |

## Luồng

1. Zalo gửi `POST /api/bot/zalo`, kèm header `X-Bot-Api-Secret-Token`. Sai khóa trả 403.
2. Server ghi tin vào hàng chờ trong database, trả 200 ngay. Tài liệu Zalo không nói chờ bao lâu, có gửi lại hay không, nên không bắt Zalo chờ AI.
3. Xử lý nền: cùng một chat thì lần lượt, tối đa 4 chat cùng lúc. Luật giữ nguyên bản Python: lệnh nhân viên, tạm dừng, tắt bot, ngoài giờ, AI, tool, gửi trả lời.
4. Tra hàng, cấu hình, câu chưa trả lời được: gọi thẳng hàm trong server, không qua HTTP. Lưu cài đặt là bot dùng ngay.
5. Server khởi động lại giữa chừng (mỗi lần push): tin còn trong hàng chờ, chưa bắt đầu xử lý, không quá 10 phút thì xử lý tiếp. Tin đã bắt đầu xử lý thì không chạy lại mà báo nhân viên, để khách không nhận hai câu.

## Dữ liệu

| Nhóm | Nội dung | Giữ bao lâu |
| --- | --- | --- |
| `botchat/<chat_id>` | 20 tin gần nhất, 50 mã tin đã nhận, hàng chờ, giờ hết tạm dừng, mốc báo trong ngày, số đã báo nhân viên | Xóa khi 30 ngày không nhắn |
| `botkh/<mã>` | Tên, số điện thoại, nhu cầu, lúc để lại | Tới khi Admin, Chủ shop xóa |
| `botst/ngay` | Ngày và số tin hôm nay | Ghi đè mỗi ngày |

Cả ba chỉ server đọc ghi: không gửi cho máy nào, không vào lịch sử chỉnh sửa, không vào file sao lưu. `botkh` xem qua API riêng, chỉ Admin, Chủ shop.

**Thay đổi so với CR-094:** trước đây số điện thoại khách không vào app, chỉ nằm trên máy chạy bot. Nay phải lưu trong database của app, nên có màn xem và nút xóa.

## Khóa

Biến môi trường trên Hostinger: `ZALO_BOT_TOKEN`, `GEMINI_API_KEY`, `STAFF_CHAT_ID`, tùy chọn `GEMINI_MODEL`, `CF_MODEL`. Dùng chung `CF_ACCOUNT_ID`, `CF_AI_TOKEN` của AI trong app. Khóa webhook tự tính từ `ZALO_BOT_TOKEN` (HMAC-SHA256), không phải khai thêm. Thiếu `ZALO_BOT_TOKEN` hoặc `GEMINI_API_KEY` thì phần này tắt, app chạy như cũ. `KAMY_BOT_TOKEN` hết cần khi bỏ bản Python.

## Nối và ngắt

Cài đặt → Bot Zalo có dòng trạng thái và nút **Nối Zalo** / **Ngắt**, chỉ Admin. Nối là gọi `setWebhook` tới địa chỉ trang đang mở. Một token chỉ nối được một nơi, nên server không bao giờ tự nối lúc khởi động: dev và bản thật không giành nhau. Ngắt là gọi `deleteWebhook`; sau đó bật lại bot Python là về như cũ.

## Tự quyết

- Thông tin shop chỉ lấy từ Cài đặt; bỏ `shop.md`.
- Giờ tính theo giờ Việt Nam cố định, không theo giờ máy chủ.
- Không chuyển lịch sử chat cũ: `bot.db` mới có tin chạy thử, chưa có khách nào để lại số.
- Giữ thư mục `zalo_bot/` và các API `/api/bot/*` tới khi bản mới chạy ổn trên bản thật, rồi hỏi chủ dự án trước khi xóa.

## Nguồn

Tài liệu Zalo đọc ngày 01/01/2027: [setWebhook](https://bot.zaloplatforms.com/docs/apis/setWebhook/), [nội dung webhook](https://bot.zaloplatforms.com/docs/webhook/), [getUpdates](https://bot.zaloplatforms.com/docs/apis/getUpdates/), [sendMessage](https://bot.zaloplatforms.com/docs/apis/sendMessage/). Hostinger: [Python chỉ có trên VPS](https://www.hostinger.com/support/3648030-is-python-supported-at-hostinger/).
