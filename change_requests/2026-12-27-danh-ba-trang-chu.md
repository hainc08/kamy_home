# CR-071: Danh bạ dưới Trang chủ, số đỏ giao dịch mới

- Ngày yêu cầu: 26/12/2026 (mục 51 G, 52)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (27/12/2026, chủ dự án cho bắt đầu đợt 4)
- Trạng thái dev: Đã merge vào dev — commit 1c73400, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> phiá dưới sẽ hiện lên lần lượt danh sách có giao dịch tiền, hàng hoá của các khách cũng như chi nhánh được tạo tên sẵn, nhà cc vải, nvl, nhà gia công, đã được tạo sẵn đều hiện lên hết , kéo xuống là xem được cụ thể chi tiết từng người, ai có giao dịch phát sinh đều hiện lên cảnh báo số lượng tương ứng, nhưng các khu vực này hiện lên sẽ như kiểu cảnh báo có tin nhắn, khi click vào để xem lịch sử sẽ biến mất

> Sắp xếp lại các đơn vị gia công ở màn hình chính theo thứ tự phân luồng công đoạn 1 chút cho dễ nhìn hơn

## Đã đổi (chỉ giao diện mới)

- Dưới danh sách việc ở Trang chủ có Danh bạ: mọi khách, chi nhánh, nhà cung cấp, nhà gia công. Mỗi người một dòng: giao dịch gần nhất, có còn nợ không, số hàng đang cầm (nhà gia công), giờ hoặc ngày. Ai có giao dịch mới nhất đứng đầu.
- Số đỏ là số giao dịch phát sinh từ lần xem trước. Mở xem người đó thì hết, kể cả mở từ màn khác (riêng chi nhánh phải bấm từ Danh bạ).
- Nút lọc: Tất cả, Khách, Chi nhánh, Nhà cung cấp, Nhà gia công. Nhà gia công xếp theo thứ tự công đoạn, có tên công đoạn.
- Danh bạ dài thì kéo tới đâu hiện tới đó. Thanh xanh đứng yên trên đầu.
- Nhóm nào không có quyền xem thì không hiện; không có quyền tiền công thì không thấy nhà gia công nào còn nợ. Nhân viên chi nhánh không có Danh bạ này.

## Tự quyết

- Danh bạ không ghi số tiền, vì Trang chủ đã chốt không có số tiền (CR-067). Bấm vào từng người thì thấy.
- Lần xem nhớ theo tài khoản trên từng máy. Xem trên điện thoại thì máy tính vẫn còn số đỏ.
- Lần đầu mở sau khi cập nhật coi như đã xem hết, không báo đỏ cả loạt. Phiếu ghi lùi ngày trước lần xem gần nhất không tính là mới. Sửa, hủy phiếu cũ không báo.

## Đã kiểm

- `test/danhba.test.mjs`; ca giao diện DB-01 đến DB-03.
- `npm test` 668/668.
- Giao diện mới có mật mã, 679 ca: lượt đầu 676 đạt, 3 lỗi, sửa xong chạy lại đạt. DK-01: bảng thiếu chữ Tồn đầu kỳ. GDM-32: Danh bạ hiện số tiền ở Trang chủ, đã bỏ. LD-10: ca sửa giảm phiếu mua mà giữ số đã trả, nay phải sửa cả ô Đã trả.
- Giao diện cũ, 74 ca nhóm công nợ, NVL, cước, kết sổ, mật mã, đầu kỳ, quỹ: đạt.

## Còn lại

- Quét QR (mục 51 F, 55): iPhone không có sẵn chức năng đọc mã, cần thêm thư viện. Chờ chủ dự án chọn.
