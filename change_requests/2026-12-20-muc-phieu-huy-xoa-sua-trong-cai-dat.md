# CR-015: Mục "Phiếu đã hủy, xóa, sửa" trong Cài đặt

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Cách làm đã chốt 20/12/2026
- Trạng thái dev: Đã merge vào dev — commit 6b15e3e, ngày 20/12/2026 (chờ test)
- Liên quan: CR-001, CR-005, CR-010 (Lịch sử chỉnh sửa), CR-004 (phiếu chuyển hàng)

## Yêu cầu (nguyên văn)

> Phiếu tự huỷ ,xoa ,sửa tập hợp hết về phần cài đặt thêm mục phiếu tự huỷ, xoá , sửa , mọi thứ tập hợp gọn gàng ở đo có thể tra theo ngày, để khôi phục lại chỉnh sửa lại tránh mất dấu thông tin.

## Hiện tại

| Đang có | Ở đâu | Thiếu |
| --- | --- | --- |
| Nhật ký hủy, xóa: tra theo ngày, khôi phục được | Cuối màn Nhân viên, chỉ Admin | Khó tìm; không có phần sửa; không khôi phục được phiếu chi nhánh, phiếu cắt, phiếu trở hàng |
| Lịch sử chỉnh sửa: ai, lúc nào, lý do, số cũ → mới | Dưới mục Chi nhánh | Chỉ xem, không quay về bản trước khi sửa được |
| Phiếu chi nhánh đã xóa | Mở từng phiếu trong chi nhánh | Không có danh sách chung |
| Phiếu chuyển hàng đã hủy | Danh sách Phiếu chuyển hàng | Không lập lại được từ phiếu đã hủy |

## Cách làm đề xuất

Một mục trong Cài đặt, có ba thẻ **Đã hủy**, **Đã xóa**, **Đã sửa**, gom cả bốn nguồn trên.

1. Lọc theo ngày (Hôm nay, 7 ngày, 30 ngày, từ ngày đến ngày), theo loại phiếu, theo nơi (cửa hàng chính, từng chi nhánh), và gõ chữ để tìm.
2. Mỗi dòng: loại và số phiếu, ngày phiếu, ai làm, lúc nào, lý do, tóm tắt hàng và tiền. Bấm vào xem đủ nội dung phiếu trước khi hủy, xóa, sửa.
3. Phiếu **đã hủy, đã xóa**: nút **Khôi phục** đưa phiếu về như cũ, tồn, công nợ, quỹ tính lại. Kho không đủ hoặc mã đã xóa thì báo rõ, không khôi phục nửa chừng.
4. Phiếu **đã sửa**: hiện bản cũ cạnh bản mới, nút **Mở phiếu để sửa** đưa thẳng vào form sửa đã điền sẵn số cũ. Người dùng xem lại rồi mới lưu, không tự ghi đè, vì sau lần sửa đó có thể đã có phiếu khác.
5. Phiếu **chuyển hàng** đã hủy: nút **Lập lại phiếu** điền sẵn như cũ, hai bên xác nhận lại từ đầu. Không khôi phục thẳng vì hàng đã về kho và có thể đã bán.
6. Khôi phục và sửa lại vẫn phải có mật mã, lý do, và được ghi vào Lịch sử chỉnh sửa.
7. Ai thấy: Admin, Chủ shop thấy hết và khôi phục được. Người có quyền Xem lịch sử chỉnh sửa chỉ xem, nhân viên chi nhánh chỉ thấy chi nhánh mình.
8. Nhật ký hủy, xóa ở màn Nhân viên chuyển về đây. Lịch sử chỉnh sửa giữ nguyên chỗ cũ.

## Giới hạn

- Phiếu sửa trước khi có lịch sử thì không có bản cũ để xem. Phiếu rất dài, lịch sử hiện chỉ giữ 10 dòng hàng đầu, nên từ bản này phải lưu đủ dòng của phiếu bị sửa.
- Xóa lịch sử (CR-010) thì phần "Đã sửa" của thời gian đó cũng mất, màn xóa phải báo trước điều này.

## Cách hiểu cần xác nhận

"Phiếu tự hủy" hiểu là phiếu do người dùng tự bấm hủy. App hiện không có phiếu nào tự hủy theo thời gian.

## Đã làm (20/12/2026)

- Spec: `docs/spec/06-he-thong.md` mục 6.10. Ca kiểm giao diện: PH2-01 đến PH2-14, KHO-43.
- Chủ shop khôi phục được như Admin (trước đây chỉ Admin).
- Thêm "Sửa lại theo bản cũ" cho: phiếu kho, phiếu bán, trả, nhập khác, xuất khác của chi nhánh, thu chi, vốn và chi phí, phiếu NVL, sắp hàng, cắt hàng, trở hàng. Phiếu sản xuất, trả tiền công, trả NCC NVL, thu nợ chi nhánh chỉ xem được bản cũ, vì app không có form sửa cho các loại này.
- Server từ chối người không phải Admin, Chủ shop khôi phục phiếu; nút Khôi phục nằm trong từng phiếu cũng ẩn với họ.
- Đổi tên màu, size của mã hết hàng: server đổi trong mọi phiếu kho cùng một lần ghi.

## Còn thiếu

- Danh sách này chưa xuất được PDF (Nhật ký hủy, xóa cũ có).
