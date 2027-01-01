# CR-110: Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 87, phần 2)
- Trạng thái dev: Đã merge vào dev — commit ca8c9b5, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Ở giao diện đơn hàng,Tách biệt đơn hàng của chi nhánh và xưởng ra, ở phần loại đơn bổ sung các mục cần hiện lên ở đo thêm cho gọn, các việc dễ nhìn hơn"

## Đã đổi

- Đầu màn có ba nút Cửa hàng chính, Chi nhánh, Xưởng. Loại đơn đổi theo nơi (bảng ở spec `01` mục 1.7); loại chưa có phiếu nào thì ẩn.
- Thêm loại mới: Sắp hàng chờ, Chờ cắt, từng công đoạn ở xưởng, các loại phiếu của chi nhánh. Có từ hai chi nhánh thì lọc được từng chi nhánh.
- Bấm dòng mở đúng phiếu. Tìm, lọc ngày, PDF, Excel theo nơi đang xem.
- Mã: `local/kamy-donhang.js`, nhóm `don_theo_noi` trong `HTML_FIXES`. Chỉ hiển thị, không đổi số liệu.

## Tự quyết

- Phiếu nhập kho từ sản xuất chuyển sang Xưởng, phiếu nhập NCC cho chi nhánh chuyển sang Chi nhánh, nên số đơn ở Cửa hàng chính ít hơn trước.
- Bán thanh lý, mua bán vải và NVL vẫn ở màn riêng.

## Đã kiểm

- DHN-01 đến DHN-03, giao diện cũ và mới, ở 375, 768, 1440 px.
