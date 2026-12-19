# Phân quyền tài khoản và giao việc — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Đăng nhập bằng tài khoản với 3 cấp quyền; thợ cắt, người giao có màn việc riêng.
**Architecture:** Luật tài khoản ở `local/accounts.mjs`, việc được giao ở `local/jobs.mjs` (hàm thuần trên dữ liệu bộ nhớ); `server.mjs` nối API. Giao diện thêm ở `kamy-tai-khoan.js`, `login.html`, `viec.html`.
**Tech Stack:** Node ≥ 20, không thêm thư viện.
**Spec:** docs/superpowers/specs/2026-12-19-phan-quyen-tai-khoan-design.md

## Global Constraints
- `cmp index.html ref/kamyhome-index.txt` phải giống; không đổi cấu trúc MySQL; không đổi công thức số liệu.
- Tên tài khoản: `^[a-z0-9][a-z0-9._]{1,31}$`. Mật khẩu 6–200 ký tự, khác tên tài khoản.
- Không ghi mật khẩu vào log, lịch sử, commit. `KAMY_AUTH=none` (demo) giữ hành vi cũ.

## Review Focus
- Hai người tạo cùng tên cùng lúc: chỉ một thành công.
- Đơn bị hủy hoặc phiếu cắt bị xóa sau khi giao: biến khỏi danh sách, bấm tiếp báo lỗi rõ, không 500.
- Giao lại việc cho người khác khi máy người cũ đang mở: người cũ bấm bị 403, danh sách tự mất.
- Ghi tên khách, ghi chú có ký tự HTML: hiện nguyên chữ.
- Khởi động lại server: tài khoản, khóa, việc đang làm còn nguyên.

### Task 1: Luật tài khoản, chuyển tài khoản cũ, lệnh tạo Admin
**Files:** Create `local/accounts.mjs`, `test/accounts.test.mjs`; Modify `local/store.mjs` (thêm `delUser(key)`), `local/reset-password.mjs`, `local/import-json.mjs`, `test/reset-password.test.mjs`
**Interfaces — Produces:** `ROLES`, `MEMBER`, `WORKER`, `cleanRights(role, rights)`, `staffDoc(rights)`, `checkUser(s)`, `checkEmail(s)`, `checkPw(pw, user)`, `migrateAccounts({users, docs, ownerEmails})` → `{accounts, staff, dropInvites}`
- [ ] Test: tên từ email `tmn.haimv@…` → `tmn.haimv`; trùng thêm số; Admin giữ tên gốc; người đã xóa bị khóa; `a_staff` → shop. Chạy, thấy đỏ.
- [ ] Viết `accounts.mjs`, `delUser`, lệnh tạo hoặc đặt lại; test xanh; commit.

### Task 2: Đăng nhập và API tài khoản ở server
**Files:** Modify `local/server.mjs`, `local/kamy-shim.js`, `test/helpers.mjs`, `test/auth.test.mjs`, `test/security.test.mjs`; Create `local/login.html`
**Interfaces — Consumes:** Task 1. **Produces:** `u = {uid, key, user, email, name, owner, role}`; helpers `seedAdmin(dir, email, pw)`, `login(base, user, pw)`, `mkAcc(base, cookie, {...})`
- [ ] Test: mọi dòng "Xong khi" về tài khoản và kẽ hở 1–7; tạo trùng đồng thời; khởi động lại. Thấy đỏ → viết → xanh → commit.

### Task 3: Giao việc và API của thợ
**Files:** Create `local/jobs.mjs`, `test/jobs.test.mjs`; Modify `local/server.mjs`
**Interfaces — Produces:** `cutList(db, uid)`, `shipList(db, uid, day)`, `assign(db, {k,id,uid}, by, now)`, `workerAct(db, u, {id,a,cut}, now)` → `{c, id, data}` hoặc `{status, error}`
- [ ] Test: hai thợ chỉ thấy việc mình, không có giá, mọi API khác 403, chuyển trạng thái, đơn hủy, giao lại, số đếm. Thấy đỏ → viết → xanh → commit.

### Task 4: Giao diện
**Files:** Create `local/viec.html`, `local/kamy-tai-khoan.js`, `test/ui/l-taikhoan.mjs`; Modify `local/server.mjs` (HTML_FIXES `nhan_vien_tai_khoan`, `giao_viec`), `local/kamy-patch.js` (nhãn lịch sử), `test/ui/c-quyen.mjs`, `test/ui/lib.mjs`
- [ ] Testcase giao diện: 2 ô đăng nhập; tạo đủ 4 member; đặt lại mật khẩu; giao việc trên phiếu cắt, đơn bán; màn thợ ở 360 và 390 px; 2 máy cập nhật. Đỏ → viết → xanh → commit.

### Task 5: Tài liệu và kiểm tổng
- [ ] Cập nhật `docs/spec/00`, `03`, `06`, `07`, `AGENTS.md`, runbook, CR-003, `testcase.md`.
- [ ] `npm test`; `node test/ui/run.mjs` ở hai cỡ màn; `cmp`; người soát độc lập; sửa; báo cáo.
