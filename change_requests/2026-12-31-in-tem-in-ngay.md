# CR-097: In tem mở thẳng bảng in của máy

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (gửi trước mục 75)
- Trạng thái dev: Đã merge vào dev — commit 67c5097, ngày 31/12/2026

## Yêu cầu (nguyên văn)

"Ở phần in tem chưa có cài đặt để in đc" (kèm ảnh màn In tem phiếu trên iPhone)

## Nguyên nhân

Nút "In tem hóa đơn", "In tem dán gói hàng" chỉ tạo file PDF hoặc ảnh rồi tải về máy, không mở bảng in. Người dùng phải tự tìm file, mở ra rồi mới in được.

## Đã đổi

- "Kiểu file" đổi thành "Cách in" với ba lựa chọn, máy nhớ lựa chọn gần nhất:
  - In ngay (mặc định, kể cả máy từng chọn PDF, Ảnh PNG): mở bảng in của điện thoại hoặc máy tính, giấy đặt sẵn 80 mm, 58 mm, tem gói hàng 100 mm, dài vừa nội dung.
  - Ảnh PNG, PDF: trên điện thoại mở bảng Chia sẻ để gửi sang app của máy in; trên máy tính tải file về như cũ.
- Dưới lựa chọn có một câu hướng dẫn.
- Áp dụng cho phiếu cửa hàng chính và phiếu chi nhánh. Nội dung tem không đổi.
- Mã: `local/kamy-tem.js` (`window.kpTem`), nhóm `in_tem` trong `HTML_FIXES`.

## Đã kiểm

- Ca giao diện TEM-01 đến TEM-03: mở bảng in một lần mỗi lần bấm, xuất thử bản in ra đúng khổ 80, 58, 100 mm và một trang, gửi ảnh qua bảng Chia sẻ, đóng bảng thì không báo lỗi.

## Còn lại / ghi chú

- Trang web không tự nối được với máy in. Máy in phải được điện thoại hoặc máy tính nhận trước: iPhone chỉ in thẳng được máy có AirPrint; máy in nhiệt Bluetooth thì gửi ảnh sang app của hãng.
- Chưa thử với máy in thật và iPhone thật. Cần biết tên, loại máy in khách đang dùng.
- Tem dán gói hàng vẫn rộng 100 mm như bản đã duyệt; máy in 80 mm có thể thu nhỏ hoặc cắt mép.
