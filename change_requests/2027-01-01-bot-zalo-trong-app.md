# CR-120: Bot Zalo chạy ngay trong app

- Ngày yêu cầu: 01/01/2027
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (01/01/2027, `docs/spec/06-he-thong.md` mục 6.14, BR-BCF-18 đến BR-BCF-25)
- Trạng thái dev: Đã merge vào dev — commit f0b1b6d, ngày 01/01/2027

## Yêu cầu (nguyên văn)

> deploy lên hostinger thế nào nhỉ

> plan cho tôi đưa bot vào trong ap nhé

> okie tiến hành đi

Lý do: bot Python chạy trên một máy riêng, máy khởi động lại là bot im mà không ai biết (sáng 01/01/2027). Gói Hostinger đang dùng chạy được Node.js nên bot được viết lại bằng Node, chạy cùng app.

## Đã đổi

- Zalo gửi tin thẳng tới app. Khách nhắn lúc app đang khởi động lại: tin đã nhận thì được trả lời tiếp; tin đang trả lời dở thì báo nhân viên.
- Cài đặt → Bot Zalo có nút **Nối Zalo**, **Ngắt Zalo** (chỉ Admin) và dòng trạng thái: Đang chạy trong app, Chưa nối Zalo, Bot đang nối với trang khác.
- Thẻ Câu hỏi có **Khách để lại số**: tên, số bấm gọi được, nhu cầu, giờ; xuất Excel; xóa từng khách. Admin, Chủ shop xem.
- Chủ shop lưu cài đặt là bot dùng ngay ở câu kế tiếp, không còn chờ tải.
- Cách trả lời khách giữ nguyên như bản Python commit `2613661`.

## Đã kiểm

- `npm test`, pytest bản Python 190/190, ca giao diện `BZ-` 18/18 trên cả giao diện cũ và mới.
- Hỏi AI thật (Gemini), dữ liệu bịa, 12 kịch bản × 2 lượt: 22/24 đạt. Hai lượt hỏng:
  - Xin bớt giá: bot gửi nguyên chữ "giá ... là [giá] ạ". Đã chặn bằng code, hỏi lại 3/3 đạt. Bản Python vẫn có lỗi này.
  - "Ship sang Lào không?": một lượt bot nói luôn "chưa có dịch vụ", không báo nhân viên. Đã thêm quy tắc ở CR-121, hỏi lại 4/4 đạt. Bản Python vẫn có lỗi này.
- Một người soát độc lập xem cả nhánh, tìm ra 6 lỗi quan trọng; đã sửa cả sáu, mỗi lỗi có test.
- Chưa thử: nhận tin từ Zalo thật (cần app có địa chỉ https, làm sau khi lên dev).

## Còn lại / ghi chú

- App nay giữ tin nhắn gần nhất của từng khách (20 tin, bỏ sau 30 ngày không nhắn) và tên, số điện thoại khách để lại. Khác với CR-094 lúc đầu: khi đó các thông tin này chỉ nằm ở máy chạy bot. Hai phần này không gửi cho máy của nhân viên, không nằm trong file sao lưu, không hiện ở Lịch sử chỉnh sửa.
- Một bot Zalo chỉ nối được một trang. Trang dev và bản thật dùng chung token thì nối bên này là bên kia ngừng nhận tin; màn hình có hỏi trước.
- Zalo không nói rõ có gửi lại tin khi app không trả lời hay không, nên tin tới đúng vài giây app đang khởi động lại có thể mất. Phải thử trên Zalo thật sau khi lên dev.
- Tin tới nhân viên vẫn gửi vào một `STAFF_CHAT_ID` khai trên máy chủ.
- Bản Python (`zalo_bot/`) vẫn còn để quay lại khi cần; bỏ khi bản trong app chạy ổn và chủ dự án đồng ý.
