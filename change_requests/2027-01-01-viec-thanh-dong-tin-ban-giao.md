# CR-115: Việc đang chờ thành từng dòng tin ở Bàn giao

- Ngày yêu cầu: 01/01/2027 (mục 82)
- Người yêu cầu: khách
- Trạng thái dev: Đã merge vào dev — commit 433a888, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"82
 Ở phần bàn giao, công việc được hiện lên ở ô giao diện nói chuyện 
mỗi việc một dòng có giờ đến, bấm vào là mở thẳng phiếu trong Bàn giao, làm xong thì tin tự ẩn. Còn danh sách đầy đủ để ở Bàn giao.
làm gọn lại: mỗi việc một dòng tin nhắn có giờ đến, bấm vào là mở phiếu, Các phiếu làm xong tự ẩn đi"

## Đã đổi

- Trong luồng tin Bàn giao, mỗi phiếu đang chờ là một dòng: loại phiếu, số phiếu, mã hoặc khách, số cái, giờ đến. Dòng nằm xen với tin nhắn theo đúng thứ tự thời gian.
- Các loại: phiếu cắt, trở hàng cho khách, phiếu sắp hàng, đơn giao chờ xác nhận hoặc xin hủy, chuyển hàng chi nhánh chờ xác nhận, thừa thiếu chưa xác định.
- Bấm vào dòng là mở thẳng phiếu đó. Phiếu làm xong, hủy hoặc xóa thì dòng tự ẩn, kể cả khi làm ở máy khác.
- Bàn giao của chi nhánh cũng vậy: hàng kho tổng chuyển tới chờ duyệt và phiếu sắp hàng của chi nhánh.
- Danh sách đầy đủ vẫn ở các ô đếm đầu màn Bàn giao.

## Tự quyết

- Giờ đến là lúc phiếu tới tay người xem, không phải lúc lập: phiếu chuyển hàng chi nhánh vừa sửa số thì tính giờ từ lúc đó.
- Mỗi người chỉ thấy việc thuộc quyền của mình.
- Tin dài app tự gửi lúc lập phiếu (phiếu cắt, trở hàng, sắp hàng mới) ẩn khỏi luồng vì dòng việc đã thay. Tin vẫn còn trong dữ liệu, gõ tìm thì vẫn ra. Người không có quyền xem loại phiếu đó vẫn thấy tin như cũ.
- Lọc ngày và ô tìm áp cho cả dòng việc. Đang chọn "Hôm nay" thì việc còn tồn từ hôm trước không hiện trong luồng, nhưng vẫn nằm ở ô đếm đầu màn.
- Dòng việc không tính vào số tin chưa đọc, không đổ chuông thêm.

## Cách làm

- `local/kamy-tinviec.js` (`window.kpTin`): tính dòng việc từ phiếu đang chờ, không ghi gì vào dữ liệu. Nối vào app ở nhóm `tin_viec` trong `HTML_FIXES` (`window.KPTIN`).
- Ba tệp mở thêm hàm `viec()`: `kpXf` (`kamy-chuyen.js`), `kpGh` (`kamy-giaohang.js`), `kpDc` (`kamy-doichieu.js`). `chatList` ở `kamy-chinhanh.js` gọi `kpTin.cn`.

## Đã kiểm

- Ca giao diện `TVB-01` đến `TVB-05` ở `test/ui/z-tinviec.mjs`, chạy trên cả hai giao diện.
- `npm test` 830 ca đạt; các ca Bàn giao, chuyển hàng, đơn giao, đối chiếu, tìm nhanh, giao diện mới chạy lại đều đạt.
- Chưa thử trên iPhone thật.
