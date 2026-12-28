# Nối bot Zalo với kamy_home dev: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bot trả lời giá lẻ, màu, size, còn hàng theo dữ liệu đang có trên `https://kamy-home-dev.manabihub.me`.

**Architecture:** kamy_home thêm API chỉ đọc `GET /api/bot/hang`, bảo vệ bằng khóa riêng. Bot thêm tool `tra_hang` gọi API này mỗi lần khách hỏi. Không tra được thì bot chuyển nhân viên, không đoán.

**Tech Stack:** kamy_home: Node 22, `node --test`. Bot: Python 3.10+, requests, pytest.

**Spec:** `docs/superpowers/specs/2026-12-28-kamy-va-cloudflare-design.md`

## Global Constraints

- Hai repo: `C:\Users\Admin\work\kamy_home` (Task 1, 2) và `C:\Users\Admin\work\zalo_bot` (Task 3, 4).
- kamy_home: đọc `AGENTS.md` trước. Không sửa `index.html`. Làm trên nhánh `dev`. Commit message tiếng Việt. Thư mục đang có file chưa commit của việc khác: chỉ `git add` đúng file của task. **Hỏi chủ dự án trước khi push `dev`.**
- API không bao giờ trả `cost`, `priceW`, số lượng tồn, khách, phiếu.
- Khóa `KAMY_BOT_TOKEN` tối thiểu 32 ký tự, chỉ nằm trong biến môi trường hai bên. Không ghi ra log, chat, README.
- Bot không thêm thư viện, test không gọi mạng. zalo_bot chưa có git: điểm dừng là pytest đạt hết.

## Review Focus

- Trang dev đang ngủ hoặc chết: bot chờ có giới hạn, rồi nói chưa tra được và báo nhân viên. (Task 3)
- Mã có giá 0 hoặc chưa đặt giá: không báo "0đ", chuyển nhân viên. (Task 1, 3)
- Khách gõ mã khác kiểu (`l7670`, ` 7732 `, `7658 - 1`): vẫn ra đúng mã. (Task 1)
- Giá vừa đổi trên kamy_home nhưng lịch sử chat còn giá cũ: báo giá mới. (Task 4, chạy thật)
- Mã đã dừng kinh doanh hoặc không có: nói chưa thấy và chuyển nhân viên, không nói "hết hàng". (Task 1, 4)

---

### Task 0: Kiểm dữ liệu dev (chủ dự án làm)

- [ ] Mở trang dev, kiểm 3 mã bất kỳ có **giá lẻ thật** và tồn đúng. Ghi lại mã, giá, màu còn hàng để đối chiếu ở Task 4.
- [ ] Nếu dev chưa có hàng thật: nhập mã và tồn từ KiotViet (kamy_home có nhập tồn bằng Excel, CR-051), rồi điền giá lẻ. File KiotViet hiện có không có cột giá.

Chưa đạt bước này thì vẫn làm được Task 1–3, nhưng không bỏ bảng giá POC ở Task 4.

### Task 1: API `GET /api/bot/hang` trong kamy_home

**Files:**
- Create: `local/bot.mjs`, `test/bot-api.test.mjs`, `change_requests/2026-12-28-api-cho-bot.md` (CR-077; số đã bị dùng thì lấy số kế tiếp)
- Modify: `local/server.mjs` (một route, ngay sau khối `/robots.txt`, trước `sameOrigin`), `change_requests/README.md`, `docs/van-hanh/runbook.md` (biến `KAMY_BOT_TOKEN`), `local/.env.example`

**Interfaces:**
- Produces:
  - `traHang(db, { ma, tim }) -> { items: Item[], them: boolean }`
  - `Item = { ma: string, ten: string, gia: number|null, mau: { mau: string, con: boolean, size: string[] }[] }`
  - `khoaDung(header: string|undefined, token: string) -> boolean`: so `Bearer <token>` bằng `crypto.timingSafeEqual`; `token` ngắn hơn 32 ký tự thì luôn `false`.
  - HTTP: `GET /api/bot/hang?ma=<mã>` hoặc `?tim=<từ khóa>`, header `Authorization: Bearer <KAMY_BOT_TOKEN>`.

**Luật:**
- `ma`: so bằng nhau sau khi bỏ mọi khoảng trắng và viết hoa cả hai bên.
- `tim`: bỏ dấu, viết thường, mọi từ đều phải có trong `code + " " + name`. Xếp theo mã, tối đa 10, còn nữa thì `them: true`.
- Bỏ mã có `stop`. `gia` là `price` làm tròn nếu > 0, không thì `null`.
- `mau`: theo `colors`, cộng màu có trong `stock` mà thiếu ở `colors`. `con` là có ô nào của màu > 0. `size` chỉ gồm size có tồn > 0. Tách khóa `stock` bằng `lastIndexOf("__")`.
- Chưa khai khóa: 404. Sai khóa: 401. Thiếu cả `ma` và `tim`: 400. Method khác GET: 404.

- [ ] **Step 1: Viết test** `test/bot-api.test.mjs`, dựng server bằng `startServer` của `test/helpers.mjs`, ghi sẵn `products.json` như `giabatbuoc-api.test.mjs`:

```js
const TOKEN = "k".repeat(40);
const products = {
  "7732": { code: "7732", name: "Quần jean ống rộng", price: 185000, priceW: 165000, cost: 90000, colors: ["Đen", "Kem"], sizes: ["S", "M"], stock: { "Đen__S": 0, "Đen__M": 5, "Kem__": 7 } },
  "L7670": { code: "L7670", name: "Quần dài", price: 0, colors: ["Nhạt"], sizes: [], stock: { "Nhạt__": 0 } },
  "9999": { code: "9999", name: "Quần cũ", price: 1000, stop: { at: 1 }, stock: { "Đen__": 3 } },
};
const hang = (q, token = TOKEN) => fetch(s.base + "/api/bot/hang" + q, { headers: { Authorization: "Bearer " + token } });

test("trả đúng trường, không lộ giá vốn, giá buôn, số lượng", async () => {
  assert.deepEqual(await (await hang("?ma=%207732%20")).json(), { them: false, items: [{ ma: "7732", ten: "Quần jean ống rộng", gia: 185000,
    mau: [{ mau: "Đen", con: true, size: ["M"] }, { mau: "Kem", con: true, size: [] }] }] });
});
test("chưa có giá thì null, gõ thường vẫn ra mã", async () => {
  const [x] = (await (await hang("?ma=l7670")).json()).items;
  assert.equal(x.ma, "L7670"); assert.equal(x.gia, null); assert.equal(x.mau[0].con, false);
});
test("tìm không dấu; mã dừng kinh doanh không hiện", async () => {
  assert.deepEqual((await (await hang("?tim=quan")).json()).items.map((x) => x.ma), ["7732", "L7670"]);
  assert.deepEqual((await (await hang("?ma=9999")).json()).items, []);
});
test("khóa sai 401, thiếu tham số 400, khóa bot không mở được API khác", async () => {
  assert.equal((await hang("?ma=7732", "sai")).status, 401);
  assert.equal((await hang("")).status, 400);
  assert.equal((await fetch(s.base + "/api/snapshot", { headers: { Authorization: "Bearer " + TOKEN } })).status, 401);
});
test("chưa khai khóa thì 404", async () => { /* server thứ hai, không có KAMY_BOT_TOKEN */
  assert.equal((await fetch(s2.base + "/api/bot/hang?ma=7732")).status, 404);
});
```

- [ ] **Step 2:** Run `node --test test/bot-api.test.mjs`. Expected: FAIL (401 hoặc không có module).
- [ ] **Step 3:** Viết `local/bot.mjs` và route.
- [ ] **Step 4:** Run `node --test test/bot-api.test.mjs`, rồi `npm test`, rồi `cmp index.html ref/kamyhome-index.txt`. Expected: đạt hết, `cmp` không in gì.
- [ ] **Step 5:** Viết CR, cập nhật bảng tổng, runbook, `.env.example`. Commit: `CR-077: API chỉ đọc cho bot Zalo tra mã, giá lẻ, màu còn hàng`.

### Task 2: Đưa lên dev

- [ ] **Step 1: Hỏi chủ dự án: "Cho phép push nhánh dev của kamy_home?"** Push là trang dev tự cập nhật.
- [ ] **Step 2:** Chủ dự án tạo khóa bằng `python -c "import secrets; print(secrets.token_hex(32))"` trên máy mình, điền `KAMY_BOT_TOKEN` trong hPanel của trang dev (sửa một biến trong hPanel, không thay cả bộ qua API: mất `DB_*`), và điền cùng giá trị vào `zalo_bot\.env`.
- [ ] **Step 3:** Push `dev`. Chờ deploy, mở `/healthz`. Expected: `ok: true`, `store: mysql`.
- [ ] **Step 4:** Gọi `/api/bot/hang?ma=7732` không kèm khóa. Expected: 401 (404 nghĩa là chưa nhận biến môi trường).
- [ ] **Step 5:** Cập nhật trạng thái "Đã merge vào dev" trong CR và bảng tổng theo quy định repo.

### Task 3: Tool `tra_hang` trong bot

**Files:**
- Create: `kamy.py`
- Modify: `bot.py` (`TOOLS`, `chay_tool`, `soan_tra_loi`, quy tắc), `.env.example`
- Test: `test_bot.py`

**Interfaces:**
- Consumes: HTTP của Task 1.
- Produces: `kamy.co_kamy() -> bool` (đủ `KAMY_URL` bắt đầu bằng `https://` và `KAMY_BOT_TOKEN`); `kamy.tra_hang(ma: str = "", tim: str = "") -> dict`, trả `{"ok": True, "items": [...], "them": bool}` hoặc `{"ok": False, "loi": str}`.
- Tool cho AI: `tra_hang(ma, tim)`, mô tả "Tra giá lẻ, màu, size còn hàng. Có mã thì điền ma, không có mã thì điền tim bằng tên hàng."

**Luật:** timeout 20 giây, lỗi mạng hoặc 5xx thử lại đúng 1 lần, `allow_redirects=False`, log chỉ tên lỗi hoặc mã HTTP. Chỉ đưa tool và `QUY_TAC_KAMY` vào khi `co_kamy()`. Mã `gia` null thì thêm `"luu_y": "Chưa có giá, chuyển nhân viên"` vào item.

`QUY_TAC_KAMY`, chép nguyên văn:

```
TRA HÀNG
- Khách hỏi mã hàng, giá, màu, size hay còn hàng: gọi tra_hang trước khi trả lời, lần nào cũng gọi, kể cả khi đã báo giá trước đó. Kết quả tra_hang đúng hơn mọi giá nhắc tới trước đó.
- Giá trong tra_hang là giá lẻ. Khách hỏi giá sỉ, giá buôn: chưa có thông tin, gọi chuyen_nhan_vien.
- Không thấy mã: nói em chưa thấy mã này và gọi chuyen_nhan_vien, không nói là hết hàng.
- tra_hang lỗi: nói em chưa tra được và gọi chuyen_nhan_vien, không đoán.
- Vải không có trong tra_hang: dùng danh sách vải trong THÔNG TIN SHOP.
```

- [ ] **Step 1: Viết test.** `MayChuGia` thêm `get` cho `https://kamy.test/`, hàng đợi `self.kamy` (dict, mã HTTP hoặc exception), ghi vào `self.goi_kamy`. Fixture `kamy_on` đặt `KAMY_URL=https://kamy.test`, `KAMY_BOT_TOKEN="K"*40`.

```python
HANG = {"them": False, "items": [{"ma": "7732", "ten": "Quần jean", "gia": 185000, "mau": [{"mau": "Đen", "con": True, "size": ["M"]}]}]}

def test_tra_hang_dua_gia_that_cho_ai(gia, db, kamy_on):
    gia.gemini = [goi_tool("tra_hang", ma="7732", tim=""), noi("Dạ 185.000đ ạ.")]
    gia.kamy = [HANG]
    bot.xu_ly(db, tin("7732 giá sao?"))
    assert json.loads(gia.goi_gemini[1]["messages"][-1]["content"])["items"][0]["gia"] == 185000
    assert "TRA HÀNG" in gia.goi_gemini[0]["messages"][0]["content"]

def test_kamy_chet_thi_bao_loi_cho_ai_va_khong_lo_khoa(gia, kamy_on, caplog):
    gia.kamy = [requests.ConnectionError("K" * 40), 503]
    assert kamy.tra_hang(ma="7732")["ok"] is False
    assert len(gia.goi_kamy) == 2 and "K" * 40 not in caplog.text

def test_chua_co_gia_thi_nhac_chuyen_nhan_vien(gia, kamy_on):
    gia.kamy = [{"them": False, "items": [{"ma": "A", "ten": "", "gia": None, "mau": []}]}]
    assert "chuyển nhân viên" in kamy.tra_hang(ma="A")["items"][0]["luu_y"]

def test_khong_khai_kamy_thi_khong_co_tool(gia, db):
    gia.gemini = [noi("Dạ")]
    bot.xu_ly(db, tin("Alo"))
    assert "tra_hang" not in json.dumps(gia.goi_gemini[0]["tools"])
```

- [ ] **Step 2:** Run pytest. Expected: FAIL, `No module named 'kamy'`.
- [ ] **Step 3:** Viết `kamy.py`, nối vào `bot.py`. `.env.example` thêm `KAMY_URL=https://kamy-home-dev.manabihub.me` và `KAMY_BOT_TOKEN=`.
- [ ] **Step 4:** Run pytest. Expected: test cũ và 4 test mới đều đạt.

### Task 4: Bỏ giá POC và chạy thật

**Files:**
- Modify: `shop.md`, `README.md`

- [ ] **Step 1:** Gọi thật `kamy.tra_hang` cho 3 mã ở Task 0. Expected: giá và màu khớp trang dev. Lệch thì dừng.
- [ ] **Step 2: Hỏi chủ dự án trước khi xóa** ở `shop.md`: khối `<!-- POC -->` (toàn bộ giá tự đặt) và mục "Hàng thành phẩm còn hàng". Giữ danh sách vải.
- [ ] **Step 3:** README thêm mục "Nối kamy_home": hai biến, đổi khóa thế nào, dấu hiệu lỗi trong log.
- [ ] **Step 4:** Chạy AI thật, chặn gửi Zalo, hỏi: giá một mã thật; tổng tiền hai mã; tìm theo tên; mã không có; giá sỉ; giá vải. Expected: số khớp dev; ba câu cuối đều báo nhân viên.
- [ ] **Step 5:** Hỏi giá một mã, chủ dự án đổi giá mã đó trên dev, hỏi lại trong cùng cuộc chat. Expected: báo giá mới.
- [ ] **Step 6:** Khởi động lại bot, chủ dự án hỏi thử trong nhóm Zalo.
