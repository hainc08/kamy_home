# CR-049: Nhân viên cắt tự cắt không cần giao phiếu; phiếu chờ cắt ở chi tiết mã

- Ngày yêu cầu: 25/12/2026 (kèm số 40, và số 41)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (25/12/2026; docs/spec/03 BR-CO-06, BR-GV-15)
- Trạng thái dev: Đã merge vào dev — commit eaf94a2, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> Ở giao diện của nhân viên cắt hàng cho thêm 1 tính năng cắt hàng trực tiếp để nhân viên cắt có thể làm tất cả các lệnh cắt hàng bình thường và khi thao tác xong  là hoàn thành phiếu cắt, trường hợp shop có chỉ định bàn giao từ xưởng chính, khi bấm vào phiếu bàn giao của xưởng chính lên phải hiển đầy đủ các thông tin để người cắt hàng điền vào va hoàn thành phiếu cắt đó và giữ nguyên quy trình, các phiếu hoàn thành rồi có thể tắt bật lịch sủ để đỡ loạn, chỉ hiện các phiếu chưa hoàn thành
>
> 41 -  khi chủ shop xem mã hàng ở giao diện này gần khu vực sản xuất thêm tính năng phiếu cắt hàng chờ cắt ở đó để báo cắt phiếu chuyển về cho nhân viên cắt

## Đã đổi

- Trang việc của Nhân viên cắt có nút "Cắt hàng trực tiếp": chọn mã, màu rồi làm trên đúng màn cắt như phiếu được giao, xác nhận là xong phiếu, trừ vải ngay. Chưa cắt thì bỏ phiếu được.
- Phiếu shop giao giữ nguyên quy trình. Phiếu đã xong ẩn, hiện như CR-048.
- Chi tiết mã có mục "✂️ Phiếu chờ cắt" cạnh phần sản xuất: mở phiếu để giao người cắt, hoặc lập phiếu cắt mới cho mã này.

## Tự quyết, khách xem lại khi thử

- Ô quyền "Tự cắt hàng, không cần shop giao phiếu" ở chi tiết tài khoản, mặc định bật, tắt được từng người.
- Người cắt vẫn không thấy giá, tiền.

## Đã kiểm

- Ca riêng: `test/viectu.test.mjs`, NG-20 đến NG-22, TG-01.
- toàn bộ test server (557 ca) và toàn bộ testcase giao diện trên bề rộng điện thoại (547 ca) với mật mã bật. Các ca hỏng ở lượt đầu đã sửa hoặc chạy lại đều đạt; 3 ca bố cục cần dữ liệu demo nên không kết luận.
- Ca mới, sửa ở cỡ màn máy tính: 54/54 đạt.
