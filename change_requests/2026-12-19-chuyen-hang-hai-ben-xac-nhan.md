# CR-004: Chuyển hàng sang chi nhánh phải được hai bên xác nhận

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/04` mục 4.1, `06` mục 6.9 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
- Liên quan: CR-005 (mật mã, lý do, lịch sử chỉnh sửa)

## Yêu cầu (nguyên văn)

> sau khi bán đơn ở cửa hàng đi sang chi nhánh, ở giao diện chính của chi nhánh sẽ hiện mầu đỏ với dòng chú thích có đơn mới cần duyệt, click vào để xác nhận hoặc chỉnh sửa đơn nếu có phát sinh, khi bên chi nhánh xác nhận đơn hàng hoặc huỷ đơn hàng lúc này ở trang chủ của cửa hàng chính giao diện sẽ hiện mầu bắt mắt kèm dòng chú thích có đơn hàng từ chi nhánh chờ xác nhận click vào để xác nhận , lúc này mới chính thức xong đơn hàng, nếu đơn bị huỷ hoặc thay đổi, số lượng tồn kho sẽ tự động cập nhập theo thay đổi ở xác nhận cuối cùng này ,

> trong trường hợp xác nhận huỷ đơn hàng từ của hàng chính thì sẽ có 1 báo cáo chờ bên chi nhánh xác nhận việc huỷ phiếu này, tránh trường hợp bấm nhầm ô huỷ phiếu, khi bấm vào ô huỷ phiếu của bất cứ đơn vị nào đều có mục ghi chú huỷ phiếu để làm rõ lý do huỷ phiếu

## Cách hiểu

"Đơn bán sang chi nhánh" là phiếu **Nhận hàng từ kho tổng** trong app (`bmoves` loại `in`), không phải đơn bán cho khách.

## Hiện tại và sau khi đổi

| | Hiện tại | Sau khi đổi |
| --- | --- | --- |
| Tạo phiếu | Lưu là xong, kho tổng trừ và chi nhánh cộng ngay | Phiếu ở trạng thái chờ, chưa đổi tồn |
| Chi nhánh | Không cần làm gì | Phải xác nhận, sửa số hoặc hủy |
| Kho tổng | Không cần làm gì thêm | Xác nhận lần cuối, lúc đó tồn mới đổi |
| Sửa phiếu | Không sửa được, phải xóa rồi lập lại | Chi nhánh sửa được số lượng trước khi xác nhận |
| Hủy phiếu | Một bên bấm xóa là xong, không hỏi lý do | Phải ghi lý do, bên kia đồng ý mới hủy |

## Luồng

| Trạng thái | Ai xử lý tiếp | Làm được gì | Chuyển sang |
| --- | --- | --- | --- |
| Chờ chi nhánh duyệt | Chi nhánh | Xác nhận đủ, hoặc sửa số lượng rồi xác nhận | Chờ kho tổng xác nhận |
| | Chi nhánh | Hủy, có lý do | Chi nhánh xin hủy |
| | Kho tổng | Hủy, có lý do | Kho tổng xin hủy |
| Chờ kho tổng xác nhận | Kho tổng | Xác nhận | **Hoàn tất**, tồn đổi theo số cuối |
| | Kho tổng | Trả lại để chi nhánh kiểm lại, có lý do *(đề xuất thêm)* | Chờ chi nhánh duyệt |
| | Kho tổng | Hủy, có lý do | Kho tổng xin hủy |
| Chi nhánh xin hủy | Kho tổng | Đồng ý | **Đã hủy** |
| | Kho tổng | Không đồng ý | Trạng thái trước đó |
| Kho tổng xin hủy | Chi nhánh | Đồng ý | **Đã hủy** |
| | Chi nhánh | Không đồng ý (bên kia bấm nhầm) | Trạng thái trước đó |
| Hoàn tất | Một trong hai bên | Hủy, có lý do | Bên kia đồng ý thì tồn mới trả lại như cũ |

## Quy tắc

1. Tồn kho tổng, tồn chi nhánh và phí chuyển hàng chỉ ghi **một lần**, lúc kho tổng xác nhận cuối. Cách tính tồn, giá vốn, lãi lỗ giữ nguyên.
2. Phiếu hủy trước khi hoàn tất không làm đổi tồn hay chi phí.
3. Trong lúc chờ, mã hàng ở kho tổng hiện thêm "Đang chờ chuyển: N cái", để người bán biết hàng đã dành cho chi nhánh. Số này chỉ để xem, không trừ tồn.
4. Lúc xác nhận cuối mà kho tổng không đủ hàng thì không cho xác nhận, báo rõ mã, màu, size nào thiếu bao nhiêu.
5. Lý do hủy bắt buộc, không để trống. Phiếu hiện ai hủy, lúc nào, lý do gì.
6. Chi nhánh sửa số thì kho tổng thấy số gửi và số nhận cạnh nhau, dòng khác nhau được tô màu.
7. Hai người bấm cùng lúc: người sau nhận thông báo phiếu đã được xử lý, tồn không bị trừ hai lần.
8. Server kiểm quyền: nhân viên chi nhánh chỉ xử lý phiếu của chi nhánh mình và không xác nhận thay kho tổng.
9. Áp dụng cho mọi đường tạo phiếu: màn Chi nhánh, màn Phiếu xuất, phiếu sắp hàng, phiếu trở hàng.
10. Phiếu đã lưu trước khi có CR này coi như Hoàn tất.

## Màn hình

- **Màn chính của chi nhánh:** thanh **đỏ** "Có N đơn mới cần duyệt". Nếu kho tổng xin hủy thì thêm dòng "Có N phiếu kho tổng xin hủy, chờ xác nhận".
- **Trang chủ cửa hàng chính:** thanh **cam** "Có N đơn từ chi nhánh chờ xác nhận", ghi rõ bao nhiêu đơn xác nhận, bao nhiêu đơn xin hủy.
- Bấm vào thanh mở danh sách phiếu chờ, bấm phiếu mở chi tiết có nút xử lý. Hết việc thì thanh tự mất. Máy bên kia thấy ngay, không cần tải lại trang.

## Điều kiện nghiệm thu

1. Kho tổng có 20 cái, tạo phiếu chuyển 10 sang chi nhánh B: kho tổng vẫn 20, B vẫn 0, máy chi nhánh B hiện thanh đỏ.
2. B sửa còn 8 rồi xác nhận: tồn chưa đổi, trang chủ cửa hàng chính hiện thanh cam. Kho tổng xác nhận: kho tổng 12, B có 8.
3. B hủy, kho tổng đồng ý: kho tổng 20, B 0, không có khoản chi phí chuyển hàng.
4. Kho tổng hủy nhầm, B không đồng ý: phiếu về trạng thái trước đó, tồn không đổi.
5. Phiếu đã hoàn tất 8 cái bị hủy và bên kia đồng ý: kho tổng về 20, B về 0, khoản phí chuyển hàng bị xóa.
6. Bấm hủy mà không ghi lý do: không hủy được.
7. Nhân viên chi nhánh C gửi lệnh xác nhận phiếu của B thẳng lên server: bị từ chối.
8. Hai máy cùng bấm xác nhận cuối: tồn chỉ trừ một lần.

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | Trong lúc chờ, kho tổng có trừ tồn ngay không? | Không trừ, chỉ hiện "Đang chờ chuyển". Đúng câu chữ của khách và không đổi công thức. Nhược điểm: chi nhánh đã cầm hàng nhưng kho tổng chưa xác nhận thì tồn chi nhánh chưa có số đó |
| 2 | Chi nhánh xin hủy, kho tổng đã đồng ý, có cần chi nhánh xác nhận thêm lần nữa không? | Không. Hai bên đã cùng đồng ý. Chỉ khi kho tổng là bên bấm hủy thì mới chờ chi nhánh |
| 3 | Chi nhánh chưa có nhân viên nào thì ai duyệt? | Admin, Chủ shop được duyệt thay, phiếu ghi rõ "xác nhận thay chi nhánh" |
| 4 | Ở cửa hàng chính ai được xác nhận cuối? | Admin, Chủ shop, Thủ kho |
| 5 | Chiều ngược lại, chi nhánh trả hàng về kho tổng, có cần hai bên xác nhận không? | Chưa làm trong CR này vì khách không nhắc tới |

## Ngoài phạm vi

Đơn bán cho khách tại cửa hàng và tại chi nhánh; gửi lại xưởng; thông báo qua Zalo, email.
