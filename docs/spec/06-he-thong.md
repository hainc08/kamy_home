# 06 — Hệ thống: tài khoản, nhân viên, mật mã, bàn giao, nhật ký, sao lưu, cài đặt, AI

## 6.1 Đăng nhập (mới, thay tài khoản Claude)

**Màn đăng nhập:** Tài khoản, Mật khẩu, nút Đăng nhập, dòng "Quên mật khẩu? Liên hệ quản trị để được đặt lại.". Không tự đăng ký, không đăng nhập bằng email.

| Mã | Quy tắc | Thông báo |
| --- | --- | --- |
| BR-AU-01 | Sai tài khoản hay sai mật khẩu báo giống nhau | "Tài khoản hoặc mật khẩu không đúng" |
| BR-AU-02 | Sai 5 lần trong 15 phút thì khóa tên đó 15 phút, kể cả tên không có | "Sai quá nhiều lần, thử lại sau 15 phút" |
| BR-AU-03 | Đúng mật khẩu nhưng tài khoản bị khóa | "Tài khoản đang bị khóa. Liên hệ quản trị." |
| BR-AU-04 | Tên tài khoản không phân biệt hoa thường | — |
| BR-AU-05 | Admin = email trong `OWNER_EMAILS`. Admin đầu tiên, hoặc Admin quên mật khẩu: IT chạy `node local/reset-password.mjs <email>` | — |
| BR-AU-06 | Đăng xuất: Cài đặt → Đăng xuất (hoặc `/logout`), xóa phiên trên máy đó | — |
| BR-AU-07 | Member, Chủ shop không tự đổi mật khẩu | — |
| BR-AU-08 | `KAMY_AUTH=none`: không đăng nhập, mọi người là chủ "Demo". Chỉ để thử trên máy; bản demo trên mạng đã bỏ từ 19/12/2026; bản chạy thật có dòng này thì server không khởi động | — |

## 6.2 Nhân viên và tài khoản (Admin, Chủ shop)

| Mã | Quy tắc |
| --- | --- |
| BR-TK-01 | Form tạo: tài khoản, tên hiển thị, vai trò, email, mật khẩu ban đầu. Tài khoản 2–32 ký tự: chữ thường không dấu, số, `_`, `.`; không trùng |
| BR-TK-02 | Email bắt buộc với Chủ shop, không bắt buộc với Member; đúng dạng, không trùng, không được là email của Admin. Chỉ để liên hệ (sau này gửi báo cáo), không cấp quyền gì |
| BR-TK-03 | Mật khẩu 6–200 ký tự, khác tên tài khoản. Không ai xem lại được |
| BR-TK-04 | Chỉ Admin tạo, sửa, khóa, xóa, đặt lại mật khẩu của Chủ shop, và bật, tắt từng quyền của Chủ shop (CR-023). Có hiệu lực ngay trên máy đang mở, không đăng xuất. Không ai cấp được vai trò Admin qua app |
| BR-TK-05 | Admin, Chủ shop làm mọi việc với tài khoản Member, gồm đặt lại mật khẩu bằng cách nhập mật khẩu mới. Chủ shop mở Admin, Chủ shop khác hoặc chính mình thì chỉ xem (thấy danh sách quyền của Chủ shop, ô bị khóa). Admin mở tài khoản Admin: chỉ sửa tài khoản và tên hiển thị; Admin luôn đủ quyền |
| BR-TK-11 | Người sửa chỉ cấp được quyền mà chính mình đang có; quyền nhân viên đã có sẵn thì giữ được. Tạo tài khoản, đổi vai trò: quyền mẫu trừ các quyền người làm đang bị tắt |
| BR-TK-12 | Các việc theo vai trò, không tắt được bằng ô quyền: Chủ shop quản lý tài khoản, gán nhân viên vào chi nhánh, thêm và sửa chi nhánh, giao việc, khôi phục phiếu, xóa lịch sử. Xác nhận thay chi nhánh cần thêm `t_ok`; vào Lịch sử chỉnh sửa và Phiếu đã hủy, xóa, sửa cần `h_view` |
| BR-TK-13 | Chủ shop có từ trước CR-023 (bản ghi quyền chưa có dấu `rv`): được coi là đủ quyền, server đặt lại đủ lúc khởi động |
| BR-TK-06 | Khóa, xóa, đặt lại mật khẩu, đổi vai trò: đăng xuất ngay mọi máy của người đó. Yêu cầu đang gửi dở lúc đó cũng bị từ chối (401) |
| BR-TK-07 | Đổi vai trò: nhận quyền mẫu của vai trò mới |
| BR-TK-08 | Xóa: hỏi mật mã thao tác (nếu đã đặt), báo số việc chưa xong. Phiếu và lịch sử cũ giữ nguyên |
| BR-TK-09 | Mọi thay đổi tài khoản ghi vào Lịch sử chỉnh sửa (ai, tài khoản nào), không có mật khẩu |
| BR-TK-10 | Khôi phục bản sao lưu cũ: người được tạo hoặc đổi vai trò sau bản đó vẫn còn tài khoản; lúc server khởi động, họ nhận lại quyền mẫu của vai trò (quyền chi tiết chỉnh tay phải tích lại) |

**Màn Nhân viên** (chỉ Admin, Chủ shop thấy mục này; Member gọi thẳng API bị 403):

- **Danh sách:** nút "+ Tạo tài khoản"; mỗi người một dòng (tên hiển thị, tài khoản, vai trò, nhãn "Đã khóa"), nhóm theo vai trò (`00` §3.1), nhóm trống thì ẩn. Không có nút sửa, khóa, xóa trên dòng. Bấm vào dòng thì mở chi tiết.
- **Chi tiết (cả màn hình):** đầu màn có tên, tài khoản, vai trò, trạng thái, lần mở app gần nhất, số việc chưa xong. Bốn khối, mỗi khối lưu riêng: *Thông tin* (tài khoản, tên, email, chi nhánh với Bán hàng và Thủ kho); *Vai trò và quyền* (hiện sẵn quyền đang gán theo nhóm, mỗi nhóm ghi số quyền đang bật; có ở mọi vai trò Member làm việc trong app; Nhân viên giao có một ô "Lập phiếu sắp hàng", CR-027; Nhân viên cắt có một ô cho phép tự lập phiếu cắt, CR-049; nhóm Kho, mã hàng có ô "Đổi giá bán ở chi nhánh" `b_price`, CR-008, mặc định bật cho Bán hàng, Thủ kho, tài khoản cũ theo quyền bán hàng; Admin chỉ có câu mô tả); *Mật khẩu* (nhập mật khẩu mới); *Khóa và xóa* (hỏi lại trước khi làm).
- Lưu xong ở lại chi tiết. Lỗi hiện trong khối, giữ chữ đã gõ. Dữ liệu từ máy khác tới chỉ vẽ lại khối không sửa dở. Đang sửa dở mà quay lại hoặc sang mục khác: hỏi "Bỏ thay đổi chưa lưu?". Nút Back của điện thoại về danh sách.
- Khi quyền bị tắt thì nút tương ứng ẩn ngay trên máy đang mở, bật lại thì hiện ngay.
- BR-TK-14 (CR-054). Đang sửa dở hoặc đang gõ hộp Tạo tài khoản mà đóng, tải lại trang: trình duyệt hỏi trước; app không tự tải lại trang lúc đó.
- BR-TK-15 (CR-054). Xóa tài khoản hỏng giữa chừng: tài khoản chỉ bị khóa, quyền còn nguyên, bấm Xóa lại là xong; không để lại tài khoản ẩn giữ tên đăng nhập.
- Bản không đăng nhập giữ màn cũ.

**Tài khoản cũ (đăng nhập bằng email):** lúc server khởi động bản mới, mỗi người được đặt tài khoản = phần trước @ (trùng thì thêm số, Admin được giữ tên trước), giữ nguyên mật khẩu, quyền, lịch sử. Quyền trong lời mời cũ được chuyển sang tài khoản, lời mời bị bỏ. Người đã bị xóa khỏi shop: tài khoản ở trạng thái khóa.

US-NV-01. Given Admin tạo kho_1 vai trò Thủ kho, When người đó đăng nhập bằng kho_1, Then vào app với quyền Thủ kho, không phải làm bước ghép nào. US-NV-02. Given nhân viên đang mở app, When Chủ shop đặt lại mật khẩu, Then máy đó về màn đăng nhập, mật khẩu cũ không dùng được.

## 6.3 Mật mã thao tác (PIN) và mật khẩu bảo mật

| | Mật mã thao tác | Mật khẩu bảo mật |
| --- | --- | --- |
| Lưu | `pin/main {salt, iter:150000, hash, at, by}` | `secure/owner {salt, iter, hash, at}` |
| Băm | PBKDF2-SHA256 | PBKDF2-SHA256 |
| Định dạng | 4–12 chữ số | ≥ 6 ký tự |
| Ai đặt/đổi/quên | Chủ (quên không cần mã cũ) | Chủ |
| Ai đọc mã băm | Không ai, server kiểm | Chỉ chủ |
| Dùng khi | Luôn bắt buộc (trừ bản demo không đăng nhập): mọi nút có nhãn Sửa, Xóa/Xoá, Khôi phục, Bỏ khỏi tồn, Bỏ vải vụn, Đổi cây, Bỏ liên kết, Hủy phiếu/đơn/nhập/xuất/bán/giao/trả/thanh toán/chuyển; các lệnh AI sửa/xóa tương ứng; khôi phục, xóa toàn bộ. Không gác chat, nút `data-nopin` | Xóa toàn bộ dữ liệu; Xóa tất cả lịch sử (§6.9) |
| Sai | 5 lần → khóa 5 phút, server đếm theo tài khoản | 5 lần → khóa 5 phút (`pwfail`, `pwlock`) |
| Đúng | 5 phút sau không hỏi lại mật mã trên máy đó; lý do vẫn ghi mỗi lần | — |

US-PIN-01. Given đã đặt mật mã, When nhân viên bấm "Hủy phiếu" và nhập sai 5 lần, Then tài khoản đó bị khóa nhập 5 phút; When nhập đúng và ghi lý do, Then được thao tác, trong 5 phút sau chỉ hỏi lý do.

US-PIN-02 (CR-082). Given Admin hoặc Chủ shop cần sửa nhiều phiếu, When bấm "Tắt mật mã 2 giờ" trong Cài đặt và gõ đúng mật mã, Then trong 2 giờ tài khoản đó sửa, hủy, xóa không bị hỏi mật mã và lý do, lịch sử ghi lý do "Đang tắt mật mã". Tự bật lại khi hết 2 giờ, khi bấm bật lại, đổi mật mã hoặc server khởi động lại. Xóa lịch sử vẫn hỏi.

**Mật mã và lý do (CR-005).**

- BR-PIN-01. Sửa, hủy, xóa, khôi phục dữ liệu đã lưu phải có mật mã và lý do (1–300 ký tự), nhập chung một hộp. Tạo mới, xem, in, nhắn tin không hỏi. Kiểm kê hàng, kiểm kê vải, sửa số tồn tính là sửa. Ghi lại một bản đã xóa hẳn (có trong Nhật ký hủy xóa) tính là khôi phục.
- BR-PIN-02. Server kiểm: nhập đúng thì cấp "vé" gắn với phiên đăng nhập, dùng được 60 phút cho thao tác đang làm. Ghi mà thiếu vé thì bị từ chối (428), không có gì bị đổi. Đóng form mà chưa lưu thì vé bị bỏ, việc sau phải ghi lý do mới. Vé quá hạn hoặc server khởi động lại thì phải nhập lại, server chặn ngay từ lần ghi đầu để không lưu nửa chừng.
- BR-PIN-03. Phần app tự cập nhật khi bán, nhập, sản xuất (tồn, giá vốn, định mức, thêm lần trả tiền phiếu vải, đo cây vải lần đầu, cộng thêm tiền công…) không cần vé. Bớt khoản đã trả, đo lại cây, sửa tiền công thì cần. Danh sách trường ở `AUTO` trong `local/guard.mjs`. Người rành kỹ thuật gọi thẳng server vẫn đổi được các trường này; lịch sử vẫn ghi lại.
- BR-PIN-04. Một mật mã chung cho cả shop, Admin đặt. Chưa đặt thì không ai sửa, hủy, xóa được.
- BR-PIN-05. Mật mã và mã băm không nằm trong lịch sử, sao lưu, hay dữ liệu gửi về trình duyệt.

## 6.4 Bàn giao (chat và thông báo)

- `chat {text ≤ 2000, by, name, role owner/staff, pick?, at}`; tìm không dấu, lọc ngày, tô sáng; người gửi hoặc admin xóa (ghi log `chat`). Quyền c_view, c_send.
- Huy hiệu = tin chưa đọc (sau mốc `reads/{uid}.chat`, không tính tin của mình) + thông báo chưa xem. Chuông (Web Audio, bật/tắt), rung, toast.
- `notifs {kind, ref, act, text, to[], by, byName, at}`; kind: cutord ✂️ Phiếu cắt hàng, ship 🚚 Phiếu trở hàng, pick 📋; act: Tạo phiếu mới / Sửa phiếu / Xóa phiếu / Khôi phục phiếu / Đã xong / Đã bán xong / Tạo từ phiếu trở hàng / các bước báo cắt.
- Người thấy thông báo: không phải người tạo, có c_view, có quyền mục đó (cutord cần m_view), và nằm trong `to` nếu có. Mốc `nreads/{uid}.at`; "Đã xem hết"; "Lịch sử thông báo" 150 dòng, PDF. Toàn quyền tự dọn thông báo > 60 ngày, mỗi ngày một lần.

- BR-GM-30 (CR-115, `local/kamy-tinviec.js`). Mỗi phiếu đang chờ người xem xử lý là một dòng trong luồng tin, xếp theo giờ phiếu tới bước đó, bấm mở thẳng phiếu, xong thì tự mất. Loại: `cutords` open (m_view), `ships` open/part và `picks` chưa xong (s_pick hoặc s_out), `delis` wait/x và `transfers` chờ nơi mình (t_ok; ở chi nhánh theo quyền bán, nhập), đối chiếu wait/noprice (m_pay và m_edit). Dòng việc không lưu thành dữ liệu, không tính tin chưa đọc. Tin app tự gửi lúc lập phiếu ẩn khỏi luồng với người có quyền xem phiếu đó, tìm chữ thì vẫn ra. Lọc ngày và từ tìm áp cho cả dòng việc. Bàn giao chi nhánh hiện `transfers` chờ chi nhánh và `picks.pbr` chưa xong.

## 6.5 Nhật ký hủy xóa (chủ)

Bản web: xem và khôi phục ở mục Phiếu đã hủy, xóa, sửa (§6.10), không còn danh sách ở màn Nhân viên.

`logs {kind, title, detail, data, by, byName, at, restoredAt, restoredBy}`. Kind: move, pay, product, partner, chat, pick, prod, mpay, bmove, branch, bpay, cutord, ship, reset. Khôi phục được: move, pay, product, partner, chat, pick, prod (không gồm prod op=done). Khôi phục phiếu tính lại tồn, công nợ; chặn nếu mã đã xóa hoặc kho không đủ. Lọc loại, ngày, tìm không dấu, PDF.

## 6.6 Sao lưu, khôi phục, xuất dữ liệu (chủ)

| Chức năng | Quy tắc |
| --- | --- |
| Nội dung sao lưu | 31 nhóm (`BK_COLS`): emps, attend, transfers, recons, delis, ksclose, carriers, carpay, matskip, capital, msup, msupay, mats, matmv, bom, products, moves, payments, partners, chat, picks, munits, mprod, mpay, cutords, ships, branches, bmoves, bpays, bprice, matgroups + `cfg` (settings/openstock, settings/fundopen, settings/luong). File JSON `{v, at, cols, cfg}` tải lên kho ảnh; bản ghi `backups {assetId, url, at, kind, by, counts}` |
| Tự động (CR-114) | Server sao lưu lúc 02:00 mỗi ngày, và khi khởi động nếu bản gần nhất quá 24 giờ. Máy khách không tự sao lưu nữa. Quá 30 ngày thì xóa cả file lẫn dòng trong danh sách; luôn giữ 3 bản hằng ngày mới nhất; bản bấm tay giữ tới khi người dùng xóa. Mỗi file là một bản ghi `backups {at, kind, file, by, counts}` |
| Loại | auto, manual, before-reset, before-restore, before-thu, before-xoano |
| Khôi phục | Chỉ Admin. Bấm ở một bản, hoặc chọn ngày (lấy bản cuối của ngày). Gõ mật khẩu bảo mật đúng 3 lần; server kiểm cả 3 (`POST /api/saoluu`). Server tạo before-restore, không tạo được thì dừng; rồi ghi một lần cho khớp bản chọn, bản lỗi thì không đổi gì |
| Xóa toàn bộ | Chỉ Admin; hỏi xác nhận; gõ mật khẩu bảo mật đúng 3 lần; server tạo before-reset (không tạo được thì dừng); xóa 29 nhóm, tồn đầu kỳ, tồn quỹ đầu kỳ, logs, bản nháp; giữ staff, members, invites, settings/app |
| Xóa để thử (CR-050) | Chỉ Admin, cần mật khẩu bảo mật, tự tạo bản before-thu. **Xóa tồn kho** theo nơi hoặc tất cả: số tồn về 0, không tính lỗ, danh mục, phiếu, công nợ giữ nguyên. **Xóa dữ liệu báo cáo**: xóa phiếu, thu chi, công nợ; số tồn thành tồn đầu kỳ mới. Tự ẩn ở production (`KAMY_XOA_THU`) |
| Xuất Excel | Sheet: Thông tin, Mã hàng, Tồn kho theo màu, Phiếu nhập xuất (có cột Giá vốn FIFO), Thu chi, Khách - NCC, Nhân viên, Bàn giao, Nhật ký hủy xóa, sheet ẩn "Du lieu goc" |
| Tải toàn bộ dữ liệu (JSON) | `{v:1, kind:'full-export', app, at, by, link, cols, counts, missing, skipped:['secure','pin'], note, assets[{id, url, refs}]}`; gồm 29 nhóm + settings, staff, members, invites, logs, notifs, proofs, reads, nreads, backups, meta |
| Nạp dữ liệu cũ (mới) | `node local/import-json.mjs <file>`: ghi `cols` vào bảng `docs` giữ nguyên id, bỏ `secure`, `pin`; in bảng so sánh với `counts`; thứ tự nạp theo spec IT mục 6 |

US-BK-01. Given có dữ liệu, When chủ bấm Xóa toàn bộ và nhập đúng mật khẩu, Then có bản before-reset, 29 nhóm rỗng, nhân viên và cài đặt còn nguyên.
US-BK-02. Given file xuất của prototype có `counts.products = 120`, When chạy công cụ nạp, Then bảng `docs` có 120 bản ghi coll=products và công cụ in "khớp".

## 6.7 Cài đặt

- `settings/app` (Admin, Chủ shop ghi): `names` (đổi tên 12 nhãn: tab phiếu, công đoạn, tiêu đề hóa đơn), `shop {name, addr, phone, logo}`, `theme` (8 màu, mặc định #d81b60), `hide {views[], types[]}` (ẩn phieu, khach, don, tien, baocao, chat và các tab phiếu; giữ ≥ 1), `def {method, colors[], sizes[]}`.
- **Thông tin cửa hàng (CR-084)**: mục riêng trong Cài đặt, bấm mới mở; Admin, Chủ shop sửa. `shop` thêm `foot` dòng cuối, `bank` số tài khoản, `tSale` tiêu đề phiếu bán (trống: Phiếu tạm tính), `tMove` tiêu đề phiếu chuyển hàng đi chi nhánh (trống: Hàng trung chuyển nội bộ). Áp cho phiếu xem, PDF, giấy nhiệt, cả phiếu cũ và phiếu bán ở chi nhánh. Phiếu chuyển nội bộ không in số tài khoản. Cỡ chữ màn bán, phiếu bán 70–160%, nhớ theo máy, ai cũng chỉnh được. Nút Chép tin nhắn ở phiếu bán chép nội dung phiếu, số còn nợ tính tới lúc bấm.
- Theo từng máy: ngôn ngữ vi/en/zh; cỡ chữ Nhỏ 0,9 / Vừa 1 / To 1,12 / Rất to 1,25.
- Đa ngôn ngữ: từ điển có sẵn; phần thiếu "Dịch nốt bằng AI" → `settings/i18n_{lang}`.
- localStorage (theo máy): bản nháp, cài đặt máy, cache đầu kỳ, câu hỏi AI gần nhất (30), chuông, mốc đã đọc, đếm sai PIN, khổ tem. Nhạc người dùng trong IndexedDB.
- **Ẩn các mục không dùng:** ô có dấu ☑ là mục **đang ẩn**, áp cho cả shop, kể cả Admin.
- **Ẩn phần sản xuất (CR-075):** `hide.parts` gồm `sx` (khu vực sản xuất), `vai` (vải), `nvl` (nguyên vật liệu), `gc` (nhà gia công, tiền công), `gt` (giá gia công, giá thành ở mã hàng); `hide.types` có `prod` đời cũ thì hiểu là `sx`. Chỉ ẩn khỏi màn hình: dữ liệu, tồn quỹ, công nợ, tài sản, lãi lỗ không đổi. Còn hàng dở dang, còn tồn hoặc còn nợ thì hỏi trước khi lưu. Ô tiền khác 0 của phần đã ẩn vẫn hiện trong Tổng quan và danh sách nợ. Không áp cho trang Nhân viên cắt.
- **Xuất Excel (CR-074):** chỗ nào có Xuất PDF thì có Xuất Excel, cùng quyền `x_pdf`, xuất phần đang xem theo bộ lọc; thiếu `p_cost` thì không có cột giá vốn. Số ghi dạng số, chuỗi bắt đầu bằng 0 và chuỗi từ 12 chữ số giữ dạng chữ.
- **Mục Nguyên vật liệu / chi phí / lương công nhân (CR-058):** không ẩn được ở "Ẩn các mục không dùng"; dấu ẩn đã lưu từ trước bị bỏ qua. Người bị tắt quyền "Xem vốn, chi phí, giá thành" vẫn không thấy. Shop đang lưu tên cũ "Nguyên vật liệu / chi phí" thì hiện tên mới; tên tự đặt khác giữ nguyên. Ở trang chủ, nút này và nút Nhập tồn đầu kỳ trải hết hàng, nền màu đậm.

## 6.8 Trợ lý AI (x_ai)

| # | Điểm dùng | Đầu ra |
| --- | --- | --- |
| 1 | Thanh lệnh chính (mọi ô tìm) | JSON `{"action": …}`: stock, stock_multi, pick, invest, prod, payment, open/edit/new/delete product, adjust_stock, new_products, partner, report, orders, payments, stock_filter, navigate, search, music, chat, send_chat, stock_detail, open_order, pdf, staff, backup, settings, logs, open_stock, cut_order, unknown → mở đúng màn và điền sẵn |
| 2 | Ô tìm thông minh từng màn | JSON theo schema màn (vd `{"query","filter","from","to"}`) |
| 3 | Form mã "Nhờ AI bổ sung màu, size, số lượng" | Điền form |
| 4 | Sửa dòng phiếu bằng AI | `{"add":[…], "update":[{"line",…}], "remove":[n], "partner", …, "message"}` |
| 5 | Đọc hóa đơn mua vải/NVL từ ảnh | Dòng mua |
| 6 | Nhập nợ đầu kỳ hàng loạt từ ảnh/Excel/PDF | Dòng nợ |
| 7 | "Hỏi AI" / "Hỏi AI cách dùng" | Trả lời dạng stream theo nội dung Hướng dẫn |
| 8 | Dịch giao diện | Bản dịch |

- BR-AI-01. AI chỉ điền sẵn; mọi ghi dữ liệu do người dùng bấm lưu. Lệnh sửa/xóa qua PIN.
- BR-AI-02. Mức model: `quick` khi không đính kèm, `default` khi có ảnh/file.
- BR-AI-03. Bản web: gọi qua `/api/ai` ở server (Cloudflare Workers AI, `local/ai.mjs`, CR-035) khi có `CF_ACCOUNT_ID`, `CF_AI_TOKEN`, người dùng có `x_ai`; giới hạn 200 lượt mỗi ngày cả shop, 20 lượt mỗi phút một người; hết lượt miễn phí thì nghỉ tới 7 giờ sáng hôm sau; không có khóa → ẩn nút AI, app dùng tay đủ; lỗi/bận → đường dự phòng "chép lệnh sang ChatGPT, Gemini…".
- BR-AI-04. Chưa bật AI (CR-002): lệnh ghim và nút đính kèm vẫn hiện với người có `x_ai`. Chữ gõ tay chạy bằng phần tìm có sẵn. Gửi file hoặc lệnh app không tự xử lý được thì mở bảng "Nhờ app AI khác đọc giúp" (chép lệnh, ảnh sang ChatGPT, Gemini rồi dán kết quả về, kiểm tra trước khi lưu). Lệnh ghim lưu theo từng máy.
- BR-AI-05 (CR-044). **Tìm nhanh, không dùng AI.** Gõ hoặc nói ở tab "Hỏi AI" (Tiện ích) thì ngay dưới ô gõ hiện nút mở thẳng màn: biểu tượng, tên, loại ("Mã vải", "Mở màn"…). Khớp tên, mã, số điện thoại của mã hàng, khách, NCC, xưởng, vải, NVL, NCC vải và NVL, chi nhánh, đơn vị vận chuyển, nhân viên (Admin, Chủ shop); số phiếu ("đơn 12", "#12"); và tên các màn, việc cần làm. Có chữ "công nợ", "nợ", "tiền công" thì nút mở phần công nợ của người đó.
- BR-AI-06 (CR-044). Bấm gửi ở "Hỏi AI": khớp thì trả lời ngay bằng nút, không gọi AI; hỏi cách làm thì khi AI bật để AI trả lời, khi AI tắt hiện nút "Đi tới làm" theo Hướng dẫn. Không khớp gì và AI tắt thì chỉ cách gõ.
- BR-AI-07 (CR-044). Bàn giao (cửa hàng chính và chi nhánh): nút hiện phía trên ô khi đang gõ và nằm dưới tin đã gửi (3 nút, còn lại ở "Xem thêm"). Nút tính theo quyền của **người đang xem**, không lưu trong tin. Tin viết dở không mất khi bấm nút.
- BR-AI-08 (CR-044). Chỉ hiện mục người dùng có quyền xem, kiểm lại lúc bấm; tài khoản chi nhánh chỉ có dữ liệu, ô việc và menu của chi nhánh mình. Tên một chữ trùng chữ thường ("mai", "lan") trong câu dài phải viết hoa hoặc đứng sau "khách", "chị", "nhà may"… mới ra nút.
- Giọng nói: Web Speech API vi-VN ở nút 🎤.

## 6.9 Lịch sử chỉnh sửa (CR-005, CR-010)

- **Mở:** nút "🕘 Lịch sử chỉnh sửa" ngay dưới Chi nhánh ở trang chủ; người của chi nhánh thấy ở cuối màn chi nhánh; thẻ trong màn Nhân viên.
- **Ai xem:** Admin, người có quyền `h_view` (Chủ shop mặc định có). Chủ shop bị tắt bớt quyền vẫn thấy mọi chi nhánh, nhưng phần thiếu quyền bị che như dưới đây. Người của chi nhánh chỉ thấy dòng của chi nhánh mình. Dòng về vốn, vải, NVL, tiền công, sản xuất, công nợ chỉ hiện khi có quyền xem mục đó; giá vốn, tiền công bị bỏ khỏi dòng nếu thiếu `p_cost`, `m_pay`. Server lọc.
- **Mỗi mục:** giờ, người, nơi, việc đã làm, lý do, số cũ → số mới. Các lần ghi của cùng một thao tác gom thành một mục. Không có lý do thì ghi "Không có lý do".
- **Lọc:** ngày, người, nơi, loại (Chỉnh sửa; Hủy, xóa; Khôi phục), gõ chữ. Mặc định không hiện tạo mới và phần app tự cập nhật, trừ dòng có lý do; tích "Hiện cả tạo mới" để xem.
- BR-LS-01. Không ai sửa được lịch sử. Chỉ Admin, Chủ shop xóa được.
- BR-LS-02. Xóa một mục: mật mã và lý do; xóa cả cụm của thao tác đó, gồm dòng đang ẩn.
- BR-LS-03. Xóa tất cả: mật khẩu bảo mật, server kiểm, sai 5 lần khóa 5 phút. Không theo bộ lọc. Có nút tải lịch sử về máy (JSON) trước khi xóa.
- BR-LS-04. Mỗi lần xóa ghi một dòng: ai, lúc nào, bao nhiêu dòng, lý do. Dòng này không xóa được.
- BR-LS-05. Xuất PDF (quyền `x_pdf`): đúng phần đang lọc và đang tìm, tối đa 200 thao tác mới nhất mỗi file, đầu tờ ghi bộ lọc và số thao tác.
- Không đụng tới Nhật ký hủy xóa (§6.5) và không nằm trong sao lưu. Xóa lịch sử thì thẻ Đã sửa (§6.10) của thời gian đó cũng mất, màn xóa có báo.

## 6.10 Phiếu đã hủy, xóa, sửa (CR-015)

- **Mở:** nút "🗂 Phiếu đã hủy, xóa, sửa" đầu màn Cài đặt; màn Nhân viên (thay Nhật ký hủy, xóa cũ); cuối màn chi nhánh với người của chi nhánh.
- **Ba thẻ:** Đã hủy (phiếu kho, phiếu chuyển hàng) · Đã xóa (mọi loại còn lại) · Đã sửa (mỗi lần người dùng sửa một phiếu là một dòng; phần app tự cập nhật không tính).
- **Lọc:** ngày hủy, xóa, sửa (Hôm nay, 7 ngày, 30 ngày, Tất cả, từ ngày đến ngày), loại phiếu, nơi, gõ chữ không dấu, kể cả mã hàng. Mỗi dòng có ngày phiếu, người làm, giờ, lý do, số cái, số tiền.
- BR-PHX-01. Ai xem: như Lịch sử chỉnh sửa (§6.9), server lọc. Khôi phục, sửa lại, lập lại: chỉ Admin, Chủ shop; server từ chối người khác (403), kể cả khi có mật mã.
- BR-PHX-02. Khôi phục: mật mã, lý do; tồn, công nợ, quỹ tính lại như app. Kho không đủ hoặc mã đã xóa thì báo, không đổi gì. Khôi phục rồi thì dòng ghi "Đã khôi phục", không bấm lại được. Không khôi phục ở đây: chi nhánh đã xóa, phiếu hoàn thiện về kho, lần xóa toàn bộ dữ liệu.
- BR-PHX-03. Đã sửa: hiện bản trước khi sửa cạnh bản hiện tại, tô dòng khác nhau. "Sửa lại theo bản cũ" mở form sửa của app với số cũ; chưa lưu thì không đổi gì; giữ mã phiếu, ngày, số tiền đã trả hiện tại. Mã, màu, size, khách không còn thì bỏ và báo tên.
- BR-PHX-04. Phiếu chuyển hàng đã hủy: "Lập lại phiếu" mở form điền sẵn, lưu thành phiếu mới, hai bên xác nhận từ đầu.
- BR-PHX-05. Server lưu đủ bản trước khi sửa trong dòng lịch sử (`audit.was`, tối đa 200.000 ký tự). Lần sửa trước khi có bản này chỉ xem được ở Lịch sử chỉnh sửa.
- BR-PHX-06. Lý do hủy, xóa trong `logs.why` do server ghi từ hộp mật mã. `logs` chỉ gửi xuống máy Admin, Chủ shop; nhân viên chỉ thêm được dòng mới.
- API: `GET /api/slips`, `GET /api/slips/one` (`local/slips.mjs`); màn hình ở `local/kamy-phieu.js`.

## 6.11 Khác

- Cuối trang chủ: Chi tiết hàng tồn kho, rồi Theo dõi vải (CR-060, `03` BR-VAI-13).
- **Giao diện mới, đợt 1 (CR-062)**, chỉ khi server đặt `KAMY_GD=moi` hoặc là trang dev (tắt bằng `KAMY_GD=cu`); không bật thì mọi mục ở trên giữ nguyên:
  - BR-GM-01. Chỉ đổi cách trình bày. Chức năng, quyền, trường dữ liệu, công thức không đổi; tài khoản chi nhánh giữ menu riêng của màn chi nhánh, chỉ đổi màu, chữ, nút, icon; Nhân viên cắt, Nhân viên giao, phần Bán vải giữ giao diện cũ.
  - BR-GM-02. Từ 1024 px: menu trái. Nhỏ hơn: thanh dưới tám mục Trang chủ, Kho, Khách, Đơn hàng, Thu chi, Báo cáo, Bàn giao, Nhân viên (CR-067); mục không được dùng thì bỏ, các mục còn lại chia đều. Mục, tên, ẩn theo quyền và Cài đặt như bản cũ.
  - BR-GM-03. **Trang chủ** và **Kho** là hai màn. Mở app vào Trang chủ. Ô gõ mã, gõ lệnh, lệnh ghim nằm ở Kho (CR-067). Lọc tồn, Chi tiết hàng tồn kho, lệnh AI về tồn kho thì sang Kho.
  - BR-GM-04 (CR-067). Dưới 1024 px (từ 1024 px xem BR-GM-25), Trang chủ là danh sách dọc, không có số tiền: Bán hàng, Nhập hàng thành phẩm, Cắt hàng, từng công đoạn đang bật theo luồng, Tổng quan hàng đang sản xuất, Nhập NVL, Nhập vải, Nhập hàng, Phiếu sắp hàng chờ bán, Khách trả hàng, Trả hàng NCC, Chi nhánh cửa hàng. Mỗi dòng có tóm tắt, lần gần nhất, số đỏ. Dòng không có quyền hoặc bị ẩn trong Cài đặt thì không hiện.
  - BR-GM-17 (CR-067). Lô hàng: một phiếu giao tới một nơi là một lô. Hàng ra khỏi nơi đó (giao tiếp, nhập kho, hao hụt) trừ vào lô giao tới trước, theo từng mã, màu. Lô còn hàng thì còn tính. Số đỏ: Cắt hàng là số phiếu chờ cắt; In thêu, Giặt, Hoàn thiện, công đoạn tự tạo là số lô đang ở đó; Nhà may cũng vậy (từ CR-093 không cộng hàng cắt chờ giao, số đó ở dòng Cắt hàng); Nhập hàng thành phẩm bằng Hoàn thiện; Tổng quan bằng phiếu chờ cắt cộng mọi lô. Tổng số cái của các lô bằng số nơi đó đang cầm.
  - BR-GM-18 (CR-067). Đầu màn Báo cáo có bốn số: Doanh thu hôm nay (bằng ô doanh thu kỳ Hôm nay, chỉ kho tổng), Tồn quỹ, Khách đang nợ, Shop đang nợ. Số nào không có quyền xem thì không hiện.
  - BR-GM-19 (CR-067). Dưới 1024 px, Kho có các mục không nằm ở Trang chủ: Bán thanh lý, Chi tiết hàng tồn kho, Hàng cắt giao đi, Nguyên vật liệu / chi phí / lương, Tổng quan kinh doanh, Kết sổ, Nhập tồn đầu kỳ, Lịch sử chỉnh sửa.
  - BR-GM-20 (CR-068). Bấm Cắt hàng ở Trang chủ mở các lô cắt xong (chưa có thì mở phiếu chờ cắt); bấm một công đoạn chỉ mở danh sách nhà gia công và số đang cầm (CR-093), bấm tên nhà thì mở các lô ở đó. Mỗi lô một hàng: mã, số từng màu, tổng, giờ, số lô giặt. Tích từng lô hoặc tất cả rồi bấm tên nơi nhận thì mở phiếu giao của app đã điền nơi giao, nơi nhận, số lượng; mỗi phiếu một nơi giao. Không có quyền Sản xuất thì chỉ xem.
  - BR-GM-21 (CR-070). Màn từng nhà gia công có hai mục: Đang cầm (mở sẵn) và Tổng thể công nợ. Bảng ghép lần nhận với lần trả theo từng mã, màu, hàng trả trừ vào lần nhận trước; tổng tiền bằng tổng tiền công trên phiếu, tiền đã trả trừ vào phiếu làm trước sau nợ đầu kỳ. Màn khách, nhà cung cấp, khách chi nhánh là bảng có số còn nợ sau từng giao dịch, mới nhất ở trên; số ở dòng đầu bằng công nợ hiện tại. Trên cùng mỗi màn có ba biến động gần nhất.
  - BR-GM-22 (CR-071). Dưới danh sách việc ở Trang chủ là Danh bạ: khách, chi nhánh, nhà cung cấp, nhà gia công, giao dịch mới nhất đứng đầu; lọc theo nhóm, nhà gia công xếp theo công đoạn; không ghi số tiền (BR-GM-04). Số đỏ là số giao dịch có giờ sau lần xem gần nhất, nhớ theo tài khoản trên từng máy; mở màn của người đó thì về 0. Nhóm không có quyền xem thì không hiện.
  - BR-GM-25 (CR-080). Từ 1024 px, Trang chủ có ô gõ mã, gõ lệnh, lệnh ghim, việc cần xử lý xếp ngang, bốn số tiền của BR-GM-18, rồi lưới ô chia sáu nhóm: Bán hàng; Kho; Sản xuất, vải, nguyên vật liệu; Tiền, sổ sách; Chi nhánh, nhân viên; Trợ giúp, cài đặt; dưới cùng là Danh bạ (BR-GM-22). Số đỏ của ô theo BR-GM-17. Ô, nhóm, số tiền không có quyền hoặc bị ẩn trong Cài đặt thì không hiện.
  - BR-GM-26 (CR-108). Khung trượt chỉ cuộn dọc ở cả Quần áo và Bán vải; bảng rộng kéo ngang trong phạm vi bảng. Trên iPhone ô ngày co theo bề rộng khung.
  - BR-GM-27 (CR-109). Ô đang gõ không bị thay bằng ô mới khi danh sách quanh nó vẽ lại. Ô gõ số của nhiều cây vải dùng bàn phím số, sang cây tiếp theo bấm nút **+ Cây**; ở Bán vải có thêm nút **×** cho kiểu 10x50.
  - BR-GM-28 (CR-112). Danh mục ở Kho, danh sách mã của chi nhánh và Hàng bán nhiều, bán ít không tự tải ảnh: có ô Ảnh, bấm mới hiện. Hàng bán nhiều, bán ít đóng sẵn, mở mới vẽ. Xuất PDF vẫn đủ ảnh.
  - BR-GM-29 (CR-114). Đầu Báo cáo không còn ô Hỏi AI; tìm bằng ô tìm chung.
  - BR-GM-23 (CR-072). Thanh xanh Trang chủ có nút Quét mã QR trước dấu +: camera hoặc ảnh có mã. Trùng mã hàng thì mở mã đó; QR chuyển khoản (VietQR, đúng mã kiểm tra) thì hiện ngân hàng, số tài khoản, số tiền, nội dung kèm nút sao chép, không ghi gì vào sổ; mã khác chỉ hiện chữ, không mở link. Ảnh, nội dung mã không rời khỏi máy. Nút Nghe nhạc nằm trong Ứng dụng hay dùng (BR-GM-24).
  - BR-GM-24 (CR-073). Bấm Tìm kiếm thì gõ ngay trên thanh xanh, kết quả hiện bên dưới, chưa gõ thì liệt kê các màn; dòng cuối là Hỏi AI. Nút Ứng dụng hay dùng nằm cạnh Cài đặt. Dưới 1024 px, QR chuyển khoản hiện thêm danh sách ứng dụng ngân hàng: bấm thì chép số tài khoản rồi mở ứng dụng qua `dl.vietqr.io`, chỉ gửi mã ngân hàng, không gửi số tài khoản, số tiền.
  - BR-GM-05. Kho: bốn số (mã hàng, sản phẩm trong kho, chi nhánh, tiền vốn), bộ lọc, danh sách mã, Chi tiết hàng tồn kho, Theo dõi vải. Mỗi mã chỉ có Bán / Xuất, Nhập hàng, Sửa (CR-066); giao, nhận với xưởng làm ở Khu vực sản xuất, sắp hàng ở ô Phiếu sắp hàng.
  - BR-GM-06. Các ô Theo dõi từng công đoạn, Hàng cắt chờ giao, Tạo công đoạn chuyển sang thẻ Tổng quan của Khu vực sản xuất.
  - BR-GM-08. Mọi màn và bảng trượt: emoji trong chữ của app hiện thành icon (chữ người dùng gõ trong tin nhắn giữ nguyên). Dưới 640 px, nhóm từ bốn nút lọc trở lên là một ô chọn, chọn thì bấm hộ đúng nút đó.
  - BR-GM-09. Màn lập phiếu mang tên loại phiếu đang lập. Bảng màu × size: nút cả hàng ghi −1, +1 (cùng việc với hai mũi tên của bản cũ). Đơn hàng: từ 1280 px xếp thành cột (ngày giờ, loại, khách, sản phẩm, tiền hàng, thanh toán), hẹp hơn thì mỗi đơn vài dòng. Bước kiểm tra, biên lai: nút chính luôn nằm ở đáy bảng.
  - BR-GM-10. Chỉ đường từng bước trên điện thoại khoanh ô chọn khi nút cần bấm nằm trong nhóm đã gom.
  - BR-GM-11. Màn có từ ba nút trở lên ở đầu trang: điện thoại hiện nút chính và **Việc khác**, bấm thì hiện đủ các nút tại chỗ. Máy tính hiện sẵn mọi nút.
  - BR-GM-12. Màu trạng thái: đỏ là nợ, lỗi; số trong dải số lớn để màu chữ thường, số âm có dấu trừ; vàng là cần chú ý; xanh lá là xong, đã trả. Mọi màu khác về màu nhấn. Mã màu viết thẳng trong app đổi lúc phục vụ, nên PDF cũng theo bảng màu này.
  - BR-GM-13. Đăng nhập, màn chờ, trang không tìm thấy (chỉ khi trình duyệt mở trang, API vẫn trả JSON), trang việc, màn cắt của người cắt cùng bảng màu và chỉ đổi khi bật cờ.
  - BR-GM-14. Bán vải: từ 1024 px có menu trái; nhỏ hơn, thanh dưới gồm Kho vải, Phiếu, Lập phiếu, Khách, Thêm. Mục mới bấm hộ nút gốc nên quyền không đổi. Số liệu khớp bộ số chuẩn (GDM-72).
  - BR-GM-15 (CR-066). Dưới 1024 px, Trang chủ có thanh màu nhấn cố định ở trên: Tìm kiếm, Cài đặt, Hướng dẫn, Chỉ đường, Nghe nhạc, dấu +. Tìm kiếm mở khung Hỏi AI (§6.8); dấu + mở form tạo mã hàng, chỉ hiện với người được tạo mã. Màn khác giữ thanh có tên màn. Từ 1024 px, Tìm kiếm và dấu + ở góc phải trên mọi màn. Màn chi nhánh không đổi.
  - BR-GM-16 (CR-066). Tên trên giao diện là KAMY, ở cả giao diện cũ và mới.
  - BR-GM-07. Màu mặc định xanh chàm; shop đã chọn màu riêng trong Cài đặt thì giữ màu đó.
- Trang chủ, mỗi nút theo quyền: bán, nhập, trả hàng, sắp hàng · Hàng đang sản xuất · Nhập NVL · **Nguyên vật liệu / chi phí / lương công nhân** · **Nhập tồn đầu kỳ** (hai nút này trải hết hàng, CR-058) · Bán thanh lý · Chi nhánh · Kết sổ cuối ngày · Tổng quan kinh doanh · Lịch sử chỉnh sửa; ô Nơi làm việc (CR-009). Khi có việc chờ thì hiện thanh báo: phiếu sắp hàng chờ duyệt, đơn giao chờ xác nhận, đơn chuyển chi nhánh, phiếu thiếu thông tin, khoản chờ đối chiếu.
- 🎵 Tiện ích: tìm YouTube (mở ngoài), thư viện nhạc trên máy, lối tắt Gmail, Zalo, Google Trang tính, Excel, Facebook, các app AI khác.
- ❓ Hướng dẫn: nội dung tĩnh + chỉ đường từng bước.

## 6.11b Tốc độ mở app và cập nhật (CR-057, CR-059)

| Mã | Quy tắc |
| --- | --- |
| BR-TD-01 | Quyền của tài khoản có ngay lúc mở app; nút không hiện rồi mất, không mất rồi hiện. Người không có quyền không thấy nút lóe lên |
| BR-TD-02 | Server giữ sẵn trang và mã giao diện, tệp đổi thì dựng lại; máy chỉ tải lại mã giao diện khi có bản mới |
| BR-TD-03 | Dữ liệu lần đầu tải nén qua `GET /api/snapshot`, song song lúc mở app. Mất mạng rồi nối lại thì chỉ nhận phần đã lỡ; lỡ quá nhiều hoặc server vừa khởi động lại thì tải lại đủ |
| BR-TD-04 | Tài khoản chi nhánh cũng tải nén và nối lại chỉ nhận phần đã lỡ, trên dữ liệu đã lọc theo chi nhánh; rời quá 10 phút thì tải lại đủ (CR-124). Trang việc của người cắt, người giao tải riêng |
| BR-TD-05 | Đổi quyền, vai trò, chi nhánh của một người thì máy đang mở của người đó nhận lại dữ liệu đúng quyền mới |
| BR-TD-06 | Lúc mở app, màn chờ che cả trang: tên kamyhome, "Đang tải dữ liệu…"; có dữ liệu thì tự mất. Màn chờ hiện ngay, không đợi phông chữ hay tệp nào khác. Áp dụng cả màn cắt hàng của Nhân viên cắt |
| BR-TD-07 | Quá 8 giây chưa xong: báo "Mạng đang chậm" kèm nút Tải lại, app vẫn tải tiếp và tự vào khi xong |
| BR-TD-08 | Không gọi được máy chủ lúc mở: báo "Không kết nối được" ngay kèm nút Tải lại; có mạng lại thì tự tải lại. Đang dùng mà mất mạng thì chỉ hiện dải báo trên cùng, không che màn hình |

Số đo tham khảo (500 mã, 10.000 phiếu, giả lập mạng chậm, điện thoại yếu): mở lần đầu 3,6 giây, mở lại 2,6–3,0 giây.

## 6.12 Hai giao diện: Sản xuất quần áo / bán hàng và Bán vải (CR-037)

Toàn bộ app Kamy vải chạy ở `/vai/` trong cùng website. Hai phần chỉ chung tài khoản đăng nhập; hàng, khách, nhà cung cấp, công nợ, quỹ, vốn, lãi lỗ, báo cáo, mật mã, sao lưu, xóa dữ liệu đều riêng, không số nào cộng sang nhau. Công thức của Bán vải giữ nguyên bản Kamy vải gốc.

| Mã | Quy tắc |
| --- | --- |
| BR-GD-01 | Cài đặt có dòng "Giao diện (máy này)" ngay trên Ngôn ngữ, chỉ hiện với người vào được cả hai phần. Bên Bán vải, dòng này ở đầu Cài đặt và ở khung mở ra khi bấm tên mình đầu trang |
| BR-GD-02 | Chuyển không phải đăng nhập lại. Đang làm dở thì hỏi trước. Máy nhớ phần chọn cuối, mở app là vào phần đó |
| BR-GD-03 | Admin vào được cả hai phần, đủ quyền. Người khác, kể cả Chủ shop, chỉ vào Bán vải khi Admin chọn vai trò ở khối "Phần Bán vải" (màn Nhân viên). Người cắt, người giao của Kamyhome không vào được |
| BR-GD-04 | Vai trò bên Bán vải: Chủ shop, Quản lý, Kế toán, Thủ kho, Bán hàng, Chỉ xem kho, Nhân viên cắt, Nhân viên giao. Đổi vai trò thì quyền về mẫu của vai mới; quyền chi tiết sửa ở mục Tài khoản bên Bán vải (Admin, Chủ shop bên vải) |
| BR-GD-05 | Tạo, khóa, xóa, đặt mật khẩu chỉ làm ở màn Nhân viên của Kamyhome, có tác dụng ngay ở cả hai phần. Tài khoản có vào Bán vải: chỉ Admin đặt lại mật khẩu; tài khoản có vai trò Chủ shop bên vải: chỉ Admin sửa |
| BR-GD-06 | Người chỉ có một phần gọi thẳng API của phần kia: 403, không nhận dữ liệu |
| BR-GD-07 | Phần Bán vải chưa bật hoặc mất kết nối database: chỉ `/vai/` báo, Kamyhome chạy bình thường |
| BR-GD-08 | Chấm công, lương ở Bán vải (CR-079) theo đúng luật `04` §4.3a, ngày công mặc định 30. Dữ liệu `emps`, `attend`, `settings/luong` nằm ở database vải, khoản trả, khoản ứng nằm ở `expenses`; chỉ ghi qua `POST /vai/api/luong` |
| BR-GD-09 | Bán vải: đổi số lương đã có, hủy lần trả, xóa nhân viên cần mật mã, kể cả Admin; mỗi lần nhập dùng cho một lần sửa. Khoản trả lương và khoản ứng đã trừ vào lương không sửa, xóa thẳng (409) |
| BR-GD-10 | Bán vải: khoản chi không ghi người nhận có `paid:false` là chưa trả: có trong chi phí, lãi lỗ, số đang nợ, Vốn thực tế; không trừ quỹ. Trả rồi thì quỹ trừ ở `paidAt`. Thanh toán không cần mật mã, hủy lần trả cần |
| BR-GD-11 | Bán vải: quyền `l_cong` chỉ chấm công, không nhận lương, giá tăng ca; ghi chú khoản lương gửi xuống được thay bằng "Lương nhân viên" |

## 6.13 API cho bot Zalo tra mã hàng (CR-078, `local/bot.mjs`)

`GET /api/bot/hang?ma=<mã>` hoặc `?tim=<từ khóa>`, header `Authorization: Bearer <KAMY_BOT_TOKEN>`. Bot đọc kết quả cho khách của shop.

```json
{ "items": [ { "ma": "7732", "ten": "Quần jean ống rộng", "gia": 185000,
    "soMau": 2, "mau": [ { "mau": "Đen", "con": true, "size": ["M"] }, { "mau": "Kem", "con": true, "size": [], "chuaRoSize": true } ],
    "soSize": 2, "size": ["S", "M"], "thongSo": "Dài: S 95cm, M 96cm",
    "soDo": [ { "size": "S", "bungNgang": "31-32", "bungCaVong": "62-64" } ] } ],
  "them": false }
```

| Mã | Quy tắc |
| --- | --- |
| BR-BOT-01 | Chỉ trả các trường ở mẫu trên. Không bao giờ trả giá vốn, giá buôn, số lượng tồn, khách, phiếu, công nợ |
| BR-BOT-02 | Chỉ đọc: không ghi dữ liệu, không tạo phiên đăng nhập. Khóa của bot không dùng được cho API khác |
| BR-BOT-03 | `ma`: khớp cả mã, bỏ khoảng trắng, không phân biệt hoa thường. Có cả hai thì dùng `ma` |
| BR-BOT-04 | `tim`: bỏ dấu, mọi từ đều phải có trong mã hoặc tên. Xếp theo mã, tối đa 10; còn nữa thì `them` là true |
| BR-BOT-05 | Bỏ mã đã dừng kinh doanh. Không thấy mã nào vẫn là 200, `items` rỗng |
| BR-BOT-06 | `gia` là giá lẻ, làm tròn đồng; chưa có giá lẻ thì null, không thay bằng giá khác |
| BR-BOT-07 | Chỉ tính tồn cửa hàng chính. `con`: màu có ít nhất một ô tồn > 0, kể cả SL tổng. `size`: các size có tồn > 0; `chuaRoSize`: màu còn hàng ở SL tổng, chưa rõ size nào |
| BR-BOT-08 | Kiểm theo thứ tự: chưa khai khóa hoặc khóa dưới 32 ký tự 404 · không phải GET 404 · thiếu, sai khóa 401 · thiếu cả `ma` và `tim` 400 |
| BR-BOT-09 | `soMau`, `soSize` đếm màu, size đã khai ở mã, kể cả đang hết, cộng màu, size lạ còn tồn; chưa khai thì null, không trả 0 (CR-096) |
| BR-BOT-10 | `thongSo`: nguyên văn ô Thông số của mã (`products.specs`), gồm chiều dài; chưa nhập thì null. Bot đọc cho khách nên không ghi chuyện nội bộ vào ô này |
| BR-BOT-11 | `soDo`: chỉ mã có chữ "quần" hoặc "chân váy" trong tên và không có "áo", "đầm", "bộ"; chỉ gồm size mã này có. Server tính sẵn cả vòng = số đo ngang × 2 |

## 6.14 Cấu hình bot Zalo trả lời khách (CR-081, `local/botcf.mjs`)

Admin, Chủ shop vào Cài đặt → Bot Zalo → Cài đặt bot để sửa nội dung bot trả lời khách. Bot chạy ngay trong server của app (CR-120); bản Python cũ ở máy khác, tự tải về mỗi phút, còn giữ để dự phòng, các luật BR-BCF-09, 11, 17 nói về tải và báo trạng thái là của bản đó. Đặc tả đầy đủ, gồm phần chưa làm: `docs/zalo-ai-bot-spec/03-cau-hinh-tu-app.md`.

| Mã | Quy tắc |
| --- | --- |
| BR-BCF-01 | Chỉ Admin, Chủ shop đọc và sửa, qua `/api/botcauhinh`. Dữ liệu `botcf` không gửi về máy nào khác, kể cả Admin ghi thẳng cũng bị chặn (403) |
| BR-BCF-02 | Lần lưu đầu không cần mật mã, từ lần hai cần mật mã và lý do. Lịch sử chỉnh sửa ghi ô đã đổi, chỉ Admin xem được |
| BR-BCF-03 | Mỗi lần lưu tăng số bản. Người khác vừa lưu thì bị từ chối (409), chữ đang gõ còn nguyên; chọn Xem bản mới, hoặc Lưu bản của tôi (bản kia vào Bản trước). Giữ 10 bản trước để dùng lại. Quay lại, tải lại trang khi chưa lưu thì hỏi trước |
| BR-BCF-04 | Mỗi ô tối đa 1.000 ký tự, riêng Vải đang có 4.000, Thông tin khác 2.000; tối đa 50 câu hỏi đáp (hỏi 200, đáp 1.000); câu gửi khách 500, cách xưng hô 50; bot im 15 phút đến 24 giờ |
| BR-BCF-05 | Ghi giá cùng dòng với một mã hàng có thật thì vẫn lưu, nhưng nhắc: giá lấy từ mã hàng |
| BR-BCF-06 | Khuyến mãi có ngày hết hạn thì bot nói kèm ngày đó, qua ngày thì tự bỏ. Ô trống nghĩa là chưa có thông tin, bot báo nhân viên |
| BR-BCF-07 | Giờ hoạt động theo giờ Việt Nam, qua nửa đêm được; giờ bắt đầu bằng giờ kết thúc là cả ngày. Ngoài giờ: vẫn trả lời, hoặc chỉ gửi câu báo một lần mỗi ngày cho mỗi khách |
| BR-BCF-08 | Bot tắt hoặc ngoài giờ: tin vẫn được ghi, không gọi AI, báo nhân viên một lần mỗi ngày cho mỗi khách; trong nhóm thì im. Lệnh `/tl`, `/bat` của nhân viên vẫn chạy |
| BR-BCF-09 | App chưa có cấu hình thì bot dùng `shop.md`. Đã có thì không đọc `shop.md` nữa; app chết thì bot dùng bản gần nhất đã lưu ở máy bot. Đổi `KAMY_URL` sang app khác thì bỏ bản đã lưu |
| BR-BCF-10 | Quy tắc an toàn (không bịa giá, không nói giá vốn, giá buôn, số tồn, thông tin khách khác) luôn đứng cuối lời nhắc gửi AI, nội dung nhập trong app không thay được |
| BR-BCF-11 | Bot báo về mỗi phút: bản đang dùng, tên bot, AI đang dùng, mã lỗi gần nhất, số tin hôm nay; không có nội dung chat. Quá 3 phút không có tín hiệu thì màn hình ghi giờ mất tín hiệu. Server chỉ giữ trong bộ nhớ: khởi động lại thì ghi Chưa từng kết nối cho tới tín hiệu kế tiếp |
| BR-BCF-12 | Bảng Số đo theo size (CR-096): số đo ngang một mặt, cm, dạng `32` hoặc `31-32`, từ 15 đến 80, tối đa 20 size, không trùng; quá 55 thì hỏi có phải số cả vòng không. Mặc định vòng bụng S 31-32, M 33-34, L 35-36, vòng mông trống. Gửi lên thiếu bảng thì giữ bảng đang lưu, bảng rỗng là xóa hết |
| BR-BCF-13 | Bot thiếu thông tin thì nói sẽ báo lại sớm nhất có thể và báo nhân viên; hứa mà AI chưa báo thì nhắc một lần, vẫn chưa thì chương trình tự báo; tin không tới nhân viên thì xin số điện thoại thay vì hứa. Hàng lỗi: hỏi mã và lỗi trước, có đủ mới báo. Mặc cả: lần đầu chỉ nhắc giá, xin tiếp mới báo. Không tự giảm giá, không tự hứa đổi trả, không chọn size thay khách |
| BR-BCF-14 | Câu bot chưa trả lời được (CR-094): bot thiếu thông tin và phải báo nhân viên thì gửi câu khách hỏi về app; mặc cả, báo hàng lỗi, đòi gặp nhân viên, tin có số điện thoại thì không gửi. Câu chỉ khác dấu, hoa thường, từ đệm thì gộp, đếm số lần. Không giữ tên, số điện thoại, mã chat của khách. Tối đa 200 câu, đầy thì bỏ câu ít hỏi, cũ nhất. Chỉ Admin, Chủ shop xem; lưu câu trả lời hoặc Bỏ qua thì rời danh sách. Bỏ qua không cần mật mã |
| BR-BCF-15 | Khách để lại số điện thoại thì nhân viên nhận tin ngay, có tên, số, nhu cầu (CR-094). AI quên lưu thì chương trình tự lưu và báo. Cùng số, cùng nhu cầu chỉ báo một lần; báo hỏng thì lần sau báo lại |
| BR-BCF-16 | Màn sửa chia năm thẻ (CR-095): Chung, Câu hỏi, Shop, Hàng hóa, Cách nói; thẻ Câu hỏi hiện số câu bot chưa trả lời được. Một nút Lưu cho cả năm thẻ, chuyển thẻ không mất chữ, có sửa thì ghi Có thay đổi chưa lưu. Ô sai nằm ở thẻ khác thì mở thẻ đó, đặt con trỏ vào ô |
| BR-BCF-17 | Khách nhắn thì bot hỏi lại app nếu bản cài đặt đang giữ cũ hơn 5 giây, nên chủ shop lưu xong là bot dùng ngay (CR-094); app đang lỗi thì chờ đủ 60 giây mới hỏi lại. Câu đã có trong hỏi đáp đang dùng thì không hiện ở danh sách câu chưa trả lời được. Bấm Trả lời một câu đã có thì mở câu cũ, không thêm câu trùng; hai hỏi đáp đang dùng trùng câu hỏi thì không cho lưu (so không kể hoa thường, dấu câu; khác dấu tiếng Việt là câu khác) |
| BR-BCF-18 | Bot trong app (CR-120, `local/botzalo.mjs`) chỉ bật khi máy chủ có `ZALO_BOT_TOKEN` và `GEMINI_API_KEY`. Zalo gửi tin tới `POST /api/bot/zalo` kèm khóa tính từ token; sai khóa thì 403. App ghi tin vào hàng chờ trong database, trả 200 rồi mới trả lời khách. Ghi không được thì trả lỗi, không trả lời |
| BR-BCF-19 | Tin trùng mã chỉ trả lời một lần. Cùng một chat thì lần lượt, tối đa 4 chat cùng lúc. App khởi động lại: tin chưa bắt đầu trả lời, chờ chưa quá 10 phút thì trả lời tiếp; tin đang trả lời dở hoặc quá 10 phút thì báo nhân viên, không tự trả lời lại; không báo được thì nhắn khách xin số; cả hai hỏng thì giữ tin, mỗi 5 phút thử lại, tối đa một ngày. Nhân viên `/tl` lúc AI đang nghĩ thì bot không gửi câu của nó |
| BR-BCF-20 | Chỉ Admin nối, ngắt Zalo, phải mở app bằng địa chỉ https. App không tự nối lúc khởi động. Bot đang nối trang khác thì báo và hỏi trước khi giành; không ngắt được hộ trang khác; không hiện địa chỉ trang kia. Zalo không gọi tới được trang này thì báo lỗi và trả bot về trang đang nối trước đó, trước đó chưa nối đâu thì ngắt |
| BR-BCF-21 | Khách để lại số: Admin, Chủ shop xem, xóa; xuất Excel cần quyền xuất file, số điện thoại giữ số 0 ở đầu. Cùng chat, cùng số là một dòng, lấy nhu cầu mới nhất. Xóa khách thì số đó trong lịch sử chat cũng bị che |
| BR-BCF-22 | Ba nhóm dữ liệu `botchat` (20 tin gần nhất mỗi chat, bỏ sau 30 ngày không nhắn), `botkh` (khách để lại số), `botst` (số tin trong ngày) chỉ server đọc, ghi: không gửi cho máy nào, không vào lịch sử chỉnh sửa, không vào sao lưu |
| BR-BCF-23 | Log của server không có token, khóa, địa chỉ gọi Zalo, nội dung chat, tên, số điện thoại |
| BR-BCF-25 | Câu AI viết còn chỗ trống trong ngoặc vuông, như "[giá]", thì không gửi khách: nhắc AI tra hàng và viết lại một lần, vẫn còn thì dùng câu dự phòng. Ngoặc vuông do shop tự ghi thì vẫn gửi |
| BR-BCF-26 | Khách gõ mã không có thật (CR-121): app tìm tối đa 3 mã đang bán gần giống (`traHangBot` ở `local/bot.mjs`), bot hỏi lại khách, chưa báo giá, chưa báo nhân viên. AI đòi báo nhân viên ngay thì bị chặn một lần, trừ khi khách có việc khác cần nhân viên. Đã hỏi lại mà vẫn không khớp thì báo nhân viên |
| BR-BCF-27 | Khách hỏi chung một loại hàng thì bot tra app rồi kể tối đa 3 mẫu có thật; nói tiếp mà thiếu tên hàng thì hiểu là mẫu vừa nói; chưa rõ mẫu nào thì hỏi lại trước khi trả lời. Không mời khách gửi ảnh |
| BR-BCF-24 | Cách trả lời khách giống bản Python: `test/bot-doi-chieu.json` là kết quả của bản Python, `test/botluat.test.mjs` so từng câu |

API cho bot, cùng khóa và thứ tự kiểm như BR-BOT-08: `GET /api/bot/cauhinh` (có `ETag` gồm số bản và mã băm nội dung, trả 304 khi chưa đổi; `soDo` nằm ngang hàng `v`, `data`), `POST /api/bot/trangthai`, `POST /api/bot/cauhoi` (`h` câu khách hỏi, `ly` lý do bot ghi).

## 6.15 Hiện và gõ tiền gọn (CR-100, CR-113)

- Công tắc `settings/app.money3` ở Cài đặt, mục Chỉnh hiển thị số tiền. Admin, Chủ shop đổi, áp cho mọi máy và mọi chi nhánh.
- Bật: số tiền từ 1.000 đ hiện theo nghìn kèm chữ "k" (1.250.000 đ thành 1.250k). Số lẻ dưới 1 triệu giữ một số lẻ, từ 1 triệu làm tròn đến nghìn.
- Chỉ đổi chữ đang hiện, không đổi số liệu. Hộp hỏi xác nhận, thông báo, tin bàn giao, lịch sử chỉnh sửa, tem, bản in, PDF, Excel ghi số đầy đủ.
- Phần Bán vải có công tắc riêng (CR-105): `settings/shop.money3` trong dữ liệu vải, ở Cài đặt cửa hàng, bấm Lưu để áp dụng, cùng cách rút gọn.
- Bật thì ô nhập tiền đồng gõ theo nghìn, có chữ "k" ở cuối ô (CR-113): 150 là 150.000, 45,5 là 45.500, tối đa ba số lẻ. Số lưu xuống là số đầy đủ. Từ 10 triệu, dưới ô hiện số đầy đủ. Dán số có nhóm nghìn hoặc chữ "đ" thì hiểu là số đầy đủ.
- Ô giá tệ, tỷ giá, số lượng, mét, yard, kg, %, ngày công không đổi. Ô chọn được đồng hoặc tệ thì theo loại tiền đang chọn.

### 6.16 Bán vải: sửa phiếu (CR-107)

- Bấm Sửa phiếu thì phiếu cũ còn nguyên trong sổ; kho, công nợ, quỹ chưa đổi. Chỉ màn đang sửa trên máy đó tính kho như thể phiếu cũ đã rút.
- Bấm lưu: hiện một câu nêu thay đổi, xác nhận thì hủy phiếu cũ rồi ghi phiếu mới. Mất mạng đúng giữa hai bước thì phiếu cũ nằm ở mục đang sửa dở, sửa tiếp hoặc đưa về như cũ.
- Máy khác vừa sửa, hủy phiếu đó: báo và không lưu.
- Phiếu nhập có cây đã bán, chuyển hoặc kiểm kho thì chỉ sửa được giá, tỷ giá, cước (CR-117). Giá vốn của cây và của mọi phiếu đã dùng cây tính lại cùng lúc, ở mọi chi nhánh; lãi đổi ở ngày của phiếu bán. Tiền phiếu tăng thêm = lãi giảm + vốn hàng còn và hàng đang chuyển tăng. Vải khách đã trả lại giữ giá vốn lúc trả. Cước thấp hơn số đã trả nhà xe thì không lưu (409 `ship-paid`). Cần `n_in`, `d_cancel` và mật mã.
- Khách, nhà cung cấp còn nợ, kể cả nợ đầu kỳ, thì không xóa được; server trả 409 `partner-owes` khi còn nợ đầu kỳ.

## 6.17 Bot Zalo cho nhóm nhân viên (CR-122, `local/botnb.mjs`)

| Mã | Quy tắc |
| --- | --- |
| BR-BNB-01 | Token `ZALO_BOT_NB_TOKEN`, trùng token bot khách thì không chạy. Tin vào qua `POST /api/bot/zalonb`, sai khóa 403 |
| BR-BNB-02 | Chỉ trả số trong nhóm Admin đã duyệt. Nhóm lạ nhận mã nhóm bốn số, mười phút một lần; chat riêng nhận câu báo. Cả hai không có số liệu, không gọi AI |
| BR-BNB-03 | Duyệt, bỏ duyệt, nối, ngắt: chỉ Admin. Chủ shop xem được danh sách. Bỏ duyệt có tác dụng ngay, kể cả câu đang trả lời dở |
| BR-BNB-04 | Trả: kho chính theo màu, size; từng chi nhánh; đã cắt chưa giao; từng xưởng; đang chuyển; đang giao khách; tổng thực tế, cùng phép cộng với CR-007; giờ lấy số. Có màu trong câu thì chỉ tính màu đó. Có số âm thì nhắc kiểm kê |
| BR-BNB-05 | Không trả giá, giá vốn, lãi, công nợ, lương, tên khách |
| BR-BNB-06 | Có mã đúng trong câu thì không gọi AI. Không có mã đúng thì tìm mã gần giống để hỏi lại, rồi mới gọi AI. AI không nhận số tồn, chữ AI viết không gửi vào nhóm |
| BR-BNB-07 | `botnb` chỉ server đọc ghi, không gửi máy nào, không vào sao lưu, lịch sử. Tối đa 20 nhóm chờ. Câu hỏi không lưu, không ghi log |
