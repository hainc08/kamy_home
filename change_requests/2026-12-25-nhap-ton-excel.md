# CR-051: Nhập tồn đầu kỳ từ Excel, chi nhánh có khu nhập tồn đầu kỳ riêng

- Ngày yêu cầu: 25/12/2026 (khách đánh số 43)
- Người yêu cầu: khách hàng
- Trạng thái dev: Đã merge vào dev — commit 3a1b793, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 43
> Thêm tính năng ở khu vực nhập tồn kho đầu kì
> Nhập tồn từ Excel" cho bên quần áo  ,File mẫu mỗi dòng là mã + màu + size + số lượng, app cho xem trước rồi mới lưu, dòng nào sai mã thì báo đỏ.
> Cả bên chi nhánh cũng có khu vực nhập tồn kho đâu kì riêng nữa để nhập nhé

## Đã đổi

- Màn Nhập tồn đầu kỳ, tab Hàng thành phẩm và Hàng ở chi nhánh: nút **Nhập tồn từ Excel** và **Tải file mẫu** (liệt kê sẵn mọi mã, màu, size; chỉ điền cột Số lượng).
- Mỗi dòng: mã, màu, size, số lượng. Nhận cột theo tiêu đề nên đổi thứ tự cột vẫn được. Không phân biệt hoa thường.
- Xem trước rồi mới lưu: dòng sai mã, màu, size hoặc số lượng báo đỏ kèm lý do và **không nhập**; dòng trùng tô vàng, cộng dồn; hiện số đang có và nhắc mã đã nhập tồn đầu kỳ trước đó.
- Chi nhánh có nút **Nhập tồn đầu kỳ** ngay ở màn chi nhánh, mở màn riêng chỉ có chi nhánh đó. Nhân viên chi nhánh cần ô quyền mới "Nhập tồn đầu kỳ của chi nhánh" (mặc định tắt); server chặn ghi sang nơi khác.
- Luật ở `local/tonexcel.mjs`, màn hình `local/kamy-tonexcel.js`, nhóm HTML_FIXES `nhap_ton_excel`.

## Tự quyết

- Size để trống hoặc ghi "SL tổng" thì vào ô SL tổng. Dòng trống số lượng bỏ qua. "1.200" là một nghìn hai.
- Mã chưa có trong app thì báo đỏ, không tự tạo mã từ Excel.
- Nhân viên chi nhánh không được xem lãi thì không thấy giá vốn, giá trị ở màn này; server tự tính giá trị. Họ cũng không tạo được mã mới ở đây.

## Đã kiểm

- `test/tonexcel.test.mjs` (6 ca), giao diện XL-01, XL-02; đã thử đọc tệp .xlsx thật và tải file mẫu.
