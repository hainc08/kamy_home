# 03 — Sản xuất, phiếu cắt, trở hàng, vải và NVL

## 3.1 Công đoạn

| Khóa | Tên | Đơn vị | Ghi chú |
| --- | --- | --- | --- |
| cat | Cắt hàng | tổ cắt | Luôn có, luôn đầu, chỉ giao đi |
| theu | In, thêu | đơn vị in, thêu | |
| may | Nhà may | nhà may | |
| giat | Hàng giặt | đơn vị giặt | Tiền công luôn theo màu |
| ht | Hoàn thiện | đơn vị hoàn thiện | Luôn có, luôn cuối, chỉ xuất về kho |
| x… | Công đoạn tự tạo | tự tạo cùng tên | Chèn trước ht |

Đích đặc biệt: `CUT` Phiếu cắt nháp · `LOSS` Hao hụt, hàng lỗi · `KHO` Kho chính phẩm · `EXTRA` Thừa hàng.

**Cài đặt công đoạn (`settings/stages`)** — quyền m_edit + m_view:

- BR-CD-01. Thêm: tên ≤ 30 ký tự + biểu tượng; "Gõ tên công đoạn, VD: Đính đá", "Đã có công đoạn tên này". Khóa `x` + base36; tự tạo một xưởng (`munits`, `auto:true`) cùng tên.
- BR-CD-02. `order`: Cắt đầu, Hoàn thiện cuối, công đoạn có sẵn giữ thứ tự tương đối.
- BR-CD-03. `off` (tắt): không tắt cat/ht ("Cắt hàng và Hoàn thiện luôn phải có"); không tắt khi còn giữ hàng ("…đang cầm N cái. Hãy làm phiếu trả hàng…").
- BR-CD-04. Xóa hẳn chỉ khi chưa có phiếu, tiền trả, nợ đầu kỳ; có thì chỉ ẩn.
- BR-CD-05. 🔀 Chuyển giao thêm `links ["a|b"]` (sắp chữ cái, hai chiều). Nơi được giao tới = công đoạn đang bật kế tiếp + các công đoạn có link (trừ cat).

**Công đoạn của từng mã (CR-020, `products.stages`)**: hàng ô "Công đoạn của mã này" ở khung giá gia công của form mã hàng (Cắt, Hoàn thiện luôn có). Luật ở `local/congdoan.mjs`, màn hình `local/kamy-congdoan.js`; chỉ đổi cái hiện trên màn hình.
- BR-CD-06. Mã đã khai: bước Chuyển đến của phiếu sản xuất chỉ hiện công đoạn đã tích; công đoạn kế tiếp bị bỏ thì lấy công đoạn đang bật sau nó. Phiếu nhiều mã hiện công đoạn của mọi mã; phiếu có mã chưa khai, hoặc chưa có mã nào, thì hiện đủ như cũ. Tắt công đoạn cho cả shop vẫn ưu tiên.
- BR-CD-07. Công đoạn đang cầm hàng của mã, có giá công lớn hơn 0, hoặc có nơi đã tích trên phiếu thì luôn hiện. Còn công đoạn bị ẩn thì cuối danh sách có nút "+ Công đoạn đã ẩn (N)", bấm vào hiện đủ.
- BR-CD-08. Lưu phiếu giao sang công đoạn mã chưa tích thì app thêm công đoạn đó vào `stages` của mã (không cần quyền sửa mã, không hỏi mật mã: trường tự cập nhật ở `rightcheck.mjs`, `guard.mjs`).
- BR-CD-09. Form mã chưa khai: tích sẵn công đoạn mã đã từng qua hoặc đã có giá công, chưa có gì thì tích đủ; không đổi ô nào thì lưu mã vẫn để là chưa khai. Bỏ tích thì ẩn ô giá của công đoạn đó (còn giá thì vẫn hiện).
- US-CD-06. Given mã A tích Cắt, May, Hoàn thiện, When giao từ Cắt, Then chỉ hiện nhà may; bấm "+ Công đoạn đã ẩn (1)" chọn In Thêu A và lưu, Then lần sau mã A hiện In, thêu.

## 3.2 Xưởng (`munits`)

Trường: stage, name (✔, ≤ 80, "Cần nhập tên", "Đã có {đơn vị} tên này"), phone, note, auto, nd… Không xóa xưởng đã có phiếu: "Đơn vị này đã có phiếu, giữ lại để xem lịch sử. Không xóa được."

## 3.3 Phiếu sản xuất (`mprod`)

| op | Nghĩa | from | to của dòng | Quyền |
| --- | --- | --- | --- | --- |
| in | Giao hàng cho xưởng ("Báo cắt hàng" / "Giao in, thêu" / "Giao hàng cho nhà may" / "Nhập hàng vào giặt" / "Nhập thêm vào hoàn thiện") | '' hoặc CUT | id xưởng (nhiều nơi) | m_edit |
| move | Xưởng trả / chuyển tiếp | id xưởng | id xưởng, LOSS, EXTRA | m_edit |
| done | Hoàn thiện xuất về kho (bảng màu × size) | id xưởng ht | KHO | m_edit + m_done |
| ot | Hàng đang ở xưởng lúc bắt đầu dùng app (CR-006 B, mục 4.4). Dòng mang `ov` = giá trị cả dòng; không tiền công, không trừ vải, không tính vào hàng giao trong kỳ | '' | id xưởng, `CUT` nếu ở khâu cắt (CR-092) | f_edit + m_edit, chỉ qua `/api/openstock` |
| dmg | Bán thanh lý / từ thiện hàng hỏng | — | — | s_out hoặc m_edit |

**Trường:** op, stage, from, lines[{code, color, size?, qty, to, rate?, rc?, wage?}], note, wage, extra[], wlog (≤ 30), xwage, moveId, br, cfab, fbal, csz; dmg thêm kind sell/gift, total, partner. Giá gia công/cái (`rate`) chỉ hiện khi có m_pay và công đoạn ≠ cat; "+ Thêm giá theo màu" (`rc:1`).

**Lỗi (nguyên văn):** "Chọn nơi trả hàng trước" · "Chưa điền số lượng nào" · "Chưa chọn nơi chuyển đến" · hỏi "Đúng, chỉ ghi hao hụt" · "{mã} {màu} size {z} không có trong mã hàng" · "Chưa lưu: phiếu không có số lượng nào (tất cả đang 0)…" · "Chỉ chuyển được sang 1 bên: …" · cảnh báo "Có N dòng thừa hoặc thiếu số lượng so với số đang cầm" (vẫn lưu) · hoàn thiện không trộn SL tổng với size.

**Công thức**

- BR-SX-01. Số xưởng đang giữ: với mỗi dòng, `H[from] −= qty`; nếu op ≠ done thì `H[to] += qty`; mỗi dòng `extra` thì `H[from] += qty`. KHO, LOSS không tính. Thừa hàng = phần giao đi + LOSS vượt số đang giữ, cộng bù vào xưởng giao.
- BR-SX-02. Tiền công phiếu trả = Σ (công/cái × SL hàng tốt), không tính LOSS; theo mã, hoặc mã + màu nếu giặt/có giá màu.
- BR-SX-03. Công/cái điền sẵn: (1) giá thỏa thuận lúc giao cho chính xưởng đó → (2) công lần trước của xưởng với mã → (3) `products.mrates`. Lần đầu có giá thì ghi vào `mrates`.
- BR-SX-04. Nợ tiền công: `mOwe(u) = Σ wage (phiếu from=u) + nợ đầu kỳ − Σ mpay.amount (kể cả đền)`. Dương: shop nợ xưởng.
- BR-SX-04b (CR-063). Khoản đền (`mpay kind:'pen'`, `prod` = phiếu trả) xóa cùng lúc với phiếu, bản sao nằm ở `logs.data.kpen`; khôi phục phiếu thì khoản đền về lại nguyên id, số tiền.
- BR-SX-05. Sửa tiền công (m_pay + m_edit, PIN): cập nhật `wage`, ghi `wlog`.
- BR-SX-05b (CR-064). Phiếu giao xưởng (op in, trừ báo cắt) phải có `rate`, phiếu xưởng trả (op move, done) phải có `wage` ở mọi dòng hàng tốt. Muốn 0 đồng thì tích "Không tính công" (`nw:1`). Không xét: `ot`, `dmg`, phiếu có `dc`, `br`. Người không có m_pay vẫn lưu được, phiếu ghi "Chờ điền giá" và vào "Phiếu còn thiếu thông tin".

**Hệ quả**

- BR-SX-06. `done` → cộng kho; tạo `moves {type:'in', reason:'prod', note:'Từ hoàn thiện: …'}`, giá vốn = `pcost` hoặc giá lô thực nếu mã có `costLock`. Mã chưa gắn NVL bắt buộc chọn NVL hoặc "Mã này không dùng NVL" (`matskip`).
- BR-SX-07. Báo cắt → tự trừ vải; hàng tới nhà may → trừ NVL giao may; hàng tới nơi hoàn thiện → trừ NVL giao hoàn thiện (3.6, CR-068). Trước CR-068 báo cắt trừ cả NVL.
- BR-SX-07b (CR-068). **Số lô giặt**: phiếu giao tới nơi giặt được server đánh `lg {nơi: số}` từ 1 đến 100 rồi quay về 1, chung cho mọi nhà giặt; số máy gửi lên bị bỏ. Sửa, khôi phục phiếu giữ nguyên số. Phiếu cũ không có số.
- BR-SX-08. Xóa phiếu (m_edit + Toàn quyền hoặc người tạo; done cần m_done; PIN): chặn nếu làm số đang giữ âm — "Không xóa được: hàng của phiếu này đã được chuyển tiếp (…). Hãy xóa phiếu sau trước."; phiếu done trừ lại kho, xóa moves đi kèm; luôn hoàn NVL, ghi log kind `prod`. Phiếu done không khôi phục được.

**Trả tiền công (`mpay`)** — m_pay + m_edit: số tiền (mặc định = đang nợ, "Nhập số tiền"), hình thức, ghi chú. Trường: unit, amount, method, kind, prod, lines, note.

**Đền hàng hỏng (kind `pen`)**

- BR-SX-09. Xưởng trả có dòng LOSS và người làm có m_pay → ô "Trừ đền … vào công nợ của …" tích sẵn.
- BR-SX-10. Đền/cái = giá thành mã − Σ tiền công từ công đoạn hiện tại về sau − chi phí khác (chưa có giá thành: tiền vải + công các công đoạn trước). Lưu `mpay {method:'pen', kind:'pen', prod, lines[{code, qty, per, cols}]}`. Không tính vào tồn quỹ. Mỗi 60 giây app tự xóa khoản đền có phiếu gốc đã bị xóa.

**Thừa hàng:** sau khi lưu mở "Phiếu bổ sung số hàng thừa": trả thêm tiền công (cộng `wage`, `xwage`); NVL "Trừ thêm khỏi kho NVL" / "Hoàn lại vào kho NVL" (i_edit).

**Hàng hỏng, thanh lý, từ thiện**

- BR-SX-11. Hàng hỏng chờ xử lý = Σ LOSS từ xưởng ht + Σ chi nhánh trả về `dest:'dmg'` − Σ phiếu dmg. LOSS ở công đoạn khác chỉ là hao hụt. LOSS ở ht không tính hao hụt lúc báo hỏng (khách trả lời 22/12/2026, CR-024): vào kho hàng hỏng với giá vốn lô trừ tiền đền, lỗ lãi tính lúc thanh lý; LOSS công đoạn khác giữ cách cũ (giá trị trừ tiền đền tính hao hụt ngay).
- BR-SX-12. Màn thanh lý: "Người mua / nơi nhận (không bắt buộc)", Ghi chú, nút "Bán hàng hỏng" / "Từ thiện 0 đồng". Lỗi "{mã màu}: số lượng nhiều hơn số hàng hỏng còn", "Điền số lượng cần bán/từ thiện". `total` vào doanh thu và Tồn quỹ (tiền mặt); giá vốn hàng hỏng lấy ra trừ vào lãi lúc thanh lý (Q3, CR-024; `05` §5.5).
- "Bán thanh lý hàng trong kho chính phẩm": mở phiếu bán ghi chú "Bán thanh lý", cho giá dưới giá vốn.

**Theo dõi xưởng (chỉ xem):** mỗi xưởng số đang giữ, số mã, bảng màu × SL, PDF; sổ chi tiết từng xưởng (lần nhận, lần trả, thừa/thiếu/hỏng, đền); công nợ theo sổ = công + nợ đầu kỳ − đã trả (không gồm đền) − đền = `mOwe`.

**User story**

- US-SX-01. Given xưởng may M đang giữ 0, When giao 100 cái mã A cho M giá 15.000/cái, Then M đang giữ 100, chưa phát sinh tiền công.
- US-SX-02. Given M giữ 100, When M trả 95 sang giặt và 5 LOSS, có tích trừ đền, Then tiền công M = 95 × 15.000, M giữ 0, giặt giữ 95, có `mpay pen` = 5 × đền/cái.
- US-SX-03. Given hoàn thiện giữ 95, When xuất về kho 95 theo màu × size, Then tồn kho tăng 95, có `moves in/prod`.
- US-SX-04. Given 95 cái đã chuyển từ M sang giặt, When xóa phiếu giao cho M, Then chặn với thông báo "Không xóa được: hàng của phiếu này đã được chuyển tiếp…".

### Đối chiếu thừa, thiếu lúc nhập kho (CR-018)

- Lưu phiếu hoàn thiện nhập kho có dòng thiếu, hỏng hoặc thừa thì phiếu mang `dcw: 1` và bảng đối chiếu tự mở. Kho đã nhập xong, không chờ bảng này. Bấm "Để sau", hoặc người lưu không có quyền trả công, thì khoản đó là "Chưa xác định"; trang chủ và trang Bàn giao nhắc số khoản đang chờ. Phiếu lưu trước CR-018 không có `dcw`, không bị hỏi.
- Mỗi mã, mỗi màu một thẻ: đã cắt, đã nhập kho, từng nơi đã nhận, trả, báo hỏng, báo thừa, đang giữ. Một số lệch chia được cho nhiều nơi, kể cả "Shop chịu"; tổng phải bằng số lệch mới lưu được.
- **Thiếu**: một cái đền bằng giá trị trước công đoạn đó (`penPer`) cộng công nơi đó đã nhận cho một cái. Thợ cắt chỉ đền vải và NVL. Tiền sửa được, có ghi lý do. Mã chưa có giá thành thì để trống tiền, điền sau. Chọn **Hỏng** thì hàng vào kho chờ thanh lý, **Mất** thì không vào và giá vốn tính vào lỗ, trừ phần đã đền.
- **Thừa**: bù cho nơi phía trước. Nơi còn giữ hàng thì số đang giữ giảm (phiếu chuyển có `dc`); nơi đã bị trừ đền thì hoàn lại theo đúng giá đã trừ, tối đa bằng số đã trừ. Tiền công của số thừa tự điền, bỏ trống được. Không nơi nào nhận thì ghi thừa ở hoàn thiện như cũ.
- **Sửa** (CR-082): trả hàng lỗi về nhà gia công từng giữ mã, trước hoàn thiện. Số thiếu trên phiếu nhập kho giảm đúng số đó, nhà gia công cầm thêm, công nợ không đổi. Hàng sửa chỉ ra bằng ba đường, làm từng phần được:
  - Sửa xong: vào thẳng kho chính phẩm theo size. Công hoàn thiện theo giá trên phiếu nhập kho của lô đó, rồi lần gần nhất của nơi hoàn thiện; không có thì hỏi. Nhà gia công không thêm công.
  - Hỏng trừ tiền: hao hụt, trừ số tiền đã điền vào công nợ.
  - Hỏng không trừ tiền: hao hụt, công nợ giữ nguyên, shop chịu lỗ.
- Hàng sửa đã nhập kho hoặc đã báo hỏng thì không xóa, không đổi được phiếu nhập kho gốc. Phiếu trả hàng thường không lấy được hàng sửa.
- Hoàn thiện không còn ô "Trừ đền" trên phiếu; các công đoạn giữa giữ ô này. Khoản đã trừ ở công đoạn giữa không bị hỏi lại.
- Mục "Thừa, thiếu, đền" ở công nợ gia công lọc theo nơi, trạng thái, ngày, mã; sổ từng nơi có cùng danh sách. Mỗi tài khoản Nhân viên cắt gắn với một dòng tổ cắt (`munits.uid`), app tự tạo khi cần.
- Đổi kết quả đã lưu cần mật mã và lý do. Xóa phiếu nhập kho thì khoản đền, hoàn, bù của phiếu đó cũng bỏ. Không sửa, xóa thẳng các khoản này (409).
- App theo dõi hàng theo mã và màu: hai đợt cắt cùng mã, cùng màu chạy song song thì bảng hiện số gộp.

### Sửa ngay trên bảng công nợ khách, nhà cung cấp, vận chuyển (CR-082)

- Sửa số lượng, đơn giá, số đã trả của từng phiếu ngay trên bảng; cần mật mã. Kết quả phải bằng đúng việc mở phiếu đó ra sửa: tồn, giá vốn, công nợ, Tồn quỹ theo số mới, ngày phiếu giữ nguyên.
- Bảng nhà gia công thì ngược lại: chỉ đổi phiếu và công nợ, tồn giữ nguyên (mục dưới).
- Vải mua bằng đồng chỉ sửa đơn giá trên bảng. Phiếu bằng tệ, phiếu trả bằng nhiều cách thì mở phiếu.
- Phí vận chuyển: phí tăng thì phần tăng là nợ; phí giảm thì bớt phần chưa trả trước, rồi phần trả lúc ghi phiếu; không thấp hơn phần đã trả ở lần trả riêng.
- Người sửa phải có đúng quyền sửa loại phiếu đó: `o_edit` cho phiếu kho, `i_edit` cho NVL và phí vận chuyển, `k_pay` cho lần trả.

### Sửa ngay trên bảng công nợ nhà gia công (CR-082)

- Giao diện mới, mục Tổng thể công nợ. Cần quyền trả công và sửa sản xuất, luôn hỏi mật mã. Nhân viên chỉ sửa phiếu mình lập; phiếu nhập kho cần thêm quyền hoàn thiện.
- Sửa được số lượng, đơn giá của hàng tốt đã trả, và số tiền từng lần trả công. Số lượng từ 1, muốn bỏ thì xóa phiếu.
- Tiền công và công nợ tính lại ngay. Tồn kho, NVL, phiếu ở khâu sau giữ nguyên.
- Phiếu nhập kho đã sửa số: xóa phiếu trừ đúng số đã vào kho lúc đầu (`kq`), không phải số sau khi sửa.

## 3.4 Phiếu cắt (`cutords`) và kho cắt nháp

| Trạng thái | Nhãn | Từ → đến | Ai |
| --- | --- | --- | --- |
| open | Chờ cắt | (mới) → open | m_edit; Nhân viên cắt tự lập khi được phép (CR-049, `self: 1`) |
| done | Đã cắt | open → done khi Báo đã cắt | m_edit, hoặc Nhân viên cắt được giao phiếu (CR-011) |
| deleted | Đã xóa | bất kỳ → deleted (xóa mềm, giữ `prev`); khôi phục về `prev` | m_edit + PIN |

- BR-CO-01. Tạo: lines[{code, color, qty}] (qty 0 được — nháp), note "Ghi chú cho người cắt", fabs/fper/fcol (vải và tiêu hao/1 sp; app nhớ thành định mức mã), hist. "Chưa chọn màu cần cắt…". Gửi tin Bàn giao "✂️ Phiếu cắt hàng mới…". Không trừ NVL.
- BR-CO-02. Báo đã cắt → `mprod` stage cat op in, `to:'CUT'`; cutords {status:'done', doneAt, doneBy, cut[], mdoc}; trừ vải/NVL theo cây (`froll`, `fcol`); lưu số dư vải `fbal`; hỏi xử lý vải thừa: cộng vào tồn / đổi, bán / ghi hao hụt.
- BR-CO-05 (CR-011). Hộp lưu phiếu cắt **mới** có ô **Người cắt** trên ô ghi chú, bắt buộc chọn: một tài khoản Nhân viên cắt (kèm số phiếu đang chờ) hoặc "Tôi tự cắt". Phiếu và việc giao ghi cùng một lần ở server; người không hợp lệ thì phiếu cũng không lưu. Lưu xong về màn Bàn giao. Bản không đăng nhập không có ô này.
- BR-CO-06 (CR-049). Chi tiết mã có mục "✂️ Phiếu chờ cắt" cạnh phần sản xuất: danh sách phiếu chờ cắt của mã (số, người cắt), bấm vào mở phiếu để giao người cắt, và nút "＋ Lập phiếu cắt mã này" (cần `m_edit`).
- BR-CO-07 (CR-065). Màn Báo cắt liệt kê phiếu Chờ cắt (cũ trước); bấm phiếu, hoặc gõ trúng mã khi chưa điền gì, thì điền đủ mã, màu, `csz` theo size, vải, cây. Phiếu cắt và thẻ việc của người cắt ghi số từng size. Bản nháp giữ `csz`, vải và phiếu đang cắt.
- BR-CO-03. Kho CUT = Σ dòng to=CUT − Σ dòng from=CUT. "Giao hết": chọn một nơi nhận, điền toàn bộ số còn. Xóa một lần giao → hàng về lại nháp.
- BR-CO-04. Hàng ở kho cắt nháp và số trên phiếu Chờ cắt hiện ở thẻ mã, chi tiết mã (CR-007, `docs/spec/01` BR-SP-13 đến 15).

## 3.5 Trở hàng (`ships`)

| Trạng thái | Nhãn |
| --- | --- |
| open | Chờ chia cho khách |
| part | Đã chia một phần |
| done | Đã chia hết |
| deleted | (xóa mềm) |

- BR-SH-01. Quyền: s_pick hoặc s_out. Trường: lines[{code, color, size, qty, unit?}], note, partner hoặc br, fee (chỉ khi gửi chi nhánh), dist {chỉ số dòng: số đã chia}, picks[], hist. Không trừ kho; kho thiếu chỉ cảnh báo "Vẫn lưu được". Tạo xong gửi tin Bàn giao.
- BR-SH-02. Chia hàng: mỗi khách / chi nhánh tạo một `picks {status:'open', ship, reason:'store'}`; trạng thái part/done theo số còn. Lỗi: "Có dòng chia nhiều hơn số còn lại: …", "Chưa chia cho khách nào", "Phiếu này đã chia hết".
- BR-SH-04 (CR-012). Hộp lưu phiếu có nơi nhận và hộp chia hàng có ô "Người giao hàng" (Admin, Chủ shop, Thủ kho, người có `s_pick`; một người thì chọn sẵn, bắt buộc chọn). Phiếu có nơi nhận: server tạo luôn phiếu sắp hàng cho phần chưa chia và đơn giao trong cùng một lần ghi. Chưa có tài khoản giao hàng nào thì làm như cũ.
- BR-SH-05 (CR-123). Bật công tắc Trở hàng ở Cài đặt thì phiếu, phần chia cho chi nhánh đi thẳng tới chi nhánh (`04` BR-CH-13).
- BR-SH-03. Chỉ sửa khi còn `open` và chưa có phiếu sắp hàng.

## 3.6 Vải và NVL (xem i_view hoặc f_edit, ghi f_edit)

**Mã NVL (`mats`)**

| Trường | Nhãn | Kiểm tra |
| --- | --- | --- |
| code | Mã NVL | ✔; gợi ý NVL01…; không có `/ # ?` — "Nhập mã NVL", "Mã không được có / # ?", "Mã X đã có" |
| name | Tên | ✔ "Nhập tên nguyên vật liệu" |
| buyUnit, unit, per | Đơn vị mua, đơn vị dùng, "1 {mua} = {per} {dùng}" | ✔ "Nhập số quy đổi: 1 X bằng bao nhiêu Y" |
| price | Đơn giá / 1 đv mua (lưu theo đv dùng = giá ÷ per) | |
| stock | Tồn hiện có (chỉ khi tạo; không tính là khoản mua) | |
| minStock | Báo sắp hết khi còn ≤ | |
| norm, normAuto | Định mức chung (Tự tính / Thủ công) | |
| fab | Là vải (đơn vị m) | |
| colors, imgs, note, lastPrice, pricePrev | | |

- BR-NVL-01. Đổi `per`: quy đổi lại tồn, định mức các mã dùng NVL đó, và phiếu cũ với hệ số per_mới / per_cũ.
- BR-NVL-02. **Mua** (`matmv type:'buy'`): dòng NVL, SL (đv mua), giá (đv mua) → lưu qty = SL × per, price = giá ÷ per. Phải chọn NCC (CR-021): chưa chọn thì báo "Chưa chọn nhà cung cấp. Mua lẻ thì tạo một nhà cung cấp, ví dụ "Mua lẻ chợ".", server trả 422; ô "Hoặc ghi nơi mua lẻ" chỉ còn hiện khi sửa phiếu cũ chưa có NCC; "Đã trả ngay (mặc định chưa thanh toán)", nút Chưa trả / Trả đủ. Lỗi "Chưa có dòng nào đủ NVL và số lượng"; hỏi "Thiếu đơn giá".
- BR-NVL-03. Giá bình quân: `price = (tồn0 × giá0 + tiền mua) / (tồn0 + SL mua)`; tồn0 ≤ 0 → tiền mua / SL. Lưu `lastPrice`, `pricePrev`.
- BR-NVL-04. **Xuất dùng** (`type:'use'`): "Tính theo định mức" (mã × số sp); chặn vượt tồn "Không đủ tồn: {code} còn x, cần y"; mục đích Dùng sản xuất / Trả lại NCC (giảm nợ NCC) / Bán lại (tính lãi lỗ, tiền thu vào Tồn quỹ, Kết sổ theo cách thu trên phiếu, CR-069). Phiếu mua vải, NVL có số đã trả lớn hơn tiền hàng thì báo và không lưu, trừ phiếu bằng tệ (CR-069).
- BR-NVL-05. **Tự trừ theo định mức** theo khâu (BR-NVL-05c): cần = Σ SL tốt × (định mức mã `bom.mats` + NVL dùng chung) + định mức theo màu `cmats`. Ghi `matmv {type:'use', auto:true, prod, bycode}`. Phiếu trừ ở khâu may, hoàn thiện có `nvp` (`may`, `ht`). Tồn được âm, báo "Lưu ý: nguyên vật liệu bị âm tồn". Ô đỏ "⚠ Thiếu nguyên vật liệu, cần mua thêm" khi cần − tồn > max(0,01; 2% số cần).
- BR-NVL-05b. **NVL theo màu trong giá thành** (CR-053): giá thành cộng trung bình tiền `cmats` của các màu, cả khi mã đã có phiếu cắt thật (lúc đó vải lấy theo thực tế). Lưu màn Giá thành giữ nguyên `cmats`. Người cắt tự báo cũng trừ kho phần `cmats`. Đổi quy đổi đơn vị của NVL thì `cmats` tính lại cùng `mats`.
- BR-NVL-05c (CR-068). **NVL theo khâu**: mã NVL có hai ô `nvMay`, `nvHt`, tạo mới phải tích ít nhất một. Vải trừ lúc báo cắt. NVL chỉ tích hoàn thiện trừ khi hàng tới nơi hoàn thiện; NVL còn lại (giao may, cả hai, chưa tích) trừ khi hàng tới nhà may; hàng nhảy qua khâu may thì trừ ở nơi nhận đầu tiên sau đó. Dòng định mức có `nk:"ht"` thì trừ ở hoàn thiện dù mã tích cả hai. Bảng lúc giao liệt kê mọi NVL của khâu, NVL trong định mức tích sẵn; nhớ định mức chỉ đổi các dòng của khâu đang giao.
- BR-NVL-05d (CR-068). **Hàng đã trừ NVL từ trước**: phiếu theo luật mới có trường `nv` (số cái mỗi mã, màu đã trừ sẵn được mang theo). Hàng từ phiếu không có `nv` (cắt trước CR-068, tồn đầu kỳ ở xưởng) coi là đã trừ đủ, dùng trước, không trừ lần nữa. Giá trị hàng dở dang và tiền đền bỏ phần NVL chưa giao; giá trị tồn đầu kỳ ở xưởng vẫn tính đủ NVL.

- BR-NVL-06 (CR-030). Ô "Tồn đầu kỳ" ở form tạo mã NVL lưu qua `/api/openstock`: tính vào Vốn ban đầu, hiện ở màn Nhập tồn đầu kỳ. Trước CR-030 ô này ghi thẳng vào tồn, làm chênh lệch vốn tăng giả.
- BR-SX-13 (CR-030). Form thêm xưởng, nơi gia công có phần "Hàng đang ở đây lúc bắt đầu dùng app": chọn mã, điền số theo màu; giá trị mỗi cái tính như màn Nhập tồn đầu kỳ. Cần `f_edit` và `m_edit`.
- BR-SX-14. Phiếu giao từ xưởng (không phải kho cắt nháp) sang nơi hoàn thiện chia được một màu ra nhiều màu đã có trong mã (CR-090). Dòng phiếu mang `color` là màu hoàn thiện nhận, `c0` là màu gốc. Nơi giao trừ theo `c0`; tiền công, giá vốn, NVL đã trừ đi theo `c0`; nơi nhận cộng theo `color`. Server từ chối (422) khi không phải giao sang hoàn thiện hoặc màu chưa có trong mã. US-SX-14: Given Giặt A cầm 300 Đậm giá trị 100.000/cái, When giao hoàn thiện 100 Đậm, 120 Vừa, 80 Nhạt, giá giặt 2.000, Then Giặt A còn 0, nợ công 600.000, giá vốn Vừa nhập kho 102.000.
- BR-SX-15 (CR-091). Cài đặt, mục "Tiêu hao vải/NVL" (`settings/app.cutNeg`, mặc định tắt, Admin và Chủ shop đổi). Tắt: thiếu vải thì không xác nhận được phiếu cắt; server từ chối (422) phiếu cắt mới có phần âm. Bật: hỏi rồi cho lưu; `matmv.fam[vải][màu]` là số mét âm, đã nằm trong số trừ của dòng phiếu, `fbal[vải].am` là tổng số mét âm và đã nằm trong `t`. Phần âm tính theo giá vải hiện tại. Màu đã hết cây thì không bắt chọn cây. NVL thiếu chỉ nhắc. US-SX-15: Given màu Trắng còn 1 cây 70 m và đang bật, When cắt 100 cái × 1,2 m, Then tồn màu Trắng −50 m, tiền vải tính đủ 120 m.
- BR-SX-16 (CR-091). Nút "Tạo từ Excel" ở màn Kho, Vải, NVL tạo mã mới kèm tồn đầu kỳ từ file mẫu (`POST /api/openstock`, gói chỉ có mã, không có dòng số lượng cũng nhận). Hàng: Mã, Tên, Màu, Size, Số lượng, Giá vốn, Giá bán; vải: Mã, Tên, Màu, Số mét, Số cây, Giá một mét; NVL: Mã, Tên, Đơn vị, Số lượng, Giá, Giao may, Giao hoàn thiện. Mã đã có báo trùng; một dòng sai thì cả mã đó không nhập. Tab Vải, NVL của màn Nhập tồn đầu kỳ nhập số từ file cho mã đã có.
- BR-SX-17 (CR-092). Hàng đã cắt chưa giao luôn nằm ở kho cắt nháp `CUT`, kể cả tồn đầu kỳ: `POST /api/openstock` đổi nơi giữ thuộc công đoạn cắt thành `CUT`. Màn Hàng cắt giao đi và bảng đối chiếu tính hàng này là đã cắt. Dữ liệu cũ nằm ở tổ cắt được chuyển về `CUT` lúc server khởi động (`catFix`), kèm bỏ phần "thừa hàng" phiếu giao đã ghi nhầm; số cũ giữ ở `u0`, `extra0`. Trang chủ, dòng Cắt hàng: số cái cắt xong chờ giao đứng trước, số đỏ = phiếu chờ cắt + lô cắt xong chờ giao. US-SX-17: Given tồn đầu kỳ 30 cái ở khâu cắt, When giao 30 cho Xưởng May, Then kho cắt 0, Xưởng May 30, phiếu không ghi thừa.
- BR-SX-18 (CR-099). Hoàn thiện nhập kho (và nhập kho hàng sửa): từng màu ghi theo size hoặc ghi SL tổng. Màu đã chia size trong kho chỉ ghi theo size; màu đang ở SL tổng chỉ ghi SL tổng; màu chưa có hàng chọn một trong hai. Dòng ghi tổng có size rỗng, cộng vào ô SL tổng của kho; giá vốn không đổi. Nút "Nhập tổng cả lô, không chia size" điền số đang cầm trừ hao hụt, cộng thừa.
- BR-SX-19 (CR-101). Phiếu báo cắt đã lưu có nút "Sửa phiếu" cho Admin, Chủ shop, và người lập phiếu có quyền `m_edit` ở cửa hàng chính. Bấm vào mở lại màn báo cắt với số cái, size, vải, cây, định mức của phiếu; vải của phiếu tính như đã trả lại kho. Lưu cần mật mã và lý do. Lưu xong mọi số (vải, hao hụt, NVL, giá thành, hàng cắt nháp) bằng đúng số khi báo cắt đúng ngay từ đầu; phiếu giữ mã, ngày, người lập, có ghi người sửa. Hàng đã giao đi thì số cắt của màu đó không được ít hơn số đã giao. Phiếu trước CR-068 (trừ NVL lúc cắt) tính lại NVL theo số cái mới, không thêm được mã khác. Phiếu vốn không ghi vải sửa được số cái mà không phải chọn vải.

**Vải**

- BR-VAI-01. Nhập vải theo cây (m hoặc yard; "Quy đổi: 1 y = 0,9144 m chính phẩm"), từng màu × độ dài từng cây. Tiền = Σ SL × giá tệ × tỷ giá + cước (kg × giá/kg, sửa tay được); giá/m = tổng ÷ số m. Phải chọn NCC (CR-021), như BR-NVL-02; phiếu cũ không có NCC vẫn tính là đã trả đủ.
- BR-TG-01 (CR-022). Phiếu nhập vải, mua NVL, nhập hàng hóa chọn tính giá bằng đồng hoặc tệ; tệ thì có giá tệ từng dòng, tỷ giá (điền sẵn lần gần nhất), cước cả phiếu bằng đồng hoặc tệ, chia theo tiền hàng. Phiếu giữ giá gốc (`fx`: rate, ship, sc, cp) và hiện hai dòng Giá gốc, Thực tế.
- BR-TG-02. Trả NCC chọn đồng hoặc tệ. Trả tệ: nhập số tệ, tỷ giá hôm trả; Tồn quỹ trừ số tệ × tỷ giá. Trừ phiếu cũ nhất trước. Trả đồng thì trừ nợ đồng (cước, phiếu đồng, nợ đầu kỳ) trước, còn lại trừ phần tệ theo tỷ giá trên phiếu. Trả trước bằng tệ giữ tỷ giá lúc trả cho phiếu sau. Trả đủ số tệ là hết nợ phần tệ.
- BR-TG-03. Giá thực tế của lô = (phần đã trả × tỷ giá đã trả + phần chưa trả × tỷ giá trên phiếu + cước) ÷ số lượng. Mỗi lần trả, sửa, xóa phiếu hoặc lần trả, server tính lại cả lô: phiếu nhập, phiếu đã dùng, giá bình quân, giá vốn mã, tồn đầu kỳ lấy giá từ phiếu đó. Lãi đổi ở ngày bán, không có dòng chênh lệch tỷ giá. Phiếu đồng không đổi số nào.
- BR-TG-04. Không sửa được số tiền của lần trả bằng tệ: xóa rồi ghi lại. "Trả ngay" trên phiếu nhập là tiền đồng, theo tỷ giá trên phiếu.
- BR-VAI-05 (CR-026). Màn Vải có nút "+ Tạo mã vải": form như Nhập vải, số cây và số mét để trống được. Để trống: chỉ tạo mã, tồn 0, không phiếu, không nợ (giá tệ × tỷ giá ÷ quy đổi, nếu có điền, ghi làm giá tạm; lần mua đầu thay hẳn). Có số: chọn "Tồn đầu kỳ" (mặc định khi chưa chọn NCC, không ghi nợ, mục 4.4) hoặc "Hàng mua" (mặc định khi đã chọn NCC, ra phiếu nhập như BR-VAI-01). Mã trùng thì khóa nút lưu. Quyền `f_edit`.
- BR-VAI-06 (CR-039 mục 4). Vải nhập theo yard: mọi màn tồn hiện cả hai số, ví dụ "54,49 y / 49,83 m"; mã có cả cây yard lẫn cây mét thì hiện tổng mét, kèm phần yard. Tồn kho và giá vẫn tính bằng mét.
- BR-VAI-07 (CR-040). Tồn đầu kỳ vải: tìm theo mã, tên (không cần dấu); mỗi màu gõ số yard từng cây cách nhau dấu cách và quy đổi (mặc định 0,9144, từ trên 0 đến 10) thì app tự tính tổng mét, số cây và kho theo dõi từng cây theo yard. Chỉ gõ tổng mét thì theo dõi bằng mét như trước.
- BR-VAI-08 (CR-039). Nhập theo yard có ô tích "NCC đã nhân quy đổi", tích sẵn ở mọi lần nhập và tạo mã mới, bỏ tích được (CR-118); sửa phiếu cũ thì giữ như lúc lưu. Không tích: tiền vải = số yard × giá 1 yard. Tích: giá gõ vào là giá 1 mét, tiền vải = số mét sau quy đổi × giá. Ví dụ 100 yard, quy đổi 0,9144, 10 tệ: 1.000 tệ hoặc 914,4 tệ. Phiếu cũ coi như không tích.
- BR-VAI-13 (CR-060). Cuối trang chủ có mục **Theo dõi vải** (cần xem được nguyên vật liệu): số mã, mét và yard còn, giá trị tồn, số màu sắp hết; mỗi mã một thẻ, tìm, lọc Còn, Sắp hết, Hết, sắp xếp. "Sắp hết" theo mức báo ở Sửa mã vải.
- BR-VAI-14 (CR-060). Chi tiết mã vải chia thẻ Tồn, Nhập, Đã dùng, Mã hàng, Chờ cắt; bản in có đủ các thẻ. Đã dùng cộng theo loại phiếu (`tvKind` ở `local/theovai.mjs`).
- BR-VAI-15 (CR-060). Chờ cắt cần = Σ số cái × định mức của phiếu cắt `open` có chọn vải này, theo màu vải; phiếu không ghi thì lấy định mức đã nhớ của mã; không có thì nêu tên mã. Còn cắt được = (tồn − chờ cắt cần) ÷ định mức, làm tròn xuống. Chỉ hiển thị, không giữ hàng, không đổi tồn.
- BR-VAI-16 (CR-118). Gõ vài ký tự của mã hoặc tên (không cần dấu, không cần đúng thứ tự từ) thì hiện mã vải, NVL đã có: ở Nhập vải, mọi ô chọn NVL, form Tạo mã vải, Tạo mã NVL. Không mã nào khớp thì hiện mã gần giống. Nhập vải nhận mã đã có: điền tên, khổ, gam/m², giữ ảnh của mã. Ở form tạo mã, bấm gợi ý là sang nhập thêm mã đó.
- BR-VAI-12 (CR-046). Mã vải chưa phát sinh số lượng: sửa được mã, màu, khổ, gam/m², giá ở "Sửa mã vải". Đã có số lượng thì chỉ sửa được các ô cũ; đang nằm trong định mức của mã hàng thì khóa ô mã.
- BR-VAI-09 (CR-041). Phiếu nhập vải có cước: tiền vải nợ nhà cung cấp, tiền cước nợ bên vận chuyển, trả bên nào chỉ trừ nợ bên đó. Còn nợ cước thì phải chọn bên vận chuyển; trả đủ ngay thì không bắt buộc. Giá vốn vải vẫn gồm cước, cước không ghi vào chi phí. Phiếu cũ giữ cước trong nợ nhà cung cấp cho tới khi sửa phiếu và chọn bên vận chuyển. Xóa phiếu đã trả cước: tiền đã trả giữ là trả trước cho bên vận chuyển.
- BR-VAI-10 (CR-038). Nhập một lúc nhiều mã vải, mỗi mã một nhà cung cấp riêng; lưu một lần, mỗi mã ra một phiếu; một mã lỗi thì không phiếu nào được lưu. Từ hai mã, dòng cước của mọi mã chuyển xuống cuối; gõ dòng cước tổng thì các dòng từng mã ẩn, tiền tổng chia vào giá vốn theo số kg tính ra, có mã thiếu khổ hoặc gam/m² thì cả lô chia theo số mét, cộng lại đúng bằng số đã gõ. Cả lô một bên vận chuyển.
- BR-VAI-11 (CR-038). Khổ vải (m) × gam/m² ÷ 1000 = số kg của 1 mét. Khổ, gam/m², số kg tính ra và thừa thiếu chỉ để đối chiếu với bên vận chuyển, không bắt buộc, không đổi tiền; ghi thành chữ trên phiếu nhập.
- BR-VAI-02. Từng cây: còn lại = m nhập − Σ đã dùng (`froll`).
- BR-VAI-03. Kiểm kê vải: lý do Hao hụt / Đo sai lúc nhập / Mất / Vải vụn / Khác; báo đỏ khi lệch > 2% (cài được); ghi `matmv use` với SL = Σ (sổ − thực tế). Lỗi "Không có chênh lệch nào để lưu", "Số đo không được âm".
- BR-VAI-04. Trả NCC / bán vải theo cây: "Chưa chọn cây nào", "Chọn nhà cung cấp", "Nhập tên người mua".

**Định mức (`bom`, khóa = mã hàng):** mats[{mat, qty}], cmats {màu: [{mat, qty}]}, wage, other, lock. **matskip** (khóa = mã hàng): mã không dùng NVL.

- Bảng "Tiêu hao nguyên vật liệu" của một mã (CR-032): NVL xếp theo số mã hàng đang dùng, nhiều trước, kèm "dùng ở N mã"; NVL đã tích dồn lên khối "Đã chọn (N)" ở đầu. Hàng nút **nhóm phụ kiện** (`matgroups` {name, mats[], at, by}): bấm một nhóm thì tích sẵn NVL của nhóm, bấm nhóm nữa thì cộng thêm; nhóm không nhớ số lượng, để trống là theo định mức chung. Tạo, sửa, xóa nhóm cần `f_edit` (server 403), không hỏi mật mã; xóa nhóm không đổi định mức đã lưu.

**NCC vải/NVL (`msup`) và công nợ**

- BR-NCCV-01. `owe = Σ tiền mua + nợ đầu kỳ − (đã trả trên phiếu + Σ msupay + giá trị trả hàng)`.
- BR-NCCV-02. Tiền trả NCC phân bổ FIFO vào phiếu mua cũ nhất. Trả (`msupay`): "Chọn nhà cung cấp", "Nhập số tiền trả"; trả vượt nợ hỏi xác nhận, phần dư là trả trước (trả khi chưa có phiếu nào cũng được, lần mua sau tự trừ). Màn "Shop đang nợ NCC, tiền công" có dòng tổng "Đang trả trước" kèm tên từng nơi (CR-021). Thanh toán một phiếu mua: "Số trả lớn hơn số còn chưa thanh toán".

US-NVL-01. Given chỉ trắng tồn 10 cuộn giá 20.000, When mua 10 cuộn giá 30.000, Then giá = 25.000. US-NVL-02. Given mã A định mức 0,5 cuộn chỉ/sp, When giao 100 sp mã A cho nhà may, Then tồn chỉ giảm 50 (báo cắt chưa trừ, CR-068) và có `matmv use auto`.

### 3.7a Xóa khi chưa phát sinh (CR-029)

- Mã NVL, mã vải, NCC vải NVL, xưởng, khách, NCC hàng, mã hàng: xóa được khi tồn bằng 0 và không còn phiếu nào chưa hủy, chưa xóa dùng tới (luật `local/usecheck.mjs`). Chưa đủ thì nút Xóa báo lý do ("Còn tồn 12 cuộn", "Có 3 phiếu NVL, vải đang dùng tới"), server cũng trả 409.
- Khôi phục: mã NVL, mã vải, NCC vải NVL, xưởng, khách, mã hàng đã xóa đều khôi phục được ở "Phiếu đã hủy, xóa, sửa" (`06` §6.10), chỉ Admin, Chủ shop. Xưởng thuộc công đoạn đã bị xóa thì không khôi phục được.
- Màn chi tiết vải có nút "Xóa mã vải". Mã hàng chưa có hàng, chưa có phiếu (tạo nhầm) thì nút Dừng kinh doanh hỏi xóa hẳn; đã có thì giữ CR-016.
- Xóa cần mật mã và lý do, ghi Lịch sử chỉnh sửa.
- Phiếu sau bị xóa, hủy (CR-024 mục 5): xóa phiếu sản xuất có dòng cắt thì phiếu cắt về Chờ cắt; hủy phiếu bán thì phiếu sắp hàng mở lại; xóa phiếu sắp hàng đã chia vào trở hàng thì trở hàng trả lại số đã chia. App hỏi rõ trước khi làm.

### 3.7b Vải khai lúc tạo mã, định mức lúc cắt (CR-045, CR-056)

**Vải khai lúc tạo mã (CR-045).** Form tạo, sửa mã: dòng "Vải, định mức / cái" ở khung giá chung và ô vải ở cột Cắt của từng màu; bấm vào chọn mã vải đã có, gõ số mét cho 1 cái, thêm được vải phụ. Cần quyền `f_edit`.

- **Vải và định mức lúc cắt (CR-056).** Màn cắt tự chọn vải từng màu theo lần cắt gần nhất (`products.cfab`), chưa có thì theo vải khai lúc tạo mã (`bom.vkh`). Lập phiếu: định mức điền sẵn số dự tính. Báo đã cắt: ô định mức để trống, số cũ ghi bên cạnh; mọi vải đang dùng ở màu có số lượng phải có định mức mới xác nhận được, thiếu thì server trả 422.
- BR-GT-10. Vải chính riêng của một màu thay vải chính chung ở màu đó; vải phụ chung và riêng cộng thêm.
- BR-GT-11. Tiền vải 1 cái = trung bình các màu đã khai (Σ mét × giá hiện tại của vải). Giá vốn = vải + NVL + tiền công; khâu chưa có phiếu trả hàng thì lấy giá gia công khai ở mã. Tạo mã kèm số tồn thì hàng tồn mang giá vốn này.
- BR-GT-12. Có phiếu cắt thật thì bỏ vải khai, lấy bình quân vải thực tế của mọi lần cắt (cách tính cũ). Lô nhập kho từ hoàn thiện chỉ tính tiền công thật của lô.
- BR-GT-13. Khai vải không trừ kho vải. Màn cắt tự chọn đúng vải của từng màu và tự điền định mức; một vải ở nhiều màu có định mức khác nhau thì điền số trung bình.
- Lưu ở `bom.vkh = {main:[{f, q, p?}], cols:{màu:[…]}}` (`p: 1` là vải phụ). Luật ở `local/vaima.mjs`.

## 3.8 Giao việc cắt, giao hàng và trang việc (CR-003)

**Giao việc.** Trong phiếu cắt đang chờ cắt có khung "Người cắt"; trong đơn bán (tại shop, online) có khung "Người giao hàng". Danh sách phiếu ghi tên người làm và tiến độ.

| Mã | Quy tắc |
| --- | --- |
| BR-GV-01 | Người có quyền `j_give` (mẫu: Chủ shop, Thủ kho, Quản lý sản xuất) chọn, đổi, bỏ người. Vai trò khác chỉ xem được ai đang làm |
| BR-GV-02 | Phiếu cắt phải đang chờ cắt; đơn phải là phiếu bán, không phải xuất khác. Người nhận phải đúng vai trò và không bị khóa |
| BR-GV-03 | Đổi người: người mới bắt đầu từ "Chưa làm", tiến độ cũ bỏ. App hỏi lại nếu người cũ đã bắt đầu |
| BR-GV-04 | Đơn đã giao xong thì không đổi người được, người giao phải Hoàn tác trước |
| BR-GV-05 | Phiếu cắt đã xác nhận hoặc đã xóa, đơn đã hủy: tự mất khỏi trang việc |
| BR-GV-06 | Giao việc, tiến độ không đổi phiếu, tồn kho, vải, công nợ |

**Trang việc của Nhân viên cắt.** Ba số: Tổng cần làm = Đang làm + Chưa làm. Mỗi phiếu: số phiếu, mã, màu, số lượng, ghi chú.

Bấm phiếu thì mở **màn cắt hàng** (`/viec/cat?id=`), chính là màn "Báo cắt theo phiếu" của app, điền sẵn mã, màu, số lượng, vải, định mức, cây vải trên phiếu (CR-011). Mở lần đầu: Chưa làm → Đang làm.

| Mã | Quy tắc |
| --- | --- |
| BR-GV-07 | Người cắt sửa được mọi ô trước khi xác nhận. Chỉ xong được khi có số lượng, mỗi mã đã chọn vải và có định mức, vải còn cây thì đã chọn cây, tổng size bằng số đã cắt |
| BR-GV-08 | Vải thừa: hỏi cộng lại vào tồn, đổi hoặc bán, ghi hao hụt như BR-CO-02. Hộp xác nhận có bảng số phiếu ghi và số đã cắt, vải dùng và còn lại |
| BR-GV-09 | Bấm Xác nhận là **trừ vải ngay** (NVL trừ lúc giao may, giao hoàn thiện, CR-068); phiếu thành Đã cắt, hàng vào kho cắt nháp, Bàn giao có tin "đã cắt xong, chờ chuyển giao". Không còn bước Thủ kho xác nhận. Mọi bản ghi vào cùng một lần; bấm hai lần hoặc gửi lại khi mất mạng chỉ trừ một lần |
| BR-GV-10 | Số liệu (tồn, giá vải, định mức, số dư vải) giống từng trường với khi Thủ kho báo cắt trên cùng dữ liệu. Giá do server điền |
| BR-GV-11 | Máy người cắt không nhận giá, tiền, giá vốn, nhà cung cấp, khách. Chỉ mở được phiếu đang giao cho mình |
| BR-GV-12 | Vải, định mức hoặc phiếu vừa đổi ở máy khác thì server từ chối (409), số đang điền còn nguyên, xem lại rồi bấm lại. Shop sửa phiếu lúc đang điền: hiện phiếu mới, giữ số người cắt đã gõ |
| BR-GV-13 | Số điền dở giữ trên máy đó, mở lại điền tiếp. Shop đã sửa phiếu sau đó thì bỏ |
| BR-GV-14 | Xong rồi người cắt chỉ xem lại (mục "Đã cắt xong", 30 phiếu gần nhất). Ghi sai: Thủ kho, Chủ shop, Admin xóa phiếu báo cắt (mật mã, lý do), vải hoàn lại, phiếu về Chờ cắt cho đúng người đó |
| BR-GV-15 | Tự cắt (CR-049): người cắt bấm "Cắt hàng trực tiếp", chọn mã, màu rồi làm tiếp trên màn cắt như phiếu được giao; phiếu ghi `self: 1`. Chưa cắt thì bỏ phiếu được. Quyền `accounts.selfcut`, mặc định bật, tắt ở chi tiết tài khoản; server chặn 403 |
| BR-GV-16 | Phiếu đã xong mặc định ẩn ở trang việc của người cắt và người giao, bấm "Hiện phiếu đã xong" để xem; máy nhớ lựa chọn (CR-048) |

Phiếu "đã báo xong" theo cách cũ (trước CR-011) thành Đang làm, số đã báo được điền sẵn.

**Trang việc của Nhân viên giao.** Ba số: Tổng số đơn = Chưa giao + Đã giao. Gồm mọi đơn chưa giao và đơn đã giao trong ngày đang chọn (mặc định hôm nay, giờ Việt Nam). Mỗi đơn: số đơn, tên khách, điện thoại (bấm gọi), địa chỉ, hàng, số lượng. Nút "Đã giao", "Hoàn tác".

Trang của Nhân viên giao có ba tab: **Đơn giao** (như trên), **Tìm mã**, **Sắp hàng** (CR-027).

- **Tìm mã:** ô tìm như trang chủ (mã, tên, màu, không cần gõ dấu). Bấm vào mã: ảnh, số còn theo màu × size ở cửa hàng chính, từng chi nhánh, hàng đang chuyển, và vị trí để hàng của mọi nơi (CR-019); vị trí ở cửa hàng chính ghi, sửa được tại chỗ (CR-048, BR-SP-16). Còn lại chỉ xem, không có giá vốn, giá bán. Số còn tính như app: chi nhánh theo phiếu chi nhánh (`branchStock`), đang chuyển theo phiếu chuyển chưa xong (`inTransit`, `local/transfer.mjs`).
- **Sắp hàng:** nút "+ Phiếu sắp hàng" khi có quyền "Lập phiếu sắp hàng". Chọn kênh (Cửa hàng, Online), khách của cửa hàng chính hoặc một chi nhánh nhận hàng (bắt buộc, CR-042; không có khách riêng của chi nhánh; chọn chi nhánh thì phiếu ghi `br`, không hỏi kênh), tìm mã rồi điền số theo màu × size, ghi chú. Không có ô giá. Mỗi ô ghi "còn N" ở cửa hàng chính; vượt thì cảnh báo, vẫn lưu được. Danh sách phiếu của chính mình: Chờ duyệt (sửa, hủy được), Đã thành phiếu bán, Đã hủy (hiện 30 ngày). Phiếu đổi trạng thái ở máy khác thì trang hiện câu báo.

| Mã | Quy tắc |
| --- | --- |
| BR-GV-17 | Nhân viên giao chỉ đọc bản rút gọn mã hàng qua `GET /api/viec/kho` và ảnh đang gắn với mã hàng (`/_blob/`); ảnh khác, API khác 403 |
| BR-GV-18 | Phiếu sắp hàng chỉ ghi qua `POST /api/viec/pick` (`local/viecpick.mjs`): tạo; sửa, hủy phiếu của chính mình khi còn chờ duyệt (người khác 403, đã thành phiếu bán 409). Server kiểm kênh, nơi nhận (thiếu thì 400), mã (còn, chưa dừng kinh doanh), màu, size, số nguyên dương; bỏ mọi trường giá |
| BR-GV-19 | Tạo phiếu: ghi tin "📦 Phiếu sắp hàng mới …" vào Bàn giao như app. Hủy: xóa phiếu và ghi một dòng nhật ký hủy, xóa (`logs` kind `pick`), chủ khôi phục được như phiếu app xóa |
| BR-GV-20 | Quyền "Lập phiếu sắp hàng" (`accounts.pick`, mặc định bật) bật, tắt ở màn Nhân viên. Người sửa chỉ bật được khi chính mình có `s_pick` |

**Đơn giao từ phiếu sắp hàng (CR-012).** Nhóm `delis`, id là id phiếu sắp hàng; luật `local/giaohang.mjs`, màn hình `local/kamy-giaohang.js`. Không ghi giá, tiền vào nhóm này.

| Trạng thái | Nhãn | Kho | Ai làm gì tiếp |
| --- | --- | --- | --- |
| todo | Chờ giao | chưa trừ, "Đang giữ cho phiếu" | Người giao sửa số thực tế rồi Hoàn thành, hoặc Hủy đơn kèm lý do |
| wait | Chờ xác nhận cuối | đã trừ theo số thực tế, "Đang giao khách" | Xác nhận → done; Trả lại (lý do) → todo, hàng về kho; Hủy (mật mã, lý do) → cancel, hàng về kho |
| x | Người giao xin hủy | chưa trừ | Đồng ý → cancel; Không đồng ý (giữ hoặc đổi người giao) → todo |
| done | Hoàn tất | | Có đơn bán, hoặc phiếu chuyển hàng nếu đi chi nhánh |
| cancel | Đã hủy | | Phiếu sắp hàng bị xóa, để lại nhật ký, số đã chia trả về phiếu trở hàng |

| Mã | Quy tắc |
| --- | --- |
| BR-GH-01 | Người giao gửi qua `POST /api/viec/giao`: chỉ đơn của mình và đang chờ giao (403, 409). Số thực tế là số nguyên từ 0, đủ mọi dòng, không vượt tồn kho; tất cả bằng 0 thì phải hủy đơn |
| BR-GH-02 | Shop sửa phiếu trong lúc người giao đang mở đơn: lần gửi theo bản cũ bị từ chối, trang việc báo và điền lại số |
| BR-GH-03 | Xác nhận, trả lại, hủy, trả lời xin hủy qua `POST /api/giao`: Admin, Chủ shop, người có `t_ok`, không thuộc chi nhánh |
| BR-GH-04 | Xác nhận cuối tạo đơn bán theo số thực tế, ngày bán là lúc xác nhận; giá điền sẵn: giá trên phiếu → giá gần nhất của khách → giá theo loại khách, sửa được. Khách có tên: khách trả mặc định 0; khách lẻ phải trả đủ (CR-033) |
| BR-GH-05 | "Đang giao khách" tính vào Vốn thực tế theo giá vốn và Tổng thực tế của mã, không tính doanh thu, lãi, công nợ |
| BR-GH-06 | Đi chi nhánh: người giao hoàn thành thì tạo phiếu chuyển hàng theo số thực tế (CR-004), không có bước xác nhận cuối |
| BR-GH-07 | Trang chủ hiện thanh "Có N đơn giao chờ xác nhận, M đơn xin hủy" cho người xác nhận được |

US-GH-01. Given phiếu trở hàng 10 cái cho Lan đã giao cho Tuấn, When Tuấn hoàn thành 8, Then kho giảm 8, Đang giao khách 8, doanh thu và nợ của Lan chưa đổi. US-GH-02. Given đơn trên, When Chủ shop xác nhận giá 180.000, khách trả 0, Then có một đơn bán 8 cái, Lan nợ thêm 1.440.000.

Hai trang này không nạp app (riêng màn cắt hàng `/viec/cat` là chính app, chỉ nhận dữ liệu không giá); server chỉ gửi đúng các trường trên, không giá, vốn, công nợ. Tự cập nhật khi có thay đổi. Mọi API khác trả 403.

US-GV-01. Given phiếu #12 chờ cắt, When Thủ kho chọn nv_cat, Then trang của nv_cat hiện phiếu #12 ở Chưa làm mà không cần tải lại. US-GV-02. Given nv_cat và nv_cat_2 mỗi người một phiếu, When nv_cat gọi thẳng API với phiếu của nv_cat_2, Then 403. US-GV-03. Given 3 đơn chưa giao, When bấm Đã giao một đơn, Then ba số là 3, 2, 1; tồn và công nợ không đổi. US-GV-04. Given AO-01 còn 30 ở cửa hàng chính, 3 ở Q1, When Nhân viên giao tìm "ao 01", Then thấy 30, Q1 3 và vị trí để hàng, không thấy giá. US-GV-05. Given Nhân viên giao lưu phiếu sắp hàng Đen S 12 khi chỉ còn 10, Then được cảnh báo, phiếu vẫn lưu, kho không đổi, trang chủ của chủ shop hiện "Có 1 phiếu sắp hàng chờ duyệt".
