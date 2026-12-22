# CR-027: Nhân viên giao tìm mã, xem tồn và lập phiếu sắp hàng không giá

- Ngày yêu cầu: 22/12/2026 (khách đánh số "22")
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/06` trang việc, `01` phiếu sắp hàng)
- Trạng thái dev: Chưa merge vào dev
- Liên quan: CR-003 (vai trò Nhân viên giao chỉ vào trang việc), CR-019 (vị trí để hàng), CR-004 (thanh báo khi hai bên chuyển cho nhau), CR-023 (quyền)

## Yêu cầu (nguyên văn)

> 22. ở giao diện của nhân viên giao hàng, phải có thanh tim kiếm như giao diện chính, tìm kiếm mã hàng thông tin số lượng mã hàng tồn bao nhiêu cái vị trí ở đâu phải thấy được hết vì đã cho phép nhân viên giao hàng được viết phiếu sắp hàng chờ bán rồi, ở giao diện phiếu sắp hàng chờ bán bỏ qua thao tác điền giá, chỉ cần chọn kênh bán , điền số lượng mầu , size như bình thường, cho phép tìm kiếm mã hàng như giao diện chính để biết thông tin số lượng hàng tồn đang năm các vị trí và không chỉnh sửa được. Làm phiếu xong thao tác chuyển thành phiếu bán hàng của chủ shop hoặc người được uỷ quyền sẽ viết nốt giá vào và chỉnh sủa lần cuối nếu có, giai đoạn chuyển giao này như đã nói đều có cảnh báo ở giao diện chính khi 1 bên chuyên giao cho nhau, nhưng khi xác nhận xong đơn hơn chuyển thành phiếu bán xong người được uỷ quyền xác nhận chính thức hoàn thành đơn hàng, số lượng, công nợ về đúng giá chị xác nhân phiếu

## Hiện tại (đọc từ code)

- Nhân viên giao (vai trò `ship`) không vào app, chỉ có trang việc (`local/viec.html`): xem đơn được giao, bấm Đã giao. Trang này chưa có ô tìm mã, chưa lập được phiếu sắp hàng. Câu "đã cho phép" của khách chưa đúng với bản đang chạy: đây là phần làm mới.
- Phiếu sắp hàng của app đã có: chọn kênh cửa hàng hoặc online, khách, màu, size, số lượng; không trừ kho; người có quyền bấm chuyển thành phiếu bán, lúc đó mới điền giá, trừ kho, ghi công nợ (PK-01).

## Sau khi đổi

1. Trang việc của Nhân viên giao có ô tìm mã như trang chủ (mã, tên không dấu, màu). Kết quả: ảnh, tên, số còn theo màu × size ở kho tổng, từng chi nhánh, đang chuyển, và vị trí để hàng (CR-019). Chỉ xem, không sửa được gì, không thấy giá vốn, giá bán.
2. Nút "+ Phiếu sắp hàng": chọn kênh bán, tìm mã, điền số theo màu × size như phiếu sắp hàng hiện nay, ghi chú; chọn khách nếu biết, không bắt buộc. Không có ô giá. Vượt số còn thì cảnh báo, vẫn lưu được (phiếu sắp hàng không trừ kho).
3. Lưu xong, trang chủ của Chủ shop và người có quyền chuyển phiếu sắp hàng thành phiếu bán hiện thanh báo "Có phiếu sắp hàng chờ duyệt", không cần tải lại.
4. Người có quyền mở phiếu, chọn khách, điền giá, sửa lần cuối, bấm chuyển thành phiếu bán và lưu: lúc này mới trừ kho, ghi công nợ, theo đúng giá vừa xác nhận.
5. Trang việc của người lập thấy trạng thái phiếu của mình: Chờ duyệt, Đã thành phiếu bán, Đã hủy. Phiếu đổi trạng thái thì máy nhân viên hiện báo.
6. Khi còn Chờ duyệt, người lập sửa hoặc hủy được phiếu của mình; đã chuyển thành phiếu bán thì không.
7. Server chặn: Nhân viên giao chỉ đọc được bản rút gọn của mã hàng (không giá), chỉ ghi được phiếu sắp hàng của chính mình khi còn chờ duyệt. Quyền "Lập phiếu sắp hàng" tích ở màn Nhân viên, mặc định bật cho Nhân viên giao.

## Ảnh hưởng số liệu

Không đổi công thức. Phiếu sắp hàng không trừ kho, không ghi nợ; số lượng, công nợ chỉ đổi khi người có quyền chuyển thành phiếu bán, theo giá người đó điền.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Có bắt chọn khách không | Không bắt; người duyệt chọn khi chuyển thành phiếu bán | Khách chỉ nói kênh bán, màu, size, số lượng |
| Nhân viên giao có thấy giá bán | Không | Khách nói bỏ qua giá; giá do người duyệt điền |
| Vị trí để hàng | Hiện khi làm xong CR-019, nên làm CR-019 trước hoặc cùng | Hai yêu cầu dùng chung ô vị trí |
