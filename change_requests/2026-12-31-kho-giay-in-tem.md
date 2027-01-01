# CR-103: Chọn khổ giấy khi in tem

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 65197d9, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"In team trên điện thoại Androi và cả iphone, mở bằng trình duyệt hãng mẫu máy in đa dạng tuỳ chọn lựa, khổ giấy tuỳ chọn nhiều loại đáp ứng trên thị trường có tôi muôn cũng có"

## Đã đổi

- Màn In tem, tem hóa đơn: K80, K58 và "Khổ khác". Tem dán gói hàng có ô chọn khổ riêng.
- Khổ có sẵn: giấy cuộn 57, 58, 76, 80, 100, 110 mm; tờ A7, A6, A5 dọc, A5 ngang, A4; tem dán từ 40 × 30 đến 100 × 180 mm. Không có trong danh sách thì tự nhập: rộng 30 đến 300 mm, dài 20 đến 450 mm, bỏ trống chiều dài là giấy cuộn.
- Mỗi máy nhớ khổ đã chọn. In ngay, Ảnh PNG, PDF cùng dùng khổ này.
- Tờ có chiều dài cố định: nội dung dài thì thu nhỏ dần, hết mức thì sang trang. Tem gói hàng quá nhỏ thì bỏ danh sách hàng và người gửi, giữ người nhận, tổng số, tiền thu hộ.
- Mã: `local/kamy-tem.js` (`CUON`, `TO`, `TEM`), nhóm `in_tem` trong `HTML_FIXES`.

## Tự quyết

- Trang web không tự dò, không tự nối được máy in. Máy in chọn ở bảng in của điện thoại hoặc máy tính, hoặc gửi ảnh, PDF sang app của hãng máy in.
- Mặc định giữ như cũ: hóa đơn K80 hoặc K58, tem gói hàng 100 mm.

## Đã kiểm

- KGI-01, KGI-02: chọn khổ, tự nhập, nhớ theo máy, PDF đúng kích thước, tem nhỏ vừa một trang, tờ rời dài thì sang trang. Các ca TEM- cũ vẫn đạt ở hai giao diện.

## Còn lại / ghi chú

- Kiểm bằng Chrome giả lập, chưa in thử trên máy in thật ở Android và iPhone.
- Hóa đơn bên Bán vải (`/vai/`) vẫn chỉ có K80, K58.
