# CR-065: Phiếu chờ cắt mở ra có sẵn mã, màu, size, vải

- Ngày yêu cầu: 26/12/2026
- Người yêu cầu: khách, chủ dự án chuyển (đợt 1 của các mục 51 đến 57; số mục của khách không trùng số CR)
- Spec đã chốt: Rồi (26/12/2026, chủ dự án duyệt "sửa đợt 1")
- Trạng thái dev: Đã merge vào dev — commit d252118, ngày 26/12/2026

## Yêu cầu (nguyên văn)

> Khi làm phiếu cắt hàng chờ cắt xong chuyển giao cho người cắt, ở giao diện nhân viên cắt lá phiếu thể hiện rõ số size mầu cần cắt để nhìn cho đầy đủ, khi bấm vào phiếu cắt hàng chờ cắt  đó vẫn phải tìm mã lại 1 lần nữa, chỉnh lại bấm vào phiếu đó là mã hàng yêu cầu cắt hiện lên luôn tất cả các số lượng đã chọn ở các ô theo size theo mầu giữ nguyên, vải đã chọn cũng giữ nguyên , người cắt chỉ việc điền định mức, và chọn số cây để cắt, hoặc sửa lại số lượng nếu cần. Làm như vậy đỡ mất công thao tác quá nhiều
>

## Đã đổi

- Sản xuất › Cắt hàng › Báo cắt: **danh sách phiếu chờ cắt** ở đầu. Bấm vào là có sẵn mã, màu, số từng size, vải và cây đã chọn.
- Gõ trúng mã đang có phiếu chờ cắt mà chưa điền gì: tự điền đủ theo phiếu. Đã gõ số thì không đè.
- Thẻ việc của người cắt, phiếu cắt khi xem và in, hộp lưu phiếu: ghi **số từng size** của mỗi màu.
- Màn cắt của người cắt: ô "Gõ mã hàng" thu lại thành nút **Thêm mã khác**; bỏ ô chọn công đoạn bị thừa ở giao diện mới.
- Tải lại trang giữa chừng: bản nháp giữ cả số theo size, vải và phiếu đang cắt.

## Đã kiểm

- Giao diện: PC-01 đến PC-05, nhóm NG- (người cắt báo xong giống hệt thủ kho báo).

## Còn lại / ghi chú

- Chờ khách chốt: NVL trừ lúc báo cắt hay lúc giao nhà may. Đang giữ như cũ: lúc báo cắt.
