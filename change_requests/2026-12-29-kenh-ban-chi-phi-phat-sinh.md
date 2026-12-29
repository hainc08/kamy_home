# CR-083: Mục 65: kênh bán, phí vận chuyển, hoa hồng sale, chiết khấu trên phiếu bán; tồn âm màu đỏ

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa, chờ khách trả lời 3 câu ở cuối
- Trạng thái dev: Phần tồn âm đã merge vào dev — commit db614b3, ngày 29/12/2026; phần kênh bán, chi phí phát sinh chưa làm

## Yêu cầu (nguyên văn)

> Khi hàng bán âm số lượng tồn, phải hiện số lượng âm lên, và mầu đỏ ở ô tồn số lượng mầu, mã hàng đó
> . Khi bán đơn hàng sẽ hiện lên thêm bảng sau,
> -📣 Kênh bán
> +Tại cửa hàng
> +Online
> +Facebook
> +Zalo
> +TikTok
> +Shopee
> +Giao tận nơi
> + Kênh khác ( có thể tự tạo)
>
> -🚚 Phí vận chuyển  tích vào sẽ chọn đơn vị vận chuyển( có thể tạo mới đơn vị vận chuyển) bảng giá tiền để điền
>
> -🧑‍💼 Nhân viên sale (hoa hồng)
> Tích vào sẽ chọn nhân viên sale ( có thể tạo mới nhân viên sale) bảng giá tiền để điền
> 🏷 Chiết khấu, giảm giá có ô để điền giá cho đơn hàng đó,
> - sẽ phát sinh thêm công nợ đối với đơn vị vận chuyển, nhân viên sale, mọi thứ liên quan đều được cập nhập báo cáo đầy đủ đối với hạng mục này xem chi tiết bảng nợ excel như các ncc và khách hàng như bình thương, mọi tính năng cần thiết đều thể hiện lên trang chủ khi có phát sinh sô lượng, làm ở cả chi nhanh luôn, hiện tại chuyển hàng đi chi nhánh không cần nhân viên sale
> - lưu ý mục (kênh bán-các bên vận chuyển và sale sẽ nằm gọn trong 1 giao diện nhỏ) bên cạnh ô bán tại của hàng ghi tên thư mục là kênh bán/ chi phí phát sinh

## Đã đổi

**Tồn âm màu đỏ.** Ô màu × size âm đã đỏ sẵn từ trước. Nay số tổng của mã cũng đỏ khi âm: thẻ mã ở Kho, chi tiết mã, danh sách mã ở chi nhánh. Nhóm `ton_am` trong `HTML_FIXES`, ca kiểm AM-01.

## Hiện trạng

| Phần | Đang có | Thiếu |
| --- | --- | --- |
| Kênh bán | Phiếu bán kho chính chọn Bán tại cửa hàng, Bán online, Xuất khác | 6 kênh còn lại, tự tạo kênh, báo cáo theo kênh; chi nhánh chưa có kênh |
| Phí vận chuyển | Danh bạ đơn vị, công nợ, trả tiền, sửa trên bảng (CR-014, CR-082); ghi được khi bán từ phiếu sắp hàng | Phiếu bán thường, phiếu bán ở chi nhánh |
| Hoa hồng sale | Chưa có gì | Danh bạ sale, công nợ, trả tiền, báo cáo |
| Chiết khấu cả đơn | Chưa có; khách bỏ ở CR-033, muốn bớt thì sửa giá từng dòng | Ô giảm giá, trừ vào nợ khách, doanh thu, lãi |

## Cách làm dự kiến

- Phiếu bán có nút "Kênh bán / chi phí phát sinh" cạnh ô bán tại cửa hàng. Bấm mở khung nhỏ có đủ bốn mục; đóng lại thì hiện tóm tắt một dòng. Phiếu bán ở chi nhánh dùng chung khung này. Phiếu chuyển hàng sang chi nhánh không có mục sale.
- Kênh "Xuất khác (hỏng, tặng)" giữ riêng, vì loại này không tính doanh thu.
- Nhân viên sale có danh bạ riêng như đơn vị vận chuyển, vì người bán hộ có thể không nằm trong bảng lương.
- Hoa hồng là số tiền điền tay cho từng đơn, tính vào chi phí ngày bán, chưa trả thì là nợ. Trả tiền trừ Tồn quỹ ngày trả.
- Màn công nợ sale giống màn đơn vị vận chuyển: từng đơn, từng lần trả, sửa trên bảng, xuất Excel.
- Phí và hoa hồng của đơn ở chi nhánh tính vào lãi của chi nhánh đó.
- Hủy đơn thì phần phí, hoa hồng chưa trả bị bỏ theo; phần đã trả giữ lại, như phí vận chuyển đang làm.
- Báo cáo thêm bảng theo kênh (số đơn, doanh thu, giảm giá, phí, hoa hồng) và theo nhân viên sale.
- Trang chủ thêm dòng Nợ vận chuyển, Nợ nhân viên sale; chỉ hiện khi có số.

## Câu hỏi cho khách

1. Phí vận chuyển ghi ở phiếu bán là **shop chịu** (tính vào chi phí) hay có lúc **khách trả** (cộng vào tiền khách nợ)? Đề xuất: shop chịu, như phí trở hàng hiện nay.
2. Đơn đã giảm giá mà khách trả lại một phần hàng thì hoàn theo **giá sau giảm** hay **giá gốc**? Đề xuất: giá sau giảm, chia đều phần giảm theo tiền hàng.
3. Khách trả lại hàng thì hoa hồng của sale có **trừ lại** không? Đề xuất: giữ nguyên, muốn trừ thì chủ shop sửa số hoa hồng trên bảng.
