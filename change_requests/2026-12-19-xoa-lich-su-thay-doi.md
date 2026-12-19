# CR-010: Xóa từng mục hoặc xóa tất cả trong Lịch sử thay đổi

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/00` mục 3.3 và `06`, `07` mục 7.4 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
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

1. Chỉ người được phép mới thấy hai nút. Server cũng kiểm quyền, người khác gửi lệnh thẳng lên server bị từ chối.
2. **Xóa từng mục**: mỗi thao tác trong danh sách có nút Xóa. Một thao tác có thể gồm nhiều dòng (ví dụ bán một đơn đổi cả phiếu và tồn), bấm Xóa thì xóa cả cụm đó. Hỏi lại một lần trước khi xóa.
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

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | "Chủ shop" là ai? Hệ thống có hai cấp: **Admin** (chủ phần mềm) và **Chủ shop** (tài khoản Admin tạo ra). Mục Xóa toàn bộ dữ liệu hiện chỉ Admin dùng được | Chỉ Admin, giống hệt Xóa toàn bộ dữ liệu. Muốn cấp Chủ shop cũng xóa được thì phải cho cấp này dùng mật khẩu bảo mật |
| 2 | Có giữ dòng ghi lại việc xóa (quy tắc 6) không? | Có |
| 3 | Xóa từng mục có cần nhập mật khẩu không? | Không, chỉ hỏi lại. Nếu duyệt CR-005 thì dùng mật mã và lý do như các thao tác xóa khác |

## Ngoài phạm vi

Khôi phục lịch sử đã xóa; tự động xóa lịch sử cũ theo thời gian; xóa theo khoảng ngày hoặc theo người.
