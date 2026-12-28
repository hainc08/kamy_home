# Đặc tả hai bot Zalo cho Kamyhome

Phiên bản 0.2 | 28/12/2026 | Bản nháp, chờ chủ dự án chốt mục 5. Chưa có code nào theo tài liệu này, trừ phần ghi "Đã có".

| File | Dành cho |
| --- | --- |
| [01-bot-khach-hang.md](01-bot-khach-hang.md) | Bot 1: trả lời khách mua hàng |
| [02-bot-chu-shop.md](02-bot-chu-shop.md) | Bot 2: trợ lý nội bộ cho chủ shop |
| [03-cau-hinh-tu-app.md](03-cau-hinh-tu-app.md) | Cấu hình hai bot và khóa API ngay trong app |

Quy định chung của hệ thống (dữ liệu, quyền, công thức) nằm ở `docs/spec/`, ở đây chỉ dẫn tới, không chép lại.

## 1. Vì sao tách hai bot

| | Bot 1: khách hàng | Bot 2: chủ shop |
| --- | --- | --- |
| Ai nhắn được | Bất kỳ ai | Tài khoản Kamyhome đã liên kết Zalo |
| Token Zalo | Riêng | Riêng |
| Khóa API | `KAMY_BOT_TOKEN` (đã có) | `KAMY_BOT_NB_TOKEN` (mới) |
| Đường dẫn API | `/api/bot/*` | `/api/bot-nb/*` |
| Dữ liệu đọc được | Tên, giá lẻ, màu, size, còn hay hết | Tồn, nguyên liệu, định mức, theo quyền từng người |
| Trong nhóm chat | Trả lời | Không trả lời |
| AI | Đọc kết quả rồi viết câu trả lời | Chỉ hiểu câu hỏi; số liệu do server soạn, gửi nguyên văn |

Khách có tìm cách lừa AI của bot 1 thì cũng không lấy được số nội bộ, vì khóa của bot 1 không gọi được API nội bộ.

## 2. Kiến trúc

```mermaid
flowchart LR
  K[Khách] --> Z1[Zalo bot 1] --> B1[Tiến trình bot khách]
  C[Chủ shop] --> Z2[Zalo bot 2] --> B2[Tiến trình bot nội bộ]
  B1 -->|KAMY_BOT_TOKEN| A1["/api/bot/*"]
  B2 -->|KAMY_BOT_NB_TOKEN + Zalo ID| A2["/api/bot-nb/*"]
  A1 & A2 --> S[Server Kamyhome, dữ liệu trong bộ nhớ] --> D[(MySQL)]
  B1 & B2 -.-> AI[Gemini, dự phòng Cloudflare]
```

- Cùng mã nguồn ở `zalo_bot/`, dùng chung `ai.py` và phần gửi, nhận tin. Chạy thành hai tiến trình, mỗi tiến trình một file `.env`, một file dữ liệu. Một bot hỏng không kéo bot kia theo.
- Không dựng lại chức năng nào của Kamyhome. API mới là lớp đọc trên dữ liệu server đang giữ.

## 3. Quy tắc chung

| Mã | Quy tắc |
| --- | --- |
| BR-ZL-01 | Hai bot chỉ đọc dữ liệu kinh doanh. Không tạo, sửa, xóa phiếu, tồn, giá. Bot chỉ được ghi liên kết Zalo, người nhận tin, trạng thái của chính nó |
| BR-ZL-02 | API chép từng trường được phép, không trả cả bản ghi, để trường mới của app mặc định không lộ ra |
| BR-ZL-03 | Mọi phép tính làm ở server. AI không cộng, nhân số liệu nội bộ |
| BR-ZL-04 | Không tra được thì nói chưa tra được. Không đoán, không dùng số cũ trong hội thoại |
| BR-ZL-05 | Khóa tối thiểu 32 ký tự, hai bot hai khóa, dev và bản chính hai bộ khác nhau. Không ghi khóa ra log, chat, git |
| BR-ZL-06 | Chưa khai khóa thì API tương ứng coi như không có (404) |
| BR-ZL-07 | Khóa Zalo, Gemini, Cloudflare nhập trong app, chỉ Admin, lưu dạng mã hóa, không xem lại được (03 mục 3) |

## 4. Hiện trạng đã khảo sát

- Server `node:http` thuần, dữ liệu là các nhóm bản ghi JSON trong bảng `docs`, nạp hết lên bộ nhớ (`docs/spec/07-du-lieu.md`).
- App tải dữ liệu về trình duyệt (`/api/snapshot`) rồi tính ở đó. Vì vậy **không có API đọc riêng cho tồn, nguyên liệu, định mức, sản xuất, báo cáo**. API dùng lại được ngay: `GET /api/bot/hang` (CR-078).

| Yêu cầu gốc | Kết luận | Căn cứ |
| --- | --- | --- |
| Danh mục, chất liệu, mô tả sản phẩm | Không có dữ liệu | Trường của `products`, `docs/spec/01-kho-phieu.md` mục 1.1 |
| Định mức | Có: một bản mỗi mã, thêm phần theo màu (`bom.mats`, `bom.cmats`), vải theo màu (`bom.vkh`, `products.cfab`), NVL dùng chung (`mats.allQty`) | `index.html` `bomMats`; `local/vaima.mjs` |
| Định mức theo size, nhiều phiên bản, tỷ lệ hao hụt | Không có trường nào lưu | `docs/spec/07-du-lieu.md` mục 7.2, nhóm `bom`, `mats` |
| Nhiều đơn vị tính | Có: đơn vị mua, đơn vị dùng, hệ số `per`; tồn lưu theo đơn vị dùng | `03-san-xuat-nvl.md` mục 3.6 |
| Nguyên liệu đã giữ | Mới có phần vải chờ cắt, chỉ để xem | `tvWait` ở `local/theovai.mjs` |
| Số nguyên liệu hàng đang làm còn phải trừ | Tính được từ dữ liệu có sẵn | `nvSan` ở `local/nvlgiao.mjs` |
| Kế hoạch sản xuất | Không có. Gần nhất là phiếu cắt đang chờ (`cutords` trạng thái `open`) | `03-san-xuat-nvl.md` mục 3.4 |
| Đơn hàng của khách | Có phiếu bán (`moves`), đơn giao (`delis`); Zalo không cho biết số điện thoại khách | `03-san-xuat-nvl.md` mục 3.8 |
| Phân quyền | Có 45 quyền, 10 loại tài khoản; chưa liên kết Zalo | `local/accounts.mjs` |
| Lịch sử truy vấn | Chưa có; `audit` chỉ ghi lần sửa dữ liệu | `06-he-thong.md` mục 6.9 |

## 5. Cần chủ dự án chốt

Tài liệu đang viết theo cột "Đang dùng". Đổi câu nào thì sửa phần tương ứng.

| # | Câu hỏi | Đang dùng |
| --- | --- | --- |
| 1 | "Đã giữ" gồm những gì? | Phiếu chờ cắt, và hàng đã cắt mà chưa trừ chỉ, cúc |
| 2 | Hao hụt | Không cộng; câu trả lời ghi rõ "chưa tính hao hụt" |
| 3 | Ai dùng bot 2 | Admin, Chủ shop; người khác khi được bật riêng |
| 4 | Có được thêm nhóm dữ liệu mới không (không đổi bảng, không đụng dữ liệu cũ)? | Có: `zalolinks`, `zalologs`, `botkeys`, và hai bản cấu hình trong `settings` |
| 5 | Báo khách số lượng còn bao nhiêu? | Không, chỉ còn hay hết (đã chốt ở CR-078) |
| 6 | Bot 2 trả lời giá vốn, lãi, công nợ, lương? | Không, ở mọi giai đoạn trong tài liệu này |

## 6. Cần kiểm trước khi code

| Việc | Vì sao |
| --- | --- |
| Đếm mã đang bán có đủ định mức vải và NVL | Thiếu nhiều thì bot 2 trả lời "chưa tính được" liên tục. Đây là rủi ro lớn nhất |
| Tạo được bot Zalo thứ hai; ID người dùng có khác nhau giữa hai bot không | Quyết định cách lưu liên kết |
| Bot Zalo gửi được ảnh bằng đường link không, giới hạn ra sao | Cần cho phần ảnh của bot 1 |
| Hạn mức tin nhắn của bot Zalo mỗi tháng | Hai bot, mỗi bảng kết quả có thể là 2–3 tin |
| Điều khoản dùng dữ liệu của gói AI đang dùng | Nội dung chat của khách được gửi sang đó |

## 7. Thứ tự làm

| Giai đoạn | Nội dung | Xong khi |
| --- | --- | --- |
| 1 | Bot 1 chạy với giá thật; điền chính sách; bỏ giá thử | Đạt AC-K01 đến AC-K08 |
| 1b | Cấu hình bot 1 và khóa API từ app | Đạt AC-H01 đến AC-H14 |
| 2 | Bot 2: liên kết, quyền, lịch sử; tra hàng, nguyên liệu, định mức; tính nhu cầu; kiểm tra đủ thiếu; nguyên liệu sắp hết | Đạt AC-O01 đến AC-O18 |
| 3 | Bot 1: gửi ảnh. Bot 2: tiến độ sản xuất, báo cáo bán hàng theo số lượng | Đặc tả bổ sung khi tới |
| Chưa làm | Tạo lệnh sản xuất, phiếu xuất, đề xuất mua tự động, dự báo; khách tự tra đơn | Cần đặc tả riêng, có bước xác nhận |

## 8. Đối chiếu với yêu cầu gốc

| Yêu cầu gốc | Ở đâu |
| --- | --- |
| C01 tra sản phẩm | Bot 1: K01, K06. Bỏ tìm theo danh mục, thuộc tính (không có dữ liệu) |
| C02 tư vấn, so sánh | Không làm, chuyển nhân viên (không có dữ liệu) |
| C03 giá, còn hàng | Bot 1: K01. Không báo số lượng (câu 5 mục 5) |
| C04 đơn hàng | Bot 1: K07, chuyển nhân viên |
| C05 hỏi đáp, chăm sóc | Bot 1: K03, K04, K05 |
| O01 thông tin sản phẩm | Bot 2: O02, O04. Không có phiên bản định mức |
| O02 nguyên vật liệu | Bot 2: O03. Chưa trả nhà cung cấp |
| O03 định mức | Bot 2: O04. Theo màu; không có theo size, hao hụt |
| O04, O05, O06 nhu cầu, đủ thiếu, nhiều sản phẩm | Bot 2: O05, O06 |
| O07 cảnh báo | Bot 2: O07. Tồn lâu, đề xuất lượng mua: chưa làm |
| O08 sản xuất | Bot 2: O08, giai đoạn 3 |
| O09 báo cáo | Bot 2: O09, giai đoạn 3 |
| Mục 3 phân quyền | Bot 2 mục 3 |
| TC01–TC16 | Ghi cạnh mã AC ở từng bot |
| 9 file tài liệu | Gộp còn 3 file (thêm file 03 cho yêu cầu cấu hình từ app), phần hiện trạng dẫn tới `docs/spec/` |
