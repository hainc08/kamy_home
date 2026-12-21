# CR-006: Chặn mã trùng, nhập tồn đầu kỳ đủ khu vực và tạo mã ngay tại chỗ, gợi ý mã ở trang chủ

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, 21/12/2026: `docs/spec/01` mục 1.1, 1.2; `03` mục 3.3; `04` mục 4.4; `05` mục 5.4, 5.5
- Trạng thái dev: **Đã merge vào dev — commit 5c47cb9, ngày 21/12/2026** (chờ test). Kế hoạch: `docs/superpowers/plans/2026-12-21-dau-ky-chan-trung.md`
- Liên quan: CR-001 (ai được nhập tồn đầu kỳ)

## Yêu cầu (nguyên văn)

> Tạo mã trùng không cho phép nhập hiện báo cáo sửa lại không trùng mới cho nhập

> Trong mục nhập tồn kho đầu kỳ thêm các mục của khu vực của khu vực sản xuất vào như cắt may gặp hoàn thiện vv.. Cho phép tạo mã mới ở tất cả các mã hàng chính phẩm vải và khu vực sản xuất cũng như nguyên vật liệu ví dụ hàng chính phẩm có thể tạo 1 mã mới ở đó để điền số lượng tồn kho vào và tất cả các thư mục ở trong đó đều có thể tạo được 1 vải mới mã nguyên liệu mới các nhà gia công mới của từng khu vực chọn v.v.v để để thao tác Nhập tồn kho được nhanh hơn không phải tạo mã giao diện nhập mã mới nữa sao lại quay lại nhập tồn kho bị mất thời gian coi như là tạo mã mới cũng như tồn kho nhập cùng 1 lúc được ở đây

> Ở giao diện màn hình chính khi bấm các số mã hãng liên quan đến hàng chính phẩm sẽ hiện ra để chọn xem chi tiết không phải gõ đầy đủ nữa

> (20/12/2026, khách nhắc lại) các mã hàng khi tạo mới, hàng chính phẩm, nguyên vật liệu, vải không được cho phép xác nhận khi trùng mã hàng cảnh báo yêu cầu sửa xong mới cho phép xác nhận

## Cách hiểu

- "cắt may gặp hoàn thiện": hiểu là cắt, may, **giặt**, hoàn thiện, cùng các công đoạn khác shop đang dùng.
- "bấm các số mã hàng": hiểu là **gõ** vài số hoặc chữ của mã vào ô tìm trên trang chủ thì hiện danh sách mã để chọn.

## Phần A. Chặn mã trùng

**Hiện tại:** app đã chặn khi tạo mã hàng và mã NVL trùng, nhưng chỉ báo sau khi điền xong cả form và bấm Lưu, dòng báo hiện rồi tự mất. Việc kiểm chỉ ở trình duyệt: hai máy tạo cùng một mã gần như cùng lúc thì bản sau **ghi đè** bản trước, kể cả số tồn.

**Sau khi đổi:**

1. Vừa gõ mã xong là báo ngay dưới ô: "Mã A01 đã có (Áo thun cổ tròn). Đổi mã khác để lưu." Ô viền đỏ, nút Lưu bị khóa tới khi sửa thành mã chưa có. Các ô khác đã điền giữ nguyên.
2. Cạnh dòng báo có nút "Xem mã A01" để mở mã đang có.
3. Không phân biệt chữ hoa, chữ thường, khoảng trắng đầu cuối.
4. Áp dụng cho mã hàng, mã vải, mã NVL; tên nhà gia công thì không trùng trong cùng một công đoạn. Mã vải và mã NVL dùng chung một danh sách nên không được trùng nhau.
5. Server từ chối tạo mã đã có, không ghi đè.
6. Đổi mã của hàng đang có sang một mã khác đã tồn tại cũng bị chặn như vậy.
7. Tạo hàng loạt: hiện app tự **bỏ qua** dòng trùng rồi vẫn cho xác nhận. Đổi thành tô đỏ dòng trùng (trùng mã trong kho hoặc trùng nhau trong danh sách), nút xác nhận khóa tới khi sửa hoặc xóa dòng đó.
8. Giữ nguyên: phiếu **mua vải** gõ mã vải đang có nghĩa là mua thêm vải đó, không phải tạo trùng.

## Phần B. Nhập tồn đầu kỳ

**Hiện tại:** màn có 4 mục: Hàng thành phẩm, Hàng ở chi nhánh, Nguyên vật liệu, Vải. Chưa có khu vực sản xuất. Chưa có mã thì phải thoát ra tạo rồi quay lại.

### B1. Thêm mục Khu vực sản xuất

1. Thêm mục "🏭 Đang sản xuất". Trong đó chọn công đoạn: Cắt, In thêu, May, Giặt, Hoàn thiện và công đoạn tự tạo. Chỉ hiện công đoạn đang bật.
2. Chọn nhà gia công → chọn mã hàng → điền số cái theo màu; công đoạn nào đang theo dõi theo size thì điền theo size.
3. Lưu xong, nhà gia công đó "đang cầm" đúng số đã nhập. Từ đó trả hàng, chuyển công đoạn, xuất về kho như phiếu bình thường.
4. Đây là hàng có sẵn từ trước, nên **không** trừ vải và NVL, **không** tạo tiền công, **không** trừ Tồn quỹ, không vào lãi lỗ, không tính là hàng giao trong kỳ ở báo cáo sản xuất. Tiền công còn nợ từ trước nhập ở Nợ đầu kỳ như hiện nay.
   - **Giá trị** mỗi cái do app tự tính gần đúng: trung bình vải, NVL và công các bước đã làm, cùng cách Vốn thực tế đang tính hàng đang sản xuất. Vì hai bên dùng một cách tính nên không sinh lãi ảo. Giá trị này cộng vào **Vốn ban đầu**.
   - Giá trị phải **đi theo hàng** tới lúc về kho và bán ra. Nếu không, app coi phần làm trước đó là 0 đ, giá vốn bị thấp và báo lãi cao hơn thật.
5. Xóa một dòng đã nhập thì trừ lại số đang cầm. Hàng đã chuyển tiếp thì không cho xóa và báo rõ lý do.

### B2. Tạo mới ngay tại màn này

| Mục | Nút | Cần điền | Có thể điền thêm |
| --- | --- | --- | --- |
| Hàng thành phẩm, Hàng ở chi nhánh, Đang sản xuất | + Tạo mã hàng mới | Mã, ít nhất 1 màu, 1 size | Tên, giá bán, giá vốn |
| Vải | + Tạo mã vải mới | Mã, ít nhất 1 màu | Tên, giá mỗi mét |
| Nguyên vật liệu | + Tạo NVL mới | Mã, tên, đơn vị | Giá |
| Đang sản xuất | + Thêm nhà gia công | Tên, thuộc công đoạn đang chọn | Số điện thoại, ghi chú |

1. Tạo xong mã hiện ngay trên đầu danh sách, mở sẵn ô để điền số lượng. Không rời màn, các số đang điền dở không mất.
2. Mã và số tồn được lưu **cùng một lần** khi bấm "Lưu tồn đầu kỳ". Bỏ giữa chừng thì không có mã nào được tạo thừa.
3. Giá vốn hoặc giá để trống thì nhắc: "Chưa có giá, giá trị tồn đầu kỳ của mã này sẽ là 0 đ". Vẫn cho lưu và tạm tính 0 đ. Khi mã **có giá lần đầu**, app tự cập nhật giá trị của dòng đó, gồm cả Vốn ban đầu và giá vốn hàng đầu kỳ. Từ đó giá trị được chốt, đổi giá về sau không làm đổi Vốn ban đầu nữa.
4. Mã trùng xử lý theo Phần A, có nút "Dùng mã đang có" để điền số luôn.
5. Quyền giữ như từng loại hiện nay: người không được tạo mã hàng, NVL hay nhà gia công thì không thấy nút đó.

## Phần C. Gợi ý mã ở trang chủ

**Hiện tại:** gõ một phần mã thì danh sách đã tự lọc, nhưng nằm tận dưới các nút và ô thống kê. Trên điện thoại không nhìn thấy nên tưởng là phải gõ đủ mã.

**Sau khi đổi:**

1. Gõ từ 1 ký tự thì hiện bảng gợi ý ngay dưới ô tìm, tối đa 8 mã: ảnh nhỏ, mã, tên, số còn. Nhiều hơn thì có dòng "Xem tất cả N mã".
2. Bấm vào một mã là mở chi tiết mã đó.
3. Mã bắt đầu bằng chữ đang gõ xếp trước, rồi tới mã có chứa chữ đó, rồi tới tên. Không phân biệt dấu, hoa thường.
4. Không có mã khớp thì ghi "Không có mã nào khớp".
5. Xóa trắng ô hoặc bấm ra ngoài thì bảng đóng. Đang gõ lệnh (bán, nhập, trả…) thì không hiện, để không che lệnh.

## Điều kiện nghiệm thu

1. Đã có A01. Gõ "a01" ở form tạo mã: báo trùng ngay, nút Lưu khóa. Sửa thành A02: lưu được, các ô đã điền còn nguyên.
2. Hai máy cùng tạo A03: một máy thành công, máy kia báo trùng, dữ liệu máy đầu không đổi.
3. Nhập đầu kỳ 100 cái A01 màu đen ở nhà may Minh: Minh đang cầm 100; tồn vải, NVL, Tồn quỹ, nợ tiền công không đổi. Sau đó Minh trả 95 sang giặt: Minh còn 5, giặt có 95.
4. Trong màn đầu kỳ, tạo mã B05 (2 màu, 3 size) và điền số rồi lưu một lần: có mã B05 và đúng tồn. Làm tương tự với vải, NVL và nhà gia công mới.
5. Tạo mã B06 trong màn đầu kỳ rồi đóng, không lưu: không có B06 trong kho.
6. Gõ "76" ở trang chủ: hiện các mã có 76, bấm một mã thì mở đúng chi tiết.
   - Nhập đầu kỳ 100 cái đang may, mỗi cái app tính 60.000: Vốn ban đầu và Vốn thực tế cùng tăng 6.000.000, chênh lệch không đổi. Hoàn thiện rồi bán: giá vốn gồm 60.000 này cộng công các bước sau.
   - Nhập đầu kỳ 10 cái B07 chưa có giá: Vốn ban đầu +0. Sau đó điền giá vốn 50.000: Vốn ban đầu +500.000. Đổi tiếp thành 70.000: Vốn ban đầu không đổi.
7. Đúng trên cả điện thoại và máy tính.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 6.1 | Có tính. Mọi cách nhập số lượng hàng, NVL, vải ở khu vực tồn đầu kỳ đều vào vốn ban đầu. Chỉ nhập ngoài khu vực này mới là hàng mới | Như đề xuất. Đây là **thêm một khoản vào công thức Vốn ban đầu**, khách đã đồng ý rõ |
| 6.2 | App tự tính giá xấp xỉ theo từng đợt, lấy trung bình. Mã chưa có giá thì chưa tính, khi có thì tự cập nhật | Tính trung bình. Tự cập nhật **một lần** khi có giá đầu tiên rồi chốt, áp dụng cho mọi loại tồn đầu kỳ |
| 6.3 | Không phản hồi | Theo đề xuất: chỉ bắt buộc ô tối thiểu |
| 6.4 | Ở màn hình chính, gõ ký tự, số trùng với sản phẩm thì hiện mã liên quan | Đúng như Phần C |

## Đã làm (21/12/2026)

- Phần A: `local/dupcheck.mjs` (luật dùng chung), `local/kamy-trung.js` (báo khi gõ), server trả 409.
- Phần B: `local/openstock.mjs`, `POST /api/openstock`, `local/kamy-dauky.js`. Ca kiểm `DK-01` đến `DK-21`.
- Phần C: `local/kamy-goiy.js`. Ca kiểm `GY-01` đến `GY-04`.
- Khác với bản mô tả: hàng ở xưởng điền theo màu ở mọi công đoạn, vì app chỉ theo dõi hàng ở xưởng theo màu. Thứ chưa có giá thì lần mua đầu tiên quyết định giá, không bình quân với số 0 đ (nếu bình quân, giá bị kéo thấp một nửa và Vốn ban đầu lệch với Vốn thực tế).
- Gõ nhầm giá ở phiếu mua đầu tiên: sửa hoặc hủy đúng phiếu đó thì giá trị đầu kỳ và giá vốn đổi theo (không có trong bản mô tả, thêm sau khi soát).
- Việc nhỏ còn lại: giá lần đầu chỉ được áp khi có người đủ quyền đang mở app; ở tab Đang sản xuất gõ số âm bị hiểu là số dương; bảng gợi ý chỉ hiện "còn N" cho người có quyền xem tồn.
- Sửa kèm một lỗi có từ CR-017: khôi phục bản sao lưu có phiếu cũ giá 0 bị dừng giữa chừng.

## Ngoài phạm vi

Nhập tồn đầu kỳ từ file Excel; gộp các mã đã lỡ tạo trùng trước đây; bảng gợi ý ở các màn khác; tìm bằng AI.
