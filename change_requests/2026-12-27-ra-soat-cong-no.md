# CR-069: Rà soát công nợ, giao dịch

- Ngày yêu cầu: 26/12/2026 (mục 53, 57)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (27/12/2026, chủ dự án cho bắt đầu đợt 4)
- Trạng thái dev: Đã merge vào dev — commit 1c73400, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> Rà soát lại mọi giao dịch công nợ, khi trả tiền có trừ đi hết không công nơ có giảm đi không, mọi chỗ tất cả các bên nếu có vấn đề tự sửa và báo cáo lại , tiện thể ra soát tổng thể 1 lần xem còn vấn đề gì nữa không nhé

> Kiểm tra lại xem có phát sinh lỗi gì ko nhé toàn bộ. Các công thưc mua bán, xuất nhập, đói chiếu công nợ, các phiếu huỷ, sửa, xoá có sai sô gì không, sl hàng hoá có về đúng giá trị và phân bổ lại các chỗ khi ta chỉnh sửa, huy, xoá không? Báo cáo lại

## Đã rà

Mỗi loại nợ đi hết vòng: tạo phiếu, sửa, trả tiền, sửa lần trả, xóa, khôi phục. Sau từng bước so quỹ, công nợ, tồn kho, giá vốn, lãi với số tính tay; xóa hay hủy thì mọi số phải về đúng như trước.

- Khách và nhà cung cấp hàng: bán, nhập, khách trả hàng, trả hàng NCC, đổi khách trên phiếu đã lưu.
- Nhà cung cấp vải, NVL: mua, trả nợ, trả lại hàng, bán lại, thanh toán ngay trên phiếu, bán và trả vải theo cây.
- Nhà gia công: tiền công, tiền đền hàng hỏng, trả công.
- Chi nhánh: khách của chi nhánh, chi nhánh nhập hàng nhà cung cấp.
- Mọi màn có ghi nợ (chi tiết từng người, tổng công nợ, Vốn thực tế) hiện cùng một số.

Các công thức trừ nợ, hoàn nợ đều đúng. Tìm được hai lỗi, đã sửa.

## Đã đổi (cả hai giao diện)

1. **Tiền bán lại vải, NVL không vào Tồn quỹ.** Trước đây chỉ vào lãi, nên quỹ thiếu đúng số tiền đã thu. Nay vào Tồn quỹ, chi tiết Tồn quỹ (dòng "Bán lại vải, NVL") và Kết sổ ngày bán, theo cách thu tiền đã ghi trên phiếu. Đây là câu hỏi mở Q15, xử lý giống bán thanh lý đã được khách chốt.
2. **Sửa phiếu mua vải, NVL còn ít hơn số đã trả thì app tự cắt bớt số đã trả mà không báo**, quỹ tự tăng lên. Nay báo "Số tiền trả lớn hơn tiền hàng" và không lưu cho tới khi sửa lại ô Đã trả. Phiếu mua bằng tệ giữ cách cũ.

**Ảnh hưởng tới số đang có:** shop nào từng ghi phiếu bán lại vải, NVL thì Tồn quỹ tăng thêm đúng tiền các phiếu đó. Nếu trước đây đã ghi bù bằng khoản thu khác thì cần bỏ khoản bù đi.

## Đã kiểm

- Ca giao diện CNO-01 đến CNO-08. CNO-03 và CNO-07 trượt trước khi sửa, đạt sau khi sửa.
- `npm test` 668/668.
- Giao diện mới có mật mã, 679 ca: lượt đầu 676 đạt, 3 lỗi, sửa xong chạy lại đạt. DK-01: bảng thiếu chữ Tồn đầu kỳ. GDM-32: Danh bạ hiện số tiền ở Trang chủ, đã bỏ. LD-10: ca sửa giảm phiếu mua mà giữ số đã trả, nay phải sửa cả ô Đã trả.
- Giao diện cũ, 74 ca nhóm công nợ, NVL, cước, kết sổ, mật mã, đầu kỳ, quỹ: đạt.
