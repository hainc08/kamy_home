# Giao diện mới, đợt 1: nền, khung menu, Trang chủ, Kho Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App thật (không phải mockup) có màu, chữ, menu, Trang chủ và màn Kho theo mockup đã duyệt, bật bằng một biến môi trường, chức năng và số liệu giữ nguyên.

**Architecture:** Không sửa `index.html`. Khi `KAMY_GD=moi`, server dựng trang với thêm một nhóm thay chuỗi (`GD_FIXES`), một khối `<style>` và hai script. Giao diện mới **giữ nguyên các nút gốc của app** (`#nav [data-v]`, `#hgo > .btn`, `#kp`, `#kstg`) và chỉ đổi vị trí, kiểu dáng, nên quyền, đổi tên mục, ẩn mục, "Chỉ đường từng bước" tiếp tục chạy. Trang chủ là một chế độ của màn `v-kho`, không phải màn mới: app coi `kho` là gốc của nút Quay lại và chỉ vẽ kho khi `cur()==='kho'`.

**Tech Stack:** JavaScript thuần, Node ≥ 20, `node:test`, Chrome headless qua `test/ui/run.mjs`. Không thêm thư viện.

**Spec:** `design/DESIGN.md` (quy tắc), `design/SCREENS.md` (danh mục màn, chức năng), `design/mockups/trang-chu.html`, `design/mockups/01-kho.html`, `design/mockups/app.css`, `design/mockups/tokens.css` (hình và giá trị chuẩn). Quy ước repo: `AGENTS.md`.

## Phạm vi và các đợt sau

292 màn là quá nhiều cho một kế hoạch. Mỗi đợt dưới đây chạy được riêng và có kế hoạch riêng, viết sau khi đợt trước xong:

| Đợt | Nội dung | Mục trong SCREENS.md |
| --- | --- | --- |
| **1 (file này)** | Nền màu, chữ, nút, ô nhập, bảng trượt; khung menu; Trang chủ; Kho | B1, B30, phần chung |
| 2 | Phiếu bán, nhập, trả, sắp hàng; Đơn hàng; bảng trượt nhóm C | B2–B7, C |
| 3 | Khách, công nợ, thu chi, báo cáo | D và các màn B liên quan |
| 4 | Sản xuất, vải, NVL, chi phí, lương | E và các màn B liên quan |
| 5 | Chi nhánh, giao hàng, hệ thống; đăng nhập, màn chờ, 404, trang việc, `/viec/cat` | A, F, G |
| 6 | Bán vải `/vai/` | H |

Trong đợt 1, các màn chưa tới lượt chỉ nhận màu, chữ, nút, ô nhập mới; bố cục giữ như cũ. Vì vậy **chỉ bật ở bản dev, không bật ở bản khách dùng** cho tới khi xong đợt 5.

## Cần chốt trước khi bắt đầu

1. **Bảng màu.** Kế hoạch dùng xanh chàm (mặc định của mockup). Đổi sang bảng khác chỉ sửa sáu giá trị ở Task 1.
2. **Gom 8 nút sản xuất của mỗi mã vào nút "Sản xuất"** (Task 6). Không đồng ý thì bỏ Step 3 của Task 6.

## Global Constraints

- Không sửa `index.html`; `cmp index.html ref/kamyhome-index.txt` phải không in gì.
- Không thêm, bớt, đổi chức năng, trường dữ liệu, luồng nghiệp vụ, công thức số liệu.
- `KAMY_GD` không đặt hoặc khác `moi`: trang phục vụ giống từng byte bản trước khi làm.
- Màu: `--ac:#1a56b8; --ac-dam:#123f8a; --ac-nhat:#e9f0fc; --dam:#12233d; --dam-2:#24395a; --dam-chu:#d3dcea; --nen:#fff; --nen-2:#f3f5f8; --vien:#dbe0e7; --vien-dam:#7a8494; --chu:#14181f; --chu-2:#525b68; --tot:#176637; --canh:#7f4b00; --loi:#b3261e` và các bản `-nhat` trong `tokens.css`.
- Không gradient, kính mờ, bóng phát sáng, emoji làm icon ở phần đã làm; bo góc tối đa 8px; một họ font Be Vietnam Pro; icon Lucide nét 1,75.
- Không dùng `light-dark()`, `color-mix()` trong CSS mới (phải chạy trên iOS 16).
- Vùng chạm ≥ 44×44px, chữ trong ô nhập ≥ 16px, chữ nhỏ nhất 13px, tương phản chữ ≥ 4,5:1.
- Không cuộn ngang toàn trang từ 320 đến 1920px. Mốc: 640px và 1024px.
- Giữ: 8 màu giao diện, 4 cỡ chữ, 3 ngôn ngữ, đổi tên mục, logo, ẩn mục trong Cài đặt, bố cục bảng màu × size của CR-052.
- Không thêm tệp nào phải tải trước màn chờ (CR-059): CSS nằm thẳng trong trang, font tải sau bằng `font-display:swap`.
- Lớp và id mới bắt đầu bằng `gd`; mọi luật CSS mới bắt đầu bằng `.gd` (đặt ở thẻ `html`).
- Chữ giao diện, tài liệu, commit bằng tiếng Việt. Chỉ `git add` đúng file mình sửa. Hỏi chủ dự án trước khi push `dev`.

## Review Focus

1. **Tài khoản ít quyền** (Thủ kho, Bán hàng, Kế toán) và mục bị ẩn trong Cài đặt: không thấy ô, số tiền, tiêu đề nhóm của phần mình không có quyền; thanh dưới không có ô trống. → Task 3, 5.
2. **Cỡ chữ To, Rất to** (`body.style.zoom` 1.12, 1.25): menu trái cao đúng một màn, thanh dưới không che nút, không cuộn ngang. → Task 3.
3. **Đang soạn dở phiếu rồi bấm menu:** app vẫn hỏi như cũ, chọn ở lại thì không mất dữ liệu, không hỏi hai lần. → Task 3.
4. **Quay lại:** từ Trang chủ hay từ Kho mở phiếu rồi Quay lại thì về đúng nơi đã đứng, không lẫn hai chế độ. → Task 4.
5. **"Chỉ đường từng bước" và lệnh AI** trỏ vào nút đang nằm ở chế độ kia: app tự chuyển chế độ, không báo "Chưa mở được màn hình này". → Task 4.

## Cấu trúc file

| File | Việc |
| --- | --- |
| `local/giaodien.mjs` (mới) | Cờ bật, `GD_FIXES`, ghép CSS, hàm `gdPage(html)`, danh sách font được phục vụ, hàm thuần `revOf` |
| `local/giaodien/nen.css` (mới) | Token, `@font-face`, luật chung: nút, ô, thẻ, bảng, bảng trượt, hộp hỏi, thông báo |
| `local/giaodien/khung.css` (mới) | Thanh đầu, menu trái, thanh dưới, tấm menu |
| `local/giaodien/trangchu.css`, `kho.css` (mới) | Hai màn của đợt này |
| `local/giaodien/icons.json`, `local/giaodien/fonts/*.woff2` (chép từ `design/`) | Icon Lucide, font 400, 500, 600, 700 |
| `local/kamy-khung.js` (mới) | Menu, tấm menu, chế độ Trang chủ/Kho, `window.kpGd` |
| `local/kamy-trangchu.js` (mới) | Lưới module, bốn số chính, việc cần xử lý, thẻ mã ở Kho |
| `local/server.mjs` (sửa) | `buildHtml`, bảng `SCRIPT`, route font, `taoKho` theo dõi thêm thư mục CSS |
| `test/giaodien.test.mjs`, `test/ui/z-gdmoi.mjs`, `test/ui/do-giaodien.js` (mới) | Test |
| `test/ui/run.mjs`, `test/ui/lib.mjs` (sửa) | Cờ `--gd=moi` |

---

### Task 1: Cờ bật, nền màu và chữ

**Files:**
- Create: `local/giaodien.mjs`, `local/giaodien/nen.css`, `local/giaodien/icons.json`, `local/giaodien/fonts/`, `test/giaodien.test.mjs`, `change_requests/2026-12-26-giao-dien-moi.md` (số CR kế tiếp còn trống trong bảng tổng)
- Modify: `local/server.mjs` (dòng quanh 2133 `taoKho`, 2172–2182 `buildHtml`, route quanh 2220), `local/.env.example`

**Interfaces:**
- Produces: `gdOn(env): boolean`; `GD_FIXES: Record<string,[string,string][]>`; `gdFixed(html: string): string` (áp `GD_FIXES`, ném lỗi nêu tên nhóm khi một chuỗi không khớp đúng một lần); `gdCss(): string`; `GD_DIR`, `GD_FONTS: Set<string>`. Thẻ `<html>` có lớp `gd`. Khối `<style id="gdcss">`.

- [ ] **Step 1: Tạo chỗ làm riêng.** Một phiên khác đang sửa `dev`, nên làm ở worktree (skill `superpowers:using-git-worktrees`), nhánh `giao-dien-moi` từ `dev`; chạy `npm ci`. Lưu mốc so sánh: chạy server hiện tại với `KAMY_DB=file KAMY_AUTH=none`, tải `/` về scratchpad, ghi lại sha256.

- [ ] **Step 2: Viết test trước** trong `test/giaodien.test.mjs` (dùng `startServer`, `tmpDir` của `test/helpers.mjs`):

```js
test("không bật thì trang không có gì của giao diện mới", async () => {
  const h = await html({}); assert.ok(!/gdcss|class="gd"|kamy-khung|kamy-trangchu/.test(h));
});
test("bật thì CSS nằm thẳng trong trang, sau màn chờ, không tải tệp CSS nào", async () => {
  const h = await html({ KAMY_GD: "moi" });
  assert.match(h, /<html lang="vi" class="gd">/);
  assert.ok(h.indexOf('id="kptai"') < h.indexOf('<style id="gdcss">'));
  assert.ok(!/<link[^>]+href="\/gd/.test(h));
});
test("CSS mới giữ đúng quy tắc", () => {
  const c = gdCss();
  assert.ok(!/gradient|backdrop-filter|light-dark\(|color-mix\(/.test(c));
  for (const [, n] of c.matchAll(/border-radius:\s*(\d+)px/g)) assert.ok(+n <= 8, "bo góc " + n);
  assert.ok(c.includes("--ac:#1a56b8"));
});
test("máy cũ: trang bật giao diện mới không còn light-dark()", async () => {
  assert.ok(!(await html({ KAMY_GD: "moi" })).includes("light-dark("));
});
test("font chỉ phục vụ đúng tên trong danh sách", async () => {
  assert.equal((await fetch(s.base + "/gd/font/bvp-400-vietnamese.woff2")).headers.get("content-type"), "font/woff2");
  for (const p of ["/gd/font/..%2f..%2fserver.mjs", "/gd/font/khac.woff2"]) assert.equal((await fetch(s.base + p)).status, 404);
});
test("chuỗi gốc đổi thì báo tên nhóm, không im lặng bỏ qua", () => {
  assert.throws(() => gdFixed("<html></html>"), /mau_nen/);
});
```

- [ ] **Step 3: Chạy, phải lỗi.** `node --test test/giaodien.test.mjs` → FAIL, thiếu `local/giaodien.mjs`.

- [ ] **Step 4: Viết `local/giaodien.mjs` và nối vào server.**
  - `gdOn(env)` là `env.KAMY_GD === "moi"`.
  - Nhóm `mau_nen` thay khai báo `:root{color-scheme:light;--bg:light-dark(…` (dòng 14) bằng giá trị cố định và thay hai luật `.ln.err`, `.ct tr.err td` (dòng 179, 185, cả luật để mỗi chuỗi khớp một lần) bằng `background:#fce8e6`. Ánh xạ: `--bg`→`--nen`, `--ink`→`--chu`, `--mut`→`--chu-2`, `--soft`→`--nen-2`, `--line`→`--vien`, `--acs`→`#e9f0fc`, `--ok`→`--tot`, `--bad`→`--loi`, `--warn`→`#fdf0d7`.
  - Nhóm `mau_mac_dinh`: `['','Hồng (mặc định)','#d81b60']` → `['','Xanh chàm (mặc định)','#1a56b8'],['#d81b60','Hồng']`; `d.theme||'#d81b60'` → `d.theme||'#1a56b8'`. Shop đang chọn màu nào vẫn giữ màu đó.
  - `buildHtml(cut)`: khi bật và `!cut`, chạy `gdFixed` sau `splitEdit`, đặt lớp `gd`, chèn `<style id="gdcss">` ngay sau `MAN_CHO`. Trang `/viec/cat` để đợt 5.
  - `taoKho([HERE], [APP_HTML, …các tệp trong local/giaodien])` để sửa CSS thì trang dựng lại.
  - `GET /gd/font/<tên>`: không cần đăng nhập, chỉ tên trong `GD_FONTS`, `Cache-Control: public, max-age=31536000, immutable`.

- [ ] **Step 5: Viết `nen.css`.** Token ở `.gd:root`; `--ac-nhat:var(--acs)`; `.gd:root[style*="--ac"]{--ac-dam:var(--ac)}` cho người chọn màu riêng. Chép giá trị nút, ô, bảng, trạng thái từ `app.css`, đổi bộ chọn sang lớp của app:

| Mockup | Bộ chọn trong app |
| --- | --- |
| `.nut`, `.nut.chinh`, `.nut.nguy` | `.btn.g`, `.btn`, `.btn.r` (kể cả `.btn.s`: cao 44px) |
| `.o` | `.in`, `.ln input`, `.ln select`, `.ct input`, `.ct select`, `.tot input`, `.dbq` |
| `.chon` | `.seg button`; `.tab` cho `.seg` lọc danh sách (`#dtype`, `#ytype`, `#kkind`, `#itab`, `#gtab`) |
| `.khoi` | `.card`, `.fcard`, `.icard`, `.tag`, `.sec`: bỏ khung lồng nhau, ngăn bằng đường kẻ |
| `.so-lieu` | `.kp` |
| `.hop` | `.shx` trong `#ov`, `#ov2`; `.kpbox` trong `.kpov` |

  Màu riêng từng màn, từng công đoạn về một màu: `.gd main>section,.gd #prodw,.gd [class*=stc-]{--sc:var(--ac);--sb:var(--nen);--sl:var(--vien)}`, bỏ nền và viền 6px của `main>section.on`.

- [ ] **Step 6: Chạy lại, phải đạt.** `node --test test/giaodien.test.mjs` → PASS. Tải `/` khi không bật, sha256 bằng mốc Step 1.

- [ ] **Step 7: Commit** `git commit -m "Giao diện mới: cờ KAMY_GD, nền màu, chữ, nút, ô nhập"`.

### Task 2: Đo tự động trên app thật

**Files:**
- Create: `test/ui/do-giaodien.js`, `test/ui/z-gdmoi.mjs`
- Modify: `test/ui/run.mjs`, `test/ui/lib.mjs`

**Interfaces:**
- Consumes: `KAMY_GD=moi` (Task 1).
- Produces: `window.gdDo(root, rong)` → `{tran:number, nho:string[], chu:string[], tp:string[], cat:string[], bo:string[], emoji:string[]}`; cờ `--gd=moi` đặt `KAMY_GD=moi` cho mọi ca.

- [ ] **Step 1: Chép hàm đo** `DO` ở `design/src/chup.mjs` thành `gdDo`, thêm tham số `root` để chỉ đo phần đã làm lại, thêm `emoji` (chữ có `\p{Extended_Pictographic}`, trừ nội dung người dùng nhập ở `.nm`, `.cm`).
- [ ] **Step 2: Ca GDM-01**, `env: { KAMY_GD: "moi" }`, có 6 mã, một khách tên dài, một phiếu 1.248.500.000 đ:

```js
// mở 10 màn + 6 loại phiếu + openSettings(), openProduct(), viewOrder() ở 320, 375, 768, 1023, 1024, 1440, 1920
eq(kq.tran, 0, man + " @" + w);
eq(kq.chu.filter((x) => x.startsWith("ô ")), [], "chữ ô nhập dưới 16px: " + man);
```

- [ ] **Step 3: Thử hàm đo có bắt lỗi không.** Trong ca GDM-02 chèn một nút 20×20 chữ `#bbb` rộng quá màn, đợi `nho`, `tp`, `tran` khác rỗng.
- [ ] **Step 4: Chạy** `node test/ui/run.mjs GDM-` và `node test/ui/run.mjs GDM- --vp=pc`. Lỗi ở màn nào thì sửa `nen.css`. Expected: 0 lỗi.
- [ ] **Step 5: Commit** `"Giao diện mới: bộ đo bố cục trên app thật"`.

### Task 3: Khung menu

**Files:**
- Create: `local/giaodien/khung.css`, `local/kamy-khung.js`
- Modify: `local/server.mjs` (`SCRIPT["/kamy-khung.js"]` ghép `const ICON=…` từ `icons.json` vào đầu; chèn thẻ script cuối cùng trước `</body>` khi bật), `local/giaodien.mjs`, `test/ui/z-gdmoi.mjs`

**Interfaces:**
- Consumes: `KPAPP.leaveOk(label)`, `KPAPP.close()`, `KPTN.show(v)`, `KPTN.openGuide()`, `KPTN.openSettings()`.
- Produces: `window.kpGd = { ic(name), tap(sel), mode(m?), reveal(sel), sync() }`. `ic` trả chuỗi SVG. `tap(sel)`: bảng trượt đang mở thì `leaveOk("Chuyển trang")` rồi `close()`, sau đó `click()` vào nút gốc; người dùng chọn ở lại thì trả `false`. `mode`, `reveal` hoàn thiện ở Task 4 (ở đây `mode` chỉ đặt `data-gd` cho `#v-kho`).

- [ ] **Step 1: Viết ca trước:**

| Ca | Cho trước → kiểm |
| --- | --- |
| GDM-10 | Chủ shop, 1440px: menu trái đúng thứ tự Trang chủ, Kho, Bán nhập hàng, Sản xuất vải NVL, Đơn hàng, Khách nhà cung cấp, Thu chi, Báo cáo, Chi nhánh sổ sách, Bàn giao, Nhân viên; bấm từng mục mở đúng `cur()` và mục đó có `aria-current="page"` |
| GDM-11 | 375px: thanh dưới đúng `["Trang chủ","Kho","Lập phiếu","Đơn hàng","Thêm"]`; Lập phiếu mở tấm có Bán, Nhập, Sắp hàng, Khách trả, Trả NCC, Thanh lý, Chi tiết hàng tồn kho; Thêm có mọi mục còn lại của menu trái |
| GDM-12 | Vai trò `sales` không có `s_in`: không có "Nhập hàng" ở cả menu trái và tấm Lập phiếu; người không có `o_view`: thanh dưới vẫn đủ 5 ô, ô Đơn hàng thay bằng mục kế tiếp người đó được dùng |
| GDM-13 | Cài đặt đổi tên "Bán / Xuất" thành "Xuất bán", ẩn Đơn hàng: menu hiện "Xuất bán", không còn Đơn hàng |
| GDM-14 | Gõ dở số lượng ở phiếu bán, bấm Đơn hàng: hiện đúng một hộp hỏi; chọn ở lại thì `cur()==="phieu"` và ô vẫn còn số |
| GDM-15 | `zoom` 1.25 ở 1440×900 và 375×812: đáy menu trái ≤ 900, nút cuối của màn không bị thanh dưới che, `tran===0` |
| GDM-16 | Tài khoản chi nhánh (`body.bronly`): không có khung mới, màn chi nhánh như cũ |
| GDM-17 | Có tin bàn giao mới: số đếm hiện ở menu trái và ở mục Bàn giao trong Thêm |

- [ ] **Step 2: Chạy** `node test/ui/run.mjs GDM-1` → FAIL.
- [ ] **Step 3: Viết khung.**
  - Giữ `<nav id="nav">` và 8 nút `data-v` bên trong; đổi chữ (Kho, Khách, nhà cung cấp, Thu chi…), thay SVG bằng `ic()`, giữ `#cbadge`. Nút `data-v="phieu"` ẩn bằng lớp `gdan`, không dùng `hidden` vì app tự đặt lại.
  - Mục nhóm và mục con là `<button data-gdtap="<bộ chọn>">`, chữ lấy từ `.hgt` của nút gốc để theo tên người dùng đổi. Nút gốc: `#hgo [data-ht=out|in|pick|ret|rets|prod|inv]`, `#gtl`, `#tjump`, `#gnvl`, `#gfab`, `#gopen`, `#tov`, `#gks`, `#gbr`. Lịch sử chỉnh sửa: `show("nhanvien")` rồi bấm `[data-kph]`, chỉ hiện khi người đó thấy được thẻ này ở màn Nhân viên.
  - Hiện hay ẩn: `!goc.hidden && getComputedStyle(goc).display !== "none"` (đọc trên chính nút gốc; khung cha đang ẩn không ảnh hưởng). Nhóm hết mục thì ẩn.
  - `#nav.onclick` của app coi mọi nút lạ là "về kho": bắt `click` trên `#nav` ở pha capture, gặp nút của khung thì `stopImmediatePropagation()`.
  - Đang chọn: `MutationObserver` theo `class` của `main>section` và `data-pt` của `#v-phieu`; gọi `sync()`. Gọi lại `sync()` khi `#hgo` hoặc `#setcss` đổi.
  - Từ 1024px: menu trái 248px, thanh đầu chứa `#cnwork` (Nơi làm việc) và các nút `#tqbtn #ghelp #mus #gear`. Dưới 1024px: thanh đầu nền `--dam` có tên màn, chỉ để `#tqbtn #gear`; `#ghelp #mus` vào Thêm. `#who` vào cuối menu trái và cuối tấm Thêm.
  - Chiều cao menu trái: `calc(100vh / var(--gdz))`, `--gdz` là `body.style.zoom || 1`, cập nhật bằng `MutationObserver` trên thuộc tính `style` của `body`.
  - Tấm menu: `role="dialog"`, đóng bằng nút, nền, phím Esc; trả focus về nút đã mở.
- [ ] **Step 4: Chạy** `node test/ui/run.mjs GDM-` và `--vp=pc` → 0 lỗi. Đo `gdDo` trên `header`, `#nav`, tấm menu: mọi mảng rỗng.
- [ ] **Step 5: Commit** `"Giao diện mới: menu trái, thanh dưới, tấm Lập phiếu và Thêm"`.

### Task 4: Hai chế độ Trang chủ và Kho

**Files:**
- Modify: `local/kamy-khung.js`, `local/giaodien.mjs`, `local/giaodien/khung.css`, `test/ui/z-gdmoi.mjs`

**Interfaces:**
- Produces: `kpGd.mode("home"|"kho")` đặt `#v-kho[data-gd]`; `kpGd.mode()` trả chế độ hiện tại. Không có thuộc tính `data-gd` thì CSS hiện cả hai phần (dùng khi chạy bộ ca cũ). `kpGd.reveal(sel)` chuyển sang chế độ chứa phần tử khớp đầu tiên. `window.KPGD = { navs(), kf(), tq(), debt(), rcv(), get MV(), get pv() }` do `GD_FIXES.cua_doc` mở, neo vào `window.salAI=salAI;window.KPTN=`.

Phần thuộc mỗi chế độ: **home**: `#knew`, lệnh ghim `#qpin`, `#qhint`, thanh báo việc (`#kpxpick`, `#kpbbar`), `#hgo`, `#gdso`. **kho**: `#kp`, `#list`, `#tonw`, `#kptv`, nút Xuất PDF. **Cả hai**: `.bar` có `#q`.

- [ ] **Step 1: Viết ca trước:**

| Ca | Kiểm |
| --- | --- |
| GDM-20 | Mở app: `mode()==="home"`, không thấy `#list`; bấm Kho: thấy `#list`, không thấy `#hgo` |
| GDM-21 | Kho → mở phiếu bán → Quay lại: vẫn `kho`, cuộn về chỗ cũ. Trang chủ → phiếu bán → Quay lại: `home` |
| GDM-22 | Ở Trang chủ gõ `AT-2601` vào `#q`: sang `kho`, danh sách đã lọc. Gõ câu lệnh `bán cho chị Lan…`: ở lại `home` |
| GDM-23 | Ở Trang chủ bấm Chi tiết hàng tồn kho: sang `kho`, `#tonw` nằm trong khung nhìn |
| GDM-24 | `runAction({action:"stock_filter",level:"low"})` và `{action:"stock_detail"}`: sang `kho` |
| GDM-25 | Mọi `TOURS`, đứng ở mỗi chế độ: `tourStart(id)` không hiện thông báo "Chưa mở được màn hình này" |

- [ ] **Step 2: Chạy** `node test/ui/run.mjs GDM-2` → FAIL.
- [ ] **Step 3: Viết.** `show()` của app không đổi chế độ. Chế độ chỉ đổi khi: bấm Trang chủ hoặc Kho; bấm `#back` lúc `KPGD.navs()===0` và không có bảng trượt (về `home`); `renderKho` chạy mà `#q` đang có chữ không phải lệnh hoặc `KPGD.kf()` khác rỗng (sang `kho`); `reveal`. Nhóm `chi_duong` thay `const e=await waitVis(g,4000);if(!e)return false;e.click();` bằng cùng câu đó có `window.kpGd?.reveal(g);` ở trước. Lệnh AI `stock_detail`: gọi `reveal("#tonw")` ngay trước `$('#tonw').scrollIntoView` của lệnh đó.
- [ ] **Step 4: Chạy** `node test/ui/run.mjs GDM-` → 0 lỗi. **Step 5: Commit** `"Giao diện mới: tách Trang chủ và Kho"`.

### Task 5: Trang chủ

**Files:**
- Create: `local/kamy-trangchu.js`, `local/giaodien/trangchu.css`
- Modify: `local/giaodien.mjs`, `local/server.mjs` (bảng `SCRIPT`, thẻ script trước `kamy-khung.js`), `test/giaodien.test.mjs`, `test/ui/z-gdmoi.mjs`

**Interfaces:**
- Consumes: `kpGd.ic`, `kpGd.tap`, `KPGD`.
- Produces: `revOf(moves, from, to): number` trong `giaodien.mjs` (server ghép vào đầu script, không import): tổng `qty*unit` của phiếu `out` có `reason!=="other"`, trừ phiếu `ret`, `from <= at <= to`. Trùng dòng `rev` trong `renderReport`.

- [ ] **Step 1: Test `revOf`:**

```js
const L = (qty, unit) => [{ qty, unit }];
assert.equal(revOf([
  { type: "out", reason: "store", at: 5, lines: L(2, 100) }, { type: "out", reason: "other", at: 5, lines: L(9, 100) },
  { type: "ret", at: 5, lines: L(1, 100) }, { type: "in", at: 5, lines: L(7, 100) }, { type: "out", reason: "online", at: 11, lines: L(1, 100) },
], 0, 10), 100);
```

- [ ] **Step 2: Ca giao diện:**

| Ca | Kiểm |
| --- | --- |
| GDM-30 | Sáu nhóm đúng thứ tự và ô như `NHOM` trong `design/src/trang-chu.mjs`; bấm từng ô mở đúng màn như nút gốc |
| GDM-31 | Doanh thu hôm nay = ô "doanh thu" ở Báo cáo kỳ Hôm nay; Tồn quỹ = `tqView()`; Khách đang nợ = ô ở Báo cáo hoặc `[data-rcv]` khi có chi nhánh; Shop đang nợ = `debtAll()`. Bấm từng số mở đúng các màn đó |
| GDM-32 | Thủ kho không có quyền báo cáo, vốn: không có số nào, không có khung trống, chữ trong trang không chứa số tiền |
| GDM-33 | Hai phiếu thiếu giá, hai phiếu sắp hàng chờ: thanh báo việc hiện đủ, bấm mở đúng; không có việc thì không có thanh |
| GDM-34 | Máy khác lập phiếu bán: số đổi trong 2 giây, không cần tải lại |
| GDM-35 | `gdDo(#v-kho)` ở 320, 375, 640, 768, 1024, 1440, 1920: mọi mảng rỗng |
| GDM-36 | Đổi sang English: ô và số không lỗi, bấm vẫn đúng |

- [ ] **Step 3: Chạy** cả hai → FAIL.
- [ ] **Step 4: Viết.**
  - Lưới là chính `#hgo`. Nút gốc giữ làm con trực tiếp của `#hgo` (`hgoTidy` tìm bằng `:scope>`), đổi nội dung `.hgi` thành icon, thêm `<small>` ở cuối. `hgoTidy` ghi lại `.hgi` và `order` mỗi lần chạy, nên bọc `window.hgoTidy` để đặt lại ngay sau nó.
  - Ẩn `.hgh` của app, dùng sáu tiêu đề mới; tiêu đề ẩn khi cả nhóm ẩn. Ô chưa có nút gốc (Đơn hàng, Khách, Thu chi, Báo cáo, Bàn giao, Nhân viên, Hướng dẫn, Chỉ đường, Tiện ích, Cài đặt, Hàng cắt giao đi `[data-cutv]`, Lịch sử) là nút `data-gdtap`.
  - Dòng phụ mỗi ô lấy từ số app đã có, đúng như mockup; không tính được hoặc không có quyền thì bỏ dòng, không ghi 0.
  - Quyền của bốn số: doanh thu `pv.reports&&pv.partners`; tồn quỹ thêm `R("i_view")&&R("r_profit")` như `tqHero`; khách nợ `pv.partners`; shop nợ như điều kiện của `[data-dtall]`.
  - Vẽ lại trong bản bọc của `renderKho`, gộp 150 ms; chỉ tính bốn số khi đang ở `home`.
- [ ] **Step 5: Chạy** `node --test test/giaodien.test.mjs`, `node test/ui/run.mjs GDM-` → đạt hết. **Step 6: Commit** `"Giao diện mới: Trang chủ"`.

### Task 6: Màn Kho

**Files:**
- Create: `local/giaodien/kho.css`
- Modify: `local/kamy-trangchu.js`, `test/ui/z-gdmoi.mjs`

**Interfaces:**
- Consumes: `kpGd.ic`, `kpGd.tap`, `kpGd.mode`.
- Produces: `#gdsx`, dải nút ở đầu Khu vực sản xuất: Tổng quan.

- [ ] **Step 1: Ca giao diện:**

| Ca | Kiểm |
| --- | --- |
| GDM-40 | "Hàng đang có": mã hàng, sản phẩm, ở chi nhánh, tiền vốn; số bằng `#kp` khi tắt giao diện mới với cùng dữ liệu. Người không có `p_cost`: hiện hay ẩn ô vốn đúng như bản cũ |
| GDM-41 | Bộ lọc Hết hàng, Sắp hết, Dưới 50, Dưới 100: số và danh sách như bản cũ; 375px là ô chọn |
| GDM-42 | Mỗi mã: tập hợp nút (nút ngoài + nút trong "Sản xuất") bằng tập nút bản cũ, bấm từng nút mở đúng màn; mã tắt công đoạn In thêu thì không có nút đó |
| GDM-43 | Các ô rời Kho vẫn mở được từ chỗ mới: `[data-trk]`, `[data-cutv]`, `#kstg`, `#kcst` ở `#gdsx`; `[data-dtall]`, `[data-rcv]` ở Trang chủ; `[data-kmat]`, `[data-khot]` ở thanh báo đầu danh sách mã |
| GDM-44 | 80 mã, cuộn hết: thẻ nạp thêm sau cũng có nút "Sản xuất" |
| GDM-45 | `gdDo` ở 7 bề rộng, tên hàng dài, mã 12 size, tồn âm: mọi mảng rỗng |

- [ ] **Step 2: Chạy** `node test/ui/run.mjs GDM-4` → FAIL.
- [ ] **Step 3: Gom nút sản xuất.** `MutationObserver` trên `#list`; với mỗi `article.tag` mới, chuyển (không chép) `.kgmb` và `.kq [data-kq]` thuộc `prod,cret,tret,mret,gret,hret` vào `<details class="gdsx"><summary>Sản xuất</summary>…`. Bộ nghe của app ủy quyền từ `#list` theo `data-*` nên vẫn chạy. Chạm ra ngoài hoặc Esc thì đóng.
- [ ] **Step 4: Viết phần còn lại** theo `mockups/01-kho.html`. `#kp` giữ nguyên, ẩn các ô đã chuyển chỗ bằng CSS trong chế độ `kho`. `#gdsx` đặt trước `#mtop`, chỉ hiện ở tab Tổng quan, các nút gọi `kpGd.tap`. Emoji trong các thanh báo của `#list`, `#tonw`, `#kptv` thay bằng icon.
- [ ] **Step 5: Chạy** `node test/ui/run.mjs GDM-` → đạt hết. **Step 6: Commit** `"Giao diện mới: màn Kho"`.

### Task 7: Chạy toàn bộ bộ kiểm trên cả hai giao diện

**Files:**
- Modify: `test/ui/lib.mjs`, `test/ui/run.mjs`, `docs/kiem-thu/testcase.md` (sinh lại), `docs/spec/` (mục trang chủ, NFR-10), `AGENTS.md`, file CR và bảng tổng, `design/SCREENS.md` (mục 6: B1, B30)

- [ ] **Step 1: Cho bộ ca cũ chạy với giao diện mới.** Với `--gd=moi`, sau `pg.ready()`: bỏ `data-gd` khỏi `#v-kho` (thấy cả hai phần) và tự mở mọi `details.gdsx`. Ca `GDM-` không chịu hai việc này. Không nới lỏng câu kiểm nào của ca cũ.
- [ ] **Step 2: Chạy lần lượt, không song song** (hai bộ cùng lúc từng gây quá thời gian chờ), chạy nền:
  1. `npm test` → tất cả đạt.
  2. `node test/ui/run.mjs` → không có ca nào hỏng mới so với `dev`.
  3. `node test/ui/run.mjs --gd=moi` → như trên.
  4. `node test/ui/run.mjs --gd=moi --guard` → không ca nào bị hỏi mật mã giữa chừng.
  Ca hỏng vì quá giờ thì chạy lại riêng ca đó; hỏng do khác giao diện thì sửa giao diện, không sửa ca, trừ khi ca kiểm đúng vị trí cũ mà thiết kế đã đổi (ghi từng ca vào file CR).
- [ ] **Step 3: So số liệu hai giao diện.** Cùng một bộ dữ liệu bịa, tắt và bật: `rcBuild`, tồn, công nợ, `tqData`, `renderReport` cho kết quả bằng nhau (ca GDM-50).
- [ ] **Step 4: Xem bằng mắt.** Chụp Trang chủ, Kho, phiếu bán, một bảng trượt ở 375, 768, 1440px; đặt cạnh `design/screenshots/`. Ghi chỗ lệch và lý do vào CR.
- [ ] **Step 5: Kiểm quy tắc repo.** `cmp index.html ref/kamyhome-index.txt` không in gì; sha256 của `/` khi tắt cờ bằng mốc Task 1 Step 1; `git diff --stat dev` chỉ có file nêu trong kế hoạch.
- [ ] **Step 6: Cập nhật tài liệu**: `AGENTS.md` thêm một đoạn "Giao diện mới" (cờ, `GD_FIXES`, `kpGd`, hai chế độ, nút trang chủ mới thì khai ở đâu); `node test/ui/tai-lieu.mjs`.
- [ ] **Step 7: Commit, rồi hỏi chủ dự án** trước khi gộp vào `dev`, push và đặt `KAMY_GD=moi` trên trang dev. Tắt lại chỉ cần bỏ biến này.
