# CR-004: Chuyển hàng sang chi nhánh phải được hai bên xác nhận

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, 20/12/2026 (`docs/spec/04` mục 4.1a, `05` mục 5.5, `07` mục 7.4)
- Trạng thái dev: **Đã merge vào dev** — commit 005ed92, ngày 20/12/2026, chờ test. Khách đã chốt ngày 20/12/2026, xem mục "Đã chốt với khách"
- Liên quan: CR-005 (mật mã, lý do, lịch sử chỉnh sửa), CR-012 (người giao chốt số thực tế trước khi vào luồng này)

## Yêu cầu (nguyên văn)

> sau khi bán đơn ở cửa hàng đi sang chi nhánh, ở giao diện chính của chi nhánh sẽ hiện mầu đỏ với dòng chú thích có đơn mới cần duyệt, click vào để xác nhận hoặc chỉnh sửa đơn nếu có phát sinh, khi bên chi nhánh xác nhận đơn hàng hoặc huỷ đơn hàng lúc này ở trang chủ của cửa hàng chính giao diện sẽ hiện mầu bắt mắt kèm dòng chú thích có đơn hàng từ chi nhánh chờ xác nhận click vào để xác nhận , lúc này mới chính thức xong đơn hàng, nếu đơn bị huỷ hoặc thay đổi, số lượng tồn kho sẽ tự động cập nhập theo thay đổi ở xác nhận cuối cùng này ,

> trong trường hợp xác nhận huỷ đơn hàng từ của hàng chính thì sẽ có 1 báo cáo chờ bên chi nhánh xác nhận việc huỷ phiếu này, tránh trường hợp bấm nhầm ô huỷ phiếu, khi bấm vào ô huỷ phiếu của bất cứ đơn vị nào đều có mục ghi chú huỷ phiếu để làm rõ lý do huỷ phiếu

## Cách hiểu

"Đơn bán sang chi nhánh" là phiếu **Nhận hàng từ kho tổng** trong app (`bmoves` loại `in`), không phải đơn bán cho khách.

## Hiện tại và sau khi đổi

| | Hiện tại | Sau khi đổi |
| --- | --- | --- |
| Tạo phiếu | Lưu là xong, kho tổng trừ và chi nhánh cộng ngay | Kho tổng **trừ ngay**, hàng nằm ở "Đang chuyển", chi nhánh chưa cộng |
| Chi nhánh | Không cần làm gì | Phải xác nhận, sửa số hoặc hủy |
| Kho tổng | Không cần làm gì thêm | Xác nhận lần cuối, lúc đó chi nhánh mới cộng. Hủy thì hàng quay về kho tổng |
| Sửa phiếu | Không sửa được, phải xóa rồi lập lại | Chi nhánh sửa được số lượng trước khi xác nhận |
| Hủy phiếu | Một bên bấm xóa là xong, không hỏi lý do | Phải ghi lý do, bên kia đồng ý mới hủy |

## Luồng

| Trạng thái | Ai xử lý tiếp | Làm được gì | Chuyển sang |
| --- | --- | --- | --- |
| Chờ chi nhánh duyệt | Chi nhánh | Xác nhận đủ, hoặc sửa số lượng rồi xác nhận | Chờ kho tổng xác nhận |
| | Chi nhánh | Hủy, có lý do | Chi nhánh xin hủy |
| | Kho tổng | Hủy, có lý do | Kho tổng xin hủy |
| Chờ kho tổng xác nhận | Kho tổng | Xác nhận | **Hoàn tất**, chi nhánh cộng theo số cuối, phần thiếu quay về kho tổng |
| | Kho tổng | Trả lại để chi nhánh kiểm lại, có lý do *(đề xuất thêm)* | Chờ chi nhánh duyệt |
| | Kho tổng | Hủy, có lý do | Kho tổng xin hủy |
| Chi nhánh xin hủy | Kho tổng | Đồng ý | **Đã hủy** |
| | Kho tổng | Không đồng ý | Trạng thái trước đó |
| Kho tổng xin hủy | Chi nhánh | Đồng ý | **Đã hủy** |
| | Chi nhánh | Không đồng ý (bên kia bấm nhầm) | Trạng thái trước đó |
| Hoàn tất | Một trong hai bên | Hủy, có lý do | Bên kia đồng ý thì tồn mới trả lại như cũ |

## Quy tắc

1. Tạo phiếu là kho tổng trừ ngay, để người khác không bán trùng hàng đã dành cho chi nhánh. Không đủ hàng thì không tạo được, báo rõ mã, màu, size nào thiếu bao nhiêu.
2. Chi nhánh chỉ cộng tồn lúc kho tổng xác nhận cuối, theo số cuối. Gửi 10 nhận 8 thì 2 cái quay về kho tổng. Chi nhánh sửa tăng thì kho tổng trừ thêm, không đủ thì không cho tăng.
3. Phiếu hủy thì toàn bộ hàng quay về kho tổng, không có phí chuyển hàng. Phí chuyển hàng chỉ ghi lúc hoàn tất.
4. Hàng **Đang chuyển** vẫn là hàng của shop: hiện thành một dòng riêng ở chi tiết mã và được tính vào **Vốn thực tế** theo giá vốn. Thiếu dòng này thì Vốn thực tế tụt ảo trong lúc chờ. Giá vốn, lãi lỗ không đổi.
5. Lý do hủy bắt buộc, không để trống. Phiếu hiện ai hủy, lúc nào, lý do gì.
6. Chi nhánh sửa số thì kho tổng thấy số gửi và số nhận cạnh nhau, dòng khác nhau được tô màu.
7. Hai người bấm cùng lúc: người sau nhận thông báo phiếu đã được xử lý, tồn không bị trừ hai lần.
8. Xác nhận ở cửa hàng chính: Admin, Chủ shop, và người được tích quyền mới **"Xác nhận chuyển hàng, đơn giao"** ở màn Nhân viên (dùng chung với CR-012). Admin, Chủ shop được làm thay chi nhánh, phiếu ghi rõ "xác nhận thay". Server kiểm quyền: nhân viên chi nhánh chỉ xử lý phiếu của chi nhánh mình và không xác nhận thay kho tổng.
9. Áp dụng cho mọi đường tạo phiếu: màn Chi nhánh, màn Phiếu xuất, phiếu sắp hàng, phiếu trở hàng.
10. Phiếu đã lưu trước khi có CR này coi như Hoàn tất.
11. **Chi nhánh trả hàng về kho tổng:** chi nhánh trừ ngay, hàng nằm ở "Đang chuyển", kho tổng xác nhận **một lần** là xong và cộng tồn. Kho tổng không nhận thì ghi lý do, hàng quay về chi nhánh.

## Màn hình

- **Màn chính của chi nhánh:** thanh **đỏ** "Có N đơn mới cần duyệt". Nếu kho tổng xin hủy thì thêm dòng "Có N phiếu kho tổng xin hủy, chờ xác nhận".
- **Trang chủ cửa hàng chính:** thanh **cam** "Có N đơn từ chi nhánh chờ xác nhận", ghi rõ bao nhiêu đơn xác nhận, bao nhiêu đơn xin hủy.
- Bấm vào thanh mở danh sách phiếu chờ, bấm phiếu mở chi tiết có nút xử lý. Hết việc thì thanh tự mất. Máy bên kia thấy ngay, không cần tải lại trang.

## Điều kiện nghiệm thu

1. Kho tổng có 20 cái, tạo phiếu chuyển 10 sang chi nhánh B: kho tổng còn 10, Đang chuyển 10, B vẫn 0, máy chi nhánh B hiện thanh đỏ. Vốn thực tế không đổi.
2. B sửa còn 8 rồi xác nhận: B vẫn 0, trang chủ cửa hàng chính hiện thanh cam. Kho tổng xác nhận: kho tổng 12, B có 8, Đang chuyển 0.
3. B hủy, kho tổng đồng ý: kho tổng 20, B 0, không có khoản chi phí chuyển hàng.
4. Kho tổng hủy nhầm, B không đồng ý: phiếu về trạng thái trước đó, hàng vẫn ở Đang chuyển.
5. Phiếu đã hoàn tất 8 cái bị hủy và bên kia đồng ý: kho tổng về 20, B về 0, khoản phí chuyển hàng bị xóa.
6. Bấm hủy mà không ghi lý do: không hủy được.
7. Nhân viên chi nhánh C gửi lệnh xác nhận phiếu của B thẳng lên server: bị từ chối.
8. Hai máy cùng bấm xác nhận cuối: chi nhánh chỉ cộng một lần.
9. Kho tổng có 20, đang chuyển 10, người khác bán 15: bị chặn vì chỉ còn 10.
10. B trả 3 cái về: B giảm 3 ngay, kho tổng xác nhận một lần thì tăng 3.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 4.1 | Có trừ. Hủy thì tồn quay về, tránh trường hợp chốt lâu mà nhân viên vẫn nhận thêm đơn gây thiếu hàng | Trừ ngay khi tạo phiếu. **Khác đề xuất ban đầu** |
| 4.2 | Không cần | Chi nhánh xin hủy, kho tổng đồng ý là xong |
| 4.3 | Chủ shop có toàn quyền | Được xác nhận thay chi nhánh |
| 4.4 | Ai được ủy quyền là được phép | Thêm quyền "Xác nhận chuyển hàng, đơn giao" |
| 4.5 | Chi nhánh trả thì bên kia xác nhận 1 lần là xong | Đưa vào CR này, quy tắc 11 |

## Yêu cầu bổ sung (20/12/2026, nguyên văn)

> Mã đang chuyển đi cho phép sửa lại thông tin
> Ngày của phiếu theo ngày phiếu đã làm

Commit baff846.

## Đã làm và điểm tự chốt

- Đủ 11 quy tắc ở trên. Ca kiểm: CH-01 đến CH-22 (`docs/kiem-thu/testcase.md`), `test/transfer.test.mjs`, `test/transfer-api.test.mjs`.
- Ngày của phiếu trong báo cáo là ngày lập phiếu *(sửa 20/12/2026 theo yêu cầu bổ sung)*.
- Mã đang chuyển sửa được thông tin, gồm đổi mã, tên màu, size; phiếu đổi theo *(sửa 20/12/2026 theo yêu cầu bổ sung)*. Chỉ chặn xóa.
- Phiếu đã hủy không khôi phục được, lập phiếu mới. Nhận 0 cái thì phải bấm Hủy phiếu.
- Chỉ hủy phiếu mới hỏi mật mã. Sửa số nhận không hỏi vì kho tổng còn xác nhận lại.
- Hủy phiếu đã hoàn tất mà chi nhánh đã bán bớt: vẫn hủy được, có báo trước mã nào sẽ âm.
- Chỉ Admin, Chủ shop gán nhân viên vào chi nhánh.
- Phí chuyển hàng vẫn ghi đã trả. Đổi sang chưa thanh toán làm ở CR-014.

Đã làm thêm (24/12/2026): nút Xuất PDF trên phiếu chuyển (cần quyền `x_pdf`); mất mạng lúc gửi rồi sửa nội dung và gửi lại thì app báo phiếu trước đã tới nơi và hỏi có gửi thêm không, không tự thành hai phiếu.

## Ngoài phạm vi

Đơn bán cho khách tại cửa hàng và tại chi nhánh; gửi lại xưởng; thông báo qua Zalo, email.

## Bổ sung 20/12/2026 (chủ dự án chốt)

- Phiếu trả hàng về kho tổng chỉ phía chi nhánh, Chủ shop, Admin lập được. Trước đó nhân viên cửa hàng chính và Thủ kho có quyền bán cũng lập thay được, chi nhánh bị trừ tồn mà không biết.
