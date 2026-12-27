# CR-066: Thẻ mã gọn, thanh xanh ở Trang chủ, tên KAMY

- Ngày yêu cầu: 26/12/2026
- Người yêu cầu: khách, chủ dự án chuyển (đợt 2 của các mục 51 đến 57: mục 51 C, D, E, mục 55, mục 56; số mục của khách không trùng số CR)
- Spec đã chốt: Rồi (26/12/2026, chủ dự án duyệt "làm đợt 2")
- Trạng thái dev: Đã merge vào dev — commit ea324a5, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> C: kamyhome đổi thành chữ KAMY trên giao diện chính của app
> D: thanh tìm kiếm góc trái khi bấm vào sẽ là tính năng của phần trò chuyện với AI để ta tìm kiếm nhanh và gõ lệnh phục vụ báo cáo .... nhiều thứ, hiện thư mục nhanh để đên giao diện mong muốn
> E:phím dấu + góc phải màn hình phía trên tính năng sẽ là tạo mã hàng thành phẩm mới

> 55
> Thanh mầu xanh sẽ cố định ở trên màn hình chính trong giao diện trang chủ, thanh mầu xanh sẽ có các ưng dụng sắp xếp lại theo thứ tự như sau
> (Tìm kiếm - cài đặt -hướng dẫn sử dụng- chỉ đường từng bước - quét qr - và + ) sắp xếp ngay ngắn gọn hết ở trên khi kéo xuống lướt dưới danh bạ thanh mầu xanh đo vẫn giữ Nguyên cố định ở phía trên màn hình điện thoại,

> 56
> khi xem bấm vào mã hang các mã hàng sẽ hiển thị giao diện hơi thừa nhiều hạng mục , bỏ hết các hạng mục ở chỗ giao diện tôi khoanh theo ảnh đi, để giao diện dễ nhìn hơn, chỉ để lại  các nút, sửa, bán / xuất, nhập hàng còn lại cá nút kia bỏ đi, cần thì vào phần sản xuất để làm

## Đã đổi

- Thẻ mã trong Kho chỉ còn Bán / Xuất, Nhập hàng, Sửa, nằm một hàng. Bỏ khỏi thẻ: Báo cắt hàng, Giao in thêu, Giao hàng bên may, Hàng cắt giao đi, In thêu trả hàng, Nhà may trả hàng, Giặt trả hàng, Hoàn thiện xuất về kho, Phiếu sắp hàng. Các việc này làm ở Khu vực sản xuất và ô Phiếu sắp hàng ở Trang chủ, không mất chức năng nào.
- Trang chủ trên điện thoại có thanh xanh, cuộn vẫn đứng yên: Tìm kiếm, Cài đặt, Hướng dẫn, Chỉ đường, Nghe nhạc, dấu +. Màn khác giữ thanh tiêu đề có tên màn. Máy tính có Tìm kiếm và dấu + ở góc phải trên mọi màn.
- Tìm kiếm mở khung Hỏi AI, con trỏ nằm sẵn trong ô; gõ tên, mã, việc cần làm thì hiện nút mở thẳng tới đó. Dấu + mở form tạo mã hàng, không có quyền tạo mã thì không hiện.
- Tên KAMY ở logo, tab trình duyệt, màn chờ, trang đăng nhập, trang việc, trang không tìm thấy.
- Sửa kèm: kẹp đính kèm đè lên chữ trong ô Hỏi AI (có từ CR-062).

Phần thẻ mã và thanh xanh chỉ có ở giao diện mới (CR-062). Tên KAMY có ở cả hai giao diện.

## Đã kiểm

- Ca GDM-42a, 42b, 44, 45, 77, 79, 80; test server "CR-066".
- `npm test` 631/631. Giao diện mới có mật mã: đủ 673 ca đạt (MC-01 đổi theo tên mới, NN-03 lỗi một lần khi máy tải nặng, chạy lại đạt). Giao diện cũ, nhóm MC, TK, GD, BC: 33/33.

## Còn lại / ghi chú

- Nút quét QR để đợt 4, làm cùng chức năng quét, tránh có nút bấm không chạy.
- Ô gõ mã, gõ lệnh ở Trang chủ còn giữ; bố cục Trang chủ dạng danh sách làm ở đợt 3.
- Phiếu in khi shop chưa đặt tên trong Cài đặt vẫn ghi "kamyhome". `BRAND` không đổi vì là khóa lưu cài đặt, bản nháp trên máy người dùng.
