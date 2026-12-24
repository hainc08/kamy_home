# CR-038: Nhập một lúc nhiều mã vải của nhiều nhà cung cấp, gom dòng cước số kg xuống cuối

- Ngày yêu cầu: 24/12/2026
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (chờ trả lời 4 câu hỏi bên dưới)
- Trạng thái dev: Chưa merge vào dev
- Liên quan: CR-021 (bắt buộc nhà cung cấp), CR-022 (phiếu nhập bằng tệ), CR-026 (tạo mã vải), CR-014 B (đơn vị vận chuyển), CR-037 (phần Bán vải)

## Yêu cầu (nguyên văn)

> • trường hợp nhập 1 lúc nhiều mã hàng sau khi kết thúc điền vào các giá trị thông tin cần điền, ở dưới mục nhà cung cấp, thanh toán, sẽ có thêm 1 ô Ghi nhập thêm mã hàng khi click vào sẽ hiện đầy đủ thông tin để điền mã hàng nhập đó như ở mã phía trên, luôn luôn có 1 ô này phía dưới khi kết thúc 1 mã hàng, để có thể cùng 1 lúc nhập được nhiều mã hàng với nhiều nhà cung cấp khác nhau, hệ thống sẽ tự lưu công nợ về đúng nhà cung cấp của các mã hàng, có thể nhiều mã hàng của cùng 1 nhà cung cấp vẫn được, nhưng khi đã bấm tạo vào ô nhập thêm mã hàng ( Cước: số kg × giá 1 kg)  tính năng này của mã phía trên đã điền sẽ lập tức chuyển xuống dưới, bên cạnh chữ nhỏ này sẽ hiện thông tin tên mã vải để người nhập dễ nhìn và phân biệt, mọi tính năng , thừa thiếu so với thực tế như đã nói phía trên đều nguyên vẹn,để người làm phiếu ghi mã nào nhập sô kg bao nhiêu cho dễ nhìn , trường hợp này nếu đơn hơn tổng của các mã phải điền tổng chung kg của cả lô hàng về , thì sẽ lại thêm  ô tính năng (Cước: số kg × giá 1 kg tổng của các mã hàng gộp với nhau)  khi nhập vào ô này các dòng  ( Cước: số kg × giá 1 kg) của các mã nhập trên sẽ tự ẩn đi  chỉ cần nhập ở dòng tổng này là được, hệ thống sẽ tự cập nhập các mã được tạo ra từ đầu với đầy đủ thông tin như đã nói ở phần đầu, để tự tính toán và biết số lượng thừa thiếu kg so với thực tế vì đã có sô m của các mã  nhập về rồi.
> Nếu 1 trong các mã nhập không được lưu thông tin khi tạo mã mới đầy đủ, ở các ô nhắn cảnh báo mã hàng đó chưa được nhập đầy đủ thông tin nên không tính toán được, người dùng có thể quay lại mã đó cập nhập thêm nếu cần để kiểm tra hoặc không cần nếu không muốn kiểm soát,

**Có vẻ thiếu đoạn đầu.** Yêu cầu nhắc "thừa thiếu so với thực tế như đã nói phía trên" và "đầy đủ thông tin như đã nói ở phần đầu", nhưng tin nhận được không có đoạn đó, các CR cũ và code cũng không có (câu hỏi 1).

## Hiện tại (đọc từ code)

| | Sản xuất quần áo (màn Vải › Nhập vải) | Bán vải (màn Nhập vải) |
| --- | --- | --- |
| Số mã một lần nhập | Một | Nhiều mã trong một phiếu |
| Nhà cung cấp | Một | Một cho cả phiếu |
| Cước số kg × giá 1 kg | Nằm trong từng mã | Nằm trong từng mã |
| Cước ghi nợ cho ai | Gộp vào nợ nhà cung cấp vải | Nhà cung cấp vải, hoặc đơn vị vận chuyển được chọn |
| So kg thực tế với kg tính từ số mét | Chưa có | Chưa có |

## Sau khi đổi

1. **Ô "+ Nhập thêm mã hàng"** luôn nằm dưới mục "Nhà cung cấp, thanh toán" của mã cuối cùng. Bấm vào thì mở thêm một khung đầy đủ như mã phía trên: mã, tên, ảnh, màu, cây, số mét, giá, nhà cung cấp, đã trả, hình thức trả. Mã đã điền giữ nguyên, bỏ bớt từng mã được.
2. **Mỗi mã có nhà cung cấp riêng.** Lưu một lần, công nợ và tiền đã trả vào đúng nhà cung cấp của từng mã. Nhiều mã cùng một nhà cung cấp vẫn được.
3. **Chỉ một mã:** dòng cước nằm trong mã như hiện nay. **Từ hai mã:** dòng cước của mọi mã chuyển hết xuống cuối phiếu, số đã gõ giữ nguyên, cạnh mỗi dòng có tên mã vải.
4. **Dòng cước tổng** nằm dưới các dòng cước từng mã. Gõ vào dòng tổng thì các dòng từng mã ẩn đi và không được tính. Xóa dòng tổng thì các dòng từng mã hiện lại với số cũ.
5. **Thừa thiếu kg:** hệ thống tính số kg đáng ra phải có từ số mét đã nhập và thông tin của mã, rồi so với số kg thực tế. Có dòng từng mã thì so từng mã, dùng dòng tổng thì so cả lô.
6. **Mã thiếu thông tin:** ghi rõ mã nào thiếu gì, có nút mở mã đó để bổ sung. Đây chỉ là nhắc, vẫn lưu phiếu được.

Phác màn hình khi nhập hai mã (số chỉ để minh họa):

```
[ Mã 1: VAI05 · màu, cây, giá · NCC A, đã trả ... ]
[ Mã 2: VAI08 · màu, cây, giá · NCC B, đã trả ... ]
[ + Nhập thêm mã hàng ]

Cước: số kg × giá 1 kg
  VAI05   [ 120 ] × [ 25.000 ] = 3.000.000    Tính ra 118 kg, thừa 2 kg
  VAI08   [  80 ] × [ 25.000 ] = 2.000.000    Chưa đủ thông tin nên không tính được  [Bổ sung]
Cước tổng của các mã gộp với nhau
          [ kg  ] × [ giá 1 kg ] = ...
[ Lưu tất cả ]
```

## Đã tự chốt (sửa được nếu khách muốn khác)

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Cách lưu | Lưu một lần, mỗi nhà cung cấp ra phiếu riêng, có chung mã lô để tra lại | Công nợ, trả tiền, hủy phiếu đang tính theo từng nhà cung cấp |
| Lưu dở | Một mã lỗi thì không phiếu nào được lưu, chỉ rõ mã lỗi | Tránh ghi nửa lô rồi nhập lại thành hai lần |
| Gõ cùng một mã hai lần trong lô | Báo và không cho lưu; nhiều màu thì thêm màu trong cùng mã | Theo luật chống trùng mã đang có |
| Sửa, hủy sau khi lưu | Làm từng phiếu, cước đã chia cho các phiếu khác không đổi | Không tự ý đổi giá vốn của phiếu khác |
| Nhà cung cấp, tỷ giá, giá 1 kg của mã thêm sau | Điền sẵn theo mã liền trên, sửa được | Đỡ gõ lại |
| Chênh kg | Chỉ hiển thị và lưu cùng phiếu, không tự trừ công nợ, không đổi tồn mét | Kho và công nợ đang tính theo mét |

## Câu hỏi cần chốt

1. **Đoạn đầu của yêu cầu này là gì, và thừa thiếu kg tính theo cách nào?** Đề xuất: khi tạo mã khai *khổ vải (m)* và *định lượng (gam trên 1 m²)*; số kg tính ra = số mét × khổ × định lượng ÷ 1000. Cách khác: khai thẳng *1 mét nặng bao nhiêu gam*.
2. **Làm ở phần nào:** Sản xuất quần áo (vải mua về may), Bán vải, hay cả hai? Đề xuất: cả hai, làm phần Sản xuất quần áo trước.
3. **Dùng dòng cước tổng thì chia tiền cước vào giá vốn từng mã thế nào?** Đề xuất: chia theo số kg tính ra của từng mã; có mã thiếu thông tin thì cả lô chia theo số mét.
4. **Tiền cước ghi nợ cho ai khi lô có nhiều nhà cung cấp?** Đề xuất: thêm ô chọn đơn vị vận chuyển cho cả lô. Để trống thì cước của mã nào cộng vào nợ nhà cung cấp của mã đó, như hiện nay.

## Ảnh hưởng số liệu

- Công thức tồn, giá vốn, công nợ của phiếu một mã giữ nguyên.
- Mới: cách chia cước tổng vào giá vốn (câu 3) và nơi ghi nợ cước (câu 4).

## Nghiệm thu

1. Nhập ba mã của hai nhà cung cấp, lưu một lần: nợ từng nhà cung cấp tăng đúng phần của mình, tồn từng mã đúng.
2. Bấm "+ Nhập thêm mã hàng" khi mã đầu đã có số kg: dòng cước xuống cuối kèm tên mã, số giữ nguyên.
3. Gõ dòng tổng: các dòng từng mã ẩn; tổng cước chia vào các mã cộng lại đúng bằng tiền cước đã gõ, không lệch đồng nào. Xóa dòng tổng: các dòng hiện lại đúng số cũ.
4. Mã đủ thông tin hiện đúng số kg thừa hoặc thiếu; mã thiếu thì hiện nhắc và vẫn lưu được.
5. Một mã lỗi: không phiếu nào được lưu, chữ đã gõ còn nguyên.
6. Màn 360 px không tràn ngang.
