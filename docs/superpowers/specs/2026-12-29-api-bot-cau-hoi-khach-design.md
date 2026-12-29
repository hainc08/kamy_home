# API cho bot trả lời câu khách hay hỏi

Ngày 29/12/2026, nhánh `zalo-bot`. Trạng thái: chờ duyệt. Dự kiến là CR-087 (CR-086 đã dùng trên `dev`).

## Mục đích

Bot Zalo tự trả lời được các câu khách hay hỏi, số liệu lấy từ kamy_home, không đoán: có bao nhiêu màu, bao nhiêu size, giá, chiều dài, vòng bụng, vòng mông; và biết xử lý khi khách báo hàng lỗi hoặc mặc cả.

Yêu cầu của khách (nguyên văn, phần chính):

> - chiều dài : sẽ cập nhập trên mã hàng để pot đọc
> - vòng bụng : để êm S 31-32 , M 33-34 , L 35-36 , cái này mặc định
> - vòng mông cũng sẽ mặc định
> - trả hàng lỗi , mặc cả giá

> Để cả vòng sẽ là như thế này nhưng nhân 2 lên là 64

"Để êm" là đặt quần nằm phẳng, đo ngang một mặt, đơn vị cm (khách gửi ảnh thước đo 32). Cả vòng = số đo ngang × 2.

## Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| **A. Mở rộng `GET /api/bot/hang`** (đề xuất) | Khách hỏi gộp nhiều ý, một lần gọi là đủ; bot cũ vẫn chạy | Kết quả dài hơn một chút |
| B. Mỗi câu hỏi một API | Từng API gọn | Hỏi gộp phải gọi nhiều lần, chậm, AI dễ chọn nhầm |
| C. Ghi hết vào ô chữ trong Cài đặt | Không cần lập trình | Không theo từng mã, phải sửa tay khi mã đổi |

## API

`GET /api/bot/hang?ma=` hoặc `?tim=`: khóa, giới hạn 10 mã, các mã lỗi giữ nguyên. Mỗi mã trả:

```json
{ "ma": "7732", "ten": "Quần suông", "gia": 185000,
  "soMau": 2,
  "mau": [{ "mau": "Đen", "con": true, "size": ["S", "M"] }, { "mau": "Xanh", "con": false, "size": [] }],
  "soSize": 3, "size": ["S", "M", "L"],
  "dai": "S 95cm, M 96cm, L 97cm",
  "soDo": [{ "size": "S", "bungNgang": "31-32", "bungCaVong": "62-64" }] }
```

(Ví dụ; giá và chiều dài không phải số thật.)

| Trường | Nghĩa |
|---|---|
| `soMau`, `mau` | Mọi màu của mã, kể cả màu đang hết. `mau[].size` vẫn là size còn hàng của màu đó (như cũ) |
| `soSize`, `size` | Mọi size của mã, kể cả size đang hết |
| `dai` | Chữ ở ô Chiều dài của mã; chưa nhập thì `null` |
| `soDo` | Số đo theo size, chỉ gồm size mã này có và bảng có số. `mongNgang`, `mongCaVong` cùng dạng. Ô trống thì bỏ trường |

Server tính sẵn số lượng và cả vòng, AI không phải đếm hay nhân. Vẫn không trả giá vốn, giá buôn, số lượng tồn, khách, công nợ.

`GET /api/bot/cauhinh` trả thêm cả bảng số đo, để bot trả lời được câu "size M bụng bao nhiêu" khi khách chưa nói mã.

## Chỗ nhập

- **Chiều dài**: ô chữ trên thẻ mã hàng, cạnh ô Vị trí, tối đa 200 ký tự (trường `products.dai`). Một số chung hoặc theo từng size. Người có quyền sửa mã hàng nhập được, không hỏi mật mã.
- **Bảng số đo**: ở Cài đặt → Bot Zalo, mỗi dòng một size: vòng bụng, vòng mông, nhập số **đo ngang** (`32` hoặc `31-32`), bên cạnh hiện luôn cả vòng. Dùng chung cho mọi mã, thêm bớt size được. Chưa ai sửa thì dùng mặc định:

| Size | Vòng bụng đo ngang | Cả vòng | Vòng mông đo ngang |
|---|---|---|---|
| S | 31-32 | 62-64 | chưa có số |
| M | 33-34 | 66-68 | chưa có số |
| L | 35-36 | 70-72 | chưa có số |

Ô chữ "Bảng size" hiện có giữ lại cho lời khuyên khác (ví dụ chọn size theo cân nặng).

## Bot trả lời thế nào

- **Số đo**: nói cả hai số, ví dụ "size S đo ngang 31-32 cm, cả vòng khoảng 62-64 cm ạ". Số đo áp cho quần, chân váy; khách hỏi áo thì coi như chưa có thông tin.
- **Thiếu số** (chiều dài, vòng mông, size không có trong bảng): nói chưa có thông tin và báo nhân viên, không đoán.
- **Hàng lỗi**: xin lỗi, hỏi mã hàng và lỗi gì, nói theo ô "Đổi trả" nếu shop đã điền, rồi báo nhân viên kèm mã và lỗi. Không tự hứa đổi hay hoàn tiền.
- **Mặc cả**: nhắc lại đúng giá và khuyến mãi đang có, không tự giảm, không gợi ý là có thể bớt. Khách vẫn xin bớt thì báo nhân viên kèm mã và mức khách muốn.

Hàng lỗi và mặc cả là quy tắc trong lời nhắc của bot, không thêm API.

## Không làm

Bot tự giảm giá; bot tự lập phiếu trả hàng; số đo riêng cho từng mã; gửi ảnh.

## Người lập trình tự quyết

- Mọi số hiển thị cho khách do server tạo; bảng mặc định và luật kiểm số đo nằm ở `local/botcf.mjs`, dùng chung cho hai API.
- Bot bản cũ bỏ qua trường mới; bot mới gặp app bản cũ (thiếu trường) thì coi như chưa có thông tin.
- Kiểm bằng `npm test`, `pytest` trong `zalo_bot/`, ca giao diện `BZ-` cho hai chỗ nhập, và thử hỏi AI thật từng câu trong danh sách trước khi báo xong.
