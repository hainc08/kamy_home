# Kamyhome – Spec và cấu trúc để triển khai lên web riêng

Ngày lập: 16/12/2026, cập nhật 17/12/2026. Viết từ mã nguồn kamyhome bản 1797494027-ea2c (file `kamyhome-index.html`, 1,5 MB, 8.381 dòng). Tài liệu dành cho bên IT dựng lại app trên máy chủ riêng. Chỗ nào suy ra từ code mà chưa chắc đều ghi "(suy ra)".

## 1. Tổng quan và vai trò người dùng

Kamyhome là phần mềm quản lý một shop quần áo có xưởng may riêng: kho theo mã × màu × size, bán và nhập hàng, công nợ, sản xuất qua nhiều công đoạn, vải và nguyên vật liệu (NVL), chi nhánh, thu chi, tồn quỹ, vốn và báo cáo lãi lỗ. Giao diện tiếng Việt (có chuyển sang tiếng Anh, tiếng Trung), thiết kế cho điện thoại trước, trên máy tính thanh menu chuyển lên trên.

Hiện app chạy như một "artifact" trên claude.ai: toàn bộ là một file HTML, JavaScript thuần (không framework, không bước build), dữ liệu nằm trong cơ sở dữ liệu dạng tài liệu (document database) của Claude, cập nhật thời gian thực giữa các máy. Đăng nhập là tài khoản Claude.

| Vai trò | Cách xác định trong code | Được làm gì |
| --- | --- | --- |
| Chủ shop | `user.isOwner()` = chủ artifact | Toàn quyền. Riêng chủ: nhật ký hủy xóa, sao lưu, khôi phục, xóa toàn bộ, mật khẩu bảo mật, đặt mật mã (PIN), cài đặt chung, xuất toàn bộ Excel, tải toàn bộ dữ liệu JSON |
| Toàn quyền | người có quyền sửa artifact mà không có hồ sơ nhân viên | Như chủ, trừ các mục riêng của chủ |
| Quản lý | vai trò mẫu `manager` | Mọi quyền trừ quản lý nhân viên |
| Nhân viên | hồ sơ `staff/{uid}` với 31 quyền chi tiết | Theo từng quyền được tích |
| Nhân viên chi nhánh | uid hoặc Gmail nằm trong `branches/{id}.staff` / `.emails` | Chỉ thấy và bán hàng của chi nhánh mình |
| Chỉ xem | không có quyền ghi | Xem và tìm kiếm kho |

**31 quyền chi tiết** (mảng `RGR` trong code), chia nhóm:

- Kho, mã hàng: `p_view` xem kho, `p_add` thêm mã, `p_edit` sửa mã, `p_del` xóa mã, `p_cost` xem giá vốn.
- Nhập hàng: `s_in` nhập hàng, `s_ret` nhận khách trả.
- Bán hàng: `s_out` bán, `s_rets` trả hàng NCC, `s_pick` tạo phiếu sắp hàng.
- Sản xuất: `m_view` xem, `m_edit` ghi phiếu may/giặt/hoàn thiện, `m_done` nhập hàng hoàn thiện về kho, `m_pay` tiền công xưởng.
- Chi phí, đầu tư: `i_view` xem vốn/chi phí/giá thành, `i_edit` ghi vốn/chi phí/NVL.
- Khách, NCC, công nợ: `k_view`, `k_edit`, `k_del`, `k_pay` thu chi tiền.
- Đơn hàng, thanh toán: `o_view`, `o_edit` sửa phiếu, `o_cancel` hủy phiếu, `y_del` xóa khoản thu chi.
- Báo cáo: `r_view`, `r_profit` xem lợi nhuận.
- Bàn giao: `c_view`, `c_send`.
- Tiện ích: `x_pdf`, `x_tem` in tem, `x_ai` dùng AI.
- Quản trị: `a_staff` quản lý nhân viên.

Vai trò mẫu có sẵn để tích nhanh: Chỉ xem kho, Bán hàng, Thủ kho, Sắp hàng, Quản lý.

**Mời nhân viên:** chủ thêm Gmail → `invites/{email}`. Người đó mở app lần đầu, nhập tên → `members/{uid}`. App ghép email với lời mời rồi chuyển quyền sang `staff/{uid}`.

**Hai lớp mật mã:**

- Mật khẩu bảo mật của chủ (`secure/owner`: salt, iter, hash, PBKDF2-SHA256): hỏi khi xóa toàn bộ dữ liệu và các việc nguy hiểm.
- Mật mã thao tác (`pin/main`: cùng cách băm): khi chủ bật, mọi nút Sửa, Xóa, Hủy, Khôi phục đều hỏi mật mã. Sai 5 lần khóa 5 phút (đếm trên máy, localStorage). Nhập đúng thì miễn hỏi 30 giây.

**Lưu ý quan trọng:** phân quyền chi tiết hiện chỉ kiểm tra trên trình duyệt. Cơ sở dữ liệu chỉ chặn 7 đường dẫn (xem mục 5). Khi dựng server riêng, mọi quyền phải kiểm lại ở backend.

## 2. Module, chức năng và quy tắc nghiệp vụ

Thanh menu chính: Kho · Nhập/Xuất · Khách/nhà cc · Đơn hàng · Thanh toán · Báo cáo · Bàn giao · Nhân viên, cùng các nút ⚙️ Cài đặt, ❓ Hướng dẫn, 🎵 Tiện ích.

| Module | Chức năng chính | Nhóm dữ liệu |
| --- | --- | --- |
| Kho | Danh sách mã (ảnh, mã, tồn theo màu × size), tìm kiếm, chi tiết tồn từng dòng mã × màu × size, báo sắp hết, sửa số tồn, chia lại size | products, moves (adj) |
| Tạo / sửa mã | Mã, tên, giá bán, giá vốn, màu, size, nhiều ảnh, giá gia công theo công đoạn, tạo hàng loạt | products |
| Phiếu nhập / xuất | Nhập hàng, bán (tại cửa hàng / online / xuất khác), khách trả hàng (có/không nhập lại kho), trả hàng NCC; kèm thu/chi ngay trên phiếu; sửa, hủy phiếu tính lại kho và công nợ | moves, payments |
| Phiếu sắp hàng | Soạn hàng trước, không đổi tồn; bán xong chuyển thành phiếu bán | picks |
| Khách / NCC | Danh bạ chia nhóm: khách xưởng, khách từng chi nhánh, NCC hàng, NCC vải, NCC nguyên phụ liệu, đơn vị gia công. Nút + Thêm mới hỏi nhóm trước; ô chọn khách / NCC ở mỗi màn chỉ hiện đúng nhóm của màn đó. Công nợ; nợ đầu kỳ (theo kho tổng hoặc từng chi nhánh); nhập nợ cũ hàng loạt | partners, msup, munits |
| Màn công nợ chi tiết | Bấm ô công nợ ở màn Khách → danh sách người đang nợ / shop đang nợ của nhóm đó (khách xưởng, khách chi nhánh, NCC hàng, NCC vải, NCC NVL, tiền công gia công), mỗi người một dòng, có ô tìm theo tên, SĐT. Bấm một người → chia đôi: nửa trái các đơn mua / nhập (mã, số lượng, giá, thành tiền), nửa phải các lần trả, tổng công nợ ở cuối. Chỉ đọc, số nợ lấy từ đúng hàm công nợ của app | tính từ moves, payments, bmoves, bpays, matmv, msupay, mprod, mpay |
| Thanh toán | Lịch sử thu chi, ảnh chứng từ chuyển khoản, xuất PDF/Excel chứng từ | payments, proofs |
| Ảnh phiếu, hóa đơn | Thêm, xem, xóa ảnh trên mọi phiếu đã lưu, cả phiếu cũ: bán, nhập, thu chi, chi nhánh, sản xuất, chi phí, vốn, nhập vải, NVL, trả NCC, soạn hàng, trở hàng, cắt. Không đổi số liệu | proofs (khóa `slip_{loại}__{id}`) |
| Đơn hàng | Danh sách phiếu theo ngày, in hóa đơn khổ K80/K58, tem dán gói, PDF | moves |
| Sản xuất | Công đoạn Cắt → In, thêu → Nhà may → Giặt → Hoàn thiện → kho chính phẩm, thêm công đoạn tự tạo; chuyển giao thêm tùy chọn giữa các công đoạn; theo dõi hàng đang ở từng xưởng; tiền công, đền hàng hỏng; hao hụt; thừa hàng; hàng hỏng bán thanh lý hoặc từ thiện | mprod, munits, mpay, settings/stages |
| Phiếu cắt hàng, trở hàng | Phiếu cắt nháp (kho ảo CUT), báo cắt; phiếu trở hàng cho khách hoặc chi nhánh | cutords, ships |
| Vải và NVL | Mã NVL, mã vải (theo cây, theo màu), nhập, xuất dùng, trả NCC, bán lại, kiểm kê vải, định mức tiêu hao theo mã và theo màu, công nợ NCC | mats, matmv, bom, msup, msupay, matskip |
| Chi phí, đầu tư, vốn | Góp vốn, chi đầu tư, chi phí hoạt động (nhiều hạng mục một lần) | capital, settings/expmulti |
| Chi nhánh | Danh sách chi nhánh, tồn từng chi nhánh, phiếu chi nhánh, khách và công nợ chi nhánh, nhân viên chi nhánh | branches, bmoves, bpays |
| Báo cáo | Doanh thu, lãi lỗ theo giá vốn thực từng đợt, giá thành, báo cáo cắt vải, kết sổ cuối ngày, mã bán chạy sắp hết, tồn quỹ, vốn ban đầu, vốn thực tế, cảnh báo bán dưới giá thành | tính từ các nhóm trên |
| Đầu kỳ | Tồn quỹ đầu kỳ, nhập tồn hàng/NVL/vải đầu kỳ, điều chỉnh giảm tồn đầu kỳ (gõ số âm), nợ đầu kỳ. Xóa mã hàng, NVL, vải thì dòng tồn đầu kỳ của mã đó bị bỏ và Vốn ban đầu giảm theo; Xóa toàn bộ dữ liệu xóa cả tồn đầu kỳ và tồn quỹ đầu kỳ | settings/fundopen, settings/openstock, trường `nd` |
| Bàn giao | Chat nhóm theo ngày, thông báo khi phiếu cắt / trở hàng / sắp hàng thay đổi | chat, notifs, reads, nreads |
| Nhật ký hủy xóa | Mọi thứ bị xóa đều ghi lại, chủ khôi phục được | logs |
| Sao lưu | Tự động mỗi ngày, sao lưu tay, khôi phục, xóa toàn bộ, xuất Excel, nút ⬇ Tải toàn bộ dữ liệu (JSON) chỉ chủ shop | backups |
| Nhân viên | Mời, ghép, phân quyền, vai trò mẫu, thư mời PDF | invites, members, staff |
| Cài đặt | Đổi tên các mục, thông tin cửa hàng + logo, màu giao diện, ẩn mục, mặc định, ngôn ngữ, cỡ chữ | settings/app, settings/i18n_* |
| AI | Lệnh AI ở mọi ô tìm kiếm (mở đúng màn hình và điền sẵn), đính kèm ảnh/Excel cho AI, AI điền phiếu, trợ lý ❓ Hỏi AI, chỉ đường từng bước, dịch giao diện | dịch vụ AI của Claude |
| Tiện ích | Nghe nhạc, lối tắt Gmail, Zalo, Google Trang tính, Excel, Facebook | không |
| Bản nháp | Tự lưu việc đang làm dở trên máy (phiếu, sắp hàng, sản xuất, tạo mã) | localStorage |

### Quy tắc nghiệp vụ quan trọng

1. **Tồn kho theo màu × size.** `products.stock` là bảng `{"Màu__Size": số}`. Khóa có size rỗng (`"Đen__"`) là **SL tổng** chưa chia size.
2. **SL tổng và size chỉ ở một chỗ** (từ 16/12/2026). Mỗi mã + màu hoặc để ở ô SL tổng, hoặc chia theo size, không cả hai. Một phiếu không được ghi cả hai cho cùng màu. Phiếu cũ có trường `z0` (số lấy từ SL tổng) vẫn phải đọc đúng.
3. **Phiếu làm thay đổi tồn:** nhập `+`, bán và trả NCC `−`, khách trả `+` chỉ khi chọn nhập lại kho, sửa số tồn ghi số chênh. Bán vượt tồn thì chặn và báo dòng thiếu. Chi nhánh được âm tồn nhưng có cảnh báo.
4. **Không lưu phiếu có tổng số lượng 0.**
5. **Giá vốn trên mã** (`products.cost`) là bình quân gia quyền, cập nhật khi nhập có đơn giá: (tồn × giá cũ + tiền nhập) / (tồn + SL nhập). Mã có `costLock` thì giữ nguyên.
6. **Giá vốn trong báo cáo lãi lỗ là giá thực từng đợt, nhập trước xuất trước (FIFO).** Hàng sản xuất: tiền vải + NVL thực dùng + tiền công thực ở từng khâu của đúng số hàng đó, đi theo hàng qua các xưởng, vào kho rồi bán theo thứ tự nhập trước bán trước. Hàng mua hoặc tồn đầu kỳ dùng giá ghi trên phiếu. Phần này hiện tính lại toàn bộ trên trình duyệt mỗi lần xem (hàm `rcBuild`).
7. **Công nợ khách / NCC** = nợ đầu kỳ (khách chi nhánh có `ndBr` thì nợ đầu kỳ tính vào chi nhánh đó, không vào kho tổng) + Σ tiền phiếu theo dấu (bán `+`, khách trả `−`, nhập `−`, trả NCC `+`) − tiền thu + tiền chi. Số dương: họ nợ shop; số âm: shop nợ họ. Phiếu "xuất khác" tính 0 đồng.
8. **Sản xuất theo công đoạn nối tiếp.** Mặc định hàng từ một công đoạn giao sang công đoạn kế tiếp đang bật. Chủ có thể bật thêm đường chuyển giao tùy chọn giữa hai công đoạn bất kỳ (Cài đặt công đoạn → 🔀 Chuyển giao thêm), lưu trong `settings/stages.links` dạng `"a|b"`; Cắt chỉ giao đi, Hoàn thiện chỉ xuất về kho. Số hàng, tiền công, công nợ vẫn tính theo từng phiếu. Cắt và Hoàn thiện luôn có, Hoàn thiện luôn cuối. Công đoạn tự tạo chèn ở bất kỳ đâu trước Hoàn thiện, và tự có một nhà gia công cùng tên.
9. **Phiếu sản xuất** (`mprod.op`): `in` giao hàng cho xưởng, `move` xưởng trả / chuyển tiếp, `done` hoàn thiện xuất về kho (tự tạo phiếu nhập kho `moves` với `reason:'prod'`), `dmg` bán thanh lý hoặc từ thiện hàng hỏng. Số hàng một xưởng đang giữ = Σ dòng giao tới (`to`) − Σ dòng xưởng đó trả ra (`from`). Đích đặc biệt: `KHO` kho chính phẩm, `LOSS` hao hụt/hàng lỗi, `CUT` phiếu cắt nháp.
10. **Tiền công xưởng còn nợ** = Σ tiền công trên phiếu xưởng trả hàng + nợ đầu kỳ − đã trả (`mpay`). Khoản đền hàng hỏng ghi `mpay` với `kind:'pen'`, không tính vào tồn quỹ.
11. **NVL:** khi mua, giá NVL thành bình quân gia quyền; có quy đổi đơn vị mua và đơn vị dùng (`per`). Khi báo cắt hoặc giao nhà may, app tự trừ NVL theo định mức (`bom`, thêm định mức theo màu `cmats`) và ghi phiếu `matmv type:'use'`.
12. **Tồn quỹ** (tách tiền mặt và chuyển khoản) = tồn quỹ đầu kỳ + thu − chi từ: thu chi khách/NCC, thu chi chi nhánh, trả tiền công (trừ khoản đền), trả NCC NVL, tiền đã trả khi mua NVL, góp vốn (cộng) và chi phí/đầu tư đã trả (trừ).
13. **Đầu kỳ không phải doanh thu hay chi phí.** Nợ đầu kỳ (trường `nd` trên hồ sơ khách, NCC, xưởng), tồn quỹ đầu kỳ và tồn hàng đầu kỳ chỉ cộng vào công nợ, tồn quỹ, tồn kho; không vào lãi lỗ.
14. **Chi nhánh:** tồn chi nhánh không lưu sẵn mà tính từ các phiếu `bmoves`. Chuyển hàng đi chi nhánh không tính doanh thu, chỉ số lượng và phí vận chuyển (phí ghi thành chi phí "Chuyển hàng chi nhánh" đã trả).
15. **Xóa:** phiếu cắt, trở hàng, chi nhánh, phiếu chi nhánh và thu nợ chi nhánh xóa mềm (`status:'deleted'`). Các loại khác xóa thật nhưng ghi bản sao vào `logs` để khôi phục.
16. **Sửa phiếu** thì tính lại kho, giá vốn và thanh toán đi kèm theo số mới.

## 3. Mô hình dữ liệu

Cơ sở dữ liệu hiện tại là dạng tài liệu: mỗi "collection" là một nhóm, mỗi tài liệu có `id` (tự sinh, trừ chỗ ghi khác). Thời gian lưu là số mili giây (epoch ms). Hầu hết tài liệu có `by` (uid người tạo), `byName`, `at`; nhiều loại có `editedAt`, `editedBy`, `hist` (lịch sử sửa). Danh sách trường dưới đây suy ra từ chỗ code ghi dữ liệu, có thể thiếu trường phụ.

| Nhóm (collection) | Khóa | Trường chính | Quan hệ |
| --- | --- | --- | --- |
| products | mã hàng | code, name, price, cost, costLock, costPrev, minStock, colors[], sizes[], images[] (id ảnh), imageId, stock {"Màu__Size": số}, mrates {may, ht, giat:{màu:giá}, col}, createdAt, updatedAt | được moves, mprod, bom, bmoves tham chiếu qua `code` |
| moves | tự sinh | type in/out/ret/rets/adj, reason store/online/other/init/prod, partner, restock, note, lines[{code, color, size, qty, unit, cost, z0?}], by, byName, at, editedAt | partner → partners; payments.move → moves |
| payments | tự sinh | partner, amount, method cash/transfer, dir in/out, move, note, by, at | → partners, moves |
| partners | tự sinh | kind customer/supplier, name, phone, address, bank, note, branch (id chi nhánh: khách thuộc chi nhánh đó; trống: khách xưởng), nd, ndBr (nợ đầu kỳ thuộc chi nhánh), ndAt, ndNote, ndH, createdAt | |
| picks | tự sinh | lines, partner, status open/done, moveId, doneAt, by, at | → moves khi bán xong |
| munits | tự sinh | stage (cat/theu/may/giat/ht hoặc khóa công đoạn tự tạo), name, phone, note, auto, nd… | xưởng, tổ cắt, đơn vị gia công |
| mprod | tự sinh | op in/move/done/dmg, stage, from (munit hoặc CUT), lines[{code, color, size?, qty, to, rate, wage, rc}], extra[], wage, wlog, moveId, br, kind/total/partner (khi dmg), note | → munits, products, moves |
| mpay | tự sinh | unit, amount, method, kind (pen = đền), prod, lines, note | → munits, mprod |
| cutords | tự sinh | lines, fabs, fper, fcol, status open/…/deleted, prev, hist | phiếu cắt nháp |
| ships | tự sinh | lines, partner, br, fee, status, dist, picks[], hist | trở hàng cho khách hoặc chi nhánh |
| mats | mã NVL / mã vải | code, name, unit, buyUnit, per, price, lastPrice, pricePrev, stock, minStock, norm, normAuto, fab (true = vải), colors, imgs, note | |
| matmv | tự sinh | type buy/use, lines[{mat, qty, price}], supplier, supId, method, paid, pays[], prod, bycode, auto, loss, fle, note | → mats, msup, mprod |
| bom | mã hàng | mats[{mat, qty}], cmats {màu:[{mat, qty}]}, wage, other, lock | định mức NVL của một mã |
| msup | tự sinh | name, phone, addr, note, fab, nd… | NCC vải, NCC NVL |
| msupay | tự sinh | sup, supName, amount, method, note, at | → msup |
| matskip | mã hàng | at, by | mã được đánh dấu không dùng NVL |
| capital | tự sinh | kind cap/inv/exp, cat (hạng mục), amount, method, paid, pays, note, at | |
| branches | tự sinh | name, phone, addr, note, staff[uid], emails[], status, hist | |
| bmoves | tự sinh | br, type in/out/ret/back/wsh/xin/xout, partner, lines, restock, dest, unit, note, mdoc, mdata, status, hist | → branches, partners, mprod (khi gửi lại xưởng) |
| bpays | tự sinh | br, partner, amount, method, dir, bmove, note, status | → branches, bmoves |
| proofs | `{col}__{id}` | col, id, imgs[] (id ảnh), at, editedAt | ảnh chứng từ thu chi (col là tên nhóm, ví dụ `payments__abc`); ảnh phiếu dùng col `slip_{nhóm phiếu}` (ví dụ `slip_moves__abc`) |
| chat | tự sinh | text, by, name, role owner/staff, pick, at | |
| notifs | tự sinh | kind, ref, act, text, to[], by, byName, at | |
| reads / nreads | uid | chat / at: mốc đã xem | |
| logs | tự sinh | kind, title, detail, data (bản sao đã xóa), restoredAt, restoredBy | |
| backups | tự sinh | assetId, url, at, kind auto/manual/before-reset/before-restore, counts | file JSON nằm ở kho file |
| staff | uid | rights{31 quyền}, levels, perms, updatedAt | |
| members | uid | name, email, role, joinedAt, seenAt | |
| invites | email | email, name, rights, levels, perms, at | |
| meta/owner | cố định | uid, name | |
| secure/owner | cố định | salt, iter, hash, at | chỉ chủ đọc, ghi |
| pin/main | cố định | salt, iter, hash, at, by | mọi người đọc, chủ ghi |
| settings/app | cố định | names, shop{name, addr, phone, logo}, theme, hide{views, types}, def{method, colors, sizes} | |
| settings/stages | cố định | list[{k, name, ic, c}], order[], off[], links["a\|b"], at, by, byName | công đoạn tự tạo, thứ tự, công đoạn tắt, đường chuyển giao thêm |
| settings/fundopen | cố định | rows[{at, cash, bank, note}] (suy ra) | tồn quỹ đầu kỳ |
| settings/openstock | cố định | rows[{k, val, adj…}] (suy ra) | tồn đầu kỳ |
| settings/expmulti | cố định | cats, emps, wd | mẫu chi phí nhiều hạng mục |
| settings/i18n_en, i18n_zh | cố định | map {chữ Việt: bản dịch} | |

**Ảnh và file:** ảnh sản phẩm, ảnh vải, ảnh chứng từ, logo và file sao lưu được tải lên kho file của Claude. Tài liệu chỉ giữ `id` ảnh; ảnh hiển thị qua đường dẫn `/_blob/{id}`.

**Gợi ý khi chuyển sang CSDL quan hệ** (ví dụ PostgreSQL): tách các mảng `lines` thành bảng dòng phiếu riêng; tách `products.stock` thành bảng tồn (mã, màu, size, số lượng) với size rỗng là SL tổng; giữ `id` cũ làm khóa để dữ liệu chuyển sang khớp.

## 4. Cấu trúc code hiện tại

Toàn bộ app nằm trong một file `index.html`:

- Dòng 1–294: CSS chính, font Be Vietnam Pro từ Google Fonts. Nhiều đoạn CSS khác được chèn rải rác trong script ở các đợt sửa sau.
- Dòng 294–500: khung HTML các màn hình `#v-kho`, `#v-phieu`, `#v-khach`, `#v-them`, `#v-don`, `#v-tien`, `#v-baocao`, `#v-nhac`, `#v-chat`, `#v-nhanvien`, thanh menu `#nav`, hộp thoại `#sh`, `#sh2`.
- Dòng 519–8380: một khối `<script>` duy nhất, khoảng 1,4 MB JavaScript.

Các phần chính trong script (theo chú thích trong code):

| Dòng (xấp xỉ) | Phần |
| --- | --- |
| 500–660 | Hằng số, biến toàn cục, phân quyền, công nợ |
| 662–1170 | Kho, chi tiết tồn, trợ lý AI, đính kèm ảnh/Excel, AI sửa phiếu và form |
| 1171–1450 | Nghe nhạc, Bàn giao, Nhật ký hủy xóa, Sao lưu / khôi phục / xóa, xuất Excel, hóa đơn, PDF |
| 1446–1730 | AI ở ô tìm kiếm, xác nhận và lưu phiếu (`apply`, `applyEdit`, `stockApply`) |
| 1728–2560 | Sản xuất, chi phí / đầu tư / NVL / định mức |
| 2554–3100 | Phiếu sắp hàng, Khách / NCC, Thanh toán, Đơn hàng, In tem, Tạo / sửa mã, Báo cáo, Nhân viên, giọng nói |
| 3092–3350 | AI bận thì chuyển lệnh sang app AI khác; ghi tiền cập nhật tức thì; lớp `liveDb` |
| 3350–4080 | Theo dõi xưởng, công nợ tổng, hàng hỏng, thanh lý, phiếu cắt, trở hàng, chi nhánh, kết sổ cuối ngày |
| 4160–5100 | Tiêu hao theo màu, vải (nhập, từng cây, kiểm kê, trả, bán), giá thành |
| 5100–6800 | Trang chủ, thông báo, size theo màu, đơn vị gia công, mật mã thao tác, chứng từ chuyển khoản, Hướng dẫn, Hỏi AI, chỉ đường, lệnh ghim |
| 6794–7888 | Sửa lỗi sau chạy thử, báo cáo cắt vải, nợ đầu kỳ, chi phí nhiều hạng mục, giá vốn FIFO, tồn quỹ, tồn quỹ đầu kỳ, tồn đầu kỳ, vốn ban đầu, vốn thực tế, công đoạn tự tạo |
| 7889–8071 | Công đoạn tự tạo, chuyển giao thêm giữa công đoạn |
| 8072–8104 | SL tổng và size |
| 8105–8174 | Màn công nợ chi tiết (danh sách người nợ, chi tiết chia đôi) |
| 8175–8380 | Ảnh phiếu, hóa đơn; khởi động: kết nối dữ liệu, đăng ký nghe thay đổi từng nhóm; bản nháp, Cài đặt, đa ngôn ngữ |
| 1290–1400 | Sao lưu (`BK_COLS`, `BK_CFG`), Tải toàn bộ dữ liệu JSON (`XJ_COLS`, `xjAssets`) |

**Đặc điểm cần biết:**

- Code được thêm dần qua nhiều đợt. Nhiều hàm được "bọc" lại ở phần sau (`{const _x=fn; fn=function(){…}}`), nên hành vi thật của một hàm có thể nằm ở nhiều chỗ trong file.
- Tên biến rất ngắn (`P` mã hàng, `MV` phiếu, `PY` thanh toán, `PA` khách/NCC, `MP` phiếu sản xuất, `MU` xưởng, `MATS`, `MMV`, `BOM`, `BRS`, `BM`, `BPY`…). Toàn bộ dữ liệu được tải về máy và giữ trong bộ nhớ; báo cáo, công nợ, tồn chi nhánh, giá vốn FIFO đều tính trên trình duyệt.
- Không có máy chủ riêng, không có API. Ghi dữ liệu trực tiếp từ trình duyệt; cập nhật tồn kho dùng khóa ngắn (`ref.acquire`) rồi đọc, tính, ghi lại, không phải giao dịch (transaction) thật.

**Thư viện ngoài** (tải từ CDN khi cần): html2canvas 1.4.1 và jsPDF 2.5.1 (xuất PDF, tem, hóa đơn), pdf.js 3.11.174 (đọc PDF đính kèm cho AI), SheetJS xlsx 0.18.5 (đọc và xuất Excel). Lưu trên máy: localStorage cho bản nháp, cài đặt máy, ngôn ngữ, cỡ chữ, đếm sai mật mã.

**Khuyến nghị:** khó chép nguyên file lên host khác vì app phụ thuộc vào các dịch vụ của Claude (mục 5). Có hai hướng:

- **Hướng A – nhanh:** giữ nguyên giao diện, viết một lớp thay thế (shim) cho `window.claude` gọi về backend riêng. Ít sửa giao diện, nhưng vẫn mang theo cấu trúc code khó bảo trì và logic nằm ở trình duyệt.
- **Hướng B – bền:** viết lại có cấu trúc (frontend chia module, backend có API, logic tồn kho, giá vốn, công nợ, phân quyền chuyển lên server), dùng file hiện tại làm bản đặc tả sống để đối chiếu.

## 5. Phụ thuộc vào Claude và đề xuất thay thế

App lấy 6 dịch vụ qua `claude.use(...)`. Không có `window.claude` thì app chỉ hiện "Hãy mở ứng dụng này trên claude.ai".

| Dịch vụ | Dùng ở đâu | Hàm đang gọi | Đề xuất thay bằng |
| --- | --- | --- | --- |
| `db` – cơ sở dữ liệu | Mọi dữ liệu (34 nhóm ở mục 3) | `collection`, `doc`, `get`, `set`, `update`, `delete`, `add`, `orderBy`, `onSnapshot` (nghe thay đổi thời gian thực), `acquire` (khóa ngắn) | Lựa chọn 1: Firebase Firestore, API gần như giống hệt, sửa ít nhất. Lựa chọn 2: Supabase (PostgreSQL + Realtime + Auth + Storage), code đã có ghi chú chuẩn bị cho hướng này. Lựa chọn 3: backend tự viết (Node.js/NestJS, Laravel, .NET…) + PostgreSQL/MySQL + WebSocket. Cập nhật tồn kho nên chạy trong transaction ở server |
| `user` – đăng nhập và vai trò | Xác định chủ, người sửa, quyền ghi, tên, email; danh sách hồ sơ nhân viên | `id()`, `isOwner()`, `canEdit()`, `can('data.write')`, `me()` (tên, email), `profiles(ids)` | Đăng nhập riêng: email + mật khẩu, đăng nhập Google, hoặc số điện thoại + OTP. Cần bảng người dùng có cờ chủ shop; quyền đọc từ `staff` |
| `assets` – lưu file | Ảnh sản phẩm, vải, chứng từ, logo, file sao lưu JSON | `upload(blob)` trả `{id, url}`, `delete(id)`; ảnh xem qua `/_blob/{id}` | Kho file S3 / Cloudflare R2 / Supabase Storage / Firebase Storage, hoặc thư mục trên máy chủ. Thay đường dẫn `/_blob/{id}` bằng URL thật |
| `sample` – AI | Lệnh AI ở ô tìm kiếm, AI điền phiếu, điền form tạo mã, nhập vải từ ảnh, nhập nợ cũ từ ảnh sổ, trợ lý Hỏi AI (trả lời dạng stream, có gọi công cụ), dịch giao diện | `sample(messages, {onText, tools, images, modelTier})`, `sample.json(prompt, {images, modelTier})` trả về JSON | Gọi API của một nhà cung cấp AI (Anthropic, OpenAI, Google…) **từ backend**, không để khóa API trên trình duyệt. Prompt và định dạng JSON mong đợi đã nằm sẵn trong code. Nếu tạm chưa có AI: tắt nút AI, app vẫn dùng tay được (đã có sẵn đường "AI bận → chép lệnh sang ChatGPT, Gemini…") |
| `dictation` – nói thành chữ | Nút 🎤 ở ô lệnh | `start()`, `stop()` | Web Speech API của trình duyệt (Chrome hỗ trợ tiếng Việt) hoặc dịch vụ nhận dạng giọng nói |
| `downloads` – lưu file về máy | Xuất PDF, Excel, tem, thư mời, ảnh lệnh AI | `save({filename, data})` | Tải xuống thông thường của trình duyệt (`<a download>` với Blob URL) |

**Quy tắc truy cập dữ liệu đang khai báo** (chỉ 7 dòng, còn lại theo mặc định: người được chia sẻ đọc, người có quyền sửa thì ghi):

| Đường dẫn | Ai đọc | Ai ghi |
| --- | --- | --- |
| staff | người xem | quản trị |
| members | người xem | quản trị |
| members/{chính mình} | người xem | người dùng (tự ghi hồ sơ của mình) |
| backups | chủ | chủ |
| invites | người xem | quản trị |
| secure | chủ | chủ |
| pin | người xem | chủ |

Trên server riêng cần làm đầy đủ hơn: mỗi API kiểm 31 quyền ở mục 1, nhân viên chi nhánh chỉ được đọc ghi dữ liệu chi nhánh mình, chỉ chủ được sao lưu, khôi phục, xóa toàn bộ, đặt mật khẩu.

**Các thứ khác chỉ chạy được trên claude.ai:** đường dẫn app ghi cứng `https://claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr` (dùng trong thư mời và Excel), cần đổi sang tên miền mới. Lối tắt sang ChatGPT, Gemini, Copilot, Perplexity, Grok, DeepSeek, Gmail, Zalo, YouTube chỉ là liên kết mở tab mới, giữ được.

## 6. Chuyển dữ liệu cũ

Dữ liệu thật đang nằm trong CSDL của artifact trên claude.ai. Có ba cách lấy ra, xếp theo mức đầy đủ:

1. **Nút ⬇ Tải toàn bộ dữ liệu (JSON)** (chủ shop, ⚙️ Cài đặt → Sao lưu). Đây là đường chính để chuyển dữ liệu. File `kamyhome-toan-bo-du-lieu-YYYY-MM-DD.json`:
   ```json
   {"v":1, "kind":"full-export", "app":"kamyhome", "at":1797500000000, "by":"uid", "link":"…",
    "cols": {"products":[{"id":"A01","data":{...}}], "settings":[...], ...},
    "counts": {"products":120, ...},
    "missing": [], "skipped": ["secure","pin"], "note":"…",
    "assets": [{"id":"…", "url":"/_blob/…", "refs":["products/A01.images"]}]}
   ```
   Gồm mọi nhóm ở mục 3: 21 nhóm của bản sao lưu cùng settings, staff, members, invites, logs, notifs, proofs, reads, nreads, backups, meta. **Không gồm** `secure` và `pin` (chỉ có mã băm mật khẩu, mật mã), nên đặt lại trên hệ thống mới. `missing` liệt kê nhóm không đọc được lúc xuất (nếu có). `assets` liệt kê mọi id ảnh, file tìm thấy trong dữ liệu (ảnh mã hàng, ảnh vải, ảnh chứng từ, ảnh phiếu, logo, file sao lưu) kèm chỗ dùng; file ảnh không nằm trong JSON.
2. **Bản sao lưu JSON trong app** (tự động mỗi ngày, hoặc Sao lưu ngay). Định dạng `{v, at, cols, cfg}`: 21 nhóm matskip, capital, msup, msupay, mats, matmv, bom, products, moves, payments, partners, chat, picks, munits, mprod, mpay, cutords, ships, branches, bmoves, bpays, cùng `cfg` gồm `settings/openstock` (tồn đầu kỳ) và `settings/fundopen` (tồn quỹ đầu kỳ). Không gồm cài đặt khác, nhân viên, nhật ký, ảnh chứng từ. Chỉ dùng để khôi phục bên trong app.
3. **Xuất Excel** (Sao lưu → Xuất ra Excel). Để người xem, không đủ để chuyển dữ liệu (thiếu sản xuất, vải, NVL, chi phí, chi nhánh).

**Cách làm:** chủ shop bấm Tải toàn bộ dữ liệu ngay trước ngày chuyển, gửi file cho bên IT; IT viết script đọc `cols` và nhập vào CSDL mới, giữ `id` cũ, rồi so `counts` với số bản ghi đã nhập.

**Ảnh:** dữ liệu chỉ chứa `id` ảnh; danh sách đầy đủ nằm ở `assets` trong file JSON. Cần tải từng ảnh qua `url` (`/_blob/{id}`) khi đang đăng nhập claude.ai (chưa có chức năng tải ảnh hàng loạt, phải viết thêm script), đưa lên kho file mới và thay `id` bằng đường dẫn mới, hoặc giữ `id` và đặt file mới cùng tên.

**Người dùng:** uid Claude không dùng lại được. Cần tạo lại tài khoản cho chủ và nhân viên trên hệ thống mới, rồi ánh xạ uid cũ → người dùng mới cho các trường `by`, `staff`, `members`, `branches.staff`, `reads`. Email trong `invites`, `members` giúp ghép.

**Mật khẩu bảo mật và mật mã thao tác** lưu dạng băm PBKDF2 nên chuyển nguyên được nếu giữ cách băm; đơn giản hơn là đặt lại trên hệ thống mới.

**Thứ tự nhập đề xuất:** settings, branches, partners, msup, munits, mats, products, bom, matskip → capital, matmv, msupay → moves, payments, picks, cutords, mprod, mpay, ships, bmoves, bpays → chat, logs, proofs, notifs → người dùng, staff. Sau khi nhập, so tổng: số mã, tổng tồn, công nợ từng khách, tồn quỹ, lãi lỗ một tháng mẫu phải khớp với app cũ.

## 7. Kiến trúc và các bước triển khai đề xuất

Đây là đề xuất để bạn và bên IT chọn, không bắt buộc công nghệ nào.

**Kiến trúc đề xuất (hướng B):** trình duyệt / điện thoại (web app, có thể cài như app – PWA) gọi API qua HTTPS. Backend xử lý đăng nhập, phân quyền, nghiệp vụ (tồn kho, giá vốn, công nợ), gọi AI. CSDL lưu dữ liệu, kho file lưu ảnh. Kênh thời gian thực (WebSocket hoặc Realtime của Supabase/Firebase) báo các máy khác khi có thay đổi.

| Lớp | Phương án gợi ý |
| --- | --- |
| Frontend | Giữ HTML/JS hiện tại (hướng A) hoặc viết lại bằng React / Vue / Svelte (hướng B) |
| Backend + CSDL | Supabase (PostgreSQL) · Firebase (Firestore) · Node.js/NestJS hoặc Laravel + PostgreSQL/MySQL |
| Đăng nhập | Email + mật khẩu, Google, hoặc số điện thoại OTP |
| File | Supabase Storage / Firebase Storage / S3 / R2 |
| AI | API của nhà cung cấp AI gọi từ backend |
| Hosting | VPS (Việt Nam hoặc Singapore), Vercel/Netlify cho frontend, kèm tên miền riêng và HTTPS |

**Các bước:**

1. Chốt hướng A hoặc B, chốt CSDL và hosting, đăng ký tên miền.
2. Dựng môi trường thử: CSDL, kho file, đăng nhập.
3. Viết lớp dữ liệu và API theo mục 3 và mục 5, kèm phân quyền ở server.
4. Chuyển phần tính tồn kho, giá vốn, công nợ, tồn quỹ lên server (hướng B), hoặc viết shim `window.claude` (hướng A).
5. Thay AI, giọng nói, tải file theo bảng mục 5.
6. Chủ shop bấm ⬇ Tải toàn bộ dữ liệu (JSON) trên kamyhome cũ (nút đã có); IT viết script nhập và tải ảnh theo `assets`; chạy thử nhập trên bản sao dữ liệu.
7. Chạy checklist kiểm thử (mục 8) trên dữ liệu thử, sau đó trên bản sao dữ liệu thật; đối chiếu số với app cũ.
8. Chốt ngày chuyển: ngừng ghi trên app cũ, xuất lần cuối, nhập, kiểm số, mở app mới cho nhân viên.
9. Giữ app cũ ở chế độ chỉ xem thêm một thời gian để đối chiếu.

## 8. Checklist kiểm thử

**Đăng nhập và quyền**

- [ ] Chủ shop vào được mọi màn hình; nhân viên chỉ thấy đúng mục được tích.
- [ ] Nhân viên không có quyền ghi bị từ chối ở server, kể cả khi gọi API trực tiếp.
- [ ] Nhân viên chi nhánh chỉ thấy và bán hàng chi nhánh mình.
- [ ] Mời nhân viên bằng Gmail, người đó đăng nhập lần đầu được ghép đúng quyền.
- [ ] Mật mã thao tác hỏi ở mọi nút Sửa / Xóa / Hủy / Khôi phục; sai 5 lần khóa 5 phút.

**Kho và phiếu**

- [ ] Tạo mã có màu, size, nhiều ảnh; tạo hàng loạt.
- [ ] Nhập hàng có đơn giá: tồn tăng, giá vốn bình quân đúng công thức.
- [ ] Bán vượt tồn bị chặn; hai máy bán cùng lúc không làm sai tồn.
- [ ] Mã để ở SL tổng không cho ghi theo size và ngược lại; phiếu cũ có `z0` hiện đúng.
- [ ] Khách trả hàng có và không nhập lại kho; trả hàng NCC.
- [ ] Sửa phiếu, hủy phiếu: tồn, giá vốn, công nợ, thanh toán tính lại đúng; khôi phục từ nhật ký.
- [ ] Phiếu sắp hàng không đổi tồn; bán xong đánh dấu xong.
- [ ] Không lưu được phiếu số lượng 0.

**Công nợ và tiền**

- [ ] Công nợ khách, NCC đúng sau bán, nhập, thu, chi, nợ đầu kỳ.
- [ ] Tồn quỹ tiền mặt và chuyển khoản khớp app cũ ở cùng ngày.
- [ ] Ảnh chứng từ chuyển khoản lưu và xem lại được; xuất PDF / Excel chứng từ.
- [ ] Màn công nợ chi tiết: bấm từng ô công nợ ra đúng danh sách nhóm; tìm theo tên, SĐT; chi tiết hai nửa (mua / nhập và đã trả) và số còn nợ khớp số ở màn Khách.
- [ ] Khách, NCC chia đúng nhóm: + Thêm mới hỏi nhóm; ô chọn ở màn bán kho tổng, bán chi nhánh, nhập hàng, nhập vải, nhập NVL, gia công chỉ hiện đúng nhóm.
- [ ] Nợ đầu kỳ của khách chi nhánh (`ndBr`) chỉ tính vào chi nhánh đó.
- [ ] Ảnh phiếu, hóa đơn: thêm, xem, xóa ảnh trên phiếu cũ mọi loại; số liệu không đổi.

**Sản xuất, vải, NVL**

- [ ] Báo cắt → giao in thêu → nhà may → giặt → hoàn thiện → về kho; số hàng đang ở từng xưởng đúng.
- [ ] Không giao vượt công đoạn kế tiếp; công đoạn tự tạo chèn đúng chỗ, Hoàn thiện luôn cuối.
- [ ] Chuyển giao thêm: bật đường giữa hai công đoạn thì phiếu giao chọn được đích đó; tắt thì không còn.
- [ ] Hao hụt, thừa hàng, đền hàng hỏng, thanh lý, từ thiện.
- [ ] Tiền công và nợ xưởng đúng; trả tiền công.
- [ ] NVL và vải tự trừ theo định mức (cả theo màu); giá NVL bình quân khi mua; kiểm kê vải.

**Chi nhánh**

- [ ] Chuyển hàng đi chi nhánh: kho chính giảm, chi nhánh tăng, phí vận chuyển vào chi phí.
- [ ] Bán, khách trả, trả về kho, gửi lại xưởng, nhập khác, xuất khác ở chi nhánh; công nợ khách chi nhánh.

**Báo cáo**

- [ ] Lãi lỗ một tháng mẫu khớp app cũ (giá vốn FIFO từng đợt).
- [ ] Giá thành, báo cáo cắt vải, kết sổ cuối ngày, vốn ban đầu, vốn thực tế khớp app cũ.
- [ ] Xóa mã hàng, NVL, vải thì Vốn ban đầu giảm theo; điều chỉnh giảm tồn đầu kỳ bằng số âm.

**Khác**

- [ ] Sao lưu tự động mỗi ngày, sao lưu tay, khôi phục, xóa toàn bộ (cần mật khẩu bảo mật).
- [ ] Xuất Excel, PDF, in hóa đơn K80/K58, tem.
- [ ] Bàn giao: tin nhắn, thông báo, chấm đỏ chưa xem trên máy khác.
- [ ] AI: lệnh ở ô tìm kiếm mở đúng màn hình điền sẵn; AI điền phiếu từ ảnh; Hỏi AI; khi AI lỗi app vẫn dùng tay được.
- [ ] Cài đặt, đổi tên mục, ẩn mục, ngôn ngữ, cỡ chữ; bản nháp tự lưu khi tải lại trang.
- [ ] Dùng tốt trên điện thoại (Chrome Android, Safari iPhone) và máy tính.
- [ ] Tải toàn bộ dữ liệu: chỉ chủ thấy nút; file có đủ nhóm, `counts` khớp số bản ghi; không có `secure`, `pin`.
- [ ] Sau khi chuyển dữ liệu: số mã, tổng tồn, công nợ từng khách, tồn quỹ khớp app cũ.

## 9. Điểm suy ra, chưa chắc

- Danh sách trường của từng nhóm (mục 3) đọc từ các chỗ code ghi dữ liệu; tài liệu cũ có thể có trường không còn dùng, hoặc thiếu trường phụ. Nên kiểm lại trên bản xuất dữ liệu thật.
- Các trường dòng trong `settings/fundopen` và `settings/openstock` đọc từ code; nên kiểm lại trên file Tải toàn bộ dữ liệu.
- Phép tính giá vốn FIFO (`rcBuild`) rất dài; mục 2 chỉ tóm tắt nguyên tắc. Bên IT nên chuyển nguyên logic và đối chiếu số trên dữ liệu thật.
- Chưa đọc hết mọi nhánh của trợ lý AI và các prompt; prompt nằm trong code, chép sang backend khi làm.
- Tài liệu chỉ nói về kamyhome. App Kamyshop không nằm trong phạm vi này.
- Khi viết tài liệu chỉ đọc bản sao dữ liệu thật để chạy thử nút Tải toàn bộ dữ liệu, không ghi gì vào dữ liệu thật.
