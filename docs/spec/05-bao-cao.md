# 05 — Báo cáo

## 5.1 Kỳ báo cáo

- Màn Báo cáo: Hôm nay / 7 ngày (mặc định) / 30 ngày / Tất cả / Chọn ngày… (Từ, Đến). "7 ngày", "30 ngày" = [now − d × 86.400.000 ms, hiện tại]. Chọn ngày = 00:00 ngày đầu → 23:59:59,999 ngày cuối; nhập ngược tự đảo.
- Kết sổ, chi nhánh, sản xuất: Hôm nay / Hôm qua / 7 ngày / Tháng này / Tháng trước / Năm nay / Tất cả / Chọn ngày.
- Báo cáo cắt vải mặc định 30 ngày.

## 5.2 Quyền xem

| Phần | Cần |
| --- | --- |
| Menu Báo cáo | r_view |
| Doanh thu, thu chi, công nợ | + k_view |
| Lãi, hao hụt | + r_profit |
| Chi phí, lợi nhuận ròng, Vốn ban đầu, đầu kỳ | + r_profit + i_view |
| Tồn quỹ | r_profit + i_view + y_fund (CR-031) |
| Kết sổ cuối ngày | r_view + y_fund (CR-031) |
| Vốn thực tế | + k_view |
| Nút PDF | x_pdf |

## 5.3 Chỉ số và công thức (kho tổng, trong kỳ)

| Chỉ số | Công thức |
| --- | --- |
| Số cái bán | Σ qty phiếu out (store, online) − Σ qty phiếu ret; hiện tách cửa hàng / online / trả lại |
| Doanh thu (DT) | Σ qty × unit phiếu out (trừ other) − Σ qty × unit phiếu ret |
| Giá vốn (GV) | Σ qty × lcost phiếu out − Σ qty × lcost phiếu ret có restock; lcost từ FIFO (5.4), thiếu thì `line.cost` |
| Lãi gộp | DT − GV |
| Hao hụt (HH) | Σ qty × lcost phiếu out reason=other − Σ qty × lcost phiếu adj (kiểm thiếu làm HH tăng) |
| Chênh lệch trả hàng NCC (CR-063, chủ dự án chốt 26/12/2026) | Σ qty × (giá trả − lcost) phiếu rets + (số tiền − giá vốn) phiếu trả vải, NVL cho NCC. Trả cao hơn vốn là lãi, thấp hơn là lỗ; hủy, sửa phiếu thì đổi theo. Chỉ hiện khi khác 0, ở Báo cáo, Tổng quan, Kết sổ, dòng Cửa hàng chính của bảng từng nơi |
| Lợi nhuận sau hao hụt | DT − GV − HH + chênh lệch trả hàng NCC |
| Tiền thu kho tổng | Σ payments dir=in (tách TM/CK); Đã chi = Σ payments dir=out |
| Vốn trong kho | Σ tồn × `products.cost` |
| Khách đang nợ | Σ max(0, balance) của khách |
| Lãi gộp chi nhánh | Σ bmoves: DT − GV |
| Hao hụt sản xuất | Vải: dòng `use` có lý do "Hao hụt…"/"Bỏ đi…" × giá + Hàng lỗi: dòng LOSS × giá lô (hoặc đền/cái) − đền đã trừ (không âm) + chi nhánh xuất hỏng |
| Chi phí hoạt động | Σ capital kind=exp trong kỳ |
| Lãi ròng một chi nhánh (CR-009) | Lãi gộp CN − chi phí, lương của CN (`04` §4.2a) − giá vốn xuất khác (hỏng, tặng) |
| Lãi ròng cửa hàng chính (CR-009) | Lợi nhuận ròng của cả shop − lãi ròng các chi nhánh; bảng "Lãi ròng từng nơi" luôn cộng đúng bằng tổng |
| **Lợi nhuận ròng** | (DT − GV − HH + chênh lệch trả hàng NCC) + lãi gộp CN − HH CN − HH sản xuất − chi phí |
| Tổng thu (mọi nguồn) | payments in + bpays in + góp vốn + bán thanh lý hàng hỏng |
| Tổng chi | payments out + bpays out + mpay (trừ đền) + msupay + phần đã trả khi mua NVL + capital inv/exp đã trả + rút tiền + trả cước nhập vải |

Bảng "Hàng bán nhiều, bán ít" (Nhiều → ít / Ít → nhiều). "Lịch sử phiếu và thu chi": 100 dòng mới nhất. Nhóm hiển thị: 💰 Thu, chi tiền → 🛒 Bán được bao nhiêu → 💸 Chi phí và hao hụt → 📈 Lãi ("LÃI THẬT (lợi nhuận ròng)") → 🧾 Công nợ → 📦 Hàng và nguyên liệu còn giữ. Ba ô trên cùng: Tồn quỹ, Vốn ban đầu, Vốn thực tế.

## 5.4 Giá vốn FIFO (`rcBuild`)

1. Phân bổ vải/NVL thực dùng (`matmv use` theo mã) vào từng phiếu cắt theo số lượng.
2. Theo hàng qua từng xưởng theo thời gian; lô mang giá = giá kế thừa + tiền công phân bổ theo qty × wage + vật tư. Phiếu đầu kỳ ở xưởng (op `ot`, CR-006) mở lô với giá = `ov` / số lượng.
3. Hoàn thiện về kho → lô vào pool kho tổng.
4. Phiếu in: lô mới theo đơn giá. out, rets: lấy lô cũ nhất. ret: giá = giá bán gần nhất.
5. adj: chỉ phần chênh ròng theo màu vào/ra pool; đổi size cho nhau không đổi giá.
6. Mỗi chi nhánh một pool: in lấy từ kho tổng, back trả về kho tổng, xin dùng `cost`.
7. Sửa phiếu cũ (CR-063): dòng phiếu nhập bằng đồng luôn có `cost` = `unit`. Giá vốn mã chạy lại bình quân theo thứ tự phiếu (`giasua.mjs`), không cộng trừ thẳng tiền phiếu vào số còn lại. Sửa giá, xóa, khôi phục phiếu mua vải, NVL thì giá trên phiếu dùng và `mprod.fbal` đổi theo (`giasualo.mjs`).

Tính lại toàn bộ mỗi lần xem. Người làm phải giữ nguyên logic và đối chiếu số trên dữ liệu thật (R3).

## 5.5 Tồn quỹ, Vốn ban đầu, Vốn thực tế

- **Tồn quỹ** (cộng dồn từ đầu đến hết kỳ, tách tiền mặt = `method cash`, ngân hàng = khác, bỏ `status deleted`) = tồn quỹ đầu kỳ + Tổng thu − Tổng chi. Bấm ra chi tiết theo nguồn: Khách trả tiền, Trả NCC, Thu/Chi chi nhánh, Trả tiền công xưởng, Trả nợ NCC vải NVL, Mua vải NVL, Góp vốn, Chi phí hoạt động, Chi đầu tư, Rút tiền, Trả cước nhập vải, Bán thanh lý hàng hỏng. Bán lại vải, NVL (CR-069). Tự bù (CR-036): đi theo thời gian (từng dòng tồn quỹ đầu kỳ ở đúng ngày ghi), bên nào xuống dưới 0 mà bên kia còn tiền thì phần thiếu tự trừ sang bên kia, tối đa số bên kia đang có; bên kia có tiền sau đó thì bù ngay lúc đó; tổng không đổi, không ghi phiếu nào; chi tiết có dòng "Tự trừ từ tài khoản bù tiền mặt" (hoặc ngược lại); Kết sổ ghi riêng dòng tự trừ, không cộng vào thu, chi (ô tiền mặt chênh lệch trong ngày có cộng phần tự trừ); lưu khoản chi vượt quỹ thì báo "Tiền mặt không đủ, đã trừ X đ từ tài khoản". Cả hai bên đều hết thì phần thiếu âm ở bên đã chọn → gợi ý ghi nhầm hình thức. Ô "giữ lại làm tiếp, không tính vào chi phí" = tồn NVL/vải × giá + vải thừa đổi/bán trong kỳ.
- **Ngày trừ quỹ (CR-076):** chi phí, đầu tư và phiếu mua vải, NVL trả sau trừ vào ngày trả, không phải ngày ghi; lãi lỗ vẫn theo ngày của khoản. Bản chốt sổ (`ksclose`) không tự đổi khi ghi bù, danh sách hiện thêm số trên sổ hiện nay.
- **Vốn ban đầu** = tồn quỹ đầu kỳ (TM + TK) + Σ `val` tồn đầu kỳ còn hiệu lực (gồm hàng đang ở xưởng, CR-006) + nợ đầu kỳ khách − nợ đầu kỳ NCC (hàng + vải/NVL) − nợ đầu kỳ xưởng + Σ capital kind=cap. Nút "+ Bổ sung vốn" → `capital {kind:'cap', cat:'Bổ sung vốn', vb:true}`, cộng Tồn quỹ.
- **Vốn thực tế** = Tồn quỹ + giá trị kho tổng + hàng đang chuyển + Σ giá trị chi nhánh (FIFO, lô mới nhất trước) + hàng đang sản xuất + NVL + vải + khách nợ + đã trả trước cho NCC hàng, NCC vải/NVL, xưởng (CR-021, mỗi nơi tính riêng: Σ max(0, số trả dư)). Nợ phải trả = NCC hàng + NCC vải/NVL + xưởng + khách trả trước, trả dư (Σ max(0, −dư) theo từng khách, từng nơi) + đơn vị vận chuyển (CR-014 B: Σ phí vận chuyển chưa trả). Trả dư cho người này không bù vào nợ người kia; trả hay nhận trước không làm đổi "Sau khi trả hết nợ". Sau khi trả nợ = Vốn thực tế − Nợ phải trả. Chênh lệch = Sau khi trả nợ − Vốn ban đầu.
- **Hàng đang giao khách** (CR-012) cộng chung vào dòng hàng đang chuyển, cùng cách tính.
- **Hàng đang chuyển** (CR-004) = giá trị FIFO của (kho tổng + đang chuyển) − giá trị FIFO kho tổng, nên Vốn thực tế không đổi trong lúc phiếu chuyển chờ xác nhận. Không có phiếu đang chuyển thì bằng 0. Tổng tài sản (Tổng quan đầu tư) cộng cùng số này; màn Tiền vốn trong kho và chi nhánh cộng số đang chuyển × giá vốn mã.

- **Rút tiền** (CR-025): `capital {kind:'draw'}` trừ Tồn quỹ (dòng "Rút tiền" ở chi tiết Tồn quỹ), vào tiền ra của Kết sổ, không phải chi phí nên không trừ lãi. Vốn thực tế giảm đúng số đã rút.
- **Hàng hỏng chờ thanh lý** (CR-024 mục 2, 3): chi nhánh trả hàng hỏng vào kho hàng hỏng giữ giá vốn (FIFO), nằm trong Vốn thực tế ở dòng "Hàng hỏng chờ thanh lý". Hàng hỏng ở hoàn thiện (khách trả lời 22/12/2026) không tính lỗ lúc báo hỏng: vào kho này với giá vốn lô trừ tiền xưởng đền (chia theo giá trị các dòng hỏng của phiếu, không âm); lãi lỗ tính lúc thanh lý. Bán thanh lý: tiền vào Tồn quỹ và Kết sổ (tiền mặt), doanh thu cộng tiền bán, giá vốn cộng giá vốn lớp hàng hỏng lấy ra (FIFO); như nhau ở Tổng quan và tab Báo cáo.
- **Vì sao So với vốn ban đầu khác lãi** (CR-024 mục 4): màn Vốn thực tế liệt kê các khoản làm Vốn thực tế đổi mà lãi không đổi: đã rút tiền, đã chi đầu tư, chi phí chưa trả (trừ phí vận chuyển chưa trả, đã nằm ở Nợ phải trả), hàng Nhập khác ở chi nhánh. Chỉ để đối chiếu.
- **Phí vận chuyển, công nợ đơn vị vận chuyển** (CR-014 B, `local/vanchuyen.mjs`): phí shop trả cho bên chở hàng, ghi ở phiếu chuyển hàng sang chi nhánh và phiếu trở hàng cho khách (không cộng vào tiền khách nợ). Mặc định Chưa thanh toán; ô Đã trả, nút Trả đủ; còn nợ thì bắt buộc chọn đơn vị vận chuyển (danh bạ `carriers`, tên không trùng). Ghi lúc phiếu hoàn tất: phiếu chuyển hàng lúc kho tổng xác nhận, phiếu trở cho khách lúc phiếu sắp hàng thành phiếu bán. Mỗi chuyến là khoản chi `capital {kind:'exp', trip, car}`: chi phí tính đủ theo ngày phiếu; Tồn quỹ chỉ trừ phần đã trả, theo ngày trả. Trả nợ ở màn Đơn vị vận chuyển (quyền `i_edit`, nhân viên chi nhánh chỉ xem): trừ vào chuyến cũ nhất trước, trả một phần thì tách khoản chi làm hai, không trả quá số nợ; mỗi lần trả ghi ở `carpay`, hủy lần trả cần mật mã và lý do. Hủy phiếu: xóa phần phí chưa trả và phần trả lúc ghi phiếu (phần này cộng lại Tồn quỹ); phần đã trả qua một lần trả ở `carpay` còn hiệu lực thì giữ là chi phí, để Tồn quỹ ngày đã qua không đổi (`tripDelIds`); báo trước khi xác nhận. Phí ghi trước CR-014 B giữ là đã trả; phí chuyển hàng tính vào chi phí của chi nhánh nhận (`04` BR-CPN-01). Phiếu chia cho nhiều khách (không chọn người nhận) không có ô phí.
- **Hoa hồng nhân viên sale** (CR-083, `01` 1.7b): khoản chi như phí vận chuyển, của nơi bán. Vốn thực tế có dòng Nhân viên sale, tính vào Tổng đang nợ; người nào âm vì bị trừ lại thì vào phần đã trả trước.
- **Cước nhập vải** (CR-041): nợ bên vận chuyển, cộng vào dòng Đơn vị vận chuyển của Vốn thực tế và Tổng đang nợ; tiền trả chỉ trừ Tồn quỹ (dòng Trả cước nhập vải), không vào chi phí, không vào lãi vì đã nằm trong giá vốn vải. Nợ nhà cung cấp vải, NVL bằng tệ hiện cả số tệ và số đồng tạm tính theo tỷ giá trên phiếu.
- **Hàng chi nhánh gửi lại xưởng** (CR-024 mục 1): phiếu `wsh` mang giá vốn đang có của hàng (FIFO chi nhánh); hàng về kho đúng giá đó cộng tiền công sửa nếu có. Tính lại cho cả phiếu cũ.

## 5.6 Báo cáo phụ

| Báo cáo | Người xem | Nội dung | Xuất |
| --- | --- | --- | --- |
| Kết sổ cuối ngày (📒, cả ở trang chủ) | r_view, y_fund | Tiền: thu/chi TM, CK, chênh lệch TM, tổng thu − tổng chi (góp vốn tính vào thu), chi tiết khoản chi; tiền đền của xưởng không phải tiền chi (CR-024). Hàng: số phiếu bán, số cái (trừ trả), DT, khách còn nợ từ phiếu bán trong ngày, bảng ≤ 30 mã. Chi nhánh hiện riêng. Lãi: gộp, HH, chi phí, ròng. Xem một ngày (CR-034): ô "Tiền mặt đếm được", hiện tiền mặt trên sổ cuối ngày và Thừa/Thiếu; "Chốt sổ ngày" lưu `ksclose/<YYYY-MM-DD>` {day, book, counted, diff, note, at, by, byName}, danh sách các ngày đã chốt; chênh lệch không sửa Tồn quỹ; sửa, xóa bản chốt cần mật mã và lý do; ghi cần k_pay, người không k_view không nhận dữ liệu này | PDF |
| Mã bán chạy sắp hết | r_view | Điều kiện: bán ≥ 10 cái/30 ngày và floor(tồn ÷ (bán30/30)) ≤ 15 ngày. Số nên cắt/nhập theo màu = ceil5(bán30 − tồn − đang sản xuất). Nút ✂️ Báo cắt (m_edit) / Nhập hàng. Huy hiệu ở Kho | PDF |
| Báo cáo cắt vải (✂️) | r_view (quyền thêm: chưa xác minh) | Mỗi lần báo cắt có số dư vải, theo vải × màu: lấy ra (Σ m đầu cây), cắt hết, thừa = lấy ra − cắt hết, đổi/bán, hao hụt, cộng tồn m lẻ = thừa − đổi/bán − hao hụt, thiếu, cây mất số, lý do. Lọc: Tất cả / Có thừa, thiếu / Cộng tồn / Đổi, bán / Hao hụt / Cây mất số; tìm không dấu | PDF, Excel (2 sheet: "Báo cáo cắt vải" 18 cột, "Ghi vải khác") |
| Giá thành | i_view | Giá thành = Σ định mức NVL × giá + Σ tiền công từng công đoạn (nhập tay hoặc bình quân đợt cắt mới nhất) + chi phí khác. Mã 🔒 dùng giá thành làm giá vốn. Giá thành theo đợt cắt; so sánh theo tháng ▲▼ | PDF |
| Cảnh báo bán dưới giá thành | — | Xem BR-PH-12 | — |
| Kho tổng và các chi nhánh | r_view | Tồn theo nơi (chi tiết cột: chưa xác minh) | — |
| Chứng từ CK | k_view | Xem `02` 2.5 | PDF, Excel |

US-BC-01. Given trong kỳ bán 10 cái giá 200.000, giá vốn FIFO 120.000, không trả hàng, không chi phí, When xem Báo cáo, Then DT = 2.000.000, GV = 1.200.000, lãi gộp = 800.000.
US-BC-02. Given cùng một bộ dữ liệu, When so Báo cáo 1 tháng giữa bản web và prototype, Then mọi ô trong 5.3 và 5.5 bằng nhau (M2).
