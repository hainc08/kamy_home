# CR-055: Ở chi nhánh, sửa mã hàng chỉ còn sửa giá bán

- Ngày yêu cầu: 25/12/2026
- Người yêu cầu: khách (yêu cầu 45)
- Trạng thái dev: Đã merge vào dev — commit 8e95e05, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 45. Ở giao diện của chi nhánh khi sửa mã mầu , size của mã hàng chỉ cho phép sửa giá bán để giá theo mặc định để ít phải chỉnh sửa khi cần hoặc hạ giá so với trước thôi không cho phép xem giá vốn và mọi thứ khắc

## Đã đổi

1. Mở một mã hàng trong chi nhánh: nút "Sửa mã, màu, size" thành **💰 Sửa giá bán**. Hộp mở ra chỉ có giá lẻ, giá buôn của chi nhánh đó; không có giá vốn, màu, size, tồn.
2. Hai ô giá điền sẵn giá đang áp, kèm dòng giá mặc định của cửa hàng chính. Bấm Lưu mà không đổi thì chi nhánh vẫn theo giá cửa hàng chính. Gõ lại đúng giá mặc định thì bỏ giá riêng.
3. Dòng "giá bán" ở mã hàng trong chi nhánh hiện đúng giá của chi nhánh (trước đây luôn hiện giá cửa hàng chính).

## Tự quyết

- Áp cho mọi người đang đứng trong chi nhánh, kể cả Admin. Sửa màu, size thì mở mã ở Kho cửa hàng chính.
- Nút chỉ hiện cho người có quyền Đổi giá bán ở chi nhánh đó. Server đã chặn sẵn nhân viên chi nhánh sửa mã hàng và đổi giá khi không có quyền.
- Nhân viên chi nhánh đi đường khác tới form sửa mã (trợ lý AI, bản nháp) cũng ra hộp giá.

Không đổi công thức nào.

## Đã kiểm

- Giao diện GCN-01 đến GCN-04 (đã thấy lỗi trước khi sửa), GB-01 đến GB-06.
