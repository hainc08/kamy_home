# CR-024: Kiểm thử tổng thể vòng đời doanh nghiệp

- Ngày yêu cầu: 21/12/2026 (khách ghi là mục 20)
- Người yêu cầu: khách hàng, qua chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 8bbef44, ngày 21/12/2026 (chưa đẩy lên trang dev, chờ duyệt)

## Yêu cầu (nguyên văn)

> Chạy lại tất cả mọi thứ, với đầy đủ mọi phát sinh của 1 doanh nghiệp phải trải qua, nêu ra các lỗi va các vấn đề cần điều chỉnh trước khi xử lý, nhưng lỗi sai nghiêm trọng tự động xử lý rồi báo cáo lại

## Đã kiểm

- Bốn kịch bản dài mới (TT-01 đến TT-04) đi qua giao diện thật, sau mỗi bước đối chiếu quỹ, tồn, nợ, giá vốn, lãi, vốn. Cách soi: Vốn thực tế trừ vốn ban đầu phải bằng lãi ròng.
- 15 loại phiếu tạo rồi hủy: số về như cũ. 14 loại khôi phục (trừ hoàn thiện, không có nút khôi phục): số về như lúc tạo.
- Chạy lại toàn bộ ca cũ, trừ ba ca bố cục BCUC-360, 390, 1440 cần dữ liệu demo.

## Đã sửa (lỗi nghiêm trọng)

| Lỗi | Hậu quả | Nay | Ca kiểm |
|---|---|---|---|
| Hai máy bán cùng mã cách nhau vài giây | Máy bán trước hiện tồn cũ cho tới lần mã đó thay đổi tiếp | Hiện đúng ngay | DT-06, DT-08, DT-09 |
| Hai máy cùng mở form sửa một mã hoặc một khách | Người lưu sau đè mất giá, số điện thoại máy kia vừa sửa | Ô không đổi thì giữ số mới của máy kia | DT-03, DT-07 |
| Khôi phục phiếu mua NVL đã xóa | Máy đó hiện nợ NCC gấp đôi tới khi tải lại (dữ liệu lưu vẫn đúng) | Đúng một lần | NVL-11 |
| Xóa phiếu gửi lại xưởng khi xưởng đã trả hàng về kho | Hàng tăng khống, xưởng giữ số âm | Không cho xóa, báo rõ lý do | CNH-14 |
| Xóa phiếu đó ở màn Sản xuất | Hàng mất ở cả chi nhánh lẫn xưởng | Chỉ xóa được ở phiếu chi nhánh | CNH-17 |
| Kết sổ ghi tiền đền của xưởng là tiền chi | Kết sổ lệch tiền thật trong két | Không ghi, khớp Tồn quỹ | KS-02 |

Không đổi công thức tồn kho, giá vốn, công nợ, tồn quỹ, lãi lỗ.

## Cần chọn trước khi làm

Ảnh hưởng tiền, lãi:

1. Hàng chi nhánh gửi lại xưởng, khi về kho có giá vốn 0 đ. Thử 4 cái giá 90.000: vốn hụt 360.000, sau này bán ra lãi cao hơn thật đúng số đó. Đề xuất: giữ giá vốn cũ, cộng thêm tiền công sửa.
2. Tiền bán thanh lý hàng hỏng không vào Tồn quỹ (LỆCH-03), và chỉ tính lãi ở Tổng quan, tab Báo cáo không tính. Đề xuất: vào quỹ và vào lãi ở cả hai nơi.
3. Chi nhánh trả hàng hỏng về kho tổng: vốn giảm nhưng lãi không giảm. Đề xuất: ghi hao hụt, bán thanh lý được bao nhiêu thì cộng lại.
4. Chi đầu tư làm Vốn thực tế giảm đúng số đó, chi phí chưa trả không nằm trong nợ. Đề xuất: hiện thêm hai dòng này ở Vốn thực tế.
5. Chi nhánh "Nhập khác" làm tăng vốn mà không ghi lãi hay vốn góp. Đề xuất: tính như kiểm kê thừa ở kho tổng.

Phiếu bị kẹt, thiếu cảnh báo (không sai tiền):

6. CAT-02: xóa phiếu báo cắt, phiếu cắt vẫn "Đã cắt".
7. PK-02: hủy phiếu bán, phiếu sắp hàng vẫn "đã bán xong".
8. TH-02: xóa phiếu sắp hàng, phiếu trở hàng vẫn "Đã chia hết".
9. CN-12: hủy đơn mà khách đã trả tiền riêng, không báo khách sẽ dư tiền.
10. CT-01: sửa phiếu bán thì không mở được ảnh chuyển khoản cũ từ phiếu.
11. MM-10: mất mạng không có thông báo.
12. SL-03: mở Cài đặt từ Kho không thấy bản sao lưu.

Quyền nhân viên:

13. NV-02, 05, 06: Bán hàng xem được giá vốn; gọi thẳng server vẫn ghi được giá vốn, khoản vốn, xóa khoản thu; máy nhân viên nhận cả lương, thu chi.
14. NV-12: nhân viên có quyền sản xuất không lưu được công đoạn mới.

Phát sinh chưa có chỗ ghi (app không có mục riêng):

15. Chuyển tiền giữa tiền mặt và tài khoản; chủ rút vốn, chia lãi; vay và trả nợ vay; tạm ứng lương; khách đặt cọc; giảm giá cả đơn.
