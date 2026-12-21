# Tồn đầu kỳ đủ khu vực, chặn mã trùng và tên trùng, gợi ý mã (CR-006, CR-014 phần C) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Không tạo được mã hoặc tên trùng ở bất cứ đâu; nhập được tồn đầu kỳ cho hàng đang ở xưởng, tạo mã mới ngay tại màn đó; gõ vài ký tự ở trang chủ là thấy mã để bấm.

**Architecture:** Luật trùng là hàm thuần `local/dupcheck.mjs`, dùng chung cho server và màn hình (như `slipcheck.mjs`). Lưu tồn đầu kỳ chuyển sang một API ghi tất cả trong một giao dịch (`local/openstock.mjs`). Hàng đang sản xuất đầu kỳ là phiếu `mprod` loại mới `op:'ot'`, mỗi dòng mang giá trị `ov`; `rcBuild` cộng `ov` nên giá vốn đi theo hàng tới lúc bán.

**Tech Stack:** Node ≥ 20, JavaScript thuần, không thêm thư viện.

**Spec:** `change_requests/2026-12-19-trung-ma-ton-dau-ky-tim-nhanh.md`; `change_requests/2026-12-20-tach-tep-khach-chan-trung-ten.md` (phần C, và mục "Dữ liệu đang có" điều 1, 4, 5)

## Global Constraints

- `cmp index.html ref/kamyhome-index.txt` phải giống. Mỗi chuỗi HTML_FIXES khớp đúng một lần.
- Công thức chỉ đổi đúng phần khách đã duyệt ở CR-006: Vốn ban đầu thêm hàng đang sản xuất đầu kỳ; giá vốn của số hàng đó mang theo giá trị đầu kỳ. Không có dòng đầu kỳ loại này thì mọi số giữ nguyên.
- Không đổi cấu trúc bảng. Quyền và luật chặn ở server. Không đụng `local/data`, container MySQL, cổng 8091.
- Chữ giao diện tiếng Việt, không dùng từ "mình". Làm trên nhánh tách từ `dev`, không push.
- Test giao diện mới chạy ở 360, 390, 1440 và với `--guard`. 14 ca lỗi cũ đã biết không tính.

## Quyết định

| Việc | Chốt |
| --- | --- |
| So trùng mã | Bỏ khoảng trắng đầu cuối, không phân biệt hoa thường. Mã hàng so trong `products`; mã vải và NVL so chung trong `mats` |
| So trùng tên | `nameKey`: bỏ dấu, đ thành d, chữ thường, gộp khoảng trắng. Khách so trong `partners` kind `customer`. NCC so trong `partners` kind `supplier` cộng `msup`. Xưởng so trong cùng `stage` |
| Khi nào server xét | Tạo mới, đổi tên, khôi phục. Sửa phần khác của người đang trùng tên từ trước vẫn lưu được. `bulk` (khôi phục bản sao lưu, xóa hết) bỏ qua |
| Nhận ra "tạo mới" trên mã đã có | `set` không kèm `ren` lên bản đang có mà `createdAt` (`products`) hoặc `at` (`mats`) khác bản cũ |
| Mã lỗi server | 409, câu tiếng Việt: "Mã A01 đã có (Áo thun cổ tròn)", "Tên này đã có, thêm ký tự để phân biệt" |
| Người trùng thuộc nơi khác | Chỉ báo câu chung. Không hiện tên nơi, số điện thoại, công nợ |
| Phiếu mua vải gõ mã đang có | Giữ nguyên: mua thêm vải đó |
| Hàng đang sản xuất nhập theo gì | Theo màu. App chỉ theo dõi số đang giữ ở xưởng theo màu; size chia lúc hoàn thiện xuất kho như hiện nay |
| Vì sao `op:'ot'`, không dùng `op:'in'` | Báo cáo cắt, tiền công bình quân theo đợt, tự trừ NVL, "giao trong kỳ" đều lọc `op==='in'`. Loại riêng thì tự không bị tính; số đang giữ vẫn đúng vì `mHoldOf` chỉ loại trừ `done` |
| Giá trị một cái | `penPer(mã, công đoạn)`, đúng hàm Vốn thực tế đang dùng |
| "Đã có giá" | p, b: `pcost > 0`. m, f: `mats.price > 0`. sx: có định mức và mọi NVL trong đó có giá, hoặc có tiền vải thực cắt; `penPer > 0`. Chưa đủ thì tính 0 đ và gắn `np:1`, không chốt số nửa chừng |
| Có giá lần đầu | Áp một lần cho dòng còn `np`: đổi `val`, giá trong dòng, và giá trên phiếu gốc (`moves`, `bmoves`, `mprod`); bỏ `np`. Đổi giá về sau không ảnh hưởng |
| NVL, vải có giá lần đầu nhờ một phiếu mua | Lấy giá mua đó làm giá của số đầu kỳ **trước** khi app tính bình quân. Nếu không, 10 cuộn đầu kỳ 0 đ cộng 10 cuộn mua 30.000 ra bình quân 15.000, chốt vào vốn thì tự sinh lỗ ảo 150.000 |
| Dòng đầu kỳ đã lưu 0 đ trước bản này | Không tự đổi. Trong danh sách có nút "Cập nhật theo giá hiện nay: 500.000 đ" để chủ shop tự bấm |
| Quyền lưu đầu kỳ | Như hiện nay (`i_edit` hoặc Admin, Chủ shop), cộng `s_in` cho hàng, `m_edit` cho đang sản xuất, `p_add` để tạo mã hàng |
| Xóa phiếu `ot` ở màn Sản xuất | Chặn, chỉ sang màn Tồn đầu kỳ. Xóa ở đó cần mật mã và lý do |
| Trang mở từ trước | Tăng `VER`, `CLIENT_VER` lên 6: trang cũ xóa dòng `sx` sẽ bỏ dòng mà để lại hàng |

## Review Focus

- Mất mạng lúc bấm Lưu tồn đầu kỳ rồi bấm lại: chỉ cộng tồn một lần.
- Một người bán hàng đúng lúc người khác lưu tồn đầu kỳ của cùng mã: tồn cuối cộng trừ đủ cả hai.
- Hàng đầu kỳ ở xưởng đã chuyển tiếp hoặc bán hết rồi mới có giá: giá vốn, Vốn ban đầu, Vốn thực tế vẫn khớp nhau.
- Hai người đã trùng tên từ trước: sửa số điện thoại, thu tiền, bán hàng cho họ vẫn được.
- Đổi mã, đổi tên màu của mã đang có dòng đầu kỳ ở xưởng: số đang giữ và giá trị không đổi.

---

### Task 1: Luật trùng và chặn ở server

**Files:** Create `local/dupcheck.mjs`; Modify `local/server.mjs` (đường ghi `/api/set`, `/api/update`), `local/kamy-shim.js` (`VER` 6); Test `test/dupcheck.test.mjs`, `test/dup-api.test.mjs`

**Interfaces:** Produces: `codeKey(s)`, `nameKey(s)`; `codeTaken(db, c, code, exceptId) → {id, name} | null` (`c`: `products` | `mats`); `nameTaken(db, c, doc, exceptId) → {c, id} | null` (`c`: `partners` | `msup` | `munits`); `suggestNames(name, phone, place) → string[]` (tối đa 2). Không import gì, để server ghép được vào đầu file trình duyệt.

- [ ] Viết test, chạy thấy trượt:
  - `nameKey`: "Chị Hoa", "chị hoà", " CHI  HOA " bằng nhau; "Đức" bằng "duc".
  - Khách "Lan" và NCC "Lan" không trùng. NCC hàng "Minh Phát" và NCC vải "minh phát" trùng. Xưởng "Hoa" ở may và ở giặt không trùng.
  - API: tạo `a01` khi có `A01` → 409, bản cũ giữ nguyên cả `stock`. Hai yêu cầu cùng tạo A03 gửi một lúc: một 200, một 409. Hai người cùng tạo "Chị Hoa": một 200, một 409.
  - API: hai "Chị Hoa" có sẵn, sửa `phone` → 200; đổi tên người thứ hai thành "Chi Hoa" (vẫn cùng `nameKey`) → 200; đổi sang tên của người khác → 409.
  - API: khôi phục khách đã xóa khi tên đã có người dùng → 409 kèm câu báo. Admin gửi `bulk` → 200.
  - API: sửa mã, đổi mã sang mã đang có → 409; bán hàng (update `stock`) không bị ảnh hưởng.
- [ ] Viết `dupcheck.mjs`, nối vào server ngay trước bước xét vé. Chạy test, `npm test`. Commit.

### Task 2: Báo trùng ngay khi gõ, khóa nút

**Files:** Create `local/kamy-trung.js` (server ghép `dupcheck.mjs` vào đầu, chèn sau `kamy-ban.js`); Modify `local/server.mjs` (HTML_FIXES nhóm `chan_trung`); Test `test/ui/q-trung.mjs`

**Interfaces:** Consumes: Task 1 qua `window.kpDup`. Produces: `kpTrung.watch(input, {kind, except, stage, button, onUse})` vẽ dòng báo `.kpdup` ngay dưới ô và khóa `button`; `kpTrung.pickOne(list) → Promise<id|null>` cho tên có hai người cũ.

- [ ] Viết ca trước, thấy trượt:
  - TR-01: có A01, gõ "a01 " ở form tạo mã: báo "Mã A01 đã có (…). Đổi mã khác để lưu.", nút Lưu khóa, có "Xem mã A01". Đổi thành A02: lưu được, các ô khác còn nguyên.
  - TR-02: như trên với mã NVL. TR-03: phiếu mua vải gõ mã vải đang có vẫn lưu là mua thêm.
  - TR-04: tạo hàng loạt 3 dòng, một dòng trùng kho, một dòng trùng nhau: dòng đỏ, nút xác nhận khóa; sửa hoặc xóa dòng thì mở.
  - TR-05: thêm khách trùng tên ở từng chỗ: danh bạ, form bán, chi nhánh, thêm nhiều người, NCC vải và NPL (3 form): đều khóa, có gợi ý "Chị Hoa 0912" bấm là điền, có "Dùng người này" khi cùng nơi.
  - TR-06: tên trùng khách của chi nhánh khác: chỉ có câu chung, trang không chứa số điện thoại của người kia.
  - TR-07: nhập nợ đầu kỳ hàng loạt gặp tên có hai người: bắt chọn; chọn người thứ hai thì nợ vào đúng người thứ hai.
  - TR-08: danh bạ, Admin thấy nhóm "Tên đang trùng (2)"; nhân viên bán hàng không thấy.
- [ ] Nối các form: `saveProduct`, `bulkProducts`, `matForm`, `createPartner` và `newPartnerQuick`, `editPartner`, `bulkPartners`, NCC ở `isok`, `mmsup`, `fsok`, `fbsok`, `mUnitForm`, nợ đầu kỳ hàng loạt (`ndMake`, `ndBulkSave`). Ba form NCC bỏ nhánh âm thầm dùng NCC cũ (`ex`).
- [ ] Chạy `TR-`, `KH- KHO- NVL- VAI-` ở 390 và 1440. Commit.

### Task 3: API lưu tồn đầu kỳ một lần

**Files:** Create `local/openstock.mjs`; Modify `local/server.mjs` (`POST /api/openstock`; chặn ghi thẳng `mprod op 'ot'`; chặn ghi `settings/openstock` làm mất dòng `sx`), `local/guard.mjs`; Test `test/openstock.test.mjs`, `test/openstock-api.test.mjs`

**Interfaces:** Produces:
- `plan(db, body, who, now) → {ops, result} | {error, status}`; server ghi `ops` bằng `writeMany`, khóa tồn các mã liên quan bằng cùng cách `/api/transfer`.
- `body.a = 'save'`: `{key, at, products:[], mats:[], units:[], rows:[]}`; `rows` gồm `{k:'p', code, lines}`, `{k:'b', br, lines}`, `{k:'m', mat, qty}`, `{k:'f', mat, cols}`, `{k:'sx', unit, code, lines:[{color, qty}], per, np}`.
- `body.a = 'del'`: `{id}` kèm vé. `body.a = 'price'`: `{items:[{id, per?}]}` hoặc `{mat, price}`.
- Dòng `sx` lưu ở `settings/openstock`: `{id, k:'sx', unit, code, lines:[{code, color, qty, cost}], mp, at, val, np?, by, byName, ed}`. Phiếu: `mprod {op:'ot', stage, from:'', to ở từng dòng, ov ở từng dòng, wage:0, ot:<id dòng>, note:'Tồn đầu kỳ', at}`.

- [ ] Viết test, thấy trượt:
  - Lưu cùng lúc mã B05 mới (2 màu × 3 size), vải mới, NVL mới, xưởng mới và số lượng: có đủ, tồn đúng, `val` = Σ số × giá; một dòng sai (mã trùng, màu không có, số âm quá tồn) thì **không ghi gì**.
  - Cùng `key` gửi hai lần: tồn chỉ cộng một lần, lần hai trả 200.
  - Giá p, b, m, f do server tính từ dữ liệu; `per` client gửi chỉ dùng cho `sx`, phải là số nguyên ≥ 0.
  - Quyền: thiếu `i_edit` → 403; có `i_edit` thiếu `m_edit` gửi dòng `sx` → 403; thiếu `p_add` gửi mã mới → 403.
  - Xóa dòng `sx` đã chuyển tiếp 95 trên 100: 409 "Hàng đã chuyển đi 95 cái, không xóa được". Chưa chuyển: xóa cả phiếu lẫn dòng. Không vé → 428.
  - `price`: dòng `np` đổi `val` và phiếu gốc; gửi lần hai không đổi; dòng không `np` không đổi. `{mat, price}` đặt `mats.price` và các dòng `np` của mã đó.
  - Đổi mã có dòng `sx`: `rename.mjs` đổi cả phiếu và dòng.
- [ ] Viết module, nối server. Chạy test, `npm test`. Commit.

### Task 4: Giá trị đi theo hàng, Vốn ban đầu

**Files:** Modify `local/server.mjs` (HTML_FIXES nhóm `dau_ky_san_xuat`); Create `local/kamy-dauky.js` (phần tính giá, tự cập nhật); Test `test/ui/r-dauky.mjs`

**Interfaces:** Consumes: `/api/openstock` của Task 3. Produces: `kpOt.per(code, stage) → {v, ok}`; `kpOt.beforeBuy(buyP, D) → Promise`.

- [ ] Viết ca trước, thấy trượt (định mức 1,5 m vải giá 40.000, công cắt 5.000, may 20.000, hoàn thiện 3.000):
  - DK-01: 100 cái ở xưởng may: mỗi cái 65.000; Vốn ban đầu và Vốn thực tế cùng +6.500.000, chênh lệch không đổi; tồn vải, Tồn quỹ, nợ xưởng, lãi lỗ, báo cáo cắt không đổi.
  - DK-02: trả 95 sang hoàn thiện, xuất kho 95, bán 10: xưởng còn 5; giá vốn mỗi cái bán ra 88.000 (đã chạy thử trên app: không vá ra 23.000).
  - DK-03: B07 chưa có giá, 10 cái: Vốn ban đầu +0. Điền giá vốn 50.000: +500.000. Đổi thành 70.000: không đổi.
  - DK-04: mã chưa có định mức, 100 cái ở may, chuyển tiếp và bán 10 rồi mới có đủ định mức: chênh lệch vốn chỉ giảm đúng bằng giá vốn của 10 cái đã bán. Định mức mới có một phần NVL có giá: vẫn 0 đ.
  - DK-05: NVL 10 cuộn 0 đ, mua 10 cuộn giá 30.000: giá 30.000, tồn 600.000, Vốn ban đầu +300.000, chênh lệch không đổi.
  - DK-06: dữ liệu mẫu không có dòng `sx`: mọi số ở Báo cáo, Vốn ban đầu, Vốn thực tế giống hệt trước khi vá.
- [ ] Vá, mỗi chuỗi khớp một lần: `rcBuild` (`const c=(base+add)/q;` cộng `ov` khi `d.op==='ot'`); `voData` (thêm `sx` vào `r`, vòng làm tròn và `r.goods`); `voView` (dòng "Hàng đang sản xuất"); `otLive` (mã và xưởng còn); `matStock` (gọi `beforeBuy` khi có `buyP`); `mDocHTML` (tiêu đề "TỒN ĐẦU KỲ"), nhãn ở danh sách phiếu, sổ xưởng và file Excel; nút xóa trong `viewMDoc`.
- [ ] Tự cập nhật giá: sau khi dữ liệu đổi 2 giây, máy có quyền `i_edit` tìm dòng `np` đã đủ giá và gọi `price`. Chạy `DK-0`, `SX- BC- NVL- CAT-`. Commit.

### Task 5: Màn nhập tồn đầu kỳ

**Files:** Modify `local/kamy-dauky.js`, `local/server.mjs` (HTML_FIXES nhóm `dau_ky_man_hinh`: tab, `otCommit`, `otDel`, `otHist`, `otVal`, `otCnt`); Test `test/ui/r-dauky.mjs`

**Interfaces:** Consumes: Task 2 `kpTrung.watch`, Task 3 API, Task 4 `kpOt.per`.

- [ ] Viết ca trước, thấy trượt:
  - DK-10: tab "🏭 Đang sản xuất": chỉ hiện công đoạn đang bật, kể cả tự tạo; chọn xưởng, mã, điền theo màu; tổng "Sẽ nhập" đúng.
  - DK-11: "+ Tạo mã hàng mới" ngay trong màn, ô số lượng mở sẵn trên đầu, số đang điền ở tab khác còn nguyên; lưu một lần thì có B05 và đúng tồn. Làm lại với vải, NVL, nhà gia công.
  - DK-12: tạo B06 rồi đóng, không lưu: kho không có B06.
  - DK-13: gõ mã đã có: báo trùng, "Dùng mã đang có" mở đúng mã đó.
  - DK-14: chưa có giá: hiện "Chưa có giá, giá trị tồn đầu kỳ của mã này sẽ là 0 đ", vẫn lưu được. Dòng 0 đ cũ có nút "Cập nhật theo giá hiện nay".
  - DK-15: người không có `p_add` không thấy nút tạo mã hàng; không có `m_edit` không thấy tab Đang sản xuất.
  - DK-16: ngắt mạng lúc lưu, bấm lại: tồn cộng một lần. DK-17: 360 px không tràn ngang.
- [ ] Mã mới giữ trong bộ nhớ của màn, gửi cùng số lượng lúc lưu. `otCommit` gọi `/api/openstock` cho cả năm mục, vẫn giữ hộp xác nhận hiện nay. Chạy `DK-`, `KHO- NVL- VAI- CN-`. Commit.

### Task 6: Gợi ý mã ở trang chủ

**Files:** Create `local/kamy-goiy.js`; Modify `local/server.mjs` (phục vụ, chèn); Test `test/ui/s-goiy.mjs`

- [ ] Viết ca trước, thấy trượt:
  - GY-01: gõ "76": bảng ngay dưới ô, tối đa 8 mã có ảnh, mã, tên, số còn; mã bắt đầu bằng 76 trước, rồi chứa 76, rồi theo tên; có "Xem tất cả N mã". Bấm một mã mở đúng chi tiết.
  - GY-02: gõ "ao thun" khớp "Áo Thun". Không khớp: "Không có mã nào khớp".
  - GY-03: "bán A01 đỏ M 2" không hiện bảng. Xóa trắng, bấm ra ngoài, phím Esc: đóng.
  - GY-04: 360 px và bàn phím đang mở: bảng nằm trong màn, không che ô gõ. 2.000 mã: mỗi phím dưới 50 ms.
- [ ] Viết, chạy `GY-`, `KHO- AI-`. Commit.

### Task 7: Kiểm tổng, tài liệu

- [ ] `npm test`; toàn bộ test giao diện `--guard` chia ba phần chạy song song; `TR- DK- GY-` ở `--vp=pc`; `cmp index.html`.
- [ ] Kiểm lần lượt năm dòng Review Focus, mỗi dòng một ca: mất mạng (DK-16), bán cùng lúc (API Task 3), có giá muộn (DK-04), trùng tên cũ (API Task 1), đổi mã (API Task 3).
- [ ] Spec: `01` mục 1.1, `02` mục 2.1, `03` mục 3.2 và 3.3, `04` mục 4.4, `05` mục 5.4 và 5.5. `AGENTS.md`: ba file mới, `op:'ot'`, `/api/openstock`, `VER` 6. Sinh lại `testcase.md`. Trạng thái hai CR và `README.md` (CR-014 ghi "phần C đã code, A và B chưa").
- [ ] Một người soát độc lập toàn nhánh, sửa lỗi, gộp vào `dev` trên máy, báo kết quả, hỏi trước khi push.
