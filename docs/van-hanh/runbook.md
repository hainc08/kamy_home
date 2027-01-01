# Runbook vận hành kamyhome production

Cho người làm IT của shop. Mỗi mục là một việc, làm theo thứ tự. Mật khẩu, khóa không ghi vào file này: chỉ nằm trong biến môi trường Hostinger và `local/.env.hostinger-prod` trên máy IT (không lên git).

Đường đi trong hPanel ghi ở đây (menu Environment variables, File Manager, Remote MySQL, lịch sử deploy) chưa kiểm hết trên giao diện thật: lần đầu dựng production, đi theo và sửa lại cho đúng.

Chỗ ghi **[chờ chốt]** là thông tin chưa có (Câu hỏi mở trong `docs/superpowers/plans/2026-12-18-kamyhome-production.md`).

## 0. Bức tranh chung

| Thứ | Giá trị |
| --- | --- |
| Domain production | **[chờ chốt]** (Câu hỏi mở 1) |
| Bản thử (demo) | `kamyhome.manabihub.me`, nhánh `demo`, không đăng nhập, dữ liệu Excel. Giữ để khách thử nghiệp vụ mới |
| Bản dev | `kamy-home-dev.manabihub.me`, nhánh `dev` tự deploy, có đăng nhập thật như production (mục 0b) |
| Mã nguồn | GitHub `hainc08/kamy_home`. yêu cầu mới làm và chốt trên `demo` → `dev` → `main` (CI xanh) → `prod` (tự deploy) |
| Chạy | Hostinger Node.js, express, file chạy `local/server.mjs`, Node 22, **một tiến trình** (dữ liệu giữ trong bộ nhớ, không chạy hai bản cùng database) |
| Database | MariaDB `u774510961_kamyhome_prod` (riêng, không dùng chung với demo) |
| Thư mục dữ liệu | `KAMY_DATA_DIR=/home/u774510961/kamyhome-prod-data`: `assets/` ảnh mới, `assets/legacy/` ảnh cũ từ claude.ai, `backups/` sao lưu tự động |
| Kiểm sống | `https://<domain>/healthz` → `{"ok":true,"store":"mysql",...}` |

Biến môi trường production (hPanel → website → Node.js → biến môi trường):

| Biến | Giá trị |
| --- | --- |
| `KAMY_ENV` | `production` |
| `KAMY_DB` | `mysql` |
| `KAMY_SIGNUP` | `invite` |
| `OWNER_EMAILS` | email chủ shop, nhiều email cách nhau dấu phẩy **[chờ chốt]** (Câu hỏi mở 2) |
| `KAMY_DATA_DIR` | `/home/u774510961/kamyhome-prod-data` |
| `MYSQL_HOST` / `MYSQL_PORT` | `127.0.0.1` / `3306` (không dùng `srv1986.hstgr.io` trong app) |
| `MYSQL_DATABASE` / `MYSQL_USER` / `MYSQL_PASSWORD` | của database prod |

**Không** đặt `KAMY_AUTH`, **không** đặt `KAMY_NOINDEX`.
Hai nút xóa để thử (CR-050) tự ẩn ở production. Trang dev đang hiện vì có `KAMY_NOINDEX=1`; muốn tắt ở dev thì đặt `KAMY_XOA_THU=0`. Đừng đặt `KAMY_XOA_THU=1` ở production.
Giao diện mới (CR-062) cũng vậy: trang dev tự bật vì có `KAMY_NOINDEX=1`, muốn xem giao diện cũ ở dev thì đặt `KAMY_GD=cu`. Production giữ giao diện cũ cho tới khi đặt `KAMY_GD=moi`.

`KAMY_ENV=production` là dòng **bật** bộ kiểm cấu hình. Có dòng này mà thiếu hoặc sai `KAMY_DB`, `KAMY_SIGNUP`, `OWNER_EMAILS`, `KAMY_DATA_DIR` (hoặc có `KAMY_AUTH=none`) thì server từ chối khởi động, log ghi `Lỗi cấu hình: ...`. **Quên `KAMY_ENV` thì không có gì được kiểm**: đăng ký mở, người đăng ký đầu tiên trên database trống thành chủ shop. Vì vậy checklist mục 1 bắt buộc thử "email lạ bị từ chối". Thiếu `MYSQL_DATABASE`/`USER`/`PASSWORD` thì không phải lỗi cấu hình: server thử kết nối khoảng 60 giây rồi dừng với `Không kết nối được nơi lưu dữ liệu`.

**Dừng app tạm thời** (khi nạp, khôi phục dữ liệu, đặt lại mật khẩu): tạm xóa biến `KAMY_SIGNUP` rồi lưu. Server khởi động lại, gặp `Lỗi cấu hình` và không chạy, không ai ghi được. Xong việc đặt lại `KAMY_SIGNUP=invite`, lưu: server khởi động và đọc dữ liệu mới.

**Chạy lệnh từ máy IT vào database prod**: tạo `local/.env.hostinger-prod-remote` (gitignore) là bản sao `local/.env.hostinger-prod` với `KAMY_DB=mysql`, `MYSQL_HOST=srv1986.hstgr.io`, `MYSQL_PORT=3306`. Mọi lệnh dưới đây chạy kèm `--env-file` (chạy được cả PowerShell lẫn bash, và đè lên `local/.env` của máy):

```
node --env-file=local/.env.hostinger-prod-remote local/<lệnh>.mjs ...
```

Thiếu `--env-file` thì lệnh đọc `local/.env` và ghi vào **database trên máy**, không phải prod: luôn nhìn dòng đầu bảng in ra (`Đã nạp ... vào mysql`) và kiểm lại.

## 0b. Bản dev (dựng ngày 19/12/2026)

| Thứ | Giá trị |
| --- | --- |
| Domain | `kamy-home-dev.manabihub.me` (không dùng dấu `_`: không xin được chứng chỉ HTTPS) |
| Database | `u774510961_kamyhome_dev` |
| Thư mục dữ liệu | `/home/u774510961/kamyhome-dev-data` |
| Biến môi trường | `KAMY_ENV`, `KAMY_DB`, `KAMY_SIGNUP`, `OWNER_EMAILS`, `KAMY_DATA_DIR` như production, thêm `KAMY_NOINDEX=1`; `DB_*` và `DATABASE_URL` do Hostinger tự ghi |

Ghi nhận khi dựng thật:

- Tạo website trên tên miền phụ của `manabihub.me`: Hostinger tự thêm DNS và chứng chỉ HTTPS, không phải sửa tay. Đừng mở domain trước khi tạo xong: máy đã hỏi sớm sẽ nhớ kết quả "không có" một lúc.
- Database tạo bằng chức năng "setup website database" của Hostinger: mật khẩu do Hostinger sinh, chỉ nằm trong `DB_PASSWORD`, không xem lại được qua API. Cần nạp dữ liệu từ máy IT thì đặt mật khẩu mới cho database rồi sửa `DB_PASSWORD` **và** `DATABASE_URL`.
- Đổi biến môi trường qua API là **thay cả bộ**: gửi thiếu `DB_*` là mất kết nối database. Sửa một biến thì làm trong hPanel.

## 1. Dựng production lần đầu (Task 9)

Làm sau khi có câu trả lời Câu hỏi mở 1, 2 và bài đối chiếu số liệu (`doi-chieu-so-lieu.md`) đã đạt.

1. Trên `main` đã xanh CI: `git branch prod main && git push -u origin prod` (cần anh/chị cho phép).
2. Hostinger: tạo website Node.js cho domain production, Git auto-deploy nhánh `prod`, `app_type=express`, `entry_file=local/server.mjs`, Node 22 (giống cấu hình đang chạy ở `kamyhome.manabihub.me`).
3. Tạo database `u774510961_kamyhome_prod`, mật khẩu sinh ngẫu nhiên, ghi vào `local/.env.hostinger-prod`.
4. Đặt biến môi trường như bảng mục 0, lưu (app khởi động lại).
5. Kiểm, đủ cả 7 dòng mới coi là xong:
   - [ ] `https://<domain>/healthz` → `ok:true`, `store:"mysql"`
   - [ ] Trình duyệt báo HTTPS hợp lệ (ổ khóa)
   - [ ] Tạo Admin: dừng app, chạy `reset-password.mjs <email trong OWNER_EMAILS>` như mục 5, bật lại app
   - [ ] Tài khoản lạ → "Tài khoản hoặc mật khẩu không đúng"; Admin đăng nhập được, có mục Sao lưu trong Cài đặt
   - [ ] Admin tạo một tài khoản thử → đăng nhập được đúng quyền
   - [ ] **Ghi thử một phiếu rồi xóa** (xác nhận lệnh ghi qua được proxy Hostinger, không bị `bad-origin`)
   - [ ] Đăng xuất về form đăng nhập
   - [ ] Xóa tài khoản thử ở màn Nhân viên (không để sót sang go-live)

## 2. Đưa bản mới lên (deploy)

1. Yêu cầu mới: làm trên `demo`, khách thử và chốt (mỗi yêu cầu một file trong `change_requests/`).
2. Đã chốt: cherry-pick sang `dev`, ghi trạng thái trong file CR, CI xanh. Không merge thẳng `demo` ↔ `dev`.
3. Merge `dev` → `main`, CI xanh.
4. Merge `main` → `prod`, push (**cần anh/chị cho phép**). Hostinger tự build và khởi động lại (khoảng 1–2 phút; trong lúc đó app báo mất kết nối rồi tự nối lại).
5. Kiểm `/healthz` (`uptimeS` nhỏ = vừa khởi động lại), mở app xem một màn có số.

Chỉ đưa lên `prod` commit đã xanh CI trên `main`.

## 3. Quay lại bản trước (rollback)

Bản mới lỗi:

- Bằng git (chắc chắn): `git revert <commit-lỗi>` trên `main`, CI xanh, merge sang `prod`, push (cần anh/chị cho phép). Hostinger tự deploy lại.
- Nếu hPanel có lịch sử deploy của website Node.js: chọn bản trước và deploy lại (kiểm lần đầu khi dựng production, ghi đường đi chính xác vào đây).

Dữ liệu không mất khi rollback (nằm trong database, không nằm trong code).

## 4. Sao lưu và khôi phục

**Sao lưu tự động** (đã có trong server): 02:00 giờ Việt Nam mỗi ngày, và ngay khi khởi động nếu bản mới nhất cũ hơn 24 giờ. File `KAMY_DATA_DIR/backups/kamyhome-YYYYMMDD-HHmm.json.gz`, giữ 30 ngày (CR-114). Lỗi sao lưu chỉ ghi log `Sao lưu lỗi: ...`, app vẫn chạy.

Kiểm hằng tuần: hPanel → File Manager → `kamyhome-prod-data/backups` có file của hôm nay. Tải bản mới nhất về máy IT (lưu ngoài git, ổ có mã hóa).

Ảnh (`kamyhome-prod-data/assets`) **không** nằm trong file sao lưu: mỗi tuần nén thư mục này trong File Manager rồi tải về máy. Sao lưu của Hostinger (tùy gói) là lớp thứ hai: kiểm trong hPanel gói đang có sao lưu tự động không.

**File sao lưu có gì, không có gì**: có toàn bộ dữ liệu app (hàng, phiếu, công nợ, thu chi, nhân viên `staff`, lời mời `invites`, cài đặt, PIN, mật khẩu bảo mật). **Không** có **lịch sử thay đổi** (chỉ nằm trong database, dựa vào sao lưu database của Hostinger). **Không** có mật khẩu và phiên đăng nhập: các bảng `users`, `sessions`, `meta` của database. Danh sách tài khoản (`accounts`) trong file không được nạp lại, để tài khoản đã khóa, đã xóa không sống lại. Khôi phục vào database còn nguyên bảng tài khoản thì mọi người đăng nhập như cũ. Nếu mất cả database: tạo lại Admin bằng `reset-password.mjs` (mục 5), rồi Admin tạo lại tài khoản cho từng người (tài khoản mới có mã mới, quyền và việc được giao cũ không tự gắn).

**Khôi phục** (mất dữ liệu, ghi nhầm hàng loạt):

1. Báo nhân viên ngừng ghi. Chọn file sao lưu (bản trước sự cố), tải về máy.
2. **Dừng app** (mục 0: tạm xóa `KAMY_SIGNUP`). Bắt buộc: app đang chạy giữ dữ liệu cũ trong bộ nhớ, một lần ghi từ tab còn mở sẽ ghi đè lên dữ liệu vừa khôi phục.
3. hPanel → Remote MySQL của database prod: thêm IP máy IT.
4. Trên máy:
   ```
   node --env-file=local/.env.hostinger-prod-remote local/import-json.mjs kamyhome-YYYYMMDD-HHmm.json.gz --replace
   ```
   Dòng đầu phải là `Đã nạp ... vào mysql`; bảng: "đã nạp" = "file ghi" ở mọi nhóm. Sao lưu của server giữ cả `pin`, `secure`.
5. Xóa IP khỏi Remote MySQL.
6. Bật lại app (đặt lại `KAMY_SIGNUP=invite`).
7. Chủ shop kiểm: vài số mình nhớ (tồn quỹ, công nợ lớn); **quyền chi tiết ở màn Nhân viên** (về như lúc sao lưu; tài khoản, khóa và mật khẩu thì giữ như hiện tại; ai được tạo hoặc đổi vai trò sau bản sao lưu thì nhận quyền mẫu của vai trò, log server ghi "đã đặt lại quyền mẫu" kèm tên: mở từng người tích lại quyền); PIN và cài đặt (cũng về như lúc sao lưu).

Lịch sử thay đổi không bị lệnh khôi phục nạp đè hay xóa: khôi phục xong vẫn xem được ai đã sửa gì trước sự cố. Bản thân lần khôi phục không ghi vào lịch sử.

`--replace` xóa các nhóm có trong file rồi nạp lại; không có `--replace` thì bản ghi tạo sau thời điểm sao lưu vẫn còn (trộn).

## 5. Quên mật khẩu

**Member**: Admin hoặc Chủ shop vào Nhân viên → Đặt lại mật khẩu. **Chủ shop**: Admin đặt lại ở cùng chỗ. Không cần IT.

**Admin quên mật khẩu, hoặc tạo Admin đầu tiên trên máy chủ trống**: IT làm:

1. Dừng app (mục 0), mở Remote MySQL cho IP máy như mục 4. Dừng trước là bắt buộc: app đang chạy còn giữ mật khẩu cũ trong bộ nhớ, ai đăng nhập bằng mật khẩu cũ lúc đó vẫn vào được và giữ phiên 180 ngày.
2. `node --env-file=local/.env.hostinger-prod-remote local/reset-password.mjs <tài khoản hoặc email Admin>`. In hai dòng `Tài khoản: ...` và `Mật khẩu mới: ...`, đăng xuất mọi máy của người đó. Email trong `OWNER_EMAILS` chưa có tài khoản thì lệnh tạo luôn.
3. Xóa IP khỏi Remote MySQL, bật lại app.
4. Gửi mật khẩu mới cho người đó qua kênh riêng (gặp trực tiếp, gọi điện).

Mật mã thao tác (PIN) và mật khẩu bảo mật trong app do Admin tự đặt lại trong app, không qua lệnh.

## 6. Nhân viên

- **Thêm**: Nhân viên → + Tạo tài khoản → đưa tài khoản và mật khẩu cho người đó. Chủ shop chỉ tạo được Member.
- **Nghỉ tạm**: Khóa. **Nghỉ hẳn**: Xóa tài khoản. Cả hai đăng xuất ngay mọi máy. Còn việc cắt, đơn chưa giao thì mở phiếu chọn người khác.
- **Lần đầu cập nhật từ bản đăng nhập bằng email**: mọi người đăng nhập bằng phần trước @ của email, mật khẩu cũ. Trùng tên thì có thêm số: xem ở màn Nhân viên.
- **Ai đã sửa gì**: màn Nhân viên → "🕘 Lịch sử thay đổi" (Admin và Chủ shop).

## 6b. Phần Bán vải (CR-037)

**Bật:** tạo một database MySQL riêng, thêm `VAI_MYSQL_DATABASE`, `VAI_MYSQL_USER`, `VAI_MYSQL_PASSWORD` trong hPanel (sửa trong hPanel, đừng gửi qua API vì là thay cả bộ), khởi động lại. `/healthz` trả `"vai":"on"` là chạy; `connecting` là đang thử kết nối; `error`, `off` thì xem log dòng "Phần Bán vải". Bỏ ba biến này là tắt, Kamyhome không bị ảnh hưởng.

**Chuyển dữ liệu từ bản Kamy vải riêng** (chỉ làm khi khách báo "CHỐT CHUYỂN"):

1. Hẹn giờ, báo mọi người ngừng ghi ở bản Kamy vải cũ. Khởi động lại bản cũ không tự tạo thêm bản sao lưu trong ngày: đổi tên file `backup/kamy-<hôm nay>.json.gz` rồi khởi động lại thì có bản mới nhất.
2. Tải file `backup/kamy-YYYYMMDD.json.gz` và thư mục `assets` trong thư mục dữ liệu của bản cũ về máy IT. Không đưa lên git.
3. Xem trước (không ghi gì): `node --env-file=<file env> local/import-vai.mjs <file> --anh=<thư mục assets>`. Lệnh liệt kê số bản ghi, từng tài khoản, ảnh thiếu, và các tài khoản trùng tên hoặc trùng email.
4. Mỗi tài khoản trùng, hỏi chủ shop có phải cùng một người không: cùng người thì `--gop=tênVải:tênKamyhome`, khác người thì `--ten=tênVải:tênMới`. Lệnh không tự gộp.
5. Tắt app, chạy lại lệnh kèm `--ghi`. Lệnh tự đọc lại và so tồn, công nợ, quỹ, vốn, lãi lỗ, lương của từng nơi với file nguồn. **Báo lệch thì dừng**, tiếp tục dùng bản cũ.
6. Chạy từ máy IT thì ảnh nằm ở `KAMY_DATA_DIR/vai/assets` trên máy: tải lên đúng thư mục đó trên hosting. Bật lại app, Admin vào Bán vải kiểm các số chính.
7. Bản Kamy vải cũ giữ nguyên, chỉ để tra cứu, tới khi khách đồng ý tắt.

Admin của bản cũ thành Chủ shop bên Bán vải (Admin chỉ có ở `OWNER_EMAILS`). Mật khẩu cũ dùng tiếp được, trừ tài khoản gộp thì dùng mật khẩu Kamyhome.

## 6c. AI bằng Cloudflare (CR-035)

Bật:

1. Tạo tài khoản ở dash.cloudflare.com, dùng gói miễn phí, không đăng ký gói trả phí: khi đó hết lượt chỉ báo lỗi, không bị tính tiền.
2. Vào **Workers AI** → **Use REST API** → **Create a Workers AI API Token**. Chép khóa. Cùng trang đó, chép **Account ID** (32 ký tự).
3. Trên máy: điền `CF_ACCOUNT_ID=` và `CF_AI_TOKEN=` vào `local/.env`. Trên Hostinger: thêm hai biến môi trường cùng tên. Không gửi khóa qua chat, email, không đưa lên git.
4. Khởi động lại server. Thử bằng dữ liệu giả: `node test/ui/ai-thu.mjs`.

Tắt: xóa một trong hai biến rồi khởi động lại. Lộ khóa: vào Cloudflare xóa khóa đó, tạo khóa mới.

Log có dòng `AI: ...` cho từng lượt (thời gian, lượt đã dùng trong ngày). Số lượt đếm lại từ 0 khi server khởi động lại; hạn mức 10.000 đơn vị mỗi ngày do Cloudflare tự chặn.

| Log | Nghĩa |
| --- | --- |
| `Cloudflare trả 429 mã 3036` | Hết lượt miễn phí, 7 giờ sáng mai có lại |
| `Cloudflare trả 429 mã 3040` | Cloudflare đang bận, thử lại sau |
| `Cloudflare trả 401` hoặc `403` | Khóa sai, hết hạn hoặc thiếu quyền Workers AI |

## 6d. Bot Zalo trả lời khách

### Bot chạy trong app (CR-120)

**Bật lần đầu**

1. hPanel → website → Node.js → biến môi trường, thêm **từng biến một**, không thay cả bộ qua API (mất `DB_*`):

   | Biến | Lấy ở đâu |
   | --- | --- |
   | `ZALO_BOT_TOKEN` | Zalo Bot Creator |
   | `GEMINI_API_KEY` | Google AI Studio |
   | `STAFF_CHAT_ID` | mã chat của nhân viên nhận tin; giá trị đang dùng trong `zalo_bot/.env` |
   | `CF_ACCOUNT_ID`, `CF_AI_TOKEN` | AI dự phòng, chung với AI của app (CR-035). Không bắt buộc |

2. Lưu, chờ app khởi động lại. Không gửi các khóa này qua chat, email.
3. Tắt bot Python nếu đang chạy.
4. Admin mở app bằng địa chỉ `https://`, vào Cài đặt → Bot Zalo → Cài đặt bot → **Nối Zalo**. Dòng trên cùng đổi thành "Đang chạy trong app".
5. Nhắn thử cho bot một câu.

**Kiểm bot còn sống:** xem dòng trạng thái ở màn đó.

| Dòng trạng thái | Cách xử lý |
| --- | --- |
| Chưa nối Zalo | Bấm Nối Zalo |
| Bot đang nối với trang khác | Trang dev hoặc bản thật đang giữ bot. Muốn chuyển về đây thì bấm Nối Zalo |
| Chưa hỏi được Zalo | Chờ một phút rồi mở lại. Vẫn vậy thì token sai hoặc đã đổi: sửa `ZALO_BOT_TOKEN`, rồi bấm Nối Zalo lại |
| Chạy, nhưng có "lỗi gần nhất" | Lỗi của AI, kèm mã. 429 là hết lượt trong phút hoặc trong ngày; 401, 403 là khóa sai |
| Màn ghi thiếu biến | Thêm biến có tên ở đó |

**Đổi token** (bị lộ): tạo token mới ở Zalo Bot Creator, sửa biến, chờ khởi động lại, bấm Nối Zalo lại.

**Quay về bot Python:** bấm **Ngắt Zalo** trước, rồi chạy `python bot.py`. Chưa ngắt thì bot Python không nhận được tin.

### Bot nhân viên (CR-122)

1. Zalo Bot Creator: tạo bot riêng. hPanel: thêm biến `ZALO_BOT_NB_TOKEN`, khác `ZALO_BOT_TOKEN`. Trùng thì bot không chạy, màn Cài đặt ghi rõ.
2. Admin vào Cài đặt → Bot Zalo → Cài đặt bot → **Nối bot nhân viên**.
3. Thêm bot vào nhóm chỉ có nhân viên, nhắn một câu có gắn tên bot. Bot đáp mã nhóm bốn số.
4. Bấm **Duyệt** ở đúng mã đó. Từ tin sau bot trả số lượng.

Người nghỉ việc: xóa khỏi nhóm Zalo. Nghi nhóm lộ: bấm **Bỏ duyệt**, có tác dụng ngay.

### Bot Python chạy máy riêng (CR-078, dự phòng)

Biến `KAMY_BOT_TOKEN` là khóa để bot Zalo gọi `GET /api/bot/hang` (tra tên, giá lẻ, màu và size còn hàng), `GET /api/bot/cauhinh` (tải nội dung trả lời khách sửa trong app) và `POST /api/bot/trangthai` (báo đang chạy). Khóa này không vào được phần nào khác. Để trống hoặc ngắn hơn 32 ký tự thì API tắt (trả 404).

Bật:

1. Tạo khóa: `openssl rand -hex 32`.
2. hPanel → website → Node.js → biến môi trường: thêm riêng `KAMY_BOT_TOKEN`, lưu, chờ server khởi động lại. **Sửa từng biến trong hPanel, không thay cả bộ qua API: thay cả bộ sẽ mất `DB_*`, app không kết nối được database.**
3. Đặt cùng khóa đó vào `KAMY_BOT_TOKEN`, địa chỉ app vào `KAMY_URL` trong `.env` của `zalo_bot/` trên máy chạy bot, rồi chạy lại bot. Không gửi khóa qua chat, email, không đưa lên git. Trang dev và production dùng hai khóa khác nhau.
4. Thử: `curl -H "Authorization: Bearer $KAMY_BOT_TOKEN" "https://<domain>/api/bot/hang?ma=<mã>"`.

Lộ khóa: tạo khóa mới, thay ở hPanel trước (khóa cũ hết tác dụng ngay khi server khởi động lại), rồi thay trên máy chạy bot. Giữa hai bước bot nhận 401, không tra được. Cần tắt ngay thì xóa giá trị của biến.

| Bot nhận | Nghĩa |
| --- | --- |
| 404 | Server chưa có khóa, khóa ngắn hơn 32 ký tự, hoặc gọi sai đường dẫn, không phải GET |
| 401 | Khóa của bot khác khóa trên server |
| 400 | Thiếu cả `ma` và `tim` |

Nội dung bot trả lời (CR-081): Admin, Chủ shop sửa ở Cài đặt → Bot Zalo, bot nhận trong khoảng một phút, không khởi động lại. Kiểm bot còn sống: xem dòng trạng thái ở đó. "Chưa từng kết nối" ngay sau khi server khởi động lại là bình thường, chờ một phút. Còn ghi mãi thì xem bảng trên và log của bot.

Lần đầu lưu trên app là bot thôi đọc `shop.md`: chép đủ nội dung `shop.md` vào các ô rồi mới lưu.

## 7. Theo dõi và sự cố

- **UptimeRobot** (hoặc tương đương): kiểm `https://<domain>/healthz` mỗi 5 phút, báo về email/Zalo IT khi không trả 200.
- **Bị khóa đăng nhập** ("Sai quá nhiều lần, thử lại sau 15 phút"): sai 5 lần trong 15 phút thì email đó bị khóa tới khi lần sai đầu tiên trong 5 lần đó qua 15 phút. Máy đang đăng nhập sẵn không bị ảnh hưởng. Nếu bị khóa liên tục mà chủ không tự nhập sai: có người đang dò mật khẩu; khởi động lại app để mở khóa ngay và báo IT xem log.
- **App báo mất kết nối liên tục**: kiểm `/healthz`; không trả lời → hPanel → Node.js xem log; `Lỗi cấu hình` → sửa biến môi trường; `Không kết nối được nơi lưu dữ liệu` → kiểm database và mật khẩu `MYSQL_*`.
- **Phiên đăng nhập** hết hạn sau 180 ngày: người dùng đăng nhập lại, không mất dữ liệu.

## 8. Chuyển hẳn từ claude.ai sang web (go-live, Task 10)

Làm một lần, ngoài giờ bán, ngày **[chờ chốt]** (Câu hỏi mở 4).

1. Hẹn giờ chốt với khách. Thông báo nhân viên: từ giờ đó ngừng ghi trên claude.ai.
2. Chủ shop tải "Tải toàn bộ dữ liệu (JSON)" lần cuối và ảnh, chụp màn các ô trong `doi-chieu-so-lieu.md` mục 3.
3. Dừng app (mục 0). Nạp vào database prod qua Remote MySQL tạm như mục 4 bước 3–5: `node --env-file=local/.env.hostinger-prod-remote local/import-json.mjs <file.json> --replace`.
4. Ảnh: ở máy chạy `KAMY_DATA_DIR=<thư-mục-tạm> node local/import-assets.mjs <thư-mục-ảnh> <file.json>` (PowerShell: `$env:KAMY_DATA_DIR='<thư-mục-tạm>'; node local/import-assets.mjs ...`), nén `<thư-mục-tạm>/assets/legacy`, tải lên và giải nén vào `kamyhome-prod-data/assets/legacy` bằng File Manager. Bật lại app.
5. Kiểm màn Nhân viên: không còn tài khoản thử từ lúc dựng production. Các thao tác thử lúc đó vẫn còn trong Lịch sử thay đổi (không ảnh hưởng số liệu).
6. Đối chiếu số trên production theo `doi-chieu-so-lieu.md`. **Lệch một ô → dừng**, khách tiếp tục dùng claude.ai, không mở bản web cho nhân viên.
7. Đạt → chủ đăng nhập, đặt lại mật mã thao tác (PIN) và mật khẩu bảo mật (không chuyển được từ claude.ai), tạo tài khoản cho nhân viên (mục 6).
8. 7 ngày đầu: mỗi ngày kiểm `/healthz`, có file sao lưu mới trong `backups/`, hỏi khách số cuối ngày có khớp sổ tay không.
