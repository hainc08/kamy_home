# CR-121: Bot Zalo hỏi lại khi khách hỏi chưa rõ

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (01/01/2027, `docs/spec/06-he-thong.md` BR-BCF-26, BR-BCF-27)
- Trạng thái dev: Đã merge vào dev — commit f0b1b6d, ngày 01/01/2027

## Yêu cầu (nguyên văn)

> với những câu hỏi mơ hồ từ khách hàng có đang dùng AI để xác nhận lại cho khớp với dữ liệu đang có ko nhỉ

> okie tiến hành đi

Trước đó bot có hỏi lại "anh/chị hỏi mẫu nào" nhưng không gợi ý mã có thật; khách gõ sai một số là báo nhân viên.

## Đã đổi

- Khách gõ sai mã: bot hỏi có phải mã gần giống đang bán không ("773" → "mã 7732 Quần jean ống rộng phải không ạ?"), khách xác nhận mới báo giá. Khách nói không phải thì báo nhân viên.
- Khách hỏi chung ("có áo nào không"): bot tra trong app rồi kể tối đa 3 mẫu có thật, kèm mã và giá.
- Khách nói tiếp thiếu tên hàng ("cái trắng ấy, lấy size nhỏ"): bot hiểu là mẫu vừa nói, báo còn hàng, giá, xin số điện thoại để đặt.
- Tìm theo tên kèm màu ("áo trắng") ra đúng mã.
- Bot không mời khách gửi ảnh vì không xem được ảnh.
- Khách hỏi shop có làm việc gì không (ship Lào, trả góp) mà cài đặt không ghi: bot hẹn báo lại và báo nhân viên, không tự nói là shop không có.
- Câu đáp "không phải, mã khác cơ" không vào danh sách câu bot chưa trả lời được.

## Đã kiểm

- Test: `test/bothoilai.test.mjs`.
- AI thật, dữ liệu bịa: 17 kịch bản, 16 đạt ngay lượt đầu; câu ship Lào hỏng, đã thêm quy tắc và hỏi lại 4/4 đạt, trả góp 3/3, "cái trắng ấy" 3/3. Chưa thử trên Zalo thật.

## Còn lại / ghi chú

- Chỉ có ở bot chạy trong app (CR-120). Bot Python giữ cách cũ.
- Gần giống là lệch một lần gõ: thiếu, thừa, đảo hoặc sai một ký tự; thiếu, thừa tới hai ký tự ở đầu hoặc cuối mã. Mã dưới 3 ký tự thì không gợi ý.
- Việc hỏi lại đầu tiên khi có mã gần giống do code giữ; các trường hợp khác do AI làm theo quy tắc nên có lúc có thể quên.
