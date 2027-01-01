# CR-116: Trang chủ, tìm kiếm của chi nhánh giống cửa hàng chính

- Ngày yêu cầu: 01/01/2027 (mục 81)
- Người yêu cầu: khách
- Trạng thái dev: Đã merge vào dev — commit a1c2338, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"81
Giao diện trang chủ của cửa hàng chi nhánh để giống với giao diện của gian hàng chính, mọi tính năng giống nhau, cửa hàng chi nhánh co gì ở trang chủ gốc đang có ở cửa hàng chi nhánh thì đưa hết lên màn hình , các phát sinh khách, ncc đều tương tự
Chức năng thanh công cụ tìm kiếm của cửa hàng chi nhánh , các úng dụng liên quan cũng đừng quên, tìm kiếm là sẽ ra hết các mục"

## Đã đổi

- **Điện thoại**: Trang chủ chi nhánh là danh sách dọc như cửa hàng chính. Mỗi dòng một việc, có lần gần nhất, giờ và số đỏ khi có phiếu chờ. Thanh xanh ở trên có Tìm kiếm, Cài đặt, Ứng dụng hay dùng, Hướng dẫn, Chỉ đường, Quét QR.
- **Máy tính**: bốn số chính và các ô chia nhóm Bán hàng, Kho, Tiền, Nhân viên, Trợ giúp. Tài khoản chi nhánh có menu trái như cửa hàng chính.
- **Kho** tách thành mục riêng: danh sách mã, số tồn, nút Bán, Sửa tồn như trước.
- **Danh bạ** ở cuối Trang chủ: khách và nhà cung cấp có phát sinh ở chi nhánh, ai mới nhất đứng đầu, ghi còn nợ hay không.
- **Tìm kiếm**: nhân viên chi nhánh trước đây không có ô tìm trên thanh đầu, nay có. Gõ ra mọi mục của chi nhánh, khách, mã hàng, số phiếu (cả phiếu sắp hàng), nhà cung cấp đã nhập, đơn vị vận chuyển, nhân viên sale, các ứng dụng.
- Chủ shop đang mở một chi nhánh thì kết quả của chi nhánh đó hiện trước, ghi rõ "Ở Cửa hàng …", rồi tới mục toàn shop.

## Tự quyết

- Chỉ đổi cách hiện. Quyền, cách lưu phiếu, số liệu giữ nguyên.
- Chi nhánh không có sản xuất, vải, NVL, tạo mã hàng, sao lưu, quản lý nhân viên: các phần đó thuộc cửa hàng chính nên không đưa vào.
- Nhân viên chi nhánh không được gửi danh bạ nhà cung cấp của shop. Bấm tên NCC thì mở phiếu nhập gần nhất; Chủ shop bấm thì mở công nợ NCC.
- Trang chủ trên điện thoại không ghi số tiền, giống cửa hàng chính. Doanh thu, khách nợ xem ở mục Kho, Khách, Báo cáo.
- Giao diện cũ không đổi.

## Cách làm

- `local/kamy-trangcn.js` (`window.kpTcn`): vẽ Trang chủ, Danh bạ, menu trái. Nút gốc của app vẫn nằm trong trang, dòng mới chỉ bấm hộ. `draw` ở `kamy-chinhanh.js` gọi khi đứng ở Trang chủ; mục Kho là `BRT = "kho"`.
- Kiểu dáng dùng chung với Trang chủ chính (`trangchu.css`), khung ở `khung.css`.
- `local/kamy-timnhanh.js`: `dangO()` là chi nhánh đang mở trên màn hình; mục của chi nhánh khai trong nhánh `if (o)` của `screens()`.

## Đã kiểm

- Ca giao diện `TCN-01` đến `TCN-05` ở `test/ui/z-trangcn.mjs`, điện thoại và máy tính.
- Test server 830/830. Các nhóm ca về chi nhánh, chuyển hàng, tìm kiếm, lương, đơn hàng, giao diện mới đạt.
- Ca cũ sửa theo màn mới: `GDM-52`, `GDM-80` (nhân viên chi nhánh nay có Tìm kiếm), `ANH-01b`, `ANH-01c` (mã hàng nằm ở mục Kho). `GDM-66` bỏ qua cỡ chữ thanh dưới của chi nhánh vì thanh này dùng đúng cỡ chữ thanh dưới cửa hàng chính (10px ở màn 375px).
- Chưa thử trên iPhone thật.
