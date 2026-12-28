# Thiết kế: nối bot Zalo với kamy_home (dev) và AI dự phòng Cloudflare

Ngày 28/12/2026. Trạng thái: chờ chủ dự án duyệt.

## Yêu cầu

1. Bot trả lời giá, màu, size, còn hàng theo dữ liệu thật của kamy_home đang chạy ở `https://kamy-home-dev.manabihub.me`, thay bảng giá POC trong `shop.md`.
2. Khi Gemini hết lượt thì bot tự chuyển sang Cloudflare Workers AI, Gemini có lại thì tự quay về.

## Hiện trạng đã kiểm (28/12/2026)

- Trang dev đang sống: `/healthz` trả `store: mysql, docs: 357, vai: off`.
- kamy_home không có API cho máy khác gọi. Mọi `/api/*` dùng cookie đăng nhập; `/api/snapshot` trả cả giá vốn, khách, công nợ.
- Mã hàng: `products[<mã>] = { code, name, price (giá lẻ), priceW (giá buôn), cost (giá vốn), colors[], sizes[], stock{"<màu>__<size>": số}, stop{} }`. Khóa `"<màu>__"` là hàng chưa chia size. Hàng người giao đang giữ đã trừ khỏi `stock`.
- Giá buôn của kamy_home theo **loại khách** (`partners.ctype = "w"`), không theo số lượng.
- Phần Bán vải trên dev đang tắt, dữ liệu nằm ở database khác.
- kamy_home đã tích hợp Cloudflare (CR-035), mẫu `@cf/google/gemma-4-26b-a4b-it`, tắt suy nghĩ bằng `chat_template_kwargs.enable_thinking = false`.

## Quyết định

| # | Quyết định | Lý do |
|---|---|---|
| 1 | kamy_home thêm một API chỉ đọc, có khóa riêng: `GET /api/bot/hang` | Không cho bot dùng tài khoản nhân viên hay nối thẳng database: cả hai đều thấy giá vốn, khách, công nợ và có quyền ghi |
| 2 | API chỉ trả mã, tên, giá lẻ, màu, size, còn hay hết. Không trả giá vốn, giá buôn, số lượng tồn | Theo cách vai "Chỉ xem kho" của kamy_home đang làm; khách không cần các số này |
| 3 | Tồn và giá lấy của cửa hàng chính, không tính chi nhánh | Bot chưa biết khách mua ở chi nhánh nào |
| 4 | Bot tra qua tool `tra_hang` mỗi lần khách hỏi, không chép cả kho vào prompt | Giá luôn mới, prompt ngắn nên đỡ tốn lượt AI |
| 5 | Khách hỏi giá sỉ: chuyển nhân viên | Giá buôn theo loại khách, bot không biết khách là loại nào |
| 6 | Bot chỉ đọc. Chưa tạo đơn, chưa ghi khách vào kamy_home | Ngoài yêu cầu |
| 7 | Vải: vẫn dùng danh sách trong `shop.md`, hỏi giá vải thì chuyển nhân viên | Phần Bán vải trên dev đang tắt |
| 8 | Gemini là chính, Cloudflare là dự phòng. Gemini trả 429 thì chuyển ngay, không chờ thử lại | Khách không phải chờ 7 giây cho ba lần thử chắc chắn hỏng |

## Việc của chủ dự án

- Kiểm trên trang dev đã có mã hàng và giá lẻ thật chưa. API đúng mà dữ liệu dev là hàng thử thì bot vẫn báo giá thử.
- Tạo khóa Cloudflare (gói miễn phí), điền vào `.env`. Dùng chung tài khoản Cloudflare với kamy_home thì chung hạn mức 10.000 neuron mỗi ngày.
- Đồng ý trước khi push nhánh `dev` của kamy_home, và tự thêm biến `KAMY_BOT_TOKEN` trong hPanel.

## Dữ liệu gửi ra ngoài

Nội dung chat của khách, có thể gồm tên và số điện thoại, được gửi tới Google và (khi dự phòng) Cloudflare.

## Ngoài phạm vi

Tạo đơn, giữ hàng, giá theo chi nhánh, Bán vải, production, webhook Zalo.
