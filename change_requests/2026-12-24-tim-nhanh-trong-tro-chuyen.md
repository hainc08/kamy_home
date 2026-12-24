# CR-044: Gõ ở khung trò chuyện là hiện nút mở thẳng màn

- Ngày yêu cầu: 24/12/2026 (khách đánh số 34)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (24/12/2026, theo 3 ảnh mẫu; docs/spec/06 mục 6.8, BR-AI-05 đến BR-AI-08)
- Trạng thái dev: Đã merge vào dev — commit 45b3254, ngày 24/12/2026

## Yêu cầu (nguyên văn)

> 34. Ở phần noi chuyện với AI , lập trình sẵn cho giao diện đó 1 tính năng , vị dụ tôi chát xem công nợ nhà may nào đó tôi tạo ra và đã có phát sinh rồi, thì sẽ hiện mục cần click vào là ra giao diện đó để xem và thao tác không phải tìm và bấm nữa, kiểu như thế áp dụng cho tất cả các tính năng , tên sản phẩm, đủ thứ đã được tạo ra từ shop chính hoặc chi nhanh, chi cần chát hoặc nói là có mục chỉ dẫn bấm vào là sang giao diện, kể cả nói nhân viên a b c cũng phải có mục click vào để ra giao diện, từ công nợ, khách, ncc, nvl , vải, khi vực sản xuất , sale v.v.vv .... tất cả các dữ liệu đã sinh ra chỉ cần chát lệnh tương ứng, khớp là hiện ra mục clik vào la đến gio diện
>
> ở phần giao diện của tất cả các nhân viên được giao quyền, đều có nói chuyện với Ai , nhưng chỉ hỏi và sẽ được hướng dẫn đến thư mục mình cần ở quyền hạn được phân quyên cụ thể

Bổ sung cùng ngày:

> mong muốn của khách như dưới đây ( ko liên quan tới AI )
>
> Ở thanh mục trò chuyện với nhân viên yêu cầu chỉ cần chát khớp với các tính năng của gian hàng đều phải hiện lên đường mở màn giống như phím tắt đi đến cho nhanh giống ví dụ ảnh

Ảnh mẫu: tab "Hỏi AI", gõ "Lương" ra "Lương nhân viên · Mở màn", gõ "Nvl" ra "Nguyên vật liệu · Mở màn", gõ "Vải" ra hai mã vải và "Vải · Mở màn".

## Đã đổi

- Hỏi AI: nút hiện ngay dưới ô gõ như ảnh. Bấm gửi thì nút nằm lại trong khung trò chuyện. Chạy được cả khi AI tắt.
- Bàn giao của cửa hàng chính và của chi nhánh: nút hiện khi đang gõ và nằm dưới tin đã gửi.
- Theo quyền từng người, tài khoản chi nhánh chỉ thấy dữ liệu chi nhánh mình.
- Sửa kèm: câu người dùng gửi trong Hỏi AI bị chữ trắng trên nền trắng (lỗi có sẵn trong app).
- File: `local/timnhanh.mjs`, `local/kamy-timnhanh.js`, HTML_FIXES `tim_nhanh`, `local/kamy-chinhanh.js`.

## Đã kiểm

- `test/timnhanh.test.mjs`, ca giao diện `TN-01` đến `TN-09`. Lượt đầy đủ: server 538/538; giao diện 519/522 đạt, 0 lỗi, 3 ca BCUC chưa kết luận vì máy không có dữ liệu demo.

## Tự quyết, khách xem lại khi thử

- Tab vẫn tên "Hỏi AI" như ảnh; chữ mờ trong ô đổi thành "Gõ tên, mã, việc cần làm…".
- Làm cả ở Bàn giao vì khách ghi "trò chuyện với nhân viên", dù ảnh mẫu là tab Hỏi AI.
- Trang việc của Nhân viên cắt, Nhân viên giao không có khung trò chuyện nên chưa gồm.
