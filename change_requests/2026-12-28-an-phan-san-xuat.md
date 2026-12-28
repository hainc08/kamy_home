# CR-075: Ẩn phần sản xuất cho shop chỉ mua bán

- Ngày yêu cầu: 28/12/2026 (mục 58)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "okie tiến hành giúp tôi nhé")
- Trạng thái dev: Đã merge vào dev — commit 3068e89, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> Ẩn các mục không dùng cần bổ sung để phục vụ cho người dùng app chi thương mai bình thường không sản xuất, bổ sung thêm các khu vục, vải, nguyên vật liệu, các thu mục liên quan đên quy trình sản xuất để ẩn đi đầy đủ

## Đã đổi

- Cài đặt, "Ẩn các mục không dùng" có thêm nút Ẩn hết phần sản xuất, và năm ô chọn riêng: Khu vực sản xuất; Vải; Nguyên vật liệu; Nhà gia công, tiền công; Giá gia công, giá thành ở mã hàng.
- Ẩn thì mất ở mọi nơi: Trang chủ, Kho, menu, thẻ mã hàng, form tạo mã, Danh bạ, công nợ, Nhập tồn đầu kỳ, Nhập nợ cũ, Báo cáo, tìm kiếm. Áp cho cả shop, kể cả Admin.
- Mục "Nguyên vật liệu / chi phí / lương công nhân" vẫn còn vì có chi phí, lương; khi ẩn cả vải và nguyên vật liệu thì tên đổi thành "Chi phí / vốn / lương nhân viên".
- Còn hàng đang sản xuất, còn tiền công chưa trả, còn vải, nguyên vật liệu hoặc còn nợ nhà cung cấp thì app nêu rõ số và hỏi trước khi ẩn.
- Chỉ ẩn khỏi màn hình. Dữ liệu giữ nguyên, tồn quỹ, công nợ, tài sản, lãi lỗ không đổi; hiện lại là đủ như cũ.
- Ô "Hàng đang sản xuất" trước đây ở "Các nút phiếu ở trang đầu" chuyển sang nhóm mới; shop đã ẩn ô đó thì nay ẩn cả khu vực sản xuất.

Có ở cả hai giao diện.

## Đã kiểm

- Ca mới AMU-01 đến AMU-04: ẩn hết rồi quét chữ còn sót ở 13 màn, cả hai giao diện, shop có và không có dữ liệu sản xuất; so các số tiền trước và sau.
- `npm test` 671/671; `index.html` không đổi.
- Giao diện mới, có mật mã, đủ 705 ca: đạt hết.
- Giao diện cũ, có mật mã, đủ 708 ca: 707 đạt; ca MN-08 lỗi vì còn tìm ô "Hàng đang sản xuất" ở nhóm cũ (CR-075 đã chuyển), sửa ca và chạy lại thì đạt.

## Còn lại / ghi chú

- Khi đang ẩn mà vẫn còn vải, nguyên vật liệu, tiền công chưa trả thì các ô tiền đó vẫn hiện trong Tổng quan và danh sách nợ, vì tiền đó vẫn nằm trong tổng.
- Trang của Nhân viên cắt không bị ẩn.
- Phần Bán vải là ứng dụng riêng, không áp.
- Muốn bỏ bớt từng công đoạn (ví dụ không giặt) thì dùng Sắp xếp công đoạn có sẵn trong Khu vực sản xuất.
