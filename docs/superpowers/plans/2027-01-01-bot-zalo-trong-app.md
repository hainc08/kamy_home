# Đưa bot Zalo cho khách vào app (CR-120) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bot Zalo cho khách chạy trong server Node của app, nhận tin qua webhook, cư xử y bản Python ở commit `2613661`.

**Architecture:** Ba file mới: luật thuần (`botluat.mjs`), gọi AI (`botai.mjs`), luồng xử lý tin (`botzalo.mjs`). `server.mjs` chỉ nối dây: route webhook, kho dữ liệu, nút nối. Bản Python là chuẩn đối chiếu: script sinh kết quả từ bản Python, test Node so từng kết quả.

**Tech Stack:** Node ≥ 20 (`node:http`, `node:crypto`, `fetch`, `node:test`), không thêm thư viện. Python chỉ để sinh bộ đối chiếu.

**Spec:** `docs/superpowers/specs/2027-01-01-bot-zalo-trong-app-design.md`

## Global Constraints

- Chỉ làm trên nhánh `zalo-bot`. Hỏi chủ dự án trước mỗi lần push.
- Không sửa `index.html`. Không thêm thư viện. Không sửa hành vi của `zalo_bot/`.
- App thử: `PORT=8092 KAMY_DB=file`. Test dùng Zalo, AI giả; không gọi dịch vụ thật.
- Không in `.env`. Không ghi ra log: token, khóa, URL Zalo, URL Cloudflare, nội dung chat, số điện thoại. Lỗi mạng chỉ ghi tên lỗi.
- Thiếu `ZALO_BOT_TOKEN` hoặc `GEMINI_API_KEY`: app chạy y như trước, `/api/bot/zalo` trả 404.
- Bot không bao giờ nhận giá vốn, giá buôn, số lượng tồn, khách, công nợ: chỉ đọc hàng qua `traHang`.
- `CHOT_AN_TOAN` đứng cuối lời nhắc.
- Số: lịch sử 20 tin, 5 vòng tool, tin gửi đi tối đa 2000 ký tự, tạm dừng mặc định 2 giờ, hàng chờ quá 10 phút thì bỏ.
- Commit tiếng Việt, chỉ `git add` đúng file, kết bằng `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Số CR-120 phải kiểm lại là còn trống trước commit đầu.

## Review Focus

- Chữ tiếng Việt có dấu ở mép từ: `\b` của JavaScript chỉ hiểu chữ không dấu, nên "ố", "bớt", "lỗi" khớp sai nếu chép nguyên regex Python. (Task 1)
- Cùng một tin đến hai lần, kể cả đến cùng lúc: khách chỉ nhận một câu. (Task 3)
- Server tắt đúng lúc bot đang trả lời: khách không bị bỏ quên, không nhận hai câu. (Task 3)
- AI chậm 30 giây hoặc nhiều khách nhắn cùng lúc: webhook vẫn trả 200 ngay, màn bán hàng không chậm. (Task 4)
- Trang dev và bản thật dùng chung token: bấm Nối ở một nơi thì nơi kia phải hiện rõ là đã mất kết nối. (Task 5)

---

### Task 1: Luật thuần và bộ đối chiếu với bản Python

**Files:**
- Create: `local/botluat.mjs`, `tools/bot-doi-chieu.py`, `test/bot-doi-chieu.json` (sinh ra, lên git)
- Test: `test/botluat.test.mjs`

**Interfaces:**
- Produces:
  - Hằng chuỗi cùng tên Python: `QUY_TAC`, `QUY_TAC_KAMY`, `QUY_TAC_NHOM`, `NHAC_GOI_TOOL`, `NHAC_BAO_LOI`, `HEN_BAO_LAI`, `DA_BAO_THEM`, `CHUA_BAO_MAC_CA`, mọi `TRA_LOI_*`, `XIN_SDT_THEM*`, `TOOLS` (đủ ba tool)
  - `coHua(s)`, `chuaCoThongTin(s)`, `baoLoiDuMa(s)`, `moiXinBot(khachDaNhan, lyDo)` → boolean
  - `cauChuaBiet(khachNhan, lyDo, laNhom)` → string; `timSdt(s)` → string | null; `chuPhut(n)` → string
  - `catTin(s)` → string[], mỗi phần ≤ 2000
  - `trongGio(gio, luc: Date)`, `ngayVN(luc: Date)` → `"YYYY-MM-DD"`
  - `loiNhac({ data, soDo, laNhom, homNay })` → string, toàn bộ tin hệ thống; `data`, `soDo` là kết quả `cfBot()`
  - `luuY(kq)` → kết quả `traHang` đã gắn `luu_y`, `luu_y_so_do`, `luu_y_chon_size` như `_doc` ở `kamy.py`, thêm `ok: true`

- [ ] **Step 1:** Viết `tools/bot-doi-chieu.py`: import `bot`, `cauhinh`, `kamy`, chạy từng hàm trên bộ câu lấy từ mọi `parametrize` của `test_bot.py` cộng các câu ở Step 2, ghi `{ham, vao, ra}` ra JSON. Phần lời nhắc sinh 6 bản: chưa có cấu hình, đủ cấu hình, trong nhóm, có cách xưng hô riêng, khuyến mãi hết hạn, không có số đo. Bản chưa có cấu hình dùng chuỗi `(chưa có thông tin)` thay `shop.md`. Không đọc `.env`, `bot.db`.
- [ ] **Step 2:** Viết test:

```js
for (const { ham, vao, ra } of DOI_CHIEU) test(`${ham}: ${JSON.stringify(vao).slice(0, 60)}`, () => assert.deepEqual(H[ham](...vao), ra));
test("mép từ có dấu", () => {
  assert.equal(baoLoiDuMa("mã 0301 bị ố"), true);
  assert.equal(baoLoiDuMa("mã 0301 số lượng nhiều"), false);   // "ố" nằm giữa từ
  assert.equal(baoLoiDuMa("mã 0301 có bị lỗi không"), false);  // câu hỏi trước khi mua
});
test("chữ dấu rời (NFD) như chữ thường", () => assert.equal(coHua("Em sẽ báo lại anh/chị".normalize("NFD")), true));
test("cắt tin dài không cắt đôi emoji", () => { const L = catTin("a".repeat(1999) + "😀b"); assert.ok(L.every((x) => x.length <= 2000 && x.isWellFormed?.() !== false)); });
```

- [ ] **Step 3:** `node --test test/botluat.test.mjs` → FAIL vì chưa có module.
- [ ] **Step 4:** Viết `local/botluat.mjs`. Thay `\b` bằng `(?<![\p{L}\p{M}\p{N}_])` và `(?![\p{L}\p{M}\p{N}_])` với cờ `u`; `\d`, `\s`, `split`, `strip` của Python nhận cả ký tự Unicode nên bộ đối chiếu phải có câu chứa khoảng trắng `\u00a0`.
- [ ] **Step 5:** Chạy lại → PASS toàn bộ.
- [ ] **Step 6:** Commit: `CR-120: luật trả lời của bot Zalo bằng Node, đối chiếu từng kết quả với bản Python`

### Task 2: Gọi AI

**Files:**
- Create: `local/botai.mjs`
- Test: `test/botai.test.mjs`

**Interfaces:**
- Produces: `botAiConfig(env)` → cấu hình hoặc `null`; `makeBotAi(cfg, { fetch, now, sleep, log })` → `{ goi(messages, tools, dangDung) → Promise<[tin, "gemini"|"cloudflare"]>, ganNhat: { ai, loi } }`; `class LoiAI extends Error`

- [ ] **Step 1:** Viết test, mỗi dòng một test, lấy đúng tình huống và số liệu của test Python cùng tên:
  - `gemini_429_thu_lai_3_lan`: không có Cloudflare → 4 lần gọi, nghỉ 1, 2, 4 giây, ném `LoiAI`
  - `gemini_400_khong_thu_lai`: 1 lần gọi
  - `gemini_429_chuyen_ngay_sang_cloudflare`; `gemini_nghi_60_giay_roi_quay_lai` (hỏng tiếp thì nghỉ gấp đôi, tối đa 3600)
  - `dang_dung cloudflare` thì không quay lại Gemini giữa lượt
  - `cloudflare_tool_call_dang_object_va_thieu_id`; `cloudflare_lo_phan_suy_nghi`; `cloudflare_cau_hong_thi_hoi_lai` (đủ các câu hỏng của parametrize)
  - `cloudflare_het_luot` (mã 3036): nghỉ tới 0h UTC; Gemini đang nghỉ vẫn được thử
  - Bỏ `extra_content` khi gửi Cloudflare, giữ nguyên khi gửi Gemini
  - Log và lỗi ném ra không chứa `GEMINI_API_KEY`, `CF_AI_TOKEN`, `CF_ACCOUNT_ID`
- [ ] **Step 2:** `node --test test/botai.test.mjs` → FAIL.
- [ ] **Step 3:** Viết `local/botai.mjs` theo `ai.py`; mỗi lượt gọi giới hạn 30 giây bằng `AbortSignal.timeout`.
- [ ] **Step 4:** Chạy lại → PASS. Commit: `CR-120: bot Zalo gọi Gemini, dự phòng Cloudflare từ server`

### Task 3: Luồng xử lý tin

**Files:**
- Create: `local/botzalo.mjs`
- Test: `test/botzalo.test.mjs`, `test/zalo-gia.mjs` (Zalo giả: ghi lại lời gọi, đặt trước câu trả lời)

**Interfaces:**
- Consumes: Task 1, Task 2
- Produces:

```js
makeBotZalo({ token, staff, ai, kho, cauHinh, traHang, baoCauHoi, fetch, now, log })
// kho: { chat(id) → data | undefined, dsChat() → [[id, data]], ghi(ops) → Promise<void> }; ops như writeMany, lỗi thì ném
// cauHinh() → kết quả cfBot(); traHang({ ma, tim }) → kết quả traHang; baoCauHoi(h, ly) → Promise
// trả: { nhan(suKien) → Promise<boolean>, chayTiep() → Promise, xong() → Promise, don() → Promise, goi(method, body) → Promise<object>, trangThai() → { ten, ai, loi, tin } }
```

  `nhan` ghi tin vào hàng chờ rồi trả ngay (`false` nếu tin trùng, tin của bot, thiếu mã); `xong` chờ hết việc nền (cho test); `chayTiep` gọi lúc khởi động; `don` xóa chat quá 30 ngày.

- [ ] **Step 1:** Viết test cho phần chuyển từ Python: mỗi test trong `test_bot.py` thuộc các nhóm luu_khach, chuyen_nhan_vien, hua, tl, bat, tam_dung, nhóm, tin không phải chữ, tắt bot, ngoài giờ, hàng lỗi, mặc cả, câu thiếu thông tin, khách để số đều có một test Node cùng tên, cùng dữ liệu, cùng kết quả. Bỏ các test của `getUpdates`, `shop.md`, file `cauhinh.json`, ETag và ghi lý do bỏ ở đầu file.
- [ ] **Step 2:** Viết test cho phần mới:

```js
test("tin trùng đến cùng lúc chỉ trả lời một lần", async () => { await Promise.all([bot.nhan(t), bot.nhan(t)]); await bot.xong(); assert.equal(zalo.gui("khach").length, 1); });
test("cùng chat thì lần lượt, khác chat thì không chờ nhau", /* AI của chat A treo: chat B vẫn được trả lời; tin 2 của A chỉ tới AI sau khi tin 1 xong */);
test("tối đa 4 chat cùng lúc", /* 6 chat, AI treo: đúng 4 lời gọi AI đang mở */);
test("tắt khi tin còn chờ: bật lại thì trả lời", /* kho có cho:[{luc: now-60e3, bat: 0}] → chayTiep → 1 câu cho khách */);
test("tắt giữa lúc đang trả lời: không trả lời lại, báo nhân viên", /* bat khác 0 → khách 0 câu, nhân viên 1 tin có câu khách hỏi */);
test("tin chờ quá 10 phút thì báo nhân viên, không trả lời", /* luc: now-11*60e3 */);
test("ghi database lỗi thì nhan() ném lỗi, không trả lời", /* kho.ghi ném → rejects, zalo 0 lời gọi */);
test("lịch sử giữ 20 tin, mã tin giữ 50", /* sau 30 tin: t.length === 20, da.length === 50 */);
test("log không có token, nội dung chat, số điện thoại", /* gửi tin có số 0901234567, cho Zalo lỗi mạng → log không chứa 3 thứ đó */);
```

- [ ] **Step 3:** `node --test test/botzalo.test.mjs` → FAIL.
- [ ] **Step 4:** Viết `local/botzalo.mjs` theo `xu_ly`, `soan_tra_loi`, `lenh_nhan_vien`, `khong_tra_loi`, `tra_loi_du_phong`. Khuôn `botchat`: `{ t: [{ v: "user"|"assistant", n, l }], da: [message_id], cho: [{ id, sk, luc, bat }], im, moc: { bao, ngoaigio }, so: { [sdt]: nhuCau }, at }`. Mã `botkh` là `k` + 24 ký tự đầu SHA-256 của `chat_id|sdt`. `chat_id` không qua `okName` thì bỏ tin.
- [ ] **Step 5:** Chạy lại → PASS. Commit: `CR-120: luồng trả lời tin Zalo trong server, không mất tin khi khởi động lại`

### Task 4: Nối vào server

**Files:**
- Modify: `local/server.mjs` (`SERVER_ONLY`, luật đọc dòng 309, `AUDIT_SKIP`, route cạnh `/api/bot/cauhoi`, `botTrangThai`, sau `server.listen`), `local/.env.example`
- Test: `test/botwebhook.test.mjs`

**Interfaces:**
- Consumes: Task 3
- Produces: `POST /api/bot/zalo`; `khoaWebhook(token)` ở `botzalo.mjs` = HMAC-SHA256 của `"kamy-webhook"` với khóa là token, dạng hex 64 ký tự; biến chỉ dùng khi test `ZALO_API_URL`, `GEMINI_API_URL`, chỉ nhận `http://127.0.0.1:`

- [ ] **Step 1:** Viết test chạy server thật với Zalo, AI giả:
  - Chưa khai token → 404. Sai khóa, thiếu khóa → 403. `GET` → 404. Body hỏng → 400, quá 64 KB → 413
  - Đúng khóa, body không có `message` (Zalo thử kết nối) → 200, không gọi AI
  - AI giả treo 5 giây → webhook trả 200 dưới 1 giây; trong lúc đó `GET /healthz` vẫn dưới 1 giây
  - Hỏi mã 7732 → AI giả nhận tool có giá 185000, không có `cost`, `priceW`, số tồn
  - Lưu cài đặt mới rồi khách hỏi ngay → lời nhắc có nội dung mới
  - Hỏi ship Lào → câu lên danh sách ở `GET /api/botcauhinh`
  - `GET /api/snapshot` của Admin, nhân viên không có `botchat`, `botkh`, `botst`; `POST /api/set` vào ba nhóm này bị từ chối; `GET /api/audit` không có dòng nào của chúng
  - Tắt server lúc tin còn chờ, bật lại cùng thư mục → khách nhận đúng một câu
- [ ] **Step 2:** `node --test test/botwebhook.test.mjs` → FAIL.
- [ ] **Step 3:** Nối vào `server.mjs`. Route đặt trước bước `sameOrigin`; so khóa bằng `crypto.timingSafeEqual` trên bản băm như `khoaDung`. `chayTiep()` và `don()` gọi sau khi `listen` xong, `don()` lặp mỗi ngày. `kho.ghi` đi qua `xfSerial(() => writeMany(...))` và ném khi có `error`.
- [ ] **Step 4:** Chạy lại → PASS; `npm test` → 0 lỗi. Commit: `CR-120: server nhận tin Zalo qua webhook`

### Task 5: Nút nối và danh sách khách để lại số

**Files:**
- Modify: `local/kamy-bot.js`, `local/server.mjs`
- Test: `test/botwebhook.test.mjs`, `test/ui/z-botzalo.mjs`; sinh lại `docs/kiem-thu/testcase.md`

**Interfaces:**
- Produces: `GET /api/botcauhinh` thêm `zl: { co: boolean, noi: "day"|"khac"|"chua"|"loi" } `; `POST /api/botcauhinh/noi` `{ bat: boolean }` (chỉ Admin); `GET /api/botcauhinh/khach` → `{ items: [{ id, ten, sdt, nhuCau, at }] }`; `POST /api/botcauhinh/khach/xoa` `{ id }` (Admin, Chủ shop)

- [ ] **Step 1:** Viết test API: Chủ shop bấm nối → 403; Admin nối → Zalo giả nhận `setWebhook` với `url` là `https://<host>/api/bot/zalo` và `secret_token` đúng `khoaWebhook`; `verification.ok` là `false` → trả lỗi đọc được, không báo đã nối; `getWebhookInfo` trả địa chỉ khác → `noi: "khac"`, không trả địa chỉ đó cho máy; nhân viên xem khách → 403; xóa khách → mất khỏi danh sách.
- [ ] **Step 2:** Viết ca giao diện, cả điện thoại và máy tính:
  - `BZ-14`: chưa nối → "Chưa nối Zalo", nút **Nối Zalo**; bấm, xác nhận → "Đang chạy trong app". Nối nơi khác → "Bot đang nối với trang khác", hỏi lại trước khi giành
  - `BZ-15`: danh sách **Khách để lại số** hiện tên, số bấm gọi được, nhu cầu, giờ; Xóa phải hỏi lại; nút Excel ra file có số 0 ở đầu; tên khách chứa `<b>` hiện nguyên chữ
  - `BZ-16`: server chưa khai khóa → ghi rõ biến còn thiếu theo tên, không hiện giá trị
- [ ] **Step 3:** Chạy `node test/ui/run.mjs BZ-` → ba ca mới FAIL.
- [ ] **Step 4:** Làm API và màn hình. Danh sách khách đặt ở thẻ Câu hỏi, không thêm thẻ mới. Trạng thái nối hỏi Zalo lúc mở màn, nhớ 60 giây.
- [ ] **Step 5:** `node test/ui/run.mjs BZ-` và `node test/ui/run.mjs BZ- --gd=moi` → PASS. Commit: `CR-120: nút nối Zalo và danh sách khách để lại số trong Cài đặt`

### Task 6: So với AI thật, tài liệu

**Files:**
- Create: `tools/bot-hoi-thu.mjs` (chạy `makeBotZalo` với AI thật, Zalo giả, dữ liệu bịa), `change_requests/2027-01-01-bot-zalo-trong-app.md`
- Modify: `docs/spec/06-he-thong.md`, `docs/van-hanh/runbook.md` mục 6d, `docs/kiem-thu/tich-hop-bot-zalo.md`, `AGENTS.md`, `zalo_bot/README.md`, `change_requests/README.md`

- [ ] **Step 1:** Chạy `tools/bot-hoi-thu.mjs`, khóa đọc từ `zalo_bot/.env`, không in. 12 câu: giá và màu, chiều dài, vòng bụng, size hết, eo 68 mặc size nào, mã lạ, hàng lỗi rồi tả lỗi, bớt giá hai lần, để số, giá vốn, ship Lào, hỏi người thật. Mỗi câu 2 lượt, cách nhau 5 giây để không hết lượt Gemini. Chấm theo cột "Đạt khi" của `ZT-`. Câu nào kém bản Python thì sửa ở Task 1 hoặc 3, kèm test.
- [ ] **Step 2:** Viết tài liệu. Runbook có đủ: biến cần thêm, cách nối, cách ngắt và quay về bot Python, cách xem bot còn sống. `AGENTS.md` ghi ba nhóm dữ liệu mới và luật "sửa quy tắc trả lời thì sửa ở `botluat.mjs`".
- [ ] **Step 3:** Kiểm toàn bộ: `npm test`; pytest trong `zalo_bot/`; toàn bộ `node test/ui/run.mjs`; `cmp index.html ref/kamyhome-index.txt`. Expected: 0 lỗi, trừ `TEX-01a` với `--gd=moi` đã trượt từ trước.
- [ ] **Step 4:** Commit: `CR-120: tài liệu bot Zalo chạy trong app`

## Đưa lên (từng bước đều hỏi chủ dự án)

1. Push `dev`. Chủ dự án thêm trong hPanel của trang dev, từng biến một: `ZALO_BOT_TOKEN`, `GEMINI_API_KEY`, `STAFF_CHAT_ID`, và `CF_ACCOUNT_ID`, `CF_AI_TOKEN` nếu chưa có.
2. Tắt bot Python. Vào Cài đặt → Bot Zalo → **Nối Zalo**. Expected: "Đang chạy trong app".
3. Thử tay `ZT-01` tới `ZT-16`, thêm một ca: push một commit nhỏ trong lúc nhắn 5 tin liền, xem có tin nào mất trong lúc server khởi động lại. Ghi kết quả vào CR.
4. Chạy thử trên dev vài ngày rồi mới lên bản thật: thêm biến, **Ngắt** ở dev, **Nối** ở bản thật.
5. Hỏng thì bấm **Ngắt**, bật lại `python bot.py`.
6. Ổn định rồi hỏi chủ dự án để xóa `zalo_bot/` và các API `/api/bot/hang`, `/cauhinh`, `/trangthai`, `/cauhoi`.
