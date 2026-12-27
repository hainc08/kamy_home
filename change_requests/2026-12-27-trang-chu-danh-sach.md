# CR-067: Trang chủ dạng danh sách, thanh dưới tám mục

- Ngày yêu cầu: 26/12/2026 (mục 51 B, G, 52), ảnh bố cục gửi lại 27/12/2026
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (27/12/2026, chủ dự án: "tôi yêu cầu trang chủ phải có bố cục như thế này", "làm theo đề xuất tiếp đi")
- Trạng thái dev: Đã merge vào dev — commit a942c4a, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> B :ở thanh công cụ gần chỗ kho phía dưới thêm 1 thư mục mới có tên trang chủ, mặc định màn hình sẽ quay về phía trang chủ hết , gia diện trang chủ sắp xếp các thư mục có thứ tự như ảnh ở trên [...] đối với công đoạn , in thêu hoặc may, giặt, hoàn thiện, được chuyên giao hàng sang tự là hàng đang năm ở khu vực đó rồi cũng sẽ hiện thông báo số mầu đỏ tương ứng với số lượng mã hàng được chuyển giao sang, và cứ thế theo nhau sang đến tận cộng đoạn cuối cùng đều thông báo tương ứng như thế, chi khi nào chuyển giao đi số lượng mới hêt ở dòng thông báo các công đoạn

> G: các thanh công cụ ứng dụng của trang chủ chỉ hiện lên đến chi nhánh cửa hàng thôi còn lại các ứng dụng khác có thể vào phần kho để xem

> Thêm 1 thư mục ở giao diện trang chủ có tên ( tổng quan hàng hoá đang trong quá trình sản xuất) tính năng phát sinh cảnh báo đều có, khi hết không còn hàng hoá đang trong quy trình sản xuất [...] hết hiện cảnh báo.

Kèm ảnh chụp Trang chủ mong muốn (27/12/2026).

## Đã đổi

- Trang chủ là danh sách dọc như ảnh: icon tròn, tên, một dòng tóm tắt, bên phải là lần gần nhất và số đỏ. Thứ tự: Bán hàng, Nhập hàng thành phẩm, Cắt hàng, In thêu, Nhà may, Giặt, Hoàn thiện, Tổng quan hàng đang sản xuất, Nhập NVL, Nhập vải, Nhập hàng, Phiếu sắp hàng chờ bán, Khách trả hàng, Trả hàng NCC, Chi nhánh cửa hàng. Công đoạn tự tạo có dòng riêng, đúng chỗ trong luồng; công đoạn đã tắt thì không có.
- Số đỏ là số phiếu còn chờ ở đó. Mỗi phiếu giao tới một nơi là một lô; chuyển một phần thì lô vẫn còn, chuyển hết mới mất. Hàng đi ra trừ vào lô giao tới trước. Nhà may tính thêm phiếu cắt xong chờ giao.
- Thời gian: dưới 7 ngày ghi "20 phút", "1 giờ", "3 ngày"; lâu hơn ghi ngày, ví dụ 18/12.
- Điện thoại: thanh dưới có tám mục Trang chủ, Kho, Khách, Đơn hàng, Thu chi, Báo cáo, Bàn giao, Nhân viên. Bỏ nút Lập phiếu, nút Thêm.
- Chuyển từ Trang chủ sang Kho: ô gõ mã và gõ lệnh, lệnh ghim, nút nhanh, và các mục Bán thanh lý, Chi tiết hàng tồn kho, Hàng cắt giao đi, Nguyên vật liệu / chi phí / lương, Tổng quan kinh doanh, Kết sổ, Nhập tồn đầu kỳ, Lịch sử chỉnh sửa. Máy tính có sẵn các mục này ở menu trái.
- Bốn số tiền (Doanh thu hôm nay, Tồn quỹ, Khách đang nợ, Shop đang nợ) chuyển lên đầu màn Báo cáo. Trang chủ không còn số tiền nào.
- Sửa kèm: thanh xanh tràn mép phải ở máy rộng 320, 360 px khi chọn cỡ chữ Rất to (có từ CR-066).

Chỉ có ở giao diện mới (CR-062). Không đổi công thức, không đổi dữ liệu.

## Đã kiểm

- Test mới: `test/lohang.test.mjs` (chia lô), ca giao diện GDM-11, 12, 22, 23, 30a đến 30d, 31 đến 36 viết lại theo bố cục mới. GDM-30a, 30b dùng dữ liệu giống ảnh khách gửi.
- `npm test` 637/637.
- Giao diện mới có mật mã, đủ 671 ca: lượt đầu 669 đạt, 2 lỗi. GDM-41 là lỗi thật (bộ lọc ở Kho mất số đếm), GDM-51 lộ ra mục ở Kho chưa hiện ngay khi vừa được cấp quyền. Đã sửa cả hai; chạy lại 121 ca của Trang chủ, Kho và các phần liên quan: đạt hết.
- Giao diện cũ, 34 ca nhóm MC, TK, GD, BC, KHO: đạt.

## Còn lại / ghi chú

- Khác quy tắc thiết kế vì theo ảnh: chữ thanh dưới 10 đến 13 px (quy tắc là từ 13 px); ở máy rộng 320 px mỗi mục rộng 40 px (quy tắc là 44 px).
- Việc cần xử lý không có dòng riêng (phiếu thiếu giá, đơn từ chi nhánh, đơn giao chờ xác nhận, hàng thừa thiếu) vẫn hiện thành thanh trên danh sách, chỉ khi có việc.
- CR-058 từng để Nguyên vật liệu / chi phí / lương và Nhập tồn đầu kỳ nổi bật ở Trang chủ; theo mục 51 G nay nằm ở Kho.
- Chưa làm trong CR này: tích nhiều lô để giao cùng lúc, bấm tên nhà gia công mở thẳng phiếu, bảng nguyên vật liệu cần giao, số lô giặt 1 đến 100 (phần còn lại của đợt 3); danh bạ báo giao dịch mới, quét QR (đợt 4).
