# CR-092: Hàng cắt tồn đầu kỳ hiện ở Trang chủ, giao đi thì hết ở khu vực cắt

- Ngày yêu cầu: 30/12/2026 (khách đánh số 71)
- Người yêu cầu: khách hàng
- Spec đã chốt: `docs/spec/03` (BR-SX-17)
- Trạng thái dev: Đã merge vào dev — commit 7b32ca0, ngày 31/12/2026
- Liên quan: CR-006 B (tồn đầu kỳ ở xưởng), CR-067 (Trang chủ), CR-068 (chọn lô)

## Yêu cầu (nguyên văn)

> Mục cắt hàng ( các loại hàng đã cắt không thấy xuất hiện ở màn hình trang chủ, mới hiện phiếu cắt hàng) kt bổ sung, hàng tồn đầu kì cắt đã giao đi rồi, không biến mất khỏi khu vưc , kiểm tra các lỗi tương tự thế này báo cáo và chỉnh sửa

## Nguyên nhân

Màn Nhập tồn đầu kỳ ghi hàng cắt vào một tổ cắt. Trang chủ và phiếu "Hàng cắt giao đi" chỉ đọc, chỉ trừ ở kho cắt nháp. Vì vậy hàng không hiện ở dòng Cắt hàng; giao đi thì tổ cắt vẫn giữ đủ số, còn phiếu giao tự ghi thêm "thừa hàng" đúng bằng số đã giao.

## Đã đổi

- Nhập tồn đầu kỳ ở khâu Cắt chỉ còn một nơi: "Hàng cắt chờ giao".
- Dữ liệu đã nhập sai tự chuyển về đúng chỗ khi server khởi động, bỏ phần "thừa hàng" ghi nhầm. Số cũ vẫn giữ trong phiếu để tra lại.
- Trang chủ, dòng Cắt hàng: số cái cắt xong chờ giao đứng trước số phiếu chờ cắt; số đỏ tính cả hai. Bấm vào hiện từng mã, màu.
- Quay về Trang chủ là số được tính lại ngay; trước đây có thể hiện số cũ khoảng 2 giây.
- Màn Hàng cắt giao đi và bảng đối chiếu tính hàng cắt đầu kỳ là đã cắt.

## Đã rà lỗi tương tự

Nhập tồn đầu kỳ rồi giao đi ở In thêu, Nhà may, Giặt: nơi cũ về 0, nơi mới đủ số, không lỗi.

## Tự quyết

- Phiếu giao có số thừa lớn hơn số đầu kỳ thì chỉ bỏ phần do lỗi, phần thừa còn lại giữ nguyên.
- Phiếu giao trước ngày nhập tồn đầu kỳ không bị đổi.

## Kiểm

`test/openstock.test.mjs`, ca giao diện HC-01 đến HC-03.
