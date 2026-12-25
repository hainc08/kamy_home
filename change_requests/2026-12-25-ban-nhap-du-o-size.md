# CR-047: Phiếu bán, nhập luôn hiện đủ ô màu × size; mã chưa chia size thì trừ vào SL tổng

- Ngày yêu cầu: 25/12/2026 (khách đánh số 40)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (25/12/2026; docs/spec/01 BR-PH-05, 06, 19)
- Trạng thái dev: Đã merge vào dev — commit eaf94a2, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> Ở giao diện bán hàng , nhập hàng của cửa hàng chính và chi nhánh. Luôn luôn hiện tất cả các ô size và màu của mã hàng đầy đủ để điền, trường hợp mã hàng chưa có số lượng size rõ ràng chỉ có số lượng tổng vẫn hiện đầy đủ size để bán bình thường, khu vực hiện số lượng tổng tất cả   và các ô số lượng size rõ ràng ở giao diện sửa tồn giữ nguyên tính năng, sau này để sửa tồn phân chia theo size nếu chủ shop muốn còn bán hàng, nhập hàng hiện đủ các ô số lượng từng size để bán / nhập theo size, nhưng khấu trừ sẽ về số lượng ô tổng hết , trường hợp mã hàng được kiểm size đầy đủ sẽ khấu trừ về đúng số lượng size nhập vào và bán ra, sắp xếp các ô chọn số lượng size để bán gọn gàng chuyên nghiệp vừa màn hình điện thoại
>
> Khi bấm chọn số lượng ở thanh ô đã có sô lương không mượt / Giao diện màn hình nhiều lúc bị nhẩy lung tung xứ lý lại
>
> Giao diện sắp hàng của nhân viên rất ok, giao diện của cửa hàng chính và chi nhánh khi bán hàng nên sắp xếp bố cục bán hàng như vậy, các nút + - để cộng số lượng bổ sung đầy đủ vào các giao diện liên quan đến bán hàng cho tôi , khi nhân viên sắp hàng xong , chờ duyệt của cửa hàng chính, cửa hàng chính bấm vào bị mất số lượng đã điền sẵn của nhân viên phải sửa lạ ngay tránh mất thời gian

## Đã đổi

- Phiếu bán, nhập, trả, sắp hàng, chuyển, trở hàng ở cửa hàng chính và chi nhánh luôn hiện đủ ô màu × size, có nút −, +, xếp như màn sắp hàng của nhân viên, vừa màn điện thoại.
- Màu đã chia size: trừ, cộng đúng size. Màu còn để ở SL tổng: phiếu ghi size, tồn trừ, cộng hết vào SL tổng. Hủy, sửa phiếu trả lại đúng chỗ đã trừ.
- Màn Sửa số tồn giữ nguyên.
- Mở phiếu sắp hàng của nhân viên để duyệt không còn mất số đã điền.
- Máy khác bán, nhập cùng lúc chỉ cập nhật số còn, không vẽ lại ô đang gõ.
- Phần Hướng dẫn trong app viết lại theo cách bán mới. Trang mở từ trước phải tải lại (bản 14).

## Tự quyết, khách xem lại khi thử

- Nhập kho từ sản xuất và tồn đầu kỳ giữ luật cũ.
- Màu chưa có hàng nào thì nhập theo size.
- SL tổng đang âm vẫn trừ tiếp vào SL tổng, không tự chuyển sang size.
- Giá vốn tính theo màu nên không đổi.

## Đã kiểm

- Ca riêng: `test/sltong.test.mjs`, các ca SLT-, BAN-.
- toàn bộ test server (557 ca) và toàn bộ testcase giao diện trên bề rộng điện thoại (547 ca) với mật mã bật. Các ca hỏng ở lượt đầu đã sửa hoặc chạy lại đều đạt; 3 ca bố cục cần dữ liệu demo nên không kết luận.
- Ca mới, sửa ở cỡ màn máy tính: 54/54 đạt.

## Còn lại

- "Màn hình nhảy lung tung" ở chỗ khác ngoài phiếu bán, nhập: chờ khách gửi video.
