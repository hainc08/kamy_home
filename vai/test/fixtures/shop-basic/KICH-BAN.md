# Kịch bản dữ liệu mẫu shop-basic

Dữ liệu trong `db/` do **chính app** tạo ra: từng bước dưới đây được làm qua giao diện (Playwright bấm nút, điền ô như người dùng), không viết tay JSON. Toàn bộ tên, số điện thoại là **giả**.

Nhập ngày **18/12/2026**, khoảng 15:05–15:20 giờ Việt Nam (trừ bước 8). Server: `KAMY_DB=file KAMY_AUTH=none` (người làm: "Demo"). Bỏ `logs.json`, `members.json` khi chép vào đây.

| # | Thao tác | Kết quả trong dữ liệu |
|---|---|---|
| 1 | ⚙ → 🏪 Chi nhánh → thêm "Chi nhánh 1" | `settings.branches`, id `bmxspe22n` (= `CN1` trong `index.mjs`) |
| 2 | Khách "Chị Lan" (0900000001), "Anh Minh" (0900000002); NCC "Xưởng A" (VND); NCC "Quảng Châu B" tính theo tệ, tỷ giá 3.500; chi phí "Xe Hùng" | 5 `partners` |
| 3 | Chị Lan nợ đầu kỳ 2.000.000 (ô nợ đầu kỳ khi tạo khách); Báo cáo → Tồn quỹ: đặt tiền mặt 5.000.000, tài khoản 10.000.000 | `partners.ob`, `funds` |
| 4 | ⚙ → Số dư đầu kỳ → file Excel mẫu: K01 Kate Ý, Đen, cây 50 / 48,5 / 52, vốn 40.000/m, bán 65.000 | phiếu `open` DK261218-070000 |
| 5 | Nhập từ Xưởng A: K02 Lụa satin (m), Trắng 60 / 60, Đỏ 55, 45.000/m, cước 200.000 ghi nợ Xe Hùng, trả ngay 1.000.000 tiền mặt, giá bán 80.000. Hộp "tạo mã mới tiếp": Không | phiếu `in` 8.075.000 |
| 6 | Nhập từ Quảng Châu B: K03 Voan Quảng Châu (m), Xanh 50 / 50, 12 tệ/m, tỷ giá 3.500, giá bán 70.000. Không | phiếu `in` 4.200.000 (¥1.200) |
| 7 | Bán Chị Lan: K01 Đen nguyên cây 1 (50 m) 65.000/m; **K03 Xanh cắt 10 m** 65.000/m; bớt 20.000; thu chuyển khoản 2.000.000 | phiếu `out` 3.880.000, còn nợ 1.880.000 |
| 8 | Bán Anh Minh **lúc 23:30** (đồng hồ trình duyệt đặt cố định 18/12/2026 23:30): K02 Trắng cắt 15 m, 80.000/m, trả đủ tiền mặt | phiếu `out` B261218-233000 |
| 9 | Khách trả lại: Chị Lan trả K01 Đen 5 m, giá trả 65.000/m, không hoàn tiền | phiếu `ret` 325.000 |
| 10 | Trả NCC: Xưởng A, cây K02 Đỏ 55 m, lý do "vải loang màu" | phiếu `rs` 2.537.865 |
| 11 | Kiểm cây K01 Đen cây 2: 48,5 → 47 m | phiếu `adj` |
| 12 | Chi phí: Điện, nước, mạng 1.500.000 tiền mặt | `expenses` |
| 13 | Thu nợ Chị Lan 1.000.000 tiền mặt | `payments` |
| 14 | Chuyển K02 Trắng cây 2 (60 m) sang Chi nhánh 1 | phiếu `tr` |
| 15 | Ở Chi nhánh 1: tạo khách "Anh Minh" của chi nhánh (mỗi nơi có khách riêng), bán K02 Trắng cắt 20 m, 80.000/m, tiền mặt | phiếu `out` có `br = CN1` |
| 16 | Chị Lan giữ 10 m K03 Xanh, cọc 300.000 tiền mặt | `holds` |
| 17 | Lương: "Nhân viên A" lương 6.000.000, nghỉ 2 ngày (ngày công 30) → 5.600.000 tiền mặt | `expenses` |
| 18 | Chốt sổ 18/12/2026: tiền mặt đầu ngày 5.600.000, đếm thực tế 0 | `closings` |

**Khác với kế hoạch ban đầu:** bước 7 kế hoạch ghi "K01 Đen nguyên cây + cắt 10 m K01 Đen". App không cho 2 dòng cùng mã cùng màu trong một phiếu, nên dòng cắt lẻ đổi sang K03 Xanh (vẫn có cả bán nguyên cây và cắt lẻ).

## Số dò được trong lúc nhập (khớp tính tay)

- Phiếu nhập bước 5: 175 m × 45.000 + cước 200.000 = 8.075.000 đ.
- Công nợ Chị Lan sau bước 13: 2.000.000 + 3.880.000 − 2.000.000 − 325.000 − 1.000.000 = **2.555.000 đ**; sau tiền cọc bước 16: 2.255.000 đ.
- Tiền mặt sau bước 13: 5.000.000 − 1.000.000 + 1.200.000 − 1.500.000 + 1.000.000 = 4.700.000 đ; sau cọc 300.000: 5.000.000 đ.
- Lương bước 17: 6.000.000 − 2 × 6.000.000 / 30 = 5.600.000 đ.
- Chốt sổ 18/12 gộp cả phiếu 23:30: 2 phiếu bán, 5.080.000 đ (3.880.000 + 1.200.000).
- Bước 10 trừ nợ 2.537.865 đ (55 × 46.143, giá vốn/m đã làm tròn), trong khi phiếu nhập phân bổ cho màu Đỏ 2.537.857 đ: lệch 8 đ do làm tròn.

## Đối chiếu tay với golden master (`test/golden/shop-basic.snapshot.json`)

Tính theo `docs/02-NGHIEP-VU-CONG-THUC.md`, so với ảnh chụp ngày 18/12/2026:

| Số | Tính tay | Ảnh chụp |
|---|---|---|
| (a) Công nợ Chị Lan `balance` | 2.000.000 + 3.880.000 − 2.000.000 − 325.000 − 1.000.000 − 300.000 (cọc) = 2.255.000 | 2.255.000 ✓ |
| (b) K01 tổng mét còn `stockOf` | 150,5 − 50 (bán nguyên cây) + 5 (khách trả) − 1,5 (kiểm kho) = 104 | 104 ✓ |
| (c) Doanh thu `pnl.all` | tiền hàng 3.900.000 + 1.200.000 = 5.100.000; trừ bớt 20.000, khách trả 325.000 → 4.755.000 | `sales` 5.100.000, `rev` 4.755.000 ✓ |
| Thêm: nợ Xưởng A | 7.875.000 − 1.000.000 − 2.537.865 = 4.337.135 (cước 200.000 ghi nợ Xe Hùng) | 4.337.135 ✓ |
| Thêm: K02 Trắng ở Chi nhánh 1 | 60 − 20 = 40 | 40 ✓ |
