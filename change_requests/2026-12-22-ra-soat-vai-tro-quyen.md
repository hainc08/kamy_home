# CR-031: Rà soát vai trò và quyền cho đủ từng vị trí

- Ngày yêu cầu: 22/12/2026 (khách đánh số "25", câu thứ hai)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: `docs/spec/00` mục 3, `07` mục 7.4
- Trạng thái dev: Đã merge vào dev — commit 2607f71, ngày 23/12/2026 (vai trò Cửa hàng chi nhánh, quyền `b_in` làm cùng CR-009)
- Liên quan: CR-003 (tài khoản), CR-009 và mục 25 (vai trò Cửa hàng chi nhánh), CR-023 (bật tắt quyền Chủ shop), CR-024 mục 7 (server chặn quyền Bán hàng, Thủ kho), CR-025, CR-027, CR-029

## Yêu cầu (nguyên văn)

> Phần phân quyền kt bổ sung thêm cái vai trò còn thiếu của từng vị trí sao cho đầy đủ nhất

## Hiện tại (đọc từ code)

- Vai trò: Admin, Chủ shop, Bán hàng, Thủ kho, Nhân viên cắt, Nhân viên giao.
- 31 quyền tích được. Server mới chặn từng quyền của Chủ shop; với Bán hàng, Thủ kho phần lớn chỉ ẩn trên màn hình (CR-024 mục 7 sẽ sửa).
- Thiếu chỗ tích cho việc mới hoặc việc đang gộp chung:
  - `i_edit` gộp cả "ghi vốn, chi phí" lẫn "NVL, vải, tồn đầu kỳ": muốn Thủ kho nhập vải thì phải cho cả quyền ghi chi phí.
  - Chưa có quyền riêng cho: giao việc cắt, giao hàng; kiểm kê; xem Kết sổ, Tồn quỹ; sửa giá bán; rút tiền (CR-025); duyệt phiếu sắp hàng thành phiếu bán (CR-027); xóa danh mục (CR-029); nhập hàng ở chi nhánh (CR-009 câu 9.3).

## Đề xuất

### Vai trò (bộ quyền mẫu, tạo xong vẫn bỏ tích từng quyền được)

| Vai trò | Dùng cho | Mới? |
| --- | --- | --- |
| Admin | Chủ phần mềm | Có sẵn |
| Chủ shop | Quản lý cửa hàng chính và mọi chi nhánh | Có sẵn |
| Bán hàng | Nhân viên bán ở cửa hàng chính hoặc một chi nhánh | Có sẵn |
| Thủ kho | Nhập, xuất, kiểm kê, chuyển hàng, giao việc | Có sẵn |
| Cửa hàng chi nhánh | Tài khoản của một chi nhánh, chạy như một shop riêng (CR-009); xem được báo cáo, chi phí, lãi của chính chi nhánh mình, chủ bỏ tích được (khách chốt 22/12/2026) | **Mới** |
| Quản lý sản xuất | Vải, NVL, phiếu cắt, xưởng, công đoạn; không thấy bán hàng, lãi | **Mới** |
| Kế toán | Thu chi, công nợ, tồn quỹ, kết sổ, báo cáo; không sửa kho, phiếu | **Mới** |
| Nhân viên cắt | Chỉ phiếu cắt của mình (CR-011) | Có sẵn |
| Nhân viên giao | Đơn được giao, tìm mã, phiếu sắp hàng không giá (CR-027) | Có sẵn |

### Quyền thêm

| Khóa | Nhãn | Tách từ |
| --- | --- | --- |
| `f_edit` | Vải, NVL: tạo mã, nhập, xuất, tồn đầu kỳ | `i_edit` |
| `j_give` | Giao việc cắt, giao hàng | Thủ kho có sẵn |
| `s_count` | Kiểm kê, điều chỉnh tồn | `p_edit` |
| `s_price` | Sửa giá bán trên phiếu, bán dưới giá vốn | mới |
| `s_pickok` | Duyệt phiếu sắp hàng thành phiếu bán | `s_out` |
| `y_fund` | Xem Tồn quỹ, Kết sổ | `r_view` |
| `y_draw` | Rút tiền (CR-025) | mới |
| `d_del` | Xóa danh mục chưa phát sinh (CR-029) | `k_del`, `p_del` |
| `b_in` | Nhập hàng NCC ở chi nhánh (CR-009 câu 9.3) | mới |

Mọi quyền chặn ở server, không chỉ ẩn nút. Tài khoản cũ được bật quyền mới theo quyền cũ đang có (ví dụ có `i_edit` thì có `f_edit`), không ai mất việc đang làm.

## Ảnh hưởng số liệu

Không đổi công thức. Chỉ đổi ai được bấm nút nào.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Bộ quyền mẫu của vai trò mới | Như bảng trên | Khách nhờ bổ sung cho đủ; tích lại được từng tài khoản |
| Kế toán có thấy lãi | Có (`r_profit`), bỏ tích được | Công việc kế toán cần |
| Tài khoản cũ | Giữ nguyên việc đang làm được | Không ai bị chặn đột ngột |
| Vai trò Cửa hàng chi nhánh, quyền `b_in` | Làm cùng CR-009 | Server chưa lọc dữ liệu theo chi nhánh; mở trước thì chi nhánh thấy số của cả shop |
| Rút tiền `y_draw` | Chỉ Chủ shop tích được | Giữ đúng CR-025 |
| `d_del` | Áp cho vải, NVL, NCC vải, xưởng; khách, đơn vị vận chuyển vẫn theo `k_del` | Đã có quyền xóa khách riêng |
| `y_fund` | Ẩn màn Tồn quỹ, Kết sổ | Số do trình duyệt tính từ thu chi; thu chi, vốn vẫn do server lọc như trước |
| Trả NCC vải, NVL | Theo `i_edit` | Là chi tiền, không phải nhập vải |
| Không có `s_price` | Vẫn bán được đúng giá tự điền | Nhân viên bán không bị kẹt |

## Đã làm

- Vai trò Quản lý sản xuất, Kế toán ở màn Nhân viên, kèm bộ quyền mẫu.
- 8 quyền mới: `f_edit`, `j_give`, `s_count`, `s_price`, `s_pickok`, `y_fund`, `y_draw`, `d_del`. Tài khoản cũ suy theo quyền đang có.
- Server chặn từng quyền (trừ `y_fund` như bảng trên); giá bán khác giá tự điền khi không có `s_price` thì trả 422.
- Quản lý sản xuất: server không gửi thu chi, vốn, trả nợ vận chuyển, kết sổ xuống máy.
- Test: `test/quyen.test.mjs`, giao diện `QS-01` đến `QS-04`.
