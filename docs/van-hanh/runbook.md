# Runbook vận hành kamyhome production

Cho người làm IT của shop. Mỗi mục là một việc, làm theo thứ tự. Mật khẩu, khóa không ghi vào file này: chỉ nằm trong biến môi trường Hostinger và `local/.env.hostinger-prod` trên máy IT (không lên git).

Chỗ ghi **[chờ chốt]** là thông tin chưa có (Câu hỏi mở trong `docs/superpowers/plans/2026-12-18-kamyhome-production.md`).

## 0. Bức tranh chung

| Thứ | Giá trị |
| --- | --- |
| Domain production | **[chờ chốt]** (Câu hỏi mở 1) |
| Bản thử (demo) | `kamyhome.manabihub.me`, nhánh `demo`, không đăng nhập, dữ liệu Excel. Giữ để khách thử nghiệp vụ mới |
| Mã nguồn | GitHub `hainc08/kamy_home`. `dev` làm việc → `main` (CI xanh) → `prod` (tự deploy) |
| Chạy | Hostinger Node.js, express, file chạy `local/server.mjs`, Node 22, **một tiến trình** (dữ liệu giữ trong bộ nhớ, không chạy hai bản cùng database) |
| Database | MariaDB `u774510961_kamyhome_prod` (riêng, không dùng chung với demo) |
| Thư mục dữ liệu | `KAMY_DATA_DIR=/home/u774510961/kamyhome-prod-data`: `assets/` ảnh mới, `assets/legacy/` ảnh cũ từ claude.ai, `backups/` sao lưu tự động |
| Kiểm sống | `https://<domain>/healthz` → `{"ok":true,"store":"mysql",...}` |

Biến môi trường production (Hostinger → Website → Node.js → Environment variables):

| Biến | Giá trị |
| --- | --- |
| `KAMY_ENV` | `production` |
| `KAMY_DB` | `mysql` |
| `KAMY_SIGNUP` | `invite` |
| `OWNER_EMAILS` | email chủ shop, nhiều email cách nhau dấu phẩy **[chờ chốt]** (Câu hỏi mở 2) |
| `KAMY_DATA_DIR` | `/home/u774510961/kamyhome-prod-data` |
| `MYSQL_HOST` / `MYSQL_PORT` | `127.0.0.1` / `3306` (không dùng `srv1986.hstgr.io` trong app) |
| `MYSQL_DATABASE` / `MYSQL_USER` / `MYSQL_PASSWORD` | của database prod |

**Không** đặt `KAMY_AUTH`, **không** đặt `KAMY_NOINDEX`. Thiếu hoặc sai một trong các dòng trên thì server từ chối khởi động và ghi `Lỗi cấu hình: ...` vào log: đó là chủ ý, sửa biến rồi lưu lại.

## 1. Dựng production lần đầu (Task 9)

Làm sau khi có câu trả lời Câu hỏi mở 1, 2 và bài đối chiếu số liệu (`doi-chieu-so-lieu.md`) đã đạt.

1. Trên `main` đã xanh CI: `git branch prod main && git push -u origin prod` (cần anh/chị cho phép).
2. Hostinger: tạo website Node.js cho domain production, Git auto-deploy nhánh `prod`, `app_type=express`, `entry_file=local/server.mjs`, Node 22 (giống cấu hình đang chạy ở `kamyhome.manabihub.me`).
3. Tạo database `u774510961_kamyhome_prod`, mật khẩu sinh ngẫu nhiên, ghi vào `local/.env.hostinger-prod`.
4. Đặt biến môi trường như bảng mục 0, lưu (app khởi động lại).
5. Kiểm, đủ cả 7 dòng mới coi là xong:
   - [ ] `https://<domain>/healthz` → `ok:true`, `store:"mysql"`
   - [ ] Trình duyệt báo HTTPS hợp lệ (ổ khóa)
   - [ ] Email lạ đăng ký → "Email này chưa được chủ cửa hàng mời"
   - [ ] Chủ đăng ký được, app hiện quyền chủ shop
   - [ ] Chủ mời một email thử → email đó đăng ký được; chủ mở màn Nhân viên thấy người đó có đúng quyền
   - [ ] **Ghi thử một phiếu rồi xóa** (xác nhận lệnh ghi qua được proxy Hostinger, không bị `bad-origin`)
   - [ ] Đăng xuất về form đăng nhập

## 2. Đưa bản mới lên (deploy)

1. Sửa trên `dev`, CI xanh.
2. Merge `dev` → `main`, CI xanh.
3. Thử trên demo trước nếu thay đổi chạm giao diện hoặc nghiệp vụ: merge `main` → `demo`, push, khách thử (**cần anh/chị cho phép**).
4. Merge `main` → `prod`, push (**cần anh/chị cho phép**). Hostinger tự build và khởi động lại (khoảng 1–2 phút; trong lúc đó app báo mất kết nối rồi tự nối lại).
5. Kiểm `/healthz` (`uptimeS` nhỏ = vừa khởi động lại), mở app xem một màn có số.

Chỉ đưa lên `demo`/`prod` commit đã xanh CI trên `main`.

## 3. Quay lại bản trước (rollback)

Bản mới lỗi:

- Bằng git (chắc chắn): `git revert <commit-lỗi>` trên `main`, CI xanh, merge sang `prod`, push (cần anh/chị cho phép). Hostinger tự deploy lại.
- Nếu hPanel có lịch sử deploy của website Node.js: chọn bản trước và deploy lại (kiểm lần đầu khi dựng production, ghi đường đi chính xác vào đây).

Dữ liệu không mất khi rollback (nằm trong database, không nằm trong code).

## 4. Sao lưu và khôi phục

**Sao lưu tự động** (đã có trong server): 02:00 giờ Việt Nam mỗi ngày, và ngay khi khởi động nếu bản mới nhất cũ hơn 24 giờ. File `KAMY_DATA_DIR/backups/kamyhome-YYYYMMDD-HHmm.json.gz`, giữ 14 bản mới nhất. Lỗi sao lưu chỉ ghi log `Sao lưu lỗi: ...`, app vẫn chạy.

Kiểm hằng tuần: hPanel → File Manager → `kamyhome-prod-data/backups` có file của hôm nay. Tải bản mới nhất về máy IT (lưu ngoài git, ổ có mã hóa).

Ảnh (`kamyhome-prod-data/assets`) **không** nằm trong file sao lưu: mỗi tuần nén thư mục này trong File Manager rồi tải về máy. Sao lưu tài khoản của Hostinger là lớp thứ hai.

**Khôi phục** (mất dữ liệu, ghi nhầm hàng loạt):

1. Báo nhân viên ngừng ghi. Chọn file sao lưu (bản trước sự cố), tải về máy.
2. hPanel → Databases → Remote MySQL: thêm IP máy IT.
3. Trên máy, với biến của database prod (`local/.env.hostinger-prod`, đổi `MYSQL_HOST=srv1986.hstgr.io`):
   ```
   node local/import-json.mjs kamyhome-YYYYMMDD-HHmm.json.gz --replace
   ```
   Bảng in ra: "đã nạp" = "file ghi" ở mọi nhóm. Sao lưu của server giữ cả `pin`, `secure`.
4. Xóa IP khỏi Remote MySQL.
5. Khởi động lại app (lưu lại biến môi trường không đổi gì, hoặc Redeploy) để server đọc dữ liệu mới. **Bắt buộc**: server đang chạy vẫn giữ dữ liệu cũ trong bộ nhớ.
6. Mở app kiểm vài số chủ shop nhớ (tồn quỹ, công nợ lớn).

`--replace` xóa các nhóm có trong file rồi nạp lại; không có `--replace` thì bản ghi tạo sau thời điểm sao lưu vẫn còn (trộn).

## 5. Quên mật khẩu

Không có gửi email đặt lại. IT làm:

1. Mở Remote MySQL cho IP máy như mục 4.
2. `node local/reset-password.mjs <email>` (biến database prod). In một dòng `Mật khẩu mới của <email>: ...`, đăng xuất mọi máy của email đó.
3. Xóa IP khỏi Remote MySQL, **khởi động lại app** (bắt buộc, như mục 4 bước 5).
4. Gửi mật khẩu mới cho người đó qua kênh riêng (gặp trực tiếp, gọi điện), nhắc đổi sau khi vào.

Mật mã thao tác (PIN) và mật khẩu bảo mật trong app do chủ shop tự đặt lại trong app, không qua lệnh.

## 6. Nhân viên

- **Thêm**: chủ vào màn Nhân viên → mời email, chọn vai trò → gửi link (link là domain đang chạy). Người đó mở link, đăng ký bằng đúng email được mời. Chủ mở lại màn Nhân viên để ghép quyền.
- **Bỏ**: chủ xóa người đó ở màn Nhân viên. Người đó vẫn đăng nhập được nhưng không còn đọc, ghi dữ liệu nào (server chỉ cho chủ, người có `staff` hoặc lời mời truy cập). Muốn chặn cả đăng nhập: đặt lại mật khẩu cho email đó (mục 5) và không gửi mật khẩu mới.

## 7. Theo dõi và sự cố

- **UptimeRobot** (hoặc tương đương): kiểm `https://<domain>/healthz` mỗi 5 phút, báo về email/Zalo IT khi không trả 200.
- **Bị khóa đăng nhập** ("Sai quá nhiều lần, thử lại sau 15 phút"): sai 5 lần trong 15 phút thì email đó bị khóa 15 phút. Máy đang đăng nhập sẵn không bị ảnh hưởng. Nếu bị khóa liên tục mà chủ không tự nhập sai: có người đang dò mật khẩu; khởi động lại app để mở khóa ngay và báo IT xem log.
- **App báo mất kết nối liên tục**: kiểm `/healthz`; không trả lời → hPanel → Node.js xem log; `Lỗi cấu hình` → sửa biến môi trường; `Không kết nối được nơi lưu dữ liệu` → kiểm database và mật khẩu `MYSQL_*`.
- **Phiên đăng nhập** hết hạn sau 180 ngày: người dùng đăng nhập lại, không mất dữ liệu.

## 8. Chuyển hẳn từ claude.ai sang web (go-live, Task 10)

Làm một lần, ngoài giờ bán, ngày **[chờ chốt]** (Câu hỏi mở 4).

1. Hẹn giờ chốt với khách. Thông báo nhân viên: từ giờ đó ngừng ghi trên claude.ai.
2. Chủ shop tải "Tải toàn bộ dữ liệu (JSON)" lần cuối và ảnh, chụp màn các ô trong `doi-chieu-so-lieu.md` mục 3.
3. Nạp vào database prod qua Remote MySQL tạm (như mục 4): `import-json --replace`, rồi chép ảnh vào `kamyhome-prod-data/assets/legacy` (chạy `import-assets.mjs` ở máy vào một thư mục tạm, nén `assets/legacy`, tải lên bằng File Manager). Xóa Remote MySQL, khởi động lại app.
4. Đối chiếu số trên production theo `doi-chieu-so-lieu.md`. **Lệch một ô → dừng**, khách tiếp tục dùng claude.ai, không mở bản web cho nhân viên.
5. Đạt → chủ đăng nhập, đặt lại mật mã thao tác (PIN) và mật khẩu bảo mật (không chuyển được từ claude.ai), mời lại nhân viên (mục 6).
6. 7 ngày đầu: mỗi ngày kiểm `/healthz`, có file sao lưu mới trong `backups/`, hỏi khách số cuối ngày có khớp sổ tay không.
