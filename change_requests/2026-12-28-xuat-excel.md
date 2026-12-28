# CR-074: Nút Xuất Excel ở mọi mục

- Ngày yêu cầu: 28/12/2026 (mục 59, 60)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "okie tiến hành giúp tôi nhé")
- Trạng thái dev: Đã merge vào dev — commit 3068e89, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> Ở tất cả các mục có xuất pdf thì đều có nút xuất excel

> Tất cả các thư mục đều thêm nút xuất excel cần thì có thể xuất ra đc để xem tổng thể gọn gàng

## Đã đổi

- Mọi chỗ có nút Xuất PDF có thêm nút Xuất Excel ngay bên cạnh, xuất đúng phần đang xem (đúng mã đang tìm, đúng khoảng ngày đang chọn).
- Thêm nút Xuất Excel ở các màn chưa có Xuất PDF: Phiếu sắp hàng, các danh sách công nợ, danh sách phiếu cắt, Phiếu đã hủy xóa sửa, lịch sử dùng nguyên vật liệu, Tồn quỹ, Đơn vị vận chuyển, Nhân viên.
- Số tiền, số lượng trong file là số thật nên cộng được trong Excel. Số điện thoại, mã vạch giữ nguyên số 0 ở đầu.
- Theo quyền Xuất file như PDF. Người không được xem giá vốn thì file Kho không có cột giá vốn.
- Sửa lỗi có sẵn của phần xuất bảng: số có dấu cộng ("+300.000 đ") bị ghi thành số âm; dòng Tổng bị lệch cột.

Có ở cả hai giao diện. Không đổi công thức, không đổi dữ liệu.

## Đã kiểm

- Ca mới EXC-01 đến EXC-05: 20 màn ở cả hai giao diện, so tổng tồn và công nợ khách với app, quyền xuất file, quyền xem giá vốn, PDF vẫn ra PDF.
- `npm test` 671/671; `index.html` không đổi.
- Giao diện mới, có mật mã, đủ 705 ca: đạt hết.
- Giao diện cũ, có mật mã, đủ 708 ca: 707 đạt; ca MN-08 lỗi vì còn tìm ô "Hàng đang sản xuất" ở nhóm cũ (CR-075 đã chuyển), sửa ca và chạy lại thì đạt.

## Còn lại / ghi chú

- Hướng dẫn sử dụng chỉ có PDF, không có Excel vì toàn chữ.
- Excel bảng lương (danh sách nhân viên, ngày công, tạm ứng, tăng ca) làm cùng phần chấm công, lương.
