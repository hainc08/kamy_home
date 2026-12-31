# CR-092: Bot Zalo trả lời câu khách hay hỏi

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi, 30/12/2026 (`docs/superpowers/specs/2026-12-29-api-bot-cau-hoi-khach-design.md`)
- Trạng thái dev: Chưa merge vào dev (đã làm trên nhánh `zalo-bot`)

## Yêu cầu (nguyên văn, phần chính)

> Khách hay hỏi
> - Có bao nhiêu mầu
> - Bao nhiêu size
> - giá
> - chiều dài : sẽ cập nhập trên mã hàng để pot đọc
> - vòng bụng : để êm S 31-32 , M 33-34 , L 35-36 , cái này mặc định
> - vòng mông cũng sẽ mặc định
> - trả hàng lỗi , mặc cả giá

> vòng êm là Để cả vòng sẽ là như thế này nhưng nhân 2 lên là 64

> Tôi sẽ ghi hết, mã nào không ghi bạn có thể trả lời khách : e sẽ báo lại sớm nhất có thể

## Đã làm

- `GET /api/bot/hang` trả thêm số màu, số size, danh sách size, nội dung ô Thông số (chiều dài, chất vải) và số đo theo size của mã quần, chân váy, đã tính sẵn cả vòng. Quy tắc ở `docs/spec/06-he-thong.md` mục 6.13.
- Cài đặt → Bot Zalo có bảng **Số đo theo size**: nhập số đo ngang một mặt, màn hình hiện luôn cả vòng; có sẵn vòng bụng S, M, L theo yêu cầu. Mục 6.14.
- Bot đọc số đo, chiều dài; thiếu thông tin thì nói "em sẽ báo lại anh/chị sớm nhất có thể" và báo nhân viên; hàng lỗi thì hỏi mã và lỗi trước rồi mới báo; mặc cả thì nhắc giá trước, khách xin tiếp mới báo; không tự chọn size cho khách.

## Đã kiểm

- `npm test` 774/774; `pytest` trong `zalo_bot/` 147/147; ca giao diện `BZ-`, `VT-` 18/18, `BZ-` trên giao diện mới 10/10.
- Hỏi AI thật (Gemini và Cloudflare) bằng dữ liệu bịa, phần gửi Zalo là giả: số màu, size, giá, chiều dài, số đo đều đúng. Lượt đầu bắt được bốn chỗ AI làm sai ý (tự chọn size, đọc bảng chung cho mã cụ thể, báo nhân viên ngay lần mặc cả đầu, tự thêm size khách không nói), đã siết quy tắc và hỏi lại thì đúng.
- Soát độc lập: sửa hai lỗi. Bot hứa báo lại mà AI quên báo thì chương trình tự báo nhân viên, tin không tới được thì xin số điện thoại; size đang hết không còn bị hiểu là còn. Hỏi lại AI thật thấy thêm một lỗi: AI lấy bảng số đo chung trả lời cho mã không có số đo, đã gắn lưu ý thẳng vào kết quả tra hàng.
- Test tích hợp (31/12/2026): 10 kịch bản app thật nối bot thật đều đạt, Zalo và AI là giả (`zalo_bot/test_tich_hop.py`). Danh sách kịch bản và phần thử tay ở `docs/kiem-thu/tich-hop-bot-zalo.md`; phần thử tay trên Zalo thật chưa làm.
- Chạy 16 kịch bản với AI thật và khách ảo (31/12/2026): lượt đầu 13/16, đã sửa ba ca lỗi (xin bớt lần đầu, thiếu vòng mông, hỏi size theo eo); kết quả chi tiết ở `docs/kiem-thu/tich-hop-bot-zalo.md` phần 2b. `pytest` 166/166.
- Nhóm Zalo thật (31/12/2026): 8/9 câu đạt; lỗi còn lại (báo hàng lỗi đủ mã mà nhân viên không nhận tin) đã sửa, hỏi lại AI thật 10/10, chưa nhắn lại trên Zalo. `pytest` 173/173.

## Còn lại / ghi chú

- Khách đặt hàng và để lại số: bot chỉ lưu danh sách khách, chưa báo nhân viên. Chờ shop quyết.

- Chờ số vòng mông S, M, L đo ngang. Chưa có thì bot nói sẽ báo lại.
- Ô Thông số (CR-089) chỉ có sau khi gộp với `dev`. Bot đọc cả ô này cho khách nên không ghi chuyện nội bộ vào đó.
- Gộp với `dev` đang xung đột ở `local/server.mjs` và `docs/kiem-thu/testcase.md`; xem lại số CR lúc gộp.
- Khi đưa lên chạy thật: cập nhật **bot trước, app sau**. Bot cũ gặp app mới sẽ chuyển trường mới cho AI khi chưa có quy tắc dùng.
- Lúc gộp với `dev`: thêm chữ nhắc "Bot Zalo đọc ô này cho khách" ở ô Thông số, vì ai sửa được ô Vị trí cũng ghi được vào đó.
- Việc nhỏ để sau: xóa một dòng size chưa hỏi lại; size khai lệch hoa thường (`S`, `s`) bị đếm hai lần; dấu gạch dài "31—32" bị báo sai dạng.
- Khi hỏi dồn, Gemini báo hết lượt và bot chuyển sang Cloudflare.
- AI không nói đúng từng chữ câu mẫu mỗi lần, nhưng nhân viên vẫn nhận tin.

## Tự quyết

- Mã nào có số đo do server xét theo tên: có "quần" hoặc "chân váy", không có "áo", "đầm", "bộ". Mã không ghi tên coi như chưa có thông tin.
- Ghi số quá 55 cm thì hỏi có phải số cả vòng không. Bản cấu hình cũ chưa có bảng thì giữ bảng đang lưu.
