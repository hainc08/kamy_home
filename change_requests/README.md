# Change request (CR)

Việc chưa làm, đang chờ: [viec-con-lai.md](viec-con-lai.md).

Mỗi yêu cầu thay đổi một file, tên `YYYY-MM-DD-<tên-ngắn>.md`. Từ 19/12/2026 làm và soát thẳng trên nhánh `dev`, không dùng `demo` nữa (xem `AGENTS.md`); cột "Commit demo" chỉ còn cho các CR cũ.

## Bảng tổng

| Mã | Ngày | Nội dung | Commit demo | Spec đã chốt | Trạng thái dev |
| --- | --- | --- | --- | --- | --- |
| [CR-001](2026-12-18-sua-theo-ra-soat.md) | 18/12/2026 | Tồn âm cho nhập + lý do kiểm kê, quyền tồn đầu kỳ, quản lý nhân viên, chặn nhân viên đã xóa, lịch sử thay đổi | 47e585f | Rồi | Đã merge vào dev — c0c059e, 19/12/2026 |
| [CR-002](2026-12-19-lenh-ghim-nut-dinh-kem.md) | 19/12/2026 | Khôi phục lệnh ghim và nút đính kèm ảnh, file ở các ô tìm kiếm | 5f14d8a | Rồi | Đã merge vào dev — f29f121, 19/12/2026 |
| [CR-003](2026-12-19-phan-quyen-tai-khoan.md) | 19/12/2026 | Đăng nhập bằng tài khoản, 3 cấp Admin, Chủ shop, Member; giao việc cắt, giao hàng; trang việc; màn Nhân viên danh sách → chi tiết | Không có (làm thẳng trên dev) | Rồi, 19/12/2026 | Đã merge vào dev — 7756277, 19/12/2026 (chờ test) |
| [CR-004](2026-12-19-chuyen-hang-hai-ben-xac-nhan.md) | 19/12/2026 | Chuyển hàng sang chi nhánh phải được chi nhánh và kho tổng xác nhận, hủy phiếu có lý do và bên kia đồng ý | Không có | Rồi, 20/12/2026 | Đã merge vào dev — 005ed92, 20/12/2026 (chờ test) |
| [CR-005](2026-12-19-mat-ma-ly-do-lich-su-chinh-sua.md) | 19/12/2026 | Sửa, hủy, xóa phải nhập mật mã và lý do; màn Lịch sử chỉnh sửa dưới mục Chi nhánh | Không có | Rồi, 20/12/2026 | Đã merge vào dev — 4276f6c, 20/12/2026 (chờ test) |
| [CR-006](2026-12-19-trung-ma-ton-dau-ky-tim-nhanh.md) | 19/12/2026 | Chặn mã trùng ngay khi gõ; tồn đầu kỳ có khu vực sản xuất và tạo mã mới tại chỗ; gợi ý mã ở trang chủ | Không có | Rồi, 21/12/2026 | Đã merge vào dev — commit 5c47cb9, ngày 21/12/2026 (chờ test) |
| [CR-007](2026-12-19-tim-ma-hien-du-hang-dang-lam.md) | 19/12/2026 | Tìm mã hiện đủ kho chính, chi nhánh, đang chuyển, chờ cắt, đã cắt chưa giao, các công đoạn và tổng thực tế | Không có | Có | **Đã merge vào dev — commit 6bc3d05, ngày 23/12/2026** |
| [CR-008](2026-12-19-tao-ma-tiep-nho-gia-khach.md) | 19/12/2026 | Hỏi tạo mã mới tiếp; nhớ giá bán theo từng khách; giá lẻ, giá buôn riêng cho xưởng và từng chi nhánh | Không có | Có | **Đã merge vào dev — commit 6bc3d05, ngày 23/12/2026** |
| [CR-009](2026-12-19-chi-nhanh-nhu-cua-hang-chinh.md) | 19/12/2026 | Chi nhánh có giao diện như cửa hàng chính; chi phí, lương, báo cáo từng chi nhánh chỉ chủ shop xem; nhập hàng NCC theo ủy quyền; server chỉ gửi dữ liệu của chi nhánh đó | Không có | Rồi | Đã merge vào dev — commit 6f5bd32, 7cbac2f, c824c81, 1909323, ngày 23/12/2026 |
| [CR-010](2026-12-19-xoa-lich-su-thay-doi.md) | 19/12/2026 | Xóa từng mục hoặc xóa tất cả trong Lịch sử thay đổi, Admin và Chủ shop, có mật khẩu bảo mật | Không có | Rồi, 20/12/2026 | Đã merge vào dev — 4276f6c, 20/12/2026 (chờ test) |
| [CR-011](2026-12-20-nguoi-cat-hoan-thanh-phieu.md) | 20/12/2026 | Lưu phiếu cắt phải chọn người cắt; người cắt điền đủ định mức, size, cây vải và tự hoàn thành phiếu, không cần Thủ kho xác nhận | Vải trừ ngay khi người cắt bấm xong | Rồi, 24/12/2026 | Đã merge vào dev — commit a942020, ngày 24/12/2026 |
| [CR-012](2026-12-20-nguoi-giao-hoan-thanh-don.md) | 20/12/2026 | Phiếu trở hàng hiện ngay ở máy người giao; người giao chốt số thực tế hoặc hủy có lý do; chủ shop xác nhận cuối thành đơn bán | Không có | Có | **Đã merge vào dev — commit 058c3f9, ngày 23/12/2026** |
| [CR-014](2026-12-20-tach-tep-khach-chan-trung-ten.md) | 20/12/2026 | Tách riêng tệp khách, NCC, đơn vị vận chuyển của từng nơi, có khách dùng chung; công nợ từng đơn vị vận chuyển; không cho trùng tên | Không có | Chưa | Phần C đã merge vào dev — commit 5c47cb9, ngày 21/12/2026 (chờ test); phần B đã merge vào dev — commit 9f77cb4, ngày 22/12/2026 (Sau khi trả hết nợ giảm đúng bằng nợ vận chuyển); phần A đã merge vào dev — commit c7325ee, ngày 23/12/2026 |
| [CR-015](2026-12-20-muc-phieu-huy-xoa-sua-trong-cai-dat.md) | 20/12/2026 | Mục "Phiếu đã hủy, xóa, sửa" trong Cài đặt: gom một chỗ, tra theo ngày, khôi phục hoặc mở sửa lại | Không có | Cách làm, 20/12/2026 | Đã merge vào dev — commit 6b15e3e, ngày 20/12/2026 (chờ test) |
| [CR-016](2026-12-20-khong-doi-xoa-ma-dung-kinh-doanh.md) | 20/12/2026 | Còn hàng thì không đổi mã; không xóa mã, chỉ dừng kinh doanh; không xóa màu, size còn hàng | Không có | Rồi, 20/12/2026 | Đã merge vào dev — 5815db0, 20/12/2026 (chờ test) |
| [CR-017](2026-12-21-ban-nhap-nhanh-chan-phieu-thieu.md) | 21/12/2026 | Màn bán, nhập thấy hết màu và size trên điện thoại; phiếu thiếu giá, màu, số lượng không xác nhận được, có danh sách phiếu còn thiếu | Không có | Rồi | Đã merge vào dev — commit 10c77f3, ngày 21/12/2026 (chờ test) |
| [CR-018](2026-12-21-doi-chieu-thua-thieu-san-xuat.md) | 21/12/2026 | Đối chiếu thừa, thiếu khi nhập kho: chọn nhà gia công hoặc thợ cắt làm mất, hỏng, thừa để bù số lượng và công nợ; danh sách chung ở công nợ | Không có | Rồi, 24/12/2026 | Đã merge vào dev — commit 0226dff, ngày 24/12/2026 |
| [CR-019](2026-12-21-vi-tri-de-hang.md) | 21/12/2026 | Ô ghi vị trí để hàng trên ảnh mã hàng, mỗi nơi một vị trí, sửa không cần mật mã | Không có | Có | Đã merge vào dev — commit e3aacda, ngày 23/12/2026 |
| [CR-020](2026-12-21-an-cong-doan-khong-dung.md) | 21/12/2026 | Mỗi mã hàng chỉ hiện công đoạn của mã đó, công đoạn khác ẩn sau một nút | Không có | Có | **Đã merge vào dev — commit cc45c9c, ngày 23/12/2026** |
| [CR-021](2026-12-21-bat-buoc-ncc-tra-truoc-vao-von.md) | 21/12/2026 | Nhập vải, NVL, hàng hóa phải ghi nhà cung cấp; tiền trả dư, trả trước tính vào Vốn thực tế | Đổi Vốn thực tế (Sau khi trả hết nợ) bằng đúng số đang trả dư | Rồi | Đã merge vào dev — commit e4981fd, ngày 22/12/2026 |
| [CR-022](2026-12-21-phieu-nhap-te-theo-ty-gia-thanh-toan.md) | 21/12/2026 | Phiếu nhập bằng tệ: nợ theo tệ, mỗi lần trả một tỷ giá, giá vốn theo số thực trả; cảnh báo bán dưới giá vốn | Không có | Có | **Đã merge vào dev — commit 90491b8, ngày 23/12/2026** |
| [CR-023](2026-12-21-bat-tat-quyen-tung-tai-khoan.md) | 21/12/2026 | Admin bật, tắt từng quyền của Chủ shop, mất thật ở app và server; Admin luôn đủ quyền | Không có | Rồi | Đã merge vào dev — commit 97ca6c3, ngày 21/12/2026 (chờ test) |
| [CR-024](2026-12-21-kiem-thu-tong-the.md) | 21/12/2026 | Kiểm thử tổng thể vòng đời doanh nghiệp; tự sửa lỗi nghiêm trọng, liệt kê việc cần chọn | Không có | Rồi (phần lỗi nghiêm trọng) | Đã merge vào dev — commit 8bbef44, ngày 21/12/2026 (phần lỗi nghiêm trọng, đã lên trang dev 22/12/2026); phần còn lại mục 1–7: Đã merge vào dev — commit 0555973, ngày 22/12/2026; hàng hỏng ở xưởng chờ thanh lý (câu 1): Đã merge vào dev — commit 257da87, ngày 22/12/2026 |
| [CR-025](2026-12-22-rut-tien.md) | 22/12/2026 | Rút tiền ra khỏi gian hàng: ghi ở Tồn quỹ, có lịch sử, không trừ vào lãi | Không có | Chưa | Đã merge vào dev — commit 0555973, ngày 22/12/2026 |
| [CR-026](2026-12-22-tao-ma-vai.md) | 22/12/2026 | Nút tạo mã vải ở màn Vải, không cần nhập lô vải | Không có | Có | **Đã merge vào dev — commit 2b46eaa, ngày 23/12/2026** |
| [CR-027](2026-12-22-nhan-vien-giao-sap-hang.md) | 22/12/2026 | Nhân viên giao tìm mã, xem tồn và vị trí, lập phiếu sắp hàng không giá; người có quyền điền giá, chuyển thành phiếu bán | Không có | Rồi | Đã merge vào dev — commit f207a0d, ngày 23/12/2026 |
| [CR-028](2026-12-22-nhan-vien-cat-xac-nhan.md) | 22/12/2026 | Trùng CR-011: nhân viên cắt mở màn cắt hàng như trang chính, tự xác nhận | — | — | **Gộp vào CR-011** |
| [CR-029](2026-12-22-xoa-khi-chua-phat-sinh.md) | 22/12/2026 | Xóa được mọi thứ đã tạo khi tồn, nợ bằng 0 và không còn phiếu hiệu lực; chặn xóa mã NVL còn tồn | Sửa lỗ hổng xóa NVL còn tồn | Chưa | Đã merge vào dev — commit 0555973, ngày 22/12/2026 |
| [CR-030](2026-12-22-ton-dau-ky-khi-tao.md) | 22/12/2026 | Ô tồn đầu kỳ khi tạo mã vải, NVL, xưởng | Không có | Có | **Đã merge vào dev — commit 2b46eaa, ngày 23/12/2026** |
| [CR-031](2026-12-22-ra-soat-vai-tro-quyen.md) | 22/12/2026 | Thêm vai trò Cửa hàng chi nhánh, Quản lý sản xuất, Kế toán; tách quyền vải NVL, giao việc, kiểm kê, giá bán, rút tiền, xóa danh mục | Không có | Rồi | Đã merge vào dev — commit 2607f71, ngày 23/12/2026; vai trò Cửa hàng chi nhánh làm cùng CR-009 |
| [CR-032](2026-12-22-nhom-nvl-hay-dung.md) | 22/12/2026 | Định mức NVL khi tạo mã: NVL hay dùng lên đầu, NVL đã tích dồn lên trên, nhóm phụ kiện (quần bò, áo…) tích sẵn một lần | Không có | Có | **Đã merge vào dev — commit 991f822, ngày 23/12/2026** |
| [CR-033](2026-12-22-khach-le-tra-du.md) | 22/12/2026 | Khách lẻ phải trả đủ tiền mới xác nhận đơn, không có công nợ khách lẻ | Hết khoản trả thiếu bị mất | Rồi | Đã merge vào dev — commit 257da87, ngày 22/12/2026 |
| [CR-034](2026-12-22-ket-so-dem-tien.md) | 22/12/2026 | Kết sổ có ô tiền mặt đếm thực tế, báo thừa thiếu, lưu bản chốt từng ngày | Không có | Rồi | Đã merge vào dev — commit 257da87, ngày 22/12/2026 |
| [CR-035](2026-12-22-bat-ai.md) | 22/12/2026 | Bật AI trên bản web | Không có | Một phần, 24/12/2026 | Đã merge vào dev — commit 6f69b76, ngày 24/12/2026; chờ khóa Cloudflare để thử thật |
| [CR-036](2026-12-22-tu-bu-quy.md) | 22/12/2026 | Trả vượt tiền mặt hoặc tài khoản thì tự trừ sang bên kia trong Tồn quỹ; bỏ các khoản chuyển tiền, vay, cọc, tạm ứng | Đổi phần chia tiền mặt, tài khoản; tổng không đổi | Rồi | Đã merge vào dev — commit 257da87, ngày 22/12/2026 |
| [CR-037](2026-12-23-hai-giao-dien-ban-vai.md) | 23/12/2026 | Cài đặt có dòng Giao diện: Sản xuất quần áo / bán hàng và Bán vải (đưa cả Kamy vải vào), hai bên tách biệt hoàn toàn, một lần đăng nhập | Không có | Rồi | Đã merge vào dev — commit 67837e0, ngày 23/12/2026; còn bật trên trang dev và chuyển dữ liệu |
| [CR-038](2026-12-24-nhap-nhieu-ma-vai-cuoc-kg.md) | 24/12/2026 | Nhập một lúc nhiều mã vải của nhiều nhà cung cấp; dòng cước số kg gom xuống cuối, có dòng cước tổng; báo thừa thiếu kg | Cách chia cước tổng vào giá vốn | Rồi | Đã merge vào dev — commit 97c8f35, ngày 24/12/2026 |
| [CR-039](2026-12-24-vai-theo-yard.md) | 24/12/2026 | Nhập vải theo yard: ô tích "NCC đã nhân quy đổi"; tồn vải hiện cả yard và mét | Tiền vải, giá vốn của phiếu có tích | Rồi | Đã merge vào dev — commit 79ec7c8, 97c8f35, ngày 24/12/2026 |
| [CR-040](2026-12-24-ton-dau-ky-tim-kiem-yard.md) | 24/12/2026 | Tồn đầu kỳ: thanh tìm mã vải, NVL; nhập từng cây theo yard | Không có | Chưa | Đã merge vào dev — commit 79ec7c8, ngày 24/12/2026; chờ khách soát |
| [CR-041](2026-12-24-cong-no-cuoc-nhap-vai-te.md) | 24/12/2026 | Cước nhập vải ghi nợ bên vận chuyển riêng; nợ NCC vải hiện cả tệ và đồng | Tách nợ cước khỏi nợ NCC vải; tổng nợ, giá vốn không đổi | Chưa | Đã merge vào dev — commit 28ac6cc, ngày 24/12/2026; chờ khách soát |
| [CR-042](2026-12-24-giao-hang-bat-buoc-khach.md) | 24/12/2026 | Nhân viên giao lập phiếu sắp hàng phải chọn khách trong danh bạ; người duyệt chỉ còn xem giá đã điền sẵn, ghi thêm chi phí phát sinh | Chi phí phát sinh shop chịu, trừ lãi | Rồi, 24/12/2026 | Đã merge vào dev — commit 18c19c6, ngày 24/12/2026 |
| [CR-043](2026-12-24-uy-quyen-chi-nhanh.md) | 24/12/2026 | Tạo tài khoản ngay ở từng chi nhánh, quyền ở chi nhánh tách như cửa hàng chính, màn chi nhánh cùng kiểu cửa hàng chính | Không đổi công thức | Rồi, 24/12/2026 | Đã merge vào dev — commit de19f3e, ngày 24/12/2026 |
| [CR-044](2026-12-24-tim-nhanh-trong-tro-chuyen.md) | 24/12/2026 | Gõ tên, mã, việc cần làm ở khung trò chuyện thì hiện nút mở thẳng màn đó | Không đổi công thức | Rồi, 24/12/2026 (ảnh mẫu) | Đã merge vào dev — commit 45b3254, ngày 24/12/2026 |
| [CR-045](2026-12-25-vai-luc-tao-ma.md) | 25/12/2026 | Chọn vải, định mức ngay lúc tạo mã; mã mới có đủ giá vốn | Giá vốn ban đầu của mã có khai vải; đã cắt thật thì như cũ | Rồi, 25/12/2026 | Đã merge vào dev — commit eaf94a2, ngày 25/12/2026 |
| [CR-046](2026-12-25-bao-loi-ma-sua-ma-vai.md) | 25/12/2026 | Báo đúng ký tự sai của mã; sửa đủ ô mã vải chưa có số lượng | Không có | Rồi, 25/12/2026 | Đã merge vào dev — commit eaf94a2, ngày 25/12/2026 |
| [CR-047](2026-12-25-ban-nhap-du-o-size.md) | 25/12/2026 | Phiếu bán, nhập luôn hiện đủ ô size; mã chưa chia size trừ vào SL tổng | Tồn theo size; tổng tồn, giá vốn không đổi | Rồi, 25/12/2026 | Đã merge vào dev — commit eaf94a2, ngày 25/12/2026 |
| [CR-048](2026-12-25-nhan-vien-ghi-vi-tri.md) | 25/12/2026 | Nhân viên giao ghi vị trí để hàng; ẩn, hiện phiếu đã xong | Không có | Rồi, 25/12/2026 | Đã merge vào dev — commit eaf94a2, ngày 25/12/2026 |
| [CR-049](2026-12-25-tu-cat-phieu-cho-cat.md) | 25/12/2026 | Nhân viên cắt tự cắt không cần giao phiếu; phiếu chờ cắt ở chi tiết mã | Không có | Rồi, 25/12/2026 | Đã merge vào dev — commit eaf94a2, ngày 25/12/2026 |
| [CR-050](2026-12-25-xoa-ton-xoa-bao-cao.md) | 25/12/2026 | Xóa tồn kho theo từng nơi, xóa dữ liệu báo cáo (chỉ để thử, tự ẩn khi chạy thật) | Đưa tồn hoặc báo cáo về 0 khi Admin bấm; không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit 3a1b793, ngày 25/12/2026 |
| [CR-051](2026-12-25-nhap-ton-excel.md) | 25/12/2026 | Nhập tồn đầu kỳ hàng quần áo từ Excel; chi nhánh có khu nhập tồn đầu kỳ riêng | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit 3a1b793, ngày 25/12/2026 |
| [CR-052](2026-12-25-gia-chung-man-ban.md) | 25/12/2026 | Bảng bán theo cột size, ô giá chung cạnh mã, giá riêng từng màu ở chi nhánh | Giá tự điền cho mã chưa có giá niêm yết | Rồi, 25/12/2026 | Đã merge vào dev — commit 3a1b793, ngày 25/12/2026 |
| [CR-053](2026-12-25-nvl-theo-mau-gia-von.md) | 25/12/2026 | NVL khai riêng theo màu vẫn tính vào giá vốn khi mã đã cắt, không mất khi lưu Giá thành | Giá vốn mã đã cắt có khai NVL theo màu tăng đúng phần thiếu | Rồi, 25/12/2026 | Đã merge vào dev — commit 33181a3, ngày 25/12/2026 |
| [CR-054](2026-12-25-viec-nho.md) | 25/12/2026 | Việc nhỏ: hỏi trước khi đóng trang đang sửa nhân viên, chặn số âm ở tab Đang sản xuất, xóa tài khoản hỏng giữa chừng, dọn câu hỏi cũ | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit 32bb985, ngày 25/12/2026 |
| [CR-055](2026-12-25-sua-gia-chi-nhanh.md) | 25/12/2026 | Ở chi nhánh, sửa mã hàng chỉ còn sửa giá bán, giá mặc định điền sẵn | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit 8e95e05, ngày 25/12/2026 |
| [CR-056](2026-12-25-dinh-muc-cat.md) | 25/12/2026 | Màn cắt tự có vải lần gần nhất; định mức thợ cắt phải điền mới xác nhận được | Không đổi công thức; định mức là số thợ cắt vừa gõ | Rồi, 25/12/2026 | Đã merge vào dev — commit 8e95e05, ngày 25/12/2026 |
| [CR-057](2026-12-25-mo-nhanh.md) | 25/12/2026 | Mục Nguyên vật liệu, chi phí không biến mất; mở app và cập nhật nhanh hơn | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit 8e95e05, ngày 25/12/2026 |
| [CR-058](2026-12-25-nvl-trang-chu.md) | 25/12/2026 | Trả mục Nguyên vật liệu / chi phí về trang chủ, thêm lương công nhân vào tên, làm nổi bật cùng nút Nhập tồn đầu kỳ | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit `b87b288`, ngày 25/12/2026 |
| [CR-059](2026-12-25-man-cho.md) | 25/12/2026 | Màn chờ lúc mở app, báo mạng chậm và nút Tải lại | Không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit eb23ac2, ngày 25/12/2026 |
| [CR-060](2026-12-25-theo-doi-vai.md) | 25/12/2026 | Mục Theo dõi vải ở cuối trang chủ, chi tiết mã vải chia thẻ Tồn, Nhập, Đã dùng, Mã hàng, Chờ cắt | Không đổi công thức, chỉ hiển thị | Rồi, 25/12/2026 | Đã merge vào dev — commit `c2cc7d5`, ngày 25/12/2026 |
| [CR-061](2026-12-25-ung-luong.md) | 25/12/2026 | Ứng lương từng nhân viên, trừ vào lương cuối tháng, âm thì chuyển kỳ sau | Số chi lương trừ khoản đã ứng; Tồn quỹ, lãi lỗ không đổi công thức | Rồi, 25/12/2026 | Đã merge vào dev — commit `c2cc7d5`, ngày 25/12/2026 |
| [CR-062](2026-12-26-giao-dien-moi.md) | 26/12/2026 | Giao diện mới cho mọi màn, trang việc, đăng nhập, Bán vải; bật bằng `KAMY_GD=moi` | Không đổi công thức, chỉ hiển thị | Rồi, 26/12/2026 | Đã merge vào dev — commit d241e49, ngày 26/12/2026 |
| [CR-063](2026-12-26-gia-von-sua-phieu.md) | 26/12/2026 | Số tiền đúng khi sửa giá, hủy, khôi phục phiếu cũ; khoản đền đi theo phiếu | Giá vốn, lãi theo giá mới; phiếu cũ bị lệch nằm ở Cần kiểm tra | Rồi, 26/12/2026 | Đã merge vào dev — commit d252118, 1ce4599, ngày 26/12/2026 |
| [CR-064](2026-12-26-bat-buoc-gia.md) | 26/12/2026 | Giao xưởng, xưởng trả, mua NVL, vải phải có giá mới xác nhận | Không còn phiếu 0 đồng ngoài ý muốn | Rồi, 26/12/2026 | Đã merge vào dev — commit d252118, ngày 26/12/2026 |
| [CR-065](2026-12-26-phieu-cho-cat.md) | 26/12/2026 | Phiếu chờ cắt mở ra có sẵn mã, màu, size, vải | Không đổi công thức | Rồi, 26/12/2026 | Đã merge vào dev — commit d252118, ngày 26/12/2026 |
| [CR-066](2026-12-26-thanh-xanh-the-ma.md) | 26/12/2026 | Thẻ mã gọn, thanh xanh ở Trang chủ, tên KAMY | Không đổi công thức | Rồi, 26/12/2026 | Đã merge vào dev — commit ea324a5, ngày 27/12/2026 |
| [CR-067](2026-12-27-trang-chu-danh-sach.md) | 27/12/2026 | Trang chủ dạng danh sách, thanh dưới tám mục | Không đổi công thức | Rồi, 27/12/2026 | Đã merge vào dev — commit a942c4a, ngày 27/12/2026 |
| [CR-068](2026-12-27-chon-lo-nvl-theo-khau.md) | 26/12/2026 | Chọn lô để giao, NVL trừ lúc giao may và giao hoàn thiện, số lô giặt | Đổi thời điểm trừ NVL; giá thành không đổi | Rồi, 27/12/2026 | Đã merge vào dev — commit 64167cc, ngày 27/12/2026 |
| [CR-069](2026-12-27-ra-soat-cong-no.md) | 26/12/2026 | Rà soát công nợ, giao dịch | Tồn quỹ cộng tiền bán lại vải, NVL | Rồi, 27/12/2026 | Đã merge vào dev — commit 1c73400, ngày 27/12/2026 |
| [CR-070](2026-12-27-so-cong-no-dang-bang.md) | 26/12/2026 | Sổ công nợ dạng bảng | Không đổi công thức | Rồi, 27/12/2026 | Đã merge vào dev — commit 1c73400, ngày 27/12/2026 |
| [CR-071](2026-12-27-danh-ba-trang-chu.md) | 26/12/2026 | Danh bạ dưới Trang chủ, số đỏ giao dịch mới | Không đổi công thức | Rồi, 27/12/2026 | Đã merge vào dev — commit 1c73400, ngày 27/12/2026 |
| [CR-072](2026-12-27-quet-ma-qr.md) | 26/12/2026 | Quét mã QR: mã hàng, chuyển khoản ngân hàng | Không đổi công thức | Rồi, 27/12/2026 | Đã merge vào dev — commit 6a00a20, ngày 27/12/2026 |
| [CR-073](2026-12-28-tim-kiem-ngan-hang.md) | 28/12/2026 | Tìm kiếm gõ ngay trên thanh, Ứng dụng hay dùng lên thanh xanh, chọn ngân hàng khi quét QR | Không đổi công thức | Rồi, 28/12/2026 | Đã merge vào dev — commit 3068e89, ngày 28/12/2026 |
| [CR-074](2026-12-28-xuat-excel.md) | 28/12/2026 | Nút Xuất Excel ở mọi mục | Không đổi công thức | Rồi, 28/12/2026 | Đã merge vào dev — commit 3068e89, ngày 28/12/2026 |
| [CR-075](2026-12-28-an-phan-san-xuat.md) | 28/12/2026 | Ẩn phần sản xuất cho shop chỉ mua bán | Không đổi công thức | Rồi, 28/12/2026 | Đã merge vào dev — commit 3068e89, ngày 28/12/2026 |
| [CR-076](2026-12-28-thanh-toan-tung-khoan.md) | 28/12/2026 | Thanh toán từng khoản chi phí, ngày trả, ghi bù tháng cũ | Tồn quỹ của tháng cũ tính theo ngày trả; quỹ hôm nay, lãi lỗ không đổi | Rồi, 28/12/2026 | Đã merge vào dev — commit 204c9e5, ngày 28/12/2026 |
| [CR-077](2026-12-28-cham-cong-luong.md) | 28/12/2026 | Chấm công, tăng ca, lương nhân viên theo tháng | Lương cộng tăng ca, chia theo ngày làm khi vào, nghỉ giữa tháng; khoản cũ không đổi | Rồi, 28/12/2026 | Đã merge vào dev — commit 3faab14, ngày 28/12/2026 |
| [CR-078](2026-12-28-api-cho-bot.md) | 28/12/2026 | API chỉ đọc cho bot Zalo tra mã, giá lẻ, màu còn hàng | Không đổi công thức | Rồi, 28/12/2026 | Đã merge vào dev — commit f3bb221, ngày 28/12/2026 (đã khai khóa; phần bot `zalo_bot/`: commit 4ac8ff6) |
| [CR-079](2026-12-28-luong-chi-phi-ban-vai.md) | 28/12/2026 | Bán vải: chấm công, lương theo tháng, thanh toán từng khoản chi phí | Bán vải: tồn quỹ tính theo ngày trả, khoản chưa trả vào số đang nợ; số cũ không đổi | Rồi, 28/12/2026 | Đã merge vào dev — commit 20f3603, ngày 28/12/2026 |
| [CR-080](2026-12-28-giao-dien-may-tinh.md) | 28/12/2026 | Giao diện máy tính theo mockup (Trang chủ dạng lưới, bốn số tiền), điện thoại giữ nguyên | Không đổi công thức | Rồi, 28/12/2026 | Đã merge vào dev — commit d1bf9e1, ngày 28/12/2026 |
| [CR-081](2026-12-28-hai-bot-zalo.md) | 28/12/2026 | Đặc tả hai bot Zalo: trả lời khách hàng, trợ lý chủ shop | Không đổi | Rồi, 28/12/2026 | Đã merge một phần, 31/12/2026 (`58bcc36`); bot chủ shop chưa làm |
| [CR-082](2026-12-29-sua-bang-cong-no-sua-hang-mat-ma.md) | 29/12/2026 | Mục 61, 63: sửa ngay trên bảng công nợ, hàng sửa ở bảng bù trừ, tắt bật mật mã, sửa màu mất tồn | Sửa lỗi mất ô SL tổng; tắt, bật mật mã; chọn đích danh; ô Sửa hàng; sửa trên bảng công nợ nhà gia công, khách, NCC, vận chuyển | Rồi, 29/12/2026 | Đã merge một phần, 29/12/2026 (`9e69729`, `20992c8`) |
| [CR-083](2026-12-29-kenh-ban-chi-phi-phat-sinh.md) | 29/12/2026 | Mục 65: kênh bán, phí vận chuyển, hoa hồng sale, chiết khấu trên phiếu bán; tồn âm màu đỏ | Đã làm; khách trả lời 3 câu ngày 29/12/2026 |
| [CR-084](2026-12-29-thong-tin-cua-hang.md) | 29/12/2026 | Mục 66: Thông tin cửa hàng in lên hóa đơn và tin nhắn gửi khách | Đã làm |
| [CR-085](2026-12-29-chuyen-thieu-bot-le-hang-tang.md) | 29/12/2026 | Vẫn chuyển khi kho tổng thiếu, bớt phần lẻ cho khách lẻ, hàng tặng trên phiếu bán | Đã làm |
| [CR-086](2026-12-29-lap-lai-phieu-hoa-hong-dat-san.md) | 29/12/2026 | Lập lại phiếu chuyển hàng đã hủy; % hoa hồng đặt sẵn cho nhân viên sale | Đã làm |
| [CR-087](2026-12-29-chot-luong-theo-thang.md) | 29/12/2026 | Chốt lương theo tháng, dòng nhắc ở báo cáo, ngày công mặc định 30, tự chuyển dư thiếu | Đã làm |
| [CR-088](2026-12-30-huy-phieu-nhap-da-ban.md) | 30/12/2026 | Chủ shop hủy phiếu nhập hàng ở chi nhánh khi hàng đã bán bớt | Đã làm |
| [CR-089](2026-12-30-thong-so-san-pham.md) | 30/12/2026 | Mục 69: ô thông số sản phẩm cạnh ô vị trí, hiện ở góc trái ảnh mã hàng | Đã làm |
| [CR-090](2026-12-30-chia-mau-hoan-thien.md) | 30/12/2026 | Mục 70: giao sang hoàn thiện chia thêm màu khác | Đã làm |
| [CR-091](2026-12-30-tieu-hao-am-file-mau.md) | 30/12/2026 | Mục 68: bật tắt tiêu hao vải/NVL âm, tạo mã và tồn đầu kỳ từ file Excel mẫu | Đã làm |
| [CR-092](2026-12-30-hang-cat-dau-ky.md) | 30/12/2026 | Mục 71: hàng cắt tồn đầu kỳ không hiện ở Trang chủ, giao rồi vẫn còn ở khu vực cắt | Đã làm |
| [CR-093](2026-12-31-o-tong-gia-tung-cai-ton-mau.md) | 31/12/2026 | Mục 72, 73, 74: ô SL tổng tự cộng size, giá 1 cái, tồn theo màu của cửa hàng chính, màn nơi gia công gọn | Đã làm |
| [CR-094](2026-12-31-bot-cau-chua-tra-loi.md) | 31/12/2026 | Bot Zalo: danh sách câu bot chưa trả lời được trong Cài đặt; báo nhân viên khi khách để lại số | Không đổi | Rồi, 31/12/2026 | Đã merge vào dev, 31/12/2026 (`58bcc36`, sửa sau khi thử `2613661`) |
| [CR-095](2026-12-31-man-bot-chia-the.md) | 31/12/2026 | Màn cài đặt bot Zalo chia năm thẻ cho dễ quản lý | Không đổi | Rồi, 31/12/2026 | Đã merge vào dev, 31/12/2026 (`58bcc36`) |
| [CR-096](2026-12-30-bot-cau-khach-hay-hoi.md) | 29/12/2026 | Bot Zalo trả lời số màu, số size, chiều dài, vòng bụng, vòng mông; hàng lỗi, mặc cả; bảng số đo theo size trong Cài đặt | Không đổi | Rồi, 30/12/2026 | Đã merge vào dev, 31/12/2026 (`58bcc36`) |
| [CR-097](2026-12-31-in-tem-in-ngay.md) | 31/12/2026 | In tem mở thẳng bảng in của máy, gửi ảnh sang app máy in | Đã làm |
| [CR-098](2026-12-31-tem-theo-mau-qr.md) | 31/12/2026 | Mục 75: tem hóa đơn theo mẫu giấy của khách, ảnh QR tài khoản trong Cài đặt | Đã làm |
| [CR-099](2026-12-31-nhap-kho-tong-o-so-tem-chi-nhanh.md) | 31/12/2026 | Mục 76, 77, 80: Nhập kho hoàn thiện theo SL tổng, ô số lượng rộng hơn, tem chi nhánh giống cửa hàng chính | Đã làm |
| [CR-100](2026-12-31-hien-tien-gon.md) | 31/12/2026 | Mục 78: công tắc bớt 3 số cuối của tiền ở Cài đặt | Đã làm |
| [CR-101](2026-12-31-sua-phieu-cat.md) | 31/12/2026 | Mục 79: sửa phiếu báo cắt đã lưu | Đã làm |
| [CR-102](2026-12-31-ban-vai-nvl-cho-khach.md) | 31/12/2026 | Mục 67: bán vải, NVL cho khách, công nợ gộp chung, báo cáo mua bán riêng | Đã làm |
| [CR-103](2026-12-31-kho-giay-in-tem.md) | 31/12/2026 | In tem chọn khổ giấy: cuộn, tờ rời, tem dán, tự nhập | Đã làm |
| [CR-104](2026-12-31-so-phieu-chi-nhanh-rieng.md) | 31/12/2026 | Số phiếu của từng chi nhánh đánh riêng | Đã làm |
| [CR-105](2026-12-31-ban-vai-bot-3-so.md) | 31/12/2026 | Bán vải: công tắc bớt 3 số cuối của tiền | Đã làm |
| [CR-106](2026-12-31-sua-phieu-ban-vai-nvl.md) | 31/12/2026 | Sửa tiền, đổi khách của phiếu bán vải, NVL đã lưu | Đã làm |
| [CR-107](2027-01-01-sua-phieu-bao-thay-doi.md) | 01/01/2027 | Sửa phiếu báo rõ thay đổi, chọn cách bù kho; Bán vải giữ phiếu cũ tới lúc lưu | Đã làm |
| [CR-108](2027-01-01-man-khong-truot-ngang.md) | 01/01/2027 | Khung trượt đứng yên khi kéo ngang | Đã làm |
| [CR-109](2027-01-01-ban-phim-so.md) | 01/01/2027 | Bàn phím số không nhảy về chữ cái khi đang gõ | Đã làm |
| [CR-110](2027-01-01-don-hang-theo-noi.md) | 01/01/2027 | Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng | Đã làm |
| [CR-111](2027-01-01-ban-nvl-vai-theo-don-vi.md) | 01/01/2027 | Mục 85: bán NVL, vải theo đơn vị tự chọn, có đơn giá | Đã làm |
| [CR-112](2027-01-01-anh-khi-bam.md) | 01/01/2027 | Mục 84: ảnh hàng chỉ tải khi bấm | Đã làm |
| [CR-120](2027-01-01-bot-zalo-trong-app.md) | 01/01/2027 | Bot Zalo chạy ngay trong app, nối Zalo bằng một nút, danh sách khách để lại số | Đã làm |
| [CR-121](2027-01-01-bot-hoi-lai-khach.md) | 01/01/2027 | Bot Zalo hỏi lại khi khách gõ sai mã, hỏi chưa rõ | Đã làm |
| [CR-122](2027-01-01-bot-nhan-vien.md) | 01/01/2027 | Bot Zalo thứ hai cho nhóm nhân viên hỏi mã còn bao nhiêu, ở đâu | Đã làm |
| [CR-113](2027-01-01-go-tien-theo-nghin.md) | 01/01/2027 | Bật bớt 3 số cuối thì gõ tiền theo nghìn | Đã làm |
| [CR-114](2027-01-01-sao-luu-khoi-phuc-xoa-cong-no.md) | 01/01/2027 | Mục 83: sao lưu 30 ngày, khôi phục và xóa toàn bộ cần mật khẩu 3 lần, xóa công nợ về 0 | Đã làm |
| [CR-115](2027-01-01-viec-thanh-dong-tin-ban-giao.md) | 01/01/2027 | Mục 82: việc đang chờ thành từng dòng tin có giờ ở Bàn giao, bấm mở thẳng phiếu, làm xong tự ẩn | Đã làm |
| [CR-116](2027-01-01-trang-chu-tim-kiem-chi-nhanh.md) | 01/01/2027 | Mục 81: Trang chủ, tìm kiếm của chi nhánh giống cửa hàng chính | Đã làm |
| [CR-117](2027-01-01-ban-vai-sua-gia-nhap-da-ban.md) | 01/01/2027 | Bán vải: sửa giá phiếu nhập đã có cây bán, lãi tính lại theo | Đã làm |
| [CR-118](2027-01-01-chon-nhanh-ma-vai-nvl.md) | 01/01/2027 | Nhập vải, NVL: gõ vài ký tự ra mã đã có; "NCC đã nhân quy đổi" tích sẵn | Đã làm |
| [CR-123](2027-01-01-phieu-di-thang-chi-nhanh.md) | 01/01/2027 | Mục 88: Cài đặt cho phiếu trở hàng, sắp hàng đi thẳng tới chi nhánh, không chờ duyệt lần đầu | Đã làm |
| [CR-124](2027-01-02-chi-nhanh-mo-nhanh.md) | 02/01/2027 | Mục 89: tài khoản chi nhánh mở app nhanh như tài khoản khác | Đã làm |

## Còn phải làm (cập nhật 25/12/2026)

Đã code đủ 59/59 CR (không tính CR-028 đã gộp, không có CR-013): CR-001, 002, 003, 004, 005, 006, 009, 010, 015, 016, 017, 019, 021, 023, 024, 025, 027, 029, 033, 034, 036, CR-007, CR-008, CR-011, CR-012, CR-018, CR-020, CR-022, CR-026, CR-030, CR-031, CR-032, CR-037 đến CR-061 và CR-014 (đủ ba phần). CR-035 đã code, chờ dùng thử rồi chốt gói AI, làm theo thứ tự dưới đây, mỗi đợt lập kế hoạch và duyệt riêng. Chưa nhận được yêu cầu nào mang số CR-013. Yêu cầu khách đánh số "16" ngày 21/12/2026 là CR-017 và CR-018, không phải CR-016; các yêu cầu đánh số "17", "18", "19" là CR-019, CR-020, CR-021 và CR-022.

| Đợt | CR | Trạng thái |
| --- | --- | --- |
| 1 | CR-005, CR-010 | Đã lên trang dev, chờ test |
| 2 | CR-004, CR-015, CR-016 | Đã code, chờ test |
| 3 | CR-017; rồi CR-006 và CR-014 phần C; rồi CR-014 phần A, B cùng CR-021; rồi CR-019 cùng CR-027; rồi CR-008 | CR-017, CR-006, CR-021, CR-014 (A, B, C) đã code, chờ test; CR-019, CR-027, CR-008 đã code |
| Làm trước đợt 3 còn lại | CR-023 | Đã code, chờ test |
| 4 | CR-011 cùng CR-020; rồi CR-018, CR-022, CR-012, CR-007 | CR-007, CR-012, CR-020, CR-022, CR-011, CR-018 đã code |
| 5 | CR-009 cùng CR-031 | Đã code (23/12/2026) |
| Chưa xếp đợt | CR-026 cùng CR-030; CR-032 | Đã code |
| Chờ dùng thử | CR-035 | Đã code bằng Cloudflare miễn phí; chờ khóa, thử xong mới chốt gói |
| Chưa xếp đợt | CR-043 | Đã code (24/12/2026) |
| Chưa xếp đợt | CR-044 | Đã code (24/12/2026) |
| Chưa xếp đợt | CR-045 đến CR-049 | Đã code (25/12/2026) |
| Chưa xếp đợt | CR-050, CR-051, CR-052, CR-053, CR-054, CR-055, CR-056, CR-057, CR-058, CR-059, CR-060, CR-061 | Đã code (25/12/2026) |
| Chưa xếp đợt | CR-063, CR-064, CR-065 | Đã merge vào dev (26/12/2026) |
| Chưa xếp đợt | CR-066 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-067 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-068 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-069 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-070 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-071 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-072 | Đã merge vào dev (27/12/2026) |
| Chưa xếp đợt | CR-073, CR-074, CR-075 | Đã merge vào dev (28/12/2026) |
| Chưa xếp đợt | CR-076 | Đã merge vào dev (28/12/2026) |
| Chưa xếp đợt | CR-077 | Đã merge vào dev (28/12/2026) |
| Chưa xếp đợt | CR-078 | API đã bật trên dev (28/12/2026); phần bot `zalo_bot/` đã merge, chờ điền khóa vào `.env` của bot |
| Chưa xếp đợt | CR-079 | Đã merge vào dev (28/12/2026) |
| Chưa xếp đợt | CR-080 | Đã merge vào dev (28/12/2026) |
| Chưa xếp đợt | CR-038, CR-039, CR-040, CR-041, CR-042 | Đã merge vào dev (24/12/2026) |
| Chưa xếp đợt | CR-037 | Đã code; chờ database trên Hostinger để bật, chờ "CHỐT CHUYỂN" để chuyển dữ liệu |
| Chưa xếp đợt | CR-081 | Bot khách hàng đã merge vào dev — commit 58bcc36, ngày 31/12/2026; bot chủ shop chưa làm |
| Chưa xếp đợt | CR-082 | Xong, đã merge vào dev — commit 611a62b, ngày 29/12/2026 |
| Chưa xếp đợt | CR-083 | Tồn âm màu đỏ đã merge vào dev — commit db614b3, ngày 29/12/2026; kênh bán, chi phí phát sinh: Đã merge vào dev — commit 0d1d27c, ngày 29/12/2026 |
| Chưa xếp đợt | CR-084 | Đã merge vào dev — commit 893b1e4, ngày 29/12/2026 |
| Chưa xếp đợt | CR-085 | Đã merge vào dev — commit 31effc4, ngày 29/12/2026 |
| Chưa xếp đợt | CR-086 | Đã merge vào dev — commit 56b8491, ngày 29/12/2026 |
| Chưa xếp đợt | CR-087 | Đã merge vào dev — commit d9a644c, ngày 30/12/2026 |
| Chưa xếp đợt | CR-088 | Đã merge vào dev — commit 116a893, ngày 30/12/2026 |
| Chưa xếp đợt | CR-089 | Đã merge vào dev — commit 823d022, ngày 30/12/2026 |
| Chưa xếp đợt | CR-090 | Đã merge vào dev — commit 7096852, ngày 30/12/2026 |
| Chưa xếp đợt | CR-091 | Đã merge vào dev — commit 9f1b237, ngày 30/12/2026 |
| Chưa xếp đợt | CR-092 | Đã merge vào dev — commit 7b32ca0, ngày 31/12/2026 |
| Chưa xếp đợt | CR-093 | Đã merge vào dev — commit 32c27d1, ngày 31/12/2026 |
| Chưa xếp đợt | CR-096 | Đã merge vào dev — commit 58bcc36, ngày 31/12/2026 |
| Chưa xếp đợt | CR-097 | Đã merge vào dev — commit 67c5097, sửa tiếp d17a2b6, ngày 31/12/2026 |
| Chưa xếp đợt | CR-098 | Đã merge vào dev — commit 386a2a5, ngày 31/12/2026 |
| Chưa xếp đợt | CR-099 | Đã merge vào dev — commit f9efd19, ngày 31/12/2026 |
| Chưa xếp đợt | CR-100 | Đã merge vào dev — commit 7a69179, ngày 31/12/2026 |
| Chưa xếp đợt | CR-101 | Đã merge vào dev — commit 17e2449, ngày 31/12/2026 |
| Chưa xếp đợt | CR-102 | Đã merge vào dev — commit 87e462f, ngày 31/12/2026 |
| Chưa xếp đợt | CR-103 | Đã merge vào dev — commit 65197d9, ngày 01/01/2027 |
| Chưa xếp đợt | CR-104 | Đã merge vào dev — commit 65197d9, ngày 01/01/2027 |
| Chưa xếp đợt | CR-105 | Đã merge vào dev — commit 65197d9, ngày 01/01/2027 |
| Chưa xếp đợt | CR-106 | Đã merge vào dev — commit 65197d9, ngày 01/01/2027 |
| Chưa xếp đợt | CR-107 | Đã merge vào dev — commit d499828, ngày 01/01/2027 |
| Chưa xếp đợt | CR-108 | Đã merge vào dev — commit d499828, ngày 01/01/2027 |
| Chưa xếp đợt | CR-109 | Đã merge vào dev — commit ca8c9b5, ngày 01/01/2027 |
| Chưa xếp đợt | CR-110 | Đã merge vào dev — commit ca8c9b5, ngày 01/01/2027 |
| Chưa xếp đợt | CR-111 | Đã merge vào dev — commit d45d81c, ngày 01/01/2027 |
| Chưa xếp đợt | CR-112 | Đã merge vào dev — commit d45d81c, ngày 01/01/2027 |
| Chưa xếp đợt | CR-113 | Đã merge vào dev — commit f275a36, ngày 01/01/2027 |
| Chưa xếp đợt | CR-114 | Đã merge vào dev — commit a7644f6, ngày 01/01/2027 |
| Chưa xếp đợt | CR-115 | Đã merge vào dev — commit 433a888, ngày 01/01/2027 |
| Chưa xếp đợt | CR-116 | Đã merge vào dev — commit a1c2338, ngày 01/01/2027 |
| Chưa xếp đợt | CR-120 | Đã merge vào dev — commit f0b1b6d, ngày 01/01/2027 |
| Chưa xếp đợt | CR-121 | Đã merge vào dev — commit f0b1b6d, ngày 01/01/2027 |
| Chưa xếp đợt | CR-122 | Đã merge vào dev — commit ea363d2, ngày 01/01/2027 |
| Chưa xếp đợt | CR-117 | Đã merge vào dev — commit 05cbed6, ngày 01/01/2027 |
| Chưa xếp đợt | CR-118 | Đã merge vào dev — commit c20e68e, ngày 01/01/2027 |
| Chưa xếp đợt | CR-123 | Đã merge vào dev — commit e9c4286, ngày 01/01/2027 |
| Chưa xếp đợt | CR-124 | Đã merge vào dev — commit cd89469, ngày 02/01/2027 |

Việc nhỏ còn lại của các CR đã code (chi tiết ở cuối từng file):

- CR-003: quy tắc khóa 15 phút khi sai mật khẩu 5 lần: đã chốt giữ nguyên (30/12/2026).
- CR-003: không làm báo cáo hằng ngày qua email (đã chốt 30/12/2026).

## Mẫu

```markdown
# CR-xxx: <tên ngắn>

- Ngày yêu cầu: dd/MM/yyyy
- Người yêu cầu:
- Spec đã chốt: Chưa | Rồi (dd/MM/yyyy, mục spec …)
- Trạng thái dev: Chưa merge vào dev | Đã merge vào dev — commit <hash>, ngày dd/MM/yyyy

## Yêu cầu (nguyên văn)

## Đã đổi

## Đã kiểm

## Còn lại / ghi chú
```
