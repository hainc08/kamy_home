# CR-073: Ô tìm kiếm gõ ngay trên thanh, Ứng dụng hay dùng lên thanh xanh, chọn ngân hàng khi quét QR

- Ngày yêu cầu: 28/12/2026 (mục 59, 60)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "okie tiến hành giúp tôi nhé")
- Trạng thái dev: Đã merge vào dev — commit 3068e89, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> Ứng dụng hay dùng tôi muốn nó hiện lên ở trên cùng thanh nhỏ trê giao diện mầu xanh trên đỉnh cạnh nút cài đặt vì thư mục đó tôi hay dùng. Kiểm tra lại cái quét qr khi quét mã chuyển khoản không hiên lên các ngân hàng của việt nam để chọn và ra đường link để chuyển khoản được.

> Ở thanh tìm kiếm trang chủ, khi bấm vào không cần chuyên sang trang nói chuyện với AI, mà điền thông tin cần điền lê trên thanh công cụ tìm kiếm đó như zalo luôn cho chuyên nghiệp chức năng không thay đổi, kiểm nhập dòng chữ tồn kho đầu kì đang không ra mà để mở kiểm tra thêm xem còn cái gì trong hệ thống app mà chưa gọi ra màn để mở thì cập nhập thêm

## Đã đổi

- Bấm Tìm kiếm thì gõ ngay trên thanh xanh, kết quả hiện bên dưới. Chưa gõ thì liệt kê mọi màn mở được. Dòng cuối là "Hỏi AI" với câu vừa gõ.
- Tìm hiểu cả "kì" và "kỳ", "lí" và "lý" nên "tồn kho đầu kì" ra màn Nhập tồn đầu kỳ.
- Tìm được thêm các màn: Nhập tồn đầu kỳ, Nhập nợ cũ, Tồn quỹ, Hàng hỏng, Hàng cắt giao đi, Từng cây vải, Theo dõi vải, Lịch sử dùng nguyên vật liệu, Lịch sử chỉnh sửa, Cần kiểm tra số liệu, Sao lưu và khôi phục, Quét mã QR, Ứng dụng hay dùng, Nghe nhạc.
- Ứng dụng hay dùng (kèm nghe nhạc) nằm trên thanh xanh, cạnh Cài đặt; bỏ dòng Nghe nhạc trong Kho.
- Quét QR chuyển khoản trên điện thoại, máy tính bảng: hiện danh sách 34 ứng dụng ngân hàng. Bấm một ngân hàng thì chép sẵn số tài khoản rồi mở ứng dụng đó. Ngân hàng dùng lần trước đứng đầu.

Chỉ có ở giao diện mới (CR-062), trừ phần tìm thêm màn có ở cả hai giao diện. Không đổi công thức, không đổi dữ liệu.

## Đã kiểm

- Ca mới TIM-01 đến TIM-05, QR-04; sửa ca GDM-23, 77, 79, 80 theo vị trí nút mới; ca TN mở thử thêm chín màn.
- `npm test` 671/671; `index.html` không đổi.
- Giao diện mới, có mật mã, đủ 705 ca: đạt hết.
- Giao diện cũ, có mật mã, đủ 708 ca: 707 đạt; ca MN-08 lỗi vì còn tìm ô "Hàng đang sản xuất" ở nhóm cũ (CR-075 đã chuyển), sửa ca và chạy lại thì đạt.

## Còn lại / ghi chú

- Đường mở ứng dụng ngân hàng là `dl.vietqr.io`, chỉ gửi mã ngân hàng. Số tài khoản, tên, số tiền không gửi ra ngoài, nên người dùng phải dán số tài khoản và gõ số tiền trong ứng dụng ngân hàng.
- Chưa thử mở ứng dụng ngân hàng thật trên điện thoại.
