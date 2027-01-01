# CR-104: Số phiếu của chi nhánh đánh riêng

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 65197d9, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Số phiếu trên tem của chi nhánh và , chủ shop điều chỉnh lại tách biệt không dùng chung , nhưng mẫu phiếu đã chọn giao diện giừ nguyên bản chất"

## Đã đổi

- Mỗi chi nhánh có dãy số phiếu riêng, bắt đầu từ 1; cửa hàng chính có dãy riêng. Cùng một phiếu thì máy chi nhánh và máy chủ shop hiện cùng một số.
- Mẫu tem không đổi.
- Mã: nhóm `so_phieu_rieng` trong `HTML_FIXES` (hàm `onoN` của app).

## Tự quyết

- Số phiếu app tính theo thứ tự phiếu, không lưu lại, nên phiếu chi nhánh lập trước đây cũng hiện theo dãy mới. Tem đã in ra giấy có thể khác số trên màn hình.
- Phiếu thu, phiếu sắp hàng của chi nhánh cũng đánh theo dãy riêng.

## Đã kiểm

- CSP-01: hai chi nhánh và cửa hàng chính, xem ở máy chủ shop và máy chi nhánh.
