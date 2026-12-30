# CR-089: Ô thông số sản phẩm, hiện ở góc trái ảnh mã hàng

- Ngày yêu cầu: 30/12/2026 (khách đánh số 69)
- Người yêu cầu: khách hàng
- Spec đã chốt: `docs/spec/01` mục 1.2 (BR-SP-18)
- Trạng thái dev: Đã merge vào dev — commit 823d022, ngày 30/12/2026
- Liên quan: CR-019 (ô vị trí để hàng)

## Yêu cầu (nguyên văn)

> 69
> Thêm mục miêu tả thông số của sản phẩm
> Cạnh ô vị trí, cơ chế sửa linh hoạt không cần mật mã, nhiều nhân viên phân quyền đều sửa được  như ô vị trí
>
> Khi viết xong nhưng miêu tả thông số sẽ hiện lên trên góc trái của ảnh sản phẩm, nếu mã hàng không thêm ảnh sản phẩm thì sẽ là ảnh giao diện của mã hàng luôn
>
> Hiện lên ảnh thì hiện gọn gàng và chuyên nghiệp nhé

## Đã đổi

- Thẻ mã hàng có ô Thông số cạnh ô Vị trí (điện thoại: ngay dưới). Gõ xong bấm ra ngoài là lưu, không hỏi mật mã, lý do. Ai sửa được ô vị trí thì sửa được ô này.
- Chữ hiện ngay ở góc trên bên trái ảnh, nền tối mờ. Dòng "Vải: cotton" thì chữ "cotton" in đậm.
- Mã chưa có ảnh: hiện khung bìa có mã, tên hàng và thông số.
- Mất mạng, hai máy cùng sửa, đóng thẻ lúc đang gõ: xử lý như ô vị trí.

## Tự quyết

- Một ô chung cho mọi nơi, vì thông số là của sản phẩm. Vị trí vẫn riêng từng nơi.
- Tối đa 300 ký tự. Chữ dài hơn chiều cao ảnh thì phần cuối bị ẩn trên ảnh, vẫn đủ trong ô.
- Chỉ hiện trên ảnh lớn của thẻ mã. Ảnh nhỏ trong danh sách quá bé để đọc; ảnh phóng to để sạch cho dễ xem hàng. Tệp ảnh gốc không bị sửa.
- Mã không có ảnh và chưa ghi thông số thì giữ như cũ, không hiện khung bìa.

## Kiểm

`test/vitri.test.mjs`, ca giao diện VT-07, VT-08, VT-09.
