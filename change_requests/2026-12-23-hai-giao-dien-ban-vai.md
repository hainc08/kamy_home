# CR-037: Hai giao diện trong một app: Sản xuất quần áo / bán hàng và Bán vải

- Ngày yêu cầu: 23/12/2026 (khách đánh số "35")
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Rồi (`docs/spec/06` §6.12, `00` §3.1, `07` §7.4)
- Trạng thái dev: Đã merge vào dev — commit 67837e0, ngày 23/12/2026 (phần Bán vải tắt cho tới khi khai VAI_MYSQL_*; chuyển dữ liệu thật chờ "CHỐT CHUYỂN")
- Liên quan: dự án Kamy vải (`C:\Users\Admin\work\kamyvai-web`), CR-003 (tài khoản, đăng nhập)

## Yêu cầu (nguyên văn)

> 35. Ở phần cài đặt của kamyhome trên chỗ ngôn ngữ thêm 2 giao diện mới có tên, sản xuất quần ao/bán hàng
> Và bán vải, đưa tất cả phần mềm của kamy vải vào mục bán vải khi chọn mục bán vải sẽ về giao diện bán vải, đang ở giao diện bán vải có thể quay về giao diện chính của kamyhome, coi như bê hết tất cả về kamyhome 2 phần này sẽ tách biệt hoàn toàn nhau không liên quan gì đến nhau, để tôi có thê kinh doanh được 2 kiểu khác nhau ở cùng 1 app

Bản đầu (cùng ngày) bị cắt ở chữ "và"; bản trên là bản đầy đủ khách gửi lại, câu cuối kết thúc ở "ở cùng 1 app". Chữ "Và" đầu dòng thứ hai nối hai tên giao diện, không phải ý thêm.

## Hiện tại

- **Kamyhome** (repo này): quản lý shop quần áo có xưởng may. Cài đặt có dòng "Ngôn ngữ (máy này)".
- **Kamy vải** là một app riêng ở dự án `kamyvai-web`: quản lý cửa hàng vải (kho theo cây, nhập, bán, công nợ VND và tệ, quỹ, vốn, lãi lỗ, lương, chi nhánh). App này có server Node riêng, database MySQL riêng, tài khoản và đăng nhập riêng (`kamy_sid`), quyền riêng.
- Hai app chưa nối với nhau.
- Kamyhome có mục Vải, NVL riêng: đây là vải xưởng mua về để may, không phải vải đem bán.

## Hiểu yêu cầu là

1. Ở **Cài đặt**, ngay trên dòng Ngôn ngữ, thêm dòng **Giao diện** có hai lựa chọn:
   - **Sản xuất quần áo / bán hàng**: app Kamyhome như hiện nay.
   - **Bán vải**: toàn bộ app Kamy vải, đủ mọi chức năng đang có.
2. Chọn Bán vải thì chuyển sang giao diện bán vải ngay. Ở giao diện bán vải có nút quay về Kamyhome, đặt ở cùng chỗ trong Cài đặt và ở đầu trang.
3. Hai bên tách biệt hoàn toàn:
   - riêng dữ liệu: hàng, khách, nhà cung cấp, công nợ, tồn quỹ, vốn, lãi lỗ, báo cáo, sao lưu;
   - không có số nào bên này cộng sang bên kia;
   - một người khách, nhà cung cấp có ở cả hai bên thì là hai bản ghi riêng.
4. Một website, một lần đăng nhập. Không phải đăng nhập lại khi chuyển giao diện.

## Cách làm (chủ dự án duyệt cách A ngày 23/12/2026)

| Cách | Làm thế nào | Được | Mất |
| --- | --- | --- | --- |
| **A (đề xuất)** | Đưa mã Kamy vải vào repo này (thư mục `vai/`). Server Kamyhome phục vụ thêm Kamy vải ở `/vai/`, với database và nhóm dữ liệu riêng. Tài khoản dùng chung của Kamyhome. Nút chuyển giao diện chỉ đổi trang. | Một website, một lần đăng nhập, một chỗ sao lưu và deploy. Dữ liệu vẫn tách riêng như khách muốn. | Phải nối quyền và tài khoản của Kamy vải vào tài khoản Kamyhome. Từ đó sửa Kamy vải thì sửa ở repo này. |
| B | Giữ hai website riêng, chỉ thêm nút nhảy qua lại và đăng nhập chung giữa hai website. | Ít đụng vào Kamy vải. | Vẫn là hai app, hai chỗ deploy, hai bộ tài khoản phải đồng bộ. Không đúng ý "bê hết về kamyhome". |

Đề xuất chọn A, giữ nguyên mọi công thức của Kamy vải: số liệu bán vải phải khớp bản Kamy vải đang chạy với cùng dữ liệu.

## Đã tự chốt (sửa được nếu khách muốn khác)

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Lựa chọn giao diện nhớ theo đâu | Theo máy, giống dòng Ngôn ngữ (máy này). Mở app thì vào giao diện dùng lần trước. | Khách đặt dòng này cạnh Ngôn ngữ |
| Ai thấy dòng Giao diện | Chỉ người được vào cả hai bên. Người chỉ làm một bên thì vào thẳng bên đó, không thấy dòng chọn. | Nhân viên cửa hàng vải không cần thấy xưởng may, và ngược lại |
| Quyền vào từng bên | Ở màn Nhân viên, Admin chọn vai trò ở khối "Phần Bán vải"; người chỉ làm bên vải thì có vai trò "Chỉ Bán vải". Bên Bán vải giữ vai trò, quyền của Kamy vải. Admin luôn vào được cả hai. | Tách biệt mà vẫn một tài khoản |
| Ngôn ngữ, cỡ chữ, màu | Mỗi bên giữ cài đặt riêng như hiện nay | Hai app vốn khác nhau |
| Mục Vải, NVL của Kamyhome | Giữ nguyên, không nối với kho bán vải | Khách nói hai phần không liên quan đến nhau |

## Câu hỏi cho khách

1. Xưởng may của shop có mua vải từ chính cửa hàng vải không? Nếu có, theo yêu cầu "tách biệt hoàn toàn" thì phải ghi hai lần: bên Bán vải ghi một phiếu bán, bên Kamyhome ghi một phiếu mua vải. Tiền và công nợ giữa hai bên cũng không tự trừ cho nhau. Khách đồng ý như vậy không?
2. Có cần một báo cáo gộp lãi lỗ hoặc tồn quỹ của cả hai bên không? Theo yêu cầu thì hiện là **không gộp**.
3. Kamy vải đang chạy thật ở đâu, đã có dữ liệu thật chưa? Khi gộp sẽ chuyển nguyên dữ liệu và tài khoản sang, giữ đúng số liệu (làm theo quy trình "CHỐT CHUYỂN").

## Khách đã trả lời (23/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 1. Xưởng may có mua vải của cửa hàng vải không | Không mua, bỏ qua | Không cần ghi hai lần, không nối hai kho vải |
| 2. Có báo cáo gộp hai bên không | Không gộp. Hai bên là hai mảng hoàn toàn khác nhau; gộp vào một app chỉ để một app vận hành được hai kiểu kinh doanh | Không có báo cáo, tồn quỹ, công nợ chung |
| 3. Kamy vải đang chạy ở đâu | Đang chạy trên kamy-vai-dev trên Hostinger | Dữ liệu và tài khoản lấy từ bản đó khi chuyển, theo quy trình "CHỐT CHUYỂN"; chưa đụng gì tới website, database của Kamy vải trên Hostinger |

Không còn câu nào chờ khách. Cách làm theo cách A (đã duyệt). Bản thiết kế: `docs/superpowers/specs/2026-12-23-hai-giao-dien-ban-vai-design.md`, đã duyệt 23/12/2026.

## Đã làm

- `vai/`: mã Kamy vải lấy từ `kamyvai-web` nhánh dev, commit `418cc8e` (tới CR-045 bên đó). Từ đây sửa Bán vải ở repo này. Không chép `docker-compose.yml` vì trùng tên container của bản gốc.
- `vai/server/app.mjs`: tách phần khởi động của server Kamy vải thành hàm để gắn vào server Kamyhome; `local/vai.mjs` nối đường dẫn, tài khoản, bật tắt.
- Màn Nhân viên có khối "Phần Bán vải", vai trò "Chỉ Bán vải"; Cài đặt hai bên có dòng Giao diện.
- `local/import-vai.mjs`: chuyển dữ liệu, tài khoản, ảnh từ bản riêng; xem trước, liệt kê tài khoản trùng, tự đối chiếu số sau khi ghi.

## Đã tự chốt khi làm

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Chủ shop Kamyhome có tự vào Bán vải không | Không, Admin phải bật | Hai mảng khác nhau, có thể khác người quản |
| Admin của bản Kamy vải cũ | Thành Chủ shop bên vải | Admin chỉ có một nguồn là `OWNER_EMAILS` |
| Tài khoản đang khóa bên vải, gộp vào người còn làm ở Kamyhome | Phiếu gộp, không cho vào Bán vải | Không mở lại quyền đã khóa |
| Đặt lại mật khẩu người có vào Bán vải | Chỉ Admin | Chủ shop Kamyhome đổi mật khẩu người khác là vào được dữ liệu bên vải |

## Còn lại

1. Bật trên trang dev: cần một database MySQL mới trên Hostinger và ba biến `VAI_MYSQL_*`. Chưa có thì dòng Giao diện không hiện, app chạy như cũ.
2. Chuyển dữ liệu thật từ kamy-vai-dev: chờ "CHỐT CHUYỂN" (cách làm ở `docs/van-hanh/runbook.md` mục 6b).

## Ảnh hưởng số liệu

Không đổi công thức của bên nào. Hai bên không dùng chung số liệu, nên không bên nào làm lệch số của bên kia.
