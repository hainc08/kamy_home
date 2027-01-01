# CR-122: Bot Zalo cho nhóm nhân viên hỏi tồn kho

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (01/01/2027, `docs/spec/06-he-thong.md` mục 6.17, thiết kế `docs/superpowers/specs/2027-01-01-bot-nhan-vien-design.md`)
- Trạng thái dev: Đã merge vào dev — commit ea363d2, ngày 01/01/2027

## Yêu cầu (nguyên văn)

> trong phần thông tin kho tôi có mô tả cụ thể mã sản phẩm số lượng còn ở đâu liệu tôi có thể hỏi mã 732 còn bao nhiêu và còn ở đâu thì zalo trả lời chính xác ko nhỉ

> giờ muốn tiến hành cấu hình con bot thứ 2 dành cho nhóm nhân viên

## Đã đổi

- Bot Zalo thứ hai, token `ZALO_BOT_NB_TOKEN`. Hỏi mã trong nhóm: trả kho chính theo màu, size, từng chi nhánh, từng xưởng, đang chuyển, đang giao khách, tổng thực tế, kèm giờ.
- Gõ sai mã thì hỏi lại; hỏi một màu thì chỉ tính màu đó; hỏi bằng tên thì AI tìm mã, nhiều mã thì liệt kê để chọn.
- Cài đặt → Bot Zalo → Bot nhân viên: nối, ngắt, duyệt và bỏ duyệt nhóm (chỉ Admin; Chủ shop chỉ xem).
- Bot khách không đổi: vẫn chỉ nói còn hay hết.

## Tự quyết

- Ai ở trong nhóm đã duyệt cũng xem được, nên không trả số tiền nào. Giá lẻ cũng không.
- Chat riêng với bot này không có số.
- Câu hỏi của nhân viên không lưu vào database, log. Server khởi động lại giữa chừng thì phải hỏi lại.
- AI không nhận số tồn; câu hỏi thì vẫn gửi sang AI khi trong câu không có mã đúng.
- Mỗi nhóm tối đa 30 câu một phút, quá thì bot im.

## Kiểm

`test/botnb.test.mjs` (số so với hàm của app), `test/botnbweb.test.mjs`, ca giao diện BZ-17, BZ-18. AI thật, dữ liệu bịa: `node tools/bot-nb-hoi-thu.mjs`, 10/10 ở cả hai lượt ngày 01/01/2027. Chưa thử trên Zalo thật.
