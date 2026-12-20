# CR-010: Xóa từng mục hoặc xóa tất cả trong Lịch sử thay đổi

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi (20/12/2026, `docs/spec/06` mục 6.9; `00` mục 3.4; `07` mục 7.4)
- Trạng thái dev: Đã merge vào dev — commit 4276f6c, ngày 20/12/2026; đã lên trang dev 20/12/2026, chờ chủ dự án test
- Liên quan: CR-001 (màn Lịch sử thay đổi), CR-003 (ba cấp tài khoản), CR-005 (đổi tên thành "Lịch sử chỉnh sửa", chuyển ra dưới mục Chi nhánh)

## Yêu cầu (nguyên văn)

> trong phần lịch sử  thay đổi ở mục nhân viên thêm nút xoá từng mục hoặc xoá tất cả ở đó , chỉ chủ shop mới được quyền này, giống như mục xoá tất cả dữ liệu

## Cách hiểu

- Thêm hai nút trong màn Lịch sử thay đổi: xóa một mục và xóa tất cả.
- Chỉ xóa **dòng lịch sử**. Phiếu, tồn kho, công nợ, tiền không đổi.
- "Giống như mục xóa tất cả dữ liệu" nghĩa là cùng người được phép, cùng bước hỏi lại và cùng mật khẩu bảo mật.

## Hiện tại và sau khi đổi

| | Hiện tại | Sau khi đổi |
| --- | --- | --- |
| Xem lịch sử | Admin, Chủ shop | Giữ nguyên |
| Xóa lịch sử | Không ai xóa được, server không có lệnh xóa | Người được phép xóa từng mục hoặc tất cả |
| Xóa toàn bộ dữ liệu (Cài đặt) | Chỉ Admin, phải nhập mật khẩu bảo mật. Không đụng tới lịch sử thay đổi | Giữ nguyên |
| Sao lưu | Lịch sử **không nằm** trong bản sao lưu | Giữ nguyên, nên xóa là mất hẳn |

## Quy tắc

1. Chỉ **Admin và Chủ shop** thấy hai nút. Người chỉ được ủy quyền xem lịch sử (CR-005) thì không. Server cũng kiểm quyền, người khác gửi lệnh thẳng lên server bị từ chối.
   - Chủ shop dùng mật khẩu bảo mật do Admin đặt. Xóa toàn bộ dữ liệu vẫn chỉ Admin, không đổi.
2. **Xóa từng mục**: mỗi thao tác trong danh sách có nút Xóa. Một thao tác có thể gồm nhiều dòng (ví dụ bán một đơn đổi cả phiếu và tồn), bấm Xóa thì xóa cả cụm đó. Nhập mật mã và lý do như các thao tác xóa khác (CR-005).
3. **Xóa tất cả**: hỏi lại, sau đó nhập mật khẩu bảo mật rồi mới xóa. Xóa toàn bộ lịch sử, kể cả phần cũ chưa tải lên màn hình và không phụ thuộc bộ lọc đang chọn. Hộp hỏi ghi rõ "Xóa toàn bộ lịch sử, không khôi phục được".
4. Mật khẩu bảo mật được kiểm ở server. Chưa đặt mật khẩu thì không xóa được và có hướng dẫn đặt, như mục Xóa toàn bộ dữ liệu.
5. Trước khi xóa tất cả có nút "Tải lịch sử về máy", vì sao lưu không chứa phần này.
6. Sau mỗi lần xóa, hệ thống tự ghi một dòng: ai xóa, lúc nào, bao nhiêu mục. Dòng này không có nút Xóa và không mất khi xóa tất cả.
7. Xóa lịch sử không đụng tới Nhật ký hủy, xóa, là nơi dùng để khôi phục phiếu.

## Điều kiện nghiệm thu

1. Người được phép xóa một thao tác: thao tác đó biến mất, các mục khác còn nguyên, tải lại trang vẫn vậy.
2. Xóa tất cả với mật khẩu đúng: chỉ còn các dòng ghi việc xóa.
3. Nhập sai mật khẩu hoặc bấm Hủy: không mất mục nào.
4. Người không được phép: không thấy nút, gửi lệnh thẳng lên server thì bị từ chối.
5. Tồn kho, công nợ, tồn quỹ, báo cáo trước và sau khi xóa giống nhau.
6. Đúng trên cả điện thoại và máy tính.

## Rủi ro

Lịch sử dùng để biết ai đã sửa gì. Cho xóa thì người có quyền xóa cũng xóa được dấu vết của chính mình. Vì vậy có quy tắc 6, và nên giới hạn ít người nhất. Cách này cũng giữ được mục đích của CR-005.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 10.1 | Cả Admin và Chủ shop đều được quyền | Mở cho cả hai. **Khác đề xuất ban đầu** |
| 10.2, 10.3 | Bỏ qua | Theo đề xuất: giữ dòng ghi lại việc xóa; xóa từng mục dùng mật mã và lý do của CR-005 |

## Đã đổi

- Nút Xóa ở từng mục, nút Xóa tất cả và Tải lịch sử về máy trong màn Lịch sử chỉnh sửa: `local/kamy-patch.js`.
- `POST /api/audit/delete`, `POST /api/audit/wipe` trong `local/server.mjs`. Mỗi lần xóa để lại một dòng dấu vết không xóa được.
- Không đổi cấu trúc bảng database.

## Đã kiểm

`test/ticket.test.mjs`; giao diện SU-05, SU-06; chạy riêng phần xóa trên MySQL 8.4 và MariaDB 10.11 (loại Hostinger dùng).

## Ngoài phạm vi

Khôi phục lịch sử đã xóa; tự động xóa lịch sử cũ theo thời gian; xóa theo khoảng ngày hoặc theo người.
