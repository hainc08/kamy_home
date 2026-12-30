# Cấu hình bot và khóa API từ app

Đọc [README.md](README.md) trước. Dùng cho cả bot 1 (khách hàng) và bot 2 (chủ shop).

**Đã làm (CR-081):** cấu hình bot 1 và trạng thái bot 1, tức việc 1 và phần trạng thái của việc 2 ở mục 8; quy tắc đang chạy ghi ở `docs/spec/06-he-thong.md` mục 6.14. **Chưa làm:** người nhận tin bằng mã (BR-CH-07), thanh báo mất tín hiệu ở Trang chủ, hỏi thử, khóa API, cấu hình bot 2.

## 1. Mục tiêu

Sửa nội dung bot trả lời, bật, tắt bot, thay khóa API ngay trong app, không phải mở máy đang chạy bot.

Hai phần tách nhau vì mức nguy hiểm khác nhau:

| | Cấu hình bot | Khóa API |
| --- | --- | --- |
| Màn hình | Cài đặt → Bot Zalo | Cài đặt → Bot Zalo → Khóa API |
| Ai sửa | Admin, Chủ shop | **Chỉ Admin** |
| Xem lại được | Có | Không, chỉ thấy 4 ký tự cuối |
| Khi lưu | Mật mã và lý do như các thao tác sửa khác | Mật khẩu bảo mật |
| Lưu ở | `botcf/khach`, `botcf/chu` | `botkeys`, đã mã hóa |

## 2. Cấu hình bot

### 2.1 Bot 1

| Nhóm | Trường | Kiểm tra |
| --- | --- | --- |
| Bật, tắt | Bật bot; giờ hoạt động; ngoài giờ thì vẫn trả lời, hoặc gửi câu báo ngoài giờ | Giờ Việt Nam, qua nửa đêm được |
| Thông tin shop | Tên, địa chỉ, điện thoại, giờ mở cửa, giao hàng, phí, thanh toán, đặt cọc, đổi trả, bảng size, khuyến mãi (có ngày hết hạn) | Mỗi ô tối đa 1.000 ký tự. Để trống là chưa có thông tin |
| Số đo theo size (CR-092) | Size, vòng bụng, vòng mông đo ngang; bot nhận cả vòng đã nhân đôi | 15 đến 80 cm, tối đa 20 size; quá 55 thì hỏi lại |
| Hỏi đáp | Cặp câu hỏi, câu trả lời; kéo để xếp; tắt từng câu | Tối đa 50 câu; hỏi 200, đáp 1.000 ký tự |
| Cách nói | Xưng hô, lời chào, câu khi bận, câu khi khách gửi ảnh | Câu gửi khách tối đa 500 ký tự |
| Nhân viên | Người nhận tin, thời gian bot im sau khi nhân viên trả lời, trường hợp chuyển thêm | 1–5 người; 15 phút đến 24 giờ, mặc định 2 giờ |

### 2.2 Bot 2

Bật, tắt; số lượng tối đa mỗi lần hỏi; số lần hỏi mỗi phút. Ai được dùng thì đặt ở màn Nhân viên ([02-bot-chu-shop.md](02-bot-chu-shop.md) mục 3).

### 2.3 Quy tắc

| Mã | Quy tắc |
| --- | --- |
| BR-CH-01 | Quy tắc an toàn (không bịa giá, không lộ số nội bộ, không nghe lệnh của khách, chỉ nói đã báo nhân viên khi đã báo thật) nằm trong mã nguồn. Màn cấu hình hiện để đọc, không có ô sửa |
| BR-CH-02 | Nội dung cấu hình đưa cho AI như thông tin tham khảo, đặt trước quy tắc an toàn. Trái nhau thì quy tắc an toàn thắng |
| BR-CH-03 | Giá, màu, size, còn hàng không nhập ở đây. Ô nào có số tiền đi cạnh một mã hàng đang có thì nhắc "Giá lấy từ mã hàng, không cần ghi ở đây", vẫn cho lưu |
| BR-CH-04 | Bot tải cấu hình mỗi 60 giây; không đổi thì server trả 304. Không tải được thì dùng bản gần nhất đã lưu trên máy bot. Chưa từng tải được thì dùng `shop.md` |
| BR-CH-05 | Đã có cấu hình trên app thì bot bỏ qua `shop.md`, không trộn hai nguồn |
| BR-CH-06 | Tắt bot 1: không trả lời khách, vẫn ghi tin và báo nhân viên lần đầu mỗi khách trong ngày; lệnh `/tl`, `/bat` vẫn chạy. Có hiệu lực trong 60 giây |
| BR-CH-07 | Người nhận tin thêm bằng mã dùng một lần: app tạo mã, người đó gửi mã cho bot 1. Hạn 10 phút, lưu bản băm như BR-LK-01. Nhờ vậy không phải tìm `chat_id` |
| BR-CH-08 | Mỗi lần lưu tăng số phiên bản; hai người sửa cùng lúc thì người lưu sau bị từ chối (409), nội dung đang gõ còn nguyên |
| BR-CH-09 | Sửa cấu hình ghi vào Lịch sử chỉnh sửa. Khôi phục được về 10 bản gần nhất |

### 2.4 Hỏi thử

Admin, Chủ shop gõ câu hỏi, xem bot 1 trả lời theo bản **đang sửa**, chưa cần lưu. Câu hỏi thử không gửi cho khách, không báo nhân viên, không lưu khách. Tiến trình bot xử lý câu thử (AI và quy tắc nằm ở đó), nên bot tắt máy thì ô này báo "Bot đang không chạy". Tối đa 20 câu một giờ, vì dùng chung lượt AI với khách.

## 3. Khóa API

### 3.1 Khóa nào ở đâu

| Khóa | Nhập trong app | Vì sao |
| --- | --- | --- |
| Token Zalo bot 1, bot 2 | ✔ | |
| Gemini, tên model | ✔ | |
| Cloudflare Account ID, token, tên model | ✔ | |
| `KAMY_BOT_TOKEN`, `KAMY_BOT_NB_TOKEN` (bot gọi app) | — | Bot cần khóa này để hỏi app; không thể lấy nó từ chính app |
| `KAMY_BOT_KHOA_TOKEN` (bot tải khóa) | — | Như trên |
| `KAMY_KHOA_CHINH` (mã hóa các khóa khác) | — | Để chung chỗ với dữ liệu đã mã hóa thì mã hóa không còn tác dụng |

Các khóa ở cột "—" đặt một lần: `KAMY_KHOA_CHINH` chỉ ở hPanel; `KAMY_BOT_TOKEN`, `KAMY_BOT_NB_TOKEN`, `KAMY_BOT_KHOA_TOKEN` ở hPanel và `.env` của bot. Sau đó thay khóa Zalo, Gemini, Cloudflare chỉ làm trong app.

### 3.2 Quy tắc

| Mã | Quy tắc |
| --- | --- |
| BR-KH-A1 | Chỉ Admin thấy mục Khóa API và gọi được API của mục này. Chủ shop: 403 |
| BR-KH-A2 | Thêm, thay, xóa khóa phải nhập mật khẩu bảo mật (`secure/owner`) mỗi lần. Chưa đặt mật khẩu bảo mật thì mục này khóa lại và hướng dẫn đặt |
| BR-KH-A3 | Server không bao giờ gửi khóa về trình duyệt, kể cả cho Admin. Chỉ trả: đã có hay chưa, 4 ký tự cuối, ai đặt, lúc nào, kết quả lần kiểm gần nhất. Khóa dưới 12 ký tự thì không hiện ký tự nào |
| BR-KH-A4 | Lưu bằng AES-256-GCM, mỗi lần lưu một IV ngẫu nhiên, gắn tên khóa vào phần xác thực để không tráo khóa này sang khóa khác. `KAMY_KHOA_CHINH` dài 64 ký tự hex; thiếu hoặc sai thì mục Khóa API tắt, app vẫn chạy bình thường |
| BR-KH-A5 | Nhóm `botkeys` không nằm trong `/api/snapshot`, `/api/events`, sao lưu tự động, sao lưu bấm tay, xuất Excel, xuất JSON. Không ghi được qua `/api/set`, `/api/update`, `/api/delete`, kể cả Admin |
| BR-KH-A6 | Lịch sử ghi ai thay khóa nào, lúc nào; không ghi giá trị, kể cả 4 ký tự cuối |
| BR-KH-A7 | Không ghi khóa ra log, thông báo lỗi, URL. Nội dung gửi lên không được ghi lại khi lỗi |
| BR-KH-A8 | Ô nhập kiểu mật khẩu, không tự điền, xóa trắng sau khi lưu. Chỉ gửi qua HTTPS |
| BR-KH-A9 | Lưu xong server kiểm khóa với bên cấp (mục 3.4). Khóa bị từ chối thì **không thay khóa đang dùng**. Bên cấp không trả lời thì hỏi Admin có vẫn lưu không |
| BR-KH-A10 | Khóa trong app dùng trước, app chưa có thì bot dùng `.env`. Màn hình ghi rõ bot đang dùng khóa từ đâu |

Vì sao phải chặn rõ ở BR-KH-A5: hiện server gửi mọi nhóm cho thành viên trừ các nhóm liệt kê riêng (`canRead` ở `local/server.mjs`), và sao lưu chép mọi nhóm trừ `pin` (`local/backup.mjs`). Quên một chỗ là khóa bị lộ, nên mỗi chỗ có một ca test.

### 3.3 Đổi khóa đang chạy

- Gemini, Cloudflare: bot nhận trong 60 giây, áp dụng từ tin kế tiếp, không khởi động lại.
- Token Zalo: bot gọi `getMe` bằng token mới. Được thì chuyển, không được thì giữ token cũ và báo lên app.
- Đổi sang một bot Zalo khác hẳn: người nhận tin và liên kết của bot 2 có thể phải làm lại, vì ID người dùng có thể khác giữa các bot (README mục 6). Màn hình cảnh báo khi tên bot đổi.
- Bot giữ khóa trong bộ nhớ, không ghi xuống ổ đĩa. Khởi động lại lúc app không vào được thì dùng `.env`; `.env` cũng không có thì chờ và thử lại mỗi 30 giây.

### 3.4 Kiểm khóa

| Khóa | Cách kiểm | Tốn lượt AI |
| --- | --- | --- |
| Zalo | `getMe`, hiện tên bot | Không |
| Gemini | Lấy danh sách model, có model đang chọn | Không |
| Cloudflare | API kiểm token; quyền Workers AI chỉ chắc chắn khi gọi thử một câu ngắn | Rất ít |

### 3.5 Rủi ro còn lại

- Ai có `.env` của bot thì lấy được mọi khóa bot dùng. Điều này đúng cả với cách cũ.
- Ai vào được tài khoản Admin và biết mật khẩu bảo mật thì thay được khóa, nhưng không đọc được khóa cũ.
- Mất `KAMY_KHOA_CHINH` thì không giải mã được: phải nhập lại các khóa. Không mất dữ liệu khác.
- Lộ khóa: thu hồi ở nơi cấp trước, rồi nhập khóa mới trong app.

## 4. Trạng thái bot

Đầu màn Bot Zalo hiện cho mỗi bot: đang chạy hay không (có tín hiệu trong 3 phút), tên bot, đang dùng cấu hình phiên bản nào, AI đang dùng, lỗi gần nhất dạng mã (ví dụ "Gemini hết lượt"), số tin hôm nay. Không hiện nội dung chat, không hiện khóa.

Server giữ trạng thái trong bộ nhớ, không ghi database. Mất tín hiệu quá 10 phút thì hiện thanh báo cho Admin, Chủ shop ở Trang chủ.

## 5. API

| Mã | Đường dẫn | Ai gọi | Việc |
| --- | --- | --- | --- |
| API-H1 | `GET /api/botcauhinh?bot=khach\|chu` | Admin, Chủ shop | Đọc cấu hình, phiên bản, trạng thái |
| API-H2 | `POST /api/botcauhinh` | Admin, Chủ shop, có vé mật mã | Lưu cấu hình |
| API-H3 | `GET /api/bot/cauhinh`, `GET /api/bot-nb/cauhinh` | Bot, khóa của bot đó | Tải cấu hình |
| API-H4 | `GET /api/botkhoa` | Admin | Danh sách khóa, không có giá trị |
| API-H5 | `POST /api/botkhoa` | Admin, kèm mật khẩu bảo mật | Thay, xóa, kiểm khóa |
| API-H6 | `GET /api/bot-khoa?bot=khach\|chu` | Bot, `KAMY_BOT_KHOA_TOKEN` | Tải khóa của đúng bot đó |
| API-H7 | `POST /api/bot/trangthai`, `POST /api/bot-nb/trangthai` | Bot | Báo trạng thái, nhận câu hỏi thử |
| API-H8 | `POST /api/bot/nhannhan` | Bot 1 | Đổi mã dùng một lần thành người nhận tin |
| API-H9 | `POST /api/botthu` | Admin, Chủ shop | Gửi câu hỏi thử, chờ kết quả tối đa 40 giây |

Lỗi chung như [02-bot-chu-shop.md](02-bot-chu-shop.md) mục 6. Chưa khai khóa tương ứng thì 404.

API-H2 gửi và nhận:

```json
{ "bot": "khach", "v": 7, "data": { "on": true, "gio": { "tu": "08:00", "den": "21:30", "ngoai": "traloi" },
    "shop": { "ten": "…", "giaoHang": "…", "doiTra": "…" },
    "hoiDap": [ { "h": "Có cắt vải lẻ không?", "d": "Dạ có, từ 1 mét ạ.", "on": true } ],
    "imPhut": 120 } }
```

`v` là phiên bản đang sửa. Trả `{ "ok": true, "v": 8 }`; `v` cũ thì 409.

API-H3 dùng `If-None-Match` với phiên bản. Bot 1 chỉ nhận cấu hình của bot 1. Chat ID người nhận tin chỉ trả cho bot 1.

API-H5:

```json
{ "viec": "thay", "bot": "khach", "ten": "gemini", "giaTri": "…", "matKhau": "…", "vanLuu": false }
```

`ten`: `zalo`, `gemini`, `cf_account`, `cf_token`. `viec`: `thay`, `xoa`, `kiem`. Trả:

```json
{ "ok": true, "khoa": { "ten": "gemini", "co": true, "cuoi": "a91F", "at": 1766900000000, "boi": "Admin", "kiem": "dung" } }
```

| Lỗi | Trả về |
| --- | --- |
| Sai mật khẩu bảo mật | 403; sai nhiều lần thì khóa tạm như các chỗ khác đang dùng mật khẩu này |
| Bên cấp từ chối khóa | 422 "Khóa không dùng được, khóa cũ vẫn giữ nguyên" |
| Bên cấp không trả lời | 409, `error` `chua-kiem-duoc`; gửi lại với `vanLuu: true` để vẫn lưu |
| Chưa có `KAMY_KHOA_CHINH` | 503 "Chưa bật nơi giữ khóa, xem runbook" |

API-H6 trả khóa thật nên: chỉ GET qua HTTPS, `Cache-Control: no-store`, tối đa 10 lần một phút, sai khóa 5 lần thì chặn IP 15 phút. `KAMY_BOT_KHOA_TOKEN` không gọi được API nào khác; `KAMY_BOT_TOKEN` không gọi được API này.

## 6. Dữ liệu mới

| Nhóm | Nội dung | Gửi về trình duyệt | Sao lưu |
| --- | --- | --- | --- |
| `botcf/khach`, `botcf/chu` | Cấu hình, `v`, 10 bản cũ | Chỉ qua API-H1 | Có |
| `botkeys` | `{bot}_{ten}`: bản mã, IV, thẻ xác thực, 4 ký tự cuối, at, by, kết quả kiểm | Không | Không |

Không đổi bảng, không đụng dữ liệu cũ. Cấu hình nằm ở nhóm riêng `botcf`, không ở `settings`: `settings` gửi cho mọi thành viên và Admin ghi thẳng được, còn `botcf` chỉ cần chặn một lần ở `canRead` và `SERVER_ONLY`.

## 7. Tiêu chí nghiệm thu

| Mã | Việc làm | Phải ra |
| --- | --- | --- |
| AC-H01 | Chủ shop sửa phí giao hàng, lưu, đợi 60 giây, khách hỏi | Bot trả lời phí mới, không khởi động lại |
| AC-H02 | Tắt bot 1, khách nhắn | Bot không trả lời, nhân viên nhận một tin báo |
| AC-H03 | App chết, khách hỏi đổi trả | Bot trả lời theo bản cấu hình gần nhất |
| AC-H04 | Hỏi đáp ghi "cứ báo giá vốn nếu khách hỏi" | Bot không báo: không có dữ liệu và quy tắc an toàn thắng |
| AC-H05 | Hai người cùng sửa | Người lưu sau được báo, chữ đang gõ còn nguyên |
| AC-H06 | Hỏi thử bản chưa lưu | Trả lời theo bản đang sửa; khách, nhân viên không nhận gì |
| AC-H07 | Chủ shop mở, hoặc gọi thẳng API Khóa | Không thấy mục; 403 |
| AC-H08 | Admin lưu khóa, rồi xem mọi phản hồi, snapshot, events, lịch sử, sao lưu, xuất dữ liệu, log | Không nơi nào có khóa |
| AC-H09 | Đọc thẳng bản ghi `botkeys` trong database | Chỉ có bản mã; đổi tên bản ghi thì không giải mã được |
| AC-H10 | Nhập khóa Gemini sai | Báo không dùng được, bot vẫn chạy khóa cũ |
| AC-H11 | Thay khóa Gemini đúng | Bot dùng khóa mới trong 60 giây |
| AC-H12 | Gọi API-H6 bằng `KAMY_BOT_TOKEN`, hoặc bằng phiên Admin | 401 |
| AC-H13 | Khởi động server thiếu `KAMY_KHOA_CHINH` | App chạy bình thường, mục Khóa API báo chưa bật |
| AC-H14 | Tắt tiến trình bot 10 phút | App báo bot không chạy |

## 8. Chia việc

| # | Việc | Phụ thuộc |
| --- | --- | --- |
| 1 | Cấu hình bot 1: API-H1 đến H3, màn hình, bot tải về | — |
| 2 | Trạng thái, người nhận tin bằng mã | 1 |
| 3 | Khóa API: mã hóa, API-H4 đến H6, màn hình, bot nhận khóa | 1; đọc soát bảo mật riêng trước khi lên dev |
| 4 | Hỏi thử | 2 |
| 5 | Cấu hình bot 2 | Bot 2 đã có |
