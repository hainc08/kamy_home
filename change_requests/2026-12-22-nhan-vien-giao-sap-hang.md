# CR-027: Nhân viên giao tìm mã, xem tồn và lập phiếu sắp hàng không giá

- Ngày yêu cầu: 22/12/2026 (khách đánh số "22")
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Rồi (`docs/spec/03` mục 3.8 trang việc, `01` mục 1.6 phiếu sắp hàng, `06` mục 6.2)
- Trạng thái dev: Đã merge vào dev — commit f207a0d, ngày 23/12/2026
- Liên quan: CR-003 (vai trò Nhân viên giao chỉ vào trang việc), CR-019 (vị trí để hàng), CR-004 (thanh báo khi hai bên chuyển cho nhau), CR-023 (quyền)

## Yêu cầu (nguyên văn)

> 22. ở giao diện của nhân viên giao hàng, phải có thanh tim kiếm như giao diện chính, tìm kiếm mã hàng thông tin số lượng mã hàng tồn bao nhiêu cái vị trí ở đâu phải thấy được hết vì đã cho phép nhân viên giao hàng được viết phiếu sắp hàng chờ bán rồi, ở giao diện phiếu sắp hàng chờ bán bỏ qua thao tác điền giá, chỉ cần chọn kênh bán , điền số lượng mầu , size như bình thường, cho phép tìm kiếm mã hàng như giao diện chính để biết thông tin số lượng hàng tồn đang năm các vị trí và không chỉnh sửa được. Làm phiếu xong thao tác chuyển thành phiếu bán hàng của chủ shop hoặc người được uỷ quyền sẽ viết nốt giá vào và chỉnh sủa lần cuối nếu có, giai đoạn chuyển giao này như đã nói đều có cảnh báo ở giao diện chính khi 1 bên chuyên giao cho nhau, nhưng khi xác nhận xong đơn hơn chuyển thành phiếu bán xong người được uỷ quyền xác nhận chính thức hoàn thành đơn hàng, số lượng, công nợ về đúng giá chị xác nhân phiếu

## Hiện tại (đọc từ code)

- Nhân viên giao (vai trò `ship`) không vào app, chỉ có trang việc (`local/viec.html`): xem đơn được giao, bấm Đã giao. Trang này chưa có ô tìm mã, chưa lập được phiếu sắp hàng. Câu "đã cho phép" của khách chưa đúng với bản đang chạy: đây là phần làm mới.
- Phiếu sắp hàng của app đã có: chọn kênh cửa hàng hoặc online, khách, màu, size, số lượng; không trừ kho; người có quyền bấm chuyển thành phiếu bán, lúc đó mới điền giá, trừ kho, ghi công nợ (PK-01).

## Sau khi đổi

1. Trang việc của Nhân viên giao có ô tìm mã như trang chủ (mã, tên không dấu, màu). Kết quả: ảnh, tên, số còn theo màu × size ở kho tổng, từng chi nhánh, đang chuyển, và vị trí để hàng (CR-019). Chỉ xem, không sửa được gì, không thấy giá vốn, giá bán.
2. Nút "+ Phiếu sắp hàng": chọn kênh bán, tìm mã, điền số theo màu × size như phiếu sắp hàng hiện nay, ghi chú; chọn khách nếu biết, không bắt buộc. Không có ô giá. Vượt số còn thì cảnh báo, vẫn lưu được (phiếu sắp hàng không trừ kho).
3. Lưu xong, trang chủ của Chủ shop và người có quyền chuyển phiếu sắp hàng thành phiếu bán hiện thanh báo "Có phiếu sắp hàng chờ duyệt", không cần tải lại.
4. Người có quyền mở phiếu, chọn khách, điền giá, sửa lần cuối, bấm chuyển thành phiếu bán và lưu: lúc này mới trừ kho, ghi công nợ, theo đúng giá vừa xác nhận.
5. Trang việc của người lập thấy trạng thái phiếu của mình: Chờ duyệt, Đã thành phiếu bán, Đã hủy. Phiếu đổi trạng thái thì máy nhân viên hiện báo.
6. Khi còn Chờ duyệt, người lập sửa hoặc hủy được phiếu của mình; đã chuyển thành phiếu bán thì không.
7. Server chặn: Nhân viên giao chỉ đọc được bản rút gọn của mã hàng (không giá), chỉ ghi được phiếu sắp hàng của chính mình khi còn chờ duyệt. Quyền "Lập phiếu sắp hàng" tích ở màn Nhân viên, mặc định bật cho Nhân viên giao.

## Ảnh hưởng số liệu

Không đổi công thức. Phiếu sắp hàng không trừ kho, không ghi nợ; số lượng, công nợ chỉ đổi khi người có quyền chuyển thành phiếu bán, theo giá người đó điền.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Có bắt chọn khách không | Không bắt; người duyệt chọn khi chuyển thành phiếu bán | Khách chỉ nói kênh bán, màu, size, số lượng |
| Nhân viên giao có thấy giá bán | Không | Khách nói bỏ qua giá; giá do người duyệt điền |
| Vị trí để hàng | Hiện khi làm xong CR-019, nên làm CR-019 trước hoặc cùng | Hai yêu cầu dùng chung ô vị trí |

## Đã làm

- Trang việc của Nhân viên giao (`local/viec.html`) có ba tab: Đơn giao, Tìm mã, Sắp hàng.
  - **Tìm mã:** tìm theo mã, tên, màu, không cần gõ dấu. Bấm vào mã thì hiện ảnh, số còn theo màu × size ở cửa hàng chính, từng chi nhánh, hàng đang chuyển, và vị trí để hàng của mọi nơi. Chỉ xem, không có giá.
  - **Sắp hàng:** nút "+ Phiếu sắp hàng". Chọn kênh Cửa hàng hoặc Online, chọn khách nếu biết, tìm mã rồi điền số theo màu × size; mỗi ô ghi "còn N". Vượt số còn thì cảnh báo, vẫn lưu được. Không có ô giá. Danh sách phiếu của mình ghi Chờ duyệt (sửa, hủy được), Đã thành phiếu bán, Đã hủy; phiếu đổi trạng thái thì trang hiện câu báo.
- Server (`local/viecpick.mjs`):
  - `GET /api/viec/kho`: bản rút gọn mã hàng, không giá. Số chi nhánh và đang chuyển dùng lại hàm server đã có (`branchStock`, `inTransit` ở `local/transfer.mjs`), cùng cách tính với app.
  - `POST /api/viec/pick`: tạo; sửa, hủy phiếu của chính mình khi còn chờ duyệt. Phiếu người khác 403, phiếu đã thành phiếu bán 409. Server kiểm kênh, khách, mã, màu, size, số lượng và bỏ mọi trường giá.
  - Tạo phiếu thì ghi tin vào Bàn giao như app. Hủy phiếu thì ghi dòng nhật ký hủy, xóa, chủ shop khôi phục được.
  - Ảnh: Nhân viên giao chỉ mở được ảnh đang gắn với mã hàng.
- Quyền "Lập phiếu sắp hàng" ở màn Nhân viên, trong khối Vai trò và quyền của Nhân viên giao. Mặc định bật, lưu ở `accounts.pick`. Người sửa chỉ bật được khi chính mình có quyền này. Tắt thì trang việc ẩn tab Sắp hàng và server trả 403.
- Trang chủ của Admin, Chủ shop và người có quyền chuyển phiếu sắp hàng thành phiếu bán hiện thanh "Có N phiếu sắp hàng chờ duyệt", không cần tải lại. Bấm vào thì mở danh sách Chờ chuyển (`KPAPP.openPicks`, nhóm `sap_hang_giao` trong `HTML_FIXES`).
- Chuyển thành phiếu bán vẫn đi đúng luồng cũ của app: người duyệt chọn khách, điền giá, sửa lần cuối rồi lưu. Lúc đó mới trừ kho, ghi công nợ theo giá vừa điền.
- Test: `test/viecpick.test.mjs` (7 ca); testcase giao diện SG-01…06 (`test/ui/z-sapgiao.mjs`).

## Tự chốt thêm, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Thanh báo đếm phiếu nào | Mọi phiếu sắp hàng còn chờ chuyển, không riêng phiếu của Nhân viên giao | Phiếu nào chờ chuyển cũng là việc người duyệt phải làm |
| "Hủy" phiếu của Nhân viên giao | Xóa phiếu và ghi nhật ký hủy, xóa, giống nút Xóa của app | App chỉ có hai trạng thái open và done; thêm trạng thái mới thì app sẽ coi phiếu đó vẫn đang chờ |
| Phiếu đã hủy hiện bao lâu ở trang việc | 30 ngày | Đủ để người lập biết, danh sách không dài mãi |
| Số "còn" trên ô nhập | Theo cửa hàng chính, gồm cả hàng chưa chia size như app | Phiếu sắp hàng thuộc cửa hàng chính |
| Mã dừng kinh doanh | Tìm thấy, có nhãn, không thêm vào phiếu được | Nhân viên vẫn cần biết hàng còn ở đâu |

## Sửa sau khi soát

Reviewer độc lập soát code, không thấy lỗi lộ giá hay ghi đè dữ liệu. Đã sửa các điểm dưới đây, có test kèm theo (`test/viecpick.test.mjs`, ca SG-07):

- Chủ shop đang bị tắt "Lập phiếu sắp hàng" mà tạo Nhân viên giao mới, hoặc đổi vai trò một người sang Nhân viên giao, thì người đó cũng bị tắt quyền này (trước đây quyền tự bật).
- Sửa, hủy phiếu gửi kèm phiên bản của phiếu. Phiếu vừa bị sửa ở máy khác thì server trả 409, không đè mất phần người kia vừa sửa.
- Khi đang gõ ở ô tìm, chỉ phần kết quả được vẽ lại, không đụng tới ô đang gõ, nên gõ dấu tiếng Việt không bị cắt ngang. Danh sách tự cập nhật (số tồn đổi, phiếu đổi) chờ người dùng rời ô mới vẽ lại, không mất khách vừa chọn, không mất chữ đang gõ.
- Bản rút gọn mã hàng gom tồn chi nhánh một lần, không quét lại theo từng mã (2.000 mã × 3 chi nhánh dưới 1,5 giây).
- Bật, tắt quyền thì trang việc của người đó cập nhật ngay.
- Tự hủy phiếu chỉ hiện một câu báo. Lần đầu tải danh sách mã bị lỗi mạng thì 3 giây sau tự thử lại. Bấm Sửa vào phiếu vừa mất thì báo, không mở form phiếu mới trống. Ô ghi "00" được coi là để trống.

Còn lại, chưa sửa: nếu người duyệt đã mở phiếu để chuyển thành phiếu bán mà Nhân viên giao sửa hoặc hủy đúng lúc đó, phiếu bán vẫn theo số người duyệt lưu (kho, công nợ đúng), nhưng trạng thái trên trang việc có thể lệch (ghi số đã sửa, hoặc ghi Đã hủy trong khi đơn đã bán). Muốn chặn hẳn phải sửa luồng chuyển phiếu của app; sẽ làm nếu gặp thật.
