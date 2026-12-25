# CR-048: Nhân viên giao ghi vị trí để hàng; ẩn, hiện phiếu đã xong

- Ngày yêu cầu: 25/12/2026 (khách đánh số 40)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (25/12/2026; docs/spec/01 BR-SP-16, docs/spec/03 BR-GV-16)
- Trạng thái dev: Đã merge vào dev — commit eaf94a2, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> Ở phần giao diện của nhân viên, kho click bấm tìm mã hàng để xem số lượng hàng tồn kho cho phép nhân viên đo được sửa hàng mà không cần mật mã nhưng chỉ được phép sửa vị trí để hàng , để viết lên đó đúng vị trí hàng để, vị trí để hàng của các chi nhanh và của hàng chính khi lưu không dùng chung, của bên nào lưu vị trí của bên đó tránh nhầm lẫn , lích sử phiếu giao hàng ở giao diện nhân viên, cho phép bật, tắ các phiếu đã xong rồi, chỉ hiện phiếu chưa duyệt lên thôi

## Đã đổi

- Tab Tìm mã của Nhân viên giao: ghi, sửa vị trí ở cửa hàng chính, không hỏi mật mã. Vị trí của chi nhánh chỉ xem; mỗi nơi một ô riêng như trước. Server chỉ nhận đúng ô này.
- Phiếu đã xong mặc định ẩn, bấm nút để hiện hoặc ẩn; máy nhớ lựa chọn. Áp cho cả Nhân viên cắt.

## Tự quyết, khách xem lại khi thử

- Nhân viên giao thuộc cửa hàng chính nên chỉ sửa vị trí ở cửa hàng chính.
- Phiếu vừa bấm xong vẫn còn trên màn hình tới khi tải lại, để kịp Hoàn tác.

## Đã kiểm

- Ca riêng: `test/viectu.test.mjs`, VT-20, VT-21.
- toàn bộ test server (557 ca) và toàn bộ testcase giao diện trên bề rộng điện thoại (547 ca) với mật mã bật. Các ca hỏng ở lượt đầu đã sửa hoặc chạy lại đều đạt; 3 ca bố cục cần dữ liệu demo nên không kết luận.
- Ca mới, sửa ở cỡ màn máy tính: 54/54 đạt.
