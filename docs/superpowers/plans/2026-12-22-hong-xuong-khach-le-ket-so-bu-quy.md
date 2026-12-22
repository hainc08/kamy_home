# Hàng hỏng xưởng chờ thanh lý, khách lẻ trả đủ, kết sổ đếm tiền, tự bù quỹ — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Làm bốn việc khách đã chốt 22/12/2026: hàng hỏng ở hoàn thiện chờ thanh lý mới tính lãi lỗ (CR-024 câu 1), khách lẻ phải trả đủ (CR-033), kết sổ đếm tiền mặt (CR-034), tự bù tiền mặt và tài khoản (CR-036); kèm bảng báo giá AI (CR-035).

**Architecture:** Như mọi CR trước: không sửa `index.html`; đổi hành vi bằng nhóm `HTML_FIXES` mới trong `local/server.mjs` (nhóm sau thấy kết quả nhóm trước), file mới trong `local/`, luật quyền ở `local/rightcheck.mjs`, `local/guard.mjs`.

**Tech Stack:** Node ≥ 20, `node:test`, testcase giao diện `test/ui/run.mjs` (Chrome thật).

**Spec:** `change_requests/2026-12-21-kiem-thu-tong-the.md` (mục "Khách trả lời thêm 22/12/2026"), `change_requests/2026-12-22-khach-le-tra-du.md`, `change_requests/2026-12-22-ket-so-dem-tien.md`, `change_requests/2026-12-22-tu-bu-quy.md`, `change_requests/2026-12-22-bat-ai.md`.

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống nhau; `node ../fixcheck.mjs` mọi nhóm khớp.
- Không đổi công thức tiền ngoài phần khách chốt: câu 1 (thời điểm tính lỗ hàng hỏng hoàn thiện), CR-036 (chia tiền mặt, tài khoản; tổng không đổi).
- Đẳng thức soi ở `test/ui/t-tongthe.mjs`: Vốn thực tế − vốn ban đầu = lãi ròng (lệch 0) sau mọi bước.
- Chữ trên màn hình tiếng Việt, không dùng "mình".
- Làm trong worktree từ `dev`; xong gộp ff vào `dev`, hỏi trước khi đẩy.

## Review Focus

1. Hàng hỏng hoàn thiện có tiền xưởng đền lớn hơn giá trị hàng: giá vốn lớp hàng hỏng không âm (lấy 0), tổng lãi cả vòng như cách cũ.
2. Tồn quỹ có tồn quỹ đầu kỳ: tự bù phải tính cả số đầu kỳ, không cộng đầu kỳ hai lần.
3. Hai bên đều hết tiền: phần thiếu âm ở bên đã chọn, không bù vượt số đang có.
4. Sửa phiếu bán khách lẻ cũ (còn thiếu tiền từ trước): không bị chặn khi chỉ sửa ghi chú.
5. Kết sổ chọn khoảng nhiều ngày: không hiện ô đếm tiền (chỉ chốt từng ngày).

---

### Task 1: Hàng hỏng ở hoàn thiện chờ thanh lý mới tính (CR-024 câu 1)

**Files:** Modify `local/server.mjs` (nhóm mới `hong_xuong_cho_tl`, đặt sau `soat_cr024`); Test `test/ui/t-tongthe.mjs`.

**Interfaces:** Consumes `rcBuild().D`, `rcBuild().dmg`, `R.loss[id#i]` (giá trị cả dòng LOSS), `MPY` kind `pen` (`prod` = id phiếu). Produces: lớp D của hàng hỏng hoàn thiện có `c` = max(0, giá trị dòng − phần tiền đền chia theo giá trị) / số lượng.

- [ ] Step 1: Sửa TT-07: sau khi báo hỏng 1 cái ở hoàn thiện, `lai` không đổi, `dmg` (Vốn thực tế) tăng đúng giá vốn ròng, lệch 0; bán thanh lý 1 × 20.000: quỹ +20.000, lãi = 20.000 − giá vốn ròng. Thêm TT-09: báo hỏng có tiền đền lớn hơn giá trị → lớp D giá 0, lãi lúc báo hỏng +0 (tiền đền không vượt), lệch 0.
- [ ] Step 2: Chạy `node test/ui/run.mjs TT-07,TT-09 --guard` → FAIL (lãi giảm lúc báo hỏng).
- [ ] Step 3: Nhóm `hong_xuong_cho_tl`: (a) trong `rcBuild1`, chuỗi `if(MU[d.from]?.stage==='ht')DV.push({at:+d.at||0,k,q,c:0})` đổi `c` thành giá vốn ròng/1 cái (tiền đền của phiếu chia theo tỷ lệ giá trị các dòng LOSS); (b) `f14ProdLoss` bỏ qua phiếu có `MU[d.from]?.stage==='ht'` (công đoạn khác giữ nguyên: là hao hụt, không thanh lý được, BR-SX-11).
- [ ] Step 4: `node test/ui/run.mjs TT- --guard` → PASS cả TT-01..09 (lệch 0 mọi bước).
- [ ] Step 5: Commit.

### Task 2: Tự bù tiền mặt và tài khoản (CR-036)

**Files:** Modify `local/server.mjs` (nhóm `tu_bu_quy`), `local/kamy-patch.js` (báo sau khi lưu); Test `test/ui/w-quy.mjs` (QB-01..04).

**Interfaces:** Produces `tqData(t)` trả thêm `r.xf = {toCash, toBank}` (tổng đã tự trừ tới thời điểm t); `tqDetail` có dòng "Tự trừ từ tài khoản bù tiền mặt" / "Tự trừ từ tiền mặt bù tài khoản"; `ksData(f,t)` có khoản chi cùng tên, tiền vào bên kia tăng tương ứng.

- [ ] Step 1: QB-01: đầu kỳ tiền mặt 100tr, tài khoản 100tr, trả NCC 150tr tiền mặt → `tqData` cash 0, bank 50tr, all 50tr, `xf.toCash` 50tr. QB-02: sau đó thu 80tr tiền mặt → cash 80tr, bank 50tr. QB-03: hai bên hết (cash 10, bank 0, chi 30 tiền mặt) → cash −20, bank 0. QB-04: tổng `tqDetail` cash cộng tồn đầu kỳ = `tqData` cash; Kết sổ ngày đó có dòng "Tự trừ từ tài khoản bù tiền mặt" 50tr; sau khi lưu khoản chi vượt quỹ có thông báo "đã trừ … từ tài khoản".
- [ ] Step 2: Chạy → FAIL.
- [ ] Step 3: Nhóm `tu_bu_quy`: trong `tqData` gốc, `add` ghi sự kiện `{at, side, v}`; cuối hàm cộng tồn đầu kỳ (`foSum(t)`) làm số mở đầu rồi đi theo thời gian (cùng giờ: thu trước chi), khoản chi làm một bên âm thì lấy từ bên kia tối đa số đang có; lớp bọc ở index ~7630 thôi cộng `foSum` lần nữa (giữ `r.open`). `tqDetail`, `ksData` thêm dòng tự trừ (ksData lấy chênh `tqData(t).xf − tqData(f−1).xf`). `kamy-patch.js`: bọc `window.kpResnap`, sau lần ghi so `tqData(Date.now()).xf` với lần trước, tăng thì toast "Tiền mặt không đủ, đã trừ X đ từ tài khoản" (hoặc ngược lại).
- [ ] Step 4: QB-, TT-, BC-, KS-, CN- `--guard` → PASS.
- [ ] Step 5: Commit.

### Task 3: Kết sổ đếm tiền mặt (CR-034)

**Files:** Create `local/kamy-ketso.js`; Modify `local/server.mjs` (chèn script, nhóm `ket_so_dem`, thêm `ksclose` vào sao lưu `BK_COLS`, `hideOf`: ẩn khi thiếu `k_view`), `local/rightcheck.mjs` (`ksclose` → `["k_pay"]`), `test/rightcheck.test.mjs`; Test `test/ui/x-ketso.mjs` (KD-01..04).

**Interfaces:** Dữ liệu `ksclose/{YYYY-MM-DD}` = `{day, book, counted, diff, note, at, by, byName}`; `book` = `tqData(cuối ngày).cash` (sau Task 2). `window.kpKS.html(f, t)` trả khối HTML, chỉ khi khoảng là một ngày.

- [ ] Step 1: KD-01: hôm nay tiền mặt trên sổ 1.200.000, nhập đếm 1.150.000 → hiện "Thiếu 50.000"; Chốt sổ → có `ksclose/<hôm nay>` đúng số. KD-02: chọn khoảng 7 ngày → không có ô đếm. KD-03: sửa bản chốt cần mật mã và lý do (`--guard`). KD-04: danh sách các ngày đã chốt, thừa thiếu từng ngày. Test rightcheck: Bán hàng không `k_pay` ghi `ksclose` → bị chặn.
- [ ] Step 2: FAIL.
- [ ] Step 3: Làm. Chênh lệch chỉ ghi lại, không sửa Tồn quỹ.
- [ ] Step 4: KD-, KS- `--guard`, `npm test` → PASS.
- [ ] Step 5: Commit.

### Task 4: Khách lẻ phải trả đủ (CR-033)

**Files:** Modify `local/server.mjs` (nhóm `khach_le_tra_du`), `local/kamy-patch.js` (`kpCanKT` thêm dòng phiếu khách lẻ còn thiếu tiền); Test `test/ui/y-khachle.mjs` (KL-01..04).

**Interfaces:** Chặn ở `openConfirm` ngay sau `const errs=validate(C.type,R,C.edit,C.restock);const tot=sumR();if(!C.paidTouched)C.paid=0;`: phiếu `out` (không phải `reason:'other'`), không khách (`!C.partner&&!C.pname`), phiếu mới (`!C.edit`), tiền trả khác `tot` → toast "Khách lẻ phải trả đủ X đ. Điền đủ tiền khách trả, hoặc chọn khách có tên nếu bán nợ." và không lưu. Phiếu bán chi nhánh: chặn tương tự ở màn bán chi nhánh (tìm nơi lưu `bmoves` type `out` có `partner` rỗng).

- [ ] Step 1: KL-01 khách lẻ 2 × 200.000 không điền tiền → không lưu, báo đủ 400.000. KL-02 điền 300.000 → không lưu. KL-03 bấm trả đủ → lưu, không có nợ. KL-04 chọn khách có tên trả 0 → lưu, khách nợ 400.000. KL-05 sửa ghi chú phiếu khách lẻ cũ còn thiếu → lưu được.
- [ ] Step 2: FAIL. Step 3: làm. Step 4: KL-, PH-, BH-, CN- `--guard` PASS. Step 5: Commit.

### Task 5: Báo giá AI (CR-035)

- [ ] Đọc giá hiện hành bằng skill `claude-api` (không đoán theo trí nhớ). Ước theo mức dùng shop (đọc ảnh phiếu, lệnh ghim): 3 mức ít, vừa, nhiều. Ghi `docs/bao-cao/2026-12-22-bao-gia-ai.md` (không lên git), viết cho khách.

### Task 6: Tài liệu, kiểm thử tổng, gộp

- [ ] `docs/spec/05` (Tồn quỹ tự bù, Kết sổ đếm tiền), `03` (hàng hỏng hoàn thiện), `01` (khách lẻ trả đủ); AGENTS.md (nhóm mới, `kamy-ketso.js`, `ksclose`); file CR phần "Đã đổi", README trạng thái.
- [ ] `npm test`; toàn bộ UI `--guard --jobs=4`; `cmp`; fixcheck; `node test/ui/tai-lieu.mjs`.
- [ ] Soát toàn nhánh bằng người soát độc lập; sửa lỗi quan trọng; gộp ff vào `dev`; hỏi trước khi đẩy.
