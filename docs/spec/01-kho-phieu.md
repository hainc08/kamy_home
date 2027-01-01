# 01 — Kho, mã hàng, phiếu nhập/xuất, sắp hàng, đơn hàng

Quy ước: hằng số loại phiếu `TYPES` — `in` Nhập hàng, `out` Bán / Xuất, `ret` Khách trả hàng, `rets` Trả hàng NCC, `adj` Sửa số tồn. Lý do `REASON` — `store` Bán tại cửa hàng, `online` Bán online, `other` Xuất khác (hỏng, tặng), `init` Nhập ban đầu, `prod` Từ hàng hoàn thiện. Hình thức `METHOD` — `cash` Tiền mặt, `transfer` Chuyển khoản. Phiếu `in`, `rets` gắn với NCC (`supplier`); các loại khác gắn với khách (`customer`).

## 1.1 Mã hàng

**Mục đích.** Mỗi mã là một "thẻ treo": ảnh, mã, tên, giá, bảng tồn màu × size.

**Trường dữ liệu (`products`, khóa = `code`)**

| Trường | Nhãn | Kiểu | Bắt buộc | Kiểm tra / ghi chú |
| --- | --- | --- | --- | --- |
| code | Mã | string ≤ 40 | ✔ | Tự viết hoa, khoảng trắng → "-"; regex `^[A-Z0-9][A-Z0-9_.\-]{0,39}$`; duy nhất. Nút "Tự tạo mã" = 3 chữ đầu tên (không dấu) + 2 chữ số |
| name | Tên hàng | string | — | |
| price | Giá lẻ (đ) | int ≥ 0 | — | Giá lẻ của cửa hàng chính (xưởng). Trước CR-008 gọi là Giá bán |
| priceW | Giá buôn (đ) | int ≥ 0 | — | CR-008. Trống hoặc 0: khách buôn dùng giá lẻ |
| priceAt, priceWAt | — | epoch ms | hệ thống | Lúc đổi giá lẻ, giá buôn (CR-008), để báo khách cũ "giá đã đổi" |
| cost | Giá nhập / giá vốn (đ) | int ≥ 0 | — | Chỉ lưu khi người dùng có `perm.partners`; khóa khi `costLock` |
| costLock | — | bool | — | Tự đặt khi mã có định mức khóa hoặc có giá vải: giá vốn = giá thành |
| costPrev | — | {c0, c1} | — | Giá trước lần cập nhật gần nhất, dùng khi hoàn tác |
| minStock | Báo sắp hết khi còn ≤ | int | — | Form mặc định 50; trống/0 thì app dùng 10 |
| colors | Màu | string[] | ≥ 1 | Không trùng |
| sizes | Size | string[] | ≥ 1 | Không trùng |
| images, imageId | Ảnh | string[] (id ảnh) | — | Ảnh đầu là ảnh chính; thu nhỏ ≤ 1600 px |
| stock | — | map `"Màu__Size": số` | — | `"Màu__"` (size rỗng) = SL tổng chưa chia size |
| stages | Công đoạn của mã | string[] | — | CR-020; chưa có trường là chưa khai (`03` §3.1) |
| stop | Dừng kinh doanh | {at, by, byName} | — | CR-016, BR-SP-04 |
| loc_<nơi> | Vị trí để hàng | string ≤ 200 | — | CR-019; `loc_main` là cửa hàng chính |
| specs | Thông số | string ≤ 300 | — | CR-089; chung cho mọi nơi |
| cfab, cdel | — | | hệ thống | Vải của lần cắt gần nhất, theo màu (CR-056) |
| mrates | Giá gia công | {may, ht, giat:{màu: giá}, col, <stage>} | — | Giá công mặc định theo công đoạn; giặt theo màu |
| createdAt, updatedAt | — | epoch ms | ✔ | |

**Quy tắc**

- BR-SP-00. Mã không trùng (CR-006 A): so không phân biệt hoa thường, khoảng trắng, cho mã hàng và mã NVL, vải (NVL và vải dùng chung một dãy mã). Đang gõ thì báo ngay dưới ô "Mã X đã có (tên)…", khóa nút Lưu, có nút xem mã đó; server trả 409 khi hai máy cùng tạo (`local/dupcheck.mjs`). Tạo hàng loạt: dòng trùng báo đỏ, sửa hết mới lưu được, không âm thầm bỏ qua.
- BR-SP-01. Tạo mới có bảng nhập tồn màu × size; ô > 0 sinh phiếu `moves {type:'in', reason:'init', unit=cost}`.
- BR-SP-02. Sửa mã: tồn chuyển theo tên gốc của màu/size. Màu, size còn hàng ở kho tổng, chi nhánh, đang chuyển hoặc ở xưởng thì không xóa được, kể cả số âm; server trả 409 và nêu còn ở đâu (CR-016). Hàng chưa chia size (ô SL tổng) giữ nguyên và đi theo tên màu mới (CR-082).
- BR-SP-03. Đổi mã chỉ khi kho tổng, mọi chi nhánh, hàng đang chuyển, hàng ở xưởng, đã cắt chưa giao đều 0 (CR-016; `leftOver` ở `local/rename.mjs`). Khi đó hỏi "Đổi mã A thành B? Các đơn cũ cũng được đổi sang mã mới." → cập nhật `lines` trong mọi `moves`, xóa bản ghi mã cũ (Q5). Bản web (20/12/2026) sửa lỗi của prototype: đổi mã, tên màu, tên size thì phiếu kho, phiếu chi nhánh, phiếu chuyển, phiếu sản xuất, đền xưởng, sắp hàng, trở hàng, phiếu cắt, việc cắt được giao, NVL đã dùng, định mức, tồn đầu kỳ và phiếu trong nhật ký xóa cũng đổi theo, cùng một lần ghi với mã hàng (`local/rename.mjs`); không đổi được sang mã đang có.
- BR-SP-04. Không xóa mã (CR-016). Nút "Dừng kinh doanh" (`p_del`, mật mã, lý do) ghi `products.stop = {at, by, byName}`; "Kinh doanh lại" bỏ đi. Mã đã dừng: có nhãn, xếp cuối, không nhập thêm, không lập phiếu cắt mới; vẫn bán, trả, chuyển, kiểm kê hàng còn lại. Server từ chối xóa `products`, trừ khi Admin xóa toàn bộ dữ liệu hoặc khôi phục bản sao lưu. Prototype: xóa được, ghi `logs` kind `product`; dòng nhật ký cũ vẫn khôi phục được.
- BR-SP-06. **Hỏi tạo mã tiếp** (CR-008 A). Tạo mới ở form tạo mã lưu xong thì hỏi "Đã tạo mã X. Bạn có muốn tạo mã mới tiếp không?" với hai nút **Có, tạo tiếp** và **Không, về trang chủ** (ô tìm để trống). Có: form mới giữ giá lẻ, giá buôn, giá vốn, mức báo sắp hết, màu, size, giá gia công, NVL đã tích; để trống mã, tên, ảnh, số tồn ban đầu; con trỏ ở ô Mã. Lưu không thành công thì không hỏi. Sửa mã, tạo hàng loạt, tạo nhanh ở tồn đầu kỳ không hỏi. Bảng định mức không tự bật nữa, người có `i_edit` mở bằng dòng "Điền định mức, giá thành cho mã X" trong hộp hỏi.
- BR-SP-07. **Giá trên thẻ mã hàng** (CR-008 D). Mục 💰 Giá bán: giá lẻ, giá buôn của cửa hàng chính và từng chi nhánh (riêng hoặc theo xưởng). Admin, Chủ shop thấy mọi chi nhánh; nhân viên chi nhánh thấy chi nhánh mình. Nút Đổi cho người đổi được giá của nơi đó (BR-PH-20).
- BR-SP-05. Tạo hàng loạt (AI điền bảng): mỗi dòng mã, tên, giá bán, giá vốn, màu, size (phân cách `,;/`), giá may/giặt/hoàn thiện, ảnh. Lỗi theo dòng: "Mã X đã có (tên)…", "Mã bị trùng trong danh sách", "Màu bị trùng". Mã có tồn sinh `moves in/init` ghi chú "Tạo hàng loạt".

**Thông báo lỗi (nguyên văn):** "Bạn không có quyền sửa mã hàng" · "Mã chỉ gồm chữ không dấu, số, dấu - hoặc _" · "Mã X đã có rồi" · "Bạn chưa được cấp quyền sửa mã" / "…thêm mã" · "Cần ít nhất 1 màu" · "Màu “X” bị trùng. Mỗi mã chỉ được có mỗi màu 1 lần." · "Cần ít nhất 1 size".

**User story**

- US-SP-01. Là thủ kho, tôi muốn tạo mã có màu, size, ảnh và tồn ban đầu để bắt đầu bán.
  - Given có `p_add`, When nhập mã "ao 01", màu Đen/Trắng, size S/M, tồn Đen-S = 5 và lưu, Then mã lưu là "AO-01", `stock["Đen__S"]=5`, có 1 phiếu `in/init` 5 cái.
  - Given mã "AO-01" đã có, When tạo mã "AO-01", Then báo ngay "Mã AO-01 đã có (tên). Đổi mã khác để lưu." và nút Lưu khóa.
- US-SP-02. Là thủ kho, tôi muốn đổi mã để sửa nhầm mà vẫn giữ lịch sử.
  - Given mã A có 3 phiếu, When đổi thành B và xác nhận, Then 3 phiếu hiện mã B và không còn mã A.

## 1.2 Kho

**Màn hình**

| Màn | Thành phần | Hành động |
| --- | --- | --- |
| Kho (tab mặc định) | Ô số liệu: số mã; tổng SP = Σ max(0, tồn) kèm số đang âm; NVL sắp hết; đang sản xuất; "Shop đang nợ (NCC, tiền công)". Thanh lệnh/tìm (AI, giọng nói). Bộ lọc nhanh. Lưới thẻ mã | Bấm thẻ → Chi tiết mã |
| Chi tiết mã | Ảnh, ô "📍 Vị trí" ngay dưới ảnh (CR-019), giá, bảng tồn màu × size, tồn từng chi nhánh | Bắt đầu sản xuất (m_edit) · Nhập mã này · Bán / xuất · Sửa mã, màu, size, ảnh · Sửa số tồn · Dừng kinh doanh |
| Chi tiết hàng tồn | Mỗi dòng mã × màu, cột là size | Lọc chữ, màu, size, khoảng tồn, còn/hết; sắp tăng/giảm; theo mã; PDF |

**Gợi ý mã (CR-006 C):** gõ từ 1 ký tự thì hiện bảng ngay dưới ô tìm, tối đa 8 mã (ảnh, mã, tên, số còn nếu có `i_view`): mã bắt đầu bằng chữ gõ, rồi mã có chứa, rồi theo tên, không phân biệt dấu. Nhiều hơn 8 thì có "Xem tất cả N mã"; không khớp thì "Không có mã nào khớp". Đang gõ lệnh, xóa trắng, Esc hoặc bấm ra ngoài thì đóng.

**Vị trí để hàng (CR-019):** ô chữ tự do ngay dưới ảnh (mã chưa có ảnh: dưới dòng giá), chưa ghi thì hiện chữ mờ "Ghi vị trí". Mỗi nơi một ô, lưu ở trường `loc_<nơi>` của mã hàng (`loc_main` cửa hàng chính, `loc_<id chi nhánh>`).
- BR-SP-10. Bấm vào là gõ, bấm ra ngoài là lưu; tối đa 200 ký tự, được xuống dòng. Không hỏi mật mã, lý do, xác nhận; không cần quyền sửa mã. Lịch sử chỉnh sửa vẫn ghi ngầm.
- BR-SP-11. Nhân viên chi nhánh thấy và sửa ô của chi nhánh mình; mọi người còn lại thấy ô cửa hàng chính. Server từ chối (403) nhân viên sửa ô của nơi khác; Admin, Chủ shop sửa được mọi ô (`local/vitri.mjs`).
- BR-SP-16 (CR-048). Nhân viên giao ghi, sửa vị trí ở cửa hàng chính ngay trong tab Tìm mã của trang việc, không hỏi mật mã; vị trí của chi nhánh chỉ xem. Hai máy cùng sửa thì máy sau được báo và thấy chữ mới nhất. Server chỉ nhận ô `loc_main` (`POST /api/viec/loc`).
- BR-SP-17 (CR-046). Mã hàng, mã vải, mã NVL sai định dạng thì báo đúng ký tự sai ngay dưới ô, kèm nút dùng mã gợi ý (VẢI ĐỎ → VAI-DO); không báo mất mạng. Dài tối đa 40 ký tự.
- BR-SP-12. Máy khác sửa thì ô tự cập nhật; máy đang gõ dở hoặc vừa lưu lỗi (mất mạng) giữ chữ của mình, báo "Chưa lưu được vị trí", bấm ra ngoài lần nữa là lưu lại. Đổi mã hàng thì vị trí đi theo mã mới.
- BR-SP-18 (CR-089). Ô "📝 Thông số" cạnh ô vị trí, một ô chung cho mọi nơi (trường `specs`, tối đa 300 ký tự, xuống dòng được). Ai mở được mã thì sửa được, kể cả nhân viên chi nhánh; bấm ra ngoài là lưu, không hỏi mật mã, lý do. Chữ hiện ở góc trên bên trái ảnh lớn của thẻ mã, dòng dạng "Vải: cotton" thì phần sau dấu hai chấm in đậm; ảnh gốc không bị sửa. Mã chưa có ảnh mà có thông số thì hiện khung bìa mang mã và tên hàng. Ảnh nhỏ trong danh sách và ảnh phóng to không in chữ.
- US-SP-10. Given cửa hàng chính ghi "Kệ 3" cho mã A, When nhân viên Q1 mở mã A, Then ô trống; ghi "Tủ kính" thì cửa hàng chính vẫn thấy "Kệ 3".

**Tổng thực tế một mã (CR-007):** người có quyền Xem sản xuất (`m_view`) thấy trên thẻ mã, ở bảng gợi ý mã và ở ô Gõ mã hàng khu sản xuất một dòng gọn "Kho 40 · Chi nhánh 25 · Đang chuyển 10 · Đang làm 230 · Chờ cắt 120 · Tổng thực tế 305"; khâu bằng 0 thì ẩn, chỉ có kho chính thì không hiện dòng. Chi tiết mã có bảng "Hàng đang ở đâu" và bảng theo màu (nơi đang cầm, màu, số). Luật ở `local/tong.mjs`, màn hình `local/kamy-tong.js`; chỉ đổi phần hiển thị.
- BR-SP-13. Đang làm = đã cắt chưa giao (kho cắt nháp CUT) + mọi xưởng đang cầm, gồm công đoạn tự tạo. Tổng thực tế = kho chính + chi nhánh + đang chuyển + đang làm. Chờ cắt (phiếu cắt `open`) để dòng riêng, không cộng. Phiếu cắt đã xóa, hàng hao hụt, lỗi không tính. Số âm hiện màu đỏ.
- BR-SP-13b. Tồn âm hiện đúng số âm, chữ đỏ: ở ô màu × size và ở số tổng của mã (Kho, chi tiết mã, phiếu bán, chi nhánh). [CR-083]
- BR-SP-14. Còn hàng đã cắt chưa giao thì luôn có nhắc màu cam. Dòng phiếu cắt ghi số trên phiếu, số đã cắt, số chưa giao (số chưa giao của từng màu chia cho phiếu cắt xong gần nhất trước); dòng Chờ cắt ghi số trên phiếu, người cắt, tình trạng (chưa làm, đang cắt). Bấm vào mở phiếu cắt.
- BR-SP-15. Nhân viên chi nhánh chỉ thấy số kho chính và chi nhánh mình. Không có `m_view` thì thấy như cũ.
- US-SP-13. Given phiếu cắt A01 120 cái chưa cắt, When tìm A01, Then thấy "Chờ cắt 120", Tổng thực tế không đổi; báo đã cắt 118 thì Chờ cắt mất, "Đã cắt, chưa giao" 118, Tổng thực tế tăng 118.

**Bộ lọc nhanh:** Hết hàng (tổng = 0) · Sắp hết (0 < tổng ≤ lowT) · < 50 · < 100. `lowT(p) = minStock > 0 ? minStock : 10`.

**Gợi ý số nên nhập:** `max(5, ceil((max(bán30, 2·lowT) − tồn) / 5) · 5)`, với bán30 = Σ SL phiếu `out` 30 ngày gần nhất, không tính `reason=other`.

## 1.3 Sửa số tồn / Chia lại size

**Mục đích.** Chia SL tổng vào size, hoặc kiểm kê đếm lại.

| Chế độ | Quy tắc | Lỗi |
| --- | --- | --- |
| Chia lại size (mặc định) | Bảng màu × (size + "SL tổng / chưa chia size" chỉ đọc = Tổng màu − Σ size). Hợp lệ khi Σ ô của màu = tổng cũ, không ô size âm, không đồng thời SL tổng ≠ 0 và Σ size ≠ 0 | "Màu X: chưa khớp. Chia hết SL tổng vào size (hoặc để trống hết các size), tổng phải bằng Tổng màu." |
| Kiểm kê: đếm lại cả tổng tồn | Nhập số thực tế, ô ≥ 0 | "…chỉ điền ở các size hoặc chỉ ở ô SL tổng, không điền cả hai." |

- BR-ADJ-01. Trước khi ghi đọc lại tồn ở server; tổng màu đổi → "Tồn màu X vừa thay đổi ở máy khác. Mở lại Sửa số tồn rồi làm lại."
- BR-ADJ-02. Ghi `moves {type:'adj', lines[{qty: mới − cũ, unit:0, cost}], note:'Chia lại size'|''}`; không đổi giá vốn.
- BR-ADJ-03. Kiểm kê sửa ô đang âm (CR-001) thì hỏi lý do: **Sai tồn đầu kỳ** (ghi thành phiếu đầu kỳ, cộng Vốn ban đầu) hoặc **Hao hụt, mất, thừa** (vào hao hụt). Tồn đang âm vẫn lưu được phiếu làm tồn tăng (nhập, khách trả).

## 1.4 Phiếu nhập / xuất

**Luồng**

1. Màn Phiếu: chọn loại, chọn mã, điền ma trận SL. Trên điện thoại xếp theo BR-PH-23, có tổng của màu và của mã; áp dụng cả phiếu chi nhánh. Chưa có ô nào → "Chưa điền số lượng nào".
2. Sheet "Kiểm tra trước khi lưu": khách/NCC, dòng hàng, đơn giá, thành tiền, trả ngay, hình thức, ghi chú.
3. "Tiếp: xem biên lai" → biên lai (nợ trước, nợ sau) → "Xác nhận" → lưu.
4. Bán (không phải xuất khác) → mở màn in tem (CR-097: Cách in gồm In ngay mở bảng in của máy đúng khổ K80, K58, tem gói hàng 100 mm; Ảnh PNG, PDF trên điện thoại mở bảng Chia sẻ, trên máy tính tải file về; máy nhớ lựa chọn; điện thoại không mở được bảng in thì hiện ảnh tem kèm nút gửi). Tem hóa đơn (CR-098) có mã và màu, không có tên hàng; các size cùng mã, màu, giá gom một dòng; phiếu bán có số tài khoản, ảnh QR, dòng cuối đặt ở Cài đặt, Thông tin cửa hàng. Phiếu đến từ phiếu sắp hàng → đánh dấu pick xong. Tem phiếu chi nhánh luôn hiện đơn giá, thành tiền kể cả khi tài khoản không có quyền xem khách; chi nhánh chưa khai điện thoại, địa chỉ thì lấy của cửa hàng chính (CR-099).

Ngoại lệ: kho thiếu khi lưu (máy khác vừa bán) → "Không lưu được vì kho không đủ (có thể máy khác vừa bán): …". Mất kết nối → "Chưa kết nối dữ liệu". Không có quyền → "Bạn không có quyền này".

**Trường trên phiếu (`moves`)**

| Trường | Nhãn | Kiểu | Bắt buộc | Ghi chú |
| --- | --- | --- | --- | --- |
| type | Loại | enum in/out/ret/rets/adj | ✔ | |
| reason | Lý do | enum store/online/other (+ init/prod do hệ thống) | chỉ out | |
| partner | Khách hàng / Nhà cung cấp | id partners | Nhập hàng ✔ (CR-021) | Phiếu nhập hàng (trừ tồn đầu kỳ `init`, từ hoàn thiện `prod`) phải chọn nhà cung cấp: chưa chọn thì nút Tiếp khóa, ghi "Chưa chọn nhà cung cấp", server trả 422; phiếu cũ thiếu NCC sửa phần khác vẫn được và hiện ở Phiếu còn thiếu thông tin. Trống = "Khách lẻ (không ghi tên)". Phiếu bán mới cho khách lẻ (trừ Xuất khác), ở kho tổng và chi nhánh, chỉ lưu khi tiền khách trả bằng tổng tiền hàng; báo "Khách lẻ phải trả đủ X đ"; phiếu ghi `paidNow`, server trả 422 nếu thiếu, dư (CR-033, `slipcheck.mjs`). Sửa phiếu: xét khi đổi tổng tiền, đổi tiền trả hoặc bỏ khách có tên; chỉ sửa ghi chú thì không. Gõ tên chưa có → gợi ý "Tạo mới “tên”", nút OK tắt tới khi tạo |
| restock | Cộng hàng trả lại vào kho | bool | chỉ ret | Mặc định bật |
| lines[] | Dòng hàng | {code, color, size, qty, unit, cost, z0?} | ≥ 1 | size rỗng = "SL tổng (không size)" |
| lines.qty | Số lượng | số > 0 | ✔ | "Số lượng phải lớn hơn 0" |
| lines.unit | Giá nhập / Giá bán / Giá trả / Giá trả NCC / 1 cái | int > 0, trừ "Xuất khác" | ✔ (BR-PH-17) | Sửa Thành tiền thì unit = round(thành tiền / qty) |
| lines.cost | — | int | hệ thống | in: = unit; khác: `pcost(code,color)` = max(0, round(cost + chênh theo màu)) |
| (paid) | Khách trả ngay / Trả ngay cho NCC / Hoàn tiền cho khách / NCC hoàn tiền | int ≥ 0 | — | Mặc định 0; > 0 sinh `payments` |
| (method) | Hình thức | cash/transfer | — | Mặc định theo Cài đặt |
| note | Ghi chú | string | "Xuất khác" ✔ | BR-PH-17 |
| by, byName, at, editedAt, editedBy | | | hệ thống | |

**Đơn giá mặc định:** trả hàng (ret/rets) có chọn người → đơn giá của dòng cùng mã-màu-size trong phiếu bán/nhập gần nhất của chính người đó (không có thì cùng mã). Không có lịch sử: in/rets dùng giá vốn, out/ret dùng giá bán.

**Giá bán tự điền (CR-008 B, D; `local/giaban.mjs`).** Áp cho phiếu bán ở cửa hàng chính, phiếu bán ở chi nhánh, phiếu sắp hàng và phiếu trở hàng chuyển thành phiếu bán. Thứ tự:

| Thứ tự | Giá lấy từ |
| --- | --- |
| 1 | Giá gần nhất đã bán cho đúng khách đó, tại đúng nơi bán: đúng mã, màu, size → cùng mã, màu → cùng mã. "Gần nhất" theo lúc bán hoặc lúc sửa phiếu, cái nào sau. Bỏ phiếu đã hủy, phiếu bán thanh lý, dòng giá 0 |
| 2 | Giá của nơi bán theo loại khách: khách buôn lấy giá buôn của chi nhánh, rồi giá buôn xưởng; khách lẻ (và khách buôn khi chưa có giá buôn nào) lấy giá lẻ của chi nhánh |
| 3 | Giá lẻ của cửa hàng chính |

- Khách vãng lai (không chọn khách) dùng giá lẻ của nơi bán. Cửa hàng chính và từng chi nhánh nhớ riêng.
- Dưới ô giá ghi nguồn: "Giá bán cho khách này ngày dd/MM/yyyy: X. Giá buôn hiện tại: [Y]" (bấm Y để dùng). Giá của tệp khách đổi **sau** lần bán gần nhất thì dòng màu cam "Giá lẻ đã đổi thành Y ngày …", bấm một lần để dùng giá mới.
- Người bán vẫn sửa được giá; dòng đã tự gõ giá thì không bị điền đè khi đổi khách. Đổi giá lẻ, giá buôn không đổi phiếu đã lưu, công nợ, giá vốn, giá trị tồn.
- **Loại khách** (`partners.ctype`: "w" khách buôn, còn lại khách lẻ): dòng 🏷 Loại khách ở thẻ khách, nút Đổi (cần `k_edit`, mật mã, lý do), có "Đổi nhiều khách cùng lúc". Khách cũ là khách lẻ.
- BR-PH-21 (CR-022). Giá bán thấp hơn giá vốn thực tế của lô sắp xuất (nhập trước bán trước, tính theo nơi bán): dòng đỏ "Thấp hơn giá vốn thực tế X đ, lỗ Y đ một cái" ở phiếu bán cửa hàng chính và chi nhánh. Chỉ cảnh báo; chỉ người có `p_cost` thấy.
- BR-PH-20. **Giá riêng của chi nhánh** (`bprice`, id `<chi nhánh>__<mã>`: {br, code, r, w, rAt, wAt, at, by, byName}). r, w trống thì theo giá xưởng; "Dùng lại giá xưởng" xóa bản ghi. Ai đổi: Admin, Chủ shop mọi chi nhánh; nhân viên chi nhánh có quyền `b_price` "Đổi giá bán ở chi nhánh" chỉ chi nhánh mình (mặc định bật cho Bán hàng, Thủ kho; tài khoản cũ chưa có ô quyền này thì theo `s_out`). Cần mật mã, lý do, vào Lịch sử chỉnh sửa. Server: 403 khi nơi khác hoặc thiếu quyền, 400 khi giá không phải số nguyên ≥ 0, chi nhánh hoặc mã không có. Đổi mã hàng thì giá đi theo mã mới.

**Quy tắc**

- BR-PH-01. Dòng phải đúng mã, màu, size có trong mã: "Không có mã “X”", "Mã X không có màu “Y”", "Mã X không có size “Z”", "Chưa chọn mã/màu/size".
- BR-PH-02. Không lưu phiếu tổng SL = 0.
- BR-PH-03. **Bán vượt tồn: cảnh báo, cho phép** — "⚠ Vượt tồn: … còn H, bán N → kho sẽ âm D"; khi xác nhận hỏi "Bán vượt số lượng tồn kho … Kho sẽ bị âm. Vẫn bán?" (đã chốt, Q2).
- BR-PH-04. **Trả NCC vượt tồn: chặn** — "Chỉ còn N cái <màu> <size>".
- BR-PH-05 (sửa ở CR-047). Phiếu bán, nhập, trả, sắp hàng, chuyển, trở hàng ở cửa hàng chính và chi nhánh **luôn hiện đủ mọi ô màu × size**, ghi đúng size. Màu đã chia size thì trừ, cộng đúng size đó. Màu còn để ở SL tổng (kể cả đang âm) thì phiếu vẫn ghi size nhưng tồn trừ, cộng hết vào SL tổng. Màu chưa có hàng thì tính theo size. Ô SL tổng luôn hiện (CR-093): gõ size thì ô này khóa và hiện số cộng (chỉ để xem, không ghi vào phiếu); gõ ô này thì các size khóa; màu đã chia size trong kho thì ô này chỉ để xem. Muốn chia size: Sửa số tồn. Sửa số tồn, Kiểm kê, nhập kho từ sản xuất và tồn đầu kỳ giữ luật cũ: mỗi màu ở SL tổng hoặc chia size, không cả hai (`local/sltong.mjs`).
- BR-PH-06 (sửa ở CR-047). Dòng phiếu ghi `z0` = số đã trừ, cộng vào SL tổng ở nơi lập phiếu, `z1` = ở nơi nhận (phiếu chuyển). Hủy, sửa phiếu trả lại đúng chỗ đã trừ. Dòng không có `z0`, `z1` đọc như phiếu cũ.
- BR-PH-19 (CR-047). Ô số lượng có nút −, + ở mọi phiếu bán, nhập, sắp hàng. Tồn đổi ở máy khác chỉ cập nhật số còn, không vẽ lại ô đang gõ. Mở phiếu sắp hàng của nhân viên để duyệt thì số đã điền giữ nguyên. Vượt tồn ghi "còn H, vượt N".
- BR-PH-07. Biến động tồn: in +1 · out −1 · rets −1 · ret +1 nếu restock, 0 nếu không · adj +1 (qty mang dấu).
- BR-PH-08. Tiền phiếu `amt = Σ qty × unit`; `out` + `reason=other` tính 0 đ.
- BR-PH-09. Giá vốn bình quân gia quyền (chỉ dòng `in` có unit > 0, qty > 0), áp khi tạo, sửa (trừ cũ cộng mới), hủy (dấu −):
  - S = max(0, tổng tồn của mã trước thay đổi), c0 = cost hiện tại.
  - S + dq > 0: `cost = round((S·c0 + Σqty·unit) / (S + dq))`; S ≤ 0 và dq > 0: `cost = round(Σqty·unit / dq)`.
  - Hoàn tác về đúng giá trước nếu khớp `costPrev`. Mã có `costLock` không cập nhật.
- BR-PH-10. Ghi tồn có khóa theo mã (TTL 3 giây, thử 10 lần, cách 350–650 ms). Khóa màu/size không còn trong mã bị bỏ qua.
- BR-PH-11. Thanh toán đi kèm: `payments {partner, amount=paid, method, dir: out/rets → 'in', in/ret → 'out', move: id}`.
- BR-PH-12. Bán dưới giá thành: ô giá viền đỏ "Dưới giá thành X"; khi lưu hỏi "Giá bán thấp hơn giá thành" → "Vẫn bán". Bán thanh lý được phép.
- BR-PH-17. **Phiếu đủ thông tin mới lưu được** (CR-017). Áp cho `moves` bán, nhập, khách trả, trả NCC và `bmoves` bán, khách trả: mỗi dòng có mã, màu, size (hoặc SL tổng), số lượng > 0 và giá > 0. Mã không chia màu, size thì được để trống phần đó. Màn kiểm tra khóa nút, ghi từng dòng thiếu, bấm vào thì tới ô đó, có ô "Giá cho cả mã" chỉ điền các dòng chưa có giá. Server từ chối (422) bằng cùng một luật `local/slipcheck.mjs`. Sửa phiếu cũ mà loại và dòng hàng không đổi (chỉ đổi ghi chú, khách, tiền trả) thì không xét; đổi dòng hàng thì phải đủ. Sửa phiếu nhập ban đầu vẫn giữ là nhập ban đầu, giá được để 0. Trang chưa tải đủ phần kiểm tra thì không cho lưu, báo tải lại trang.
- BR-PH-17b (CR-064). Mua NVL, nhập vải phải có đơn giá > 0; trả NCC, bán lại vải, NVL phải có số tiền > 0. Server trả 422. Phiếu cũ đã thiếu giá vẫn sửa phần khác được, nằm ở "Phiếu còn thiếu thông tin".
  - Giá 0 được: `reason` init, prod; kiểm kê; phiếu chuyển nội bộ chi nhánh; thanh lý, cho hàng hỏng; "Xuất khác" (bắt buộc ghi chú).
  - Phiếu cũ còn thiếu: sửa phần khác được, đổi dòng hàng thì phải điền đủ; vẫn khôi phục được sau khi hủy.
- BR-PH-18. **Phiếu còn thiếu thông tin** (Cài đặt, và thanh báo ở trang chủ): Admin, Chủ shop xem các phiếu đã lưu còn thiếu giá, màu, số lượng, lọc theo ngày phiếu, mở để sửa. App không tự điền giá.
- BR-PH-23. **Bảng chọn số lượng trên điện thoại** (CR-052, thay cách xếp của CR-017): cột trái là tên màu, mỗi size một cột, + và − trên ô nhập. Hơn 5 cột thì size xuống dòng, không bao giờ vuốt ngang.
- BR-PH-24. **Giá bán chung cạnh mã** (CR-052) ở màn chọn số lượng, cửa hàng chính và chi nhánh. Tự điền theo CR-008: giá đã bán cho khách đó tại nơi này, rồi giá niêm yết theo loại khách; chưa có giá niêm yết thì giá bán gần nhất của mã tại nơi này. Sửa giá chung thì áp cho mọi dòng của mã; giá sửa riêng từng màu ở bước sau được giữ cho tới khi gõ lại giá chung. Ở chi nhánh, giá riêng của màu thắng giá chung. Không có `s_price` thì chỉ xem.
- BR-PH-22. **Sửa giá trong chi nhánh** (CR-055): mở mã hàng trong chi nhánh chỉ có nút Sửa giá bán (giá lẻ, giá buôn riêng, nhóm `bprice`), cần quyền Đổi giá bán ở chi nhánh đó. Ô điền sẵn giá đang áp; lưu đúng giá mặc định thì chi nhánh theo giá cửa hàng chính. Không hiện giá vốn, màu, size.
- BR-PH-25 (CR-107). **Câu báo trước khi lưu bản sửa.** Mọi chỗ sửa phiếu hiện một câu nêu thay đổi, ví dụ "AO-01 Đen M 10 → 8 cái: khách Lan bớt nợ 1.000.000 đ, kho AO-01 Đen M +2." Đổi số lượng của cùng mã, màu, size thì chọn: bù trừ vào kho (mặc định), hoặc không bù kho và ghi phiếu điều chỉnh hao hụt, thừa thiếu (cần quyền `s_count`; ở chi nhánh cần thêm `s_out` hoặc `s_in`). Đổi sang mã, màu, size khác thì luôn bù kho. Phiếu NVL, vải chỉ có cách bù kho.
- BR-PH-26 (CR-107). Sửa, hủy, xóa phiếu hoặc lần trả thuộc ngày đã kết sổ đếm tiền: câu hỏi xác nhận nêu ngày đó đã kết sổ. Vẫn cho làm tiếp.

**User story**

- US-PH-01. Là nhân viên bán, tôi muốn bán và thu tiền ngay để công nợ đúng.
  - Given mã A Đen-M tồn 10, khách K nợ 0, When bán 3 cái giá 200.000, khách trả ngay 500.000 tiền mặt, Then tồn = 7, có `payments` 500.000 dir=in, công nợ K = 100.000.
- US-PH-02. Bán vượt tồn.
  - Given tồn 2, When bán 5 và chọn "Vẫn bán", Then lưu, tồn = −3. When chọn hủy, Then không lưu.
- US-PH-03. Nhập hàng cập nhật giá vốn.
  - Given tồn 10, giá vốn 100.000, When nhập 10 cái giá 120.000, Then giá vốn = 110.000.
- US-PH-04. Hai máy bán cùng lúc.
  - Given tồn 5, When máy A và B cùng bán 3 trong 1 giây, Then cả hai lưu theo thứ tự khóa và tồn cuối = −1 (vì bán âm được phép), không mất lượt ghi nào.
- US-PH-05. Trả NCC vượt tồn.
  - Given tồn 2, When trả NCC 3, Then báo "Chỉ còn 2 cái …" và không lưu.
- US-PH-06. Nhớ giá theo khách (CR-008).
  - Given A01 giá lẻ 200.000, Lan đã mua 180.000, When lập phiếu bán chọn Lan và A01, Then tự điền 180.000; chọn khách khác thì 200.000.
  - Given Lan mua ở xưởng 175.000, ở chi nhánh B 190.000, When bán ở B, Then 190.000; ở xưởng vẫn 175.000.
  - Given đổi giá lẻ A01 thành 220.000 sau lần Lan mua, When bán cho Lan, Then vẫn 175.000 kèm dòng cam "Giá lẻ đã đổi thành 220.000", bấm thì dùng 220.000.
- US-PH-07. Giá lẻ, giá buôn từng nơi (CR-008).
  - Given A01 giá lẻ 200.000, giá buôn 170.000, When bán cho khách buôn mới, Then 170.000; khách lẻ mới 200.000.
  - Given chi nhánh B đặt giá lẻ 230.000, When bán cho khách lẻ mới ở B, Then 230.000; ở xưởng và chi nhánh C vẫn 200.000; khách buôn ở B vẫn 170.000.
  - Given người của B, When gửi lệnh đổi giá của C lên server, Then bị từ chối (403).

## 1.5 Sửa phiếu, hủy phiếu

| Thao tác | Quyền và điều kiện | Kết quả |
| --- | --- | --- |
| Sửa phiếu | type ≠ adj; `canType(type)`; `o_edit`; là chủ hoặc người tạo; PIN. Phiếu `reason='prod'` bị chặn: "Phiếu này đến từ Hàng đang sản xuất, không sửa ở đây được…" | Tồn: trừ phần cũ, cộng phần mới; giá vốn tính lại; giữ `at`, `by`, thêm `editedAt/editedBy`. Nếu tổng tiền, hình thức, người hoặc chiều tiền đổi: xóa mọi thanh toán gắn phiếu, tạo 1 thanh toán mới. Báo "Đã sửa phiếu. Kho và công nợ đã tính lại theo số mới." |
| Hủy phiếu | `o_cancel`; PIN; hỏi "Hủy phiếu …? Số lượng sẽ được hoàn lại kho, khoản tiền đi kèm và công nợ của phiếu cũng bị xóa." | Đảo tồn và giá vốn (không cho âm; thiếu → "Không hủy được đơn này… kho không còn đủ để trừ lại"); xóa thanh toán gắn phiếu; xóa phiếu; ghi `logs {kind:'move', data:{move, pays}}` |

- US-PH-08. Given phiếu bán 3 cái đã thu 600.000, When sửa thành 2 cái giá 200.000 trả 400.000, Then tồn cộng lại 1, chỉ còn 1 thanh toán 400.000.
- US-PH-09. Given phiếu nhập 10 cái đã bán hết 8, When hủy phiếu nhập, Then báo không hủy được và không đổi gì.

## 1.6 Phiếu sắp hàng (`picks`)

**Mục đích.** Soạn trước hàng cho khách, không đổi tồn; bán xong chuyển thành phiếu bán.

| Trường | Kiểu | Ghi chú |
| --- | --- | --- |
| partner, reason | | |
| lines[] | {code, color, size, qty, unit?} | |
| note | string | "Ghi chú cho người xuất kho" |
| status | open / done | |
| moveId, doneAt, doneBy | | Khi bán xong |
| ship, br | | Khi tạo từ phiếu trở hàng; `br` → nút "Chuyển hàng sang chi nhánh" |
| pbr, bmove | | Phiếu do chi nhánh lập (`pbr`), xong thì ghi phiếu bán chi nhánh (`bmove`); không lẫn vào danh sách cửa hàng chính (`04` §4.1b) |

| Từ | Đến | Ai | Điều kiện |
| --- | --- | --- | --- |
| (mới) | open | s_pick; Nhân viên giao có quyền "Lập phiếu sắp hàng" (trang việc, không giá, CR-027) | Kho thiếu chỉ cảnh báo "kho hiện không đủ… Vẫn lưu được". Gửi tin vào Bàn giao |
| open | open (sửa) | người tạo, chủ hoặc s_out | Giữ đơn giá cũ |
| open | done | s_pickok (CR-031) | Lưu phiếu bán từ pick; mã đã xóa bị bỏ qua và báo. Hủy phiếu bán thì phiếu sắp hàng mở lại (CR-024) |
| open/done | (xóa) | người tạo hoặc o_cancel; Nhân viên giao chỉ hủy phiếu của mình khi còn open | Ghi log kind `pick` |

Phiếu còn open: trang chủ của Admin, Chủ shop và người có `s_out` (không thuộc chi nhánh) hiện thanh "Có N phiếu sắp hàng chờ duyệt", bấm vào mở danh sách Chờ chuyển (CR-027). Phiếu Nhân viên giao lập không có giá: khách đã có sẵn, giá tự điền theo CR-008, người duyệt xem lại, sửa giá nếu cần, ghi được chi phí phát sinh (shop chịu, vào chi phí như phí vận chuyển, không cộng nợ khách; CR-042) rồi lưu; lúc đó mới trừ kho, ghi công nợ theo giá vừa điền.

Phiếu đã giao cho Nhân viên giao (CR-012) đi theo luồng đơn giao ở `03` §3.8: không đếm ở thanh trên, trong phiếu có ô "Người giao hàng" để chọn, đổi, bỏ. Đơn đang chờ xác nhận cuối hoặc đang xin hủy thì phiếu bị khóa (server 409 khi sửa, xóa, bán), chỉ còn nút "Mở đơn giao". Trong lúc chờ giao, mã hàng hiện "Đang giữ cho phiếu: N", kho chưa trừ; bán vượt số còn lại sau khi giữ thì app hỏi lại.

Phiếu có chi nhánh nhận (`br`): bật công tắc Phiếu sắp hàng ở Cài đặt thì lưu là đi thẳng, phiếu thành `done` có `bmove`, `thang: 1` (CR-123, `04` BR-CH-13).

US-PK-01. Given pick 5 cái, When nhân viên có s_out mở và lưu bán, Then tồn giảm 5, pick `done` có `moveId`.

## 1.7 Đơn hàng và in

**Tách theo nơi (CR-110):** đầu màn có Cửa hàng chính, Chi nhánh, Xưởng; nơi nào không có hoặc không có quyền xem thì ẩn, chỉ còn một nơi thì ẩn cả hàng nút.

| Nơi | Loại đơn |
| --- | --- |
| Cửa hàng chính | Tất cả, Nhập, Bán / Xuất, Khách trả, Trả NCC, Sửa tồn, Sắp hàng chờ |
| Chi nhánh | Tất cả, Bán, Nhận từ kho tổng, Trả về kho tổng, Khách trả, Nhập NCC, Gửi lại xưởng, Nhập khác, Xuất khác; lọc từng chi nhánh khi có từ hai chi nhánh |
| Xưởng | Tất cả, Chờ cắt, từng công đoạn, Nhập kho, Hàng gửi sửa, Tồn đầu kỳ |

Loại chưa có phiếu nào thì không hiện. Phiếu nhập kho từ sản xuất nằm ở Xưởng, phiếu nhập NCC cho chi nhánh nằm ở Chi nhánh. Sắp hàng chờ và Chờ cắt là việc đang chờ nên hiện hết, không lọc theo ngày, không cộng vào Tất cả. Xuất PDF, Excel theo đúng nơi, loại đang xem.

**Danh sách đơn:** lọc ngày (Hôm nay, 7 ngày, 30 ngày, Tất cả, Chọn ngày), loại (Tất cả, Nhập, Bán / Xuất, Khách trả, Trả NCC, Sửa tồn), chữ (tên, SĐT, ghi chú, mã màu size), "Chỉ đơn còn nợ" (nợ theo phiếu > 0). Hiện tối đa 300 dòng.

**Màn đơn / hóa đơn:** phiếu bán lấy tiêu đề, số tài khoản, dòng cuối ở Thông tin cửa hàng, mặc định "PHIẾU TẠM TÍNH" (CR-084); phiếu khác theo tên mục trong Cài đặt hoặc mặc định ("PHIẾU NHẬP HÀNG"…); đơn giá chỉ hiện khi có `k_view`; chỗ ký khi xuất PDF.

**In:**

| Mẫu | Quy cách | Quyền |
| --- | --- | --- |
| Hóa đơn K80 / K58 / khổ khác, tem gói hàng (CR-103) | rộng 80 mm (288 px) / 58 mm (200 px); khổ khác: giấy cuộn 57 đến 110 mm, A7 đến A4, tem dán 40 × 30 đến 100 × 180 mm, hoặc tự nhập (rộng 30 đến 300 mm, dài 20 đến 450 mm); PDF hoặc PNG; nhớ lựa chọn trên máy | x_tem |
| Tem dán gói hàng 100 mm | người nhận; "Thu hộ (COD)" = phần còn nợ | x_tem |
| PDF danh sách đơn | #, Ngày giờ, Loại, Khách / NCC, Người làm, Mã hàng, SL, Tiền hàng, Đã trả, Còn nợ | x_pdf |

## 1.7b Kênh bán / chi phí phát sinh (CR-083)

Khung nhỏ trên phiếu bán (kho chính, chi nhánh), không có ở Xuất khác. Luật `local/kenhban.mjs`, `local/phidon.mjs`; màn hình `local/kamy-kenhban.js`.

| Trường trên phiếu | Ý nghĩa |
| --- | --- |
| kenh | Tên kênh ngoài Tại cửa hàng, Online. Ở kho chính kênh này đi kèm `reason: "online"` |
| disc | Tiền giảm cả đơn (đ), nhỏ hơn tiền hàng |
| lines[].unit0, unit | Giá gốc và giá sau khi chia phần giảm theo tiền hàng (có thể lẻ) |
| vcf, slf | Phí vận chuyển, hoa hồng: {car, fee, paid, method} |
| slr | Ở phiếu khách trả: hoa hồng trừ lại {car, amount, mv} |

- BR-KB-01. Phí và hoa hồng là shop chịu: vào chi phí ngày bán, không cộng vào tiền khách nợ. Chưa trả thì là nợ của đơn vị, của nhân viên sale.
- BR-KB-02. Tiền phiếu, doanh thu, lãi, công nợ khách tính theo giá sau giảm. Phiếu in và tin nhắn gửi khách ghi giá gốc, dòng Giảm giá, số phải trả; không ghi phí, hoa hồng.
- BR-KB-03. Tăng tiền giảm cần quyền sửa giá bán (`s_price`). Giá gần nhất của khách (CR-008) lấy theo giá gốc.
- BR-KB-04. Khách trả hàng hoàn theo giá gốc; chọn được giá sau giảm. Hoa hồng giữ nguyên; chọn được trừ lại, gợi ý = hoa hồng × tiền hàng trả ÷ tiền hàng của đơn bán gần nhất, sửa được.
- BR-KB-05. Hoa hồng trừ lại là khoản chi âm của ngày trả hàng. Người đó đã nhận đủ thì phần trừ là shop trả trước, bù vào lần trả sau.
- BR-KB-06. Nhân viên sale là bản ghi `carriers` có `kind: "sale"`, dùng chung luật nơi dùng, trả nợ, sửa trên bảng với đơn vị vận chuyển, không lẫn danh sách.
- BR-KB-07. Báo cáo theo kênh và theo nhân viên sale: số đơn, số cái, doanh thu, giảm giá, phí, hoa hồng. Doanh thu chưa trừ hàng khách trả.
- BR-KB-08. Hàng tặng (CR-085): `lines[].tang` là số cái tặng trong `qty` (1 đến qty), chỉ ở phiếu bán (trừ Xuất khác) và khách trả. Giá gốc ở `unit0`, `unit` = giá gốc × (qty − tang) ÷ qty, rồi mới chia giảm giá cả đơn. Tặng hết dòng thì `unit` 0 vẫn lưu được. Tồn, giá vốn tính theo `qty`. Tăng số tặng cần `s_price`.
- BR-KB-09. Khách lẻ trả thiếu (CR-085): người có `s_price` bấm Bớt thì phần thiếu cộng vào `disc`, sau đó phiếu đạt luật khách lẻ trả đủ (CR-033). Khách chưa trả đồng nào thì không có nút.
- BR-KB-10. Phiếu khách trả có `tang`: số cái đó về kho, không hoàn tiền.
- BR-KB-11. Hoa hồng đặt sẵn (CR-086): `carriers.hh` (0 đến 100, chỉ nhân viên sale). Chọn người có `hh` thì tiền hoa hồng = `hh`% × (tiền hàng giá gốc − hàng tặng − giảm giá cả đơn), làm tròn đồng, đổi theo hàng và giảm giá tới khi gõ tay. Phiếu chỉ lưu số tiền (`slf.fee`), sửa phiếu không tự tính lại.
