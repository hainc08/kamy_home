# CR-109: Bàn phím số không nhảy về chữ cái khi đang gõ

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 87, phần 1)
- Trạng thái dev: Đã merge vào dev — commit ca8c9b5, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Có 1 số hạng mục ở nhập tồn kho đầu kì, khi bấm số lượng trên bàn phím được 1 số bàn phím lại nhẩy về giao diện chữ cái, mất thời gian thao tác kt các chỗ bị như thế thì điều chỉnh lại"

## Nguyên nhân

- Ô tìm mã ở cả năm thẻ bị thay bằng ô mới sau mỗi phím, iPhone mở lại bàn phím chữ.
- Ô "Số yard từng cây" dùng bàn phím chữ; bấm phím cách để sang cây tiếp theo thì iPhone về chữ cái.

## Đã đổi

- Nhập tồn đầu kỳ: gõ mã bằng số liền một mạch. Ô yard dùng bàn phím số, xong một cây thì bấm **+ Cây**.
- Chỗ khác cùng lỗi: chọn đơn vị vận chuyển, chia hàng cho khách, tìm trong Báo cáo cắt vải, số tiền trừ lại khi khách trả hàng, tiền đền ở Đối chiếu, ô nhập nhanh nhiều cây ở phiếu mua vải và ở Bán vải (Bán vải có thêm nút **×** để gõ 10x50).
- Mã: `local/kamy-banphim.js`, nhóm `ban_phim_so` trong `HTML_FIXES`.

## Đã kiểm

- BPS-01 đến BPS-03, giao diện cũ và mới. Cùng các ca này chạy trên bản trước khi sửa đều báo lỗi.
- Chưa thử trên iPhone thật: Chrome không có bàn phím iPhone, ca kiểm soi việc ô bị thay và kiểu bàn phím của ô.
