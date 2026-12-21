# CR-017: Màn bán, nhập thấy hết màu và size trên điện thoại; chặn phiếu thiếu thông tin

- Ngày yêu cầu: 21/12/2026 (phần đầu của yêu cầu khách đánh số "16"; số này không phải CR-016 của dự án)
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` khi làm)
- Trạng thái dev: **Chưa làm**, đề xuất làm đầu đợt 3 (chưa merge vào dev)
- Liên quan: CR-018 (phần còn lại của cùng yêu cầu), CR-008 (giá tự điền theo khách), CR-004 (phiếu chuyển chi nhánh), CR-012 (đơn giao hàng), CR-009 (màn bán của chi nhánh)

## Yêu cầu (nguyên văn)

> 16
> Chỉnh lại giao diện bán/ nhập  sản phẩm chính phẩm, sao cho giao diện nhìn hết được mọi size, mầu của 1 mã hàng trên giao diện điện thoại để bán cho nhanh và dễ dàng hơn, bổ sung thêm tất cả các đơn hàng xuất/ nhập đi mà không có giá bán hoặc thiếu các thông tin mầu, số lượng, giá tiền đều không được phép xác nhận và báo cáo các lệnh còn thiếu

## Hiện tại (đã chạy thử 21/12/2026)

- Điện thoại rộng 390, mã 6 màu × 6 size: khung bảng rộng 325 nhưng bảng bán rộng 512, bảng nhập rộng 586. Chỉ thấy khoảng 3 size, phải vuốt ngang. Nút mũi tên cạnh tên màu đè lên cột size đầu.
- Mã chưa có giá: phiếu bán và phiếu nhập giá 0 đ **vẫn lưu được**, biên lai còn ghi "Đã thanh toán đủ". Kho đã trừ hoặc cộng, công nợ và doanh thu không có đồng nào.
- Thiếu mã, màu, size hoặc số lượng: app đã chặn ở màn xác nhận.

## Phần A. Bảng màu × size trên điện thoại

1. Mã có đến **7 size** thì hiện đủ mọi size trong bề ngang màn hình 360 trở lên, không vuốt ngang.
2. Mỗi ô chỉ còn ô nhập số và số tồn nhỏ ở dưới. Bỏ nút − và + trên điện thoại. Chạm vào ô thì hiện bàn phím số.
3. Mỗi màu một hàng thấp, để 6 màu nằm gọn trong một màn hình. Nhiều màu hơn thì cuộn dọc, hàng tên size luôn dính trên đầu.
4. Nhiều hơn 7 size: nếu số màu không quá 7 thì xoay bảng (màu nằm ngang, size nằm dọc). Cả hai đều nhiều hơn 7 thì mới vuốt ngang, cột tên đứng yên.
5. Cuối mỗi hàng có tổng của màu, cuối thẻ có tổng của mã. Ô đã điền đổi màu nền. Ô vượt tồn vẫn viền đỏ như cũ.
6. Các nút điền nhanh cạnh tên màu, tên size gom vào một nút: chạm tên màu hoặc tên size để điền cả hàng, cả cột.
7. Áp dụng cho: bán, nhập, khách trả, trả nhà cung cấp, đơn giao hàng, chuyển chi nhánh và chi nhánh bán. Máy tính giữ như cũ.

## Phần B. Chặn phiếu thiếu thông tin

1. Phiếu bán, nhập, khách trả, trả nhà cung cấp, và đơn bán của chi nhánh chỉ xác nhận được khi **mọi dòng** có đủ mã, màu, size (hoặc ô SL tổng), số lượng lớn hơn 0 và **giá lớn hơn 0**.
2. Còn thiếu thì nút Xác nhận bị khóa. Phía trên có khung đỏ ghi từng chỗ thiếu, ví dụ "AO-01 Đen S: chưa có giá". Bấm vào dòng nào thì tới đúng ô đó.
3. Có ô "Điền một giá cho cả mã" để không phải gõ từng size.
4. Server cũng từ chối phiếu có dòng giá 0 hoặc thiếu thông tin, kể cả khi gửi thẳng hoặc lưu bằng trợ lý.
5. Các trường hợp giá 0 là đúng thì **không chặn**: phiếu "xuất khác" (app quy định 0 đ, nay bắt buộc ghi lý do ở ô Ghi chú), cho hoặc thanh lý hàng hỏng, kiểm kê, tồn đầu kỳ, chuyển hàng nội bộ giữa kho tổng và chi nhánh, hàng từ hoàn thiện nhập về kho.
6. Người không được xem giá vốn mà lập phiếu nhập: vẫn không xác nhận được khi thiếu giá, app báo cần người có quyền điền giá.
7. **Danh sách phiếu còn thiếu:** thêm mục trong Cài đặt, liệt kê các phiếu cũ đã lưu mà giá 0 hoặc thiếu thông tin: ngày, loại phiếu, khách hoặc nhà cung cấp, người lập, thiếu gì. Bấm vào thì mở sửa (có mật mã, lý do như CR-005). App **không tự điền giá** cho phiếu cũ. Trang chủ của Admin, Chủ shop hiện số phiếu còn thiếu.

## Ảnh hưởng số liệu

Không đổi công thức nào. Sửa giá cho phiếu cũ thì doanh thu, công nợ, giá vốn của phiếu đó tính lại đúng theo giá vừa điền, như khi sửa phiếu hiện nay.

## Điều kiện nghiệm thu

1. Màn 360 và 390, mã 6 màu × 7 size: thấy đủ 7 size, không vuốt ngang; điền được mọi ô.
2. Mã 3 màu × 10 size: bảng xoay, thấy đủ 3 màu.
3. Cùng một phiếu nhập số trên bảng mới và bảng cũ: phiếu lưu giống nhau từng dòng.
4. Bán 2 cái của mã chưa có giá: nút Xác nhận khóa, báo đúng dòng thiếu. Điền giá xong thì lưu được.
5. Phiếu 3 dòng, 1 dòng thiếu giá: cả phiếu chưa lưu, tồn kho không đổi.
6. Gửi thẳng phiếu bán giá 0 lên server: bị từ chối.
7. Các trường hợp ở B5 vẫn lưu được; "xuất khác" không ghi lý do thì không lưu được.
8. Phiếu cũ giá 0 hiện trong danh sách, điền giá xong thì biến khỏi danh sách.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Bỏ nút −, + trên điện thoại | Có | Hai nút này chiếm hơn nửa bề ngang mỗi ô, không bỏ thì không thể thấy hết size |
| Hàng tặng | Dùng "xuất khác", ghi lý do | Loại phiếu này vốn 0 đ, không cần thêm loại mới |
| Phiếu cũ giá 0 | Liệt kê, không tự sửa | Tự điền giá sẽ làm đổi công nợ và lãi của các phiếu đã chốt |
| "Báo cáo các lệnh còn thiếu" | Báo ngay trên phiếu và có danh sách phiếu cũ | Hiểu được theo cả hai nghĩa, làm cả hai |

## Ngoài phạm vi

Quét mã vạch; đổi giao diện các màn sản xuất (bảng ở màn hoàn thiện nhập kho làm cùng CR-018).
