# API cho bot trả lời câu khách hay hỏi

Ngày 29/12/2026, nhánh `zalo-bot`. Mã yêu cầu: CR-096 (`dev` đã dùng tới CR-091, xem lại số khi gộp). Đã qua một lượt soát độc lập, sửa ngày 30/12/2026.

Đổi ngày 30/12/2026 sau khi `dev` có CR-089: không làm ô Chiều dài riêng, bot đọc ô **Thông số** đã có trên mã hàng.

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
  "thongSo": "Dài: S 95cm, M 96cm, L 97cm\nVải: cotton",
  "soDo": [{ "size": "S", "bungNgang": "31-32", "bungCaVong": "62-64" }] }
```

(Ví dụ; giá và thông số không phải số thật.)

| Trường | Nghĩa |
|---|---|
| `soMau`, `mau` | Mã không có màu nào thì `soMau` là `null`. Màu đã khai ở mã, kể cả màu đang hết, cộng màu lạ còn tồn > 0; bỏ tên rỗng. `mau[].size` vẫn là size còn hàng của màu đó (như cũ) |
| `mau[].chuaRoSize` | `true` khi màu còn hàng nhưng chưa chia size (đang để ở SL tổng). Bot không được nói hết size hay còn đủ size |
| `soSize`, `size` | Size đã khai ở mã, kể cả size đang hết, cộng size lạ còn tồn > 0. Mã chưa khai size thì cả hai là `null`, không trả 0 |
| `thongSo` | Nguyên văn ô Thông số của mã (`products.specs`, CR-089), gồm chiều dài; chưa nhập thì `null` |
| `soDo` | Số đo theo size, chỉ gồm size mã này có và bảng có số (so tên size không phân biệt hoa thường, bỏ khoảng trắng). Chỉ có ở mã là quần, chân váy, xem dưới. `mongNgang`, `mongCaVong` cùng dạng. Ô trống thì bỏ trường |

**Mã nào có `soDo`:** server xét tên mã hàng, không để AI tự đoán: tên có chữ "quần" hoặc "chân váy", và không có chữ "áo", "đầm", "bộ" (xét đúng dấu: "quần bò", "quần đậm" vẫn là quần). Shop sẽ ghi đủ tên mã. Mã không tên hoặc loại khác thì bỏ trường này, bot coi như chưa có thông tin.

Server tính sẵn số lượng và cả vòng, AI không phải đếm hay nhân. Vẫn không trả giá vốn, giá buôn, số lượng tồn, khách, công nợ.

`GET /api/bot/cauhinh` trả thêm `soDo` (mọi size, đã có cả vòng) để bot trả lời được câu "quần size M bụng bao nhiêu" khi khách chưa nói mã:

- `soDo` nằm ngang hàng với `v` và `data`, không nằm trong `data`. App chưa có cấu hình (`v` = 0) vẫn trả bảng mặc định, và bot vẫn dùng bảng này cùng `shop.md`.
- ETag tính từ nội dung trả về, không chỉ từ số bản và giờ lưu. Nếu không, bot đã lưu cấu hình cũ sẽ nhận 304 mãi và không bao giờ thấy bảng. ETag kiểu cũ không khớp kiểu mới nên bot tự tải lại đủ.

## Chỗ nhập

- **Chiều dài**: ghi ở ô **Thông số** cạnh ô Vị trí trên thẻ mã hàng (CR-089, đã có trên `dev`), ví dụ "Dài: S 95cm, M 96cm". Không thêm ô mới. Bot đọc cả ô này cho khách nên không ghi chuyện nội bộ vào đó.
- **Bảng số đo**: ở Cài đặt → Bot Zalo, mỗi dòng một size: vòng bụng, vòng mông, nhập số **đo ngang** (`32` hoặc `31-32`), bên cạnh hiện luôn cả vòng. Dùng chung cho mọi mã, thêm bớt size được. Nhận `31,5`, `31 - 32`, có đuôi `cm`; báo lỗi khi số đầu lớn hơn số sau, trùng size, hoặc vòng bụng, vòng mông đo ngang ngoài khoảng 15-80 cm. Số quá 55 thì hỏi lại "có phải số cả vòng không?" vì dễ nhập nhầm.

Bảng lưu cùng cấu hình nên có trong các bản trước. Bản cũ hoặc trang mở từ trước **thiếu** bảng thì giữ bảng đang lưu; bảng **rỗng** là shop cố ý xóa hết. Chưa ai sửa thì dùng mặc định:

| Size | Vòng bụng đo ngang | Cả vòng | Vòng mông đo ngang |
|---|---|---|---|
| S | 31-32 | 62-64 | chưa có số |
| M | 33-34 | 66-68 | chưa có số |
| L | 35-36 | 70-72 | chưa có số |

Ô chữ "Bảng size" hiện có giữ lại cho lời khuyên khác (ví dụ chọn size theo cân nặng). Vòng bụng, vòng mông thì bảng này được ưu tiên hơn ô chữ và `shop.md`.

## Bot trả lời thế nào

- **Khi nào tra**: hỏi chiều dài, vòng bụng, vòng mông, số màu, số size của một mã thì cũng gọi `tra_hang` như hỏi giá. Hỏi chiều dài mà chưa nói mã thì hỏi mã. Chất vải, form ghi ở ô Thông số cũng trả lời được.
- **Số đo**: nói cả hai số, ví dụ "size S đo ngang 31-32 cm, cả vòng khoảng 62-64 cm ạ". Chiều dài giữ nguyên, không nhân 2.
- **Khách đưa số đo người** ("eo 68 mặc size gì"): bot chỉ đọc số đo của quần, không tự chọn size. Shop có ghi cách chọn ở ô "Bảng size" thì theo đó, không thì báo nhân viên.
- **Thiếu thông tin** (chiều dài, vòng mông, size không có trong bảng, `chuaRoSize`, mã không ghi tên): nói "em chưa có thông tin này, em sẽ báo lại anh/chị sớm nhất có thể ạ", và luôn báo nhân viên kèm mã và điều khách hỏi, để có người trả lời thật. Không đoán. Bot hứa "báo lại" mà quên báo nhân viên thì bị nhắc gọi, như với câu có chữ "nhân viên".
- **Hàng lỗi**: lượt đầu xin lỗi, hỏi mã hàng và lỗi gì, nói rõ em chưa xem được ảnh nên nhờ tả bằng chữ; lượt này chưa nhắc tới nhân viên. Có đủ thì nói theo ô "Đổi trả" nếu shop đã điền và báo nhân viên kèm mã, lỗi. Khách không trả lời được mã hay bực thì báo luôn. Không tự hứa đổi hay hoàn tiền.
- **Mặc cả**: nhắc lại đúng giá và khuyến mãi đang có, không tự giảm, không gợi ý là có thể bớt. Khách vẫn xin bớt thì báo nhân viên kèm mã và mức khách muốn.

Hàng lỗi và mặc cả là quy tắc trong lời nhắc, không thêm API. Quy tắc hiện có bảo gọi nhân viên ngay khi khách khiếu nại hoặc xin giảm giá, nên phải **sửa câu đó**, không chỉ thêm câu mới bên dưới.

## Không làm

Bot tự giảm giá; bot tự lập phiếu trả hàng; số đo riêng cho từng mã; gửi ảnh; tự báo nhân viên khi khách chỉ gửi ảnh hàng lỗi mà không nhắn chữ nào (vẫn trả câu có sẵn như bây giờ).

## Người lập trình tự quyết

- Mọi số hiển thị cho khách do server tạo; bảng mặc định và luật kiểm số đo nằm ở `local/botcf.mjs`, dùng chung cho hai API.
- Cập nhật **bot trước, app sau**: bot mới gặp app cũ (thiếu trường) thì coi như chưa có thông tin. Chiều ngược lại không an toàn vì bot cũ chuyển nguyên trường mới cho AI khi chưa có quy tắc dùng.
- Kiểm bằng `npm test`, `pytest` trong `zalo_bot/`, ca giao diện `BZ-` cho bảng số đo, ca hai lượt cho hàng lỗi và mặc cả, và thử hỏi AI thật từng câu trong danh sách trước khi báo xong.
