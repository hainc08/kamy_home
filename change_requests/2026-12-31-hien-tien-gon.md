# CR-100: Công tắc bớt 3 số cuối của tiền

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (mục 78)
- Trạng thái dev: Đã merge vào dev — commit 7a69179, ngày 31/12/2026

## Yêu cầu (nguyên văn)

"Ở mục cài đặt thêm nút (chỉnh hiển thị số tiền). Bấm vào sẽ chọn tự động bớt 3 số cuối các các mệnh giá vnd đi, giá vốn, giá bán, đơn bán, báo cáo, nhập vải, nvl giá trị theo vnd sẽ bớt 3 số cuối đi để nhìn cho dẽ nhìn nếu muốn để bình thường thì thao tác lại sẽ hiện lên. Áp dụng cho cả chi nhánh luôn"

## Đã đổi

- Cài đặt có mục "Chỉnh hiển thị số tiền", nút "Bớt 3 số cuối". Bật rồi bấm Lưu thì mọi máy đổi ngay, kể cả chi nhánh: 1.250.000 đ hiện là 1.250k. Bấm lại thì hiện đủ như cũ. Chỉ Admin, Chủ shop đổi được.
- Chỉ đổi chữ đang hiện. Số liệu, phiếu, công nợ, nhật ký không đổi.
- Mã: `local/kamy-sotien.js` (`window.kpSt`), nhóm `tien_gon` trong `HTML_FIXES`, trường `settings/app.money3`.

## Tự quyết

- Thêm chữ "k" sau số để không nhầm 1.250k với 1.250 đ.
- Số lẻ dưới 1 triệu giữ một số lẻ: 45.678 đ hiện 45,7k. Từ 1 triệu trở lên làm tròn đến nghìn. Trên máy tính rê chuột vào số sẽ thấy số đầy đủ.
- Vẫn ghi số đầy đủ ở: ô nhập (để không gõ nhầm), hộp hỏi xác nhận, thông báo, tin bàn giao, lịch sử chỉnh sửa, tem, bản in, PDF, Excel.

## Đã kiểm

- ST-01 đến ST-04: quét 21 màn ở giao diện cũ và mới khi tắt, bật, tắt lại; Excel, PDF, tem ghi số đầy đủ; phiếu bán ghi xuống giống lúc tắt; máy chi nhánh đổi theo.

## Còn lại / ghi chú

- Phần Bán vải (`/vai/`) là app riêng, chưa có công tắc này.
