# CR-023: Bật, tắt từng quyền ở mọi tài khoản

- Ngày yêu cầu: 21/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/00` mục 2, 3; `docs/spec/06` BR-TK-04, 05, 07, 10 và màn Nhân viên; `docs/spec/07` mục 7.4 sau khi duyệt)
- Trạng thái dev: **Chưa làm**, chờ duyệt bảng phân loại và kế hoạch (chưa merge vào dev)
- Liên quan: CR-003 (tài khoản), CR-004 (`t_ok`), CR-005 (`h_view`), CR-016 (dừng kinh doanh)

## Yêu cầu (nguyên văn)

> liên quan tới phần phân quyền hiện tại khi click vào tài khoản được tạo đang không hiển thị các quyền cụ thể. mong muốn liệt kê các quyền cho phép bật tắt. ví dụ: admin có quyền thêm bớt quyền với admin và chủ shop, nhân viên. chủ shop chỉ có quyền với nhân viên. tóm lại khi vào chi tiết đang ko hiển thị như khi tạo mới tài khoản cần bổ sung ý đó

## Hiện tại (đọc từ code)

- Chỉ Bán hàng, Thủ kho có ô tích quyền ở chi tiết. Admin, Chủ shop, Nhân viên cắt, giao chỉ có một câu mô tả. Form tạo chỉ có ô vai trò, không có danh sách quyền.
- **Admin:** app và server đều cho mọi quyền, không đọc `rights`.
- **Chủ shop:** app đọc `rights` trong `staff/{uid}`, nhưng server và các màn trong `local/` cho qua theo vai trò. Bản ghi cũ có thể thiếu quyền thêm sau này (`h_view`, `t_ok`).
- **Bán hàng, Thủ kho:** phần lớn quyền ghi chỉ ẩn nút ở app, gọi thẳng server vẫn ghi được (NV-02, NV-05, NV-06).
- Admin ghi thẳng được `staff/{uid}` qua `/api/set`, nên có thể tự đổi quyền của mình.

## Đổi so với quy tắc cũ

| Quy tắc | Cũ | Mới |
| --- | --- | --- |
| BR-TK-04 | Chỉ Admin sửa Chủ shop; không ai cấp vai trò Admin qua app | Giữ nguyên, thêm: Admin bật, tắt từng quyền của Chủ shop |
| BR-TK-05 | Admin mở Admin: chỉ sửa tài khoản và tên | Thêm: Admin sửa quyền của Admin **khác**; không ai sửa quyền của chính mình |
| BR-TK-05 | Chủ shop mở Admin, Chủ shop khác, chính mình: chỉ xem | Giữ nguyên, nhưng thấy đủ danh sách quyền, ô bị khóa, kèm một dòng lý do |

| Người sửa | Admin khác | Chủ shop | Bán hàng, Thủ kho | Chính mình |
| --- | --- | --- | --- | --- |
| Admin | Sửa | Sửa | Sửa | Chỉ xem |
| Chủ shop | Chỉ xem | Chỉ xem (Chủ shop khác) | Sửa | Chỉ xem |

Nhân viên cắt, giao: danh sách việc làm được, chỉ xem, kèm câu "Vai trò này dùng trang việc riêng, không có quyền chi tiết".

## Phân loại chỗ đang cho qua theo vai trò

**Theo quyền (tắt là mất, kể cả Admin, Chủ shop):** 32 quyền trong `RIGHT_KEYS`, trừ `p_view` (luôn bật) và `a_staff` (theo vai trò).

| Chỗ | Quyền |
| --- | --- |
| Mọi nút, màn hình của app gọi `R(...)`, `viewOk`, `pv` | Quyền tương ứng |
| Tồn đầu kỳ (`/api/openstock`, `settings/openstock`) | `i_edit`, `s_in`, `m_edit`, `p_add` |
| Chuyển hàng (`/api/transfer`) | Xác nhận: `t_ok`; lập phiếu: `s_out`, `s_in` |
| Dừng kinh doanh mã (`products.stop`) | `p_del` |
| Lịch sử chỉnh sửa, Phiếu đã hủy, xóa, sửa: vào xem | `h_view` |
| Giá vốn, tiền công trong hai màn đó | `p_cost`, `m_pay` |
| Ghi thẳng dữ liệu (`/api/set`, `update`, `delete`) | Bảng dưới |

**Theo vai trò (không có nút bật, tắt):**

| Việc | Ai |
| --- | --- |
| Vào màn Nhân viên, tạo, sửa, khóa, xóa tài khoản, sửa quyền | Admin, Chủ shop theo bảng trên |
| Mật mã thao tác, mật khẩu bảo mật, Cài đặt chung | Admin |
| Sao lưu, khôi phục, xóa toàn bộ, xuất toàn bộ dữ liệu | Admin |
| Khôi phục phiếu, xóa lịch sử chỉnh sửa | Admin, Chủ shop |
| Gán nhân viên vào chi nhánh; không bị giới hạn theo chi nhánh | Admin, Chủ shop |
| Xác nhận thay chi nhánh | Admin, Chủ shop, và phải có `t_ok` |
| Giao việc cắt, giao hàng | Admin, Chủ shop, Thủ kho |

**Quyền ghi kiểm ở server (dự kiến, đối chiếu lại với từng nút của app khi viết test):**

| Dữ liệu | Quyền |
| --- | --- |
| Mã hàng | Thêm `p_add`, sửa `p_edit`, dừng kinh doanh `p_del` |
| Phiếu kho | Nhập `s_in`, khách trả `s_ret`, bán `s_out`, trả NCC `s_rets`, kiểm kê `p_edit`; sửa phiếu `o_edit`, hủy `o_cancel` |
| Phiếu sắp hàng | `s_pick` |
| Khách, NCC | Thêm, sửa `k_edit`; xóa `k_del` |
| Thu chi công nợ | Ghi `k_pay`, xóa `y_del` |
| Sản xuất | Ghi `m_edit`, nhập kho hoàn thiện `m_done`, tiền công `m_pay` |
| Vốn, chi phí, NVL, định mức | `i_edit` |
| Bàn giao | `c_send` |

Phần app tự ghi kèm (bán hàng làm giảm tồn, thu tiền ngay trên phiếu bán, may trừ vải) đi theo quyền của việc chính, không đòi thêm quyền.

## Quy tắc thêm

1. Bản ghi tài khoản có dấu "đã đặt quyền". Admin, Chủ shop chưa có dấu này được coi là đủ quyền; lúc khởi động, bản ghi quyền cũ của Chủ shop được đặt lại đủ. Không đổi cấu trúc bảng.
2. Luôn còn ít nhất một Admin đủ quyền; lần lưu làm mất điều này bị từ chối, có câu báo.
3. Quyền chỉ ghi được qua `/api/accounts`. Admin không ghi thẳng `staff` nữa. Khôi phục bản sao lưu giữ quyền hiện tại của Admin, Chủ shop.
4. Người sửa chỉ bật được quyền mà chính họ đang có. Không có quy tắc này, Chủ shop bị tắt "Xem lợi nhuận" có thể tạo tài khoản khác có quyền đó để xem.
5. Đổi quyền có hiệu lực ngay trên máy đang mở và ghi vào Lịch sử chỉnh sửa.

## Giới hạn

- Quyền **xem** được chặn ở màn hình app. Dữ liệu gốc vẫn tải về máy vì báo cáo, công nợ, giá vốn tính ở trình duyệt; người rành kỹ thuật vẫn đọc được. Lọc từ server thuộc CR-009.
- Admin bị tắt quyền xem vẫn sao lưu, xuất toàn bộ dữ liệu được, vì hai việc này theo vai trò.

## Ảnh hưởng số liệu

Không đổi công thức nào.

## Điều kiện nghiệm thu

1. Admin mở từng loại tài khoản đều thấy danh sách quyền theo nhóm, có số đang bật.
2. Admin tắt "Xem lợi nhuận" của Chủ shop: máy đang mở mất ngay, tải lại vẫn mất, bật lại thì có.
3. Admin tắt một quyền ghi của Admin khác: người đó gọi thẳng server bị 403.
4. Chủ shop gọi thẳng API đổi quyền của Admin, Chủ shop khác, chính mình: 403, dữ liệu không đổi. Đổi của Bán hàng, Thủ kho: lưu được.
5. Tạo Thủ kho bỏ một quyền trong mẫu: tài khoản mới không có quyền đó.
6. Tài khoản Admin, Chủ shop có từ trước vẫn đủ quyền sau khi cập nhật.
7. Tắt quyền của Admin đủ quyền cuối cùng: bị từ chối, có câu báo.
8. Màn 360 px không tràn ngang.
