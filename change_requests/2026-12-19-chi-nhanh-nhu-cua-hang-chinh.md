# CR-009: Chi nhánh có giao diện và sổ sách riêng như cửa hàng chính

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/00` mục 3 và giả định G5, `04` mục 4.1 đến 4.3, `05`, `07` mục 7.4 sau khi duyệt)
- Trạng thái dev: **Đã merge vào dev — commit 1909323, ngày 23/12/2026** (đủ 4 đợt). Đợt 1 (server chỉ gửi dữ liệu của chi nhánh) đã merge vào dev — commit 6f5bd32, ngày 23/12/2026; đợt 2 (giao diện, vai trò) đã merge vào dev — commit 7cbac2f, ngày 23/12/2026; đợt 3 (chi phí, lương, báo cáo) đã merge vào dev — commit c824c81, ngày 23/12/2026; đợt 4 (nhập hàng nhà cung cấp) đã merge vào dev — commit 1909323, ngày 23/12/2026. Bản thiết kế: `docs/superpowers/specs/2026-12-23-chi-nhanh-rieng-design.md`
- Liên quan: CR-003 (vai trò, tài khoản), CR-004 (chuyển hàng hai bên xác nhận), CR-006 phần C (gợi ý mã), CR-008 phần B (nhớ giá theo khách)

## Yêu cầu (nguyên văn)

> Ở giao diện chính của mỗi chi nhánh, giao diện sẽ như giao diện của gian hàng chính, chỉ là không có nguyên vật liệu, vải, quy trình sản xuất, nhưng phải đầy đủ các tính năng của cửa hàng chính giống như bản sao của nó vậy, đày đủ .. báo cáo riêng, tệp khách quản lý riêng, chi phí riêng công nợ riêng, bảng chấm công tiên công nhân viên riêng v.vv

> Chỉ khác 1 điều không xem được báo cáo tổng của chi nhánh chính cũng như các thứ liên quan ngoài việc xem được tổng tồn hàng ở cửa hàng chính và của chính nó để bán hàng

## Cách hiểu

- "Chi nhánh chính" là cửa hàng chính (kho tổng).
- Người của chi nhánh chỉ thấy dữ liệu chi nhánh mình, cộng **số tồn** ở cửa hàng chính. Không thấy chi nhánh khác.
- Admin, Chủ shop vẫn xem được mọi chi nhánh và báo cáo tổng.
- Yêu cầu gốc nói chi nhánh có "báo cáo riêng", sau đó khách chốt "ở chi nhánh không ai được xem báo cáo, chi phí, lương". Hai ý ghép lại: mỗi chi nhánh **có** báo cáo, chi phí, lương riêng, nhưng chỉ **Admin, Chủ shop mở xem**. Nhân viên chi nhánh không thấy.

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
| Chi phí | **Không có**, mọi chi phí ghi chung | Có, riêng từng chi nhánh, chỉ Admin và Chủ shop thấy |
| Nhập hàng nhà cung cấp | Không, chỉ có Nhập khác (không ghi nợ, không trừ tiền) | Có, khi người đó được tích quyền |
| Chấm công, lương | Lương ghi ở cửa hàng chính, điền số ngày nghỉ của từng người | Giữ cách này, mỗi chi nhánh một bảng riêng, chỉ Admin và Chủ shop thấy |
| Báo cáo | Bán ra, doanh thu, lãi gộp, tiền thu, nợ, bán chạy | Thêm chi phí, lương, lãi ròng. **Ẩn hẳn với nhân viên chi nhánh**, kể cả tab Báo cáo hiện có |
| NVL, vải, sản xuất, phiếu cắt, trở hàng, giá thành | Không | Không có, đúng yêu cầu |

## Lỗ hổng hiện tại phải xử lý trước

Nhân viên chi nhánh hiện bị giới hạn **chỉ trên màn hình**. Server vẫn gửi xuống máy họ toàn bộ dữ liệu: phiếu, khách, công nợ, chi phí, giá vốn của cửa hàng chính và mọi chi nhánh khác. Người rành kỹ thuật mở ra xem được. Yêu cầu "không xem được báo cáo tổng" chỉ đạt khi server không gửi các dữ liệu này.

## Quy tắc

### A. Dữ liệu được thấy (chặn ở server)

1. Người thuộc chi nhánh B chỉ nhận: phiếu, khách, công nợ khách, thu tiền khách của B; danh mục mã hàng (mã, tên, ảnh, màu, size, giá bán); số tồn ở cửa hàng chính.
2. Không nhận: phiếu, khách, công nợ, chi phí, vốn, báo cáo của cửa hàng chính; mọi dữ liệu của chi nhánh khác; NVL, vải, sản xuất, giá thành, nhà cung cấp.
3. Không gửi cho nhân viên chi nhánh: giá vốn, chi phí, lương, báo cáo của chính chi nhánh đó. Ai được quyền nhập hàng chỉ thấy giá nhập trên phiếu nhập của chi nhánh mình.
4. Ghi thẳng lên server vào dữ liệu của nơi khác thì bị từ chối.
5. Đổi người sang chi nhánh khác thì máy họ cập nhật ngay, dữ liệu nơi cũ biến mất.
6. Admin, Chủ shop có ô chọn nơi làm việc: Cửa hàng chính hoặc từng chi nhánh. Chọn chi nhánh thì thấy đúng giao diện của chi nhánh đó.

### B. Giao diện chi nhánh

1. Trang chủ: ô tìm mã, các nút việc chính, ô thống kê, danh sách hàng, cùng bố cục và màu với cửa hàng chính. Đầu trang ghi rõ tên chi nhánh.
2. Menu dưới của nhân viên: Trang chủ, Khách, Đơn hàng, Thanh toán, Bàn giao. Admin, Chủ shop mở chi nhánh thì có thêm Báo cáo, Chi phí, Lương.
3. Mỗi mã hiện hai số: "Chi nhánh 12 · Cửa hàng chính 40".
4. Chỉ bán được hàng của chi nhánh. Muốn lấy hàng ở cửa hàng chính thì phải có phiếu chuyển (CR-004).
5. Nút nào không có quyền thì ẩn, như cửa hàng chính.

### C. Chi phí riêng

1. Admin, Chủ shop ghi chi phí cho từng chi nhánh: mặt bằng, điện nước, vận chuyển, quảng cáo, khác. Form chi phí có thêm ô "Của nơi nào", mặc định Cửa hàng chính.
2. Khoản này tính vào lãi lỗ của chi nhánh, và **vẫn nằm trong báo cáo tổng** như mọi chi phí khác. Công thức báo cáo tổng giữ nguyên.
3. Chi phí cũ chưa ghi nơi nào thì coi là của cửa hàng chính. Phí chuyển hàng tính cho chi nhánh nhận.
4. Góp vốn, chi đầu tư vẫn chỉ ở cửa hàng chính.

### D. Lương

1. Giữ nguyên cách hiện có: điền lương tháng, số ngày nghỉ, ngày công chuẩn. Lương = lương tháng − ngày nghỉ × lương tháng ÷ ngày công chuẩn (BR-LG-02). Nghỉ nửa ngày điền 0,5.
2. Mỗi chi nhánh có bảng nhân viên và lương riêng, Admin, Chủ shop ghi. Lưu thành chi phí Lương nhân viên của chi nhánh đó.
3. Trùng người, trùng tháng thì cảnh báo trước khi lưu, để không trả lương hai lần.

### E. Báo cáo chi nhánh

1. Nằm ở hai chỗ, chỉ Admin và Chủ shop mở được: trong Báo cáo chính (có tổng và từng nơi), và trong từng chi nhánh.
2. Có doanh thu, lãi gộp, chi phí, lương, **lãi ròng**, tiền thu chi, khách đang nợ, giá trị tồn, bán chạy. Xuất được PDF.
3. Lãi ròng chi nhánh = lãi gộp − chi phí và lương của chi nhánh − giá trị hàng hỏng, tặng đã xuất.
4. Tiền bán ở chi nhánh vào **Tồn quỹ chung** của shop như hiện nay. Không tách quỹ riêng, không có phiếu nộp tiền.
5. Cộng doanh thu của cửa hàng chính và các chi nhánh phải bằng đúng doanh thu tổng.

### F. Chi nhánh nhập hàng nhà cung cấp

1. Thêm quyền **"Chi nhánh nhập hàng nhà cung cấp"** ở màn Nhân viên, mặc định tắt. Server kiểm quyền này.
2. Phiếu nhập có nhà cung cấp, số lượng, **giá nhập bắt buộc**, số tiền đã trả. Tồn chi nhánh cộng ngay.
3. Phần chưa trả là nợ nhà cung cấp của shop, phần đã trả trừ Tồn quỹ chung. Không dùng "Nhập khác" cho việc này: Nhập khác làm tăng hàng mà không có nợ hay tiền ra, nên vốn sẽ tăng ảo.
4. Giá vốn theo đúng lô đã nhập ở chi nhánh, bán lô nhập trước trước, như cách app đang tính. Không làm đổi giá vốn lô ở cửa hàng chính.
5. Chi nhánh chỉ nhập mã đã có. Người nhập chỉ thấy tên nhà cung cấp và phiếu của chi nhánh mình, không thấy tổng nợ.

## Rủi ro kỹ thuật

- Giá vốn hàng bán của chi nhánh hiện tính trên trình duyệt từ lịch sử nhập hàng của **cửa hàng chính**. Khi server không gửi phần đó nữa, server phải tự tính giá vốn và chỉ gửi kết quả. Số phải khớp với cách tính hiện nay, có test đối chiếu.
- Dữ liệu mới (bảng lương chi nhánh, phiếu nhập của chi nhánh) phải nằm trong sao lưu, khôi phục và xuất dữ liệu. Không đổi cấu trúc bảng database.
- Đây là CR lớn nhất tới giờ, đụng hầu hết màn hình. Nên chia đợt và có bản thiết kế riêng trước khi code.

## Chia đợt đề xuất

| Đợt | Nội dung | Vì sao thứ tự này |
| --- | --- | --- |
| 1 | Phần A: server chỉ gửi đúng dữ liệu của chi nhánh | Bịt lỗ hổng, là nền cho các đợt sau |
| 2 | Phần B: giao diện chi nhánh như cửa hàng chính | Nhân viên dùng hằng ngày |
| 3 | Phần C, D, E: chi phí, lương, báo cáo của từng chi nhánh | Cần chi phí, lương mới ra lãi ròng |
| 4 | Phần F: chi nhánh nhập hàng nhà cung cấp | Đụng nợ, tồn quỹ và giá vốn, cần test kỹ riêng |

## Điều kiện nghiệm thu

1. Nhân viên chi nhánh B đăng nhập: không có mục NVL, vải, sản xuất; thấy tồn của B và của cửa hàng chính.
2. Xem toàn bộ dữ liệu server gửi cho máy của người đó: không có phiếu, khách, chi phí của cửa hàng chính hay chi nhánh C; không có giá vốn, chi phí, lương, báo cáo của chính B.
3. Người của B gửi lệnh sửa phiếu của C thẳng lên server: bị từ chối.
4. Chủ shop ghi chi phí điện 500.000 cho B: lãi ròng B giảm 500.000, báo cáo tổng giảm 500.000, chi nhánh C không đổi.
5. Nhân viên lương 7.800.000, nghỉ 2 ngày trong tháng 26 công: lương 7.200.000. Lưu xong có đúng một khoản chi phí của B.
6. Lãi gộp của B trước và sau khi làm đợt 1 bằng nhau với cùng dữ liệu.
7. Báo cáo tổng của Chủ shop không đổi so với trước khi làm, với cùng dữ liệu.
8. B nhập 10 cái giá 100.000, trả trước 400.000: tồn B +10, Tồn quỹ −400.000, nợ nhà cung cấp +600.000, Vốn thực tế sau khi trả hết nợ không đổi. Bán 1 cái trong lô này: giá vốn 100.000.
9. Tắt quyền nhập hàng: không thấy nút, gửi lệnh thẳng lên server bị từ chối.
10. Đúng trên cả điện thoại và máy tính.

## Đã chốt với khách (20/12/2026)

**Quy tắc chung, khách chốt thêm 20/12/2026:** mọi thứ tách riêng từng nơi, nhưng cửa hàng chính luôn kiểm soát và thống kê được mọi chi nhánh. Chi tiết ở CR-014, mục "Quy tắc chung". Không đổi các câu đã chốt dưới đây.

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 9.1 | Ở chi nhánh không ai được xem báo cáo, chi phí, lương | Chỉ Admin, Chủ shop xem. Bỏ vai trò Quản lý chi nhánh. **Khác đề xuất ban đầu** |
| 9.2 | Không được | Chỉ Admin, Chủ shop tạo tài khoản |
| 9.3 | Cho phép, nhưng phần ủy quyền có mục cho phép hoặc không cho phép nhập | Phần F. **Khác đề xuất ban đầu** |
| 9.4 | Tiền bán ở chi nhánh báo cáo tổng trong báo cáo chính của chủ, vẫn có báo cáo ở chi nhánh | Vào Tồn quỹ chung, bỏ quỹ riêng và phiếu nộp tiền. Báo cáo chi nhánh do chủ mở xem |
| 9.5 | Giữ nguyên nguyên tắc cũ | Điền số ngày nghỉ như hiện nay, không làm bảng chấm từng ngày |
| 9.6 | Được phép đổi. Chỉ áp dụng cho khách của chi nhánh, xưởng không liên quan. Giá theo tệp khách lẻ và khách buôn | Mỗi chi nhánh có giá lẻ, giá buôn riêng. Quy tắc đầy đủ ở **CR-008 Phần D** |

## Khách bổ sung (22/12/2026, mục 25)

> 25. Ở phần phân quyền bổ sung vai trò cửa hàng chi nhánh, để tạo 1 vị trí cho chi nhánh bán hàng với giao diện riêng của chi nhánh đầy đủ chức năng như 1 shop riêng, chỉ là xem đc số lượng của của hàng chính , và cửa hàng chỉnh kiểm soát được mọi thứ của chi nhánh

Thêm vào CR này:

1. Màn Nhân viên có thêm vai trò **"Cửa hàng chi nhánh"**, bắt buộc chọn một chi nhánh khi tạo. Ai đăng nhập bằng tài khoản này vào thẳng giao diện của chi nhánh đó (mục B ở trên), không thấy cửa hàng chính, chi nhánh khác.
2. Tài khoản này có đủ việc của một shop: bán, khách trả, sắp hàng, đơn hàng, khách và công nợ, thu tiền, thanh toán, nhập hàng nếu được tích (9.3), nhận và trả hàng với kho tổng (CR-004).
3. Tồn cửa hàng chính: chỉ xem số lượng, không thấy giá vốn, không bán được (mục B.3, B.4).
4. Cửa hàng chính (Admin, Chủ shop) thấy và sửa được mọi thứ của chi nhánh, nhận thanh báo khi chi nhánh làm phiếu cần xác nhận.
5. Bán hàng, Thủ kho gán vào chi nhánh vẫn giữ như cũ. Vai trò mới là bộ quyền mẫu đầy đủ của một shop, Admin, Chủ shop vẫn bỏ tích từng quyền được.
6. **Khách đã chốt 22/12/2026 (cách B, thay câu 9.1):** tài khoản Cửa hàng chi nhánh xem được báo cáo, chi phí, lãi của chính chi nhánh mình, không thấy cửa hàng chính và chi nhánh khác. Chủ bỏ tích được từng tài khoản. Server vẫn không gửi dữ liệu của nơi khác xuống máy chi nhánh.

## Ngoài phạm vi

BHXH, thuế, bảng chấm công từng ngày, quỹ riêng của chi nhánh, hoa hồng bán hàng, tính tăng ca; hai chi nhánh chuyển hàng thẳng cho nhau; chi nhánh tự tạo mã hàng.

## Đã làm

**Đợt 1 (23/12/2026), phần A:**

- Server chỉ gửi cho nhân viên chi nhánh dữ liệu của chi nhánh đó, cộng danh mục mã hàng và số tồn cửa hàng chính. Không gửi giá vốn, phí chuyển hàng, nhà cung cấp, chi phí, vốn, sản xuất, dữ liệu chi nhánh khác.
- Ghi vào dữ liệu của nơi khác thì server từ chối. Đổi người sang chi nhánh khác thì máy họ nhận lại dữ liệu ngay.
- Giá vốn chi nhánh do server tính bằng đúng hàm của app; chỉ người có quyền Xem lợi nhuận nhận được. Số khớp máy Chủ shop.
- Test: `test/brview.test.mjs`, giao diện `CR-01`, `CR-02`.

**Đợt 2 (23/12/2026), phần B và mục 25:**

- Vai trò Cửa hàng chi nhánh, bắt buộc chọn chi nhánh khi tạo; đăng nhập vào thẳng màn chi nhánh. Đổi chi nhánh ở màn Nhân viên.
- Màn chi nhánh có trang chủ, menu Khách, Đơn hàng, Thanh toán, Báo cáo, Bàn giao như cửa hàng chính; mỗi mã hiện tồn chi nhánh và tồn cửa hàng chính.
- Phiếu sắp hàng riêng của chi nhánh, chuyển thành phiếu bán. In tem phiếu chi nhánh. Bàn giao riêng từng chi nhánh.
- Admin, Chủ shop có ô "Nơi làm việc" để vào từng chi nhánh.
- Test: `test/brview.test.mjs`, giao diện `CR-03` đến `CR-07`.

**Đợt 3 (23/12/2026), phần C, D, E:**

- Form chi phí, bảng lương có ô "Của nơi nào". Danh sách Vốn và chi phí lọc theo nơi, file Excel có cột "Của nơi".
- Trùng người, trùng tháng thì hỏi lại trước khi lưu lương.
- Màn chi nhánh có mục Chi phí; Báo cáo chi nhánh có chi phí, lương, lãi ròng. Báo cáo chính có bảng "Lãi ròng từng nơi", cộng đúng bằng lãi ròng cả shop.
- Test: `test/chiphi.test.mjs`, giao diện `CR-08` đến `CR-10`.

**Đợt 4 (23/12/2026), phần F:**

- Quyền "Chi nhánh nhập hàng nhà cung cấp" ở màn Nhân viên, mặc định tắt, server kiểm.
- Nút "Nhập hàng NCC" ở màn chi nhánh: chọn nhà cung cấp, số lượng, giá nhập, số trả ngay. Tồn chi nhánh, nợ nhà cung cấp, Tồn quỹ đổi cùng lúc; cửa hàng chính không đổi.
- Sửa, hủy cần mật mã và lý do; hàng đã bán thì không hủy được, nhưng sửa giá được.
- Test: `test/nhapcn.test.mjs`, giao diện `CR-11` đến `CR-13`.

**Đã tự chốt ở đợt 4:** nhà cung cấp mới do cửa hàng chính thêm vào danh bạ, chi nhánh chỉ chọn. Không trả quá tổng tiền phiếu. Phiếu đã hủy thì lập phiếu mới, không khôi phục.

**Đã tự chốt ở đợt 3:** tài khoản chi nhánh được xem lãi thì thấy tổng tiền lương, không thấy tên và lương từng người. Chi phí cũ không ghi nơi là của cửa hàng chính, riêng phí chuyển hàng tính cho chi nhánh nhận.

**Đã tự chốt ở đợt 2:** nhận hàng từ kho tổng vẫn do cửa hàng chính lập phiếu gửi, chi nhánh duyệt (như CR-004). Phiếu sắp hàng của chi nhánh chưa giao cho Nhân viên giao. Vai trò mới không có Nhập khác, vì việc đó làm hàng tăng mà không có nợ hay tiền ra.

**Đã tự chốt ở đợt 1:** nhân viên chi nhánh không có quyền Xem lợi nhuận thì cũng không thấy giá vốn, kể cả khi đang tích Xem giá vốn (theo mục A.3). Tin Bàn giao của chi nhánh tách riêng, màn hình làm ở đợt 2.
