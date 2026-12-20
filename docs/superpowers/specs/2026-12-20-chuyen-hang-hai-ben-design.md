# Chuyển hàng hai bên xác nhận (CR-004) — Thiết kế

Yêu cầu: `change_requests/2026-12-19-chuyen-hang-hai-ben-xac-nhan.md`. File này ghi cách làm và các điểm tự chốt.

## Cách chọn

| Cách | Được | Mất |
| --- | --- | --- |
| **A. Nhóm riêng `transfers`, server xử lý từng bước; xong mới ghi `bmoves`** (chọn) | Tồn chi nhánh, báo cáo, giá vốn của app đọc `bmoves` nên không phải sửa; tồn chỉ đổi ở một chỗ | Thêm một nhóm dữ liệu (không đổi cấu trúc bảng: vẫn nằm trong `docs`) |
| B. Thêm trạng thái vào `bmoves` | Một nhóm | Hơn 20 chỗ trong app đọc `bmoves`, sót một chỗ là chi nhánh cộng sớm |
| C. Để trình duyệt tự cộng trừ như hiện nay | Ít code server | Hai máy bấm cùng lúc cộng hai lần; không chặn được quyền |

## Dữ liệu `transfers/{id}`

`{ br, type: 'in'|'back', dest, st, lines, recv, hold, note, fee, feeM, pick, by, byName, at, x, hist }`

- `lines`: số gửi. `recv`: số chi nhánh nhận (null khi chưa xác nhận). `hold`: số đang giữ ngoài kho tổng, từng dòng = max(gửi, nhận). "Đang chuyển" = tổng `hold` của phiếu `in` chưa xong, cộng `lines` của phiếu `back` hàng tốt chưa xong.
- `x`: yêu cầu hủy đang chờ hoặc đã đồng ý `{ side: 'br'|'main', prev, by, byName, at, reason }`.
- `hist`: `[{ at, by, byName, act, txt, thay? }]`, `thay: true` khi Admin, Chủ shop làm thay chi nhánh.
- Xong thì `bmoves/{id}` dùng **cùng mã** với phiếu chuyển. Phiếu cũ chưa có `transfers` coi như hoàn tất.

## Trạng thái

| st | Nghĩa |
| --- | --- |
| `wait_br` | Chờ chi nhánh duyệt |
| `wait_main` | Chờ kho tổng xác nhận |
| `x_br` | Chi nhánh xin hủy, chờ kho tổng |
| `x_main` | Kho tổng xin hủy, chờ chi nhánh |
| `done`, `cancel` | Hoàn tất, Đã hủy |

| Việc (`a`) | Từ | Bên | Sang | Tồn |
| --- | --- | --- | --- | --- |
| `create` in | – | kho tổng | `wait_br` | kho tổng − gửi |
| `create` back | – | chi nhánh hoặc kho tổng | `wait_main` | ghi `bmoves` back có `xf: 1`: chi nhánh − ngay |
| `accept` {recv} | `wait_br` | chi nhánh | `wait_main` | nhận nhiều hơn số đang giữ: kho tổng − phần thêm |
| `confirm` in | `wait_main` | kho tổng | `done` | kho tổng + (giữ − nhận); ghi `bmoves` in theo `recv`; ghi phí |
| `confirm` back | `wait_main` | kho tổng | `done` | hàng tốt: kho tổng +; bỏ `xf` |
| `recheck` {reason} | `wait_main` (in) | kho tổng | `wait_br` | không đổi |
| `cancel` {reason} | `wait_br`, `wait_main`, `done` | bên nào cũng được | `x_br` / `x_main` | không đổi |
| `agree` | `x_br`, `x_main` | bên kia | `cancel` | đang chuyển: trả lại `hold`; đã xong: đảo lại như lúc hoàn tất, xóa khoản phí |
| `refuse` | `x_br`, `x_main` | bên kia | `x.prev` | không đổi |

Phiếu `back` đang chờ mà kho tổng không nhận: `refuse_back` {reason}, sang `cancel`, `bmoves` thành đã xóa, hàng về chi nhánh.

## Quyền ở server

- **Bên kho tổng:** Admin, Chủ shop; hoặc người có quyền mới `t_ok` "Xác nhận chuyển hàng, đơn giao" và không thuộc chi nhánh nào. Mặc định tắt với mọi vai trò trừ Chủ shop.
- **Bên chi nhánh:** nhân viên của đúng chi nhánh đó có `s_out` hoặc `s_in`; Admin, Chủ shop làm thay.
- **Lập phiếu gửi đi:** người không thuộc chi nhánh nào, có `s_out` hoặc `s_in`. Người lập được xin hủy phiếu của chính họ dù không có `t_ok`.
- Không ai ngoài Admin ghi thẳng `transfers`, hoặc ghi thẳng `bmoves` loại `in`, `back`. Admin cần đường này cho Sao lưu, Khôi phục, Xóa toàn bộ dữ liệu; màn hình của Admin vẫn đi qua API.

## Chống lệch số

- Mọi bước chạy lần lượt ở server. Trình duyệt gửi kèm trạng thái đang thấy; khác trạng thái thật thì trả 409 "Phiếu này vừa được xử lý ở máy khác".
- Một bước ghi nhiều bản (tồn, `bmoves`, phí, phiếu): ghi trong một transaction MySQL, lỗi thì không bản nào đổi.
- Server chờ khóa `products/*` giống máy khách (`acquire`) để không đè lên người đang bán.
- Mã hàng, màu, size đang nằm trong phiếu đang chuyển: không cho xóa. Đổi mã, tên màu, tên size thì được, phiếu đổi theo cùng lúc (đổi 20/12/2026 theo yêu cầu). Chi nhánh còn phiếu đang chuyển: không cho xóa.
- **Vốn thực tế** thêm dòng "Hàng đang chuyển" = giá trị FIFO của (kho tổng + đang chuyển) trừ giá trị kho tổng, nên tổng không đổi trong lúc chờ.

## Điểm tự chốt

1. ~~Ngày của phiếu trong báo cáo là lúc kho tổng xác nhận cuối.~~ Đổi 20/12/2026 theo yêu cầu: là **ngày lập phiếu**. Giá vốn các đơn chi nhánh bán trong lúc chờ có thể được tính lại khi phiếu hoàn tất.
2. Hủy (bước xin hủy) phải có mật mã và lý do theo CR-005. Chi nhánh sửa số nhận, kho tổng trả lại kiểm: không hỏi mật mã, vì bên kia còn phải xác nhận. Trả lại và không nhận hàng trả về vẫn bắt buộc lý do.
3. Nhận 0 cái thì không xác nhận được, phải hủy phiếu.
4. Chi nhánh chỉ sửa số của các dòng đã gửi, không thêm mã, màu, size khác.
5. Phiếu đã hủy không khôi phục; lập phiếu mới. **Khác hiện tại**: phiếu chuyển hàng đã xóa trước đây khôi phục được.
6. Phiếu đã hoàn tất mà chi nhánh bán bớt: vẫn hủy được như app hiện nay, nhưng hộp hỏi báo rõ tồn chi nhánh sẽ âm ở mã nào.
7. Hàng hỏng trả về chỉ vào mục hàng hỏng sau khi kho tổng xác nhận.
8. Phiếu sắp hàng đã chuyển sang chi nhánh rồi bị hủy: phiếu sắp hàng giữ trạng thái đã xong.
9. Phí chuyển hàng vẫn ghi "đã trả" như hiện nay. Đổi sang chưa thanh toán làm ở CR-014.
