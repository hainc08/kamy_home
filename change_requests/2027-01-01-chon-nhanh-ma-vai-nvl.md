# CR-118: Nhập vải, NVL gõ vài ký tự ra mã đã có; "NCC đã nhân quy đổi" tích sẵn

- **Ngày**: 01/01/2027
- **Người yêu cầu**: khách hàng (mục 64)
- **Trạng thái dev**: Đã merge vào dev — commit c20e68e, ngày 01/01/2027

## Yêu cầu (nguyên văn)

> 64
>
> Nhập mã vải, nhập nguyên vật liệu khi điền thông tin mã vải vào, các mã vải và nguyên vật liệu đã được tạo ra không được gợi ý chọn nhanh, chỉnh sửa lại để các mã hàng đó chỉ cần điền đúng hoặc giống vài kí tự là sẽ hiện lên các mã hang có nó hoặc liên quan để chọn nhập cho nhanh
> Lúc tạo và nhập vải chỗ NCC đã quy đổi luôn luôn được tích vào trước nhé, người dùng có thể chủ động bỏ tích nếu muốn

## Đã đổi

1. **Nhập vải**: gõ vài ký tự ở ô Mã vải hoặc Tên vải thì hiện các mã vải đã có kèm số còn. Bấm một mã: điền tên, ảnh, khổ, gam/m², màu của mã lên đầu hàng màu gợi ý; lưu là nhập thêm vào đúng mã đó.
2. **Mua, xuất dùng, trả, bán lại NVL**: ô chọn NVL trước là danh sách xổ dài, nay gõ tìm được. Chạm vào là hiện cả danh sách; chọn xong con trỏ sang ô số lượng. Ô chọn NVL ở Giá thành, gắn NVL cho mã, bảng NVL lúc giao hàng, NVL theo màu, NVL hỏng cũng vậy.
3. **Tạo mã vải, Tạo mã NVL**: gõ mã hoặc tên giống mã đã có thì hiện ra; bấm là sang nhập thêm mã đó, khỏi tạo trùng.
4. Cách khớp: không cần dấu, không cần đủ chữ, không cần đúng thứ tự từ, bỏ qua dấu gạch. Không có mã nào khớp thì hiện mã gần giống (gõ sai hoặc thiếu một ký tự).
5. **"NCC đã nhân quy đổi"** tích sẵn mỗi lần nhập vải, tạo mã vải theo yard; bỏ tích được.
6. Sửa lỗi có sẵn: gõ tay một mã vải đã có vào form Nhập vải rồi lưu làm mất ảnh cũ của mã. Nay ảnh được giữ.

## Tự quyết

- Sửa phiếu nhập cũ thì ô tích giữ đúng như lúc lưu phiếu, không tự tích: tự tích sẽ đổi tiền và công nợ của phiếu cũ.
- Ô tích không nhớ lựa chọn lần trước: khách muốn "luôn luôn được tích vào trước".
- Mua NVL không liệt kê mã vải (giữ như trước): vải nhập ở Nhập vải.

## Cách làm

- `local/chonma.mjs` (`cmTim`, luật khớp), `local/kamy-chonma.js` (`window.kpCm`), nhóm `chon_ma` trong `HTML_FIXES` (`window.KPCM`).
- Ô `select` của app vẫn nằm trong trang, chỉ ẩn đi; chọn xong thì đặt giá trị và phát `change`, nên giá, tồn, tiền tính như cũ.
- Ô tích: nhóm `ncc_nhan`, phiếu mới là tích, phiếu đang sửa đọc `fab.nk`.

## Đã kiểm

- `test/chonma.test.mjs` (7 ca), `test/ui/z-chonma.mjs` (CM-01 đến CM-08, cả giao diện cũ và mới, CM-08 thêm khổ máy tính).
- Ca cũ sửa theo: VAI-01, NK-01, NK-02 giả định ô tích để trống; các ca NVL tìm ô `select` đang ẩn.
