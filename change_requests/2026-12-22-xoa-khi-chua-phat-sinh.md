# CR-029: Xóa được mọi thứ đã tạo khi chưa phát sinh số lượng, dữ liệu

- Ngày yêu cầu: 22/12/2026 (khách đánh số "23", yêu cầu này tách thành CR-028, CR-029, CR-030)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa
- Trạng thái dev: Đã merge vào dev — commit 0555973, ngày 22/12/2026
- Liên quan: CR-016 (mã hàng có lịch sử chỉ dừng kinh doanh), CR-015 (phiếu đã xóa), CR-005 (mật mã)

## Yêu cầu (nguyên văn, cả mục 23)

> 23 - ở giao diện của nhân viên cắt hàng, khi người làm phiếu cắt hàng xong , bên giao diện nhận được phiếu khi click vào phải là chính giao diện cắt hàng như cắt hàng của giao diện chính, người cắt được phép chỉnh sửa mọi thứ trước khi xác nhận, xác nhận xong chính thức cắt xong, mã hàng chờ chuyển giao bình thường
>   Nguyên vật liệu cho thêm nút xoá để xoá đi khi không cần, chỉ xoá được khi chưa phát sinh số lượng, hoặc số lượng về 0, tất cả mọi thứ đc tạo ra đều được phép xoá đi và chỉ xoá đi khi chưa phát sinh số lượng , dữ liệu hoặc số lượng và dữ liệu về 0, ở phần tạo mã vải , nvc , khu vực sản xuất không có ô điền số lượng tồn đầu kì khi tạo bổ sung thêm

## Phần này nói về

Câu giữa của mục 23: nút xóa NVL và luật xóa chung.

## Hiện tại (đọc từ code)

| Thứ | Hiện nay |
| --- | --- |
| Mã NVL | Có nút Xóa, nhưng xóa được cả khi **còn tồn** và đã có phiếu mua, xuất: giá trị tồn mất khỏi báo cáo, phiếu cũ mất tên mã |
| Mã vải | Màn chi tiết vải không có nút Xóa |
| Xưởng, đơn vị gia công | Có nút Xóa, chặn khi đã có phiếu sản xuất |
| NCC vải, NVL | Có nút Xóa, không kiểm phiếu |
| Khách, NCC hàng | Có nút Xóa, chỉ báo còn công nợ rồi vẫn xóa |
| Mã hàng | Không xóa, chỉ dừng kinh doanh (CR-016) |

## Sau khi đổi

1. Luật chung cho mọi thứ người dùng tạo ra (mã NVL, mã vải, xưởng, công đoạn, NCC, khách, chi nhánh, mã hàng): xóa được khi **chưa phát sinh**, tức tồn bằng 0 ở mọi nơi, công nợ bằng 0, và không còn phiếu nào đang hiệu lực dùng tới nó. Phiếu đã hủy, đã xóa không tính. Nhờ vậy, khi mọi phiếu đã hủy và số lượng về 0 thì xóa được, đúng ý "số lượng và dữ liệu về 0".
2. Chưa đủ điều kiện thì nút Xóa vẫn hiện nhưng báo lý do cụ thể, ví dụ "Còn tồn 12 m" hoặc "Có 3 phiếu nhập đang hiệu lực, hủy các phiếu đó trước", rồi không xóa.
3. Mã vải có thêm nút Xóa ở màn chi tiết vải.
4. Mã hàng: chưa từng có phiếu đang hiệu lực thì xóa được (ví dụ tạo nhầm). Đã có thì giữ như CR-016, chỉ dừng kinh doanh.
5. Xóa phải kèm mật mã và lý do (CR-005), ghi vào Lịch sử chỉnh sửa và màn "Phiếu đã hủy, xóa" để khôi phục được. Server kiểm lại điều kiện, trả lỗi nếu chưa đủ.

## Ảnh hưởng số liệu

Sửa một lỗ hổng: hiện xóa mã NVL còn tồn làm giá trị kho, Vốn thực tế tụt mà không có phiếu nào giải thích. Sau khi đổi, thứ gì còn số lượng, công nợ hay phiếu hiệu lực đều không xóa được, nên số liệu không đổi khi xóa.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| "Về 0" nghĩa là gì | Tồn 0, nợ 0 và mọi phiếu liên quan đã hủy hoặc xóa | Còn phiếu hiệu lực mà xóa mã thì báo cáo cũ mất tên, lệch số |
| Mã hàng có lịch sử | Vẫn chỉ dừng kinh doanh | Giữ luật khách đã chốt ở CR-016 |

## Đã đổi (22/12/2026)

- Luật chung `usedBy(db, nhóm, mã)` ở `local/usecheck.mjs`: còn tồn (mã hàng, NVL, vải) hoặc còn phiếu chưa hủy, chưa xóa dùng tới thì trả lý do. Dùng chung cho server (xóa thẳng trả 409) và màn hình (`local/kamy-xoa.js`, nhóm `xoa_chua_phat_sinh`).
- Nút Xóa ở NVL, NCC vải NVL, xưởng, khách và NCC hàng: chưa đủ điều kiện thì báo lý do rồi dừng, ví dụ "Chưa xóa được: Còn tồn 12 cuộn".
- Màn chi tiết vải có nút "Xóa mã vải".
- Mã hàng chưa có hàng, chưa có phiếu: nút Dừng kinh doanh hỏi "Xóa hẳn mã này?"; đã có thì vẫn chỉ dừng kinh doanh (CR-016).
- Xóa cần mật mã và lý do, ghi Lịch sử chỉnh sửa; xóa mã hàng ghi vào nhật ký xóa như trước.
- Khôi phục: khách và mã hàng đã xóa khôi phục được ở màn "Phiếu đã hủy, xóa" như trước. Mã NVL, vải, NCC vải NVL cũng khôi phục được (app gốc có sẵn, ghi chú trước đây ghi sai). Xưởng khôi phục được từ 24/12/2026: lúc xóa có ghi nhật ký; xưởng xóa trước đó không có nhật ký nên không lấy lại được.
- Kiểm bằng: `test/usecheck.test.mjs`, XO-01..05, VN-02, VN-03.
