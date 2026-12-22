# CR-034: Kết sổ cuối ngày có ô tiền mặt đếm thực tế

- Ngày yêu cầu: 22/12/2026 (câu 5 trong bảng câu hỏi 22/12)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/05`)
- Trạng thái dev: Chưa merge vào dev

## Yêu cầu

Khách trả lời "Có" cho câu: Kết sổ cuối ngày có cần ô nhập số tiền mặt đếm thực tế không.

## Hiện tại

Kết sổ chỉ xem và in PDF.

## Sau khi đổi

1. Màn Kết sổ có ô "Tiền mặt đếm được". App hiện tiền mặt trên sổ, số chênh: thừa hoặc thiếu bao nhiêu.
2. Nút "Chốt sổ ngày": lưu bản chốt (ngày, tiền trên sổ, tiền đếm, chênh lệch, ghi chú, người chốt). Danh sách các ngày đã chốt xem lại được.
3. Chênh lệch chỉ ghi lại để đối chiếu, không tự sửa Tồn quỹ. Muốn sửa thì ghi khoản thu, chi cho đúng.
4. Sửa, xóa bản chốt cần mật mã và lý do.

## Ảnh hưởng số liệu

Không đổi công thức, chỉ thêm bản ghi đối chiếu.
