# CR-003: Tài khoản 3 cấp, màn việc của thợ cắt và người giao

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: chủ dự án
- Commit demo: không có (demo không đăng nhập nên không thử được phân quyền; chủ dự án duyệt làm thẳng trên dev)
- Spec đã chốt: Rồi (19/12/2026, `docs/spec/00` mục 3, `03` mục 3.8, `06` mục 6.1 và 6.2)
- Trạng thái dev: Đang làm trên dev, chưa đẩy lên

## Yêu cầu (nguyên văn)

> Admin chủ phần mềm: có thể tạo các tài khoản và phân quyền. Bán hàng, thủ kho, quản lý (chủ shop): cho phép tạo tài khoản phân quyền như admin, nhưng không được phép thay đổi khóa khi xóa hay update. nv_cat: danh sách công việc cắt đang được giao (tổng cần làm, đang làm, chưa làm). nv_giao: danh sách các đơn cần giao đi (tổng số đơn cần giao, chưa giao, đã giao).

> 1- admin và chủ shop có quyền tạo tài khoản cho các member. 2- member gồm bán hàng, thủ kho, nhân viên cắt, nhân viên giao. 3- member login bằng account (ko cần login bằng mail). 4- không đổi được pass (không có chức năng quên pass), yêu cầu admin reset lại pass khi cần.

> 1- cho phép admin và chủ shop đặt lại pass cho member. 2- tất cả tài khoản chủ shop admin member login bằng account là được nhưng khi tạo vẫn có khai báo mail (sau này sẽ có chức năng gửi báo cáo tự động vào mail hàng ngày).

> sửa lại màn hình đăng nhập chỉ có account và pass là được

Thiết kế: `docs/superpowers/specs/2026-12-19-phan-quyen-tai-khoan-design.md`.
