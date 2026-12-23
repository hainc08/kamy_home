# CR-012: Phiếu trở hàng vào thẳng máy người giao, người giao chốt số thực tế, chủ shop xác nhận cuối

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi (`docs/spec/01` mục 1.6, `03` mục 3.5 và 3.8, `05` mục 5.5, `07` mục 7.4)
- Trạng thái dev: **Chưa làm**, đợt 4 (chưa merge vào dev). Không có câu nào phải hỏi lại khách, các điểm tự chốt ở cuối file
- Liên quan: CR-003 (trang việc của người giao), CR-004 (chuyển hàng sang chi nhánh, **làm trước CR này**), CR-005 (lý do hủy), CR-007 (tổng thực tế của một mã), CR-008 (nhớ giá theo khách)

## Yêu cầu (nguyên văn)

> Khi tạo phiếu trở hàng cho khách xong bên giao diện của nhân viên giao hàng lập tức xuất hiện đơn hàng , khi nhân viên giao hàng bấm vào sẽ hiện lên toàn bộ phiếu sắp hàng chờ bán lên, điều chỉnh số lượng thực tế xong xác nhận hoàn thành đơn hàng có thể huỷ đơn hàng do hết hàng hoặc lý do nào đó,  lập tức phát cảnh báo ở giao diện chính của chủ shop , để xác nhận lại lần cuối, nếu đi chi nhánh thì quy trình như đã làm, nếu bán đi các nơi chỉ cần chủ shop xác nhận xong là xong đơn hàng

## Hiện tại và sau khi đổi

| Bước | Hiện tại | Sau khi đổi |
| --- | --- | --- |
| Tạo phiếu trở hàng | Lưu phiếu, rồi có người mở ra tạo phiếu sắp hàng cho từng khách | Phiếu đã có nơi nhận thì tự tạo phiếu sắp hàng, hiện ngay ở máy người giao |
| Người giao | Chỉ thấy **đơn đã bán** được giao cho mình, bấm "Đã giao". Không thấy phiếu trở hàng | Thấy cả phiếu sắp hàng chờ bán, sửa số thực tế, hoàn thành hoặc hủy có lý do |
| Chuyển thành đơn bán | Người bán mở từng phiếu sắp hàng, bấm bán | Chủ shop bấm xác nhận cuối là thành đơn bán |
| Trừ kho | Lúc người bán lưu đơn | Lúc người giao hoàn thành, vì hàng đã rời kho |
| Doanh thu, công nợ | Lúc người bán lưu đơn | Lúc chủ shop xác nhận cuối |

## Luồng

| Trạng thái | Ai xử lý tiếp | Làm được gì | Chuyển sang |
| --- | --- | --- | --- |
| Chờ giao | Người giao | Sửa số thực tế, hoàn thành | Đi khách: Chờ chủ shop xác nhận. Đi chi nhánh: vào luồng CR-004, bước "Chờ chi nhánh duyệt" |
| | Người giao | Hủy, có lý do | Xin hủy |
| Chờ chủ shop xác nhận | Chủ shop | Xác nhận | **Hoàn tất**, thành đơn bán |
| | Chủ shop | Trả lại, có lý do | Chờ giao, hàng quay về kho |
| | Chủ shop | Hủy, có lý do | **Đã hủy**, hàng quay về kho |
| Xin hủy | Chủ shop | Đồng ý | **Đã hủy** |
| | Chủ shop | Không đồng ý, giữ người giao cũ hoặc đổi người | Chờ giao |

## Quy tắc

### A. Tạo phiếu và giao việc

1. Hộp lưu phiếu trở hàng có ô **Người giao hàng**, cùng kiểu với ô Người cắt ở CR-011. Shop chỉ có một người giao thì chọn sẵn. Phiếu có nơi nhận thì bắt buộc chọn.
2. Phiếu đã chọn khách hoặc chi nhánh: lưu xong là có phiếu sắp hàng và việc giao, cùng một lần lưu ở server. Máy người giao hiện ngay.
3. Phiếu chưa chọn nơi nhận: như hiện nay, chia cho từng nơi ở bước sau. Mỗi nơi một phiếu sắp hàng, chọn người giao lúc chia.
4. Chưa có tài khoản người giao nào: vẫn lưu được và làm theo cách cũ (người bán chuyển phiếu sắp hàng thành đơn bán).
5. Từ lúc tạo tới lúc người giao hoàn thành, kho **chưa trừ** nhưng mã hàng hiện "Đang giữ cho phiếu: N". Bán vượt số còn lại sau khi giữ thì cảnh báo.

### B. Màn của người giao

1. Bấm vào đơn thì hiện đủ phiếu: nơi nhận, điện thoại, địa chỉ, ghi chú, từng dòng mã, màu, size, số cần giao và ô **số thực tế** điền sẵn bằng số cần giao. Không có giá, tiền, giá vốn, công nợ.
2. Sửa được số thực tế tăng hoặc giảm, không vượt tồn kho. Dòng không có hàng thì để 0. Tất cả bằng 0 thì phải dùng nút Hủy đơn.
3. Nút **Hoàn thành đơn hàng** hỏi lại một lần, hiện tổng số cần giao và số thực tế.
4. Nút **Hủy đơn** bắt buộc ghi lý do, có sẵn: Hết hàng, Khách không nhận, Không liên lạc được, Khác.
5. Trong lúc chủ shop chưa xác nhận, người giao thấy đơn ở mục "Chờ chủ shop xác nhận", không sửa được.
6. Đơn bán tại shop, online đã giao việc theo CR-003 vẫn giữ nút "Đã giao" như cũ, vì đã trừ kho và tính tiền từ trước.

### C. Chủ shop xác nhận cuối

1. Trang chủ hiện thanh cảnh báo nổi bật: "Có N đơn giao chờ xác nhận, M đơn xin hủy". Dùng chung thanh với CR-004. Hết việc thì thanh tự mất.
2. Mở đơn thấy số cần giao và số thực tế cạnh nhau, dòng khác nhau được tô màu, kèm giá, tiền, số khách trả và cách trả.
3. Giá lấy theo thứ tự: giá ghi trên phiếu trở hàng → giá lần gần nhất của khách đó → giá lẻ hoặc giá buôn theo loại khách (CR-008). Chủ shop sửa được trước khi xác nhận.
4. Số khách trả mặc định như màn bán hàng hiện nay: khách có tên là 0 (ghi nợ), khách lẻ là trả đủ.
5. Xác nhận là tạo đơn bán theo **số thực tế**, tính doanh thu, công nợ, tiền thu vào lúc đó. Không cần bước nào khác.
6. Ai được xác nhận: Admin, Chủ shop, và người được tích quyền "Xác nhận chuyển hàng, đơn giao" (chung với CR-004).

### D. Số liệu

1. Người giao hoàn thành thì kho trừ ngay theo số thực tế, hàng nằm ở **"Đang giao khách"**. Đây là nguyên tắc khách đã chốt ở câu 4.1: tránh chờ xác nhận lâu mà người khác bán trùng.
2. Hàng Đang giao khách vẫn là hàng của shop cho tới khi chủ shop xác nhận: tính vào Vốn thực tế theo giá vốn và vào Tổng thực tế của mã (CR-007). Không tính doanh thu, lãi, công nợ.
3. Giao thiếu thì phần thiếu không trừ kho và không tính tiền. Không tự tạo đơn giao bù, muốn giao tiếp thì lập phiếu mới.
4. Đi chi nhánh: người giao hoàn thành thì tạo phiếu chuyển theo số thực tế, kho trừ lúc đó, rồi chi nhánh duyệt và cửa hàng chính xác nhận như CR-004. Chủ shop không phải xác nhận thêm lần nữa. Người giao hủy trước khi đi thì chỉ cần chủ shop đồng ý, vì chi nhánh chưa nhận gì.
5. Bấm hai lần, mất mạng bấm lại, hoặc hai người cùng xác nhận: kho chỉ trừ một lần, chỉ có một đơn bán.
6. Công thức giá vốn, lãi lỗ, công nợ, tồn quỹ giữ nguyên.

### E. Quyền (chặn ở server)

Người giao chỉ mở, sửa, hoàn thành, hủy được đơn đang giao cho mình và đang ở trạng thái Chờ giao. Không gọi được lệnh xác nhận cuối.

## Chuyển tiếp

Phiếu trở hàng, phiếu sắp hàng đang mở trước khi cập nhật: giữ nguyên, làm tiếp theo cách cũ. Chủ shop, Thủ kho mở ra giao cho người giao thì phiếu đi theo luồng mới.

## Điều kiện nghiệm thu

1. Tạo phiếu trở hàng 10 cái A01 cho khách Lan, chọn người giao: máy người giao hiện đơn ngay, không cần tải lại. Kho chưa đổi.
2. Người giao sửa còn 8, hoàn thành: kho giảm 8, Đang giao khách 8, trang chủ của chủ shop hiện cảnh báo. Doanh thu và nợ của Lan chưa đổi, Vốn thực tế không đổi.
3. Chủ shop xác nhận giá 180.000, khách trả 0: có một đơn bán 8 cái, doanh thu tăng 1.440.000, Lan nợ thêm 1.440.000, Đang giao khách về 0.
4. Người giao hủy "Hết hàng", chủ shop đồng ý: kho không đổi, không có đơn bán, lý do hiện trong phiếu.
5. Chủ shop không đồng ý số 8, trả lại: kho tăng lại 8, đơn về máy người giao.
6. Phiếu đi chi nhánh B, người giao hoàn thành 8 cái: máy chi nhánh B hiện thanh đỏ chờ duyệt, các bước sau đúng CR-004.
7. Hủy đơn không ghi lý do: không hủy được.
8. Người giao khác gửi lệnh thẳng lên server với đơn này, hoặc người giao tự gửi lệnh xác nhận cuối: bị từ chối.
9. Hai máy cùng bấm xác nhận cuối: chỉ có một đơn bán.
10. Dữ liệu server gửi cho máy người giao không có giá, tiền, công nợ.
11. Đúng trên cả điện thoại và máy tính.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Đơn hiện ở máy người giao nào | Người được chọn lúc lưu phiếu | Shop có nhiều người giao, hiện cho tất cả thì dễ giao trùng |
| Lúc nào trừ kho | Khi người giao hoàn thành | Theo nguyên tắc khách chốt ở 4.1 |
| Ai xác nhận cuối | Chủ shop và người được ủy quyền | Theo nguyên tắc khách chốt ở 4.4 |
| Tiền người giao thu hộ | Chủ shop ghi lúc xác nhận cuối | Người giao không thấy tiền (CR-003), người giữ tiền cuối cùng là người xác nhận |
| Giao thiếu | Không tự tạo đơn bù | Tránh sinh đơn ngoài ý muốn |

## Đã làm

- Luật ở `local/giaohang.mjs`, màn hình ở `local/kamy-giaohang.js` và tab Đơn giao trong `local/viec.html`; nhóm dữ liệu mới `delis`, không đổi bảng database.
- Kiểm: `test/giaohang.test.mjs` (15 ca luật và API), `test/ui/z-dongiao.mjs` (DG-01 đến DG-10).

Tự chốt thêm khi làm:

| Điểm | Đã chọn |
| --- | --- |
| Hủy đơn | Phiếu sắp hàng bị xóa như khi xóa trong app, để lại nhật ký; đơn giao ghi lý do; số đã chia trả về phiếu trở hàng |
| Chủ shop hủy đơn đã giao xong | Cần mật mã và lý do như mọi lần hủy (CR-005). Trả lại chỉ cần lý do |
| Bán vào hàng đang giữ | Hỏi lại, không chặn |
| Ngày của đơn bán | Lúc xác nhận cuối, không phải lúc giao xong |
| Phí vận chuyển trên phiếu trở hàng | Ghi cùng lúc với đơn bán |
| Vốn thực tế | Hàng đang giao khách cộng chung vào dòng "Hàng đang chuyển", tên dòng đổi theo |
| Shop sửa phiếu khi người giao đang mở đơn | Lần gửi theo bản cũ bị từ chối, số điền lại theo phiếu mới |

## Ngoài phạm vi

Định vị, ảnh chụp lúc giao, chữ ký khách; tiền công giao hàng; tối ưu đường đi.
