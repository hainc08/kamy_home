# Thiết kế: mật mã, lý do, lịch sử chỉnh sửa (CR-005, CR-010)

Yêu cầu gốc và các điểm khách đã chốt: `change_requests/2026-12-19-mat-ma-ly-do-lich-su-chinh-sua.md`, `change_requests/2026-12-19-xoa-lich-su-thay-doi.md`.

## Mục tiêu

Sửa, hủy, xóa, khôi phục dữ liệu đã lưu thì phải có mật mã và lý do, **server chặn thật**. Lịch sử ghi kèm lý do, có màn riêng, xóa được theo quyền. Không đổi công thức, không đổi cấu trúc bảng MySQL, không thêm thư viện, không sửa `index.html`.

## Vấn đề chính

App ghi từng bản một qua `/api/set|update|delete`. Bán một đơn cũng ghi đè tồn của mã hàng, nên server không thể coi mọi lần ghi đè là "người dùng sửa". Ngược lại, hỏi mật mã giữa chừng là nguy hiểm: một thao tác gồm nhiều lần ghi, người dùng bấm Hủy ở lần ghi thứ hai thì số liệu lệch.

## Các cách đã cân nhắc

| Cách | Được | Mất |
| --- | --- | --- |
| A. Chỉ thêm ô lý do ở trình duyệt | Nhanh | Gọi thẳng server vẫn sửa được, trái nghiệm thu 4 |
| B. Viết lại mỗi thao tác thành một API | Chặt nhất, trọn vẹn một lần | Viết lại gần hết phần ghi của app, rủi ro lệch số |
| **C. Vé thao tác (chọn)** | Server chặn thật, app giữ nguyên | Phải liệt kê trường app tự cập nhật |

## Cách C hoạt động

1. Bấm nút sửa, hủy, xóa, khôi phục → hộp "Mật mã và lý do" hiện **trước khi** thao tác bắt đầu.
2. Server kiểm mật mã, nhận lý do, cấp một **vé** gắn với phiên đăng nhập, dùng được 60 phút (đủ để sửa một phiếu dài). Phiên đó trong 5 phút xin vé tiếp không cần mật mã, vẫn cần lý do.
3. Mọi lần ghi gửi kèm vé. Server tự xét lần ghi có phải "sửa dữ liệu đã lưu" không (bảng dưới). Phải mà không có vé thì trả 428, không ghi gì.
4. Shim nhận 428 (vé hết hạn, server vừa khởi động lại, hoặc nút bị sót) thì mở hộp hỏi rồi gửi lại. Đây là lưới đỡ. Kiểm thử giao diện coi việc lưới này bật lên là **lỗi**, để mọi nút đều được hỏi trước.

### Luật "cần vé" (`local/guard.mjs`)

| Trường hợp | Cần vé |
| --- | --- |
| Thêm bản mới | Không. Trừ `moves` loại `adj` (sửa số tồn, kiểm kê) và `bmoves` loại `badj` |
| Xóa hẳn | Có. Trừ `mpay` loại `pen` có phiếu gốc đã bị xóa (app tự dọn mỗi 60 giây) |
| Đổi `status` sang hoặc từ `deleted` | Có |
| Sửa bản cũ | Có, trừ khi mọi trường bị đổi đều nằm trong cột "app tự cập nhật" |
| Nhóm `chat, notifs, reads, nreads, members, proofs, matskip, meta, invites, backups, secure, pin, staff`; ghi `bom` | Không (không phải dữ liệu bán hàng, hoặc đã có quyền riêng). Xóa `bom` thì có |

| Nhóm | App tự cập nhật (không cần vé) |
| --- | --- |
| mọi nhóm | `updatedAt, hist` |
| products | `stock, cost, costPrev, costLock, mrates, cfab, cdel` |
| mats | `stock, price, lastPrice, pricePrev, imgs, colors, allQty`; `name` khi đang trống |
| matmv | `paid, pays, fab, froll, flost`; `lines` khi là phiếu tự trừ (`auto`) |
| capital | `paid, method, paidAt, paidBy, paidByName, paidNote`, chỉ khi đang chưa trả |
| mprod | `wage` cùng `xwage` (cộng thêm công) |
| bmoves | `fee, feeM, feeCap` |
| partners | `branch` và các trường nợ đầu kỳ, khi đang trống |
| msup | `fab` |
| branches | `staff, emails` |
| picks | `status` open → done cùng `moveId, bmove, doneAt, doneBy, doneByName` |
| ships | `status` open → part, done cùng `dist, picks, pkn` |
| cutords | `status` open → done cùng `doneAt, doneBy, doneByName, cut, mdoc` |
| settings | Mọi bản, trừ `openstock`, `fundopen`: thêm dòng thì được, đổi hoặc bỏ dòng đã có thì cần vé |

### Giới hạn đã biết

Tồn (`products.stock`), giá vốn và định mức app tự cập nhật trong nhiều thao tác bình thường, nên người rành kỹ thuật gọi thẳng server vẫn đổi được các số này mà không có mật mã. Lịch sử vẫn ghi ai đổi, kèm chữ "Không có lý do". Chặn hẳn cần cách B.

### Mật mã

- Mã băm `pin/main` không gửi xuống trình duyệt nữa. Mọi người chỉ nhận `{hash: "x", at}` để app biết là đã đặt. Admin vẫn là người duy nhất đặt, cách đặt giữ nguyên.
- Sai 5 lần thì tài khoản đó bị khóa 5 phút, đếm ở server.
- Chưa đặt mật mã thì không sửa, hủy, xóa được. Admin thấy hộp đặt mật mã, người khác thấy "Nhờ Admin đặt mật mã trong Cài đặt".
- `KAMY_AUTH=none` (bản demo cũ) không áp dụng chặn ở server. `KAMY_GUARD=on` bật lại để kiểm thử. Không có giá trị nào tắt được chặn khi có đăng nhập.

### Lịch sử

- Mỗi dòng có thêm `why` (lý do) và `br` (chi nhánh, nếu có). Dòng cũ hiện "Không có lý do".
- Quyền mới `h_view` "Xem lịch sử chỉnh sửa". Admin, Chủ shop luôn xem được.
- Người có `h_view` mà thuộc chi nhánh chỉ thấy dòng của chi nhánh mình. Dòng thuộc nhóm người đó không có quyền xem bị bỏ: `capital, mats, matmv, bom, msup, msupay, settings` cần `i_view`; `mpay` cần `m_pay`; `payments, bpays` cần `k_view`; `accounts, staff` chỉ Admin, Chủ shop. Giá vốn (`cost`) ẩn khi thiếu `p_cost`, tiền công (`wage, xwage`) ẩn khi thiếu `m_pay`.
- Nút mở nằm ngay dưới nút Chi nhánh ở trang chủ. Thẻ trong màn Nhân viên giữ lại, mở cùng màn.

### Xóa lịch sử (CR-010)

- Admin, Chủ shop. Xóa một thao tác: cần vé. Xóa tất cả: cần mật khẩu bảo mật, server kiểm, sai 5 lần khóa 5 phút.
- Mỗi lần xóa ghi một dòng dấu vết, mã kết thúc bằng `_keep`, không xóa được. Ghi dấu vết trước, xóa sau.
- Trước khi xóa tất cả có nút tải lịch sử về máy (file JSON).
