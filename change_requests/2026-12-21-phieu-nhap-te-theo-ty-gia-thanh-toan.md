# CR-022: Phiếu nhập bằng tệ, giá vốn theo tỷ giá thực trả

- Ngày yêu cầu: 21/12/2026 (ý thứ ba của yêu cầu khách đánh số "19")
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/03` mục 3.6, `01` mục 1.4, `05` mục 5.4 sau khi duyệt)
- Trạng thái dev: **Chưa làm**, đợt 4, sau CR-021 (chưa merge vào dev). Khách đã chốt câu 22.1 ngày 21/12/2026, chờ duyệt kế hoạch
- Liên quan: CR-021 (bắt buộc nhà cung cấp, trả trước), CR-008 (giá bán theo khách), CR-006 (giá lần mua đầu của tồn đầu kỳ)

## Yêu cầu (nguyên văn)

> cước phiếu nhập tệ đổi theo tỷ giá mỗi lần thanh toán tiền cho nhà cung cấp, nhưng vẫn theo trên phiếu để biết giá trị gốc của mặt hàng mình mua, và biết thực tế sản phẩm của mình khi nhập về là bao nhiêu tiền để biết được giá vốn để bán hàng tránh bán thấp hơn giá vốn

(Nguyên văn đầy đủ ở CR-021.)

Trả lời câu 22.1, ngày 21/12/2026:

> Làm theo A, và B nhưng không cần báo cáo, tự thay đổi lợi nhuận, tự thay đổi và cập nhập giá vốn hàng ngày, vì giá mọi thứ, cũng như giá tệ cập nhập khác nhau theo từng đợt thah toán

## Cách hiểu

- Phiếu nhập bằng tệ giữ nguyên số tệ và tỷ giá lúc nhập, để biết giá gốc.
- Mỗi lần trả tiền có tỷ giá riêng của ngày trả.
- Giá vốn cuối cùng là số đồng **thực sự đã trả** cộng cước, chia cho số lượng.

## Hiện tại

- Chỉ phiếu **nhập vải** có giá tệ, tỷ giá và cước theo kg. Phiếu lưu lại các số này.
- Phiếu mua NVL và nhập hàng hóa chỉ có tiền đồng.
- Trả nhà cung cấp chỉ nhập số đồng, không có tỷ giá. Nợ tính bằng đồng theo tỷ giá lúc nhập, nên tỷ giá đổi thì nợ và giá vốn đều lệch so với thực trả.

## Sau khi đổi

1. Phiếu nhập vải, NVL, hàng hóa chọn được **đồng** hoặc **tệ**. Chọn tệ thì điền giá tệ và tỷ giá, app hiện luôn số đồng.
2. Cước ghi riêng, chọn được đồng hoặc tệ. Cước ghi bằng tệ cũng đổi theo tỷ giá lúc trả.
3. Nợ của phiếu tệ theo dõi bằng **tệ**, kèm số đồng tạm tính theo tỷ giá trên phiếu.
4. Khi trả tiền: nhập số tệ và tỷ giá hôm đó, app tính ra số đồng trừ Tồn quỹ. Trả nhiều lần, mỗi lần một tỷ giá. Tiền trừ vào phiếu cũ nhất trước, như hiện nay.
5. Phiếu hiện hai dòng: **Giá gốc** (tệ, tỷ giá trên phiếu, không bao giờ đổi) và **Thực tế** (phần đã trả theo tỷ giá đã trả, phần chưa trả tạm tính theo tỷ giá trên phiếu).
6. Trả trước bằng tệ thì giữ tỷ giá lúc trả và dùng cho phiếu mua sau.
7. Mỗi lần trả tiền, sửa hoặc xóa lần trả: app tự tính lại giá vốn **cả lô**, gồm hàng còn trong kho và hàng đã bán. Lãi của các đơn đã bán từ lô đó đổi theo, ở đúng ngày bán. Không có dòng "Chênh lệch tỷ giá", không có báo cáo riêng, không phải bấm gì thêm.
8. Khi bán: giá bán thấp hơn giá vốn thực tế thì dòng đó hiện cảnh báo đỏ. Chỉ cảnh báo, không chặn, và chỉ hiện với người được xem giá vốn.

### Ví dụ

Mua 100 m vải, 1.000 tệ, tỷ giá trên phiếu 3.500, cước 500.000 đ.

| Lúc | Tiền vải | Cước | Giá vốn 1 m |
| --- | --- | --- | --- |
| Nhập về, chưa trả | 1.000 × 3.500 = 3.500.000 | 500.000 | 40.000 |
| Trả 400 tệ, tỷ giá 3.600 | 1.440.000 + 600 × 3.500 = 3.540.000 | 500.000 | 40.400 |
| Trả nốt 600 tệ, tỷ giá 3.550 | 1.440.000 + 2.130.000 = 3.570.000 | 500.000 | **40.700** |

Giá gốc trên phiếu vẫn ghi 1.000 tệ, tỷ giá 3.500.

## Ảnh hưởng số liệu

**CR này đổi giá vốn** của lô nhập bằng tệ khi trả tiền ở tỷ giá khác. Tồn quỹ trừ đúng số đồng thực trả. Lãi của những ngày đã bán hàng thuộc lô đó cũng đổi theo, kể cả tháng trước (khách đã chọn). Phiếu bằng đồng và phiếu tệ cũ đã trả đủ không đổi.

## Khách đã chốt

| Câu | Nội dung | Chốt |
| --- | --- | --- |
| 22.1 | Trả tiền ở tỷ giá khác khi một phần hàng của lô đã bán | Tính lại giá vốn cả lô, cả hàng còn lại lẫn hàng đã bán; lãi tự đổi theo; không cần dòng hay báo cáo chênh lệch tỷ giá (21/12/2026) |

## Điều kiện nghiệm thu

1. Làm đúng ví dụ trên cho vải, NVL và hàng hóa: ra đúng số ở từng bước.
2. Trả đủ số tệ: phiếu hết nợ, dù tổng đồng khác lúc nhập.
3. Tồn quỹ giảm đúng 3.570.000 cộng cước đã trả.
4. Xóa một lần trả: giá vốn, nợ và Tồn quỹ về như trước lần trả đó.
5. Vốn thực tế trừ Vốn ban đầu chỉ đổi đúng bằng phần chênh tỷ giá của hàng đã bán, không có khoản nào mất hoặc bị tính hai lần.
6. Lô 100 cái, đã bán 40 cái hôm trước, hôm nay trả tiền làm giá vốn tăng 700 đ một cái: lãi của ngày bán giảm 28.000 đ, giá trị tồn của 60 cái còn lại tăng 42.000 đ, ngày trả tiền không có dòng lãi lỗ nào thêm.
7. Phiếu bằng đồng: mọi số trước và sau cập nhật bằng nhau.
8. Bán thấp hơn giá vốn thực tế: có cảnh báo; người không được xem giá vốn không thấy số giá vốn.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Áp dụng cho | Vải, NVL, hàng hóa | Khách nêu cả ba loại ở cùng yêu cầu |
| Bán thấp hơn giá vốn | Cảnh báo, không chặn | Có lúc shop cố ý xả hàng |
| Loại tiền khác | Chỉ tệ | Khách chỉ nhắc tệ |
| Tỷ giá | Người dùng tự nhập, app điền sẵn tỷ giá lần gần nhất | Tỷ giá đổi tiền thực tế khác tỷ giá ngân hàng |

## Đã làm (23/12/2026)

- Luật phân bổ ở `local/tygia.mjs`, tính lại ở `local/tygialo.mjs` (server), màn hình ở `local/kamy-tygia.js`. Test `test/tygia.test.mjs`, giao diện NT-01…NT-07 (đủ 8 điều kiện nghiệm thu).
- Phiếu vải tệ cũ dùng luôn được: số gốc lấy từ giá tệ, tỷ giá đã lưu. Phiếu nào số tiền không khớp giá tệ đã lưu thì giữ nguyên như phiếu đồng.

Tự chốt thêm:

| Điểm | Đã chọn |
| --- | --- |
| Trả bằng tiền đồng cho NCC đang nợ cả tệ lẫn đồng | Trừ nợ đồng trước, còn lại trừ phần tệ theo tỷ giá trên phiếu |
| Nút Thanh toán ở phiếu tệ | Mở màn Trả tiền nhà cung cấp; tiền trừ phiếu cũ nhất trước, không trừ riêng phiếu đang mở |
| Ô "Trả ngay" trên phiếu tệ | Ghi bằng đồng, theo tỷ giá trên phiếu. Trả ngay ở tỷ giá khác thì lưu phiếu chưa trả rồi vào Trả tiền NCC |
| Sai số tệ, tỷ giá của một lần trả | Xóa lần trả rồi ghi lại, không sửa thẳng |
| Cước nhiều dòng hàng | Chia theo tiền hàng từng dòng |
