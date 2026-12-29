# CR-085: Vẫn chuyển khi kho tổng thiếu, bớt phần lẻ cho khách lẻ, hàng tặng trên phiếu bán

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: chủ dự án, chọn 3 trong các mục bó buộc đã rà ở cuối [CR-083](2026-12-29-kenh-ban-chi-phi-phat-sinh.md) (mục 1, 3, 4)
- Spec đã chốt: Rồi, theo đề xuất, 29/12/2026
- Trạng thái dev: Đã merge vào dev — commit 31effc4, ngày 29/12/2026

## Yêu cầu (nguyên văn)

> okie làm trước ba mục đề xuất đó đi nhé

Khách trước đó: "Kt xem còn mục nào bị bó buộc và không cơ động báo cáo lại".

## Đã đổi

| Việc | Trước | Nay |
| --- | --- | --- |
| Chuyển hàng sang chi nhánh khi kho tổng thiếu | Không ai lập được phiếu | Admin, Chủ shop thấy cảnh báo từng mã còn bao nhiêu, bấm **Vẫn chuyển** thì kho tổng âm, hiện màu đỏ. Nhân viên vẫn bị chặn, câu báo có thêm "hoặc nhờ Chủ shop chuyển" |
| Khách lẻ trả thiếu phần lẻ | Không lưu được | Điền số khách trả, bấm **Bớt … đ cho khách, ghi vào Giảm giá**: phần thiếu cộng vào Giảm giá cả đơn, phiếu đủ tiền và lưu được |
| Hàng tặng kèm | Phải tách phiếu Xuất khác | Ô **Tặng** ở từng dòng phiếu bán: số cái tặng trong số lượng của dòng. Cái tặng vẫn trừ kho, không tính tiền, phiếu in ghi "(tặng n)" và dòng Hàng tặng |

- Có ở cả cửa hàng chính và chi nhánh. Ở chi nhánh nhập theo bảng màu × size nên hàng tặng điền qua nút Hàng tặng.
- Tặng một phần (mua 3 tặng 1) vẫn là một dòng. Tặng hết phiếu thì khách không phải trả.
- Khách trả hàng: phiếu trả cũng có ô Tặng. Trả lại cái được tặng thì điền vào đó, hàng về kho và không hoàn tiền. App nhắc khi lần bán gần nhất của khách có tặng mã đó.

## Tự quyết, không hỏi khách

- Bớt phần lẻ và tặng hàng dùng chung quyền Sửa giá bán với Giảm giá, vì cùng là giảm tiền thu. Ai không có quyền thì không thấy ô, nút; server cũng chặn.
- Giá vốn của cái tặng nằm trong giá vốn của đơn, nên lãi của đơn giảm đúng phần đó. Không ghi thêm khoản chi.
- Lần bán sau, giá tự điền của khách vẫn là giá gốc.
- Phiếu có hàng tặng không sửa thẳng trên bảng công nợ, bấm vào dòng để mở phiếu (như đơn có giảm giá).
- Chi nhánh báo nhận nhiều hơn số gửi, hoặc chi nhánh trả hàng về quá tồn của mình: vẫn chặn như cũ.

## Tệp

`local/transfer.mjs` (`force`), `local/kenhban.mjs` (`tangOf`, `tienTang`), `local/kamy-kenhban.js`, `local/slipcheck.mjs`, `local/giaban.mjs`, nhóm `noi_ban_hang` trong `HTML_FIXES`. Ca kiểm CTB-01 đến CTB-07, CNH-03, `test/transfer.test.mjs`, `test/kenhban.test.mjs`, `test/slipcheck.test.mjs`.
