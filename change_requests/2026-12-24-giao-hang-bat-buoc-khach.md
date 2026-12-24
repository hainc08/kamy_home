# CR-042: Nhân viên giao lập phiếu sắp hàng phải chọn khách, người duyệt chỉ còn điền giá

- Ngày yêu cầu: 24/12/2026 (khách đánh số "38"; khác với CR-038)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/03` mục 3.8, `01` mục 1.6 khi làm)
- Trạng thái dev: Chưa merge vào dev; chưa code, chờ chủ dự án chốt và trả lời hai câu ở cuối file
- Liên quan: CR-027 (phiếu sắp hàng của Nhân viên giao; CR này **thay** điểm "khách không bắt buộc"), CR-008 (giá tự điền theo khách), CR-014 (khách theo từng nơi, phí vận chuyển), CR-033 (khách lẻ)

## Yêu cầu (nguyên văn)

> 38 - ở phần nhân viên giao hàng ở ô khách không bắt buộc chuyển đổi lại, khách ở đây sẽ như ô bán ở giao diện chính của của hàng bắt buộc phải điền thông tin khách hàng đã được cửa hàng chính tạo mã khách, cũng như các chi nhánh để khi giao phiếu đi người duyệt phiếu có đẩy đủ thông tin hơn không phải điền nhiều ở phiếu bán chỉ cần điền giá, trường hợp đã có lịch sử giao dịch mã hàng với đối tượng khách khớp rồi hệ thống tự điền giá, chỉ cần xác nhận là xong, hoặc viết lên thêm chi phi phát sinh nêu có, cũng như thay đổi giá, vân đè về giá này đã nói và chốt rồi

## Hiện tại (đọc từ code)

- Ô "Khách (không bắt buộc)" ở trang việc là danh sách xổ xuống, mặc định "Khách lẻ, chưa biết". Chỉ có khách dùng được ở cửa hàng chính, chưa có khách riêng của chi nhánh. Server nhận phiếu không có khách.
- Chuyển thành phiếu bán: app đã mang sẵn khách, kênh bán, hàng sang phiếu bán. Có khách thì giá tự điền theo CR-008 (giá gần nhất đã bán cho khách, rồi giá theo loại khách), người duyệt sửa được giá. Phần này không phải làm mới.
- Phiếu bán đã có ô phí vận chuyển (CR-014 phần B), là phí shop trả, không cộng vào tiền khách nợ. Chưa có ô chi phí phát sinh khác.

## Sau khi đổi

1. Ô Khách thành bắt buộc. Bỏ lựa chọn "Khách lẻ, chưa biết". Chưa chọn khách thì không gửi được phiếu, báo đúng ô thiếu. Server cũng từ chối phiếu không có khách.
2. Ô chọn khách tìm được theo tên không dấu và số điện thoại, như ô khách ở phiếu bán. Chỉ chọn khách đã có trong danh bạ, không gõ tên tự do.
3. Danh sách gồm khách của cửa hàng chính và của chi nhánh, có nhãn ghi nơi (cách xử lý khách chi nhánh: câu hỏi 1).
4. Người duyệt mở phiếu: khách, kênh bán, hàng, số lượng, giá đã điền sẵn. Khách đã từng mua mã đó thì giá là giá gần nhất. Người duyệt xem lại rồi xác nhận, hoặc sửa giá.
5. Chi phí phát sinh, nếu có, ghi ngay lúc duyệt (câu hỏi 2).

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Khách chưa có trong danh bạ | Nhân viên giao không tự tạo; cửa hàng tạo khách trước, danh sách tự cập nhật | Khách viết "khách hàng đã được cửa hàng chính tạo mã khách" |
| Khách mua lẻ không để tên | Không lập ở trang của Nhân viên giao; cửa hàng lập phiếu bán như cũ | Yêu cầu ghi bắt buộc điền khách |
| Phiếu cũ đang chờ duyệt chưa có khách | Vẫn duyệt được, người duyệt chọn khách như trước; Nhân viên giao sửa phiếu thì phải chọn khách | Không làm kẹt phiếu đang có |
| Nhân viên giao thấy gì của khách | Tên, số điện thoại, nơi. Không thấy công nợ, giá | Giữ nguyên tắc CR-027 |
| Phiếu sắp hàng lập trong app chính | Giữ như hiện nay | Khách chỉ nói phần Nhân viên giao |

## Câu hỏi cần khách chốt (ảnh hưởng tiền, công nợ)

1. Nhân viên giao chọn khách riêng của một chi nhánh thì phiếu thuộc nơi nào?
   - Cách A (đề xuất): thuộc chi nhánh đó. Chi nhánh duyệt, trừ kho chi nhánh, công nợ ghi ở chi nhánh. Khớp quy tắc tách riêng từng nơi ở CR-014.
   - Cách B: cửa hàng chính bán, trừ kho cửa hàng chính, công nợ ghi ở cửa hàng chính.
2. Chi phí phát sinh lúc duyệt ai chịu?
   - Cách A: khách trả, cộng vào tiền hàng và công nợ của khách.
   - Cách B: shop chịu, ghi vào chi phí, trừ lãi, như phí vận chuyển hiện nay.

## Ảnh hưởng số liệu

Bắt buộc chọn khách và tự điền giá không đổi công thức nào. Hai câu hỏi trên quyết định kho nào bị trừ, công nợ ghi ở đâu và chi phí phát sinh vào nợ khách hay vào chi phí shop.

## Điều kiện nghiệm thu

1. Chưa chọn khách: không gửi được phiếu; gửi thẳng lên server cũng bị từ chối.
2. Gõ "hoa" ra "Chị Hoa"; gõ số điện thoại cũng ra.
3. Khách đã mua mã đó giá 150.000 đ: người duyệt mở phiếu thấy sẵn khách và giá 150.000 đ, xác nhận là xong.
4. Khách chưa từng mua mã đó: giá theo loại khách lẻ hoặc buôn; người duyệt sửa được.
5. Dữ liệu gửi cho máy Nhân viên giao không có giá, công nợ.
