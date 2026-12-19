# CR-006: Chặn mã trùng, nhập tồn đầu kỳ đủ khu vực và tạo mã ngay tại chỗ, gợi ý mã ở trang chủ

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.1, `03` mục 3.2, `04` mục 4.4, `05` mục 5.5 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
- Liên quan: CR-001 (ai được nhập tồn đầu kỳ)

## Yêu cầu (nguyên văn)

> Tạo mã trùng không cho phép nhập hiện báo cáo sửa lại không trùng mới cho nhập

> Trong mục nhập tồn kho đầu kỳ thêm các mục của khu vực của khu vực sản xuất vào như cắt may gặp hoàn thiện vv.. Cho phép tạo mã mới ở tất cả các mã hàng chính phẩm vải và khu vực sản xuất cũng như nguyên vật liệu ví dụ hàng chính phẩm có thể tạo 1 mã mới ở đó để điền số lượng tồn kho vào và tất cả các thư mục ở trong đó đều có thể tạo được 1 vải mới mã nguyên liệu mới các nhà gia công mới của từng khu vực chọn v.v.v để để thao tác Nhập tồn kho được nhanh hơn không phải tạo mã giao diện nhập mã mới nữa sao lại quay lại nhập tồn kho bị mất thời gian coi như là tạo mã mới cũng như tồn kho nhập cùng 1 lúc được ở đây

> Ở giao diện màn hình chính khi bấm các số mã hãng liên quan đến hàng chính phẩm sẽ hiện ra để chọn xem chi tiết không phải gõ đầy đủ nữa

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
7. Giữ nguyên: phiếu **mua vải** gõ mã vải đang có nghĩa là mua thêm vải đó, không phải tạo trùng.

## Phần B. Nhập tồn đầu kỳ

**Hiện tại:** màn có 4 mục: Hàng thành phẩm, Hàng ở chi nhánh, Nguyên vật liệu, Vải. Chưa có khu vực sản xuất. Chưa có mã thì phải thoát ra tạo rồi quay lại.

### B1. Thêm mục Khu vực sản xuất

1. Thêm mục "🏭 Đang sản xuất". Trong đó chọn công đoạn: Cắt, In thêu, May, Giặt, Hoàn thiện và công đoạn tự tạo. Chỉ hiện công đoạn đang bật.
2. Chọn nhà gia công → chọn mã hàng → điền số cái theo màu; công đoạn nào đang theo dõi theo size thì điền theo size.
3. Lưu xong, nhà gia công đó "đang cầm" đúng số đã nhập. Từ đó trả hàng, chuyển công đoạn, xuất về kho như phiếu bình thường.
4. Đây là hàng có sẵn từ trước, nên **không** trừ vải và NVL, **không** tạo tiền công, **không** trừ Tồn quỹ, không vào lãi lỗ, không tính là hàng giao trong kỳ ở báo cáo sản xuất. Tiền công còn nợ từ trước nhập ở Nợ đầu kỳ như hiện nay.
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
3. Giá vốn hoặc giá để trống thì nhắc: "Chưa có giá, giá trị tồn đầu kỳ của mã này sẽ là 0 đ". Vẫn cho lưu. Giá trị được chốt lúc lưu, sửa giá sau này không đổi Vốn ban đầu.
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
7. Đúng trên cả điện thoại và máy tính.

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | Hàng đang sản xuất nhập đầu kỳ có cộng vào **Vốn ban đầu** không? | Có. Vốn thực tế đã tính hàng đang sản xuất, nếu Vốn ban đầu không tính thì phần chênh lệch báo lãi ảo đúng bằng số hàng này. Đây là **thêm một khoản vào công thức Vốn ban đầu**, trái quy tắc "không đổi công thức", nên cần bạn đồng ý rõ |
| 2 | Giá trị một cái đang sản xuất tính thế nào? | Dùng cách app đang tính cho hàng đang sản xuất (vải, NVL, công các bước đã làm), chốt lúc lưu. Mã mới chưa có định mức thì cho gõ tay giá mỗi cái |
| 3 | Tạo mã ở màn đầu kỳ có cần đủ ảnh, giá gia công, định mức NVL không? | Không, chỉ ô tối thiểu cho nhanh. Bổ sung sau ở màn Sửa mã |
| 4 | Hiểu "bấm các số mã hàng" như trên đã đúng chưa? | Cần hỏi lại khách. Nếu ý khách là bấm vào ô thống kê "N mã hàng" để hiện danh sách thì sửa Phần C |

## Ngoài phạm vi

Nhập tồn đầu kỳ từ file Excel; gộp các mã đã lỡ tạo trùng trước đây; bảng gợi ý ở các màn khác; tìm bằng AI.
