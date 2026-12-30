# Bot trả lời câu khách hay hỏi (CR-092) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bot Zalo trả lời đúng số màu, số size, giá, chiều dài, vòng bụng, vòng mông; biết xử lý hàng lỗi và mặc cả.

**Architecture:** Mở rộng `GET /api/bot/hang` và `GET /api/bot/cauhinh`; bảng số đo theo size lưu trong cấu hình bot (`botcf/khach`), server tính sẵn cả vòng. Chiều dài đọc từ `products.specs` (ô Thông số của CR-089 trên `dev`). Bot Python chỉ thêm quy tắc và mục số đo trong lời nhắc.

**Tech Stack:** Node ≥ 20 (`node:test`), Python (pytest, requests), JavaScript thuần phía máy.

**Spec:** `docs/superpowers/specs/2026-12-29-api-bot-cau-hoi-khach-design.md`

## Global Constraints

- Chỉ làm trên `zalo-bot`, không đụng `dev`, không gộp `dev`. Hỏi chủ dự án trước khi push.
- Không sửa `index.html`. Không thêm thư viện.
- Chạy app thử bằng `PORT=8092`, `KAMY_DB=file`. Không đụng bot thật ở `C:\Users\Admin\work\zalo_bot` (chỉ dùng `.venv` ở đó). Không in nội dung `.env`.
- API cho bot không bao giờ trả giá vốn, giá buôn, số lượng tồn, khách, công nợ.
- Số nhập là đo ngang, cm; cả vòng = × 2. Mặc định vòng bụng S 31-32, M 33-34, L 35-36; vòng mông trống.
- Câu khi thiếu thông tin: "em chưa có thông tin này, em sẽ báo lại anh/chị sớm nhất có thể ạ", kèm gọi `chuyen_nhan_vien`.
- `CHOT_AN_TOAN` đứng cuối lời nhắc.
- Commit tiếng Việt, chỉ `git add` đúng file, kết bằng `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

- Tên "Quần bò", "Quần jean đậm", tên gõ không dấu "quan jean": vẫn phải có số đo; "Quần áo bộ" thì không. (Task 2)
- Màu vừa có size lẻ vừa còn hàng ở SL tổng: `chuaRoSize` vẫn là true, bot không nói thiếu size. (Task 2)
- Bot hứa "em sẽ báo lại" mà không báo nhân viên: khách chờ mãi. (Task 4)
- Trang Cài đặt mở từ trước bản cập nhật bấm Lưu: bảng số đo đã sửa không được mất. (Task 1)
- App tạm chết sau khi bot đã có bảng: bot vẫn trả lời được số đo, kể cả sau khi khởi động lại. (Task 4)

---

### Task 1: Luật bảng số đo và API cấu hình

**Files:**
- Modify: `local/botcf.mjs`, `local/server.mjs` (`botcfApi`, chỗ trả `GET /api/botcauhinh`, route `/api/bot/cauhinh`)
- Test: `test/botcf.test.mjs`

**Interfaces:**
- Produces:
  - `SO_DO_GOC: [{size, bung, mong}]`, chuỗi đã chuẩn hóa, ví dụ `{ size: "S", bung: "31-32", mong: "" }`.
  - `cfSach(d)`: `d.soDo` không có thì `data` không có khóa `soDo`; mảng rỗng thì giữ `[]`.
  - `soDoBot(rows = SO_DO_GOC) -> [{size, bungNgang?, bungCaVong?, mongNgang?, mongCaVong?}]`; dòng không có số nào thì bỏ.
  - `cfBot(doc) -> {v, data, soDo}`; `data` không chứa `soDo`.
  - `GET /api/botcauhinh` trả thêm `sd: SO_DO_GOC`.

- [ ] **Step 1: Viết ca hỏng trước**

```js
test("bảng số đo: chuẩn hóa, báo lỗi đúng dòng, thiếu bảng khác bảng rỗng", () => {
  const sd = (...L) => cfSach(D({ soDo: L.map(([size, bung, mong = ""]) => ({ size, bung, mong })) }));
  assert.deepEqual(sd([" S ", "31 - 32 cm", "31.5"], ["M", "33", ""]).data.soDo, [{ size: "S", bung: "31-32", mong: "31,5" }, { size: "M", bung: "33", mong: "" }]);
  for (const b of ["32-31", "14", "81", "abc", "31-32-33", "-5"]) assert.match(sd(["S", b]).error, /^Size S: vòng bụng/, b);
  assert.match(sd(["S", "31"], ["s ", "32"]).error, /trùng size/i);
  assert.ok(sd(["", "31"]).error); assert.ok(sd(["x".repeat(21), "31"]).error); assert.ok(cfSach(D({ soDo: "a" })).error);
  assert.ok(sd(...Array.from({ length: 21 }, (_, i) => ["Z" + i, "31"])).error);
  assert.equal("soDo" in cfSach(D()).data, false); assert.deepEqual(cfSach(D({ soDo: [] })).data.soDo, []);
});
test("số đo gửi bot: nhân 2 sẵn, ô trống bỏ trường, chưa cấu hình vẫn có bảng mặc định", () => {
  assert.deepEqual(soDoBot([{ size: "S", bung: "31,5-32", mong: "" }, { size: "M", bung: "", mong: "45" }, { size: "L", bung: "", mong: "" }]),
    [{ size: "S", bungNgang: "31,5-32", bungCaVong: "63-64" }, { size: "M", mongNgang: "45", mongCaVong: "90" }]);
  assert.deepEqual(cfBot(undefined), { v: 0, data: null, soDo: soDoBot() });
  assert.deepEqual(soDoBot().map((x) => [x.size, x.bungNgang, x.bungCaVong]), [["S", "31-32", "62-64"], ["M", "33-34", "66-68"], ["L", "35-36", "70-72"]]);
  assert.deepEqual(cfBot({ v: 2, data: { ...D(), soDo: [] } }).soDo, []);
});
```

Ca qua server (đặt sau ca "bot nhận đúng phần cần"): lưu có `soDo` S 40 → bot nhận `bungCaVong: "80"`; lưu tiếp **không gửi** `soDo` → bot vẫn nhận 80; lưu `soDo: []` → bot nhận `[]`. Tải lại với ETag vừa nhận → 304; với ETag kiểu cũ `"14-1735000000000"` → 200. `GET /api/botcauhinh` có `sd` bằng `SO_DO_GOC`. Sửa các ca đang khóa khuôn cũ: `cfBot(undefined)`, khóa `["data", "soDo", "v"]`, tag khớp `/^"14-[0-9a-f]{16}"$/`.

- [ ] **Step 2: Chạy, thấy hỏng**

Run: `node --test test/botcf.test.mjs`
Expected: FAIL, thiếu `soDoBot`

- [ ] **Step 3: Viết code**

`cfSach`: tối đa 20 dòng, tên size 1–20 ký tự, so trùng theo tên bỏ khoảng trắng và viết hoa; số từ 15 đến 80, nhận `,` hoặc `.`, bỏ `cm`, xuất bằng dấu phẩy. Lỗi dạng `Size S: vòng bụng ghi dạng 32 hoặc 31-32, từ 15 đến 80 cm, đo ngang`. `botcfApi`: `x.data.soDo === undefined` mà bản đang lưu có `soDo` thì chép sang trước khi gọi `cfMoi`. ETag là `"<v>-<16 ký tự đầu sha256 của JSON trả về>"`.

- [ ] **Step 4: Chạy lại**

Run: `node --test test/botcf.test.mjs`
Expected: PASS hết

- [ ] **Step 5: Commit** `CR-092: bảng số đo theo size trong cấu hình bot`

### Task 2: API tra hàng trả đủ màu, size, thông số, số đo

**Files:**
- Modify: `local/bot.mjs`, `local/server.mjs` (route `/api/bot/hang`)
- Test: `test/bot-api.test.mjs`

**Interfaces:**
- Consumes: `soDoBot(rows)` của Task 1.
- Produces: `traHang(db, {ma, tim}, soDo = [])`; mỗi mã `{ma, ten, gia, soMau, mau: [{mau, con, size, chuaRoSize?}], soSize, size, thongSo, soDo?}`. `laQuan(name) -> boolean`.

- [ ] **Step 1: Viết ca hỏng trước**

Thêm `specs: " Dài: S 95cm\nVải: cotton "` vào mã 7732 của dữ liệu mẫu, rồi sửa ca nguyên mẫu:

```js
{ ma: "7732", ten: "Quần jean ống rộng", gia: 185000, soMau: 2,
  mau: [{ mau: "Đen", con: true, size: ["M"] }, { mau: "Kem", con: true, size: [], chuaRoSize: true }],
  soSize: 2, size: ["S", "M"], thongSo: "Dài: S 95cm\nVải: cotton",
  soDo: [{ size: "S", bungNgang: "31-32", bungCaVong: "62-64" }, { size: "M", bungNgang: "33-34", bungCaVong: "66-68" }] }
```

L7670: `soMau: 1, soSize: null, size: null, thongSo: null`, không có `soDo`. LA1: `soMau: 3, soSize: 3, size: ["S","M","L"]`, không có `soDo`.

```js
test("màu, size: bỏ tên rỗng, màu lạ hết hàng; màu có cả size lẫn SL tổng vẫn là chưa rõ size", () => {
  const x = traHang({ products: { A: { code: "A", name: "Quần", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 1, "Đen__": 4, "Lạ__M": 0, "__S": 2, "Đỏ__XL": 1 } } } }, { ma: "A" }).items[0];
  assert.deepEqual([x.soMau, x.mau, x.soSize, x.size], [2, [{ mau: "Đen", con: true, size: ["S"], chuaRoSize: true }, { mau: "Đỏ", con: true, size: ["XL"] }], 2, ["S", "XL"]]);
});
test("chỉ quần, chân váy mới có số đo; so size bỏ khoảng trắng, hoa thường", () => {
  for (const n of ["Quần bò", "Quần jean đậm", "quan jean", "CHÂN VÁY xòe", "Quần".normalize("NFD") + " dài"]) assert.equal(laQuan(n), true, n);
  for (const n of ["", "Áo thun", "Quần áo bộ", "Bộ quần thun", "Đầm", "Váy xòe", "7732"]) assert.equal(laQuan(n), false, n);
  const x = traHang({ products: { A: { code: "A", name: "Quần", sizes: ["s ", "XXL"] } } }, { ma: "A" }, [{ size: "S", bungNgang: "31", bungCaVong: "62" }]).items[0];
  assert.deepEqual(x.soDo, [{ size: "s ", bungNgang: "31", bungCaVong: "62" }]);
});
```

Thêm vào ca nguyên mẫu: chuỗi JSON trả về không chứa `165000`, `90000`, `88000`.

- [ ] **Step 2: Chạy, thấy hỏng**

Run: `node --test test/bot-api.test.mjs`
Expected: FAIL, thiếu `laQuan`, `soMau`

- [ ] **Step 3: Viết code**

`laQuan` chuẩn hóa NFC, chữ thường, xét nguyên từ: có `quần`, `quan` hoặc `chân váy`, và không có `áo`, `ao`, `đầm`, `bộ`. Không dùng `nameKey` để loại vì bỏ dấu thì "bò" thành "bo", "đậm" thành "dam". `soDo` rỗng thì bỏ trường. Route truyền `soDoBot(db[BOTCF]?.khach?.data?.soDo)`. `specs` không phải chuỗi thì `thongSo` là `null`.

- [ ] **Step 4: Chạy lại, rồi cả bộ**

Run: `node --test test/bot-api.test.mjs && npm test`
Expected: PASS hết

- [ ] **Step 5: Commit** `CR-092: API tra hàng trả số màu, số size, thông số, số đo`

### Task 3: Bảng số đo trong Cài đặt → Bot Zalo

**Files:**
- Modify: `local/kamy-bot.js`
- Test: `test/ui/z-botzalo.mjs`

**Interfaces:**
- Consumes: `x.data.soDo`, `x.sd` từ `GET /api/botcauhinh`.
- Produces: ô `data-o="sd.<i>.size|bung|mong"`, chữ cả vòng ở `[data-cv="<i>"]`, nút `data-bz="sdthem"`, `data-bz="sdxoa"`.

- [ ] **Step 1: Viết ca hỏng trước**

- `BZ-09`: chưa có cấu hình, mở khung → `sd.0.size` là S, `sd.0.bung` là 31-32, `[data-cv="0"]` chứa `62-64`; gõ `sd.0.mong` 45 → chứa `90`; thêm size XL bụng 37-38; Lưu → `cf(s).data.soDo` có 4 dòng, dòng cuối `{ size: "XL", bung: "37-38", mong: "" }`; mở lại còn đủ.
- `BZ-10`: gõ `sd.0.bung` 64, Lưu → hỏi "có phải số cả vòng không"; bấm Không → chưa lưu, chữ còn 64; gõ `32-31`, Lưu → báo `Size S: vòng bụng`; bản cũ không có `soDo`, bấm Dùng lại → bảng đang hiện giữ nguyên.
- Màn 375 px: ca `BZ-06` có sẵn phải bao cả bảng mới (không cuộn ngang, ô cao từ 44 px).

- [ ] **Step 2: Chạy, thấy hỏng**

Run: `node test/ui/run.mjs BZ-`
Expected: BZ-09, BZ-10 hỏng, các ca khác đạt

- [ ] **Step 3: Viết code**

Mục "Số đo theo size" đặt ngay trước "Hỏi đáp", lời dẫn: "Đặt quần phẳng, đo ngang một mặt, tính bằng cm. Bot tự nhân đôi thành cả vòng. Dùng cho mã có chữ quần hoặc chân váy trong tên. Chiều dài ghi ở ô Thông số của từng mã." Dòng trống cả ba ô thì bỏ khi lưu. Có số nào quá 55 thì hỏi bằng `hoi(...)` trước khi gửi. Bảng nằm trong `docO()` để vẫn hỏi khi đóng lúc chưa lưu.

- [ ] **Step 4: Chạy lại trên cả hai giao diện**

Run: `node test/ui/run.mjs BZ- && node test/ui/run.mjs BZ- --gd=moi`
Expected: PASS hết; xem ảnh chụp ở 375 px và 1440 px bằng mắt

- [ ] **Step 5: Commit** `CR-092: bảng số đo theo size ở Cài đặt bot Zalo`

### Task 4: Bot dùng số đo và quy tắc mới

**Files:**
- Modify: `zalo_bot/cauhinh.py`, `zalo_bot/bot.py`
- Test: `zalo_bot/test_bot.py`

**Interfaces:**
- Consumes: `soDo` ngang hàng `v`, `data` (Task 1); trường mới của `items` (Task 2, `kamy.py` chép nguyên nên không sửa).
- Produces: `cauhinh.loi_nhac_so_do() -> str` (rỗng khi không có bảng).

- [ ] **Step 1: Viết ca hỏng trước**

```python
SO_DO = [{"size": "S", "bungNgang": "31-32", "bungCaVong": "62-64"}]

def test_so_do_vao_loi_nhac_ca_khi_app_chua_cau_hinh(gia, db, kamy_on):
    gia.cauhinh, gia.gemini = [{"v": 0, "data": None, "soDo": SO_DO}], [noi("Dạ")]
    bot.xu_ly(db, tin("Quần size S bụng bao nhiêu?"))
    s = he_thong(gia)
    assert "size S: vòng bụng đo ngang 31-32 cm, cả vòng 62-64 cm" in s and "Vải thô" in s

def test_app_chet_van_con_so_do_sau_khoi_dong_lai(gia, kamy_on):
    gia.cauhinh = [{**cf_app(), "soDo": SO_DO}, 503]
    cauhinh.lay(); cauhinh.quen(); cauhinh.lay()
    assert "62-64" in cauhinh.loi_nhac_so_do()

@pytest.mark.parametrize("sai", ["a", [1], [{"size": 1}], [{"size": "S", "bungNgang": 5}]])
def test_so_do_sai_khuon_thi_giu_ban_cu(gia, kamy_on, monkeypatch, sai): ...
    # tải bản đúng, 61 giây sau nhận bản v=4 có soDo sai: loi_nhac_so_do() không đổi

def test_app_doi_cu_khong_co_so_do(gia, db, kamy_on): ...
    # cf_app() không có soDo: loi_nhac_so_do() == "", bot vẫn trả lời, CHOT_AN_TOAN vẫn cuối

def test_hua_bao_lai_ma_quen_goi_tool(gia, db):
    gia.gemini = [noi("Dạ em sẽ báo lại anh/chị sớm nhất có thể ạ."), goi_tool("chuyen_nhan_vien", ly_do="Hỏi vòng mông 7732"), noi("Dạ em sẽ báo lại sớm nhất có thể ạ.")]
    bot.xu_ly(db, tin("Vòng mông 7732?"))
    assert len(gia.gui_toi(STAFF)) == 1 and len(gia.gui_toi(KHACH)) == 1

def test_quy_tac_hang_loi_mac_ca(gia, db):
    gia.gemini = [noi("Dạ")]
    bot.xu_ly(db, tin("Quần bị rách"))
    s = he_thong(gia)
    assert "HÀNG LỖI, MẶC CẢ" in s and "khách khiếu nại, xin giảm giá ngoài bảng" not in s
```

Ca hai lượt: "Quần bị lỗi" → bot hỏi mã và lỗi, nhân viên chưa nhận tin; "7732, rách đường may" → gọi tool, nhân viên nhận đúng một tin có `7732`.

- [ ] **Step 2: Chạy, thấy hỏng**

Run: `C:/Users/Admin/work/zalo_bot/.venv/Scripts/python -m pytest zalo_bot -q`
Expected: các ca mới hỏng, 113 ca cũ đạt

- [ ] **Step 3: Viết code**

`cauhinh.py`: giữ `so_do` trong `_nho`, kiểm riêng với `_kiem` (thiếu thì `[]`, sai khuôn thì ném `ValueError`), lưu và đọc cùng `cauhinh.json`. `loi_nhac_so_do()` có tiêu đề "SỐ ĐO QUẦN, CHÂN VÁY THEO SIZE (đúng hơn mọi số đo ghi ở nơi khác)". `soan_tra_loi`: chèn sau quy tắc, trước THÔNG TIN SHOP. Điều kiện nhắc gọi tool đổi thành khớp `nhân viên|báo lại|phản hồi lại`; `NHAC_GOI_TOOL` nói thêm "hoặc hứa báo lại".

Chữ trong lời nhắc, đúng từng câu:

```
(QUY_TAC, thay câu "Thiếu thông tin để trả lời…")
- Thiếu thông tin để trả lời thì gọi tool chuyen_nhan_vien, ghi rõ mã hàng và điều khách hỏi, rồi nói: em chưa có thông tin này, em sẽ báo lại anh/chị sớm nhất có thể ạ. Không đoán.

(QUY_TAC, thay câu "- chuyen_nhan_vien: gọi khi…")
- chuyen_nhan_vien: gọi khi thiếu thông tin, khách muốn gặp người thật, hoặc theo mục HÀNG LỖI, MẶC CẢ.

(QUY_TAC, mục mới trước AN TOÀN)
HÀNG LỖI, MẶC CẢ
- Khách báo hàng lỗi, muốn đổi trả: xin lỗi, hỏi mã hàng và lỗi gì. Nói em chưa xem được ảnh, nhờ khách tả bằng chữ. Lúc này chưa nhắc tới nhân viên.
- Đã biết mã và lỗi: gọi chuyen_nhan_vien kèm mã, lỗi, rồi nói theo mục Đổi trả trong THÔNG TIN SHOP nếu có. Khách không nhớ mã hoặc đang bực thì gọi luôn. Không tự hứa đổi hay hoàn tiền.
- Khách mặc cả: nhắc lại đúng giá và khuyến mãi đang có, không gợi ý là bớt được. Khách vẫn xin bớt thì gọi chuyen_nhan_vien kèm mã và mức khách muốn.

(QUY_TAC_KAMY, thay câu đầu và thêm)
- Khách hỏi mã hàng, giá, màu, size, số màu, số size, chiều dài, vòng bụng, vòng mông, chất vải hay còn hàng của một mã: gọi tra_hang trước khi trả lời, lần nào cũng gọi, kể cả khi đã báo giá trước đó. Kết quả tra_hang đúng hơn mọi giá nhắc tới trước đó.
- soMau, soSize là số màu, số size của mã, kể cả đang hết. Màu có chuaRoSize là còn hàng nhưng chưa rõ size nào: không nói hết size hay đủ size, coi là thiếu thông tin về size.
- thongSo là thông số của mã, gồm chiều dài. Chiều dài giữ nguyên, không nhân đôi. Hỏi chiều dài mà chưa nói mã thì hỏi mã.
- soDo là số đo của quần, chân váy, không phải của người. Nói cả hai số, ví dụ: size S đo ngang 31-32 cm, cả vòng khoảng 62-64 cm.
- Khách đưa số đo người và hỏi mặc size nào: đọc số đo của quần, không tự chọn size. Mục Bảng size trong THÔNG TIN SHOP có cách chọn thì theo đó, không có thì coi là thiếu thông tin.
- Trường không có hoặc null nghĩa là chưa có thông tin.
```

- [ ] **Step 4: Chạy lại**

Run: `C:/Users/Admin/work/zalo_bot/.venv/Scripts/python -m pytest zalo_bot -q`
Expected: PASS hết

- [ ] **Step 5: Commit** `CR-092: bot trả lời số đo, hàng lỗi, mặc cả, hứa báo lại thì báo nhân viên`

### Task 5: Tài liệu và thử nối thật

**Files:**
- Create: `change_requests/2026-12-30-bot-cau-khach-hay-hoi.md`
- Modify: `change_requests/README.md`, `docs/spec/06*.md` (6.13, 6.14), `docs/spec/00-tong-quan.md`, `docs/zalo-ai-bot-spec/03-cau-hinh-tu-app.md`, `AGENTS.md`, `docs/kiem-thu/testcase.md` (sinh lại bằng `node test/ui/tai-lieu.mjs`)

- [ ] **Step 1: Ghi tài liệu.** File CR chép nguyên văn yêu cầu, gồm câu "mã nào không ghi bạn có thể trả lời khách : e sẽ báo lại sớm nhất có thể". Trạng thái `Chưa merge vào dev`. Phần còn lại ghi: chờ số vòng mông; ô Thông số chỉ có sau khi gộp với `dev`; cập nhật bot trước, app sau; gộp với `dev` đang xung đột ở `local/server.mjs` và `docs/kiem-thu/testcase.md`.
- [ ] **Step 2: Chạy đủ bộ kiểm.**

Run: `npm test`, pytest như Task 4, `node test/ui/run.mjs BZ-,VT-`, `cmp index.html ref/kamyhome-index.txt`
Expected: đạt hết, `cmp` không in gì

- [ ] **Step 3: Hỏi AI thật.** App cổng 8092 với dữ liệu bịa, AI thật, phần gửi Zalo là giả. Script đặt ở scratchpad, không in khóa. Mười câu: số màu, số size, giá, chiều dài, vòng bụng, vòng mông (chưa có số), eo 68 mặc size gì, mã không tên hỏi vòng bụng, hàng lỗi hai lượt, mặc cả hai lượt.
Expected: số đúng dữ liệu; câu thiếu thông tin có "báo lại sớm nhất" và nhân viên nhận tin; không câu nào tự giảm giá, tự chọn size
- [ ] **Step 4: Commit** `docs: bot trả lời câu khách hay hỏi (CR-092)`
