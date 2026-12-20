# CR-014: Tách riêng tệp khách, NCC, đơn vị vận chuyển của từng nơi; không cho trùng tên

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/02` mục 2.1, `04` mục 4.1, `03` mục 3.5 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev). Còn 1 câu chờ khách, xem cuối file
- Liên quan: CR-006 (chặn mã hàng trùng), CR-008 (giá theo tệp khách), CR-009 (chi nhánh có tệp khách riêng, server chỉ gửi dữ liệu của chi nhánh đó, nhập hàng NCC), CR-012 (phiếu trở hàng)

## Yêu cầu (nguyên văn)

> 4 tất cả các tệp khách của hàng va chi nhánh sẽ là riêng biệt mọi thứ khi bán đơn không lưu thông tin của nhau khi click vào ô chọn khách hàng cũng như bên vận chuyện hoặc có thể nhà cung cấp, trừ trường hợp chung 1 khách , khi có khách/ ncc / đơn vị vận chuyển chung tên ở mọi giao diện nào cũng không được phép xác nhận đặt tên khách /hoặc ncc/ đơn vị vận chuyển bắt buộc phải ghi thêm kí tự riêng để phân biệt,

## Hiện tại

| Việc | Đang thế nào |
| --- | --- |
| Tệp khách | Đã tách một phần: khách tạo ở chi nhánh chỉ hiện ở chi nhánh đó, khách tạo ở cửa hàng chính chỉ hiện ở cửa hàng chính |
| Khách lẫn sang nơi khác | Khách từng có phiếu hoặc thanh toán ở nơi nào thì tự hiện thêm ở nơi đó. Không có chỗ đánh dấu "khách chung" |
| Công nợ | Cửa hàng chính và từng chi nhánh đã tính riêng, kể cả với cùng một khách |
| Nhà cung cấp | Một danh sách chung, chưa chia theo nơi |
| Đơn vị vận chuyển | **Chưa có.** Phiếu trở hàng chỉ có ô Phí vận chuyển và người giao là nhân viên |
| Trùng tên khách, NCC hàng | **Không kiểm**, tạo hai người cùng tên được |
| Trùng tên NCC vải, NPL | Không báo, app âm thầm dùng NCC cũ, số điện thoại và địa chỉ vừa gõ bị bỏ |
| Trùng tên đơn vị gia công | Đã chặn, trong cùng công đoạn |
| Nhập nợ đầu kỳ hàng loạt | Tìm người theo tên và lấy người **đầu tiên** khớp. Có hai người trùng tên thì nợ có thể ghi nhầm người |

## Phần A. Tách tệp theo nơi

1. Mỗi khách, NCC, đơn vị vận chuyển thuộc một nơi: cửa hàng chính hoặc một chi nhánh. Tạo ở đâu thì thuộc nơi đó.
2. Mọi ô chọn, ô tìm, gợi ý, danh bạ và lệnh AI ở một nơi chỉ hiện người của nơi đó và người dùng chung.
3. **Dùng chung:** Admin, Chủ shop mở thẻ người đó, chọn "Dùng chung" và tích những nơi được dùng. Vẫn là một người, một tên. Công nợ, giá đã nhớ (CR-008) và lịch sử mua tính riêng từng nơi như hiện nay.
4. Bán cho một khách không tự làm khách đó thành dùng chung nữa.
5. Admin, Chủ shop xem được danh bạ mọi nơi, có nhãn ghi nơi. Nhân viên chi nhánh chỉ thấy nơi mình. Phần server không gửi dữ liệu nơi khác làm trong CR-009.
6. Nhà cung cấp cũng chia theo nơi. Nợ NCC của chi nhánh vẫn là nợ của shop và trả từ Tồn quỹ chung, theo CR-009 phần F đã chốt.

## Phần B. Đơn vị vận chuyển

1. Thêm danh bạ đơn vị vận chuyển: tên, số điện thoại, địa chỉ, ghi chú.
2. Phiếu trở hàng có ô chọn đơn vị vận chuyển, có nút "+ Thêm mới". Không bắt buộc chọn. Tên in trên phiếu.
3. Đơn vị vận chuyển khác với người giao (nhân viên có tài khoản, CR-003): một phiếu có thể có cả hai.
4. Phí vận chuyển giữ cách ghi như hiện nay, không đổi cách tính tiền, cho tới khi có câu trả lời 14.1.

## Phần C. Không cho trùng tên

1. Tên không được trùng với người cùng loại ở **bất cứ nơi nào** trong shop. Bốn loại: khách hàng; nhà cung cấp (hàng, vải, NPL); đơn vị vận chuyển; đơn vị gia công (trong cùng công đoạn, như hiện nay).
2. Khác loại thì được trùng. Ví dụ một người vừa là khách vừa là NCC.
3. So tên không phân biệt chữ hoa, dấu tiếng Việt, khoảng trắng thừa: "Chị Hoa", "chị hoà", "CHI  HOA" là trùng. App đang tìm người theo tên không phân biệt chữ hoa và dấu, nên để lọt thì có thể ghi nhầm nợ.
4. Trùng thì báo ngay khi gõ và **khóa nút xác nhận**. Có gợi ý tên thêm số điện thoại hoặc khu vực, ví dụ "Chị Hoa 0912", "Chị Hoa Quận 1", bấm là điền.
5. Người trùng thuộc nơi mình thì có nút "Dùng người này". Thuộc nơi khác thì chỉ báo "Tên này đã có, thêm ký tự để phân biệt", không lộ số điện thoại hay công nợ.
6. Áp dụng ở mọi chỗ tạo hoặc đổi tên: form bán, nhập hàng, chi nhánh, danh bạ, mua vải và NPL, phiếu trở hàng, nhập nợ đầu kỳ hàng loạt, lệnh AI, khôi phục từ Nhật ký.
7. Server kiểm lại, để hai máy cùng tạo một tên thì chỉ máy đầu lưu được.
8. NCC vải, NPL: bỏ cách âm thầm dùng NCC cũ, thay bằng báo trùng.

## Dữ liệu đang có

1. Không tự đổi tên, không tự gộp, không xóa ai.
2. Khách đã giao dịch ở nhiều nơi: đánh dấu dùng chung đúng những nơi đó, để phiếu và công nợ cũ không bị mất khỏi màn hình.
3. NCC đang có: thuộc cửa hàng chính.
4. Danh bạ có nhóm "Tên đang trùng" cho Admin, Chủ shop sửa dần. Sửa số điện thoại của người đang trùng tên vẫn lưu được, nhưng đổi tên thì phải khác mọi người.
5. Nhập nợ đầu kỳ hàng loạt gặp tên có hai người cũ thì bắt chọn đúng người, không tự lấy người đầu tiên.

## Điều kiện nghiệm thu

1. Tạo khách "Lan Q1" ở chi nhánh B: ô chọn khách của cửa hàng chính và chi nhánh C không có, tìm cũng không ra.
2. Đánh dấu dùng chung cho cửa hàng chính và B: hai nơi thấy, C không thấy. Bán nợ 500.000 ở B: nợ tại cửa hàng chính không đổi.
3. Cửa hàng chính đã có "Chị Hoa". Tạo "chị hoà" ở chi nhánh B: không lưu được. Đổi thành "Chị Hoa Q1": lưu được.
4. Điều 3 đúng ở mọi chỗ trong quy tắc C6, và khi gửi thẳng lên server.
5. Hai máy cùng tạo một tên: chỉ một người được tạo.
6. NCC và đơn vị vận chuyển: như điều 1 và 3.
7. Trước và sau khi cập nhật: số khách, NCC, công nợ từng người, tồn quỹ giống hệt nhau.
8. Đúng trên cả điện thoại và máy tính.

## Câu chờ khách

| Câu | Nội dung | Nếu khách chưa trả lời |
| --- | --- | --- |
| 14.1 | Phí trả cho đơn vị vận chuyển có cần **theo dõi công nợ** không (nợ lại, cuối tháng trả một lần), hay trả ngay từng chuyến? | Làm phần danh bạ và chặn trùng trước, chưa có công nợ vận chuyển |

## Tự chốt, không hỏi khách

- NCC chia theo nơi: khách viết "hoặc có thể", chọn chia cho đồng nhất với khách hàng.
- Chặn trùng trên toàn shop chứ không chỉ trong một nơi: theo chữ "ở mọi giao diện nào cũng không được phép".
- Công nợ khách dùng chung tính riêng từng nơi: giữ như hiện nay.

## Ngoài phạm vi

Gộp hai người trùng thành một; tự đổi tên dữ liệu cũ; chặn trùng số điện thoại; kết nối phần mềm của đơn vị vận chuyển.

## Thứ tự làm

Phần C làm cùng CR-006 (cùng kiểu chặn trùng). Phần A, B làm trước CR-008, vì giá theo tệp khách cần biết khách thuộc nơi nào.
