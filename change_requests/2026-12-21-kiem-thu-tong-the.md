# CR-024: Kiểm thử tổng thể vòng đời doanh nghiệp

- Ngày yêu cầu: 21/12/2026 (khách ghi là mục 20)
- Người yêu cầu: khách hàng, qua chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 8bbef44, ngày 21/12/2026 (phần lỗi nghiêm trọng, đã lên trang dev 22/12/2026); phần còn lại mục 1–7: Đã merge vào dev — commit 0555973, ngày 22/12/2026

## Yêu cầu (nguyên văn)

> Chạy lại tất cả mọi thứ, với đầy đủ mọi phát sinh của 1 doanh nghiệp phải trải qua, nêu ra các lỗi va các vấn đề cần điều chỉnh trước khi xử lý, nhưng lỗi sai nghiêm trọng tự động xử lý rồi báo cáo lại

## Đã kiểm

- Bốn kịch bản dài mới (TT-01 đến TT-04) đi qua giao diện thật, sau mỗi bước đối chiếu quỹ, tồn, nợ, giá vốn, lãi, vốn. Cách soi: Vốn thực tế trừ vốn ban đầu phải bằng lãi ròng.
- 15 loại phiếu tạo rồi hủy: số về như cũ. 14 loại khôi phục (trừ hoàn thiện, không có nút khôi phục): số về như lúc tạo.
- Chạy lại toàn bộ ca cũ, trừ ba ca bố cục BCUC-360, 390, 1440 cần dữ liệu demo.

## Đã sửa (lỗi nghiêm trọng)

| Lỗi | Hậu quả | Nay | Ca kiểm |
|---|---|---|---|
| Hai máy bán cùng mã cách nhau vài giây | Máy bán trước hiện tồn cũ cho tới lần mã đó thay đổi tiếp | Hiện đúng ngay | DT-06, DT-08, DT-09 |
| Hai máy cùng mở form sửa một mã hoặc một khách | Người lưu sau đè mất giá, số điện thoại máy kia vừa sửa | Ô không đổi thì giữ số mới của máy kia | DT-03, DT-07 |
| Khôi phục phiếu mua NVL đã xóa | Máy đó hiện nợ NCC gấp đôi tới khi tải lại (dữ liệu lưu vẫn đúng) | Đúng một lần | NVL-11 |
| Xóa phiếu gửi lại xưởng khi xưởng đã trả hàng về kho | Hàng tăng khống, xưởng giữ số âm | Không cho xóa, báo rõ lý do | CNH-14 |
| Xóa phiếu đó ở màn Sản xuất | Hàng mất ở cả chi nhánh lẫn xưởng | Chỉ xóa được ở phiếu chi nhánh | CNH-17 |
| Kết sổ ghi tiền đền của xưởng là tiền chi | Kết sổ lệch tiền thật trong két | Không ghi, khớp Tồn quỹ | KS-02 |

Không đổi công thức tồn kho, giá vốn, công nợ, tồn quỹ, lãi lỗ.

## Cần chọn trước khi làm

Ảnh hưởng tiền, lãi:

1. Hàng chi nhánh gửi lại xưởng, khi về kho có giá vốn 0 đ. Thử 4 cái giá 90.000: vốn hụt 360.000, sau này bán ra lãi cao hơn thật đúng số đó. Đề xuất: giữ giá vốn cũ, cộng thêm tiền công sửa.
2. Tiền bán thanh lý hàng hỏng không vào Tồn quỹ (LỆCH-03), và chỉ tính lãi ở Tổng quan, tab Báo cáo không tính. Đề xuất: vào quỹ và vào lãi ở cả hai nơi.
3. Chi nhánh trả hàng hỏng về kho tổng: vốn giảm nhưng lãi không giảm. Đề xuất: ghi hao hụt, bán thanh lý được bao nhiêu thì cộng lại.
4. Chi đầu tư làm Vốn thực tế giảm đúng số đó, chi phí chưa trả không nằm trong nợ. Đề xuất: hiện thêm hai dòng này ở Vốn thực tế.
5. Chi nhánh "Nhập khác" làm tăng vốn mà không ghi lãi hay vốn góp. Đề xuất: tính như kiểm kê thừa ở kho tổng.

Phiếu bị kẹt, thiếu cảnh báo (không sai tiền):

6. CAT-02: xóa phiếu báo cắt, phiếu cắt vẫn "Đã cắt".
7. PK-02: hủy phiếu bán, phiếu sắp hàng vẫn "đã bán xong".
8. TH-02: xóa phiếu sắp hàng, phiếu trở hàng vẫn "Đã chia hết".
9. CN-12: hủy đơn mà khách đã trả tiền riêng, không báo khách sẽ dư tiền.
10. CT-01: sửa phiếu bán thì không mở được ảnh chuyển khoản cũ từ phiếu.
11. MM-10: mất mạng không có thông báo.
12. SL-03: mở Cài đặt từ Kho không thấy bản sao lưu.

Quyền nhân viên:

13. NV-02, 05, 06: Bán hàng xem được giá vốn; gọi thẳng server vẫn ghi được giá vốn, khoản vốn, xóa khoản thu; máy nhân viên nhận cả lương, thu chi.
14. NV-12: nhân viên có quyền sản xuất không lưu được công đoạn mới.

Phát sinh chưa có chỗ ghi (app không có mục riêng):

15. Chuyển tiền giữa tiền mặt và tài khoản; chủ rút vốn, chia lãi; vay và trả nợ vay; tạm ứng lương; khách đặt cọc; giảm giá cả đơn.

## Khách trả lời (22/12/2026)

Chủ dự án chuyển lại; số mục theo bản báo cáo gửi khách (8 mục).

> 1 hàng gửi sang chi nhánh mặc định là giá 0 đồng đây là hàng chung chuyển nội bộ, cho nên hàng khi gửi lại xưởng vẫn là 0 đồng, giá vốn của cửa hàng chính và chi nhánh giống nhau theo nhau rồi sẽ không ảnh hưởng nếu chưa điều chỉnh thì điều chỉnh lại
> 2. Tiền bán thanh lý hỏng vẫn vào tồn quỹ và báo cáo âm trừ vào lãi suất cũng như lợi nhuận tổng, ví dụ lợi nhuận tổng 100tr bán thanh lý thấp hơn giá vốn 20 tr lơi nhuận tổng còn 80tr
> 3. Chi nhanh trả hàng hỏng về kho tăng số lượng kho lên, nếu là hàng hỏng thì và khi vực hàng hỏng chờ bán thanh lý, lúc nào bán đi mới tính đến như ý 2
> 4. Ok
> 5. Huỷ xoá phiếu sau đều phải báo cáo lại để xác nhận rồi, bên quyết định là xác nhận cuối cùng của đơn hàng lúc này giá trị mọi thứ sẽ ở đúng vị trí của phiếu
> 6. Ok tất cả các tính huống trên cho tôi 1 gợi ý cảnh báo ở mục cài đặt để kiểm tra
> 7. Cái này ở mục uỷ quyền se tích vào để bật tắt quyền này, kiểm trả lỗi không lưu được công đoạn mới thì xử lý hợp lý
> 8. Thêm 1 mục (rút tiền) ở mục báo cáo … (tách thành CR-025)

## Phần còn lại (mục 1–7): đã làm 22/12/2026, kế hoạch `docs/superpowers/plans/2026-12-22-cr024-cr025-cr029.md`

| Mục | Làm gì | Đổi số liệu |
|---|---|---|
| 1 | Chuyển hàng nội bộ vẫn 0 đ. Hàng chi nhánh gửi lại xưởng mang theo giá vốn đang có, về kho đúng giá đó, cộng tiền công sửa nếu có ghi. Tính lại cho cả phiếu cũ. | Giá vốn hàng gửi xưởng: từ 0 đ thành giá vốn thật; lãi các đơn đã bán hàng đó giảm đúng số này |
| 2 | Tiền bán thanh lý vào Tồn quỹ và Kết sổ. Lãi lỗ thanh lý = tiền bán − giá vốn hàng hỏng, hiện ở cả Tổng quan và tab Báo cáo. | Tồn quỹ tăng thêm tiền thanh lý; tab Báo cáo khớp Tổng quan |
| 3 | Chi nhánh trả hàng tốt: cộng kho tổng (như nay). Trả hàng hỏng: vào mục hàng hỏng chờ thanh lý, giữ giá vốn trong Vốn thực tế, bán đi mới tính lãi lỗ như mục 2. | Hết lệch: vốn giảm mà lãi không giảm |
| 4 | Màn Vốn thực tế hiện rõ: đã chi đầu tư, chi phí chưa trả, hàng "Nhập khác" ở chi nhánh. | Không đổi số, chỉ hiện giải thích |
| 5 | Xóa, hủy phiếu sau thì hỏi rõ phiếu trước sẽ ra sao; đồng ý thì phiếu trước về đúng trạng thái: phiếu cắt về Chờ cắt, phiếu sắp hàng mở lại, phiếu trở hàng trả lại số đã chia. | Không đổi tiền |
| 6 | Sửa bốn chỗ: báo mất mạng, báo trước khi hủy đơn khách đã trả tiền riêng, ảnh chuyển khoản đi theo khi sửa phiếu, mở Cài đặt từ đâu cũng thấy sao lưu. Thêm mục "Cần kiểm tra" trong Cài đặt: khách đang dư tiền vì đơn đã hủy, khoản thu có ảnh mà không còn phiếu, phiếu cắt, sắp hàng, trở hàng kẹt trạng thái, lần sao lưu gần nhất, tình trạng kết nối. | Không đổi tiền |
| 7 | Quyền tích ở màn Nhân viên áp cho cả Bán hàng, Thủ kho, chặn ở server như Chủ shop (CR-023): không có "Xem giá vốn" thì không thấy giá vốn và server không gửi giá vốn xuống. Sửa lỗi người có quyền sản xuất không lưu được công đoạn. | Không đổi tiền |

## Đã đổi (phần còn lại, 22/12/2026)

| Mục | Đã làm | Kiểm bằng |
|---|---|---|
| 1 | Nhóm `wsh_gia_von`: phiếu gửi xưởng ghi giá vốn FIFO theo mã, màu; phiếu sản xuất nối với nó lấy làm giá nền; `rcBuild` tính lại tới khi ổn định (tối đa 4 vòng), áp cả phiếu cũ | TT-05 |
| 2 | Nhóm `hang_hong_thanh_ly`: kho hàng hỏng (D) theo lớp FIFO; thanh lý lấy ra từ D, doanh thu cộng tiền bán, giá vốn cộng giá vốn lớp lấy ra; Tồn quỹ, Kết sổ cộng tiền (tiền mặt vì màn thanh lý chưa có ô chọn cách trả) | TT-06 (cả tab Báo cáo), TT-07 |
| 3 | Chi nhánh trả hàng hỏng vào D với giá vốn, không cộng kho tổng; Vốn thực tế có dòng "Hàng hỏng chờ thanh lý". Hàng hỏng ở hoàn thiện vẫn tính lỗ lúc báo hỏng (khách chưa trả lời câu 1), vào D với giá 0 | TT-06, TT-08 |
| 4 | Nhóm `von_giai_thich`: mục "Vì sao So với vốn ban đầu khác lãi" | TT-08 |
| 5 | Nhóm `huy_phieu_sau`: xóa phiếu sản xuất có dòng cắt → phiếu cắt về Chờ cắt; hủy phiếu bán → phiếu sắp hàng mở lại; xóa phiếu sắp hàng đã chia → trở hàng trả lại số đã chia. Hỏi rõ trước | CT-, PK-, TH- |
| 6 | Thanh đỏ báo mất mạng (shim); nhóm `canh_bao_sot` (báo khách sẽ dư tiền khi hủy, ảnh chuyển khoản đi theo khi sửa phiếu, sao lưu hiện từ mọi đường vào Cài đặt); nhóm `can_kiem_tra` + `kpCanKT` (mục Cần kiểm tra ở Cài đặt, có nút sửa) | CN-12, CT-01, SL-03, CS-03 |
| 7 | `rightcheck` áp cho mọi nhân viên; giá vốn mã chỉ đổi khi nhập hàng, sửa mã, sản xuất, giá thành, hủy phiếu; lưu công đoạn cần `m_edit`; nhân viên không lập phiếu không nhận thu chi, vốn, giá vốn; chi tiết mã chỉ hiện giá vốn khi có "Xem giá vốn" (nhóm `an_gia_von`) | `test/rightcheck.test.mjs`, `test/rights-api.test.mjs`, NV-02, 05, 06, 12 |

Còn giới hạn: Bán hàng, Thủ kho có lập phiếu vẫn nhận giá vốn mã trong dữ liệu (app cần để tính giá vốn dòng phiếu và giá vốn bình quân khi nhập); chỉ ẩn trên màn hình. Khôi phục một đơn đã hủy không tự đánh dấu lại phiếu sắp hàng là xong. Ô "Tổng tài sản" ở Tổng quan đầu tư chưa cộng hàng hỏng chờ thanh lý.

## Khách trả lời thêm 22/12/2026: hàng hỏng ở xưởng (đã làm, xem Đã đổi bên dưới)

Khách chọn **cách B**: hàng hỏng ở xưởng cũng chờ bán thanh lý mới tính lãi lỗ, giống chi nhánh.

Cần sửa phần đã làm ở mục 2, 3 (đang trừ lỗ lúc báo hỏng):
- Hàng hỏng ở xưởng (LOSS ở hoàn thiện và các công đoạn được tính là hàng hỏng chờ xử lý) không trừ vào lãi lúc báo hỏng nữa, vào kho hàng hỏng với giá vốn của hàng lúc đó; Vốn thực tế giữ giá trị này ở dòng "Hàng hỏng chờ thanh lý".
- Tiền xưởng đền vẫn ghi như nay.
- Bán thanh lý, từ thiện: lúc đó mới tính lãi lỗ = tiền bán − giá vốn lớp hàng hỏng lấy ra.
- Ảnh hưởng số liệu: lãi các kỳ có hàng hỏng chờ thanh lý tăng đúng giá trị hàng hỏng đó, đến lúc thanh lý mới giảm lại. Phiếu cũ tính lại theo cách mới.
- Trạng thái dev: Đã merge vào dev — commit 257da87, ngày 22/12/2026

### Đã đổi (hàng hỏng ở xưởng, 22/12/2026)

- Nhóm `hong_xuong_cho_tl`: LOSS ở hoàn thiện vào kho hàng hỏng với giá vốn lô trừ tiền xưởng đền (chia theo giá trị các dòng hỏng, không âm); `f14ProdLoss` bỏ qua phiếu hoàn thiện nên lúc báo hỏng lãi không đổi; lãi lỗ tính khi bán thanh lý. Phiếu cũ tự tính lại. Công đoạn khác giữ cách cũ.
- Test: TT-07 (sửa kỳ vọng), TT-09, TT-10 ở `test/ui/t-tongthe.mjs`.
- Giá vốn FIFO (`rcBuild`) tính lỗi thì hàng hỏng ở hoàn thiện quay về tính hao hụt sản xuất như cũ, không mất khỏi cả hai nơi (TT-11).
