# CR-093: Ô SL tổng tự cộng, giá 1 cái, tồn theo màu của cửa hàng chính, màn nơi gia công gọn

- Ngày yêu cầu: 31/12/2026 (khách đánh số 72, 73, 74)
- Người yêu cầu: khách hàng
- Spec đã chốt: `docs/spec/01` (BR-PH-05), `docs/spec/04` (BR-CNR-02), `docs/spec/06` (BR-GM-17, BR-GM-20)
- Trạng thái dev: Đã merge vào dev — commit 32c27d1, ngày 31/12/2026
- Liên quan: CR-047 (SL tổng), CR-009 (màn chi nhánh), CR-067 (Trang chủ), CR-068 (chọn lô)

## Yêu cầu (nguyên văn)

> 72 Khi click vào các mục gia công, các hàng mục chờ giao đến đang bị thừa và rối mắt bỏ đi phần đo nhé, tên các nhà gia công đang bị mờ hiển thị dễ nhìn và nổi bật hơn nhé

> 73 Lúc bán hàng chính phẩm/ chi nhánh đi , chỗ ô tổng sẽ khổng điền vào được để bán nữa, nếu người thao tác đã chọn số lượng ở ô các size rồi, lúc này sẽ hiện tổng số lượng các size cộng lại, còn nếu chọn ở ô tổng để điền thì sẽ không điền được các ô size nữa, phiếu tính giá đang thiếu phần giá tiền của 1 sản phẩm, mới chỉ có tổng bổ sung thêm cho đầy đủ

> 74 Giao diện cửa hàng chi nhanh khi bấm vào mã hàng chỉ nhìn được số lượng tổng tồn của cửa hàng chính không nhìn được tỉ mỉ số lượng mầu sắc của của hàng chính, bổ sung thêm để cho nhìn đầy đủ hơn

## Đã đổi

- **72.** Bấm In thêu, Nhà may, Giặt, Hoàn thiện chỉ còn danh sách nhà gia công, tên to và đậm, mỗi nhà một khung. Muốn giao thì mở nơi đang giữ hàng (Cắt hàng, hoặc tên nhà), tích lô rồi bấm tên nơi nhận, như trước.
- **73.** Cột SL tổng luôn hiện ở màn bán, ở cả hai nơi. Gõ size thì ô tổng khóa và hiện số cộng. Gõ ô tổng thì các size khóa. Xóa số đi là mở lại.
- **73.** Phiếu bán ở chi nhánh: hộp Kiểm tra có thêm cột Giá 1 cái; dòng dưới mỗi mã ghi "9 cái × 200.000 = 1.800.000 đ", nhiều giá thì ghi từng giá.
- **74.** Thẻ mã ở chi nhánh có thêm dòng số lượng từng màu của cửa hàng chính. Bấm vào mã có bảng màu, size như trước.

## Tự quyết

- Màu đã chia size trong kho thì ô tổng chỉ để xem, không gõ được: gõ tổng thì app không biết trừ size nào. Màu chưa chia size, hoặc đang hết hàng, thì chọn gõ bên nào cũng được.
- Số cộng ở ô tổng chỉ để xem, không ghi vào phiếu, nên không bị tính hai lần.
- Màn nhập, chuyển, trả, sắp hàng theo cùng luật vì dùng chung bảng.
- Trang chủ, dòng Nhà may không đếm hàng cắt chờ giao nữa: số đó đã có ở dòng Cắt hàng, và bấm vào không còn thấy nó.

## Kiểm

Ca giao diện TSZ-01 đến TSZ-05.
