# CR-070: Sổ công nợ dạng bảng cho nhà gia công, khách, nhà cung cấp

- Ngày yêu cầu: 26/12/2026 (mục 52, 53)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (27/12/2026, chủ dự án cho bắt đầu đợt 4)
- Trạng thái dev: Đã merge vào dev — commit 1c73400, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> khi bấm vào xem có cảnh báo  giao dịch cái đầu tiên xem được đó là các biến động gần đây nhất, đối với các nhà gia công sẽ có 2 mục để click vào 1 mục là các mã hàng cầm chưa trả luôn thể hiện ở gia diện chính khi xem, mục còn lại là tổng thể

> Ngày nhận-mã hàng -số lượng nhận-ngày trả- số lượng trả đơn giá theo mầu nếu có- tổng tiền. Sắp xếp các mã đã trả ở trên chưa trả ở dươi giống như dạng excel để dẽ nhìn hơn. Giao diện của các khách hàng và nhà cung cấp còn lại cũng sắp xếp theo dạng excel cho dễ nhìn. Khách va nhà cc của cửa chi nhánh cũng làm  bảng excel nhé

## Đã đổi (chỉ giao diện mới)

- **Biến động gần nhất**: ba giao dịch mới nhất ngay dưới tên, giao dịch trong 24 giờ có chữ Mới.
- **Nhà gia công**, hai mục:
  - Đang cầm (mở sẵn): ngày nhận, mã và màu, số nhận, đã trả, còn cầm, đã giữ bao nhiêu ngày.
  - Tổng thể công nợ: ngày nhận, mã, số nhận, ngày trả, số trả, đơn giá, tổng tiền. Đã trả ở trên, chưa trả ở dưới, dòng tổng ở cuối. Màu khác giá thì tách dòng. Mỗi dòng ghi đã trả đủ hay còn nợ bao nhiêu. Dưới là các lần trả tiền, hàng thừa thiếu hỏng, khoản đền.
- **Khách, nhà cung cấp hàng, nhà cung cấp vải và NVL, khách của chi nhánh**: ngày, giao dịch, mã, số lượng, đơn giá, thành tiền, đã trả, còn nợ sau từng giao dịch. Mới nhất ở trên, nợ đầu kỳ ở cuối. Phiếu nhập cho chi nhánh ghi rõ tên chi nhánh.
- Bấm một dòng mở phiếu hoặc lần trả như trước. Nút Hủy phiếu, Xóa lần trả nằm trong phiếu đó.
- Phiếu trả lại hàng cho NCC vải, NVL trước đây trừ nợ nhưng không hiện trong lịch sử, nay có dòng riêng.

## Tự quyết

- Hàng trả trừ vào lần nhận trước (cùng cách chia lô ở CR-067). Tiền đã trả trừ vào phiếu làm trước, sau khi trừ nợ đầu kỳ.
- Tổng cuối bảng luôn bằng số nợ app đang tính, không có công thức nợ riêng.
- Màn Đối chiếu công nợ trong Tổng công nợ đã là bảng từ trước, giữ nguyên. Bản PDF của khách, NCC hàng giữ mẫu cũ.

## Đã kiểm

- `test/socai.test.mjs`; ca giao diện SO-01 đến SO-03, máy tính và điện thoại.
- `npm test` 668/668.
- Giao diện mới có mật mã, 679 ca: lượt đầu 676 đạt, 3 lỗi, sửa xong chạy lại đạt. DK-01: bảng thiếu chữ Tồn đầu kỳ. GDM-32: Danh bạ hiện số tiền ở Trang chủ, đã bỏ. LD-10: ca sửa giảm phiếu mua mà giữ số đã trả, nay phải sửa cả ô Đã trả.
- Giao diện cũ, 74 ca nhóm công nợ, NVL, cước, kết sổ, mật mã, đầu kỳ, quỹ: đạt.
