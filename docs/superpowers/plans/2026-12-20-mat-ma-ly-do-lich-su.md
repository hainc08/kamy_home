# Mật mã, lý do, lịch sử chỉnh sửa (CR-005, CR-010) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sửa, hủy, xóa, khôi phục phải có mật mã và lý do, chặn ở server; có màn Lịch sử chỉnh sửa và xóa được lịch sử theo quyền.

**Architecture:** Luật thuần ở `local/guard.mjs` quyết định lần ghi nào cần vé. `local/server.mjs` cấp vé, kiểm mật mã, từ chối lần ghi thiếu vé bằng 428. Giao diện hỏi trước khi thao tác bắt đầu (`local/kamy-patch.js` nối bằng HTML_FIXES); `local/kamy-shim.js` gửi vé và là lưới đỡ.

**Tech Stack:** Node ≥ 20, `node:crypto`, không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-20-mat-ma-ly-do-lich-su-design.md`

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống. Mọi HTML_FIXES phải khớp đúng một lần.
- Không đổi cấu trúc bảng MySQL; SQL chạy được cả MySQL 8 và MariaDB. Không đổi công thức tồn, giá vốn, công nợ, quỹ, lãi.
- Không đụng `local/data`, container MySQL, cổng 8091. Test dùng thư mục tạm, cổng khác.
- Mật mã, mật khẩu không vào lịch sử, log, sao lưu tải về, commit.
- Mật mã miễn hỏi lại 5 phút. Vé 60 phút. Sai 5 lần khóa 5 phút theo tài khoản. Lý do 1–300 ký tự.
- Chữ giao diện tiếng Việt, không dùng từ "mình". Làm trên `dev`, không push.

## Review Focus

- Đang sửa phiếu quá 5 phút rồi mới bấm Lưu: lưu được, không hỏi lại giữa chừng.
- Server khởi động lại khi đang mở form sửa: bấm Lưu thì hỏi lại rồi lưu đủ, không lưu nửa chừng.
- Bấm Sửa phiếu A, thoát ra, bấm Xóa phiếu B: phải hỏi lý do mới, không dùng lý do của phiếu A.
- Nhân viên chi nhánh được xem lịch sử: không thấy giá vốn, lương, hay dòng của nơi khác.
- Xóa tất cả lịch sử khi có người đang bán: dòng của người đó ghi sau thời điểm xóa vẫn còn.

## File Structure

| File | Việc |
| --- | --- |
| `local/guard.mjs` (mới) | Luật cần vé, kho vé, đếm sai, so mã băm. Hàm thuần, không biết HTTP |
| `local/audit-view.mjs` (mới) | Lọc, che dòng lịch sử theo quyền người xem |
| `local/server.mjs`, `local/store.mjs`, `local/accounts.mjs` | Nối API, xóa lịch sử, quyền `h_view` |
| `local/kamy-shim.js` | Gửi vé, xử lý 428 |
| `local/kamy-patch.js` | Hộp mật mã và lý do, màn lịch sử |
| `test/guard.test.mjs`, `test/audit-view.test.mjs`, `test/ticket.test.mjs` (mới), `test/ui/m-matma.mjs` (mới) | Test |

---

### Task 1: Luật cần vé

**Files:** Create `local/guard.mjs`, `test/guard.test.mjs`

**Interfaces — Produces:**
- `needTicket(kind, c, id, prev, next, db) → boolean` (`kind`: set|merge|update|del; `next` là bản sau khi trộn)
- `checkHash(text, {salt, iter, hash}) → Promise<boolean>` (PBKDF2-SHA256 32 byte, base64, khớp `pwHash` của app dòng 1387)
- `makeGuard({now}) → { issue(session, uid, reason) → ticket, take(session, ticket) → reason|null, free(session) → ms, passed(session), fail(uid) → {left}|{wait}, locked(uid) → ms, reset(uid) }`

- [ ] **Step 1: Viết test đỏ.** Mỗi dòng trong hai bảng luật của bản thiết kế là một ca, dạng bảng `[mô tả, kind, c, prev, next, mong đợi]`. Bắt buộc có:

```js
["bán hàng trừ tồn", "update", "products", { price: 5, stock: { a: 3 } }, { price: 5, stock: { a: 2 } }, false],
["sửa giá bán", "update", "products", { price: 5, stock: {} }, { price: 6, stock: {} }, true],
["đổi tồn kèm giá", "update", "products", { price: 5, stock: { a: 3 } }, { price: 6, stock: { a: 2 } }, true],
["kiểm kê", "set", "moves", undefined, { type: "adj", lines: [] }, true],
["bán mới", "set", "moves", undefined, { type: "out", lines: [] }, false],
["xóa mềm", "update", "bmoves", { type: "out" }, { type: "out", status: "deleted" }, true],
["khôi phục", "update", "bmoves", { status: "deleted" }, { status: "" }, true],
["báo đã cắt", "update", "cutords", { status: "open", lines: [1] }, { status: "done", lines: [1], cut: [], mdoc: "x" }, false],
["mở lại phiếu đã cắt", "update", "cutords", { status: "done" }, { status: "open" }, true],
["trả khoản chi chưa trả", "update", "capital", { paid: false, amount: 9 }, { paid: true, method: "cash", amount: 9 }, false],
["sửa khoản đã trả", "update", "capital", { paid: true, method: "cash" }, { paid: true, method: "transfer" }, true],
["thêm dòng đầu kỳ", "set", "settings", { rows: [{ id: "1", val: 5 }] }, { rows: [{ id: "1", val: 5 }, { id: "2", val: 1 }] }, false],
["bỏ dòng đầu kỳ", "set", "settings", { rows: [{ id: "1", val: 5 }] }, { rows: [] }, true],
["nhóm lạ bị sửa", "update", "abc", { x: 1 }, { x: 2 }, true],
```

Hai ca `settings` dùng id `openstock`, các ca khác id bất kỳ; thêm ca `settings/app` sửa → false. Thêm ca `mpay` loại pen: phiếu gốc còn → true, đã mất → false.
Kho vé (thời gian giả): vé dùng được ở phút 59, hết ở phút 61; phiên khác dùng → null; `free` là 5 phút sau `passed`; sai lần 5 → `{wait: 300000}`, hết 5 phút đếm lại từ đầu; lý do rỗng, chỉ có dấu cách hoặc 301 ký tự → `issue` ném lỗi.
`checkHash`: mã băm tạo bằng WebCrypto đúng tham số `pwHash` → đúng; sai một số → sai.

- [ ] **Step 2:** `node --test test/guard.test.mjs` → FAIL, không tìm thấy `local/guard.mjs`.
- [ ] **Step 3:** Viết `local/guard.mjs`. So bằng trường cấp một, `JSON.stringify` từng trường. Nhóm không có trong bảng thì cần vé khi sửa, xóa.
- [ ] **Step 4:** Chạy lại → PASS. Commit `feat: luật xét lần ghi nào cần mật mã và lý do`.

### Task 2: Server cấp vé và chặn

**Files:** Modify `local/server.mjs` (canRead/snapshotFor ~140, 263; audit ~245; broadcast ~282; API ~678, 704), `test/helpers.mjs`, các test đang sửa dữ liệu ở chế độ đăng nhập; Create `test/ticket.test.mjs`

**Interfaces**
- Consumes: Task 1.
- Produces:
  - `GET /api/pin` → `{set, free}`
  - `POST /api/pin/ticket {pin?, reason}` → 200 `{ticket, free}`; 400 `reason`; 403 `pin-needed`, `pin-wrong` kèm `left`; 423 `pin-locked` kèm `wait`; 409 `pin-unset`
  - Lần ghi gửi vé ở `act.tk`; thiếu → 428 `{error: "ticket"}`
  - helpers: `setPin(base, adminCookie, pin)`, `ticket(base, cookie, pin, reason) → string`

- [ ] **Step 1: Test đỏ** trong `test/ticket.test.mjs` (Admin, Thủ kho, đăng nhập thật):
  - sửa giá không vé → 428, dữ liệu không đổi; có vé → 200, dòng lịch sử có `why` đúng lý do;
  - vé của Thủ kho gửi bằng phiên Admin → 428;
  - xin vé lần hai trong 5 phút không gửi mật mã → 200; thiếu lý do → 400;
  - sai 5 lần → 423, mật mã đúng vẫn 423; tài khoản khác không bị khóa;
  - chưa đặt mật mã: sửa → 428, xin vé → 409; bán hàng (thêm `moves`, trừ `stock`) → 200;
  - snapshot, sự kiện `op` và file tải về của mọi vai trò, kể cả Admin, không chứa mã băm thật của `pin/main`; Admin đặt lại mật mã vẫn được;
  - mật mã không xuất hiện trong `/api/audit` và stdout của server;
  - `POST /api/accounts/delete` thiếu vé → 428;
  - một vé dùng cho nhiều lần ghi liên tiếp đều 200 (phần hết hạn theo giờ đã kiểm ở Task 1).
- [ ] **Step 2:** `node --test test/ticket.test.mjs` → FAIL 404 ở `/api/pin`.
- [ ] **Step 3:** Nối vào server. Chặn đặt trong nhánh `/api/set|update|delete`, trước `writeDoc`; ghi nội bộ của server (chat, việc giao, tài khoản) không qua chặn. Bật khi `!NO_AUTH || process.env.KAMY_GUARD === "on"`. Khóa phiên là mã cookie, chế độ demo là `"demo"`. `audit()` ghi `why`, và `br` lấy từ `next.br || next.branch || prev.br || prev.branch`.
- [ ] **Step 4:** Sửa test cũ ở chế độ đăng nhập để xin vé khi sửa dữ liệu. `npm test` → tất cả PASS.
- [ ] **Step 5:** Commit `feat: server chặn sửa, hủy, xóa khi thiếu mật mã và lý do`.

### Task 3: Hộp mật mã và lý do trong app

**Files:** Modify `local/kamy-patch.js`, `local/kamy-shim.js` (write ~110, curAct ~107), `local/server.mjs` (HTML_FIXES nhóm mới `mat_ma_ly_do`), `test/ui/lib.mjs`, `test/ui/run.mjs`, `test/ui/h-hethong.mjs`; Create `test/ui/m-matma.mjs`

**Interfaces**
- Consumes: API của Task 2.
- Produces: `window.kpPinGate(what) → Promise<boolean>`; `window.kpTicket = {id, reason, at}`; shim gửi `act.tk = kpTicket.id`; `window.kpTicketLost = n` đếm số lần lưới đỡ bật (test đọc).

HTML_FIXES `mat_ma_ly_do`:
- `function pinGate(what){` → thêm ngay sau: `if(window.kpPinGate)return kpPinGate(what);`
- bộ nghe nút (dòng 6041–6042): luôn chặn khi `pinNeed(b)`, trừ lần bấm lại ngay sau khi qua hộp (`window.kpPinPass===b`, dùng một lần). Không còn phụ thuộc `PIN_OK`.

Hộp: ô mật mã (ẩn khi `free > 0`), các nút lý do `Nhập sai số lượng`, `Sai giá`, `Khách đổi ý`, `Khác`, ô gõ thêm (bắt buộc khi chọn Khác), Xác nhận, Hủy, Quên mật mã (Admin → `pinSet`). Bấm nút mới trong lúc vé trước chưa dùng để ghi gì thì điền sẵn lý do cũ, vẫn phải bấm Xác nhận. Chữ lỗi: `Chưa ghi lý do`, `Mật mã không đúng, còn N lần`, `Nhập sai nhiều lần. Thử lại sau N phút`, `Chưa đặt mật mã. Nhờ Admin đặt trong Cài đặt`.

- [ ] **Step 1: Testcase đỏ** trong `test/ui/m-matma.mjs`, cả điện thoại và máy tính:
  - `LD-01` hủy phiếu: hiện hộp trước khi có gì thay đổi; thiếu lý do không qua; đủ thì hủy, lịch sử có lý do;
  - `LD-02` hủy phiếu lần hai trong 5 phút: không có ô mật mã, vẫn có ô lý do;
  - `LD-03` bấm Hủy trong hộp: phiếu, tồn, công nợ giữ nguyên;
  - `LD-04` mở Sửa phiếu, khởi động lại server, Lưu: hiện lại hộp, xác nhận xong phiếu lưu đủ và tồn đúng;
  - `LD-05` bấm Sửa A, thoát, Xóa B: hộp hiện lại; lịch sử của B ghi lý do mới;
  - `LD-06` chưa đặt mật mã: nhân viên thấy lời nhắc, Admin được mở hộp đặt mật mã;
  - `LD-07` bán hàng, nhập hàng, thu tiền, báo cắt, giao may, xuất về kho: không hiện hộp nào.
- [ ] **Step 2:** `node test/ui/run.mjs LD-` → FAIL.
- [ ] **Step 3:** Viết phần hộp, HTML_FIXES và shim. Shim nhận 428 thì gọi `kpPinGate`, gửi lại **đúng lần ghi đó** một lần; người dùng bấm Hủy thì trả lỗi như mất quyền ghi.
- [ ] **Step 4:** `node test/ui/run.mjs LD-` → PASS. Sửa `MM-02`, `MM-03` theo luật mới (5 phút; khóa ở server).
- [ ] **Step 5:** Commit `feat: hộp mật mã kèm lý do trước khi sửa, hủy, xóa`.

### Task 4: Soát mọi nút, không để hỏi giữa chừng

**Files:** Modify `test/ui/run.mjs` (cờ `--guard`), `test/ui/lib.mjs`, `local/guard.mjs`, `local/kamy-patch.js`

**Interfaces — Consumes:** `KAMY_GUARD=on`, `kpTicketLost`.

- [ ] **Step 1:** Thêm cờ `--guard`: server chạy với `KAMY_GUARD=on`, có sẵn mật mã thử; thư viện test tự điền hộp hỏi trước. Sau mỗi ca, `kpTicketLost > 0` thì ca đó trượt và in nhóm dữ liệu, trường bị đổi, nút đã bấm.
- [ ] **Step 2:** `node test/ui/run.mjs --guard` → ghi danh sách các ca trượt.
- [ ] **Step 3:** Với từng ca: là người dùng sửa thì thêm nút vào danh sách hỏi trước (ít nhất nút lưu của Sửa số tồn, Kiểm kê, Chia lại size, Chia size chi nhánh); là app tự cập nhật thì thêm trường vào bảng luật, kèm một ca ở `test/guard.test.mjs`, và cập nhật bảng trong bản thiết kế. Không nới cả nhóm chỉ để qua test.
- [ ] **Step 4:** Chạy lại `--guard` và chạy thường → chỉ còn 14 lỗi cũ đã biết (CAT-02 CN-12 CNH-14 CT-01 DT-03 KS-02 MM-10 NV-02 NV-05 NV-06 NV-12 PK-02 SL-03 TH-02), không ca nào trượt vì hỏi giữa chừng. Đọc lại danh sách chỗ ghi đè, xóa trong `index.html` (grep `.update(`, `.delete(`), chỗ nào chưa có test đi qua thì bấm thử tay và ghi vào báo cáo.
- [ ] **Step 5:** `npm test` → PASS. Commit `test: soát mọi thao tác sửa, xóa đều hỏi trước`.

### Task 5: Quyền xem và màn Lịch sử chỉnh sửa

**Files:** Create `local/audit-view.mjs`, `test/audit-view.test.mjs`; Modify `local/accounts.mjs` (RIGHT_KEYS + `h_view`), `local/server.mjs` (`/api/audit`), `local/kamy-patch.js`, `test/ui/m-matma.mjs`

**Interfaces**
- Consumes: dòng lịch sử có `why`, `br` (Task 2).
- Produces: `viewAudit(entry, {all, right: (k) => boolean, branch}) → entry đã che | null`; `GET /api/audit` nhận thêm `br=`, `add=0|1` (mặc định 0: bỏ dòng thêm mới, trừ `adj`, `badj`).

- [ ] **Step 1: Test đỏ** `test/audit-view.test.mjs`: Admin thấy nguyên; thiếu `i_view` → dòng `capital` là null; thiếu `p_cost` → trong `ch` không còn `cost` (cả đường dẫn lẫn trong chuỗi JSON của dòng hàng) và `old` cũng vậy; người chi nhánh B → dòng của C và dòng không có `br` là null. API: Bán hàng không có `h_view` → 403, có → 200; trang đủ `limit` dòng dù nhiều dòng bị lọc.
- [ ] **Step 2:** Thấy đỏ → viết → xanh. `h_view` không nằm trong mẫu Bán hàng, Thủ kho; nhân viên cũ không có khóa này thì coi là không.
- [ ] **Step 3: Testcase giao diện đỏ:** `LS-01` nút "Lịch sử chỉnh sửa" nằm ngay dưới `#gbr` ở trang chủ, chỉ hiện với người được xem; `LS-02` mỗi mục có giờ, người, nơi, việc, lý do, số cũ → mới, dòng cũ ghi "Không có lý do"; `LS-03` lọc theo ngày, người, chi nhánh, loại việc, "Hiện cả tạo mới"; `LS-04` tích quyền "Xem lịch sử chỉnh sửa" ở màn Nhân viên thì máy người đó hiện nút ngay.
- [ ] **Step 4:** Sửa `kamy-patch.js` (đổi tên màn, thêm lý do, nơi, bộ lọc; thêm `h_view` vào `RGR`) → PASS. Commit `feat: màn Lịch sử chỉnh sửa có lý do và quyền xem riêng`.

### Task 6: Xóa lịch sử

**Files:** Modify `local/store.mjs` (cả hai kiểu lưu), `local/server.mjs`, `local/kamy-patch.js`, `test/audit.test.mjs`, `test/ui/m-matma.mjs`

**Interfaces — Produces:**
- store: `delAudit(ids: string[]) → Promise<number>`, `wipeAudit(before: string) → Promise<number>`; cả hai bỏ qua mã kết thúc bằng `_keep`
- `POST /api/audit/delete {ids, act}` (tối đa 500, cần vé); `POST /api/audit/wipe {password}` → `{n}`
- Dòng dấu vết: `{op: "wipe", n, uid, name, at, why}`, mã `<auditId>_keep`

SQL xóa tất cả: `DELETE FROM docs WHERE coll = ? AND id < ? AND RIGHT(id, 5) <> '_keep'`.

- [ ] **Step 1: Test đỏ:** Thủ kho có `h_view` gọi xóa → 403; Chủ shop xóa 2 mã → đúng 2 dòng mất, có dấu vết ghi 2; xóa dòng dấu vết → vẫn còn; xóa tất cả sai mật khẩu → 403 và không mất gì, sai 5 lần → 423; chưa đặt mật khẩu bảo mật → 409; đúng → chỉ còn dấu vết; dòng ghi sau thời điểm xóa vẫn còn; `moves`, `products` không đổi; mật khẩu không vào lịch sử.
- [ ] **Step 2:** Thấy đỏ → viết → `npm test` PASS.
- [ ] **Step 3: Testcase giao diện:** `LS-05` nút Xóa ở từng thao tác, xóa cả cụm, hỏi mật mã và lý do; `LS-06` Xóa tất cả: hỏi lại ("Xóa toàn bộ lịch sử, không khôi phục được"), nút Tải lịch sử về máy, ô mật khẩu bảo mật; `LS-07` người chỉ được xem không thấy hai nút. Đỏ → viết → PASS.
- [ ] **Step 4:** Chạy cùng các lệnh SQL trên MySQL 8 trong container thử riêng (tên, cổng khác; không dùng `kamyhome-mysql`) → số dòng xóa đúng. Commit `feat: xóa từng mục hoặc toàn bộ lịch sử`.

### Task 7: Spec, CR, kiểm tổng

**Files:** Modify `docs/spec/00`, `06`, `07`, `AGENTS.md`, hai file CR, `change_requests/README.md`, `docs/kiem-thu/testcase.md` (sinh bằng `node test/ui/tai-lieu.mjs`)

- [ ] **Step 1:** Cập nhật spec: mục 6.3 (mật mã, lý do, vé), 6.9 (màn lịch sử, xóa), bảng quyền thêm `h_view`, 7.4 (server chặn), US-PIN-01 sửa 30 giây thành 5 phút.
- [ ] **Step 2:** `npm test` → PASS; `node test/ui/run.mjs` và `node test/ui/run.mjs --guard` → chỉ còn 14 lỗi cũ; `cmp index.html ref/kamyhome-index.txt` → không in gì.
- [ ] **Step 3:** Chạy thử tay trên cổng khác với dữ liệu tạm, hai trình duyệt (Admin, Thủ kho), theo điều kiện nghiệm thu của CR-005 và CR-010. Ghi kết quả từng điều.
- [ ] **Step 4:** Đổi trạng thái CR, commit. Báo chủ dự án và hỏi trước khi push `dev`. Nhắc: sau khi cập nhật trang dev, Admin phải đặt mật mã ngay, chưa đặt thì không ai sửa, hủy, xóa được.
