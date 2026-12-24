# CR-038: Nhập một lúc nhiều mã vải của nhiều nhà cung cấp, gom dòng cước số kg xuống cuối

- Ngày yêu cầu: 24/12/2026
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Khách trả lời ngày 24/12/2026
- Trạng thái dev: Đã merge vào dev — commit 97c8f35, ngày 24/12/2026
- Liên quan: CR-021 (bắt buộc nhà cung cấp), CR-022 (phiếu nhập bằng tệ), CR-026 (tạo mã vải), CR-014 B (đơn vị vận chuyển), CR-037 (phần Bán vải), CR-041 (công nợ bên vận chuyển)

## Yêu cầu (nguyên văn)

> • trường hợp nhập 1 lúc nhiều mã hàng sau khi kết thúc điền vào các giá trị thông tin cần điền, ở dưới mục nhà cung cấp, thanh toán, sẽ có thêm 1 ô Ghi nhập thêm mã hàng khi click vào sẽ hiện đầy đủ thông tin để điền mã hàng nhập đó như ở mã phía trên, luôn luôn có 1 ô này phía dưới khi kết thúc 1 mã hàng, để có thể cùng 1 lúc nhập được nhiều mã hàng với nhiều nhà cung cấp khác nhau, hệ thống sẽ tự lưu công nợ về đúng nhà cung cấp của các mã hàng, có thể nhiều mã hàng của cùng 1 nhà cung cấp vẫn được, nhưng khi đã bấm tạo vào ô nhập thêm mã hàng ( Cước: số kg × giá 1 kg)  tính năng này của mã phía trên đã điền sẽ lập tức chuyển xuống dưới, bên cạnh chữ nhỏ này sẽ hiện thông tin tên mã vải để người nhập dễ nhìn và phân biệt, mọi tính năng , thừa thiếu so với thực tế như đã nói phía trên đều nguyên vẹn,để người làm phiếu ghi mã nào nhập sô kg bao nhiêu cho dễ nhìn , trường hợp này nếu đơn hơn tổng của các mã phải điền tổng chung kg của cả lô hàng về , thì sẽ lại thêm  ô tính năng (Cước: số kg × giá 1 kg tổng của các mã hàng gộp với nhau)  khi nhập vào ô này các dòng  ( Cước: số kg × giá 1 kg) của các mã nhập trên sẽ tự ẩn đi  chỉ cần nhập ở dòng tổng này là được, hệ thống sẽ tự cập nhập các mã được tạo ra từ đầu với đầy đủ thông tin như đã nói ở phần đầu, để tự tính toán và biết số lượng thừa thiếu kg so với thực tế vì đã có sô m của các mã  nhập về rồi.
> Nếu 1 trong các mã nhập không được lưu thông tin khi tạo mã mới đầy đủ, ở các ô nhắn cảnh báo mã hàng đó chưa được nhập đầy đủ thông tin nên không tính toán được, người dùng có thể quay lại mã đó cập nhập thêm nếu cần để kiểm tra hoặc không cần nếu không muốn kiểm soát,

Đoạn đầu khách gửi bổ sung ngày 24/12/2026 (khách đánh số "36"):

> Ghi nhập và tạo 1 mã vải , ở phần cước: số kg x giá 1kg
> Thêm  5 ô mục sau : (1 )khổ vải x (2) gam/m2  =(3) kg/m (4) giá cước (5) số tiền cước cho 1 m vải là bao nhiêu , nằm ngang màn hinh như ở phần cước, khi điền số khổ vải và số gam vải , gia cước sẽ tự ra kết quả số kg được 1 mét vải là bao nhiêu và số tiền chi phí phải mất cho 1 mét vải là bao nhiêu , có thể không cần điền , nhưng khi điền vào  sẽ có các tính năng sau đây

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
5. **Năm ô tham chiếu** ở phần cước của từng mã, xếp ngang: khổ vải (m) × gam/m² = kg/m; giá cước 1 kg; tiền cước cho 1 m vải. Không bắt buộc. Khổ và gam/m² lưu theo mã, lần nhập sau điền sẵn. Năm ô này chỉ để đối chiếu, không đổi tiền cước, giá vốn.
6. **Thừa thiếu kg:** hệ thống tính số kg đáng ra phải có từ số mét đã nhập và thông tin của mã, rồi so với số kg thực tế. Có dòng từng mã thì so từng mã, dùng dòng tổng thì so cả lô.
7. **Mã thiếu thông tin:** ghi rõ mã nào thiếu gì, có nút mở mã đó để bổ sung. Đây chỉ là nhắc, vẫn lưu phiếu được.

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
| Làm ở đâu | Phần Sản xuất quần áo; Bán vải làm sau nếu khách cần | Yêu cầu bổ sung cùng ngày nêu "nhập vải của bên quần áo" |
| Cước ghi nợ cho ai | Bên vận chuyển, một bên cho cả lô, theo CR-041 | Khách bổ sung cùng ngày |
| Chênh kg | Chỉ hiển thị và ghi thành chữ trên phiếu nhập, không tự trừ công nợ, không đổi tồn mét | Khách trả lời: chỉ để kiểm soát, cần thì sửa tay |
| Chia cước tổng vào giá vốn từng mã | Tiền chia luôn là tiền cước thực tế gõ ở dòng tổng. Mọi mã có khổ và gam/m² thì chia theo số kg tính ra, thiếu một mã thì cả lô chia theo số mét. Sửa tay được ở từng phiếu sau khi lưu | Khách trả lời: theo dòng cước tổng thực tế, các số kia chỉ tham chiếu |

## Câu hỏi đã trả lời (24/12/2026, nguyên văn)

1. Thừa thiếu kg tính theo cách nào? Khách gửi lại đoạn đầu (ở trên: khổ vải × gam/m²) và viết: "Thừa thiếu kg sẽ tự sửa tay nếu có thể hoặc bỏ qua vì chỉ để kiểm soát và kt tra thôi trên biên lai nhập hàng lưu chữ thêm thông tin đó là được"; "làm sao quy đổi chính xác giá trị số tiền của 1 mã vải lúc tạo mã là được".
2. Dòng cước tổng chia vào giá vốn từng mã thế nào? "Sẽ theo dòng cước tổng tính ra được điền thực tế lúc hàng về, các cái kia chỉ con số để tham chiếu để kiểm soát khối lượng của vải và kiểm tra độ chính xác của bên vân chuyển thôi, không quan trọng cho phép điền hoặc không điền như đã nói, cần thì sẽ thao tác sửa tay trê phiếu".

## Ảnh hưởng số liệu

- Công thức tồn, giá vốn, công nợ của phiếu một mã giữ nguyên.
- Mới: cách chia cước tổng vào giá vốn (bảng Đã tự chốt). Nơi ghi nợ cước theo CR-041.

## Nghiệm thu

1. Nhập ba mã của hai nhà cung cấp, lưu một lần: nợ từng nhà cung cấp tăng đúng phần của mình, tồn từng mã đúng.
2. Bấm "+ Nhập thêm mã hàng" khi mã đầu đã có số kg: dòng cước xuống cuối kèm tên mã, số giữ nguyên.
3. Gõ dòng tổng: các dòng từng mã ẩn; tổng cước chia vào các mã cộng lại đúng bằng tiền cước đã gõ, không lệch đồng nào. Xóa dòng tổng: các dòng hiện lại đúng số cũ.
4. Mã đủ thông tin hiện đúng số kg thừa hoặc thiếu; mã thiếu thì hiện nhắc và vẫn lưu được.
5. Một mã lỗi: không phiếu nào được lưu, chữ đã gõ còn nguyên.
6. Màn 360 px không tràn ngang.

## Đã làm (24/12/2026)

- Mã đang nhập mở đủ khung như màn Nhập vải; các mã khác thu thành thẻ, có nút Mở sửa và nút bỏ. Bấm "+ Nhập thêm mã hàng" thì chọn mã mới hoặc mã đã có.
- Ô khổ vải nhận cả mét và cm (gõ 150 hiểu là 1,5 m). Ô Giá cước để trống thì lấy theo Giá 1 kg. Có nút lấy số kg tính ra làm số kg cước.
- Cước tổng tính bằng tệ được khi mọi mã trong lô có giá bằng tệ. Trả cước một phần thì trừ vào mã đầu trước.
- File: `local/nhapvai.mjs`, `local/kamy-nhapvai.js`, `POST /api/nhapvai`. Kiểm: `test/nhapvai.test.mjs`, ca giao diện NV5-01 đến NV5-05.
