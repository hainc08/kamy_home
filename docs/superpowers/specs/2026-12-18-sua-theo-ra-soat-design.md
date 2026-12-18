# Sửa theo báo cáo rà soát (đợt 1, trên nhánh demo)

Nguồn: báo cáo `docs/bao-cao/2026-12-18-ra-soat-luong-va-kiem-thu-tich-hop.md` và trả lời của chủ dự án ngày 18/12/2026.
Làm trên nhánh `demo` (bằng `main`, demo không đăng nhập). Khi khách duyệt xong mới làm lại trên `dev`.

## Quyết định của khách

1. Tồn đang âm vẫn cho nhập, khách trả. Kiểm kê sửa ô âm thì chọn lý do:
   - Sai tồn đầu kỳ: tự cập nhật vốn tồn kho ban đầu, báo cáo liên quan tăng giảm theo.
   - Hao hụt, mất, thừa: vào chi phí hoặc lợi nhuận và tồn liên quan.
2. Nhập tồn đầu kỳ: chỉ chủ shop hoặc người được ủy quyền.
3. (Chưa trả lời: nhân viên gọi thẳng API.)
4. Giữ vai trò Quản lý và quyền Quản lý nhân viên.
5. Xóa nhân viên thì chặn đăng nhập. Không làm màn đổi mật khẩu; "đổi mật mã" là Mật mã sửa, hủy, xóa đã có trong app.
6. Thêm: lịch sử sửa của mọi thứ ở một chỗ, gọn, dễ đọc, có tên người sửa.

## Cách làm (không sửa index.html)

- `HTML_FIXES` (server.mjs) theo nhóm độc lập: `ton_am_cho_nhap` (stockApply chỉ chặn khi phiếu làm tồn giảm), `ton_am_ly_do` (adjust gọi `kpNegReason` / `kpAdjMove`), `ton_dau_ky_quyen` (otCan thêm điều kiện chủ shop hoặc `R('i_edit')`), `kp_app` (`window.KPAPP` getter vào biến app).
- `local/kamy-patch.js`: hộp chọn lý do; "Sai tồn đầu kỳ" ghi các ô âm thành phiếu `in/init` ngày đầu kỳ (ngày các dòng tồn đầu kỳ đã có, chưa có thì ngày dữ liệu đầu tiên) theo giá vốn + một dòng trong `settings/openstock` (không vào lãi lỗ, vào vốn tồn ban đầu). "Hao hụt, mất, thừa" ghi phiếu `adj` lý do `hh` (báo cáo lãi đã tính mọi phiếu `adj` vào hao hụt). Ô không âm trong cùng lần kiểm kê giữ là kiểm kê thường.
- Server: `rights.a_staff` ghi `staff`, `invites`, gọi `/api/profiles`, xem `/api/audit`; `rights.i_edit` ghi `settings/openstock`; cài đặt khác và `pin` chỉ chủ shop. Đăng nhập: người không phải chủ shop, nhân viên hay người được mời bị từ chối; khi `staff`/`invites` đổi, hủy phiên và ngắt realtime người không còn là thành viên.
- Lịch sử thay đổi: server ghi `audit` sau mỗi lần ghi thành công (bỏ bảng tự động: reads, nreads, meta, members, notifs, logs, chat, backups, secure; bỏ trường dấu thời gian). Shim gửi kèm nút vừa bấm và tiêu đề màn (trong 15 giây). Màn xem: thẻ "🕘 Lịch sử thay đổi" trong màn Nhân viên (chủ shop, người Quản lý nhân viên), lọc ngày, loại, người, tìm kiếm; gom theo thao tác, chia theo ngày, mỗi dòng "trường: cũ → mới".

## Tự quyết (chưa hỏi khách)

- "Người được ủy quyền" nhập tồn đầu kỳ = quyền "Ghi vốn, chi phí, NVL" (`i_edit`).
- Hộp lý do chỉ hiện khi Kiểm kê sửa ô đang âm; lựa chọn "Sai tồn đầu kỳ" khóa với người không có quyền trên.
- Lịch sử giữ mãi trong DB; màn xem tải tối đa 2.000 dòng mới nhất trong khoảng ngày chọn.

## Khi làm lại trên dev

Gộp cùng các thay đổi P1 của dev (khóa đăng nhập, sao lưu…), sửa runbook mục 5: thay "nhắc đổi mật khẩu" bằng hướng dẫn đặt Mật mã sửa, hủy, xóa.
