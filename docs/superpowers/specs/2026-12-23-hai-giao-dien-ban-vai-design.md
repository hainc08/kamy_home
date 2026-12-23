# CR-037: Hai giao diện trong một app, bản thiết kế

Yêu cầu, câu trả lời của khách: `change_requests/2026-12-23-hai-giao-dien-ban-vai.md`. Tài liệu này ghi cách làm theo cách A đã duyệt. Chủ dự án duyệt ngày 23/12/2026.

**Khác với bản duyệt lúc đầu (đã sửa trong bài):** không thêm trường `home` mà thêm vai trò `fab` "Chỉ Bán vải", để tài khoản lạ mặc định bị từ chối ở Kamyhome; ô Bán vải chọn đủ 8 vai trò của Kamy vải; nút chuyển ở đầu trang bên vải nằm trong khung mở ra khi bấm tên mình.

## Mục tiêu

- Một website, một lần đăng nhập, hai giao diện: Sản xuất quần áo / bán hàng (Kamyhome) và Bán vải (toàn bộ Kamy vải).
- Hai bên không dùng chung dữ liệu nào ngoài tài khoản đăng nhập. Không có báo cáo gộp.
- Số liệu bán vải khớp bản Kamy vải đang chạy với cùng dữ liệu.

## Không làm

Nối kho vải bán với mục Vải, NVL của xưởng; đổi công thức của bên nào; đổi giao diện Kamy vải; đụng website, database Kamy vải đang chạy trên Hostinger trước khi có "CHỐT CHUYỂN".

## Cách đã cân nhắc

| Cách chạy Kamy vải trong server Kamyhome | Được | Mất |
| --- | --- | --- |
| **1. Gắn thẳng vào cùng tiến trình (chọn)** | Một tiến trình, dùng thẳng phiên đăng nhập, ít bộ nhớ trên Hostinger | Phải tách phần khởi động của `server.mjs` bên vải thành một hàm |
| 2. Chạy tiến trình con, Kamyhome chuyển tiếp yêu cầu | Gần như không sửa code Kamy vải | Hai tiến trình trên Hostinger, tiến trình con chết thì phải tự dựng lại, chuyển tiếp kênh cập nhật trực tiếp dễ lỗi |
| 3. Dịch Kamy vải sang lớp dữ liệu của Kamyhome | Chỉ còn một lớp lưu trữ | Hai lớp khác nhau ở cách kiểm phiên bản, ghi trọn gói, mật mã; dễ lệch số, phải kiểm lại từ đầu |

## Thiết kế

**Mã nguồn.** Chép `web/`, `server/`, `test/` của `kamyvai-web` (nhánh `dev`, ghi lại mã commit) vào `vai/`. Từ lúc đó sửa Kamy vải ở repo này; `kamyvai-web` giữ nguyên làm bản gốc để đối chiếu.

**Đường dẫn.** Kamy vải nằm ở `/vai/`. Server Kamyhome gặp đường dẫn này thì cắt phần đầu rồi giao cho `vai/server`. Trong trang, các chỗ gọi `/api/...`, `/_blob/...`, `/app.js`, `/app.css`, `/logout` đổi sang đường dẫn có `/vai`.

**Dữ liệu.** Một database MySQL riêng, khai bằng biến `VAI_MYSQL_*`. Ảnh và sao lưu hằng ngày ở `KAMY_DATA_DIR/vai`. Không đổi bảng nào của Kamyhome. Chưa khai biến này thì phần Bán vải tắt, Kamyhome chạy y như hiện nay. Kamy vải không kết nối được database thì chỉ `/vai/` báo lỗi, Kamyhome vẫn chạy.

**Đăng nhập.** Bỏ đăng nhập riêng của Kamy vải, dùng phiên của Kamyhome. Khóa, xóa tài khoản, đổi mật khẩu có tác dụng ngay ở cả hai bên.

**Tài khoản, quyền.** Bản ghi `accounts/{uid}` thêm:

| Trường | Nghĩa | Mặc định |
| --- | --- | --- |
| `vai` | Vai trò bên Bán vải (8 vai của Kamy vải); trống là không được vào | Trống |
| `role: "fab"` | Chỉ Bán vải: không vào Kamyhome | Tài khoản cũ giữ vai trò đang có |

- Quyền chi tiết bên vải vẫn theo bảng quyền của Kamy vải (`staff/{uid}` trong dữ liệu bên vải), sửa ở màn Nhân viên của bên Bán vải.
- Admin vào được cả hai bên, đủ quyền. Chủ shop Kamyhome **không** tự động vào được bên vải, Admin phải bật.
- Server chặn: vai trò `fab` thì mọi `/api/*` của Kamyhome trả 403; không có `vai` thì mọi `/vai/api/*` trả 403.
- Nhân viên cắt, Nhân viên giao giữ trang việc riêng, không có giao diện thứ hai.

**Chuyển giao diện.** Cài đặt của Kamyhome có dòng "Giao diện (máy này)" ngay trên dòng Ngôn ngữ, chỉ hiện với người vào được cả hai bên. Bên vải có dòng tương tự trong Cài đặt và một nút ở đầu trang. Máy nhớ lựa chọn cuối; mở app thì vào thẳng bên đó. Người chỉ có một bên thì luôn vào bên đó. Đang soạn phiếu chưa lưu thì hỏi trước khi chuyển.

**Mật mã.** Hai bên giữ mật mã riêng, vì mỗi bên có cách kiểm riêng.

**Sao lưu, xóa toàn bộ.** Mỗi bên chỉ sao lưu, khôi phục, xóa dữ liệu của mình.

## Chia đợt

| Đợt | Nội dung | Kiểm bằng |
| --- | --- | --- |
| 1 | Đưa mã vào `vai/`, chạy ở `/vai/` với dữ liệu riêng, dùng phiên Kamyhome | Toàn bộ test của Kamy vải chạy xanh trong repo này, gồm bộ so số liệu chuẩn |
| 2 | Vai trò `fab`, trường `vai`, ô chọn ở màn Nhân viên, chặn ở server | Test từng vai trò gọi thẳng server hai bên |
| 3 | Dòng Giao diện, nút chuyển, nhớ theo máy | Test giao diện trên điện thoại, máy tính |
| 4 | Công cụ chuyển dữ liệu từ bản kamy-vai-dev, đối chiếu tồn, công nợ, quỹ, lãi lỗ trước và sau | Chạy thử trên bản sao; chuyển thật chờ "CHỐT CHUYỂN" |

## Cần chủ dự án

1. Duyệt bản này.
2. Trước khi đưa đợt 1 lên trang dev: tạo thêm một database MySQL trên Hostinger cho phần Bán vải và thêm biến môi trường. Phần làm trên máy không cần việc này.
3. Trước đợt 4: tài khoản bên Kamy vải có tên trùng với Kamyhome thì hai tài khoản có phải cùng một người không. Công cụ sẽ liệt kê các tên trùng, không tự gộp.

## Nghiệm thu

1. Admin chuyển qua lại không phải đăng nhập lại.
2. Bán một phiếu bên vải: mọi số bên Kamyhome không đổi, và ngược lại.
3. Nhân viên chỉ có bên vải gọi thẳng `/api/` của Kamyhome: bị từ chối, không nhận dữ liệu nào.
4. Khóa tài khoản: cả hai bên đăng xuất ngay.
5. Tắt database bên vải: Kamyhome vẫn bán hàng bình thường.
6. Cùng một bộ dữ liệu, tồn, công nợ, quỹ, vốn, lãi lỗ ở `/vai/` bằng đúng bản Kamy vải gốc.
