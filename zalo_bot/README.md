# Bot Zalo chăm sóc khách hàng

> Từ CR-120 bot chạy ngay trong app kamy_home (`local/botzalo.mjs`, cách bật ở `docs/van-hanh/runbook.md` mục 6d). Thư mục này giữ để dự phòng. Trước khi chạy `bot.py`, bấm **Ngắt Zalo** trong app: đang nối với app thì bot này không nhận được tin.

Mã nguồn nằm trong repo kamy_home, thư mục `zalo_bot/`, nhưng bot chạy riêng, không chạy cùng app. Không đưa lên git: `.env`, `shop.md`, `cauhinh.json`, `bot.db`, `data/`, `khach_hang.csv`.

Bot tạo bằng Zalo Bot Creator (không phải Zalo OA), dùng Gemini để trả lời khách theo nội dung nhập trong app kamy_home (Cài đặt, mục Bot Zalo). App chưa có nội dung thì bot dùng `shop.md`.

## Cài đặt trên Windows (PowerShell)

Cần Python 3.10 trở lên. Mở PowerShell trong thư mục này:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
Copy-Item shop.example.md shop.md
notepad .env
notepad shop.md
```

Các dòng trong `.env`:

| Biến | Nội dung |
|---|---|
| `ZALO_BOT_TOKEN` | Token do Zalo Bot Creator cấp |
| `GEMINI_API_KEY` | Key tạo trong Google AI Studio |
| `GEMINI_MODEL` | Để nguyên nếu không cần đổi model |
| `STAFF_CHAT_ID` | chat_id của nhân viên, xem cách lấy bên dưới |
| `KAMY_URL`, `KAMY_BOT_TOKEN` | Tra hàng trên kamy_home, xem mục "Nối kamy_home" |

Không gửi `.env` cho ai và không đưa lên git.

## Chạy

```powershell
.\.venv\Scripts\python.exe bot.py
```

Nhấn Ctrl+C để dừng.

**Lấy `STAFF_CHAT_ID`:** chạy bot, dùng Zalo của nhân viên nhắn cho bot một tin. Màn hình hiện `chat_id=...`. Chép giá trị đó vào `.env` rồi chạy lại bot.

**Sửa thông tin shop:** Admin, Chủ shop sửa trong app: Cài đặt, mục Bot Zalo. Bot tự nhận trong khoảng một phút, không cần khởi động lại. Từ lúc lưu lần đầu trên app, bot không đọc `shop.md` nữa.

App chưa có cấu hình, hoặc chưa nối kamy_home, thì sửa `shop.md` rồi lưu. Chỗ còn `[..]` được bot coi là chưa có thông tin.

**Xuất danh sách khách** ra `khach_hang.csv`:

```powershell
.\.venv\Scripts\python.exe bot.py export
```

Nếu Excel dồn hết vào một cột, dùng Data > From Text/CSV và chọn dấu phân cách là dấu phẩy.

## Nối kamy_home

Có đủ hai biến dưới đây trong `.env` thì mỗi lần khách hỏi mã, giá, màu, size, chiều dài, số đo, bot tra trên kamy_home rồi mới trả lời. Thiếu một trong hai thì bot chỉ dùng `shop.md`, không nhận cấu hình từ app.

- `KAMY_URL`: địa chỉ app, bắt đầu bằng `https://`, ví dụ `https://kamy-home-dev.manabihub.me`.
- `KAMY_BOT_TOKEN`: giống hệt khóa khai trên Hostinger. Tạo và đổi khóa: `docs/van-hanh/runbook.md` mục 6d của repo.

Cập nhật cả bot lẫn app thì cập nhật bot trước, app sau.

Sửa `.env` xong phải chạy lại bot. Lúc khởi động, màn hình ghi `Tra hàng trên kamy_home: đã bật`.

Bản cấu hình gần nhất được giữ trong `cauhinh.json` để bot vẫn chạy khi app chết, kể cả sau khi khởi động lại. Mỗi phút bot báo về app: đang chạy, AI đang dùng, mã lỗi gần nhất, số tin hôm nay. Không gửi nội dung chat.

Về hàng hóa, bot chỉ đọc được giá lẻ, màu, size còn hay hết ở cửa hàng chính. Giá sỉ, mã chưa có giá, mã không tìm thấy: bot báo nhân viên.

| Màn hình ghi | Nghĩa |
|---|---|
| `kamy_home: HTTP 401` | Khóa trong `.env` khác khóa trên Hostinger |
| `kamy_home: HTTP 404` | Hostinger chưa khai khóa, khóa ngắn hơn 32 ký tự, hoặc sai `KAMY_URL` |
| `Tải cấu hình: ...` | Chưa tải được cấu hình, bot dùng bản gần nhất; mã lỗi hiểu như các dòng `kamy_home` |
| `kamy_home: ConnectTimeout`, `ReadTimeout`, `ConnectionError`, `HTTP 5xx` | App đang chết hoặc mất mạng; bot đã thử lại một lần |

## AI dự phòng Cloudflare

Gemini hết lượt hoặc hỏng thì bot chuyển ngay sang Cloudflare Workers AI, nghỉ Gemini 60 giây rồi thử lại (hỏng tiếp thì nghỉ gấp đôi, tối đa 1 giờ). Cả hai đều không được thì bot xin số điện thoại khách.

Cách bật: vào dash.cloudflare.com, mục Workers AI > Use REST API > Create a Workers AI API Token. Chép khóa vào `CF_AI_TOKEN` và Account ID vào `CF_ACCOUNT_ID` trong `.env`, rồi chạy lại bot. Gói miễn phí có 10.000 neuron mỗi ngày, tính lại lúc 7 giờ sáng giờ Việt Nam.

Khi dùng dự phòng, nội dung chat của khách được gửi tới Cloudflare.

## Lệnh cho nhân viên

Chỉ có tác dụng khi gửi từ tài khoản `STAFF_CHAT_ID`:

- `/tl <chat_id> <nội dung>`: trả lời khách. Sau đó bot ngừng tự trả lời khách này 2 giờ, hoặc số phút đã đặt trong app.
- `/bat <chat_id>`: bật lại bot cho khách ngay.

## Trong nhóm

Bot trả lời tin nhắn chữ trong mọi nhóm mà nó được thêm vào, bỏ qua ảnh, sticker và ghi âm. Bot không xin số điện thoại trước cả nhóm mà mời khách nhắn riêng. Dùng `/tl` với chat_id của nhóm thì bot ngừng tự trả lời cả nhóm 2 giờ. Tính năng nhóm của Zalo đang là Beta.

## Kiểm thử

```powershell
.\.venv\Scripts\python.exe -m pytest
```

Test dùng Zalo và Gemini giả lập, không cần `.env`. `test_tich_hop.py` bật app Kamyhome thật để nối với bot, cần Node và cả repo; thiếu thì tự bỏ qua. Kịch bản, kể cả phần thử tay trên Zalo thật: `docs/kiem-thu/tich-hop-bot-zalo.md`.

## Chạy nền trên VPS Linux bằng systemd

Ví dụ dưới đây dùng Ubuntu/Debian và thư mục `/opt/zalo_bot`. Trước tiên tạo user và thư mục:

```bash
sudo apt install python3-venv
sudo useradd --system --home /opt/zalo_bot zalobot
sudo mkdir -p /opt/zalo_bot
```

Chép `bot.py`, `ai.py`, `kamy.py`, `cauhinh.py`, `shop.md`, `requirements.txt`, `.env.example` vào `/opt/zalo_bot`. Muốn giữ lịch sử và danh sách khách cũ thì dừng bot trên Windows rồi chép cả `bot.db`. Sau đó:

```bash
cd /opt/zalo_bot
sudo python3 -m venv .venv
sudo .venv/bin/pip install -r requirements.txt
sudo cp .env.example .env
sudo nano .env
sudo chown -R zalobot:zalobot /opt/zalo_bot
sudo chmod 600 .env
```

Tạo file `/etc/systemd/system/zalo-bot.service`:

```ini
[Unit]
Description=Bot Zalo cham soc khach hang
After=network-online.target
Wants=network-online.target

[Service]
User=zalobot
WorkingDirectory=/opt/zalo_bot
ExecStart=/opt/zalo_bot/.venv/bin/python bot.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Bật bot:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now zalo-bot
sudo journalctl -u zalo-bot -f
```

Sau khi sửa `.env` hoặc `bot.py`: `sudo systemctl restart zalo-bot`.

Xuất danh sách khách: `cd /opt/zalo_bot && sudo -u zalobot .venv/bin/python bot.py export`

## Lưu ý

- Chỉ chạy bot ở một nơi. Chạy cùng lúc trên Windows và VPS sẽ khiến hai bên tranh tin của nhau.
- `getUpdates` không hoạt động khi bot đang đặt webhook.
- Zalo khuyên chỉ dùng `getUpdates` khi thử nghiệm; chạy chính thức nên dùng webhook để tránh sót tin.
- Mỗi tin bot gửi đi, kể cả tin báo nhân viên, đều tính vào hạn mức tin nhắn hàng tháng của Zalo.
