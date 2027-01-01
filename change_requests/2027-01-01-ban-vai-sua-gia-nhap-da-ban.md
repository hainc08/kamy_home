# CR-117: Bán vải, sửa giá phiếu nhập đã có cây bán

- Ngày yêu cầu: 01/01/2027 (phần còn lại của mục 86)
- Người yêu cầu: khách
- Trạng thái dev: Đã merge vào dev — commit 05cbed6, ngày 01/01/2027

## Yêu cầu

Trong mục 86 khách báo sửa giá nhập khi đã bán một phần thì lãi không đổi. Phần Quần áo đã đúng từ trước. Ở Bán vải, phiếu nhập có cây đã bán bị chặn sửa hẳn, CR-107 ghi lại để làm sau.

## Đã đổi

- Bấm Sửa phiếu ở phiếu nhập đã có cây bán, chuyển hoặc kiểm kho: mở màn chỉ sửa giá. Sửa được giá đồng, giá tệ, tỷ giá, cước của từng mã. Số cây, số lượng giữ nguyên.
- Trước khi lưu hiện một câu: giá vốn cũ và mới, nợ nhà cung cấp, số phiếu bán tính lại, lãi và vốn hàng còn tăng giảm bao nhiêu. Cần mật mã.
- Lưu xong, lãi của các phiếu đã bán, tồn kho, công nợ, báo cáo theo giá mới ở mọi chi nhánh. Nhật ký ghi giá cũ và mới.
- Phiếu nhập chưa đụng tới cây nào vẫn sửa đủ thông tin như trước.

## Tự quyết

- Lãi đổi ở đúng ngày của phiếu bán, không dồn vào hôm nay.
- Tiền nhà cung cấp hoàn khi trả hàng giữ số đã ghi; chỉ giá vốn phần trả đổi.
- Vải khách đã trả lại từ trước giữ giá vốn lúc trả, vì phiếu trả không ghi cây gốc. Phần lãi chênh của số vải này hiện ra khi bán lại.
- Cước mới thấp hơn số đã trả đơn vị vận chuyển thì không cho lưu.
- Cần quyền nhập vải và quyền hủy phiếu, như sửa phiếu nhập trước giờ. Người không có quyền xem giá vốn thì câu báo không có dòng lãi, vốn.

## Cách làm

- Luật ở `vai/server/gia-nhap.mjs` (`suaGia`, hàm thuần), đường ghi `POST /vai/api/gianhap` (`thu: 1` là chỉ tính). Mọi phiếu đổi trong một gói: cây, phiếu nhập, bán, chuyển, trả NCC, kiểm kho, bản cất của phiếu đã hủy, giá nhập ở mẫu vải.
- Máy khác vừa đổi phiếu đó thì báo, không ghi đè.
- Màn hình `vai/web/js/41-sua-gia-phieu-nhap.js`.

## Đã kiểm

- `test/vai-gianhap.test.mjs`: có ca kiểm tiền phiếu tăng thêm bằng đúng lãi giảm cộng vốn hàng còn và hàng đang chuyển.
- Ca giao diện `GNV-01` đến `GNV-03`.
- Test server 838/838; 48 ca giao diện Bán vải và ô tiền đạt; 394 ca riêng của Bán vải đạt.
- Trang dev chưa bật Bán vải nên chưa thử được ở đó.
