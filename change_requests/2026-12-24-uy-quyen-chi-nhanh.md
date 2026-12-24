# CR-043: Ủy quyền, tạo tài khoản cho từng chi nhánh; màn chi nhánh như cửa hàng chính

- Ngày yêu cầu: 24/12/2026 (khách đánh số "39"; khác với CR-039)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Rồi (24/12/2026, `docs/spec/04` mục 4.1b, `00` mẫu vai trò, `07` mục 7.4)
- Trạng thái dev: Đã merge vào dev — commit de19f3e, ngày 24/12/2026
- Liên quan: CR-003 (tài khoản), CR-009 (màn chi nhánh), CR-023, CR-031 (quyền chi tiết)

## Yêu cầu (nguyên văn)

> 39 hiện tai ở phần uỷ quyền thiếu mất phần chi nhánh, phải thêm phần uỷ quyền và tạo tài khoản cho chi nhanh 1 , 2 3... đc tạo ra chi nhanh náo thì được tạo tài khoản uỷ quyền cho chi nhanh đó hoạt động
> , tiện thể ra soát lại tất cả các hạng mục có thiếu xót phần uy quyền không báo cáo lại
> , ở giao diện của chi nhánh như đã nói ở các lần trước giao diện mọi thứ như giao diện bán hàng của cửa hàng chính vai trò, mọi thứ cái nào không liên quan bỏ đi rồi

## Hiện tại (đọc từ code)

- Đã có vai trò Cửa hàng chi nhánh, nhưng phải vào màn Nhân viên mới tạo được, và vai trò này không hiện khi shop chưa có chi nhánh nào, nên dễ tưởng là thiếu.
- Danh sách quyền của tài khoản chi nhánh lẫn cả mục sản xuất, vải, quỹ là những mục không có tác dụng ở chi nhánh.
- Rà soát: đủ 45 quyền đều có ô tích. Thiếu ở phần chặn: tại chi nhánh, chỉ cần quyền Bán hàng là sửa, hủy phiếu, nhận khách trả, thu nợ, xóa khoản thu đều được, trong khi cửa hàng chính tách riêng từng quyền.
- Trang chủ và form phiếu của chi nhánh khác kiểu với cửa hàng chính.

## Sau khi đổi

1. Màn từng chi nhánh có nút "+ Tạo tài khoản" (Admin, Chủ shop), chi nhánh đã chọn sẵn. Tạo chi nhánh nào thì tạo được tài khoản cho chi nhánh đó, không giới hạn số lượng.
2. Vai trò Cửa hàng chi nhánh luôn hiện khi tạo tài khoản; chưa có chi nhánh thì nhắc tạo chi nhánh trước.
3. Chi tiết tài khoản chi nhánh chỉ còn các quyền có tác dụng ở chi nhánh.
4. Ở chi nhánh, từng việc theo đúng quyền như cửa hàng chính, server chặn:

| Việc ở chi nhánh | Trước | Nay |
| --- | --- | --- |
| Lập phiếu khách trả | Bán hàng | Nhận khách trả hàng |
| Sửa phiếu | Bán hàng | Sửa đơn hàng |
| Hủy, khôi phục phiếu | Bán hàng | Hủy đơn hàng |
| Thu nợ khách | Bán hàng hoặc Thu chi tiền với khách | Thu chi tiền với khách |
| Xóa khoản thu | Bán hàng | Xóa khoản thu chi |
| Tạo, sửa chi nhánh, gán người | nhân viên gọi thẳng server vẫn được | chỉ Admin, Chủ shop |

5. Trang chủ chi nhánh dùng ô việc có biểu tượng, nút Bán hàng màu đỏ như cửa hàng chính. Form phiếu là cả trang, có thanh chọn loại phiếu và menu; đang soạn dở mà rời đi thì hỏi trước.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Tài khoản Cửa hàng chi nhánh đã tạo trước đây | Khi server khởi động lần đầu với bản này, tài khoản đang có quyền Bán hàng được bật sẵn Nhận khách trả và Xóa khoản thu (chạy một lần, đánh dấu `meta/cr043`) | Không mất việc đang làm được |
| Nhân viên Bán hàng gán vào chi nhánh | Không tự bật thêm quyền; cần thì chủ shop tích ở màn Nhân viên | Đúng ý ủy quyền từng người |
| Sửa phiếu của người khác lập | Ở chi nhánh, người có quyền Sửa đơn hàng sửa được phiếu của cả chi nhánh | Giữ như hiện nay; chi nhánh ít người, thay ca nhau |
| Xuất khác, xác nhận chuyển hàng | Vẫn theo quyền Bán hàng | Giống cửa hàng chính |
| Quyền bị ẩn khỏi danh sách | Giữ nguyên giá trị khi lưu | Đổi vai trò lại thì không mất |

## Đã đổi

- `local/rightcheck.mjs` (`bmoves`, `bpays`, xóa `mprod` của phiếu gửi lại xưởng), `local/accounts.mjs` (mẫu vai trò), `local/server.mjs` (nhóm `branches`, bước nâng cấp một lần, HTML_FIXES `chi_nhanh_quyen`).
- `local/kamy-chinhanh.js` (`tiles`, `accBtn`, `form`), `local/kamy-tai-khoan.js` (`kpNewAcc`, `AT_BR`).
- Kiểm bằng: `test/rightcheck.test.mjs`, `test/chinhanh-quyen.test.mjs`, CQ-01..05.

## Ảnh hưởng số liệu

Không đổi công thức nào.

## Điều kiện nghiệm thu

1. Vào Cửa hàng 1, bấm "+ Tạo tài khoản": chi nhánh đã chọn sẵn; đăng nhập bằng tài khoản đó chỉ thấy Cửa hàng 1.
2. Nhân viên Bán hàng ở chi nhánh không có quyền Hủy đơn hàng: không có nút hủy; gửi thẳng lên server bị từ chối.
3. Tắt một quyền của tài khoản chi nhánh: nút tương ứng ở chi nhánh mất.
4. Trang chủ và form bán của chi nhánh cùng kiểu với cửa hàng chính trên điện thoại và máy tính.
