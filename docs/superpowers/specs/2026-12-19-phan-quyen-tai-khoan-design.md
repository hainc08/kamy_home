# Thiết kế: tài khoản 3 cấp, giao việc cắt và giao hàng (CR-003)

Ngày 19/12/2026. Người duyệt: chủ dự án (yêu cầu "nếu ok thì cập nhật vào spec và tiến hành code"). Làm trên `dev`; demo không có đăng nhập nên không đổi gì.

## Mục tiêu
Admin, Chủ shop, Member đăng nhập bằng tài khoản và mật khẩu do người quản lý cấp. Thợ cắt và người giao chỉ thấy việc của mình. Server là nơi chặn.

## Hướng đã cân nhắc
1. **Bản ghi `accounts/{uid}` trong bảng `docs`, việc được giao ở nhóm riêng `cutjobs`, `shipjobs`, trang riêng cho thợ (chọn).** Không đổi cấu trúc MySQL, không đụng phiếu kho, phiếu cắt nên số liệu không thể lệch.
2. Thêm cột vào bảng `users`, thêm trường vào `cutords`, `moves`. Phải đổi cấu trúc database; app gốc ghi đè phiếu có thể làm mất người được giao.
3. Ẩn bớt màn hình trong app cho thợ. Dữ liệu vẫn tải hết xuống máy, không đạt yêu cầu.

## Dữ liệu
- `users` (giữ cấu trúc): khóa `email` là email với tài khoản cũ và Admin, là `u:<uid>` với tài khoản tạo mới.
- `accounts/{uid}`: `{user, name, email, role, locked, at, by, pwAt?}`; `role` ∈ `admin | shop | sales | stock | cut | ship`. Chỉ ghi qua `/api/accounts*`, không gửi trong snapshot, không nạp lại bằng `import-json`.
- `staff/{uid}.rights`: như cũ, cho shop, sales, stock. Server bỏ khóa lạ và luôn tự đặt `a_staff` (đúng với shop, sai với member).
- `cutjobs/{id phiếu cắt}`: `{title, to, toName, st: todo|doing|reported, cut?, startedAt?, reportedAt?, by, at}`.
- `shipjobs/{id đơn bán}`: `{title, to, toName, st: todo|done, doneAt?, by, at}`.
- Admin = tài khoản có khóa email nằm trong `OWNER_EMAILS`. `role: admin` trong bản ghi chỉ là nhãn, không cấp quyền.

## API
| API | Ai | Việc |
|---|---|---|
| `POST /api/login {user, password}` | mọi người | Sai gì cũng báo "Tài khoản hoặc mật khẩu không đúng" |
| `GET /api/accounts` | Admin, Chủ shop | Danh sách, không có mật khẩu |
| `POST /api/accounts/create, update, password, delete` | Admin: shop và member. Chủ shop: member | Admin sửa được tên tài khoản, tên hiển thị của Admin |
| `GET /api/workers` | Admin, Chủ shop, Thủ kho | Tên người cắt, người giao đang hoạt động |
| `POST /api/job/assign {k: cut\|ship, id, uid}` | Admin, Chủ shop, Thủ kho | Giao, đổi, bỏ người |
| `GET /api/viec?day=`, `GET /api/viec/events`, `POST /api/viec/act {id, a, cut?}` | cut, ship | Việc của mình |

`/` trả trang đăng nhập khi chưa đăng nhập, `viec.html` cho cut, ship, app cho người còn lại. Với cut, ship mọi API khác trả 403.

## Kẽ hở tìm thấy khi soát và cách vá
1. Khai email của Admin để thành Admin → khóa tài khoản mới là `u:<uid>`, không bao giờ khớp `OWNER_EMAILS`; email đó còn bị từ chối.
2. Quyền cũ trong `invites` (theo email) có thể cấp quyền lại → server không đọc quyền từ `invites` nữa.
3. Member ghi thẳng `staff`, `invites`, `meta`, tên mình trong `members` để leo quyền hoặc giả tên trong Lịch sử → chặn; tên, email trong `members` luôn lấy từ tài khoản.
4. Chủ shop tự cấp quyền quản lý tài khoản cho member → server bỏ `a_staff`.
5. Lưu việc vào phiếu cắt hay đơn bán thì app ghi đè mất hoặc ảnh hưởng số liệu → nhóm riêng.
6. Đổi vai trò khi người đó đang mở app → đăng xuất mọi máy.
7. Dò tên tài khoản qua thông báo lỗi, thời gian trả lời → một thông báo, luôn băm mật khẩu, đếm lần sai cả với tên không có.
8. Nạp lại bản sao lưu cũ làm sống lại tài khoản đã khóa → `import-json` bỏ qua `accounts`.
9. Bỏ tự đăng ký thì máy chủ mới không có Admin → `reset-password.mjs <email trong OWNER_EMAILS>` tạo Admin, in tên tài khoản và mật khẩu ngẫu nhiên.

Thêm: thợ cắt báo nhầm có nút "Sửa lại" khi Thủ kho chưa xác nhận; app có nút Đăng xuất trong Cài đặt, vì nhiều người dùng chung máy.

## Chuyển tài khoản cũ (lúc server khởi động)
Tài khoản có khóa email mà chưa có `accounts`: tên = phần trước @ (bỏ ký tự lạ, trùng thì thêm số, Admin được xét trước). Vai trò: có `a_staff` → shop; có `s_in` → stock; còn lại sales; quyền trong `staff` giữ nguyên. Đã bị xóa khỏi nhân viên → khóa. Quyền còn ở lời mời thì chép sang `staff`. Lời mời của người chưa từng vào không dùng được nữa, Admin tạo tài khoản cho họ.

## Không làm
Gửi mail báo cáo; chặn từng quyền chi tiết của Bán hàng, Thủ kho ở server (lỗi NV-05, NV-06 đã ghi nhận); thu hộ COD; giao đơn của chi nhánh.
