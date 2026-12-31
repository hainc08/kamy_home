# CR-091: Bật tắt tiêu hao vải/NVL âm, tạo mã từ file Excel mẫu

- Ngày yêu cầu: 30/12/2026 (khách đánh số 68)
- Người yêu cầu: khách hàng
- Spec đã chốt: `docs/spec/03` (BR-SX-15, BR-SX-16)
- Trạng thái dev: Đã merge vào dev — commit 9f1b237, ngày 30/12/2026
- Liên quan: CR-051 (tồn đầu kỳ từ Excel), CR-056 (định mức lúc cắt), CR-011 (người cắt tự báo cắt)

## Yêu cầu (nguyên văn)

> Ở cài đặt thêm nút cho cắt hàng âm số nvl tiêu hao, và vải tiêu hao có thể bật tắt, dành cho các shop muốn vận hành mà không cần kiểm soát báo cáo đúng , đặt tên thư mục là (tiêu hao vải/nvl ) tích bật và tắt, bật thì đc phép tiêu hao nvl và vải âm cũng xác nhận được phiếu, tắt thì không được phép xác nhận phiếu cắt  như bình thường.
>
> Thêm mục tải file mẫu / tạo file mẫu , ở giao diện chính của kho, giao diện vải, giao diện nguyên vật liệu , giao diện nhập tồn đầu kì của vải, và nguyên vật liệu, mục đích tạo nhanh số lượng mã file trên file có sẵn

Khách đã đồng ý phương án đề xuất ngày 30/12/2026.

## Đã đổi

- Cài đặt có mục "Tiêu hao vải/NVL", mặc định tắt, chỉ Admin và Chủ shop đổi.
  - Tắt: như trước, thiếu vải thì không xác nhận được phiếu cắt.
  - Bật: app báo cắt âm bao nhiêu mét, bấm "Vẫn lưu" là được. Tồn vải ghi số âm. Người cắt tự báo cắt cũng theo công tắc này.
  - Tiền phần vải âm tính theo giá vải hiện tại, vào đủ giá vốn mã hàng. Xóa phiếu cắt thì trả lại đủ số.
  - Màn mã vải ghi rõ "Đã cắt âm N m", vì tồn nhỏ hơn tổng số mét các cây đang còn.
- Màn Kho, Vải, Nguyên vật liệu có nút "Tạo từ Excel": tải file mẫu, điền, chọn lại file, xem trước rồi lưu.
- Màn Nhập tồn đầu kỳ, tab NVL và tab Vải, có hai nút "Nhập tồn từ Excel", "Tải file mẫu" như tab hàng thành phẩm. File mẫu điền sẵn các mã đang có.

## Tự quyết

- NVL thiếu vẫn chỉ nhắc, không chặn, dù bật hay tắt. Trước giờ app chạy như vậy.
- Bật thì vẫn phải điền định mức vải, nếu không sẽ không tính được giá vốn.
- Số lượng trong file tạo mã là tồn đầu kỳ: không tạo phiếu mua, không ghi nợ, không trừ quỹ. Để trống thì chỉ tạo mã.
- Mã đã có thì báo trùng, không ghi đè. Một mã có dòng sai thì cả mã đó không nhập, các mã khác vẫn nhập.
- Nút "Tạo từ Excel" cần quyền nhập tồn đầu kỳ và quyền tạo mã. Nhân viên chi nhánh không có nút này.
- Mỗi lần nhập tối đa 2.000 mã.

## Kiểm

`test/tonexcel.test.mjs`, `test/catvai.test.mjs`, ca giao diện CAM-01 đến CAM-03, TEX-01 đến TEX-03.
