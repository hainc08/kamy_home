# CR-001: Sửa theo rà soát (tồn âm, tồn đầu kỳ, nhân viên, lịch sử thay đổi)

- Ngày yêu cầu: 18/12/2026
- Người yêu cầu: chủ dự án (trả lời báo cáo rà soát luồng và kiểm thử tích hợp)
- Commit demo: 47e585f
- Spec đã chốt: Rồi (24/12/2026, `docs/spec/01` BR-ADJ-03, `06` §6.9)
- Trạng thái dev: Đã merge vào dev — commit c0c059e, ngày 19/12/2026; đã lên trang dev. Việc nhỏ ở cuối file

## Yêu cầu (nguyên văn)

> 1. Tồn đang âm cho phép sửa, khi sửa tồn âm xong sẽ hiện lên danh sách chọn lý do, - kiểm tồn đầu kì sai , hệ thống tự cập nhập phần vốn tồn khô nguyên vật liệu ban đầu các các báo cáo liên quan tăng giảm tương ứng - hao hụt, mất hoặc thừa, cộng vào báo cáo chi phí hoặc lợi nhuộn cũng như tồn liên quan.. 2- chỉ người được uỷ quyền hoặc chủ shop 4 - giữ vai trò 5- xoá nhân viên có chặn hẳn đăng nhập, mần đổi mật khẩu sửa lại thành đổi mật mã, cái này liên quan đê việc sửa, xoá , ... nêu muốn thông qua phải nhập

> chỉ cần có lịch sử sửa của toàn bộ mọi thứ được năm ở 1 mục nào đó hợp lý sắp xếp dễ nhìn dễ hiểu ngắn gọn và chuyên nghiệp nhớ hiện tên người sửa / làm hết trên demo giúp tôi / khi nào clear xong hết mới làm lại bên dev

## Đã đổi

- Tồn đang âm vẫn cho phiếu làm tồn tăng (nhập, khách trả).
- Kiểm kê sửa ô âm thì hỏi lý do: **Sai tồn đầu kỳ** (thành phiếu đầu kỳ, cộng Vốn ban đầu) hoặc **Hao hụt, mất, thừa** (vào hao hụt).
- Tồn đầu kỳ: chỉ chủ shop hoặc người có quyền `i_edit`.
- Server: sửa nhân viên và lời mời cần `a_staff`; xóa nhân viên thì chặn đăng nhập và đăng xuất ngay.
- Lịch sử thay đổi: server ghi mọi lần ghi (ai, nút bấm, trường cũ → mới); màn "🕘 Lịch sử thay đổi" ở mục Nhân viên.
- File: `local/server.mjs` (HTML_FIXES, quyền, audit), `local/kamy-shim.js`, `local/kamy-patch.js`, `test/`.

## Đã kiểm

`npm test` 14/14; `index.html` giống `ref/kamyhome-index.txt`; thử trên trình duyệt (máy tính, điện thoại); kiểm bản chạy trên kamyhome.manabihub.me.

## Sửa thêm trên dev (soát trước khi lên production, 19/12/2026 — demo chưa có)

- Chặn cách nhân viên tự cấp quyền Quản lý nhân viên qua tên bảng đặc biệt (`__proto__`).
- Người có quyền Quản lý nhân viên ghép và xóa nhân viên được trọn vẹn (trước đó báo "chỉ có quyền xem").
- Lịch sử thay đổi: thấy đúng dòng hàng, giá, tồn đầu kỳ đã đổi; lọc từ ngày đến ngày; nút "Xem cũ hơn"; không còn chiếm bộ nhớ và làm chậm khôi phục khi dùng lâu.

## Còn lại / ghi chú

- Phân quyền chặt hơn ở server (câu 3): tạm hoãn theo yêu cầu.
- Màn Lịch sử chỉnh sửa có nút Xuất PDF từ 24/12/2026 (đúng phần đang lọc, tối đa 200 thao tác mỗi file, cần quyền `x_pdf`); lọc từ ngày đến ngày mới có trên dev.
- Hỏi lý do khi sửa tồn: bản mới của khách hỏi ở mọi lần sửa; cần gộp khi nhận bản mới.
- Runbook mục 4, 5, 6 đã sửa theo khi đưa sang dev.
