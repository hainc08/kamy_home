# CR-112: Ảnh hàng chỉ tải khi bấm

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 84)
- Trạng thái dev: Đã merge vào dev — commit d45d81c, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Ở phần báo cáo chỗ hình ảnh hàng bán ít nhiều , ẩn đi nổi bật tên đó lên click vào mới ra danh sách. Cho đỡ bị load chậm
Ở phần danh mục hàng đang có cũng đang tự hiện ảnh lên , cũng cho ẩn đi khi nào click vào mã hàng thì mới hiện đến đỡ bị load chậm,
Kiểm tra gợi ý xem có cách nào mà dữ nguyên mọi thứ không ảnh hưởng để app được mượt hơn không đưa thêm gợi ý"

## Đã đổi

- Báo cáo: "Hàng bán nhiều, bán ít" là một nút lớn, đóng sẵn; bấm mới vẽ danh sách.
- Danh mục ở Kho và danh sách mã của chi nhánh: thay ảnh bằng ô "Ảnh". Bấm ô thì ảnh hiện tại chỗ; bấm vào mã thì mở chi tiết có ảnh như cũ.
- Ảnh đã xem được máy giữ 30 ngày, trước là 1 ngày.

## Tự quyết

- Ảnh đã mở thì giữ tới khi tải lại trang. Xuất PDF vẫn đủ ảnh, đủ danh sách như trước.
- Danh sách gợi ý ngắn lúc lập phiếu vẫn hiện ảnh, vì cần nhìn để chọn đúng mã.

## Gợi ý làm app mượt hơn, chưa làm

1. Ảnh nhỏ cho danh sách: ảnh hiện lưu cạnh dài tới 1600 px. Lúc tải ảnh lên tạo thêm một bản khoảng 200 px để danh sách dùng; bản lớn chỉ tải khi phóng to. Không đổi thao tác.
2. Phiếu cũ: app đang tải toàn bộ phiếu về máy lúc mở. Chốt số dư theo năm rồi chỉ tải phiếu gần đây sẽ giảm nhiều nhất, nhưng đụng tới công nợ, giá vốn nên phải làm riêng và đối chiếu kỹ.

## Đã kiểm

- ANH-01 ở giao diện cũ, mới, điện thoại, máy tính: chưa bấm thì không có lượt tải ảnh nào. `npm test` 818/818.
