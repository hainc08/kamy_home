# CR-080: Giao diện máy tính theo mockup, điện thoại giữ nguyên

- Ngày yêu cầu: 28/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (28/12/2026)
- Trạng thái dev: Đã merge vào dev — commit d1bf9e1, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> hiện tại trên PC đang hiển thị màn hình như trên mobile
> tôi muốn hiển thị trên PC như mockup đã làm được ko
> còn trên mobile thì vẫn giữ nguyên như hiên tại
> phân tích xem cần sửa gì giúp tôi

> okie sửa cả hai phần, hiện bốn số tiền nhé
> lưu ý chỉ sửa về giao diện hiển thị ko đụng gì tới nghiệp vụ và logic , chức năng đã làm nhé

## Đã đổi

Chỉ từ 1024 px trở lên, chỉ ở giao diện mới (CR-062). Dưới 1024 px giữ nguyên.

- **Trang chủ** là lưới ô chia sáu nhóm (Bán hàng; Kho; Sản xuất, vải, nguyên vật liệu; Tiền, sổ sách; Chi nhánh, nhân viên; Trợ giúp, cài đặt), 4 cột, 3 cột khi hẹp hơn 1240 px. Trước đó CR-067 để danh sách dọc ở mọi khổ.
  - Ô gõ mã, gõ lệnh và lệnh ghim ở đầu trang. Gõ mã thì sang Kho đã lọc.
  - Việc cần xử lý xếp một hàng ngang.
  - Bốn số tiền: Doanh thu hôm nay, Tồn quỹ, Khách đang nợ, Shop đang nợ. Cùng công thức, cùng quyền với đầu màn Báo cáo.
  - Giữ số đỏ từng công đoạn (CR-067), Chấm công (CR-077), Danh bạ ở dưới (CR-071).
- **Kho**: bỏ nút Xuất Excel bị lặp ở giữa màn, nút ở đầu màn giữ nguyên.
- **Khu vực sản xuất, Tổng quan**: hàng đang cầm xếp thành bảng, mỗi công đoạn một hàng.
- **Báo cáo**: Tồn quỹ một hàng, Vốn ban đầu và Vốn thực tế cạnh nhau; bảng nơi bán cạnh Lãi ròng từng nơi.
- **Khách, nhà cung cấp**: các nút cùng hàng với tiêu đề khi màn từ 1340 px.

Không đổi công thức, dữ liệu, quyền, server. Ô mới chỉ bấm hộ nút có sẵn của app.

## Khác mockup

- Thẻ mã ở Kho chỉ có ba nút, theo CR-066.
- Lưới có thêm ô từng công đoạn, Nhập hàng thành phẩm, Chấm công vì các mục này có sau mockup.

## Đã kiểm

- Ca mới GPC-01 đến GPC-10; GDM-30a, 30b, 30d và LO-01 sửa theo yêu cầu mới.
- Giao diện mới, có mật mã: 766/766. Giao diện cũ, có mật mã: 769/769. `npm test` 710/710. `index.html` không đổi.
- So ảnh 10 màn ở 375, 768, 1023 px trước và sau khi sửa: chỉ khác giờ, ngày và biểu tượng nạp chậm.
- Đo 1024, 1366, 1920 px, chữ Vừa và Rất to: không tràn, không đè.

## Còn lại / ghi chú

- Bán vải ở máy tính (29/12/2026, đã merge vào dev — commit 20d3098): đã so 18 màn với mockup ở 1440 px. Sửa bằng CSS trong `local/giaodien/vai.css`: từ 1024 px nhóm nút vừa chữ, tiêu đề 26 px; từ 1280 px phiếu Bán, phiếu Nhập (cả Khách trả lại) chia hai cột. Điện thoại giữ nguyên. Ca VMT-01.
- Bán vải còn khác mockup, để nguyên: Cài đặt là bảng trượt một cột; bộ lọc ở Phiếu là nhóm nút, không phải tab; chi tiết mẫu vải một cột.
