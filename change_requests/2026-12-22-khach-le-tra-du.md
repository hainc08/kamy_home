# CR-033: Khách lẻ phải trả đủ tiền mới xác nhận đơn

- Ngày yêu cầu: 22/12/2026 (câu 4 trong bảng câu hỏi 22/12)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01`, `02`)
- Trạng thái dev: Đã merge vào dev — commit 257da87, ngày 22/12/2026
- Liên quan: CR-017 (phiếu đủ thông tin, `local/slipcheck.mjs`)

## Yêu cầu (nguyên văn)

> Khách lẻ 100% phải trả tiền không được xác nhận khi không đièn giá trị tiền phải trả và giá trị này phải khớp với đơn hàng + trừ tiền cho khách nếu có mới được xác nhận đơn xong, nên ko cần phải quản lý công nợ khách lẻ,

## Hiện tại

Bán cho khách lẻ (không chọn khách) mà trả thiếu thì phần thiếu không ghi nợ ở đâu, coi như mất.

## Sau khi đổi

1. Phiếu bán cho khách lẻ (kho tổng và chi nhánh): không xác nhận được nếu ô tiền khách trả để trống, hoặc khác số phải trả (tiền hàng trừ giảm giá nếu có). Báo đúng ô: "Khách lẻ phải trả đủ X đ".
2. Khách lẻ không có công nợ. Muốn bán nợ thì chọn hoặc tạo khách có tên.
3. Server kiểm lại (422), luật đặt ở `local/slipcheck.mjs` dùng chung cho màn hình.
4. Phiếu cũ không bị sửa.

## Ảnh hưởng số liệu

Hết khoản mất tiền không ai nợ. Không đổi công thức.

## Đã đổi

- Luật dùng chung `walkInShort`, `walkInText` ở `local/slipcheck.mjs`: phiếu bán mới không chọn khách (kho tổng trừ Xuất khác, chi nhánh) phải có `paidNow` bằng tổng tiền hàng; server trả 422 "Khách lẻ phải trả đủ X đ…". Phiếu đã có (sửa), khôi phục, nạp sao lưu không xét.
- Nhóm `khach_le_tra_du`: màn kiểm tra phiếu khóa nút Tiếp và báo đỏ dưới ô tiền trả; phiếu chi nhánh báo khi bấm lưu; phiếu ghi thêm `paidNow`. Tăng `VER`/`CLIENT_VER` lên 7 để trang mở từ trước tải lại.
- App không có ô giảm giá cả đơn (khách bỏ ở câu 3), nên số phải trả là tổng tiền hàng; muốn bớt thì sửa giá từng dòng.
- Testcase giao diện: dữ liệu mẫu nạp kèm `bulk` (coi như dữ liệu cũ). Test: `test/ui/y-khachle.mjs` KL-01..06, `test/slipcheck-api.test.mjs`.
- Soát cuối (22/12): sửa phiếu cũng xét khi phiếu sau sửa là khách lẻ và có đổi tổng tiền, đổi tiền trả hoặc bỏ khách có tên; chỉ sửa ghi chú thì không (phiếu cũ còn thiếu từ trước vẫn sửa được). Sửa phiếu gửi kèm `paidNow`; tăng `VER`/`CLIENT_VER` lên 8.
