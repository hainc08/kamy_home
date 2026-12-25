# CR-045: Chọn vải và định mức ngay lúc tạo mã, mã mới có đủ giá vốn

- Ngày yêu cầu: 25/12/2026 (khách đánh số 26, kèm 3 ảnh)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (25/12/2026, khách trả lời câu hỏi giá vốn; docs/spec/03 mục 3.6, BR-GT-10 đến BR-GT-13)
- Trạng thái dev: Đã merge vào dev — commit eaf94a2, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 26. Ở giao diện tạo mã hàng chính phẩm, khu vực giá gia công của mã này bổ sung thêm tính năng vải ở thanh giao diện giá chung và thêm của từng mầu ở ô đầu tiên bên trái (cắt) khu vực giá theo mầu, clik vào đều sẽ là chọn mã vải cần dùng đến đã được sinh ra từ trước, và sẽ có 1 ô định mức riêng vi dụ gõ 1,3 vào sẽ là tiêu hao hết 1,3m vải đó cho mầu đó, như mới đủ giá vốn cho 1 mã hàng bắt đầu sinh ra, sau này cắt hàng phát sinh thay đổi định mức, nvl thay đổi đã có phương an xử lý các phần trước rồi nhơ thêm được cả vải phụ cắt cùng để tạo 1 mã có giá gốc đầy đủ và hoàn hảo, sau này sản xuất mọi thứ cứ thế theo luôn không phải chọn nhiều nữa, nều cần chọn hoặc thay đổi thì tự thao tác thủ công và lưu lại sau, sắp xếp giao diện dễ nhìn, ngăn nắp đầy đủ chuyên nghiệp dễ nhìn dễ làm dễ thao tác, giữ nguyên mọi thứ a giao diện tạo mã mới bổ sung các tính năng , xem ảnh ở trên để hiểu hơn

Hỏi khách: màu có vải riêng thì thay hay cộng vải chính; các màu khác giá vải thì giá vốn lấy số nào. Khách trả lời:

> Cái này lúc tạo mã nhằm các mục đích sau, khi thêm số lượng tồn kho vào sẽ thể hiện đúng giá trị giá vốn hàng tồn, còn trong qua trình cắt hàng mọi thứ sẽ thay đổi theo giá từng sản phẩm làm ra ngày hôm đó, giá vốn luôn áp dụng công thức tính sấp sỉ, từ lúc sinh giá vốn ra đến các giai đoạn về sau , tổng bình quần cồng và chia đều ra là ra giá vốn trung bình

## Đã đổi

- Khung giá gia công có dòng "Vải, định mức / cái" cho mọi màu, và ô vải ở cột Cắt của từng màu. Bấm vào mở hộp chọn: tìm mã vải đã có, gõ số mét cho 1 cái, thêm vải phụ.
- Dưới khung giá hiện ngay giá vốn 1 cái: vải, nguyên vật liệu, tiền công, tổng. Mã mới có khai vải thì ô Giá vốn tự điền số này; tạo mã kèm số tồn thì hàng tồn mang đúng giá vốn đó.
- Chọn "Có, tạo tiếp" thì giữ luôn vải và định mức.
- Lúc cắt: tự chọn đúng vải của từng màu và tự điền định mức. Người cắt tự báo cắt cũng vậy, không thấy giá.
- Có phiếu cắt thật thì giá vốn chuyển sang bình quân vải thực tế của các lần cắt như trước nay. Khai vải lúc tạo mã không trừ kho vải.

## Tự quyết, khách xem lại khi thử

- Màu có vải riêng thì vải riêng thay vải chính chung ở màu đó; vải phụ cộng thêm.
- Giá vốn của mã là trung bình các màu đã khai vải.
- Tiền công của khâu chưa làm lần nào lấy giá gia công khai ở mã, để giá vốn đủ ngay từ đầu. Chỉ áp cho mã có khai vải.
- Một vải dùng ở nhiều màu với định mức khác nhau: màn cắt chỉ có một ô định mức cho mỗi vải nên điền số trung bình, sửa tay được.
- Người không có quyền sửa giá thành không thấy ô vải.

## Phát hiện khi làm, chưa sửa

Hai lỗi sẵn có của bản gốc ở nguyên vật liệu khai **riêng theo màu** (`bom.cmats`), đã chạy thử xác nhận, cần chủ dự án quyết vì sửa là đổi giá vốn:

- Mã đã có phiếu cắt thật thì phần nguyên vật liệu theo màu rơi khỏi giá thành, giá vốn thấp hơn thực tế.
- Bấm Lưu ở màn Giá thành thì phần khai theo màu của mã đó bị xóa.

## Đã kiểm

- Ca riêng: `test/vaima.test.mjs`, VM-01 đến VM-05.
- toàn bộ test server (557 ca) và toàn bộ testcase giao diện trên bề rộng điện thoại (547 ca) với mật mã bật. Các ca hỏng ở lượt đầu đã sửa hoặc chạy lại đều đạt; 3 ca bố cục cần dữ liệu demo nên không kết luận.
- Ca mới, sửa ở cỡ màn máy tính: 54/54 đạt.
