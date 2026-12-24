# CR-039: Vải theo yard: nhà cung cấp đã nhân quy đổi, tồn kho hiện cả yard và mét

- Ngày yêu cầu: 24/12/2026 (khách đánh số "37", ý 1)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Khách xác nhận ngày 24/12/2026
- Trạng thái dev: Đã merge vào dev — commit 79ec7c8 (mục 4, 5: hiện yard và mét), 97c8f35 (mục 1 đến 3: ô tích), ngày 24/12/2026
- Liên quan: CR-022 (phiếu nhập bằng tệ), CR-038 (nhập nhiều mã vải), CR-040 (tồn đầu kỳ theo yard)

## Yêu cầu (nguyên văn)

> 37
> Ở phần quy đổi y=m chính phẩm khi nhập vải và chọn cách nhập theo yard, thêm  ô công cụ tích vào đó bên phải ô này ghi, ncc đã nhân lá quy đổi, nếu không tích vào thì giá vải không đổi như app đang tính toán, nhưng khi tích vào thì lập tức giá vải sẽ về lại giá đã được ncc trừ cho sẵn rồi, lúc này gia sẽ mua theo như gia m.
> Yêu câu khi nhập theo hình thức yard, hệ thống tồn kho phải thể hiện số yard và số m cùng 1 lúc ở trên 1 cây hàng và  phần tổng, để khi lấy hàng ra cắt hàng có số yard /mét để  đối chiếu với team mã vải, bản chất không thay đổi nhưng thêm dữ liệu để quản lý yard trên tem vải và tổng yard/m 1 cách tổng hợp đầy đủ hơn

> khi tích vào và không tích vào giá phải  thay đổi kt sửa lại tránh để lỗi thê nếu không thay đổi,

(Câu cuối khách viết sau đoạn tồn đầu kỳ của CR-040; hiểu là nói về ô tích ở đây.)

## Hiện tại (đọc từ code)

- Nhập theo yard: tiền vải = số yard × giá 1 yard; kho ghi mét = số yard × quy đổi (mặc định 0,9144).
- Danh sách từng cây gọi cây theo số yard trên tem, nhưng số còn lại, tổng từng màu và tổng cả kho chỉ có mét.

## Sau khi đổi

1. Bên phải ô quy đổi có ô tích **"NCC đã nhân quy đổi"**, chỉ hiện khi nhập theo yard. Mặc định không tích.
2. Không tích: tính như hiện nay. Tích: giá gõ vào là **giá 1 mét**, tiền vải = số mét sau quy đổi × giá. Nhãn ô giá đổi theo thành "Giá 1 m". Tích hay bỏ tích thì tiền vải, tổng tiền, giá 1 m, nợ NCC đổi ngay.
3. Ví dụ: 100 yard, quy đổi 0,9144, giá gõ 10 tệ, tỷ giá 3.500, chưa tính cước:

| | Tính tiền | Tiền vải | Giá 1 m vào kho |
| --- | --- | --- | --- |
| Không tích | 100 y × 10 tệ = 1.000 tệ | 3.500.000 đ | 38.276 đ |
| Tích | 91,44 m × 10 tệ = 914,4 tệ | 3.200.400 đ | 35.000 đ |

4. Vải nhập theo yard hiện **cả yard và mét** ở: từng cây, tổng từng màu, tổng từng mã, tổng kho, màn chọn cây khi cắt, bản in và file xuất. Ví dụ: "cây 109 y (99,67 m) · còn 54,5 y / 49,83 m".
5. Kho vẫn trừ theo mét. Số yard còn lại = số mét còn lại ÷ quy đổi của đúng cây đó.

## Đã tự chốt (sửa được nếu khách muốn khác)

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Phiếu cũ | Giữ nguyên số tiền, coi như không tích | Không đổi công nợ, giá vốn đã có |
| Sửa phiếu | Đổi ô tích được, tiền và giá vốn tính lại như sửa giá | Để sửa khi tích nhầm |
| Mã có cả cây nhập theo yard và theo mét | Tổng mét gồm mọi cây; tổng yard chỉ gồm cây nhập theo yard, có ghi rõ | Cây nhập theo mét không có số yard trên tem |
| Làm ở đâu | Phần Sản xuất quần áo | Khách nêu "bên quần áo"; Bán vải làm sau nếu khách cần |

## Câu hỏi đã trả lời

1. Bảng ví dụ ở mục 3 có đúng ý khách không, tức là khi tích thì giá gõ vào là **giá 1 mét**? Khách trả lời ngày 24/12/2026 (nguyên văn): "đúng nhé , vì có nhiều nhà cc họ đã trừ 0,9144 cho mình, tích vào đồng nghĩa với việc đó, và mục đích để kiểm soát số y đầu vào có số liệu hơn"

## Ảnh hưởng số liệu

Phiếu mới có tích thì tiền vải, nợ NCC, giá vốn thấp hơn cách tính hiện nay (theo ví dụ trên). Không tích và phiếu cũ: không đổi. Tồn mét không đổi.

## Nghiệm thu

1. Ra đúng bảng ví dụ, cả giá tệ và giá đồng. Tích, bỏ tích, tích lại: các số đổi ngay và về đúng số cũ.
2. Lưu rồi mở lại phiếu: ô tích còn đúng, tiền không đổi.
3. Trả tiền ở tỷ giá khác (CR-022) cho phiếu có tích: nợ hết đúng 914,4 tệ, giá vốn tính lại đúng.
4. Cắt một phần cây 109 y: số yard và mét còn lại cùng giảm; tổng bằng cộng từng cây.
5. Phiếu cũ: mọi số trước và sau cập nhật bằng nhau.

## Đã làm (24/12/2026)

- Kiểm: ca giao diện YD-, NK-01 (đủ nghiệm thu 1 đến 3), NK-02.
