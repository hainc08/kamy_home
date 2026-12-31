# CR-095: Màn cài đặt bot Zalo chia thẻ

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (31/12/2026, `docs/spec/06-he-thong.md` BR-BCF-16)
- Trạng thái dev: Đã merge vào dev — commit 58bcc36, ngày 31/12/2026

## Yêu cầu (nguyên văn)

> màn dài quá tách theo nhóm cho dễ quản lý được ko

## Đã đổi

Cài đặt → Bot Zalo chia năm thẻ, mỗi lúc hiện một thẻ:

| Thẻ | Nội dung |
| --- | --- |
| Chung | Trạng thái bot, bật tắt, giờ hoạt động, bot im bao lâu, khi nào báo nhân viên, bản trước |
| Câu hỏi | Câu bot chưa trả lời được (số câu hiện trên thẻ), Hỏi đáp |
| Shop | Liên hệ; giao hàng, thanh toán, đổi trả |
| Hàng hóa | Bảng size, khuyến mãi, vải, thông tin khác, số đo theo size |
| Cách nói | Xưng hô, lời chào, câu gửi khi bận hoặc khi khách gửi ảnh; quy tắc cố định |

- Một nút Lưu cho cả năm thẻ. Chuyển thẻ không mất chữ, chân màn ghi "Có thay đổi chưa lưu".
- Lưu mà có ô sai thì tự mở thẻ chứa ô đó, đặt con trỏ vào ô.
- Máy tính: ô thông tin xếp hai cột.

## Đã kiểm

- `npm test` 777/777; `pytest` 188/188; ca giao diện `BZ-` 12/12 trên cả giao diện cũ và mới; đã xem ảnh từng thẻ ở 375 px và máy tính.
- Sau khi gộp với dev: `npm test` 800/800, `pytest` 188/188; toàn bộ ca giao diện: bản cũ 876/879 đạt, 3 ca BCUC chưa kết luận vì máy không có dữ liệu demo; chạy `--gd=moi` 872/876 đạt, cùng 3 ca đó, và TEX-01a trượt (trượt sẵn trên dev trước khi gộp, chạy không có cờ thì đạt).

## Còn lại / ghi chú

- Nội dung lưu, phần gửi cho bot không đổi; không phải cập nhật bot.
