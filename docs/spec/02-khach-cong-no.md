# 02 — Khách / NCC, công nợ, thanh toán, chứng từ

## 2.1 Khách hàng và nhà cung cấp

**Mục đích.** Danh bạ chia nhóm và theo dõi công nợ từng người.

**Nhóm (tab màn Khách)**

| Tab | Dữ liệu | Hiện khi |
| --- | --- | --- |
| Khách xưởng | `partners` kind=customer, không có `branch`, hoặc `share` có `main` (CR-014 A) | k_view |
| Khách chi nhánh (mỗi chi nhánh) | `partners` kind=customer, `branch` = id chi nhánh, hoặc `share` có id đó; danh sách công nợ ở cửa hàng chính còn hiện khách đã có giao dịch ở chi nhánh | có chi nhánh |
| NCC hàng | `partners` kind=supplier | k_view |
| NCC vải / NCC nguyên phụ liệu | `msup` (`fab` true/false) | i_view |
| Gia công | `munits` theo công đoạn | m_view hoặc m_pay |

- BR-KH-01. "+ Thêm mới" hỏi trước "Thêm mới vào nhóm nào?": Khách xưởng · từng chi nhánh · NCC hàng · NCC vải · NCC NPL · Đơn vị gia công (chọn tiếp công đoạn).
- BR-KH-02. Ô chọn khách/NCC ở mỗi màn chỉ hiện đúng nhóm của màn đó (bán kho tổng → khách xưởng; bán chi nhánh → khách chi nhánh đó; nhập hàng → NCC hàng; nhập vải → NCC vải; NVL → NCC NPL; gia công → xưởng của công đoạn).
- BR-KH-05. Tách tệp theo nơi (CR-014 A, `local/share.mjs`): khách, đơn vị vận chuyển thuộc nơi tạo (`partners.branch`, `carriers.br`; trống là cửa hàng chính). Ô chọn, ô tìm ở một nơi chỉ hiện người của nơi đó và người có `share` chứa nơi đó (`main` là cửa hàng chính). Bán cho khách không tự làm khách thành dùng chung. Server chặn (409) phiếu bán (`moves`), phiếu chi nhánh (`bmoves`), phiếu trở hàng, sắp hàng (`ships`, `picks`), phiếu chuyển hàng chọn người không dùng ở nơi đó; không xét phiếu cũ không đổi người, khôi phục, nạp hàng loạt của Admin. NCC không chia theo nơi: danh bạ chung của shop, người của chi nhánh chỉ thấy tên khi có quyền nhập hàng (`04` §4.1c).
- BR-KH-06. Đổi nơi tạo (`branch`, `br`) của người đã có chỉ Admin, Chủ shop (server 403); khách đang dùng chung không bị app tự gán sang chi nhánh khi chọn ở phiếu chi nhánh. Dùng chung: thẻ khách, thẻ khách chi nhánh, thẻ đơn vị vận chuyển có dòng "📍 Dùng ở: …" và nút "Dùng chung" (chỉ Admin, Chủ shop; server 403 người khác). Tích những nơi được dùng; nơi tạo luôn dùng. Đổi cần mật mã và lý do. Không bỏ tích nơi khách còn công nợ ở nơi đó (báo số nợ). Công nợ, lịch sử mua vẫn tính riêng từng nơi.
- BR-KH-07. Dữ liệu cũ: lúc server khởi động, khách chưa có trường `share` mà đã có phiếu bán, thanh toán ở cửa hàng chính, phiếu sắp hàng, phiếu trở hàng ở cửa hàng chính, hoặc phiếu, thanh toán chưa hủy ở chi nhánh khác nơi tạo thì được đánh dấu dùng chung đúng những nơi đó (như app tự hiện trước đây). Dữ liệu nạp lại từ bản cũ thì lần khởi động sau tự làm.
- BR-KH-08. Danh bạ cửa hàng chính: ô "khách cả shop đang nợ" bằng khách xưởng đang nợ cộng khách chi nhánh đang nợ. Danh bạ đơn vị vận chuyển có bộ lọc Tất cả / Cửa hàng chính / từng chi nhánh (theo nơi tạo), có nhãn nơi và "dùng chung"; tổng đang nợ theo bộ lọc. Nợ vận chuyển là nợ chung của shop; chi phí thì tính cho từng nơi (`04` §4.2a).
- BR-KH-09 (CR-102). Bán lại vải, NVL chọn hoặc tạo khách của cửa hàng chính, ghi số khách trả ngay (mặc định trả đủ). Phần chưa trả vào công nợ chung của khách cùng hàng thành phẩm; thu nợ trừ phiếu cũ nhất trước, không phân biệt loại hàng. Bán nợ bắt buộc có khách; bán trả đủ thì chỉ cần tên người mua như trước. Sổ khách, PDF, Excel, danh bạ Trang chủ có dòng "Bán vải, NVL". Người không có quyền xem vải, NVL vẫn thấy dòng này và đúng số nợ, không thấy giá vốn, không mở được phiếu. Màn "Mua bán vải, NVL" (nút ở màn Vải và NVL, cần `i_view`): Báo cáo, Khách hàng, Nhà cung cấp, lọc Vải hoặc NVL, theo thời gian, không tính phần dùng cho sản xuất. Phiếu đã lưu sửa được khách, tiền bán, số trả ngay, hình thức (CR-106, cần mật mã và lý do); nợ, quỹ, lãi tính lại, số lượng và tồn giữ nguyên.
- BR-KH-10 (CR-111). Bán lại, trả NCC, xuất dùng NVL chọn đơn vị trên từng dòng: đơn vị mua (mặc định khi bán, trả), đơn vị dùng (mặc định khi dùng sản xuất), hoặc đơn vị khác kèm quy đổi; thiếu tên hoặc quy đổi thì không lưu. Ô tích đơn giá bật sẵn: tiền = tổng số lượng × đơn giá, dòng chưa có giá lấy giá vốn, gõ tay tổng tiền thì lấy số gõ tay. Vải có đơn giá theo mét, yard, cây. Kho trừ theo đơn vị dùng, giá vốn và công nợ không đổi cách tính; dòng phiếu giữ `sq`, `su`, `sp` để xem.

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
| ctype | Loại khách | "w" khách buôn, còn lại khách lẻ | — | CR-008 (`01` §1.4); đổi cần `k_edit`, mật mã, lý do |
| share | Dùng chung | mảng `main` / id chi nhánh | — | Chỉ Admin, Chủ shop đổi (BR-KH-06) |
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

### 2.3a Xóa công nợ về 0 (CR-114, `local/xoano.mjs`)

Dùng để chỉnh sổ cho khớp thực tế khi shop chuyển từ cách cũ sang. Cài đặt → Xóa công nợ.

- BR-XN-01. Chỉ Admin, Chủ shop; luôn cần mật mã và lý do, kể cả khi đang tạm tắt mật mã. Server sao lưu trước (before-xoano), không sao lưu được thì không xóa.
- BR-XN-02. Danh sách chia nhóm: khách cửa hàng chính, khách từng chi nhánh, NCC hàng, NCC vải, NCC phụ liệu, từng loại nhà gia công. Hiện cả người đang trả dư.
- BR-XN-03. Mỗi lần xóa là một dòng `xn {id, at, v, br, by, byName, why}` trên hồ sơ. `v` là số nợ bị xóa, âm là xóa phần trả dư; `br` là chi nhánh, chỉ khách có. Công nợ = cách tính cũ − Σ `v`. Nợ đầu kỳ giữ nguyên.
- BR-XN-04. Không đổi phiếu, tồn kho, giá vốn, tồn quỹ, lãi lỗ. Vốn ban đầu cộng đúng phần công nợ đã xóa nên lãi so với vốn không đổi.
- BR-XN-05. Nợ bằng tệ: các phiếu còn nợ tính như đã trả theo tỷ giá trên phiếu, giá thực tế của lô không đổi.
- BR-XN-06. Hoàn lại từng lần xóa được, nợ về như chưa xóa. Hai máy cùng xóa một người thì máy sau bị từ chối (409).
- Chưa gồm đơn vị vận chuyển, nhân viên sale, lương, chi phí chưa trả, phần Bán vải.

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
- BR-TT-02. Xóa: ghi log kind `pay`, khôi phục được. Quyền: `y_del`, kiểm ở cả nút và server.

## 2.5 Chứng từ chuyển khoản và ảnh phiếu

- BR-CT-01. Mọi form có "Chuyển khoản" hiện ô "📎 Ảnh chứng từ chuyển khoản". Ảnh tải lên sau khi lưu và gắn vào bản ghi mới (app dò bản ghi mới trong 30 giây).
- BR-CT-02. Lưu `proofs/{col}__{id}` = {col, id, imgs[], at, editedAt}; hết ảnh thì xóa bản ghi. Ảnh phiếu dùng col `slip_{nhóm}` (ví dụ `slip_moves__abc`).
- BR-CT-03. Ảnh phiếu, hóa đơn: thêm/xem/xóa trên mọi phiếu đã lưu, cả phiếu cũ (bán, nhập, thu chi, chi nhánh, sản xuất, chi phí, vốn, nhập vải, NVL, trả NCC, soạn hàng, trở hàng, cắt). Không đổi số liệu.
- Màn "📎 Chứng từ chuyển khoản": lọc nhóm (khách, NCC, công, chi, chi nhánh), vào/ra, "Chưa có ảnh"; "PDF báo thuế (kèm ảnh)" (x_pdf); Excel.

**Ghi chú triển khai:** BR-CT-01 dò "bản ghi mới" có thể gắn nhầm khi hai người lưu cùng lúc (chưa xác minh). Giữ nguyên ở đợt 1; ghi vào kiểm thử.
