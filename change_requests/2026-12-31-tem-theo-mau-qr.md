# CR-098: Tem hóa đơn theo mẫu giấy của khách, ảnh QR tài khoản

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (mục 75)
- Trạng thái dev: Đã merge vào dev — commit 386a2a5, ngày 31/12/2026

## Yêu cầu (nguyên văn)

"75 trên in tem dạng ảnh png. Thiết kế giao diện cho tôi tương tự như ảnh trên, ở phần thông tin cửa hàng trong cài đặt chỗ phần tài khoản thêm ô chèn ảnh để đưa ảnh qr của tài khoản lên tem theo tuỳ chọn thay đôi của mình. Lưu ý: hiện tên mã hàng, và mầu hàng, tên hàng không cần hiện lên" (kèm ảnh hóa đơn giấy K80 đang dùng)

## Đã đổi

- Tem hóa đơn (In ngay, Ảnh PNG, PDF; K80 và K58) theo bố cục mẫu: tên cửa hàng, dòng giới thiệu, logo cạnh điện thoại và địa chỉ, số tài khoản, tiêu đề, số phiếu, ngày giờ, khách; bảng Đơn giá, SL, Thành tiền; tổng, số tiền bằng chữ, ảnh QR, lời cuối.
- Dòng hàng chỉ có mã và màu, không có tên hàng.
- Cài đặt, Thông tin cửa hàng: thêm ảnh mã QR của tài khoản (chọn, đổi, bỏ) và dòng giới thiệu; số tài khoản, dòng cuối gõ được nhiều dòng.
- Sửa lỗi có sẵn: chọn ảnh logo xong thì logo không được lưu.
- Mã: `bill`, `docSo`, `gom` ở `local/kamy-tem.js`; nhóm `tem_mau` trong `HTML_FIXES`; ô nhập ở `local/kamy-cuahang.js`; trường `shop.qr`, `shop.slog`.

## Tự quyết, khác mẫu

- Giữ số tiền đầy đủ (160.000), mẫu ghi theo nghìn (160).
- Các size cùng mã, cùng màu, cùng giá gom một dòng, ghi size trong ngoặc: "8416 - Đen (S 2, M 3)".
- Giữ dòng Đã trả, Còn nợ như tem cũ. Dòng Hàng tặng, Giảm giá chỉ hiện khi phiếu có.
- Số tài khoản, QR, dòng cuối tự đặt chỉ in trên phiếu bán; phiếu nhập, trả hàng dùng cùng bố cục nhưng không có các phần này.
- Phiếu chi nhánh dùng điện thoại, địa chỉ của chi nhánh, chung tài khoản và QR của cửa hàng.

## Đã kiểm

- TEM-01 đến TEM-05, SHP-01 đến SHP-04 ở giao diện cũ và mới; tạo ảnh PNG thật hai khổ giấy và đối chiếu với mẫu.

## Còn lại / ghi chú

- Chưa quét thử QR trên tem in bằng máy in thật.
