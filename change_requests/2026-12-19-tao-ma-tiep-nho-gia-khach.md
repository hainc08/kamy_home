# CR-008: Hỏi tạo mã tiếp, nhớ giá bán theo từng khách, giá lẻ và giá buôn

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.1 và 1.4, `04` mục 4.1 sau khi duyệt)
- Trạng thái dev: **Đã merge vào dev — commit 6bc3d05, ngày 23/12/2026**. Khách đã chốt ngày 20/12/2026, xem mục "Đã chốt với khách"
- Liên quan: CR-006 (chặn mã trùng), CR-009 (giá riêng của chi nhánh), CR-012 (giá khi chủ shop xác nhận đơn giao). Bản đối chiếu với báo cáo của khách, mục A1 và A2

## Yêu cầu (nguyên văn)

> Khi tạo 1 mã mới sau khi xác nhận xong mã mới đó, hệ thống sẽ hỏi để xác nhận bạn có muốn tạo mã mới tiếp không, nếu xác nhận không thì sẽ quay về lại trang chủ, nếu xác nhận có thì sẽ ra giao diện chuẩn bị mã mới tiếp lưu lại hết thông tin đã làm của mã trước đó nhưng ảnh và tên mã hàng cũ vừa tạo sẽ mất đi

> Những mã bán hàng đã bán cho khách nào rồi Thì tự nhớ giá của mã đó ở thời điểm thay đổi hoặc phát sinh gần nhất theo đến về sau Áp dụng cả ở xưởng xuất đi và chi nhánh bán đi

> Phần bán vải trong cài đặt thêm tiêng anh và tiếng trung, chỉnh cỡ chữ to bé tuỳ thích

> (20/12/2026) Chi nhánh đổi bán giá hàng chỉ liên quan đến các khách hàng của chi nhánh, từ xưởng bán ra sẽ không liên quan , hệ thống tự động cập nhập giá bán riêng theo luồng khách, giá áp dụng theo từng tệp khách lẻ và khách buôn

## Lưu ý: yêu cầu này đã có ở app Kamy vải

Nguyên văn ba ý trên trùng với CR-001 của app Kamy vải (nhận 18/12/2026), đã làm xong cả ba ý trên bản dev bên đó. Với kamyhome:

| Ý | Kamy vải | Kamyhome |
| --- | --- | --- |
| A. Hỏi tạo mã tiếp | Đã có | **Chưa có**, làm trong CR này |
| B. Nhớ giá theo khách | Đã có | **Chưa có** khi bán, làm trong CR này |
| C. Ngôn ngữ, cỡ chữ phần bán vải | Đã có | "Bán vải" là màn của app Kamy vải. Kamyhome đã có sẵn Việt, Anh, Trung và 4 cỡ chữ trong Cài đặt. Đề xuất **không làm thêm** |

Cách làm ở kamyhome giữ giống Kamy vải để người dùng cả hai app không bị lẫn.

## Phần A. Hỏi tạo mã tiếp

**Hiện tại:** lưu mã mới xong thì app về trang chủ. Người có quyền ghi vốn, NVL còn bị mở tiếp bảng định mức, giá thành.

**Sau khi đổi:**

1. Lưu mã mới thành công thì hiện hộp: "Đã tạo mã A01. Bạn có muốn tạo mã mới tiếp không?" với hai nút **Có, tạo tiếp** và **Không, về trang chủ**.
2. Chọn **Không**: về trang chủ, ô tìm để trống.
3. Chọn **Có**: mở lại form tạo mã. Giữ giá bán, giá vốn, mức báo sắp hết, màu, size, giá gia công, nguyên vật liệu đã chọn. Để trống mã hàng, tên hàng, ảnh. Con trỏ nằm sẵn ở ô Mã hàng.
4. Ô **số lượng tồn ban đầu** cũng để trống, để không lỡ nhập tồn của mã trước cho mã sau.
5. Lưu không thành công (trùng mã, mất mạng) thì không hiện hộp hỏi, form giữ nguyên.
6. Chỉ áp dụng khi **tạo mới** ở form tạo mã. Sửa mã, tạo hàng loạt và tạo nhanh ở tồn đầu kỳ (CR-006) không hỏi.
7. Bảng định mức không tự bật nữa. Trong hộp hỏi có thêm dòng "Điền định mức, giá thành cho mã A01" để mở khi cần.

## Phần B. Nhớ giá bán theo từng khách

**Hiện tại:** khi bán, app luôn điền giá bán chung của mã. Chỉ phiếu khách **trả hàng** mới lấy giá khách đã mua.

**Sau khi đổi:**

1. Chọn khách và mã thì giá tự điền là giá **lần gần nhất** đã bán mã đó cho **đúng khách đó**.
2. Tìm theo thứ tự: đúng mã, màu, size → cùng mã, màu → cùng mã. Không có thì dùng **giá theo tệp khách** ở Phần D.
3. "Gần nhất" tính theo lúc bán hoặc lúc sửa phiếu, cái nào sau thì lấy.
4. Xưởng và từng chi nhánh nhớ **riêng**. Giá bán ở chi nhánh B không ảnh hưởng giá ở xưởng hay chi nhánh khác.
5. Không lấy giá từ: phiếu đã hủy, phiếu xuất khác 0 đ, phiếu bán thanh lý.
6. Khách vãng lai không ghi tên thì dùng giá lẻ của nơi bán.
7. Dưới ô giá ghi rõ nguồn: "Giá bán cho khách này ngày 10/12/2026. Giá buôn hiện tại: 200.000". Bấm vào giá hiện tại để dùng giá đó.
8. Người bán vẫn sửa được giá. Giá đã tự gõ thì không bị điền đè khi đổi khách. Lưu phiếu xong, giá mới là giá được nhớ cho lần sau.
9. Đổi giá lẻ, giá buôn không tự làm đổi giá đã nhớ của khách cũ, vì có thể là giá đã thỏa thuận riêng. Nếu giá của tệp khách đã đổi **sau** lần bán gần nhất thì dòng ở quy tắc 7 hiện màu cam: "Giá buôn đã đổi thành 220.000 ngày 15/12/2026", bấm một lần để dùng giá mới. Nhờ vậy không bán nhầm giá cũ mà không biết.
10. Dùng được ngay với các phiếu bán cũ, không phải nhập lại. Không đổi phiếu đã lưu, công nợ, báo cáo.
11. Cảnh báo bán dưới giá thành giữ nguyên.

Áp dụng: phiếu bán ở xưởng, phiếu bán ở chi nhánh, phiếu sắp hàng và phiếu trở hàng chuyển thành phiếu bán.

## Phần D. Giá lẻ và giá buôn

**Hiện tại:** mỗi mã chỉ có một giá bán. Khách không chia loại lẻ, buôn.

**Sau khi đổi:**

1. Mỗi mã có **giá lẻ** và **giá buôn**. Giá bán đang có thành giá lẻ. Giá buôn để trống thì dùng giá lẻ, nên lúc mới cập nhật không giá nào thay đổi.
2. Mỗi khách có ô **Loại khách**: Khách lẻ hoặc Khách buôn. Khách cũ mặc định là Khách lẻ, sửa được ở thẻ khách, và chọn được nhiều khách để đổi cùng lúc.
3. **Cửa hàng chính (xưởng) và từng chi nhánh có giá riêng.** Chi nhánh đổi giá thì chỉ khách mua ở chi nhánh đó bị ảnh hưởng. Xưởng và chi nhánh khác giữ nguyên.
4. Chi nhánh chưa đặt giá riêng cho một mã thì dùng giá của xưởng, xưởng đổi thì theo. Đã đặt riêng thì không theo nữa, có nút "Dùng lại giá xưởng".
5. Khi bán, giá tự điền theo thứ tự:

| Thứ tự | Giá lấy từ |
| --- | --- |
| 1 | Giá gần nhất đã bán cho đúng khách đó, tại đúng nơi bán (Phần B) |
| 2 | Giá của nơi bán theo loại khách (lẻ hoặc buôn) |
| 3 | Giá của xưởng theo loại khách |
| 4 | Giá lẻ của xưởng |

6. Đổi khách trên phiếu đang soạn thì giá tự cập nhật theo khách mới. Dòng đã tự gõ giá thì giữ nguyên.
7. Ai đổi giá: ở xưởng là người có quyền Sửa mã như hiện nay. Ở chi nhánh là người có quyền mới **"Đổi giá bán ở chi nhánh"**, mặc định bật cho Bán hàng và Thủ kho thuộc chi nhánh, chủ shop bỏ tích được. Server kiểm quyền và chỉ cho đổi giá của chi nhánh mình.
8. Đổi giá phải có mật mã, lý do và vào Lịch sử chỉnh sửa (CR-005).
9. Đổi giá không ảnh hưởng phiếu đã lưu, công nợ, giá vốn, giá trị tồn kho.

## Điều kiện nghiệm thu

1. Tạo A01 (2 màu, 3 size, giá 200.000, tồn 10), chọn Có: form mới còn màu, size, giá; mã, tên, ảnh, số tồn trống. Tạo A02 xong: A01 không đổi.
2. Chọn Không: về trang chủ.
3. Bán A01 cho khách Lan 180.000, lần sau chọn Lan và A01: tự điền 180.000. Khách khác: 200.000.
4. Sửa phiếu của Lan thành 175.000: lần sau điền 175.000.
5. Chi nhánh B bán A01 cho Lan 190.000: ở B lần sau điền 190.000, ở xưởng vẫn 175.000.
6. Hủy phiếu gần nhất: quay về giá của lần trước đó.
7. Đổi giá lẻ A01 ở xưởng thành 220.000: Lan vẫn điền 175.000 kèm dòng màu cam báo giá đã đổi, khách lẻ mới 220.000.
   - A01 giá lẻ 200.000, giá buôn 170.000: khách buôn mới tự điền 170.000, khách lẻ mới 200.000.
   - Chi nhánh B đổi giá lẻ thành 230.000: khách lẻ mới ở B 230.000; ở xưởng và chi nhánh C vẫn 200.000. Khách buôn ở B vẫn 170.000.
   - Người của B gửi lệnh đổi giá của C hoặc của xưởng thẳng lên server: bị từ chối.
   - Cập nhật xong mà chưa nhập giá buôn nào: mọi giá tự điền vẫn là giá bán cũ.
8. Đúng trên cả điện thoại và máy tính.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 8.1 | Bỏ qua | Không làm thêm ngôn ngữ, cỡ chữ (bỏ ý C) |
| 8.2 | Bỏ số tồn ban đầu | Để trống, đúng phần A quy tắc 4 |
| 8.3 | Có | Phiếu bán hoặc sửa sau cùng là giá gần nhất |
| Bổ sung | Chi nhánh đổi giá chỉ áp dụng cho khách của chi nhánh, xưởng không liên quan. Giá theo tệp khách lẻ và khách buôn | Thêm Phần D |

Khách trả lời cả ba câu cho kamyhome, nên phần A và B làm ở kamyhome.

## Ngoài phạm vi

Nhớ giá nhập theo nhà cung cấp; bảng giá riêng nhập tay cho từng khách; thêm loại khách khác ngoài lẻ và buôn; tự chuyển lẻ, buôn theo số lượng mua; in hóa đơn bằng tiếng Anh, tiếng Trung; mọi thay đổi ở app Kamy vải.

## Đã làm (23/12/2026)

- **Phần A**: lưu mã mới ở form tạo mã thì hiện hộp "Đã tạo mã X. Bạn có muốn tạo mã mới tiếp không?". Có: giữ giá lẻ, giá buôn, giá vốn, mức báo sắp hết, màu, size, giá gia công (cả giá từng màu), NVL đã tích; mã, tên, ảnh, ô tồn ban đầu trống. Không: về trang chủ, ô tìm trống. Người có quyền ghi NVL có thêm dòng "Điền định mức, giá thành cho mã X"; bảng định mức không tự bật nữa.
- **Phần B**: giá tự điền theo thứ tự ở bảng Phần D, áp cho phiếu bán xưởng, chi nhánh, phiếu sắp hàng và phiếu trở hàng chuyển thành phiếu bán. Dưới ô giá có dòng nguồn giá; giá tệp khách đổi sau lần bán gần nhất thì dòng màu cam, bấm để dùng giá mới.
- **Phần D**: form mã hàng có ô **Giá lẻ** (giá bán cũ) và **Giá buôn**. Thẻ khách có dòng Loại khách, đổi một khách hoặc nhiều khách cùng lúc. Thẻ mã hàng có mục Giá bán: giá cửa hàng chính và từng chi nhánh, nút Đổi giá riêng chi nhánh, "Dùng lại giá xưởng". Quyền mới **Đổi giá bán ở chi nhánh** (`b_price`) ở nhóm Kho, mã hàng.
- Server: nhóm `bprice` (luật `local/giaban.mjs`): nhân viên chỉ đổi giá chi nhánh mình, cần `b_price`, cần mật mã và lý do kể cả lần đặt đầu; đổi mã hàng thì giá đi theo (`rename.mjs`).
- Mã nguồn: `local/giaban.mjs`, `local/kamy-gia.js`, nhóm `tao_ma_tiep`, `gia_ban` trong `HTML_FIXES`, `local/accounts.mjs`, `local/rightcheck.mjs`, `local/guard.mjs`, `local/kamy-patch.js` (`kpKeep` giữ giá buôn, ghi lúc đổi giá). Test: `test/giaban.test.mjs`, `test/ui/z-giaban.mjs` (GB-01…06).

## Tự chốt thêm

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Khách buôn ở chi nhánh khi chưa có giá buôn nào | Dùng giá lẻ của chi nhánh, không phải giá lẻ xưởng | Bảng D để giá lẻ xưởng ở cuối cho trường hợp nơi bán không có gì; khi chi nhánh có giá lẻ riêng thì khách buôn trả ít hơn khách lẻ là sai ý |
| Ai thấy giá các chi nhánh trên thẻ mã | Admin, Chủ shop thấy mọi chi nhánh; nhân viên chi nhánh thấy chi nhánh mình; người cửa hàng chính thấy giá cửa hàng chính | Giá chi nhánh chỉ liên quan khách của chi nhánh |
| Đặt giá chi nhánh lần đầu | Cũng hỏi mật mã, lý do | Lần đầu cũng là đổi giá bán đang dùng |
| Dòng nguồn giá | Chỉ hiện khi đã chọn khách | Khách vãng lai luôn là giá lẻ, không cần giải thích |
| Đổi giá xưởng ngoài form (AI, nhập Excel) | Không ghi lúc đổi giá, nên không có dòng cam | Hai đường này ít dùng; giá tự điền vẫn đúng |
