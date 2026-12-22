# CR-023: Admin bật, tắt từng quyền của Chủ shop

- Ngày yêu cầu: 21/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (21/12/2026, `docs/spec/00` mục 3; `06` BR-TK-04, 05, 11, 12, 13; `07` mục 7.4)
- Trạng thái dev: Đã merge vào dev — commit 97ca6c3, ngày 21/12/2026 ; đã lên trang dev 22/12/2026, chờ chủ dự án test
- Liên quan: CR-003 (tài khoản), CR-004 (`t_ok`), CR-005 (`h_view`), CR-016 (dừng kinh doanh)

## Yêu cầu (nguyên văn)

> liên quan tới phần phân quyền hiện tại khi click vào tài khoản được tạo đang không hiển thị các quyền cụ thể. mong muốn liệt kê các quyền cho phép bật tắt. ví dụ: admin có quyền thêm bớt quyền với admin và chủ shop, nhân viên. chủ shop chỉ có quyền với nhân viên. tóm lại khi vào chi tiết đang ko hiển thị như khi tạo mới tài khoản cần bổ sung ý đó

> vậy bổ sung cho tôi khi đăng nhập với quyền admin thì cho phép điều chỉnh quyền với chủ shop là được. admin quyền cao nhất vẫn để nguyên

Câu sau là phạm vi chốt ngày 21/12/2026, thay cho bản đề xuất rộng hơn trước đó.

## Trước khi đổi (đọc từ code)

- Chỉ Bán hàng, Thủ kho có ô tích quyền ở chi tiết. Admin, Chủ shop, Nhân viên cắt, giao chỉ có một câu mô tả. Form tạo chỉ có ô vai trò, không có danh sách quyền.
- **Admin:** app và server đều cho mọi quyền, không đọc `rights`.
- **Chủ shop:** app đọc `rights` trong `staff/{uid}`, nhưng server và các màn trong `local/` cho qua theo vai trò. Bản ghi cũ có thể thiếu quyền thêm sau này (`h_view`, `t_ok`).
- **Bán hàng, Thủ kho:** phần lớn quyền ghi chỉ ẩn nút ở app, gọi thẳng server vẫn ghi được (NV-02, NV-05, NV-06).
- Admin ghi thẳng được `staff/{uid}` qua `/api/set`, nên có thể tự đổi quyền của mình.

## Đã đổi

1. Admin bấm vào tài khoản Chủ shop thấy danh sách 32 quyền theo nhóm, có số đang bật, tích hoặc bỏ tích rồi bấm "Lưu quyền".
2. Quyền bị tắt mất ngay trên máy Chủ shop đang mở, không đăng xuất, tải lại vẫn mất. Có ghi vào Lịch sử chỉnh sửa.
3. Server chặn từng lần ghi thiếu quyền (403), cả tồn đầu kỳ, chuyển hàng, dừng kinh doanh, lịch sử. Bảng ở `docs/spec/07` mục 7.4, luật ở `local/rightcheck.mjs`.
4. Admin giữ nguyên: luôn đủ quyền, không ai tắt được.
5. Chủ shop mở tài khoản của mình hoặc Chủ shop khác: thấy danh sách nhưng ô bị khóa, có câu "Chỉ Admin bật, tắt được quyền của Chủ shop."
6. Chủ shop đang có từ trước: đủ mọi quyền sau khi cập nhật.
7. Chủ shop không cấp được cho nhân viên quyền mà mình đang bị tắt.
8. Câu báo trên máy bị đổi quyền: "Quyền của bạn vừa được thay đổi".

Không tắt được bằng ô quyền, vì theo vai trò: quản lý tài khoản, gán người vào chi nhánh, giao việc, khôi phục phiếu, xóa lịch sử.

## Đã kiểm

- `npm test`: 301/301 đạt.
- Giao diện có mật mã: không có lỗi mới; còn 14 lỗi cũ và 3 ca chưa kết luận như trước. Ca mới TK-14, 15, 16 đạt.
- Ghi lại quyền cần cho 2.706 lần ghi khi chạy bộ kiểm giao diện, soát theo từng nút, sửa hai chỗ sẽ chặn nhầm (đổi mã hàng, nợ đầu kỳ của khách).

## Còn lại / ghi chú

- Quyền **xem** chặn ở màn hình app và ở lịch sử. Dữ liệu gốc vẫn tải về máy vì báo cáo tính ở trình duyệt, người rành kỹ thuật vẫn đọc được (CR-009).
- Không làm trong CR này: bật, tắt quyền của Admin; danh sách quyền ở form tạo; hiện quyền mẫu ngay khi đổi vai trò.
- Bán hàng, Thủ kho: server chưa chặn từng quyền ghi (NV-02, NV-05, NV-06).
- Chủ shop bị tắt quyền vẫn đặt lại được mật khẩu nhân viên, nên có thể vào bằng tài khoản nhân viên đang có quyền đó.
