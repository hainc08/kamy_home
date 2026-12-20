# Chuyển hàng hai bên xác nhận (CR-004) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hàng chuyển giữa kho tổng và chi nhánh chỉ xong khi hai bên xác nhận; hủy phải có lý do và bên kia đồng ý.

**Architecture:** Luật trạng thái là hàm thuần ở `local/transfer.mjs`, trả về danh sách bản cần ghi. `local/server.mjs` kiểm quyền, chạy lần lượt, ghi tất cả trong một lần qua `store.saveMany`. Giao diện ở file mới `local/kamy-chuyen.js`, nối vào app bằng HTML_FIXES.

**Tech Stack:** Node ≥ 20, `mysql2` đang có, không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-20-chuyen-hang-hai-ben-design.md`, CR `change_requests/2026-12-19-chuyen-hang-hai-ben-xac-nhan.md`

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống. Mỗi chuỗi HTML_FIXES khớp đúng một lần.
- Không đổi cấu trúc bảng; SQL chạy được MySQL 8 và MariaDB.
- Không đổi công thức tồn, giá vốn, công nợ, quỹ, lãi. Ngoại lệ đã chốt trong CR: thêm "Hàng đang chuyển" vào Vốn thực tế.
- Quyền chặn ở server. Không đụng `local/data`, container MySQL, cổng 8091.
- Chữ giao diện tiếng Việt, không dùng từ "mình". Làm trên `dev`, không push.
- Test giao diện mới chạy ở 390 px và 1440 px. 14 ca lỗi cũ đã biết không tính.

## Review Focus

- Chi nhánh nhận 12 trong khi gửi 10, rồi kho tổng trả lại kiểm, chi nhánh sửa còn 8: kho tổng cuối cùng chỉ trừ 8.
- Nhân viên bán hàng cùng mã đúng lúc server cộng trừ tồn: không mất lượt nào.
- Trang mở từ trước khi cập nhật vẫn lưu phiếu kiểu cũ: nhân viên bị từ chối, tồn kho tổng không bị trừ mà thiếu phiếu.
- Phiếu hoàn tất có phí bị hủy: khoản phí mất đúng một lần, Tồn quỹ về như trước.
- Lỗi ghi database giữa chừng: tồn, phiếu, phí giữ nguyên cả ba.

## File Structure

| File | Việc |
| --- | --- |
| `local/transfer.mjs` (mới) | Luật trạng thái, tính thay đổi tồn. Không biết HTTP |
| `local/store.mjs` | `saveMany(ops)` |
| `local/server.mjs` | `POST /api/transfer`, `writeMany`, các chỗ chặn, HTML_FIXES |
| `local/accounts.mjs` | Quyền `t_ok` |
| `local/kamy-chuyen.js` (mới) | Thanh báo, danh sách, chi tiết phiếu, `window.kpXf` |
| `test/transfer.test.mjs`, `test/transfer-api.test.mjs`, `test/ui/n-chuyen.mjs` (mới) | Test |

---

### Task 1: Luật trạng thái

**Files:** Create `local/transfer.mjs`, `test/transfer.test.mjs`

**Interfaces — Produces:**
- `step(db, { a, id, st, br, type, dest, lines, recv, note, fee, feeM, pick, reason }, who, now) → { ops, doc } | { status, error }`. `who = { uid, name, sides: { main, br(branchId) }, owner, create }`. `ops = [{ kind: 'set'|'del', c, id, data }]`, dữ liệu đầy đủ sau khi đổi.
- `inTransit(db) → { [code]: { "Màu__Size": qty } }`
- `busy(db, code) → Set<"Màu__Size">`; `pending(db, br) → number`

- [ ] **Step 1: Viết test đỏ** với kho tổng `{ "Đen__S": 20 }`, chi nhánh `b1`, `b2`. Kiểm `products.stock`, `bmoves`, `capital`, `transfers` sau khi áp `ops`:

| Ca | Kết quả |
| --- | --- |
| create in 10 | kho 10, không có `bmoves`, `inTransit` 10, `st: wait_br` |
| create in 25 | 409, lỗi có "AO-01 Đen S" và "còn 20", không có ops |
| accept 8 → confirm | kho sau accept 10, sau confirm 12; `bmoves` in 8, cùng id; `inTransit` 0 |
| accept 12 → recheck → accept 8 → confirm | kho 8 → 8 → 8 → 12 |
| accept 31 | 409 thiếu hàng, phiếu giữ `wait_br` |
| accept tổng 0; dòng lạ; số âm; số lẻ | 400 |
| phí 30.000, confirm → cancel → agree | `capital` exp "Chuyển hàng chi nhánh" 30.000 `paid: true`, `bmove: id`; agree xong bị xóa, kho 20, `bmoves.status: deleted` |
| cancel ở `wait_br` → refuse | về `wait_br`, kho 10 |
| cancel ở `wait_main` → refuse | về `wait_main`, giữ `recv` |
| cancel không lý do, hoặc chỉ khoảng trắng | 400 |
| agree do chính bên xin hủy (nhân viên) | 403 |
| b2 accept phiếu b1 | 403 |
| create back tốt 3 → confirm | `bmoves` back có `xf: 1`, kho chưa đổi; confirm: kho +3, hết `xf` |
| create back → refuse_back | `bmoves.status: deleted`, kho không đổi |
| back hỏng → confirm | kho không đổi, hết `xf` |
| back tốt đã xong → cancel → agree khi kho tổng chỉ còn 1 | 409 thiếu hàng |
| phiếu cũ: chỉ có `bmoves` in 10, có dòng `z0: 4` | cancel tạo `transfers` `x_*` prev `done`; agree: size +6, ô "Đen__" +4 |
| gửi `st` khác trạng thái thật | 409 "Phiếu này vừa được xử lý ở máy khác" |
| create vào chi nhánh đã xóa, id đã có, 0 dòng | 400 hoặc 409 |

- [ ] **Step 2:** `node --test test/transfer.test.mjs` → FAIL (không có module).
- [ ] **Step 3: Viết `step`, `inTransit`, `busy`, `pending`.** Chênh lệch tồn luôn tính `delta = hold cũ − hold mới` theo từng ô rồi áp một lần; ô giảm xuống dưới 0 là thiếu hàng. Gộp các dòng trùng mã, màu, size trước khi tính.
- [ ] **Step 4:** Chạy lại → PASS. **Step 5:** Commit `feat: luật chuyển hàng hai bên xác nhận`.

### Task 2: Ghi nhiều bản một lần

**Files:** Modify `local/store.mjs`, `local/server.mjs`; Test `test/transfer-api.test.mjs`, `test/server.test.mjs`

**Interfaces — Produces:** `store.saveMany([{ kind, c, id, data }])`: MySQL dùng một transaction (`beginTransaction`, `commit`, `rollback`); chế độ file ghi từng nhóm, lỗi thì ghi lại bản cũ. `writeMany(ops, who, act) → { status, error? }`: ghi xong mới đổi bộ nhớ, phát SSE và ghi lịch sử từng bản.

- [ ] **Step 1: Test đỏ** ở chế độ file: `saveMany` ba bản thuộc ba nhóm, đọc lại đủ; làm nhóm thứ ba không ghi được (đặt sẵn một thư mục tên `capital.json`) thì hai nhóm đầu trở về như cũ và trả 503.
- [ ] **Step 2:** FAIL → **Step 3:** viết → **Step 4:** PASS, `npm test` vẫn đủ 164 ca cũ → **Step 5:** Commit.

### Task 3: API và quyền

**Files:** Modify `local/server.mjs`, `local/accounts.mjs`; Test `test/transfer-api.test.mjs`, `test/accounts.test.mjs`

**Interfaces:**
- Consumes: `step`, `busy`, `pending`, `writeMany`.
- Produces: `POST /api/transfer { a, id, st, ..., act }` → 200 `{ ok, st }`; 400, 403, 409 kèm câu tiếng Việt; 428 `ticket` khi `cancel` thiếu vé. Lý do của `cancel` lấy từ vé; `KAMY_AUTH=none` không bật mật mã thì lấy `reason`.

- [ ] **Step 1: Test đỏ**, đăng nhập thật bằng `seedUsers`: 
  - nhân viên C xác nhận phiếu của B → 403; nhân viên B gọi `confirm` → 403, kể cả khi được tích `t_ok`
  - nhân viên không thuộc chi nhánh: thiếu `t_ok` gọi `confirm` → 403; tích `t_ok` → 200
  - người lập không có `t_ok` xin hủy phiếu của họ → 200, phiếu người khác → 403
  - Chủ shop `accept` thay chi nhánh → 200, `hist` có `thay: true`
  - `cancel` không vé → 428; có vé → 200, lý do trong phiếu và trong `/api/audit`
  - 2 lệnh `confirm` gửi cùng lúc → một 200, một 409; chi nhánh cộng một lần
  - `/api/set` của nhân viên vào `transfers` → 403; tạo hoặc đổi `status`, `lines` của `bmoves` loại `in`, `back` → 403; loại `out`, `ret` vẫn 200
  - máy khác đang giữ khóa `products/AO-01`: lệnh chờ rồi vẫn đúng số
  - xóa mã, hoặc xóa chi nhánh đang có phiếu chuyển → 409; hết phiếu thì được
  - người cắt, người giao gọi API → 403
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Viết.** Hàng đợi `xfSerial` giống `pinSerial`. Trước khi tính, chờ `acquire` từng mã liên quan tối đa 4 giây, xong thì nhả khóa; không được thì 409 "Kho đang bận, thử lại". `canWrite`: `transfers` chỉ Admin. Thêm `t_ok` vào `RIGHT_KEYS` và `HTML_FIXES.quyen_lich_su` (nhóm Quản trị, nhãn "Xác nhận chuyển hàng, đơn giao"); không vào mẫu `sales`, `stock`.
- [ ] **Step 4:** PASS, `npm test` đủ. **Step 5:** Commit.

### Task 4: Lập, xem, xử lý phiếu

**Files:** Create `local/kamy-chuyen.js`, `test/ui/n-chuyen.mjs`; Modify `local/server.mjs` (phục vụ file, HTML_FIXES), `test/ui/flows.js`, `test/ui/f-chinhanh.mjs`

**Interfaces — Produces:** `window.kpXf = { create(BS, lines) → id|null, open(id) → bool, cancel(m), noRestore(m), busy(code, cols, sizes) → bool, qty(code) → {}, total(code) → number }`. KPAPP mở thêm `BM`, `sheet`, `close`, `brStock`, `brName`, `brView`, `myBr`, `pcost`, `when`, `esc`.

**HTML_FIXES `chuyen_hang`** (tất cả khớp đúng một lần, đã kiểm 20/12/2026):

| Chỗ | Đổi thành |
| --- | --- |
| đầu `async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();` | loại `in`, `back` và không phải sửa thì `return kpXf.create(BS,L)` |
| `if(t==='in'&&fee>0){try{const now=Date.now();` | thêm `&&!window.kpXf`: phí do server ghi lúc hoàn tất |
| `async function brDel(m){`, `async function brRestore(m){` | loại `in`, `back`: `kpXf.cancel(m)`, `kpXf.noRestore(m)` |
| `function brDoc(id){navMark(brDoc,[id]);` | `if(window.kpXf&&kpXf.open(id))return;` |
| ``if(code!==editing&&!await ask(`Đổi mã <b>`` và đầu `delProduct` | chặn khi `kpXf.busy(...)`, báo "Mã này đang có hàng chuyển đi chi nhánh, xử lý xong phiếu rồi đổi" |
| `m.type!=='back'\|\|m.dest!=='dmg'` | thêm `\|\|m.xf` |
| `'branches','bmoves','bpays'],BK_KIND` | thêm `'transfers'` |

- [ ] **Step 1: Test đỏ** `CH-01..CH-08`, mỗi ca hai trang (chủ shop và nhân viên Q1), thao tác bằng nút bấm:
  1. CH-01 chuyển 10: kho 10, Q1 0, phiếu hiện "Chờ chi nhánh duyệt"
  2. CH-02 Q1 sửa 8, xác nhận; chủ thấy "Gửi 10 · Nhận 8" tô màu; xác nhận: kho 12, Q1 8
  3. CH-03 Q1 hủy có lý do, chủ đồng ý: kho 20, không có khoản phí
  4. CH-04 chủ hủy, Q1 "Không đồng ý": về trạng thái trước
  5. CH-05 phiếu hoàn tất 8, phí 30.000, hủy rồi đồng ý: kho 20, Q1 0, mất khoản phí
  6. CH-06 Q1 trả 3 hàng tốt: Q1 giảm ngay, chủ xác nhận một lần thì kho +3
  7. CH-07 hai máy chủ cùng bấm xác nhận: một máy báo "vừa được xử lý ở máy khác", Q1 cộng một lần
  8. CH-08 lập từ Phiếu xuất và từ phiếu sắp hàng: đều ra phiếu chờ duyệt
- [ ] **Step 2:** `node test/ui/run.mjs CH-` → FAIL.
- [ ] **Step 3: Viết.** Chi tiết phiếu có: trạng thái, bảng gửi và nhận, ghi chú, ai hủy và lý do, lịch sử, nút theo quyền. Nút của Admin, Chủ shop làm phần chi nhánh ghi "Xác nhận thay chi nhánh". Nút gửi xong bị khóa tới khi có trả lời; lỗi thì hiện câu của server và giữ số đang nhập.
- [ ] **Step 4:** Sửa các ca cũ theo luồng mới: `T.br` loại `in`, `back` thêm `{ xong: true }` để đi hết hai bên; CNH-02, 08, 09, 12, BC-06 dùng tham số này; CNH-12 phần khôi phục đổi thành "báo lập phiếu mới".
- [ ] **Step 5:** `node test/ui/run.mjs CH-,CNH-,BC-` → chỉ còn CNH-14 lỗi cũ; lặp lại với `--guard`. **Step 6:** Commit.

### Task 5: Thanh báo và danh sách chờ

**Files:** Modify `local/kamy-chuyen.js`; Test `test/ui/n-chuyen.mjs`

- [ ] **Step 1: Test đỏ:**
  - CH-09 tạo phiếu: máy Q1 hiện thanh đỏ "Có 1 đơn mới cần duyệt" trong 2 giây, không tải lại; máy Q2 không hiện
  - CH-10 Q1 xác nhận: trang chủ cửa hàng chính hiện thanh cam "Có 1 đơn từ chi nhánh chờ xác nhận (1 xác nhận, 0 xin hủy)"; xử lý xong thanh mất
  - CH-11 kho tổng xin hủy: Q1 thấy "Có 1 phiếu kho tổng xin hủy, chờ xác nhận"
  - CH-12 người không có `t_ok` không thấy thanh cam
  - CH-13 thanh và danh sách không tràn ngang ở 390 px và 1440 px
- [ ] **Step 2:** FAIL → **Step 3: Viết.** Thanh nằm trên lưới nút trang chủ và trên đầu màn chi nhánh. Màn danh sách có ba thẻ: Cần xử lý, Đang chờ bên kia, Đã xong và đã hủy. Thêm nút "🚚 Phiếu chuyển hàng" trong màn Chi nhánh để xem khi không có thanh báo.
- [ ] **Step 4:** PASS, xem ảnh chụp cả hai cỡ màn. **Step 5:** Commit.

### Task 6: Đang chuyển ở chi tiết mã và Vốn thực tế

**Files:** Modify `local/server.mjs` (HTML_FIXES `dang_chuyen`), `local/kamy-chuyen.js`; Test `test/ui/n-chuyen.mjs`

- [ ] **Step 1: Test đỏ:**
  - CH-14 kho 20 nhập hai đợt, 10 cái vốn 100.000 rồi 10 cái vốn 120.000. Ghi Vốn thực tế; tạo phiếu 10, accept 8, confirm, rồi hủy và đồng ý: **sau từng bước Vốn thực tế bằng đúng số ban đầu**, trừ phí nếu có
  - CH-15 chi tiết mã có dòng "🚚 Đang chuyển: 10 cái", tổng vẫn 20; màn mã ở chi nhánh cũng vậy
  - CH-16 chi nhánh trả hàng tốt đang chờ: Vốn thực tế không đổi
- [ ] **Step 2:** FAIL → **Step 3: Viết.** `fifoVal('M+')` = lô của `M`, số lượng kho tổng cộng `kpXf.qty`. `vtData`: `r.tr = fifoVal('M+') − fifoVal('M')`, cộng vào `r.all`. `vtView`: thêm dòng "Hàng đang chuyển" và cộng vào tổng mục. FIFO lỗi thì tính số lượng × giá vốn màu.
- [ ] **Step 4:** PASS → **Step 5:** Commit.

### Task 7: Tài liệu và kiểm tổng

**Files:** Modify `docs/spec/00-tong-quan.md`, `04-chi-nhanh-von.md`, `05-bao-cao.md` mục 5.5, `06-he-thong.md`, `07-du-lieu.md`, `AGENTS.md`, CR-004, `change_requests/README.md`; sinh lại `docs/kiem-thu/testcase.md`

- [ ] **Step 1:** Cập nhật tài liệu.
- [ ] **Step 2:** `cmp index.html ref/kamyhome-index.txt` giống; `npm test` đạt hết; `node test/ui/run.mjs` và `--guard`: không có ca lỗi ngoài 14 ca cũ.
- [ ] **Step 3:** Chạy `saveMany` và luồng CH-02, CH-05 trên MySQL 8.4 và MariaDB 10.11 tạm (container, cổng và tên riêng), gồm ca lỗi giữa transaction; xong xóa container tạm.
- [ ] **Step 4:** Commit, rồi một người soát độc lập toàn bộ nhánh; sửa lỗi nghiêm trọng kèm test.
