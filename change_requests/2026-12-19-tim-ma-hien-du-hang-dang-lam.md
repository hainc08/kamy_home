# CR-007: Tìm mã thì hiện đủ số hàng đang ở từng khâu sản xuất

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.2, `03` mục 3.3 và 3.4 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
- Liên quan: CR-003 (thợ cắt báo cắt xong), CR-006 phần B (hàng đang sản xuất nhập đầu kỳ), phần C (bảng gợi ý mã ở trang chủ)

## Yêu cầu (nguyên văn)

> Khi gõ tìm mã khu vực này sẽ hiện thêm số lượng hàng ở phiếu cắt chưa được thợ cắt duyệt, và các mã hàng đã cắt chưa chuyên giao đi, các công đoạn có cầm hàng thì cũng hiển thị lên hết để người sản xuất biết chính xác tổng số lượng thực tế

## Cách hiểu

- "Khu vực này" khách không nói rõ là màn nào. Tạm hiểu là **kết quả tìm mã ở trang chủ** và **ô Gõ mã hàng ở khu vực sản xuất**.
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
Kho chính            40
Đang làm            230
   Đã cắt, chưa giao  50
   Nhà may           100
   Giặt               80
Tổng thực tế        270
Chờ cắt (chưa cắt)  120
```

### Quy tắc

1. **Đang làm** = đã cắt chưa giao + tất cả công đoạn đang cầm, gồm cả công đoạn tự tạo.
2. **Tổng thực tế** = kho chính + đang làm. Đây là số hàng đã có thật.
3. **Chờ cắt** để dòng riêng, không cộng vào Tổng thực tế, vì vải chưa cắt thành hàng.
4. Một cái hàng chỉ được đếm ở **một** nơi. Phiếu cắt xác nhận xong thì số rời khỏi "Chờ cắt" và sang "Đã cắt, chưa giao".
5. Khâu nào bằng 0 thì ẩn. Số âm do ghi phiếu sai thì hiện màu đỏ, không giấu.
6. Phiếu cắt đã xóa không tính. Hàng hao hụt, hàng lỗi không tính.
7. Bấm vào mã thì chi tiết có bảng theo **màu**: nơi đang cầm, màu, số lượng. Hai dòng mới ghi kèm số phiếu cắt, bấm vào mở phiếu.
8. Dòng Chờ cắt ghi thêm tình trạng của thợ: chưa làm, đang cắt, đã báo xong chờ xác nhận.
9. Chỉ người có quyền Xem sản xuất (`m_view`) thấy các dòng sản xuất. Người khác thấy như hiện nay.
10. Số tự cập nhật khi có người ghi phiếu, không cần tải lại trang.
11. Chỉ đổi phần hiển thị. Công thức tồn kho, giá vốn, báo cáo, Vốn thực tế giữ nguyên.

### Nơi hiển thị

- Trang chủ: thẻ mã hàng trong kết quả tìm, và màn chi tiết mã.
- Khu vực sản xuất: mỗi mã trong danh sách gợi ý của ô Gõ mã hàng có một dòng gọn, ví dụ "Kho 40 · Đang làm 230 · Chờ cắt 120".
- Bảng gợi ý của CR-006 phần C dùng cùng dòng gọn này.

## Điều kiện nghiệm thu

1. Tạo phiếu cắt mã A01 120 cái, chưa cắt: tìm A01 thấy "Chờ cắt 120", Tổng thực tế không đổi.
2. Báo đã cắt 118 cái: "Chờ cắt" mất, "Đã cắt, chưa giao" 118, Tổng thực tế tăng 118.
3. Giao 100 cái cho nhà may: chưa giao còn 18, nhà may 100, Tổng thực tế không đổi.
4. Hoàn thiện xuất 60 cái về kho: kho chính tăng 60, hoàn thiện giảm 60, Tổng thực tế không đổi.
5. Xóa phiếu cắt đang chờ: số Chờ cắt mất ngay, máy khác cũng thấy.
6. Cộng các dòng theo màu ở chi tiết bằng đúng số trên thẻ.
7. Tài khoản không có quyền Xem sản xuất không thấy các dòng này.
8. Đúng trên cả điện thoại và máy tính.

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | "Khu vực này" là màn nào? | Làm cả trang chủ và khu vực sản xuất. Nên xin khách ảnh chụp màn hình để chắc |
| 2 | Có cộng số Chờ cắt vào tổng không? | Không cộng, để dòng riêng. Khách muốn "số lượng thực tế", mà hàng này chưa cắt |
| 3 | Thợ đã báo cắt xong nhưng Thủ kho chưa xác nhận thì lấy số nào? | Vẫn nằm ở Chờ cắt theo số trên phiếu, ghi thêm "thợ báo đã cắt N". Thủ kho xác nhận mới thành số chính thức |
| 4 | Tổng thực tế có gồm hàng ở chi nhánh không? | Không cộng, vì chi tiết mã đã có phần chi nhánh riêng. Muốn cộng thì thêm một dòng "Chi nhánh" |

## Ngoài phạm vi

Đổi ba ô thống kê đầu trang chủ; đổi gợi ý số nên cắt ở "Mã bán chạy sắp hết"; báo cáo sản xuất.
