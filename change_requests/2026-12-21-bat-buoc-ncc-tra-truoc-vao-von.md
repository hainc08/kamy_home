# CR-021: Nhập hàng phải ghi nhà cung cấp; tiền trả dư, trả trước tính vào vốn

- Ngày yêu cầu: 21/12/2026 (hai ý đầu của yêu cầu khách đánh số "19")
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.4, `03` mục 3.6, `05` mục 5.5 sau khi duyệt)
- Trạng thái dev: **Chưa làm**, đợt 3, cùng CR-014 phần A, B (chưa merge vào dev)
- Liên quan: CR-017 (chặn phiếu thiếu thông tin: phần A mở rộng thêm), CR-014 (tệp nhà cung cấp theo nơi), CR-009 (chi nhánh nhập hàng), CR-022 (phiếu nhập bằng tệ, phần còn lại của cùng yêu cầu)

## Yêu cầu (nguyên văn)

> nhập vải , nvl , hàng hoá ko ghi nhà cc không cho phép nhập, trả dư hoặc trả trước cho nhập vào vốn, cước phiếu nhập tệ đổi theo tỷ giá mỗi lần thanh toán tiền cho nhà cung cấp, nhưng vẫn theo trên phiếu để biết giá trị gốc của mặt hàng mình mua, và biết thực tế sản phẩm của mình khi nhập về là bao nhiêu tiền để biết được giá vốn để bán hàng tránh bán thấp hơn giá vốn

CR này làm hai ý: "không ghi nhà cung cấp không cho phép nhập" và "trả dư hoặc trả trước cho nhập vào vốn".

## Hiện tại

- Phiếu nhập vải không chọn nhà cung cấp vẫn lưu được, app coi là **đã trả đủ** và trừ Tồn quỹ. Phiếu mua NVL và phiếu nhập hàng cũng không bắt buộc.
- Trả nhà cung cấp nhiều hơn số nợ: app cho lưu và báo "phần dư sẽ tính là trả trước". Nhưng ở Vốn thực tế phần dư đó **biến mất**.

Ví dụ nợ 6 triệu, trả 10 triệu:

| | Trước khi trả | App đang tính sau khi trả | Đúng ra |
| --- | --- | --- | --- |
| Tồn quỹ | 50 triệu | 40 triệu | 40 triệu |
| Còn nợ nhà cung cấp | 6 triệu | 0 | 0 |
| Đã trả trước cho nhà cung cấp | 0 | không hiện | 4 triệu |
| Sau khi trả hết nợ | 44 triệu | **40 triệu** | **44 triệu** |

Vốn tụt ảo 4 triệu. Chiều ngược lại, khách trả dư thì vốn tăng ảo.

## Phần A. Bắt buộc nhà cung cấp

1. Nhập vải, mua NVL, nhập hàng hóa: chưa chọn nhà cung cấp thì nút lưu khóa và ghi rõ "Chưa chọn nhà cung cấp". Server cũng từ chối.
2. Ngay cạnh có nút thêm nhà cung cấp mới. Mua lẻ ngoài chợ thì tạo một nhà cung cấp, ví dụ "Mua lẻ chợ".
3. Không áp cho tồn đầu kỳ, hàng từ hoàn thiện về kho, chuyển hàng nội bộ, kiểm kê: các loại này không mua của ai.
4. Phiếu cũ thiếu nhà cung cấp giữ nguyên số liệu và hiện trong danh sách "Phiếu còn thiếu thông tin" của CR-017. Sửa phần khác vẫn lưu được.
5. Có nhà cung cấp rồi thì số trả ngay mặc định theo từng màn như hiện nay, phần chưa trả là nợ.

## Phần B. Tiền trả dư, trả trước tính vào vốn

1. Vốn thực tế thêm dòng **"Đã trả trước cho nhà cung cấp, xưởng"**, cộng vào phần đang có. Gồm nhà cung cấp hàng, vải, NVL và xưởng gia công.
2. Thêm dòng **"Khách trả trước, trả dư"** vào phần Shop còn nợ, vì shop đang giữ tiền của khách.
3. Mỗi người tính riêng: trả dư cho người này không trừ vào nợ người kia.
4. Trả trước khi chưa có phiếu mua nào cũng ghi được. Lần mua sau tự trừ vào số trả trước.
5. Màn công nợ nhà cung cấp có mục "Đang trả trước" và tổng số.

## Ảnh hưởng số liệu

**Phần B đổi cách tính Vốn thực tế**, theo yêu cầu khách. "Sau khi trả hết nợ" và "So với vốn ban đầu" đổi đúng bằng số đang trả dư. Tồn quỹ, công nợ từng người, giá vốn, lãi lỗ không đổi.

## Điều kiện nghiệm thu

1. Nhập vải, NVL, hàng hóa không chọn nhà cung cấp: không lưu được; gửi thẳng lên server cũng bị từ chối.
2. Ví dụ ở bảng trên: "Sau khi trả hết nợ" trước và sau đều là 44 triệu.
3. Trả trước 5 triệu cho nhà cung cấp chưa có phiếu nào, sau đó mua chịu 5 triệu: hết nợ, vốn không đổi ở cả hai bước.
4. Khách đang hết nợ trả dư 1 triệu: Tồn quỹ +1 triệu, "Sau khi trả hết nợ" không đổi.
5. Nợ A 3 triệu, trả dư B 2 triệu: hiện nợ 3 triệu và trả trước 2 triệu, không gộp thành 1 triệu.
6. Nhập tồn đầu kỳ và nhập kho từ hoàn thiện không bị đòi nhà cung cấp.
7. Khôi phục bản sao lưu có phiếu cũ thiếu nhà cung cấp vẫn chạy hết.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Khách trả dư | Tính luôn, vào phần shop còn nợ | Cùng một lỗi, chỉ sửa một chiều thì vốn vẫn sai |
| Phiếu cũ không có nhà cung cấp | Liệt kê, không tự điền | App không biết đã mua của ai |
