# Bot Zalo cho nhóm nhân viên (CR-122)

**Mục đích:** nhân viên hỏi trong nhóm Zalo "7732 còn bao nhiêu, ở đâu", bot trả đúng số như màn Kho. Bot khách (CR-120) không đổi, vẫn không nói số lượng.

## Các cách đã cân nhắc

| Cách | Vì sao |
| --- | --- |
| **Duyệt theo nhóm (chọn)** | Cả nhóm dùng được ngay. Đổi lại, ai ở trong nhóm cũng xem được, nên chỉ trả số lượng, không trả số tiền nào |
| Từng người liên kết tài khoản (`docs/zalo-ai-bot-spec/02-bot-chu-shop.md`) | Đúng quyền từng người nhưng lâu. Để dành cho lúc cần giá vốn, công nợ |
| Dùng chung bot khách | Khách và nhân viên chung một đường vào, dễ lộ số. Bỏ |

## Chạy thế nào

- Token riêng `ZALO_BOT_NB_TOKEN`, địa chỉ nhận tin riêng `/api/bot/zalonb`. Trùng token bot khách thì bot này không chạy.
- Nhóm lạ nhắn: bot đáp mã nhóm bốn số, không có số liệu nào. Admin duyệt đúng mã đó ở Cài đặt → Bot Zalo. Bỏ duyệt thì mất quyền từ tin sau. Chat riêng không trả số.
- Hiểu câu hỏi: có mã đúng thì code tự nhận, không gọi AI. Mã gõ sai thì hỏi lại. Còn lại mới hỏi AI; AI chỉ trả về mã hoặc từ khóa và **không bao giờ nhận số tồn**. AI hỏng thì bot nhắc gõ mã.
- Câu trả lời do server soạn: kho chính theo màu, size; từng chi nhánh; đã cắt, từng xưởng; đang chuyển; đang giao khách; tổng thực tế. Cùng phép cộng với `tongOf` (CR-007). Ghi giờ lấy số.
- Câu hỏi về giá, lãi, công nợ, lương: bot nói chỉ xem được số lượng.

## Dữ liệu

`botnb/<mã chat>`: `{ ma, st: "cho" | "duoc", ten, at, byName, luc }`, chỉ server đọc ghi, không gửi máy nào, không vào sao lưu. Tối đa 20 nhóm chờ. Câu hỏi chỉ giữ trong bộ nhớ 10 phút để hiểu câu hỏi tiếp, không ghi database, không ghi log.

## Không làm

Giá vốn, lãi, công nợ, lương, vải, nguyên liệu, tính đủ thiếu, sửa dữ liệu từ Zalo.
