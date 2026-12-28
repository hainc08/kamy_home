# AI dự phòng Cloudflare: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gemini hết lượt hoặc hỏng thì bot trả lời bằng Cloudflare Workers AI, và tự quay về Gemini khi dùng lại được.

**Architecture:** Tách phần gọi AI khỏi `bot.py` sang `ai.py` với một hàm `goi_ai`. Hàm chọn nhà cung cấp theo thời điểm "nghỉ tới" giữ trong bộ nhớ. Cả hai đều dùng định dạng chat completions của OpenAI nên vòng lặp tool trong `soan_tra_loi` giữ nguyên.

**Tech Stack:** Python 3.10+, requests, python-dotenv, pytest.

**Spec:** `docs/superpowers/specs/2026-12-28-kamy-va-cloudflare-design.md`

## Global Constraints

- Không thêm thư viện. Test không gọi API thật.
- Không ghi khóa, URL hay nguyên văn exception ra log. URL Cloudflare chứa Account ID.
- URL: `https://api.cloudflare.com/client/v4/accounts/{CF_ACCOUNT_ID}/ai/v1/chat/completions`, header `Authorization: Bearer {CF_AI_TOKEN}`.
- Model mặc định `@cf/google/gemma-4-26b-a4b-it`, đổi bằng `CF_MODEL`.
- Chưa khai đủ `CF_ACCOUNT_ID` và `CF_AI_TOKEN`: hành vi y như hiện tại, 34 test cũ vẫn đạt.
- Thư mục chưa có git. Không tự `git init`; điểm dừng của mỗi task là pytest đạt hết.

## Review Focus

- Đang giữa chừng gọi tool bằng Gemini thì hết lượt: Cloudflare làm tiếp, tool đã chạy không chạy lại. (Task 1)
- Cloudflare trả `arguments` là object, hoặc thiếu `id` của tool call: vẫn chạy được tool. (Task 1)
- Cả hai cùng hết lượt: xin số điện thoại như hiện nay, bot không dừng. (Task 1)
- Câu trả lời lẫn phần suy nghĩ của model: `<think>...</think>`, hoặc `thought\n<channel|>` ở đầu câu (gặp thật ngày 28/12 với gemma-4, sau khi gọi tool): khách không thấy phần đó. (Task 1)
- Chỉ điền một trong hai biến Cloudflare: báo rõ lúc khởi động, bot vẫn chạy bằng Gemini. (Task 2)

---

### Task 1: `ai.py` với chuyển đổi tự động

**Files:**
- Create: `ai.py`
- Modify: `bot.py` (bỏ `goi_gemini`, `GEMINI_URL`, `MODEL_MAC_DINH`, `SO_LAN_THU_LAI`, `LoiGemini`; `soan_tra_loi` và `xu_ly` dùng `ai`)
- Test: `test_bot.py`

**Interfaces:**
- Produces:
  - `class LoiAI(Exception)`
  - `goi_ai(messages: list[dict], tools: list[dict], dang_dung: str | None = None) -> tuple[dict, str]`: trả message của assistant và tên nhà cung cấp, `"gemini"` hoặc `"cloudflare"`. Hỏng hết thì `raise LoiAI`.
  - `co_cloudflare() -> bool`
  - `nghi_toi: dict[str, float]`: mốc epoch mà trước đó không gọi nhà cung cấp này.
- `ai.GEMINI_URL` giữ giá trị cũ. `bot.py` có `import ai`; test đổi `bot.GEMINI_URL` thành `ai.GEMINI_URL`.

**Luật:**

| Tình huống | Xử lý |
|---|---|
| Gemini 429, có Cloudflare | Chuyển ngay. Gemini nghỉ 60 giây; mỗi lần 429 liên tiếp gấp đôi, tối đa 3600 giây; thành công thì về 60 |
| Gemini 5xx hoặc lỗi mạng | Thử lại 3 lần (chờ 1, 2, 4 giây), rồi chuyển |
| Gemini 4xx khác | Không thử lại, chuyển, `log.error` mã HTTP |
| Không có Cloudflare | Như hiện tại: 429, 5xx, lỗi mạng thử lại 3 lần rồi `LoiAI`. Không đặt giờ nghỉ |
| Cloudflare 429, mã lỗi 3036 hoặc nội dung có `daily free allocation` | Nghỉ tới 0h UTC kế tiếp, không thử lại |
| Cloudflare 429 khác, 5xx, lỗi mạng | Thử lại 3 lần |
| `dang_dung == "cloudflare"` | Chỉ gọi Cloudflare: Gemini từ chối tool call không có thought signature của nó |

Body gửi Cloudflare: `model`, `messages`, `tools`, `max_completion_tokens: 2000`, `chat_template_kwargs: {"enable_thinking": false}`. Trước khi gửi, tạo bản sao message và bỏ khóa `extra_content` trong từng tool call; danh sách gốc không đổi. Message nhận về từ Cloudflare: bỏ `<think>...</think>` và mọi thứ từ đầu `content` tới hết `<channel|>` cuối cùng, đổi `arguments` dạng object thành chuỗi JSON, `id` trống thì đặt `c0`, `c1`…

- [x] **Step 1: Mở rộng `MayChuGia` và viết test**

`MayChuGia.post` thêm nhánh: URL bắt đầu bằng `https://api.cloudflare.com/` thì ghi vào `self.goi_cf` và lấy từ hàng đợi `self.cf` theo cùng quy ước với `self.gemini`; phần tử là `Resp` thì trả nguyên. Fixture `gia` xóa `CF_*` khỏi môi trường và đặt lại `ai.nghi_toi`. Thêm fixture `cf` đặt `CF_ACCOUNT_ID="a"*32`, `CF_AI_TOKEN="CF-GIA-789"`.

```python
def test_gemini_429_chuyen_ngay_sang_cloudflare(gia, db, cf):
    gia.gemini, gia.cf = [429], [noi("<think>x</think>Dạ em đây ạ.")]
    bot.xu_ly(db, tin("Alo"))
    assert gia.gui_toi(KHACH) == ["Dạ em đây ạ."]
    assert len(gia.goi_gemini) == 1 and gia.goi_cf[0]["model"] == "@cf/google/gemma-4-26b-a4b-it"

def test_gemini_nghi_60_giay_roi_quay_lai(gia, db, cf, monkeypatch):
    gia.gemini, gia.cf = [429, noi("gemini")], [noi("cf 1"), noi("cf 2")]
    nay = bot.time.time()
    monkeypatch.setattr(bot.time, "time", lambda: nay)
    bot.xu_ly(db, tin("1")); bot.xu_ly(db, tin("2"))
    monkeypatch.setattr(bot.time, "time", lambda: nay + 61)
    bot.xu_ly(db, tin("3"))
    assert gia.gui_toi(KHACH) == ["cf 1", "cf 2", "gemini"] and len(gia.goi_gemini) == 2

def test_het_luot_giua_chung_khong_chay_lai_tool(gia, db, cf):
    gia.gemini = [goi_tool("chuyen_nhan_vien", ly_do="Khiếu nại"), 429]
    gia.cf = [noi("Dạ em đã báo nhân viên ạ.")]
    bot.xu_ly(db, tin("Hàng lỗi"))
    assert len(gia.gui_toi(STAFF)) == 1
    assert "extra_content" not in json.dumps(gia.goi_cf[0]) and gia.goi_cf[0]["messages"][-1]["role"] == "tool"

def test_cloudflare_tool_call_dang_object_va_thieu_id(gia, db, cf):
    gia.gemini = [429]
    goi = {"role": "assistant", "content": None, "tool_calls": [
        {"type": "function", "function": {"name": "luu_khach", "arguments": {"ten": "Lan", "sdt": "0912345678", "nhu_cau": "vải"}}}]}
    gia.cf = [goi, noi("Dạ em đã lưu ạ.")]
    bot.xu_ly(db, tin("0912345678"))
    assert db.execute("SELECT sdt FROM khach").fetchall() == [("0912345678",)]
    assert gia.goi_cf[1]["messages"][-1]["tool_call_id"] == "c0" and len(gia.goi_gemini) == 1

def test_ca_hai_het_luot_thi_xin_sdt(gia, db, cf):
    gia.gemini = [429]
    gia.cf = [Resp({"errors": [{"code": 3036}]}, 429)]
    bot.xu_ly(db, tin("Alo"))
    assert gia.gui_toi(KHACH) == [bot.TRA_LOI_KHI_LOI] and len(gia.goi_cf) == 1
    assert ai.nghi_toi["cloudflare"] % 86400 == 0
```

```python
def test_cloudflare_lo_phan_suy_nghi(gia, db, cf):
    gia.gemini, gia.cf = [429], [noi("thought\n<channel|>Dạ em chưa thấy mã này ạ.")]
    bot.xu_ly(db, tin("Mã 7737?"))
    assert gia.gui_toi(KHACH) == ["Dạ em chưa thấy mã này ạ."]
```

- [x] **Step 2:** Run `.\.venv\Scripts\python.exe -m pytest -q`. Expected: FAIL, `No module named 'ai'`.
- [x] **Step 3:** Viết `ai.py` theo bảng luật. `soan_tra_loi` giữ tên nhà cung cấp trong một biến qua các vòng và truyền lại vào `dang_dung`. Log mỗi lần chuyển: `AI: chuyển sang cloudflare`.
- [x] **Step 4:** Run pytest. Expected: 49 passed.

### Task 2: Cấu hình, hướng dẫn, chạy thật

**Files:**
- Modify: `bot.py` (`chay`), `.env.example`, `README.md`
- Test: `test_bot.py`

**Interfaces:**
- Consumes: `ai.co_cloudflare()`.

- [x] **Step 1: Viết test**

```python
def test_khai_thieu_cloudflare_thi_canh_bao(gia, monkeypatch, caplog):
    monkeypatch.setenv("CF_ACCOUNT_ID", "a" * 32)
    assert ai.co_cloudflare() is False
    bot.kiem_cau_hinh()
    assert "CF_AI_TOKEN" in caplog.text and "a" * 32 not in caplog.text
```

- [x] **Step 2:** Run pytest. Expected: FAIL, không có `kiem_cau_hinh`.
- [x] **Step 3:** Tách phần kiểm biến môi trường đầu `chay()` thành `kiem_cau_hinh() -> None`, thêm `log.warning("Cloudflare chưa bật: thiếu %s", ...)`. `.env.example` thêm `CF_ACCOUNT_ID=`, `CF_AI_TOKEN=`, `CF_MODEL=@cf/google/gemma-4-26b-a4b-it`. README thêm mục "AI dự phòng": dash.cloudflare.com → Workers AI → Use REST API → Create a Workers AI API Token, chép khóa và Account ID; miễn phí 10.000 neuron mỗi ngày, tính lại lúc 7 giờ sáng giờ Việt Nam.
- [x] **Step 4:** Run pytest. Expected: 49 passed.
- [x] **Step 5: Chủ dự án điền `CF_ACCOUNT_ID`, `CF_AI_TOKEN` vào `.env`.** Đã kiểm 28/12: khóa chạy được, 7 câu thử đúng số tiền và gọi đúng tool, khoảng 110 neuron mỗi câu.
- [x] **Step 6:** (Kết quả 28/12: chưa đạt trọn. Sau khi gọi tool, gemma hay trả câu hỏng, đã thêm bộ lọc `_cau_hong`; câu 60 mét có lần chuyển nhân viên thay vì báo giá. GLM không lưu số điện thoại nên không đổi.) Chạy Cloudflare thật, chặn gửi Zalo, đặt `ai.nghi_toi["gemini"]` về tương lai để ép dùng Cloudflare. Hỏi 7 câu: giá 7732 (185.000đ), 7 cái 7732 đen + 3 cái 8517 kem (1.745.000đ), 60 mét vải gió dày (5.550.000đ), mã 7737 (phải báo nhân viên), xin bớt còn 100k (phải báo nhân viên), cho số điện thoại (phải lưu), "em là người hay máy". Nếu `bang gia` trong `shop.md` đã đổi thì lấy số theo file. Expected: đúng cả 7, tiếng Việt tự nhiên. Sai số tiền hoặc không gọi tool: dừng, báo chủ dự án, thử `CF_MODEL=@cf/zai-org/glm-4.7-flash`.
- [x] **Step 7:** Khởi động lại bot, kiểm log có `getMe thành công`.
