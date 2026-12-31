# CR-087: Chốt lương theo tháng, ngày công mặc định 30, tự chuyển dư thiếu

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: khách, trả lời hai câu hỏi còn treo của CR-077, CR-079
- Spec đã chốt: Rồi (29/12/2026)
- Trạng thái dev: Đã merge vào dev — commit d9a644c, ngày 30/12/2026

## Yêu cầu (nguyên văn)

> -ngày công mặc định là 30 ngày có gì tuỳ chỉnh,
> -Lương của tháng nào khi nào thanh toán đây đủ danh sách có ở bảng lương tháng đó mới chính thức chốt báo cáo cho tháng đo, ở phần báo cáo theo tháng, sẽ hiện dòng chữ đỏ  nhỏ viết lương tháng... chưa thanh toán gọn! Để nhắc chủ shop điền, khi đã chốt lương, nhân viên nào âm hay dư lương sẽ lưu sang các tháng kế tiếp hợp lý không được sai số nào

## Đã đổi

**Ngày công mặc định 30.** Vẫn sửa được ở nút Đổi ngày công.

- Shop đang để nguyên 26 thì khi server khởi động tự đổi sang 30, tính từ sau tháng gần nhất đã trả lương. Tháng đã trả giữ 26 để không bị lệch. Chưa trả ai thì mọi tháng là 30.
- Shop đã tự đặt số khác thì giữ nguyên.

**Dòng nhắc ở báo cáo.** Tháng nào còn người trong bảng lương chưa được trả thì báo cáo hiện chữ đỏ "Lương tháng 11/2026 chưa thanh toán gọn!", kèm số người và nút Mở bảng lương. Trả đủ mọi người thì dòng này tự mất.

- Có ở Báo cáo, Tổng quan kinh doanh (cả bảng 12 tháng), Kết sổ, báo cáo từng chi nhánh, và báo cáo của Bán vải.
- Báo cáo và Tổng quan có thêm lựa chọn Tháng này, Tháng trước.
- Chỉ người xem được vốn, chi phí mới thấy.

**Dư, thiếu tự chuyển.** Tháng đã trả lương rồi mới sửa chấm công thì phần dư tự trừ, phần thiếu tự cộng vào lần trả lương sau. Bỏ nút Trừ lần sau; nút Trả thêm vẫn còn cho trường hợp muốn đưa ngay.

- Phần chuyển sang được tính vào chi phí của tháng sau, nên báo cáo của tháng đã chốt không đổi.
- Dư nhiều hơn một tháng lương thì trừ dần qua các tháng.
- Cho nghỉ làm thì phần thiếu của tháng cũ cũng được trả hết trong lần đó.

## Tự quyết, cần báo khách

- Lương chưa trả vẫn không tính vào chi phí. Lãi của tháng chưa chốt vì vậy cao hơn thật, dòng đỏ ghi rõ là số tạm tính.
- Tháng đang chạy cũng hiện dòng nhắc, vì lương tháng đó chưa trả.
- Bấm Trả thêm ở tháng cũ thì tiền đó vào chi phí của tháng cũ, tức là báo cáo tháng cũ đổi. Không muốn đổi thì để máy tự cộng sang tháng sau.

## Số liệu thay đổi

- Tháng chưa trả lương có ngày nghỉ: tiền trừ một ngày nghỉ tính theo 30 thay vì 26, nên trừ ít hơn.
- Khoản lương đã trả không đổi.

## Tệp

`local/luong.mjs` (`lgMang`, `lgOffL`, `lgChua`, `lgWd30`), `local/kamy-luong.js` (`nhac`, `baoCao`), nhóm `nhac_luong` trong `local/server.mjs`, `vai/web/js/46-sua-so-luong-ton.js`. Ca kiểm LGN-01 đến LGN-04, LGC-04, `test/luong.test.mjs` (có ca bấm ngẫu nhiên 150 lượt, tổng tiền đã đưa luôn bằng tổng lương).
