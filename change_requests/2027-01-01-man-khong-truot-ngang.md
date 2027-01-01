# CR-108: Khung trượt đứng yên khi kéo ngang

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 85, phần màn hình bị lệch; kèm 2 ảnh iPhone)
- Trạng thái dev: Đã merge vào dev — commit d499828, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Phần bán nguyên vật liệu và vải, đang rất giật, kéo màn hình sang trái và phải tran sang nhìn ảo hoa mắt kt lại và xử lý các chỗ còn lỗi thế này, phần bán nguyên vật liệu, mua bán tính , khá nhiều màn bị kiểu như vậy khi kéo màn hình sang trai hoặc phải, xử lý các giao diện thê này cho đúng yên màn hình như các giao diện trang chủ."

Phần còn lại của mục 85 (đơn vị bán, đơn giá, thêm khách tại màn) làm ở yêu cầu riêng.

## Đã đổi

- Mọi khung trượt của Quần áo và Bán vải chỉ cuộn dọc. Bảng rộng vẫn kéo ngang trong phạm vi bảng.
- Trên iPhone, ô ngày co theo bề rộng khung.
- Mã: nhóm `chong_truot` trong `HTML_FIXES`, `vai/web/app.css`.

## Đã kiểm

- TNG-01, TNG-02: mở 23 khung ở 320 và 375 px, giao diện cũ và mới, không khung nào kéo ngang được hoặc có phần thò ra.
- Chưa thử trên iPhone thật. Chrome không dựng lại được lỗi trong ảnh, nguyên nhân ô ngày là suy từ ảnh.
