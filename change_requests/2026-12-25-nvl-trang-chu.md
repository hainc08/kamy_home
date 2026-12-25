# CR-058: Trả mục Nguyên vật liệu / chi phí về trang chủ

- Ngày yêu cầu: 25/12/2026
- Người yêu cầu: khách (kèm 2 ảnh)
- Trạng thái dev: Đã merge vào dev — commit `b87b288`, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> Giao diện này đã biến mất khỏi màn hình chính kiểm tra trả lại về vị trí ban đầu

Bổ sung cùng ngày (yêu cầu 48):

> Giao diện này đã biến mất khỏi màn hình chính kiểm tra trả lại về vị trí ban đầu , sửa lại tên thành nguyên vật liệu/ chi phí/ lương công nhân, làm nổi bật lên cả phần này và phần nhập tồn kho đầu kì ...

## Nguyên nhân

Dựng lại trên máy, có hai việc làm nút mất hẳn mà nút Nhập NVL bên cạnh vẫn còn:

1. Mục bị tích ẩn ở Cài đặt › Ẩn các mục không dùng. Dấu ☑ ở đó nghĩa là đang ẩn, áp cho cả shop, dễ tích nhầm.
2. Tài khoản bị tắt quyền "Xem vốn, chi phí, giá thành".

Đã rõ (25/12/2026): người dùng xác nhận đúng việc 1, mục bị tắt trong Cài đặt.

## Đã đổi

- Mục này không cho ẩn trong Cài đặt nữa; dấu ẩn đã lưu từ trước bị bỏ qua. Nút nằm đúng chỗ cũ: sau Nhập NVL, trước Nhập tồn đầu kỳ.
- Các mục khác vẫn ẩn được như cũ.
- Tên mới: "Nguyên vật liệu / chi phí / lương công nhân", ở trang chủ, tiêu đề màn và các câu hướng dẫn.
- Nút này và nút Nhập tồn đầu kỳ trải hết hàng, nền màu đậm, chữ trắng to hơn.

## Tự quyết

- Quyền giữ nguyên: ai bị tắt quyền xem chi phí thì vẫn không thấy nút.
- Shop đang lưu tên cũ trong Cài đặt thì tự đổi sang tên mới; tên shop tự đặt khác thì giữ nguyên.
- Nút Nhập tồn đầu kỳ giữ nguyên chữ.

Không đổi công thức nào.

## Đã kiểm

- Giao diện MN-08, MN-09 (đã thấy lỗi trước khi sửa), MN-01 đến MN-07, CD-01.
- Bộ kiểm đầy đủ: server 287 + 295 đạt; giao diện 580 ca, 576 đạt, 3 ca BCUC chưa kết luận như trước, 1 ca SU-04 lỗi do bài kiểm (mã tài khoản ngẫu nhiên trùng chữ "x2"), đã sửa bài kiểm và chạy lại đạt.
