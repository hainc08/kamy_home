# CR-009: Chi nhánh có giao diện và sổ sách riêng như cửa hàng chính

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/00` mục 3 và giả định G5, `04` mục 4.1 đến 4.3, `05`, `07` mục 7.4 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
- Liên quan: CR-003 (vai trò, tài khoản), CR-004 (chuyển hàng hai bên xác nhận), CR-006 phần C (gợi ý mã), CR-008 phần B (nhớ giá theo khách)

## Yêu cầu (nguyên văn)

> Ở giao diện chính của mỗi chi nhánh, giao diện sẽ như giao diện của gian hàng chính, chỉ là không có nguyên vật liệu, vải, quy trình sản xuất, nhưng phải đầy đủ các tính năng của cửa hàng chính giống như bản sao của nó vậy, đày đủ .. báo cáo riêng, tệp khách quản lý riêng, chi phí riêng công nợ riêng, bảng chấm công tiên công nhân viên riêng v.vv

> Chỉ khác 1 điều không xem được báo cáo tổng của chi nhánh chính cũng như các thứ liên quan ngoài việc xem được tổng tồn hàng ở cửa hàng chính và của chính nó để bán hàng

## Cách hiểu

- "Chi nhánh chính" là cửa hàng chính (kho tổng).
- Người của chi nhánh chỉ thấy dữ liệu chi nhánh mình, cộng **số tồn** ở cửa hàng chính. Không thấy chi nhánh khác.
- Admin, Chủ shop vẫn xem được mọi chi nhánh và báo cáo tổng.

## Hiện tại và sau khi đổi

| Tính năng | Chi nhánh hiện có | Sau khi đổi |
| --- | --- | --- |
| Giao diện | Một khung có 4 tab: Hàng tồn, Phiếu, Khách và công nợ, Báo cáo | Trang chủ và menu dưới giống cửa hàng chính |
| Bán, khách trả, trả về kho, nhập khác, xuất khác | Có | Giữ, đưa thành nút ở trang chủ |
| Tồn cửa hàng chính | Có, chỉ trong chi tiết mã | Hiện cạnh tồn chi nhánh khi tìm và khi bán |
| Đơn hàng, in hóa đơn, in tem | Có xem phiếu và PDF, chưa có mục Đơn hàng riêng và in tem | Đủ như cửa hàng chính |
| Phiếu sắp hàng | Không | Có, riêng từng chi nhánh |
| Khách, công nợ khách, thu nợ | Có | Giữ, thêm trả dư, nợ đầu kỳ và lịch sử như cửa hàng chính |
| Thanh toán, chứng từ chuyển khoản | Không có màn riêng | Có, chỉ khoản của chi nhánh |
| Chi phí | **Không có**, mọi chi phí ghi chung | Có, riêng từng chi nhánh |
| Chấm công, lương | **Cả app chưa có chấm công**. Lương chỉ ghi ở cửa hàng chính | Có, riêng từng chi nhánh |
| Báo cáo | Bán ra, doanh thu, lãi gộp, tiền thu, nợ, bán chạy | Thêm chi phí, lương, lãi ròng, tồn quỹ, kết sổ cuối ngày |
| NVL, vải, sản xuất, phiếu cắt, trở hàng, giá thành | Không | Không có, đúng yêu cầu |

## Lỗ hổng hiện tại phải xử lý trước

Nhân viên chi nhánh hiện bị giới hạn **chỉ trên màn hình**. Server vẫn gửi xuống máy họ toàn bộ dữ liệu: phiếu, khách, công nợ, chi phí, giá vốn của cửa hàng chính và mọi chi nhánh khác. Người rành kỹ thuật mở ra xem được. Yêu cầu "không xem được báo cáo tổng" chỉ đạt khi server không gửi các dữ liệu này.

## Quy tắc

### A. Dữ liệu được thấy (chặn ở server)

1. Người thuộc chi nhánh B chỉ nhận: phiếu, khách, thu chi, chi phí, chấm công, lương của B; danh mục mã hàng (mã, tên, ảnh, màu, size, giá bán); số tồn ở cửa hàng chính.
2. Không nhận: phiếu, khách, công nợ, chi phí, vốn, báo cáo của cửa hàng chính; mọi dữ liệu của chi nhánh khác; NVL, vải, sản xuất, giá thành, nhà cung cấp.
3. Giá vốn chỉ gửi cho người có quyền Xem giá vốn hoặc Xem lợi nhuận.
4. Ghi thẳng lên server vào dữ liệu của nơi khác thì bị từ chối.
5. Đổi người sang chi nhánh khác thì máy họ cập nhật ngay, dữ liệu nơi cũ biến mất.
6. Admin, Chủ shop có ô chọn nơi làm việc: Cửa hàng chính hoặc từng chi nhánh. Chọn chi nhánh thì thấy đúng giao diện của chi nhánh đó.

### B. Giao diện chi nhánh

1. Trang chủ: ô tìm mã, các nút việc chính, ô thống kê, danh sách hàng, cùng bố cục và màu với cửa hàng chính. Đầu trang ghi rõ tên chi nhánh.
2. Menu dưới: Trang chủ, Khách, Đơn hàng, Thanh toán, Báo cáo, Bàn giao, và Nhân viên chi nhánh (chấm công, lương).
3. Mỗi mã hiện hai số: "Chi nhánh 12 · Cửa hàng chính 40".
4. Chỉ bán được hàng của chi nhánh. Muốn lấy hàng ở cửa hàng chính thì phải có phiếu chuyển (CR-004).
5. Nút nào không có quyền thì ẩn, như cửa hàng chính.

### C. Chi phí riêng

1. Chi nhánh ghi chi phí hoạt động của mình: mặt bằng, điện nước, vận chuyển, quảng cáo, khác. Có đã trả, chưa trả, tiền mặt, chuyển khoản, ảnh chứng từ.
2. Khoản này tính vào lãi lỗ và tồn quỹ của chi nhánh, và **vẫn nằm trong báo cáo tổng** của Chủ shop như mọi chi phí khác. Công thức báo cáo tổng giữ nguyên.
3. Chi phí cũ chưa ghi nơi nào thì coi là của cửa hàng chính.
4. Góp vốn, chi đầu tư vẫn chỉ ở cửa hàng chính.

### D. Chấm công và lương

1. Mỗi chi nhánh có danh sách nhân viên riêng: tên, lương tháng, số ngày công chuẩn (mặc định 26). Nhân viên không nhất thiết có tài khoản đăng nhập.
2. Bảng chấm công theo tháng, mỗi người một dòng, mỗi ngày một ô: đủ công, nửa công, nghỉ. Bấm ô để đổi. Có nút "Chấm đủ cho tất cả" trong ngày.
3. Lương = lương tháng − số ngày nghỉ × lương tháng ÷ ngày công chuẩn, đúng công thức app đang dùng (BR-LG-02). Nửa công tính 0,5 ngày nghỉ. Cộng thêm được thưởng, trừ tạm ứng.
4. Ngày chưa chấm thì nhắc trước khi tính lương, không tự coi là nghỉ.
5. Bấm "Chốt lương tháng" thì ghi thành chi phí Lương nhân viên của chi nhánh. Tháng đã chốt thì khóa bảng công, muốn sửa phải mở khóa.
6. Một tháng chỉ chốt một lần cho mỗi người, để không trả trùng.
7. Cửa hàng chính dùng cùng màn chấm công cho nhân viên của mình.
8. Không có BHXH, thuế thu nhập cá nhân.

### E. Báo cáo chi nhánh

1. Có doanh thu, lãi gộp, chi phí, lương, **lãi ròng**, tiền thu chi, tồn quỹ chi nhánh, khách đang nợ, giá trị tồn, bán chạy và kết sổ cuối ngày. Xuất được PDF.
2. Lãi ròng chi nhánh = lãi gộp − chi phí và lương của chi nhánh − giá trị hàng hỏng, tặng đã xuất.
3. Lãi chỉ hiện với người có quyền Xem lợi nhuận.
4. Cộng doanh thu của cửa hàng chính và các chi nhánh phải bằng đúng doanh thu tổng của Chủ shop.

## Rủi ro kỹ thuật

- Giá vốn hàng bán của chi nhánh hiện tính trên trình duyệt từ lịch sử nhập hàng của **cửa hàng chính**. Khi server không gửi phần đó nữa, server phải tự tính giá vốn và chỉ gửi kết quả. Số phải khớp với cách tính hiện nay, có test đối chiếu.
- Dữ liệu mới (chấm công, nhân viên chi nhánh) phải nằm trong sao lưu, khôi phục và xuất dữ liệu. Không đổi cấu trúc bảng database.
- Đây là CR lớn nhất tới giờ, đụng hầu hết màn hình. Nên chia đợt và có bản thiết kế riêng trước khi code.

## Chia đợt đề xuất

| Đợt | Nội dung | Vì sao thứ tự này |
| --- | --- | --- |
| 1 | Phần A: server chỉ gửi đúng dữ liệu của chi nhánh | Bịt lỗ hổng, là nền cho các đợt sau |
| 2 | Phần B: giao diện chi nhánh như cửa hàng chính | Nhân viên dùng hằng ngày |
| 3 | Phần C, E: chi phí riêng, báo cáo đủ | Cần chi phí mới ra lãi ròng |
| 4 | Phần D: chấm công và lương | Tính năng mới hoàn toàn |

## Điều kiện nghiệm thu

1. Nhân viên chi nhánh B đăng nhập: không có mục NVL, vải, sản xuất; thấy tồn của B và của cửa hàng chính.
2. Xem toàn bộ dữ liệu server gửi cho máy của người đó: không có phiếu, khách, chi phí của cửa hàng chính hay chi nhánh C.
3. Người của B gửi lệnh sửa phiếu của C thẳng lên server: bị từ chối.
4. B ghi chi phí điện 500.000: lãi ròng B giảm 500.000, báo cáo tổng giảm 500.000, chi nhánh C không đổi.
5. Nhân viên lương 7.800.000, nghỉ 2 ngày trong tháng 26 công: lương 7.200.000. Chốt xong có đúng một khoản chi phí của B.
6. Lãi gộp của B trước và sau khi làm đợt 1 bằng nhau với cùng dữ liệu.
7. Báo cáo tổng của Chủ shop không đổi so với trước khi làm, với cùng dữ liệu.
8. Đúng trên cả điện thoại và máy tính.

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | Ai ở chi nhánh được xem báo cáo, chi phí, lương? Hiện chi nhánh chỉ có Bán hàng và Thủ kho | Thêm vai trò **Quản lý chi nhánh**: toàn quyền trong chi nhánh mình. Bán hàng, Thủ kho chỉ bán và xem tồn, không thấy lương |
| 2 | Quản lý chi nhánh có được tự tạo tài khoản cho nhân viên của mình không? | Không, vẫn để Admin và Chủ shop tạo, đúng CR-003 |
| 3 | Chi nhánh có tự nhập hàng của nhà cung cấp ngoài và nợ nhà cung cấp không? | Chưa làm. Hàng chỉ nhận từ cửa hàng chính, hoặc dùng Nhập khác như hiện nay |
| 4 | Tiền bán ở chi nhánh giữ tại chi nhánh hay nộp về cửa hàng chính? | Tồn quỹ chi nhánh tính riêng, có phiếu "Nộp tiền về cửa hàng chính". Phiếu này không tính là doanh thu hay chi phí |
| 5 | Chấm công cần theo giờ vào, giờ ra hay chỉ theo ngày? | Theo ngày: đủ, nửa, nghỉ |
| 6 | Chi nhánh có được đổi giá bán chung của mã không? | Không, chỉ sửa giá trên từng phiếu |

## Ngoài phạm vi

BHXH, thuế, chấm công bằng vân tay hay định vị, hoa hồng bán hàng, tính tăng ca; hai chi nhánh chuyển hàng thẳng cho nhau; chi nhánh tự tạo mã hàng.
