# 02 — Khách / NCC, công nợ, thanh toán, chứng từ

## 2.1 Khách hàng và nhà cung cấp

**Mục đích.** Danh bạ chia nhóm và theo dõi công nợ từng người.

**Nhóm (tab màn Khách)**

| Tab | Dữ liệu | Hiện khi |
| --- | --- | --- |
| Khách xưởng | `partners` kind=customer, không có `branch` (hoặc có giao dịch kho tổng) | k_view |
| Khách chi nhánh (mỗi chi nhánh) | `partners` kind=customer, `branch` = id chi nhánh (hoặc có giao dịch ở chi nhánh đó) | có chi nhánh |
| NCC hàng | `partners` kind=supplier | k_view |
| NCC vải / NCC nguyên phụ liệu | `msup` (`fab` true/false) | i_view |
| Gia công | `munits` theo công đoạn | m_view hoặc m_pay |

- BR-KH-01. "+ Thêm mới" hỏi trước "Thêm mới vào nhóm nào?": Khách xưởng · từng chi nhánh · NCC hàng · NCC vải · NCC NPL · Đơn vị gia công (chọn tiếp công đoạn).
- BR-KH-02. Ô chọn khách/NCC ở mỗi màn chỉ hiện đúng nhóm của màn đó (bán kho tổng → khách xưởng; bán chi nhánh → khách chi nhánh đó; nhập hàng → NCC hàng; nhập vải → NCC vải; NVL → NCC NPL; gia công → xưởng của công đoạn).

**Trường (`partners`)**

| Trường | Nhãn | Kiểu | Bắt buộc | Kiểm tra |
| --- | --- | --- | --- | --- |
| kind | Loại | customer / supplier | ✔ | Ẩn khi sửa |
| name | Tên | string ≤ 80 | ✔ | "Cần nhập tên". Không trùng tên trong cùng loại (BR-KH-04) |
| phone | Số điện thoại | string ≤ 30 | — | |
| address | Địa chỉ | string ≤ 200 | — | |
| bank | Số tài khoản, ngân hàng | string ≤ 120 | — | |
| note | Ghi chú | string ≤ 500 | — | |
| branch | — | id chi nhánh | — | Gán khi thêm khách chi nhánh |
| nd, ndBr, ndAt, ndNote, ndH | Nợ đầu kỳ | xem 2.2 | — | |
| createdAt | | epoch ms | hệ thống | |

- BR-KH-04. Không trùng tên (CR-014 C), so không phân biệt hoa thường, dấu, khoảng trắng: khách so với mọi khách của xưởng và chi nhánh; NCC hàng, NCC vải, NCC NPL so chung với nhau; nơi gia công so trong cùng công đoạn. Trùng thì báo "Tên này đã có, thêm ký tự để phân biệt.", khóa nút, gợi ý tên thêm số điện thoại hoặc nơi; người đang có ở đúng nơi đang làm thì có nút "Dùng người này". Người ở nơi khác chỉ báo câu chung, không lộ là ai. Server trả 409. Người đã trùng tên từ trước vẫn giữ, sửa phần khác vẫn lưu được; Admin, Chủ shop thấy nút "Tên đang trùng (n)" ở Danh bạ để đổi dần.
- BR-KH-03. Xóa (`k_del`, PIN): cảnh báo nếu còn nợ; xóa thật, ghi log kind `partner`, khôi phục được.

**Màn chi tiết khách/NCC:** ô số liệu (khách: đã mua, trả lại, đã trả TM, đã CK, đã hoàn tiền; NCC: đã nhập, trả NCC, đã trả TM, đã CK, NCC hoàn tiền); lịch sử tab "Tất cả" / "Mua bán…" / "Chuyển tiền, tiền mặt"; lọc ngày; PDF.

## 2.2 Nợ đầu kỳ

| Trường | Nhãn | Ghi chú |
| --- | --- | --- |
| nd | Số tiền nợ cũ | int làm tròn; "Chiều nợ": đang nợ (dương) / trả dư (âm) |
| ndAt | Ngày chốt sổ cũ | epoch ms |
| ndNote | Ghi chú | ≤ 200 |
| ndH | — | 10 lần sửa gần nhất |
| ndBr | — | id chi nhánh: nợ đầu kỳ tính vào chi nhánh đó, không vào kho tổng. Tự gán khi khách chi nhánh không có giao dịch kho tổng |

- BR-ND-01. Quyền: khách/NCC hàng cần `perm.partners`; NCC vải/NPL cần i_edit; xưởng cần m_edit + m_pay. Sửa/Xóa nợ đầu kỳ qua PIN; "+ Nhập nợ đầu kỳ" không cần PIN.
- BR-ND-02. Màn nhập có xem trước "Công nợ hiện tại → Sau khi lưu". Chưa nhập số → "Nhập số tiền nợ cũ".
- BR-ND-03. Nợ đầu kỳ không phải doanh thu/chi phí: chỉ cộng vào công nợ và Vốn ban đầu.
- BR-ND-04. **Nhập nợ cũ hàng loạt:** dòng = Loại, Tên (gợi ý từ danh bạ), số tiền, Đang nợ / Trả dư, ghi chú; ô "Ngày chốt sổ cũ" chung; AI đọc ảnh sổ, Excel, PDF. Lỗi: "Chưa có dòng nào đủ tên và số tiền" · "Có N dòng thiếu tên hoặc số tiền…" · "Có tên bị trùng: X…". Tên mới → tạo partners/msup/munits. Ghi đè nợ đã có cần PIN. Lỗi một phần: giữ các dòng lỗi để lưu lại.

US-ND-01. Given khách K chưa có giao dịch, When nhập nợ cũ 2.000.000 "đang nợ", Then công nợ K = 2.000.000 và báo cáo doanh thu không đổi.

## 2.3 Công nợ

**Công thức (BR-CN-01)** — công nợ khách/NCC hàng ở kho tổng:

```
balance(id) = paNd(id)
            + Σ_moves(partner=id) sgn[type] × amt(m)
            + Σ_payments(partner=id) (dir='in' ? −amount : +amount)
sgn = {out:+1, rets:+1, in:−1, ret:−1}
paNd = nd (khách) | −nd (NCC) | 0 nếu có ndBr
```

Dương: họ nợ shop ("khách đang nợ" / "NCC đang nợ"). Âm: shop nợ họ ("đang nợ khách" / "đang nợ NCC"). Phiếu xuất khác tính 0 đ.

Công nợ chi nhánh, NCC vải/NVL, xưởng: xem `03`, `04`.

**Nợ theo từng phiếu (BR-CN-02):** raw = max(0, amt − Σ thanh toán gắn phiếu). Theo từng người và loại phiếu, pool = Σraw − max(0, ±balance); pool trừ dần vào phiếu cũ nhất trước (FIFO). Khoản thu sau không gắn phiếu sẽ "trả" phiếu cũ trước; màn đơn hiện "đã trả thêm sau".

**Màn công nợ chi tiết (bấm ô công nợ ở màn Khách):**

- Danh sách người đang nợ / shop đang nợ của nhóm (khách xưởng, khách chi nhánh, NCC hàng, NCC vải, NCC NVL, tiền công gia công), sắp nợ giảm dần; tìm tên/SĐT không dấu; "Hiện cả người đã hết nợ".
- Bấm một người → chia đôi: trái = mua/nhập gộp theo mã × đơn giá (trả hàng mang dấu âm, nhãn "Trả hàng"/"Trả NCC"); phải = các lần trả. Chân: Tổng tiền · Nợ đầu kỳ · Đã trả · "Điều chỉnh khác" = còn nợ − (nợ đầu kỳ + tổng tiền − đã trả) · Còn nợ / trả dư.
- Chỉ đọc; số lấy từ đúng hàm công nợ của module tương ứng.

US-CN-01. Given khách K: nợ đầu kỳ 1.000.000, bán 3.000.000, trả hàng 500.000, đã thu 2.000.000, When mở công nợ chi tiết K, Then Còn nợ = 1.500.000 và khớp số ở màn Khách.

## 2.4 Thanh toán

**Thu/chi từ màn khách (`k_pay`):** Số tiền (gợi ý = max(0, ±nợ)), Hình thức, Ghi chú (≤ 200). Số ≤ 0 → "Nhập số tiền". Xác nhận hiện nợ trước/sau.

**Trường (`payments`)**

| Trường | Kiểu | Ghi chú |
| --- | --- | --- |
| partner | id partners | |
| amount | int > 0 | |
| method | cash / transfer | |
| dir | in / out | in = shop nhận tiền |
| move | id moves hoặc '' | Gắn phiếu khi trả ngay trên phiếu |
| note | string ≤ 200 | |
| by, at | | |

**Danh sách thanh toán:** lọc ngày, loại (Khách trả tiền / Trả tiền NCC / Hoàn tiền khách / NCC hoàn tiền), hình thức, chữ (tên, SĐT, ghi chú, số tiền ≥ 3 chữ số). Ô số liệu: tổng thu, tổng chi, thu TM, thu CK.

- BR-TT-01. Sửa (`perm.partners`, PIN): amount, method, note; "Số tiền phải lớn hơn 0"; hỏi lại khi đổi số tiền; không sửa phiếu liên quan.
- BR-TT-02. Xóa: ghi log kind `pay`, khôi phục được. Quyền: [LỆCH-09] nút chỉ hiện cho admin, hàm kiểm `y_del` (Q9).

## 2.5 Chứng từ chuyển khoản và ảnh phiếu

- BR-CT-01. Mọi form có "Chuyển khoản" hiện ô "📎 Ảnh chứng từ chuyển khoản". Ảnh tải lên sau khi lưu và gắn vào bản ghi mới (app dò bản ghi mới trong 30 giây).
- BR-CT-02. Lưu `proofs/{col}__{id}` = {col, id, imgs[], at, editedAt}; hết ảnh thì xóa bản ghi. Ảnh phiếu dùng col `slip_{nhóm}` (ví dụ `slip_moves__abc`).
- BR-CT-03. Ảnh phiếu, hóa đơn: thêm/xem/xóa trên mọi phiếu đã lưu, cả phiếu cũ (bán, nhập, thu chi, chi nhánh, sản xuất, chi phí, vốn, nhập vải, NVL, trả NCC, soạn hàng, trở hàng, cắt). Không đổi số liệu.
- Màn "📎 Chứng từ chuyển khoản": lọc nhóm (khách, NCC, công, chi, chi nhánh), vào/ra, "Chưa có ảnh"; "PDF báo thuế (kèm ảnh)" (x_pdf); Excel.

**Ghi chú triển khai:** BR-CT-01 dò "bản ghi mới" có thể gắn nhầm khi hai người lưu cùng lúc (chưa xác minh). Giữ nguyên ở đợt 1; ghi vào kiểm thử.
