# CR-060: Theo dõi vải ở trang chủ

- Ngày yêu cầu: 25/12/2026
- Người yêu cầu: khách hàng (yêu cầu 50)
- Spec đã chốt: Rồi (25/12/2026, `03` §3.6, BR-VAI-13 đến 15)
- Trạng thái dev: Đã merge vào dev — commit `c2cc7d5`, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 50. Giao diện chính phía dưới thiếu mất theo dõi các mã vải , thiết kế giao diện đó bấm vào xem dc chi tiết nhất  về vải tồn kho và mọi thứ liên quan đên nó, dễ nhìn va chuyên nghiệp

## Đã đổi

- Cuối trang chủ, dưới "Chi tiết hàng tồn kho", có mục **Theo dõi vải**: số mã, tổng mét (và yard) còn, giá trị tồn, số màu sắp hết. Mỗi mã một thẻ: ảnh, tên, số còn, từng màu, màu sắp hết tô đỏ, phiếu chờ cắt cần bao nhiêu mét và thiếu bao nhiêu.
- Tìm theo mã, tên, màu, nhà cung cấp (không cần dấu); lọc Còn, Sắp hết, Hết; xếp theo sắp hết, tồn, giá trị, mã.
- Bấm vào mã: trang chi tiết chia năm thẻ.
  - **Tồn**: từng màu, từng cây.
  - **Nhập**: tổng đã nhập, tiền vải, giá thấp nhất, cao nhất, còn nợ; từng lần nhập.
  - **Đã dùng**: cộng theo loại (cắt hàng, kiểm kê, vải vụn, trả, bán…); từng lần dùng.
  - **Mã hàng**: định mức, thực tế khi cắt, đã cắt bao nhiêu cái, còn cắt được khoảng bao nhiêu cái.
  - **Chờ cắt**: từng màu cần, còn, thiếu; từng phiếu.
- Thêm nút Kiểm kê; Trả NCC, bán vải ngay ở chi tiết, mở đúng mã vải đang xem. Bản PDF vẫn in đủ mọi thẻ.

## Tự quyết

- Không thêm nút vào thanh dưới cùng vì đã đủ nút; mục nằm trong trang chủ.
- "Sắp hết" theo mức báo đã đặt ở Sửa mã vải. Chưa đặt mức nào thì mục ghi "chưa đặt mức báo".
- "Còn cắt được" lấy số vải còn trừ phiếu chờ cắt, chia cho định mức; chưa khai định mức thì lấy số thực tế đã cắt. Tính riêng từng mã, cộng mọi màu vải.
- Phiếu chờ cắt chưa có định mức thì ghi rõ mã nào, không tự đoán.
- Người không được xem nguyên vật liệu thì không thấy mục này.

Chỉ hiển thị. Không đổi công thức tồn, giá, công nợ.

## Đã kiểm

- Luật: `test/theovai.test.mjs` (4 bài).
- Giao diện: TV-01 đến TV-06.
- Bộ kiểm đầy đủ (chung CR-060, CR-061): server 288 + 305 đạt; giao diện 597 ca, 589 đạt, 3 ca BCUC chưa kết luận như trước, 5 ca lỗi do quá thời gian chờ (CH-07, CR-04, CR-12, XL-02, MC-01). Chạy lại 5 ca này 11 lượt đều đạt; so tốc độ với bản trước thì bằng nhau, nên lỗi là do máy bận lúc kiểm.
