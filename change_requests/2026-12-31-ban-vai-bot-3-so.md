# CR-105: Bán vải: công tắc bớt 3 số cuối của tiền

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 65197d9, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Bán vải thêm nút bớt 3 só cuối ( ok)"

## Đã đổi

- Phần Bán vải, Cài đặt cửa hàng có mục "Chỉnh hiển thị số tiền" với nút "Bớt 3 số cuối của tiền". Bấm Lưu thì áp cho mọi máy và chi nhánh bên vải.
- Cách rút gọn giống CR-100. Ô nhập, phiếu in, PDF, Excel, tin nhắn gửi khách ghi số đầy đủ.
- Công tắc bên vải và bên quần áo tách riêng.
- Mã: dùng chung `local/kamy-sotien.js` (phục vụ ở `/vai/kamy-sotien.js`), trường `settings/shop.money3` trong dữ liệu vải.

## Đã kiểm

- LV-12: bật, tải lại, tắt; ô nhập giữ đủ số; bên quần áo không đổi theo.
