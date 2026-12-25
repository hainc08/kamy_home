# Hướng thiết kế Kamyhome

Bản đề xuất ngày 25/12/2026, **chờ duyệt**. Xem mẫu ở [mockups/index.html](mockups/index.html). Giá trị gốc ở [mockups/tokens.css](mockups/tokens.css).

## 1. Hướng chung

Người dùng giả định: chủ shop và nhân viên kho, bán hàng, dùng điện thoại đứng cạnh kệ hàng là chính; kế toán và quản lý dùng máy tính. Vì vậy:

- **Số và tên hàng là thứ nổi nhất.** Khung, viền, menu lùi lại.
- **Nền trắng, chia bằng đường kẻ và khoảng trắng.** Không bọc mọi thứ vào thẻ.
- **Mỗi màn chỉ có một nút tô màu**, là việc hay làm nhất ở màn đó.
- **Màu đỏ, vàng, xanh lá chỉ nói trạng thái**, luôn kèm chữ.

## 2. Màu

| Token | Giá trị | Dùng cho |
| --- | --- | --- |
| `--ac` | `#1a56b8` xanh chàm | Nút chính, mục đang chọn, liên kết, viền focus |
| `--ac-dam` | `#123f8a` | Nút chính khi rê chuột |
| `--ac-nhat` | `#e9f0fc` | Nền mục đang chọn, ô đã có số |
| `--dam` | `#12233d` | Nền menu trái, thanh đầu điện thoại, trang đăng nhập |
| `--nen`, `--nen-2` | `#ffffff`, `#f5f6f7` | Nền trang; nền ảnh trống, rê chuột |
| `--vien`, `--vien-dam` | `#dde1e6`, `#7f8894` | Đường chia; viền nút và ô nhập |
| `--chu`, `--chu-2` | `#1a1d21`, `#555d68` | Chữ chính, chữ phụ |
| `--tot` | `#1b6b3a` | Đã trả đủ, đã xong |
| `--canh` | `#855000` | Sắp hết, đang chờ, cần xem |
| `--loi` | `#b3261e` | Còn nợ, hết hàng, nhập sai |

- Trang xem có 4 bảng màu để chọn: xanh chàm (mặc định), hồng thương hiệu, xanh cổ vịt, than chì. Hồng nằm gần đỏ báo lỗi nên dễ lẫn hơn ba màu kia.
- Điểm nhấn: khung menu nền đậm, số liệu chính cỡ lớn, vạch đậm đầu mỗi khối, trạng thái có nền nhạt cùng màu, nút chính tô đặc. Không dùng gradient hay bóng trang trí.
- Cài đặt "Màu giao diện" 8 màu vẫn giữ: người dùng chọn màu nào thì thay `--ac*`.
- Không dùng `light-dark()`, `color-mix()` để chạy được trên iOS 16.

## 3. Chữ

Một họ: **Be Vietnam Pro**, tự lưu trong dự án, dự phòng `"Segoe UI", Roboto, Arial`. Không dùng `system-ui`.

| Cỡ | Dùng cho |
| --- | --- |
| 24px, đậm 600 | Tên màn trên máy tính |
| 20px, đậm 600 | Số tồn chính, logo |
| 18px, đậm 600 | Tên màn trên điện thoại, tên khối |
| 16px | Nội dung, nút, mọi ô nhập |
| 14–15px | Chữ phụ, nhãn ô, mục menu, ô bảng |
| 13px | Nhỏ nhất: chữ thanh dưới, "còn n" |

Ba độ đậm: 400, 500, 600. Số trong cột dùng chữ số đều bề rộng (`tabular-nums`), căn phải, không xuống dòng. Khi người dùng chọn cỡ To, Rất to, cả thang tăng theo.

## 4. Khoảng cách, bo góc, đường viền

- Khoảng cách: 4, 8, 12, 16, 24, 32px. Giữa hai khối lớn 24px. Lề trang 16px (điện thoại), 24px (máy tính bảng), 32px (máy tính).
- Bo góc: 6px cho nút và ô, 8px cho bảng trượt và khung báo việc. Không quá 8px.
- Bóng đổ: chỉ ở menu xổ xuống, để tách khỏi nội dung bên dưới.
- Không hiệu ứng chuyển động trang trí.

## 5. Bố cục theo bề rộng

| Bề rộng | Bố cục |
| --- | --- |
| dưới 640px | Một cột. Thanh đầu 56px, thanh dưới 5 mục. Bảng thành danh sách, bộ lọc thành ô chọn |
| 640–1023px | Vẫn thanh dưới. Danh sách hai dòng, số liệu hai cột |
| từ 1024px | Menu trái 248px, thanh đầu chứa Nơi làm việc. Bảng số lượng dạng − ô + xếp ngang từ 1240px, đơn hàng dạng bảng từ 1280px |

Nội dung rộng tối đa 1.240px. Không cuộn ngang toàn trang từ 320 đến 1920px.

**Trang chủ:** việc cần xử lý, bốn số chính, lưới mọi module chia sáu nhóm (người dùng chọn ngày 25/12/2026). Người không có quyền thì ô đó ẩn, nhóm hết ô thì ẩn cả nhóm. Màn Kho chỉ còn hàng, tồn và Theo dõi vải.

**Menu điện thoại:** Trang chủ, Kho, Lập phiếu, Đơn hàng, Thêm. "Lập phiếu" mở 6 loại phiếu và Chi tiết hàng tồn kho; "Thêm" chứa Khách và phần còn lại, chia nhóm. Người không có quyền thì mục đó ẩn, thanh dưới lấy mục kế tiếp người đó được dùng. Phần Bán vải giữ menu riêng.

## 6. Quy tắc từng thành phần

| Thành phần | Quy tắc |
| --- | --- |
| Nút | Cao tối thiểu 44px. Ba loại: chính (tô màu, mỗi màn một), thường (viền), chữ (việc phụ). Nút xóa, hủy phiếu là nút thường chữ đỏ, luôn qua hộp hỏi |
| Nút chỉ có icon | 44×44px, có tên đọc được cho trình đọc màn hình và chú thích khi rê chuột |
| Ô nhập | Cao 44px, chữ 16px, nhãn nằm trên ô, không dùng gợi ý mờ thay nhãn. Sai thì viền đỏ 2px và câu báo ngay dưới ô |
| Ô lệnh, tìm kiếm | Đính kèm, ô chữ, nói trong một khung; nút gửi bên phải. Câu gợi ý ngắn đủ hiện ở 375px |
| Bảng số lượng màu × size | Điện thoại giữ bố cục CR-052: màu bên trái, mỗi size một cột, + trên, − dưới. Trên 5 size thì xuống dòng. Nút −1, +1 thay ◀ ▶, vẫn là bớt hoặc thêm 1 cho mọi size. Vượt tồn thì viền đỏ, ghi "còn 3, vượt 2" |
| Danh sách, bảng | Cả dòng bấm được. Dòng một là tên và tiền, dòng hai là loại, ngày, trạng thái. Tên dài xuống dòng, không cắt; tiền không bao giờ xuống dòng |
| Tab, bộ lọc | Máy tính: tab gạch chân hoặc nhóm nút liền. Điện thoại: ô chọn. Luôn thấy đang lọc gì và còn bao nhiêu dòng |
| Trạng thái | Chấm màu kèm chữ, nền nhạt cùng màu |
| Số liệu tổng | Dải có vạch chia, không phải thẻ. Mỗi số bấm vào ra chi tiết như hiện nay |
| Bảng trượt | Điện thoại trượt từ đáy, tối đa 86% chiều cao. Máy tính là hộp giữa màn, rộng 520px cho form, 760px cho chi tiết có bảng. Tên và nút đóng luôn thấy; nút lưu dính đáy |
| Hộp hỏi | Tiêu đề nói rõ việc ("Hủy phiếu bán 24.825.000 đ?"), hai nút ghi tên hành động |
| Nút đầu màn trên điện thoại | Nút chính đứng trước. Có hơn hai nút phụ thì gom vào "Việc khác" |
| Menu gom nút | Chỉ gom việc ít dùng. Ở Kho: 8 nút sản xuất của mỗi mã vào nút "Sản xuất"; Bán, Nhập, Sắp hàng, Sửa để ngoài |
| Icon | Lucide, nét 1,75, cỡ 20px. Không emoji, kể cả biểu tượng công đoạn tự tạo |
| Thông báo nổi | Trên thanh dưới, có nút đóng, lỗi thì không tự mất |

## 7. Trạng thái

- **Đang tải:** khung chờ màu xám đúng hình danh sách; lúc mở app vẫn dùng màn chờ hiện có.
- **Trống:** một câu nói vì sao trống và một nút để làm tiếp.
- **Lỗi:** nói việc gì hỏng và cách làm lại, giữ nguyên dữ liệu đang gõ.
- **Dữ liệu dài:** mỗi mockup dùng ít nhất một tên công ty dài và số tiền hàng tỷ.

Mẫu của ba trạng thái đang tải, trống, lỗi nằm ở màn A8.

## 8. Dễ dùng cho mọi người

Chữ thường tương phản tối thiểu 4,5:1. Viền ô nhập tối thiểu 3:1. Đi bằng bàn phím thấy viền focus 3px. Không dùng riêng màu để báo ý nghĩa.

## 9. Đã đổi vị trí so với bản hiện tại

Không bỏ chức năng nào ở 3 màn mẫu, nhưng một số thứ nằm chỗ khác:

| Hiện nay | Trong mockup |
| --- | --- |
| 16 nút nhóm ở trang chủ | Lưới module ở Trang chủ, kèm menu trái (máy tính), Lập phiếu và Thêm (điện thoại) |
| Danh sách mã, chi tiết tồn, Theo dõi vải ở trang chủ | Màn Kho |
| Nút Tạo công đoạn, số từng công đoạn ở trang chủ | Khu vực sản xuất: Tổng quan |
| Thanh tab Nhập, Bán, Trả… trên điện thoại | Ô chọn Loại phiếu |
| 4 ô "đã hết hàng, dưới 50, dưới 100, sắp hết" | Bộ lọc của danh sách Mã hàng |
| 8 nút sản xuất trên mỗi mã | Nút "Sản xuất" mở ra |

## 10. Xem, sửa và đo lại

- `node design/src/build.mjs` dựng lại mọi màn và trang xem.
- `bash design/src/chup-het.sh do` đo 15 bề rộng (tràn ngang, thò lề, vùng chạm, cỡ chữ, tương phản, bo góc); `anh` chụp 375, 768, 1440px; `mau` đo tương phản ba bảng màu còn lại.
- Nội dung các màn nằm ở `design/src/man/a.txt` đến `h.txt`, mỗi màn mở đầu bằng `=== slug|Tên|mục menu|kiểu|màn cha|tên trong mục lục`.

| Đầu dòng | Ra thành |
| --- | --- |
| `dau`, `nut`, `chan` | Nút ở đầu màn, trong thân, dính đáy. `[*Chính]`, `[-Xóa]`, `[+ Thêm>slug]` |
| `#`, `##`, `p`, `P`, `p!`, `p?`, `p+` | Tiêu đề khối, tiêu đề nhỏ, chữ phụ, chữ thường, khung cảnh báo, lỗi, tốt |
| `so`, `kv` | Dải số liệu, cặp nhãn và giá trị (`*` là số chính) |
| `o`, `o1`, `tich`, `chon`, `tab`, `ky`, `lenh` | Ô nhập hai cột, một cột, ô tích, nhóm chọn, tab, kỳ, ô lệnh AI |
| `b`, `|`, `|=` | Đầu bảng, dòng, dòng tổng. `<giá trị>` là ô nhập |
| `- ` | Dòng danh sách: tên, phụ, số, trạng thái (`t:` tốt, `c:` chờ, `l:` lỗi), nút |
