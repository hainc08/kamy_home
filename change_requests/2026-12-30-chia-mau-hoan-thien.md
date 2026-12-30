# CR-090: Chia thêm màu khi giao hàng sang hoàn thiện

- Ngày yêu cầu: 30/12/2026 (khách đánh số 70)
- Người yêu cầu: khách hàng
- Spec đã chốt: `docs/spec/03` (BR-SX-14)
- Trạng thái dev: Đã merge vào dev — commit 7096852, ngày 30/12/2026
- Liên quan: CR-018 (đối chiếu), CR-068 (NVL theo khâu), CR-070 (sổ công nợ)

## Yêu cầu (nguyên văn)

> 70
> Ở mục chuyên giao từ hàng giặt sang bên hoàn thiện hay bất cứ bên gia công nào sang bên hoàn thiện, giao diện chuyển giao được phép chọn thêm mầu khác để phân bổ lô hàng đo đi, vi dụ có 300 cái mầu đậm chuyển về hoàn thiện
> Ở ô mầu đậm  hiện sô lượng để viết số lượng hàng trả, thêm 1 mục có tên thêm các mầu khác vào, bầm vào chọn các mầu muốn được phân bổ thêm,  rôi chọn như bình thường là được, áp dụng cho các mã hàng dùng vải mang đi giặt , tạo ra đc nhiều mầu khác nhau, cơ động hơn . Trường này chỉ áp dụng cho các trường hợp như thế nên thư mục mầu ko liên quan sẽ ẩn đi khi click vào mới hiện lên theo ta muốn

## Đã đổi

- Phiếu giao từ xưởng sang nơi hoàn thiện: dưới mỗi màu có nút "+ Thêm màu khác". Bấm mới hiện các màu còn lại của mã. Chọn màu nào thì có thêm dòng nhập số cho màu đó, ghi rõ "từ Đậm".
- Có dòng "Còn N cái chưa chia", "Đã chia hết" hoặc "Vượt N cái" theo số đang gõ.
- Nơi giao bị trừ hết vào màu gốc. Nơi hoàn thiện cầm từng màu mới và nhập kho theo màu mới.
- Tiền công, giá vốn, NVL đã dùng của số hàng chia ra đi theo màu gốc.
- Hộp xác nhận và phiếu in ghi "Nhạt (từ Đậm)".

## Tự quyết

- Chỉ chọn được màu đã có trong mã. Màu mới hẳn thì vào Sửa mã thêm màu trước.
- Giá công của màu mới lấy theo giá công màu gốc, sửa được ở hộp xác nhận.
- Hao hụt, lỗi, thừa hàng vẫn ghi ở dòng màu gốc.
- Hàng từ kho cắt nháp giao thẳng hoàn thiện không có nút này, vì lúc báo cắt đã ghi màu.

## Kiểm

`test/mauthem.test.mjs`, ca giao diện MT-01a, MT-01b, MT-02.
