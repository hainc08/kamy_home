# CR-107: Sửa phiếu báo rõ thay đổi, chọn cách bù kho, Bán vải giữ phiếu cũ tới lúc lưu

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: khách hàng (mục 86)
- Trạng thái dev: Đã merge vào dev — commit d499828, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"Khi sửa phiếu trực tiếp trên tổng thể công nợ của tất cả, ncc, khách, mọi chi nhánh, ..vv nếu sửa giá tiền thì công nợ, giá vốn, lợi nhuận auto tính toán thay đổi phù hợp theo, nếu sửa số lượng hàng cần bù trừ, đúng và khớp số lượng sửa, tăng giảm phù hợp, sau khi sửa bấm xác nhận sẽ hiện lên bảng bạn sẽ phải lựa chọn 2 phương án, phương án a: số lượng hàng không cần bù trừ về đúng vị trí, coi như tính vào hao hụt hoặc thừa thiếu, phương án b: hàng hoá bù trừ hợp lý, đối với sửa hẳn mã hàng thì bắt buộc số lượng hàng sẽ thay đổi và bù trừ hợp lý
Sửa phiếu chuyển chi nhánh: giảm số thì kho chính không cộng lại, mất hàng. Kiểm tra lại xem đúng không nếu đúng khắc phục sớm, bù trừ hàng chuẩn lai
Bán vải bấm Sửa phiếu: phiếu cũ bị hủy ngay, bỏ dở là mất phiếu và nợ. Kt xem đúng không sửa cho tôi
Sửa tăng số quá tồn: vẫn lưu, kho âm mà không báo. , cần cảnh báo trước khi lưu nế gặp vấn đề này để kt
Sửa giá nhập khi đã bán một phần: lãi các đơn đã bán không đổi theo. Kt khắc phục lại nếu có
Xóa khách, NCC còn nợ: vẫn cho xóa , không được phép xoá nếu vẫn còn công nợ
Ngày đã kết sổ (Quần áo): sửa, hủy phiếu không báo. Kt khắc phục hợp lý
Khi sửa xong mọi giá trị thay đổi cẩn được thông báo bằng văn bản hiện đúng một câu trước khi lưu, ví dụ: "10 → 8 cái: khách Lan bớt nợ 1.000.000đ, kho mã hàng nào đó  +2.""

## Kết quả kiểm từng điều

| Điều khách nêu | Kết quả kiểm | Xử lý |
|---|---|---|
| Sửa phiếu chuyển chi nhánh giảm số, kho chính không cộng lại | Không gặp ở bản hiện tại: phiếu đã xong không có nút Sửa, chỉ Xóa và cộng trả kho chính; chi nhánh nhận thiếu thì kho chính được cộng lại | Giữ nguyên |
| Bán vải bấm Sửa là hủy phiếu cũ | Đúng | Đã sửa |
| Sửa tăng quá tồn không báo | Không gặp: cửa hàng chính hỏi "bán âm kho", chi nhánh và bảng sửa có cảnh báo | Giữ nguyên |
| Sửa giá nhập khi đã bán một phần, lãi không đổi | Quần áo: lãi đổi đúng (thử 100.000 → 130.000, lãi giảm 120.000). Bán vải: phiếu nhập có cây đã bán thì không cho sửa | Quần áo giữ nguyên; Bán vải ghi vào việc còn lại |
| Xóa khách, NCC còn nợ | Quần áo đã chặn. Bán vải lọt người chỉ có nợ đầu kỳ | Đã sửa |
| Ngày đã kết sổ không báo | Đúng | Đã sửa |

## Đã đổi

- Quần áo, mọi chỗ sửa phiếu (màn đơn, phiếu chi nhánh, phiếu NVL và vải, sửa ngay trên bảng công nợ): trước khi lưu hiện một câu nêu đủ thay đổi về số lượng, tiền, công nợ, kho.
- Đổi số lượng thì chọn một trong hai: bù trừ vào kho (chọn sẵn), hoặc không bù kho và ghi vào hao hụt, thừa thiếu. Đổi sang mã, màu, size khác thì luôn bù trừ.
- Sửa, hủy, xóa phiếu hoặc lần trả của ngày đã kết sổ: báo ngày đó đã kết sổ trước khi làm.
- Bán vải: bấm Sửa thì phiếu cũ vẫn nằm trong sổ, kho và công nợ không đổi. Bấm lưu mới thay phiếu, trước đó hiện một câu nêu thay đổi. Bỏ dở, tải lại trang không mất gì. Máy khác vừa đổi phiếu đó thì báo, không ghi đè.
- Bán vải: người còn nợ đầu kỳ không xóa được, chặn cả ở server.
- Mã: `local/suaphieu.mjs` (câu báo), `local/kamy-suaphieu.js` (`window.kpSp`), nhóm `sua_phieu` trong `HTML_FIXES`; bên vải `edSwap`, `edAsk`, `edLift` ở `vai/web/js/35-khoi-phuc-phieu.js`.

## Tự quyết

- Cách "không bù kho" cần quyền kiểm kê, vì kết quả giống một phiếu điều chỉnh kho.
- Phiếu NVL, vải bên Quần áo và phiếu bên Bán vải chỉ có cách bù kho. Hàng hao hụt thì ghi bằng Kiểm kho.
- Bảng nhà gia công chỉ đổi phiếu và công nợ, không đổi kho, như đã chốt ở CR-082.

## Đã kiểm

- `test/suaphieu.test.mjs`, SPH-01 đến SPH-05, `vai/test/features/sua-giu-phieu-cu.test.mjs`.
- Chạy kèm toàn bộ ca giao diện cũ, mới và bộ test server. Sửa luôn các ca có sẵn bị lỗi khi sang tháng, sang năm (lịch sử bàn giao của Bán vải, GDM-30, EXC-01, LGC-05) và nút "Mở bảng lương" ở Báo cáo thấp hơn 44px trên giao diện mới (GDM-70).
