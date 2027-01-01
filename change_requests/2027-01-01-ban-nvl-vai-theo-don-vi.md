# CR-111: Bán NVL, vải theo đơn vị tự chọn, có đơn giá

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 85, phần còn lại; phần màn bị kéo ngang là CR-108)
- Trạng thái dev: Đã merge vào dev — commit d45d81c, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Khu vực bán nguyên vật liẹu đi cho các khách, lưu ý nhập đơn vị mua thế nào, sẽ bán như thế, có thể tuỳ chọn bán theo cái , met, cuộn.... nếu muốn, có ô tích đơn giá cho chủ động , cơ động, có thể bổ sung khách trực tiếp ở giao diện đó, bên vải cũng thế, tham chiếu giao diện nhập nvl và vải để tạo lên giao diện bán, xuất dùng cho phù hợp."

## Đã đổi

- Mỗi dòng NVL có số lượng, đơn vị, đơn giá, thành tiền như màn nhập. Bán lại, Trả lại NCC mặc định theo đơn vị mua; Dùng sản xuất mặc định theo đơn vị dùng. Chọn được đơn vị mua, đơn vị dùng, hoặc Khác (tự đặt tên và khai bằng mấy đơn vị dùng).
- Ô tích "Nhập đơn giá từng dòng, tự cộng tiền" (bật sẵn). Dòng chưa có đơn giá thì tính theo giá vốn như trước; gõ tay tổng tiền thì lấy số gõ tay. Đổi đơn vị thì đơn giá tự quy đổi.
- Bán, trả vải có ô Đơn giá theo mét, yard hoặc cây; mặc định theo đơn vị lúc nhập.
- Tạo khách ngay tại màn có thêm số điện thoại.
- Phiếu, sổ khách, màn Mua bán vải NVL ghi đúng đơn vị và đơn giá lúc bán.

## Tự quyết

- Kho vẫn trừ theo đơn vị dùng, cách tính giá vốn, lãi, công nợ giữ nguyên. Dòng phiếu thêm `sq`, `su`, `sp`, chỉ để xem.
- Sửa số lượng trên phiếu bán đã lưu không tự đổi tiền bán, như trước; tiền sửa ở nút "Sửa tiền, đổi khách". Lệch với đơn giá thì phiếu ghi rõ phần thêm, bớt.
- Mỗi phiếu bán vải vẫn là một mã vải.

## Đã kiểm

- BVL-01 đến BVL-07; các ca khung trượt, sửa phiếu, tồn đầu kỳ, NVL. `npm test` 818/818. Chưa thử trên iPhone thật.
