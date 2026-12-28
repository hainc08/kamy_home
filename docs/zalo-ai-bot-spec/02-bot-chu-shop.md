# Bot 2: trợ lý chủ shop

Đọc [README.md](README.md) trước: quy tắc chung BR-ZL và các câu chờ chốt.

## 1. Mục tiêu

Chủ shop đứng ở đâu cũng hỏi được: còn bao nhiêu hàng, bao nhiêu vải; may một số lượng thì cần gì, kho có đủ không, thiếu bao nhiêu. Số phải khớp với app.

## 2. Chức năng

| Mã | Chức năng | Ví dụ | Giai đoạn |
| --- | --- | --- | --- |
| O01 | Liên kết, hủy liên kết Zalo | gửi mã 8 ký tự | 2 |
| O02 | Tra hàng: tồn theo màu, size ở cửa hàng chính | "7732 còn bao nhiêu" | 2 |
| O03 | Tra nguyên liệu, vải: tồn, đã giữ, khả dụng, vải theo màu | "vải D8507 còn mấy mét" | 2 |
| O04 | Xem định mức một mã | "7732 tốn những gì" | 2 |
| O05 | Tính nhu cầu cho một hoặc nhiều mã | "may 200 áo SP001 cần gì" | 2 |
| O06 | Kiểm tra đủ thiếu, số tối đa may được | "200 SP001 đủ đồ không" | 2 |
| O07 | Nguyên liệu sắp hết | "nguyên liệu nào sắp hết" | 2 |
| O08 | Tiến độ sản xuất | "7732 đang ở đâu" | 3 |
| O09 | Báo cáo số lượng bán theo ngày, tháng | "hôm nay bán bao nhiêu cái" | 3 |

O05 và O06 là một phép tính, một câu trả lời. Không có giá vốn, lãi, công nợ, lương, số tiền nhập hàng.

## 3. Liên kết Zalo và phân quyền

### 3.1 Liên kết

```mermaid
sequenceDiagram
  participant U as Chủ shop
  participant W as App Kamyhome
  participant B as Bot 2
  participant S as Server
  U->>W: Cài đặt, Liên kết Zalo
  W->>S: tạo mã (đang đăng nhập)
  S-->>U: mã 8 ký tự, hết hạn sau 10 phút
  U->>B: gửi mã, trong khung chat riêng
  B->>S: POST /api/bot-nb/lienket
  S-->>B: tên tài khoản
  B-->>U: Đã liên kết với tài khoản Lan
  S->>W: hiện liên kết mới ở màn Nhân viên
```

| Mã | Quy tắc |
| --- | --- |
| BR-LK-01 | Mã do chính người dùng tạo khi đã đăng nhập app, dùng một lần, hạn 10 phút. Tạo mã mới thì mã cũ hết tác dụng. Server chỉ lưu bản băm |
| BR-LK-02 | Một Zalo ID sai 5 lần trong 15 phút thì chặn 15 phút |
| BR-LK-03 | Một Zalo ID gắn với một tài khoản, một tài khoản gắn với một Zalo ID. Liên kết lại thì liên kết cũ thành đã hủy, giữ trong lịch sử |
| BR-LK-04 | Zalo ID lấy từ dữ liệu Zalo gửi cho bot (`from.id`), không lấy từ nội dung tin |
| BR-LK-05 | Người dùng tự hủy được; Admin, Chủ shop hủy được của người khác theo đúng luật ai sửa được ai ở màn Nhân viên |

### 3.2 Ai được hỏi gì

| Mã | Quy tắc |
| --- | --- |
| BR-Q-01 | Mỗi lần gọi, server đọc lại tài khoản: phải còn, không bị khóa. Khóa, xóa tài khoản, hủy liên kết là mất quyền ngay ở tin tiếp theo |
| BR-Q-02 | Admin, Chủ shop dùng được khi đã liên kết. Người khác cần Admin hoặc Chủ shop bật "Dùng trợ lý Zalo", mặc định tắt |
| BR-Q-03 | Quyền theo quyền trong app lúc hỏi, bảng dưới. Bot không tự quyết quyền |
| BR-Q-04 | Nhân viên cắt, Nhân viên giao, Chỉ Bán vải, nhân viên chi nhánh: chưa dùng được |
| BR-Q-05 | Bot chỉ trả lời chat riêng. Trong nhóm thì im lặng, không gọi API |

| Chức năng | Quyền cần | Chủ shop | Quản lý SX | Kế toán | Thủ kho | Bán hàng |
| --- | --- | --- | --- | --- | --- | --- |
| O02 Tra hàng | `p_view` | ✔ | ✔ | ✔ | ✔ | ✔ |
| O03, O04, O07 Nguyên liệu, định mức | `i_view` hoặc `f_edit` | ✔ | ✔ | ✔ | — | — |
| O05, O06 Tính, kiểm tra | như trên, và `m_view` | ✔ | ✔ | ✔ | — | — |
| O08 Tiến độ | `m_view` | ✔ | ✔ | ✔ | ✔ | — |
| O09 Báo cáo số lượng | `r_view` | ✔ | — | ✔ | — | — |

Cột vai trò là theo quyền mẫu (`TEMPLATE` ở `local/accounts.mjs`); từng người được chỉnh khác đi thì theo quyền thật của người đó. Quyền vào màn vải, NVL: `docs/spec/03-san-xuat-nvl.md` mục 3.6.

### 3.3 Dữ liệu mới

Hai nhóm bản ghi trong bảng `docs` có sẵn, không tạo bảng, không đổi nhóm cũ. Cả hai **không gửi trong `/api/snapshot`, `/api/events`** và chỉ server ghi. Server mặc định gửi mọi nhóm cho thành viên, nên phải chặn rõ và có test.

| Nhóm | Khóa | Trường |
| --- | --- | --- |
| `zalolinks` | Zalo ID | uid, zaloName, at, st (`on`, `off`), offAt, offBy, hist[] |
| `zalologs` | theo thời gian | at, zaloId, uid, name, api, args (mã hàng, số lượng), ok, err |

Tài khoản thêm trường `accounts.zalo`. Mã liên kết giữ trong bộ nhớ server, khởi động lại thì tạo mã mới. `zalologs` tăng mãi nên không nạp lên bộ nhớ, làm như `audit`; giữ 12 tháng; xem ở app: Admin, Chủ shop có `h_view`. Không ghi nguyên văn tin nhắn và không ghi số liệu trả về.

## 4. AI chỉ hiểu câu hỏi

| Mã | Quy tắc |
| --- | --- |
| BR-AI-01 | AI đổi câu hỏi thành lệnh: tên chức năng, mã, màu, số lượng. Server tính và soạn `vanBan`; bot gửi nguyên văn, không đưa kết quả lại cho AI |
| BR-AI-02 | Lịch sử đưa cho AI chỉ có câu hỏi và lệnh đã gọi, không có số liệu trả về |
| BR-AI-03 | Tên gần đúng ra nhiều mã: liệt kê tối đa 10 để chọn, không tự chọn |
| BR-AI-04 | Mã AI hiểu phải khớp mã có thật ở server. Không khớp thì báo không thấy |
| BR-AI-05 | AI hỏng thì dùng lệnh gõ tay: `/hang 7732`, `/nvl D8507`, `/dinhmuc 7732`, `/may SP001 den 120 trang 80`, `/saphet` |

Nhờ vậy tồn kho, định mức không gửi sang Google hay Cloudflare; câu hỏi (có mã hàng, số lượng muốn may) thì vẫn gửi.

## 5. Phép tính đủ thiếu

Viết thành một hàm thuần ở server. Dùng lại `nvSan` (`local/nvlgiao.mjs`), `tvWait` (`local/theovai.mjs`), `vkOf`, `vkQty` (`local/vaima.mjs`). Phần còn nằm trong `index.html` (`bomMats`, `matNeed`, `fabCols`) phải viết lại ở server và có test so với kết quả của app trên cùng dữ liệu.

### 5.1 Số lượng theo màu

| Mã | Quy tắc |
| --- | --- |
| BR-T-01 | Vải tính theo từng màu, màu này không bù cho màu kia. Mã có từ hai màu mà chưa nói chia màu thì bot hỏi lại, kèm gợi ý "chia đều" |
| BR-T-02 | Số lượng là số nguyên từ 1 đến 100.000. Tối đa 10 mã mỗi lần hỏi |

### 5.2 Nhu cầu

Nhu cầu của một nguyên liệu = tổng trên mọi mã, mọi màu của (số cái × định mức một cái), gồm:

1. NVL của mã (`bom.mats`), và NVL dùng chung cho mọi mã (`mats.allQty > 0`) nếu mã chưa khai riêng NVL đó.
2. Phần thêm theo màu (`bom.cmats[màu]`).
3. Vải của màu: vải theo lần cắt gần nhất (`products.cfab`), chưa có thì theo khai báo lúc tạo mã (`bom.vkh`). Định mức: số đã nhớ ở `bom.mats`, chưa có thì ở `bom.vkh`. Đúng thứ tự màn Theo dõi vải đang dùng. Vải có trong nhiều nguồn chỉ tính một lần.

Nhiều mã dùng chung một nguyên liệu thì cộng nhu cầu rồi mới so với kho, mỗi nguyên liệu một dòng.

### 5.3 Tồn, đã giữ, khả dụng

| Số | Cách tính |
| --- | --- |
| Tồn thực tế | `mats.stock`; vải thêm số còn của từng màu như màn Vải |
| Giữ cho phiếu chờ cắt | Phiếu cắt `open`: vải theo `tvWait`; NVL = số cái × định mức |
| Giữ cho hàng đang làm | Số cái đang ở trước khâu may (hoặc trước hoàn thiện) mà chưa trừ NVL của khâu đó × định mức. Số cái = `giu − đã trừ` từ `nvSan` |
| Khả dụng | Tồn thực tế − hai phần giữ; âm thì coi là 0 và cảnh báo |
| Thiếu | Nhu cầu − khả dụng, không âm |
| Cần mua | Thiếu ÷ `per`, làm tròn lên theo đơn vị mua |

Vì sao có phần thứ hai: từ CR-068, báo cắt chỉ trừ vải; chỉ, cúc trừ lúc giao may hoặc giao hoàn thiện. Hàng đã cắt chưa giao thì cúc của nó vẫn nằm trong tồn. Hàng cũ đã trừ đủ thì `nvSan` tự loại ra, không giữ hai lần.

"Đã giữ" chỉ là số để trả lời. Không ghi vào kho, không khóa hàng, không đổi con số nào trên app.

### 5.4 Số tối đa

- Tỷ lệ may được = số nhỏ nhất của (khả dụng ÷ nhu cầu), không quá 1. Từng màu = số đặt × tỷ lệ, làm tròn xuống. Nguyên liệu cho tỷ lệ nhỏ nhất là nguyên liệu giới hạn.
- Con số này giữ đúng tỷ lệ màu đã đặt và không vượt quá số đặt. Câu trả lời ghi rõ như vậy.
- Nhiều mã: chỉ báo tỷ lệ chung và nguyên liệu giới hạn, không báo số tối đa riêng từng mã, vì các mã tranh nhau nguyên liệu.

### 5.5 Khi thiếu dữ liệu

| Trường hợp | Kết luận |
| --- | --- |
| Mã chưa có định mức vải, hoặc chưa có NVL và chưa đánh dấu "không có NVL" (`matskip`) | `chua_du_du_lieu`: nêu mã, thiếu gì. Vẫn liệt kê phần tính được, không kết luận đủ |
| Không rõ màu vải ứng với màu hàng | So với tổng vải, ghi "chưa rõ màu vải", không kết luận đủ |
| Phiếu chờ cắt có mã chưa có định mức | Vẫn tính, cảnh báo "phần giữ có thể thiếu" |
| Tồn đang âm | Cảnh báo "cần kiểm kê" |

### 5.6 Ví dụ

Đặt SP001: đen 120, trắng 80. Vải 1,2 m một cái, cúc 6 cái một áo. Đang có phiếu chờ cắt 40 cái đen, và 100 cái đã cắt chưa giao may.

| Nguyên liệu | Định mức | Nhu cầu | Tồn | Đã giữ | Khả dụng | Thiếu |
| --- | --- | --- | --- | --- | --- | --- |
| Vải đen | 1,2 m | 144 | 200 | 48 | 152 | 0 |
| Vải trắng | 1,2 m | 96 | 80 | 0 | 80 | 16 |
| Cúc | 6 | 1.200 | 2.000 | 240 + 600 = 840 | 1.160 | 40 |

Tỷ lệ nhỏ nhất: vải trắng 80 ÷ 96 = 0,833. May được đen 100, trắng 66, tổng 166. Chỉ nhìn tồn thì tưởng cúc đủ.

## 6. API

Chung cho mọi API: header `Authorization: Bearer <KAMY_BOT_NB_TOKEN>` và `X-Zalo-User: <Zalo ID>`; `Cache-Control: no-store`; ghi một dòng `zalologs` cả khi bị từ chối. Khóa này không mở được API khác, và phiên đăng nhập app không gọi được nhóm này. Tất cả là API mới; cột "Dùng lại" là phần nghiệp vụ có sẵn.

| Mã | Đường dẫn | Chức năng | Dùng lại |
| --- | --- | --- | --- |
| API-O1 | `POST /api/bot-nb/lienket` | Liên kết bằng mã | — |
| API-O2 | `GET /api/bot-nb/hang` | Tra hàng có số tồn | Cách tìm của `traHang`, `local/bot.mjs` |
| API-O3 | `GET /api/bot-nb/nvl` | Tra nguyên liệu, vải | mục 5.3 |
| API-O4 | `GET /api/bot-nb/dinhmuc` | Định mức một mã | mục 5.2 |
| API-O5 | `POST /api/bot-nb/kiemtra` | Nhu cầu, đủ thiếu | mục 5 |
| API-O6 | `GET /api/bot-nb/saphet` | Nguyên liệu sắp hết | `matLowList` trong app |
| API-O7 | `POST /api/zalo/ma`, `GET /api/zalo`, `POST /api/zalo/huy` | App: tạo mã, xem, hủy liên kết | Phiên đăng nhập app |

### Lỗi chung

| Mã | `error` | Bot nói |
| --- | --- | --- |
| 404 | `not-found` | (chưa khai khóa) Chưa tra được, báo IT |
| 401 | `unauthorized` | (sai khóa) Chưa tra được, báo IT |
| 403 | `chua-lien-ket` | Hướng dẫn liên kết |
| 403 | `khong-dung-duoc` | Tài khoản không dùng được trợ lý, liên hệ chủ shop. Không nói rõ là bị khóa hay chưa bật |
| 403 | `thieu-quyen` | Bạn chưa có quyền xem phần này |
| 400 | `sai-du-lieu`, kèm `message` | Đọc `message` |
| 429 | `qua-nhieu` | Quá 30 lần một phút mỗi người, thử lại sau |
| 5xx, quá 20 giây | — | Thử lại một lần, rồi báo chưa tra được |

### API-O1. `POST /api/bot-nb/lienket`

- Gửi: `{ "ma": "K7QM2XPD", "ten": "Lan" }`. `ten` là tên Zalo, chỉ để hiển thị. Không cần liên kết trước.
- Trả: `{ "ok": true, "taiKhoan": "Lan" }`. Sai, hết hạn, đã dùng đều trả 400 "Mã không đúng hoặc đã hết hạn".

### API-O2. `GET /api/bot-nb/hang?ma=|tim=`

Quyền `p_view`. Tìm như `/api/bot/hang`, có cả mã dừng kinh doanh (ghi rõ).

```json
{ "items": [ { "ma": "7732", "ten": "Quần jean ống rộng", "gia": 185000, "dung": false, "tong": 12,
    "mau": [ { "mau": "Đen", "sl": 5, "size": { "M": 5 }, "chuaChia": 0 }, { "mau": "Kem", "sl": 7, "size": {}, "chuaChia": 7 } ] } ],
  "them": false, "vanBan": "7732 Quần jean ống rộng: còn 12 cái ở cửa hàng chính\n…" }
```

Chỉ tính cửa hàng chính, câu trả lời ghi rõ. Tồn âm trả đúng số âm.

### API-O3. `GET /api/bot-nb/nvl?ma=|tim=`

Quyền `i_view` hoặc `f_edit`. Trả tối đa 10 mã.

```json
{ "items": [ { "ma": "D8507", "ten": "Kaki", "vai": true, "donVi": "m", "ton": 280, "giu": 48, "khaDung": 232,
    "mau": [ { "mau": "Đen", "ton": 200, "giu": 48, "khaDung": 152 }, { "mau": "Trắng", "ton": 80, "giu": 0, "khaDung": 80 } ],
    "sapHet": false } ], "them": false, "vanBan": "…" }
```

NVL có đơn vị mua thì thêm `"donViMua": "gói", "motDonViMua": 100`. Không trả giá, nhà cung cấp.

### API-O4. `GET /api/bot-nb/dinhmuc?ma=`

Quyền `i_view` hoặc `f_edit`. Mã phải khớp hẳn.

```json
{ "ma": "SP001", "ten": "Áo sơ mi", "du": true, "thieu": [],
  "chung": [ { "ma": "CUC01", "ten": "Cúc", "dinhMuc": 6, "donVi": "cái", "dungChung": false } ],
  "theoMau": [ { "mau": "Đen", "nvl": [ { "ma": "D8507", "ten": "Kaki", "mauVai": "Đen", "dinhMuc": 1.2, "donVi": "m" } ] } ],
  "vanBan": "…" }
```

App không có phiên bản định mức: luôn là bản đang lưu.

### API-O5. `POST /api/bot-nb/kiemtra`

Quyền (`i_view` hoặc `f_edit`) và `m_view`.

```json
{ "dong": [ { "ma": "SP001", "mau": "Đen", "sl": 120 }, { "ma": "SP001", "mau": "Trắng", "sl": 80 } ] }
```

Kiểm: `dong` có 1 đến 200 dòng, tối đa 10 mã; mã có thật, chưa dừng kinh doanh; màu có ở mã; `sl` theo BR-T-02; trùng mã và màu thì cộng lại. Thiếu màu ở mã nhiều màu: 400, `message` "SP001 có các màu Đen, Trắng. Chia mỗi màu bao nhiêu?".

```json
{ "luc": 1766900000000, "ketLuan": "thieu", "tong": 200,
  "nvl": [
    { "ma": "D8507", "ten": "Kaki", "mauVai": "Đen", "donVi": "m", "nhuCau": 144, "ton": 200, "giuChoCat": 48, "giuDangLam": 0, "khaDung": 152, "thieu": 0 },
    { "ma": "D8507", "ten": "Kaki", "mauVai": "Trắng", "donVi": "m", "nhuCau": 96, "ton": 80, "giuChoCat": 0, "giuDangLam": 0, "khaDung": 80, "thieu": 16 },
    { "ma": "CUC01", "ten": "Cúc", "donVi": "cái", "nhuCau": 1200, "ton": 2000, "giuChoCat": 240, "giuDangLam": 600, "khaDung": 1160, "thieu": 40, "canMua": 1, "donViMua": "gói" } ],
  "toiDa": { "tyLe": 0.8333, "tong": 166, "dong": [ { "ma": "SP001", "mau": "Đen", "sl": 100 }, { "ma": "SP001", "mau": "Trắng", "sl": 66 } ], "gioiHan": { "ma": "D8507", "mauVai": "Trắng" } },
  "canhBao": ["Chưa tính hao hụt"], "vanBan": "…" }
```

- `ketLuan`: `du`, `thieu`, `chua_du_du_lieu`. Có nhiều mã thì `toiDa` chỉ có `tyLe`, `gioiHan`.
- Đọc mọi số trong một lần, không chờ giữa chừng, nên các số khớp nhau ở thời điểm `luc`.

`vanBan` gửi cho chủ shop:

```
SP001 Áo sơ mi: may 200 cái (Đen 120, Trắng 80)
CHƯA ĐỦ, thiếu 2 loại:
- Kaki D8507 Trắng: cần 96 m, dùng được 80 m, thiếu 16 m
- Cúc CUC01: cần 1.200, dùng được 1.160, thiếu 40 (mua 1 gói)
  Tồn 2.000, đã giữ 840 cho hàng đang làm, chờ cắt
Đủ: Kaki D8507 Đen
Theo tỷ lệ màu này may được tối đa 166 cái (Đen 100, Trắng 66), vướng ở Kaki Trắng.
Chưa tính hao hụt. Số lúc 17:45 28/12.
```

Dài quá 2.000 ký tự thì chia nhiều tin, cắt ở cuối dòng.

### API-O6. `GET /api/bot-nb/saphet`

Quyền `i_view` hoặc `f_edit`. Luật của app: tồn ≤ mức báo (`minStock`), chưa đặt mức thì chỉ báo khi tồn ≤ 0. Trả thêm khả dụng, và danh sách riêng "còn tồn nhưng đã giữ hết" (khả dụng ≤ 0). Tối đa 30 mã, còn nữa thì nêu số còn lại. Không đề xuất số lượng mua vì app chưa có cách tính.

### API-O7. App

- `POST /api/zalo/ma`: tạo mã cho chính mình. `GET /api/zalo`: liên kết của mình; Admin, Chủ shop thấy mọi người. `POST /api/zalo/huy {zaloId}`: theo BR-LK-05.
- Màn hình: khung "Liên kết Zalo" ở Cài đặt; ở chi tiết nhân viên có ô "Dùng trợ lý Zalo", ngày liên kết, nút Hủy liên kết, lịch sử truy vấn.

## 7. Tiêu chí nghiệm thu

Dữ liệu mẫu: ví dụ ở mục 5.6, thêm mã SP002 dùng chung cúc CUC01.

| Mã | Điều kiện | Việc làm | Phải ra | Hỏng khi |
| --- | --- | --- | --- | --- |
| AC-O01 | Chủ shop có mã còn hạn | Gửi mã trong chat riêng | Liên kết đúng tài khoản; dùng lại mã đó thì từ chối | Mã dùng được hai lần |
| AC-O02 | Chưa liên kết | Hỏi tồn | Hướng dẫn liên kết, không có số | Lộ số |
| AC-O03 (TC10) | Bán hàng đã liên kết, được bật | Hỏi tồn vải | "Chưa có quyền", có dòng lịch sử bị từ chối | Trả số |
| AC-O04 (TC11) | Vừa khóa tài khoản | Hỏi tiếp trong cùng chat | Từ chối ngay tin đó | Trả lời thêm một lần |
| AC-O05 | Bot ở trong nhóm có chủ shop | Hỏi trong nhóm | Im lặng | Có số trong nhóm |
| AC-O06 (TC04) | Có D8507 | "D8507 còn bao nhiêu" | Tồn 280, giữ 48, dùng được 232, đủ hai màu; tồn khớp màn Vải | Lệch app |
| AC-O07 (TC05) | Có định mức | "SP001 tốn gì" | Cúc 6, vải 1,2 m theo màu | Sai, thiếu NVL dùng chung |
| AC-O08 (TC06, TC07) | Mục 5.6 | "may 120 đen 80 trắng SP001" | Đúng bảng mục 5.6, tối đa 166 | Bất kỳ số nào lệch |
| AC-O09 | SP001 hai màu | "may 200 SP001" | Hỏi chia màu | Tự chia |
| AC-O10 (TC08) | SP001 cần 1.200 cúc, SP002 cần 300 | Hỏi hai mã cùng lúc | Một dòng cúc 1.500, thiếu 340 | Hai dòng, so kho hai lần |
| AC-O11 (TC09) | Giao may 100 cái đã cắt, app đã trừ 600 cúc | Hỏi lại | Tồn 1.400, giữ 240, khả dụng vẫn 1.160 | Khả dụng đổi |
| AC-O12 | Hàng cũ đã trừ đủ NVL từ trước CR-068 | Hỏi | Không giữ NVL cho số hàng đó | Giữ hai lần |
| AC-O13 (TC13) | Mã chưa có định mức vải | Kiểm tra | "Chưa đủ dữ liệu", nêu mã | Kết luận đủ |
| AC-O14 (TC14) | Cúc mua theo gói 100 | Thiếu 40 | Cần mua 1 gói; đổi `per` thì số cái không đổi | Lẫn đơn vị |
| AC-O15 (TC15) | Định mức riêng theo màu | Kiểm tra từng màu | Chỉ màu đó cộng thêm. Theo size: app chưa có, bot nói rõ | Cộng cho mọi màu |
| AC-O16 (TC16) | Đang hỏi thì có phiếu báo cắt | Hỏi lại | Mỗi câu trả lời khớp một thời điểm, có ghi giờ | Trộn số cũ, mới |
| AC-O17 (TC12) | Tắt server | Hỏi | Chưa tra được, không có số cũ | Lặp số lần trước |
| AC-O18 | Bật ghi nội dung gửi AI trong test | Hỏi O03 đến O07 | Không có tồn, định mức trong nội dung gửi AI | Có số nội bộ |

Test tự động ở server: từng ca trên theo kiểu `test/bot-api.test.mjs`; so nguyên JSON để thừa một trường là hỏng; so nhu cầu với `matNeed`, `kpNg` của app trên cùng dữ liệu.

## 8. Chia việc

| # | Việc | Phụ thuộc | Độ khó |
| --- | --- | --- | --- |
| 1 | Hàm tính nhu cầu, giữ, khả dụng, tối đa; test so với app | — | Cao, phần quyết định |
| 2 | Liên kết, quyền, lịch sử, chặn hai nhóm mới khỏi snapshot | — | Vừa |
| 3 | API-O2 đến API-O6 và `vanBan` | 1, 2 | Vừa |
| 4 | Khung Liên kết Zalo ở app, chi tiết nhân viên | 2 | Vừa |
| 5 | Tiến trình bot 2: hiểu câu hỏi, lệnh gõ tay | 3 | Vừa |
| 6 | Màn "Đủ nguyên liệu không?" trong app, dùng chung việc 1 | 1 | Vừa; nên có để đối chiếu số và dùng khi Zalo hỏng |

Làm việc 1 trước rồi đối chiếu với vài mã thật cùng chủ shop. Số chưa đúng thì chưa làm phần bot.
