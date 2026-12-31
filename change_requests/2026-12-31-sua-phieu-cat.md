# CR-101: Sửa phiếu báo cắt đã lưu

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (mục 79)
- Trạng thái dev: Đã merge vào dev — commit 17e2449, ngày 31/12/2026

## Yêu cầu (nguyên văn)

"Phiếu cắt hàng theo thời gian ở các mục ta chọn vào mới co xoá phiếu cho thêm tính năng sửa phiếu để bổ sung hoặc thêm bớt, khi bấm vào sẽ ra giao diện lúc chuẩn bị xác nhận phiếu cắt, chỉ việc chỉnh sửa lại theo ý muốn, số met ha hụt , thừa xử lý thế nào sẽ hiện lại bình thường để thao tác, lúc này xác nhận mọi thứ sẽ trở lại giá trị theo giá trị sửa mới"

## Đã đổi

- Mở phiếu báo cắt có thêm nút "Sửa phiếu" cạnh "Xóa phiếu". Bấm vào ra đúng màn báo cắt, điền sẵn số cái, size, vải, cây vải, định mức của phiếu.
- Bấm "Tiếp tục: kiểm tra" thì hỏi lại vải thừa, vải thiếu như lúc báo cắt, rồi hiện bảng so phiếu cũ với số sửa. Xác nhận cần mật mã và lý do.
- Lưu xong: tồn vải, hao hụt, giá thành, hàng cắt nháp tính lại theo số mới. Phiếu giữ nguyên ngày, người lập; ghi thêm người sửa, lịch sử phiếu cắt có dòng "Sửa phiếu báo cắt 148 → 155 cái".
- Mã: `local/suacat.mjs`, `/suacat`, `/api/suacat` ở `local/server.mjs`, `local/kamy-cat.js`, `local/kamy-shim.js`, `local/kamy-phieucat.js`, nhóm `sua_phieu_cat` trong `HTML_FIXES`.

## Tự quyết

- Quyền giống nút Xóa phiếu: Admin, Chủ shop, hoặc người lập phiếu có quyền sửa sản xuất. Nhân viên cắt không tự sửa được.
- Hàng đã giao đi may thì không sửa số cắt xuống dưới số đã giao; app báo rõ mã, màu, số tối thiểu.
- Màn sửa không hiện giá vải (dùng chung với màn của Nhân viên cắt). Giá do server tính.
- Phiếu cũ trừ nguyên vật liệu ngay lúc cắt: tính lại theo số cái mới, muốn thêm mã khác thì lập phiếu cắt riêng.

## Đã kiểm

- SC-01 (hai giao diện): cắt 98, 50 rồi sửa thành 100, 55 và đổi cách xử lý vải thừa; so với cắt thẳng 100, 55 thì mọi trường của phiếu, vải, hao hụt, tồn, định mức, giá vốn giống nhau.
- SC-02: Nhân viên cắt gọi thẳng server bị chặn; sửa dưới số đã giao thì báo, dữ liệu giữ nguyên.
- SC-03 (31/12/2026, sau khi chủ dự án chốt): chọn nhầm vải V1, hàng đã nhập kho và bán bớt rồi mới sửa sang V2. V1 trả lại đủ 360 m; giá vốn hàng đã bán, hàng dở dang, lãi giống hệt cắt đúng từ đầu.
- `test/suacat.test.mjs`: tăng, giảm, giữ nguyên số; phiếu cũ có nguyên vật liệu; phiếu không ghi vải; gửi lại hai lần; số vải đổi ở máy khác.

## Còn lại / ghi chú

- Hàng đã nhập kho, đã bán trước khi sửa: giá vốn tự tính lại theo phiếu sửa, không phải làm gì thêm.
