# CR-086: Lập lại phiếu chuyển hàng đã hủy, % hoa hồng đặt sẵn cho nhân viên sale

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: chủ dự án, chọn làm trước trong các mục bó buộc ở cuối [CR-083](2026-12-29-kenh-ban-chi-phi-phat-sinh.md) (mục 7 và phần hoa hồng của mục 5)
- Spec đã chốt: Rồi, theo đề xuất, 29/12/2026
- Trạng thái dev: Đã merge vào dev — commit 56b8491, ngày 29/12/2026

## Yêu cầu (nguyên văn)

> okie làm luôn hai mục đó đi nhé

## Đã đổi

**Lập lại phiếu này.** Phiếu chuyển hàng đã hủy có nút Lập lại phiếu này. Bấm thì mở phiếu mới có sẵn chi nhánh, hàng, ghi chú; xem lại rồi gửi như phiếu thường.

- Chưa gửi thì kho chưa đổi. Phiếu cũ vẫn là Đã hủy.
- Mã, màu, size không còn thì bỏ ra và báo tên dòng.
- Phí chuyển hàng để trống, vì khoản phí cũ đã bỏ theo phiếu.
- Ai lập được phiếu loại đó thì thấy nút: phiếu chuyển đi là cửa hàng chính, phiếu trả về là phía chi nhánh.
- Bấm Khôi phục ở phiếu chuyển đã hủy thì mở đúng phiếu có nút này, thay vì chỉ báo không khôi phục được.

**% hoa hồng đặt sẵn.** Danh bạ Nhân viên sale có ô Hoa hồng đặt sẵn (% tiền hàng). Chọn người đó trên phiếu bán thì app tự điền tiền hoa hồng, ở cả cửa hàng chính và chi nhánh.

- Gõ số khác thì giữ số gõ tay; bấm Lấy theo % để tính lại.
- Người chưa đặt % thì điền tay như trước.

## Tự quyết, cần báo khách

- % tính trên tiền khách phải trả: đã trừ hàng tặng và giảm giá cả đơn, không tính phí vận chuyển.
- Phiếu chỉ lưu số tiền. Sửa đơn cũ, hoặc đổi % của nhân viên, thì hoa hồng đã ghi giữ nguyên; muốn tính lại thì mở khung, bấm Lấy theo %.

## Tệp

`local/kamy-chuyen.js` (`lai`, `noRestore`), `local/kenhban.mjs` (`hhTinh`, `hhBad`), `local/phidon.mjs`, `local/kamy-kenhban.js` (`theoPt`), `local/kamy-vanchuyen.js`. Ca kiểm LL-01 đến LL-03, HHS-01 đến HHS-04, `test/kenhban.test.mjs`.
