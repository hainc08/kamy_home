# CR-052: Ô giá chung cạnh mã ở màn chọn số lượng khi bán

- Ngày yêu cầu: 25/12/2026 (khách đánh số 44, kèm ảnh màn chọn số lượng của mã 7761)
- Người yêu cầu: khách hàng
- Trạng thái dev: Đã merge vào dev — commit 3a1b793, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 44.
> Giao diện bán hàng chuyển về giao diện này, cửa hàng chính, các chi nhánh , ở giao diện này thêm ô điền giá chung nằm bên cạnh chỗ số mã cho mỗi mã bán, các mã đã có lịch sử bán hoặc giá niêm yết cho khách lẻ khi tạo tạo sẵn rồi thì sẽ tự hiện giá luôn rôi tuỳ điều chỉnh nếu muốn , hiện nổi bật dễ nhìn, đê sang biên giao diện tiếp theo không phải điền giá , và có thể chỉnh sửa giá theo mầu nếu muốn sau

## Đã đổi

- **Bảng chọn số lượng trên điện thoại theo ảnh khách gửi**: tên màu và ◀ ▶ ở cột trái, size thành cột, nút + rồi − nằm trên ô nhập. Dùng cho cả cửa hàng chính và chi nhánh. Máy tính giữ như cũ.
- **Ô Giá bán chung** cạnh mã, viền đậm, chữ to. Tự hiện giá đã bán cho khách đó, chưa có thì giá niêm yết. Gõ một lần, mọi dòng của mã ở bước sau theo giá đó.
- Sửa giá từng màu: cửa hàng chính sửa ở bước kiểm tra như cũ, quay lại vẫn giữ; chi nhánh có mục "Giá riêng từng màu" dưới bảng. Các màu khác giá thì dưới ô giá ghi rõ từng màu.
- Nhóm HTML_FIXES `gia_chung`, màn hình ở `local/kamy-gia.js`, bố cục bảng ở `local/kamy-ban.js`.

## Tự quyết

- Mã có hơn 5 cột size thì size xuống dòng, để giữ yêu cầu không vuốt ngang của CR-017.
- Bảng này dùng chung cho nhập hàng, khách trả, trả NCC, sắp hàng nên các phiếu đó cũng đổi bố cục. Ô giá chung chỉ có ở phiếu bán; phiếu chi nhánh có thêm ở khách trả và nhập NCC.
- Mã **chưa có giá niêm yết** thì lấy giá bán gần nhất của mã đó tại đúng nơi, dù bán cho khách khác, và ghi rõ nguồn. Trước đây ô giá là 0.
- Người không có quyền Sửa giá bán chỉ xem được ô này.
- Phiếu "Xuất khác" không có ô giá.

## Đã kiểm

- Giao diện GC-01 đến GC-05; các ca BAN-, GB- cũ.
