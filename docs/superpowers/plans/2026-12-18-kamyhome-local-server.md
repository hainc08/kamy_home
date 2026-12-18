# Kamyhome chạy local (server + MySQL + dữ liệu demo) – kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mở `http://127.0.0.1:8091` chạy kamyhome (index.html gốc) trên server Node + MySQL, đã nạp dữ liệu demo từ file Excel của khách.

**Architecture:** Chép `local/` của kamyvai-web, đổi tên/cổng/cookie; shim bổ sung các API Firestore kamyhome dùng mà kamyvai không có (merge, update, add, acquire, profiles, assets.delete); server làm merge/update phía server. `local/import-json.mjs` nạp file định dạng "Tải toàn bộ dữ liệu (JSON)" vào nơi lưu.

**Tech Stack:** Node ≥ 20 (`node:http`, `node:test`), `mysql2`, MySQL 8.4 (Docker).

**Spec:** `docs/superpowers/specs/2026-12-18-kamyhome-local-hostinger-design.md`, quyền theo `docs/spec/07-du-lieu.md` mục 7.4.

## Global Constraints

- Không sửa `index.html`; `cmp index.html ref/kamyhome-index.txt` phải giống.
- Phụ thuộc npm duy nhất: `mysql2`.
- Cổng mặc định 8091; cookie `kamyhome_sid`; MySQL local container `kamyhome-mysql`, cổng 3307 (3306 đang là của kamyvai), database `kamyhome`.
- Không đưa `.env`, `local/data/`, file xlsx/json của khách lên git.
- Thông báo, tài liệu bằng tiếng Việt.

## Review Focus

1. `update()` lên bản ghi chưa có: phải lỗi `not-found`, không tạo mới (app dựa vào đó để biết lỗi).
2. Hai máy cùng `update` hai trường khác nhau của một bản ghi: cả hai trường còn (trộn ở server, không ghi đè cả bản).
3. `collection().doc()` không tham số rồi `set`: id sinh ở máy khách, server nhận đúng id.
4. Nạp lại cùng file JSON hai lần: không nhân đôi bản ghi (ghi đè theo id).
5. Chế độ demo `KAMY_AUTH=none`: uid `demo-owner` khớp `by` trong dữ liệu demo, vào thẳng quyền chủ.

---

### Task 1: Server, nơi lưu, quyền

**Files:** Create `package.json`, `local/server.mjs`, `local/store.mjs`, `local/mysql-init/01-schema.sql`, `local/docker-compose.yml`, `local/.env.example`, `local/config.json`, `local/chay-kamy.bat`, `local/.gitignore`. Test: `test/server.test.mjs`.

**Interfaces – Produces (HTTP, JSON, cần phiên trừ khi `KAMY_AUTH=none`):**
- `POST /api/set {c,id,data,merge?,origin}` → `{ok}`; merge = trộn nông vào bản cũ.
- `POST /api/update {c,id,data,origin}` → `{ok}` | 404 `{error:"not-found"}`.
- `POST /api/delete {c,id,origin}` → `{ok}`.
- `POST /api/acquire {c,id,holder,ttlMs}` → `{acquired:boolean}`.
- `POST /api/profiles {ids}` → `{[uid]:{name,email}}` (chỉ chủ).
- `POST /api/assets/delete {id}` → `{ok}`.
- SSE `op` gửi bản ghi **sau khi trộn** (`type:"set"`, `data` đầy đủ).

- [ ] Viết `test/server.test.mjs` (khởi server con với `KAMY_DB=file KAMY_AUTH=none KAMY_DATA_DIR=<tmp> PORT=<ngẫu nhiên>`): `set merge giữ trường cũ`, `update thiếu bản ghi trả 404 not-found`, `update trộn nông`, `acquire lần 2 khác holder trả false, cùng holder true`, `GET / có chèn kamy-shim.js trước <script>`.
- [ ] Chạy `node --test test/` → FAIL (chưa có server).
- [ ] Chép từ kamyvai, đổi tên/cổng/cookie, bỏ theme, thêm các API trên; quyền: `backups`, `secure` chỉ chủ đọc ghi; `pin`, `staff`, `invites`, `settings` thành viên đọc, chủ ghi; `members/{uid}` tự ghi.
- [ ] `node --test test/` → PASS. Commit.

### Task 2: Shim

**Files:** Create `local/kamy-shim.js` (từ kamyvai).

- docRef thêm `set(data,{merge})`, `update(obj)`, `acquire({holder,ttlMs})`; collection thêm `add(data)` → docRef; `user.profiles(ids)`; `assets.delete(id)`. Cập nhật bộ nhớ đệm lạc quan (merge/update trộn nông, update bản thiếu thì ném `not-found` không gọi server).
- [ ] Kiểm bằng trình duyệt ở Task 4 (không có bộ test DOM). Commit.

### Task 3: Nạp JSON

**Files:** Create `local/import-json.mjs`. Test: thêm vào `test/server.test.mjs`.

- `node local/import-json.mjs <file> [--replace]`: đọc `cols` (`{c:[{id,data}]}`), bỏ `secure`, `pin`; ghi bằng `store.saveDoc` (không chạy server); in bảng so `counts`. Đọc cùng biến môi trường/`.env` như server.
- [ ] Test `nạp file mẫu 2 lần vẫn đúng số bản ghi` (KAMY_DB=file). Commit.

### Task 4: Chạy demo

- [ ] `local/.env` (mật khẩu ngẫu nhiên), `docker compose up -d`, `npm install`, nạp `local/data/seed-demo.json`, `npm start` với `KAMY_AUTH=none`.
- [ ] Mở trình duyệt: thấy 2 mã hàng, tồn 62626 = 300, 7708 = 100; 4 khách; chi nhánh Huỳnh; lương 2 người. Tạo thử một phiếu bán, mở tab thứ hai thấy cập nhật.
- [ ] Cập nhật `AGENTS.md` mục Lệnh. Commit.
