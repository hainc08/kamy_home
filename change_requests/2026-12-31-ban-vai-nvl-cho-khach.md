# CR-102: Bán vải, NVL cho khách, công nợ gộp chung

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (mục 67)
- Trạng thái dev: Đã merge vào dev — commit 87e462f, ngày 31/12/2026

## Yêu cầu (nguyên văn)

"Mục xuất hàng nguyên vật liệu và vải đi bổ sung thêm tính năng tạo khách hàng, báo cáo công nợ đầy đủ , đôi khi vẫn phải bán nguyen vật liệu và vải đi, tạo công nợ bình thường phát sinh khách ra ngoài giao diện chính trang chủ như bình thường để hiện lên báo cáo đỏ phát sinh giao dịch, lịch sử mua bán như các nhà cc và khách bình thường, tệp khách ở đây cho phép lưu lại các tệp khách của xưởng chính bán đi, trường hợp khách có thể mua cả hàng chính phẩm , nvl , vải bình thường được, hoặc các khách ngoài khác , lúc này ở giao diện riêng của nguyên vật liệu và vải, thêm mục báo cáo, khách hàng, ncc riêng, chỉ để kiểm tra lịch sử giao dịch mua và bán độc lập không liên quan đến sản xuất, để tiện theo dõi riêng, báo cáo giao diện chính, đều cập nhập đầy đủ hết, tổng quan,"

Khách chốt thêm (31/12/2026): "Gộp công nợ chung hết nhé".

## Đã đổi

- Bán lại vải, bán lại NVL: gõ tên để chọn khách của cửa hàng chính hoặc bấm "Tạo khách". Có ô "Khách trả ngay", nút Trả đủ, Ghi nợ hết. Phần còn lại vào công nợ chung với hàng thành phẩm.
- Sổ khách, PDF, Excel có dòng "Bán vải, NVL". Danh bạ Trang chủ báo số đỏ khi có giao dịch mới.
- Báo cáo, Tồn quỹ, khách đang nợ, Vốn thực tế tính đủ: lãi tính lúc bán, quỹ chỉ cộng tiền đã thu.
- Màn Vải có nút "Mua bán vải", màn NVL có nút "Mua bán NVL": báo cáo mua, bán, lãi, đã thu, còn nợ; danh sách khách và nhà cung cấp với lịch sử riêng, không tính phần dùng cho sản xuất.
- Mã: `local/banvl.mjs`, `local/kamy-banvl.js`, nhóm `ban_vat_lieu` trong `HTML_FIXES`.

## Tự quyết

- Bán trả đủ thì không bắt chọn khách, như trước. Bán nợ thì bắt buộc.
- Thu nợ trừ phiếu cũ nhất trước, không phân biệt vải, NVL hay hàng thành phẩm (vì gộp chung).
- Xóa phiếu bán thì tiền trả ngay lúc bán bị xóa theo, giống hủy đơn hàng. Tiền khách trả sau đó vẫn giữ.
- Phiếu bán lại cũ chỉ có tên người mua giữ như cũ: coi như đã thu đủ, không tự gắn vào khách.

## Đã kiểm

- BVL-01: bán nợ, bán thêm hàng thành phẩm, thu nợ, xóa, khôi phục, tạo khách; sau từng bước quỹ, kho, nợ, lãi đúng và Vốn thực tế khớp lãi.
- BVL-02 (hai giao diện): bán theo cây vải, sổ khách, PDF, danh bạ, màn Mua bán vải.
- BVL-03: nhân viên không có quyền xem vải thấy đúng số nợ, không nhận giá vốn.
- `test/banvl.test.mjs`.

## Còn lại / ghi chú

- Sửa tiền bán, đổi khách của phiếu đã lưu: xóa phiếu rồi lập lại (như trước nay với phiếu bán lại).
