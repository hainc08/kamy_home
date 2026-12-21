# AGENTS.md

Hướng dẫn chung cho mọi trợ lý lập trình (Claude Code, Codex, Gemini CLI) làm việc trong repo này. `CLAUDE.md` và `GEMINI.md` chỉ trỏ về file này: sửa ở đây, đừng chép nội dung sang hai file kia.

## Dự án

Kamyhome: phần mềm quản lý shop quần áo có xưởng may (kho theo mã × màu × size, phiếu nhập bán, công nợ, sản xuất qua các xưởng, vải và NVL, chi nhánh, thu chi, báo cáo lãi lỗ), giao diện tiếng Việt, điện thoại trước. Khách hàng đã tự làm bản prototype dưới dạng artifact trên Claude mobile. Việc của repo: cho app đó chạy ngoài claude.ai, trước trên máy (local), sau trên Hostinger với MySQL, hành vi giữ y hệt bản khách đã duyệt.

Remote: `https://github.com/hainc08/kamy_home.git`, nhánh `main`.

## Đọc trước khi làm

- `docs/spec/` (bắt đầu từ `00-tong-quan.md`): đặc tả yêu cầu chuẩn, có mã US/BR/NFR, ma trận quyền, công thức, câu hỏi mở. Đây là tài liệu làm việc chính; chỗ đánh [LỆCH] giữ hành vi prototype cho tới khi khách chốt.
- `docs/data/kamyhome-spec-trien-khai.md`: spec gốc bên IT viết từ code (tham khảo) (vai trò, 31 quyền, module, 16 quy tắc nghiệp vụ, 34 nhóm dữ liệu, phụ thuộc Claude, chuyển dữ liệu, checklist kiểm thử).
- `docs/superpowers/specs/2026-12-18-kamyhome-local-hostinger-design.md`: thiết kế đã chọn cho việc chạy ngoài claude.ai.
- `C:\Users\Admin\work\kamyvai-web`: dự án anh em (app Kamy vải) đã chạy thật theo đúng cách này. Lấy `local/server.mjs`, `local/store.mjs`, `local/kamy-shim.js`, `local/mysql-init/01-schema.sql`, `local/docker-compose.yml` làm gốc.

## Quy tắc cứng

- **Không sửa `index.html`.** Đây là prototype của khách (1,5 MB, 8.381 dòng), giống từng byte với `ref/kamyhome-index.txt`. Mọi thay đổi hành vi đi qua lớp shim hoặc server; server chèn `<script src="/kamy-shim.js">` trước thẻ `<script>` đầu tiên khi phục vụ trang. Kiểm: `cmp index.html ref/kamyhome-index.txt`. Lỗi trong chính file gốc thì sửa lúc phục vụ bằng `HTML_FIXES` trong `local/server.mjs` (thay đúng chuỗi, không khớp thì bỏ qua), kèm test. `HTML_FIXES` chia nhóm, mỗi nhóm chỉ áp khi mọi chuỗi của nhóm khớp đúng một lần. Các nhóm: sửa `@media(max-width:520px){` dòng 51 quên đóng; tồn âm vẫn cho phiếu làm tồn tăng; Kiểm kê ô âm hỏi lý do; tồn đầu kỳ chỉ chủ shop hoặc người có quyền `i_edit`; `kp_app` mở `window.KPAPP` (getter) vì toàn bộ script app nằm trong một khối `{ }`, biến `let/const` và hàm `async` không ra phạm vi toàn cục; `ai_tat_van_hien` giữ lệnh ghim và nút đính kèm khi AI tắt; `nhan_vien_tai_khoan`, `giao_viec` nối vào `local/kamy-tai-khoan.js`; `mat_ma_ly_do`, `bao_thieu_mat_ma` nối hộp mật mã của app vào hộp mật mã kèm lý do; `quyen_lich_su` thêm ô quyền `h_view`, `t_ok`; `phieu_thieu` nối màn kiểm tra phiếu và phiếu chi nhánh vào `local/kamy-ban.js`; `chuyen_hang` nối phiếu nhận hàng, trả về kho vào `local/kamy-chuyen.js`; `dang_chuyen`, `dang_chuyen_tai_san` cộng hàng đang chuyển vào Vốn thực tế và tổng tài sản; `chan_trung` nối các ô tên, mã vào `local/kamy-trung.js`; `dau_ky_gia`, `dau_ky_man_hinh` nối giá trị hàng đầu kỳ ở xưởng và màn Nhập tồn đầu kỳ vào `local/kamy-dauky.js`; `hai_may_cung_luc`, `hai_may_sua_ma`, `hai_may_sua_khach` (CR-024: hai máy cùng ghi, `kpKeep` ở `local/kamy-patch.js`); `khoi_phuc_nvl`, `gui_xuong_da_chuyen`, `ket_so_tien_den` (CR-024). Tính năng thêm (hộp lý do sửa tồn âm, hộp mật mã và lý do, màn Lịch sử chỉnh sửa, xóa lịch sử) nằm ở `local/kamy-patch.js`, server chèn trước `</body>`.
- Số liệu (tồn, giá vốn, công nợ, tồn quỹ, lãi lỗ) phải khớp bản trên claude.ai với cùng dữ liệu. Không "sửa giúp" logic nghiệp vụ trong app.
- Không đưa dữ liệu thật của khách lên git (file JSON xuất dữ liệu, ảnh, `.env`).

## Kiến trúc

**App (`index.html`)**: một file, JavaScript thuần, không framework, không bước build. CSS dòng 1–294, khung HTML các màn `#v-*` dòng 294–500, một khối `<script>` ~1,4 MB. Bảng dòng → phần chức năng ở spec mục 4.

- Toàn bộ dữ liệu tải về trình duyệt và giữ trong biến toàn cục tên ngắn (`P` mã hàng, `MV` phiếu, `PY` thanh toán, `PA` khách/NCC, `MP` phiếu sản xuất, `MU` xưởng, `MATS`, `MMV`, `BOM`, `BRS`, `BM`, `BPY`…). Báo cáo, công nợ, tồn chi nhánh, giá vốn FIFO (`rcBuild`) đều tính ở trình duyệt.
- Code thêm dần qua nhiều đợt; nhiều hàm bị bọc lại ở phần sau (`{const _x=fn; fn=function(){…}}`). Hành vi thật của một hàm có thể nằm ở nhiều chỗ: grep hết tên hàm trước khi kết luận.
- App lấy dịch vụ qua `await claude.use(name)` (khởi động ở cuối file, ~dòng 8210): `db`, `user`, `assets`, `sample` (AI), `downloads`, `dictation`. Không có `window.claude` thì app chỉ hiện "Hãy mở ứng dụng này trên claude.ai".
- `db` có API kiểu Firestore và app dùng đúng tập này: `collection(c)`, `doc('c/id')`, `get`, `set(data, {merge})`, `update(obj)` (khóa phẳng, không đường dẫn chấm, không FieldValue), `delete`, `collection.add`, `collection.doc()` không tham số, `orderBy('at', 'asc'|'desc')`, `onSnapshot`, và `doc.acquire({holder, ttlMs})` (khóa ngắn khi ghi tồn kho, ~dòng 1734; không có thì app vẫn chạy). Snapshot cần `docs`, `size`, `empty`, `forEach`, `id`, `exists`, `data()`.
- `liveDb` (~dòng 3357–3397) bọc `db` để cập nhật giao diện ngay trước khi server trả lời; nó gọi `collection.doc()` rồi `set`, nên shim phải sinh id phía máy khách.
- `user`: `id()`, `me()`, `isOwner()`, `canEdit()`, `can('data.write')`, `profiles(ids)`. `assets`: `upload(blob)` → `{id}`, `delete(id)`; ảnh xem qua `/_blob/{id}`. `sample(messages, {onText, tools, images, modelTier})` với `onText({text})` nhận toàn bộ chữ đến lúc đó; `sample.json(prompt, opts)`.

**Phần chạy ngoài claude.ai (theo thiết kế, dựng từ kamyvai-web)**: `local/kamy-shim.js` dựng `window.claude` trong trình duyệt; `local/server.mjs` (Node ≥ 20, `node:http` thuần, phụ thuộc duy nhất `mysql2`) giữ toàn bộ dữ liệu trong bộ nhớ, ghi xuống MySQL bảng `docs(coll, id, data JSON)` (cộng `users`, `sessions`, `meta`), đồng bộ thời gian thực bằng SSE `/api/events`; `local/store.mjs` chọn MySQL hoặc file JSON. Merge/update làm ở server để hai máy không ghi đè nhau. Quyền ở server: luật của kamyvai cộng 7 quy tắc ở spec mục 5; quyền chi tiết của Bán hàng, Thủ kho phần lớn vẫn chỉ kiểm ở trình duyệt; server đọc thêm `rights.i_edit` (lưu `settings/openstock`), chặn đăng nhập và đăng xuất ngay người bị khóa, bị xóa. **Tài khoản (bản có đăng nhập, CR-003)**: đăng nhập bằng tài khoản (`local/login.html`), ba cấp Admin (email trong `OWNER_EMAILS`), Chủ shop, Member; luật ở `local/accounts.mjs`, chỉ ghi qua `/api/accounts/*`. Bảng `users` khóa bằng email (Admin, tài khoản cũ) hoặc `u:<uid>` (tạo mới): chỉ khóa email mới thành Admin, đừng đổi. Nhân viên cắt, Nhân viên giao không vào app: server phục vụ `local/viec.html`, chỉ cho gọi `/api/viec*`; việc được giao nằm ở nhóm riêng `cutjobs`, `shipjobs` (`local/jobs.mjs`), không sửa `cutords`, `moves`. Màn Nhân viên (danh sách → chi tiết), khung giao việc, nút Đăng xuất ở `local/kamy-tai-khoan.js` (không chèn vào bản demo). **Chuyển hàng hai bên (CR-004)**: phiếu chờ nằm ở nhóm `transfers`, mọi bước đi qua `POST /api/transfer` (luật ở `local/transfer.mjs`, màn hình ở `local/kamy-chuyen.js`); xong mới ghi `bmoves` cùng mã. Không ghi thẳng `bmoves` loại `in`, `back`. Một bước ghi nhiều bản thì dùng `writeMany` (một giao dịch MySQL), đừng ghi từng bản. Đổi cách ghi khiến trang đang mở từ trước ghi sai thì tăng `VER` (`kamy-shim.js`) cùng `CLIENT_VER` (`server.mjs`). **Đổi mã, tên màu, size**: shim gửi kèm `ren`, server đổi mọi phiếu cùng lúc (`local/rename.mjs`); nhóm dữ liệu mới có chứa mã hàng thì thêm vào `COLLS` ở đó. Còn hàng ở bất cứ đâu thì không đổi được mã; mã hàng không xóa, chỉ dừng kinh doanh (`products.stop`, CR-016). **Phiếu đã hủy, xóa, sửa (CR-015)**: màn hình ở `local/kamy-phieu.js`, gom dòng ở `local/slips.mjs`, API `/api/slips`; khôi phục và sửa lại gọi hàm của app qua `KPAPP`. Dòng `audit` của lần sửa phiếu giữ cả bản cũ ở trường `was` (không trả ra ở `/api/audit`; đọc bằng `listAudit({ full: true })`). `logs` chỉ gửi cho Admin, Chủ shop; khôi phục chỉ Admin, Chủ shop. **Phiếu đủ thông tin (CR-017)**: luật ở `local/slipcheck.mjs`, dùng chung cho server (422) và màn hình (server ghép file này vào đầu `/kamy-ban.js`, nên trong đó không import). Loại phiếu mới có tiền thì khai ở `needInfo`. Bảng màu × size trên điện thoại chỉ xếp lại bằng CSS ở `local/kamy-ban.js`, không viết lại ô nhập. **Mã trùng, tên trùng (CR-006 A, CR-014 C)**: luật ở `local/dupcheck.mjs`, dùng chung cho server (409) và màn hình (ghép vào đầu `/kamy-trung.js`, không import); form tạo mới có ô mã, ô tên thì thêm một dòng vào `FORMS` ở `local/kamy-trung.js`. Ghi hàng loạt của Admin (khôi phục, nạp lại) bật `window.kpBulk` để shim gửi `bulk`. **Tồn đầu kỳ (CR-006 B)**: chỉ ghi qua `POST /api/openstock` (`local/openstock.mjs`, màn hình `local/kamy-dauky.js`); hàng đang ở xưởng là phiếu `mprod` op `ot` có `ov`, chỗ nào duyệt `mprod` theo `op` thì nhớ loại này. Lớp CSS mới bắt đầu bằng `kp` thì tìm trong `local/` xem đã có chưa (`kpov` là lớp phủ cả màn). **Gợi ý mã** ở trang chủ: `local/kamy-goiy.js`. **Quyền chi tiết của Chủ shop (CR-023)**: Admin bật, tắt ở màn Nhân viên; server chặn từng lần ghi theo `local/rightcheck.mjs` (chỉ áp cho Chủ shop, Admin luôn đủ quyền); nhóm dữ liệu hoặc trường tự cập nhật mới thì thêm vào đó kèm ca trong `test/rightcheck.test.mjs`. Bản ghi `staff` của Chủ shop chưa có `rv` là đời cũ, coi như đủ quyền. **Mật mã và lý do (CR-005)**: sửa, hủy, xóa phải kèm "vé" (`/api/pin/ticket`), thiếu thì server trả 428; luật ở `local/guard.mjs`. App thêm trường tự cập nhật mới thì thêm vào bảng `AUTO` ở đó kèm ca trong `test/guard.test.mjs`, không thì bán hàng, nhập hàng sẽ bị chặn. Lịch sử chỉnh sửa: server ghi bảng `audit` mỗi lần ghi thành công (ai, nút bấm do shim gửi kèm, trường cũ → mới), không gửi trong snapshot, không nạp lên bộ nhớ (`addAudit`/`listAudit` trong `local/store.mjs`), không nằm trong sao lưu và không bị `import-json` đụng tới; đọc từng trang qua `GET /api/audit` (ai thấy dòng nào: `local/audit-view.mjs`); xóa qua `/api/audit/delete`, `/api/audit/wipe`, mỗi lần xóa để lại một dòng mã kết thúc `_keep` không xóa được.

## Lệnh

```
cp local/.env.example local/.env     # điền mật khẩu MySQL (lần đầu)
cd local && docker compose up -d     # MySQL 8.4, container kamyhome-mysql, cổng 3307
npm install
npm start                            # http://127.0.0.1:8091 (cổng trong local/config.json, đổi bằng PORT)
KAMY_AUTH=none npm start             # bản demo: không đăng nhập, vào thẳng quyền chủ shop (uid demo-owner)
KAMY_DB=file npm start               # không cần MySQL, lưu file JSON trong local/data
npm test                             # test server (node:test, chế độ file, không cần MySQL)
node test/ui/run.mjs [PH-,CN-12] [--vp=pc]  # testcase giao diện: Chrome thật, server và dữ liệu tạm; không có trong npm test
node test/ui/run.mjs --guard         # như trên nhưng bắt buộc mật mã và lý do như bản thật; ca nào bị hỏi giữa chừng là lỗi
node test/ui/tai-lieu.mjs            # sinh lại docs/kiem-thu/testcase.md từ test/ui/*.mjs
python tools/xlsx-to-seed.py <file.xlsx>              # file "Xuất toàn bộ ra Excel" → local/data/seed-demo.json
node local/import-json.mjs <file.json> [--replace]    # nạp file JSON (tắt server trước khi nạp)
node local/reset-password.mjs <tài khoản|email Admin> # đặt lại mật khẩu hoặc tạo Admin đầu tiên, in mật khẩu mới, đăng xuất mọi máy (tắt server trước)
node local/import-assets.mjs <thư-mục-ảnh> [export.json] # ảnh cũ claude.ai → <DATA>/assets/legacy, giữ nguyên id
```

**Nhánh `demo` ngừng dùng từ 19/12/2026** (khách đã chốt, chủ dự án đã xóa website demo); phần nói về demo dưới đây chỉ để tra cứu. Nhánh: `main` mã nguồn chính; `dev` tự deploy lên **kamy-home-dev.manabihub.me** (đăng nhập thật, database `u774510961_kamyhome_dev`, xem runbook mục 0b) mỗi lần push; trước đây `demo` tự deploy lên Hostinger **kamyhome.manabihub.me** (Node.js, express, file chạy `local/server.mjs`, Node 22) mỗi lần push. Biến môi trường đặt trên Hostinger (bản sao ở `local/.env.hostinger-demo`, không lên git): `KAMY_AUTH=none`, `KAMY_NOINDEX=1`, `KAMY_SIGNUP=invite`, `KAMY_DATA_DIR=/home/u774510961/kamyhome-data`, `MYSQL_*` tới database `u774510961_kamyhome`. Database trên Hostinger là **MariaDB**: SQL trong `local/store.mjs` phải chạy được cả MySQL 8 lẫn MariaDB. Muốn nạp dữ liệu từ máy: tạm mở remote connection cho IP máy, chạy `import-json.mjs` với `MYSQL_HOST=srv1986.hstgr.io`, xong thì xóa remote connection và đẩy một commit (hoặc đặt lại biến môi trường) để server khởi động lại đọc dữ liệu mới.

### Quy trình dev và change request

- Mọi yêu cầu thay đổi làm và soát thẳng trên nhánh `dev`, kèm cập nhật `docs/spec/`. Không làm trên `demo` nữa. Hỏi chủ dự án trước khi push `dev` (push là trang dev tự cập nhật).
- Mỗi yêu cầu có một file trong `change_requests/` (mẫu và bảng tổng ở `change_requests/README.md`). File ghi nguyên văn yêu cầu, những gì đã đổi, và **trạng thái dev**: `Chưa merge vào dev` hoặc `Đã merge vào dev — commit <hash>, ngày dd/MM/yyyy`.
- Khi đưa một CR sang dev: cập nhật dòng trạng thái trong file CR và trong bảng tổng ở `README.md`, cùng commit với phần code trên dev.

Compose của kamyhome đặt `name: kamyhome`. Đừng bỏ dòng này: thư mục `local/` của kamyvai-web trùng tên, thiếu nó compose sẽ thay container `kamy-mysql` của kamyvai.

Biến môi trường (giống kamyvai): `PORT`, `HOST`, `KAMY_DB` (`mysql`|`file`), `MYSQL_*` hoặc `DB_*` (Hostinger), `OWNER_EMAILS`, `KAMY_SIGNUP=invite` (production bắt buộc có, nhưng không còn tác dụng: không ai tự đăng ký được), `KAMY_AUTH=none` (bản demo không đăng nhập), `KAMY_NOINDEX=1`, `KAMY_DATA_DIR`, `ANTHROPIC_API_KEY` (bật AI, chưa làm: shim trả `sample` = null và `sample_tay` luôn báo `rate_limited`; app gắn `sample.off=1`, chữ gõ tay không qua AI, file đính kèm và lệnh ghim mở bảng "Nhờ app AI khác").

`npm test` chỉ kiểm server (merge, update, khóa, nạp JSON, tài khoản, giao việc). Giao diện kiểm bằng cách chạy app và theo checklist ở spec mục 8; mở hai trình duyệt để thử cập nhật thời gian thực.

## Quy ước

- Tài liệu, thông báo trong giao diện và commit message viết tiếng Việt.
- Thiết kế mới đặt ở `docs/superpowers/specs/YYYY-MM-DD-<chủ đề>-design.md`.
