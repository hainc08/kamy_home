# CR-113: Bật bớt 3 số cuối thì gõ tiền theo nghìn

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: chủ dự án, theo câu hỏi của khách
- Trạng thái dev: Đã merge vào dev — commit f275a36, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"khi bật chế độ này, vd: mọi ô điền tiền VND chỉ cần gõ 150 là app hiểu 150.000, cạnh ô có chữ "k" để khỏi nhầm.

Tắt chế độ thì gõ đủ số như cũ. Ô giá tệ, số lượng, yard, mét không bị ảnh hưởng."

"Chế độ này" là công tắc Bớt 3 số cuối (CR-100 ở Quần áo, CR-105 ở Bán vải).

## Đã đổi

- Bật công tắc: mọi ô tiền đồng có chữ "k" ở cuối. Gõ 150 là 150.000, gõ 45,5 là 45.500. Ô có sẵn số cũng hiện theo nghìn.
- Số ghi xuống phiếu, công nợ, quỹ vẫn là số đầy đủ.
- Tắt công tắc: gõ đủ số như cũ, không có chữ "k".
- Ô giá tệ, tỷ giá, số lượng, mét, yard, kg, %, ngày công giữ nguyên. Ô đổi được giữa đồng và tệ thì chỉ gõ theo nghìn khi đang chọn đồng.
- Áp cho cả Quần áo và Bán vải, mỗi phần theo công tắc của mình.

## Tự quyết

- Từ 10 triệu trở lên, dưới ô hiện số đầy đủ. Quen tay gõ 150000 lúc đang bật là thành 150 triệu, nhìn dòng này sẽ thấy.
- Dán số có dấu chấm nhóm nghìn hoặc có chữ "đ" (150.000, 1.250.000 đ) thì hiểu là số đầy đủ, không nhân thêm.
- Dấu chấm gõ trong ô tiền được hiểu là dấu phẩy thập phân.
- Gõ 45k, 2tr cũng hiểu.

## Cách làm

Danh sách ô tiền `O_TIEN` trong `local/kamy-sotien.js`, khai từng ô, không đoán. Mã của app đọc, ghi ô vẫn thấy số đầy đủ nên không sửa chỗ tính tiền nào. Thêm ô số mới mà chưa xếp loại thì `test/onhaptien.test.mjs` báo lỗi.

## Đã kiểm

- ST-05 đến ST-08, LV-13: gõ từng phím trên Chrome ở màn bán, nhập vải, sửa mã hàng; chi phí và nhập vải bên Bán vải; lúc tắt vẫn như cũ.
- Ép bật gõ theo nghìn trên một bản chép tạm rồi chạy 481 ca giao diện có sẵn, mỗi ô tiền gõ theo nghìn: số ghi xuống giống lúc tắt ở 479 ca. Hai ca LV-12, LV-13 không hợp với bản chép đó, đạt trên bản thật.
- `npm test` 820/820, trong đó có ca xếp loại mọi ô nhập số.
- Một số ca lỗi khi máy chạy nhiều việc cùng lúc (CR-08, TEX-01a), chạy riêng thì đạt.
- Chưa thử trên iPhone thật. Đã thêm chốt: rời ô mà trình duyệt không báo thay đổi thì app tự ghi nhận số vừa gõ.
