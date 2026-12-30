# CR-088: Chủ shop hủy phiếu nhập hàng ở chi nhánh khi hàng đã bán bớt

- Ngày yêu cầu: 30/12/2026
- Người yêu cầu: chủ dự án, chọn làm trước trong các mục bó buộc ở cuối [CR-083](2026-12-29-kenh-ban-chi-phi-phat-sinh.md) (mục 6)
- Spec đã chốt: Rồi, theo đề xuất, 30/12/2026
- Trạng thái dev: Đã merge vào dev — commit 116a893, ngày 30/12/2026

## Yêu cầu (nguyên văn)

> okie làm trước phần trả trước và hủy phiếu nhập đi nhé

Trong lúc làm, có trả lời thêm về các mục bó buộc:

> 1 không , khi cần trả lớn hơn thì tự vào đơn vị vân chuyển hoặc sale để xử lý, có nhưng người sẽ ko trả và tạo công nợ có người trả tiền luôn, giữ nguyên vậy là ok rồi,  không cần thêm 1 lúc nhiều đơn vị vận chuyển, làm từng đơn 1 nếu nhiều đơn vị vận chuyển

Nên phần trả trước cho đơn vị vận chuyển, nhân viên sale không làm, giữ như cũ: không trả quá số đang nợ. Một đơn vẫn chọn một đơn vị vận chuyển.

## Đã đổi

- Admin, Chủ shop hủy phiếu nhập hàng nhà cung cấp của chi nhánh mà hàng đã bán hoặc xuất bớt: app nêu mã, màu, size, số còn và hỏi lại. Bấm Vẫn hủy thì phiếu hủy, tồn chi nhánh của mã đó âm.
- Tiền đã trả, nợ nhà cung cấp của phiếu bỏ đi như hủy thường. Hàng đã bán giữ giá vốn ghi lúc bán.
- Lịch sử phiếu ghi "tồn chi nhánh âm". Vẫn cần mật mã và lý do.
- Nhân viên chi nhánh vẫn bị chặn như trước. Sửa phiếu bớt số đã bán cũng vẫn bị chặn.

## Kiểm

`test/nhapcn.test.mjs`, ca giao diện CR-88.
