# Kamyhome — Đặc tả yêu cầu phần mềm (SRS)

Phiên bản: 2.0 | Cập nhật: 25/12/2026, khớp bản trên trang dev (CR-001 đến CR-061) | Bản đầu: 18/12/2026
Nguồn: prototype `index.html` bản 1797494027-ea2c (khách hàng tự làm trên Claude), spec IT `docs/data/kamyhome-spec-trien-khai.md`, thiết kế `docs/superpowers/specs/2026-12-18-kamyhome-local-hostinger-design.md`.

## Bộ tài liệu

| File | Nội dung |
| --- | --- |
| `00-tong-quan.md` (file này) | Giả định, mục tiêu, phạm vi, vai trò và ma trận quyền, luồng liên module, phi chức năng, lộ trình, rủi ro, câu hỏi mở |
| `01-kho-phieu.md` | Mã hàng, kho, phiếu nhập/xuất, sửa/hủy phiếu, phiếu sắp hàng, đơn hàng, in |
| `02-khach-cong-no.md` | Khách/NCC, nợ đầu kỳ, công nợ, thanh toán, chứng từ |
| `03-san-xuat-nvl.md` | Sản xuất theo công đoạn, phiếu cắt, trở hàng, vải và NVL |
| `04-chi-nhanh-von.md` | Chi nhánh, chi phí/đầu tư/vốn, lương, đầu kỳ |
| `05-bao-cao.md` | Báo cáo, công thức, kết sổ |
| `06-he-thong.md` | Nhân viên và quyền, mật mã, bàn giao, nhật ký, sao lưu, cài đặt, AI |
| `07-du-lieu.md` | Mô hình dữ liệu, ERD, lưu trữ MySQL |

**Nguyên tắc đọc:** hành vi của prototype là chuẩn nghiệm thu, trừ những chỗ khách đã yêu cầu đổi (ghi kèm mã CR; bảng tra ở §14). Chỗ nào prototype có vẻ sai được ghi là **[LỆCH]** và đưa vào Câu hỏi còn mở; người làm giữ nguyên hành vi prototype cho tới khi khách chốt. Mã US, BR, NFR là định danh để viết test và ticket.

## 0. Giả định

| # | Giả định | Hệ quả nếu sai |
| --- | --- | --- |
| G1 | Một doanh nghiệp (một "shop"), một kho tổng, 0–10 chi nhánh. Không đa doanh nghiệp. | Nếu cần nhiều shop trên một server phải thêm khóa `tenant` vào mọi bảng. |
| G2 | ≤ 30 người dùng, ≤ 10 người online cùng lúc; ≤ 3.000 mã hàng; ≤ 200.000 bản ghi tổng. | Kiến trúc nạp toàn bộ dữ liệu vào trình duyệt (G6) sẽ chậm; phải phân trang và chuyển tính toán lên server. |
| G3 | Ngôn ngữ chính tiếng Việt; tiếng Anh, tiếng Trung là bản dịch giao diện. | — |
| G4 | Không xuất hóa đơn GTGT, không tính thuế trong app; "hóa đơn" là phiếu bán in K80/K58. | Nếu cần HĐĐT phải thêm module thuế (xem §8). |
| G5 | Lương nhân viên gồm chấm công, tăng ca, ứng lương, trả theo tháng (CR-077); không BHXH, thuế TNCN. | Nếu cần bảng lương đầy đủ là dự án con riêng. |
| G6 | Đợt 1 giữ kiến trúc prototype: toàn bộ dữ liệu tải về trình duyệt, nghiệp vụ tính ở trình duyệt, server lưu tài liệu JSON (hướng A). | Quyền ghi kiểm ở server; quyền xem của nhân viên cửa hàng chính phần lớn vẫn chỉ ẩn trên màn hình (R1). |
| G7 | Tên trường giữ nguyên camelCase của prototype (`minStock`, `costLock`…) thay vì snake_case, để dữ liệu khách xuất ra nạp thẳng được. | Đổi tên = phải viết lớp chuyển đổi. |
| G8 | Tiền VND số nguyên; số lượng được phép lẻ tới 3 chữ số thập phân (vải theo m, NVL). | — |
| G9 | Múi giờ Asia/Ho_Chi_Minh; thời gian lưu epoch ms; hiển thị dd/MM/yyyy. | — |
| G10 | Hosting Hostinger (Node.js + MySQL 8); truy cập qua HTTPS bằng trình duyệt điện thoại và máy tính. | — |

## 1. Tổng quan và mục tiêu

**Bối cảnh.** Chủ shop quần áo có xưởng may riêng đang quản lý bằng prototype chạy trên claude.ai: phụ thuộc tài khoản Claude, không có tên miền riêng, không tự quản được dữ liệu, giới hạn bởi nền tảng. Nghiệp vụ trong prototype đã được khách dùng thật và duyệt.

**Mục tiêu đo được.**

| # | Mục tiêu | Đo bằng |
| --- | --- | --- |
| M1 | Chạy ngoài claude.ai trên tên miền riêng, dữ liệu ở MySQL của khách | App mở được ở domain riêng, không gọi tới claude.ai |
| M2 | Số liệu giống hệt prototype | Với cùng dữ liệu nhập vào: số mã, tổng tồn, công nợ từng khách, tồn quỹ, lãi lỗ 1 tháng mẫu khớp 100% |
| M3 | Chuyển hết dữ liệu cũ | `counts` trong file xuất = số bản ghi nhập vào, từng nhóm |
| M4 | Nhiều máy dùng đồng thời | Thay đổi ở máy A hiện ở máy B ≤ 2 giây (mạng 4G); 2 máy bán cùng mã không làm sai tồn |
| M5 | Nhân viên đăng nhập không cần tài khoản Claude | Đăng nhập bằng tài khoản + mật khẩu do Admin, Chủ shop cấp |

## 2. Phạm vi

**Có làm (đợt 1 — giữ nguyên chức năng prototype):** Kho và mã hàng · Phiếu nhập/xuất/trả · Phiếu sắp hàng · Đơn hàng và in · Khách/NCC và công nợ · Thanh toán và chứng từ · Sản xuất theo công đoạn · Phiếu cắt, trở hàng · Vải và NVL · Chi nhánh · Chi phí, đầu tư, vốn, chi lương · Đầu kỳ · Báo cáo · Nhân viên và phân quyền · Mật mã thao tác · Bàn giao (chat, thông báo) · Nhật ký hủy xóa · Sao lưu/khôi phục · Cài đặt, đa ngôn ngữ · Trợ lý AI · Tiện ích nghe nhạc.

**Có làm (đợt 1 — phần mới thay claude.ai):** đăng nhập bằng tài khoản, mật khẩu · server Node.js + MySQL · đồng bộ thời gian thực · lưu ảnh · AI qua server · công cụ nạp dữ liệu cũ · deploy Hostinger.

**Có làm (theo yêu cầu khách, CR-001 đến CR-061):** giao việc và trang riêng cho Nhân viên cắt, Nhân viên giao · chuyển hàng hai bên xác nhận · chi nhánh như cửa hàng riêng · giá lẻ, giá buôn, nhớ giá theo khách · nhập bằng tệ · đơn vị vận chuyển và cước · đối chiếu thừa, thiếu · mật mã và lý do, lịch sử chỉnh sửa · kiểm quyền ở server · phần Bán vải. Bảng tra ở §14.

**Không làm đợt này:** viết lại giao diện · chuyển nghiệp vụ tính tồn, công nợ, báo cáo lên server · hóa đơn điện tử, thuế · bảng lương/BHXH · app di động gốc · đa doanh nghiệp · tải hàng loạt ảnh cũ từ claude.ai · sửa các điểm [LỆCH] khi khách chưa chốt.

## 3. Vai trò và phân quyền

### 3.1 Loại người dùng

| Vai trò | Khóa | Ai tạo | Phạm vi |
| --- | --- | --- | --- |
| Admin | email trong `OWNER_EMAILS` | IT, bằng lệnh `reset-password.mjs` | Toàn quyền + việc riêng (§3.3) |
| Chủ shop | `shop` | Admin | Đủ quyền ở §3.2 (Admin tắt được từng quyền), tạo và quản lý tài khoản Member, giao việc, xem lịch sử thay đổi. Không đụng tài khoản Admin, Chủ shop khác; không làm việc ở §3.3 |
| Bán hàng | `sales` | Admin, Chủ shop | Theo quyền được tích (§3.2) |
| Cửa hàng chi nhánh | `branch` | Admin, Chủ shop | Vào thẳng màn chi nhánh được chọn (bắt buộc chọn khi tạo); chỉ dữ liệu chi nhánh đó và số tồn cửa hàng chính (`04` §4.1b) |
| Thủ kho | `stock` | Admin, Chủ shop | Theo quyền được tích (§3.2), cộng giao việc cắt và giao hàng |
| Quản lý sản xuất | `prod` | Admin, Chủ shop | Vải, NVL, phiếu cắt, xưởng, công đoạn, giao việc (CR-031). Không thấy bán hàng, công nợ khách, chi phí, lãi; server không gửi thu chi, vốn xuống máy |
| Kế toán | `acct` | Admin, Chủ shop | Thu chi, công nợ, chi phí, Tồn quỹ, Kết sổ, báo cáo, lãi (CR-031). Không sửa kho, phiếu |
| Nhân viên cắt | `cut` | Admin, Chủ shop | Chỉ phiếu cắt được giao cho mình (`03` §3.8) |
| Nhân viên giao | `ship` | Admin, Chủ shop | Chỉ đơn được giao cho mình (`03` §3.8) |
| Chỉ Bán vải | `fab` | Admin | Không vào Kamyhome, chỉ vào phần Bán vải với vai trò bên đó (`06` §6.12, CR-037) |

Bảy vai trò từ Bán hàng đến Nhân viên giao gọi chung là Member. Vai trò ở phần Bán vải là trường riêng (`accounts.vai`), chỉ Admin đặt. Bán hàng, Thủ kho được gán vào một chi nhánh thì chỉ thấy chi nhánh đó. `admin` trong code app = Admin hoặc Chủ shop: chỉ họ thấy menu Nhân viên.

### 3.2 Quyền chi tiết và vai trò mẫu

Bảng dưới là quyền **mẫu** lúc tạo tài khoản, lấy từ `TEMPLATE` ở `local/accounts.mjs`; sau đó tích thêm, bỏ bớt từng quyền được. ✔ có, — không. Nhân viên cắt, Nhân viên giao không dùng bảng này.

| Nhóm | Khóa | Nhãn | Chủ shop | Bán hàng | Thủ kho | Quản lý sản xuất | Kế toán | Cửa hàng chi nhánh |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kho | p_view | Xem kho (luôn bật) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
|  | p_add | Thêm mã | ✔ | — | ✔ | — | — | — |
|  | p_edit | Sửa mã | ✔ | — | ✔ | — | — | — |
|  | p_del | Dừng kinh doanh mã (CR-016; prototype: Xóa mã) | ✔ | — | ✔ | — | — | — |
|  | p_cost | Xem giá vốn | ✔ | ✔ | — | — | ✔ | — |
| Nhập | s_in | Nhập hàng | ✔ | — | ✔ | — | — | — |
|  | s_ret | Nhận khách trả | ✔ | — | ✔ | — | — | ✔ |
| Bán | s_out | Bán hàng | ✔ | ✔ | ✔ | — | — | ✔ |
|  | s_rets | Trả hàng NCC | ✔ | ✔ | ✔ | — | — | ✔ |
|  | s_pick | Tạo phiếu sắp hàng | ✔ | ✔ | ✔ | — | — | ✔ |
| Sản xuất | m_view | Xem khu vực sản xuất | ✔ | — | ✔ | ✔ | ✔ | — |
|  | m_edit | Ghi phiếu may, giặt, hoàn thiện | ✔ | — | ✔ | ✔ | — | — |
|  | m_done | Nhập hàng hoàn thiện về kho | ✔ | — | ✔ | ✔ | — | — |
|  | m_pay | Tiền công xưởng (xem, trả) | ✔ | — | — | ✔ | ✔ | — |
| Chi phí | i_view | Xem vốn, chi phí, giá thành | ✔ | — | — | — | ✔ | — |
|  | i_edit | Ghi vốn, chi phí, lương, trả NCC vải, NVL | ✔ | — | — | — | ✔ | — |
|  | l_cong | Chấm công nhân viên (CR-077), không kèm số tiền lương | ✔ | — | ✔ | — | ✔ | — |
| Khách/NCC | k_view | Xem | ✔ | ✔ | — | — | ✔ | ✔ |
|  | k_edit | Thêm, sửa | ✔ | — | — | — | ✔ | ✔ |
|  | k_del | Xóa | ✔ | — | — | — | — | — |
|  | k_pay | Thu, chi tiền | ✔ | — | — | — | ✔ | ✔ |
| Đơn hàng | o_view | Xem đơn | ✔ | ✔ | ✔ | — | ✔ | ✔ |
|  | o_edit | Sửa phiếu | ✔ | ✔ | ✔ | — | — | ✔ |
|  | o_cancel | Hủy phiếu | ✔ | — | — | — | — | ✔ |
|  | y_del | Xóa khoản thu chi | ✔ | — | — | — | — | ✔ |
| Báo cáo | r_view | Xem báo cáo | ✔ | — | — | — | ✔ | ✔ |
|  | r_profit | Xem lợi nhuận | ✔ | — | — | — | ✔ | ✔ |
| Bàn giao | c_view | Xem | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
|  | c_send | Nhắn | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Tiện ích | x_pdf | Xuất PDF | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
|  | x_tem | In tem | ✔ | ✔ | ✔ | ✔ | — | ✔ |
|  | x_ai | Dùng AI | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Chi nhánh | t_ok | Xác nhận chuyển hàng, đơn giao (`04` §4.1a) | ✔ | — | — | — | — | — |
| Chi nhánh | b_price | Đổi giá bán ở chi nhánh (`01` BR-PH-20) | ✔ | ✔ | ✔ | — | — | ✔ |
| Chi nhánh | b_in | Chi nhánh nhập hàng nhà cung cấp (`04` §4.1c); chỉ có tác dụng với người thuộc một chi nhánh và Admin, Chủ shop | ✔ | — | — | — | — | — |
| Tách ra ở CR-031 | f_edit | Vải, NVL, định mức: tạo mã, nhập, xuất; tồn đầu kỳ | ✔ | — | — | ✔ | — | — |
|  | j_give | Giao việc cắt, giao hàng | ✔ | — | ✔ | ✔ | — | — |
|  | s_count | Kiểm kê, sửa số tồn | ✔ | — | ✔ | — | — | — |
|  | s_price | Sửa giá bán trên phiếu | ✔ | ✔ | ✔ | — | — | ✔ |
|  | s_pickok | Chuyển phiếu sắp hàng thành phiếu bán | ✔ | ✔ | ✔ | — | — | ✔ |
|  | y_fund | Xem Tồn quỹ, Kết sổ | ✔ | — | — | — | ✔ | — |
|  | y_draw | Rút tiền (chỉ Chủ shop) | ✔ | — | — | — | — | — |
|  | d_del | Xóa xưởng, vải, NVL, NCC vải chưa phát sinh | ✔ | — | ✔ | ✔ | — | — |
| Quản trị | a_staff | Quản lý nhân viên | ✔ | — | — | — | — | — |
|  | h_view | Xem lịch sử chỉnh sửa, phiếu đã hủy, xóa, sửa (`06` §6.9, §6.10) | ✔ | — | — | — | — | — |

Mỗi tài khoản có một vai trò; tạo xong nhận quyền mẫu của vai trò đó, rồi chỉnh thêm từng quyền được. Chủ shop có đủ mọi quyền; Admin tắt được từng quyền của Chủ shop, tắt là mất ở cả app và server (CR-023). Admin luôn đủ quyền, không ai tắt được. `a_staff` đi theo vai trò Chủ shop, không tích tay được. Nhân viên cắt, Nhân viên giao không dùng bảng quyền này (`03` §3.8). Form tạo tài khoản mặc định chọn "Bán hàng".

**Mẫu của vai trò Cửa hàng chi nhánh (CR-009, CR-043):** bán, khách trả (`s_ret`), xóa khoản thu (`y_del`), sắp hàng, chuyển phiếu sắp thành phiếu bán, sửa giá bán, khách (xem, sửa, thu tiền), đơn hàng (xem, sửa, hủy), báo cáo và lợi nhuận của chi nhánh, bàn giao, tiện ích. Không có giá vốn, Nhập khác, sản xuất, vải.

**Tài khoản có trước CR-031** chưa có khóa mới thì theo quyền cũ (`SPLIT` ở `local/accounts.mjs`): `f_edit` theo `i_edit`; `l_cong` theo `i_edit` hoặc vai trò Thủ kho; `s_count` theo `p_edit`; `s_price` theo `s_out`; `s_pickok` theo `s_out` hoặc `s_in`; `y_fund` theo `r_view`; `d_del` theo `i_edit` hoặc `m_edit`; `j_give` theo vai trò Chủ shop, Thủ kho; `y_draw` là Chủ shop có `i_edit`. Không ai mất hay thêm việc.

**Quyền suy ra dùng trong các module:** `perm.partners` = k_edit ∨ k_del ∨ k_pay (cho phép thấy/sửa giá và tiền); `pv.partners` = k_view; `canType(t)`: in→s_in, ret→s_ret, out→s_out, rets→s_rets, pick→s_pick, prod→m_view, inv→i_view, khác→p_edit.

### 3.3 Việc chỉ Admin làm được

(Trong các file đặc tả khác, "chủ", "chủ shop làm được" ở các việc dưới đây nghĩa là Admin.)

Sao lưu, khôi phục · Xóa toàn bộ dữ liệu (thêm mật khẩu bảo mật) · Xóa tồn kho, xóa dữ liệu báo cáo để thử (CR-050) · Xuất Excel toàn bộ · Tải toàn bộ dữ liệu JSON · Đặt/đổi/quên mật mã thao tác và mật khẩu bảo mật · Tạo, sửa, đặt lại mật khẩu, bật tắt từng quyền của tài khoản Chủ shop · Đặt vai trò ở phần Bán vải (CR-037).

Cài đặt chung (`settings/app`: tên mục, tên shop, màu, ẩn mục) thì cả Admin và Chủ shop sửa được. Rút tiền, tồn quỹ đầu kỳ: Admin, Chủ shop.

### 3.4 Phạm vi dữ liệu

- Nhân viên chi nhánh chỉ thấy tồn, khách, phiếu, thu chi của chi nhánh mình và số tồn cửa hàng chính (`04` §4.1b). Server lọc, không chỉ ẩn trên màn hình (`07` §7.4, CR-009).
- Sửa phiếu: chỉ chủ hoặc chính người tạo (BR-PH-10). Xóa phiếu sản xuất/khoản trả: người tạo hoặc Toàn quyền.
- **Server kiểm:** đăng nhập; ba cấp Admin, Chủ shop, Member (§3.1); tài khoản và giao việc chỉ qua API riêng; Nhân viên cắt, Nhân viên giao chỉ đọc, ghi việc của mình; `pin`, `backups`, `secure`, tồn quỹ đầu kỳ chỉ Admin ghi; phần còn lại của `settings` theo bảng ở `07` §7.4. Bảng đầy đủ ở `07` §7.4. Với Chủ shop, server kiểm từng quyền ghi (`07` §7.4). Từ CR-024 mục 7, server kiểm từng quyền ghi cho cả Bán hàng, Thủ kho như Chủ shop (`local/rightcheck.mjs`); giá vốn mã chỉ đổi khi nhập hàng, sửa mã, sản xuất, giá thành, hủy phiếu; lưu công đoạn cần `m_edit`. Nhân viên không lập phiếu nào thì server không gửi thu chi (thiếu `k_view`), vốn (thiếu `i_view`), giá vốn (thiếu `p_cost`); người lập phiếu vẫn nhận giá vốn vì app tính giá vốn dòng phiếu trên máy. Rút tiền chỉ Admin, Chủ shop. Sửa, hủy, xóa thiếu mật mã và lý do thì server từ chối (`06` §6.3).
- **Xóa lịch sử chỉnh sửa:** Admin và Chủ shop (`06` §6.9).

## 4. Đặc tả module

Xem các file `01`–`06`. Mỗi module có: mục đích, luồng, user story + tiêu chí chấp nhận (Given/When/Then), màn hình, trường dữ liệu, trạng thái, quy tắc nghiệp vụ (BR).

## 5. Luồng liên module

Ngành của khách không có Báo giá; chuỗi chính là **Sản xuất → Kho → Bán → Công nợ/Thanh toán → Báo cáo**, cùng nhánh Chi nhánh.

```mermaid
flowchart LR
  NCCv[NCC vải/NVL] -->|matmv buy| NVL[(Vải, NVL)]
  NVL -->|vải trừ lúc báo cắt, NVL trừ lúc giao may, giao hoàn thiện| CAT[Báo cắt]
  CO[Phiếu cắt nháp] --> CAT --> X1[In thêu] --> X2[Nhà may] --> X3[Giặt] --> HT[Hoàn thiện]
  HT -->|done: moves in reason=prod| KHO[(Kho tổng)]
  NCCh[NCC hàng] -->|moves in| KHO
  PK[Phiếu sắp hàng] -->|chuyển thành| BAN
  SH[Trở hàng] -->|chia| PK
  KHO -->|moves out| BAN[Bán] --> CN[Công nợ khách]
  CN -->|payments in| TQ[Tồn quỹ]
  KHO -->|transfers, hai bên xác nhận → bmoves in| BR[(Chi nhánh)] -->|bmoves out| CNB[Công nợ khách CN]
  BR -->|back| KHO
  BR -->|wsh| X2
  X2 & X3 -->|tiền công| NX[Nợ xưởng] -->|mpay| TQ
```

| Bước | Dữ liệu chép sang | Thay đổi | Ai | Khi hủy/sửa ngược |
| --- | --- | --- | --- | --- |
| Mua vải/NVL | dòng NVL, giá → `matmv buy` | tồn NVL tăng, giá NVL bình quân lại, nợ NCC vải tăng | f_edit | xóa phiếu: hoàn tồn, giá |
| Báo cắt | mã, màu, SL → `mprod in` stage cat, `to=CUT` | trừ vải theo định mức (NVL trừ lúc giao may, giao hoàn thiện, CR-068); `cutords.status=done` | m_edit; Nhân viên cắt với phiếu của mình | xóa phiếu xưởng → hoàn NVL (`matAutoUndo`) |
| Giao/chuyển xưởng | mã, màu, SL, nơi nhận, giá công | số đang giữ của xưởng; tiền công khi xưởng trả | m_edit (+m_pay cho giá) | xóa bị chặn nếu hàng đã chuyển tiếp |
| Hoàn thiện về kho | màu × size → `moves in reason=prod` | tồn kho tăng, giá vốn | m_done | xóa phiếu done: trừ lại kho, xóa moves đi kèm |
| Sắp hàng → Bán | dòng hàng, khách, đơn giá → màn bán | pick `done`, `moveId` | s_pickok | hủy phiếu bán thì phiếu sắp hàng mở lại (CR-024) |
| Bán | dòng hàng, đơn giá, khách | tồn giảm, công nợ khách tăng; trả ngay → `payments` | s_out | hủy: hoàn tồn, xóa thanh toán đi kèm, ghi log |
| Thu tiền | số tiền, hình thức | công nợ giảm, tồn quỹ tăng | k_pay | xóa (y_del): ghi log |
| Chuyển chi nhánh | dòng hàng, phí | kho tổng giảm lúc gửi, tồn CN tăng khi hai bên xác nhận, phí → chi phí của chi nhánh | gửi: s_out hoặc s_in; xác nhận: `04` §4.1a | một bên xin hủy, bên kia đồng ý; đảo kho, xóa khoản phí |

Không có nhân viên phụ trách khách và không có hoa hồng trong prototype (Đề xuất mở rộng E4).

## 6. Mô hình dữ liệu

Xem `07-du-lieu.md`.

## 7. Yêu cầu phi chức năng

| Mã | Yêu cầu | Tiêu chí kiểm |
| --- | --- | --- |
| NFR-01 Xác thực | Tài khoản + mật khẩu ≥ 6 ký tự; sai 5 lần khóa 15 phút; băm scrypt có salt; phiên cookie HttpOnly, SameSite=Lax, Secure khi HTTPS, hạn 180 ngày; đăng xuất xóa phiên ở server | Cookie không đọc được từ JS; sai mật khẩu trả 401 |
| NFR-02 Tạo tài khoản | Không ai tự đăng ký; chỉ Admin, Chủ shop tạo. Bản chạy thật bắt buộc `KAMY_ENV=production`, `KAMY_SIGNUP=invite`, `OWNER_EMAILS`, `KAMY_DB=mysql`, `KAMY_DATA_DIR`; thiếu thì server không khởi động | Bỏ một biến → server báo lỗi cấu hình và dừng |
| NFR-03 Mật mã thao tác | PBKDF2-SHA256 150.000 vòng; 4–12 chữ số; server kiểm; sai 5 lần khóa 5 phút theo tài khoản; đúng thì 5 phút sau không hỏi lại mật mã, lý do vẫn ghi mỗi lần | Xem `06-he-thong.md` |
| NFR-04 Nhật ký | Mọi xóa (trừ xóa mềm) ghi bản sao vào `logs` (ai, khi nào, dữ liệu); sửa phiếu ghi `editedAt/editedBy`, nhiều loại có `hist` | Xóa một phiếu → có 1 dòng log khôi phục được |
| NFR-05 Sao lưu trong app | Danh sách ở Cài đặt gồm bản server tự tạo mỗi ngày, bản bấm tay, bản trước khi khôi phục, xóa toàn bộ, xóa công nợ | — |
| NFR-06 Sao lưu server | Server tự sao lưu 02:00 mỗi ngày ra file nén, giữ 30 ngày (CR-114); thư mục ảnh sao lưu hằng tuần. RPO ≤ 24 giờ, RTO ≤ 4 giờ | Khôi phục thử thành công trên máy local |
| NFR-07 Đồng thời | Ghi tồn kho có khóa ngắn theo mã (TTL 3 giây, thử 10 lần); update/merge làm ở server; ghi DB tuần tự; máy vừa ghi vẫn hiện ngay số máy khác gửi tới; hai máy cùng sửa một mã hoặc một khách thì ô người lưu sau không đổi giữ số mới của máy kia (CR-024) | 2 máy cùng bán 1 mã 10 lần → tồn đúng |
| NFR-08 Thời gian thực | Thay đổi đẩy qua SSE; mất kết nối tự nối lại trong 3 giây và chỉ tải phần đã lỡ (`06` §6.11b); hết phiên thì tải lại về form đăng nhập | M4 |
| NFR-09 Hiệu năng | Mở app (dữ liệu 50.000 bản ghi) ≤ 5 giây trên 4G; lưu một phiếu ≤ 1 giây; mở Báo cáo 30 ngày ≤ 3 giây trên điện thoại tầm trung | Đo bằng Chrome DevTools, throttling "Fast 4G" |
| NFR-10 Thiết bị | Màn hình 360–1920 px; Chrome Android ≥ 120, Safari iOS ≥ 16, Chrome/Edge máy tính. ≥ 900 px menu lên trên (giao diện mới CR-062: menu trái từ 1024 px, thanh dưới khi nhỏ hơn) | Checklist mục 8 spec IT |
| NFR-11 Ảnh | Ảnh thu nhỏ ≤ 1600 px, JPEG 0,85 trước khi tải; tối đa 30 MB/lần; chỉ thành viên xem được `/_blob/` | — |
| NFR-12 Riêng tư | Không index (`KAMY_NOINDEX=1`, robots Disallow) cho trang dev; khóa API AI chỉ ở server | Xem nguồn trang không có khóa |
| NFR-13 Bản nháp | Tự lưu nháp phiếu/form mỗi 1,5 giây trên máy, hết hạn 14 ngày | Tải lại trang → hỏi "Tiếp tục" |

## 8. Đặc thù Việt Nam

- Tiền: VND số nguyên, hiển thị `1.234.567 đ`; rút gọn "tr", "tỷ" ở ô số liệu.
- Ngày: dd/MM/yyyy; ô nhập ngày theo trình duyệt.
- Tìm kiếm không phân biệt dấu: chuẩn hóa NFD, bỏ dấu, đ→d, chữ thường — áp dụng cho mọi ô tìm.
- Giọng nói tiếng Việt (vi-VN) qua Web Speech API.
- Thuế GTGT, hóa đơn điện tử, BHXH/thuế TNCN: **không có trong phạm vi** (G4, G5). Nếu khách cần, mọi tỷ lệ và quy định phải [cần xác minh] với kế toán trước khi đặc tả.
- "PDF báo thuế (kèm ảnh)" ở Chứng từ chuyển khoản chỉ là bảng kê chứng từ, không phải tờ khai thuế.

## 9. Báo cáo và KPI

Xem `05-bao-cao.md`.

## 10. Lộ trình

Tình trạng 25/12/2026: MVP-1 xong; MVP-3 đã chạy ở trang dev, chưa dựng bản thật; MVP-2 có công cụ nạp, chưa chuyển dữ liệu thật; MVP-4 có mã, chờ khóa.

| Giai đoạn | Nội dung | Tiêu chí hoàn thành |
| --- | --- | --- |
| MVP-1 Local | Server + shim + MySQL Docker; đăng nhập; mọi màn chạy; AI tắt | Vòng thử ở thiết kế §"Kiểm tra xong" đạt; `index.html` không đổi |
| MVP-2 Dữ liệu | Công cụ nạp file JSON; đối chiếu số với prototype trên bản sao dữ liệu thật | M2, M3 đạt |
| MVP-3 Hostinger | Deploy, domain, HTTPS, biến môi trường, sao lưu server | M1, M4, M5 đạt; NFR-06 chạy |
| MVP-4 AI | `/api/ai` gọi Cloudflare Workers AI (CR-035); bật lại các nút AI | 8 điểm dùng AI ở `06-he-thong.md` chạy |
| GĐ2 | Chuyển tính tồn kho, công nợ, báo cáo lên server; đổi link claude.ai cứng | Theo ticket riêng |

## 11. Rủi ro

| # | Rủi ro | Khả năng | Tác động | Giảm thiểu |
| --- | --- | --- | --- | --- |
| R1 | Nhân viên cửa hàng chính rành kỹ thuật **xem** được số ngoài quyền (quyền ghi đã chặn ở server) | Thấp (nhân viên nội bộ) | Trung bình | Server đã bỏ thu chi, vốn, giá vốn với người không lập phiếu, và lọc hẳn với người chi nhánh, người cắt, người giao |
| R2 | Dữ liệu lớn làm app chậm vì nạp toàn bộ vào trình duyệt | Trung bình sau 1–2 năm | Trung bình | Theo dõi kích thước; GĐ2 phân trang |
| R3 | Số liệu lệch prototype do shim khác ngữ nghĩa Firestore (merge, update, thứ tự) | Trung bình | Cao | Test đối chiếu M2 trên dữ liệu thật trước khi chuyển |
| R4 | Ảnh cũ trên claude.ai không lấy được | Cao | Trung bình | Khách tải ảnh khi còn truy cập claude.ai; ô trống cho ảnh thiếu |
| R5 | Hostinger không giữ kết nối SSE lâu | Trung bình | Trung bình | Ping 25 giây; tự nối lại; dự phòng hỏi định kỳ |
| R6 | Link claude.ai cứng trong thư mời và Excel dẫn nhầm | Cao | Thấp | Ghi chú cho khách; GĐ2 sửa |
| R7 | Xung đột khi hai người sửa cùng một bản ghi ngoài tồn kho | Thấp | Thấp | Ghi sau thắng; `hist` giữ lịch sử |

## 12. Câu hỏi còn mở

| # | Câu hỏi | Người trả lời |
| --- | --- | --- |
| Q1 [LỆCH-01] | **Đã đóng 25/12/2026:** không còn tạo được tài khoản "Chỉ xem kho" (vai trò theo CR-003, CR-031), nên mẫu này không còn dùng | Chủ dự án |
| Q2 [LỆCH-02] | **Đã chốt 18/12/2026:** cho bán vượt tồn sau khi xác nhận "Vẫn bán?", kho được âm; mục Cần kiểm tra báo mã âm | Chủ shop |
| Q3 [LỆCH-03] | **Đã chốt 22/12/2026 (CR-024 mục 2):** tiền bán thanh lý vào tồn quỹ, lãi lỗ thanh lý trừ thẳng vào lợi nhuận | Chủ shop + kế toán |
| Q4 [LỆCH-04] | **Đã chốt 20/12/2026 (CR-016):** màu, size còn hàng ở bất cứ đâu thì không xóa được, về 0 mới xóa | Chủ shop |
| Q5 [LỆCH-05] | **Đã xong:** đổi mã, màu, size thì mọi phiếu đổi theo cùng lúc (`local/rename.mjs`); còn hàng thì không đổi được mã | Chủ shop |
| Q6 [LỆCH-06] | **Đã xong (CR-034):** Kết sổ có ô tiền mặt đếm thực tế và lưu bản chốt theo ngày | Chủ shop |
| Q7 [LỆCH-07] | **Đã xong (NFR-06):** server tự sao lưu lúc 02:00 mỗi ngày, giữ 30 ngày, không cần ai mở app | Chủ shop |
| Q8 [LỆCH-08] | **Đã chốt (CR-033):** khách lẻ không tên phải trả đủ, thiếu thì phải chọn khách | Chủ shop |
| Q9 [LỆCH-09] | **Đã đóng 25/12/2026:** nút và server cùng theo quyền `y_del`; ai được bật quyền này thì xóa được, kèm mật mã và lý do | Chủ shop |
| Q10 | **Đã đóng 25/12/2026, giữ như app gốc:** form tạo mã điền sẵn 50; để trống hoặc 0 thì báo khi còn từ 10 trở xuống | Chủ dự án |
| Q11 | Tên miền chính thức? (Bản demo không đăng nhập đã bỏ từ 19/12/2026) | Chủ shop / PM |
| Q12 | AI trên bản web đã làm (CR-035, Cloudflare). Còn chờ: dùng thử rồi chốt gói | Chủ dự án |
| Q13 | Danh sách email chủ shop và nhân viên để tạo tài khoản khi chuyển. | Chủ shop |
| Q15 [LỆCH-10] | Tiền bán lại vải, NVL đang tính vào lãi nhưng không cộng vào Tồn quỹ (như app gốc). Có cộng vào Tồn quỹ như bán thanh lý không? **Đã xử lý 27/12/2026 (CR-069): cộng vào Tồn quỹ, Kết sổ**, theo cho phép "nếu có vấn đề tự sửa và báo cáo lại" của khách | Chủ shop |
| Q14 | Ảnh trên claude.ai: khách có thể tự tải về (khi còn quyền) để đưa lên web mới không? | Chủ shop + IT |

## 13. Đề xuất mở rộng (để khách quyết định)

- E1. Lọc dữ liệu theo quyền xem cho mọi nhân viên cửa hàng chính và chuyển tính tồn kho, công nợ, tồn quỹ lên server (hướng B).
- E2. BHXH, thuế TNCN trong bảng lương (chấm công đã làm ở CR-077) — cần tư vấn kế toán.
- E3. Kết nối hóa đơn điện tử cho đơn bán cho doanh nghiệp.
- E4. Nhân viên phụ trách khách và hoa hồng bán hàng.
- E5. Nhắc nợ qua Zalo OA/ZNS.
- E6. Cài như app (PWA) có biểu tượng trên màn hình chính, dùng được khi mất mạng ngắn.
- E7. Tuổi nợ (0–30, 31–60, 61–90, > 90 ngày) và hạn mức công nợ khách.

## 14. Bảng tra yêu cầu thay đổi (CR) → đặc tả

File gốc từng yêu cầu, gồm nguyên văn lời khách: `change_requests/`. CR-028 gộp vào CR-011; không có CR-013.

| CR | Nội dung | Nằm ở |
| --- | --- | --- |
| CR-001 | Tồn âm, lý do kiểm kê, lịch sử | `01` §1.3, `06` §6.9 |
| CR-002 | Lệnh ghim, nút đính kèm | `06` BR-AI-04 |
| CR-003 | Tài khoản, vai trò, trang việc | `00` §3, `06` §6.1–6.2, `03` §3.8 |
| CR-004 | Chuyển hàng hai bên | `04` §4.1a |
| CR-005 | Mật mã và lý do, lịch sử | `06` §6.3, §6.9 |
| CR-006 | Mã trùng, tồn đầu kỳ, gợi ý mã | `01` BR-SP-00, §1.2; `04` §4.4 |
| CR-007 | Tổng thực tế một mã | `01` BR-SP-13 đến 15 |
| CR-008 | Tạo mã tiếp, nhớ giá, giá lẻ và giá buôn | `01` BR-SP-06, §1.4 |
| CR-009 | Chi nhánh như cửa hàng riêng | `04` §4.1b, §4.1c, §4.2a; `07` §7.4 |
| CR-010 | Xóa lịch sử | `06` §6.9 |
| CR-011 | Người cắt tự hoàn thành phiếu (gồm CR-028) | `03` §3.4, §3.8 |
| CR-012 | Đơn giao | `03` BR-GH-01 đến 07 |
| CR-014 | Tách tệp khách, đơn vị vận chuyển, trùng tên | `02` BR-KH-04 đến 08, `05` §5.5 |
| CR-015 | Phiếu đã hủy, xóa, sửa | `06` §6.10 |
| CR-016 | Dừng kinh doanh mã | `01` BR-SP-02 đến 04 |
| CR-017 | Phiếu đủ thông tin | `01` BR-PH-17, 18 |
| CR-018 | Đối chiếu thừa, thiếu | `03` §3.3 |
| CR-019 | Vị trí để hàng | `01` BR-SP-10 đến 12 |
| CR-020 | Công đoạn từng mã | `03` BR-CD-06 đến 09 |
| CR-021 | Bắt buộc NCC, tiền trả trước | `01` §1.4, `05` §5.5 |
| CR-022 | Nhập bằng tệ | `03` BR-TG-01 đến 04 |
| CR-023 | Bật tắt quyền Chủ shop | `06` BR-TK-04, 11 đến 13 |
| CR-024 | Kiểm thử tổng thể | `05` §5.5, `03` §3.7a |
| CR-025 | Rút tiền | `04` §4.2, `05` §5.5 |
| CR-026 | Tạo mã vải | `03` BR-VAI-05 |
| CR-027 | Người giao lập phiếu sắp hàng | `03` BR-GV-17 đến 20 |
| CR-029 | Xóa khi chưa phát sinh | `03` §3.7a |
| CR-030 | Tồn đầu kỳ khi tạo | `03` BR-NVL-06, BR-SX-13 |
| CR-031 | Vai trò mới, tách quyền | `00` §3.2 |
| CR-032 | Nhóm phụ kiện | `03` §3.6 |
| CR-033 | Khách lẻ trả đủ | `01` §1.4 |
| CR-034 | Kết sổ đếm tiền | `05` §5.6 |
| CR-035 | AI | `06` §6.8 |
| CR-036 | Tự bù quỹ | `05` §5.5 |
| CR-037 | Phần Bán vải | `06` §6.12, `07` §7.4 |
| CR-038 | Nhập nhiều mã vải | `03` BR-VAI-10, 11 |
| CR-039 | Vải theo yard | `03` BR-VAI-06, 08 |
| CR-040 | Tồn đầu kỳ vải theo yard | `03` BR-VAI-07 |
| CR-041 | Cước nhập vải | `03` BR-VAI-09, `05` §5.5 |
| CR-042 | Người giao phải chọn khách, chi phí phát sinh | `01` §1.6, `03` §3.8 |
| CR-043 | Quyền ở chi nhánh | `04` BR-CNR-09 đến 11 |
| CR-044 | Tìm nhanh | `06` BR-AI-05 đến 08 |
| CR-045 | Vải lúc tạo mã | `03` §3.7b, BR-GT-10 đến 13 |
| CR-046 | Mã sai định dạng, sửa mã vải | `01` BR-SP-17, `03` BR-VAI-12 |
| CR-047 | Đủ ô size, SL tổng | `01` BR-PH-05, 06, 19 |
| CR-048 | Người giao ghi vị trí, ẩn phiếu xong | `01` BR-SP-16, `03` BR-GV-16 |
| CR-049 | Người cắt tự cắt | `03` BR-GV-15, BR-CO-06 |
| CR-050 | Xóa để thử | `06` §6.6 |
| CR-051 | Tồn đầu kỳ từ Excel | `04` BR-DK-10, 11 |
| CR-052 | Giá chung, bảng size | `01` BR-PH-23, 24 |
| CR-053 | NVL theo màu | `03` BR-NVL-05b |
| CR-054 | Việc nhỏ | `06` BR-TK-14, 15; `04` BR-DK-12 |
| CR-055 | Sửa giá trong chi nhánh | `01` BR-PH-22 |
| CR-056 | Định mức lúc cắt | `03` §3.7b |
| CR-057 | Mở nhanh | `06` §6.11b |
| CR-058 | Mục Nguyên vật liệu / chi phí / lương công nhân | `06` §6.7 |
| CR-059 | Màn chờ lúc mở app | `06` BR-TD-06 đến 08 |
| CR-060 | Theo dõi vải ở trang chủ | `03` BR-VAI-13 đến 15 |
| CR-061 | Ứng lương nhân viên | `04` BR-LG-04 đến 08 |
| CR-062 | Giao diện mới (bật bằng `KAMY_GD=moi`) | `06` BR-GM-01 đến 14 |
| CR-063 | Số tiền đúng khi sửa, hủy, khôi phục phiếu cũ | `05` §5.4, `03` BR-SX-04b |
| CR-064 | Phiếu phải có giá | `01` BR-PH-17b, `03` BR-SX-05b |
| CR-065 | Phiếu chờ cắt có sẵn số | `03` BR-CO-07 |
| CR-066 | Thẻ mã gọn, thanh xanh ở Trang chủ, tên KAMY | `06` BR-GM-05, 15, 16 |
| CR-067 | Trang chủ dạng danh sách, thanh dưới tám mục | `06` BR-GM-02 đến 04, 17 đến 19 |
| CR-068 | Chọn lô để giao, NVL trừ theo khâu, số lô giặt | `03` BR-SX-07, BR-SX-07b, BR-NVL-05, 05c, 05d; `06` BR-GM-20 |
| CR-069 | Rà soát công nợ, giao dịch | `03` BR-NVL-04; `05` Tồn quỹ |
| CR-070 | Sổ công nợ dạng bảng | `06` BR-GM-21 |
| CR-071 | Danh bạ dưới Trang chủ | `06` BR-GM-22 |
| CR-072 | Quét mã QR | `06` BR-GM-23 |
| CR-073 | Tìm kiếm trên thanh, chọn ngân hàng khi quét QR | `06` BR-GM-24 |
| CR-074 | Xuất Excel ở mọi mục | `06` mục 6.7 |
| CR-075 | Ẩn phần sản xuất | `06` mục 6.7 |
| CR-076 | Thanh toán từng khoản chi phí, ngày trả | `04` mục 4.2b, `05` mục 5.5 |
| CR-077 | Chấm công, tăng ca, lương theo tháng | `04` mục 4.3a, `07` |
| CR-078 | API cho bot Zalo tra mã hàng | `06` mục 6.13, `07` mục 7.4 |
| CR-079 | Bán vải: chấm công, lương, thanh toán từng khoản | `06` §6.12, `07` §7.4 |
| CR-080 | Giao diện máy tính: Trang chủ dạng lưới, bốn số tiền | `06` BR-GM-25 |
| CR-081 | Cấu hình bot Zalo trả lời khách từ app; bot cho chủ shop chưa làm | `06` §6.14 |
| CR-082 | Sửa ngay trên bảng công nợ; hàng gửi sửa; tắt bật mật mã | `01`, `03`, `06` |
| CR-083 | Tồn âm màu đỏ; kênh bán, phí vận chuyển, hoa hồng sale, giảm giá trên phiếu bán | `01` BR-SP-13b, 1.7b; `05` 5.5 |
| CR-084 | Thông tin cửa hàng: tiêu đề, dòng cuối, số tài khoản, cỡ chữ phiếu bán, tin nhắn gửi khách | `06` mục 6.7, `01` |
| CR-085 | Chủ shop vẫn chuyển khi kho tổng thiếu; bớt phần lẻ cho khách lẻ; hàng tặng trên từng dòng phiếu bán | `01` mục 1.7b, `04` mục 4.1 |
| CR-086 | Lập lại phiếu chuyển hàng đã hủy; % hoa hồng đặt sẵn cho nhân viên sale | `01` mục 1.7b, `04` BR-CNH-05 |
| CR-087 | Chốt lương theo tháng, dòng nhắc ở báo cáo, ngày công mặc định 30, tự chuyển dư thiếu | `04` mục 4.3a (BR-CC-07, 12, 13) |
| CR-088 | Chủ shop hủy phiếu nhập hàng ở chi nhánh khi hàng đã bán bớt | `04` mục 4.1c (BR-NCN-05) |
| CR-089 | Ô thông số sản phẩm cạnh ô vị trí, hiện ở góc trái ảnh | `01` mục 1.2 (BR-SP-18) |
| CR-090 | Giao sang hoàn thiện chia thêm màu khác | `03` (BR-SX-14) |
| CR-091 | Bật tắt tiêu hao vải/NVL âm, tạo mã từ file Excel mẫu | `03` (BR-SX-15, BR-SX-16) |
| CR-092 | Hàng cắt tồn đầu kỳ hiện ở Trang chủ, giao đi thì hết ở khu vực cắt | `03` (BR-SX-17) |
| CR-093 | Ô SL tổng tự cộng size, giá 1 cái, tồn theo màu của cửa hàng chính, màn nơi gia công gọn | `01` (BR-PH-05), `04` (BR-CNR-02), `06` (BR-GM-17, 20) |
| CR-094 | Câu bot chưa trả lời được trong Cài đặt; báo nhân viên khi khách để lại số | `06` mục 6.14 |
| CR-095 | Màn cài đặt bot Zalo chia năm thẻ | `06` mục 6.14 |
| CR-096 | Bot Zalo trả lời số màu, số size, chiều dài, số đo; hàng lỗi, mặc cả | `06` mục 6.13, 6.14 |
| CR-097 | In tem mở thẳng bảng in của máy, gửi ảnh sang app máy in | `01` (luồng bán, bước 4) |
| CR-098 | Tem hóa đơn theo mẫu giấy của khách, ảnh QR tài khoản | `01` (luồng bán, bước 4) |
| CR-099 | Nhập kho hoàn thiện theo SL tổng, ô số lượng rộng hơn, tem chi nhánh giống cửa hàng chính | `03` (BR-SX-18), `01` (luồng bán, bước 4) |
| CR-100 | Công tắc bớt 3 số cuối của tiền | `06` mục 6.15 |
| CR-101 | Sửa phiếu báo cắt đã lưu | `03` (BR-SX-19) |
| CR-102 | Bán lại vải, NVL cho khách, công nợ chung; màn Mua bán vải, NVL | `02` (BR-KH-09), `03` (BR-NVL-04), `05` (Tồn quỹ) |
| CR-103 | In tem chọn khổ giấy | `01` (luồng bán, bước 4; bảng xuất file) |
| CR-104 | Số phiếu của từng chi nhánh đánh riêng | `04` (BR-CNR-07) |
| CR-105 | Bán vải: công tắc bớt 3 số cuối | `06` mục 6.15 |
| CR-106 | Sửa tiền, đổi khách của phiếu bán vải, NVL | `02` (BR-KH-09) |
| CR-107 | Sửa phiếu báo rõ thay đổi, chọn cách bù kho; Bán vải giữ phiếu cũ tới lúc lưu | `01` (BR-PH-25, 26), `06` mục 6.16 |
| CR-108 | Khung trượt đứng yên khi kéo ngang | `06` (BR-GM-26) |
| CR-109 | Bàn phím số không nhảy về chữ cái khi đang gõ | `06` (BR-GM-27) |
| CR-110 | Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng | `01` mục 1.7 |
| CR-111 | Bán NVL, vải theo đơn vị tự chọn, có đơn giá | `02` (BR-KH-10) |
| CR-112 | Ảnh hàng chỉ tải khi bấm | `06` (BR-GM-28) |
| CR-113 | Bật bớt 3 số cuối thì gõ tiền theo nghìn | `06` mục 6.15 |
| CR-114 | Sao lưu 30 ngày, khôi phục và xóa toàn bộ cần mật khẩu 3 lần, xóa công nợ về 0, bỏ ô Hỏi AI ở Báo cáo | `02` mục 2.3a, `06` mục 6.6, BR-GM-29 |
| CR-115 | Việc đang chờ thành từng dòng tin ở Bàn giao | `06` mục 6.4, BR-GM-30 |
| CR-116 | Trang chủ, tìm kiếm của chi nhánh giống cửa hàng chính | `04` mục 4.1d |
| CR-117 | Bán vải: sửa giá phiếu nhập đã có cây bán | `06` mục 6.16 |
| CR-118 | Chọn nhanh mã vải, NVL; "NCC đã nhân quy đổi" tích sẵn | `03` BR-VAI-08, BR-VAI-16 |
| CR-123 | Phiếu đi chi nhánh chuyển thẳng, không chờ duyệt lần đầu | `04` BR-CH-13 |
| CR-124 | Tài khoản chi nhánh mở app nhanh như tài khoản khác | `06` §6.11b |
