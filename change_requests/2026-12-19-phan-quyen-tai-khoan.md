# CR-003: Tài khoản 3 cấp, màn việc của thợ cắt và người giao

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: chủ dự án
- Commit demo: không có (demo không đăng nhập nên không thử được phân quyền; chủ dự án duyệt làm thẳng trên dev)
- Spec đã chốt: Rồi (19/12/2026, `docs/spec/00` mục 3, `03` mục 3.8, `06` mục 6.1 và 6.2)
- Trạng thái dev: Đã merge vào dev — commit 7756277 (cùng a0aa092, 6bd5ef4, bb7f080), ngày 19/12/2026; đã lên trang dev 19/12/2026, chờ chủ dự án test. Còn việc nhỏ ở cuối file

## Yêu cầu (nguyên văn)

> Admin chủ phần mềm: có thể tạo các tài khoản và phân quyền. Bán hàng, thủ kho, quản lý (chủ shop): cho phép tạo tài khoản phân quyền như admin, nhưng không được phép thay đổi khóa khi xóa hay update. nv_cat: danh sách công việc cắt đang được giao (tổng cần làm, đang làm, chưa làm). nv_giao: danh sách các đơn cần giao đi (tổng số đơn cần giao, chưa giao, đã giao).

> 1- admin và chủ shop có quyền tạo tài khoản cho các member. 2- member gồm bán hàng, thủ kho, nhân viên cắt, nhân viên giao. 3- member login bằng account (ko cần login bằng mail). 4- không đổi được pass (không có chức năng quên pass), yêu cầu admin reset lại pass khi cần.

> 1- cho phép admin và chủ shop đặt lại pass cho member. 2- tất cả tài khoản chủ shop admin member login bằng account là được nhưng khi tạo vẫn có khai báo mail (sau này sẽ có chức năng gửi báo cáo tự động vào mail hàng ngày).

> sửa lại màn hình đăng nhập chỉ có account và pass là được

Thiết kế: `docs/superpowers/specs/2026-12-19-phan-quyen-tai-khoan-design.md`.

> ở phần màn hình phân quyền của admin tôi muốn sửa lại theo hướng: vào thì sẽ có danh sách các member đã được tạo, click vào member thì qua màn hình chi tiết về member đó thì có thể thấy các quyền được gán tương tự khi bấm vào nút phân quyền. ở đó cho phép cập nhật lại thông tin member như thay đổi quyền, pass, hoặc khóa tài khoản đều được. trình bày cho dễ nhìn. và màn hình này thì chỉ có admin và chủ shop thấy được

## Đã đổi

- Đăng nhập chỉ có tài khoản và mật khẩu. Ba cấp: Admin, Chủ shop, Member (Bán hàng, Thủ kho, Nhân viên cắt, Nhân viên giao). Tài khoản cũ dùng email được đặt tên bằng phần trước @, giữ mật khẩu và quyền.
- Admin, Chủ shop, Thủ kho giao phiếu cắt và đơn bán cho từng người. Nhân viên cắt, Nhân viên giao có trang việc riêng, không vào app, không thấy giá, tiền, công nợ.
- Màn Nhân viên: danh sách theo vai trò → bấm vào một người mở chi tiết cả màn hình (thông tin, vai trò và quyền, mật khẩu, khóa và xóa). Chỉ Admin, Chủ shop thấy.
- Sau khi soát bảo mật: yêu cầu đang gửi dở của người vừa bị khóa, xóa bị từ chối; khôi phục sao lưu cũ không còn làm người mới mất đường đăng nhập, người thôi làm Chủ shop không lấy lại toàn quyền; số báo cắt giữ đúng màu khi phiếu bị sửa giữa chừng.

## Đã kiểm

- `npm test`: 73/73 đạt.
- Giao diện (Chrome thật): 178 ca, đạt 164 ở cỡ điện thoại và 164 ở cỡ máy tính; 14 ca lỗi ở cả hai cỡ đều là lỗi cũ đã ghi trước CR này.
- Một lượt soát bảo mật độc lập cho toàn bộ CR-003, một lượt đọc lại cho màn mới và các chỗ sửa. Phần MySQL chỉ đọc code, chưa chạy thử trên MySQL hoặc MariaDB.

## Còn lại / ghi chú

- Sai mật khẩu 5 lần thì khóa tên đó 15 phút (BR-AU-02): người ngoài biết tên tài khoản có thể cố tình nhập sai để Admin không vào được. Chủ dự án chốt giữ nguyên 15 phút (30/12/2026).
- Server chưa chặn từng quyền chi tiết của Bán hàng, Thủ kho (NV-02, NV-05, NV-06): mới ẩn trên màn hình.
- Đã làm (24/12/2026): Chủ shop nhập, sửa, xóa được tồn quỹ đầu kỳ (cần quyền xem vốn và xem lợi nhuận); người khác chỉ xem. Bảng lương, tên và lương từng người không còn gửi xuống máy nhân viên không có quyền xem hoặc ghi chi phí.
- Đã làm (24/12/2026): Chủ shop lưu được màn Cài đặt chung; công đoạn sản xuất cần quyền `m_edit`; danh mục chi phí, bảng lương hay dùng cần quyền `i_edit` (Kế toán cũng lưu được).
- Xóa tài khoản mà database lỗi đúng bước cuối thì tên và email bị giữ lại, chưa tạo lại được.
- Tải lại hoặc đóng trang lúc đang sửa dở ở màn chi tiết thì mất phần chưa lưu, không hỏi.
- Không làm: gửi báo cáo hằng ngày qua email (chủ dự án chốt không cần, 30/12/2026).
