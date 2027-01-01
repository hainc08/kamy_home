# 07 — Mô hình dữ liệu

## 7.1 Cách lưu (đợt 1)

App dùng mô hình tài liệu: mỗi nhóm (collection) là tập bản ghi `{id → JSON}`. Ở MySQL:

```sql
CREATE TABLE docs (
  coll       VARCHAR(64)  NOT NULL,          -- tên nhóm (products, moves…)
  id         VARCHAR(200) NOT NULL,          -- id bản ghi, giữ nguyên id cũ khi nạp
  data       JSON         NOT NULL,          -- toàn bộ bản ghi
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (coll, id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
-- users(email PK, uid UNIQUE, name, salt, hash, created_at)
-- sessions(token PK, email, created_at)
-- cột email là khóa tài khoản: email với Admin và tài khoản cũ, "u:<uid>" với tài khoản tạo trong app
-- meta(k PK, v JSON)          -- owners
-- Lịch sử chỉnh sửa cũng nằm ở bảng docs, coll = 'audit', không nạp lên bộ nhớ, không gửi trong dữ liệu mở app
```

- Tên nhóm và id: `^[A-Za-z0-9_\-@.+]{1,200}$`. Đường dẫn tài liệu dạng `nhóm/id`.
- Id tự sinh: 20 ký tự [A-Za-z0-9]. Trừ: products (= mã), bom/matskip (= mã hàng), mats (= mã NVL), proofs (`{col}__{id}`), staff/members/accounts/reads/nreads (= uid), cutjobs (= id phiếu cắt), shipjobs (= id đơn bán), invites (= email), settings/meta/secure/pin (khóa cố định).
- Thời gian: epoch ms (số). Tiền: số nguyên VND. Hầu hết bản ghi có `by`, `byName`, `at`; nhiều loại có `editedAt`, `editedBy`, `hist`.
- Ảnh: id dạng `local/<timestamp>-<rand>.<ext>`, file ở `KAMY_DATA_DIR/assets`, xem qua `/_blob/{id}`.
- Gợi ý GĐ2 (quan hệ): tách `lines` thành bảng dòng phiếu; tách `products.stock` thành bảng tồn (mã, màu, size, SL); giữ id cũ làm khóa.

## 7.2 Danh mục nhóm

| Nhóm | Khóa | Trường chính | Tham chiếu | Đặc tả |
| --- | --- | --- | --- | --- |
| products | mã | code, name, price, cost, costLock, costPrev, minStock, colors[], sizes[], images[], imageId, stock{}, mrates{}, priceW, priceAt, priceWAt, stages[], stop{}, loc_<nơi>, specs, cfab, createdAt, updatedAt | | 01 §1.1 |
| moves | tự sinh | type, reason, partner, restock, note, lines[{code, color, size, qty, unit, cost, z0?, unit0?, tang? (số cái tặng, CR-085)}], paidNow (khách lẻ trả đủ, CR-033), by, byName, at, editedAt, editedBy, fx{rate, ship, sc, cp[]} (nhập bằng tệ), toBr (chi nhánh nhận, CR-009) | partner→partners; lines.code→products | 01 §1.4 |
| payments | tự sinh | partner, amount, cny, rate (trả bằng tệ), method, dir, move, note, by, at | →partners, moves | 02 §2.4 |
| partners | tự sinh | kind, name, phone, address, bank, note, ctype (w là khách buôn), branch, share[], nd, ndBr, ndAt, ndNote, ndH, xn[] (CR-114, chỉ server ghi), createdAt | branch→branches | 02 §2.1 |
| picks | tự sinh | partner, reason, lines, note, status, moveId, doneAt, doneBy, ship, br, pbr, bmove, by, at | →moves, ships, bmoves | 01 §1.6 |
| munits | tự sinh | stage, name, phone, note, auto, uid (tổ cắt của một Nhân viên cắt, CR-018), nd…, xn[] | | 03 §3.2 |
| mprod | tự sinh | op, stage, from, lines[{code, color, size?, qty, to, rate, rc, wage}], extra[], wage, wlog, xwage, moveId, br, cfab, fbal, csz, kind, total, partner, note; dcw (phiếu nhập kho cần đối chiếu), lost (số đã ghi Mất), bu (số thừa đã bù), dc (phiếu bù, mã phiếu nhập kho gốc); sua (số đã gửi sửa trên phiếu nhập kho), s0 (phiếu gửi sửa), sx (phiếu gửi sửa mà phiếu này xử lý), lines[].sua (hàng sửa); lines[].kq (số đã thực vào kho khi số lượng được sửa trên bảng công nợ); nv (số đã trừ NVL từ trước), lg, lgAt (số lô giặt, CR-068) | from/to→munits; moveId→moves | 03 §3.3 |
| mpay | tự sinh | unit, amount (âm khi hoàn tiền đền, có `rf`), method, kind, prod, lines, note; khoản do đối chiếu có dc, code, color, mat | →munits, mprod | 03 §3.3 |
| cutords | tự sinh | lines, note, fabs, fper, fcol, status, prev, cut[], mdoc, self (người cắt tự lập, CR-049), doneAt, doneBy, hist | mdoc→mprod | 03 §3.4 |
| ships | tự sinh | lines, note, partner, br, fee, status, dist, picks[], hist | →partners, branches, picks | 03 §3.5 |
| mats | mã NVL | code, name, unit, buyUnit, per, price, lastPrice, pricePrev, stock, minStock, norm, normAuto, fab, colors, imgs, fw (khổ), gsm (gam/m²), nvMay, nvHt (giao đi để may, để hoàn thiện, CR-068), note | | 03 §3.6 |
| matmv | tự sinh | type, lines[{mat, qty, price}], supplier, supId, method, paid, pays[], prod, bycode, auto, loss, fle, fkk, xr, note, fx{rate, ship, sc, cp[]}, fab{nk (NCC đã nhân quy đổi), ref, lo, ship}, frt{car, paid, method} (cước, CR-041) | →mats, msup, mprod, carriers | 03 §3.6 |
| bom | mã hàng | mats[{mat, qty}], cmats{}, vkh{main[], cols{}} (CR-045), wage, other, lock | →products, mats | 03 §3.6 |
| msup | tự sinh | name, phone, addr, note, fab, nd…, xn[] | | 03 §3.6 |
| msupay | tự sinh | sup, supName, amount, cny, rate, method, note, at | →msup | 03 §3.6 |
| matskip | mã hàng | at, by | →products | 03 §3.6 |
| capital | tự sinh | kind (cap, inv, exp, draw, frt), cat, amount, br (nơi chịu chi phí), trip, car (phí vận chuyển), method, paid, pays, note, at, emp, salBase, offDays, workDays, adv (khoản ứng lương), advs (số ứng đã trừ), vb, bmove | bmove→bmoves | 04 §4.2 |
| branches | tự sinh | name, phone, addr, note, staff[], emails[], status, hist | | 04 §4.1 |
| bmoves | tự sinh | br, type, partner, lines, restock, dest, unit, note, mdoc, mdata, status, hist, xf, buy, sup, supName, sPaid, payM (phiếu nhập NCC) | →branches, partners, mprod | 04 §4.1 |
| transfers | tự sinh, xong thì trùng mã `bmoves` | br, type `in`/`back`, dest, st, lines, recv, hold, note, fee, feeM, by, byName, at, x{side, prev, by, byName, at, reason}, hist[] | →branches, products, bmoves | 04 §4.1a |
| bpays | tự sinh | br, partner, amount, method, dir, bmove, note, status | →branches, bmoves | 04 §4.1 |
| proofs | `{col}__{id}` | col, id, imgs[], at, editedAt | → bản ghi bất kỳ | 02 §2.5 |
| chat | tự sinh | text, by, name, role, pick, br (tin của chi nhánh), at | | 06 §6.4 |
| notifs | tự sinh | kind, ref, act, text, to[], by, byName, at | | 06 §6.4 |
| reads / nreads | uid | chat / at | | 06 §6.4 |
| logs | tự sinh | kind, title, detail, data, why, by, byName, at, restoredAt, restoredBy | | 06 §6.5, §6.10 |
| backups | tự sinh, hoặc tên file | assetId, url (bản bấm tay) hoặc file (bản server), at, kind, by, counts | | 06 §6.6 |
| staff | uid | rights{44 khóa, `00` §3.2}, rv, levels, perms, updatedAt | | 06 §6.2 |
| members | uid | name, email, role, joinedAt, seenAt | | 06 §6.2 |
| accounts | uid | user, name, email, role (`00` §3.1), locked, pick (người giao lập phiếu sắp hàng), selfcut (người cắt tự lập phiếu), vai (vai trò ở Bán vải), at, by, pwAt | | 06 §6.2 |
| recons | id phiếu nhập kho (`mprod` op done) | rows[{code, color, kind (thieu, thua), qty, shares[{to, qty, t (hong, mat), amount, auto, why, wage, back, pay, bu, rf}]}], by, at | id→mprod; shares.to→munits; pay→mpay; bu→mprod | 03 §3.3 |
| cutjobs | id phiếu cắt | title, to, toName, st (todo, doing), startedAt, doneAt, by, at; bản cũ có st reported, cut[], reportedAt | id→cutords; to→accounts | 03 §3.8 |
| shipjobs | id đơn bán | title, to, toName, st (todo, done), doneAt, by, at | id→moves; to→accounts | 03 §3.8 |
| delis | id phiếu sắp hàng | to, toName, st (todo, wait, x, done, cancel), lines[{code, color, size, need, qty}], hold[], no, partner, br, x, moveId, bmove, hist[] | id→picks; to→accounts | 03 §3.8 |
| bprice | `<chi nhánh>__<mã>` | br, code, r (giá lẻ), w (giá buôn), rAt, wAt, at, by, byName | →branches, products | 01 §1.4 |
| carriers | tự sinh | kind ("sale" là nhân viên sale, CR-083), name, phone, hh (% hoa hồng đặt sẵn, CR-086), addr, note, br (nơi tạo), share[] | br→branches | 02 §2.1, 05 §5.5 |
| carpay | tự sinh | car, amount, method, note, parts[], br, at, by, byName, status | car→carriers; parts→capital | 05 §5.5 |
| matgroups | tự sinh | name, mats[], at, by | →mats | 03 §3.6 |
| ksclose | ngày `YYYY-MM-DD` | day, book, counted, diff, note, at, by, byName | | 05 §5.6 |
| botcf | `khach` | v, data{on, gio{tu, den, ngoai}, shop{…}, kmDen, hoiDap[{h, d, on}], noi{xung, chao, ban, anh, ngoaiGio}, imPhut, chuyenThem, soDo[{size, bung, mong}]}, at, by, byName, cu[10 bản trước] | | 06 §6.14 |
| botq | sinh từ câu hỏi | h, ly, lan, dau, at (câu bot chưa trả lời được, CR-094) | | 06 §6.14 |
| audit | tự sinh theo thời gian | ai, lúc nào, nút bấm, lý do, trường cũ → mới, was (bản trước khi sửa) | → bản ghi bất kỳ | 06 §6.9 |
| invites | email | email, name, rights, levels, perms, at (bản cũ; nay không còn tạo mới) | | 06 §6.2 |
| meta/owner | cố định | uid, name | | |
| secure/owner | cố định | salt, iter, hash, at | | 06 §6.3 |
| pin/main | cố định | salt, iter, hash, at, by | | 06 §6.3 |
| settings/app | cố định | names, shop, theme, hide, def, goShip, goPick | | 06 §6.7 |
| settings/stages | cố định | list[{k, name, ic, c}], order[], off[], links[], at, by, byName | | 03 §3.1 |
| settings/fundopen | cố định | rows[], at, by, byName | | 04 §4.4 |
| settings/openstock | cố định | rows[] | | 04 §4.4 |
| settings/expmulti | cố định | cats, emps[] (có br), wd, mv (đã chuyển sang `emps`) | | 04 §4.3 |
| settings/luong | cố định | wd[{f, v}] ngày công, ot[{f, v}] giá tăng ca chung | | 04 §4.3a |
| emps | tự sinh | name, br, from, per[{s, e}], base[{f, v}], ot[{f, v}], tru, createdAt, at, by | | 04 §4.3a |
| attend | `<chi nhánh hoặc main>__<ngày>` | br, day, s, c (nghỉ sáng, chiều), t (số lần tăng ca), at, by | | 04 §4.3a |
| settings/i18n_en, i18n_zh | cố định | {chữ Việt: bản dịch} | | 06 §6.7 |

## 7.3 ERD (quan hệ logic)

```mermaid
erDiagram
  products ||--o{ moves_lines : "code"
  moves ||--|{ moves_lines : "lines"
  partners ||--o{ moves : "partner"
  partners ||--o{ payments : "partner"
  moves ||--o{ payments : "move"
  partners }o--o| branches : "branch"
  moves ||--o| picks : "moveId"
  ships ||--o{ picks : "ship"
  products ||--o| bom : "code"
  mats ||--o{ bom : "mats.mat"
  mats ||--o{ matmv : "lines.mat"
  msup ||--o{ matmv : "supId"
  msup ||--o{ msupay : "sup"
  munits ||--o{ mprod : "from / lines.to"
  products ||--o{ mprod : "lines.code"
  mprod ||--o| moves : "moveId (done)"
  mprod ||--o{ matmv : "prod (auto use)"
  munits ||--o{ mpay : "unit"
  mprod ||--o{ mpay : "prod (pen)"
  cutords ||--o| mprod : "mdoc"
  branches ||--o{ transfers : "br"
  transfers ||--o| bmoves : "cùng mã"
  branches ||--o{ bmoves : "br"
  partners ||--o{ bmoves : "partner"
  bmoves ||--o{ bpays : "bmove"
  bmoves ||--o| capital : "bmove (phí)"
  bmoves ||--o| mprod : "mdoc (wsh)"
  products ||--o| matskip : "code"
```

`moves_lines` là mảng `lines` trong `moves` (vẽ tách để thấy quan hệ). Không có khóa ngoại thật ở CSDL; toàn vẹn do app giữ (vd không xóa xưởng đã có phiếu, xóa mã không xóa phiếu cũ).

## 7.4 Quy tắc truy cập ở server (đợt 1)

| Đường dẫn | Đọc | Ghi |
| --- | --- | --- |
| mọi nhóm (mặc định) | thành viên đang hoạt động, trừ Nhân viên cắt, Nhân viên giao, Chỉ Bán vải; người không lập phiếu không nhận thu chi, vốn, giá vốn khi thiếu quyền (`00` §3.4) | thành viên có quyền theo bảng "Quyền ghi" bên dưới |
| staff, meta | thành viên | Admin; Chủ shop sửa quyền Member qua `/api/accounts` |
| settings | thành viên; `expmulti` chỉ người có `i_view` hoặc `i_edit` | Admin; `app` thêm Chủ shop; `fundopen` thêm Chủ shop có `i_view`, `r_profit`; `openstock` thêm người có `f_edit`; `stages` thêm người có `m_edit`; `expmulti` thêm người có `i_edit` không thuộc chi nhánh |
| accounts | không gửi; `/api/accounts` cho Admin, Chủ shop | chỉ server |
| branches | thành viên | Admin, Chủ shop (CR-043) |
| recons | người có `m_pay` (Admin, Chủ shop luôn thấy) | chỉ server: `POST /api/doichieu`, cần `m_pay` và `m_edit` (`03` §3.3); xóa theo phiếu nhập kho |
| cutjobs, shipjobs | thành viên | chỉ server (`/api/job/assign`, `/api/viec/act`, `/api/viec/cut`; lưu phiếu cắt mới kèm `catTo`) |
| delis | thành viên | chỉ server: `POST /api/giao`, `POST /api/viec/giao`, hoặc trường `giao` gửi kèm khi ghi `picks`, `ships` (`03` §3.8); Admin ghi thẳng khi sao lưu, khôi phục |
| transfers | thành viên | chỉ server qua `POST /api/transfer` (`04` §4.1a); Admin ghi thẳng khi sao lưu, khôi phục, xóa toàn bộ |
| bmoves loại `in`, `back` | thành viên | như transfers; các loại khác theo mặc định |
| moves có `toBr`, bmoves có `buy` | thành viên | chỉ server qua `POST /api/nhapcn` (`04` §4.1c); Admin ghi thẳng khi sao lưu, khôi phục |
| members/{uid} | thành viên | Admin; người dùng ghi bản của mình, tên và email server lấy từ tài khoản |
| carpay; `capital` loại `frt`; phiếu, khoản tiền có `dc` | thành viên | chỉ server (`POST /api/vanchuyen`, `POST /api/doichieu`) |
| capital loại `draw` | thành viên | Admin, Chủ shop có `y_draw` |
| partners.`share`, carriers.`share`, nơi tạo | thành viên | Admin, Chủ shop (`02` BR-KH-06) |
| bprice | thành viên | người có `b_price`; nhân viên chi nhánh chỉ chi nhánh mình |
| ksclose | người có `k_view` | người có `k_pay` |
| botcf | không gửi cho máy nào; Admin, Chủ shop đọc qua `/api/botcauhinh`, bot đọc qua `/api/bot/cauhinh` | chỉ server, qua `/api/botcauhinh` (Admin, Chủ shop) |
| botq | không gửi cho máy nào; Admin, Chủ shop đọc qua `/api/botcauhinh` | chỉ server: bot thêm qua `/api/bot/cauhoi`, bớt qua `/api/botcauhinh` và `/api/botcauhinh/boqua` |
| emps, attend, settings/luong (CR-077) | `emps`, `attend`: người có `i_view`, `i_edit` hoặc `l_cong` (chỉ có `l_cong` thì `emps` không kèm lương, giá tăng ca, trả dư); `settings/luong`: `i_view`, `i_edit` | chỉ server, qua `/api/luong` |
| backups, secure, invites | Admin | Admin |
| pin | thành viên, chỉ thấy "đã đặt", không thấy mã băm | Admin |
| audit (lịch sử chỉnh sửa) | `GET /api/audit`: Admin, Chủ shop, người có `h_view` (server lọc dòng, bỏ giá vốn, tiền công) | chỉ server ghi; xóa qua `/api/audit/delete`, `/api/audit/wipe`: Admin, Chủ shop |

**Nhân viên chi nhánh (CR-009, `local/brview.mjs`):** người không phải Admin, Chủ shop mà có tên trong `branches.staff` chỉ nhận dữ liệu của chi nhánh đó. Lọc theo danh sách cho phép: nhóm không có trong bảng thì không gửi.

| Nhóm | Nhận được |
| --- | --- |
| products | Mọi mã, có tồn cửa hàng chính, không có giá vốn |
| picks | Phiếu do chi nhánh lập (`pbr` là chi nhánh đó). `picks.br` là phiếu cửa hàng chính sắp để chuyển đi, không gửi |
| bmoves, bpays, transfers, chat | Bản có `br` là chi nhánh đó; không có giá vốn từng dòng, phí chuyển hàng |
| partners, carriers | Người dùng được ở chi nhánh (`02` §2.1) hoặc đã có phiếu ở đó; không có NCC, không có nợ đầu kỳ ở nơi khác |
| capital | Chỉ người có `r_profit`: khoản `exp` của chi nhánh, không có tên, lương tháng, ngày nghỉ |
| emps, attend | Người có `l_cong`: nhân viên, chấm công của chi nhánh, không có số tiền |
| bprice, branches, staff, members | Của chi nhánh, của chính mình; đồng nghiệp chỉ có tên |
| munits | Chỉ tên xưởng có trên phiếu gửi lại xưởng của chi nhánh |
| settings/app, settings/stages, meta, pin; reads, nreads, notifs | Như cũ; ba nhóm sau chỉ của chính mình |

- Ghi: chỉ bản của chi nhánh mình, cả bản cũ lẫn bản mới, ngoài ra 403. Mã hàng chỉ đổi ô vị trí nơi mình. Khách tạo mới tự mang tên chi nhánh.
- Giá vốn: chỉ người có `r_profit` nhận. Server tính bằng chính hàm `rcBuild` của app trên dữ liệu cả shop (`local/giavon.mjs`), gửi ở nhóm ảo `brcost/<chi nhánh>`, không lưu database. Người khác: server gửi quyền với `p_cost`, `r_view`, `r_profit` tắt. Giá vốn trên dòng phiếu do server điền.
- Đổi chi nhánh của một người: máy họ nhận lại toàn bộ dữ liệu ngay.

**Quyền ghi (CR-023, CR-024 mục 7, CR-031, `local/rightcheck.mjs`):** áp cho mọi tài khoản trừ Admin; thiếu quyền thì 403.

| Dữ liệu | Quyền |
| --- | --- |
| Mã hàng | Thêm `p_add`; sửa `p_edit`; dừng kinh doanh `p_del` |
| Phiếu kho | Nhập `s_in`, khách trả `s_ret`, bán `s_out`, trả NCC `s_rets`, kiểm kê `s_count`, hoàn thiện về kho `m_done`; sửa `o_edit`; hủy `o_cancel` |
| Phiếu sắp hàng, phiếu trở hàng | `s_pick`; chuyển thành phiếu bán `s_pickok` |
| Giá bán khác giá tự điền (`priceBad`, 422) | `s_price`; áp cho phiếu bán và lúc xác nhận đơn giao. Không có quyền vẫn bán được đúng giá tự điền, giá theo loại khách, giá trên phiếu sắp hàng, giá cũ của phiếu đang sửa |
| Khách, NCC | Sửa `k_edit`; xóa `k_del`; thêm: `k_edit` hoặc quyền nhập, bán, sắp hàng (thêm nhanh lúc lập phiếu) |
| Thu chi công nợ | Ghi, sửa `k_pay`; xóa `y_del` |
| Phiếu cắt, may, giặt, xưởng | `m_edit`; tiền công `m_pay` |
| Vốn, chi phí, lương, trả NCC vải, NVL | `i_edit`; rút tiền `y_draw` |
| Đơn vị vận chuyển | Thêm: `k_edit` hoặc quyền nhập, bán, sắp hàng; sửa `k_edit`; xóa `k_del`; trả nợ `i_edit` |
| Kết sổ đếm tiền | `k_pay` |
| Chấm công (CR-077) | `l_cong` hoặc `i_edit`; chi nhánh chỉ nơi mình. Lương: `i_edit`, không thuộc chi nhánh |
| Giá riêng chi nhánh | `b_price` |
| Vải, NVL, định mức, nhóm phụ kiện, NCC vải, tồn đầu kỳ | `f_edit` |
| Xóa vải, NVL, NCC vải, xưởng | Quyền ghi của loại đó, cộng `d_del` |
| Giao việc cắt, giao hàng | `j_give` |
| Phiếu chi nhánh (CR-043) | Bán, xuất khác, gửi lại xưởng `s_out`; khách trả `s_ret`; nhập khác `s_in`; nhập NCC `b_in`; kiểm kê `s_count`; sửa `o_edit`; hủy, khôi phục `o_cancel` |
| Chuyển hàng | Lập, xin hủy: `s_out` hoặc `s_in`; các bước trả lời: `t_ok` |
| Bàn giao | `c_send` |

Phần app tự ghi kèm (bán trừ tồn, thu tiền trên phiếu bán, may trừ vải) đi theo quyền của việc chính. Quyền **xem** của nhân viên cửa hàng chính phần lớn chỉ chặn ở màn hình app và ở lịch sử; nhân viên chi nhánh thì server lọc như trên.

**Phiên bản trang:** trang gửi kèm số phiên bản (`VER` trong `kamy-shim.js`); trang mở từ trước một bản không tương thích bị từ chối (409) ngay lần ghi đầu và phải tải lại.

**Vé thao tác:** sửa, hủy, xóa, khôi phục phải kèm vé lấy từ `POST /api/pin/ticket` (mật mã + lý do), thiếu thì 428 (`06` §6.3). Áp dụng cho mọi người, kể cả Admin, và cả khi xóa tài khoản. Bản chạy không đăng nhập (`KAMY_AUTH=none`) không chặn, trừ khi đặt `KAMY_GUARD=on` (dùng để kiểm thử).

Nhân viên cắt, Nhân viên giao: chỉ `GET /api/viec`, `/api/viec/events`, `POST /api/viec/act` và đăng xuất. Nhân viên cắt thêm trang `/viec/cat`, `GET` và `POST /api/viec/cut` (chỉ phiếu của mình, dữ liệu không giá, CR-011), `GET` và `POST /api/viec/tucat` (tự lập phiếu cắt, CR-049); Nhân viên giao thêm `GET /api/viec/kho`, `POST /api/viec/pick` (CR-027), `POST /api/viec/giao` (CR-012), `POST /api/viec/loc` (CR-048); cả hai xem được ảnh mã hàng. Mọi API khác trả 403.

**Đường ghi riêng ở server.** Việc nào ghi nhiều bản một lúc thì đi qua một API riêng, lưu đủ hết hoặc không lưu gì:

| API | Việc | Đặc tả |
| --- | --- | --- |
| `/api/set`, `/api/update`, `/api/delete` | Ghi một bản, qua mọi luật chặn ở trên | |
| `/api/openstock` | Tồn đầu kỳ | 04 §4.4 |
| `/api/transfer` | Chuyển hàng hai bên | 04 §4.1a |
| `/api/nhapcn` | Chi nhánh nhập hàng NCC | 04 §4.1c |
| `/api/nhapvai` | Nhập nhiều mã vải | 03 §3.6 |
| `/api/doichieu` | Đối chiếu thừa, thiếu | 03 §3.3 |
| `/api/vanchuyen` | Phí vận chuyển, trả nợ đơn vị vận chuyển | 05 §5.5 |
| `/api/giao`, `/api/viec/*` | Đơn giao, trang việc | 03 §3.8 |
| `/api/xoathu` | Xóa để thử, chỉ Admin | 06 §6.6 |
| `/api/accounts/*` | Tài khoản, quyền | 06 §6.2 |

**API cho bot (CR-078):** `GET /api/bot/hang` chỉ đọc nhóm `products`, dùng khóa `KAMY_BOT_TOKEN` thay cho phiên đăng nhập, không trả giá vốn, giá buôn, số lượng tồn (`06` §6.13).

**Mã trả lời khi bị từ chối:** 400 dữ liệu sai · 401 hết phiên · 403 thiếu quyền · 409 trùng, đang bị khóa, đã đổi ở máy khác hoặc trang bản cũ · 422 phiếu thiếu thông tin · 428 thiếu mật mã và lý do.

**Phần Bán vải (CR-037):** database MySQL riêng (`VAI_MYSQL_*`), bảng theo `vai/server/db/`; ảnh, sao lưu hằng ngày ở `KAMY_DATA_DIR/vai`. Không đổi bảng nào của Kamyhome. `accounts` thêm trường `vai` (vai trò bên Bán vải, trống là không được vào). Quyền chi tiết bên vải ở nhóm `staff` trong database Bán vải, server tự đồng bộ theo tài khoản Kamyhome. Bảng tài khoản, phiên của Kamy vải gốc không dùng. Từ CR-079 có thêm `emps`, `attend`, `settings/luong` (cùng dạng với Kamyhome); `expenses` thêm `paid`, `paidAt`, `paidBy`, `eid`, `salm`, `advs`, `trud`.
