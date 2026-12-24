# CR-011: Chọn người cắt ngay khi lưu phiếu, người cắt tự hoàn thành phiếu cắt

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, 24/12/2026 (`docs/spec/03` mục 3.4 BR-CO-05, mục 3.8 BR-GV-07 đến 14; `07` mục 7.4). Thiết kế: `docs/superpowers/specs/2026-12-24-nguoi-cat-hoan-thanh-phieu-design.md`
- Trạng thái dev: Đã merge vào dev — commit a942020, ngày 24/12/2026
- Liên quan: CR-003 (giao việc cắt, trang việc; CR này **thay** bước Thủ kho xác nhận), CR-005 (mật mã khi sửa, xóa), CR-007 (số chờ cắt, đã cắt chưa giao)

## Yêu cầu (nguyên văn)

> Khi  tạo phiếu cắt hàng sau khi chọn mã hàng và mã vải cũng như số lượng cần cắt xong,  khi ta bấm vào lưu phiếu cắt hàng sẽ ra 1 giao diện kèm ghi chú ở giao diện này tôi muốn hiện giao diện người cắt và chọn người cắt luôn ở đó trên dòng ghi chú phải điền người cắt mới được phép hoàn thành xong phiếu cắt, khi bấm xác nhận xong lập tức phiếu cắt chuyển giao sang bên nhân viên cắt và màn hình người làm phiếu đã hoàn thành thao tác rồi quay về màn hình chính của  mục bàn giao việc, lúc này ở giao diện nhân viên cắt ở khu vực tổng cần làm , khi bấm vào sẽ hiện lên giao diện chính của phiếu đó có đầy đủ chức năng chọn ô định mức, viết số lượng lên tổng hoặc lên các size chọn cây và mầu sắc vải nói chung đầy đủ để hoàn thành phiếu, rồi hiện lê thông báo số vải chưa khớp số cắt án chọn bình thường tóm lại đó chính xác là giao diện của cắt hàng luôn rồi phải điền đầy đủ thông tin cả định mức hiện lên mới được hoàn thành phiếu, khi hoàn thành mọi thứ xong ở đây thì chính thức sản phẩm đã cắt xong và nằm ở kho cắt chờ người chuyển giao đi các công đoạn ,

## Hiện tại và sau khi đổi

| Bước | Hiện tại (CR-003) | Sau khi đổi |
| --- | --- | --- |
| Lưu phiếu cắt | Chỉ có ô Ghi chú. Lưu xong mới mở phiếu để chọn người cắt, có thể bỏ qua | Có ô **Người cắt** ngay trên ô Ghi chú, bắt buộc chọn |
| Lưu xong | Mở chi tiết phiếu cắt | Về màn chính mục **Bàn giao** |
| Người cắt mở phiếu | Thấy mã, màu, số lượng, ghi chú. Chỉ nhập được số đã cắt theo màu | Có đủ ô của màn báo cắt: định mức, số tổng hoặc theo size, cây vải, màu vải |
| Người cắt bấm xong | Phiếu vào "Đã báo xong, chờ xác nhận" | **Cắt xong chính thức** |
| Thủ kho | Phải nhập lại và bấm "Báo đã cắt" thì mới trừ vải | Không phải xác nhận. Chỉ chuyển giao hàng đi công đoạn sau |
| Trừ vải, NVL | Lúc Thủ kho bấm | Lúc người cắt hoàn thành |

## Khách nhắc lại (22/12/2026, mục 23, trước ghi ở CR-028)

> ở giao diện của nhân viên cắt hàng, khi người làm phiếu cắt hàng xong , bên giao diện nhận được phiếu khi click vào phải là chính giao diện cắt hàng như cắt hàng của giao diện chính, người cắt được phép chỉnh sửa mọi thứ trước khi xác nhận, xác nhận xong chính thức cắt xong, mã hàng chờ chuyển giao bình thường

Thêm vào CR này:

- Người cắt mở phiếu thì thấy **đúng màn cắt hàng của trang chính**, đã điền sẵn những gì người lập phiếu ghi.
- Trước khi xác nhận, người cắt sửa được mọi ô, kể cả thêm hoặc bớt mã, màu, size, cây vải.
- Xác nhận xong là cắt xong chính thức, hàng vào phiếu cắt nháp chờ giao như bình thường. Chủ shop nhận thông báo; sau đó chỉ chủ shop sửa được, kèm mật mã và lý do.
- Người cắt dùng chính hàm cắt hàng của app, không viết lại phép tính, để tồn vải, giá vốn ra y hệt khi chủ shop bấm. Người cắt không thấy giá vải, giá vốn.

## Khách chốt cách làm (24/12/2026)

> Người cắt vải bấm xong thì vải trừ trực tiếp luôn trên hệ thống,

## Quy tắc

### A. Lưu phiếu cắt và chọn người cắt

1. Ô Người cắt liệt kê các tài khoản Nhân viên cắt đang hoạt động, kèm số phiếu đang chờ của từng người. Chưa chọn thì nút Lưu bị khóa, ghi rõ "Chọn người cắt để lưu phiếu".
2. Có thêm lựa chọn **"Tôi tự cắt"** cho người đang lập phiếu. Shop chưa có tài khoản nhân viên cắt vẫn lập được phiếu. Phiếu này báo cắt ở màn cũ trong app.
3. Phiếu và người cắt lưu **cùng một lần** ở server. Không có trường hợp có phiếu mà không có người nhận.
4. Người được quyền ghi phiếu sản xuất thì được chọn người cắt khi lập phiếu. Đổi người sau đó vẫn theo BR-GV-01, BR-GV-03.
5. Máy người cắt hiện phiếu ngay, không cần tải lại.

### B. Người cắt hoàn thành phiếu

1. Bấm "Tổng cần làm" (hoặc một phiếu) thì mở màn của phiếu đó, có đúng các ô và cảnh báo như màn báo cắt trong app. Mã, màu, vải, định mức từ phiếu được điền sẵn.
2. Cắt thêm màu khác ngoài phiếu thì bấm "Cắt thêm màu khác", như màn hiện có.
3. Chỉ hoàn thành được khi đủ:
   - ít nhất một màu có số lượng lớn hơn 0;
   - mỗi mã đã chọn vải và có **định mức** lớn hơn 0;
   - đã chọn cây vải, với vải có theo dõi theo cây;
   - nếu điền theo size thì tổng các size bằng số đã cắt của màu đó.

   Thiếu ô nào thì báo đúng ô đó và đưa tới chỗ cần điền.
4. **Số vải chưa khớp số cắt:** hiện thông báo và các lựa chọn xử lý vải thừa như app đang có (cộng lại vào tồn, đổi hoặc bán, ghi hao hụt). Chọn xong thì hoàn thành được, không chặn.
5. Trước khi hoàn thành có bảng tóm tắt: số cắt so với phiếu, số vải dùng, vải còn lại. Bấm xác nhận lần cuối mới lưu.
6. Hoàn thành thì cùng lúc: phiếu thành **Đã cắt**, hàng vào **Phiếu cắt nháp** (kho cắt) chờ chuyển giao, vải và NVL bị trừ. Cách tính giống hệt khi Thủ kho báo cắt hiện nay.
7. Tất cả thay đổi ở mục 6 lưu **một lần trọn vẹn** ở server. Bấm hai lần, mất mạng rồi bấm lại, hoặc Thủ kho và người cắt cùng bấm thì chỉ trừ vải một lần.
8. Đang điền dở mà thoát ra thì số liệu được giữ trên máy, mở lại điền tiếp.
9. Bàn giao có tin báo "Phiếu #12 đã cắt xong, 118 cái, chờ chuyển giao".

### C. Sau khi hoàn thành

1. Người cắt xem lại được phiếu đã xong của mình, **không tự sửa được**, vì vải đã trừ và hàng có thể đã giao đi.
2. Ghi sai thì Thủ kho, Chủ shop, Admin xóa phiếu báo cắt theo quy tắc hiện có (mật mã, lý do; hàng đã chuyển tiếp thì không xóa được). Vải được hoàn lại, phiếu **quay về Chờ cắt** cho đúng người cắt để làm lại.
3. Thủ kho, Chủ shop, Admin vẫn báo cắt thay được.

### D. Quyền và dữ liệu (chặn ở server)

1. Người cắt chỉ mở, hoàn thành được phiếu đang giao cho mình.
2. Server gửi thêm cho người cắt: định mức, mã vải, màu, cây vải và số mét còn của **các vải dùng cho phiếu đó**. **Không gửi giá vải, tiền, giá vốn, khách, công nợ.** Các dòng "≈ … đ" ở màn gốc bị bỏ trên màn của người cắt.
3. Định mức người cắt sửa được nhớ lại cho mã hàng như app đang làm. Lịch sử ghi ai sửa, số cũ → số mới, vì định mức ảnh hưởng giá thành.

## Rủi ro kỹ thuật

- Trang của người cắt hiện là trang nhỏ riêng, không nạp app. Việc tính vải theo cây, trừ NVL hiện nằm trong trình duyệt của app và cần nhiều dữ liệu có giá. Phải đưa phần tính này lên server cho người cắt, kết quả khớp từng số với cách Thủ kho báo cắt. Cần bản thiết kế riêng trước khi code.
- Bỏ bước Thủ kho kiểm nghĩa là người cắt ghi sai thì tồn vải sai ngay. Giảm bớt bằng bảng tóm tắt (B5), cảnh báo lệch vải (B4) và lịch sử thay đổi.

## Chuyển tiếp từ CR-003

- Phiếu đang chờ cắt mà chưa giao cho ai: giữ nguyên, chọn người trong chi tiết phiếu như cũ.
- Phiếu đã "báo xong, chờ xác nhận" lúc cập nhật: quay về Đang làm với số đã nhập điền sẵn, người cắt điền nốt vải, định mức rồi hoàn thành. Thủ kho cũng làm thay được.

## Điều kiện nghiệm thu

1. Chưa chọn người cắt: không lưu được phiếu. Chọn rồi lưu: về màn Bàn giao, máy người cắt hiện phiếu ngay.
2. Người cắt bỏ trống định mức, hoặc chưa chọn cây vải: không hoàn thành được, báo đúng ô thiếu.
3. Phiếu 120 cái, cắt thực 118, định mức 1,2 m: hoàn thành xong vải giảm đúng 141,6 m theo cây đã chọn, kho cắt có 118 cái, phiếu thành Đã cắt. Thủ kho không phải bấm gì.
4. Cùng một phiếu, cho người cắt hoàn thành và cho Thủ kho báo cắt trên hai bộ dữ liệu giống nhau: tồn vải, NVL, kho cắt, giá vốn bằng nhau.
5. Lấy ra 150 m mà cắt hết 141,6 m: hiện thông báo chưa khớp và các lựa chọn xử lý phần thừa.
6. Bấm hoàn thành hai lần liền, hoặc hai máy cùng bấm: vải chỉ trừ một lần.
7. Xem dữ liệu server gửi cho máy người cắt: không có giá hay tiền nào.
8. Người cắt khác gửi lệnh hoàn thành phiếu này thẳng lên server: bị từ chối.
9. Thủ kho xóa phiếu báo cắt: vải hoàn lại đủ, phiếu hiện lại ở máy người cắt.
10. Đúng trên cả điện thoại và máy tính.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Shop chưa có tài khoản người cắt | Có "Tôi tự cắt" | Bắt buộc chọn mà không có ai thì không lập được phiếu nào |
| Thủ kho có xác nhận lại không | Không | Khách viết "hoàn thành xong ở đây thì chính thức đã cắt xong" |
| "Màn hình chính của mục bàn giao việc" | Màn Bàn giao | Là mục duy nhất có tên này trong app |
| Vải lệch số cắt | Cảnh báo, không chặn | Khách viết "ấn chọn bình thường" |
| Người cắt tự sửa phiếu đã xong | Không | Tránh lệch tồn vải và hàng đã giao đi |
| Người cắt thấy giá vải | Không | Giữ nguyên tắc của CR-003 |

## Ngoài phạm vi

Một phiếu chia cho nhiều người cắt; tính tiền công cắt theo người; chuyển giao hàng từ kho cắt đi công đoạn khác (giữ như hiện nay).
