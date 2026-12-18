# 04 — Chi nhánh, chi phí / đầu tư / vốn, chi lương, đầu kỳ

## 4.1 Chi nhánh

**Trường (`branches`):** name (✔ "Cần nhập tên chi nhánh"), phone, addr, note, staff[uid], emails[], status (`deleted` = xóa mềm), hist. Chỉ chủ hoặc quản lý thêm/sửa: "Chỉ chủ shop hoặc quản lý được thêm, sửa chi nhánh".

**Tồn chi nhánh** không lưu sẵn; tính từ `bmoves` (trừ `status:'deleted'`) theo dấu dưới đây.

**Loại phiếu chi nhánh (`bmoves.type`)**

| type | Nghĩa | Tồn CN | Kho tổng | Vượt tồn |
| --- | --- | --- | --- | --- |
| in | Nhận hàng từ kho tổng (có phí vận chuyển) | + | − | Chặn |
| out | Bán hàng (giá, công nợ) | − | | **Cảnh báo** "Lưu vẫn được, tồn chi nhánh sẽ âm." |
| ret | Khách trả hàng | + (0 nếu `restock:false`) | | |
| back | Trả về kho tổng; `dest:'good'` vào kho chính, `'dmg'` vào hàng hỏng | − | + (good) | Chặn |
| wsh | Gửi lại xưởng → tạo `mprod {op:'in', br}` | − | | Chặn |
| xin | Nhập khác | + | | |
| xout | Xuất khác (hỏng, tặng), tính vào hao hụt | − | | Chặn |
| badj | Chia lại size (tổng không đổi) | ± | | |

Lỗi chặn: "Không lưu được: vượt tồn {kho tổng | chi nhánh} (…)".

**Trường `bmoves`:** br, type, partner, lines, restock, dest, unit, note, mdoc, mdata, status, hist.

- BR-CNH-01. Quyền chung: `canType('out')` hoặc `canType('in')`; phiếu in, wsh cần thêm m_view.
- BR-CNH-02. Thanh toán (`bpays {br, partner, amount, method, dir, bmove, note, status}`): bán cho khách lẻ mặc định trả đủ; khách có tên mặc định trả 0. dir = in khi bán, out khi khách trả.
- BR-CNH-03. Công nợ khách chi nhánh: `brBal = ndBr-nợ đầu kỳ + Σ tiền bán − Σ tiền khách trả − thu + chi`.
- BR-CNH-04. Phí chuyển hàng (chỉ loại in, TM/CK) → `capital {kind:'exp', cat:'Chuyển hàng chi nhánh', paid:true, bmove}`; xóa phiếu thì xóa khoản chi, khôi phục thì tạo lại. Chuyển hàng không tính doanh thu.
- BR-CNH-05. Xóa/khôi phục phiếu chi nhánh: xóa mềm, đảo kho, xóa mềm `bpays` đi kèm và phiếu xưởng của `wsh`.
- BR-CNH-06. Nhân viên chi nhánh bị khóa trong chi nhánh của mình, chỉ chọn khách chi nhánh đó; không làm in/wsh: "Chuyển hàng từ kho tổng và gửi lại xưởng do kho tổng làm".

US-CNH-01. Given kho tổng mã A 20, When chuyển 10 sang chi nhánh B phí 30.000 tiền mặt, Then kho tổng 10, tồn B = 10, chi phí "Chuyển hàng chi nhánh" 30.000 đã trả, doanh thu không đổi.
US-CNH-02. Given nhân viên thuộc chi nhánh B, When mở màn chi nhánh, Then chỉ thấy B, không thấy nút nhận hàng từ kho tổng.

## 4.2 Chi phí, đầu tư, vốn (`capital`, i_edit)

| kind | Nhãn | Hạng mục mặc định | Tồn quỹ |
| --- | --- | --- | --- |
| cap | Góp vốn | Vốn ban đầu, Góp thêm vốn, Bổ sung vốn | Cộng (luôn coi như đã trả) |
| inv | Chi đầu tư | Máy móc, thiết bị; Sửa sang cửa hàng; Kệ, tủ, trang trí; Khác | Trừ khi đã trả |
| exp | Chi phí hoạt động | Mặt bằng; Lương nhân viên; Điện, nước, mạng; Vận chuyển; Quảng cáo; Bao bì; Khác | Trừ khi đã trả |

Trường: kind, cat, amount ("Nhập số tiền"), method, paid (mặc định "Chưa thanh toán"), pays, note, at; lương thêm emp, salBase, offDays, workDays; bổ sung vốn thêm vb:true; phí chi nhánh thêm bmove.

## 4.3 Chi phí nhiều hạng mục và chi lương

**Mục đích.** Ghi cả tháng chi phí một lần, trong đó có bảng "Lương nhân viên".

- BR-LG-01. Mẫu lưu ở `settings/expmulti {cats, emps[{name, base, last}], wd}`; wd = ngày công/tháng, mặc định 26.
- BR-LG-02. Thực nhận = max(0, round(lương tháng − ngày nghỉ × lương tháng ÷ wd)).
- BR-LG-03. Mỗi nhân viên ghi một `capital {kind:'exp', cat:'Lương nhân viên', emp, salBase, offDays, workDays}`; mỗi hạng mục khác có tiền thành một khoản riêng.
- Lỗi: "Có dòng lương chưa ghi tên nhân viên", "Điền số tiền vào ít nhất một hạng mục".

US-LG-01. Given nhân viên lương 7.800.000, wd 26, When nghỉ 2 ngày, Then khoản lương = 7.200.000.

Không có BHXH, thuế TNCN, chấm công (G5).

## 4.4 Đầu kỳ

**Tồn quỹ đầu kỳ (`settings/fundopen`)** — quyền i_view + r_profit:
`{rows:[{id:'fo…', at (00:00), cash, bank, note ≤ 120, by, byName, ed}], at, by, byName}`. Form: Ngày (mặc định ngày có dữ liệu đầu tiên), 💵 Tiền mặt, 🏦 Tài khoản, Lý do. Chỉ cộng vào Tồn quỹ và Vốn ban đầu.

**Tồn đầu kỳ (`settings/openstock`)** `{rows:[…]}`:

| k | Loại | Trường dòng | Hệ quả | Quyền |
| --- | --- | --- | --- | --- |
| p | Hàng kho chính | code, lines[{code, color, size, qty, unit=cost, cost}], mv, at, val | Tạo `moves {type:'in', reason:'init', note:'Tồn đầu kỳ'}`, cộng tồn | s_in |
| b | Hàng chi nhánh | br, lines, bm | Tạo `bmoves type 'xin'` | s_in |
| m | NVL | mat, qty, price, adj? | Cộng tồn NVL | i_edit |
| f | Vải | mat, cols[{color, m, n cây, fr}], price, adj? | Dựng phiếu mua ảo `ot_` để có tồn theo cây | i_edit |

- BR-DK-01. Mọi dòng có `val` = giá trị chốt lúc lưu (giá vốn theo màu hoặc giá NVL) và by, byName, ed.
- BR-DK-02. NVL/vải nhập số âm = "Điều chỉnh giảm", định giá theo giá đầu kỳ cũ nhất; không trừ quá số đang có; không trừ được vải đầu kỳ đã cắt.
- BR-DK-03. Xóa một dòng → hoàn lại tồn. Xóa mã/NVL/vải → dòng của mã đó không tính vào Vốn ban đầu. Xóa toàn bộ dữ liệu → xóa cả tồn đầu kỳ và tồn quỹ đầu kỳ.
- BR-DK-04. Không phải doanh thu/chi phí.
- Lệnh AI `open_stock` chỉ điền sẵn, người dùng tự bấm lưu.
