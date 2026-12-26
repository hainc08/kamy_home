# CR-063: Số tiền đúng khi sửa, hủy, khôi phục phiếu cũ

- Ngày yêu cầu: 26/12/2026
- Người yêu cầu: khách, chủ dự án chuyển (đợt 1 của các mục 51 đến 57; số mục của khách không trùng số CR)
- Spec đã chốt: Rồi (26/12/2026, chủ dự án duyệt "sửa đợt 1")
- Trạng thái dev: Đã merge vào dev — commit d252118, 1ce4599, ngày 26/12/2026

## Yêu cầu (nguyên văn)

> Rà soát lại mọi giao dịch công nợ, khi trả tiền có trừ đi hết không công nơ có giảm đi không, mọi chỗ tất cả các bên nếu có vấn đề tự sửa và báo cáo lại , tiện thể ra soát tổng thể 1 lần xem còn vấn đề gì nữa không nhé
>
> Kiểm tra lại xem có phát sinh lỗi gì ko nhé toàn bộ
> Các công thưc mua bán, xuất nhập, đói chiếu công nợ, các phiếu huỷ, sửa, xoá có sai sô gì không, sl hàng hoá có về đúng giá trị và phân bổ lại các chỗ khi ta chỉnh sửa, huy, xoá không?
> Báo cáo lại
>

## Đã đổi

Soát lại các phép tính mua bán, nhập xuất, công nợ, hủy, sửa, xóa thì thấy bốn chỗ sai, đã sửa:

1. **Sửa giá phiếu nhập hàng** (trả bằng đồng) sau khi đã bán bớt: lãi và vốn kho vẫn tính theo giá cũ, giá vốn của mã bị cộng trừ sai. Nay dòng phiếu, giá vốn mã, vốn kho, giá vốn hàng đã bán đều theo giá mới.
2. **Sửa giá, xóa, khôi phục phiếu mua vải, NVL đã dùng**: phiếu đã dùng và phiếu cắt giữ giá cũ. Nay đổi theo cùng lúc.
3. **Xóa phiếu xưởng trả hàng có trừ đền rồi khôi phục**: khoản đền mất hẳn. Nay về lại đúng.
4. **Xóa phiếu xưởng trả hàng có trừ đền**: công nợ xưởng còn lệch 2 đến 3 phút. Nay khoản đền bỏ ngay.

5. **Trả hàng, vải, NVL cho nhà cung cấp giá khác giá vốn**: phần chênh trước đây không vào lãi, lỗ nên Vốn thực tế và lãi lệch nhau. Nay tính vào lãi (trả cao hơn vốn) hoặc lỗ (trả thấp hơn vốn), hiện dòng "Chênh lệch trả hàng NCC" ở Báo cáo, Tổng quan, Kết sổ, Lãi ròng từng nơi. Chủ dự án chốt 26/12/2026. Áp cho cả phiếu trả cũ, nên lãi các kỳ trước có phiếu trả lệch giá sẽ đổi.

Phiếu nhập cũ đã bị lỗi 1: Cài đặt › **Cần kiểm tra** liệt kê từng phiếu, số đang tính và số đúng. Admin, Chủ shop bấm "Sửa theo giá nhập" mới sửa (chủ dự án chốt 26/12/2026).

## Đã kiểm

- Server: `test/giasua.test.mjs`, `test/giabatbuoc-api.test.mjs`, `test/tienden.test.mjs`.
- Giao diện: GV-01 đến GV-04.

## Còn lại / ghi chú

- Phiếu dùng vải, NVL bị lỗi 2 từ trước không nhận ra chắc chắn được, nên không có trong Cần kiểm tra.
- NVL vẫn trừ kho lúc báo cắt, không đổi sang lúc giao may (chủ dự án chốt 26/12/2026).
