# CR-008: Hỏi tạo mã tiếp, nhớ giá bán theo từng khách, ngôn ngữ và cỡ chữ

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.1 và 1.4, `04` mục 4.1 sau khi duyệt)
- Trạng thái dev: **Chưa làm** (chưa merge vào dev), chờ chốt mục "Cần chốt"
- Liên quan: CR-006 (chặn mã trùng). Bản đối chiếu với báo cáo của khách, mục A1 và A2

## Yêu cầu (nguyên văn)

> Khi tạo 1 mã mới sau khi xác nhận xong mã mới đó, hệ thống sẽ hỏi để xác nhận bạn có muốn tạo mã mới tiếp không, nếu xác nhận không thì sẽ quay về lại trang chủ, nếu xác nhận có thì sẽ ra giao diện chuẩn bị mã mới tiếp lưu lại hết thông tin đã làm của mã trước đó nhưng ảnh và tên mã hàng cũ vừa tạo sẽ mất đi

> Những mã bán hàng đã bán cho khách nào rồi Thì tự nhớ giá của mã đó ở thời điểm thay đổi hoặc phát sinh gần nhất theo đến về sau Áp dụng cả ở xưởng xuất đi và chi nhánh bán đi

> Phần bán vải trong cài đặt thêm tiêng anh và tiếng trung, chỉnh cỡ chữ to bé tuỳ thích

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
2. Tìm theo thứ tự: đúng mã, màu, size → cùng mã, màu → cùng mã. Không có thì dùng giá bán chung của mã.
3. "Gần nhất" tính theo lúc bán hoặc lúc sửa phiếu, cái nào sau thì lấy.
4. Xưởng và từng chi nhánh nhớ **riêng**. Giá bán ở chi nhánh B không ảnh hưởng giá ở xưởng hay chi nhánh khác.
5. Không lấy giá từ: phiếu đã hủy, phiếu xuất khác 0 đ, phiếu bán thanh lý.
6. Khách lẻ không ghi tên thì dùng giá bán chung.
7. Dưới ô giá ghi rõ nguồn: "Giá bán cho khách này ngày 10/12/2026. Giá chung: 200.000". Bấm vào giá chung để dùng giá chung.
8. Người bán vẫn sửa được giá. Giá đã tự gõ thì không bị điền đè khi đổi khách. Lưu phiếu xong, giá mới là giá được nhớ cho lần sau.
9. Đổi giá bán chung của mã không làm đổi giá đã nhớ của khách cũ.
10. Dùng được ngay với các phiếu bán cũ, không phải nhập lại. Không đổi phiếu đã lưu, công nợ, báo cáo.
11. Cảnh báo bán dưới giá thành giữ nguyên.

Áp dụng: phiếu bán ở xưởng, phiếu bán ở chi nhánh, phiếu sắp hàng và phiếu trở hàng chuyển thành phiếu bán.

## Điều kiện nghiệm thu

1. Tạo A01 (2 màu, 3 size, giá 200.000, tồn 10), chọn Có: form mới còn màu, size, giá; mã, tên, ảnh, số tồn trống. Tạo A02 xong: A01 không đổi.
2. Chọn Không: về trang chủ.
3. Bán A01 cho khách Lan 180.000, lần sau chọn Lan và A01: tự điền 180.000. Khách khác: 200.000.
4. Sửa phiếu của Lan thành 175.000: lần sau điền 175.000.
5. Chi nhánh B bán A01 cho Lan 190.000: ở B lần sau điền 190.000, ở xưởng vẫn 175.000.
6. Hủy phiếu gần nhất: quay về giá của lần trước đó.
7. Đổi giá chung A01 thành 220.000: Lan vẫn 175.000, khách mới 220.000.
8. Đúng trên cả điện thoại và máy tính.

## Cần chốt

| # | Câu hỏi | Đề xuất |
| --- | --- | --- |
| 1 | Yêu cầu này khách gửi cho kamyhome, hay là bản cũ của Kamy vải gửi lại? | Làm A và B cho kamyhome vì báo cáo ngày 18/12 của khách về kamyhome cũng có hai ý này. Bỏ C |
| 2 | Cỡ chữ ở kamyhome cần chỉnh tự do (kéo to nhỏ) hơn 4 mức hiện có không? | Không. Nếu khách cần thì thêm thanh kéo 70 đến 160% như Kamy vải |
| 3 | Sửa phiếu cũ mà chỉ sửa ghi chú, có tính là lần gần nhất không? | Có, để giống Kamy vải. App không lưu riêng lúc đổi giá |
| 4 | Số tồn ban đầu để trống khi tạo mã tiếp, trong khi khách viết "lưu lại hết thông tin"? | Để trống. Giữ lại dễ sinh tồn ảo |

## Ngoài phạm vi

Nhớ giá nhập theo nhà cung cấp; bảng giá riêng nhập tay cho từng khách; in hóa đơn bằng tiếng Anh, tiếng Trung; mọi thay đổi ở app Kamy vải.
