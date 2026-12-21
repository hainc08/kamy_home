# Màn bán, nhập trên điện thoại và chặn phiếu thiếu (CR-017) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trên điện thoại thấy hết màu, size của một mã không phải vuốt ngang; phiếu thiếu giá hoặc thông tin không lưu được và có danh sách phiếu cũ còn thiếu.

**Architecture:** Bảng nhập số giữ nguyên các ô của app, chỉ xếp lại bằng CSS lưới, nên số liệu lưu ra không đổi. Luật "phiếu đủ thông tin" là hàm thuần ở `local/slipcheck.mjs` cho server; màn hình có bản tương đương trong `local/kamy-ban.js`, nối vào màn xác nhận qua `HTML_FIXES`.

**Tech Stack:** Node ≥ 20, JavaScript thuần, không thêm thư viện.

**Spec:** `change_requests/2026-12-21-ban-nhap-nhanh-chan-phieu-thieu.md`

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống. Mỗi chuỗi HTML_FIXES khớp đúng một lần.
- Không đổi công thức tồn, giá vốn, công nợ, quỹ, lãi. Không đổi cấu trúc bảng.
- Quyền và luật chặn ở server. Không đụng `local/data`, container MySQL, cổng 8091.
- Chữ giao diện tiếng Việt, không dùng từ "mình". Làm trên nhánh tách từ `dev`, không push.
- Test giao diện mới chạy ở 360, 390 và 1440. 14 ca lỗi cũ đã biết không tính.

## Quyết định

| Việc | Chốt |
| --- | --- |
| Phạm vi bảng mới | `#plines` và `#bsl`, bề ngang ≤ 640: bán, nhập, trả, đơn soạn, đơn giao, phiếu chi nhánh. Màn sản xuất làm ở CR-018 |
| Phiếu phải có giá > 0 | `moves` loại `out` (trừ `reason: other`), `in` (trừ `reason: init, prod`), `ret`, `rets`; `bmoves` loại `out`, `ret` |
| Phiếu phải đủ mã, màu, số lượng > 0 | Các loại trên. Mã không chia màu, không chia size thì được để trống phần đó |
| "Xuất khác" | Giá 0 được, `note` bắt buộc khác rỗng |
| Server xét lúc nào | Tạo phiếu, hoặc lần ghi có đổi `lines`, `type`, `reason`. Không xét: `bulk`, đổi tên mã/màu/size (`ren`), khôi phục từ nhật ký |
| Mã lỗi server | 422, câu tiếng Việt nêu dòng thiếu đầu tiên |
| Trang mở từ trước | App trừ kho **trước** khi ghi phiếu, nên tăng `VER`, `CLIENT_VER` lên 5 để trang cũ bị chặn ngay lần ghi đầu |
| Danh sách phiếu thiếu | Tính ở trình duyệt từ phiếu đã tải, bỏ phiếu đã hủy, xóa. Admin, Chủ shop thấy |

## Review Focus

- Bán hàng khi server từ chối: tồn kho phải giữ nguyên, không trừ mà mất phiếu.
- Phiếu cũ giá 0 được sửa ghi chú hoặc ngày: không bị chặn; sửa dòng hàng thì phải điền giá.
- Khôi phục phiếu giá 0 đã hủy: vẫn khôi phục được, rồi hiện trong danh sách còn thiếu.
- Mã có màu đang để ở SL tổng, màu khác đã chia size: khóa ô vẫn đúng ở bảng mới.
- Xoay ngang điện thoại hoặc đổi bề ngang khi đang điền dở: số đã điền còn nguyên.

---

### Task 1: Bảng màu, size xuống dòng

**Files:** Create `local/kamy-ban.js`; Modify `local/server.mjs` (phục vụ và chèn sau `kamy-phieu.js`); Test `test/ui/p-ban.mjs`, `test/ui/run.mjs`

**Interfaces:** Produces: mỗi `td` ô nhập có `data-sz` (tên size hoặc "SL tổng"); mỗi màu có `[data-kbtc]` ghi tổng của màu, mỗi thẻ mã có `[data-kbtm]`.

- [ ] Viết ca lỗi trước, chạy `node test/ui/run.mjs BAN-`, thấy trượt:
  - BAN-01: 390×844, 6 màu × 6 size, bán: `scrollWidth === 390`; 36 ô nằm trọn giữa thanh trên và thanh dưới; mọi ô rộng ≥ 40, cao ≥ 34.
  - BAN-02: 360, 10 size, nhập: 10 ô size mỗi màu cộng ô SL tổng, `right ≤ 360`, đúng thứ tự size.
  - BAN-03: điền cùng số ở 390 và 1440, `moves[].lines` giống nhau từng dòng.
  - BAN-04: nút ▶ của màu cộng 1 cho mỗi size; không đè lên ô nào.
  - BAN-05: Đen ở SL tổng 5, Trắng chia size: ô khóa đúng như ở máy tính; gõ 15 khi còn 12 thì viền đỏ, hiện "vượt 3".
  - BAN-06: phiếu bán của chi nhánh và phiếu chuyển hàng: không vuốt ngang.
  - BAN-07: điền 3 ô, đổi 390 → 844 ngang → 390: số còn nguyên.
  - BAN-08: 1440: bảng, nút −/+ như cũ.
- [ ] Dựng bảng bằng `display:grid; grid-template-columns: repeat(auto-fill, minmax(43px, 1fr))` trên `tr`, ô đầu chiếm cả dòng. Gắn `data-sz` theo tiêu đề cột bằng `MutationObserver`. Ảnh mã thu còn 48px và dòng "Tất cả" gộp gọn để BAN-01 vừa màn hình. Cỡ chữ ô nhập giữ 16px để iPhone không tự phóng to.
- [ ] Chạy lại `BAN-`, thêm `KHO- PH- CNH-` ở 390 và `--vp=pc`. Commit.

### Task 2: Luật phiếu đủ thông tin ở server

**Files:** Create `local/slipcheck.mjs`; Modify `local/server.mjs`, `local/kamy-shim.js`; Test `test/slipcheck.test.mjs`, `test/slipcheck-api.test.mjs`

**Interfaces:** Produces: `slipMiss(c, doc, products) → [{ i, code, color, size, miss: "code"|"color"|"size"|"qty"|"price"|"note" }]`; mảng rỗng là đủ.

- [ ] Test hàm: bán giá 0 → `price`; giá `null`, `"abc"`, âm → `price`; `in/init`, `in/prod`, `adj`, `out/other` có ghi chú → rỗng; `out/other` không ghi chú → `note`; `bmoves` `in, back, wsh, xin, xout, badj` giá 0 → rỗng; `bmoves` `out` giá 0 → `price`; phiếu không có dòng nào → `qty`; mã không màu, không size → rỗng.
- [ ] Test API: tạo phiếu bán giá 0 → 422, không có phiếu và không có dòng lịch sử; `update {note}` trên phiếu cũ giá 0 → 200; `update {lines}` còn giá 0 → 422; khôi phục phiếu giá 0 từ nhật ký → 200; `bulk` khôi phục sao lưu → 200; đổi tên màu có phiếu cũ giá 0 → 200; trang `v: 4` → 409.
- [ ] Viết hàm, gọi trong đường ghi sau khi kiểm quyền và trước khi ghi. `VER` và `CLIENT_VER` thành 5.
- [ ] `npm test` xanh. Dữ liệu mẫu trong test cũ có giá 0 thì điền giá, không nới luật. Commit.

### Task 3: Chặn và chỉ chỗ thiếu trên màn hình

**Files:** Modify `local/kamy-ban.js`, `local/server.mjs` (nhóm HTML_FIXES `phieu_thieu`); Test `test/ui/p-ban.mjs`

**Interfaces:** Consumes: luật của Task 2. Produces: `window.kpMiss(type, reason, note, lines)` trả cùng dạng với `slipMiss`; `window.kpErrs(C, R, errs)` thêm câu "Chưa có giá" vào `errs` của app.

- [ ] Viết ca lỗi trước:
  - BAN-10: mã chưa có giá, bán 2: nút "Tiếp" khóa, khung đỏ ghi "AO-01 Đen S: chưa có giá"; tồn, phiếu không đổi.
  - BAN-11: 3 dòng, 1 thiếu giá: bấm dòng báo thiếu thì con trỏ vào đúng ô.
  - BAN-12: ô "Giá cho cả mã AO-01" điền 150.000: chỉ các dòng chưa có giá được điền, dòng đã gõ giữ nguyên; lưu xong mỗi dòng đúng giá.
  - BAN-13: "Xuất khác" giá 0 không ghi chú: không lưu, báo "Ghi lý do xuất"; có ghi chú thì lưu.
  - BAN-14: nhập, khách trả, trả NCC giá 0: khóa như bán.
  - BAN-15: chi nhánh bán giá 0: không mở bảng xác nhận, báo mã thiếu, đưa tới ô giá.
  - BAN-16: sửa phiếu cũ giá 0: phải điền giá mới lưu.
  - BAN-17: bảng 12 loại phiếu của Task 2 cho `kpMiss` ra kết quả bằng `slipMiss`.
- [ ] `HTML_FIXES.phieu_thieu` nối ba chỗ: hai dòng `const errs=validate(C.type,R,…)`, `const errs=validate(C.type,lines,…)` bọc qua `kpErrs`; chọn lý do xuất thì vẽ lại màn. Phiếu chi nhánh chặn ở đầu `bsConfirm`.
- [ ] Chạy `BAN- PH- KHO- CNH- DG-` có `--guard`. Commit.

### Task 4: Danh sách phiếu còn thiếu

**Files:** Modify `local/kamy-ban.js`; Test `test/ui/p-ban.mjs`

**Interfaces:** Consumes: `window.kpMiss`, `KPAPP.MV`, `KPAPP.BM`, `KPAPP.openConfirm`, `KPAPP.brDraw`.

- [ ] Viết ca lỗi trước:
  - BAN-20: 2 phiếu cũ giá 0, 1 phiếu "xuất khác", 1 phiếu đủ, 1 phiếu chi nhánh đã xóa: danh sách đúng 2 dòng, có ngày phiếu, loại, khách hoặc NCC, người lập, chỗ thiếu.
  - BAN-21: mở sửa, nhập mật mã, lý do, điền giá, lưu: dòng biến mất, công nợ khách tăng đúng tiền phiếu.
  - BAN-22: trang chủ của Admin, Chủ shop hiện "2 phiếu còn thiếu giá"; hết thì ẩn. Nhân viên không thấy.
  - BAN-23: 390 không vuốt ngang; 300 phiếu thiếu thì tải từng trang 50.
- [ ] Mục "Phiếu còn thiếu thông tin" trong Cài đặt, cạnh "Phiếu đã hủy, xóa, sửa", lọc theo ngày. Commit.

### Task 5: Spec và kiểm toàn bộ

**Files:** Modify `docs/spec/01-kho-phieu.md`, `AGENTS.md`, `change_requests/*`, `docs/kiem-thu/testcase.md` (sinh bằng `node test/ui/tai-lieu.mjs`)

- [ ] Spec: thêm luật phiếu đủ thông tin sau BR-PH-12; sửa chỗ nói giá được để 0; mô tả bảng trên điện thoại. AGENTS: `kamy-ban.js`, `slipcheck.mjs`, `VER` 5, nhóm `phieu_thieu`.
- [ ] `npm test`; `node test/ui/run.mjs --guard`; `BAN-` thêm `--vp=pc`; `cmp index.html ref/kamyhome-index.txt`. Chỉ 14 ca lỗi cũ được trượt.
- [ ] Một người soát độc lập đọc toàn bộ thay đổi theo Review Focus; lỗi nặng sửa kèm test.
- [ ] Cập nhật trạng thái CR, gộp vào `dev` trên máy, hỏi trước khi push.
