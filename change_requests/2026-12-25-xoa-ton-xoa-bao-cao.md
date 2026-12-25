# CR-050: Xóa tồn kho theo từng nơi, xóa dữ liệu báo cáo

- Ngày yêu cầu: 25/12/2026 (khách đánh số 42)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi, 25/12/2026 (khách để bên làm tự quyết)
- Trạng thái dev: Đã merge vào dev — commit 3a1b793, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 42 -  thêm tính năng ở phần cài đặt, sát chỗ mục xoá tất cả, thêm tính năng, xoá tồn kho, khi click vào sẽ có các lựa chọn xoá tồn kho ở đâu, xoá tất cả số lượng tồn kho, ví dụ tồn kho nvc, tồn kho vải, tồn kho hàng chính phẩm, tồn kho cắt, may, in thêu, giặt , hoàn thiện, hoặc nút xoá tồn kho tất cả, chỉ xoá sl tồn, các tình năng dư liệu , mầu sắc,,,, giữa nguyên / Thêm cả mục xoá dữ liệu báo cáo để về 0 đã xoá bao cao là mặc định xoá tất các các dữ liệu công nợ, phục vụ cho việc tét tính năng va xoá dẽ dàng

## Câu hỏi đã gửi khách

1. Xóa tồn có ghi thành khoản lỗ không? Đề xuất: không, vì chỉ để thử tính năng.
2. "Hàng chính phẩm" có gồm hàng ở chi nhánh không? Đề xuất: tách thành hai lựa chọn.
3. Xóa dữ liệu báo cáo thì số tồn có giữ không? Đề xuất: giữ, coi là tồn đầu kỳ mới.

Khách trả lời 25/12/2026: "Cho bạn tự quyết định cái này nhắm mục đích tét ứng dụng trước kho dùng thôi sau này sẽ không dùng đến nữa và ẩn đi". Làm theo cả ba đề xuất.

## Đã đổi

- Hai nút Xóa tồn kho, Xóa dữ liệu báo cáo ngay dưới Xóa toàn bộ dữ liệu ở Cài đặt. Chỉ Admin, cần mật khẩu bảo mật, app tự sao lưu trước (loại "Trước khi xóa để thử").
- **Xóa tồn kho**: chọn NVL, vải, hàng cửa hàng chính, hàng chi nhánh, từng công đoạn (cắt gồm kho cắt nháp, may, in thêu, giặt, hoàn thiện…), hàng hỏng, hoặc tất cả. Mã, màu, size, giá, định mức, phiếu cũ, doanh thu, công nợ, quỹ giữ nguyên. Số tồn về 0 bằng phiếu có dấu `xt`, giá trị 0 đ, không vào lãi lỗ.
- **Xóa dữ liệu báo cáo**: xóa mọi phiếu, thu chi, vốn, công nợ (cả nợ đầu kỳ), đơn đang chờ. Số tồn giữ nguyên với giá vốn đang mang, thành tồn đầu kỳ mới.
- Luật ở `local/xoathu.mjs`, màn hình `local/kamy-xoathu.js`, API `POST /api/xoathu`, nhóm HTML_FIXES `xoa_thu`.

## Tự quyết

- **Tự ẩn khi chạy thật**: bản production không có hai nút, API trả 404. Trang dev có vì đặt `KAMY_NOINDEX=1`. Muốn tắt hẳn: `KAMY_XOA_THU=0`.
- Còn phiếu đang chuyển hoặc đang giao khách thì chưa cho xóa hàng chính phẩm và báo cáo, phải xác nhận hoặc hủy trước.
- Xóa báo cáo thì tồn âm và hàng hỏng về 0 vì không có phiếu nào để dựa vào.

## Đã kiểm

- `test/xoathu.test.mjs` (6 ca), giao diện XT-01, XT-02.
