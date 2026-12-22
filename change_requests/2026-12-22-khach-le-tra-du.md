# CR-033: Khách lẻ phải trả đủ tiền mới xác nhận đơn

- Ngày yêu cầu: 22/12/2026 (câu 4 trong bảng câu hỏi 22/12)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01`, `02`)
- Trạng thái dev: Chưa merge vào dev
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
