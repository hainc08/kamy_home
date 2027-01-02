# Bộ testcase Kamyhome

File này sinh tự động từ `test/ui/*.mjs` (lệnh `node test/ui/tai-lieu.mjs`). Sửa testcase ở file test, đừng sửa ở đây.

- 993 ca giao diện, chạy bằng Chrome thật với máy chủ và dữ liệu tạm: `node test/ui/run.mjs`
- Chạy một nhóm: `node test/ui/run.mjs PH-,CN-12`; cỡ máy tính: thêm `--vp=pc`. Kết quả và ảnh lỗi ở `test/ui/ket-qua/` (không lên git).
- Phần máy chủ (đăng nhập, lưu trữ, sao lưu, nạp dữ liệu, lịch sử) có test riêng: `npm test`.
- Mã “Yêu cầu” trỏ về `docs/spec/`; G-xx, E4, E6, F5 là lỗi ghi ở đợt rà soát trước. Dữ liệu trong mọi ca đều là dữ liệu bịa.

## Kho, mã hàng, phiếu nhập xuất, phiếu sắp hàng, đơn hàng (docs/spec/01)

File `test/ui/a-kho.mjs`, 36 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| KHO-01 | US-SP-01, BR-SP-01 | Cao | Tạo mã có màu, size và tồn ban đầu | Chưa có mã hàng | Kho → + Tạo mã → mã “ao 01”, màu Đen, Trắng, size S, M, giá vốn 100.000, tồn Đen S = 5 → Lưu | Mã lưu là AO-01, tồn Đen S = 5, có 1 phiếu nhập ban đầu 5 cái |
| KHO-02 | US-SP-01, CR-006 A | Cao | Không cho tạo trùng mã | Đã có AO-01 | Tạo mã mới cũng tên AO-01, bấm Lưu | Báo ngay dưới ô mã, nút Lưu khóa, mã cũ không đổi |
| KHO-03 | BR-SP-01 | Vừa | Chặn mã có ký tự lạ và mã không có màu | Form tạo mã | Lưu mã “ÁO/1”; lưu mã A02 không có màu | Báo lỗi mã; báo “Cần ít nhất 1 màu”; không lưu gì |
| KHO-04 | US-SP-02, BR-SP-03, CR-016 | Cao | Mã hết hàng thì đổi được mã, phiếu cũ đổi theo | AO-01 tồn 0 mọi nơi, có 3 phiếu | Sửa AO-01 → đổi thành AO-99 → Lưu → đồng ý | Còn AO-99, không còn AO-01, 3 phiếu hiện AO-99 |
| KHO-05 | BR-SP-02, CR-016 | Vừa | Bấm Xóa màu, Xóa size đang còn hàng thì bị chặn; màu hết hàng xóa được | Đen size S 10, M 20; Trắng 0 | Sửa AO-01 → bấm xóa màu Đen, xóa size M; xóa màu Trắng → Lưu | Đen và M bị chặn, báo còn ở đâu, không hỏi; Trắng xóa được, tồn giữ nguyên |
| KHO-06 | BR-SP-04, CR-016 | Cao | Không xóa được mã, chỉ dừng kinh doanh và kinh doanh lại | AO-01 tồn 30 | Chi tiết mã → Dừng kinh doanh; thử nhập thêm, bán 1 cái; Kinh doanh lại | Không có nút Xóa mã; mã còn, tồn 30, có nhãn; không nhập thêm được, bán được; mở lại thì nhập được |
| KHO-07 | 1.2 Bộ lọc nhanh | Vừa | Ô số liệu và bộ lọc Hết hàng, Sắp hết | 3 mã: tồn 0, 5 và 60 | Mở Kho; bấm ô “mã đã hết hàng”; bấm ô “mã sắp hết” | 3 mã, 65 sản phẩm; hết hàng ra H0; sắp hết ra H5 |
| KHO-08 | Mục 8, tìm không dấu | Vừa | Tìm mã theo tên không dấu | A1 “Áo khoác đỏ”, A2 “Quần bò” | Gõ “ao khoac do” ở ô tìm Kho | Chỉ còn A1 |
| KHO-09 | 1.3, BR-ADJ-02 | Cao | Chia số lượng tổng vào size | Đen có 30 chưa chia size | Sửa số tồn → S 10, M 20 → Lưu | Tồn S 10, M 20; phiếu điều chỉnh ròng bằng 0; giá vốn không đổi |
| KHO-10 | 1.3 | Cao | Chia size sai tổng thì không cho lưu | Đen có 30 chưa chia size | Sửa số tồn → S 10, M 25 → Lưu | Báo chưa khớp, tồn không đổi |
| KHO-11 | 1.3, BR-ADJ-02 | Cao | Kiểm kê đếm lại tổng tồn | Đen S 10, M 20 | Sửa số tồn → Kiểm kê → Đen S = 7 → Lưu | Tồn S 7, phiếu điều chỉnh -3, giá vốn giữ nguyên |
| KHO-12 | CR-001 (tồn âm) | Cao | Kiểm kê ô đang âm phải có lý do | Đen S tồn -8 | Kiểm kê Đen S = 5 → Lưu → chọn lý do | Hiện hộp hỏi lý do; chưa chọn thì chưa lưu; chọn xong tồn 5, phiếu có lý do |
| PH-01 | US-PH-01, BR-PH-11 | Cao | Bán và thu tiền ngay | Đen M tồn 20, khách nợ 0 | Bán / Xuất → Khách Một → Đen M 3 cái, giá 200.000, trả 500.000 tiền mặt → xác nhận | Tồn 17, 1 khoản thu 500.000 gắn phiếu, khách nợ 100.000 |
| PH-02 | US-PH-02, BR-PH-03, LỆCH-02 | Cao | Bán vượt tồn: cảnh báo; không đồng ý thì không lưu, vẫn bán thì tồn âm | Đen S tồn 2 | Bán 5 cái → cảnh báo → Hủy; bấm lại → Vẫn bán | Lần đầu không lưu; lần sau tồn -3 |
| PH-03 | US-PH-03, BR-PH-09 | Cao | Nhập hàng tính giá vốn bình quân | Tồn 10, giá vốn 100.000 | Nhập 10 cái giá 120.000 từ NCC Một, trả 0 | Tồn 20, giá vốn 110.000, nợ NCC 1.200.000 |
| PH-04 | US-PH-04, NFR-07 | Cao | Hai máy bán cùng lúc không mất lượt ghi | Đen S tồn 5; hai máy mở sẵn phiếu bán 3 cái | Hai máy bấm Xác nhận cùng một lúc | Cả hai phiếu lưu, tồn -1 |
| PH-05 | US-PH-05, BR-PH-04 | Cao | Trả NCC vượt tồn bị chặn | Đen S tồn 2 | Trả hàng NCC 3 cái → lưu | Báo chỉ còn 2 cái, không lưu |
| PH-06 | US-PH-06 | Cao | Sửa phiếu bán: kho và khoản thu tính lại | Đã bán 3 cái, thu 600.000 | Mở đơn → Sửa → 2 cái, trả 400.000 → Xác nhận sửa | Tồn cộng lại 1, chỉ còn 1 khoản thu 400.000, có ghi giờ sửa |
| PH-07 | 1.5, NFR-04 | Cao | Hủy phiếu bán hoàn kho, xóa tiền; khôi phục được | Đã bán 3 cái, thu 600.000 | Mở đơn → Hủy phiếu → đồng ý; sau đó Khôi phục ở nhật ký | Hủy: tồn về 20, không còn khoản thu, có nhật ký. Khôi phục: tồn 17, khoản thu 600.000 trở lại |
| PH-08 | US-PH-07 | Cao | Không cho hủy phiếu nhập khi kho không còn đủ | Nhập 10, đã bán 8 | Mở phiếu nhập → Hủy phiếu | Báo không hủy được, không đổi gì |
| PH-09 | BR-PH-07 | Cao | Khách trả: có hoặc không cộng kho | Đen S tồn 10 | Khách trả 2 cái có cộng kho; trả 1 cái hàng lỗi, bỏ tích cộng kho | Tồn 12 sau cả hai; shop nợ khách 600.000 |
| PH-10 | CR-001 (tồn âm) | Cao | Tồn đang âm vẫn nhập được | Đen S tồn -8 | Nhập 3 cái | Lưu được, tồn -5 |
| PH-11 | BR-PH-02 | Vừa | Không lưu phiếu chưa điền số lượng | Phiếu bán có mã nhưng trống số | Chọn mã, không điền số → Tiếp tục | Báo “Chưa điền số lượng nào” |
| PH-12 | BR-PH-05 | Cao | Màu chưa chia size thì bán theo SL tổng | Đen có 30 chưa chia size | Bán 4 cái ở ô SL tổng | SL tổng còn 26, không sinh tồn theo size |
| PH-13 | BR-PH-12 | Vừa | Bán dưới giá thành phải hỏi lại | Mã có giá thành 100.000 | Bán giá 50.000 | Cảnh báo thấp hơn giá thành; chọn Vẫn bán thì lưu |
| PH-14 | BR-PH-08 | Vừa | Xuất khác (hỏng, tặng) không tính tiền | Đen S tồn 10 | Bán / Xuất → Xuất khác → Khách Một → 2 cái | Tồn giảm 2, khách không nợ |
| PH-15 | 1.4 Đơn giá mặc định | Vừa | Khách trả hàng tự lấy giá đã bán cho khách đó | Đã bán Khách Một giá 180.000 (niêm yết 200.000) | Khách trả → Khách Một → Đen S 1 cái | Ô giá điền sẵn 180.000 |
| PH-16 | NFR-13 | Vừa | Tải lại trang khi đang làm dở thì còn bản nháp | Phiếu bán đang điền Đen S 2 | Đợi tự lưu nháp → tải lại trang → Tiếp tục | Hỏi bản nháp; tiếp tục thì còn đủ số |
| PK-01 | US-PK-01, 1.6 | Cao | Phiếu sắp hàng chuyển thành phiếu bán | Đen S tồn 10 | Tạo phiếu sắp hàng 5 cái cho Khách Một; mở phiếu → chuyển thành phiếu bán → lưu | Lúc sắp hàng kho không đổi; bán xong tồn 5, phiếu sắp hàng đã xong và gắn phiếu bán |
| DH-01 | 1.7, BR-CN-02 | Vừa | Lọc đơn theo loại và “Chỉ đơn còn nợ” | 1 phiếu nhập đã trả đủ, 1 phiếu bán đủ tiền, 1 phiếu bán còn nợ | Đơn hàng → Tất cả ngày → loại Bán → tích Chỉ đơn còn nợ | Lần lượt 3, 2, 1 đơn |
| KHO-41 | BR-SP-03, CR-016 | Cao | Còn hàng thì không đổi được mã; đổi tên màu thì tồn chi nhánh, hàng ở xưởng, tồn đầu kỳ đổi theo | AO-01 Đen S: Q1 có 10, xưởng may giữ 5; có định mức và dòng tồn đầu kỳ | Mở sửa AO-01, thử đổi thành AO-09; trả mã cũ, đổi màu Đen thành Than → Lưu | Ô mã bị khóa, báo còn ở đâu; Q1 có 10 và xưởng giữ 5 ở màu Than |
| KHO-42 | CR-016 | Cao | Xóa màu, size còn hàng thì bị chặn | AO-01: Đen còn ở kho tổng; Q1 còn 4 Trắng size M, kho tổng hết Trắng | Sửa AO-01, bỏ màu Trắng → Lưu | Báo màu Trắng còn ở Q1, không hỏi xóa số tồn, mã giữ nguyên |
| KHO-43 | CR-015 | Cao | Đổi tên màu thì phiếu cũ đổi theo, đổi chéo hai tên cũng đúng | AO-01 hết hàng, màu Đen, Trắng; đơn cũ bán 3 Đen S và 2 Trắng M | Sửa mã: Đen → Trắng, Trắng → Đen → Lưu | Đơn cũ thành 3 Trắng S và 2 Đen M, không trộn |
| KHO-44a | CR-082 | Cao | Đổi tên màu, thêm màu, đổi tên hàng khi hàng còn ở ô SL tổng: không hỏi xóa, không mất số nào | AO-01: Đen S 5, Trắng 40 chưa chia size; AO-02: Đen −3 ở SL tổng, Trắng S 7 | AO-01: Trắng → Kem rồi lưu; thêm màu Xanh rồi lưu; AO-02: đổi tên hàng rồi lưu | AO-01 vẫn Đen S 5, Kem 40; phiếu cũ thành màu Kem, số lượng, tiền giữ nguyên; AO-02 không đổi số nào |
| KHO-44b | CR-082 | Cao | Đổi tên màu, thêm màu, đổi tên hàng khi hàng còn ở ô SL tổng: không hỏi xóa, không mất số nào | AO-01: Đen S 5, Trắng 40 chưa chia size; AO-02: Đen −3 ở SL tổng, Trắng S 7 | AO-01: Trắng → Kem rồi lưu; thêm màu Xanh rồi lưu; AO-02: đổi tên hàng rồi lưu | AO-01 vẫn Đen S 5, Kem 40; phiếu cũ thành màu Kem, số lượng, tiền giữ nguyên; AO-02 không đổi số nào |
| KHO-45 | CR-082, CR-016 | Cao | Xóa màu còn hàng ở ô SL tổng vẫn bị chặn | AO-01 còn 40 Trắng chưa chia size | Sửa mã, bỏ màu Trắng, lưu | Báo còn hàng, không lưu |

## Khách, NCC, công nợ, thanh toán, chứng từ (docs/spec/02)

File `test/ui/b-khach.mjs`, 15 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CN-01 | US-CN-01, BR-CN-01 | Cao | Công nợ khách đúng công thức | Nợ đầu kỳ 1.000.000; bán 3.000.000; trả hàng 500.000; đã thu 2.000.000 | Mở chi tiết Khách Một | Còn nợ 1.500.000, khớp số ở danh sách khách |
| CN-02 | 2.4, BR-TT | Cao | Thu nợ khách từ màn khách | Khách Một nợ 1.500.000 | Chi tiết khách → Thu tiền → 500.000 chuyển khoản → Lưu | 1 khoản thu 500.000 chuyển khoản, còn nợ 1.000.000 |
| CN-03 | 2.4 | Vừa | Thu nợ số 0 bị chặn | Khách Một nợ 1.500.000 | Thu tiền → xóa số → Lưu | Báo “Nhập số tiền”, không lưu |
| CN-04 | US-ND-01, BR-ND-02, 03 | Cao | Nhập nợ đầu kỳ không làm đổi doanh thu | Khách Hai chưa có giao dịch | Nhập nợ đầu kỳ 2.000.000, đang nợ | Công nợ 2.000.000, doanh thu vẫn 0 |
| CN-05 | BR-ND-01 (trả dư) | Vừa | Nợ đầu kỳ NCC và khách trả dư đúng dấu | NCC Một, Khách Hai | Nhập nợ NCC 3.000.000 (shop đang nợ); Khách Hai trả dư 400.000 | Công nợ NCC -3.000.000, khách -400.000 |
| CN-06 | BR-ND-04 | Vừa | Nhập nợ cũ hàng loạt: tên mới tự tạo, tên trùng bị chặn | Chưa có Khách Ba | Nhập nợ cũ hàng loạt: 2 dòng cùng tên Khách Ba → Lưu; sửa dòng 2 thành Khách Một → Lưu | Lần đầu báo tên bị trùng; lần sau lưu đủ 2 khách |
| CN-07 | BR-CN-02 | Cao | Trả sau không gắn phiếu thì trừ vào phiếu cũ trước | 2 phiếu bán 400.000 và 600.000 chưa trả; thu 500.000 không gắn phiếu | Xem còn nợ từng phiếu | Phiếu cũ hết nợ, phiếu mới còn 500.000 |
| CN-08 | BR-TT-01 | Vừa | Sửa khoản thu | Khoản thu 2.000.000 | Thu chi → khoản thu → Sửa → 1.800.000 → Lưu → đồng ý | Khoản thu 1.800.000, công nợ 1.700.000 |
| CN-09 | BR-TT-02, NFR-04 | Cao | Xóa khoản thu rồi khôi phục | Khoản thu 2.000.000 | Thu chi → mở khoản thu → Xóa → đồng ý; khôi phục ở nhật ký | Xóa: nợ 3.500.000; khôi phục: nợ 1.500.000 |
| CN-10 | BR-KH-03, CR-029 | Vừa | Xóa khách còn nợ, còn phiếu: báo lý do, không xóa | Khách Một nợ 1.500.000, có phiếu bán và lần trả tiền | Chi tiết khách → Sửa thông tin → Xóa | Báo Chưa xóa được kèm số phiếu đang dùng tới; khách vẫn còn |
| CN-11 | 2.1, BR-KH-01 | Vừa | Thêm khách mới, bắt buộc có tên | Màn Khách | + Thêm mới → Khách xưởng → bỏ trống tên → Lưu; điền “Chị Lan” → Lưu | Báo “Cần nhập tên”; sau đó có khách Chị Lan |
| CN-12 | G-12, 1.5 | Cao | Hủy đơn mà khách đã trả tiền riêng | Bán chịu 600.000, khách trả sau 600.000 không gắn phiếu | Hủy đơn bán | Công nợ thành -600.000 (shop giữ tiền của khách) và người hủy được báo trước điều này |
| CT-01 | G-14, BR-CT-02 | Vừa | Sửa phiếu bán không làm mất ảnh chứng từ chuyển khoản | Bán 3 cái, chuyển khoản 600.000, khoản thu có 1 ảnh chứng từ | Sửa phiếu còn 2 cái, trả 400.000 | Ảnh chứng từ vẫn gắn với khoản thu của phiếu |
| CT-02 | BR-CT-01 | Vừa | Đính ảnh chuyển khoản khi thu tiền | Khách Một nợ 1.500.000 | Thu tiền → Chuyển khoản → chọn ảnh → Lưu | Khoản thu có ảnh chứng từ xem được |
| CN-13 | 2.1 Nhóm, BR-KH-02 | Vừa | Ô chọn khách chỉ hiện đúng nhóm | Có khách xưởng, khách chi nhánh, NCC | Mở ô chọn khách ở phiếu bán và ô chọn NCC ở phiếu nhập | Phiếu bán: chỉ khách xưởng; phiếu nhập: chỉ NCC hàng |

## Đăng nhập, nhân viên, phân quyền (docs/spec/00 mục 3, docs/spec/06)

File `test/ui/c-quyen.mjs`, 20 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DN-01 | BR-AU-01…04 | Cao | Màn đăng nhập chỉ có tài khoản và mật khẩu, báo lỗi không lộ tên nào có thật | Tài khoản chu có thật | Nhập chu sai mật khẩu; tài khoản không có; nhập email thay tài khoản | Hai ô nhập, một nút; cả ba lần cùng một câu “Tài khoản hoặc mật khẩu không đúng” |
| DN-02 | BR-AU-05 | Cao | Admin đăng nhập, tải lại trang vẫn còn đăng nhập | Tài khoản cũ tạo bằng email | Đăng nhập bằng phần trước @ → tải lại trang | Vào app với toàn quyền, có mục Nhân viên, không hỏi lại mật khẩu |
| DN-03 | BR-AU-06 | Cao | Có nút Đăng xuất trong Cài đặt | Đang đăng nhập | Cài đặt → Đăng xuất | Về màn đăng nhập, phiên cũ hết dùng |
| DN-04 | BR-AU-06 | Cao | Đăng xuất bằng /logout | Đang đăng nhập | Mở /logout | Về màn đăng nhập, phiên cũ hết dùng |
| DN-05 | BR-AU-07 | Cao | Nhân viên không tự đổi được mật khẩu, được chỉ cách liên hệ quản trị | Nhân viên Bán hàng đang đăng nhập | Mở Cài đặt; gọi thẳng API đặt lại mật khẩu | Không có ô đổi mật khẩu, có câu liên hệ quản trị; API trả 403 |
| DN-06 | 6.1 | Thấp | Màn đăng nhập ghi cách xử lý khi quên mật khẩu | Chưa đăng nhập | Đọc chữ ở màn đăng nhập | “Quên mật khẩu? Liên hệ quản trị để được đặt lại.” |
| NV-01 | US-NV-01 | Cao | Admin tạo tài khoản Thủ kho, nhân viên vào thẳng app đúng quyền | Admin mở màn Nhân viên | Tạo tài khoản → kho_1, vai trò Thủ kho, mật khẩu ban đầu; người đó đăng nhập | Vào app ngay, không hỏi tên, có quyền Thủ kho |
| NV-02 | Ma trận quyền: Bán hàng | Cao | Nhân viên Bán hàng chỉ thấy phần của mình | Nhân viên quyền Bán hàng | Mở app, xem trang chủ, menu, chi tiết mã hàng | Có Bán / Xuất; không có Nhập hàng, Báo cáo, Nhân viên; không thấy giá vốn |
| NV-03 | Ma trận quyền: Thủ kho | Cao | Thủ kho không thấy khách và tiền | Quyền: sửa mã, nhập, xuất, sản xuất, xem đơn | Mở app, xem menu, trang chủ | Có Nhập hàng; không có Khách, Thu chi, Báo cáo, Nhân viên |
| NV-04 | Ma trận quyền: Chỉ xem | Cao | Người chỉ xem kho không có nút ghi nào | Chỉ có quyền Xem kho | Mở trang chủ và chi tiết mã | Không có Tạo mã, Nhập, Bán, Khách trả, Sửa số tồn, Xóa mã |
| NV-05 | NFR-02, G-07 | Cao | Server chặn nhân viên ghi dữ liệu ngoài quyền | Nhân viên Bán hàng, gọi thẳng vào server (không qua giao diện) | Đổi giá vốn mã; thêm khoản vốn; xóa nhật ký; tự xóa khoản thu | Server từ chối cả bốn |
| NV-06 | NFR-02, R1 | Cao | Server không gửi dữ liệu ngoài quyền xuống máy nhân viên | Nhân viên chỉ xem kho; shop có lương, giá vốn, công nợ | Xem dữ liệu server gửi về máy nhân viên | Không có khoản lương, giá vốn, khoản thu chi |
| NV-07 | G-13, 6.2 | Cao | Xóa tài khoản qua giao diện: bị đẩy ra ngay và không vào lại được | Nhân viên đang mở app | Admin mở Nhân viên → bấm vào người đó → Xóa tài khoản → đồng ý | Máy nhân viên về màn đăng nhập; đăng nhập lại bị từ chối |
| NV-08 | Cập nhật quyền tức thì | Cao | Đổi quyền thì máy nhân viên đổi ngay, không cần tải lại | Nhân viên Bán hàng đang mở app | Admin bấm vào người đó → tích Nhập hàng → Lưu quyền | Trong 3 giây máy nhân viên hiện nút Nhập hàng |
| NV-09 | CR-001, G-01 | Cao | Nhân viên không có quyền thì không nhập được tồn đầu kỳ | Thủ kho không có quyền Ghi vốn | Tìm nút Nhập tồn đầu kỳ; gọi thẳng server | Không có nút, server từ chối; tồn không đổi |
| NV-10 | G-05 | Cao | Chủ shop tạo được nhân viên, không tạo được Chủ shop, không sửa được Admin | Tài khoản vai trò Chủ shop | Mở Nhân viên → tạo tài khoản; mở chi tiết Admin và chính mình | Tạo được; danh sách vai trò không có Chủ shop; chi tiết Admin và của chính mình chỉ xem, ô quyền bị khóa, không có nút lưu |
| NV-11 | 6.2 | Vừa | Màn Nhân viên không còn hướng dẫn mời qua Gmail, claude.ai | Admin | Mở Nhân viên | Không nhắc Gmail, claude.ai, Share |
| NV-12 | G-16 | Vừa | Nhân viên có quyền sản xuất thêm được công đoạn | Nhân viên có Xem và Ghi sản xuất | Lưu cài đặt công đoạn | Server cho lưu (đặc tả 03 mục 3.1: quyền m_edit + m_view) |
| NV-13 | Ma trận quyền: hủy phiếu | Cao | Không có quyền Hủy phiếu thì không thấy nút hủy | Nhân viên Bán hàng, có 1 phiếu bán | Mở đơn | Không có nút Hủy phiếu |
| NV-14 | Bảo mật, mất quyền giữa chừng | Cao | Người chưa được mời không đọc được gì | Không đăng nhập | Gọi /api/me, /api/events, /api/audit, ảnh, lưu dữ liệu | Tất cả trả 401 |

## Sản xuất, phiếu cắt, trở hàng, hàng hỏng (docs/spec/03 mục 3.1–3.5)

File `test/ui/d-sanxuat.mjs`, 16 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SX-01 | US-SX-01, BR-SX-01 | Cao | Giao hàng cho nhà may | Xưởng May chưa giữ hàng | Sản xuất → Nhà may → Giao → Xưởng May → AO-01 Đen 100, giá 15.000 → Lưu | Xưởng May giữ 100, chưa nợ tiền công |
| SX-02 | US-SX-02, BR-SX-02, 09, 10 | Cao | Nhà may trả 95, hỏng 5, có trừ đền | Xưởng May giữ 100, giá 15.000/cái, giá thành có định mức | Nhà may → Trả hàng → Giặt A 95, hỏng 5 → tích trừ đền → Lưu | Công 1.425.000; May giữ 0; Giặt giữ 95; có khoản đền 5 cái; nợ công = công − đền |
| SX-03 | US-SX-03, BR-SX-06 | Cao | Hoàn thiện xuất về kho theo size | Hoàn Thiện A giữ 95 đen | Hoàn thiện → về kho: S 45, M 50 → Lưu | Tồn Đen S 45, M 50; có phiếu nhập từ sản xuất; Hoàn Thiện A giữ 0 |
| SX-04 | US-SX-04, BR-SX-08 | Cao | Không xóa được phiếu giao khi hàng đã chuyển tiếp | Giao May 100, May đã chuyển 95 sang Giặt | Mở phiếu giao → Xóa | Báo “Không xóa được: hàng của phiếu này đã được chuyển tiếp”, phiếu còn nguyên |
| SX-05 | BR-SX-04, 3.3 Trả tiền công | Cao | Trả tiền công cho xưởng | Xưởng May được công 1.425.000 | Trả tiền công 1.000.000 tiền mặt | Còn nợ xưởng 425.000 |
| SX-06 | BR-SX-01 (chuyển vượt) | Vừa | Xưởng trả nhiều hơn số đang giữ: cảnh báo, ghi thừa hàng | Xưởng May giữ 100 | Trả 103 sang Giặt A | Có cảnh báo thừa; May giữ 0 (không âm), Giặt giữ 103 |
| SX-07 | 3.3 Lỗi | Vừa | Trả hàng mà chưa chọn nơi chuyển đến | Xưởng May giữ 100 | Nhà may → Trả hàng → chọn xưởng, không chọn nơi nhận → Lưu | Báo “Chưa chọn nơi chuyển đến”, không lưu |
| SX-08 | NFR-04, BR-SX-08 | Cao | Xóa phiếu hoàn thiện thì trừ lại kho | Hoàn thiện giữ 95, đã xuất về kho S 45, M 50 | Mở phiếu hoàn thiện → Xóa → đồng ý | Tồn về 0, phiếu nhập đi kèm bị xóa, Hoàn Thiện giữ lại 95 |
| SX-09 | G-15, BR-SX-06 | Cao | Giá vốn của mã cập nhật theo hàng sản xuất về kho | Mã giá vốn 100.000, tồn 0; phiếu hoàn thiện có giá thành 83.000 | Hoàn thiện xuất về kho 95 cái | Giá vốn mã và giá vốn trên phiếu nhập là 83.000 |
| CAT-01 | BR-CO-01, 02, 03 | Cao | Phiếu cắt: tạo → báo đã cắt → giao đi | Chưa có phiếu cắt | Tạo phiếu cắt Đen 50; mở phiếu → Báo đã cắt 48; Giao đi 48 cho In Thêu A | Phiếu cắt “Đã cắt” 48; kho cắt nháp 48 rồi còn 0; In Thêu A giữ 48; có tin ở Bàn giao |
| CAT-02 | G-10 | Vừa | Xóa phiếu báo cắt thì phiếu cắt quay về Chờ cắt | Phiếu cắt đã báo cắt 48 | Mở phiếu báo cắt ở sản xuất → Xóa | Kho cắt nháp về 0 và phiếu cắt về “Chờ cắt” để làm lại |
| CAT-03 | BR-CO (xóa mềm) | Vừa | Xóa và khôi phục phiếu cắt | Phiếu cắt Chờ cắt | Xóa → mục Đã xóa → Khôi phục | deleted rồi về open |
| TH-01 | BR-SH-01, 02 | Cao | Trở hàng: tạo phiếu, chia cho 2 khách | Đen S tồn 10 | Tạo phiếu trở hàng Đen S 6; chia Khách Một 4, Khách Hai 2 | Kho không đổi; 2 phiếu sắp hàng 4 và 2; phiếu trở “Đã chia hết” |
| TH-02 | G-09 | Vừa | Xóa phiếu sắp hàng tạo từ trở hàng thì số đã chia trả lại | Phiếu trở 6 cái, đã chia hết cho Khách Một (1 phiếu sắp hàng) | Xóa phiếu sắp hàng đó | Phiếu trở hàng còn 6 cái để chia lại |
| HH-01 | BR-SX-11, 12 | Vừa | Bán thanh lý và từ thiện hàng hỏng | Hoàn thiện làm hỏng 5 cái | Thanh lý: bán 2 cái giá 30.000; từ thiện 1 cái; thử bán 10 cái | Còn 2 cái hàng hỏng, doanh thu thanh lý 60.000; bán 10 bị chặn |
| CD-01 | BR-CD-01…03 | Vừa | Thêm công đoạn mới | 5 công đoạn chuẩn | Cài đặt công đoạn → thêm “Đính đá” | Có công đoạn Đính đá nằm trước Hoàn thiện và một xưởng cùng tên |

## Vải, nguyên phụ liệu, định mức, NCC vải/NVL (docs/spec/03 mục 3.6)

File `test/ui/e-nvl.mjs`, 13 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NVL-01 | 3.6 Mã NVL, BR-NVL quy đổi | Cao | Tạo mã NVL có quy đổi đơn vị mua/dùng | Chưa có NVL | Tạo CUC: mua theo hộp, 1 hộp = 100 cái, giá 50.000/hộp, tồn 3 hộp | Giá lưu 500/cái; tồn 300 cái |
| NVL-02 | US-NVL-01, BR-NVL-02, 03 | Cao | Mua NVL tính giá bình quân, ghi nợ NCC | Chỉ tồn 10 giá 20.000 | Mua 10 cuộn giá 30.000 từ NCC Chỉ, chưa trả | Tồn 20, giá 25.000, nợ NCC 300.000 |
| NVL-03 | BR-NVL-04 | Cao | Xuất NVL vượt tồn bị chặn | Chỉ tồn 10 | Xuất dùng 12; rồi 4 | 12 bị chặn “Không đủ tồn”; 4 thì tồn còn 6 |
| NVL-04 | US-NVL-02, BR-NVL-05 | Cao | Giao may tự trừ NVL theo định mức, báo cắt chưa trừ (CR-068) | Chỉ tồn 100, AO-01 định mức 0,5 cuộn/cái | Báo cắt 100 cái AO-01, rồi giao cả 100 cho Xưởng May | Sau báo cắt tồn vẫn 100; sau giao may còn 50, phiếu xuất tự động gắn phiếu giao may |
| NVL-05 | BR-SX-08 | Cao | Xóa phiếu giao may thì hoàn lại NVL đã trừ | Đã báo cắt 100, giao may 100, trừ 50 cuộn | Xóa phiếu giao may | Tồn chỉ về 100, phiếu xuất tự động bị xóa |
| NVL-06 | BR-NCCV-01, 02 | Cao | Trả tiền NCC NVL | Nợ NCC Chỉ 300.000 | Trả NCC 200.000 | Còn nợ 100.000 |
| NVL-07 | BR-NCCV-02 | Vừa | Trả NCC NVL nhiều hơn nợ phải hỏi lại | Nợ NCC Chỉ 300.000 | Trả 500.000 | Có câu hỏi xác nhận trả vượt; đồng ý thì thành trả trước 200.000 |
| NVL-08 | BR-NVL-04 Trả lại NCC | Vừa | Trả lại NVL cho NCC giảm nợ và giảm tồn | Đã mua 10 cuộn chưa trả 300.000; tồn 10 | Xuất → Trả lại NCC → 4 cuộn giá 30.000 | Tồn 6, nợ 180.000 |
| NVL-09 | Định mức, 5.6 Giá thành | Cao | Giá thành = định mức NVL + công + khác | Chỉ 20.000/cuộn | Định mức AO-01: 0,5 cuộn chỉ; công cắt 5.000, may 15.000; khác 2.000 | Giá thành 32.000 |
| VAI-01 | BR-VAI-01 | Cao | Nhập vải theo cây (yard, tệ, cước) | Có NCC Vải | Nhập vải V01 màu Đen, 2 cây 100 y và 50 y; giá 10 tệ/y, tỷ giá 3.500, cước 100 kg × 5.000 trả đủ ngay | Tồn 137,16 m; tiền 5.250.000 + 500.000; giá/m = 41.922 |
| VAI-02 | BR-VAI-03 | Vừa | Kiểm kê vải: thiếu thì trừ tồn và ghi lý do | Vải nhập qua giao diện 2 cây 60 m và 40 m | Kiểm kê vải → cây 60 còn 55 → lý do Hao hụt → Lưu | Tồn 95 m, có phiếu hao hụt 5 m |
| NVL-10 | BR-NVL-04 Bán lại | Vừa | Không cho tạo trùng mã NVL | Đã có mã CHI | Tạo mã CHI lần nữa | Báo mã đã có |
| NVL-11 | Yêu cầu 20, NFR-04 | Cao | Khôi phục phiếu mua NVL: nợ và tồn quỹ không bị tính hai lần | Mua 10 cuộn 300.000 chưa trả, đã xóa phiếu | Khôi phục ở mục Phiếu đã hủy, xóa | Nợ NCC 300.000, một phiếu, tồn về 20 |

## Chi nhánh cửa hàng (docs/spec/04 mục 4.1)

File `test/ui/f-chinhanh.mjs`, 17 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CNH-01 | 4.1 | Vừa | Thêm chi nhánh, bắt buộc có tên | Chưa có chi nhánh | Thêm chi nhánh: để trống tên → Lưu; nhập tên → Lưu | Báo “Cần nhập tên chi nhánh”; lần hai lưu được |
| CNH-02 | US-CNH-01, BR-CNH-04 | Cao | Chuyển hàng từ kho tổng sang chi nhánh, có phí | Kho tổng AO-01 Đen S 20 | Chi nhánh Q1 → Nhận hàng từ kho tổng → 10 cái, phí 30.000 tiền mặt → Lưu | Kho tổng 10, chi nhánh 10, chi phí “Chuyển hàng chi nhánh” 30.000 đã trả, doanh thu không đổi |
| CNH-03 | 4.1 (vượt tồn), CR-085 | Cao | Chuyển quá tồn kho tổng: Chủ shop phải bấm Vẫn chuyển, kho tổng âm | Kho tổng 20 | Chuyển 25 cái sang Q1, Vẫn chuyển | Kho tổng −5, có phiếu chờ chi nhánh nhận (nhân viên bị chặn: CTB-02) |
| CNH-04 | BR-CNH-02 | Cao | Chi nhánh bán cho khách lẻ: mặc định trả đủ | Q1 có 10 cái | Bán 3 cái giá 200.000, khách lẻ, để trống ô trả tiền | Q1 còn 7; khoản thu 600.000; kho tổng không đổi |
| CNH-05 | BR-CNH-02, 03 | Cao | Chi nhánh bán cho khách quen: mặc định ghi nợ | Q1 có 10 cái | Bán 3 cái cho Khách Một, để trống trả tiền; rồi thu nợ 250.000 | Nợ ở chi nhánh 600.000 rồi còn 350.000; nợ kho tổng vẫn 0 |
| CNH-06 | 4.1 (bán vượt tồn) | Cao | Chi nhánh bán quá tồn: cảnh báo, vẫn lưu được | Q1 có 10 cái | Bán 12 cái | Có cảnh báo “tồn chi nhánh sẽ âm”; đồng ý thì tồn −2 |
| CNH-07 | 4.1 ret | Cao | Khách trả hàng ở chi nhánh, có và không nhập lại tồn | Q1 có 10 cái | Khách trả 2 cái (nhập lại tồn); trả 1 cái hỏng (bỏ tích) | Tồn 12 sau phiếu đầu, không đổi sau phiếu hai |
| CNH-08 | 4.1 back | Cao | Trả hàng tốt về kho tổng | Q1 có 10, kho tổng 20 | Trả về kho 4 cái, hàng tốt | Q1 còn 6, kho tổng 24 |
| CNH-09 | 4.1 back dmg | Vừa | Trả hàng hỏng về kho tổng vào mục hàng hỏng | Q1 có 10, kho tổng 20 | Trả về kho 3 cái, hàng hỏng | Q1 còn 7, kho tổng vẫn 20, hàng hỏng 3 |
| CNH-10 | 4.1 wsh | Cao | Gửi lại xưởng từ chi nhánh | Q1 có 10 | Gửi lại xưởng 5 cái → Hoàn Thiện A | Q1 còn 5, xưởng giữ 5, có phiếu sản xuất |
| CNH-11 | 4.1 xin, xout | Vừa | Nhập khác, xuất khác ở chi nhánh; xuất quá tồn bị chặn | Q1 có 10 | Nhập khác 5; xuất khác 3; xuất khác 100 | Tồn 15 → 12; lần ba bị chặn |
| CNH-12 | BR-CNH-04, 05 | Cao | Hủy phiếu chuyển hàng có phí, hai bên đồng ý; không khôi phục được | Đã chuyển xong 10 cái phí 30.000 | Hủy phiếu, đồng ý hủy; gọi khôi phục | Hủy: kho tổng 20, Q1 0, bỏ khoản phí; khôi phục: báo lập phiếu mới, số không đổi |
| CNH-13 | BR-CNH-05 | Cao | Xóa phiếu bán chi nhánh thì khoản thu đi theo | Q1 bán 3 cái thu 600.000 | Xóa phiếu; khôi phục | Xóa: tồn 10, khoản thu không tính; khôi phục: tồn 7, thu 600.000 |
| CNH-14 | G-11 (rà soát trước) | Cao | Xóa phiếu gửi lại xưởng khi xưởng đã chuyển hàng đi | Q1 gửi 5 cái cho Hoàn Thiện A, hoàn thiện đã nhập về kho tổng 5 | Xóa phiếu gửi lại xưởng của chi nhánh | Không cho xóa, vì hàng đã về kho tổng (nếu không hàng bị nhân đôi) |
| CNH-15 | US-CNH-02, BR-CNH-06 | Cao | Nhân viên chi nhánh chỉ thấy chi nhánh của mình | Nhân viên gán vào Q1; có Q1 và Q2 | Nhân viên mở Chi nhánh | Chỉ thấy Q1; không có nút nhận hàng từ kho tổng và gửi lại xưởng |
| CNH-16 | 4.1 xóa mềm | Vừa | Xóa và khôi phục chi nhánh | Q1 còn 10 cái | Sửa chi nhánh → Xóa chi nhánh; khôi phục | Hộp hỏi nêu còn 10 cái; xóa xong không thấy; khôi phục thấy lại, tồn vẫn 10 |
| CNH-17 | Yêu cầu 20 | Cao | Phiếu gửi lại xưởng: không xóa lẻ ở màn Sản xuất | Q1 có 10, gửi 5 cái cho Hoàn Thiện A | Mở phiếu sản xuất đi kèm → Xóa; rồi xóa ở phiếu chi nhánh | Màn Sản xuất chỉ chỗ xóa, không mất hàng; xóa ở chi nhánh thì hàng về đủ 10 |

## Chi phí, vốn, lương, đầu kỳ, báo cáo, kết sổ, giá vốn FIFO (docs/spec/04 mục 4.2–4.4, docs/spec/05)

File `test/ui/g-tien.mjs`, 20 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CP-01 | US-LG-01, BR-LG-02, 03, CR-077 | Cao | Chi lương trừ ngày nghỉ | Lương tháng 7.800.000, 30 công | Lương nhân viên → thêm Lan 7.800.000; chấm nghỉ cả ngày 1, 2 tháng trước → Trả lương tháng trước | Một khoản Lương nhân viên 7.280.000 |
| CP-02 | BR-LG-03 | Cao | Ghi nhiều hạng mục một lần, chưa trả thì không trừ quỹ | Quỹ 0 | Điền 2 hạng mục 1.000.000 và 500.000, để “Chưa thanh toán” → Lưu; mở 1 khoản → Thanh toán | 2 khoản; quỹ 0; sau khi trả khoản 1.000.000 quỹ −1.000.000 |
| CP-03 | 4.3 lỗi nhập | Vừa | Chặn chi phí trống và lương thiếu tên | — | Lưu khi chưa điền; rồi thêm nhân viên có lương mà không tên | Hai thông báo đúng, không lưu gì |
| CP-04 | 4.2 | Cao | Chi đầu tư, góp vốn vào đúng quỹ | Quỹ 0 | Góp vốn 10.000.000 chuyển khoản; chi đầu tư 3.000.000 tiền mặt đã trả | Tiền mặt không đủ nên 3.000.000 tự trừ vào tài khoản (CR-036): ngân hàng 7.000.000, tiền mặt 0; vốn ban đầu 10.000.000 |
| CP-05 | 4.2 sửa, xóa | Vừa | Sửa rồi xóa khoản chi | Khoản chi 500.000 đã trả | Sửa thành 700.000; xóa | Quỹ −700.000 rồi về 0; nhật ký có dòng xóa |
| QU-01 | 4.4, 5.5 | Cao | Nhập tồn quỹ đầu kỳ | Chưa có | Nhập tiền mặt 5.000.000, tài khoản 20.000.000 | Tồn quỹ 25.000.000, vốn ban đầu 25.000.000, doanh thu 0 |
| QU-02 | 5.5 Bổ sung vốn | Vừa | Bổ sung vốn rồi xóa | Quỹ 0 | Vốn ban đầu → + Bổ sung vốn 2.000.000 tiền mặt; xóa khoản đó | Quỹ và vốn +2.000.000; xóa thì về 0 |
| QU-03 | 5.5 Tồn quỹ | Cao | Tồn quỹ cộng đủ mọi nguồn tiền, đúng tiền mặt và ngân hàng | Khách trả 2.000.000 TM; trả NCC 300.000 CK; trả công xưởng 400.000 TM; đền 100.000; chi phí 150.000 TM; góp vốn 1.000.000 CK; mua NVL trả 200.000 TM | Mở Tồn quỹ | Tổng 1.950.000, tiền đền không tính; trả NCC 300.000 CK lúc tài khoản chưa có tiền nên tự trừ vào tiền mặt (CR-036): tiền mặt 950.000, ngân hàng 1.000.000 |
| OT-01 | 4.4, BR-DK-01, 04 | Cao | Nhập tồn đầu kỳ hàng thành phẩm | AO-01 Đen S 10, giá vốn 100.000 | Nhập tồn đầu kỳ → AO-01 Đen S 5 → Lưu | Tồn 15; vốn ban đầu 500.000; quỹ, doanh thu không đổi |
| OT-02 | BR-DK-03 | Cao | Xóa dòng tồn đầu kỳ thì hoàn lại tồn | Đã nhập tồn đầu kỳ 5 cái | Nhập 5 cái rồi bấm Xóa dòng vừa nhập | Tồn về 10, vốn ban đầu 0, không còn phiếu đầu kỳ |
| OT-03 | BR-DK-02 | Vừa | NVL đầu kỳ số âm = điều chỉnh giảm, không trừ quá số có | Chỉ tồn 10 | Tồn đầu kỳ NVL: +5 rồi −3 rồi −100 | Tồn 15 → 12; lần ba bị từ chối |
| BC-01 | US-BC-01, 5.3 | Cao | Báo cáo lãi lỗ cơ bản | Nhập 20 cái giá 120.000, bán 10 cái giá 200.000 | Báo cáo 7 ngày | Doanh thu 2.000.000, lãi gộp 800.000 |
| BC-02 | 5.3 trả hàng, hao hụt | Cao | Trả hàng không nhập lại, hàng tặng, kiểm thiếu vào đúng ô | Bán 10 × 200.000 (vốn 120.000); khách trả 2 không nhập lại; tặng 1; kiểm thiếu 1; chi phí 100.000 | Kết sổ hôm nay | Doanh thu 1.600.000; giá vốn 1.200.000; hao hụt 240.000; lãi ròng 60.000 |
| BC-03 | 5.4 FIFO | Cao | Giá vốn nhập trước bán trước | AO-01 chưa có hàng | Nhập 10 cái giá 100.000; nhập 10 cái giá 140.000; bán 15 cái giá 200.000 | Giá vốn 1.700.000; 5 cái còn lại trị giá 700.000 |
| BC-04 | 5.5 Vốn thực tế | Cao | Vốn thực tế cân với lãi | Góp vốn 5.000.000; nhập 20 × 120.000 trả đủ; bán 10 × 200.000 thu đủ | Xem Vốn thực tế | Quỹ 4.600.000 + kho 1.200.000 = 5.800.000; hơn vốn ban đầu đúng bằng lãi 800.000 |
| BC-05 | 5.1 kỳ | Vừa | Lọc kỳ báo cáo | 1 phiếu bán hôm nay, 1 phiếu 10 ngày trước | Chọn Hôm nay, 7 ngày, 30 ngày | Số bán 10, 10, 13 |
| BC-06 | BR-CNH, 5.3 | Cao | Lãi chi nhánh cộng vào lợi nhuận ròng | Q1 nhận 10 cái vốn 120.000, bán 5 × 200.000 | Báo cáo 7 ngày | Lợi nhuận ròng 400.000 |
| KS-01 | 5.6 Kết sổ | Cao | Kết sổ cuối ngày đúng tiền thu chi trong ngày | Hôm nay thu 2.000.000 TM, chi phí 150.000 TM; hôm qua thu 999.000 | Kết sổ → Hôm nay; Hôm qua | Thu TM 2.000.000, chi TM 150.000; hôm qua không lẫn vào |
| KS-02 | G-04 (rà soát trước) | Cao | Tiền đền của xưởng không phải tiền mặt chi ra | Hôm nay trừ đền xưởng 300.000 (không có tiền ra khỏi két) | Kết sổ hôm nay so với Tồn quỹ | Chi tiền mặt 0, khớp Tồn quỹ |
| KS-03 | 5.6 Mã bán chạy | Vừa | Gợi ý mã bán chạy sắp hết | 30 ngày bán 30 cái, tồn 5 | Mở Mã bán chạy sắp hết | Có AO-01, còn đủ 5 ngày |

## Mật mã, bàn giao, sao lưu, xuất file, cài đặt, lịch sử (docs/spec/06)

File `test/ui/h-hethong.mjs`, 18 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| MM-01 | 6.3 | Cao | Đặt mật mã: chặn sai dạng, không lưu chữ thật | Chưa đặt mật mã | Đặt “12”; đặt 2468 / 2469; đặt 2468 hai lần | Hai lần đầu báo lỗi; lần ba lưu dạng băm |
| MM-02 | US-PIN-01 | Cao | Hủy phiếu phải nhập mật mã; đúng thì 5 phút không hỏi lại | Đã đặt mật mã | Hủy phiếu bán → nhập mật mã, lý do | Hỏi trước, đúng thì hủy được, server cho miễn hỏi 5 phút |
| MM-03 | US-PIN-01 | Cao | Sai 5 lần thì khóa 5 phút, tải lại trang vẫn khóa | Đã đặt mật mã | Hủy phiếu → nhập sai 5 lần → xóa bộ nhớ trình duyệt, tải lại → nhập đúng | Khóa 5 phút, không hủy được phiếu |
| BG-01 | 6.4 | Cao | Nhắn bàn giao, máy khác thấy ngay | Chủ và nhân viên cùng mở app | Nhân viên gửi “Giao hàng 3h” ở Bàn giao | Máy chủ shop hiện tin và huy hiệu chưa đọc |
| BG-02 | 6.4 notifs | Vừa | Tạo phiếu sắp hàng thì máy khác có thông báo | Chủ và nhân viên cùng mở app | Nhân viên tạo phiếu sắp hàng | Máy chủ shop có thông báo phiếu sắp hàng mới |
| PK-02 | G-08 (rà soát trước) | Cao | Hủy phiếu bán tạo từ phiếu sắp hàng thì phiếu sắp mở lại | Phiếu sắp hàng đã bán xong | Hủy phiếu bán | Phiếu sắp hàng trở về chưa bán, soạn lại được |
| SL-01 | 6.6, US-BK-01 | Cao | Xóa toàn bộ rồi khôi phục từ bản sao lưu | Có mã, phiếu, khoản thu | Đặt mật khẩu bảo mật → Xóa toàn bộ (nhập sai rồi đúng) → từ màn Nhân viên mở Cài đặt → Khôi phục bản sao lưu trước khi xóa | Sai thì không xóa; đúng thì sạch dữ liệu; khôi phục về đủ như cũ |
| SL-03 | 6.6 | Cao | Mở Cài đặt từ màn bất kỳ đều thấy danh sách bản sao lưu | Đã có 1 bản sao lưu | Đang ở Kho → Cài đặt → kéo xuống Khôi phục dữ liệu | Thấy bản sao lưu và nút Khôi phục |
| SL-02 | 6.6 | Cao | Tải toàn bộ dữ liệu JSON, không lộ mật mã | Có dữ liệu, đã đặt mật mã | Cài đặt → Tải toàn bộ dữ liệu (JSON) | File đủ số bản ghi, không có nhóm secure và pin |
| XF-01 | 6.6 Xuất Excel | Cao | Xuất toàn bộ ra Excel | Có dữ liệu | Cài đặt → Xuất toàn bộ ra Excel | File .xlsx mở được, đủ các sheet, đúng tồn |
| XF-02 | 6.6 PDF, x_pdf | Cao | Xuất PDF phiếu bán, báo cáo, kết sổ | Có 1 phiếu bán | Mở phiếu → Xuất PDF; Báo cáo → PDF; Kết sổ → PDF | 3 file PDF hợp lệ |
| CS-01 | 6.7 | Vừa | Cài đặt: tên shop, màu, ẩn mục | Mặc định | Nhập tên shop, đổi màu, ẩn mục Đơn → Lưu → tải lại | Tên shop hiện trên phiếu; màu đổi; không còn mục Đơn ở thanh dưới |
| CS-02 | 6.7 cỡ chữ, ngôn ngữ | Thấp | Đổi cỡ chữ và ngôn ngữ theo máy | Tiếng Việt, cỡ Vừa | Chọn cỡ lớn nhất, English → Lưu | Giao diện to hơn, có chữ tiếng Anh, không lỗi |
| LS-01 | CR-001 Lịch sử thay đổi | Cao | Lịch sử thay đổi ghi ai, lúc nào, cũ → mới | Có dữ liệu | Sửa tên khách; mở Nhân viên → Lịch sử thay đổi | Có dòng Sửa, hiện tên cũ và tên mới |
| LS-02 | CR-001 | Cao | Nhân viên thường không xem được lịch sử thay đổi | Nhân viên bán hàng | Gọi /api/audit bằng tài khoản nhân viên | Bị từ chối (403) |
| AI-01 | CR-002 | Vừa | AI tắt: gõ lệnh, ghim lệnh, đính kèm vẫn có, không treo | Chưa bật AI | Ô tìm ở Kho: xem nút đính kèm; gõ “AO-01” rồi Enter | Có nút đính kèm, tìm ra AO-01, không lỗi |
| CS-03 | CR-024 mục 6 | Vừa | Cài đặt › Cần kiểm tra: liệt kê khách dư tiền, ảnh chứng từ của khoản đã xóa, phiếu sắp hàng và phiếu cắt kẹt; sửa được ngay | Khách Một trả 300.000 không có đơn; 1 ảnh chứng từ của khoản thu đã xóa; 1 phiếu sắp hàng ghi bán xong nhưng phiếu bán đã hủy; 1 phiếu cắt ghi đã cắt nhưng phiếu báo cắt đã xóa | Mở Cài đặt; bấm Mở lại phiếu, Đưa về Chờ cắt | Có 4 dòng; sau khi bấm, phiếu sắp hàng mở lại, phiếu cắt về Chờ cắt, còn 2 dòng |
| CS-04 | CR-024 mục 5, 6 | Cao | Khôi phục đơn bán đã hủy: Cần kiểm tra báo phiếu sắp hàng còn mở để không bán hai lần, bấm là đánh dấu đã bán | Đơn m1 bị hủy làm phiếu sắp hàng q mở lại, sau đó đơn m1 được khôi phục | Mở Cài đặt; bấm Đánh dấu đã bán | Có dòng phiếu sắp hàng còn mở; sau khi bấm phiếu q xong, gắn lại đơn m1 |

## Nhiều máy, mất mạng, tốc độ (docs/spec/00 NFR, docs/spec/07)

File `test/ui/i-nhieumay.mjs`, 12 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DT-01 | NFR-06 thời gian thực | Cao | Máy A bán, máy B thấy tồn mới ngay | Hai máy cùng mở Kho, tồn 10 | Máy A bán 4 cái | Máy B thành 6 trong 2 giây, không tải lại |
| DT-02 | NFR-07 | Cao | Ba máy cùng bán một mã: không mất lượt trừ kho | Tồn 20 | 3 máy cùng lúc bán 2, 3, 4 cái | Tồn 11, đủ 3 phiếu |
| DT-03 | 7, merge ở server | Cao | Hai máy sửa hai ô khác nhau của một mã | Máy A, B cùng mở form sửa AO-01 | A đổi giá bán 250.000 và lưu; B đổi tên và lưu sau | Giữ cả hai thay đổi |
| DT-05 | NFR-07 | Cao | Sửa tên mã trong lúc máy khác bán: không ghi đè tồn | Tồn 10; máy B đang mở form sửa AO-01 | Máy A bán 4 cái; máy B đổi tên rồi lưu | Tồn 6 và tên mới |
| MM-10 | E6 (rà soát trước) | Cao | Mất mạng: phải báo cho người dùng biết | Đang mở Kho thì mất mạng | Ngắt mạng 5 giây, không bấm gì | App hiện thông báo mất kết nối, số liệu có thể cũ |
| MM-11 | NFR mất mạng | Cao | Lưu phiếu khi mất mạng: không báo lưu thành công giả, không mất phiếu đang điền | Phiếu bán 3 cái đã điền, mạng rớt | Bấm Lưu; mạng có lại; lưu lại | Báo lưu không được; sau khi có mạng lưu được đúng 1 phiếu, tồn trừ 1 lần |
| DT-04 | NFR-06 nối lại | Cao | Có mạng lại thì tự cập nhật dữ liệu mới | Máy B mất mạng; trong lúc đó máy A bán 4 cái | Máy B có mạng lại | Máy B tự cập nhật tồn trong 15 giây |
| TD-02 | NFR-01, 02 tốc độ | Cao | 500 mã, 10.000 phiếu: mở app và báo cáo đủ nhanh | 500 mã, 300 khách, 10.000 phiếu (khoảng 1 năm) | Mở app; tìm mã; mở Báo cáo Tất cả | Mở app < 5 giây; tìm < 1 giây; báo cáo < 3 giây |
| DT-06 | Yêu cầu 20, NFR-07 | Cao | Hai máy bán cùng một mã cách nhau vài giây: cả hai thấy đúng tồn | Tồn 10, hai máy đang mở | Máy A bán 2, máy B bán 3 ngay sau đó; không bấm gì thêm | Cả hai máy hiện còn 5 |
| DT-07 | Yêu cầu 20, NFR-07 | Cao | Hai máy sửa hai ô khác nhau của một khách | Máy A, B cùng mở form sửa Khách Một | A đổi số điện thoại và lưu; B đổi tên và lưu sau | Giữ cả hai thay đổi |
| DT-08 | Yêu cầu 20, NFR-07 | Cao | Mạng chậm, máy khác ghi chen vào: màn hình vẫn đúng bản trên máy chủ | Máy A gửi chậm 1 giây | A đổi tên AO-01; trong lúc đang gửi, B đổi giá | Cả hai máy thấy tên mới và giá mới |
| DT-09 | Yêu cầu 20, NFR-07 | Cao | Lần ghi bị từ chối lúc máy khác vừa ghi: không quay về số cũ | Máy A gửi chậm 1 giây và server từ chối | A đổi tên AO-01; trong lúc đó B đổi giá | Máy A về tên cũ nhưng thấy giá mới của B |

## Nhập hàng phải ghi nhà cung cấp; tiền trả dư, trả trước tính vào vốn (CR-021)

File `test/ui/j-ncc.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NC-01 | CR-021 A | Cao | Nhập hàng chưa chọn nhà cung cấp: không lưu được; chọn rồi thì lưu | Có NCC Một | Phiếu nhập 2 cái × 100.000, không chọn NCC; rồi chọn NCC Một | Không chọn: nút Tiếp khóa, báo Chưa chọn nhà cung cấp; chọn NCC Một: lưu được, nợ NCC 200.000 |
| NC-02 | CR-021 A | Cao | Mua NVL chưa chọn nhà cung cấp: không lưu được | Có NCC Chỉ | Mua 5 cuộn chỉ × 30.000, không chọn NCC; rồi chọn NCC Chỉ | Không chọn: báo Chưa chọn nhà cung cấp, không có phiếu; chọn: lưu được |
| NC-03 | CR-021 A | Cao | Nhập vải chưa chọn nhà cung cấp: không lưu được, không còn coi là đã trả đủ | Có NCC Vải | Nhập vải 2 cây, không chọn NCC; rồi chọn NCC Vải | Không chọn: báo Chưa chọn nhà cung cấp, không có phiếu, Tồn quỹ không đổi; chọn: lưu được |
| NC-04 | CR-021 A | Vừa | Phiếu cũ không ghi nhà cung cấp hiện trong Phiếu còn thiếu thông tin | Phiếu nhập hàng cũ và phiếu mua NVL cũ không có NCC | Mở Phiếu còn thiếu thông tin | Có 2 phiếu, ghi chưa chọn nhà cung cấp |
| NC-05 | CR-021 B | Cao | Trả NCC hàng nhiều hơn số nợ: vốn sau khi trả hết nợ không đổi | Nợ NCC Một 6.000.000 | Trả NCC Một 10.000.000 | Tồn quỹ −10.000.000, nợ NCC 0, đã trả trước 4.000.000, Sau khi trả hết nợ không đổi |
| NC-06 | CR-021 B | Cao | Trả trước NCC NVL khi chưa mua gì, rồi mua chịu đúng số đó: hết nợ | NCC Chỉ chưa có phiếu nào | Trả trước 5.000.000; rồi có phiếu mua chịu 5.000.000 | Sau khi trả: trả trước 5.000.000, vốn không đổi; sau khi mua: trả trước 0, nợ 0 |
| NC-07 | CR-021 B | Cao | Khách đang hết nợ trả dư: shop còn nợ khách, vốn không đổi | Khách Một hết nợ | Khách Một trả 1.000.000 | Tồn quỹ +1.000.000, Khách trả trước, trả dư 1.000.000, Sau khi trả hết nợ không đổi |
| NC-08 | CR-021 B | Cao | Nợ người này, trả dư người kia: không bù trừ; màn Vốn thực tế hiện hai dòng mới | Nợ NCC Một 6.000.000; xưởng May đang 0 | Trả NCC Hai 2.000.000, trả trước xưởng May 500.000; mở Vốn thực tế | Nợ NCC 6.000.000, trả trước 2.500.000; màn có dòng Đã trả trước cho nhà cung cấp, xưởng và Khách trả trước, trả dư |
| NC-09 | CR-021 B | Vừa | Màn Shop đang nợ NCC, tiền công có tổng Đang trả trước | Nợ NCC Một 6.000.000; trả dư NCC Hai 2.000.000, xưởng May 500.000 | Mở Shop đang nợ NCC, tiền công | Tổng đang nợ 6.000.000; Đang trả trước 2.500.000, ghi NCC Hai, Xưởng May |

## Quét mọi màn ở 3 cỡ: không tràn ngang, không lỗi console

File `test/ui/k-bocuc.mjs`, 3 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| BCUC-360 | Bố cục, NFR điện thoại trước | Cao | Mọi màn và bảng ở bề rộng 360 px | Bản sao dữ liệu demo | Mở lần lượt 8 màn, 5 tab phiếu, 18 bảng chi tiết | Không tràn ngang, không lỗi |
| BCUC-390 | Bố cục, NFR điện thoại trước | Cao | Mọi màn và bảng ở bề rộng 390 px | Bản sao dữ liệu demo | Mở lần lượt 8 màn, 5 tab phiếu, 18 bảng chi tiết | Không tràn ngang, không lỗi |
| BCUC-1440 | Bố cục, NFR điện thoại trước | Cao | Mọi màn và bảng ở bề rộng 1440 px | Bản sao dữ liệu demo | Mở lần lượt 8 màn, 5 tab phiếu, 18 bảng chi tiết | Không tràn ngang, không lỗi |

## Tài khoản, giao việc, trang việc của người cắt và người giao (docs/spec/03 mục 3.8, docs/spec/06 mục 6.2)

File `test/ui/l-taikhoan.mjs`, 26 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TK-01 | Đặt lại mật khẩu | Cao | Đặt lại mật khẩu nhân viên: máy đang mở bị đăng xuất, mật khẩu mới dùng được | Nhân viên đang mở app | Admin → Nhân viên → bấm vào người đó → nhập mật khẩu mới → Đặt lại mật khẩu | Máy nhân viên về màn đăng nhập; mật khẩu cũ sai, mới đúng |
| TK-02 | Khóa tài khoản | Cao | Khóa rồi mở khóa tài khoản | Nhân viên cắt đang mở trang việc | Admin bấm Khóa; nhân viên đăng nhập lại; Admin bấm Mở khóa | Bị đẩy ra ngay, báo tài khoản đang bị khóa; mở khóa thì vào lại được |
| TK-03 | Tạo tài khoản | Vừa | Form tạo tài khoản báo lỗi tại chỗ, không mất chữ đã gõ | Đã có tài khoản nv | Tạo nv (trùng); tên có dấu; Chủ shop thiếu email | Báo đúng lỗi trong hộp, hộp còn mở, chữ còn nguyên |
| TK-04 | Chủ shop: PIN, sao lưu | Cao | Chủ shop không đổi được mật mã, không thấy sao lưu | Tài khoản Chủ shop | Mở Nhân viên, Cài đặt; gọi thẳng API đặt mật mã, đọc sao lưu | Không có phần sao lưu; server từ chối |
| TK-05 | Danh sách tài khoản | Cao | Vào Nhân viên thấy danh sách gọn theo vai trò, chỉ Admin và Chủ shop thấy | Đủ các vai trò, một người bị khóa | Admin mở Nhân viên; Thủ kho tìm mục Nhân viên | Nhóm theo vai trò, mỗi dòng một người, không có nút sửa, khóa, xóa; người khóa có nhãn; Thủ kho không thấy mục và API trả 403 |
| TK-06 | Chi tiết tài khoản | Cao | Bấm vào một người là thấy ngay quyền đang gán, đổi và lưu tại chỗ | Nhân viên Bán hàng | Bấm vào dòng; bỏ tích, tích thêm; Lưu quyền; tải lại màn | Ô tích đúng quyền đang có, số đếm từng nhóm đổi theo, lưu xong vẫn ở chi tiết |
| TK-14 | CR-023 | Cao | Admin tắt quyền của Chủ shop: máy đang mở mất ngay, tải lại vẫn mất, bật lại thì có | Chủ shop đang mở app | Admin bấm vào Chủ shop; bỏ tích Xem lợi nhuận, Xem lịch sử; Lưu quyền; Chủ shop tải lại trang; Admin tích lại | Danh sách quyền đủ và đang tích hết; máy Chủ shop mất quyền ngay, tải lại vẫn mất, bật lại thì có; vẫn vào được Nhân viên |
| TK-15 | CR-023 | Cao | Chủ shop xem quyền của mình và Chủ shop khác nhưng không sửa được; không cấp được quyền mình không có | Chủ shop bị tắt Xem lợi nhuận | Mở tài khoản của mình; mở nhân viên Bán hàng; mở Admin | Của mình: ô bị khóa, có dòng lý do, không có nút lưu; của nhân viên: sửa được, trừ ô Xem lợi nhuận |
| TK-16 | CR-023 | Vừa | Chi tiết Chủ shop ở 360 px không tràn ngang | Admin mở Chủ shop trên điện thoại | Đo bề ngang | Không tràn, ô bấm cao từ 44 px |
| TK-07 | Chi tiết tài khoản | Cao | Đang sửa dở mà quay lại thì hỏi; nút Back của điện thoại về danh sách | Đang ở chi tiết một người | Sửa tên; bấm ‹ Danh sách → Hủy; bấm Back → đồng ý; mở lại, bấm Back khi chưa sửa; mở lại, sửa dở, bấm sang Kho | Hủy thì còn nguyên chữ; đồng ý thì về danh sách, vẫn ở màn Nhân viên; chưa sửa thì không hỏi |
| TK-08 | Chi tiết tài khoản | Cao | Máy khác đổi dữ liệu: phần đang nhập dở giữ nguyên, phần khác cập nhật | Admin đang gõ tên ở chi tiết | Chủ shop đổi quyền của người đó ở máy khác; người đó bị xóa | Tên đang gõ còn nguyên, ô quyền đổi theo; bị xóa thì về danh sách và báo |
| TK-09 | Chi tiết tài khoản | Cao | Lưu thông tin, đổi vai trò, gán chi nhánh ngay trong chi tiết | Admin, có chi nhánh Q1 | Đặt trùng tài khoản; sửa đúng và gán Q1; đổi vai trò sang Nhân viên cắt | Trùng thì báo tại khối, giữ chữ; lưu được; đổi vai trò thì quyền chi tiết thay bằng câu mô tả và một ô Tự cắt hàng (CR-048) |
| TK-12 | Chi tiết tài khoản | Vừa | Rời màn giữa chừng không để lại mật khẩu đã gõ; tải lại trang rồi Back vẫn về danh sách | Đang gõ mật khẩu mới ở chi tiết | Sang Kho → Bỏ thay đổi; tải lại trang khi đang ở chi tiết, mở một người rồi bấm Back | Không còn ô mật khẩu trong trang; Back về danh sách ngay lần đầu |
| TK-13 | Chi tiết tài khoản | Vừa | Vai trò vừa đổi ở máy khác thì không ghi đè bằng phần đang sửa dở | Admin đang tích quyền cho một Bán hàng | Máy khác đổi người đó thành Thủ kho; bấm Lưu quyền | Báo vai trò vừa đổi, vẫn là Thủ kho |
| TK-10 | Chi tiết tài khoản | Vừa | Bố cục danh sách và chi tiết ở 360 px | Nhân viên tên dài | Mở danh sách, chi tiết | Không tràn ngang; nút, ô tích cao ít nhất 44 px; một cột |
| TK-11 | Chi tiết tài khoản | Vừa | Bố cục danh sách và chi tiết ở 1440 px | Nhân viên tên dài | Mở danh sách, chi tiết | Không tràn ngang; nút, ô tích cao ít nhất 44 px; khối quyền và các khối khác nằm hai cột |
| CV-01 | Giao việc cắt | Cao | Thủ kho giao phiếu cắt, máy người cắt hiện ngay; đổi người thì chuyển máy | Phiếu #1 chờ cắt; cat1, cat2 đang mở trang việc | Thủ kho mở phiếu → chọn cat1; rồi đổi sang cat2 | Phiếu hiện ở máy cat1, sau khi đổi thì mất ở cat1 và hiện ở cat2; danh sách phiếu cắt ghi tên người cắt |
| CV-02 | Người cắt | Cao | Mở phiếu là chuyển Đang làm; ba con số khớp danh sách trên cả hai máy | cat1 có 3 phiếu, mở ở hai máy | Máy 1 mở phiếu #1 rồi bấm Việc cắt để quay lại | Số 3-0-3 → 3-1-2 ở cả hai máy; phiếu cắt và kho chưa đổi |
| CV-03 | Người cắt | Vừa | Đang nhập số thì máy khác giao thêm việc, hoặc thoát ra vào lại: số đang gõ không mất | cat1 đang nhập số cắt phiếu #1 | Admin giao thêm phiếu #2; cat1 về danh sách rồi mở lại #1 | Ô đang nhập giữ nguyên cả hai lần |
| CV-08 | Người cắt | Cao | Shop sửa phiếu lúc người cắt đang nhập: hiện màu mới, giữ số đã gõ, ô chưa gõ lấy số mới | cat1 gõ Đen 98 cho phiếu #1 (Đen 100, Trắng 50) | Admin thêm màu Đỏ 30, đổi Trắng thành 40 | Đỏ 30, Đen 98, Trắng 40; có câu báo phiếu vừa sửa |
| CV-09 | Người cắt | Cao | Phiếu bị đổi sang người khác lúc đang nhập thì về danh sách; mở phiếu không phải của mình cũng vậy | cat1 đang mở phiếu #1 | Admin đổi sang cat2; cat1 mở thẳng đường dẫn phiếu #1 | Về danh sách, có câu báo; lần sau không mở được |
| CV-04 | Người giao | Cao | Người giao thấy khách, địa chỉ, hàng; bấm Đã giao, hoàn tác; không đụng kho và nợ | giao1 có đơn #1 (Chị Lan), #2 (khách lẻ) | Mở trang; bấm Đã giao đơn #1; Hoàn tác | 2-2-0 → 2-1-1 → 2-2-0; không thấy tiền; tồn và công nợ không đổi |
| CV-05 | Giao đơn | Cao | Giao đơn bán cho người giao ngay trong đơn; đơn đã giao thì khóa chọn | Thủ kho mở đơn #1 | Chọn giao1; giao1 bấm Đã giao; mở lại đơn | Đơn ghi đã giao và giờ giao, không còn ô đổi người |
| CV-06 | Bán hàng không giao việc | Vừa | Nhân viên Bán hàng không chọn được người giao nhưng xem được ai giao | Đơn #1 đã giao cho giao1 | Bán hàng mở đơn #1 và #2 | #1 ghi tên người giao, không có ô chọn; #2 không có khung |
| CV-07 | Lịch sử | Vừa | Lịch sử chỉnh sửa ghi giao việc, tiến độ, tài khoản bằng tiếng Việt | Đã tạo tài khoản, giao phiếu, người cắt bắt đầu, đặt lại mật khẩu | Admin mở Lịch sử chỉnh sửa, bật Hiện cả tạo mới | Có tên phiếu, người làm, “đang cắt”, “Đặt lại mật khẩu”; không có mật khẩu |
| TK-17 | Chi tiết tài khoản | Vừa | Đang sửa dở nhân viên mà đóng hoặc tải lại trang thì trình duyệt hỏi trước | Admin mở chi tiết một người | Chưa sửa: đóng trang; sửa tên: đóng trang; mở hộp Tạo tài khoản, gõ tên: đóng trang | Chưa sửa thì không hỏi; đang sửa hoặc đang tạo dở thì hỏi |

## Mật mã và lý do khi sửa, hủy, xóa; màn Lịch sử chỉnh sửa; xóa lịch sử (CR-005, CR-010)

File `test/ui/m-matma.mjs`, 24 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| LD-01 | CR-005 | Cao | Hủy phiếu phải có mật mã và lý do trước khi có gì thay đổi | Đã đặt mật mã | Hủy đơn; xác nhận thiếu lý do; chọn Khác mà không gõ; sai mật mã; điền đủ | Thiếu thì báo trong hộp, phiếu còn nguyên; đủ thì hủy, lịch sử có lý do |
| LD-02 | CR-005 | Cao | Trong 5 phút không hỏi lại mật mã, vẫn hỏi lý do | Vừa hủy một phiếu | Hủy tiếp phiếu thứ hai | Hộp chỉ còn phần lý do; chưa chọn thì không qua; chọn rồi thì hủy |
| LD-03 | CR-005 | Cao | Bấm Hủy trong hộp thì không có gì thay đổi | Đã đặt mật mã | Hủy đơn → bấm Hủy trong hộp; thử lại bằng phím Esc | Phiếu, tồn, công nợ giữ nguyên, không có hộp nào khác |
| LD-04 | CR-005 | Cao | Server khởi động lại giữa lúc đang sửa phiếu: hỏi lại rồi lưu đủ; bấm Hủy thì không lưu nửa chừng | Đang mở form sửa phiếu bán 2 cái | Khởi động lại server; sửa thành 5; Lưu → Hủy hộp; Lưu → xác nhận | Lần đầu phiếu và tồn giữ nguyên; lần sau phiếu 5 cái, tồn giảm 3 |
| LD-05 | CR-005 | Cao | Mở sửa phiếu A rồi thoát, xóa phiếu B: hỏi lý do mới | Đã nhập lý do để sửa phiếu A | Thoát form, hủy phiếu B | Hộp hiện lại; lịch sử của B ghi lý do mới |
| LD-06 | CR-005 | Cao | Chưa đặt mật mã: nhân viên thấy lời nhắc, Admin được mở hộp đặt | Chưa đặt mật mã | Nhân viên, rồi Admin bấm Sửa khách | Nhân viên: nhờ Admin đặt; Admin: hộp đặt mật mã, đặt xong làm tiếp |
| LD-07 | CR-005 | Cao | Bán hàng, thu tiền, nhập hàng, báo cắt, giao may, về kho không hỏi mật mã | Đã đặt mật mã | Làm lần lượt từng việc | Không hiện hộp nào, số liệu đúng |
| LD-08 | CR-005 | Vừa | Hộp mật mã vừa màn 360 px, nút đủ lớn | Điện thoại 360 px | Mở hộp | Không tràn ngang; nút và ô cao ít nhất 44 px |
| LD-09 | CR-005 | Cao | Đo lại cây vải: hỏi trước khi ghi, bấm Hủy thì tồn và số đo giữ nguyên | Cây 50 m đã đo còn 48 | Bấm Đo lại → Hủy; Đo lại → xác nhận, gõ 45 | Hủy: tồn 98, cây vẫn 48; xác nhận: tồn 95 |
| LD-10 | CR-005 | Cao | Sửa phiếu NVL để quá lâu rồi lưu: hỏi lại trước, bấm Hủy hai lần vẫn không lưu nửa chừng | Form sửa phiếu mua 10 cái đã mở 61 phút | Sửa thành 5, Lưu → Hủy; Lưu → Hủy; Lưu → xác nhận | Hủy: tồn 10, phiếu 10; xác nhận: tồn 5, phiếu 5 |
| LD-11 | CR-005 | Cao | Khôi phục phiếu đã hủy: có lý do, nằm trong nhóm Khôi phục | Đã hủy phiếu a | Nhật ký hủy xóa → Khôi phục, lý do Khách đổi ý | Lịch sử có dòng Khôi phục kèm lý do |
| LD-12 | CR-005 | Cao | Mở sửa phiếu A rồi thoát, sửa khoản thu: hỏi lý do mới | Đã nhập lý do Sai giá để sửa phiếu A rồi thoát | Thu chi → khoản thu → 70.000 → Lưu | Hỏi lại; lịch sử ghi lý do mới |
| LD-13 | CR-005 | Cao | Kiểm kê vải phải có mật mã và lý do | Cây vải 50 m | Kiểm kê còn 20 → Lưu kiểm kê → Hủy hộp; làm lại, xác nhận | Hủy: tồn 100; xác nhận: tồn 70, lịch sử mặc định có dòng sửa |
| SU-01 | CR-005 | Cao | Nút Lịch sử chỉnh sửa nằm ngay dưới Chi nhánh ở trang chủ, chỉ người được xem mới thấy | Admin, nhân viên bán hàng | Mở Kho; Admin tích quyền xem lịch sử ở màn Nhân viên; bỏ tích | Admin thấy nút sau nút Chi nhánh; nhân viên chỉ thấy khi có quyền, không phải tải lại; không có nút xóa |
| SU-02 | CR-005 | Cao | Mỗi mục có giờ, người, nơi, việc, lý do, số cũ → mới; dòng cũ ghi Không có lý do | Đã hủy một phiếu có lý do | Mở Lịch sử chỉnh sửa; bật Hiện cả tạo mới | Mặc định chỉ thấy việc hủy kèm lý do; bật lên thì có cả dòng thêm mới |
| SU-03 | CR-005 | Cao | Lọc theo ngày, người, nơi, loại việc, tìm theo lý do | Đã hủy một phiếu có lý do | Hủy phiếu kho; đổi tên chi nhánh; lần lượt chọn từng bộ lọc | Danh sách đúng theo từng bộ lọc |
| SU-04 | CR-005 | Cao | Nhân viên chi nhánh có quyền chỉ thấy lịch sử chi nhánh mình, không thấy giá vốn | Hai chi nhánh, nhân viên thuộc Quận 1, có quyền xem lịch sử | Xóa phiếu ở cả hai chi nhánh và đổi giá vốn; nhân viên mở lịch sử | Chỉ có dòng của Quận 1; không có giá vốn |
| SU-05 | CR-010 | Cao | Xóa từng mục lịch sử phải có mật mã và lý do | Đã hủy một phiếu có lý do | Bấm Xóa ở mục hủy đơn | Mục mất, có dấu vết ai xóa; phiếu và kho không đổi |
| SU-06 | CR-010 | Cao | Xóa tất cả lịch sử: tải về trước, cần mật khẩu bảo mật | Đã hủy một phiếu có lý do | Đặt mật khẩu bảo mật; Xóa tất cả → tải về → sai mật khẩu → đúng | File tải có đủ dòng; sai thì không xóa; đúng thì chỉ còn dấu vết |
| SU-07 | CR-005 | Vừa | Bố cục màn lịch sử ở 360 px | Đã hủy một phiếu có lý do | Mở lịch sử | Không tràn ngang |
| SU-08 | CR-005 | Vừa | Bố cục màn lịch sử ở 1440 px | Đã hủy một phiếu có lý do | Mở lịch sử | Không tràn ngang |
| LD-20a | CR-082 | Cao | Chủ shop tắt mật mã trong Cài đặt: hủy phiếu không hỏi gì; bật lại thì hỏi như cũ; nhân viên không có nút | Admin, một Chủ shop, đã đặt mật mã | Chủ shop mở Cài đặt › Tắt mật mã 2 giờ, gõ sai rồi gõ đúng; hủy đơn a; Bật lại mật mã; hủy đơn b | Gõ sai thì báo; đơn a hủy ngay, lịch sử ghi Đang tắt mật mã; đơn b hiện hộp mật mã |
| LD-20b | CR-082 | Cao | Chủ shop tắt mật mã trong Cài đặt: hủy phiếu không hỏi gì; bật lại thì hỏi như cũ; nhân viên không có nút | Admin, một Chủ shop, đã đặt mật mã | Chủ shop mở Cài đặt › Tắt mật mã 2 giờ, gõ sai rồi gõ đúng; hủy đơn a; Bật lại mật mã; hủy đơn b | Gõ sai thì báo; đơn a hủy ngay, lịch sử ghi Đang tắt mật mã; đơn b hiện hộp mật mã |
| LD-21 | CR-082 | Vừa | Nhân viên không thấy nút tắt mật mã | Nhân viên bán hàng | Mở Cài đặt | Không có thẻ Tạm tắt mật mã |

## Chuyển hàng hai bên xác nhận (CR-004, docs/spec/04 mục 4.1): hai máy, đăng nhập thật, bấm nút như người dùng

File `test/ui/n-chuyen.mjs`, 24 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CH-01 | CR-004, US-CNH-01 | Cao | Chuyển hàng: kho trừ ngay, chi nhánh chưa cộng, phiếu chờ duyệt | Kho tổng 20 cái | Chuyển 10 cái sang Q1 | Kho 10, Q1 0, phiếu hiện “Chờ chi nhánh duyệt” |
| CH-02 | CR-004 | Cao | Chi nhánh sửa số nhận, kho tổng xác nhận thì tồn mới theo số thật | Đã gửi 10 cái | Nhân viên Q1 sửa thành 8, xác nhận; cửa hàng chính xác nhận hoàn tất | Cửa hàng chính thấy Gửi 10 · Nhận 8 tô màu; xong: kho 12, Q1 8 |
| CH-03 | CR-004 | Cao | Chi nhánh hủy, kho tổng đồng ý thì hàng về kho | Đã gửi 10 cái, phí 30.000 | Q1 bấm Hủy phiếu (mật mã, lý do); cửa hàng chính Đồng ý hủy | Kho 20, Q1 0, không có khoản phí; phiếu ghi lý do |
| CH-04 | CR-004 | Cao | Không đồng ý hủy: phiếu về bước trước | Đã gửi 10 cái | Cửa hàng chính xin hủy; Q1 bấm Không đồng ý hủy; Q1 xác nhận nhận đủ | Phiếu về Chờ chi nhánh duyệt, làm tiếp được |
| CH-05 | CR-004 | Cao | Hủy phiếu đã hoàn tất có phí | Phiếu 10 cái nhận 8, phí 30.000, đã xong | Cửa hàng chính hủy; Q1 đồng ý | Trước hủy có 1 khoản phí; sau: kho 20, Q1 0, mất khoản phí |
| CH-06 | CR-004 | Cao | Chi nhánh trả hàng tốt: kho xác nhận một lần | Q1 có 10, kho 20 | Q1 trả 3 cái hàng tốt; cửa hàng chính bấm Đã nhận hàng | Q1 còn 7 ngay, kho vẫn 20; xác nhận xong kho 23 |
| CH-07 | CR-004 | Cao | Hai máy cùng bấm xác nhận: chỉ tính một lần | Phiếu chờ kho tổng | Hai máy của chủ cùng bấm Xác nhận hoàn tất | Một máy báo vừa được xử lý ở máy khác; Q1 cộng một lần |
| CH-08 | CR-004 | Cao | Lập từ màn Xuất hàng và từ phiếu sắp hàng: đều chờ duyệt | Kho 20 cái, có phiếu sắp hàng 4 cái cho Q1 | Màn Xuất hàng chọn Chuyển hàng đi chi nhánh 5 cái; mở phiếu sắp hàng bấm chuyển | Hai phiếu chờ duyệt, kho còn 11, phiếu sắp hàng xong |
| CH-09 | CR-004 | Cao | Có đơn mới: màn chi nhánh hiện thanh đỏ, không cần tải lại | Q1 đang mở app; Q2 có nhân viên khác | Cửa hàng chính chuyển hàng sang Q1 | Q1 hiện “Có 1 đơn mới cần duyệt”, bấm vào thấy phiếu; Q2 không hiện |
| CH-10 | CR-004 | Cao | Trang chủ cửa hàng chính hiện thanh cam khi chi nhánh trả lời | Hai phiếu đã gửi | Q1 xác nhận một phiếu, hủy một phiếu | “Có 2 đơn từ chi nhánh chờ xác nhận (1 xác nhận, 1 xin hủy)”; xử lý xong thanh mất |
| CH-11 | CR-004 | Cao | Kho tổng xin hủy: chi nhánh được báo | Đã gửi 10 cái | Cửa hàng chính hủy phiếu | Q1 thấy “Có 1 phiếu kho tổng xin hủy, chờ xác nhận” |
| CH-12 | CR-004, 06 | Cao | Người không có quyền Xác nhận chuyển hàng không thấy thanh và nút | Nhân viên kho tổng không được tích quyền; sau đó được tích | Q1 xác nhận một phiếu; mở app nhân viên kho tổng | Chưa tích: không có thanh, phiếu không có nút xác nhận; tích rồi thì có |
| CH-13A | NFR giao diện | Vừa | Thanh báo, danh sách, phiếu không tràn ngang (390 px) | Phiếu chờ duyệt và phiếu chờ xác nhận | Xem màn chi nhánh, trang chủ, danh sách, chi tiết phiếu | Không phần nào rộng quá màn hình |
| CH-13B | NFR giao diện | Vừa | Thanh báo, danh sách, phiếu không tràn ngang (1440 px) | Phiếu chờ duyệt và phiếu chờ xác nhận | Xem màn chi nhánh, trang chủ, danh sách, chi tiết phiếu | Không phần nào rộng quá màn hình |
| CH-14 | CR-004, BC 5.5 | Cao | Vốn thực tế không đổi ở mọi bước chuyển hàng | Kho 20 cái: 10 cái vốn 100.000, 10 cái vốn 120.000 | Gửi 10; nhận 8; kho xác nhận; hủy; đồng ý hủy | Vốn thực tế sau từng bước bằng số ban đầu 2.200.000; màn Vốn thực tế có dòng Hàng đang chuyển |
| CH-15 | CR-004 | Cao | Chi tiết mã hiện số đang chuyển, tổng không đổi | Kho 20 cái, đã gửi 10 | Mở mã AO-01 ở kho và ở chi nhánh; thử đổi mã | “Đang chuyển: 10 cái”, tổng 20; đổi mã bị chặn, không có nút xóa mã |
| CH-16 | CR-004, BC 5.5 | Cao | Chi nhánh trả hàng đang chờ: Vốn thực tế không đổi | Q1 có 10 cái, kho 20 | Q1 trả 3 cái hàng tốt; kho xác nhận | Vốn thực tế giữ nguyên ở cả hai bước |
| CH-17 | CR-004 | Cao | Phiếu có từ trước: hủy cũng phải bên kia đồng ý | Phiếu nhận hàng 10 cái lập trước khi có luồng mới | Cửa hàng chính mở phiếu, Xóa phiếu; Q1 đồng ý | Chưa đồng ý thì tồn giữ nguyên; đồng ý rồi kho 30, Q1 0; không có nút khôi phục |
| CH-18 | CR-004 | Vừa | Mất mạng lúc gửi: phiếu đang soạn còn nguyên, gửi lại không trừ kho hai lần | Server nhận lệnh nhưng trả lời bị mất | Chuyển 10 cái, lỗi mạng; bấm Xác nhận lần nữa | Báo chưa kết nối; lần hai ra đúng phiếu cũ, kho 10 |
| CH-19 | CR-004 | Cao | Hủy phiếu đã hoàn tất mà chi nhánh đã bán bớt: báo trước mã sẽ âm | Q1 nhận 10, đã bán 7 | Cửa hàng chính hủy phiếu nhận hàng; Q1 đồng ý | Cả hai hộp hỏi ghi “Tồn chi nhánh sẽ âm: AO-01 Đen S (còn 3)”; quay lại thì không đổi gì |
| CH-20 | CR-004, BC 5.5 | Cao | Tổng tài sản và tiền vốn hàng không tụt khi hàng đang chuyển | Kho 20 cái vốn 2.200.000 | Xem Tổng quan đầu tư và Tiền vốn trong kho trước và sau khi gửi 10 cái | Hai tổng giữ nguyên, có dòng Đang chuyển |
| CH-21 | CR-004 | Cao | Mã đang chuyển vẫn sửa được thông tin, phiếu đổi theo | Kho 20 cái, đã gửi 10 cái AO-01 Đen S | Sửa mã: đổi màu Đen thành Đen nhám; Q1 nhận 8; kho tổng xác nhận. Sau đó gửi tiếp rồi thử xóa size đang chuyển | Lưu được, phiếu hiện AO-01 Đen nhám, kho 12, Q1 8; xóa size đang chuyển thì bị chặn |
| CH-22 | CR-004 | Cao | Ngày của phiếu chuyển là ngày lập phiếu | Phiếu lập 3 ngày trước, chờ kho tổng xác nhận, phí 30.000 | Cửa hàng chính xác nhận hôm nay | Phiếu chi nhánh và khoản phí mang ngày lập phiếu |
| CH-23 | CR-004 | Cao | Chỉ phía chi nhánh, Chủ shop, Admin lập được phiếu trả hàng về kho tổng | Q1 có 10; một nhân viên của Q1 sau đó chuyển về cửa hàng chính | Mở màn Q1, xem nút Trả về kho; gọi thẳng lập phiếu | Nhân viên Q1 và Admin có nút; nhân viên cửa hàng chính không có nút, server từ chối |

## Mục Phiếu đã hủy, xóa, sửa trong Cài đặt (CR-015)

File `test/ui/o-phieu.mjs`, 15 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| PH2-01 | CR-015 | Cao | Hủy đơn bán, khôi phục ở mục mới | Đơn 3 cái, khách trả 100.000 | Cài đặt → Phiếu đã hủy, xóa, sửa → Đã hủy → mở phiếu → Khôi phục | Tồn, công nợ, khoản thu về đúng số trước khi hủy; dòng ghi Đã khôi phục |
| PH2-02 | CR-015 | Cao | Kho không đủ thì không khôi phục, không đổi gì | Đã hủy đơn 5 cái, kho còn 2 | Khôi phục đơn | Báo không đủ hàng; kho, phiếu giữ nguyên |
| PH2-03 | CR-015 | Cao | Xóa phiếu chi nhánh, phiếu cắt, phiếu trở hàng rồi khôi phục | Mỗi loại một phiếu | Xóa từng phiếu ở màn cũ; khôi phục ở thẻ Đã xóa | Phiếu có lại, tồn chi nhánh đúng; dòng ghi Đã khôi phục |
| PH2-04 | CR-015 | Cao | Lọc theo ngày, nơi, loại, chữ | Nhật ký: hôm nay ở kho tổng, 10 ngày trước ở Q1, 60 ngày trước | Bấm 7 ngày, 30 ngày, Tất cả; chọn nơi, loại; gõ chữ không dấu | Đúng dòng mỗi lần |
| PH2-05 | CR-015 | Cao | Chủ shop khôi phục được; nút cũ và nút mới khớp nhau | Tài khoản Chủ shop | Xóa khoản thu; khôi phục ở mục mới | Khoản thu có lại, ghi Đã khôi phục |
| PH2-06 | CR-015 | Cao | Nhân viên chi nhánh chỉ thấy phần mình, không có nút | Nhân viên Q1 có quyền Xem lịch sử; nhật ký của Q1 và kho tổng | Mở mục từ cuối màn chi nhánh | Chỉ thấy phiếu Q1, không có Khôi phục; bỏ quyền thì không còn nút |
| PH2-07 | CR-015 | Cao | Phiếu 40 dòng bị sửa vẫn xem đủ bản cũ, không tràn màn | Đơn 40 dòng, sửa số lượng dòng 40 | Thẻ Đã sửa → mở | Đủ 40 dòng, dòng đổi được tô; không cuộn ngang |
| PH2-08 | CR-015 | TB | Chưa lưu Cài đặt thì hỏi trước khi mở | Đang gõ tên mục trong Cài đặt | Bấm Phiếu đã hủy, xóa, sửa → Quay lại | Hỏi trước, chữ đang gõ còn nguyên |
| PH2-09 | CR-015 | Cao | Đơn 5 sửa thành 3: mở bản cũ, đóng thì vẫn 3, lưu thì về 5 | Đơn 5 cái đã sửa còn 3, khách đổi sang Khách Hai | Đã sửa → Sửa lại theo bản cũ → đóng; mở lại → Lưu | Chưa lưu thì không đổi gì; lưu thì 5 cái, tồn, công nợ đúng, giữ mã và ngày phiếu |
| PH2-10 | CR-015 | Cao | Phiếu bán chi nhánh: mở bản cũ và lưu | Q1 bán 4 cái, sửa còn 1 | Sửa lại theo bản cũ → Lưu | Phiếu về 4 cái, tồn chi nhánh đúng |
| PH2-11 | CR-015 | Cao | Thu chi, chi phí, NVL, sắp hàng, cắt, trở hàng mở ra đúng số cũ | Mỗi loại một phiếu đã sửa | Sửa lại theo bản cũ từng phiếu | Form có số cũ, chưa lưu gì |
| PH2-12 | CR-015 | Cao | Phiếu đã hủy sau khi sửa thì báo, không cho sửa | Đơn sửa rồi hủy | Thẻ Đã sửa → mở | Ghi phiếu đã bị hủy, xóa sau đó; không có nút sửa |
| PH2-13 | CR-015 | Cao | Mã, màu không còn thì bỏ dòng đó và báo tên | Đơn cũ có dòng màu Đỏ, nay mã không còn màu Đỏ | Sửa lại theo bản cũ | Form còn dòng Đen, thông báo nêu Đỏ |
| PH2-14 | CR-015 | Cao | Phiếu chuyển đã hủy: lập lại thành phiếu mới | Phiếu chuyển 6 cái cho Q1 đã hủy, phí 30.000 | Đã hủy → Lập lại phiếu → Lưu | Có phiếu mới chờ duyệt 6 cái, kho trừ 6, phí giữ nguyên; phiếu cũ vẫn đã hủy |
| PH2-15 | CR-015 | Cao | Màu của phiếu không còn thì không khôi phục nửa chừng | Phiếu nhập 5 Tím đã hủy, mã không còn màu Tím | Khôi phục | Báo tên dòng; tồn, công nợ, phiếu không đổi |

## Màn bán, nhập trên điện thoại; chặn và liệt kê phiếu thiếu thông tin (CR-017)

File `test/ui/p-ban.mjs`, 28 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| BAN-01 | CR-017 A, CR-047 | Cao | Mã 6 màu × 6 size: đủ ô, đủ nút − +, không vuốt ngang | Điện thoại 390 × 844 | Bán hàng, chọn mã | 36 ô size và 6 ô SL tổng (CR-093), mỗi ô có nút −, +, không vuốt ngang; hai màu thấy cùng lúc |
| BAN-02360in | CR-017 A | Cao | Mã 10 size, màn 360, nhập: đủ size, xuống dòng | Điện thoại rộng 360 | Chọn mã 10 size | Đủ 10 size đúng thứ tự, không vuốt ngang |
| BAN-02360out | CR-017 A | Cao | Mã 10 size, màn 360, bán: đủ size, xuống dòng | Điện thoại rộng 360 | Chọn mã 10 size | Đủ 10 size đúng thứ tự, không vuốt ngang |
| BAN-02390in | CR-017 A | Cao | Mã 10 size, màn 390, nhập: đủ size, xuống dòng | Điện thoại rộng 390 | Chọn mã 10 size | Đủ 10 size đúng thứ tự, không vuốt ngang |
| BAN-03 | CR-017 A | Cao | Điện thoại và máy tính lưu ra phiếu giống nhau | Cùng số liệu | Bán ở 390 rồi ở 1440 | Dòng hàng giống từng dòng |
| BAN-04 | CR-017 A | TB | Nút ◀ ▶ và tổng của màu, của mã | Mã 3 màu × 6 size | Bấm ▶ ở Đen, gõ 5 ở Trắng M | Đen 6 cái, cả mã 11 cái, nút không đè ô |
| BAN-05 | CR-017 A | Cao | Màu để ở SL tổng, màu đã chia size, vượt tồn | Đen SL tổng 5; Trắng S 12 | Nhập, rồi bán Trắng S 15 | Màu ở SL tổng mở cả size lẫn SL tổng; màu đã chia size khóa ô SL tổng; viền đỏ, ghi vượt 3 |
| BAN-06 | CR-017 A | Cao | Phiếu chi nhánh không vuốt ngang | Mã 3 màu × 10 size | Chi nhánh bán; chuyển hàng cho chi nhánh | Đủ size, không vuốt ngang |
| BAN-07 | CR-017 A | TB | Xoay ngang điện thoại giữa chừng | Đã điền 3 ô | Xoay ngang rồi xoay dọc | Số còn nguyên |
| BAN-08 | CR-017 A | TB | Máy tính giữ như cũ | Màn 1440 | Mở bán hàng | Bảng một dòng mỗi màu, còn nút −, + |
| BAN-10out | CR-017 B | Cao | Phiếu bán chưa có giá thì khóa | Mã chưa có giá | Lập phiếu 2 cái | Nút khóa, ghi rõ dòng thiếu, điền giá thì lưu được |
| BAN-10in | CR-017 B | Cao | Phiếu nhập chưa có giá thì khóa | Mã chưa có giá | Lập phiếu 2 cái | Nút khóa, ghi rõ dòng thiếu, điền giá thì lưu được |
| BAN-10ret | CR-017 B | Cao | Phiếu khách trả chưa có giá thì khóa | Mã chưa có giá | Lập phiếu 2 cái | Nút khóa, ghi rõ dòng thiếu, điền giá thì lưu được |
| BAN-10rets | CR-017 B | Cao | Phiếu trả NCC chưa có giá thì khóa | Mã chưa có giá | Lập phiếu 2 cái | Nút khóa, ghi rõ dòng thiếu, điền giá thì lưu được |
| BAN-11 | CR-017 B | Cao | Một dòng thiếu giá: bấm vào thì tới đúng ô | Phiếu 3 dòng, dòng giữa chưa có giá | Bấm dòng báo thiếu | Con trỏ ở ô giá của dòng đó |
| BAN-12 | CR-017 B | Cao | Điền một giá cho cả mã | 3 dòng, 1 dòng đã gõ giá 99.000 | Gõ 150.000 ở ô giá cho cả mã | 2 dòng thiếu thành 150.000, dòng đã gõ giữ nguyên |
| BAN-13 | CR-017 B | Cao | Xuất khác giá 0 phải ghi lý do | Mã chưa có giá | Xuất khác, bỏ trống ghi chú; rồi ghi Tặng khách | Lần đầu không qua, có ghi chú thì lưu |
| BAN-14 | CR-017 B | TB | Đổi lý do xuất thì khóa, mở đúng | Mã chưa có giá, đang Bán tại cửa hàng | Đổi sang Xuất khác rồi đổi lại | Mở nút rồi khóa lại |
| BAN-15 | CR-017 B | Cao | Chi nhánh bán chưa có giá | Mã chưa có giá, Q1 còn 7 | Chi nhánh bán 2 | Không mở bảng xác nhận, tới ô giá; điền giá thì lưu |
| BAN-20 | CR-017 B7 | Cao | Danh sách phiếu còn thiếu, điền giá thì hết | 2 phiếu cũ giá 0, 1 xuất khác, 1 đủ, 1 đã xóa | Cài đặt → Phiếu còn thiếu thông tin → mở phiếu bán → Sửa, điền 50.000 | Đúng 2 dòng; sửa xong còn 1, khách nợ thêm 100.000 |
| BAN-21 | CR-017 B7 | TB | Danh sách dài và lọc ngày trên điện thoại nhỏ | 300 phiếu thiếu giá | Mở danh sách ở 360, bấm Xem thêm, chọn ngày | Từng trang 50, không tràn ngang |
| BAN-22 | CR-017 B | Cao | Khôi phục phiếu giá 0 đã hủy | Nhật ký có phiếu bán giá 0 | Khôi phục ở Phiếu đã hủy, xóa, sửa | Khôi phục được, trừ kho, hiện trong danh sách thiếu |
| BAN-23 | CR-017 B | Cao | Sửa ghi chú phiếu cũ giá 0 | Phiếu bán cũ giá 0 | Sửa phiếu, đổi ghi chú, lưu; sửa lại, đổi số lượng | Đổi ghi chú lưu được; đổi số lượng thì phải điền giá; kho không lệch |
| BAN-24 | CR-017 B5 | Cao | Sửa phiếu nhập ban đầu giá 0 | Phiếu nhập ban đầu 10 cái, giá 0 | Sửa thành 12 cái | Lưu được, kho tăng 2, vẫn là phiếu nhập ban đầu |
| BAN-25 | CR-017 B | Cao | Trang tải thiếu phần kiểm tra thì không cho lưu | kamy-ban.js không tải được | Bán 2 cái mã chưa có giá; chi nhánh bán | Báo tải lại trang; kho, phiếu giữ nguyên |
| BAN-26 | CR-017 B4 | Vừa | Server từ chối thì hiện đúng lý do |  | Ghi thẳng phiếu bán giá 0 qua db của app | Câu báo nêu dòng thiếu, không nói mạng chập chờn |
| BAN-27 | CR-017 B | Vừa | Xuất khác: lúc soạn chưa khóa; khách chưa có trong danh bạ thì vẫn khóa |  | Mở phiếu xuất khác; mở phiếu có tên khách lạ rồi gõ ghi chú | Lúc đầu nút mở; tên lạ thì nút vẫn khóa |
| BAN-28 | CR-017 B | Cao | Sửa ghi chú phiếu bán cũ giá 0 của chi nhánh | Q1 có phiếu bán cũ 2 cái giá 0, hai size lưu ngược thứ tự | Sửa phiếu, đổi ghi chú, lưu; sửa lại, đổi số lượng | Ghi chú lưu được; đổi số lượng thì phải có giá |

## Chặn mã trùng, tên trùng (CR-006 A, CR-014 C)

File `test/ui/q-trung.mjs`, 19 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TR-01 | CR-006 A | Cao | Tạo mã trùng: báo ngay, khóa nút, đổi mã thì lưu được | Đã có AO-01 | Tạo mã hàng, gõ ao-01, xem mã, đổi thành A02, lưu | Báo mã đã có kèm tên; các ô khác còn nguyên; A02 được tạo, AO-01 không đổi |
| TR-02 | CR-006 A | Cao | Mã NVL trùng (cả với mã vải) | Có NVL01, vải V1 | Tạo NVL, gõ nvl01, v1 | Báo và khóa |
| TR-04 | CR-006 A | Cao | Tạo hàng loạt có dòng trùng | Có AO-01 | Bảng 3 dòng: AO-01, B1, B1; sửa cho khác | Dòng trùng báo đỏ, nút khóa; sửa xong thì tạo được 3 mã |
| TR-05danhba | CR-014 C | Cao | Tên trùng ở form danhba | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05phieuban | CR-014 C | Cao | Tên trùng ở form phieuban | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05nhanh | CR-014 C | Cao | Tên trùng ở form nhanh | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05ncchang | CR-014 C | Cao | Tên trùng ở form ncchang | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05nccnpl | CR-014 C | Cao | Tên trùng ở form nccnpl | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05nccvai | CR-014 C | Cao | Tên trùng ở form nccvai | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05muanpl | CR-014 C | Cao | Tên trùng ở form muanpl | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05muavai | CR-014 C | Cao | Tên trùng ở form muavai | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05xuong | CR-014 C | Cao | Tên trùng ở form xuong | Đã có người cùng tên | Mở form, gõ tên trùng, rồi thêm số vào tên | Báo và khóa nút; tên khác thì mở |
| TR-05goiy | CR-014 C | Cao | Gợi ý thêm số điện thoại, nơi; Dùng người này | Khách xưởng Chị Hoa | Thêm khách trùng tên có SĐT ở Q1; bấm gợi ý; làm lại ở kho chính rồi bấm Dùng người này | Điền tên mới; dùng lại người cũ, không tạo thêm |
| TR-05nhieu | CR-014 C | Cao | Thêm nhiều người một lúc | Có Chị Hoa | Bảng 2 dòng: Chị Hoa, Anh Nam; sửa tên dòng 1 | Khóa tới khi hết trùng; không âm thầm bỏ qua |
| TR-03 | CR-006 A | Vừa | Mua vải bằng mã đang có vẫn là mua thêm; chọn lại NCC đang có | Vải V1, NCC Vải Tân | Nhập vải, thêm NCC gõ Vải Tân → Dùng người này; gõ mã V1 | Chọn đúng NCC cũ; mã V1 không bị báo trùng |
| TR-06 | CR-014 C | Cao | Trùng tên khách chi nhánh khác: không lộ thông tin | Bác Quý là khách Q2 | Ở Q1 thêm khách Bác Quý | Chỉ có câu chung |
| TR-07 | CR-014 C | Cao | Nợ đầu kỳ hàng loạt: tên có hai người thì hỏi chọn ai | Hai Chị Hoa có từ trước, Bác Quý ở Q2 | Nhập nợ Chị Hoa 500.000, chọn người thứ hai | Nợ vào đúng người thứ hai; tên của người ở nơi khác thì dừng lại báo |
| TR-08 | CR-014 C | Vừa | Danh bạ liệt kê tên đang trùng | Hai Chị Hoa từ trước | Mở Danh bạ, bấm Tên đang trùng; sửa số điện thoại một người; sửa tên | Thấy cả hai; sửa số vẫn lưu được; đổi tên xong thì hết nhóm |
| TR-09 | CR-006 A, CR-017 | Cao | Khôi phục bản sao lưu có phiếu cũ giá 0 và người trùng tên | Dữ liệu từ trước khi có luật | Sao lưu, xóa toàn bộ, khôi phục | Về đủ, không dở dang |

## Tồn đầu kỳ đủ khu vực: hàng đang sản xuất, tạo mã ngay trong màn nhập (CR-006 B)

File `test/ui/r-dauky.mjs`, 20 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DK-01 | CR-006 B | Cao | 100 cái đang ở xưởng may: giá trị đúng bằng vải và công đã làm | 1,5 m vải 40.000, công cắt 5.000 | Nhập 100 cái ở Xưởng May | 65.000 một cái; Vốn ban đầu, Vốn thực tế cùng +6.500.000; vải, quỹ, nợ xưởng không đổi |
| DK-02 | CR-006 B | Cao | Hàng đầu kỳ ở xưởng làm xong, bán ra: giá vốn đủ vải và công | 100 cái đầu kỳ ở Xưởng May | Trả 95 sang hoàn thiện, xuất kho 95, bán 10 | Xưởng còn 5; giá vốn 88.000 một cái |
| DK-03 | CR-006 B | Cao | Chưa có giá: 0 đ, có giá lần đầu thì tự cập nhật, sau đó đứng yên | B07 chưa có giá, 10 cái ở kho chính | Lưu; điền giá vốn 50.000; đổi thành 70.000 | +0, rồi +500.000, rồi không đổi |
| DK-04 | CR-006 B | Cao | Hàng ở xưởng đã chuyển, đã bán rồi mới có định mức | 100 cái ở may, chưa định mức; đã xuất 95, bán 10 | Lưu định mức thiếu giá NVL, rồi đủ giá | Thiếu giá thì vẫn 0 đ; đủ giá thì chênh lệch vốn giảm đúng bằng giá vốn 10 cái đã bán |
| DK-05 | CR-006 B | Cao | NVL đầu kỳ 0 đ, lần mua đầu tiên quyết định giá | Chỉ 10 cuộn, chưa có giá | Mua 10 cuộn giá 30.000, rồi mua 20 cuộn giá 60.000 | Giá 30.000, Vốn ban đầu +300.000; lần sau bình quân 45.000, Vốn ban đầu đứng yên |
| DK-05hang | CR-006 B | Cao | Hàng thành phẩm đầu kỳ chưa có giá vốn, nhập mua lần đầu | 10 cái đầu kỳ 0 đ | Nhập mua 10 cái giá 50.000 | Giá vốn 50.000, không bị chia đôi |
| DK-06 | CR-006 B | Cao | Không có hàng đầu kỳ ở xưởng: mọi số giữ nguyên | Dữ liệu sản xuất, bán hàng thường | So số của app sau khi vá với cách tính gốc | Giống hệt |
| DK-10 | CR-006 B | Cao | Tab Đang sản xuất: chọn công đoạn, xưởng, điền theo màu, lưu, xóa | Đã tắt công đoạn In thêu, có công đoạn tự tạo | Mở tab, chọn Nhà may, Xưởng May 2, AO-01 Đen 100; lưu; xóa dòng | Chỉ hiện công đoạn đang bật; Sẽ nhập 6.500.000 đ; xưởng giữ 100; xóa xong về 0 |
| DK-11 | CR-006 B | Cao | Tạo mã hàng, vải, NVL, xưởng ngay trong màn; lưu một lần | Đang điền dở AO-01 ở kho chính | Tạo B05, điền; qua tab vải, NVL, sản xuất tạo thêm; lưu | Ô số lượng mở sẵn trên đầu; số đang điền còn nguyên; lưu một lần đủ tất cả |
| DK-12 | CR-006 B | Cao | Tạo mã rồi đóng, không lưu: không có gì được tạo | Màn đang mở | Tạo B06, đóng, mở lại | Kho không có B06; mở lại màn sạch |
| DK-13 | CR-006 B | Cao | Gõ mã đã có: báo trùng, dùng mã đang có | Có AO-01, NVL01, Xưởng May | Tạo mã, gõ ao-01, bấm Dùng mã đang có; NVL gõ v1 (mã vải); xưởng gõ tên cũ | Báo và khóa nút; mở đúng mã; mã vải không cho dùng ở tab NVL |
| DK-14 | CR-006 B | Cao | Chưa có giá: báo rõ, vẫn lưu được; dòng 0 đ cũ cập nhật tay | B07 giá vốn 0; dòng NVL01 0 đ lưu từ trước | Mở B07; bấm Cập nhật theo giá hiện nay | Có câu báo; dòng cũ thành 5.000 đ một lần, hết nút |
| DK-15 | CR-006 B | Cao | Không có quyền thì không thấy nút, tab | Nhân viên có i_edit, s_in, không p_add, không m_edit | Mở màn | Không có nút tạo mã hàng, không có tab Đang sản xuất; vẫn tạo được NVL |
| DK-16 | CR-006 B | Cao | Mất mạng lúc lưu, bấm lại: tồn cộng một lần | AO-01 còn 5 | Lưu 10 cái, server ghi xong nhưng trả lời bị rớt; bấm Lưu lại | Tồn 15, một dòng, một phiếu |
| DK-17 | CR-006 B | Vừa | Màn 360 px không tràn ngang ở cả năm mục | Tên xưởng, tên màu dài | Mở từng tab ở 360 px, mở form tạo | Không tràn ngang |
| DK-18 | CR-006 B | Cao | Bớt mét vải đầu kỳ, NVL âm vẫn làm được như trước | Vải V1 đen 100 m đầu kỳ, NVL01 còn 100 | Nhập −10 m, −5 cái | Vải còn 90, NVL 95, đúng cây bị trừ |
| DK-19 | CR-006 B | Cao | Gõ nhầm giá phiếu mua NVL đầu tiên: sửa hoặc xóa phiếu thì giá, Vốn ban đầu đúng lại | 10 cuộn đầu kỳ chưa có giá | Mua 10 cuộn 300.000, sửa phiếu thành 30.000, xóa phiếu | Sửa: giá 30.000, Vốn ban đầu +300.000; xóa: giá 0, về chờ giá |
| DK-20 | CR-006 B | Cao | Gõ nhầm giá phiếu nhập hàng đầu tiên: sửa hoặc hủy phiếu thì giá vốn, Vốn ban đầu đúng lại | B07 có 10 cái đầu kỳ chưa có giá vốn | Nhập 10 cái 500.000, bán 5, sửa phiếu thành 50.000, hủy phiếu | Sửa: giá vốn 50.000, Vốn ban đầu +500.000; hủy: giá vốn 0, về chờ giá |
| DK-21 | CR-006 B | Cao | Đổi quy đổi NVL khi tồn đầu kỳ chưa có giá | 10 cuộn đầu kỳ chưa có giá | Sửa NVL: 1 cuộn = 5000 m, giá một cuộn 30.000 | Vốn ban đầu +300.000, bằng giá trị tồn |
| DK-22 | CR-006 B | Vừa | Tab Đang sản xuất: gõ số âm, số lẻ thì báo đỏ, không lưu, không hiểu thành số dương | Xưởng May 2, AO-01 | Gõ Đen -5 rồi Lưu; gõ 1,5; gõ 1.000 | -5 và 1,5 báo đỏ, không tính, không lưu; 1.000 là một nghìn |

## Gợi ý mã ngay dưới ô tìm ở trang chủ (CR-006 C)

File `test/ui/s-goiy.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GY-01 | CR-006 C | Cao | Gõ mã ở trang chủ: gợi ý ngay dưới ô, bấm mở đúng mã | 14 mã, 12 mã có số 76 | Gõ 76, bấm mã đầu | 8 mã, bắt đầu bằng 76 trước; có số còn; có nút xem tất cả; mở đúng chi tiết |
| GY-02 | CR-006 C | Vừa | Tìm theo tên không dấu; không khớp thì báo | Có hai mã Áo thun | Gõ ao thun; gõ zzz | Hai mã; câu Không có mã nào khớp |
| GY-03 | CR-006 C | Cao | Câu lệnh không hiện bảng; xóa trắng, Esc, bấm ra ngoài thì đóng | Trang chủ | Gõ lệnh bán; gõ mã rồi đóng bằng ba cách | Không hiện khi là lệnh; đóng đủ ba cách |
| GY-04 | CR-006 C | Vừa | Màn 360 px đang mở bàn phím; 2.000 mã vẫn nhanh | 2.000 mã | Thu màn còn 360 × 420, gõ 1 | Bảng nằm trong màn, không che ô gõ; mỗi phím dưới 50 ms |

## Vòng đời doanh nghiệp (CR-024): đi qua giao diện thật, sau mỗi bước soi quỹ, kho, chi nhánh, đang sản xuất, NVL, vải, nợ các bên, doanh thu, giá vốn, lãi.

File `test/ui/t-tongthe.mjs`, 13 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TT-01 | Yêu cầu 20, CR-024 | Cao | Vòng đời xưởng: vốn, mua vải và NVL, cắt, thêu, may, giặt, hoàn thiện, trả nợ | Shop mới, chưa có gì ngoài danh mục và định mức | Tồn quỹ đầu kỳ 150 triệu, góp 20 triệu; mua chỉ, vải ghi nợ; cắt 50; thêu, may (hỏng 2, đền), giặt, hoàn thiện nhập kho 48; trả công, trả NCC | Sau từng bước quỹ, tồn, nợ đổi đúng số; cuối: quỹ 162,5 triệu, 48 cái giá 90.000, nợ NCC 1.000.000, nợ xưởng 310.000 |
| TT-02 | Yêu cầu 20, CR-024 | Cao | Vòng đời bán hàng: nhập, trả NCC, bán, khách trả, tặng, chi nhánh, chi phí | Kho có 40 cái, Q1 có 10 cái, giá vốn 90.000 | Mua hàng trả một phần, trả lại NCC, bán trả đủ, bán nợ, khách trả tốt và hỏng, tặng, thu nợ, chuyển Q1 có phí, Q1 bán lẻ, bán nợ, khách trả, xuất hỏng, trả kho, chi phí | Sau từng bước mọi số đổi đúng; Vốn thực tế luôn khớp lãi ròng từng đồng |
| TT-03 | Yêu cầu 20, CR-024 | Cao | Kho tổng, xưởng, tiền: tạo rồi hủy thì mọi số về như cũ, khôi phục thì về như lúc tạo | Có sẵn hàng, vải, NVL, nợ NCC | Lần lượt bán, nhập, khách trả, trả NCC, xuất khác, báo cắt, hoàn thiện, chi phí, mua NVL: tạo, hủy hoặc xóa, khôi phục | Quỹ, tồn, nợ, vốn, doanh thu, giá vốn, lãi trở lại đúng từng đồng; kết sổ khớp tồn quỹ |
| TT-04 | Yêu cầu 20, CR-024 | Cao | Chi nhánh: tạo rồi hủy thì mọi số về như cũ, khôi phục thì về như lúc tạo | Có sẵn hàng, vải, NVL, nợ NCC | Lần lượt bán lẻ, bán nợ, khách trả, nhập khác, xuất khác, gửi lại xưởng: tạo, hủy hoặc xóa, khôi phục | Quỹ, tồn, nợ, vốn, doanh thu, giá vốn, lãi trở lại đúng từng đồng; kết sổ khớp tồn quỹ |
| TT-05 | CR-024 mục 1 | Cao | Hàng chi nhánh gửi lại xưởng về kho mang theo giá vốn, cộng tiền công | Q1 có 10 cái giá vốn 90.000, xưởng hoàn thiện chưa giữ hàng nào | Q1 gửi 4 cái cho Hoàn Thiện A; xưởng hoàn thiện xong nhập kho 4 cái | Giá vốn mỗi cái nhập kho = 90.000 + tiền công hoàn thiện; Vốn thực tế cuối bằng lúc đầu, lãi không đổi |
| TT-06 | CR-024 mục 2, 3 | Cao | Chi nhánh trả hàng hỏng: giữ giá vốn chờ thanh lý; bán thanh lý tiền vào quỹ, lãi lỗ = tiền bán − giá vốn | Q1 có 10 cái giá vốn 90.000 | Q1 trả 2 cái hỏng về mục hàng hỏng; bán thanh lý 2 cái × 30.000 tiền mặt | Lúc trả: lãi, Vốn thực tế không đổi, hàng hỏng chờ thanh lý +2 giá trị 180.000. Lúc bán: tiền mặt và Kết sổ +60.000, lãi −120.000, lệch 0 |
| TT-07 | CR-024 mục 2, câu 1 22/12 | Cao | Hàng hỏng ở hoàn thiện bán thanh lý: tiền vào quỹ, lãi = tiền bán − giá vốn hàng hỏng | Hoàn thiện đã báo hỏng 1 cái giá vốn 96.000, đang chờ thanh lý | Bán thanh lý 1 cái × 20.000 | Tiền mặt và Kết sổ +20.000, lãi −76.000, hàng hỏng chờ thanh lý −96.000, lệch 0 |
| TT-09 | CR-024 câu 1 22/12 | Cao | Báo hỏng ở hoàn thiện: chưa tính lỗ, hàng hỏng giữ giá vốn chờ thanh lý | Hoàn Thiện A giữ 20 cái, mỗi cái giá vốn 96.000 | Hoàn thiện báo hỏng 1 cái (không trừ đền) | Lãi không đổi; hàng hỏng chờ thanh lý +1, giá trị +96.000; lệch 0 |
| TT-10 | CR-024 câu 1 22/12 | Cao | Hàng hỏng ở hoàn thiện có xưởng đền: giá vốn chờ thanh lý trừ tiền đền, không âm | Báo hỏng 1 cái giá vốn 96.000; lần một xưởng đền 40.000, lần hai đền 150.000 | Mở Vốn thực tế | Hàng hỏng chờ thanh lý: 56.000 khi đền 40.000; 0 khi đền 150.000; hao hụt sản xuất 0 cả hai lần |
| TT-13 | CR-018 C1, B5 | Cao | Đối chiếu: hàng mất shop chịu là lỗ ngay, hàng hỏng có người đền thì giá vốn chờ thanh lý trừ tiền đền | Hoàn Thiện A giữ 20 cái, mỗi cái giá vốn 96.000 | Báo thiếu 2: một cái mất shop chịu, một cái hỏng hoàn thiện chịu | Lãi −96.000, nợ xưởng −96.000, chờ thanh lý +1 giá trị 0, lệch 0 |
| TT-14 | CR-018 D2 | Cao | Đối chiếu: tìm thấy hàng đã đền, hoàn tiền thì giá vốn hàng tìm thấy bằng tiền hoàn, lãi không đổi | Nhà may làm mất 2 cái đã đền 100.000; hoàn thiện giữ 20 cái giá vốn 96.000 | Nhập kho 22, thừa 2 bù cho nhà may, không tính công | Nợ nhà may +100.000, giá trị kho + hàng đang làm +100.000, lãi không đổi, lệch 0 |
| TT-08 | CR-024 mục 4 | Vừa | Vốn thực tế giải thích các khoản làm lệch so với lãi: đầu tư đã chi, chi phí chưa trả, nhập khác ở chi nhánh, hàng hỏng chờ thanh lý | Đã chi đầu tư 1.000.000, chi phí 500.000 chưa trả, Q1 nhập khác 2 cái giá 90.000, Q1 trả 1 cái hỏng | Mở Vốn thực tế | Có dòng Hàng hỏng chờ thanh lý 90.000 trong phần hàng; phần giải thích có đầu tư 1.000.000, chi phí chưa trả 500.000, nhập khác 180.000 |
| TT-11 | CR-024 câu 1 22/12 | Vừa | Giá vốn FIFO tính lỗi: hàng hỏng ở hoàn thiện quay về tính hao hụt như cũ | Báo hỏng 1 cái ở hoàn thiện, giá ước 96.000 | Giả lập rcBuild báo lỗi, tính hao hụt sản xuất | Hao hụt sản xuất 96.000 (không mất khỏi cả hai nơi) |

## Rút tiền ra khỏi gian hàng (CR-025): trừ tồn quỹ, vào tiền ra của Kết sổ, không đổi lãi, Vốn thực tế giảm và ghi rõ đã rút

File `test/ui/u-ruttien.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| RT-01 | CR-025 | Cao | Chủ rút 5.000.000 tiền mặt lý do Chủ lấy lãi: tồn quỹ và Vốn thực tế giảm, Kết sổ có tiền ra, lãi giữ nguyên | Cửa hàng có hàng, chưa rút lần nào | Báo cáo → Tồn quỹ → Rút tiền → 5.000.000, Tiền mặt, Chủ lấy lãi → Lưu; mở Vốn thực tế | Tiền mặt −5.000.000, Kết sổ tiền ra +5.000.000, lãi không đổi, Vốn thực tế −5.000.000 và có dòng Đã rút 5.000.000 |
| RT-02 | CR-025 | Vừa | Lịch sử rút tìm được theo lý do, có tổng theo từng lý do | Đã rút 1.000.000 và 2.000.000 lý do Chủ lấy lãi, 500.000 lý do Cho mượn | Phiếu → Vốn và chi phí; gõ tìm Chủ lấy lãi | Bảng tổng có Rút tiền · Chủ lấy lãi 3.000.000 và Cho mượn 500.000; tìm theo lý do chỉ còn hai khoản Chủ lấy lãi |
| RT-03 | CR-025 | Cao | Sửa khoản rút phải có mật mã và lý do | Đã rút 1.000.000, đã đặt mật mã | Mở khoản rút → sửa thành 1.200.000 → Lưu; gọi thẳng server không có vé | Hỏi mật mã và lý do trước khi lưu; điền đúng thì lưu 1.200.000; server không có vé trả 428 |
| RT-04 | CR-025 | Cao | Nhân viên không rút được tiền, kể cả người có quyền ghi vốn, chi phí | Nhân viên Bán hàng có thêm quyền ghi vốn, chi phí | Mở Tồn quỹ và form ghi khoản; gọi thẳng server ghi khoản rút | Không có nút Rút tiền; server trả 403; khoản chi phí thường vẫn ghi được |

## Xóa được khi chưa phát sinh (CR-029): còn tồn, còn phiếu đang hiệu lực thì báo lý do, không xóa

File `test/ui/v-xoa.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| XO-01 | CR-029 | Cao | Xóa mã NVL còn tồn bị chặn và báo lý do | NVL CHI còn 12 cuộn | Mở NVL CHI → Xóa | Báo Còn tồn 12 cuộn, mã vẫn còn |
| XO-02 | CR-029 | Cao | NVL tồn 0, chưa có phiếu thì xóa được | NVL KHUY tồn 0, chưa có phiếu | Mở NVL KHUY → Xóa → xác nhận | Mã KHUY không còn |
| XO-03 | CR-029 | Vừa | Màn chi tiết vải có nút Xóa mã vải, chưa phát sinh thì xóa được | Mã vải V9 chưa nhập lần nào | Mở vải V9 → Xóa mã vải → xác nhận | Mã V9 không còn |
| XO-04 | CR-029 | Cao | Server từ chối xóa thẳng thứ đang dùng (409) | NVL CHI còn tồn, khách k1 có phiếu bán | Gọi thẳng server xóa CHI, xóa k1 | Cả hai 409 kèm lý do, dữ liệu còn nguyên |
| XO-05 | CR-029 mục 4 | Cao | Mã hàng tạo nhầm, chưa có hàng, chưa có phiếu thì xóa hẳn được; mã đã có phiếu vẫn chỉ dừng kinh doanh | Mã NHAM vừa tạo, chưa có gì; mã AO-01 còn hàng | Mở NHAM → Xóa mã → xác nhận; gọi thẳng server xóa AO-01 | NHAM không còn; AO-01 bị từ chối 409 |

## Tự bù tiền mặt và tài khoản (CR-036): khoản chi vượt bên đã chọn thì phần thiếu tự trừ sang bên kia, tổng tồn quỹ không đổi

File `test/ui/w-quy.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| QB-01 | CR-036 | Cao | Trả NCC 150tr tiền mặt khi tiền mặt chỉ có 100tr: phần thiếu tự trừ vào tài khoản | Tồn quỹ đầu kỳ tiền mặt 100.000.000, tài khoản 100.000.000; đã trả NCC Một 150.000.000 tiền mặt | Mở Tồn quỹ | Tiền mặt 0, tài khoản 50.000.000, tổng 50.000.000; đã tự trừ 50.000.000 từ tài khoản |
| QB-02 | CR-036 | Cao | Thu tiền mặt sau khi đã tự trừ: vào tiền mặt, không trả lại tài khoản | Như QB-01, sau đó Khách Một trả 80.000.000 tiền mặt | Mở Tồn quỹ | Tiền mặt 80.000.000, tài khoản 50.000.000 |
| QB-03 | CR-036 | Vừa | Cả hai bên đều hết tiền: phần còn thiếu để âm ở bên đã chọn, không bù vượt số đang có | Tiền mặt 10.000.000, tài khoản 5.000.000; trả NCC 30.000.000 tiền mặt; rồi trả 1.000.000 chuyển khoản | Mở Tồn quỹ | Tiền mặt −15.000.000, tài khoản −1.000.000; đã tự trừ 5.000.000 từ tài khoản |
| QB-04 | CR-036 | Cao | Chi tiết Tồn quỹ và Kết sổ có dòng tự trừ; lưu khoản chi vượt quỹ thì báo đã trừ sang bên kia | Như QB-01 | Mở chi tiết Tồn quỹ, Kết sổ ngày đó; ghi chi phí 30.000.000 tiền mặt | Chi tiết có dòng Tự trừ từ tài khoản bù tiền mặt 50.000.000, cộng đủ bằng tồn quỹ; Kết sổ ghi riêng phần tự trừ 50.000.000, không cộng vào thu, chi; lưu chi phí báo đã trừ 30.000.000 từ tài khoản |
| QB-05 | CR-036 | Cao | Mua NVL ghi nợ rồi trả sau bằng tiền mặt đã thu: không tự trừ tài khoản | Tiền mặt 0, tài khoản 100.000.000; mua NVL 50.000.000 ghi nợ; sau đó thu khách 50.000.000 tiền mặt; rồi trả phiếu mua 50.000.000 tiền mặt | Mở Tồn quỹ | Tiền mặt 0, tài khoản 100.000.000, không tự trừ |
| QB-06 | CR-036 | Vừa | Tồn quỹ đầu kỳ ghi ngày sau khoản chi: xem hôm đó chưa bù, hôm nay đã bù | Chi 50.000.000 tiền mặt lúc chưa có gì; sau đó mới ghi tồn quỹ đầu kỳ tài khoản 100.000.000 | Xem Tồn quỹ ngay sau khoản chi và hôm nay | Lúc chi: tiền mặt −50.000.000, chưa tự trừ; hôm nay: tài khoản có tiền từ đầu kỳ nên bù ngay, tiền mặt 0, tài khoản 50.000.000 |
| QB-07 | CR-036 | Vừa | Chi phí ghi chưa trả rồi trả sau: xem trước ngày trả không có dòng tự trừ | Tiền mặt 0, tài khoản 100.000.000; chi phí 60.000.000 tiền mặt ghi chưa trả, trả sau 5 phút | Xem Tồn quỹ trước lúc trả và hôm nay | Trước lúc trả: chưa tự trừ; hôm nay: tự trừ 60.000.000, tiền mặt 0, tài khoản 40.000.000 |
| QB-08 | CR-036 | Vừa | Tiền mặt đang âm vì hai bên đều hết, sau đó tài khoản có tiền: bù ngay phần âm | Tiền mặt 10.000.000, tài khoản 5.000.000; trả NCC 30.000.000 tiền mặt; sau đó khách chuyển khoản 100.000.000 | Mở Tồn quỹ | Tiền mặt 0, tài khoản 85.000.000; đã tự trừ 20.000.000 từ tài khoản |
| QB-09 | CR-036 | Vừa | Máy khác vừa ghi khoản làm tự trừ: máy này lưu khoản khác chỉ báo phần của mình | Như QB-01; máy khác vừa ghi chi phí 10.000.000 tiền mặt | Máy này ghi chi phí 5.000.000 tiền mặt | Chỉ báo đã trừ 5.000.000 đ từ tài khoản, không báo 10.000.000 của máy khác |
| QB-10 | CR-036 | Vừa | Ghi lùi ngày một khoản chi làm phần tự trừ về sau tăng thêm: vẫn báo | Như QB-01 (đã tự trừ 50.000.000) | Ghi chi phí 5.000.000 tiền mặt, ngày hôm qua | Báo đã trừ 5.000.000 đ từ tài khoản (phần tự trừ tăng thêm do khoản này) |

## Kết sổ đếm tiền mặt (CR-034): nhập tiền mặt đếm được, app hiện thừa thiếu so với sổ, chốt sổ ngày lưu bản đối chiếu; không sửa Tồn quỹ

File `test/ui/x-ketso.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| KD-01 | CR-034 | Cao | Kết sổ hôm nay: nhập tiền mặt đếm được thì hiện thừa thiếu; Chốt sổ ngày lưu bản chốt | Tiền mặt trên sổ hôm nay 1.200.000 | Kết sổ → Tiền mặt đếm được 1.150.000 → Chốt sổ ngày | Hiện tiền trên sổ 1.200.000, Thiếu 50.000; lưu bản chốt ngày hôm nay: sổ 1.200.000, đếm 1.150.000, chênh −50.000; Tồn quỹ giữ nguyên |
| KD-02 | CR-034 | Vừa | Kết sổ nhiều ngày không có ô đếm tiền | Có tiền mặt | Kết sổ → chọn Tháng này | Không có ô Tiền mặt đếm được, có nút xem các ngày đã chốt |
| KD-03 | CR-034 | Cao | Sửa bản chốt cần mật mã và lý do | Hôm nay đã chốt: đếm 1.150.000; đã đặt mật mã | Kết sổ → sửa tiền đếm thành 1.200.000 → Lưu bản chốt; gọi thẳng server không có vé | Hỏi mật mã và lý do; điền đúng thì lưu đếm 1.200.000, chênh 0; server không có vé trả 428 |
| KD-04 | CR-034 | Vừa | Danh sách các ngày đã chốt kèm thừa thiếu | Đã chốt 2 ngày: một ngày thiếu 20.000, một ngày thừa 10.000 | Kết sổ → Các ngày đã chốt | Hai dòng, mới nhất trước, ghi Thiếu 20.000 và Thừa 10.000 |
| KD-05 | CR-034 | Vừa | Bản PDF Kết sổ có phần tiền mặt đếm được | Tiền mặt trên sổ 1.200.000 | Kết sổ hôm nay → nhập 1.150.000 → lấy nội dung PDF | Nội dung PDF có tiền trên sổ 1.200.000, đếm được 1.150.000, Thiếu 50.000 |

## Khách lẻ phải trả đủ (CR-033): phiếu bán không chọn khách chỉ xác nhận được khi tiền khách trả bằng tiền hàng; muốn bán nợ thì chọn khách có tên

File `test/ui/y-khachle.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| KL-01 | CR-033 | Cao | Khách lẻ không điền tiền trả: không lưu được, báo phải trả đủ | Kho có Đen S | Phiếu bán, không chọn khách, 2 cái × 200.000, không điền tiền khách trả | Nút Tiếp bị khóa, báo Khách lẻ phải trả đủ 400.000 đ; không có phiếu |
| KL-02 | CR-033 | Cao | Khách lẻ trả thiếu: không lưu được | Kho có Đen S | Phiếu bán khách lẻ 2 × 200.000, khách trả 300.000 | Nút Tiếp bị khóa, báo phải trả đủ 400.000 đ |
| KL-03 | CR-033 | Cao | Khách lẻ trả đủ: lưu được, tiền vào quỹ, không có nợ | Kho có Đen S | Phiếu bán khách lẻ 2 × 200.000, khách trả 400.000 → Lưu | Có phiếu bán, có khoản thu 400.000, phiếu ghi đã trả 400.000 |
| KL-04 | CR-033 | Vừa | Khách có tên không trả: vẫn lưu, ghi nợ | Có Khách Một | Phiếu bán chọn Khách Một 2 × 200.000, không trả → Lưu | Lưu được, Khách Một nợ 400.000 |
| KL-05 | CR-033 | Vừa | Phiếu khách lẻ cũ còn thiếu tiền vẫn sửa được ghi chú; chi nhánh bán khách lẻ trả thiếu bị chặn | Phiếu bán khách lẻ cũ 1 × 200.000 chưa trả; Q1 có hàng | Sửa ghi chú phiếu cũ → Lưu; Q1 bán khách lẻ 1 × 150.000 trả 100.000 | Phiếu cũ lưu ghi chú mới; phiếu chi nhánh không lưu, báo phải trả đủ 150.000 đ |
| KL-06 | CR-033 | Cao | Sửa phiếu khách lẻ đã trả đủ, đổi tiền trả về 0: không lưu được | Phiếu bán khách lẻ 2 × 200.000 đã trả 400.000 | Sửa phiếu, tiền khách trả 0; rồi điền lại 400.000 và sửa ghi chú → Lưu | Tiền trả 0 thì nút Lưu khóa, báo phải trả đủ 400.000 đ; trả đủ thì lưu được, tiền thu vẫn 400.000 |

## AI bằng Cloudflare (CR-035), Cloudflare giả ở test/ai-gia.mjs. Trả lời theo câu người dùng gõ.

File `test/ui/z-ai.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| AI-02 | CR-035 | Cao | Gõ lệnh bán hàng: AI điền phiếu, chưa lưu; người dùng xem lại rồi mới lưu | Đã bật AI | Gõ “ban cho khach mot ao-01 den s 2” ở trang chủ | Mở phiếu kiểm tra có đủ khách, mã, số; kho chưa trừ tới khi lưu |
| AI-03 | CR-035 | Cao | Hết lượt miễn phí: không treo, mở bảng Nhờ app AI khác, chuyện khác vẫn làm được | Cloudflare báo hết 10.000 đơn vị | Gõ một lệnh | Có bảng Nhờ app AI khác, không có phiếu nào được ghi |
| AI-04 | CR-035 | Cao | Gửi ảnh phiếu: ảnh tới AI, phiếu nhập được điền sẵn | Một ảnh PNG đính kèm ở ô tìm | Đính kèm ảnh, gõ “nhap theo anh phieu” rồi gửi | AI nhận đúng một ảnh; phiếu nhập có 7 cái, chưa lưu |
| AI-05 | CR-035 | Vừa | Trò chuyện: chữ hiện dần; công cụ trong mục Nghe nhạc chạy được | Đã bật AI | Gọi trò chuyện; hỏi “nhac nhe” | Trả lời đủ câu; công cụ mở nhạc được gọi |
| AI-06 | CR-035 | Vừa | Lệnh “thêm nhân viên” mở màn Nhân viên và chỉ chỗ làm, không lỗi | Đã bật AI | Gõ “them nhan vien a” | Màn Nhân viên và lời nhắc |

## Tồn âm hiện số âm, chữ đỏ ở ô màu × size và ở tổng của mã (CR-083 mục 65)

File `test/ui/z-am.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| AM-01ca | CR-083 | Cao | Tồn âm: số âm màu đỏ ở kho, chi tiết mã, phiếu bán, chi nhánh (giao diện cũ, pc) | AO-01: Đen S −3, Đen M 1, Trắng SL tổng −4; chi nhánh âm Đen S | Mở Kho, chi tiết mã, phiếu bán, mã ở chi nhánh | Ô âm hiện −3, −4 màu đỏ; tổng −6 màu đỏ |
| AM-01cb | CR-083 | Cao | Tồn âm: số âm màu đỏ ở kho, chi tiết mã, phiếu bán, chi nhánh (giao diện cũ, phone) | AO-01: Đen S −3, Đen M 1, Trắng SL tổng −4; chi nhánh âm Đen S | Mở Kho, chi tiết mã, phiếu bán, mã ở chi nhánh | Ô âm hiện −3, −4 màu đỏ; tổng −6 màu đỏ |
| AM-01ma | CR-083 | Cao | Tồn âm: số âm màu đỏ ở kho, chi tiết mã, phiếu bán, chi nhánh (giao diện mới, pc) | AO-01: Đen S −3, Đen M 1, Trắng SL tổng −4; chi nhánh âm Đen S | Mở Kho, chi tiết mã, phiếu bán, mã ở chi nhánh | Ô âm hiện −3, −4 màu đỏ; tổng −6 màu đỏ |
| AM-01mb | CR-083 | Cao | Tồn âm: số âm màu đỏ ở kho, chi tiết mã, phiếu bán, chi nhánh (giao diện mới, phone) | AO-01: Đen S −3, Đen M 1, Trắng SL tổng −4; chi nhánh âm Đen S | Mở Kho, chi tiết mã, phiếu bán, mã ở chi nhánh | Ô âm hiện −3, −4 màu đỏ; tổng −6 màu đỏ |

## CR-112: ảnh chỉ tải khi bấm; Hàng bán nhiều, bán ít đóng sẵn

File `test/ui/z-anh.mjs`, 3 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| ANH-01a | CR-112 | Cao | Danh mục và báo cáo không tải ảnh sẵn, bấm mới hiện (giao diện cũ, điện thoại) | Hai mã có ảnh, một mã không ảnh | Mở Kho; bấm ô Ảnh; vẽ lại; bấm vào mã; mở Báo cáo; bấm Hàng bán nhiều, bán ít; thu gọn | Chưa bấm thì không có lượt tải ảnh nào; bấm ô Ảnh chỉ mã đó hiện; chi tiết mã có ảnh; danh sách báo cáo chỉ vẽ khi mở |
| ANH-01b | CR-112 | Cao | Danh mục và báo cáo không tải ảnh sẵn, bấm mới hiện (giao diện mới, điện thoại) | Hai mã có ảnh, một mã không ảnh | Mở Kho; bấm ô Ảnh; vẽ lại; bấm vào mã; mở Báo cáo; bấm Hàng bán nhiều, bán ít; thu gọn | Chưa bấm thì không có lượt tải ảnh nào; bấm ô Ảnh chỉ mã đó hiện; chi tiết mã có ảnh; danh sách báo cáo chỉ vẽ khi mở |
| ANH-01c | CR-112 | Cao | Danh mục và báo cáo không tải ảnh sẵn, bấm mới hiện (giao diện mới, máy tính) | Hai mã có ảnh, một mã không ảnh | Mở Kho; bấm ô Ảnh; vẽ lại; bấm vào mã; mở Báo cáo; bấm Hàng bán nhiều, bán ít; thu gọn | Chưa bấm thì không có lượt tải ảnh nào; bấm ô Ảnh chỉ mã đó hiện; chi tiết mã có ảnh; danh sách báo cáo chỉ vẽ khi mở |

## Ẩn phần sản xuất, vải, nguyên vật liệu cho shop chỉ mua bán (CR-075)

File `test/ui/z-anmuc.mjs`, 22 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SO-01a | CR-070 | Cao | Nhà gia công: mục Đang cầm và Tổng thể, bảng khớp số đang cầm và tiền công (pc) | Xưởng May nhận 100 rồi 50, trả 80, hỏng 2, đã trả 1.300.000, trừ đền 90.000 | Mở nhà gia công; bấm Tổng thể công nợ; bấm một dòng | Mục đầu: còn cầm 68; mục sau: đã trả ở trên, chưa trả ở dưới, tổng 1.620.000; dòng mở phiếu |
| SO-01b | CR-070 | Cao | Nhà gia công: mục Đang cầm và Tổng thể, bảng khớp số đang cầm và tiền công (phone) | Xưởng May nhận 100 rồi 50, trả 80, hỏng 2, đã trả 1.300.000, trừ đền 90.000 | Mở nhà gia công; bấm Tổng thể công nợ; bấm một dòng | Mục đầu: còn cầm 68; mục sau: đã trả ở trên, chưa trả ở dưới, tổng 1.620.000; dòng mở phiếu |
| SO-02a | CR-070 | Cao | Khách, nhà cung cấp hàng, NCC vải và NVL, khách chi nhánh: bảng có số nợ sau từng giao dịch (pc) | Mỗi người có mua, trả, thanh toán, khách một có nợ đầu kỳ | Mở từng người | Mới nhất trên cùng; Còn nợ dòng đầu bằng công nợ app tính; tổng thành tiền trừ đã trả cũng bằng số đó |
| SO-02b | CR-070 | Cao | Khách, nhà cung cấp hàng, NCC vải và NVL, khách chi nhánh: bảng có số nợ sau từng giao dịch (phone) | Mỗi người có mua, trả, thanh toán, khách một có nợ đầu kỳ | Mở từng người | Mới nhất trên cùng; Còn nợ dòng đầu bằng công nợ app tính; tổng thành tiền trừ đã trả cũng bằng số đó |
| SO-03 | CR-070 | Cao | Nhân viên không có quyền tiền công xưởng: bảng nhà gia công không có tiền | Nhân viên chỉ có quyền xem sản xuất | Mở nhà gia công, mục Tổng thể | Có mã, số lượng, ngày; không có đơn giá, tiền, lần trả tiền |
| SO-07a | CR-082 | Cao | Nhà gia công: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng (pc) | Xưởng May trả Đen 70 × 20.000, Trắng 10 × 22.000, đã trả 1.300.000 | Tổng thể công nợ › Sửa số lượng, đơn giá; mật mã; Đen 65 × 21.000, đã trả 1.200.000; Lưu | Tiền công 1.585.000, còn nợ 295.000; kho và các phiếu khác giữ nguyên |
| SO-07b | CR-082 | Cao | Nhà gia công: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng (phone) | Xưởng May trả Đen 70 × 20.000, Trắng 10 × 22.000, đã trả 1.300.000 | Tổng thể công nợ › Sửa số lượng, đơn giá; mật mã; Đen 65 × 21.000, đã trả 1.200.000; Lưu | Tiền công 1.585.000, còn nợ 295.000; kho và các phiếu khác giữ nguyên |
| SO-08 | CR-082 | Cao | Hoàn thiện: sửa số nhập kho trên bảng không đổi tồn; xóa phiếu sau đó trừ đúng số đã vào kho | Hoàn thiện nhập kho 20 cái | Sửa 20 thành 18 trên bảng; xóa phiếu nhập kho | Công 36.000, tồn như cũ, giá vốn không đổi; xóa phiếu thì kho trừ 20 |
| SO-09 | CR-082 | Cao | Sửa trên bảng: máy khác vừa sửa thì không ghi đè; server luôn đòi mật mã | Đang mở bảng sửa | Gọi server không có vé; gửi số cũ sai | 428; 409 |
| SO-10a | CR-082 | Cao | Khách: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng, tồn và công nợ theo (pc) | Khách một mua 940.000, trả hàng 230.000, đã trả 350.000, nợ 460.000 | Mở khách › Sửa số lượng, đơn giá; đơn mua: Đen S 2 thành 1, giá 220.000, đã trả 350.000; lần trả riêng 50.000 thành 60.000; Lưu | Nợ 160.000, kho Đen S cộng 1; ngày đơn, đơn khác giữ nguyên |
| SO-10b | CR-082 | Cao | Khách: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng, tồn và công nợ theo (phone) | Khách một mua 940.000, trả hàng 230.000, đã trả 350.000, nợ 460.000 | Mở khách › Sửa số lượng, đơn giá; đơn mua: Đen S 2 thành 1, giá 220.000, đã trả 350.000; lần trả riêng 50.000 thành 60.000; Lưu | Nợ 160.000, kho Đen S cộng 1; ngày đơn, đơn khác giữ nguyên |
| SO-11 | CR-082 | Cao | Nhà cung cấp hàng: sửa trên bảng thì tồn, giá vốn, nợ theo; số lượng 0 là bỏ dòng; phiếu từ sản xuất không sửa ở đây | Nhập S 10 × 100.000, M 5 × 80.000 | S thành 12 × 110.000, M thành 0; Lưu | Nợ tăng 1.320.000 − 1.400.000, kho S +2, M −5, giá vốn đổi như sửa phiếu |
| SO-12 | CR-082 | Cao | NCC NVL và vải: sửa số lượng, đơn giá, tiền trả trên bảng; vải sửa đơn giá, số cây giữ nguyên | Chỉ 10 × 20.000 trả 50.000, trả riêng 70.000; vải 100 m × 35.000 + cước 500.000 | Chỉ thành 8 × 25.000, trả riêng 60.000; vải 36.000 | Tồn chỉ −2; nợ NCC Chỉ +10.000; phiếu vải 4.100.000, vẫn 100 m; giá bình quân tính lại |
| SO-13 | CR-082 | Cao | Khách chi nhánh: sửa trên bảng, tồn chi nhánh và nợ theo | Chi nhánh bán 1 × 210.000, khách trả riêng 60.000 | Thành 2 × 200.000, đã trả 100.000, trả riêng 50.000 | Nợ 250.000, tồn chi nhánh giảm 1 |
| SO-14 | CR-082 | Cao | Bảng sửa: máy khác vừa sửa đơn thì không ghi đè; Hủy thì về bảng cũ | Đang mở bảng sửa của khách | Đơn đổi ở máy khác rồi Lưu; mở lại, sửa rồi Hủy | Báo vừa đổi, số máy kia còn nguyên; Hủy không đổi gì |
| AMU-01a1 | CR-075 | Cao | Ẩn hết phần sản xuất: không màn nào còn nút hay ô về sản xuất, vải, NVL; số tiền không đổi; hiện lại thì đủ như cũ (giao diện mới, có dữ liệu sản xuất) | Shop có dữ liệu sản xuất | Ẩn hết, mở từng màn, hiện lại | Sạch chữ, số giữ nguyên |
| AMU-01b1 | CR-075 | Cao | Ẩn hết phần sản xuất: không màn nào còn nút hay ô về sản xuất, vải, NVL; số tiền không đổi; hiện lại thì đủ như cũ (giao diện cũ, có dữ liệu sản xuất) | Shop có dữ liệu sản xuất | Ẩn hết, mở từng màn, hiện lại | Sạch chữ, số giữ nguyên |
| AMU-01a2 | CR-075 | Cao | Ẩn hết phần sản xuất: không màn nào còn nút hay ô về sản xuất, vải, NVL; số tiền không đổi; hiện lại thì đủ như cũ (giao diện mới, không có dữ liệu sản xuất) | Shop có dữ liệu sản xuất | Ẩn hết, mở từng màn, hiện lại | Sạch chữ, số giữ nguyên |
| AMU-01b2 | CR-075 | Cao | Ẩn hết phần sản xuất: không màn nào còn nút hay ô về sản xuất, vải, NVL; số tiền không đổi; hiện lại thì đủ như cũ (giao diện cũ, không có dữ liệu sản xuất) | Shop có dữ liệu sản xuất | Ẩn hết, mở từng màn, hiện lại | Sạch chữ, số giữ nguyên |
| AMU-02 | CR-075 | Cao | Cài đặt: Ẩn hết hỏi trước khi còn hàng ở xưởng, còn nợ; lưu xong áp ngay, mở lại Cài đặt vẫn nhớ, bấm lần nữa hiện lại | Còn hàng ở xưởng, còn nợ tiền công | Cài đặt, Ẩn hết phần sản xuất, Lưu | Báo số còn dở, đồng ý mới ẩn |
| AMU-03 | CR-075 | Cao | Chỉ ẩn Vải: sản xuất, nguyên vật liệu vẫn còn; tìm nhanh không ra màn đã ẩn; ẩn Sản xuất kiểu cũ (types prod) vẫn hiểu | Admin | Ẩn vải; tìm nhập vải | Chỉ vải bị ẩn |
| AMU-04 | CR-075 | Vừa | Nhân viên mở app khi shop đã ẩn: áp ngay từ lần mở đầu | Shop đã ẩn hết | Nhân viên đăng nhập | Không thấy sản xuất |

## Bàn phím số không nhảy về chữ cái khi đang gõ (CR-109). Chrome không có bàn phím iPhone nên ca soi đúng nguyên nhân: ô đang gõ bị thay bằng ô mới, hoặc ô số dùng bàn phím chữ.

File `test/ui/z-banphim.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| BPS-01a | CR-109 | Cao | Tồn đầu kỳ: gõ số ở ô tìm mã không bị thay ô, mọi ô số lượng dùng bàn phím số | Điện thoại 375px | Gõ từng số vào ô tìm ở từng thẻ; mở mã | Ô đang gõ giữ nguyên, danh sách vẫn lọc |
| BPS-02a | CR-109 | Cao | Nút + Cây: gõ nhiều cây bằng bàn phím số, không rời ô | Mã vải V1 | Gõ 109, bấm + Cây, gõ 98,5; màn nhập vải làm tương tự | 2 cây, 207,5 y; con trỏ vẫn ở ô |
| BPS-03a | CR-109 | TB | Chọn đơn vị vận chuyển: gõ số điện thoại không bị thay ô | Có đơn vị vận chuyển | Mở hộp chọn, gõ từng số | Ô giữ nguyên, danh sách lọc theo |
| BPS-01b | CR-109 | Cao | Tồn đầu kỳ: gõ số ở ô tìm mã không bị thay ô, mọi ô số lượng dùng bàn phím số | Điện thoại 375px | Gõ từng số vào ô tìm ở từng thẻ; mở mã | Ô đang gõ giữ nguyên, danh sách vẫn lọc |
| BPS-02b | CR-109 | Cao | Nút + Cây: gõ nhiều cây bằng bàn phím số, không rời ô | Mã vải V1 | Gõ 109, bấm + Cây, gõ 98,5; màn nhập vải làm tương tự | 2 cây, 207,5 y; con trỏ vẫn ở ô |
| BPS-03b | CR-109 | TB | Chọn đơn vị vận chuyển: gõ số điện thoại không bị thay ô | Có đơn vị vận chuyển | Mở hộp chọn, gõ từng số | Ô giữ nguyên, danh sách lọc theo |

## CR-102: bán lại vải, NVL cho khách, công nợ gộp chung với hàng thành phẩm

File `test/ui/z-banvl.mjs`, 17 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CNO-01 | CR-069 | Cao | Khách và nhà cung cấp hàng: sửa phiếu, trả tiền, sửa và xóa lần trả, khôi phục | Kho có 50 cái giá vốn 90.000 | Bán nợ, sửa phiếu, thu nợ, sửa lần thu, xóa, khôi phục, khách trả hàng rồi sửa, hủy; nhập hàng nợ, sửa, trả nhà cung cấp, sửa, xóa, khôi phục, trả hàng rồi sửa, hủy | Sau từng bước quỹ, kho, nợ đúng số |
| CNO-02 | CR-069 | Cao | Nhà gia công: tiền công, đền, trả công; sửa, xóa, khôi phục | Xưởng May cầm 30 cái, công 20.000 | Trả 10 cái, sửa tiền công, trả công, xóa lần trả, khôi phục; trả 8 hỏng 2 có đền, xóa phiếu, khôi phục | Nợ xưởng và quỹ đúng từng bước |
| CNO-03 | CR-069 | Cao | Nhà cung cấp NVL: mua có trả trước một phần, sửa, trả tiền, trả hàng, bán lại; xóa, khôi phục | Chỉ còn 100 cuộn giá 20.000, nợ 2.000.000 | Mua 10 trả 50k, sửa còn 5, trả nợ, xóa lần trả, khôi phục, trả lại NCC 4 cuộn, xóa, khôi phục, bán lại 2, xóa, khôi phục | Nợ, quỹ, NVL đúng từng bước |
| CNO-04 | CR-069 | Cao | Chi nhánh: bán nợ, sửa, thu nợ, xóa, khôi phục; khách trả hàng rồi sửa | Q1 có 10 cái giá vốn 90.000 | Bán 4 nợ trả 100k, sửa còn 3, thu nợ 200k, xóa, khôi phục, khách trả 1, sửa thành 2, xóa, khôi phục | Nợ, quỹ, tồn chi nhánh đúng từng bước |
| CNO-05 | CR-069 | Cao | Chi nhánh nhập hàng nhà cung cấp có nợ: sửa, trả nợ, hủy | Q1 có 10 cái | Q1 nhập 5 × 90.000 trả 50.000; sửa còn 4; trả nợ 100.000; hủy phiếu | Nợ nhà cung cấp, quỹ, tồn chi nhánh đúng từng bước |
| CNO-06 | CR-069 | Cao | Mọi màn hiện cùng một số nợ của từng người | Khách, NCC hàng, NCC NVL, xưởng, khách chi nhánh đều đang nợ | Mở lần lượt danh bạ, chi tiết, tổng công nợ, Vốn thực tế | Cùng một số |
| CNO-07 | CR-069 | Cao | Ô Đã trả ngay lớn hơn tổng phiếu mua NVL, nhập vải: báo, không tự cắt bớt | Mua 10 cuộn 200.000, đã trả đủ | Sửa phiếu còn 5 cuộn, giữ số đã trả 200.000, Lưu; rồi sửa Đã trả thành 100.000 | Lần đầu báo số trả lớn hơn tiền hàng, phiếu giữ nguyên; lần sau lưu được |
| CNO-08 | CR-069 | Cao | Đổi khách trên phiếu đã lưu, thanh toán ngay trên phiếu mua, bán và trả vải theo cây | Kho, NVL, vải có sẵn | Bán nợ khách một rồi đổi sang khách hai; mua chỉ nợ, bấm Thanh toán, sửa thêm số lượng, xóa, khôi phục; bán vải, trả vải, xóa, khôi phục | Nợ chuyển đúng người, quỹ và nợ đúng từng bước |
| BVL-01 | CR-102 | Cao | Bán NVL cho khách: bán nợ, trả một phần, chung nợ với hàng thành phẩm, thu nợ, xóa, khôi phục | 100 cuộn chỉ giá 20.000; khách k1 chưa nợ | Bán 5 cuộn 150k trả 50k; bán hàng cho k1 nợ; thu nợ; xóa phiếu NVL; khôi phục; bán trả đủ; bán không chọn khách | Quỹ, nợ khách, kho, lãi đúng từng bước, Vốn thực tế khớp lãi |
| BVL-02a | CR-102 | Cao | Bán vải theo cây ghi nợ; sổ khách, Trang chủ, màn Mua bán vải (giao diện cũ) | Hai cây vải Đen 60 m, 50 m giá 40.000 | Bán cây 60 m giá 3 triệu cho Chị Lan, trả 1 triệu; mở sổ khách; mở Mua bán vải | Khách nợ 2 triệu, sổ có dòng Bán vải; báo cáo bán 3 triệu, vốn 2,4 triệu, lãi 600k |
| BVL-02b | CR-102 | Cao | Bán vải theo cây ghi nợ; sổ khách, Trang chủ, màn Mua bán vải (giao diện mới) | Hai cây vải Đen 60 m, 50 m giá 40.000 | Bán cây 60 m giá 3 triệu cho Chị Lan, trả 1 triệu; mở sổ khách; mở Mua bán vải | Khách nợ 2 triệu, sổ có dòng Bán vải; báo cáo bán 3 triệu, vốn 2,4 triệu, lãi 600k |
| BVL-03 | CR-102 | Cao | Nhân viên không xem được vải, NVL vẫn thấy đúng số nợ của khách, không nhận giá vốn | Chị Lan mua vải 3 triệu trả 1 triệu | Nhân viên bán hàng (không quyền NVL) mở Chị Lan | Nợ 2 triệu; bản tóm tắt không có giá vốn; bấm dòng bán vải thì báo chưa được cấp quyền |
| BVL-04 | CR-106 | Cao | Sửa tiền, đổi khách, sửa số trả ngay trực tiếp trên phiếu bán NVL đã lưu; tồn và giá vốn giữ nguyên | Bán 5 cuộn chỉ cho k1 150k trả 50k | Sửa thành 180k trả 60k; đổi sang khách k2 trả đủ; đổi thành người qua đường; ghi nợ không chọn khách | Quỹ, nợ từng khách, lãi đổi đúng số; bán nợ mà không có khách thì không lưu |
| BVL-05a | CR-111 | Cao | Bán NVL theo đơn vị mua, đơn giá từng dòng, tạo khách kèm số điện thoại (giao diện cũ) | Thun mua theo cuộn 100 m, tồn 1.000 m, giá vốn 1.500 đ/m; cúc đếm theo cái | Bán 3 cuộn giá 200.000 và 10 cái cúc giá 500 cho khách mới; xem phiếu; sửa còn 2 cuộn | Tồn trừ 300 m; tiền bán 605.000; giá vốn không đổi cách tính; phiếu ghi cuộn và đơn giá; khách có số điện thoại |
| BVL-05b | CR-111 | Cao | Bán NVL theo đơn vị mua, đơn giá từng dòng, tạo khách kèm số điện thoại (giao diện mới) | Thun mua theo cuộn 100 m, tồn 1.000 m, giá vốn 1.500 đ/m; cúc đếm theo cái | Bán 3 cuộn giá 200.000 và 10 cái cúc giá 500 cho khách mới; xem phiếu; sửa còn 2 cuộn | Tồn trừ 300 m; tiền bán 605.000; giá vốn không đổi cách tính; phiếu ghi cuộn và đơn giá; khách có số điện thoại |
| BVL-06 | CR-111 | Cao | Đơn vị khác tự đặt, tắt đơn giá, xuất dùng và trả nhà cung cấp theo đơn vị mua, thiếu hàng thì chặn | Thun tồn 1.000 m, cuộn 100 m | Bán 2 bó, mỗi bó 20 m; bỏ tích đơn giá; bán 11 cuộn; xuất dùng 1 cuộn; trả nhà cung cấp 2 cuộn giá 140.000 | Quy đổi đúng ra mét; thiếu quy đổi hoặc thiếu hàng thì không lưu; nợ nhà cung cấp giảm 280.000 |
| BVL-07 | CR-111 | Cao | Bán vải: đơn giá theo yard, mét hoặc cây, tiền tự nhân, số mét trừ kho giữ nguyên | Hai cây Kaki 50 yard, 40 yard | Tích cây 50 yard, giá 60.000 mỗi yard; đổi sang mét, sang cây; gõ tay tổng tiền; lưu theo yard | 3.000.000; 45,72 m × giá; 1 cây × giá; lưu đúng đơn vị, kho trừ 45,72 m |

## Màn cài đặt bot Zalo trong app: sửa nội dung bot trả lời, bật tắt, trạng thái bot (CR-081, docs/zalo-ai-bot-spec/03)

File `test/ui/z-botzalo.mjs`, 21 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| BZ-01 | CR-081 | Cao | Chủ shop điền phí giao hàng, thêm hỏi đáp, lưu; mở lại còn đủ | Chưa có cấu hình; Cài đặt đã có tên shop | Cài đặt → Cài đặt bot → điền phí giao, thêm hai câu hỏi đáp, đổi thứ tự → Lưu; đóng, mở lại | Tên shop điền sẵn; lưu bản 1 không hỏi mật mã; mở lại đủ chữ, đúng thứ tự |
| BZ-02 | CR-081 | Cao | Lưu lần hai hỏi mật mã; bấm Hủy thì chữ còn nguyên, chưa lưu; khôi phục bản trước | Đã có bản 1 | Sửa phí giao → Lưu → Hủy ở hộp mật mã → Lưu lại, nhập mật mã; bấm Dùng lại ở bản 1 | Hủy: vẫn bản 1, chữ còn; sau đó lên bản 2; bản 1 đổ vào khung, chưa lưu |
| BZ-03 | CR-081 | Cao | Người khác lưu trước: báo có bản mới, chữ đang gõ còn; Xem bản mới thì thay | Hai người cùng mở bản 1 | Người kia lưu bản 2; mình sửa rồi Lưu; bấm Xem bản mới, Không, rồi bấm lại, Đồng ý | Báo tên người vừa lưu, không mất chữ; hỏi trước khi thay |
| BZ-04 | CR-081 | Cao | Bán hàng không thấy khung Bot Zalo, tìm nhanh không ra | Tài khoản bán hàng | Mở Cài đặt; gõ bot zalo ở Hỏi AI | Không có khung, không có nút; Admin thì có cả hai |
| BZ-05 | CR-081 | Cao | Trạng thái bot: Chưa từng kết nối, rồi Đang chạy kèm bản đang nhận và lỗi gần nhất | Bản 1, bot chưa chạy | Mở khung; bot gửi tín hiệu bản 1; lưu bản 2 | Chưa từng kết nối → Đang chạy, nhận bản 1 → báo bot sẽ nhận trong khoảng một phút |
| BZ-06 | CR-081 | Cao | 375px: không cuộn ngang, nút cao từ 44px; đóng khi chưa lưu thì hỏi; báo ô quá dài | Bản 1 | Mở ở 375px, xem cả năm thẻ; bật giờ hoạt động; gõ dài quá; đóng → Không → đóng → Đồng ý | Bố cục vừa màn; không mất chữ khi bấm Không; giá cạnh mã hàng được nhắc |
| BZ-07 | CR-081 | Cao | Người khác lưu trước: Lưu bản của tôi thì giữ chữ mình gõ, bản kia vào Bản trước | Hai người cùng mở bản 1, người kia lưu bản 2 | Lưu → Lưu bản của tôi → Đồng ý | Lên bản 3 theo chữ mình gõ; bản 2 của người kia còn trong Bản trước |
| BZ-08 | CR-081 | Cao | Nút Quay lại của điện thoại, tải lại trang khi chưa lưu: hỏi trước, không mất chữ | Bản 1 | Gõ phí giao → Quay lại → Không → Quay lại → Đồng ý; mở lại, đóng bằng nút | Khung còn khi bấm Không; chỉ đóng khung bot, Cài đặt vẫn mở; tải lại trang thì trình duyệt hỏi |
| BZ-09 | CR-096 | Cao | Bảng số đo theo size: có sẵn S, M, L, hiện luôn cả vòng; thêm size, lưu, mở lại còn đủ | Chưa có cấu hình | Mở khung → gõ vòng mông S 45, thêm size XL bụng 37-38, thêm một dòng trống → Lưu; mở lại; xóa hết → Lưu | Cả vòng tự nhân đôi; dòng trống bị bỏ; xóa hết thì lưu bảng rỗng |
| BZ-10 | CR-096 | Cao | Số đo ghi nhầm cả vòng thì hỏi lại; ghi sai thì báo đúng size; dùng lại bản chưa có bảng thì giữ bảng đang hiện | Bản 1 lưu từ trước khi có bảng số đo | Gõ vòng bụng S 64 → Lưu → Không; gõ 32-31 → Lưu; gõ 30-31 → Lưu; bấm Dùng lại ở bản 1 | Hỏi có phải số cả vòng không, bấm Không thì chưa lưu; báo lỗi ở Size S; bảng vẫn 30-31 |
| BZ-11 | CR-094 | Cao | Câu bot chưa trả lời được: điền câu trả lời rồi Lưu thì thành hỏi đáp và rời danh sách; Bỏ qua thì mất | Bản 1; khách hỏi ship Lào 2 lần, hỏi giặt máy 1 lần, bot đều không biết | Mở Cài đặt; mở khung bot; Trả lời câu ship Lào, điền, Lưu; Bỏ qua câu giặt máy; mở lại | Khung Cài đặt ghi 2 câu; câu hỏi nhiều đứng trước; lưu xong còn 1 câu, có trong Hỏi đáp; bỏ qua xong hết câu |
| BZ-13 | CR-094 | Cao | Câu đã có trong Hỏi đáp thì không thêm câu trùng: câu đã trả lời tự rời danh sách, câu đang tắt thì bấm Trả lời mở lại đúng câu cũ | Bản 1 có hỏi đáp 0302 dài bao nhiêu đang tắt; khách hỏi lại câu đó | Mở khung; bấm Trả lời; Lưu; khách hỏi lại câu đó lần nữa; mở lại | Không sinh câu hỏi 2; câu cũ được bật, con trỏ ở ô trả lời, có dòng báo; lưu xong câu đó không hiện trong danh sách nữa |
| BZ-12 | CR-095 | Cao | Màn chia năm thẻ: chuyển thẻ không mất chữ, một nút Lưu cho cả năm; ô sai ở thẻ khác thì tự mở thẻ đó | Bản 1 | Mở khung; gõ phí giao ở thẻ Shop, sang Cách nói gõ xưng hô quá dài, về Chung → Lưu; sửa lại → Lưu; phím mũi tên trên hàng thẻ | Mỗi lúc chỉ hiện một thẻ; ghi Có thay đổi chưa lưu; Lưu báo lỗi thì mở thẻ Cách nói, con trỏ ở ô sai; lưu đủ cả hai thẻ |
| BZ-14a | CR-120 | Cao | Nối, ngắt Zalo ngay trong app (điện thoại) | Đã khai khóa, chưa nối | Cài đặt bot → Nối Zalo → đồng ý; Ngắt Zalo; cho Zalo nối trang khác → bấm Nối Zalo, Không, rồi đồng ý; Chủ shop mở | Chưa nối → Đang chạy trong app; nối trang khác thì báo và hỏi trước khi giành; Chủ shop chỉ xem; chữ đang gõ còn nguyên |
| BZ-14b | CR-120 | Cao | Nối, ngắt Zalo ngay trong app (máy tính) | Đã khai khóa, chưa nối | Cài đặt bot → Nối Zalo → đồng ý; Ngắt Zalo; cho Zalo nối trang khác → bấm Nối Zalo, Không, rồi đồng ý; Chủ shop mở | Chưa nối → Đang chạy trong app; nối trang khác thì báo và hỏi trước khi giành; Chủ shop chỉ xem; chữ đang gõ còn nguyên |
| BZ-15a | CR-120 | Cao | Khách để lại số cho bot: xem, gọi, xuất Excel, xóa (điện thoại) | Hai khách đã nhắn số cho bot | Cài đặt bot → thẻ Câu hỏi → Excel; Xóa khách đầu: Không, rồi Xóa | Khách mới ở trên, số bấm gọi được, tên có ký tự lạ hiện nguyên; file Excel giữ số 0 ở đầu; xóa phải hỏi |
| BZ-15b | CR-120 | Cao | Khách để lại số cho bot: xem, gọi, xuất Excel, xóa (máy tính) | Hai khách đã nhắn số cho bot | Cài đặt bot → thẻ Câu hỏi → Excel; Xóa khách đầu: Không, rồi Xóa | Khách mới ở trên, số bấm gọi được, tên có ký tự lạ hiện nguyên; file Excel giữ số 0 ở đầu; xóa phải hỏi |
| BZ-16 | CR-120 | Trung bình | Máy chủ thiếu khóa: nói rõ tên biến còn thiếu | Chưa khai ZALO_BOT_TOKEN | Admin mở Cài đặt bot | Ghi tên biến thiếu, không có nút Nối, không hiện giá trị biến nào |
| BZ-17a | CR-122 | Cao | Bot nhân viên: nối, duyệt nhóm, bỏ duyệt (điện thoại) | Một nhóm chờ duyệt, một nhóm đã duyệt | Cài đặt bot → Nối bot nhân viên; Duyệt nhóm 4821: Không, rồi Duyệt; Bỏ duyệt nhóm 7310; Chủ shop mở | Nhóm chờ hiện trước, đúng mã; duyệt xong ghi ai duyệt; Chủ shop chỉ xem; bot khách không bị nối theo; chữ đang gõ còn nguyên |
| BZ-17b | CR-122 | Cao | Bot nhân viên: nối, duyệt nhóm, bỏ duyệt (máy tính) | Một nhóm chờ duyệt, một nhóm đã duyệt | Cài đặt bot → Nối bot nhân viên; Duyệt nhóm 4821: Không, rồi Duyệt; Bỏ duyệt nhóm 7310; Chủ shop mở | Nhóm chờ hiện trước, đúng mã; duyệt xong ghi ai duyệt; Chủ shop chỉ xem; bot khách không bị nối theo; chữ đang gõ còn nguyên |
| BZ-18 | CR-122 | Trung bình | Bot nhân viên trùng token bot khách: nói rõ, không có nút nối | Hai biến cùng một token | Admin mở Cài đặt bot | Ghi đang trùng token, không có nút nối, không hiện token |

## Tiêu hao vải/NVL âm và tạo mã từ Excel (CR-091)

File `test/ui/z-catam.mjs`, 13 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NG-01 | CR-011 | Cao | Người cắt bấm xong thì vải trừ ngay, mọi số giống hệt khi thủ kho báo cắt | Vải V1 còn 360 m, bốn cây hai giá; phiếu 150 cái, 1,2 m mỗi cái | Người cắt báo 98 + 50, vải thừa cộng lại kho; dựng lại dữ liệu, thủ kho báo y như vậy | Tồn vải 360 → 182,4 m; phiếu cắt, phiếu báo cắt, tồn, giá vải, định mức giống nhau từng trường |
| NG-02 | CR-011 | Cao | Hai loại vải, vải lót chỉ dùng cho một màu, phần thừa ghi hao hụt: vẫn giống hệt thủ kho báo | Màu Đen dùng V1 và vải lót V2, màu Trắng chỉ dùng V1 | Như NG-01, vải thừa chọn Không còn vải: ghi hao hụt | Phiếu trừ vải, phiếu hao hụt, tồn hai loại vải giống nhau từng trường |
| NG-02b | CR-053 | Cao | Mã có NVL khai riêng theo màu: báo cắt chưa trừ NVL (CR-068), người cắt và thủ kho báo giống hệt nhau | Cúc C1 dùng 5 cái mỗi áo; màu Trắng thêm 2 tem T1 | Người cắt báo Đen 98, Trắng 50; dựng lại dữ liệu, thủ kho báo y như vậy | Tem, cúc còn nguyên, trừ lúc giao may; mọi phiếu giống nhau từng trường |
| NG-03 | CR-011 | Cao | Lưu phiếu cắt phải chọn người cắt; lưu xong về Bàn giao, người cắt thấy phiếu ngay | Thủ kho tạo phiếu Đen 20; cat1 đang có 1 phiếu | Bấm Lưu khi chưa chọn; chọn cat2 rồi Lưu; tạo phiếu nữa, chọn Tôi tự cắt | Chưa chọn thì không lưu; chọn cat2 thì phiếu hiện ở máy cat2; tự cắt thì không giao ai |
| NG-04 | CR-011 | Cao | Màn cắt không lộ giá, tiền, nhà cung cấp; chưa chọn vải thì không cho xong | Vải V1 giá 41.234; phiếu có sẵn vải | Đọc chữ ở màn cắt, hộp chọn cây, hộp xác nhận; thử bỏ hết vải rồi bấm Tiếp tục | Không có số tiền nào; bỏ vải thì bị chặn |
| NG-05 | CR-011 | Cao | Số vải vừa đổi ở máy khác lúc đang xác nhận: không ghi, số đã điền còn nguyên, bấm lại thì được | cat1 đang ở hộp xác nhận | Shop sửa định mức ghi nhớ của mã đúng lúc bấm Xác nhận | Báo xem lại; số 98 còn nguyên; bấm lại thì lưu, vải trừ một lần |
| CAM-01 | CR-091 | Cao | Công tắc Tiêu hao vải/NVL: tắt thì thiếu vải không lưu được, bật thì lưu, tồn vải âm, tiền vải tính đủ | Trắng còn 1 cây 70 m; cắt 100 Trắng × 1,2 m | Xác nhận khi tắt; bật ở Cài đặt; xác nhận lại, Vẫn lưu; xem mã vải; xóa phiếu | Tắt: báo thiếu 50 m. Bật: cắt âm 50 m, tồn 360 − 120 = 240, màu Trắng −50, tiền vải 120 m; xóa phiếu thì tồn về 360 |
| CAM-02 | CR-091 | Cao | Bật cắt âm: màu đã hết sạch cây vẫn cắt được, không bắt chọn cây màu khác; một màu còn một màu hết thì cộng đúng | Trắng hết cây, Đen còn 290 m | Cắt 50 Trắng không chọn cây; rồi cắt 50 Đen (chọn cây 100 m) và 10 Trắng | Lần 1 âm 60 m; lần 2 trừ 60 m Đen và âm 12 m Trắng |
| CAM-03 | CR-091 | Cao | Người cắt tự báo cắt: tắt thì bị chặn khi thiếu vải, bật thì lưu được, tồn âm | Trắng còn 70 m, cắt 80 cái × 1,2 m | Mở phiếu khi tắt; bật rồi mở lại, xác nhận | Tắt: báo thiếu; bật: tồn V1 trừ đủ |
| TEX-01a | CR-091 | Cao | Màn Kho, Vải, NVL có nút Tạo từ Excel: tải file mẫu, nhập lại file đã điền (giao diện mới) | Chủ shop | Mở từng màn, bấm nút, tải mẫu; điền rồi nhập | Có mã mới, tồn đúng, không có phiếu mua, không nợ |
| TEX-01b | CR-091 | Cao | Màn Kho, Vải, NVL có nút Tạo từ Excel: tải file mẫu, nhập lại file đã điền (giao diện cũ) | Chủ shop | Mở từng màn, bấm nút, tải mẫu; điền rồi nhập | Có mã mới, tồn đúng, không có phiếu mua, không nợ |
| TEX-02 | CR-091 | Cao | Dòng sai báo đỏ và không nhập; mã đã có không bị ghi đè; tồn đầu kỳ vải, NVL điền từ file | Có AO-01, V1, C1 | Nhập file tạo mã có AO-01 và X1; nhập tồn đầu kỳ V1, C1 | Chỉ tạo X1; V1 cộng 50 m, C1 cộng 100 |
| TEX-03 | CR-091 | Vừa | Nhân viên không có quyền tạo mã, tồn đầu kỳ thì không thấy nút, không đổi được công tắc | Nhân viên bán hàng | Mở Kho; gửi thẳng settings/app | Không có nút; 403 |

## Chọn lô, giao nhiều lô một lần ở giao diện mới (CR-068)

File `test/ui/z-chonlo.mjs`, 15 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NLG-01a | CR-068 | Cao | Giao may: bảng chỉ có NVL giao may, có số cần, tích thêm được; giao hoàn thiện hiện NVL hoàn thiện (pc) | Định mức AO-01: 2 mác (giao may), 1 túi (hoàn thiện); CHI giao may, TEM hoàn thiện chưa có trong định mức; CU chưa chọn | Báo cắt 100; giao may 100, tích thêm CHI; may giao giặt; giặt giao hoàn thiện, bỏ túi còn 90 | Báo cắt không trừ; giao may trừ 200 mác, 100 chỉ; giặt không trừ; hoàn thiện trừ 90 túi |
| NLG-01b | CR-068 | Cao | Giao may: bảng chỉ có NVL giao may, có số cần, tích thêm được; giao hoàn thiện hiện NVL hoàn thiện (phone) | Định mức AO-01: 2 mác (giao may), 1 túi (hoàn thiện); CHI giao may, TEM hoàn thiện chưa có trong định mức; CU chưa chọn | Báo cắt 100; giao may 100, tích thêm CHI; may giao giặt; giặt giao hoàn thiện, bỏ túi còn 90 | Báo cắt không trừ; giao may trừ 200 mác, 100 chỉ; giặt không trừ; hoàn thiện trừ 90 túi |
| NLG-02 | CR-068 | Cao | Hàng cắt trước ngày đổi: NVL đã trừ lúc báo cắt, giao may không trừ lần nữa; hàng cắt mới vẫn trừ | 60 cái cắt theo cách cũ, đã trừ 120 mác | Báo cắt mới 40; giao may cả 100 | Chỉ trừ 80 mác cho 40 cái mới |
| NLG-03 | CR-068 | Cao | Bỏ tích, thêm NVL rồi nhớ cho mã: chỉ đổi định mức của khâu đang giao | Định mức 2 mác, 1 túi | Giao may 50: bỏ mác, tích chỉ 50, nhớ định mức | Định mức còn túi 1, chỉ 1; trường khác giữ nguyên |
| NLG-04 | CR-068 | Cao | Giá trị hàng dở dang chỉ gồm NVL đã giao; giá thành không đổi | Mỗi cái: 2 mác 1.000, 1 túi 500 | So giá trị một cái ở từng nơi, tổng vốn trước và sau từng bước | Phiếu cắt 0, may 2.000, hoàn thiện 2.500; giá thành 2.500; tổng NVL cộng hàng dở dang không đổi |
| NLG-05 | CR-068 | Cao | Tạo NVL phải tích nơi giao; NVL cũ có nhắc và bảng chọn nhanh | CU chưa chọn | Tạo NVL không tích, rồi tích; mở Chọn ngay, tích CU | Không tích thì không lưu; hết nhắc sau khi chọn |
| NLG-06 | CR-068 | Cao | NVL khai riêng theo màu trừ đúng khâu; xóa rồi khôi phục phiếu giao may thì trừ đúng một lần | Đen thêm 3 chỉ (giao may), Trắng thêm 1 tem (hoàn thiện) | Cắt Đen 10, giao may 10; xóa phiếu giao; khôi phục | Trừ 20 mác, 30 chỉ; xóa thì về đủ; khôi phục trừ lại đúng thế |
| LO-01a | CR-068 | Cao | Cắt hàng: các lô theo hàng, tích hai lô giao nhà may, phiếu đã điền sẵn (pc) | Ba lô cắt xong: 60, 30, 15 cái | Bấm Cắt hàng; tích hai lô AO-01; bấm Xưởng May; lưu | Phiếu giao có Đen 70, Trắng 20 cho Xưởng May; lô QJ-02 còn ở kho cắt |
| LO-01b | CR-068 | Cao | Cắt hàng: các lô theo hàng, tích hai lô giao nhà may, phiếu đã điền sẵn (phone) | Ba lô cắt xong: 60, 30, 15 cái | Bấm Cắt hàng; tích hai lô AO-01; bấm Xưởng May; lưu | Phiếu giao có Đen 70, Trắng 20 cho Xưởng May; lô QJ-02 còn ở kho cắt |
| LO-02 | CR-068 | Cao | Công đoạn chỉ có tên các nhà (CR-093): bấm nhà thì xem lô đang cầm; hàng cắt giao từ mục Cắt hàng, tích tất cả rồi bấm tên nhà | Nhà may: 3 lô cắt xong chờ giao, Xưởng May cầm 25 | Bấm Nhà may; bấm Xưởng May; mở Cắt hàng, tích tất cả, bấm Xưởng May 2 | Hiện lô 25 cái; rồi mở phiếu giao 105 cái cho Xưởng May 2 |
| LO-03 | CR-068 | Cao | Mỗi phiếu một nơi giao; lô giặt có số lô; hoàn thiện mở phiếu nhập kho | Hai nhà may cùng có hàng chờ giặt | Mở Xưởng May tích lô, rồi mở Xưởng May 2; xem Giặt A; mở Hoàn thiện | Sang nơi thứ hai thì bỏ tích nơi thứ nhất; Lô 42; phiếu nhập kho chọn sẵn Hoàn Thiện A |
| LO-04 | CR-082 | Cao | Tích lô một màu: phiếu chỉ có màu đó, nút chuyển hết không lấy màu khác | AO-01: lô Đen 40; lô Trắng 20 cùng mã AO-01L | Tích lô Đen, giao Xưởng May; bấm nút tất cả hai lần; bấm Hiện cả | Chỉ có Đen 40; bấm Hiện cả thì đủ mã, đủ màu |
| LO-05 | CR-082 | Cao | Trang chủ › Nhập hàng thành phẩm có bước chọn lô, phiếu chỉ hiện lô đã tích | Hoàn Thiện A cầm Đen 9, Trắng 7 | Bấm Nhập hàng thành phẩm; tích lô Trắng; Mở phiếu nhập kho | Hiện danh sách lô; phiếu chỉ có Trắng |
| LO-06a | CR-082 | Cao | Mở phiếu từ một mã: mã có tên dài hơn không lọt vào | Kho cắt và Xưởng May có cả AO-01 và AO-01L | Giao từng phần AO-01; Nhà may trả hàng AO-01; gõ ô tìm | Chỉ có AO-01; gõ tìm thì vẫn ra AO-01L |
| LO-06b | CR-082 | Cao | Mở phiếu từ một mã: mã có tên dài hơn không lọt vào | Kho cắt và Xưởng May có cả AO-01 và AO-01L | Giao từng phần AO-01; Nhà may trả hàng AO-01; gõ ô tìm | Chỉ có AO-01; gõ tìm thì vẫn ra AO-01L |

## CR-118 (mục 64): gõ vài ký tự ra mã vải, NVL đã có; ô NCC đã nhân quy đổi tích sẵn

File `test/ui/z-chonma.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CM-01 | CR-118 | Cao | Nhập vải: gõ vài ký tự của mã hoặc tên ra mã vải đã có, bấm là chọn | VAI01 Kaki thun có ảnh, khổ, màu Rêu; VAI02 | Nhập vải, gõ 'kaki' vào ô mã; bấm VAI01; nhập 100 mét; lưu | Chỉ ra mã vải, không ra NVL; điền tên, ảnh, khổ, màu; cộng vào VAI01, không tạo mã mới, ảnh cũ còn |
| CM-02 | CR-118 | Cao | Gõ đủ mã vải đã có mà không bấm gợi ý: vẫn nhận đúng mã, giữ ảnh; đổi sang mã khác thì bỏ tên, ảnh vừa điền |  | Gõ vai01; gõ VAI99; gõ lại vai01; lưu | Tên, ảnh theo mã; lưu không mất ảnh |
| CM-03 | CR-118 | Cao | Mua NVL: ô chọn NVL gõ tìm được theo mã, tên không dấu, gần đúng | Ba NVL | Mua NVL; chạm ô; gõ 'cuc dong'; gõ sai 'khoaa'; chọn CUC15; thêm dòng, gõ chi, Enter; lưu | Ra đúng mã kèm tồn; giá tự điền; phiếu hai dòng đúng mã |
| CM-04 | CR-118 | TB | Gõ dở rồi bỏ ngang thì giữ mã đang chọn; xóa trắng thì bỏ chọn | Dòng đang là CUC15 | Gõ 'zzz' rồi ra ngoài; xóa trắng rồi ra ngoài | CUC15 còn nguyên; sau đó trống |
| CM-05 | CR-118 | Cao | Tạo mã NVL, Tạo mã vải: gõ tên giống mã đã có thì hiện ra, bấm là sang nhập thêm mã đó |  | Tạo mã NVL gõ tên 'cuc'; bấm CUC15. Tạo mã vải gõ tên 'lua'; bấm VAI02 | Mở phiếu Mua NVL có sẵn CUC15; mở Nhập thêm vải VAI02 |
| CM-06 | CR-118 | Cao | NCC đã nhân quy đổi tích sẵn khi nhập vải, tạo mã vải; bỏ tích được; sửa phiếu cũ giữ nguyên | Một phiếu cũ nhập theo yard không tích | Mở nhập vải, tạo mã vải, nhập thêm; nhập 100 yard × 35.000 đ, bỏ tích, lưu, mở sửa | Ba chỗ đều tích sẵn: 3.200.400 đ; bỏ tích 3.500.000 đ; mở sửa vẫn không tích, tiền không đổi |
| CM-07 | CR-118 | Cao | Ô chọn NVL ở Giá thành và ở bảng NVL lúc giao may cũng gõ tìm được; gõ đủ mã rồi bấm Thêm là nhận | Mã có định mức Mác; Chỉ chưa khai | Giá thành: thêm NVL, gõ 'loai chi'; giao may 100: ở dòng Thêm gõ đủ 'chi', bấm Thêm | Định mức có CHI; bảng giao may thêm dòng CHI |
| CM-08 | CR-118 | TB | Gợi ý vừa màn hình ở điện thoại và máy tính, hai giao diện; dòng bấm đủ to |  | Mở gợi ý ở nhập vải, mua NVL, xuất dùng | Không tràn ngang, dòng cao từ 44px |

## Tách tệp khách, đơn vị vận chuyển theo nơi; dùng chung do Admin, Chủ shop tích (CR-014 phần A)

File `test/ui/z-chung.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CHG-01 | CR-014 A điều 1, 2; nghiệm thu 1 | Cao | Khách tạo ở chi nhánh Q1 không hiện ở cửa hàng chính và Q2, tìm cũng không ra; khách dùng chung thì hiện | Chị Hoa (cửa hàng chính), Lan Q1 (Q1), Mai chung (Q1, dùng chung cửa hàng chính) | Mở Khách / nhà cung cấp › Khách xưởng; tìm “lan”; xem ô chọn khách của Q1, Q2 | Cửa hàng chính thấy Chị Hoa, Mai chung, không thấy Lan Q1; tìm “lan” không ra; Q1 thấy Lan Q1 và Mai chung; Q2 không thấy ai |
| CHG-02 | CR-014 A điều 3; nghiệm thu 2 | Cao | Chủ shop bật Dùng chung cho Lan Q1 ở cửa hàng chính: cửa hàng chính thấy, Q2 vẫn không thấy | Lan Q1 thuộc Q1 | Khách chi nhánh › Lan Q1 › Dùng chung › tích Cửa hàng chính › Lưu (mật mã, lý do) | Thẻ ghi “Dùng ở: Chi nhánh Q1 (nơi tạo), Cửa hàng chính”; khách xưởng có Lan Q1; Q2 không có |
| CHG-03 | CR-014 A điều 3 (tự chốt) | Cao | Không bỏ dùng chung ở nơi khách còn nợ | Mai chung (Q1, dùng chung cửa hàng chính) nợ 300.000 ở cửa hàng chính | Mở thẻ Mai chung › Dùng chung › bỏ tích Cửa hàng chính › Lưu | Báo cửa hàng chính còn công nợ 300.000 đ, không lưu |
| CHG-04 | CR-014 A điều 5; nghiệm thu 13, 14 | Cao | Danh bạ đơn vị vận chuyển ở cửa hàng chính lọc theo nơi; tổng Tất cả bằng các nơi cộng lại | Xe Tùng (cửa hàng chính) nợ 100.000, Xe Q1 (Q1) nợ 200.000, Xe Q2 (Q2) nợ 50.000 | Mở 🚚 Đơn vị vận chuyển; bấm Tất cả, Cửa hàng chính, Q1, Q2 | Tất cả 350.000; Cửa hàng chính 100.000; Q1 200.000; Q2 50.000; mỗi dòng ghi nơi |
| CHG-05 | CR-014 A điều 5; nghiệm thu 14 | Trung bình | Danh bạ khách ở cửa hàng chính: ô Khách cả shop đang nợ bằng khách kho chính cộng khách các chi nhánh | Chị Hoa nợ 300.000 ở cửa hàng chính, Lan Q1 nợ 200.000 ở Q1 | Mở Khách / nhà cung cấp | Khách xưởng đang nợ 300.000, khách chi nhánh đang nợ 200.000, khách cả shop đang nợ 500.000 |
| CHG-06 | CR-014 A điều 3 (soát 23/12) | Cao | Phiếu bán chi nhánh chọn khách dùng chung của cửa hàng chính: khách vẫn thuộc cửa hàng chính | Chị Hoa (cửa hàng chính) dùng chung cho Q1 | Lập phiếu bán ở Q1, bấm chọn khách, chọn Chị Hoa | Ô chọn của Q1 có Chị Hoa; chọn xong Chị Hoa vẫn thuộc cửa hàng chính (không bị gán sang Q1), vẫn hiện ở Khách xưởng |

## CR-085: Chủ shop vẫn chuyển khi kho tổng thiếu, bớt phần lẻ cho khách lẻ, hàng tặng trên từng dòng phiếu bán

File `test/ui/z-codong.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CTB-01a | CR-085 | Cao | Chủ shop chuyển hàng khi kho tổng thiếu: có cảnh báo, bấm Vẫn chuyển thì kho âm (phone) | Kho tổng 20 | Chủ shop chuyển 25 cái sang Quận 1; quay lại; làm lại rồi Vẫn chuyển; hai bên xác nhận | Quay lại thì chưa lưu; Vẫn chuyển thì kho −5, chi nhánh nhận đủ 25 |
| CTB-01b | CR-085 | Cao | Chủ shop chuyển hàng khi kho tổng thiếu: có cảnh báo, bấm Vẫn chuyển thì kho âm (pc) | Kho tổng 20 | Chủ shop chuyển 25 cái sang Quận 1; quay lại; làm lại rồi Vẫn chuyển; hai bên xác nhận | Quay lại thì chưa lưu; Vẫn chuyển thì kho −5, chi nhánh nhận đủ 25 |
| CTB-02 | CR-085 | Cao | Nhân viên chuyển quá tồn kho tổng vẫn bị chặn | Kho tổng 20 | Nhân viên bán hàng chuyển 25 cái | Báo vượt tồn, nhờ Chủ shop; không lưu |
| CTB-03a | CR-085 | Cao | Tặng 1 trong 3 áo: không tính tiền cái tặng, vẫn trừ đủ kho; sửa đơn giữ nguyên (phone) | Áo 200.000 | Bán Chị Hoà 3 áo S, điền Tặng 1; quay lại bổ sung rồi tiếp; lưu; mở phiếu; sửa, lưu không đổi | Khách phải trả 400.000, kho trừ 3, phiếu ghi (tặng 1) |
| CTB-03b | CR-085 | Cao | Tặng 1 trong 3 áo: không tính tiền cái tặng, vẫn trừ đủ kho; sửa đơn giữ nguyên (pc) | Áo 200.000 | Bán Chị Hoà 3 áo S, điền Tặng 1; quay lại bổ sung rồi tiếp; lưu; mở phiếu; sửa, lưu không đổi | Khách phải trả 400.000, kho trừ 3, phiếu ghi (tặng 1) |
| CTB-04 | CR-085 | Cao | Khách lẻ trả thiếu phần lẻ: bấm Bớt thì thành giảm giá, lưu được; tặng hết phiếu thì không phải trả | Áo 200.000 | Khách lẻ mua 3 áo trả 595.000, bấm Bớt 5.000; phiếu sau tặng cả 1 áo | Giảm giá 5.000, tiền thu 595.000; phiếu tặng 0 đ |
| CTB-05 | CR-085 | Cao | Chi nhánh: hàng tặng và bớt phần lẻ như cửa hàng chính | Quận 1 có 10 áo | Khách lẻ lấy 4 áo giá 150.000, tặng 1, trả 445.000, bấm Bớt 5.000, Xác nhận | Giảm giá 5.000, thu 445.000, tồn chi nhánh 6 |
| CTB-06 | CR-085 | Cao | Khách trả lại cái được tặng: nhắc, điền Tặng thì không hoàn tiền, hàng về kho | Chị Hoà mua 3 áo, 1 cái tặng | Trả lại 1 áo, điền Tặng 1 | Có câu nhắc; nợ giữ 400.000; kho cộng 1 |
| CTB-07 | CR-085 | Cao | Nhân viên không có quyền sửa giá: không có ô Tặng, không có nút Bớt | Nhân viên bán hàng, tắt Sửa giá bán | Soạn phiếu khách lẻ trả thiếu 5.000 | Không thấy Tặng, Bớt; phải trả đủ |

## Mỗi mã hàng chỉ hiện công đoạn của mã đó (CR-020)

File `test/ui/z-congdoan.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CGD-01 | CR-020 nghiệm thu 1 | Cao | Mã chỉ tích Cắt, May, Hoàn thiện: giao từ cắt chỉ hiện nhà may; bấm “+ Công đoạn đã ẩn” thì hiện In, thêu | AO-01 tích công đoạn May; kho cắt nháp 40 | Sản xuất → Cắt → Hàng cắt giao đi → thêm AO-01 | Chuyển đến chỉ có Nhà may; có nút “+ Công đoạn đã ẩn (1)”; bấm vào thì có In, thêu |
| CGD-02 | CR-020 nghiệm thu 2, 5 | Cao | Giao sang công đoạn đã ẩn rồi lưu: lần sau mã có công đoạn đó | Như CD-01 | Hàng cắt giao đi → In Thêu A 10 cái → Lưu | AO-01 có thêm In, thêu; lần sau giao từ cắt hiện In, thêu |
| CGD-03 | CR-020 nghiệm thu 3, quy tắc 4 | Cao | Đang cầm hàng ở công đoạn đã bỏ tích thì vẫn hiện; mã chưa khai, chưa từng sản xuất thì hiện đủ | AO-01 chỉ tích May nhưng In Thêu A đang cầm 20 | Hàng cắt giao đi → thêm AO-01 | Vẫn hiện In, thêu |
| CGD-04 | CR-020 quy tắc 1, 4 | Vừa | Form mã hàng có hàng ô công đoạn; mã cũ chưa khai gợi ý theo công đoạn đã qua; bỏ tích thì ẩn ô giá, lưu thì nhớ | AO-01 chưa khai, đã từng giao nhà may | Sửa mã AO-01 → xem hàng Công đoạn của mã này → bỏ tích Giặt → Lưu | Chỉ May được tích sẵn; ô giá giặt ẩn; mã lưu công đoạn May |

## Rà soát công nợ (CR-069): mỗi loại nợ đi hết vòng đời tạo, sửa, trả tiền, sửa lần trả, xóa, khôi phục. Sau mỗi bước quỹ, nợ, kho đổi đúng số, Vốn thực tế khớp lãi.

File `test/ui/z-congno.mjs`, 0 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |


## Thông tin cửa hàng trong Cài đặt, chữ in trên phiếu bán, phiếu chuyển chi nhánh, tin nhắn gửi khách (CR-084 mục 66)

File `test/ui/z-cuahang.mjs`, 7 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SHP-01ca | CR-084 | Cao | Điền Thông tin cửa hàng: phiếu bán, giấy nhiệt, phiếu chi nhánh đổi theo (giao diện cũ, pc) | Chưa điền gì, có phiếu bán, phiếu trả, phiếu chi nhánh | Cài đặt → Thông tin cửa hàng → điền đủ → Lưu; mở từng phiếu | Mặc định là Phiếu tạm tính, Hàng trung chuyển nội bộ; lưu xong mọi phiếu bán đổi tiêu đề, có số tài khoản, dòng cuối; phiếu trả giữ nguyên |
| SHP-01cb | CR-084 | Cao | Điền Thông tin cửa hàng: phiếu bán, giấy nhiệt, phiếu chi nhánh đổi theo (giao diện cũ, phone) | Chưa điền gì, có phiếu bán, phiếu trả, phiếu chi nhánh | Cài đặt → Thông tin cửa hàng → điền đủ → Lưu; mở từng phiếu | Mặc định là Phiếu tạm tính, Hàng trung chuyển nội bộ; lưu xong mọi phiếu bán đổi tiêu đề, có số tài khoản, dòng cuối; phiếu trả giữ nguyên |
| SHP-01ma | CR-084 | Cao | Điền Thông tin cửa hàng: phiếu bán, giấy nhiệt, phiếu chi nhánh đổi theo (giao diện mới, pc) | Chưa điền gì, có phiếu bán, phiếu trả, phiếu chi nhánh | Cài đặt → Thông tin cửa hàng → điền đủ → Lưu; mở từng phiếu | Mặc định là Phiếu tạm tính, Hàng trung chuyển nội bộ; lưu xong mọi phiếu bán đổi tiêu đề, có số tài khoản, dòng cuối; phiếu trả giữ nguyên |
| SHP-01mb | CR-084 | Cao | Điền Thông tin cửa hàng: phiếu bán, giấy nhiệt, phiếu chi nhánh đổi theo (giao diện mới, phone) | Chưa điền gì, có phiếu bán, phiếu trả, phiếu chi nhánh | Cài đặt → Thông tin cửa hàng → điền đủ → Lưu; mở từng phiếu | Mặc định là Phiếu tạm tính, Hàng trung chuyển nội bộ; lưu xong mọi phiếu bán đổi tiêu đề, có số tài khoản, dòng cuối; phiếu trả giữ nguyên |
| SHP-02 | CR-084 | Cao | Cỡ chữ: lưu ngay ở máy, phiếu bán, màn bán và PDF to theo, phiếu khác giữ nguyên | Cỡ 100% | Kéo lên 150% → Đóng → mở phiếu bán, phiếu trả, màn bán, màn nhập; xuất PDF | Không hỏi thay đổi chưa lưu; chỉ phiếu bán, màn bán to 1,5 lần; tải lại vẫn nhớ |
| SHP-03 | CR-084 | Cao | Chép tin nhắn gửi khách: đủ mã, tiền, còn nợ, số tài khoản | Phiếu 2 cái 200.000, đã trả 100.000, sau đó trả lại 1 cái | Mở phiếu bán → Chép tin nhắn; mở phiếu bán chi nhánh → Chép tin nhắn; mở phiếu trả | Nội dung đúng số; phiếu trả không có nút |
| SHP-04 | CR-084 | Cao | Nhân viên chỉ chỉnh được cỡ chữ; phiếu đang chờ chuyển mang tiêu đề mới | Nhân viên bán hàng | Mở Cài đặt → Thông tin cửa hàng; Admin chuyển hàng sang Q1 | Các ô khóa, cỡ chữ kéo được; phiếu chờ ghi Hàng trung chuyển nội bộ |

## CR-041: cước nhập vải nợ bên vận chuyển riêng; nợ nhà cung cấp vải bằng tệ hiện cả tệ và đồng

File `test/ui/z-cuoc.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CU-01 | CR-041 nghiệm thu 1, 2 | Cao | Nhập vải 3.500.000, cước 500.000: hai khoản nợ riêng; trả cước 200.000 chỉ trừ nợ bên vận chuyển | NCC Vải, Xe Tùng, Xe Hải | Nhập V1 100 m × 35.000, cước 500.000; lưu khi chưa chọn bên vận chuyển; chọn Xe Tùng, lưu; trả Xe Tùng 200.000; hủy lần trả | Lần đầu báo chọn, không có phiếu; nợ NCC 3.500.000, Xe Tùng 500.000, giá vốn lô 4.000.000, chi phí 0; trả xong quỹ −200.000, Xe Tùng 300.000; hủy thì về cũ |
| CU-02 | CR-041 nghiệm thu 3 | Cao | Sửa cước, xóa phiếu, khôi phục: hai công nợ, giá vốn về đúng số | Phiếu vải 3.500.000, cước 500.000, trả ngay 200.000 cho Xe Tùng | Sửa cước thành 700.000; xóa phiếu; khôi phục | Sửa: nợ Xe Tùng 500.000, NCC không đổi, giá 42.000; xóa: NCC 0, trả trước Xe Tùng 200.000; khôi phục về như trước khi xóa |
| CU-03 | CR-041 nghiệm thu 4 | Cao | Nợ 1.000 tệ, trả 400 tệ × 3.600: quỹ giảm 1.440.000, mọi màn cùng ghi còn 600 tệ |  | Nhập V1 100 m × 10 tệ × 3.500, cước 500.000 nợ Xe Tùng; trả NCC 400 tệ × 3.600; xem các màn công nợ | Ô trả mở sẵn ở tệ; quỹ −1.440.000; nợ 600 tệ ≈ 2.100.000 đ ở danh sách, chi tiết, công nợ, bảng nợ, file xuất; giá vốn 40.400 |
| CU-04 | CR-041 cước bằng tệ | Cao | Cước 100 tệ nợ Xe Tùng: hiện tệ và đồng, trả theo tỷ giá hôm trả, giá vốn theo tiền thực trả |  | Nhập V1 100 m × 10 tệ × 3.500, cước 100 tệ; trả Xe Tùng 40 tệ × 3.600; mở sửa phiếu, lưu | Nợ NCC 3.500.000, Xe Tùng 350.000 (100 tệ); trả xong quỹ −144.000, còn 60 tệ, giá 38.540; sửa không lệch |
| CU-05 | CR-041 nghiệm thu 5 | Cao | Phiếu cũ giữ cước trong nợ NCC; sửa phiếu và chọn bên vận chuyển thì mới tách | Phiếu cũ 4.000.000 gồm cước 500.000 | Xem số; mở sửa, lưu không chọn; mở sửa, chọn Xe Hải, lưu | Nợ NCC 4.000.000 tới khi chọn Xe Hải; rồi 3.500.000 và 500.000 |
| CU-06 | CR-041 trả đủ ngay | TB | Trả đủ cước lúc nhập, không chọn bên vận chuyển: quỹ trừ ngay, không vào chi phí, không sửa thẳng được khoản tiền |  | Nhập vải cước 500.000 bấm Trả đủ cước; mở khoản tiền ở Chi phí, vốn | Quỹ −500.000, chi phí 0, nợ NCC 3.500.000; khoản tiền không có nút Sửa, Xóa |

## Danh bạ dưới Trang chủ, số đỏ giao dịch mới (CR-071)

File `test/ui/z-danhba.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DB-01a | CR-071 | Cao | Danh bạ: đủ khách, chi nhánh, NCC, nhà gia công; có giao dịch mới thì hiện số đỏ và lên đầu, mở xem thì hết (pc) | Đã dùng app từ trước | Bán hai đơn cho Khách Một từ máy khác; bấm vào Khách Một; quay lại | Hiện số 2, đứng đầu; mở xem xong hết số; tải lại trang vẫn hết |
| DB-01b | CR-071 | Cao | Danh bạ: đủ khách, chi nhánh, NCC, nhà gia công; có giao dịch mới thì hiện số đỏ và lên đầu, mở xem thì hết (phone) | Đã dùng app từ trước | Bán hai đơn cho Khách Một từ máy khác; bấm vào Khách Một; quay lại | Hiện số 2, đứng đầu; mở xem xong hết số; tải lại trang vẫn hết |
| DB-02 | CR-071 | Cao | Danh bạ theo quyền: không xem khách thì không có khách; không có quyền tiền công thì không hiện tiền | Nhân viên chỉ xem sản xuất | Mở Trang chủ | Chỉ có nhà gia công, không có số tiền |
| DB-03 | CR-071 | Vừa | Danh bạ dài: kéo xuống thì hiện tiếp, thanh xanh vẫn đứng yên trên đầu | 130 khách | Kéo xuống cuối | Đủ mọi người, thanh xanh ở mép trên |

## CR-056: màn báo cắt tự chọn lại vải, định mức để trống cho người cắt điền

File `test/ui/z-dinhmuc.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DM-01 | Yêu cầu 46 | Cao | Người cắt mở phiếu: vải có sẵn, định mức để trống; chưa điền thì không xác nhận được | Phiếu ghi V1, dự tính 1,2 m | Mở phiếu, bấm Tiếp tục khi chưa điền; điền 1,25 rồi xác nhận | Ô định mức trống, có ghi số trước 1,2; báo chưa điền; phiếu lưu định mức 1,25 |
| DM-02 | Yêu cầu 46 | Cao | Thủ kho cắt lần tiếp theo: tự có vải lần gần nhất; đổi vải thì nhớ vải mới; định mức luôn phải điền | AO-01 đã nhớ vải V1, định mức cũ 1,4 | Tạo phiếu cắt, thêm AO-01; đổi màu Đen sang V2; lưu; mở phiếu khác | V1 tự có; lần sau Đen là V2, Trắng là V1; khi báo cắt định mức trống |
| DM-03 | Yêu cầu 46 | Cao | Phiếu người cắt tự lập (chưa ghi vải): mở ra vẫn tự có vải đã nhớ | Phiếu không ghi vải; AO-01 nhớ V1 | Người cắt mở phiếu | Hai màu đều có V1, định mức trống |
| DM-04 | Yêu cầu 46 | Cao | Hai màu hai vải: điền một ô vẫn chưa đủ; server cũng chặn phiếu thiếu định mức | Đen dùng V1, Trắng dùng V2 | Chỉ điền định mức V1, bấm Tiếp tục; gửi thẳng phiếu thiếu lên server | Báo thiếu, không mở hộp xác nhận; server trả 422 |
| DM-05 | Yêu cầu 46 | TB | Shop sửa phiếu lúc người cắt đang điền: định mức đã gõ còn nguyên | Người cắt đã gõ 1,25 | Shop đổi ghi chú phiếu | Ô định mức vẫn 1,25 |

## Phiếu đi chi nhánh chuyển thẳng, không chờ duyệt lần đầu (CR-123)

File `test/ui/z-dithang.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DTH-01 | CR-123 | Cao | Bật công tắc ở Cài đặt rồi lưu phiếu trở hàng cho chi nhánh: chi nhánh thấy ngay, kho tổng đã trừ | Kho 20 cái; hai công tắc đang tắt | Lưu phiếu 4 cái cho Quận 1; vào Cài đặt chọn Có ở Trở hàng, Lưu; lưu phiếu 10 cái | Phiếu đầu nằm chờ; phiếu sau tới Quận 1, kho còn 10, máy chi nhánh có đơn cần duyệt |
| DTH-02 | CR-123 | Cao | Chia phiếu trở hàng cho khách và hai chi nhánh: phần chi nhánh đi thẳng, phần khách vẫn chờ bán | Công tắc Trở hàng bật, kho 20 | Lưu phiếu 12 cái không chọn nơi nhận; chia Lan 3, Quận 1 4, Quận 2 5 | Hai phiếu chuyển 4 và 5, kho 11, phiếu của Lan chờ bán |
| DTH-03 | CR-123 | Cao | Kho tổng không đủ: phiếu vẫn lưu, nằm chờ như cũ và báo rõ | Công tắc bật, kho 20 | Lưu phiếu trở hàng 30 cái cho Quận 1 | Báo chưa chuyển thẳng được, kho không đổi, phiếu chờ chia |
| DTH-04 | CR-123, CR-012 | Cao | Shop có tài khoản giao hàng: đi chi nhánh không bắt buộc chọn người giao; chọn thì đi theo đơn giao | Một tài khoản giao hàng, công tắc bật | Lưu phiếu 5 cái không chọn ai; lưu phiếu 6 cái chọn Tuấn | Phiếu đầu tới chi nhánh ngay; phiếu sau là đơn giao, chưa trừ kho |
| DTH-05 | CR-123, CR-027 | Cao | Nhân viên giao lập phiếu sắp hàng cho chi nhánh: bật thì tới chi nhánh ngay | Công tắc Phiếu sắp hàng bật | Trang việc: phiếu mới, chọn Quận 1, 2 cái, Lưu | Trang việc báo đã chuyển thẳng, phiếu ghi Đã chuyển hàng; kho 18 |

## CR-018: đối chiếu thừa, thiếu lúc hoàn thiện nhập kho; chọn nơi chịu; danh sách ở phần công nợ

File `test/ui/z-doichieu.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DC-01 | CR-018 nghiệm thu 1, 5, 9 | Cao | Ví dụ của CR: thiếu 5, nhà may mất 3, giặt hỏng 2 | Cắt 100, in, may, giặt đủ 100; giá thành 60.000 + 5.000 + 15.000 + 4.000 | Hoàn thiện nhập kho 95, thiếu 5; bảng tự mở; chọn may 3 giặt 1 rồi Lưu; sửa giặt 2 rồi Lưu | Lần đầu báo còn 1 cái; sau đó nhà may trừ 240.000, giặt 168.000, kho +95, chờ thanh lý +2; không tràn ngang ở điện thoại 360 |
| DC-02 | CR-018 nghiệm thu 2 | Cao | Đã trừ đền ở công đoạn may, hoàn thiện nhập đủ: không hỏi, không trừ lần nữa | Nhà may trả 95, báo thiếu 5 và đã bị trừ đền | Hoàn thiện nhập kho đủ 95 | Không mở bảng, vẫn một khoản đền |
| DC-03 | CR-018 nghiệm thu 3, 7 | Cao | Thừa 3, bù cho nhà may còn giữ 10; xóa phiếu nhập kho thì mọi số về như trước | Nhà may trả 90/100, 10 cái chưa rõ | Hoàn thiện đếm 93, bù thừa 3 cho nhà may; sau đó xóa phiếu nhập kho | Nhà may còn giữ 7 và thêm công 45.000, hoàn thiện 0, kho 93; xóa xong giữ lại 10 và 90, công nợ như trước |
| DC-04 | CR-018 nghiệm thu 4 | Cao | Nhà may đã đền 5, tìm thấy 2: hoàn đúng tiền của 2 cái | Nhà may trả 95, thiếu 5 đã trừ đền 65.000 một cái | Hoàn thiện đếm được 97, bù 2 cho nhà may, không tính công | Hoàn 130.000; nhà may và hoàn thiện giữ 0 |
| DC-05 | CR-018 nghiệm thu 6, 8; G1 | Cao | Để sau thì vào Chưa xác định, xử lý sau ra cùng kết quả; người không có quyền trả công bị server chặn | Thiếu 5 lúc nhập kho | Bấm Để sau; Thủ kho không có quyền trả công gọi thẳng server; Chủ mở từ danh sách, chọn nhà may 5, Lưu; sửa sang shop chịu | Kho đã +95, có một khoản Chưa xác định; server trả 403; sau đó nhà may trừ 400.000; sửa thì hỏi mật mã |
| DC-06a | CR-082 | Cao | Hàng sửa: gửi về nhà may, sửa xong vào thẳng kho, công hoàn thiện theo giá lô | Thiếu 5 lúc nhập kho, công hoàn thiện 2.000 | Ở bảng đối chiếu điền Sửa 3 cho Xưởng May, Hỏng 2 cho giặt; mở Xưởng May, bấm dòng hàng sửa, nhập kho 2 cái; xóa phiếu nhập đó | Nhà may giữ 3, công nợ không đổi; sửa xong kho +2, hoàn thiện thêm 4.000, nhà may không thêm công; xóa phiếu thì về như trước |
| DC-06b | CR-082 | Cao | Hàng sửa: gửi về nhà may, sửa xong vào thẳng kho, công hoàn thiện theo giá lô (giao diện mới) | Thiếu 5 lúc nhập kho, công hoàn thiện 2.000 | Ở bảng đối chiếu điền Sửa 3 cho Xưởng May, Hỏng 2 cho giặt; mở Xưởng May, bấm dòng hàng sửa, nhập kho 2 cái; xóa phiếu nhập đó | Nhà may giữ 3, công nợ không đổi; sửa xong kho +2, hoàn thiện thêm 4.000, nhà may không thêm công; xóa phiếu thì về như trước |
| DC-07 | CR-082 | Cao | Hàng sửa bị hỏng: không trừ tiền thì công nợ giữ nguyên; trừ tiền thì vào công nợ; bỏ được | Xưởng May đang giữ 3 cái hàng sửa | Hỏng không trừ tiền 1; Hỏng trừ tiền 2 với 160.000; bỏ lần sau | Lần đầu nợ giữ nguyên, còn 2; lần sau trừ 160.000, còn 0; bỏ thì như trước |
| DC-08 | CR-082 | Cao | Phiếu trả hàng thường không lấy hàng sửa; đã báo hỏng thì không xóa được phiếu gốc | Xưởng May giữ 3 hàng sửa, không còn hàng khác | Mở phiếu nhà may trả hàng; ghi hỏng 1; xóa phiếu nhập kho gốc | Phiếu trả không có mã nào; xóa bị chặn, kho không đổi |
| DC-09 | CR-082 | Cao | Giá vốn, vốn thực tế khi gửi sửa, sửa xong | Thiếu 5, gửi sửa 5 | So giá vốn từng cái và giá trị hàng dở dang qua từng bước | Gửi sửa không ghi lỗ; 5 cái sửa xong có giá vốn bằng 95 cái đã nhập |

## Đơn giao từ phiếu sắp hàng: người giao chốt số thực tế, cửa hàng xác nhận cuối (CR-012)

File `test/ui/z-dongiao.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DG-01 | CR-012 nghiệm thu 1, 2, 3 | Cao | Phiếu trở hàng 10 cái cho khách hiện ngay ở máy người giao; giao 8 thì kho trừ 8; chủ shop xác nhận mới thành đơn bán | AO-01 Đen S còn 10, có một tài khoản giao hàng | Lưu phiếu trở hàng 10 cái cho khách; người giao mở đơn, sửa 8, Hoàn thành; chủ shop bấm thanh báo, giá 180.000, khách trả 0, Xác nhận | Sau khi lưu: kho 10. Sau khi giao: kho 2, đang giao khách 8, chưa có đơn bán, vốn không đổi. Sau xác nhận: một đơn bán 8 cái, nợ 1.440.000 |
| DG-02 | CR-012 nghiệm thu 4, 7 | Cao | Người giao hủy đơn phải có lý do; chủ shop đồng ý thì kho không đổi, không có đơn bán | Đơn giao 10 cái | Người giao bấm Hủy đơn, gửi khi chưa chọn lý do; chọn Hết hàng rồi gửi; chủ shop Đồng ý hủy | Chưa có lý do thì không gửi. Đồng ý xong kho vẫn 10, phiếu sắp hàng mất, còn trong nhật ký |
| DG-03 | CR-012 nghiệm thu 5 | Cao | Chủ shop trả lại đơn đã giao: kho cộng lại, đơn về máy người giao kèm lý do | Người giao đã hoàn thành 8 trên 10 | Chủ shop bấm Trả lại, ghi lý do | Kho về 10; máy người giao hiện lại đơn chờ giao và lý do |
| DG-04 | CR-012 C, CR-005 | Cao | Chủ shop hủy đơn đang chờ xác nhận cần mật mã và lý do; hàng về kho | Người giao đã hoàn thành 8 | Bấm Hủy đơn, nhập mật mã và lý do | Kho về 10, đơn giao Đã hủy, không có đơn bán |
| DG-05 | CR-012 nghiệm thu 6 | Cao | Phiếu đi chi nhánh: người giao hoàn thành thì thành phiếu chuyển hàng chờ chi nhánh duyệt, chủ shop không phải xác nhận thêm | Phiếu sắp hàng 10 cái sang Q1 | Người giao hoàn thành 8 | Kho 2, một phiếu chuyển 8 cái chờ chi nhánh duyệt, không có thanh đơn giao; Cần kiểm tra không báo lệch |
| DG-06 | CR-012 A5 | Cao | Bán vào hàng đang giữ cho đơn giao thì cảnh báo; phiếu đang chờ xác nhận không bán, sửa, xóa được ở chỗ khác | Đen S còn 10, đang giữ 10 cho đơn giao | Hỏi bán 3 cái Đen S; rồi người giao hoàn thành, mở phiếu sắp hàng | Có câu hỏi hàng đang giữ. Phiếu sắp hàng chỉ còn nút Mở đơn giao |
| DG-07 | CR-012 A3, nghiệm thu 8, E | Cao | Giao, đổi người ở phiếu sắp hàng cũ; người giao khác và người không có quyền bị server từ chối | Hai người giao, một nhân viên không có quyền xác nhận | Mở phiếu sắp hàng, chọn Tuấn rồi đổi Hải; Tuấn gửi lệnh hoàn thành; Hải tự gửi xác nhận cuối; nhân viên gửi xác nhận | Đơn theo người mới; mọi lệnh sai người đều 403 |
| DG-08 | CR-012 nghiệm thu 9 | Cao | Hai máy cùng xác nhận một đơn: chỉ có một đơn bán | Đơn chờ xác nhận mở ở hai máy | Cùng gửi xác nhận | Một lần được, một lần báo đơn vừa xử lý; một đơn bán |
| DG-09 | CR-012 C4 | Cao | Đơn của khách lẻ: khách trả điền sẵn đủ tiền, trả thiếu thì không xác nhận được; không đồng ý hủy thì giao người khác | Đơn khách lẻ 10 cái, người giao xin hủy | Không đồng ý, giao Hải; Hải giao 8; chủ shop sửa khách trả thiếu rồi Trả đủ, chuyển khoản, xác nhận | Đơn sang Hải; thiếu tiền thì báo; xong có đơn bán và phiếu thu chuyển khoản đủ tiền |
| DG-10 | CR-012 nghiệm thu 11 | Vừa | Điện thoại 360: trang việc và màn xác nhận không tràn ngang, ô nhập đủ to | Màn rộng 360 | Người giao mở đơn; chủ shop mở đơn chờ xác nhận | Không tràn ngang, ô cao từ 40px |

## Màn Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng (CR-110)

File `test/ui/z-donhang.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| DHN-01a | CR-110 | Cao | Đơn hàng tách ba nơi, loại đơn theo từng nơi | Đơn cửa hàng chính, 2 chi nhánh, phiếu xưởng | Bấm từng nơi, từng loại | Mỗi nơi chỉ có đơn của nơi đó; không mất phiếu nào |
| DHN-02a | CR-110 | Cao | Bấm dòng mở đúng phiếu, tìm và bảng in theo nơi đang xem, không tràn ngang | Như DHN-01 | Mở từng loại dòng; tìm; lấy bảng in; đo 375, 768, 1440px | Mở đúng phiếu, bảng in đúng nơi |
| DHN-01b | CR-110 | Cao | Đơn hàng tách ba nơi, loại đơn theo từng nơi | Đơn cửa hàng chính, 2 chi nhánh, phiếu xưởng | Bấm từng nơi, từng loại | Mỗi nơi chỉ có đơn của nơi đó; không mất phiếu nào |
| DHN-02b | CR-110 | Cao | Bấm dòng mở đúng phiếu, tìm và bảng in theo nơi đang xem, không tràn ngang | Như DHN-01 | Mở từng loại dòng; tìm; lấy bảng in; đo 375, 768, 1440px | Mở đúng phiếu, bảng in đúng nơi |
| DHN-03 | CR-110 | Cao | Không có chi nhánh, ẩn sản xuất thì màn Đơn hàng như cũ | Chưa có chi nhánh, tắt sản xuất | Mở Đơn hàng | Không có hàng nút nơi, phiếu nhập kho từ sản xuất vẫn hiện |

## CR-063 (giá vốn khi sửa phiếu cũ, tiền đền), CR-064 (bắt buộc có giá)

File `test/ui/z-dot1.mjs`, 11 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GV-01 | CR-063 | Cao | Sửa giá phiếu nhập sau khi đã bán bớt: giá vốn mã, vốn kho, giá vốn hàng bán theo giá mới | Kho trống | Nhập 10 × 120.000; bán 4 × 200.000; sửa giá nhập còn 100.000 | Giá vốn 100.000; vốn kho 600.000; giá vốn đã bán 400.000; dòng phiếu ghi giá vốn 100.000 |
| GV-02 | CR-063 | Cao | Cần kiểm tra: phiếu nhập cũ giữ giá vốn cũ, bấm mới sửa | Phiếu nhập đã sửa giá trước đây: giá nhập 100.000, giá vốn còn 120.000 | Cài đặt › Cần kiểm tra → Sửa theo giá nhập | Hiện số đang tính và số đúng; bấm xong dòng phiếu và giá vốn mã là 100.000, hết trong danh sách |
| GV-03 | CR-063 | Cao | Trả hàng NCC giá khác giá vốn: phần chênh vào lãi, lỗ ở Báo cáo, Tổng quan, Kết sổ, từng nơi | Nhập 10 × 90.000 | Trả NCC 2 × 110.000; sửa giá trả còn 80.000; hủy phiếu | Lãi +40.000; −20.000; 0. Vốn thực tế đổi đúng bằng lãi |
| GV-04 | CR-063 | Cao | Trả vải, NVL cho NCC giá khác giá vốn: phần chênh vào lãi, lỗ | Cúc giá vốn 1.000, còn 90 sau khi trả 10 cái được 13.000 | Xem lãi | Lãi +3.000 |
| CG-01 | CR-064 | Cao | Xưởng trả hàng: xóa giá thì không xác nhận được; tích Không tính công thì được | Xưởng May cầm 30 áo | Trả 30, để trống tiền công, Xác nhận; tích Không tính công, Xác nhận | Lần đầu báo chưa điền tiền công, không có phiếu; lần sau có phiếu ghi Không tính công, công nợ 0 |
| CG-02 | CR-064 | Cao | Phiếu cũ thiếu tiền công, thiếu giá giao, mua NVL thiếu giá nằm ở Phiếu còn thiếu thông tin; điền xong thì hết | Ba phiếu cũ thiếu giá | Mở danh sách; mở phiếu giao, điền 15.000 | Đủ 3 phiếu, đúng câu báo; phiếu giao có giá thì rời danh sách |
| PC-01 | CR-065 | Cao | Báo cắt: phiếu chờ cắt hiện ở đầu, bấm là có sẵn mã, màu, size | Một phiếu chờ cắt có size | Sản xuất → Cắt hàng → Báo cắt → bấm phiếu | Danh sách có phiếu; bấm vào đủ số theo màu, size |
| PC-02 | CR-065 | Cao | Gõ trúng mã đang có phiếu chờ cắt thì tự điền đủ; đã gõ số thì không đè | Một phiếu chờ cắt có size | Thêm mã AO-01; làm lại nhưng gõ Đen 7 khi chưa gắn phiếu; bấm Không phải phiếu này | Tự điền đủ; bỏ phiếu thì ô trống lại |
| PC-03 | CR-065 | Vừa | Tải lại trang giữa chừng: bản nháp giữ số theo size và phiếu đang cắt | Đang báo cắt theo phiếu | Sửa size M của Đen còn 25, tải lại trang, bấm Tiếp tục | Số theo size và phiếu cắt còn nguyên |
| PC-04 | CR-065 | Vừa | Phiếu cắt in và xem ghi rõ số từng size | Phiếu chờ cắt có size | Mở phiếu | Có S 20 · M 30 |
| PC-05 | CR-065 | Cao | Trang người cắt: thẻ việc ghi số từng size; màn cắt không có ô chọn công đoạn, ô gõ mã thu thành nút | Phiếu cắt có size giao cho cat1, giao diện mới | Xem thẻ việc; mở phiếu; bấm Thêm mã khác | Thẻ có S 40 · M 60; màn cắt có sẵn size; bấm nút mới hiện ô gõ mã |

## Nút Xuất Excel ở mọi mục có Xuất PDF và ở các danh sách khác (CR-074)

File `test/ui/z-excel.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| EXC-01a1 | CR-074 | Cao | Mỗi màn có nút Xuất Excel, bấm ra file .xlsx có số liệu (giao diện mới, phần 1/2) | Shop đủ dữ liệu | Mở từng màn, bấm Xuất Excel | Lưu một file .xlsx, không ra PDF |
| EXC-01a2 | CR-074 | Cao | Mỗi màn có nút Xuất Excel, bấm ra file .xlsx có số liệu (giao diện mới, phần 2/2) | Shop đủ dữ liệu | Mở từng màn, bấm Xuất Excel | Lưu một file .xlsx, không ra PDF |
| EXC-01b1 | CR-074 | Cao | Mỗi màn có nút Xuất Excel, bấm ra file .xlsx có số liệu (giao diện cũ, phần 1/2) | Shop đủ dữ liệu | Mở từng màn, bấm Xuất Excel | Lưu một file .xlsx, không ra PDF |
| EXC-01b2 | CR-074 | Cao | Mỗi màn có nút Xuất Excel, bấm ra file .xlsx có số liệu (giao diện cũ, phần 2/2) | Shop đủ dữ liệu | Mở từng màn, bấm Xuất Excel | Lưu một file .xlsx, không ra PDF |
| EXC-02 | CR-074 | Cao | Số trong file đúng: tồn từng ô, tiền vốn, công nợ khách; số điện thoại giữ số 0; theo đúng mã đang tìm | Kho nhiều mã | Xuất Kho, xuất Khách; tìm AO-01 rồi xuất lại | Khớp số của app |
| EXC-03 | CR-074 | Cao | Không có quyền Xuất file thì không có nút; không có quyền Xem giá vốn thì file không có cột giá vốn | Hai nhân viên | Mở Kho, Đơn hàng | Đúng quyền |
| EXC-04 | CR-074 | Cao | Nhân viên không có quyền Xuất file không thấy nút Excel nào | Nhân viên bán hàng | Mở Kho, Đơn, Khách, công nợ | Không có nút |
| EXC-05 | CR-074 | Cao | Bấm Xuất Excel xong thì Xuất PDF vẫn ra PDF; phiếu bán xuất Excel đủ dòng hàng | Một phiếu bán | Mở phiếu, Xuất Excel, rồi Xuất PDF | Mỗi nút ra đúng loại file |

## Giao diện mới (CR-062): KAMY_GD=moi. Nền, menu, Trang chủ, Kho; hình chuẩn ở design/mockups.

File `test/ui/z-gdmoi.mjs`, 67 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GDM-01 | CR-062 | Cao | Giao diện mới: mọi màn không tràn ngang, chữ trong ô nhập từ 16px | Shop có tên dài, số tiền hàng tỷ | Mở 9 màn, 6 loại phiếu, 5 bảng trượt ở 7 bề rộng | Không cuộn ngang, ô nhập từ 16px |
| GDM-02 | CR-062 | Thường | Hàm đo bắt được nút nhỏ, chữ nhạt, tràn ngang, emoji | Trang có một nút hỏng cố ý | Đo | Đủ các lỗi |
| GDM-10 | CR-062 | Cao | Máy tính: menu trái đủ mục, bấm mục nào mở đúng màn đó và mục đó được đánh dấu | Chủ shop, 1440px | Mở hết nhóm, bấm lần lượt | Đúng thứ tự, đúng màn |
| GDM-11 | CR-067 | Cao | Điện thoại: thanh dưới tám mục đúng thứ tự, bấm mục nào mở đúng màn đó | Chủ shop, 375px | Bấm lần lượt tám mục | Đúng màn, mục đang mở được đánh dấu; không còn Lập phiếu, Thêm |
| GDM-12 | CR-067 | Cao | Nhân viên ít quyền chỉ thấy mục được dùng, thanh dưới không có ô trống | Nhân viên chỉ bán hàng, sắp hàng, bàn giao | Đăng nhập ở điện thoại rồi máy tính | Không có mục ngoài quyền |
| GDM-13 | CR-062 | Cao | Đổi tên, ẩn mục trong Cài đặt thì menu mới theo đúng | Tên Bán / Xuất đổi thành Xuất bán, ẩn Đơn hàng, Trả hàng NCC | Mở app | Menu theo Cài đặt |
| GDM-14 | CR-062 | Cao | Đang gõ dở phiếu mà bấm menu: hỏi đúng một lần, ở lại thì không mất gì | Phiếu bán đã gõ số lượng | Bấm Đơn hàng, chọn ở lại; bấm Trang chủ, chọn đi | Một hộp hỏi mỗi lần |
| GDM-15 | CR-062 | Cao | Cỡ chữ Rất to: menu cao đúng một màn, thanh dưới không che nút cuối | Cỡ chữ Rất to | Xem ở 1440×900 và 375×812 | Không tràn, không che |
| GDM-16 | CR-062 | Cao | Tài khoản chi nhánh không có khung mới, màn chi nhánh vẫn dùng được | Nhân viên chi nhánh | Đăng nhập | Như bản cũ |
| GDM-17 | CR-062 | Thường | Tin bàn giao mới: số đếm hiện ở menu trái và ở thanh dưới | Người khác vừa gửi 2 tin | Mở menu | Số 2 ở mục Bàn giao |
| GDM-20 | CR-062 | Cao | Mở app là Trang chủ, bấm Kho ra danh sách hàng | Mới mở app | Bấm Kho, bấm Trang chủ | Mỗi chế độ chỉ hiện phần của mình |
| GDM-21 | CR-062 | Cao | Quay lại về đúng nơi đã đứng: Kho hoặc Trang chủ | Đứng ở Kho đã cuộn xuống, rồi ở Trang chủ | Mở phiếu bán, bấm Quay lại | Về đúng chế độ, đúng chỗ cuộn |
| GDM-22 | CR-067 | Cao | Ô gõ mã, gõ lệnh nằm ở Kho; máy đưa chữ vào ô đó khi đang ở Trang chủ thì sang Kho | Đang ở Trang chủ | Tìm AT-2601 và một câu lệnh, về Trang chủ | Trang chủ không có ô gõ; chữ tìm được xóa khi về |
| GDM-24 | CR-062 | Cao | Lệnh AI lọc tồn, xem chi tiết tồn: sang Kho | Đang ở Trang chủ | Chạy hai lệnh như AI trả về | Thấy đúng danh sách, đúng bảng |
| GDM-25a | CR-062 | Cao | Chỉ đường từng bước mở được mọi màn khi đang ở Trang chủ, nửa 1 | Shop đủ dữ liệu | Chạy lần lượt mọi bài chỉ đường | Không bài nào báo chưa mở được màn |
| GDM-25b | CR-062 | Cao | Chỉ đường từng bước mở được mọi màn khi đang ở Trang chủ, nửa 2 | Shop đủ dữ liệu | Chạy lần lượt mọi bài chỉ đường | Không bài nào báo chưa mở được màn |
| GDM-25c | CR-062 | Cao | Chỉ đường từng bước mở được mọi màn khi đang ở Kho, nửa 1 | Shop đủ dữ liệu | Chạy lần lượt mọi bài chỉ đường | Không bài nào báo chưa mở được màn |
| GDM-25d | CR-062 | Cao | Chỉ đường từng bước mở được mọi màn khi đang ở Kho, nửa 2 | Shop đủ dữ liệu | Chạy lần lượt mọi bài chỉ đường | Không bài nào báo chưa mở được màn |
| GDM-30a | CR-067 | Cao | Trang chủ là danh sách dọc: đúng thứ tự, dòng phụ, thời gian, số đỏ (1023px; từ 1024px là lưới, xem GPC-01) | 2 phiếu chờ cắt, 7 lô 410 cái ở các công đoạn | Mở app | Như ảnh khách gửi |
| GDM-30b | CR-067 | Cao | Trang chủ là danh sách dọc: đúng thứ tự, dòng phụ, thời gian, số đỏ (375px; từ 1024px là lưới, xem GPC-01) | 2 phiếu chờ cắt, 7 lô 410 cái ở các công đoạn | Mở app | Như ảnh khách gửi |
| GDM-30c | CR-067 | Cao | Trang chủ: bấm từng dòng mở đúng màn | Chủ shop | Bấm lần lượt 15 dòng | Đúng màn |
| GDM-30d | CR-067 | Cao | Mục ẩn, đổi tên, tắt trong Cài đặt: Trang chủ theo đúng | Đổi tên Bán / Xuất, ẩn Trả hàng NCC, tắt In thêu, thêm công đoạn Đính đá | Mở app | Theo Cài đặt |
| GDM-31 | CR-067 | Cao | Bốn số tiền chuyển sang đầu màn Báo cáo, bằng đúng số của app, bấm vào mở đúng chỗ | Có bán hôm nay, 3 ngày trước, bán thanh lý, một chi nhánh | Mở Báo cáo, đọc số, bấm từng số | Khớp từng đồng |
| GDM-32 | CR-067 | Cao | Trang chủ không có số tiền nào; thủ kho chỉ thấy dòng được dùng | Nhân viên chỉ xem kho, nhập hàng | Đăng nhập | Không có số tiền, không có dòng ngoài quyền |
| GDM-33 | CR-067 | Cao | Việc cần xử lý không có dòng riêng thì hiện thanh phía trên; phiếu sắp hàng báo bằng số đỏ | Hai phiếu thiếu giá, hai phiếu sắp hàng chờ | Xem, bấm; duyệt hết | Đúng |
| GDM-34 | CR-067 | Cao | Máy khác chuyển hàng thì số đỏ tự đổi; chuyển hết mới hết số đỏ | Trang chủ đang mở, 1 lô 60 cái ở In thêu | Máy khác chuyển 20 cái rồi 40 cái sang may | Còn 40 cái vẫn báo 1; hết thì không báo |
| GDM-35 | CR-067 | Cao | Trang chủ và thanh dưới ở 9 bề rộng, chữ Vừa và Rất to: không tràn, không đè, đủ vùng chạm, tương phản, không emoji | Đủ dữ liệu | Đo từ 320 đến 1920 | Không lỗi; riêng thanh dưới: chữ nhỏ hơn 13px, ở 320px mỗi mục rộng 40px, vì có tám mục |
| GDM-36 | CR-062 | Thường | Đổi sang tiếng Anh: Trang chủ không lỗi, bấm vẫn đúng | Ngôn ngữ English | Mở app, bấm dòng bán hàng | Mở phiếu bán |
| GDM-23 | CR-067 | Cao | Kho có đủ các mục không nằm ở Trang chủ, bấm mở đúng chỗ | Chủ shop, điện thoại | Vào Kho, bấm lần lượt Mục khác | Tám mục mở đúng |
| GDM-40 | CR-062 | Cao | Kho: Hàng đang có chỉ còn bốn số, đúng số app tính | Chủ shop | Mở Kho, bấm từng số | Bốn số; bấm vốn mở bảng vốn trong kho |
| GDM-41 | CR-062 | Cao | Kho: bộ lọc hết hàng, sắp hết, dưới 50, dưới 100 ra đúng danh sách; điện thoại là ô chọn | 4 mã | Bấm từng bộ lọc ở máy tính, chọn ở điện thoại | Số và danh sách khớp app |
| GDM-42a | CR-066 | Cao | Thẻ mã trong Kho chỉ còn Sửa, Bán / Xuất, Nhập hàng | Chủ shop, có xưởng ở mọi công đoạn | Xem nút trên từng thẻ, bấm từng nút | Đúng các nút đó, mở đúng màn, có sẵn mã |
| GDM-42b | CR-066 | Cao | Thẻ mã trong Kho chỉ còn Sửa, Bán / Xuất, Nhập hàng (đã ẩn Nhập hàng trong Cài đặt) | Chủ shop, có xưởng ở mọi công đoạn | Xem nút trên từng thẻ, bấm từng nút | Đúng các nút đó, mở đúng màn, có sẵn mã |
| GDM-43 | CR-062 | Cao | Ô rời khỏi Kho vẫn mở được từ chỗ mới | Chủ shop | Mở Khu vực sản xuất, bấm các nút theo dõi, tạo công đoạn | Mở đúng bảng |
| GDM-44 | CR-066 | Cao | 80 mã: thẻ nạp thêm khi cuộn cũng chỉ có ba nút | 80 mã | Cuộn hết | 80 thẻ, mỗi thẻ ba nút |
| GDM-45 | CR-062 | Cao | Kho ở 7 bề rộng: không tràn, đủ vùng chạm, tương phản, không emoji | Tên dài, 12 size, tồn âm | Đo từ 320 đến 1920 | Không lỗi |
| GDM-50 | CR-062 | Cao | Cùng dữ liệu, giao diện cũ và mới ra cùng tồn, giá vốn, công nợ, tồn quỹ, báo cáo | Hai server cùng dữ liệu bịa, một bật một tắt KAMY_GD | Tính ở cả hai | Bằng nhau |
| GDM-51 | CR-062, CR-005, CR-058 | Cao | Thay SU-01, MN-08, MN-09: ô Lịch sử chỉnh sửa theo quyền; mục Nguyên vật liệu / chi phí từng bị ẩn vẫn hiện, tên mới, bấm mở đúng màn | Cài đặt đang lưu ẩn Nguyên vật liệu / chi phí, Trả hàng NCC và tên cũ của mục | Admin và nhân viên mở Kho, Mục khác; Admin bật, tắt quyền xem lịch sử; bấm hai ô | Ô hiện, mất theo quyền không cần tải lại; Trả hàng NCC vẫn ẩn; tiêu đề màn là tên mới |
| GDM-52 | CR-062 | Cao | Chi nhánh: các nút việc đọc được, có khung; vẫn có Hướng dẫn, Nghe nhạc | Tài khoản chi nhánh trên điện thoại | Mở app | Mỗi việc là một dòng, biểu tượng và chữ đủ tương phản, đủ hai nút tiện ích |
| GDM-53 | CR-062 | Cao | PDF danh sách kho từ máy tính: tên hàng, bảng size không bị ép, đủ số tổng | Màn Kho ở 1440px | Dựng khung PDF như exportPdf | Tên rộng trên 150px, bảng không bị cắt, không có vạch trống |
| GDM-54 | CR-062 | Cao | Máy tính hẹp, chữ To và Rất to: số tiền, tiêu đề, nút ở Trang chủ không đè nhau | Số tiền hàng tỷ | 1024, 1100, 1280 và 320, 360px × ba cỡ chữ | Không số nào tràn ô, không cuộn ngang |
| GDM-55 | CR-062 | Cao | Màn Nhân viên đang sửa dở: mở nhóm menu không hỏi và không mất phần đang sửa | Admin đang sửa quyền một người, chưa lưu | Bấm nhóm Sản xuất, vải, NVL | Không có hộp hỏi, phần đang sửa còn nguyên |
| GDM-60a | CR-062 | Cao | Mọi màn và bảng trượt ở 375px: không emoji, số không đè nhau, không cuộn ngang | Số tiền hàng tỷ, tên dài | Bán, Nhập, Khách trả, Trả NCC, Sắp hàng, Sản xuất, Chi phí, Khách, Tạo mã, Đơn, Thu chi, Báo cáo, Bàn giao, Nhân viên, Chi tiết mã, Sửa mã, Khách Một, Đơn b2, Cài đặt, Tồn quỹ, Chi nhánh, Kết sổ, Vốn ban đầu, Vốn thực tế, Hàng cắt, Thanh lý, Tồn đầu kỳ | Không lỗi nào |
| GDM-60b | CR-062 | Cao | Mọi màn và bảng trượt ở 1440px: không emoji, số không đè nhau, không cuộn ngang | Số tiền hàng tỷ, tên dài | Bán, Nhập, Khách trả, Trả NCC, Sắp hàng, Sản xuất, Chi phí, Khách, Tạo mã, Đơn, Thu chi, Báo cáo, Bàn giao, Nhân viên, Chi tiết mã, Sửa mã, Khách Một, Đơn b2, Cài đặt, Tồn quỹ, Chi nhánh, Kết sổ, Vốn ban đầu, Vốn thực tế, Hàng cắt, Thanh lý, Tồn đầu kỳ | Không lỗi nào |
| GDM-61 | CR-062 | Cao | Điện thoại: nhóm nút lọc là ô chọn, chọn thì lọc đúng như bấm nút | Màn Đơn hàng ở 375px | Chọn Nhập ở ô chọn; đổi về Tất cả; mở máy tính | Danh sách lọc theo; máy tính vẫn là nhóm nút |
| GDM-62 | CR-062 | Cao | Đơn hàng: máy tính xếp cột, điện thoại xếp dòng; chữ, số trong từng đơn như bản cũ | Đơn còn nợ, đơn không tiền, tên khách dài | Mở Đơn hàng ở 7 bề rộng | Từ 1280px có đầu cột và các cột thẳng hàng; hẹp hơn thì không; không tràn; bấm mở đúng đơn |
| GDM-63 | CR-062 | Cao | Lập phiếu: tên màn theo loại phiếu, đủ ô, đủ vùng chạm ở 7 bề rộng; nút ±1 và − + ghi đúng số | Phiếu bán có AO-01 | Đổi loại phiếu, đo; bấm +1 cả hàng, +, − | Không ô nào bị che, tràn; số đúng |
| GDM-64 | CR-062 | Cao | Kiểm tra phiếu, biên lai: đủ ô, nút Tiếp luôn thấy, không tràn ở 7 bề rộng | Phiếu bán hai dòng, một dòng vượt tồn | Mở bước kiểm tra, đo; mở đơn, đo | Ô số lượng đọc được, nút chính trong màn hình |
| GDM-65 | CR-062 | Cao | Điện thoại: Chỉ đường khoanh ô chọn khi nút nằm trong nhóm đã gom | Màn Chi phí ở 375px | Tìm nút Nguyên vật liệu theo cách của Chỉ đường | Trả ô chọn để khoanh, nút gốc để bấm; máy tính thì không can thiệp |
| GDM-66a | CR-062 | Cao | Màn khách, tiền, sản xuất, chi nhánh, cài đặt ở 375px: vùng chạm, cỡ chữ, bo góc, viền đúng quy tắc | Có hàng ở xưởng, khoản chi, chi nhánh | Khách, Thu chi, Báo cáo, Nhân viên, Tạo mã, Bàn giao, SX tổng quan, SX cắt, SX may giao, SX may trả, SX giặt, SX hoàn thiện, CP tổng quan, CP khoản chi, CP NVL, CP giá thành, Khách Một, NCC Một, Thu tiền, Tồn quỹ, Kết sổ, Vốn thực tế, Vốn ban đầu, Khách đang nợ, Shop đang nợ, Cài đặt, Các chi nhánh, Một chi nhánh, Chi tiết mã, Sửa mã, Tồn đầu kỳ, Sửa khách | Nút từ 44px, chữ từ 13px, bo góc tới 8px, không viền nét đứt, không vạch màu bên trái, không cuộn ngang |
| GDM-66b | CR-062 | Cao | Màn khách, tiền, sản xuất, chi nhánh, cài đặt ở 1440px: vùng chạm, cỡ chữ, bo góc, viền đúng quy tắc | Có hàng ở xưởng, khoản chi, chi nhánh | Khách, Thu chi, Báo cáo, Nhân viên, Tạo mã, Bàn giao, SX tổng quan, SX cắt, SX may giao, SX may trả, SX giặt, SX hoàn thiện, CP tổng quan, CP khoản chi, CP NVL, CP giá thành, Khách Một, NCC Một, Thu tiền, Tồn quỹ, Kết sổ, Vốn thực tế, Vốn ban đầu, Khách đang nợ, Shop đang nợ, Cài đặt, Các chi nhánh, Một chi nhánh, Chi tiết mã, Sửa mã, Tồn đầu kỳ, Sửa khách | Nút từ 44px, chữ từ 13px, bo góc tới 8px, không viền nét đứt, không vạch màu bên trái, không cuộn ngang |
| GDM-67 | CR-062 | Cao | Điện thoại: đầu màn còn nút chính và Việc khác; bấm thì hiện đủ nút gốc, Chỉ đường vẫn tìm được | Màn Khách ở 375px | Bấm Việc khác, bấm Đơn vị vận chuyển; mở máy tính | Mở đúng màn; máy tính hiện sẵn mọi nút, không có Việc khác |
| GDM-68 | CR-062 | Cao | Máy tính: màn chi nhánh vẫn có menu trái, bấm mục nào sang đúng màn đó | Chủ shop đang xem Cửa hàng Q1 | Bấm Báo cáo ở menu trái | Đóng màn chi nhánh, mở Báo cáo |
| GDM-69 | CR-062 | Cao | Đăng nhập, không tìm thấy trang, trang việc giao, việc cắt: đúng màu, đủ vùng chạm, không emoji, không tràn | Có đăng nhập, một phiếu cắt đã giao | Mở từng trang ở 320, 375, 768, 1440px | Không lỗi nào |
| GDM-70a | CR-062 | Cao | Bán vải: 20 màn ở 320, 375px đúng quy tắc | Dữ liệu mẫu Bán vải | Kho, Bán, Nhập, Khách trả, Trả NCC, Chốt sổ, Chi nhánh, Số dư kỳ trước, Kiểm kê, Thêm mẫu, Chi tiết mẫu, Khách, Phiếu, Thu chi, Báo cáo, Bàn giao, Tài khoản, Cài đặt, Tài khoản của tôi, Hướng dẫn | Vùng chạm, cỡ chữ, tương phản, bo góc đạt; không emoji, không tràn, không lỗi |
| GDM-70b | CR-062 | Cao | Bán vải: 20 màn ở 768, 1440px đúng quy tắc | Dữ liệu mẫu Bán vải | Kho, Bán, Nhập, Khách trả, Trả NCC, Chốt sổ, Chi nhánh, Số dư kỳ trước, Kiểm kê, Thêm mẫu, Chi tiết mẫu, Khách, Phiếu, Thu chi, Báo cáo, Bàn giao, Tài khoản, Cài đặt, Tài khoản của tôi, Hướng dẫn | Vùng chạm, cỡ chữ, tương phản, bo góc đạt; không emoji, không tràn, không lỗi |
| GDM-71 | CR-062 | Cao | Bán vải: menu trái, thanh dưới, tấm Lập phiếu và Thêm mở đúng màn như nút gốc | Admin mở Bán vải | Máy tính bấm từng mục; điện thoại mở Lập phiếu, Thêm | Đúng màn, đúng mục đang mở, đúng tên trên thanh đầu; Esc đóng tấm và trả focus |
| VMT-01 | CR-080 | TB | Bán vải ở máy tính: phiếu Bán, Nhập hai cột, nhóm nút vừa chữ; điện thoại vẫn một cột | Dữ liệu mẫu Bán vải | Mở Bán, Nhập, Bàn giao ở 1440, 375 px; chọn một mẫu vải | 1440: khung hàng, khung giá nằm bên phải, không tràn; 375: nằm dưới |
| GDM-72 | CR-062 | Cao | Bán vải giao diện mới: số liệu khớp từng số bản gốc | Dữ liệu mẫu Bán vải | Mở Bán vải, so bộ số chuẩn | Tồn, công nợ, quỹ, vốn, lãi lỗ, lương không đổi |
| GDM-73 | CR-062 | Cao | Bán vải: bảng đang nhập dở mà bấm menu trái thì hỏi trước; ở lại giữ nguyên chữ đã gõ | Màn 1440px, đang mở Thêm mẫu vải | Gõ mã, bấm Phiếu, chọn ở lại; bấm Bán vải, chọn Chuyển; mở bảng không gõ, bấm Phiếu | Hỏi khi có chữ, giữ nguyên hoặc chuyển đúng; không gõ thì đi luôn |
| GDM-74 | CR-062 | Cao | Bán vải trên điện thoại: hướng dẫn từng bước chỉ đúng nút đã gom; người giao còn nút nghe nhạc; in nhiệt không thêm lề | Màn 375px | Hỏi vị trí của Kiểm kê, nhóm khách; bật chế độ trang việc; bật chế độ in | Trả Việc khác và ô chọn; nút nhạc hiện; lề in bằng 0 |
| GDM-75 | CR-062 | Cao | Màn cắt của người cắt không thừa lề của menu | Người cắt mở phiếu | Đo lề ở 375 và 1440px | Lề bằng 0 |
| GDM-76 | CR-062 | Cao | Bán vải: đang soạn Khách trả lại thì mở Đơn đặt hàng NCC không mất gì, bấm Nhập vải thì hỏi trước rồi mới đổi loại | Khách trả lại đã chọn khách, gõ tiền trả | Mở Đơn đặt hàng NCC, đóng; bấm Nhập vải, chọn Không; bấm lại, chọn Bỏ; bấm Khách trả lại khi phiếu trống | Giữ khách và tiền tới khi đồng ý bỏ; phiếu trống thì đổi luôn |
| GDM-77 | CR-066 | Cao | Thanh xanh Trang chủ: đúng thứ tự, cuộn vẫn đứng yên, bấm mở đúng chỗ; màn khác giữ thanh tiêu đề | Chủ shop, điện thoại 390px | Xem thanh, cuộn xuống, bấm từng nút, sang Kho | Tìm kiếm, Cài đặt, Ứng dụng hay dùng, Hướng dẫn, Chỉ đường, Quét QR, + |
| GDM-79 | CR-066 | Cao | Thanh xanh ở mọi bề rộng, cỡ chữ Rất to: không tràn, đủ vùng chạm; máy tính có Tìm kiếm và + ở mọi màn | 320 đến 1440px, cỡ chữ Vừa và Rất to | Đo từng nút | Không tràn, không đè nhau, nút tối thiểu 44px |
| GDM-80 | CR-066 | Cao | Thanh xanh theo quyền: người không được tạo mã không có dấu +; nhân viên chi nhánh có Tìm kiếm, không có dấu + | Bán hàng không có quyền sửa mã; nhân viên chi nhánh | Đăng nhập, xem thanh trên | Không có +; chi nhánh có Tìm kiếm, không có dấu + |
| GDM-78 | CR-062 | Thường | Shop chọn màu riêng: chữ, viền, nền nhấn viết thẳng trong app đổi theo; không chọn thì vẫn xanh chàm | Màu mặc định rồi màu tím | Mở Báo cáo, đổi màu, tìm chỗ còn xanh chàm | Mặc định có xanh chàm; đổi màu thì không còn |

## Giao diện mới trên máy tính (CR-080): Trang chủ là lưới chức năng, bốn số tiền, ô gõ; dưới 1024px giữ danh sách.

File `test/ui/z-gdpc.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GPC-01 | CR-080 | Cao | Máy tính: Trang chủ là lưới chia nhóm, có ô gõ, bốn số tiền; thu nhỏ dưới 1024px thì về danh sách | Chủ shop | Mở app ở 1440px, thu còn 768px, mở rộng lại | Như mockup; điện thoại không đổi |
| GPC-02 | CR-080 | Cao | Máy tính: bấm từng ô ở Trang chủ mở đúng màn | Chủ shop | Bấm lần lượt mọi ô | Đúng màn |
| GPC-03 | CR-080 | Cao | Máy tính: bốn số tiền ở Trang chủ bằng đúng số ở Báo cáo; bấm mở đúng chỗ | Có bán hôm nay, một chi nhánh | Đọc, so với Báo cáo, bấm từng số | Khớp từng đồng |
| GPC-04 | CR-080 | Cao | Máy tính: nhân viên ít quyền không thấy số tiền, không thấy ô ngoài quyền, không có nhóm trống | Nhân viên chỉ nhập hàng, sắp hàng | Đăng nhập | Chỉ có ô được dùng |
| GPC-05 | CR-080 | Cao | Máy tính: mục ẩn, đổi tên, ẩn phần sản xuất trong Cài đặt thì lưới theo đúng | Đổi tên Bán / Xuất, ẩn Đơn hàng, Trả hàng NCC, phần sản xuất | Mở app | Theo Cài đặt |
| GPC-06 | CR-080 | Cao | Máy tính: gõ mã ở Trang chủ thì sang Kho đã lọc, chữ đang gõ và con trỏ còn nguyên | Đang ở Trang chủ | Gõ AT-2601 | Ra đúng mã, gõ tiếp được |
| GPC-07 | CR-080 | Cao | Máy tính: việc cần xử lý xếp một hàng ngang, bấm mở đúng | Hai phiếu thiếu giá, hai phiếu sắp hàng chờ | Xem, bấm phiếu sắp hàng | Hai thanh cùng hàng |
| GPC-08 | CR-080 | Cao | Máy tính 1024–1920px, ba cỡ chữ: Trang chủ, Sản xuất, Báo cáo, Khách, Kho không tràn, không đè, đủ vùng chạm | Tên dài, tiền hàng tỷ | Đo | Không lỗi |
| GPC-09 | CR-080 | Cao | Máy tính: Kho chỉ còn một nút Xuất Excel; Khách để nút cùng hàng tiêu đề; Báo cáo, Sản xuất gọn; các nút vẫn bấm được | Chủ shop, 1440px | Xem bốn màn | Như mockup |
| GPC-10 | CR-080 | Cao | Máy tính: công đoạn tắt thì mất ô, công đoạn tự tạo có ô riêng đúng thứ tự; máy khác chuyển hàng thì số đỏ tự đổi | Tắt In thêu, thêm Đính đá | Mở app; máy khác chuyển 20 cái từ nhà may sang giặt | Theo Cài đặt, số đỏ Giặt tăng |

## Hỏi tạo mã tiếp, nhớ giá bán theo khách, giá lẻ và giá buôn từng nơi (CR-008)

File `test/ui/z-giaban.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GB-01 | CR-008 A | Cao | Tạo mã mới xong hỏi tạo tiếp; chọn Có giữ giá, màu, size, để trống mã, tên, tồn; chọn Không về trang chủ | Kho trống | Tạo A01 (2 màu, 2 size, giá 200.000, tồn 10) → Có → tạo A02 → Không | Form mới còn màu, size, giá; mã, tên, ô tồn trống; A02 lưu đủ, A01 không đổi; chọn Không thì về trang chủ |
| GB-02 | CR-008 B1–B8 | Cao | Bán cho Lan 180.000 rồi 175.000 (sửa phiếu): lần sau tự điền giá gần nhất; khách khác giá lẻ | AO-01 giá lẻ 200.000; Khách Một đã mua 180.000, phiếu sau sửa thành 175.000 | Mở phiếu bán, chọn Khách Một; rồi Khách Hai | Khách Một tự điền 175.000, ghi “Giá bán cho khách này ngày …”; Khách Hai 200.000 |
| GB-03 | CR-008 B9, D1–D2 | Cao | Đổi giá lẻ sau lần bán: khách cũ vẫn giá cũ kèm dòng cam, bấm để dùng giá mới; khách buôn tự điền giá buôn | AO-01 giá lẻ 220.000 (đổi sau lần Khách Một mua 175.000), giá buôn 170.000; Khách Hai là khách buôn | Phiếu bán Khách Một → bấm giá mới; phiếu bán Khách Hai | Khách Một 175.000, dòng cam “Giá lẻ đã đổi thành 220.000”, bấm thì ô giá thành 220.000; Khách Hai 170.000 |
| GB-04 | CR-008 B4, D3–D5 | Cao | Chi nhánh nhớ riêng và có giá riêng: Q1 giá lẻ 230.000; Khách Một mua ở Q1 190.000; cửa hàng chính không theo | Q1 đặt giá lẻ AO-01 230.000; Khách Một mua ở Q1 190.000, ở cửa hàng chính 175.000; Khách Hai chưa mua | Phiếu bán ở Q1: Khách Một, Khách Hai; phiếu bán cửa hàng chính: Khách Hai | Q1: Khách Một 190.000, Khách Hai 230.000; cửa hàng chính Khách Hai 200.000 |
| GB-05 | CR-008 D3, D4, D8 | Cao | Thẻ mã hàng có mục Giá bán; Chủ shop đặt giá riêng cho Q1 rồi dùng lại giá xưởng | AO-01 giá lẻ 200.000; chưa có giá chi nhánh | Mở AO-01 → Giá bán → Q1 Đổi → giá lẻ 230.000 → Lưu; Đổi → Dùng lại giá xưởng | Bảng ghi Q1 230.000 (riêng), Q2 200.000 (theo xưởng); dùng lại giá xưởng thì Q1 về 200.000 |
| GB-06 | CR-008 D2 | Vừa | Thẻ khách có Loại khách; đổi Khách Hai thành khách buôn; đổi nhiều khách cùng lúc | Khách Một, Khách Hai là khách lẻ | Mở thẻ Khách Hai → Loại khách Đổi → Khách buôn → Lưu; Đổi → Đổi nhiều khách → chọn tất cả → Khách lẻ | Khách Hai thành khách buôn; sau đó cả hai về khách lẻ |

## CR-055: trong chi nhánh, sửa mã hàng chỉ còn sửa giá bán của chi nhánh

File `test/ui/z-giacn.mjs`, 18 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CR-01 | CR-009 A6 | Cao | Lãi gộp, giá vốn, tồn, nợ của chi nhánh trên máy nhân viên chi nhánh khớp máy Chủ shop | Q1 có đủ loại phiếu, hai lô giá khác nhau ở cửa hàng chính; nhân viên Q1 được xem lợi nhuận | Mở báo cáo Q1 trên hai máy; bán thêm một phiếu | Mọi số bằng nhau, trước và sau |
| CR-02 | CR-009 A2, A3 | Cao | Nhân viên chi nhánh bán hàng bình thường, máy không có giá vốn, thấy tồn cửa hàng chính | Nhân viên bán hàng gán vào Q1 | Mở chi nhánh, bán 2 cái cho Khách Q1 | Lưu được; phiếu trên server có giá vốn; máy không có giá vốn |
| CR-03 | CR-009 mục 25 | Cao | Admin tạo tài khoản Cửa hàng chi nhánh, phải chọn chi nhánh; đăng nhập vào thẳng trang chủ chi nhánh | Hai chi nhánh Q1, Q2 | Nhân viên → Tạo tài khoản → vai trò Cửa hàng chi nhánh, chọn Q1; đăng nhập bằng tài khoản đó | Trang chủ Q1 có nút bán, sắp hàng, menu 7 mục; mỗi mã có tồn chi nhánh và cửa hàng chính; không có vải, sản xuất |
| CR-04 | CR-009 B | Cao | Phiếu sắp hàng riêng của chi nhánh: lập, sửa, chuyển thành phiếu bán; cửa hàng chính không lẫn | Tài khoản Cửa hàng chi nhánh Q1 | Lập phiếu sắp 2 cái cho Khách Q1, sửa thành 1, chuyển thành phiếu bán | Tồn không đổi khi sắp; bán xong tồn trừ 1, phiếu sắp ghi Đã bán; danh sách phiếu sắp của cửa hàng chính trống |
| CR-05 | CR-009 B2 | Cao | Thanh toán, Bàn giao của chi nhánh tách riêng | Tài khoản Q1 và Admin cùng mở | Q1 thu nợ 100.000, gửi tin bàn giao; Admin chọn nơi làm việc Q1 | Khoản thu nằm ở Thanh toán của Q1; tin không vào Bàn giao cửa hàng chính; Admin thấy cả hai khi chọn Q1 |
| CR-06 | CR-009 B5 | Cao | Bán hàng gán vào chi nhánh: mục không có quyền thì ẩn; in tem phiếu chi nhánh có tên chi nhánh, số đã trả | Nhân viên Q1 không có quyền Xem báo cáo, Xem khách | Mở chi nhánh, mở một phiếu bán, In tem | Không có Khách, Thanh toán, Báo cáo; tem ghi Cửa hàng Q1 |
| CR-07 | CR-009 B1 | Vừa | Màn chi nhánh không tràn ngang ở 360 px và trên máy tính | Admin | Mở từng mục của chi nhánh ở 360 px và trên máy tính | Không tràn, nút cao từ 44 px |
| CR-08 | CR-009 C, E | Cao | Ghi chi phí cho chi nhánh: lãi ròng chi nhánh và báo cáo tổng cùng giảm đúng số đó, nơi khác không đổi | Q1, Q2 có bán hàng | Chọn Q1 → Chi phí → Ghi chi phí điện 500.000; xem báo cáo từng nơi | Q1 −500.000, tổng −500.000, Q2 và cửa hàng chính không đổi; máy Cửa hàng chi nhánh Q1 thấy khoản này, Q2 không thấy |
| CR-09 | CR-009 D, CR-077 | Cao | Bảng lương riêng từng chi nhánh; trả rồi không trả trùng | Lan làm ở Q1, lương 7.800.000, nghỉ 2 ngày tháng trước | Q1 → Lương, chấm công → tháng trước → Trả lương; mở lương cửa hàng chính | Một khoản 7.280.000 của Q1; thẻ báo Đã trả, không còn nút trả; cửa hàng chính không thấy Lan |
| CR-10 | CR-009 C3 | Vừa | Phí chuyển hàng tính cho chi nhánh nhận; sửa nơi chịu, lọc theo nơi ở Vốn và chi phí | Một khoản phí chuyển hàng của phiếu nhận Q1, một khoản điện của cửa hàng chính | Xem chi phí Q1; đổi khoản điện sang Q2; lọc Q2 | Phí nằm ở Q1; điện nằm ở Q2; danh sách lọc còn 1 khoản |
| CR-11 | CR-009 F | Cao | Chi nhánh nhập hàng nhà cung cấp: tồn, nợ, tồn quỹ, giá vốn đúng, Vốn thực tế không đổi | Tài khoản Cửa hàng chi nhánh Q1 được tích quyền nhập hàng, không xem lãi | Nhập 10 cái giá 100.000, trả 400.000; bán hết hàng cũ rồi bán 1 cái; hủy khi đã bán; sửa giá; bỏ phiếu bán rồi hủy | Tồn Q1 +10, quỹ −400.000, nợ +600.000, Vốn thực tế giữ nguyên, kho chính không đổi; giá vốn cái vừa bán 100.000; hủy bị chặn khi đã bán |
| CR-88 | CR-088 | Cao | Chủ shop hủy phiếu nhập ở chi nhánh khi hàng đã bán bớt: hỏi lại, tồn âm màu đỏ, nợ và quỹ về như chưa nhập | Q1 nhập 10 cái giá 100.000 đã trả 400.000, rồi bán hết tồn cũ và 4 cái của phiếu | Tài khoản Q1 hủy; Chủ shop hủy: Quay lại, rồi Vẫn hủy | Q1 bị chặn. Chủ shop thấy câu hỏi nêu mã, số còn; Quay lại thì phiếu còn nguyên; Vẫn hủy thì tồn Q1 −4, quỹ, nợ NCC về như cũ; giá vốn hàng đã bán giữ 100.000 |
| CR-12 | CR-009 F1 | Cao | Quyền Chi nhánh nhập hàng nhà cung cấp mặc định tắt, server chặn | Tài khoản Q1 mới tạo; Q2 được tích quyền | Q1 mở trang chủ, gửi thẳng lệnh nhập; Q2 gửi lệnh cho Q1; ghi thẳng, sửa thẳng phiếu | Không có nút; mọi lệnh bị từ chối, dữ liệu không đổi; máy không có quyền không nhận giá nhập, tên nhà cung cấp |
| CR-13 | CR-009 F | Vừa | Phiếu nhập NCC của chi nhánh ở cửa hàng chính: Sửa phiếu mở đúng phiếu chi nhánh; form không tràn ở 360 px | Admin, Q1 có một phiếu nhập NCC | Mở phiếu ở danh sách của cửa hàng chính, bấm Sửa phiếu; mở form nhập ở 360 px | Mở phiếu ở chi nhánh; form không tràn, nút cao từ 44 px |
| GCN-01 | Yêu cầu 45 | Cao | Nhân viên chi nhánh sửa mã hàng: chỉ sửa được giá bán, giá mặc định điền sẵn | Nhân viên Q1 có quyền Sửa mã và Đổi giá bán; AO-01 giá lẻ 200.000 | Q1 → AO-01 → Sửa giá bán → 180.000 → Lưu | Ô giá có sẵn 200.000; lưu xong Q1 bán 180.000, cửa hàng chính vẫn 200.000; không thấy giá vốn, màu, size |
| GCN-02 | Yêu cầu 45 | Cao | Mở hộp giá rồi lưu mà không đổi: chi nhánh vẫn theo giá cửa hàng chính | Q1 chưa có giá riêng | Sửa giá bán → Lưu ngay; rồi đặt 180.000; rồi gõ lại 200.000 | Không tạo giá riêng; gõ lại đúng giá mặc định thì bỏ giá riêng, sau này cửa hàng chính đổi giá thì Q1 theo |
| GCN-03 | Yêu cầu 45 | Cao | Admin đứng trong chi nhánh cũng chỉ sửa giá; cửa hàng chính vẫn sửa mã như cũ | Admin | Mở AO-01 trong Q1, rồi mở AO-01 ở Kho | Trong Q1 là Sửa giá bán; ở Kho vẫn có Sửa mã, màu, size, ảnh |
| GCN-04 | Yêu cầu 45 | Cao | Nhân viên chi nhánh gọi thẳng form sửa mã (qua AI, bản nháp): vẫn ra hộp giá; không có quyền đổi giá thì không có nút, server chặn | Nhân viên Q1 | Mở form sửa mã bằng đường khác; gửi thẳng lệnh sửa mã, sửa giá | Hộp giá thay cho form; server trả 403 |

## Bán vải: sửa giá phiếu nhập đã có cây bán, lãi các phiếu đã bán tính lại theo (CR-117, docs/spec/06 mục 6.16)

File `test/ui/z-gianhapvai.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GNV-01a | CR-117 | Cao | Bán vải: sửa giá phiếu nhập đã có cây bán, lãi và nợ tính lại (giao diện cũ, điện thoại) | N1 nhập 50 m giá 40.000; đã bán 30 m giá 60.000 | Mở N1, Sửa phiếu, gõ giá 50.000, Lưu, xem câu báo, Thôi; Lưu lại, nhập mật mã | Thôi thì không đổi gì. Lưu: nợ 2.500.000, lãi gộp 600.000 → 300.000, còn 20 m vốn 1.000.000 |
| GNV-01b | CR-117 | Cao | Bán vải: sửa giá phiếu nhập đã có cây bán, lãi và nợ tính lại (giao diện mới, máy tính) | N1 nhập 50 m giá 40.000; đã bán 30 m giá 60.000 | Mở N1, Sửa phiếu, gõ giá 50.000, Lưu, xem câu báo, Thôi; Lưu lại, nhập mật mã | Thôi thì không đổi gì. Lưu: nợ 2.500.000, lãi gộp 600.000 → 300.000, còn 20 m vốn 1.000.000 |
| GNV-02 | CR-117 | Cao | Bán vải: đổi sang giá tệ có cước; ô tiền gõ gọn theo nghìn khi bật Bớt 3 số cuối | Bật Bớt 3 số cuối; N1 đã bán một phần | Giá tệ 12,5, tỷ giá 3.600, cước gõ 250 | Cước là 250.000, tổng 2.500.000, giá vốn 50.000 |
| GNV-03 | CR-117 | Cao | Bán vải: phiếu nhập chưa bán cây nào vẫn sửa đủ thông tin như trước | N1 còn nguyên | Sửa phiếu, nhập mật mã | Mở màn Nhập điền sẵn, không phải màn chỉ sửa giá |

## Hai giao diện trong một app: Sản xuất quần áo / bán hàng và Bán vải (CR-037)

File `test/ui/z-giaodien.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| GD-01 | CR-037 | Cao | Dòng Giao diện nằm trên Ngôn ngữ ở Cài đặt; chuyển qua lại không đăng nhập lại; máy nhớ phần chọn cuối | Admin mở Cài đặt trên điện thoại | Chọn Bán vải; mở lại app; ở Bán vải bấm tên mình, chọn Sản xuất quần áo / bán hàng; mở lại app | Vào đúng phần, không hỏi đăng nhập; mở lại vẫn ở phần vừa chọn; không tràn ngang |
| GD-02 | CR-037 | Cao | Đang làm dở thì hỏi trước khi chuyển giao diện; bấm Hủy thì ở lại | Admin đang gõ dở ở Cài đặt | Gõ tên mục; chọn Bán vải; Hủy; chọn lại rồi đồng ý | Hủy thì ở lại, chữ còn nguyên; đồng ý thì sang Bán vải |
| GD-03 | CR-037 | Cao | Người không được vào Bán vải không thấy dòng Giao diện; người chỉ có Bán vải mở app là vào thẳng, không có nút chuyển | Một Bán hàng, một Chỉ Bán vải | Mỗi người mở app | Đúng phần, không có nút chuyển |
| GD-04 | CR-037 | Cao | Admin cho một người vào Bán vải ở màn Nhân viên; tạo tài khoản Chỉ Bán vải; bên Bán vải chỉ sửa quyền | Admin ở màn Nhân viên | Chọn vai trò ở khối Phần Bán vải rồi lưu; tạo tài khoản Chỉ Bán vải; sang mục Tài khoản của Bán vải | Lưu đúng; danh sách ghi vai trò Bán vải; bên Bán vải không có nút tạo, khóa, đặt mật khẩu |
| GD-05 | CR-037 | Cao | Số liệu Bán vải chạy trong Kamyhome bằng đúng bản Kamy vải gốc; bên Kamyhome không đổi | Bộ dữ liệu mẫu của Kamy vải nạp vào phần Bán vải | Mở Bán vải ở cửa hàng chính rồi chi nhánh; so với bộ số chuẩn | Tồn, công nợ, quỹ, vốn, lãi lỗ, lương khớp từng số; dữ liệu Kamyhome giữ nguyên |

## Hàng cắt tồn đầu kỳ: hiện ở Trang chủ, giao đi thì hết ở khu vực cắt (CR-092)

File `test/ui/z-hangcat.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| HC-01a | CR-092 | Cao | Hàng cắt đầu kỳ: nhập ở khâu Cắt, giao hết cho nhà may thì khu vực cắt về 0 (giao diện cũ) | Có Tổ cắt A, chưa có hàng | Nhập tồn đầu kỳ → Đang sản xuất → Cắt hàng → AO-01 Đen 30; giao hết cho Xưởng May | Trang chủ hiện 30 cái cắt xong; giao xong cắt 0, may 30; không ghi thừa |
| HC-01b | CR-092 | Cao | Hàng cắt đầu kỳ: nhập ở khâu Cắt, giao hết cho nhà may thì khu vực cắt về 0 (giao diện mới) | Có Tổ cắt A, chưa có hàng | Nhập tồn đầu kỳ → Đang sản xuất → Cắt hàng → AO-01 Đen 30; giao hết cho Xưởng May | Trang chủ hiện 30 cái cắt xong; giao xong cắt 0, may 30; không ghi thừa |
| HC-02 | CR-092 | Cao | Dữ liệu đã nhập sai từ trước tự về đúng khi server khởi động | Đầu kỳ 30 cái ở Tổ cắt A, đã giao 20 cho Xưởng May, phiếu ghi nhầm thừa 20 | Mở app | Cắt còn 10, may 20, tổ cắt 0; tổng giá trị vẫn 1.500.000 |
| HC-03theu | CR-092 | Cao | Hàng đầu kỳ ở công đoạn khác: giao đi thì nơi cũ về 0 (theu) | Đầu kỳ 30 cái ở t1 | Chọn lô, giao sang m1 | Nơi cũ 0, nơi mới 30 |
| HC-03may | CR-092 | Cao | Hàng đầu kỳ ở công đoạn khác: giao đi thì nơi cũ về 0 (may) | Đầu kỳ 30 cái ở m1 | Chọn lô, giao sang g1 | Nơi cũ 0, nơi mới 30 |
| HC-03giat | CR-092 | Cao | Hàng đầu kỳ ở công đoạn khác: giao đi thì nơi cũ về 0 (giat) | Đầu kỳ 30 cái ở g1 | Chọn lô, giao sang h1 | Nơi cũ 0, nơi mới 30 |

## In tem (CR-097): In ngay mở bảng in đúng khổ giấy; Ảnh, PDF trên điện thoại mở bảng Chia sẻ

File `test/ui/z-intem.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TEM-01 | CR-097 | Cao | In ngay mở bảng in, một trang đúng khổ K80, K58, tem gói hàng 100 mm; máy từng chọn Ảnh PNG vẫn thấy In ngay | Phiếu bán 2 cái cho Chị Lan; máy đã nhớ kiểu Ảnh PNG từ bản cũ | Mở In tem; bấm In tem hóa đơn; đổi K58, in lại; in tem dán gói hàng | Mỗi lần bấm mở bảng in đúng một lần; giấy 80, 58, 100 mm, một trang, chỉ có tem; chạm lại màn hình thì tem được dọn |
| TEM-02 | CR-097 | Cao | Ảnh PNG: điện thoại mở bảng Chia sẻ, máy tính tải file về; máy đòi bấm lại thì có nút gửi | Điện thoại chia sẻ được file | Chọn Ảnh PNG, in; lần đầu máy chặn; bấm nút gửi; rồi thử như máy tính | Gửi đúng ảnh .png, không tải file; máy tính thì tải file |
| TEM-03 | CR-097 | Vừa | Người dùng đóng bảng Chia sẻ thì không báo lỗi, không tải file; phiếu chi nhánh in ngay có tên chi nhánh | Phiếu bán của Cửa hàng Q1 | In ngay; rồi chọn Ảnh PNG và đóng bảng Chia sẻ | Tem ghi Cửa hàng Q1; đóng bảng thì thôi |
| TEM-04a | CR-098 | Cao | Tem hóa đơn theo mẫu giấy của khách: mã và màu, không có tên hàng, có logo, số tài khoản, ảnh QR chọn trong Cài đặt (phone) | Phiếu bán 7 dòng, đã trả 1.000.000 | Cài đặt → Thông tin cửa hàng → chọn logo, ảnh QR → Lưu; In tem; bỏ ảnh QR → Lưu; in lại | Các size cùng màu gom một dòng; tổng 54 cái, 8.850.000; bằng chữ đúng; QR nằm cuối tem; bỏ ảnh thì tem không còn QR |
| TEM-04b | CR-098 | Cao | Tem hóa đơn theo mẫu giấy của khách: mã và màu, không có tên hàng, có logo, số tài khoản, ảnh QR chọn trong Cài đặt (pc) | Phiếu bán 7 dòng, đã trả 1.000.000 | Cài đặt → Thông tin cửa hàng → chọn logo, ảnh QR → Lưu; In tem; bỏ ảnh QR → Lưu; in lại | Các size cùng màu gom một dòng; tổng 54 cái, 8.850.000; bằng chữ đúng; QR nằm cuối tem; bỏ ảnh thì tem không còn QR |
| TEM-05 | CR-098 | Cao | Số tiền bằng chữ đúng; người không được xem tiền thì tem không có giá |  | Đọc các số khó; dựng tem khi không có quyền xem tiền | Đúng cách đọc tiếng Việt |
| TEM-06 | CR-097 | Cao | Điện thoại lờ lệnh in thì không im lặng: hiện ảnh tem và nút gửi; mở từ màn hình chính iPhone thì mở thẳng bảng Chia sẻ | Điện thoại không mở được bảng in | In tem hóa đơn; in tem gói hàng; mở như app trên iPhone; máy không chia sẻ được file; máy in được bình thường | Luôn thấy tem hoặc bảng Chia sẻ; máy in được thì không hiện gì thêm |
| KGI-01 | CR-103 | Cao | In được mọi khổ giấy: cuộn 57 đến 110 mm, tem dán, A7 đến A4, khổ tự nhập; máy nhớ khổ đã chọn | Phiếu bán 7 dòng | Chọn từng khổ cho hóa đơn và tem gói hàng rồi In ngay; tự nhập 90 × 120, để trống bề rộng; đóng, mở lại | Giấy đúng khổ, chữ không tràn; tem nhỏ vẫn một trang; thiếu bề rộng thì báo, không in |
| KGI-02 | CR-103 | Cao | Hóa đơn dài in tờ A6, A5: sang trang, không mất dòng; file PDF đúng khổ, đủ trang | Phiếu bán 40 dòng | Chọn A6, In ngay; chọn PDF; xem các dòng nằm ở ranh giới trang | Nhiều trang 105 mm; không dòng nào bị cắt đôi trong PDF |
| CSP-01 | CR-104 | Cao | Số phiếu của từng chi nhánh đếm riêng từ 1, không chung với cửa hàng chính hay chi nhánh khác | Q1 ba phiếu, Q2 hai phiếu xen kẽ, cửa hàng chính một phiếu | Chủ shop xem số phiếu; in tem phiếu q3 | Q1: 1, 2, 3; Q2: 1, 2; cửa hàng chính: 1; tem ghi Số: #3 và tên chi nhánh |

## CR-083 (mục 65): khung Kênh bán / chi phí phát sinh trên phiếu bán, khách trả hàng, chi nhánh, báo cáo, Trang chủ

File `test/ui/z-kenhban.mjs`, 11 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| KB-01 | CR-083 mục 65 | Cao | Bán hàng: chọn kênh, phí vận chuyển, hoa hồng, giảm giá trong một khung; công nợ, chi phí, số khách nợ đúng | Áo 200.000 đ | Bán 3 áo, mở khung: Shopee, Xe Tùng 30.000 chưa trả, Mai 20.000 trả đủ, giảm 60.000, Lưu | Khách phải trả 540.000; phiếu giữ giá gốc và tiền giảm; nợ Xe Tùng 30.000; hoa hồng đã trả 20.000 |
| KB-02 | CR-083 mục 65 | Cao | Kênh tự tạo và giảm theo %; sửa đơn giữ nguyên kênh, phí, hoa hồng, giảm giá | Đơn 3 áo | Thêm kênh Lazada, giảm 10%, hoa hồng Mai 15.000 chưa trả; mở Sửa đơn, lưu lại không đổi | Phiếu và khoản chi như cũ, không sinh thêm khoản nào; lần sau Lazada có sẵn trong khung |
| KB-03 | CR-083 câu 2, 3 khách trả lời | Cao | Khách trả hàng: mặc định hoàn giá gốc, giữ hoa hồng; bấm nút thì hoàn giá sau giảm, trừ lại hoa hồng | Đơn 3 áo giảm 60.000, hoa hồng Mai 30.000 chưa trả | Khách trả 1 áo; chọn Giá sau giảm, Trừ lại; Lưu | Giá trả 200.000 thành 180.000; gợi ý trừ 10.000; hoa hồng còn nợ 20.000 |
| KB-04 | CR-083 mục 65 | Cao | Phiếu bán ở chi nhánh có cùng khung, ghi công nợ và báo cáo của chi nhánh | Quận 1 có 50 áo | Bán 2 áo giá 150.000 ở Quận 1: TikTok, Xe Tùng 25.000, Mai 10.000, giảm 20.000 | Khách nợ 280.000, khoản chi có nơi là Quận 1, báo cáo chi nhánh có kênh TikTok |
| KB-05 | CR-083 mục 65 | Cao | Báo cáo theo kênh, Trang chủ báo nợ vận chuyển và nợ sale, Vốn thực tế trừ cả hai | Đơn Facebook có phí 30.000 và hoa hồng 20.000 chưa trả | Mở Báo cáo, Trang chủ | Có dòng Facebook; Trang chủ có Nợ vận chuyển, Nợ nhân viên sale; hủy đơn thì hết |
| KB-06 | CR-083 mục 65 | TB | Khung báo thiếu và không cho lưu số sai; bỏ dở thì phiếu không đổi | Đang bán 3 áo | Tích sale mà không chọn người; giảm bằng cả tiền hàng | Báo rõ, khung không đóng |
| KB-07 | CR-083 mục 65 | Cao | Nhân viên bán hàng không có quyền sửa giá: ghi được kênh, phí, hoa hồng; không giảm giá được; thêm nhanh nhân viên sale | Tài khoản nhân viên bán hàng | Bán 3 áo, chọn Zalo, thêm mới sale Lan ngay trong khung, hoa hồng 12.000 | Không có ô giảm giá; đơn lưu được, nợ Lan 12.000 |
| KB-08a | CR-083 | Cao | Mạng chậm: bấm Xác nhận, Quay lại, Lưu lần nữa thì phiếu chi nhánh chỉ ghi một lần (điện thoại) | Quận 1, mỗi lần ghi mất 1,5 giây | Bán 2 áo thu 100.000, Xác nhận, Quay lại, Lưu, Xác nhận | Một phiếu bán, một khoản thu, đúng khách |
| KB-08b | CR-083 | Cao | Mạng chậm: bấm Xác nhận, Quay lại, Lưu lần nữa thì phiếu chi nhánh chỉ ghi một lần (máy tính) | Quận 1, mỗi lần ghi mất 1,5 giây | Bán 2 áo thu 100.000, Xác nhận, Quay lại, Lưu, Xác nhận | Một phiếu bán, một khoản thu, đúng khách |
| KB-09 | CR-062 | TB | Nút đính kèm luôn là ghim giấy, kể cả khi app thêm nút sau khi trang đã vẽ | Giao diện mới | Thêm nút đính kèm vào thanh nhập sau khi mở trang | Nút đổi sang ghim giấy |
| KB-10 | CR-083 | Cao | Mạng chậm ở cửa hàng chính: đang lưu mà quay lại, lưu lần nữa thì chỉ một phiếu | Mỗi lần ghi mất 1,5 giây | Bán 2 áo, Xác nhận, Quay lại, xem biên lai, Xác nhận | Một phiếu bán, trừ kho một lần |

## CR-042: Nhân viên giao phải chọn khách hoặc chi nhánh nhận hàng; người duyệt chỉ còn xem giá, ghi được chi phí phát sinh (shop chịu)

File `test/ui/z-khachgiao.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| KG-01 | CR-042 nghiệm thu 1, 2, 5 | Cao | Chưa chọn khách thì không gửi được phiếu; tìm khách không dấu và theo số điện thoại; không thấy khách riêng của chi nhánh | Có Chị Hoà (0912345678) ở cửa hàng chính, Hoà chi nhánh là khách riêng của Quận 1 | Lập phiếu không chọn khách, Lưu; gõ “hoa”; gõ “2345”; chọn Chị Hoà, Lưu | Lần đầu báo chọn khách; “hoa” chỉ ra Chị Hoà; số điện thoại cũng ra; phiếu lưu đúng khách; dữ liệu trang việc không có giá, công nợ |
| KG-02 | CR-042 nghiệm thu 3; câu 2 | Cao | Người duyệt thấy sẵn khách và giá gần nhất, ghi chi phí phát sinh 30.000: vào chi phí shop, không cộng nợ khách | Chị Hoà từng mua AO-01 giá 150.000; phiếu sắp hàng 2 cái | Chuyển thành phiếu bán → Tiếp tục → chi phí 30.000 “bốc xếp” → xác nhận | Khách, giá 150.000 điền sẵn; đơn 300.000, khách nợ 300.000; chi phí +30.000, Tồn quỹ −30.000 |
| KG-03 | CR-042 câu 2 | Cao | Chi phí phát sinh chưa trả thì phải chọn đơn vị nhận tiền, ghi nợ đơn vị đó | Phiếu sắp hàng của Chị Hoà | Duyệt, chi phí 40.000, Chưa trả, Tiếp; chọn Xe Tùng rồi xác nhận | Lần đầu báo chọn đơn vị; sau đó nợ Xe Tùng 40.000, Tồn quỹ không đổi |
| KG-04 | CR-042 câu 1 | Cao | Chở sang chi nhánh: chọn chi nhánh làm nơi nhận, người duyệt chuyển hàng như phiếu chuyển chi nhánh | Chi nhánh Quận 1 | Nhân viên giao tìm “quan 1”, chọn, 2 cái, Lưu; chủ shop bấm Chuyển hàng sang chi nhánh, lưu | Phiếu ghi chi nhánh, không hỏi kênh bán; thành phiếu chuyển 2 cái chờ chi nhánh nhận; trang việc ghi Đã chuyển hàng |
| KG-05 | CR-042, CR-027 (việc nhỏ) | Cao | Nhân viên giao sửa phiếu đúng lúc người duyệt đang mở: báo và không bán theo số cũ | Chủ shop đang duyệt phiếu 2 cái | Nhân viên giao sửa thành 5 cái; chủ shop bấm xác nhận | Báo “vừa sửa phiếu sắp hàng này”, không có đơn bán, kho không đổi |
| KG-06 | CR-042 câu 2, CR-012 | Cao | Đơn đã giao cho người đi giao: lúc xác nhận cuối cũng ghi được chi phí phát sinh | Phiếu của Chị Hoà giao cho Bạn giao1, đã giao xong 2 cái | Chủ shop mở đơn giao, chi phí 25.000, Xác nhận | Đơn bán 300.000 và một khoản chi 25.000 đã trả |

## CR-086: Lập lại phiếu chuyển hàng đã hủy; % hoa hồng đặt sẵn cho từng nhân viên sale

File `test/ui/z-laplai.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| LL-01a | CR-086 | Cao | Phiếu chuyển đã hủy: bấm Lập lại phiếu này thì phiếu mới có sẵn hàng (phone) | Phiếu đã hủy: 3 áo S, 2 áo M sang Quận 1, phí 30.000 | Mở phiếu, bấm Lập lại phiếu này; kiểm tra; gửi | Phiếu mới chờ duyệt, kho trừ 3 và 2, không tự ghi phí; phiếu cũ vẫn Đã hủy |
| LL-01b | CR-086 | Cao | Phiếu chuyển đã hủy: bấm Lập lại phiếu này thì phiếu mới có sẵn hàng (pc) | Phiếu đã hủy: 3 áo S, 2 áo M sang Quận 1, phí 30.000 | Mở phiếu, bấm Lập lại phiếu này; kiểm tra; gửi | Phiếu mới chờ duyệt, kho trừ 3 và 2, không tự ghi phí; phiếu cũ vẫn Đã hủy |
| LL-02 | CR-086 | Cao | Lập lại: màu, size, mã không còn thì bỏ ra và báo rõ; hết sạch thì không mở phiếu | Phiếu cũ có size XL và mã đã xóa | Lập lại hai phiếu | Phiếu một chỉ còn 3 áo S, báo tên dòng bị bỏ; phiếu hai chỉ báo |
| LL-03 | CR-086 | Cao | Nút Lập lại theo quyền; khôi phục phiếu chuyển đã hủy thì mở phiếu để lập lại | Phiếu chuyển đi và phiếu trả về đã hủy | Nhân viên Quận 1 mở hai phiếu; Chủ shop mở phiếu trả về, bấm Khôi phục ở phiếu chi nhánh | Nhân viên chi nhánh chỉ lập lại được phiếu trả về; Khôi phục mở đúng phiếu có nút Lập lại |
| HHS-01 | CR-086 | Cao | Chọn sale có % đặt sẵn: hoa hồng tự tính trên tiền khách phải trả, đi theo giảm giá và số lượng | Mai 5%; áo 200.000 | Bán 3 áo, chọn Mai; giảm 60.000 ngay trong khung; Xong; tăng lên 4 áo; lưu | 30.000, rồi 27.000, lưu 37.000 (5% của 740.000) |
| HHS-02 | CR-086 | Cao | Số gõ tay thắng số tự tính; đổi sang sale chưa đặt % thì để trống; bấm Lấy theo % thì tính lại | Mai 5%, Lan chưa đặt | Chọn Mai, gõ 50.000, đổi giảm giá; chọn Lan; chọn lại Mai | 50.000 giữ nguyên; bấm nút về 27.000; Lan thì trống; Mai lại 27.000 |
| HHS-03 | CR-086 | Cao | Màn Bán hàng chưa có hàng: chọn sale trước, vào bước kiểm tra mới ra số; sửa đơn cũ thì giữ số đã ghi | Mai 5% | Chọn Mai, Trả đủ ở màn Bán hàng rồi nhập 3 áo; lưu; đổi % thành 10; sửa đơn lên 4 áo, lưu | Đơn ghi 30.000 đã trả; sửa đơn vẫn 30.000 |
| HHS-04 | CR-086 | Cao | Đặt % ở danh bạ sale, dùng ngay ở phiếu bán chi nhánh; số sai thì báo | Lan chưa đặt % | Sửa Lan: gõ 150 rồi 2,5; bán 2 áo 150.000 ở Quận 1, chọn Lan | 150 bị báo; Lan 2,5%; hoa hồng 7.500 |

## Chấm công, tăng ca, trả lương từng người, nghỉ làm (CR-077)

File `test/ui/z-luong.mjs`, 18 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| LGC-01 | CR-077 | Cao | Chấm công nhiều người một lúc theo ngày; nghỉ hai buổi ghi cả ngày; sang bảng lương tự trừ, tự cộng tăng ca | Ba người, tăng ca 50.000 đ/lần | Ngày 1 tháng này: Sáng chọn Lan, Hoa; Chiều chọn Lan; Tăng ca chọn tất cả; sang Bảng lương | Lan ghi Cả ngày, Hoa ghi Sáng; Lan 7.800.000 − 300.000 + 50.000 |
| LGC-02 | CR-077 | Cao | Sửa ô của một người; số lần tăng ca trong ngày; bỏ về đi làm đủ | — | Bấm ô Lan ngày 1: nghỉ chiều, tăng ca 2; mở lại chọn đi làm đủ, tăng ca 0 | Lần đầu Chiều +2; lần sau ô trống |
| LGC-03 | CR-077 | Cao | Tháng trước chưa trả vẫn giữ lại và báo; trả muộn: chi phí vào tháng trước, tiền trừ hôm nay | Ba người chưa trả lương tháng trước | Mở lương, bấm Mở tháng này ở dòng nhắc, trả Lan bằng tiền mặt | Có dòng nhắc 19.500.000; chi phí tháng trước tăng 7.800.000, quỹ cuối tháng trước không đổi, quỹ nay giảm 7.800.000 |
| LGC-04 | CR-077 | Cao | Sửa chấm công sau khi trả: thẻ báo chênh lệch; trả thiếu trả thêm được ngay, trả dư tự trừ tháng sau | Lan nghỉ một ngày tháng trước, đã trả 7.500.000 | Bỏ ngày nghỉ → Trả thêm; chấm nghỉ hai buổi ngày khác; mở tháng này | Thiếu 300.000 trả thêm; dư 300.000 tự chuyển sang; tháng này còn 7.500.000; tổng chi đúng |
| LGC-05 | CR-077 | Cao | Nghỉ làm phải trả hết lương tới ngày nghỉ; ẩn khỏi danh sách tháng sau, đi làm lại được | Hoa chưa trả lương tháng trước, tháng này | Hoa → Nghỉ làm từ ngày cuối tháng trước → trả và cho nghỉ; xem tháng này; Đi làm lại | Trả đúng 5.200.000; thẻ ẩn, có nút hiện người đã nghỉ; đi làm lại từ hôm nay |
| LGC-06 | CR-077 | Cao | Đổi giá tăng ca: xác nhận tại chỗ; từ hôm nay giữ giá các ngày trước, hoặc áp cho cả tháng | Lan tăng ca 2 lần tháng trước, 1 lần hôm nay, giá 50.000 | Đổi giá 80.000 từ hôm nay; xem hai tháng; ở tháng trước đổi 60.000 cho cả tháng | Tháng này 80.000, tháng trước 100.000; sau đó tháng trước 120.000, tháng này vẫn 80.000 |
| LGC-07 | CR-077 | Cao | Thêm nhân viên chỉ cần tên, lương; xóa phải có mật mã; sửa lương có sẵn phải có mật mã; hủy lần trả tiền về quỹ | — | Thêm Mai 6.000.000; xóa Mai; sửa lương Lan; trả Lan rồi hủy | Thêm, trả không hỏi; xóa, sửa, hủy hỏi mật mã |
| LGC-08 | CR-077 | Cao | Thủ kho thấy mục Chấm công, không thấy lương; tắt quyền thì mất; Admin thấy số đỏ, bấm vào chỉ xem | Tài khoản thủ kho mới | Thủ kho chấm Lan nghỉ sáng hôm nay; Admin mở trang chủ, bấm Chấm công; tắt quyền thủ kho | Admin có số 1, bảng xem ghi Lan nghỉ sáng, mở xong hết số; thủ kho không có tiền; tắt quyền là mục biến mất |
| LGC-09 | CR-077 | Cao | Chi nhánh: chủ chấm công, trả lương người của chi nhánh ngay ở màn chi nhánh; chi phí vào đúng chi nhánh | Q1 có Mai | Q1 → Chi phí → Lương, chấm công → trả Mai → Đóng | Chỉ thấy Mai; khoản chi thuộc Q1; đóng thì về lại Chi phí của Q1 |
| LGC-10 | CR-077 | Cao | Excel bảng lương: danh sách nhân viên, bảng lương đủ cột, chấm công, chi phí của tháng | Lan nghỉ 1 ngày, đã ứng 500.000; Hoa tăng ca 2 | Bấm Excel bảng lương | Bốn trang; Lan còn 7.000.000; có dòng tổng |
| LGC-11 | CR-077 | Cao | Khoản lương ghi theo cách cũ: tháng đó coi là xong; bấm Đây là lương tháng trước thì tháng này trả tiếp được | Đầu tháng này đã ghi 7.000.000 lương Lan theo form cũ, là lương tháng trước | Mở lương; bấm chuyển sang tháng trước | Trước: đã ghi theo cách cũ, không có nút trả; sau: tháng này chưa trả, tháng trước xong |
| LGC-12 | CR-077 | Vừa | Phiếu trả lương mở từ danh sách chi phí: không sửa, xóa thẳng, có nút sang màn lương; form chi phí có nút mở màn lương | Đã trả lương Lan | Mở phiếu; bấm Mở Lương nhân viên; mở + Chi phí | Phiếu không có Sửa, Xóa |
| LGC-13 | CR-077 | Cao | Sao lưu rồi khôi phục: nhân viên, chấm công, ngày công, giá tăng ca, khoản trả lương về đủ | Lan đã trả lương tháng trước | Tạo bản sao lưu; xóa nhân viên, chấm công, cài đặt lương, khoản trả; khôi phục | Bốn phần dữ liệu y như trước |
| LGC-14 | CR-077 | Cao | Mạng chậm: bấm việc thứ hai khi việc trước chưa ghi xong vẫn được làm; bấm đúp chỉ trả một lần | Máy chủ trả lời chậm 0,8 giây | Trả Lan, bấm đúp; trả Hoa ngay, rồi mở khung Ứng lương của Tú khi chưa ghi xong | Hai khoản, mỗi người một; khung của Tú vẫn mở |
| LGN-01 | CR-087 | Cao | Báo cáo tháng trước có dòng đỏ nhắc lương chưa trả; trả hết mọi người trong bảng thì dòng đó mất | Hai người chưa trả lương tháng trước | Báo cáo → Tháng trước; bấm Mở bảng lương; trả Lan, trả Hoa; mở lại báo cáo | Dòng đỏ còn 2 người, rồi 1 người, rồi mất; chi phí tháng trước tăng đúng 13.000.000 |
| LGN-02 | CR-087 | Cao | Đã chốt lương mà trả thiếu: tự cộng vào tháng sau, báo cáo tháng đã chốt không đổi | Lan nghỉ một ngày tháng trước, trả 7.500.000 | Bỏ ngày nghỉ của tháng trước; mở tháng này, trả lương | Tháng này phải trả 8.100.000; chi phí tháng trước giữ 7.500.000; thẻ tháng trước ghi đã cộng vào lần trả khác |
| LGN-03 | CR-087 | Vừa | Dòng nhắc có ở Tổng quan kinh doanh, Kết sổ và báo cáo của chi nhánh, đúng nơi còn nợ lương | Chỉ chi nhánh Q1 còn người chưa trả lương tháng này | Mở Tổng quan (tất cả), Kết sổ (tháng này), báo cáo Q1, Q2 | Ba màn đầu có dòng nhắc, Q2 không có |
| LGN-04 | CR-087 | Cao | Ngày công mặc định 30, sửa được | Shop mới, chưa đặt ngày công | Mở bảng lương; đổi ngày công thành 25 | Nghỉ một ngày trừ 300.000, sau khi đổi trừ 360.000 |

## Bán vải: chấm công, lương theo tháng, thanh toán từng khoản chi phí (CR-079)

File `test/ui/z-luongvai.mjs`, 13 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| LV-01 | CR-079 | Cao | Bán vải: thêm người, chấm công, tăng ca, ứng, trả lương; tiền trừ quỹ, ngày công mặc định 30 | Bán vải có Lan lương 9.000.000 | Chấm Lan nghỉ một ngày, tăng ca một lần; ứng 500.000; trả lương | Lương 9.000.000 − 300.000 + 50.000 − 500.000; ghi vào chi phí của Bán vải; bên Quần áo không đổi |
| LV-02 | CR-079 | Cao | Bán vải: sửa lương đã có và hủy lần trả phải qua mật mã, bấm Thôi thì không đổi | Lan đã trả lương tháng này | Sửa lương tháng, Thôi, rồi nhập đúng mật mã; hủy lần trả | Chưa có mật mã thì số giữ nguyên |
| LV-03 | CR-079 | Cao | Bán vải: ghi chi phí chưa trả, bấm Thanh toán, xem lịch sử trả, hủy lần trả cần mật mã | Bán vải chưa có chi phí | Ghi tiền thuê 2.000.000 Chưa trả; lọc Chưa trả; Thanh toán; Lịch sử trả; Hủy lần trả | Chưa trả thì quỹ chưa trừ, lãi đã trừ; trả rồi hiện Đã trả và ngày |
| LV-04 | CR-079 | Cao | Bán vải: ghi bù chi phí tháng cũ, ngày trả tháng này: lãi lỗ vào tháng cũ, quỹ trừ ở ngày trả | Bán vải chưa có chi phí | Ghi 1.000.000, Ngày chi 15 tháng trước, Ngày trả hôm nay | Tháng cũ có chi phí; quỹ của tháng cũ không đổi |
| LV-05 | CR-079 | Cao | Bán vải: người chỉ có quyền Chấm công thấy nút, chấm được, không thấy số lương; người không có quyền thì không thấy nút | Hai tài khoản chỉ Bán vải | Đăng nhập từng người | Không có thẻ Lương, không có số tiền |
| LV-06 | CR-079 | Cao | Bán vải: khoản lương cũ gộp nhiều người vẫn mở được, tháng đó tính là đã trả; danh sách tên tự chuyển sang | Một khoản lương cũ tháng trước của Lan, Hoa | Khởi động, mở bảng lương tháng trước, mở khoản cũ | Có Lan, Hoa; tháng trước không báo nợ; số tiền khoản cũ giữ nguyên |
| LV-07 | CR-079 | Vừa | Bán vải: file Excel bảng lương có bảng lương, chấm công, chi phí của tháng | Có lương, một khoản thuê chưa trả | Bấm Excel bảng lương | Bốn trang; khoản chưa trả ghi rõ |
| LV-08 | CR-079 | Vừa | Bán vải: màn chấm công, lương, chi phí không cuộn ngang từ 320 đến 1920 px; chi nhánh xem riêng | Lan ở cửa hàng chính, Mai ở chi nhánh | Đổi khổ màn; mở ở chi nhánh | Chi nhánh chỉ có Mai; không tràn ngang |
| LV-09 | CR-079 | Cao | Bán vải: sao lưu, xóa toàn bộ rồi khôi phục: nhân viên, chấm công, cài đặt lương, khoản trả về đủ | Có lương, chấm công, khoản đã trả, khoản chưa trả | Đọc bản sao lưu; Xóa hết; khôi phục từ bản đó | Xóa thì hết sạch; khôi phục thì y như trước |
| LV-10 | CR-079 | Vừa | Bán vải: ghi nhiều khoản một lần để Chưa trả; ghi lương ngoài bảng lương thì hỏi trước | Có Lan trong danh sách nhân viên | Ghi nhiều khoản, chọn Chưa trả; mở Ghi chi phí, chọn Lương | Các khoản chưa trả, quỹ chưa trừ; loại Lương có nút mở bảng lương |
| LV-11 | CR-087 | Cao | Bán vải: báo cáo tháng có dòng đỏ khi chưa trả đủ lương, trả xong thì mất | Lan lương 9.000.000, tháng này chưa trả | Mở Báo cáo; mở bảng lương từ dòng nhắc, trả Lan; mở lại Báo cáo | Có dòng nhắc rồi mất |
| LV-12 | CR-105 | Cao | Bán vải: bật bớt 3 số cuối thì tiền hiện gọn, ô nhập, bản in giữ đủ số; tắt thì về như cũ | Khoản chi 1.250.000 | Cài đặt → Bớt 3 số cuối → Lưu; xem chi phí; tải lại; tắt | 1.250k; tải lại vẫn gọn; tắt thì 1.250.000 đ; bên Quần áo không đổi |
| LV-13 | CR-113 | Cao | Bán vải: bật bớt 3 số cuối thì gõ 150 là 150.000; 45k, 2tr vẫn hiểu; giá tệ, tỷ giá, mét không đổi | Bán vải đã bật công tắc | Ghi chi phí gõ 150, 45k, 2tr; mở Nhập vải, xem ô giá tệ, tỷ giá, mét, cước | 150.000, 45.000, 2.000.000; ô tệ, tỷ giá, mét không có k |

## CR-059: màn chờ lúc mở app

File `test/ui/z-mancho.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| MC-01 | CR-059 | Cao | Mở app: hiện tên app và Đang tải dữ liệu, xong thì tự mất và số đã có sẵn | Mạng hơi chậm | Mở app | Màn chờ che cả trang, chưa có nút Tải lại; có dữ liệu thì mất hẳn, danh sách kho đã có mã |
| MC-02 | CR-059 | Cao | Mạng chậm quá 8 giây: báo mạng chậm, có nút Tải lại, tải xong vẫn tự vào | Dữ liệu 10 giây mới về | Mở app, chờ | Trước 8 giây chưa báo; sau 8 giây báo và có nút; dữ liệu về thì vào app, không phải bấm |
| MC-03 | CR-059 | Cao | Mất mạng ngay lúc mở: báo liền, bấm Tải lại thì vào được | Lần mở đầu mất mạng, lần sau có mạng | Mở app, bấm Tải lại | Báo ngay, không chờ 8 giây; không để lộ app chưa có dữ liệu; tải lại thì vào bình thường |
| MC-04 | CR-059 | Cao | Đang dùng mà mất mạng: màn chờ không hiện lại, chỉ có dải báo | App đang mở | Mất mạng rồi có lại | Chỉ hiện dải đỏ trên cùng, vẫn xem được app |
| MC-05 | CR-059, CR-011 | Trung bình | Nhân viên cắt mở phiếu: cũng có màn chờ rồi vào thẳng phiếu | Phiếu đã giao cho người cắt | Mở phiếu | Màn chờ hiện, xong thì mất và phiếu mở ra |

## Quét mã QR ở giao diện mới (CR-072)

File `test/ui/z-maqr.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| QR-01a | CR-072 | Cao | Quét bằng camera: mã hàng thì mở mã đó, tắt camera (pc) | Tem có mã AO-01 | Bấm nút QR, đưa mã vào khung | Mở mã AO-01, camera tắt |
| QR-01b | CR-072 | Cao | Quét bằng camera: mã hàng thì mở mã đó, tắt camera (phone) | Tem có mã AO-01 | Bấm nút QR, đưa mã vào khung | Mở mã AO-01, camera tắt |
| QR-02 | CR-072 | Cao | QR ngân hàng: hiện ngân hàng, số tài khoản, số tiền, nội dung; sao chép đúng số; mã hỏng thì không hiện số | QR chuyển khoản 250.000 đ | Quét; bấm Sao chép; quét mã sai một số | Đủ thông tin; mã hỏng báo lỗi |
| QR-04 | CR-073 | Cao | QR ngân hàng trên điện thoại: danh sách app ngân hàng, bấm thì chép số tài khoản, link không mang số tài khoản, số tiền; nhớ ngân hàng lần trước; máy tính không hiện | QR chuyển khoản | Quét; bấm Techcombank; quét lại | Đã chép số tài khoản; lần sau Techcombank đứng đầu |
| QR-03 | CR-072 | Cao | Không cho dùng camera: báo rõ, chọn ảnh có mã vẫn đọc được; mã lạ chỉ hiện chữ; đóng bằng phím Esc | Chặn camera | Mở; chọn ảnh QR lạ có đường link | Hiện chữ, không mở link |

## Giao sang hoàn thiện chia thêm màu (CR-090)

File `test/ui/z-mauthem.mjs`, 3 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| MT-01a | CR-090 | Cao | Giặt trả hoàn thiện: một màu chia ra ba màu, số đang cầm, tiền công, giá vốn đúng (pc) | Giặt A cầm 300 Đậm, giá trị 100.000 một cái | Chọn hoàn thiện; bấm Thêm màu khác, chọn Vừa, Nhạt; điền 100, 120, 80; giá giặt 2.000; xác nhận; hoàn thiện nhập kho 120 Vừa | Danh sách màu ẩn cho tới khi bấm; Giặt A còn 0; hoàn thiện 100 Đậm, 120 Vừa, 80 Nhạt; công 600.000; giá vốn Vừa 102.000 |
| MT-01b | CR-090 | Cao | Giặt trả hoàn thiện: một màu chia ra ba màu, số đang cầm, tiền công, giá vốn đúng (phone) | Giặt A cầm 300 Đậm, giá trị 100.000 một cái | Chọn hoàn thiện; bấm Thêm màu khác, chọn Vừa, Nhạt; điền 100, 120, 80; giá giặt 2.000; xác nhận; hoàn thiện nhập kho 120 Vừa | Danh sách màu ẩn cho tới khi bấm; Giặt A còn 0; hoàn thiện 100 Đậm, 120 Vừa, 80 Nhạt; công 600.000; giá vốn Vừa 102.000 |
| MT-02 | CR-090 | Cao | Chỉ hiện khi giao sang hoàn thiện; bỏ chọn màu thì bỏ số; chia quá số thì cảnh báo; xóa rồi khôi phục phiếu đúng số | Giặt A cầm 300 Đậm | Giao nhà may; giao hoàn thiện, chọn Vừa điền 310; bỏ chọn; chọn lại điền 300; lưu; xóa; khôi phục | Giao may không có nút; 310 báo vượt 10; bỏ chọn thì hết số; khôi phục lại 300 Vừa |

## CR-057: mở app nhanh, nút không nhấp nháy, cập nhật giữa các máy

File `test/ui/z-monhanh.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| MN-01 | Yêu cầu 47 | Cao | Kế toán: nút Nguyên vật liệu / chi phí hiện một lần rồi giữ nguyên | Tài khoản Kế toán | Mở app, theo dõi nút theo từng khung hình | Chỉ ẩn lúc chưa có quyền, rồi hiện hẳn; không mất rồi hiện lại |
| MN-02 | Yêu cầu 47 | Cao | Chủ shop: nút Nguyên vật liệu / chi phí hiện một lần rồi giữ nguyên | Tài khoản Chủ shop | Mở app, theo dõi nút theo từng khung hình | Chỉ ẩn lúc chưa có quyền, rồi hiện hẳn; không mất rồi hiện lại |
| MN-03 | Yêu cầu 47 | Cao | Admin: nút Nguyên vật liệu / chi phí hiện một lần rồi giữ nguyên | Tài khoản Admin | Mở app, theo dõi nút theo từng khung hình | Chỉ ẩn lúc chưa có quyền, rồi hiện hẳn; không mất rồi hiện lại |
| MN-04 | Yêu cầu 47 | Cao | Người không có quyền xem chi phí: nút không lóe lên lúc mở app | Quản lý sản xuất | Mở app | Nút không hiện lần nào |
| MN-05 | Yêu cầu 47 | Cao | Đang mở mà được cấp hoặc bị tắt quyền: nút đổi theo ngay | Quản lý sản xuất đang mở app | Admin bật rồi tắt quyền Xem chi phí | Nút hiện rồi mất, không cần tải lại |
| MN-06 | Yêu cầu 47, NFR-07 | Cao | Mất mạng đúng lúc server vừa lưu xong: màn hình tự lấy lại đúng số trên máy chủ | Đang mở app | Thêm khách, server đã lưu nhưng câu trả lời bị mất | Trong 3 giây màn hình có khách đó như trên máy chủ |
| MN-07 | Yêu cầu 47, NFR-06 | Cao | Server khởi động lại (cập nhật bản mới): máy đang mở tự nối lại và nhận số mới | App đang mở | Khởi động lại server, máy khác sửa tồn thành 7 | App thành 7, không cần tải lại |
| MN-08 | CR-058 | Cao | Mục Nguyên vật liệu / chi phí từng bị tích ẩn trong Cài đặt: vẫn hiện ở trang chủ, đúng chỗ cũ | Cài đặt đang lưu ẩn Nguyên vật liệu / chi phí và Trả hàng NCC | Mở app, xem trang chủ; mở Cài đặt, bấm Lưu | Nút nằm sau Nhập NVL, trước Nhập tồn đầu kỳ; Trả hàng NCC vẫn ẩn; danh sách ẩn không còn mục này |
| MN-09 | CR-058 | Cao | Nút Nguyên vật liệu / chi phí / lương công nhân và Nhập tồn đầu kỳ nổi bật ở trang chủ | Admin; Cài đặt đang lưu tên cũ của mục | Mở trang chủ, bấm nút | Tên mới; hai nút trải hết hàng, nền đậm chữ trắng, không tràn ngang; tiêu đề màn cũng là tên mới |
| MN-10 | CR-124 | Cao | Nhân viên chi nhánh mở app: dữ liệu tải nén một lần; rớt mạng nối lại vẫn nhận phiếu mới, không tải lại từ đầu | Nhân viên Q1 | Mở app, mất mạng, chi nhánh có phiếu mới, có mạng lại | Vào được ngay, phiếu mới hiện, không nhận lại toàn bộ |

## Nhân viên cắt tự hoàn thành phiếu cắt, vải trừ ngay (CR-011)

File `test/ui/z-nguoicat.mjs`, 0 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |


## CR-099: hoàn thiện nhập kho theo SL tổng, ô số lượng đủ rộng; tem của tài khoản chi nhánh giống cửa hàng chính

File `test/ui/z-nhapkho.mjs`, 14 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NKT-01 | CR-099 | Cao | Nhập kho cả lô theo SL tổng khi màu chưa chia size; màu đã chia size thì ô tổng khóa; xóa phiếu thì tồn về như cũ | Hoàn thiện cầm Đen 1200 (kho chưa có), Trắng 80 (kho đã chia size) | Bấm Nhập tổng cả lô; điền Trắng S 80; lưu; xóa phiếu | Đen vào ô SL tổng 1200, Trắng vào size S; xóa xong tồn về như cũ |
| NKT-02 | CR-099 | Cao | Màu đang để ở SL tổng: chỉ nhập SL tổng (trước đây app bắt ghi SL tổng mà không có ô); gõ size thì ô tổng khóa và tự cộng | Kho đang có Đen 30 chưa chia size, Trắng chưa có | Xem ô khóa; gõ Trắng S 12, M 8; nhập Đen SL tổng 1200; lưu | Đen SL tổng 1230; Trắng theo size |
| NKT-03 | CR-099 | Cao | Số app điền sẵn theo size lúc cắt không chặn nhập tổng: gõ SL tổng thì số điền sẵn tự bỏ | Lúc cắt có chia S 40, M 60 | Mở nhập kho; gõ SL tổng 100; lưu | Số đỏ biến mất, không hỏi lại, kho nhận SL tổng 100 |
| NKT-04a360 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (cũ, 360px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-04a390 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (cũ, 390px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-04a1366 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (cũ, 1366px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-04b360 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (moi, 360px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-04b390 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (moi, 390px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-04b1366 | CR-099 | Cao | Màn nhập kho: ô số đọc được 4 chữ số, rộng hơn nút − +, không tràn ngang (moi, 1366px) | Mã 2 màu | Mở nhập kho từ hoàn thiện, điền 8888 | Chữ không bị che |
| NKT-05a390 | CR-099 | Trung bình | Các bảng màu × size khác có nút − +: ô số đủ 4 chữ số (cũ, 390px) | Mã 6 size, kho 1200, chi nhánh 1500 | Mở Sửa số tồn, Kiểm kê ở cửa hàng chính; sửa tồn chi nhánh; phiếu bán chi nhánh | Ô số đọc được 8888, trang không tràn ngang |
| NKT-05a1366 | CR-099 | Trung bình | Các bảng màu × size khác có nút − +: ô số đủ 4 chữ số (cũ, 1366px) | Mã 6 size, kho 1200, chi nhánh 1500 | Mở Sửa số tồn, Kiểm kê ở cửa hàng chính; sửa tồn chi nhánh; phiếu bán chi nhánh | Ô số đọc được 8888, trang không tràn ngang |
| NKT-05b390 | CR-099 | Trung bình | Các bảng màu × size khác có nút − +: ô số đủ 4 chữ số (moi, 390px) | Mã 6 size, kho 1200, chi nhánh 1500 | Mở Sửa số tồn, Kiểm kê ở cửa hàng chính; sửa tồn chi nhánh; phiếu bán chi nhánh | Ô số đọc được 8888, trang không tràn ngang |
| NKT-05b1366 | CR-099 | Trung bình | Các bảng màu × size khác có nút − +: ô số đủ 4 chữ số (moi, 1366px) | Mã 6 size, kho 1200, chi nhánh 1500 | Mở Sửa số tồn, Kiểm kê ở cửa hàng chính; sửa tồn chi nhánh; phiếu bán chi nhánh | Ô số đọc được 8888, trang không tràn ngang |
| TEM-07 | CR-099 | Cao | Tài khoản chi nhánh không có quyền xem khách in tem vẫn giống cửa hàng chính: đủ đơn giá, thành tiền, số điện thoại, tài khoản, QR | Nhân viên Bán hàng gán vào Q1, tắt quyền xem khách; Q1 chưa khai số điện thoại | Chủ shop và nhân viên cùng dựng tem phiếu a2 | Hai tem giống hệt nhau |

## CR-050 xóa để thử, CR-051 tồn đầu kỳ từ Excel và ở chi nhánh, CR-052 ô giá chung màn bán

File `test/ui/z-nhapthu.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| XT-01 | CR-050 | Cao | Xóa tồn kho: chọn một nơi thì chỉ nơi đó về 0; chọn tất cả thì mọi nơi về 0; doanh thu, công nợ, quỹ không đổi | Cửa hàng chính và Q1 đều có hàng, có nợ | Xóa tồn ở cửa hàng chính; rồi xóa tất cả | Lần đầu chỉ cửa hàng chính về 0, lần hai Q1 về 0; doanh thu, nợ, quỹ giữ nguyên |
| XT-02 | CR-050 | Cao | Xóa dữ liệu báo cáo: doanh thu, công nợ, quỹ về 0, số tồn giữ nguyên | Như trên | Bấm Xóa dữ liệu báo cáo | Doanh thu, nợ, quỹ 0; tồn từng nơi như cũ |
| XL-01 | CR-051 | Cao | Nhập tồn từ Excel ở cửa hàng chính: dòng sai báo đỏ, không nhập; dòng đúng vào tồn | AO-01 màu Đen, Trắng | Đưa bảng 4 dòng: 2 đúng, 1 trùng, 1 sai mã | 1 dòng đỏ; lưu xong Đen S 12, Trắng M 3; chưa bấm lưu thì chưa ghi gì |
| XL-02 | CR-051 | Cao | Nhân viên chi nhánh có quyền thì có khu nhập tồn đầu kỳ riêng: chỉ chi nhánh mình, không thấy giá vốn | Nhân viên Q1 được bật Nhập tồn đầu kỳ của chi nhánh, không xem giá vốn | Màn chi nhánh → Nhập tồn đầu kỳ → nhập từ Excel → Lưu | Chỉ có tab chi nhánh, chỉ Q1; tồn Q1 tăng đúng; không có chữ giá trị; người không có quyền không có nút |
| GC-01 | CR-052 | Cao | Ô giá chung cạnh mã: tự hiện giá lẻ, sửa một lần thì mọi dòng ở bước sau theo giá đó | Giá lẻ 200.000 | Bán, chọn mã, điền Đen S 2, Trắng S 1; đổi giá chung 185.000; Tiếp tục; sửa Trắng 170.000; Quay lại; Tiếp tục | Ô hiện 200.000; bước sau hai dòng 185.000; quay lại rồi đi tiếp vẫn giữ Trắng 170.000 |
| GC-02 | CR-052 | Cao | Khách đã mua thì hiện giá lần trước; đổi khách thì giá đổi theo; mã chưa có giá thì lấy lần bán gần nhất | Khách Một từng mua 180.000; B9 chưa có giá, đã bán 90.000 | Chọn khách rồi chọn mã | 180.000; khách lẻ 200.000; B9 90.000 |
| GC-03 | CR-052 | Cao | Phiếu bán chi nhánh: ô giá chung cạnh mã, giá riêng từng màu lưu đúng, mở sửa vẫn đúng | Q1 có Đen, Trắng | Giá chung 210.000, riêng Trắng 190.000, bán mỗi màu 1; mở sửa phiếu | Phiếu lưu Đen 210.000, Trắng 190.000; tổng 400.000; mở sửa còn đủ hai giá |
| GC-04 | CR-052 | Vừa | Không có quyền sửa giá bán thì ô giá chung chỉ xem | Nhân viên bán hàng, tắt Sửa giá bán | Mở phiếu bán | Ô hiện giá, không gõ được |
| GC-05 | CR-052 | Cao | Bảng bán trên điện thoại: tên màu bên trái, size thành cột, nút + − trên ô nhập, không vuốt ngang | Mã 3 size, màn 390 | Mở phiếu bán | Các ô cùng một hàng ngang, + trên −, − trên ô nhập; không tràn |

## CR-039: ô tích NCC đã nhân quy đổi. CR-038: nhập một lúc nhiều mã vải, năm ô khổ × gam/m², cước tổng

File `test/ui/z-nhapvai.mjs`, 7 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NK-01 | CR-039 nghiệm thu 1, 2, 3 | Cao | Tích NCC đã nhân quy đổi: 100 yard × 10 tệ ra 914,4 tệ; bỏ tích về 1.000 tệ; trả hết đúng 914,4 tệ | V1, quy đổi 0,9144, tỷ giá 3.500 | Nhập 100 yard giá 10 tệ, bỏ ô tích sẵn; tích, bỏ tích, tích lại; lưu; mở sửa, lưu; trả 914,4 tệ × 3.600 | 3.500.000 đ ↔ 3.200.400 đ, giá 1 m 38.276 ↔ 35.000; sửa không đổi; trả xong hết nợ, giá 36.000 |
| NK-02 | CR-039 | TB | Giá bằng đồng có tích; đơn vị mét không có ô tích |  | 100 yard × 35.000 đ (tích sẵn); đổi sang mét | 3.200.400 đ; đổi sang mét thì ô tích ẩn, tính 3.500.000 đ |
| NV5-01 | CR-038 mục 5 | Cao | Năm ô khổ × gam/m²: ra kg/m, tiền cước 1 m, thừa thiếu kg; không đổi tiền; lưu theo mã | V1 100 m | Khổ 1,5, 250 g/m², 40 kg × 20.000; lưu; mở phiếu; nhập thêm V1 | 0,375 kg/m; 7.500 đ/m; tính ra 37,5 kg, thừa 2,5 kg; cước vẫn 800.000; phiếu có dòng kiểm kg; lần sau điền sẵn |
| NV5-02 | CR-038 nghiệm thu 1, 2 | Cao | Ba mã của hai nhà cung cấp lưu một lần; dòng cước chuyển xuống cuối kèm tên mã, số giữ nguyên | V1, V2 đã có | Nhập V1 (NCC A, cước 40 kg × 20.000), thêm V2 (NCC B), thêm mã mới (NCC A); cước V2 10 kg; chọn Xe Tùng, trả 300.000; lưu | Nợ A 3.500.000 + 1.000.000, B 2.000.000, Xe Tùng 700.000; tồn đúng; không ghi chi phí |
| NV5-03 | CR-038 nghiệm thu 3, 4 | Cao | Cước tổng: dòng từng mã ẩn, chia đủ từng đồng; xóa dòng tổng thì số cũ hiện lại |  | V1 100 m, V2 100 m đủ khổ, gam; V3 100 m thiếu; gõ tổng 100 kg × 10.001; xóa; gõ lại; bổ sung V3; lưu | Thiếu V3 thì chia theo mét và nhắc; đủ thì chia theo kg và báo thừa thiếu; tổng ba phiếu đúng 1.000.100 |
| NV5-04 | CR-038 nghiệm thu 5 | Cao | Một mã lỗi thì không phiếu nào được lưu, chữ đã gõ còn nguyên; trùng mã thì báo; bỏ mã về lại một mã |  | V1 đủ, V2 thiếu nhà cung cấp; lưu; mã mới gõ trùng V1; bỏ các mã thừa; lưu một mã | Mở đúng mã lỗi; không có phiếu; sau khi bỏ, dòng cước về lại trong mã và lưu được |
| NV5-05 | CR-038, CR-022 | Cao | Cả lô giá tệ, cước tổng bằng tệ; bắt đầu từ Tạo mã vải | Tỷ giá 3.500 | Tạo mã vải mới 100 m × 10 tệ, NCC A; thêm V2 300 m × 10 tệ, NCC B; cước tính bằng tệ, tổng 100 tệ, Xe Tùng; lưu | Nợ A 3.500.000, B 10.500.000, Xe Tùng 350.000 (100 tệ); chia 25 và 75 tệ |

## Bảng tiêu hao NVL: hay dùng lên đầu, khối Đã chọn, nhóm phụ kiện (CR-032)

File `test/ui/z-nhomnvl.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NN-01 | CR-032 | Cao | NVL hay dùng lên đầu, tích thì dồn lên khối Đã chọn | KHUY dùng ở 3 mã, CHI 1 mã; định mức của mã đã xóa không tính | Mở tiêu hao mã mới; tích KHOA; điền số 3; bỏ tích | KHUY, CHI, BANG, KHOA; KHOA lên đầu, điền được ngay; bỏ tích về chỗ cũ |
| NN-02 | CR-032 | Cao | Bấm nhóm: tích sẵn, cộng dồn nhóm thứ hai, lưu theo định mức chung | Nhóm Quần bò có 1 NVL đã xóa; nhóm Áo | Bấm Quần bò, rồi Áo, Lưu | Quần bò tích 3; thêm Áo thành 4, không trùng; số lượng theo định mức chung 2 |
| NN-03 | CR-032 | Cao | Tạo, sửa, xóa nhóm mà không mất phần đang nhập | Chưa có nhóm | Tích KHUY, KHOA; Tạo nhóm Quần bò; tạo trùng tên; sửa thêm CHI; xóa | Nhóm có đúng NVL; trùng tên bị báo; xóa nhóm không đổi định mức, không mất ô đang tích |
| NN-04 | CR-032, CR-008 | Cao | Sao lưu, xóa toàn bộ rồi khôi phục giữ nhóm phụ kiện và giá riêng chi nhánh | Có 2 nhóm, 1 giá riêng | Sao lưu; xóa toàn bộ; khôi phục | Hai nhóm và giá riêng còn đủ |

## NVL trừ lúc giao may, giao hoàn thiện; hai ô tích ở mã NVL; số lô giặt (CR-068)

File `test/ui/z-nvlgiao.mjs`, 0 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |


## Quyền tách ra, vai trò Quản lý sản xuất, Kế toán (CR-031)

File `test/ui/z-quyen.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| QS-01 | CR-031 | Cao | Admin tạo tài khoản Quản lý sản xuất, Kế toán ở màn Nhân viên; mở ra thấy đúng quyền mẫu | Admin ở màn Nhân viên | Tạo hai tài khoản bằng hộp Tạo tài khoản, mở từng người | Có đủ hai vai trò; Kế toán không có ô Rút tiền; quyền tích đúng mẫu |
| QS-02 | CR-031 | Cao | Quản lý sản xuất: mở được Vải, NVL, sản xuất; không có Khách, Đơn hàng, Báo cáo, Kết sổ, Bán hàng | Đăng nhập tài khoản Quản lý sản xuất | Xem trang chủ, mở NVL | Đúng các mục |
| QS-03 | CR-031 | Cao | Kế toán: có Khách, Báo cáo, Kết sổ, Tồn quỹ, ghi chi phí; không mở được kiểm kê, tạo NVL | Đăng nhập tài khoản Kế toán | Xem trang chủ, Kết sổ, Tồn quỹ, form chi phí; mở kiểm kê, tạo NVL | Phần tiền mở được, phần kho báo chưa được cấp quyền |
| QS-04 | CR-031 | Cao | Không có quyền Sửa giá bán: ô giá trên phiếu bán khóa, bán đúng giá tự điền vẫn được | Nhân viên bán hàng bị tắt Sửa giá bán | Mở phiếu bán AO-01, bấm vào ô giá | Ô giá chỉ đọc, có câu báo; nhân viên có quyền thì sửa được |

## Quyền, tài khoản, giao diện của chi nhánh như cửa hàng chính (CR-043, docs/spec/04 mục 4.1)

File `test/ui/z-quyencn.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| CQ-01 | CR-043 | Cao | Chủ shop tạo tài khoản ngay trong màn chi nhánh, chi nhánh đã chọn sẵn; danh sách quyền chỉ còn mục của chi nhánh, lưu không mất quyền đang ẩn | Chi nhánh Q1, Q2 | Mở Cửa hàng Q1 → + Tạo tài khoản; vào Nhân viên mở tài khoản đó, tắt Kiểm kê rồi lưu | Tài khoản thuộc Q1; không có mục sản xuất, vải; quyền ẩn giữ nguyên |
| CQ-02 | CR-043 | Cao | Nhân viên chi nhánh chỉ có quyền Bán hàng: không có nút sửa, hủy phiếu, thu nợ, xóa khoản thu, khách trả | Nhân viên Bán hàng gán vào Q1, tắt sửa, hủy, thu tiền | Mở trang chủ, một phiếu bán, khách, mục Thanh toán | Chỉ có nút theo quyền; phiếu bán vẫn lập được |
| CQ-03 | CR-043 | Cao | Màn chi nhánh như cửa hàng chính: ô việc có biểu tượng, form phiếu cả trang, đổi loại phiếu và menu ngay trên form | Tài khoản Cửa hàng chi nhánh Q1 | Bấm Bán hàng, đổi sang Khách trả, thêm mã rồi bấm Đơn hàng | Form chiếm cả trang, không ràng buộc chọn chi nhánh; đang soạn dở thì hỏi trước khi rời |
| CQ-05 | CR-043 | Vừa | Form phiếu chi nhánh: thông báo nổi không che nút Tiếp tục; máy tính thì menu ở trên đầu, điện thoại ở dưới | Admin mở phiếu bán của Q1 | Hiện thông báo rồi kéo tới nút Tiếp tục | Bấm được nút; menu đúng chỗ |
| CQ-04 | CR-043 | Vừa | Chưa có chi nhánh nào: vai trò Cửa hàng chi nhánh vẫn hiện, có lời nhắc tạo chi nhánh trước | Shop chưa có chi nhánh | Nhân viên → Tạo tài khoản → chọn Cửa hàng chi nhánh | Nhắc tạo chi nhánh trước |

## Chi nhánh như cửa hàng riêng (CR-009, docs/spec/04 mục 4.1)

File `test/ui/z-rieng.mjs`, 0 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |


## Nhân viên giao tìm mã, xem tồn và vị trí, lập phiếu sắp hàng không giá (CR-027)

File `test/ui/z-sapgiao.mjs`, 7 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SG-01 | CR-027 điều 1, 7 | Cao | Nhân viên giao tìm mã: thấy số còn ở cửa hàng chính, chi nhánh, đang chuyển và vị trí; không thấy giá, không sửa được | AO-01 còn 30 ở cửa hàng chính (để Kệ 3), 3 ở Q1 (Tủ kính) | Nhân viên giao mở trang việc → Tìm mã → gõ “ao 01 den” → bấm AO-01 | Hiện 30 cái cửa hàng chính, Q1 3 cái, vị trí Kệ 3 và Q1: Tủ kính; không có giá, không có ô nhập; số khớp app |
| SG-02 | CR-027 điều 2, 3 | Cao | Lập phiếu sắp hàng không giá; vượt số còn thì cảnh báo vẫn lưu; trang chủ của chủ shop hiện thanh báo ngay | Chủ shop đang mở trang chủ | Nhân viên giao → Sắp hàng → + Phiếu sắp hàng → Online, khách Khách Một, AO-01 Đen S 12, Trắng M 1 → Lưu | Báo không đủ hàng nhưng lưu được; phiếu không có giá, kho không đổi; trang chủ hiện “Có 1 phiếu sắp hàng chờ duyệt”, bấm vào mở danh sách |
| SG-03 | CR-027 điều 4, 5, 6 | Cao | Người có quyền chuyển thành phiếu bán; trang việc báo “đã thành phiếu bán”, phiếu không sửa, hủy được nữa | Nhân viên giao đã lập phiếu sắp hàng AO-01 Đen S 2 | Chủ shop đánh dấu phiếu đã chuyển thành phiếu bán; xem trang việc; gọi thẳng API sửa phiếu | Trang việc hiện câu báo và nhãn Đã thành phiếu bán, không còn nút Sửa, Hủy; server trả 409 |
| SG-04 | CR-027 điều 6 | Cao | Khi còn chờ duyệt, người lập sửa hoặc hủy được phiếu của mình; app cập nhật ngay | Nhân viên giao đã lập phiếu AO-01 Đen S 2 | Bấm Sửa → đổi thành 5 → Lưu thay đổi; bấm Hủy phiếu → đồng ý | App thấy số 5 rồi phiếu biến mất; trang việc ghi Đã hủy; nhật ký hủy, xóa có phiếu này |
| SG-05 | CR-027 điều 7 | Cao | Quyền “Lập phiếu sắp hàng” của Nhân viên giao ở màn Nhân viên: mặc định bật, tắt thì trang việc ẩn nút, server chặn | Tài khoản giao1 mới tạo | Admin mở giao1 → bỏ tích Lập phiếu sắp hàng → Lưu quyền | Lúc đầu ô được tích; sau khi tắt, trang việc không còn nút + Phiếu sắp hàng, gọi API bị 403 |
| SG-06 | CR-027 (bố cục) | Vừa | Điện thoại 360: phần tìm mã và form phiếu sắp hàng không tràn ngang, ô số đủ to để bấm | Màn rộng 360 | Mở Tìm mã, xem AO-01; mở + Phiếu sắp hàng, thêm AO-01 | Không cuộn ngang trang; ô số cao ít nhất 40px |
| SG-07 | CR-027 (soát lại) | Cao | Đang gõ tìm mã, đang tìm khách mà số tồn đổi ở máy khác: ô đang dùng không bị thay, khách vừa chọn còn nguyên | Nhân viên giao đang soạn phiếu, vừa chọn Khách Một, ô chọn khách còn đang được chọn | Chủ shop đổi số tồn AO-01; nhân viên gõ tiếp ở ô Tìm mã | Ô chọn khách vẫn là ô cũ, vẫn ghi Khách Một; gõ “ao” ra kết quả mà ô tìm không bị dựng lại; rời ô thì số còn mới hiện ra |

## CR-047: màn bán, nhập luôn hiện đủ màu, size; màu ở SL tổng thì bán, nhập theo size, kho tính vào SL tổng. CR-046: duyệt phiếu sắp hàng giữ đủ số

File `test/ui/z-sltong.mjs`, 10 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SLT-01 | CR-047, BR-PH-05 | Cao | Bán theo size khi màu còn ở SL tổng | Đen SL tổng 30 | Bán Đen S 3, M 2; khách trả lại S 1 | Phiếu ghi đúng size, SL tổng còn 25; khách trả thì 26 |
| SLT-02 | CR-047 | Cao | Nhập theo size: màu ở SL tổng cộng vào tổng, màu đã chia size cộng đúng size | Đen SL tổng 30, Trắng S 12 | Nhập Đen M 5, Trắng M 4 | Đen SL tổng 35; Trắng S 12, M 4 |
| SLT-03out | CR-047 | Cao | Màn bán: đủ màu, đủ size, nút − + bấm được, vừa điện thoại 360 | Đen SL tổng 30; Trắng S 12; Be hết hàng | Mở màn bán, bấm + ở Đen S hai lần, − một lần | Mọi size hiện và mở; ô Đen S là 1 |
| SLT-03in | CR-047 | Cao | Màn nhập: đủ màu, đủ size, nút − + bấm được, vừa điện thoại 360 | Đen SL tổng 30; Trắng S 12; Be hết hàng | Mở màn nhập, bấm + ở Đen S hai lần, − một lần | Mọi size hiện và mở; ô Đen S là 1 |
| SLT-04 | CR-046 | Cao | Duyệt phiếu sắp hàng: số nhân viên điền còn nguyên | Đen SL tổng 30, phiếu sắp Đen S 2, M 3, Trắng S 4 | Mở phiếu, Chuyển thành phiếu bán, lưu | Ô có sẵn 2, 3, 4; lưu xong SL tổng 25, Trắng S 8 |
| SLT-05 | CR-046 | Cao | Phiếu sắp theo SL tổng, sau đó màu đã chia size: không mất số, báo rõ | Phiếu sắp Đen SL tổng 5, kho Đen S 10 | Chuyển thành phiếu bán | Số 5 còn ở ô SL tổng, sửa được; màn kiểm tra báo đã chia size |
| SLT-06 | CR-047 | Cao | Bán vượt SL tổng: báo số còn của SL tổng | Đen SL tổng 30 | Bán S 20, M 15 | Viền đỏ, ghi vượt 5; lưu thì SL tổng −5 |
| SLT-07 | CR-047 | Cao | Chi nhánh bán, khách trả theo size khi màu ở SL tổng | Q1 Đen SL tổng 8 | Bán Đen M 3, khách trả Đen S 1 | SL tổng còn 5 rồi 6; đủ size trên màn |
| SLT-08 | CR-047, CR-004 | Cao | Chuyển sang chi nhánh theo size, mỗi nơi tính theo cách đang để | Kho Đen SL tổng 30, Q1 Đen S 2 | Chuyển Đen S 10, hai bên xác nhận | Kho SL tổng 20, Q1 Đen S 12 |
| SLT-09 | CR-046 | Cao | Máy khác bán cùng mã: ô đang gõ không mất con trỏ, màn không nhảy | Đang gõ số ở màn bán | Máy khác bán Trắng S 2 | Con trỏ, số đang gõ giữ nguyên; số còn thành 10 |

## Sổ công nợ dạng bảng ở giao diện mới (CR-070): số trong bảng phải bằng số app đang tính, chỗ bấm cũ còn nguyên

File `test/ui/z-socai.mjs`, 0 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |


## CR-100: công tắc bớt 3 số cuối của tiền, chỉ đổi chữ đang hiện

File `test/ui/z-sotien.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| ST-01a | CR-100 | Cao | Bật bớt 3 số cuối: không màn nào còn số tiền dài; tắt thì chữ về đúng như trước (cũ) | Shop có đủ mua bán, sản xuất, vải, chi nhánh | Quét mọi màn khi tắt, bật, tắt lại | Bật: chỉ còn dạng k; tắt: y như đầu |
| ST-01b | CR-100 | Cao | Bật bớt 3 số cuối: không màn nào còn số tiền dài; tắt thì chữ về đúng như trước (moi) | Shop có đủ mua bán, sản xuất, vải, chi nhánh | Quét mọi màn khi tắt, bật, tắt lại | Bật: chỉ còn dạng k; tắt: y như đầu |
| ST-02 | CR-100 | Cao | Bật rồi: Excel, PDF, tem vẫn ghi số đầy đủ; xuất xong màn hình lại gọn | Đã bật bớt 3 số cuối | Đơn hàng: xuất Excel; Báo cáo: xuất PDF; dựng tem | File ghi đủ số, màn hình vẫn dạng k |
| ST-03 | CR-100 | Cao | Bật rồi bán hàng: tiền ghi xuống, công nợ, nhật ký giống hệt lúc tắt; hộp hỏi xác nhận ghi số đầy đủ | Cùng một phiếu bán, một lần tắt một lần bật | Bán 3 cái 200.000, trả 500.000, hai lần; lúc bật gõ 200 và 500 | Hai phiếu như nhau, chỉ khác chữ trên màn hình |
| ST-04 | CR-100 | Cao | Bật ở Cài đặt, lưu: tài khoản chi nhánh thấy ngay; bấm lại thì hiện đủ; nhân viên không đổi được | Chủ shop và tài khoản chi nhánh cùng mở app | Chủ shop bật, rồi tắt | Máy chi nhánh đổi theo, không cần tải lại |
| ST-05 | CR-113 | Cao | Bật bớt 3 số cuối: gõ giá 150 là 150.000, có chữ k; gõ lẻ, xóa lùi, gõ nhiều số đều đúng; phiếu ghi đủ số; sửa phiếu cũ mở đúng giá | Đã bật bớt 3 số cuối | Bán 3 cái: gõ giá, gõ tiền trả bằng bàn phím; lưu; mở sửa; tắt công tắc | Giá 150.000, trả 300.500; sửa thấy đúng giá; tắt thì ô hiện đủ số |
| ST-06 | CR-113 | Cao | Bật rồi nhập vải: giá tệ, tỷ giá, số mét, số kg gõ như cũ; cước, tiền trả gõ theo nghìn; đổi tệ sang đồng thì ô giá đổi theo | Đã bật, có vải V1 | Giá 12 tệ × 3550, cước 20 kg × 25k; đổi sang đồng, gõ 45 | Giá 12 tệ giữ nguyên; cước 500.000; giá đồng 45.000 |
| ST-07 | CR-113 | Cao | Bật rồi sửa mã hàng, ghi chi phí: ô có sẵn số mở ra đúng, lưu lại không đổi; dán số đầy đủ thì hiểu là số đầy đủ | AO-01 giá lẻ 185.500 | Mở sửa mã, lưu không đổi; gõ giá 200; dán 1.250.000 đ vào ô tiền | Giữ 185.500; rồi 200.000; dán ra 1.250.000 |
| ST-08 | CR-113 | Cao | Tắt bớt 3 số cuối: ô tiền gõ đủ số như cũ, không có chữ k | Chưa bật | Bán, gõ giá 150000 | 150.000, không có k |

## CR-101: sửa phiếu báo cắt đã lưu bằng chính màn báo cắt

File `test/ui/z-suacat.mjs`, 4 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SC-01a | CR-101 | Cao | Cắt rồi sửa phiếu thì mọi số giống hệt cắt đúng ngay từ đầu (giao diện cũ) | Phiếu cắt đã lưu Đen 98, Trắng 50, vải thừa cộng lại kho | Mở phiếu, Sửa phiếu: Đen 100, Trắng 55, vải thừa ghi hao hụt; so với shop khác cắt thẳng 100 và 55 | Phiếu, vải, hao hụt, tồn, định mức giống nhau từng trường; phiếu giữ ngày, người lập |
| SC-01b | CR-101 | Cao | Cắt rồi sửa phiếu thì mọi số giống hệt cắt đúng ngay từ đầu (moi) | Phiếu cắt đã lưu Đen 98, Trắng 50, vải thừa cộng lại kho | Mở phiếu, Sửa phiếu: Đen 100, Trắng 55, vải thừa ghi hao hụt; so với shop khác cắt thẳng 100 và 55 | Phiếu, vải, hao hụt, tồn, định mức giống nhau từng trường; phiếu giữ ngày, người lập |
| SC-02 | CR-101 | Cao | Ai được sửa: người khác không thấy nút, gọi thẳng server cũng bị chặn; thiếu mật mã thì không lưu; hàng đã giao thì báo rõ | Phiếu cắt do thủ kho lập, đã giao may 90 cái Đen | Nhân viên cắt gọi API; chủ shop sửa Đen xuống 80 | 403, 428, báo phải từ 90 cái |
| SC-03 | CR-101 | Cao | Chọn nhầm mã vải, hàng đã nhập kho và đã bán rồi mới sửa phiếu cắt: vải, giá vốn hàng đã bán, hàng còn, lãi đều về đúng | Phiếu cắt nhầm vải V1; 60 cái đã nhập kho, 30 cái đã bán | Sửa phiếu sang vải V2, đổi cả số lượng; so với shop khác cắt đúng V2 ngay từ đầu | V1 về lại 360 m; giá vốn hàng đã bán, hàng tồn, hàng dở dang, lãi giống hệt cắt đúng từ đầu |

## Sửa phiếu: một câu báo thay đổi trước khi lưu, bù kho hay không, báo ngày đã chốt sổ (CR-107)

File `test/ui/z-suaphieu.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SPH-01 | CR-107 | Cao | Sửa đơn bán: câu báo thay đổi; bù kho và không bù kho | Kho Đen S 30, bán nợ 10 cái giá 200.000 | Sửa còn 8, bù kho; sửa còn 5, không bù kho; sửa lên 9, không bù kho | Câu báo đúng số nợ, số kho; không bù thì kho giữ nguyên, phần chênh vào hao hụt hoặc thừa; Vốn thực tế khớp lãi sau từng bước |
| SPH-02 | CR-107 | Cao | Sửa đơn: đổi sang mã khác thì bắt buộc bù kho; vượt tồn vẫn hỏi; Quay lại thì không đổi gì | Bán 4 cái AO-01, B02 còn 9 | Đổi mã sang B02; tăng lên 300; mở hộp rồi Quay lại | Đổi mã không có cách thứ hai, kho AO-01 +4, B02 −4; 300 thì hỏi bán âm kho |
| SPH-03 | CR-107 | Cao | Ngày đã chốt sổ: sửa, hủy đơn đều báo | Bán hôm nay, đã chốt sổ hôm nay | Sửa đơn; hủy đơn | Cả hai hộp có dòng Ngày … đã chốt sổ; ngày chưa chốt thì không có |
| SPH-04 | CR-107 | Cao | Chi nhánh: câu báo, bù kho và không bù kho | Chi nhánh có 10, bán nợ 3 | Sửa còn 1 bù kho; sửa lên 4 không bù kho; sửa còn 2 không bù kho | Câu báo có tên chi nhánh; kho chi nhánh chỉ đổi khi bù; có phiếu nhập khác, xuất khác đi kèm |
| SPH-05 | CR-107 | Cao | Sửa phiếu mua NVL: câu báo nợ, tồn | Mua chỉ 50 × 30.000 nợ | Sửa còn 40 | Câu có 50 → 40, NCC bớt nợ 300.000, kho −10 |

## CR-046: mã sai định dạng báo đúng ký tự sai; mã vải chưa có số lượng sửa được đủ ô như lúc tạo

File `test/ui/z-suavai.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| SVM-01 | CR-046 | Cao | Tạo mã vải có dấu, khoảng trắng: chỉ rõ ký tự sai, gợi ý mã đúng |  | Màn Vải, + Tạo mã vải, gõ VẢI ĐỎ; bấm gợi ý; Tạo mã vải | Báo khoảng trắng, Ả, Đ, Ỏ và khóa nút; gợi ý VAI-DO; lưu được; không báo mất mạng |
| SVM-02 | CR-046 | Cao | Mã hàng có dấu cũng báo đúng nguyên nhân |  | Form tạo mã, gõ ÁO/1 | Báo Á và /, gợi ý AO-1 |
| SVM-03 | CR-046 | Cao | Mã vải chưa có số lượng: sửa mã, màu, khổ, gam, giá | V1 tồn 0, chưa có phiếu | Sửa mã vải: V1 → V9, màu Đen, Be, khổ 1,5, gam 200, giá 45.500; Lưu | Có V9 đúng số, V1 hết; tên giữ nguyên |
| SVM-04 | CR-046 | Cao | Mã vải đã có số lượng, hoặc nằm trong định mức | V2 còn 10 m; V3 nằm trong định mức AO-01 | Mở Sửa mã vải của V2, V3; sửa màu V3 | V2 chỉ có các ô cũ và lời giải thích; V3 khóa ô mã, đổi màu lưu được, định mức giữ nguyên |
| SVM-05 | CR-046 | TB | Đổi sang mã đã có hoặc mã sai định dạng thì không lưu |  | V1 → V2; V1 → V Ả | Báo đúng lý do, dữ liệu giữ nguyên |

## Tạo mã vải không cần nhập lô (CR-026), tồn đầu kỳ ngay ở form tạo mã vải, NVL, xưởng (CR-030)

File `test/ui/z-taoma.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TM-01 | CR-026 | Cao | Tạo mã vải để trống số lượng | Có NCC Vải | Màn Vải, + Tạo mã vải: V05, màu Đen, Be, không điền cây; Tạo mã vải | Có mã V05 tồn 0; không có phiếu nhập, không nợ, không có dòng đầu kỳ; mở chi tiết V05 |
| TM-02 | CR-026, CR-030 | Cao | Tạo mã vải có số cây, chưa chọn NCC: tồn đầu kỳ, giữ độ dài từng cây |  | V06 Đen 2 cây 60, 40,5 m; Be 1 cây 20 m; giá 40.000 | Tồn 120,5; không phiếu nhập, không nợ; Vốn ban đầu +4.820.000; ba cây đúng độ dài; có dòng ở màn Nhập tồn đầu kỳ |
| TM-03 | CR-026, CR-030 | Cao | Chọn NCC thì là hàng mua, tự chọn lại Tồn đầu kỳ thì không ghi nợ | Có NCC Vải | V07 100 m giá 40.000, NCC Vải, lưu; V08 như vậy nhưng bấm Tồn đầu kỳ | V07 ra phiếu nhập, nợ 4.000.000; V08 không đổi nợ |
| TM-04 | CR-026, CR-006 A | Cao | Mã vải trùng bị khóa; form Nhập vải vẫn nhập thêm được mã cũ | Đã có V1 | Tạo mã vải gõ v1; mở + Nhập vải gõ V1 | Tạo mã: báo đã có, khóa nút. Nhập vải: không khóa |
| TM-05 | CR-030 | Cao | Tạo NVL có tồn đầu kỳ: tính vào Vốn ban đầu, giữ quy đổi |  | CUC: 1 hộp = 100 cái, 50.000/hộp, tồn đầu kỳ 3 hộp, báo khi còn 50 | Tồn 300 cái giá 500; Vốn ban đầu +150.000, chênh lệch vốn không đổi |
| TM-06 | CR-030 | Cao | Thêm xưởng kèm hàng đang giữ | AO-01 có định mức | Thêm nhà may Xưởng Hòa, AO-01 Đen 40; thêm Xưởng Bình không có hàng | Xưởng Hòa giữ 40, giá trị 65.000 một cái, không nợ công; Xưởng Bình tạo như cũ |

## Thanh toán từng khoản chi phí, ngày trả, lịch sử trả (CR-076): quỹ trừ theo ngày trả, lãi lỗ theo ngày của khoản chi

File `test/ui/z-thanhtoan.mjs`, 7 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TTC-01 | CR-076 | Cao | Ghi bù chi phí tháng trước, đã trả: quỹ và lãi lỗ tháng trước cùng tự cập nhật | Quỹ 20.000.000 từ đầu tháng trước | Ghi chi phí 3.000.000, ngày 10 tháng trước, Đã thanh toán | Ô Ngày trả tự theo ngày của khoản chi; quỹ cuối tháng trước và hôm nay đều giảm 3.000.000; chi phí tháng trước tăng 3.000.000 |
| TTC-02 | CR-076 | Cao | Chi phí tháng trước, hôm nay mới trả: quỹ trừ vào hôm nay, lãi lỗ vẫn tháng trước | Khoản 2.000.000 tháng trước, chưa trả | Bấm Thanh toán ngay trên dòng, xác nhận | Dòng hiện Đã trả kèm ngày hôm nay; quỹ cuối tháng trước không đổi, quỹ nay giảm 2.000.000; chi phí tháng trước không đổi |
| TTC-03 | CR-076 | Cao | Lọc Chưa trả, Lịch sử trả; hủy lần trả phải có mật mã và lý do | Một khoản chưa trả từ tháng trước, một khoản đã trả | Xem tháng này → Chưa trả → Lịch sử trả → mở khoản → Hủy lần trả | Chưa trả hiện cả khoản tháng cũ; lịch sử có người trả, hình thức; hủy hỏi mật mã, xong khoản về chưa trả, tiền về quỹ |
| TTC-04 | CR-076 | Cao | Mục Chi phí của chi nhánh: trả ngay trên dòng, lọc được, xong quay lại đúng chi nhánh | Chi nhánh Q1 có khoản chưa trả tháng trước, cửa hàng chính cũng có | Q1 → Chi phí → Chưa trả → Thanh toán → Lịch sử trả | Chỉ thấy khoản của Q1; trả xong về mục Chi phí của Q1; khoản cửa hàng chính không đổi |
| TTC-05 | CR-076 | Vừa | Đã chốt sổ rồi ghi bù: bản chốt giữ nguyên, danh sách hiện số sổ nay | Ngày 15 tháng trước đã chốt 20.000.000; sau đó ghi bù 1.000.000 đã trả ngày 10 | Kết sổ → Các ngày đã chốt | Vẫn 20.000.000, kèm nay 19.000.000 |
| TTC-06 | CR-076 | Cao | Khoản trả ở chỗ khác không hủy ở đây; người chỉ xem không có nút | Phí vận chuyển đã trả, khoản ứng lương; nhân viên chỉ có quyền xem | Chủ shop mở từng khoản; nhân viên mở danh sách | Không có nút Hủy lần trả ở hai khoản đó; nhân viên không có nút Thanh toán |
| TTC-07 | CR-076 | Cao | Nút hủy theo từng loại khoản; sửa ngày trả, file Excel có trạng thái | Phí vận chuyển đã trả, ứng lương, khoản thường đã trả hôm nay cho tháng trước | Xem nút hủy; sửa khoản thường, đổi Ngày trả về tháng trước | Chỉ khoản thường có nút hủy; quỹ cuối tháng trước giảm theo ngày trả mới; Excel có cột Trạng thái, Ngày trả |

## CR-060: mục Theo dõi vải ở cuối trang chủ, trang chi tiết mã vải

File `test/ui/z-theovai.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TV-01 | CR-060 | Cao | Cuối trang chủ có mục Theo dõi vải: tổng số, từng mã, màu sắp hết tô đỏ | V1 còn 100 m (Đen 80, Be 20; báo hết ≤ 25), V2 hết, V3 còn 60 m | Mở trang chủ, xem cuối trang | 3 mã, 160 m, giá trị 9.400.000 đ, 1 màu sắp hết; nằm dưới Chi tiết hàng tồn kho; không tràn ngang |
| TV-02 | CR-060 | Cao | Tìm, lọc, sắp xếp mã vải | Như TV-01 | Gõ lua; lọc Hết, Sắp hết; xếp Tồn nhiều | Đúng mã; ô tìm không mất con trỏ khi đang gõ |
| TV-03 | CR-060 | Cao | Bấm vào mã: đủ thẻ Tồn, Nhập, Đã dùng, Mã hàng, Chờ cắt | V1 nhập 130 m, cắt AO-01 20 cái hết 28 m, kiểm kê thiếu 2 m; phiếu chờ cắt 60 cái × 1,5 m | Bấm V1, xem từng thẻ | Số khớp phiếu; chờ cắt cần 90 m, màu Đen thiếu 10 m |
| TV-04 | CR-060 | Cao | Nút nhanh ở chi tiết mã vải mở đúng màn, đúng mã vải; quay lại giữ thẻ đang xem | — | V3: Nhập thêm, Kiểm kê, Trả NCC hoặc bán | Mỗi nút mở đúng màn với V3 |
| TV-05 | CR-060 | Cao | Vừa nhập, vừa dùng vải thì mục tự cập nhật; bản in có đủ mọi thẻ | Đang ở trang chủ | Máy khác ghi thêm 1 lần nhập 40 m cho V2 | Thẻ V2 tự lên 40 m |
| TV-06 | CR-060 | Cao | Người không xem được nguyên vật liệu thì không thấy mục này | Tắt quyền xem NVL | Mở trang chủ | Không có mục Theo dõi vải |

## Ô Tìm kiếm gõ ngay trên thanh, Ứng dụng hay dùng trên thanh xanh (CR-073)

File `test/ui/z-timkiem.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TIM-01a | CR-073 | Cao | Bấm Tìm kiếm là gõ được ngay trên thanh, kết quả hiện bên dưới, không sang trò chuyện AI (phone) | Trang chủ | Bấm Tìm kiếm; gõ AO-01; bấm kết quả | Ô gõ ở sát mép trên, con trỏ trong ô; bấm mở mã AO-01 |
| TIM-01b | CR-073 | Cao | Bấm Tìm kiếm là gõ được ngay trên thanh, kết quả hiện bên dưới, không sang trò chuyện AI (pc) | Trang chủ | Bấm Tìm kiếm; gõ AO-01; bấm kết quả | Ô gõ ở sát mép trên, con trỏ trong ô; bấm mở mã AO-01 |
| TIM-02 | CR-073 | Cao | Ô trống liệt kê mọi mục mở được; “tồn kho đầu kỳ” và các mục mới đều tìm thấy, bấm mở đúng | Admin | Gõ từng tên, bấm | Có nút, mở đúng chỗ, không báo lỗi |
| TIM-03 | CR-073 | Cao | Đóng bằng nút, Esc, phím Quay lại của điện thoại; Hỏi AI chuyển câu đang gõ sang trò chuyện; đang làm phiếu dở thì hỏi trước | Trang chủ, rồi phiếu bán đang soạn | Mở, đóng bằng từng cách; gõ câu lạ rồi Enter; soạn phiếu, tìm màn khác | Không mất phiếu khi chọn ở lại |
| TIM-04 | CR-073 | Cao | Nhân viên chỉ tìm thấy mục trong quyền của mình | Nhân viên chỉ bán hàng | Mở tìm kiếm, xem danh sách; gõ tồn quỹ, sao lưu, tồn đầu kỳ | Không ra mục ngoài quyền |
| TIM-05 | CR-073 | Cao | Ứng dụng hay dùng nằm trên thanh xanh cạnh Cài đặt, bấm mở đúng khối | Điện thoại | Bấm nút lưới cạnh Cài đặt | Thấy Zalo, Gmail, Máy tính ngay đầu màn |

## Tìm nhanh trong khung trò chuyện (CR-044, docs/spec/06 mục 6.8)

File `test/ui/z-timnhanh.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TN-01 | CR-044 | Cao | Hỏi AI: gõ Lương, Nvl, Vải hiện nút ngay dưới ô gõ như ảnh mẫu, bấm là vào đúng màn | Hai mã vải, AI chưa bật | Gõ lần lượt ba chữ, bấm nút | Nút đúng tên, nằm dưới ô gõ, không tràn màn; bấm mở đúng màn |
| TN-02 | CR-044 | Cao | Gõ tên dữ liệu đã tạo: công nợ nhà may, khách, NCC, mã hàng, NVL, chi nhánh, nhân viên đều có nút và mở đúng | Shop đủ các loại dữ liệu, có nhân viên tên Nguyễn An | Gõ từng câu, bấm nút đầu | Mở đúng người, đúng mã |
| TN-03 | CR-044 | Cao | Mỗi màn trong danh sách đều mở được, không lỗi (phần 1/3) | Admin | Gõ tên từng màn rồi bấm | Mỗi nút mở ra một màn hoặc một bảng, không báo lỗi |
| TN-08 | CR-044 | Cao | Mỗi màn trong danh sách đều mở được, không lỗi (phần 2/3) | Admin | Gõ tên từng màn rồi bấm | Mỗi nút mở ra một màn hoặc một bảng, không báo lỗi |
| TN-09 | CR-044 | Cao | Mỗi màn trong danh sách đều mở được, không lỗi (phần 3/3) | Admin | Gõ tên từng màn rồi bấm | Mỗi nút mở ra một màn hoặc một bảng, không báo lỗi |
| TN-04 | CR-044 | Cao | Nhân viên chỉ thấy nút trong quyền của mình | Nhân viên chỉ có quyền bán hàng, xem khách, bàn giao | Gõ lương, nvl, vải, nhà may hòa, chi phí, nhân viên, báo cáo; gõ khách chính | Không ra mục ngoài quyền; khách và bán hàng thì ra |
| TN-05 | CR-044 | Cao | Bấm gửi ở Hỏi AI khi AI tắt: có câu trả lời kèm nút; hỏi cách làm thì có nút chỉ đường; không khớp thì chỉ cách gõ | AI chưa bật | Gửi ba câu; tải lại trang | Mỗi câu một trả lời; nút còn sau khi tải lại và vẫn bấm được |
| TN-06 | CR-044 | Cao | Bàn giao: gõ thì hiện nút phía trên ô, gửi rồi nút nằm dưới tin; người xem khác quyền thấy khác nhau; tin viết dở không mất | Admin và nhân viên chỉ xem khách, bàn giao | Admin nhắn câu có khách, nhà may, mã hàng; nhân viên mở Bàn giao | Admin thấy ba nút, nhân viên không thấy nhà may; tin thường không có nút |
| TN-07 | CR-044 | Cao | Tài khoản chi nhánh: chỉ ra dữ liệu và màn của chi nhánh mình, cả ở Hỏi AI lẫn Bàn giao | Cửa hàng chi nhánh Q1 | Gõ khách q1, khách q2, nhà may hòa, vải, bán hàng, báo cáo, AO-01 | Chỉ khách Q1 và màn chi nhánh; bấm mở đúng trong màn chi nhánh |

## Việc đang chờ thành từng dòng trong luồng tin Bàn giao (CR-115, docs/spec/06 mục 6.4)

File `test/ui/z-tinviec.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TVB-01a | CR-115 | Cao | Bàn giao: mỗi việc đang chờ một dòng có giờ, xen đúng thứ tự với tin nhắn, bấm mở thẳng phiếu | 1 phiếu cắt, 1 phiếu trở hàng, 1 phiếu sắp hàng chờ; 2 phiếu đã xong; 2 tin nhắn thường, 1 tin app tự gửi | Mở Bàn giao; bấm từng dòng | 3 dòng việc, không có phiếu đã xong, không có tin trùng; bấm ra đúng phiếu |
| TVB-01b | CR-115 | Cao | Bàn giao: mỗi việc đang chờ một dòng có giờ, xen đúng thứ tự với tin nhắn, bấm mở thẳng phiếu (máy tính) | 1 phiếu cắt, 1 phiếu trở hàng, 1 phiếu sắp hàng chờ; 2 phiếu đã xong; 2 tin nhắn thường, 1 tin app tự gửi | Mở Bàn giao; bấm từng dòng | 3 dòng việc, không có phiếu đã xong, không có tin trùng; bấm ra đúng phiếu |
| TVB-02 | CR-115 | Cao | Phiếu làm xong ở máy khác thì dòng tự ẩn, phiếu mới thì tự hiện, chữ đang gõ còn nguyên | Đang mở Bàn giao, gõ dở tin nhắn | Máy khác báo đã cắt, bán xong phiếu sắp hàng, lập phiếu cắt mới | Chỉ còn phiếu đang chờ |
| TVB-03 | CR-115 | Cao | Nhân viên chỉ thấy việc của quyền mình | Nhân viên chỉ có quyền xem sản xuất và bàn giao | Mở Bàn giao | Chỉ có phiếu cắt; tin về phiếu cắt không lặp |
| TVB-04 | CR-115 | Cao | Bàn giao chi nhánh: phiếu chuyển tới và phiếu sắp hàng của chi nhánh thành dòng; nhận xong thì ẩn, việc sang cửa hàng chính | Chuyển 10 cái sang Q1 | Mở Bàn giao Q1, bấm dòng, chi nhánh xác nhận | Dòng mất ở Q1, hiện ở cửa hàng chính |
| TVB-05 | CR-115 | Cao | Đơn giao chờ xác nhận và phiếu thừa thiếu chưa xác định cũng thành dòng, bấm mở đúng màn | Một đơn giao 4 cái đã giao xong chờ xác nhận; hoàn thiện nhập kho thiếu 3 cái chưa chia trách nhiệm | Mở Bàn giao, bấm từng dòng; chia xong phần thiếu | Hai dòng, đơn giao không lặp với phiếu sắp hàng; chia xong thì dòng mất |

## Tìm mã thì hiện đủ số hàng đang ở từng khâu sản xuất, Tổng thực tế, Chờ cắt để riêng (CR-007)

File `test/ui/z-tong.mjs`, 2 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TG-01 | CR-007 quy tắc 1–8 | Cao | Thẻ mã và chi tiết mã hiện Đang làm (đã cắt chưa giao + công đoạn), Tổng thực tế, Chờ cắt để riêng | Kho chính 30; phiếu cắt 50 đã cắt 48, giao May 20; phiếu cắt chờ 70; một phiếu cắt đã xóa 999 | Gõ AO-01 ở trang chủ → xem thẻ → mở chi tiết mã | Thẻ: Kho 30 · Đang làm 48 · Chờ cắt 70 · Tổng thực tế 78, nhắc 28 đã cắt chưa giao; chi tiết có bảng theo màu cộng đúng, phiếu đã xóa không tính |
| TG-02 | CR-007 nơi hiển thị | Vừa | Ô Gõ mã hàng ở khu sản xuất có dòng gọn; bấm số phiếu cắt mở phiếu | Như TT-01 | Sản xuất → gõ AO-01 ở ô Gõ mã hàng; chi tiết mã → bấm phiếu chờ cắt | Gợi ý có dòng Đang làm 48 · Chờ cắt 70; mở được phiếu cắt |

## Mục 72, 73, 74 của khách (CR-093): ô SL tổng tự cộng size, giá 1 cái trên phiếu chi nhánh, tồn theo màu của cửa hàng chính, màn nơi gia công gọn

File `test/ui/z-tongsize.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TSZ-01 | CR-093 mục 73 | Cao | Bán ở cửa hàng chính: gõ size thì ô tổng tự cộng và khóa, gõ tổng thì khóa size; tồn trừ đúng một lần | Đen S 10, M 12; Trắng SL tổng 30 | Đen S 3, M 2; Trắng gõ tổng 4; lưu | Ô tổng Đen hiện 5; phiếu 9 cái; Đen S 7, M 10; Trắng 26 |
| TSZ-02 | CR-093 mục 73 | Cao | Bán ở chi nhánh: như cửa hàng chính; hộp Kiểm tra và dòng Mã này có giá 1 cái | Q1: Đen S 10, M 12; Trắng SL tổng 30 | Đen S 3, M 2; Trắng gõ tổng 4; giá 200.000; kiểm tra; lưu | Mã này: 9 cái × 200.000 = 1.800.000 đ; bảng có cột Giá 1 cái; tồn trừ đúng một lần |
| TSZ-03 | CR-093 mục 73 | Cao | Chi nhánh bán hai màu hai giá: dòng Mã này ghi từng giá | Q1 Đen S 10, Trắng S 10 | Đen 2 giá 200.000, Trắng 1 giá riêng 250.000 | 2 cái × 200.000 + 1 cái × 250.000 = 650.000 đ |
| TSZ-04 | CR-093 mục 74 | Cao | Thẻ mã ở chi nhánh hiện số từng màu của cửa hàng chính | Cửa hàng chính Đen 22, Trắng 30; Q1 Đen 3 | Mở chi nhánh Q1; bấm vào mã | Thẻ có Chi nhánh: Đen 3 và Cửa hàng chính: Đen 22 · Trắng 30; bên trong có bảng màu, size |
| TSZ-05a | CR-093 mục 72 | Cao | Bấm vào Nhà may chỉ còn tên các nhà, chữ đậm rõ; Trang chủ không lặp hàng cắt ở dòng Nhà may (phone) | Kho cắt 40 cái, Xưởng May cầm 25 | Xem Trang chủ; bấm Nhà may | Dòng Nhà may: 1 phiếu, 25 cái, số đỏ 1; màn chỉ có hai nhà, không có mục chờ giao đến |
| TSZ-05b | CR-093 mục 72 | Cao | Bấm vào Nhà may chỉ còn tên các nhà, chữ đậm rõ; Trang chủ không lặp hàng cắt ở dòng Nhà may (pc) | Kho cắt 40 cái, Xưởng May cầm 25 | Xem Trang chủ; bấm Nhà may | Dòng Nhà may: 1 phiếu, 25 cái, số đỏ 1; màn chỉ có hai nhà, không có mục chờ giao đến |

## Trang chủ, tìm kiếm của cửa hàng chi nhánh giống cửa hàng chính (CR-116, docs/spec/04 mục 4.1d)

File `test/ui/z-trangcn.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TCN-01a | CR-116 | Cao | Nhân viên chi nhánh: Trang chủ giống cửa hàng chính, có ô Tìm kiếm, mục Kho riêng, Danh bạ (điện thoại: danh sách, thanh dưới) | Q1 có đơn bán, 1 phiếu sắp hàng chờ, đã nhập của NCC Hạnh | Đăng nhập | Đủ mục, đúng số, không tràn ngang |
| TCN-01b | CR-116 | Cao | Nhân viên chi nhánh: Trang chủ giống cửa hàng chính, có ô Tìm kiếm, mục Kho riêng, Danh bạ (máy tính: lưới, menu trái) | Q1 có đơn bán, 1 phiếu sắp hàng chờ, đã nhập của NCC Hạnh | Đăng nhập | Đủ mục, đúng số, không tràn ngang |
| TCN-02 | CR-116 | Cao | Bấm từng dòng ở Trang chủ chi nhánh mở đúng màn | Nhân viên Q1, máy tính | Bấm lần lượt | Đúng màn |
| TCN-03 | CR-116 | Cao | Nhân viên chi nhánh tìm kiếm: ra mục, khách, mã, phiếu, NCC, nhà xe của chi nhánh, không ra thứ của nơi khác | Nhân viên Q1 | Gõ nhiều câu, bấm mở | Đủ kết quả, đúng quyền |
| TCN-04 | CR-116 | Cao | Chủ shop đứng ở chi nhánh: cùng bố cục, tìm kiếm ra mục của chi nhánh trước rồi tới mục toàn shop | Chủ shop mở Cửa hàng Q1 | Tìm “bán hàng”, tìm “sản xuất”; về cửa hàng chính tìm lại | Ở Q1 có cả hai; ở cửa hàng chính không có mục Q1 |
| TCN-05 | CR-116 | Cao | Nhân viên chi nhánh ít quyền chỉ thấy dòng mình được làm; Chủ shop trên điện thoại có ô tìm ở Trang chủ chi nhánh | Nhân viên Q1 chỉ có bán hàng, xem đơn | Mở Trang chủ, tìm kiếm | Không có khách nợ, thanh toán, danh bạ |

## Khung trượt không được kéo sang trái, phải (CR-108). Ô ngày trên iPhone rộng hơn khung: Chrome không có bề rộng đó nên ca này ép ô ngày rộng ra để soi.

File `test/ui/z-truot.mjs`, 2 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| TNG-01 | CR-108 | Cao | Mọi khung trượt đứng yên khi kéo ngang, giao diện cũ | Điện thoại 320, 375px | Mở 24 khung: bán và mua NVL, vải, đơn, khách, chi nhánh, chi phí… | Không khung nào kéo ngang được, không có phần nào thò ra ngoài khung |
| TNG-02 | CR-108 | Cao | Mọi khung trượt đứng yên khi kéo ngang, giao diện mới | Điện thoại 320, 375px | Mở 24 khung: bán và mua NVL, vải, đơn, khách, chi nhánh, chi phí… | Không khung nào kéo ngang được, không có phần nào thò ra ngoài khung |

## Phiếu nhập bằng tệ, giá vốn theo tỷ giá thực trả (CR-022)

File `test/ui/z-tygia.mjs`, 7 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| NT-01 | CR-022 | Cao | Nhập vải bằng tệ, trả hai lần: 40.000 → 40.400 → 40.700, hết nợ, đúng quỹ; xóa lần trả thì về như cũ | Có NCC Tệ | Nhập V1 100 m, 10 tệ, tỷ giá 3.500, cước 500.000 trả đủ ngay; trả 400 tệ × 3.600, 600 tệ × 3.550; xóa lần trả 600 tệ | Giá đúng từng bước; quỹ giảm 4.070.000; hết nợ; xóa thì giá 40.400, nợ 2.100.000 |
| NT-02 | CR-022 | Cao | Mua NVL bằng tệ, cước bằng tệ; sửa phiếu đã trả một phần vẫn đúng |  | CUC 200 cái × 5 tệ, tỷ giá 3.500, cước 100 tệ; trả 1.100 tệ × 3.600; mở sửa, đổi ghi chú, lưu | 19.250 → 19.800 một cái; sửa xong giá, nợ không đổi |
| NT-03 | CR-022 | Cao | Nhập hàng bằng tệ, đã bán một phần: lãi ngày bán đổi, tồn đổi, vốn không mất đồng nào | Nhập 100 AO-01 giá 40.000 (1.000 tệ × 3.500, cước 500.000), hôm sau bán 40 giá 90.000 | NCC Một: Trả tiền NCC 1.000 tệ × 3.570 | Giá vốn 40.700; lãi giảm 28.000; giá trị tồn tăng 42.000; chênh lệch vốn chỉ giảm 28.000 |
| NT-04 | CR-022 | Cao | Lập phiếu nhập hàng bằng tệ trên màn hình; phiếu đồng không có gì đổi |  | Phiếu nhập AO-01 Đen S 100, chọn Tệ, 10 tệ, tỷ giá 3.500, cước 500.000; lưu; rồi một phiếu đồng 30.000 | Lưu fx, giá 40.000, nợ 4.000.000; phiếu đồng không có fx |
| NT-05 | CR-022 | Cao | Bán thấp hơn giá vốn: cảnh báo đỏ, vẫn bán được | AO-01 giá vốn 40.000 | Phiếu bán 30.000 rồi đổi 50.000; bỏ quyền xem giá vốn | 30.000 có cảnh báo; 50.000 không; không có quyền thì không thấy |
| NT-06 | CR-022 | Cao | Phiếu vải tệ cũ: trả tệ rồi sửa ghi chú không lệch giá, vải đã dùng không bị tính hai lần | Phiếu vải cũ 100 m × 10 tệ, đã dùng 40 m | Trả 400 tệ × 3.600; mở sửa phiếu, đổi ghi chú, lưu | Giá lô, giá 40 m đã dùng, bình quân đều 40.400; giá gốc giữ nguyên |
| NT-07 | CR-022 | TB | Nhập vải bằng đồng, và vải có cước bằng tệ |  | V1 100 m giá 45.000 đồng; lần nữa 100 m × 10 tệ × 3.500, cước 50 kg × 2 tệ | Phiếu đồng 4.500.000, không có fx; phiếu tệ 3.850.000, cước 100 tệ |

## CR-061: ứng lương, nay ở màn Lương nhân viên (CR-077). Danh sách lương cũ trong settings/expmulti được chuyển lúc khởi động.

File `test/ui/z-ungluong.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| UL-01 | CR-061, CR-077 | Cao | Ứng lương hai lần: bấm Xác nhận là lưu ngay, số còn lại trừ đi, người khác không đổi | Lan lương 7.800.000 | Mở màn lương, ứng 500.000 rồi 1.000.000 | Hai khoản chi đã trả; còn 6.300.000; lịch sử có từng lần; Hoa không đổi |
| UL-02 | CR-061, CR-077 | Cao | Trả lương: chỉ chi phần còn lại, tổng chi phí lương không tính hai lần | Lan đã ứng 1.500.000 theo cách cũ | Bấm Trả lương Lan, xác nhận | Khoản lương 6.300.000, tổng chi 7.800.000; thẻ hiện đã trả, không còn ứng chưa trừ |
| UL-03 | CR-061, CR-077 | Cao | Ứng nhiều hơn lương: số âm màu đỏ, chốt lương không chi thêm, phần âm chuyển kỳ sau | Lan lương 7.800.000, đã ứng 8.100.000 | Chốt lương | Hiện -300.000 đ; khoản lương 0 đ trừ ứng 7.800.000; còn 300.000 ứng chưa trừ |
| UL-04 | CR-061, CR-077 | Cao | Ứng bằng chuyển khoản lưu đúng cách trả; thiếu tiền thì báo, không lưu | — | Xác nhận khi trống; rồi ứng 200.000 bằng chuyển khoản | Lần đầu báo lỗi; lần sau lưu đúng |
| UL-05 | CR-061 | Cao | Khoản ứng đã trừ vào lương thì không xóa được; chưa trừ thì xóa được và lương về đủ | Lan đã trừ, Hoa chưa trừ | Xóa từng khoản ứng | Của Lan bị chặn có lý do; của Hoa xóa được |
| UL-06 | CR-061, CR-009 | Trung bình | Ứng lương của chi nhánh tách riêng cửa hàng chính | Người tên Lan ứng 400.000 ở Gò Vấp | Mở lương cửa hàng chính | Lan ở cửa hàng chính không bị trừ |

## CR-045: chọn vải và định mức ngay ở form tạo mã, mã mới có đủ giá vốn

File `test/ui/z-vaima.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| VM-01 | CR-045 | Cao | Tạo mã có vải chung, vải phụ, vải riêng của màu: giá vốn đủ vải, NVL, công; hàng tồn mang đúng giá vốn | Vải VA 40.000, VB 50.000, LOT 10.000 đ/m; cúc 500 đ | Tạo A01 màu Đen, Trắng; vải chung VA 1,3 + LOT 0,5; màu Trắng VB 1,2; cúc 4; cắt 3.000, may 20.000; tồn 10; Lưu | Vải 61.000 + NVL 2.000 + công 23.000 = 86.000; phiếu tồn đầu, giá vốn mã đều 86.000, không trừ kho vải |
| VM-02 | CR-045 | Cao | Sửa mã: đổi định mức thì giá vốn đổi theo; bỏ hết vải thì mở lại ô giá vốn | A1 đã khai vải, giá vốn 86.000 | Sửa mã, vải chung VA 1,3 → 2; Lưu. Sửa tiếp, bỏ hết vải; Lưu | Trung bình các màu tính lại: 100.000; bỏ vải thì còn NVL |
| VM-03 | CR-045 | Cao | Lập phiếu cắt: tự chọn vải, điền sẵn định mức dự tính đã khai | A1 đã khai vải, chưa cắt lần nào | Cắt hàng, thêm mã A1 | Đủ ba vải; định mức VA 1,3, VB 1,2, LOT 0,5 |
| VM-04 | CR-045 | Cao | Đã có phiếu cắt thật thì giá vốn lấy vải thực tế, không cộng vải khai lúc tạo mã | A1 khai vải 61.000; một phiếu cắt 100 cái dùng 150 m VA | Xem giá thành A1 | Vải thực tế 60.000, tổng 85.000; lưu lại giá thành không mất vải đã khai |
| VM-05 | CR-045 | TB | Thiếu định mức, chỉ có vải phụ thì báo; người không có quyền giá thành không thấy ô vải |  | Chọn VA không gõ mét, Xong; đổi VA thành vải phụ, Xong | Báo rõ thiếu gì, hộp còn mở |
| VM-06 | CR-053 | Cao | NVL khai riêng theo màu, mã đã có phiếu cắt thật: vẫn tính vào giá vốn, lưu Giá thành không mất | A1 dùng cúc 2.000 đ; màu Trắng thêm 4 tem 1.000 đ (trung bình 2.000 đ/cái) | Xem Giá thành A1, sửa cúc 4 → 6, Lưu | Trước khi sửa 87.000 đ, sau khi sửa thêm 1.000 đ; giá vốn mã theo đúng số đó; phần theo màu còn nguyên |
| VM-07 | CR-053 | Cao | NVL khai riêng theo màu, mã chưa cắt lần nào: vẫn tính vào giá vốn, lưu Giá thành không mất | A1 dùng cúc 2.000 đ; màu Trắng thêm 4 tem 1.000 đ (trung bình 2.000 đ/cái) | Xem Giá thành A1, sửa cúc 4 → 6, Lưu | Trước khi sửa 88.000 đ, sau khi sửa thêm 1.000 đ; giá vốn mã theo đúng số đó; phần theo màu còn nguyên |
| VM-08 | CR-053 | Cao | Đổi quy đổi đơn vị NVL: định mức theo màu tính lại cùng định mức chung, giá thành không đổi | Tem mua theo cái, 1.000 đ/cái; A1 màu Trắng dùng 4 cái theo màu | Sửa tem: mua theo cái, dùng theo mảnh, 1 cái = 10 mảnh; Lưu | Định mức theo màu thành 40 mảnh, tồn 9.000 mảnh, giá thành A1 vẫn 88.000 |

## Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B): phí mặc định chưa trả, nợ từng đơn vị, trả chuyến cũ trước

File `test/ui/z-vanchuyen.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| VC-01 | CR-014 B điều 8, 10 | Cao | Phí 200.000 chưa trả: chưa chọn đơn vị thì không lưu; chọn Xe Tùng thì chi phí tăng, Tồn quỹ không đổi, nợ Xe Tùng | Kho tổng 20 cái, có Xe Tùng, Xe Hải | Chuyển 10 cái sang Q1, phí 200.000, không điền Đã trả; lần đầu không chọn đơn vị, lần hai chọn Xe Tùng; hoàn tất | Lần đầu báo chọn đơn vị vận chuyển, không có phiếu; lần hai: chi phí +200.000, Tồn quỹ không đổi, Shop còn nợ đơn vị vận chuyển 200.000 |
| VC-02 | CR-014 B điều 9 | Cao | Phí 200.000 bấm Trả đủ lúc ghi: Tồn quỹ trừ ngay, không có nợ | Kho tổng 20 cái | Chuyển 10 cái sang Q1, phí 200.000, bấm Trả đủ, không chọn đơn vị; hoàn tất | Chi phí +200.000, Tồn quỹ −200.000, không nợ ai |
| VC-03 | CR-014 B điều 8, 11, 12 | Cao | Trả Xe Tùng 150.000 ở màn Đơn vị vận chuyển; nợ Xe Hải không đổi; hủy phiếu thì hết nợ, phần đã trả vẫn là chi phí | Nợ Xe Tùng 200.000 (chuyển Q1), nợ Xe Hải 80.000 | Mở Khách / nhà cung cấp › 🚚 Đơn vị vận chuyển › Xe Tùng › Thanh toán 150.000; rồi hủy phiếu chuyển hàng của Xe Tùng | Sau khi trả: Tồn quỹ −150.000, Xe Tùng còn 50.000, Xe Hải 80.000, chi phí không đổi. Sau khi hủy: hết nợ Xe Tùng; 150.000 đã trả vẫn là chi phí nên Tồn quỹ không đổi; chi phí −50.000 (phần chưa trả) |
| VC-04 | CR-014 B mục Công nợ điều 4, 8 | Cao | Không trả quá số nợ; hủy một lần trả cần mật mã và lý do | Nợ Xe Tùng 200.000 | Thanh toán 300.000; rồi trả 120.000; rồi bấm Hủy lần trả đó | 300.000 bị từ chối, nợ vẫn 200.000; trả 120.000 còn 80.000; hủy xong nợ lại 200.000, Tồn quỹ như ban đầu |
| VC-05 | CR-014 B điều 2, 4; C | Vừa | Phiếu trở hàng cho khách có ô phí shop trả và đơn vị vận chuyển; tên đơn vị vận chuyển trùng thì không lưu | Có Xe Tùng, khách Khách Một | Thêm đơn vị “xe  tùng”; thêm “Xe Tùng 2”. Lập phiếu trở hàng cho Khách Một, phí 30.000, chọn Xe Tùng, lưu | “xe  tùng” báo trùng, nút Lưu khóa; “Xe Tùng 2” lưu được. Phiếu trở hàng lưu phí 30.000, Xe Tùng, chưa trả |
| VC-06 | CR-014 B điều 7 | Cao | Phiếu sắp hàng có phí trở hàng thành phiếu bán: phí vào chi phí, còn nợ Xe Tùng | Phiếu sắp hàng 2 cái cho Khách Một, phí 30.000 Xe Tùng chưa trả | Mở phiếu sắp hàng → chuyển thành phiếu bán → lưu | Có khoản chi 30.000 Vận chuyển trở hàng, chưa trả; nợ Xe Tùng 30.000; công nợ khách chỉ có tiền hàng |
| VC-20a | CR-082 | Cao | Đơn vị vận chuyển: sửa phí từng chuyến, tiền đã trả ngay trên bảng (pc) | Hai chuyến 200.000 và 100.000, đã trả 150.000 | Mở Xe Tùng › Sửa phí, tiền đã trả; chuyến 100.000 thành 130.000, lần trả 150.000 thành 120.000; Lưu | Chi phí 330.000, Tồn quỹ trừ 120.000, nợ 210.000 |
| VC-20b | CR-082 | Cao | Đơn vị vận chuyển: sửa phí từng chuyến, tiền đã trả ngay trên bảng (phone) | Hai chuyến 200.000 và 100.000, đã trả 150.000 | Mở Xe Tùng › Sửa phí, tiền đã trả; chuyến 100.000 thành 130.000, lần trả 150.000 thành 120.000; Lưu | Chi phí 330.000, Tồn quỹ trừ 120.000, nợ 210.000 |

## Việc nhỏ còn lại của CR-001, CR-003, CR-004, CR-029 (24/12/2026)

File `test/ui/z-viecnho.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| VN-01 | CR-003 | Cao | Chủ shop đổi tên cửa hàng trong Cài đặt và lưu được | Tài khoản Chủ shop | Cài đặt → tên cửa hàng → Lưu cài đặt | Báo Đã lưu cài đặt; server có tên mới |
| VN-02 | CR-029 | Cao | Xóa xưởng rồi khôi phục được, đủ thông tin | Xưởng May chưa có phiếu | Xóa xưởng → Phiếu đã hủy, xóa, sửa → Đã xóa → Khôi phục | Xưởng có lại đúng mã, tên, số điện thoại, ghi chú |
| VN-03 | CR-029 | Cao | Xóa rồi khôi phục mã NVL, mã vải, NCC vải NVL | Mã KHUY, vải V9, NCC Khuy chưa phát sinh | Xóa từng thứ rồi khôi phục | Cả ba có lại y như cũ |
| VN-04 | CR-004 | Cao | Mất mạng lúc gửi rồi sửa số: báo phiếu trước đã tới nơi, không thành hai phiếu | Server nhận phiếu 10 cái nhưng trả lời bị mất | Sửa thành 4 cái, gửi lại; quay lại, rồi gửi lần nữa và chọn Gửi thêm | Lần đầu vẫn một phiếu, kho 10; chọn Gửi thêm thì hai phiếu, kho 6 |
| VN-05 | CR-004, CR-001 | Vừa | Xuất PDF phiếu chuyển hàng và lịch sử chỉnh sửa | Một phiếu chuyển 10 cái; mã AO-01 vừa đổi tên | Mở phiếu → Xuất PDF; mở Lịch sử chỉnh sửa → Xuất PDF | Có hai file PDF; mở lịch sử còn nguyên |
| VN-06 | CR-003 | Cao | Chủ shop nhập, sửa được tồn quỹ đầu kỳ; Kế toán chỉ xem; máy nhân viên bán hàng không giữ bảng lương | Tài khoản Chủ shop, Kế toán, Bán hàng; đã lưu bảng lương | Chủ shop: Tồn quỹ → nhập đầu kỳ 5.000.000 tiền mặt, 7.000.000 tài khoản → Lưu; Kế toán mở Tồn quỹ; Bán hàng mở app khi máy còn bản chép bảng lương cũ | Server lưu đúng, Tồn quỹ 12.000.000; Kế toán không có nút nhập, sửa, gọi thẳng server bị từ chối; máy Bán hàng xóa bản chép bảng lương |

## CR-048: người giao ghi vị trí, ẩn phiếu đã xong. CR-049: người cắt tự cắt, phiếu chờ cắt ở chi tiết mã

File `test/ui/z-viectu.mjs`, 5 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| VT-20 | CR-048 | Cao | Nhân viên giao ghi vị trí để hàng của cửa hàng chính, không hỏi mật mã | AO-01 chưa ghi vị trí | Tìm mã AO-01, Ghi vị trí: Kệ 5 tầng 2, Lưu | Mã hàng có loc_main, không trường nào khác đổi; hiện ngay trên trang |
| VT-21 | CR-048 | Cao | Trang người giao chỉ hiện phiếu chưa xong, có nút bật tắt, nhớ theo máy | Hai phiếu sắp hàng: một chờ duyệt, một đã thành phiếu bán | Mở Sắp hàng; bấm Hiện phiếu đã xong; tải lại trang | Đầu tiên chỉ có phiếu chờ; bấm thì đủ hai; tải lại vẫn đủ hai |
| NG-20 | CR-049 | Cao | Người cắt tự cắt hàng trực tiếp, xong là hoàn thành phiếu và trừ vải | Người cắt không có phiếu nào được giao | Cắt hàng trực tiếp, chọn AO-01 màu Đen, Bắt đầu cắt; chọn vải V1 1,2 m, điền 50, xác nhận | Phiếu cắt Đã cắt 50 cái, vải trừ 60 m, không thấy giá |
| NG-21 | CR-049 | Vừa | Người cắt bỏ phiếu tự lập; phiếu đã xong chỉ hiện khi bật | Người cắt có một phiếu đã cắt xong | Tự lập phiếu rồi Bỏ phiếu | Phiếu về Đã xóa, không trừ vải; phiếu đã xong ẩn, bấm thì hiện |
| NG-22 | CR-049 | Cao | Xem mã hàng có mục Phiếu chờ cắt: mở để giao, lập phiếu mới cho mã đó | Phiếu k1 chưa giao ai | Mở AO-01; bấm phiếu chờ cắt; mở lại AO-01, bấm Lập phiếu cắt mã này | Phiếu hiện chưa giao người cắt; mở ra có ô chọn người cắt; màn tạo phiếu đã có sẵn AO-01 |

## Ô vị trí để hàng trên mã hàng, mỗi nơi một ô, sửa không cần mật mã (CR-019)

File `test/ui/z-vitri.mjs`, 9 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| VT-01 | CR-019 điều 1, 2; nghiệm thu 1 | Cao | Cửa hàng chính ghi vị trí cho mã, bấm ra ngoài là lưu, không hỏi mật mã; tải lại vẫn còn | AO-01 chưa có vị trí | Mở AO-01, bấm ô “Ghi vị trí”, gõ “Kệ 3”, bấm ra ngoài; tải lại trang, mở lại AO-01 | Không hỏi mật mã, lý do; ô ghi “Kệ 3” |
| VT-02 | CR-019 điều 3, 4; nghiệm thu 2 | Cao | Chi nhánh có ô vị trí riêng: Q1 ghi “Tủ kính”, cửa hàng chính vẫn là “Kệ 3” | AO-01 ở cửa hàng chính để “Kệ 3”; nhân viên thuộc Q1 | Nhân viên Q1 mở AO-01, gõ “Tủ kính”, bấm ra ngoài | Ô của Q1 lúc đầu trống; lưu vào vị trí Q1; vị trí cửa hàng chính không đổi |
| VT-03 | CR-019 điều 5 | Cao | Hai máy: máy kia tự cập nhật; máy đang gõ dở không bị đè chữ | Máy A, B cùng mở AO-01 | A ghi “Kệ 5”; B bắt đầu gõ “đang gõ”; A ghi “Kệ 6” | B thấy “Kệ 5” không cần tải lại; lúc B đang gõ, chữ của B giữ nguyên |
| VT-04 | CR-019 nghiệm thu 5 | Cao | Mất mạng lúc lưu: báo chưa lưu, chữ vừa gõ còn nguyên | Đang mở AO-01 | Ngắt mạng, gõ “Kệ 7”, bấm ra ngoài | Báo chưa lưu được vị trí; ô vẫn ghi “Kệ 7” |
| VT-05 | CR-019 nghiệm thu 4 | Vừa | Màn rộng 360: ô vị trí nằm dưới ảnh, không che ảnh, không tràn ngang | AO-01 có ảnh, vị trí dài 200 chữ | Mở AO-01 trên màn rộng 360 | Ô vị trí nằm dưới ảnh; trang không cuộn ngang |
| VT-06 | CR-019 điều 2 (soát lại) | Vừa | Đang gõ dở thì đóng thẻ: vẫn lưu; chữ có dấu cách cuối vẫn nhận cập nhật từ máy khác | Máy A, B cùng mở AO-01 | A gõ “Kệ 8 ” (dấu cách cuối), bấm ra ngoài; B ghi “Kệ 9”; A gõ “Kệ 10” rồi đóng thẻ ngay | A thấy “Kệ 9”; sau khi đóng thẻ, server có “Kệ 10” |
| VT-07 | CR-089 | Cao | Ghi thông số cạnh ô vị trí: không hỏi mật mã, hiện ngay ở góc trái trên ảnh, tải lại vẫn còn; xóa chữ thì hết | AO-01 có ảnh, chưa có thông số | Mở AO-01, gõ “Vải: cotton”, “Form rộng” vào ô Thông số, bấm ra ngoài; tải lại; xóa trắng ô | Hai dòng nằm gọn trong ảnh ở góc trái trên, bấm vào vẫn mở ảnh; ô vị trí không đổi; xóa trắng thì ảnh sạch |
| VT-08 | CR-089 | Cao | Mã chưa có ảnh: có thông số thì hiện khung bìa mang mã hàng; nhân viên chi nhánh sửa được, cửa hàng chính thấy ngay | AO-01 chưa có ảnh; nhân viên thuộc Q1 | Nhân viên Q1 ghi thông số; Chủ shop đang mở AO-01 | Hai máy cùng thấy khung bìa có mã AO-01 và thông số |
| VT-09 | CR-089 | Vừa | Màn rộng 360, thông số dài 300 chữ: chữ không tràn khỏi ảnh, trang không cuộn ngang | AO-01 có ảnh, thông số 300 chữ | Mở AO-01 trên màn rộng 360 | Nhãn nằm gọn trong ảnh |

## Xóa công nợ về 0, khôi phục và xóa toàn bộ cần mật khẩu 3 lần, sao lưu do server làm (CR-114, docs/spec/02, 06 mục 6.6)

File `test/ui/z-xoano.mjs`, 6 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| XN-01a | CR-114 | Cao | Xóa hết công nợ: mọi bên về 0, tồn quỹ, kho, phiếu, lãi so với vốn không đổi; hoàn lại thì như cũ | Khách cửa hàng chính, khách chi nhánh, NCC hàng, NCC vải, NCC phụ liệu, xưởng may, xưởng giặt đều còn nợ; một khách trả dư | Cài đặt → Xóa công nợ → tích từng nhóm → Xóa; rồi hoàn lại cả 8 | Các nhóm tách riêng; nợ về 0; số khác đứng yên; hoàn lại đúng số cũ |
| XN-01b | CR-114 | Cao | Xóa hết công nợ (máy tính): mọi bên về 0, tồn quỹ, kho, phiếu, lãi so với vốn không đổi; hoàn lại thì như cũ | Khách cửa hàng chính, khách chi nhánh, NCC hàng, NCC vải, NCC phụ liệu, xưởng may, xưởng giặt đều còn nợ; một khách trả dư | Cài đặt → Xóa công nợ → tích từng nhóm → Xóa; rồi hoàn lại cả 8 | Các nhóm tách riêng; nợ về 0; số khác đứng yên; hoàn lại đúng số cũ |
| XN-02 | CR-114 | Cao | Xóa nợ một khách, một xưởng: sổ nợ có dòng Xóa công nợ, bán và giao tiếp thì chỉ tính nợ mới | Khách Một nợ 550.000, Xưởng May 200.000 | Xóa hai người; mở sổ; bán thêm 100.000 cho Khách Một | Khách Hai và bên khác giữ nguyên; nợ mới đúng 100.000 |
| XN-03 | CR-114 | Cao | Nhân viên thường không thấy nút, gọi thẳng cũng bị chặn; Chủ shop xóa được, phải nhập mật mã | Nhân viên bán hàng | Mở Cài đặt; gọi API | Không có nút, 403, nợ giữ nguyên |
| XN-04 | CR-114 | Cao | Khôi phục theo ngày: gõ mật khẩu 3 lần, sai một lần thì không chạy; ngày không có bản thì báo | Server đã tự sao lưu hôm nay | Xóa một khách; chọn hôm nay → Khôi phục; gõ sai rồi đúng 3 lần | Khách trở lại; ngày khác báo không có bản |
| XN-05 | CR-114 | Vừa | Báo cáo không còn ô Hỏi AI | Mở Báo cáo | Nhìn đầu màn | Không thấy ô |

## Tồn vải hiện cả yard và mét (CR-039 mục 4); tồn đầu kỳ: tìm mã vải, NVL, nhập từng cây theo yard (CR-040)

File `test/ui/z-yard.mjs`, 8 ca.

| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |
| --- | --- | --- | --- | --- | --- | --- |
| YD-01 | CR-039 | Cao | Vải nhập theo yard: từng cây và tổng đều hiện yard, mét | V1 Đen: cây 109 y và 100 y, đã cắt 49,84 m ở cây 109 y | Xem chi tiết mã, Từng cây, Tồn theo màu, Mã vải, bản in | Cây 109 y còn 54,49 y / 49,83 m; tổng 154,49 y / 141,27 m ở mọi màn |
| YD-02 | CR-039 | Cao | Mã có cả vải theo yard và theo mét: tổng yard chỉ tính cây theo yard | Thêm một lô 50 m nhập theo mét | Xem chi tiết V1 và mã V2 chỉ nhập theo mét | 191,27 m (trong đó 154,49 y); V2 chỉ hiện mét |
| YD-03 | CR-039 | TB | Màn chọn cây khi cắt và phiếu cắt hiện yard | Như YD-01 | Mở chọn cây lấy ra cắt; xem phần vải của phiếu cắt | Cây hiện 54,49 y / 49,83 m; phiếu có dòng yard dưới số mét; phiếu cũ không có quy đổi thì giữ nguyên |
| YD-04 | CR-040 | Cao | Tồn đầu kỳ: gõ nhiều cây theo yard, quy đổi sửa được | V1 giá 40.000 | Màu Đen gõ 109 98,5 102; đổi quy đổi 0,9 rồi về 0,9144; Lưu | 3 cây, 309,5 y, 283,01 m; 0,9 ra 278,55 m; lưu xong tồn có đúng 3 cây; Vốn ban đầu +11.320.280 |
| YD-05 | CR-040 | Cao | Chỉ điền tổng mét thì như cũ; xóa số yard thì mở lại ô mét |  | Gõ yard rồi xóa; điền 120 m, 2 cây; Lưu | Hai cây 60 m, không có yard |
| YD-06 | CR-040 | Cao | Gõ sai số yard hoặc quy đổi: báo đúng chỗ sai, không lưu |  | Gõ 109 9a 0; rồi 109 với quy đổi trống | Báo đỏ, bấm Lưu không ghi gì |
| YD-07 | CR-040 | Cao | Tìm mã vải, NVL không dấu; số đã điền vẫn còn | Vải Kaki, Thô đũi; NVL Kẹp tóc, Cúc áo | Điền V1; tìm tho; xóa chữ tìm; sang NVL tìm kep | Lọc đúng mã, số ở V1 còn nguyên và vẫn được lưu |
| YD-08 | CR-040, CR-030 | TB | Form Tạo mã vải nhập theo yard: tồn đầu kỳ giữ số yard |  | Tạo mã V09 theo yard, Đen 100 và 50 y | Hai cây 100 y, 50 y; 137,16 m |
