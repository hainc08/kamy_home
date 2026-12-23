# CR-009: Chi nhánh như một cửa hàng riêng, bản thiết kế

Yêu cầu và quy tắc: `change_requests/2026-12-19-chi-nhanh-nhu-cua-hang-chinh.md`. Tài liệu này ghi cách làm. Bốn đợt, mỗi đợt chạy được riêng và có test riêng.

## Đợt 1: server chỉ gửi dữ liệu của chi nhánh

**Ai:** nhân viên (không phải Admin, Chủ shop) có tên trong `branches/<id>.staff`. Ai không thuộc chi nhánh nào thì như cũ.

**Lọc theo danh sách cho phép** (`local/brview.mjs`, `see(db, br, uid, c, id, d, rep)`): nhóm không có tên trong bảng thì không gửi. Nhóm dữ liệu mới vì thế mặc định bị ẩn, không lộ do quên.

| Nhóm | Gửi |
| --- | --- |
| `products` | Mọi mã, bỏ các trường giá vốn; giữ tồn cửa hàng chính |
| `bmoves`, `bpays`, `transfers`, `picks`, `chat` | Bản có `br` là chi nhánh đó; bỏ giá vốn trên dòng, phí chuyển hàng, bản sao phiếu xưởng |
| `partners` | Khách dùng được ở chi nhánh (CR-014 A) hoặc đã có phiếu ở đó; bỏ nợ đầu kỳ của nơi khác. Không có nhà cung cấp |
| `carriers` | Dùng được ở chi nhánh |
| `bprice` | Giá riêng của chi nhánh đó |
| `munits` | Tên xưởng có trên phiếu gửi lại xưởng của chi nhánh, không kèm gì khác |
| `branches`, `staff`, `members` | Chi nhánh đó; quyền của chính người đó; tên người cùng chi nhánh |
| `reads`, `nreads`, `notifs` | Của chính người đó |
| `settings/app`, `settings/stages`, `meta`, `pin` | Như cũ |

**Người được xem báo cáo chi nhánh** là người có quyền `r_profit`. Chỉ họ nhận giá vốn. Người khác: server gửi bản quyền có `p_cost`, `r_view`, `r_profit` tắt, để màn hình không hiện số 0 giả.

**Giá vốn** (`local/giavon.mjs`): không viết lại công thức. Server lấy đúng hàm `rcBuild`, `rcBuild1` trong trang đang phục vụ, chạy trong `node:vm` trên dữ liệu đủ, rồi chỉ gửi phần của chi nhánh ở nhóm ảo `brcost/<chi nhánh>` (không lưu xuống database). Trang của nhân viên chi nhánh dùng kết quả này thay cho tự tính. Có test so từng dòng với trang của Chủ shop.

**Ghi:** nhân viên chi nhánh chỉ ghi được bản của chi nhánh mình, cả bản cũ lẫn bản mới; mã hàng chỉ đổi được ô vị trí. Khách tạo mới tự mang tên chi nhánh. Vì máy không biết giá vốn, server điền giá vốn cho dòng phiếu: dòng đã có thì giữ, dòng mới lấy giá hiện tại của mã. Ghi cả bản thì các trường đã ẩn được giữ lại, không bị xóa.

**Thời gian thực:** mỗi kết nối nhớ những bản đã gửi. Bản không còn được xem thì báo xóa; bản chưa từng gửi thì im lặng. Đổi chi nhánh của một người thì gửi lại toàn bộ.

## Đợt 2: giao diện và vai trò Cửa hàng chi nhánh

- Vai trò `branch` (CR-031): bắt buộc chọn chi nhánh khi tạo; mẫu quyền đủ việc một shop, có `r_view`, `r_profit`, bỏ tích được.
- Trang chủ, menu dưới giống cửa hàng chính, đầu trang ghi tên chi nhánh, mỗi mã hiện "Chi nhánh 12 · Cửa hàng chính 40".
- Phiếu sắp hàng của chi nhánh: `picks` có `br`, chuyển thành `bmoves` bán.
- Admin, Chủ shop có ô chọn nơi làm việc.

## Đợt 3: chi phí, lương, báo cáo

- `capital` thêm `br`; trống là cửa hàng chính. Báo cáo tổng giữ nguyên công thức vì vẫn cộng mọi khoản.
- Bảng lương theo nơi, trùng người trùng tháng thì hỏi lại.
- Lãi ròng chi nhánh = lãi gộp − chi phí, lương của chi nhánh − giá vốn hàng hỏng, tặng.

## Đợt 4: chi nhánh nhập hàng nhà cung cấp

- Quyền `b_in`, mặc định tắt. Loại phiếu `bmoves` mới có giá nhập bắt buộc, nợ nhà cung cấp và tiền ra tính vào sổ chung.

## Cách đã cân nhắc

1. **Lọc ở server, trang giữ nguyên (chọn).** Ít đụng màn hình, bịt được lỗ hổng ngay.
2. Viết trang riêng cho chi nhánh. Sạch hơn nhưng phải làm lại toàn bộ bán hàng, công nợ, in ấn.
3. Database riêng cho từng chi nhánh. Khó cộng báo cáo tổng, trái với "không đổi cấu trúc database".
