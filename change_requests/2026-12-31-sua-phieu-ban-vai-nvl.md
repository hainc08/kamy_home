# CR-106: Sửa tiền, đổi khách của phiếu bán vải, NVL

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 65197d9, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Cho phép sửa tiền hoặc đổi khách trực tiếp"

## Đã đổi

- Mở phiếu bán vải, NVL đã lưu có nút "Sửa tiền, đổi khách": sửa khách, tiền bán, số khách trả ngay, hình thức, ảnh phiếu. Lưu cần mật mã và lý do.
- Công nợ khách cũ, khách mới, tồn quỹ, lãi tính lại theo số mới. Số lượng và tồn kho giữ nguyên.
- Mã: `kpBv.sua` ở `local/kamy-banvl.js`, `KPBV.luuXr` ở nhóm `ban_vat_lieu`; server đồng bộ bằng `bvSync` có sẵn.

## Tự quyết

- Sửa số lượng thì vẫn xóa phiếu rồi lập lại, vì còn liên quan tới cây vải.

## Đã kiểm

- BVL-04: sửa tiền, đổi khách, soi quỹ, nợ, kho, lãi sau từng bước.
