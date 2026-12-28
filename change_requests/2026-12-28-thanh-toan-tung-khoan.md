# CR-076: Thanh toán từng khoản chi phí, ghi bù tháng cũ

- Ngày yêu cầu: 28/12/2026 (mục 60)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "đẩy xong thì làm tiếp đợt 2 nhé")
- Trạng thái dev: Đã merge vào dev — commit 204c9e5, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> mọi hạng mục trong Chi phí hoạt động mỗi khoản có nút Thanh toán riêng, trả xong hiện Đã trả và ngày trả, có lịch sử để xem lại. Làm cho cả hai bên và chi nhánh, có muốn thay đổi các giá trị đã có sẵn ở khu vực lương đều phải qua mật mã mới được điền. làm sao cho dù đã chốt lương và qua cả tháng, bạn vẫn ghi bù chi phí vào tháng cũ được. Báo cáo tháng đó, tồn quỹ, lãi lỗ và các tháng sau sẽ tự cập nhật đúng.

## Đã đổi

- Mỗi khoản chi chưa trả có nút Thanh toán ngay trên dòng, ở Vốn, khoản chi của cửa hàng chính và mục Chi phí của từng chi nhánh. Trả xong dòng hiện "Đã trả" kèm ngày.
- Bộ lọc Tất cả, Chưa trả, Lịch sử trả. Chưa trả hiện cả khoản của các tháng trước. Lịch sử trả xếp theo ngày trả, có hình thức và người trả.
- Trả nhầm thì mở khoản, bấm Hủy lần trả: phải có mật mã và lý do, khoản trở về chưa thanh toán, tiền cộng lại vào quỹ.
- Ghi khoản chi chọn Đã thanh toán thì có ô Ngày trả, tự điền theo ngày của khoản chi, sửa được. Dùng cho cả bảng ghi nhiều hạng mục, bảng lương.
- Lãi lỗ tính theo ngày của khoản chi. Tồn quỹ trừ theo ngày trả.
- Ngày đã chốt sổ giữ số cũ; danh sách các ngày đã chốt hiện thêm số trên sổ hiện nay nếu đã khác.
- File Excel phần Vốn, khoản chi có thêm cột Trạng thái, Ngày trả.

## Số liệu thay đổi

- Tồn quỹ đến hôm nay không đổi. Xem lại Tồn quỹ của tháng cũ thì số có thể khác trước, nếu tháng đó có chi phí hoặc vải, NVL ghi nợ rồi sau mới trả: trước đây trừ ngay ngày ghi, nay trừ vào ngày trả.
- Lãi lỗ không đổi.

## Đã kiểm

- Ca mới TTC-01 đến TTC-07 ở cả hai giao diện: ghi bù tháng trước, trả muộn, lọc, hủy lần trả, chi nhánh, ngày đã chốt sổ, quyền, Excel. Phá công thức ngày trả thì ca báo lỗi.
- `npm test` 672/672; `index.html` không đổi.
- Giao diện mới, có mật mã, đủ 712 ca: đạt hết.
- Giao diện cũ, có mật mã, đủ 715 ca: 712 đạt; LO-01a, LO-01b, LO-02 lỗi vì ca bấm trước khi cài đặt công đoạn tải xong (dựng lại được, không do thay đổi này). Cho ca chờ cài đặt, chạy lại 3 lượt đều đạt.

## Còn lại / ghi chú

- Phí vận chuyển đã trả thì hủy ở Đơn vị vận chuyển; khoản ứng lương sửa ở bảng lương. Hai loại này không có nút Hủy lần trả ở đây.
- Mật mã khi sửa giá trị có sẵn ở khu vực lương: làm cùng phần chấm công, lương.
- Bán vải: làm ở đợt sau.
