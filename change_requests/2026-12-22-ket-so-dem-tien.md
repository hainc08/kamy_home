# CR-034: Kết sổ cuối ngày có ô tiền mặt đếm thực tế

- Ngày yêu cầu: 22/12/2026 (câu 5 trong bảng câu hỏi 22/12)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/05`)
- Trạng thái dev: Đã merge vào dev — commit 257da87, ngày 22/12/2026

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

## Đã đổi

- `local/kamy-ketso.js` (mới), nhóm `ket_so_dem`: xem một ngày (Hôm nay, Hôm qua, hoặc chọn một ngày) có ô "Tiền mặt đếm được", tiền mặt trên sổ cuối ngày (đã gồm tự bù CR-036), Thừa/Thiếu; "Chốt sổ ngày" lưu `ksclose/<YYYY-MM-DD>`; nút "Các ngày đã chốt". Chọn nhiều ngày thì chỉ có danh sách.
- Mỗi ngày một bản chốt; chốt lại hoặc xóa cần mật mã và lý do. Ghi cần quyền `k_pay` (`rightcheck.mjs`); nhân viên không có `k_view` không nhận dữ liệu này. Sao lưu toàn bộ có `ksclose`.
- Test: `test/ui/x-ketso.mjs` KD-01..04, `test/rightcheck.test.mjs`, `test/rights-api.test.mjs`.
- Sửa lỗi nhỏ (22/12): bản PDF Kết sổ có phần đếm tiền mặt (tiền trên sổ, tiền đếm, chênh lệch, ghi chú) khi xem một ngày; số trên sổ tính lại lúc bấm chốt; lịch sử chỉnh sửa của bản chốt chỉ người có quyền xem tiền thấy. Test KD-05.
