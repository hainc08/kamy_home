# Kamyhome lên web service chạy thật (production) – kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Khách dùng kamyhome hằng ngày trên một domain riêng: đăng nhập thật, nhân viên được mời, dữ liệu thật chuyển từ claude.ai sang đủ và khớp số, ảnh cũ còn, sao lưu tự động, có cách khôi phục và vận hành khi sự cố.

**Architecture:** Giữ nguyên kiến trúc đã chạy ở bản demo (shim `window.claude` + server Node + MySQL/MariaDB dạng bảng `docs`, `index.html` không sửa). Kế hoạch này làm cứng server cho môi trường thật (kiểm cấu hình, chống dò mật khẩu, hết hạn phiên, chặn gọi chéo trang, sao lưu, ảnh cũ, link claude.ai), thêm CI, rồi dựng môi trường production riêng (nhánh `prod`) và chuyển dữ liệu theo một lần chốt sổ.

**Tech Stack:** Node ≥ 20 (`node:http`, `node:test`, `node:zlib`), `mysql2`, MariaDB trên Hostinger / MySQL 8.4 ở máy, GitHub Actions, Hostinger Node.js hosting (auto-deploy từ Git).

**Spec:** `docs/spec/00-tong-quan.md` (mục 7 NFR, 10 lộ trình, 11 rủi ro), `docs/spec/06-he-thong.md` (BR-AU, nhân viên, sao lưu), `docs/spec/07-du-lieu.md` mục 7.4 (quyền), thiết kế `docs/superpowers/specs/2026-12-18-kamyhome-local-hostinger-design.md`.

## Lộ trình tổng (để biết kế hoạch này nằm ở đâu)

| Giai đoạn | Nội dung | Trạng thái |
| --- | --- | --- |
| MVP-1 Local | server + shim + MySQL, mọi màn chạy | Xong (18/12) |
| Demo | `demo` → kamyhome.manabihub.me, không đăng nhập, dữ liệu Excel | Xong (18/12) |
| **P1 Làm cứng server** | Task 1–7 dưới đây | Kế hoạch này |
| **P2 Production + chuyển dữ liệu** | Task 8–10 dưới đây (MVP-2, MVP-3 của spec) | Kế hoạch này |
| MVP-4 AI | `/api/ai` gọi Claude API, bật 8 điểm AI | Kế hoạch riêng, viết sau khi go-live (cần khóa API, ngân sách) |
| GĐ2 | sửa [LỆCH] khách chốt, kiểm quyền ở server, chuyển tồn kho/công nợ lên server | Kế hoạch riêng theo ticket |

AI không nằm trong kế hoạch này: app chạy đủ khi `sample = null` (nút AI ẩn), go-live không phụ thuộc AI.

## Global Constraints

- Không sửa `index.html`; `cmp index.html ref/kamyhome-index.txt` luôn giống. Lỗi trong file gốc sửa lúc phục vụ qua `HTML_FIXES` (`local/server.mjs`), mỗi sửa có test.
- Không đổi logic nghiệp vụ; số liệu (tồn, giá vốn, công nợ, tồn quỹ, lãi lỗ) phải khớp prototype với cùng dữ liệu.
- Phụ thuộc npm duy nhất: `mysql2`. Không thêm framework.
- SQL chạy được cả MySQL 8 và MariaDB: không `CAST(? AS JSON)`, không `VALUES (...) AS n`.
- Server một tiến trình (dữ liệu giữ trong bộ nhớ): không chạy nhiều instance cho cùng database.
- Không đưa dữ liệu thật, ảnh, `.env*`, file sao lưu lên git. Mật khẩu chỉ nằm trong biến môi trường Hostinger và file `local/.env.*` (đã gitignore).
- Thông báo, tài liệu, commit bằng tiếng Việt.
- Cookie `kamyhome_sid`; phiên hết hạn sau 180 ngày (NFR-01).
- Production: `KAMY_ENV=production`, `KAMY_SIGNUP=invite`, `OWNER_EMAILS` bắt buộc, cấm `KAMY_AUTH=none` (BR-AU-07).

## Review Focus

1. Production lỡ đặt `KAMY_AUTH=none` hoặc thiếu `OWNER_EMAILS`: server phải từ chối khởi động, không được chạy mở (Task 1 test `production thiếu OWNER_EMAILS thì lỗi`, `production cấm KAMY_AUTH=none`).
2. Ai đó thử mật khẩu liên tục một email: sau 5 lần sai trong 15 phút trả 429, kể cả khi lần thứ 6 đúng (Task 2 test `sai 5 lần thì khóa 15 phút`).
3. Trang lạ gửi POST tới `/api/set` bằng cookie của chủ shop: phải bị chặn 403 (Task 2 test `POST có Origin lạ bị chặn`).
4. Khôi phục từ file sao lưu tự động: nạp lại phải ra đúng số bản ghi từng nhóm (Task 4 test `sao lưu rồi nạp lại ra đúng dữ liệu`).
5. Ảnh cũ có id lạ (dấu `/`, `..`): không được đọc file ngoài thư mục ảnh (Task 5 test `id ảnh có .. bị từ chối`).

---

## P1 – Làm cứng server

### Task 1: Kiểm cấu hình khi khởi động + `/healthz`

**Files:**
- Create: `local/config-check.mjs`
- Modify: `local/server.mjs` (gọi `checkConfig` trước khi mở nơi lưu; thêm route `/healthz`)
- Test: `test/config-check.test.mjs`, thêm vào `test/server.test.mjs`

**Interfaces:**
- Produces: `checkConfig(env: object) -> { errors: string[], warnings: string[] }`. Server in từng lỗi rồi `process.exit(1)` khi `errors.length`.
- Produces: `GET /healthz` (không cần đăng nhập) → `200 {ok:true, store:"mysql"|"file", docs:<tổng số bản ghi>, uptimeS:<số giây>}`.

- [ ] **Step 1: Viết test**

```js
test("production thiếu OWNER_EMAILS thì lỗi", () => {
  const r = checkConfig({ KAMY_ENV: "production", KAMY_SIGNUP: "invite", KAMY_DB: "mysql", KAMY_DATA_DIR: "/x" });
  assert.ok(r.errors.some((e) => e.includes("OWNER_EMAILS")));
});
test("production cấm KAMY_AUTH=none", () => {
  const r = checkConfig({ KAMY_ENV: "production", KAMY_AUTH: "none", KAMY_SIGNUP: "invite", OWNER_EMAILS: "a@b.vn", KAMY_DB: "mysql", KAMY_DATA_DIR: "/x" });
  assert.ok(r.errors.some((e) => e.includes("KAMY_AUTH")));
});
test("production đủ cấu hình thì không lỗi", () => {
  const r = checkConfig({ KAMY_ENV: "production", KAMY_SIGNUP: "invite", OWNER_EMAILS: "a@b.vn", KAMY_DB: "mysql", KAMY_DATA_DIR: "/x" });
  assert.deepEqual(r.errors, []);
});
test("demo KAMY_AUTH=none thiếu KAMY_NOINDEX chỉ cảnh báo", () => {
  const r = checkConfig({ KAMY_AUTH: "none" });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes("KAMY_NOINDEX")));
});
// server.test.mjs
test("GET /healthz trả ok và số bản ghi", async () => {
  const b = await (await fetch(BASE + "/healthz")).json();
  assert.equal(b.ok, true); assert.equal(b.store, "file"); assert.equal(typeof b.docs, "number");
});
```

- [ ] **Step 2:** `node --test test/` → FAIL (chưa có module, chưa có route).
- [ ] **Step 3:** Viết `checkConfig`. Luật production (`KAMY_ENV=production`): lỗi khi `KAMY_AUTH=none`, khi `KAMY_SIGNUP` khác `invite`, khi `OWNER_EMAILS` rỗng, khi `KAMY_DB` khác `mysql`, khi thiếu `KAMY_DATA_DIR`. Mọi môi trường: cảnh báo khi `KAMY_AUTH=none` mà `KAMY_NOINDEX` khác `1`. Thêm `/healthz` trước đoạn kiểm đăng nhập.
- [ ] **Step 4:** `node --test test/` → PASS.
- [ ] **Step 5:** Commit `server: kiểm cấu hình production khi khởi động, thêm /healthz`.

### Task 2: Chống dò mật khẩu, hết hạn phiên, chặn gọi chéo trang, header bảo mật

**Files:**
- Modify: `local/server.mjs`
- Test: `test/security.test.mjs` (khởi server con **không** đặt `KAMY_AUTH=none`, `KAMY_DB=file`, thư mục tạm; dùng lại cách khởi động ở `test/server.test.mjs` – tách hàm `startServer(env) -> {base, stop}` ra `test/helpers.mjs` và cho cả hai file test dùng)

**Interfaces:**
- Produces: `/api/login` trả `429 {error:"Sai quá nhiều lần, thử lại sau 15 phút"}` khi một email có ≥ 5 lần sai trong 15 phút (đếm theo email, trong bộ nhớ). Đăng nhập đúng xóa bộ đếm.
- Produces: phiên quá 180 ngày (`sessions[token].at`) bị xóa và coi như chưa đăng nhập (401).
- Produces: mọi `POST /api/*` có header `Origin` khác `https://<Host>`/`http://<Host>` → `403 {error:"bad-origin"}`. Không có `Origin` thì cho qua (curl, app cũ).
- Produces: header trên mọi phản hồi: `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `X-Frame-Options: SAMEORIGIN`; thêm `Strict-Transport-Security: max-age=15552000` khi `x-forwarded-proto` là https.

- [ ] **Step 1: Viết test**

```js
test("sai 5 lần thì khóa 15 phút", async () => {
  await login("a@b.vn", "matkhau1");                                  // tạo tài khoản (đăng ký mở)
  for (let i = 0; i < 5; i++) assert.equal((await login("a@b.vn", "sai-sai")).status, 401);
  assert.equal((await login("a@b.vn", "matkhau1")).status, 429);
});
test("POST có Origin lạ bị chặn", async () => {
  const r = await fetch(base + "/api/set", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: cookie }, body: JSON.stringify({ c: "x", id: "y", data: {} }) });
  assert.equal(r.status, 403); assert.equal((await r.json()).error, "bad-origin");
});
test("phiên quá 180 ngày bị từ chối", async () => { /* ghi sessions.json với at = Date.now() - 181 ngày rồi khởi server, gọi /api/me → 401 */ });
test("header bảo mật có mặt", async () => {
  const r = await fetch(base + "/");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "SAMEORIGIN");
});
```

- [ ] **Step 2:** `node --test test/` → FAIL.
- [ ] **Step 3:** Cài đặt trong `local/server.mjs` theo Interfaces. Bộ đếm sai: `Map<email, number[]>` (mốc thời gian), bỏ mốc cũ hơn 15 phút mỗi lần kiểm.
- [ ] **Step 4:** `node --test test/` → PASS (cả test cũ).
- [ ] **Step 5:** Commit `server: chống dò mật khẩu, phiên hết hạn 180 ngày, chặn POST khác nguồn, header bảo mật`.

### Task 3: Đặt lại mật khẩu bằng lệnh

Không có gửi email, nên chủ shop quên mật khẩu thì IT đặt lại bằng lệnh chạy trên hosting (`hosting_shell_run`) hoặc ở máy (remote connection tạm như lúc nạp dữ liệu).

**Files:**
- Create: `local/reset-password.mjs`
- Test: `test/reset-password.test.mjs`

**Interfaces:**
- Consumes: `fileStore`/`mysqlStore` của `local/store.mjs`; cách băm `scrypt(pw, salt, 32)` như `hashPw` ở server – chuyển `hashPw` sang `local/auth.mjs` (`export hashPw(pw, salt) -> string`) để server và lệnh dùng chung.
- Produces: `node local/reset-password.mjs <email>` → sinh mật khẩu ngẫu nhiên 12 ký tự, lưu, in đúng một dòng `Mật khẩu mới của <email>: <mk>`, xóa mọi phiên của email đó. Email chưa có → in lỗi, exit 1.

- [ ] **Step 1:** Test `đặt lại mật khẩu rồi đăng nhập được bằng mật khẩu mới, mật khẩu cũ hết dùng` (chế độ file: đăng ký qua server, tắt server, chạy lệnh, bật lại, đăng nhập).
- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS.
- [ ] **Step 5:** Commit `lệnh đặt lại mật khẩu cho chủ shop, nhân viên`.

### Task 4: Sao lưu tự động trên server (NFR-06)

**Files:**
- Create: `local/backup.mjs`
- Modify: `local/server.mjs` (lên lịch), `local/import-json.mjs` (đọc được file `.json.gz`)
- Test: `test/backup.test.mjs`

**Interfaces:**
- Produces: `writeBackup(dir: string, docs: object, now: number) -> string` – ghi `<dir>/kamyhome-<YYYYMMDD-HHmm>.json.gz` (giờ Việt Nam) đúng định dạng full-export `{v:1, kind:"full-export", app:"kamyhome", at, by:"server-backup", cols:{c:[{id,data}]}, counts}`, bỏ nhóm `sessions` không có trong docs; trả đường dẫn.
- Produces: `pruneBackups(dir: string, keep = 14) -> string[]` – xóa file sao lưu cũ nhất, trả danh sách đã xóa.
- Server: chạy sao lưu lúc khởi động nếu bản mới nhất cũ hơn 24 giờ, sau đó mỗi ngày lúc 02:00 giờ Việt Nam; thư mục `<KAMY_DATA_DIR>/backups`. Lỗi sao lưu chỉ ghi log, không làm sập server.

- [ ] **Step 1: Viết test**

```js
test("sao lưu rồi nạp lại ra đúng dữ liệu", () => {
  const f = writeBackup(dir, { products: { A: { code: "A" } }, moves: { m1: { type: "in" } } }, Date.UTC(2026, 11, 18, 19, 0));
  assert.match(path.basename(f), /^kamyhome-20261219-0200\.json\.gz$/);   // 19:00 UTC = 02:00 hôm sau giờ VN
  execFileSync(process.execPath, [IMPORT, f], { env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir2 } });
  assert.deepEqual(Object.keys(readJson(path.join(dir2, "db/products.json"))), ["A"]);
});
test("giữ 14 bản mới nhất", () => { /* tạo 16 file, pruneBackups → xóa đúng 2 file cũ nhất */ });
```

- [ ] **Step 2:** FAIL. **Step 3:** cài đặt (`zlib.gzipSync`; import-json nhận diện đuôi `.gz` rồi `gunzipSync`). **Step 4:** PASS.
- [ ] **Step 5:** Commit `sao lưu tự động hằng ngày trên server, giữ 14 bản, nạp lại bằng import-json`.

Ảnh (`<KAMY_DATA_DIR>/assets`) không nén vào bản sao lưu này: dựa vào sao lưu tài khoản của Hostinger, và Task 10 ghi trong runbook cách chép thư mục ảnh về máy hằng tuần.

### Task 5: Ảnh cũ từ claude.ai (R4)

File "Tải toàn bộ dữ liệu (JSON)" có `assets: [{id, url, refs}]`; app gọi ảnh bằng `'/_blob/'+encodeURIComponent(id)`. Giữ nguyên id trong dữ liệu, server phục vụ id cũ từ thư mục riêng – không phải sửa bản ghi nào.

**Files:**
- Modify: `local/server.mjs` (`assetFile`)
- Create: `local/import-assets.mjs`
- Test: thêm vào `test/server.test.mjs`

**Interfaces:**
- Produces: `GET /_blob/<id>` với id không bắt đầu bằng `local/`: tìm `<DATA>/assets/legacy/<id>.<ext>` (ext trong `MIME`); id phải khớp `/^[A-Za-z0-9_\-.]{1,200}$/` và khác `.`/`..`, ngược lại 404.
- Produces: `node local/import-assets.mjs <thư-mục-ảnh> [file-export.json]` – chép các file tên `<id>.<ext>` vào `legacy/`; nếu có file export thì in danh sách id được dữ liệu dùng mà chưa có ảnh.

- [ ] **Step 1:** Test `ảnh cũ có trong legacy thì phục vụ được` (tạo `legacy/abc123.jpg`, GET `/_blob/abc123` → 200 `image/jpeg`) và `id ảnh có .. bị từ chối` (GET `/_blob/..%2Fdb%2Fproducts` → 404).
- [ ] **Step 2:** FAIL. **Step 3:** cài đặt. **Step 4:** PASS.
- [ ] **Step 5:** Commit `phục vụ ảnh cũ từ claude.ai giữ nguyên id, lệnh nạp ảnh`.

Lấy ảnh từ claude.ai là việc của chủ shop khi còn truy cập được (chưa có cách tự động, xem Câu hỏi mở 3).

### Task 6: Đổi link claude.ai cứng sang domain đang chạy (R6)

`index.html` dòng 3077 `APP_LINK='https://claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr';` (dùng 10 chỗ: thư mời nhân viên, Excel, file xuất).

**Files:** Modify `local/server.mjs` (`HTML_FIXES`), test thêm vào `test/server.test.mjs`.

- [ ] **Step 1:** Test `GET / thay APP_LINK bằng domain đang chạy`: HTML chứa `APP_LINK=location.origin+'/';` và không còn `claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr`.
- [ ] **Step 2:** FAIL. **Step 3:** thêm cặp vào `HTML_FIXES`. Sửa test độ dài ở test cũ cho khớp (so độ dài sau mọi sửa). **Step 4:** PASS.
- [ ] **Step 5:** Kiểm tay: màn Nhân viên → mời → link trong thư mời là domain đang mở. Commit `server: link trong thư mời, Excel trỏ về domain đang chạy thay vì claude.ai`.

### Task 7: CI chạy test mỗi lần push

**Files:** Create `.github/workflows/test.yml`.

- Chạy trên `push` (mọi nhánh) và `pull_request`; `ubuntu-latest`, Node 22, `npm ci`, `npm test`, thêm bước `cmp index.html ref/kamyhome-index.txt`.
- [ ] Đẩy nhánh, xem tab Actions xanh. Commit `ci: chạy test và kiểm index.html gốc mỗi lần push`.
- Quy ước từ đây: chỉ đưa lên `demo`/`prod` commit đã xanh trên `main`.

## P2 – Production và chuyển dữ liệu

### Task 8: Diễn tập chuyển dữ liệu thật (MVP-2, rủi ro R3)

Không có code mới; đây là bài kiểm số liệu, làm **trước** khi dựng production.

**Files:** Create `docs/van-hanh/doi-chieu-so-lieu.md` (mẫu bảng, không chứa số thật của khách – số thật ghi ở file ngoài git `local/data/doi-chieu-<ngày>.md`).

- [ ] Chủ shop bấm ⚙ → "Tải toàn bộ dữ liệu (JSON)" trên claude.ai và chụp màn: Kho (tổng tồn, tiền vốn trong kho), Khách (6 ô công nợ), Báo cáo "Tất cả" (tồn quỹ, vốn ban đầu, vốn thực tế, lãi lỗ), 5 mã hàng nhiều giao dịch nhất (tồn theo màu × size, giá vốn).
- [ ] Ở máy: `node local/import-json.mjs <file> --replace` vào MySQL local, `node local/import-assets.mjs <thư-mục-ảnh> <file>`.
- [ ] Mở app local, ghi các số tương ứng vào bảng. **Đạt khi mọi số khớp tới từng đồng / từng cái.** Lệch → dừng, mở ticket, tìm nguyên nhân ở shim (ngữ nghĩa merge/update/thứ tự `orderBy`) trước khi đi tiếp.
- [ ] Commit mẫu bảng `docs: mẫu bảng đối chiếu số liệu khi chuyển dữ liệu`.

### Task 9: Dựng môi trường production (MVP-3)

**Files:** Create `docs/van-hanh/runbook.md`; `local/.env.hostinger-prod` (gitignore, không commit).

- [ ] Tạo nhánh `prod` từ commit `main` đã xanh CI; đẩy lên GitHub.
- [ ] Hostinger: website Node.js cho domain production (Câu hỏi mở 1), Git auto-deploy nhánh `prod`, `app_type=express`, `entry_file=local/server.mjs`, Node 22 – như cấu hình đang chạy ở `kamyhome.manabihub.me`.
- [ ] Database mới `u774510961_kamyhome_prod` (không dùng chung với demo), mật khẩu sinh ngẫu nhiên.
- [ ] Biến môi trường: `KAMY_ENV=production`, `KAMY_DB=mysql`, `KAMY_SIGNUP=invite`, `OWNER_EMAILS=<email chủ>`, `KAMY_DATA_DIR=/home/u774510961/kamyhome-prod-data`, `MYSQL_*`. **Không** đặt `KAMY_AUTH`, **không** đặt `KAMY_NOINDEX`.
- [ ] Kiểm: `https://<domain>/healthz` → `ok:true, store:"mysql"`; HTTPS hợp lệ; email lạ đăng ký → 403 "Email này chưa được chủ cửa hàng mời"; chủ đăng ký được và thấy "chủ shop"; chủ mời 1 email thử → email đó đăng ký được, admin mở màn Nhân viên thấy ghép quyền; đăng xuất về form đăng nhập.
- [ ] Tạo website thứ hai không cần: bản demo giữ ở `kamyhome.manabihub.me` để khách thử nghiệp vụ mới trước khi lên `prod`.
- [ ] Viết `docs/van-hanh/runbook.md`: deploy (merge `main` → `prod`, push), quay lại bản trước (push commit cũ lên `prod` hoặc Redeploy bản trước trong hPanel), khôi phục từ sao lưu (Task 4), đặt lại mật khẩu (Task 3), thêm/bỏ nhân viên, chép thư mục ảnh về máy hằng tuần, theo dõi `/healthz` (UptimeRobot hoặc tương đương, 5 phút/lần). Commit `docs: runbook vận hành production`.

### Task 10: Chuyển hẳn sang web (go-live)

- [ ] Hẹn giờ chốt với khách (ngoài giờ bán). Thông báo nhân viên ngừng ghi trên claude.ai từ giờ đó.
- [ ] Chủ shop tải "Tải toàn bộ dữ liệu (JSON)" lần cuối + ảnh. Tắt app production (đặt lại biến môi trường để dừng, hoặc tạm thời trỏ trang bảo trì), nạp bằng remote connection tạm: `import-json --replace` + `import-assets`, xóa remote connection, khởi động lại.
- [ ] Đối chiếu số như Task 8 trên production. Lệch → quay về claude.ai, không mở cho nhân viên.
- [ ] Đạt → chủ đăng nhập, đặt lại mật mã thao tác (PIN) và mật khẩu bảo mật (không chuyển được từ claude.ai), mời lại nhân viên.
- [ ] Theo dõi 7 ngày đầu: kiểm `/healthz`, có file sao lưu mới mỗi ngày, hỏi khách số cuối ngày có khớp sổ tay không.

---

## Câu hỏi mở (cần anh/chị trả lời trước Task 9)

1. **Domain production** là gì (domain riêng của khách hay subdomain manabihub.me)? Ai giữ DNS?
2. **Email chủ shop** dùng làm `OWNER_EMAILS` (một hay nhiều người)?
3. **Ảnh trên claude.ai**: khách tải được thủ công không, khoảng bao nhiêu ảnh? Nếu quá nhiều cần làm công cụ riêng.
4. **Ngày go-live** mong muốn, và 14 câu hỏi [LỆCH] ở `docs/spec/00-tong-quan.md` mục 12 khách có cần chốt trước go-live không (mặc định: không, giữ hành vi prototype).
5. **AI (MVP-4)** có cần ngay lúc go-live không (cần `ANTHROPIC_API_KEY` và ngân sách hằng tháng)?
