# CR-016: Không đổi, không xóa mã còn hàng; dừng kinh doanh mã

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, 20/12/2026
- Trạng thái dev: **Đã merge vào dev — commit 5815db0, ngày 20/12/2026** (chờ test); phần bổ sung chưa đẩy
- Liên quan: CR-004 (mã đang chuyển), CR-015 (nhật ký hủy, xóa)

## Yêu cầu (nguyên văn)

> Không cho phép đổi mã chỉ cho phép xác nhận dừng kinh doanh mã đó , xoá đi cũng không được phép, chỉ khi nào số lượng mã hàng về 0 thì cho phép đổi mã

## Đã đổi

| Việc | Cách chạy |
| --- | --- |
| Đổi mã | Chỉ khi mọi nơi đều 0: kho tổng, từng chi nhánh, hàng đang chuyển, hàng ở xưởng, hàng đã cắt chưa giao. Còn hàng thì ô mã bị khóa và ghi còn ở đâu. Số âm cũng là chưa về 0 |
| Xóa mã | Bỏ hẳn, kể cả khi hết hàng và kể cả Admin. Admin xóa toàn bộ dữ liệu và khôi phục bản sao lưu vẫn chạy |
| Dừng kinh doanh | Nút thay chỗ nút Xóa mã, ở chi tiết mã và form sửa. Cần quyền "Dừng kinh doanh mã" (trước là "Xóa mã"), mật mã, lý do. Mở lại bằng nút Kinh doanh lại |
| Mã đã dừng | Có nhãn, xếp cuối danh sách, không báo sắp hết. Không nhập thêm, không lập phiếu cắt mới. Hàng còn lại vẫn bán, trả, chuyển, kiểm kê, và hàng đang làm dở vẫn làm tiếp |
| Tên hàng, giá, màu, size, ảnh | Sửa như cũ, kể cả khi còn hàng |

Server chặn cả ba việc (đổi mã, xóa mã, dừng kinh doanh thiếu quyền), không chỉ ẩn nút.

## Tự quyết, chưa hỏi khách

- Mã đã dừng vẫn bán được hàng còn lại, vì phải bán hết thì tồn mới về 0.
- Mã tạo nhầm cũng không xóa được: hết hàng thì đổi thành mã đúng, hoặc dừng kinh doanh.

## Bổ sung 20/12/2026 (chủ dự án chốt)

- Màu, size còn hàng ở bất cứ đâu (kho tổng, chi nhánh, đang chuyển, ở xưởng) không xóa được, về 0 mới xóa. App chặn ngay khi bấm Xóa, server chặn khi lưu. Thay luật cũ là hỏi rồi bỏ số tồn (Q4, LỆCH-04).
