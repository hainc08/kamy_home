# CR-056: Cắt lần sau tự có mã vải, định mức thợ cắt phải điền

- Ngày yêu cầu: 25/12/2026
- Người yêu cầu: khách (yêu cầu 46)
- Trạng thái dev: Đã merge vào dev — commit 8e95e05, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> 46. Ở giao diện cắt hàng khi mã hàng chính phẩm đã được tạo mã ngay từ đầu đã có dữ liệu cắt vải gì rồi thì khi cắt hàng ở lần tiếp theo đều auto tự động để mã vải đã tạo từ đầu, trường hợp đã đổi mã vải cắt từ lần gần nhất thì sẽ tự động lưu cái mới đó, chỉ định mức là phải để thợ cắt điền lại thôi, bắt buộc phải điền định mức mới được xác nhận phiếu xong

## Đã đổi

1. Thêm mã vào màn cắt, hoặc mở phiếu chưa ghi vải: từng màu tự có vải của **lần cắt gần nhất**; chưa cắt lần nào thì lấy vải khai lúc tạo mã. Đổi vải ở lần cắt nào thì lần sau theo vải mới.
2. Lúc báo đã cắt, ô định mức **luôn để trống**. Số lần trước, hoặc số dự tính trên phiếu, ghi nhỏ bên cạnh ("cũ 1,2") để tham khảo, không dùng để tính.
3. Chưa điền đủ định mức cho mọi vải đang dùng thì không xác nhận được. Trước đây mã có hai vải chỉ cần điền một là qua. Server cũng chặn, với cả người cắt và thủ kho.
4. Sửa định mức ở form mã hàng mà không đổi vải thì giữ vải của lần cắt gần nhất. Trước đây vải quay về vải khai ban đầu.
5. Shop sửa phiếu lúc người cắt đang điền: định mức đã gõ còn nguyên.

## Tự quyết

- Lúc **lập phiếu** (chưa cắt), định mức vẫn điền sẵn số dự tính để biết cần lấy bao nhiêu vải.
- Thủ kho báo cắt mà không chọn vải nào thì vẫn được hỏi "Vẫn tiếp tục?" như cũ.
- Phiếu cắt cũ và khôi phục phiếu cũ không bị chặn.

Cách trừ vải, giá vốn không đổi; định mức dùng để tính nay là số thợ cắt vừa gõ.

## Đã kiểm

- Giao diện DM-01 đến DM-05; NG-, VM- chạy lại đủ. `test/slipcheck.test.mjs`, `test/vaima.test.mjs` thêm ca.
