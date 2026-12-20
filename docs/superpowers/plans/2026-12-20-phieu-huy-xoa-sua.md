# Mục "Phiếu đã hủy, xóa, sửa" trong Cài đặt (CR-015) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một chỗ duy nhất để tra phiếu đã hủy, đã xóa, đã sửa theo ngày, khôi phục hoặc mở sửa lại.

**Architecture:** Server gom ba nguồn đang có (`logs`, phiếu chuyển `cancel`, `audit`) thành một danh sách đã lọc quyền, qua hàm thuần ở `local/slips.mjs`. Từ bản này mỗi lần người dùng sửa phiếu, dòng lịch sử giữ nguyên cả bản trước khi sửa. Khôi phục, sửa lại dùng đúng hàm của app, không viết lại cách tính tồn, công nợ, quỹ.

**Tech Stack:** Node ≥ 20, `mysql2` đang có, không thêm thư viện.

**Spec:** `change_requests/2026-12-20-muc-phieu-huy-xoa-sua-trong-cai-dat.md`

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống. Mỗi chuỗi HTML_FIXES khớp đúng một lần.
- Không đổi cấu trúc bảng; SQL chạy được MySQL 8 và MariaDB.
- Không đổi công thức tồn, giá vốn, công nợ, quỹ, lãi.
- Quyền chặn ở server. Không đụng `local/data`, container MySQL, cổng 8091.
- Chữ giao diện tiếng Việt, không dùng từ "mình". Làm trên nhánh tách từ `dev`, không push.
- Test giao diện mới chạy ở 390 px và 1440 px. 14 ca lỗi cũ đã biết không tính.

## Quyết định

| Việc | Chốt |
| --- | --- |
| Thẻ **Đã hủy** | Phiếu kho hủy (`logs.kind = move`), phiếu chuyển hàng `cancel` |
| Thẻ **Đã xóa** | Các loại còn lại trong `logs`, kể cả mã hàng, khách, NVL: Nhật ký hủy, xóa chuyển hẳn về đây nên không được mất loại nào |
| Thẻ **Đã sửa** | Lịch sử có người sửa (không tính app tự cập nhật) của `moves, bmoves, payments, bpays, capital, matmv, picks, cutords, ships, mprod, mpay, msupay` |
| Lọc ngày | Theo lúc hủy, xóa, sửa. Ngày phiếu hiện ở từng dòng |
| Bản cũ của phiếu sửa | Trường `was` trong dòng `audit`, đủ mọi dòng hàng; quá 200.000 ký tự thì không lưu. `GET /api/audit` không trả `was` |
| Mở để sửa | `moves, bmoves, payments, capital, matmv, picks, cutords, ships`. Loại khác chỉ xem bản cũ và mới |
| Khôi phục | Admin, Chủ shop. Người khác bị server từ chối, kể cả nút Khôi phục cũ trong từng phiếu |
| `logs` | Hiện gửi cho mọi nhân viên khi mở app (có giá vốn). Từ bản này chỉ Admin, Chủ shop nhận; người khác đọc qua API đã lọc |

## Review Focus

- Phiếu 40 dòng hàng bị sửa: bản cũ phải hiện đủ 40 dòng, không phải 10.
- Phiếu đã khôi phục từ chỗ khác (nút cũ trong phiếu): ở đây phải ghi "Đã khôi phục", không cho khôi phục lần hai.
- Khôi phục phiếu bán khi kho không còn đủ: báo mã thiếu, tồn, công nợ, quỹ giữ nguyên.
- Nhân viên có quyền xem lịch sử nhưng không có quyền xem giá vốn: không thấy giá vốn ở bản cũ, kể cả gọi thẳng API.
- Mở bản cũ để sửa khi phiếu đã bị xóa sau đó: báo phiếu đã xóa, chỉ sang thẻ Đã xóa, không tạo phiếu mới.

## File Structure

| File | Việc |
| --- | --- |
| `local/slips.mjs` (mới) | Gom, lọc, chuẩn hóa danh sách. Hàm thuần |
| `local/audit-view.mjs` | `viewAudit` lọc cả `was` |
| `local/server.mjs` | Lưu `was`; `GET /api/slips`, `GET /api/slips/one`; chặn khôi phục; quyền đọc `logs`; HTML_FIXES |
| `local/rename.mjs` | Nhận thêm `moves` |
| `local/kamy-phieu.js` (mới) | Màn hình, `window.kpPhieu.open(tab)` |
| `local/kamy-patch.js` | Câu cảnh báo khi xóa lịch sử |
| `test/slips.test.mjs`, `test/slips-api.test.mjs`, `test/ui/o-phieu.mjs` (mới) | Test |

---

### Task 1: Đổi mã không làm đầy thẻ Đã sửa

**Files:** Modify `local/rename.mjs`, `local/server.mjs` (HTML_FIXES `chuyen_hang`); Test `test/rename.test.mjs`, `test/ui/a-kho.mjs`

**Interfaces:** Produces: mọi lần đổi mã, kể cả phiếu kho, ghi lịch sử với `auto: 1`.

- [ ] Test trong `rename.test.mjs`: thêm `"moves"` vào danh sách nhóm của ca đầu. Chạy, thấy đỏ.
- [ ] Thêm `"moves"` vào `COLLS`; HTML_FIXES bỏ vòng lặp của app ghi `db.doc('moves/'+m.id).update({lines})` trong `saveProduct` (để lại thì hoán đổi tên hai màu bị đổi hai lần).
- [ ] KHO-04, KHO-41 đạt; thêm KHO-42: hoán đổi tên màu Đen và Trắng, phiếu cũ đúng màu mới. Commit.

### Task 2: Giữ đủ bản trước khi sửa

**Files:** Modify `local/server.mjs` (`audit`), `local/audit-view.mjs`; Test `test/audit.test.mjs`, `test/audit-view.test.mjs`

**Interfaces:** Produces: `e.was: string` (JSON cả bản ghi cũ) khi `op === "edit"`, không `auto`, `c` thuộc `SLIPS`. `export const SLIPS: Set<string>` ở `local/slips.mjs` theo bảng Quyết định.

- [ ] Test: sửa phiếu `moves` 40 dòng → dòng `audit` trong nơi lưu có `JSON.parse(e.was).lines.length === 40`; bán hàng (app tự ghi tồn) không có `was`; sửa `products` không có `was`; `GET /api/audit` không trả khóa `was`. Đỏ.
- [ ] Test `viewAudit`: người thiếu `p_cost` nhận `was` không có `cost`; phiếu nhập thì không có cả `unit`. Đỏ.
- [ ] Viết code, `npm test` xanh, commit.

### Task 3: Danh sách gom

**Files:** Create `local/slips.mjs`, `test/slips.test.mjs`

**Interfaces:**
- Produces: `fromLog(id, x, db) → Row|null`, `fromTransfer(id, t) → Row|null`, `fromAudit(aid, e, db) → Row|null`.
- `Row = { key, tab: "huy"|"xoa"|"sua", kind, c, id, at, uid, name, why, slipAt, br, title, sum, back: "khoiphuc"|"laplai"|"sua"|"", done: 0|number }`. `key`: `l:<id log>`, `t:<id phiếu chuyển>`, `a:<mã dòng lịch sử>`. `done`: lúc đã khôi phục, 0 nếu chưa.

- [ ] Test, mỗi ý một ca: `move` → tab `huy`, `back: "khoiphuc"`; `pay` → `xoa`; `bmove` mà phiếu trong `db.bmoves` không còn `deleted` → `done` khác 0; `prod` có `op: "done"` và `reset`, `branch` → `back: ""`; phiếu chuyển `cancel` → `huy`, `back: "laplai"`, `why` là `x.reason`; phiếu chuyển đang chờ → `null`; dòng `audit` `auto` hoặc không có người dùng sửa → `null`; dòng sửa không có `was` → `back: ""`.
- [ ] Viết code, xanh, commit.

### Task 4: API và quyền

**Files:** Modify `local/server.mjs`; Create `test/slips-api.test.mjs`

**Interfaces:**
- `GET /api/slips?tab&from&to&kind&br&before&limit` → `{ items: Row[], next }`, mới nhất trước, tối đa 500 mỗi trang.
- `GET /api/slips/one?key` → `{ row, old, now }`: `old` bản đầy đủ lúc hủy, xóa, trước khi sửa; `now` bản hiện tại hoặc `null`.

- [ ] Test quyền: không có `h_view` → 403; nhân viên chi nhánh có `h_view` chỉ nhận dòng của chi nhánh mình, gọi `one` với khóa nơi khác → 404; thiếu `k_view` không thấy thu chi; thiếu `p_cost` không có giá vốn trong `old`, `now`, `sum`. Đỏ.
- [ ] Test khôi phục: người không phải Admin, Chủ shop ghi lại bản đã xóa hẳn, hoặc đổi `status` từ `deleted` sang khác → 403, cả khi có vé. Chủ shop → 200, dòng lịch sử có `res: 1`. Đỏ.
- [ ] Test `logs`: snapshot của nhân viên không có `logs`; nhân viên vẫn ghi được `logs` mới (app ghi khi họ hủy phiếu). Đỏ.
- [ ] Viết code, `npm test` xanh, commit.

### Task 5: Màn hình, xem và khôi phục

**Files:** Create `local/kamy-phieu.js`, `test/ui/o-phieu.mjs`; Modify `local/server.mjs` (phục vụ, chèn file; KPAPP thêm `restoreLog, brRestore, openSettings`; HTML_FIXES cho Chủ shop dùng `restoreLog`), `local/kamy-patch.js`

- Nút "🗂 Phiếu đã hủy, xóa, sửa" trong Cài đặt; nhân viên chi nhánh thấy ở cuối màn chi nhánh, cạnh Lịch sử chỉnh sửa.
- Đầu màn: ba thẻ; Hôm nay, 7 ngày, 30 ngày, Tất cả, từ ngày đến ngày; loại phiếu; nơi; ô tìm không phân biệt dấu.
- Chi tiết: đủ mã, màu, size, số lượng, tiền, khách, ghi chú, lý do. Thẻ Đã sửa: hai cột Trước, Sau, tô màu dòng khác; ở 390 px hai cột xếp trên dưới.
- Khôi phục gọi hàm của app: `restoreLog(x)`, `brRestore(m)`; phiếu cắt, trở hàng đổi `status` về `prev` như app. Luôn hỏi mật mã và lý do.
- Nhật ký hủy, xóa ở màn Nhân viên thay bằng nút mở màn này. Câu cảnh báo khi xóa lịch sử thêm: "Phần Đã sửa của thời gian này cũng mất, không xem lại bản cũ được."

- [ ] Ca giao diện PH2-01 đến PH2-08: hủy đơn bán 3 cái rồi khôi phục (tồn, công nợ, quỹ về đúng số trước khi hủy); kho không đủ thì không đổi gì; xóa phiếu chi nhánh, phiếu cắt, phiếu trở hàng, thu chi rồi khôi phục; lọc theo ngày, nơi, chữ; khôi phục bằng nút cũ thì ở đây ghi đã khôi phục; Chủ shop khôi phục được; nhân viên chi nhánh chỉ thấy phần mình và không có nút; phiếu 40 dòng đã sửa hiện đủ.
- [ ] Viết code, các ca đạt ở 390 px, 1440 px và với `--guard`. Commit.

### Task 6: Mở để sửa, lập lại phiếu chuyển

**Files:** Modify `local/kamy-phieu.js`, `local/server.mjs` (KPAPP thêm `openConfirm, brNew, matEdit, coEdit, shEdit` và hàm mở form của thu chi, chi phí, sắp hàng); Test `test/ui/o-phieu.mjs`

- Form mở với số cũ, **chưa lưu gì** tới khi người dùng bấm Lưu; phiếu giữ nguyên mã, ngày, người lập.
- Mã, màu, size không còn thì bỏ dòng đó và báo tên dòng.
- "Lập lại phiếu" mở form chuyển hàng điền sẵn, lưu thành phiếu mới chờ chi nhánh duyệt.

- [ ] Ca PH2-09 đến PH2-14: đơn 5 sửa thành 3, mở bản cũ thấy 5, đóng thì vẫn 3, lưu thì 5 và tồn, công nợ đúng; tương tự phiếu chi nhánh; phiếu NVL, thu chi, chi phí, sắp hàng, cắt, trở hàng điền đúng số cũ; phiếu đã xóa sau khi sửa thì báo; mã không còn thì báo; lập lại phiếu chuyển.
- [ ] Viết code, đạt ở cả hai cỡ màn và `--guard`. Commit.

### Task 7: Tài liệu và kiểm toàn bộ

- [ ] Spec `06` (mục mới, quyền), `00`, `AGENTS.md`, CR-015, bảng tổng, `node test/ui/tai-lieu.mjs`.
- [ ] `npm test`; toàn bộ ca giao diện thường và `--guard`; TD-02 riêng; MySQL 8 và MariaDB tạm cho lịch sử có `was` dài; `cmp index.html`.
- [ ] Một người soát độc lập đọc cả nhánh, sửa lỗi nặng, gộp vào `dev` trên máy. Hỏi trước khi push.
