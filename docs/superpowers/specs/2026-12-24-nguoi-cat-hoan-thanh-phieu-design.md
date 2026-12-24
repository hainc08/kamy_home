# CR-011: Người cắt hoàn thành phiếu cắt, vải trừ ngay

Yêu cầu và quy tắc: `change_requests/2026-12-20-nguoi-cat-hoan-thanh-phieu.md`. Khách chốt ngày 24/12/2026: "Người cắt vải bấm xong thì vải trừ trực tiếp luôn trên hệ thống".

## Cách làm

| Cách | Đánh giá |
| --- | --- |
| Viết lại phép tính cắt vải ở server | Bỏ. App có hơn mười lớp hàm chồng lên nhau, viết lại dễ lệch số với khi Thủ kho bấm |
| Người cắt gửi số, máy chủ shop đang mở tự ghi | Bỏ. Không có máy nào mở thì vải không trừ, trái câu khách chốt |
| **Người cắt mở đúng màn cắt của app, app tính, server ghi** | Chọn. Số ra y hệt, không cần máy khác mở |

## Luồng

1. Trang việc của người cắt (`viec.html`) có nút mở phiếu, dẫn tới `/viec/cat?id=<phiếu>`. Server chỉ mở khi phiếu đang giao cho người đó và còn chờ cắt.
2. Trang này là chính app, thêm `window.KPCUT` ở đầu. `kamy-shim.js` thấy biến này thì lấy dữ liệu từ `GET /api/viec/cut` (đã lọc, không giá) thay cho luồng dữ liệu đầy đủ, và **không gửi lần ghi nào lên server**: mọi lần ghi chỉ nằm trên máy.
3. `kamy-cat.js` mở `coEdit(phiếu, true)`, ẩn các phần khác của app, giữ số đang điền dở.
4. Bấm xác nhận: app chạy `mSaveDoc` như thường (ghi trên máy). Xong hết các bước, kể cả xử lý vải thừa, thì gửi **một gói** lên `POST /api/viec/cut`.
5. Server kiểm quyền, kiểm gói, điền giá, tính tồn, ghi một lần bằng `writeMany`. Lỗi thì máy người cắt quay về số cũ, màn cắt còn nguyên để bấm lại.

## Gói gửi lên và phần server tự làm (`local/catvai.mjs`)

Gói: `{ id, rev, pid, doc, use, bom }`. `doc` là phiếu báo cắt, `use` là các phiếu trừ vải, NVL, `bom` là định mức vải của từng mã.

Server không tin và tự điền: người làm, giờ, giá trên cây vải, giá trên phiếu trừ, giá vải trong định mức, tồn mới của từng vải, trạng thái phiếu cắt, vải nhớ theo màu của mã hàng, tin Bàn giao. Trường lạ trong gói bị bỏ.

- `rev` là mã băm của dữ liệu đã gửi cho máy đó. Vải, định mức vừa đổi ở máy khác thì server trả 409, máy tải lại số mới và người cắt bấm lại.
- Bấm hai lần: phiếu đã "Đã cắt" bằng đúng `pid` thì server trả lời đã xong, không trừ lần nữa. Hai máy cùng bấm: máy sau nhận 409.
- Giá: công thức của `fabColOf`, `fabBalSnap`, `fabWriteOff` trong app, test so từng bản ghi với khi Thủ kho báo cắt trên cùng dữ liệu.

## Lưu phiếu cắt kèm người cắt

Hộp lưu phiếu mới có ô Người cắt ngay trên Ghi chú. App gửi `catTo` cùng bản ghi `cutords`; server tách ra, ghi `cutjobs` cùng một lần. `catTo: "me"` là "Tôi tự cắt", không tạo việc.

## Dữ liệu cũ

`cutjobs.st = "reported"` được coi là đang làm, số đã báo điền sẵn vào màn cắt. Không cần chuyển đổi database.
