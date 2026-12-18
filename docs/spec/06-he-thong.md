# 06 — Hệ thống: tài khoản, nhân viên, mật mã, bàn giao, nhật ký, sao lưu, cài đặt, AI

## 6.1 Đăng nhập (mới, thay tài khoản Claude)

**Màn đăng nhập:** Email, Tên hiển thị (lần đầu), Mật khẩu (≥ 6 ký tự), nút Đăng nhập. Email chưa có tài khoản = đăng ký với mật khẩu vừa nhập.

| Mã | Quy tắc | Thông báo |
| --- | --- | --- |
| BR-AU-01 | Email đúng dạng | "Email không hợp lệ" |
| BR-AU-02 | Mật khẩu ≥ 6 ký tự | "Mật khẩu cần ít nhất 6 ký tự" |
| BR-AU-03 | Sai mật khẩu | "Sai mật khẩu" |
| BR-AU-04 | `KAMY_SIGNUP=invite`: chỉ email chủ hoặc có lời mời được đăng ký | "Email này chưa được chủ cửa hàng mời" |
| BR-AU-05 | Chủ shop = email trong `OWNER_EMAILS`; chưa cấu hình và đăng ký mở thì người đăng ký đầu tiên là chủ | — |
| BR-AU-06 | Đăng xuất: `/logout` xóa phiên, về trang đăng nhập | — |
| BR-AU-07 | Bản demo `KAMY_AUTH=none`: không đăng nhập, mọi người là chủ "Demo". Cấm dùng cho bản thật | — |

US-AU-01. Given `KAMY_SIGNUP=invite` và chủ đã mời a@gmail.com, When a@gmail.com đăng ký lần đầu, Then tạo tài khoản và vào app với quyền trong lời mời. When b@gmail.com (không được mời) đăng ký, Then báo "Email này chưa được chủ cửa hàng mời".

## 6.2 Nhân viên (admin)

**Luồng mời và ghép**

1. Admin nhập Gmail, tên, vai trò/quyền → `invites/{email} {email, name, rights, levels, perms, at}`.
2. Gửi lời mời: chép link, chia sẻ, mở Gmail soạn sẵn, PDF thư mời. *(Bản web: không còn bước thêm người vào Share trên claude.ai; link trong thư mời phải là domain mới — R6.)*
3. Nhân viên đăng nhập lần đầu → `members/{uid} {name, email, role, joinedAt, seenAt}`.
4. Admin mở màn Nhân viên: khớp email → chép quyền sang `staff/{uid}` (giữ bản sửa mới nhất), xóa invite. Không khớp → nút "Ghép với…" ghép tay.
5. Xóa nhân viên = xóa `staff` và `members` (PIN). Bản web: khóa luôn đăng nhập của email đó (mới).

**Màn phân quyền:** 31 ô quyền theo nhóm (`00` §3.2), vai trò mẫu tích nhanh (nhiều vai trò = hợp quyền), Chọn tất cả / Bỏ hết; mặc định "Bán hàng". Nhân viên chi nhánh gán ở màn Chi nhánh (`staff[]`, `emails[]`).

US-NV-01. Given admin mời x@gmail.com vai trò "Thủ kho", When x đăng nhập rồi admin mở màn Nhân viên, Then có `staff/{uid của x}` với quyền Thủ kho và lời mời bị xóa.

## 6.3 Mật mã thao tác (PIN) và mật khẩu bảo mật

| | Mật mã thao tác | Mật khẩu bảo mật |
| --- | --- | --- |
| Lưu | `pin/main {salt, iter:150000, hash, at, by}` | `secure/owner {salt, iter, hash, at}` |
| Băm | PBKDF2-SHA256 | PBKDF2-SHA256 |
| Định dạng | 4–12 chữ số | ≥ 6 ký tự |
| Ai đặt/đổi/quên | Chủ (quên không cần mã cũ) | Chủ |
| Ai đọc | Mọi thành viên | Chỉ chủ |
| Dùng khi | Chủ bật: mọi nút có nhãn Sửa, Xóa/Xoá, Khôi phục, Bỏ khỏi tồn, Bỏ vải vụn, Đổi cây, Bỏ liên kết, Hủy phiếu/đơn/nhập/xuất/bán/giao/trả/thanh toán/chuyển; các lệnh AI sửa/xóa tương ứng; khôi phục, xóa toàn bộ. Không gác chat, nút `data-nopin` | Xóa toàn bộ dữ liệu |
| Sai | 5 lần → khóa 5 phút, đếm trên máy (`pinfail`, `pinlock`) | 5 lần → khóa 5 phút (`pwfail`, `pwlock`) |
| Đúng | Miễn hỏi 30 giây | — |

US-PIN-01. Given chủ đã bật PIN, When nhân viên bấm "Hủy phiếu" và nhập sai 5 lần, Then máy đó bị khóa nhập 5 phút; When nhập đúng, Then được thao tác và 30 giây sau mới hỏi lại.

## 6.4 Bàn giao (chat và thông báo)

- `chat {text ≤ 2000, by, name, role owner/staff, pick?, at}`; tìm không dấu, lọc ngày, tô sáng; người gửi hoặc admin xóa (ghi log `chat`). Quyền c_view, c_send.
- Huy hiệu = tin chưa đọc (sau mốc `reads/{uid}.chat`, không tính tin của mình) + thông báo chưa xem. Chuông (Web Audio, bật/tắt), rung, toast.
- `notifs {kind, ref, act, text, to[], by, byName, at}`; kind: cutord ✂️ Phiếu cắt hàng, ship 🚚 Phiếu trở hàng, pick 📋; act: Tạo phiếu mới / Sửa phiếu / Xóa phiếu / Khôi phục phiếu / Đã xong / Đã bán xong / Tạo từ phiếu trở hàng / các bước báo cắt.
- Người thấy thông báo: không phải người tạo, có c_view, có quyền mục đó (cutord cần m_view), và nằm trong `to` nếu có. Mốc `nreads/{uid}.at`; "Đã xem hết"; "Lịch sử thông báo" 150 dòng, PDF. Toàn quyền tự dọn thông báo > 60 ngày, mỗi ngày một lần.

## 6.5 Nhật ký hủy xóa (chủ)

`logs {kind, title, detail, data, by, byName, at, restoredAt, restoredBy}`. Kind: move, pay, product, partner, chat, pick, prod, mpay, bmove, branch, bpay, cutord, ship, reset. Khôi phục được: move, pay, product, partner, chat, pick, prod (không gồm prod op=done). Khôi phục phiếu tính lại tồn, công nợ; chặn nếu mã đã xóa hoặc kho không đủ. Lọc loại, ngày, tìm không dấu, PDF.

## 6.6 Sao lưu, khôi phục, xuất dữ liệu (chủ)

| Chức năng | Quy tắc |
| --- | --- |
| Nội dung sao lưu | 21 nhóm: matskip, capital, msup, msupay, mats, matmv, bom, products, moves, payments, partners, chat, picks, munits, mprod, mpay, cutords, ships, branches, bmoves, bpays + `cfg` (settings/openstock, settings/fundopen). File JSON `{v, at, cols, cfg}` tải lên kho ảnh; bản ghi `backups {assetId, url, at, kind, by, counts}` |
| Tự động | Khi chủ mở app, sau 8 giây, nếu từ 00:00 hôm nay chưa có bản nào và có dữ liệu (Q7) |
| Loại | auto, manual, before-reset, before-restore |
| Khôi phục | Sao lưu before-restore → xóa sạch 21 nhóm → ghi lại từ bản chọn |
| Xóa toàn bộ | Cần mật khẩu bảo mật; hỏi xác nhận; tạo before-reset (không tạo được thì dừng); xóa 21 nhóm, tồn đầu kỳ, tồn quỹ đầu kỳ, logs, bản nháp; giữ staff, members, invites, settings/app |
| Xuất Excel | Sheet: Thông tin, Mã hàng, Tồn kho theo màu, Phiếu nhập xuất (có cột Giá vốn FIFO), Thu chi, Khách - NCC, Nhân viên, Bàn giao, Nhật ký hủy xóa, sheet ẩn "Du lieu goc" |
| Tải toàn bộ dữ liệu (JSON) | `{v:1, kind:'full-export', app, at, by, link, cols, counts, missing, skipped:['secure','pin'], note, assets[{id, url, refs}]}`; gồm 21 nhóm + settings, staff, members, invites, logs, notifs, proofs, reads, nreads, backups, meta |
| Nạp dữ liệu cũ (mới) | `node local/import-json.mjs <file>`: ghi `cols` vào bảng `docs` giữ nguyên id, bỏ `secure`, `pin`; in bảng so sánh với `counts`; thứ tự nạp theo spec IT mục 6 |

US-BK-01. Given có dữ liệu, When chủ bấm Xóa toàn bộ và nhập đúng mật khẩu, Then có bản before-reset, 21 nhóm rỗng, nhân viên và cài đặt còn nguyên.
US-BK-02. Given file xuất của prototype có `counts.products = 120`, When chạy công cụ nạp, Then bảng `docs` có 120 bản ghi coll=products và công cụ in "khớp".

## 6.7 Cài đặt

- `settings/app` (chủ): `names` (đổi tên 12 nhãn: tab phiếu, công đoạn, tiêu đề hóa đơn), `shop {name, addr, phone, logo}`, `theme` (8 màu, mặc định #d81b60), `hide {views[], types[]}` (ẩn phieu, khach, don, tien, baocao, chat và các tab phiếu; giữ ≥ 1), `def {method, colors[], sizes[]}`.
- Theo từng máy: ngôn ngữ vi/en/zh; cỡ chữ Nhỏ 0,9 / Vừa 1 / To 1,12 / Rất to 1,25.
- Đa ngôn ngữ: từ điển có sẵn; phần thiếu "Dịch nốt bằng AI" → `settings/i18n_{lang}`.
- localStorage (theo máy): bản nháp, cài đặt máy, cache đầu kỳ, câu hỏi AI gần nhất (30), chuông, mốc đã đọc, đếm sai PIN, khổ tem. Nhạc người dùng trong IndexedDB.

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
- BR-AI-03. Bản web: gọi qua `/api/ai` ở server khi có `ANTHROPIC_API_KEY`; không có khóa → ẩn nút AI, app dùng tay đủ; lỗi/bận → đường dự phòng "chép lệnh sang ChatGPT, Gemini…".
- Giọng nói: Web Speech API vi-VN ở nút 🎤.

## 6.9 Khác

- Trang chủ: Khu vực sản xuất, chi phí · Nhập NVL · Bán thanh lý · Kết sổ cuối ngày · Chi nhánh · Nhập tồn đầu kỳ.
- 🎵 Tiện ích: tìm YouTube (mở ngoài), thư viện nhạc trên máy, lối tắt Gmail, Zalo, Google Trang tính, Excel, Facebook, các app AI khác.
- ❓ Hướng dẫn: nội dung tĩnh + chỉ đường từng bước.
