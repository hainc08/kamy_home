# CR-064: Phiếu phải có giá mới xác nhận được

- Ngày yêu cầu: 26/12/2026
- Người yêu cầu: khách, chủ dự án chuyển (đợt 1 của các mục 51 đến 57; số mục của khách không trùng số CR)
- Spec đã chốt: Rồi (26/12/2026, chủ dự án duyệt "sửa đợt 1")
- Trạng thái dev: Đã merge vào dev — commit d252118, ngày 26/12/2026

## Yêu cầu (nguyên văn)

> tất các giao dịch liên quan đến các nhà gia công phải điền giá trị tiền xong mới được xác nhận đơn, tất cả các công nợ phát sinh đối với các đơn hàng bắt buộc phải điền giá trị tiền vào đơn mới được xác nhận, kiểm tra lại các nhà cc nvl, vải, gia công nếu có phát sinh xem còn lỗi này thì sửa lại tránh ảnh hưởng đến giá trị  hàng nhập phát sinh  công nợ của shop đối với ncc cũng như các bên gia công

## Đã đổi

- **Giao xưởng** phải có giá gia công, **xưởng trả hàng** phải có tiền công, cho từng dòng hàng tốt. Thiếu thì không xác nhận được.
- Công 0 đồng: tích ô **Không tính công** trên phiếu. Phiếu in ghi rõ.
- Người không có quyền xem tiền công vẫn giao, nhận được. Phiếu ghi "Chờ điền giá".
- **Mua NVL, nhập vải** phải có đơn giá. **Trả NCC, bán lại** vải, NVL phải có số tiền. Bỏ các hộp hỏi "Vẫn lưu?".
- Mục **Phiếu còn thiếu thông tin** có thêm phiếu giao xưởng, xưởng trả, mua NVL, vải chưa có giá. Phiếu giao cũ chỉ hiện khi xưởng còn cầm hàng của mã đó.
- Phiếu giao xưởng có nút **Giá gia công** để điền giá sau.
- Server chặn lần nữa (422). Phiếu cũ đã thiếu giá vẫn sửa ghi chú được; phiếu đang đủ giá thì không bỏ giá được.

## Đã kiểm

- Server: `test/giabatbuoc.test.mjs`, `test/giabatbuoc-api.test.mjs`.
- Giao diện: CG-01, CG-02.

## Còn lại / ghi chú

- Không bắt buộc giá: báo cắt, tồn đầu kỳ, hàng chi nhánh gửi lại xưởng, phiếu do bảng đối chiếu sinh ra.
- Chuyển thẳng từ xưởng này sang xưởng khác: phiếu chỉ có ô tiền công của xưởng trả. Giá của xưởng nhận bắt buộc khi xưởng đó trả hàng.
