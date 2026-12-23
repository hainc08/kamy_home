# CR-007: Tìm mã thì hiện đủ số hàng đang ở từng khâu sản xuất

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.2, `03` mục 3.3 và 3.4 sau khi duyệt)
- Trạng thái dev: **Đã merge vào dev — commit 6bc3d05, ngày 23/12/2026**. Khách đã chốt ngày 20/12/2026, xem mục "Đã chốt với khách"
- Liên quan: CR-003, CR-011 (thợ cắt hoàn thành phiếu), CR-006 phần B (hàng đang sản xuất nhập đầu kỳ), phần C (bảng gợi ý mã ở trang chủ)

## Yêu cầu (nguyên văn)

> Khi gõ tìm mã khu vực này sẽ hiện thêm số lượng hàng ở phiếu cắt chưa được thợ cắt duyệt, và các mã hàng đã cắt chưa chuyên giao đi, các công đoạn có cầm hàng thì cũng hiển thị lên hết để người sản xuất biết chính xác tổng số lượng thực tế

## Cách hiểu

- "Khu vực này": khách xác nhận là **giao diện tìm kiếm**. Tìm và chọn một mã xong thì hiện đủ mã đó đang nằm ở những đâu, tức màn **chi tiết mã**. Ô Gõ mã hàng ở khu vực sản xuất có dòng gọn.
- "Phiếu cắt chưa được thợ cắt duyệt": phiếu cắt đang **Chờ cắt**, tức chưa xác nhận đã cắt.
- "Đã cắt chưa chuyển giao đi": hàng nằm ở **Phiếu cắt nháp**.

## Hiện tại

| Hàng đang ở đâu | Kết quả tìm và chi tiết mã ở trang chủ | Ô Gõ mã hàng ở khu sản xuất |
| --- | --- | --- |
| Phiếu cắt đang chờ cắt | **Không hiện** | Không hiện |
| Đã cắt, chưa giao đi | **Không hiện** | Không hiện |
| Các công đoạn đang cầm (in thêu, may, giặt, hoàn thiện…) | Có hiện | Không hiện |
| Kho chính | Có hiện | Không hiện |

Vì thiếu hai khoản đầu nên số "Đang sản xuất" của một mã thấp hơn thực tế. Người xem có thể cắt trùng.

## Sau khi đổi

Ví dụ khi tìm mã 8506:

```
8506 · Quần jean ống rộng
Kho chính               40
Chi nhánh               25
   Chi nhánh A          15
   Chi nhánh B          10
Đang chuyển             10
Đang làm               230
   Đã cắt, chưa giao    50  (!)
   Nhà may             100
   Giặt                 80
Tổng thực tế           305
Chờ cắt (chưa tính)    120
```

### Quy tắc

1. **Đang làm** = đã cắt chưa giao + tất cả công đoạn đang cầm, gồm cả công đoạn tự tạo.
2. **Tổng thực tế** = kho chính + các chi nhánh + đang chuyển (CR-004) + đang giao khách (CR-012) + đang làm. Đây là số hàng đã có thật. Thiếu dòng "đang chuyển" thì tổng tụt ảo trong lúc chờ chi nhánh xác nhận.
3. **Chờ cắt** để dòng riêng, không cộng vào Tổng thực tế, vì vải chưa cắt thành hàng.
4. Một cái hàng chỉ được đếm ở **một** nơi. Phiếu cắt xác nhận xong thì số rời khỏi "Chờ cắt" và sang "Đã cắt, chưa giao".
5. Khâu nào bằng 0 thì ẩn. Số âm do ghi phiếu sai thì hiện màu đỏ, không giấu.
6. Phiếu cắt đã xóa không tính. Hàng hao hụt, hàng lỗi không tính.
7. Bấm vào mã thì chi tiết có bảng theo **màu**: nơi đang cầm, màu, số lượng. Hai dòng mới ghi kèm số phiếu cắt, bấm vào mở phiếu.
8. Dòng Chờ cắt ghi số trên phiếu, tên người cắt và tình trạng (chưa làm, đang cắt). Dòng "Đã cắt, chưa giao" ghi **cả số trên phiếu và số đã cắt**, ví dụ "Phiếu 120 · đã cắt 118". Theo CR-011, người cắt hoàn thành là số chuyển ngay sang dòng này và được cộng vào Tổng thực tế, không còn bước chờ Thủ kho xác nhận.
   - Hàng đã cắt mà chưa giao đi đâu thì luôn hiện, có dấu nhắc màu cam cho tới khi giao hết.
9. Chỉ người có quyền Xem sản xuất (`m_view`) thấy các dòng sản xuất. Người khác thấy như hiện nay. Người của chi nhánh chỉ thấy số của kho chính và chi nhánh mình (CR-009).
10. Số tự cập nhật khi có người ghi phiếu, không cần tải lại trang.
11. Chỉ đổi phần hiển thị. Công thức tồn kho, giá vốn, báo cáo, Vốn thực tế giữ nguyên.

### Nơi hiển thị

- Trang chủ: thẻ mã hàng trong kết quả tìm, và màn chi tiết mã.
- Khu vực sản xuất: mỗi mã trong danh sách gợi ý của ô Gõ mã hàng có một dòng gọn, ví dụ "Kho 40 · Chi nhánh 25 · Đang làm 230 · Chờ cắt 120".
- Bảng gợi ý của CR-006 phần C dùng cùng dòng gọn này.

## Điều kiện nghiệm thu

1. Tạo phiếu cắt mã A01 120 cái, chưa cắt: tìm A01 thấy "Chờ cắt 120", Tổng thực tế không đổi.
2. Báo đã cắt 118 cái: "Chờ cắt" mất, "Đã cắt, chưa giao" 118, Tổng thực tế tăng 118.
3. Giao 100 cái cho nhà may: chưa giao còn 18, nhà may 100, Tổng thực tế không đổi.
4. Hoàn thiện xuất 60 cái về kho: kho chính tăng 60, hoàn thiện giảm 60, Tổng thực tế không đổi.
5. Xóa phiếu cắt đang chờ: số Chờ cắt mất ngay, máy khác cũng thấy.
6. Cộng các dòng theo màu ở chi tiết bằng đúng số trên thẻ.
7. Tài khoản không có quyền Xem sản xuất không thấy các dòng này.
8. Chuyển 10 cái sang chi nhánh: kho chính giảm 10, Đang chuyển 10, Tổng thực tế không đổi. Xác nhận xong: chi nhánh tăng 10, Tổng vẫn không đổi. Chi nhánh bán 2: Tổng giảm 2.
9. Đúng trên cả điện thoại và máy tính.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 7.1 | Trong giao diện tìm kiếm, tìm và xác nhận mã xong thì hiện đủ mã đang ở các vị trí nào | Màn chi tiết mã là nơi chính |
| 7.2 | Chờ cắt chưa cộng vào thực tế, nhưng xem chi tiết một mã thì vẫn hiện | Như đề xuất |
| 7.3 | Hàng đã cắt chưa giao đi thì luôn hiển thị thông báo. Tìm mã thì hiện cả số trên phiếu cắt, số đã cắt, các công đoạn, xưởng và chi nhánh | Quy tắc 8 |
| 7.4 | Có gồm chi nhánh, chi nhánh vẫn có phần riêng để xem | Cộng vào Tổng thực tế. **Khác đề xuất ban đầu** |

## Ngoài phạm vi

Đổi ba ô thống kê đầu trang chủ; đổi gợi ý số nên cắt ở "Mã bán chạy sắp hết"; báo cáo sản xuất.

## Đã làm (23/12/2026)

- Thẻ mã ở trang chủ, bảng gợi ý mã và ô Gõ mã hàng ở khu sản xuất có dòng gọn "Kho · Chi nhánh · Đang chuyển · Đang làm · Chờ cắt · Tổng thực tế", khâu bằng 0 thì ẩn. Còn hàng đã cắt chưa giao thì có nhắc màu cam.
- Chi tiết mã có bảng "Hàng đang ở đâu": kho chính, từng chi nhánh, đang chuyển, đang làm (đã cắt chưa giao, từng xưởng), Tổng thực tế, Chờ cắt (chưa tính). Dưới bảng là nút từng phiếu cắt ("phiếu 50 · đã cắt 48 · chưa giao 28", "Chờ cắt: 70 cái · Lan · đang cắt"), bấm mở phiếu, và bảng theo màu.
- Chỉ người có quyền Xem sản xuất thấy; nhân viên chi nhánh chỉ thấy kho chính và chi nhánh mình. Số tự cập nhật vì tính lại mỗi lần app vẽ thẻ.
- Mã nguồn: `local/tong.mjs` (luật, test `test/tong.test.mjs`), `local/kamy-tong.js`, nhóm `tong_thuc_te` trong `HTML_FIXES`, `local/kamy-goiy.js`. Testcase giao diện TG-01, TG-02.
- Dòng "Đang giao khách" của CR-012 chưa có vì CR-012 chưa làm; làm CR-012 thì cộng vào `tongOf`.

## Tự chốt thêm

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Số chưa giao thuộc phiếu cắt nào | Chia theo từng màu cho phiếu cắt xong gần nhất trước | Kho cắt nháp chỉ ghi theo mã và màu, không theo phiếu; phiếu cũ thường đã giao hết |
| Thẻ mã chỉ có hàng ở kho chính | Không hiện dòng gọn | Thẻ đã có "Còn N", thêm dòng trùng số là rối |
| Bảng chi nhánh cũ ở chi tiết mã | Giữ nguyên | Bảng đó có ma trận màu × size của từng chi nhánh, bảng mới chỉ có tổng |
