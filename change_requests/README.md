# Change request (CR)

Mỗi yêu cầu thay đổi một file, tên `YYYY-MM-DD-<tên-ngắn>.md`. Từ 19/12/2026 làm và soát thẳng trên nhánh `dev`, không dùng `demo` nữa (xem `AGENTS.md`); cột "Commit demo" chỉ còn cho các CR cũ.

## Bảng tổng

| Mã | Ngày | Nội dung | Commit demo | Spec đã chốt | Trạng thái dev |
| --- | --- | --- | --- | --- | --- |
| [CR-001](2026-12-18-sua-theo-ra-soat.md) | 18/12/2026 | Tồn âm cho nhập + lý do kiểm kê, quyền tồn đầu kỳ, quản lý nhân viên, chặn nhân viên đã xóa, lịch sử thay đổi | 47e585f | Chưa | Đã merge vào dev — c0c059e, 19/12/2026 |
| [CR-002](2026-12-19-lenh-ghim-nut-dinh-kem.md) | 19/12/2026 | Khôi phục lệnh ghim và nút đính kèm ảnh, file ở các ô tìm kiếm | 5f14d8a | Chưa | Đã merge vào dev — f29f121, 19/12/2026 |
| [CR-003](2026-12-19-phan-quyen-tai-khoan.md) | 19/12/2026 | Đăng nhập bằng tài khoản, 3 cấp Admin, Chủ shop, Member; giao việc cắt, giao hàng; trang việc; màn Nhân viên danh sách → chi tiết | Không có (làm thẳng trên dev) | Rồi, 19/12/2026 | Đã merge vào dev — 7756277, 19/12/2026 (chờ test) |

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
