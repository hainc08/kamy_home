# Danh mục màn hình Kamyhome

Khảo sát ngày 25/12/2026 trên nhánh `dev` (commit `a3aed3f`): đọc mã và mở app thật với dữ liệu giả, ở 375px và 1440px.
**Mockup đã dựng: 292 màn. Trạng thái duyệt từng màn ghi ở mục 6.** Đường dẫn `index.html:656` nghĩa là file và số dòng.

## 1. Công nghệ giao diện

| Mục | Hiện trạng |
| --- | --- |
| Framework, thư viện UI | Không có. JavaScript thuần, không bước build |
| App chính | Một file `index.html` 8.381 dòng (prototype của khách, repo quy định không sửa), mọi thay đổi đi qua `HTML_FIXES` ở `local/server.mjs` và các file `local/kamy-*.js` |
| CSS | Khối `<style>` ở dòng 9–313, thêm 43 lần chèn `<style>` bằng JS, 1.649 chỗ `style="…"` viết thẳng trong thẻ, 176 `!important` (các file `local/` thêm 57) |
| Chuyển màn | Màn chính là `<section id="v-…">`, đổi bằng `show()` (`index.html:656`) và `setType()` (`:1780`). Không đổi URL |
| Bảng trượt, hộp hỏi | `sheet()` vẽ vào `#sh`, `ask()` vẽ vào `#sh2` (`index.html:611`) |
| Icon | Emoji |
| Font | `system-ui` (`index.html:41`) |
| Trang riêng | `local/login.html`, `local/viec.html`, màn báo cắt `/viec/cat` (chính app, thêm `local/kamy-cat.js`), phần Bán vải ở `vai/web` |
| Server | Node ≥ 20, `node:http`, MySQL |

**Phải giữ khi thiết kế lại:** 8 màu giao diện, 4 cỡ chữ, 3 ngôn ngữ (VI, EN, 中文), đổi tên mục, logo riêng, ẩn bớt loại phiếu trong Cài đặt; lệnh AI và nói ở mọi ô tìm; bố cục bảng màu × size trên điện thoại khách đã duyệt ở CR-052.

**Hệ quả cho bước viết code:** kiểu dáng nằm rải trong chuỗi HTML do JS sinh ra, nên không thể chỉ thay một file CSS. Cần bàn cách làm riêng sau khi duyệt mockup.

## 2. Bảng màn hình

Viết tắt vai trò: **AD** Admin, **CS** Chủ shop, **BH** Bán hàng, **TK** Thủ kho, **SX** Quản lý sản xuất, **KT** Kế toán, **CN** Cửa hàng chi nhánh, **Cắt**, **Giao** nhân viên cắt, giao, **Vải** chỉ dùng Bán vải.
Cột vai trò là quyền **mẫu** (`local/accounts.mjs`, `docs/spec/00-tong-quan.md` mục 3.2); từng người còn được bật, tắt riêng. "Tất cả" là 7 vai trò vào app chính.
Mỗi màn hình (trừ mục A) không có URL riêng, tất cả nằm ở `/`.

### A. Có URL riêng, dùng chung

| Màn | Route | File | Vai trò | Chức năng, dữ liệu | Nút và form | Trạng thái duyệt |
| --- | --- | --- | --- | --- | --- | --- |
| Đăng nhập | `/` khi chưa đăng nhập | `local/login.html` | Mọi người | Vào app | Tài khoản, Mật khẩu, Đăng nhập; dòng báo lỗi | Chờ duyệt, xem mục 6 |
| Màn chờ | `/` lúc mở | `local/mancho.mjs` | Tất cả | Đang tải; sau 8 giây báo mạng chậm; không kết nối được | Tải lại | Chờ duyệt, xem mục 6 |
| Dải mất mạng | mọi màn | `local/kamy-shim.js` (`#kpnet`) | Tất cả | Báo mất kết nối lúc đang dùng | – | Chờ duyệt, xem mục 6 |
| Trang lỗi 404 | URL lạ | `local/server.mjs` | Mọi người | **Chưa có giao diện**, chỉ trả JSON `{"error":"not_found"}` | – | Chờ duyệt, xem mục 6 |
| Đăng xuất | `/logout` | `local/server.mjs` | Mọi người | Không có màn, quay về đăng nhập | – | – |
| Trang việc: người giao | `/` | `local/viec.html` | Giao | Tab Đơn giao (theo ngày), Tìm mã, Sắp hàng | Ngày giao; nhận, giao xong, chốt số thực giao, xin hủy kèm lý do; tìm mã, sửa vị trí để hàng; lập, sửa, hủy phiếu sắp hàng | Chờ duyệt, xem mục 6 |
| Trang việc: người cắt | `/` | `local/viec.html` | Cắt | Phiếu được giao, đã cắt xong | Cắt hàng trực tiếp (tìm mã, ghi chú, tự lập phiếu), mở màn báo cắt | Chờ duyệt, xem mục 6 |
| Báo cắt của người cắt | `/viec/cat?id=` | `index.html`, `local/kamy-cat.js`, `local/catvai.mjs` | Cắt | Màn Báo cắt hàng nhưng không hiện giá | Số lượng màu × size, vải theo cây, vải thừa, hoàn thành | Chờ duyệt, xem mục 6 |

### B. Màn chính

| Màn | Hàm, file | Vai trò | Dữ liệu hiển thị | Nút và form | Trạng thái duyệt |
| --- | --- | --- | --- | --- | --- |
| Kho (trang chủ) | `v-kho`, `index.html:328` | Tất cả (nút theo quyền) | Nơi làm việc, việc cần xử lý, số liệu tổng, 5 công đoạn, danh sách mã kèm bảng màu × size, chi tiết tồn | Ô lệnh (đính kèm, nói, gửi), lệnh ghim, ví dụ AI; Tạo mã, Tạo công đoạn, Xuất PDF; 16 nút nhóm; mỗi mã 12 nút; xếp, lọc tồn | Chờ duyệt, xem mục 6 |
| Nhập hàng | `v-phieu`, `:348` | AD CS TK | Phiếu đang soạn, phiếu sắp hàng đã lưu | NCC, + Mới, gõ mã, số lượng màu × size, giá, Tiếp tục, Làm lại | Chờ duyệt, xem mục 6 |
| Bán / Xuất | `v-phieu` | AD CS BH TK CN | Như trên, có "còn n" từng size | Kênh bán (4 loại), khách, giá bán chung, bảng số lượng | Chờ duyệt, xem mục 6 |
| Khách trả hàng | `v-phieu` | AD CS TK CN | Như trên | Khách, ô "Cộng hàng trả lại vào kho" | Chờ duyệt, xem mục 6 |
| Trả hàng NCC | `v-phieu` | AD CS BH TK CN | Như trên | NCC, bảng số lượng | Chờ duyệt, xem mục 6 |
| Phiếu sắp hàng | `v-phieu` | AD CS BH TK CN | Phiếu chờ chuyển, đã chuyển, tất cả | Kênh, khách, bảng số lượng, Lưu phiếu sắp hàng | Chờ duyệt, xem mục 6 |
| Khu vực sản xuất: Tổng quan | `v-phieu` | AD CS TK SX KT | Số đang cầm từng khâu, tiền công còn nợ, phiếu gần đây | Tab 5 khâu, Giao hết, Giao từng phần, Xuất PDF, lọc kỳ | Chờ duyệt, xem mục 6 |
| Sản xuất: Cắt hàng | như trên | AD CS TK SX | Vải còn, tổ cắt, phiếu cắt | Báo cắt hàng, Hàng cắt giao đi; chọn mã, vải, cây, số lượng, định mức | Chờ duyệt, xem mục 6 |
| Sản xuất: In thêu, Nhà may, Giặt, Hoàn thiện (4 tab) | như trên | AD CS TK SX | Đơn vị đang cầm bao nhiêu, phiếu theo thời gian | Giao đi, nhận về; chọn đơn vị, + Thêm đơn vị; gõ mã, số lượng, hỏng, mất, tiền công | Chờ duyệt, xem mục 6 |
| Chi phí: Tổng quan | `v-phieu` | AD CS KT | Kết quả kinh doanh, lợi nhuận 12 tháng (biểu đồ), nợ NCC NVL | + Chi phí, + Góp vốn, + Chi đầu tư / Lương, + Mua NVL, bảng số liệu tháng, kỳ, PDF | Chờ duyệt, xem mục 6 |
| Chi phí: Vốn, khoản chi | như trên | AD CS KT | Danh sách khoản, theo nơi | Tìm và lệnh AI, 4 nút ghi khoản, kỳ, PDF | Chờ duyệt, xem mục 6 |
| Chi phí: Nguyên vật liệu | như trên | AD CS KT; SX qua `f_edit` | Mã NVL, tồn, lịch sử mua và dùng | Tạo mã, Mua, Xuất dùng, Lịch sử tiêu hao, Sửa, + | Chờ duyệt, xem mục 6 |
| Chi phí: Giá thành | như trên | AD CS KT | Giá thành theo mã, theo đợt cắt | Tìm mã, Gắn NVL cho nhiều mã, kỳ, PDF | Chờ duyệt, xem mục 6 |
| Nhập vải, tồn vải | khu Vải của `index.html` | AD CS SX | Mã vải, tồn theo màu và cây, mét và yard | Nhập vải, tìm, xem mã | Chờ duyệt, xem mục 6 |
| Khách / nhà cung cấp (6 tab) | `v-khach`, `:388` | AD CS BH KT CN | Khách xưởng, khách chi nhánh, NCC hàng, NCC vải, NCC nguyên phụ liệu, gia công; tổng nợ từng nhóm | Lịch sử thanh toán, PDF, Nhập nợ cũ, Đơn vị vận chuyển, + Thêm mới, tìm và AI, Chỉ hiện người còn nợ | Chờ duyệt, xem mục 6 |
| Tạo mã hàng | `v-them`, `:397` | AD CS TK | Form mã mới | Ảnh, mã (tự tạo), tên, giá vốn, giá lẻ, giá buôn, mức báo hết, màu, size, công đoạn, vải, Nhờ AI điền, Lưu, Hủy | Chờ duyệt, xem mục 6 |
| Đơn hàng | `v-don`, `:427` | AD CS BH TK KT CN | Phiếu nhập, xuất: giờ, loại, khách, số sản phẩm, tiền, còn nợ; tối đa 300 dòng | Lịch sử thanh toán, PDF, lọc loại, kỳ, tìm và AI, Chỉ đơn còn nợ | Chờ duyệt, xem mục 6 |
| Thu chi (lịch sử thanh toán) | `v-tien`, `:437` | AD CS BH KT CN | Các lần thu, trả, hoàn tiền | PDF, Chứng từ CK, lọc loại, hình thức, kỳ, tìm và AI | Chờ duyệt, xem mục 6 |
| Báo cáo | `v-baocao`, `:447` | AD CS KT CN | Tồn quỹ, vốn ban đầu, vốn thực tế, bán hàng, công nợ, chi nhánh, lãi ròng từng nơi, hàng bán chạy | Kết sổ, PDF, Chứng từ CK, hỏi AI, kỳ, Báo cáo cắt vải, xếp | Chờ duyệt, xem mục 6 |
| Tiện ích, nghe nhạc | `v-nhac`, `:459` | Tất cả | Máy tính, thư viện nhạc | Tìm bài, hỏi AI, nói, mở YouTube | Chờ duyệt, xem mục 6 |
| Bàn giao | `v-chat`, `:480` | Tất cả | Tin nhắn nhóm, phiếu cắt chờ, trở hàng chờ, phiếu sắp chờ | Chuông, PDF, kỳ, tìm nhanh, xóa, soạn, gửi | Chờ duyệt, xem mục 6 |
| Nhân viên | `v-nhanvien`, `local/kamy-tai-khoan.js` | AD CS | Danh sách theo vai trò | + Tạo tài khoản, lệnh AI, Lịch sử chỉnh sửa, Phiếu đã hủy, Cài đặt | Chờ duyệt, xem mục 6 |

### C. Bảng trượt: hàng, phiếu bán nhập

| Màn | Hàm | Vai trò | Dữ liệu, nút và form |
| --- | --- | --- | --- |
| Chi tiết mã hàng | `openProduct` `index.html:786` | Tất cả | Tồn từng nơi, tổng thực tế, phiếu chờ cắt, tiêu hao NVL, vị trí để hàng; PDF, Lập phiếu cắt, Sửa tiêu hao, Bắt đầu sản xuất, Nhập, Bán, Sửa, Sửa số tồn, Dừng kinh doanh |
| Sửa mã | `editProduct` `:2958` | AD CS TK | Như Tạo mã, thêm lịch sử tiêu hao |
| Sửa số tồn, kiểm kê | `:2995` | AD CS TK | −, +, ô số từng màu × size, Kiểm kê, Lưu |
| Lý do sửa tồn âm | `local/kamy-patch.js:76` | AD CS TK | Hỏi lý do |
| Đã tạo mã, tạo tiếp? | `local/kamy-gia.js:139` | AD CS TK | Tạo mã tiếp, đóng |
| Trùng mã, trùng tên | `local/kamy-trung.js:85`, `:116` | Người tạo | Danh sách trùng |
| Tạo hàng loạt mã | `:967` | AD CS TK | Danh sách mã đọc từ ảnh, file |
| Tổng thực tế một mã | `local/kamy-tong.js:63` | Tất cả | Kho, chi nhánh, đang làm, đang chuyển, chờ cắt |
| Tiền vốn trong kho | `kCapSheet` `:701` | có `p_cost` | Vốn theo nơi |
| Mã bán chạy sắp hết | `hotView` `:4187` | Tất cả | Gợi ý nhập, PDF |
| Bước 2: Kiểm tra phiếu | `draw0` `:1594` | Người lập phiếu | Từng dòng mã, màu, size, số, giá, thành tiền; giảm giá, phí, đã trả, tiền mặt hoặc chuyển khoản; Tiếp: xem biên lai |
| Bước 3: Biên lai | `receipt` `:1707` | Người lập phiếu | Xem lại rồi xác nhận |
| Chọn khách, NCC | `pickPartner` `:1683` | Người lập phiếu | Tìm, danh sách; thêm nhanh (`:1724`), phiếu đầy đủ (`:1694`) |
| Chi tiết đơn | `viewOrder` `:2864` | có `o_view` | Dòng hàng, tiền, còn nợ, ảnh; Xem khách, In tem, Sửa, Hủy, PDF |
| In tem | `printSheet` `:2896` | có `x_tem` | Khổ K80, K58, PDF, PNG; tem hóa đơn, tem dán gói |
| Chi tiết phiếu sắp hàng | `viewPick` `:2638` | có `s_pick` | Dòng hàng, ảnh; Chuyển thành phiếu bán, Sửa, Xóa, PDF, giao người giao |
| Phiếu còn thiếu thông tin | `local/kamy-ban.js:140` | Người lập, AD CS | Danh sách, lọc ngày |
| Phiếu đã hủy, xóa, sửa | `local/kamy-phieu.js:72`, `:139` | có `h_view` | Lọc loại, nơi, ngày, tìm; chi tiết bản cũ; Khôi phục (AD CS) |
| Bán thanh lý, hàng hỏng | `tlView` `:3469`, `dmgView` `:3458` | theo quyền bán, sản xuất | Hàng hỏng còn, bán thanh lý, kỳ, PDF |
| Giá theo loại khách, đổi nhiều khách | `local/kamy-gia.js:245`, `:262` | có `k_edit` | Khách buôn hoặc lẻ |
| Xóa để thử | `local/kamy-xoathu.js:26` | AD | Chọn loại dữ liệu xóa (tắt ở bản thật) |

### D. Bảng trượt: khách, tiền

| Màn | Hàm | Vai trò | Dữ liệu, nút và form |
| --- | --- | --- | --- |
| Chi tiết khách, NCC | `openPartner` `:2739` | có `k_view` | Còn nợ, lịch sử; Thu, Trả tiền, Bán, Khách trả, Sửa, Nhập nợ đầu kỳ, Dùng chung, lọc loại và kỳ, PDF |
| Thêm, sửa khách, NCC | `editPartner` `:2721` | có `k_edit` | Loại, tên, điện thoại, địa chỉ, ngân hàng, ghi chú |
| Dùng chung giữa các nơi | `local/kamy-chung.js:34` | AD CS | Tích nơi dùng chung |
| Thu, trả tiền | `payForm` `:2772` | có `k_pay` | Số tiền, tiền mặt hoặc chuyển khoản, ghi chú |
| Chi tiết lần thanh toán | `viewPay` `:2813` | có `o_view`, `k_view` | Ảnh chứng từ, sửa số tiền, xem đơn, xem khách, xóa |
| Khách đang nợ, nợ NCC, tiền công | `dbList` `:8127`, `:8162`, `:3422`–`:3445` | có `k_view` | Tìm, hiện cả người hết nợ, sổ từng người |
| Nhập nợ cũ, nợ đầu kỳ | `ndBulk` `:7211`, `ndEdit` `:7170` | có `k_edit` | Dán ảnh, Excel, AI điền, từng dòng, ngày chốt |
| Chứng từ chuyển khoản | `pfList` `:6135` | có `k_view` | Ảnh theo kỳ, nhóm, chiều tiền |
| Ghi khoản vốn, chi (4 loại) | `capForm` `:2191` | có `i_edit`; Rút tiền chỉ AD CS | Loại, hạng mục, nơi, số tiền, ngày, đã trả hay chưa, hình thức |
| Chọn khoản: lương hay đầu tư | `icSalPick` `:7426` | có `i_edit` | Hai lựa chọn, bảng lương nhân viên |
| Thanh toán khoản chi | `payItem` `:1914` | có `i_edit` | Hình thức, ngày, ghi chú |
| Chi tiết khoản, phiếu NVL | `invDoc` `:2210` | có `i_view` | Ảnh, Sửa, Xóa, PDF |
| Tồn quỹ | `tqView` `:7609` | có `y_fund` | Tiền mặt, tài khoản, đầu kỳ; Nhập đầu kỳ, Rút tiền |
| Tồn quỹ đầu kỳ (danh sách, form) | `foList` `:7635`, `foForm` `:7639` | AD CS | Ngày, tiền mặt, tài khoản, ghi chú |
| Vốn ban đầu, Bổ sung vốn | `voView` `:7816`, `vbForm` `:7831` | có `r_view` | Các khoản vốn, thêm, xóa |
| Vốn thực tế | `vtView` `:7876` | có `r_view` | Tiền, hàng, nợ phải thu, phải trả |
| Kết sổ cuối ngày | `ksView` `:4171`, `local/kamy-ketso.js:34` | có `y_fund` | Tiền, hàng bán, lãi, đếm tiền mặt, chốt ngày, ngày đã chốt, kỳ, PDF |
| Đơn vị vận chuyển (danh sách, chi tiết, thêm, trả tiền, chọn) | `local/kamy-vanchuyen.js:128`–`:211` | có `k_view` | Còn nợ, chuyến, trả, dùng chung |
| Nhập tồn đầu kỳ (5 tab) | `otView` `:7725`, `local/kamy-dauky.js` | có `f_edit` | Hàng, chi nhánh, NVL, vải, đang sản xuất; ngày, tìm, lưu |
| Nhập tồn từ Excel, xem trước | `local/kamy-tonexcel.js:31` | có `f_edit` | Tải mẫu, chọn file, dòng lỗi, xác nhận |

### E. Bảng trượt: sản xuất, vải, nguyên vật liệu

| Màn | Hàm | Vai trò | Dữ liệu, nút và form |
| --- | --- | --- | --- |
| Đưa mã đi sản xuất | `prodStart` `:3509` | có `m_edit` | 5 việc giao đi, 5 việc nhận về |
| Hàng cắt giao đi, giao hết | `cutView` `:3567`, `cutAll` `:3605` | có `m_edit` | Hàng chờ giao, giao hết hoặc từng phần, lịch sử |
| Kiểm tra phiếu sản xuất | `mWD` `:2557` | có `m_edit` | Số lượng, hỏng, mất, tiền công |
| Chi tiết phiếu, sửa tiền công, phiếu bổ sung | `viewMDoc` `:2598`, `mWageEdit` `:2584`, `mExtraSlip` `:3524` | có `m_view` | Ảnh, Sửa tiền công, Xóa, PDF |
| Đơn vị gia công: chi tiết, thêm sửa, trả công | `mUnitView` `:2514`, `:2506`, `:2529` | có `m_view`, `m_pay` | Đang cầm, tiền công, lần giao và nhận, nợ đầu kỳ |
| Theo dõi công đoạn, từng đơn vị | `trkView` `:3406`, `trkUnit` `:3411` | có `m_view` | Đang cầm theo mã, số ngày, PDF |
| Phiếu cắt: danh sách, chi tiết, form | `:3633`, `:3648`, `:3666` | có `m_view` | Chờ cắt, đã cắt, đã xóa; Báo đã cắt, giao người cắt, Sửa, Xóa |
| Phiếu trở hàng: danh sách, chi tiết, form, chia hàng | `:3686`, `:3700`, `:3717`, `:3732` | có `s_pick` | Chờ chia, đã chia; khách, số lượng, người giao, phí |
| Thừa, thiếu, đền | `local/kamy-doichieu.js:64`, `:151` | có `m_view` | Đối chiếu, lọc loại, đơn vị, ngày, tìm |
| Tạo công đoạn, đổi tên, xếp, chuyển thêm | `:7938`, `:7984`, `:7995`, `:7976` | AD CS | Biểu tượng (đang chọn từ emoji), tên, thứ tự |
| Nhập vải, tạo mã vải | `fabForm` `:4554`, `local/kamy-taoma.js` | có `f_edit` | Ảnh, AI điền, yard hoặc mét, màu, từng cây, NCC, tệ, cước |
| Nhập nhiều mã vải | `local/kamy-nhapvai.js` | có `f_edit` | Nhiều form vải, lưu cả lô |
| Chi tiết mã vải | `fabView` `:4528` | có `i_view` hoặc `f_edit` | Tồn theo màu, lần nhập, lần cắt; Sửa, Nhập thêm, Xóa, PDF |
| Đo cây, kiểm kê vải, chuyển tạm | `:4483`, `:4844`, `:4827` | có `f_edit` | Mét thực tế từng cây |
| Chọn cây, vải thừa, vải cho màu, chọn vải của mã | `:4789`, `:4960`, `:5102`, `:5749`, `local/kamy-vaima.js:65` | có `m_edit` | Tích cây, số mét, xử lý phần thừa |
| Xuất vải lẻ, trả NCC, bán vải | `:4893`, `:5050` | có `f_edit` | Loại xuất, số, giá |
| Báo cáo cắt vải | `:7083` | có `r_view` | Thừa, thiếu theo phiếu, PDF |
| Mã NVL: tạo, sửa, chi tiết | `matForm` `:2228`, `matView` `:2266` | có `f_edit` | Đơn vị mua, quy đổi, giá, tồn; Mua thêm, Xuất dùng, Gắn mã |
| Mua, xuất dùng NVL | `matMove` `:2302` | có `f_edit` | Dòng NVL, NCC, tệ, đã trả; điền theo mã |
| NVL hỏng thêm, lịch sử tiêu hao | `:2085`, `matHist` `:2069` | có `f_edit` | Chọn mã, kỳ |
| Nhóm phụ kiện | `local/kamy-nhomnvl.js:47` | có `f_edit` | Tên nhóm, tích NVL |
| Giá thành, tiêu hao, gắn nhiều mã | `:2346`, `:3494`, `:2372` | có `i_view`, `f_edit` | NVL cho 1 sản phẩm, theo màu, tiền công |
| NCC nguyên phụ liệu, NCC vải | `:1943`–`:1980`, `:4505` | có `i_view` | Lịch sử, trả tiền (đồng, tệ), thêm, sửa, xóa |

### F. Bảng trượt: chi nhánh, chuyển và giao hàng

| Màn | Hàm | Vai trò | Dữ liệu, nút và form |
| --- | --- | --- | --- |
| Danh sách chi nhánh | `brHome` `:3786` | AD CS và người có quyền kho | Số liệu từng nơi, kỳ; Chuyển hàng, Thêm chi nhánh, Công nợ, Phiếu chuyển |
| Thêm, sửa chi nhánh | `brEditB` `:3799` | AD CS | Tên, điện thoại, địa chỉ, ghi chú |
| Màn một chi nhánh | `brView` `:3811`, `local/kamy-chinhanh.js` | AD CS CN | Đủ việc như một shop: 11 nút phiếu, tồn, phiếu, khách, chi phí, báo cáo, bàn giao |
| Mã ở chi nhánh, sửa tồn, giá riêng | `:3839`, `:8050`, `local/kamy-gia.js:192` | AD CS CN | Tồn, phiếu có mã này, các loại phiếu |
| Khách ở chi nhánh, thu nợ, công nợ tất cả | `:3868`, `:3878`, `:4010` | AD CS CN | Kỳ, thu nợ, bán, PDF |
| Lập phiếu chi nhánh, xác nhận, chi tiết | `brDraw` `:3899`, `:3940`, `:3974` | AD CS CN | Như mockup 03, thêm Nhận, Trả về kho, Gửi xưởng, Nhập khác, Xuất khác, Nhập NCC |
| Lãi ròng từng nơi | `local/kamy-chinhanh.js:359` | có `r_profit` | Bảng theo nơi |
| Phiếu chuyển hàng: danh sách, chi tiết, lý do | `local/kamy-chuyen.js:83`–`:190` | có `t_ok`, CN | Cần xử lý, chờ bên kia, đã xong; nhận đủ, thiếu, trả, hủy |
| Đơn giao: danh sách, chi tiết, giao cho ai | `local/kamy-giaohang.js:74`–`:196` | có `t_ok`, `j_give` | Cần xác nhận, chờ giao, đã xong |
| Tài khoản chưa có chi nhánh | `local/kamy-chinhanh.js:409` | CN | Câu báo |

### G. Hệ thống, trợ giúp

| Màn | Hàm | Vai trò | Dữ liệu, nút và form |
| --- | --- | --- | --- |
| Cài đặt | `openSettings` `:8291` | Tất cả (phần chung: AD CS) | Ngôn ngữ, cỡ chữ, đổi tên mục, tên shop, logo, màu, ẩn mục, sao lưu, khôi phục |
| Chi tiết nhân viên, tạo tài khoản, khung giao việc | `local/kamy-tai-khoan.js:183`, `:287` | AD CS | Vai trò, chi nhánh, các ô quyền, khóa, đặt lại mật khẩu, xóa |
| Tài khoản của tôi, chọn giao diện | `local/kamy-tai-khoan.js:389` | Tất cả | Đổi mật khẩu, đổi sang Bán vải, Đăng xuất |
| Đặt mật mã, nhập mật mã, mật mã kèm lý do, đặt mật khẩu | `:6027`, `:6014`, `local/kamy-patch.js:161`, `:1396` | Người sửa, hủy, xóa | Mật mã, lý do |
| Lịch sử chỉnh sửa, xóa lịch sử | `local/kamy-patch.js:411`, `:491` | có `h_view`; xóa: AD | Ai, lúc nào, trường cũ và mới; lọc |
| Cần kiểm tra | `local/kamy-patch.js:581` | AD CS | Phiếu, số liệu bất thường |
| Khôi phục dữ liệu, sao lưu | `:1294`, `:1321` | AD CS | Chọn bản, xác nhận |
| Lịch sử thông báo, quyền vừa đổi | `:5403`, `:8217` | Tất cả | Lọc loại, PDF |
| Hướng dẫn, chỉ đường từng bước | `openGuide` `:6315`, `:6776` | Tất cả | Mục mở ra, trò chuyện AI, lớp chỉ dẫn |
| Lệnh ghim, ví dụ lệnh | `:6826` | có `x_ai` | Thêm, bớt, đổi chữ |
| Nhờ app AI khác (chung, vải) | `aiFallback` `:3230`, `:3312` | có `x_ai` | Chép câu hỏi, dán trả lời |
| Tìm nhanh trong trò chuyện | `local/kamy-timnhanh.js` | Tất cả | Kết quả mã, khách, phiếu, màn |
| Máy tính | `:6393` | Tất cả | Bàn phím số |
| Hộp hỏi chắc chắn | `ask` `:611` | Tất cả | Đồng ý, Không |

### H. Phần Bán vải (`/vai/`, giao diện riêng)

Đây là một app khác: `vai/web/index.html`, `vai/web/app.css`, `vai/web/js/*.js`. Vai trò: **Vải** và người có `accounts.vai`. Đã mở chạy với dữ liệu giả để lấy nút và chữ.

| Màn chính | Bảng trượt đi kèm (file trong `vai/web/js`) |
| --- | --- |
| Kho vải | Sửa mẫu, kiểm kê, đo cây (`20`), sửa tồn (`46`), mã dừng (`51`), tem QR (`90`) |
| Nhập (NCC, khách trả) | Chọn mã (`21`), đối tác (`22`), số dư đầu kỳ (`44`, `82`) |
| Bán | Tính tiền (`26`), hóa đơn (`34`), in nhiệt (`85`), đặt cọc (`56`), đơn đặt (`57`) |
| Khách, NCC, chi phí | Khách, nối tên, sổ công nợ (`36`–`38`), nhắc nợ (`60`), lương, chi phí cố định (`48`) |
| Đơn, Thu chi | Khôi phục (`35`), thu chi (`45`), trả lỗi (`54`), chứng từ (`64`), chốt sổ (`58`) |
| Bàn giao, Giao, Cắt | Chuyển hàng (`27`), chi nhánh (`28`), bàn giao (`29`), việc cắt (`33`), màn giao và cắt (`87`) |
| Nhân viên, Báo cáo | Tài khoản (`86`), cài đặt (`50`), mật mã, nhật ký (`52`), sao lưu (`62`), rà soát (`77`), xuất file (`84`), hướng dẫn (`66`–`69`, `80`), nhạc (`70`), máy tính (`74`) |

## 3. Trạng thái của từng màn

Toàn bộ dữ liệu tải một lần lúc mở app, nên các màn và bảng trượt dùng chung hai trạng thái đầu.

| Màn | Đang tải | Trống | Lỗi | Dữ liệu dài |
| --- | --- | --- | --- | --- |
| Toàn app | Màn chờ, không có khung chờ từng phần | – | Dải mất mạng; lưu hỏng thì báo bằng thông báo nổi | – |
| Đăng nhập | Khóa nút | – | Một dòng chữ dưới ô | Ổn |
| Kho | Màn chờ | "Chưa có mã hàng." (`:3033`) | Như toàn app | Danh sách rất dài: 6 mã đã cao 6.901px ở 375px |
| Lập phiếu | Màn chờ; nút khóa khi đang lưu | Chưa gõ mã thì chỉ có câu hướng dẫn; "Chưa có phiếu sắp hàng nào ở mục này." (`:2624`) | Thiếu thông tin thì chặn và chỉ chỗ thiếu; vượt tồn thì báo | Mã bị ngắt "AT-/2601", tên khách ép hẹp |
| Đơn hàng | Màn chờ | "Không có đơn nào." (`:2861`) | Như toàn app | Cắt ở 300 dòng |
| Thu chi | Màn chờ | "Không có lần thanh toán nào." (`:2810`) | Như toàn app | Theo kỳ |
| Khách, chi tiết khách | Màn chờ | "Chưa có giao dịch." (`:2754`) | Như toàn app | Tên dài đẩy số tiền |
| Vốn, khoản chi | Màn chờ | "Chưa có khoản nào…" (`:1901`) | Như toàn app | Theo kỳ |
| Bàn giao | Màn chờ | "Chưa có tin nhắn nào…" (`:1220`) | Như toàn app | Theo kỳ |
| Lịch sử chỉnh sửa, phiếu đã hủy | Tải riêng từ server, từng trang | Có câu báo trống | Có báo lỗi tải | Phân trang |
| Các lệnh AI | "Đang làm…" ở ô lệnh | – | Hết lượt thì mở bảng Nhờ app AI khác | – |
| Danh sách còn lại (cắt, trở hàng, chi nhánh, thông báo, chứng từ, quỹ) | Màn chờ | Có câu báo (`:3637`, `:3690`, `:3794`, `:4014`, `:5404`, `:6145`, `:7637`) | Như toàn app | Theo tab, theo kỳ |
| Trang việc giao, cắt | "Đang tải danh sách mã hàng…" | Có câu báo | Có dòng lỗi | Danh sách theo ngày |
| Bảng trượt dạng form | Mở ngay | – | Báo bằng thông báo nổi, phần lớn không gắn vào ô sai | Cuộn trong bảng |

## 4. Lỗi giao diện hiện có

Đo trên khoảng 119 màn và bảng ở 375px với dữ liệu giả. Số đếm là gần đúng vì một số bảng bị tính lặp.

**Nặng**

1. **Điện thoại cũ mất nền, chữ đè nhau.** Mọi màu nền, chữ, viền khai bằng `light-dark()` ở `index.html:14`, `:179`, `:185`. iOS dưới 17.5 và Chrome dưới 123 không hiểu hàm này. Giả lập cho thấy thanh đầu, thanh dưới, bảng trượt trong suốt. Đặc tả NFR-10 lại hứa chạy từ iOS 16, Chrome 120. Chưa thử trên máy thật.
2. **Chữ tiếng Việt vẽ sai dấu trên Windows** ("Phiê´u nhập") do font `system-ui` (`index.html:41`, `local/mancho.mjs`, `local/login.html`). Segoe UI, Arial, Be Vietnam Pro đều vẽ đúng.
3. **Nút quá nhỏ để chạm.** 1.110 trên 1.941 nút (57%) thấp hoặc hẹp hơn 44px. Ví dụ `.mxa` cao 30px ở `index.html:293`, 28px ở `local/kamy-ban.js`; nút cờ `.kgmb` ở `index.html:53`.
4. **Trang chủ quá tải.** Với 6 mã: 131 nút, 99 emoji, 39 màu nền, 16 màu chữ, cao 6.901px. Mỗi mã 12 nút.

**Vừa**

5. Khoảng 359 chỗ chữ có tương phản dưới 4,5:1. Một phần là chữ trắng trên nền chuyển màu nên phép đo có thể sai.
6. 162 chỗ chữ nhỏ hơn 12px; chữ thanh dưới 10–10,5px (`index.html:37`, `:166`).
7. 19 ô nhập có chữ dưới 16px (form nhập vải `index.html:4554`, màn Nhân viên), iPhone tự phóng to khi chạm.
8. Ở 375px, nút "Quay lại bổ sung thêm" đè nút Cài đặt (bước Kiểm tra phiếu, `index.html:1594`).
9. Ô lệnh cắt cụt câu gợi ý ("Gõ mã hàng, hoặ") ở 375px (`index.html:328`).
10. Mã bị ngắt "AT-/2601", tên khách dài ép thành cột hẹp ở form bán (`index.html:348`).
11. Màu không còn ý nghĩa: mỗi màn, loại phiếu, công đoạn một màu (`index.html:56`–`:63`, `:335`, `:1828`, `:4674`, `:7782`), nên đỏ và xanh của trạng thái bị lẫn.

**Nhẹ, ảnh hưởng bảo trì**

12. 180 mã màu, hơn 24 cỡ chữ, bo góc từ 2 đến 20px, khoảng 20 mốc responsive khác nhau.
13. Nền chuyển màu ở `index.html:7435`, `:7438`, `local/server.mjs:2092`.
14. Không có trang 404 cho người dùng.

**Đã kiểm và không có lỗi:** 10 màn chính không cuộn ngang toàn trang ở 10 bề rộng từ 320 đến 1920px, không có lỗi console.

**Cần kiểm chứng thêm (chưa kết luận):** tài khoản Bán hàng thử nghiệm không có quyền Xem giá vốn nhưng trang chủ vẫn hiện ô "tiền vốn đang nằm trong kho".

## 5. Giới hạn của khảo sát

- Tài khoản chi nhánh, màn `/viec/cat` và phần Bán vải đã được mở chạy với dữ liệu giả trước khi dựng mockup.
- Một số bảng ít gặp không mở được bằng dữ liệu giả nên chữ và nút lấy từ mã, ví dụ: Đổi cây ghép tạm, Đối chiếu thừa thiếu, NVL hỏng thêm, Quyền vừa đổi.
- Ứng lương (CR-061) và Theo dõi vải (CR-060) dựng theo mã đang làm dở ngày 25/12/2026, chưa merge vào `dev`. Nếu hai CR này đổi thì phải sửa lại D21, B1 và năm màn chi tiết mã vải.

## 6. Trạng thái duyệt từng mockup

Ghi vào cột Trạng thái: `Đạt`, `Sửa: …` hoặc `Bỏ`. Mã màn trùng với mã trong trang xem.

### A. Dùng chung, trang việc

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| A1 | [Đăng nhập](mockups/dang-nhap.html) | Chờ duyệt |
| A2 | [Đăng nhập: báo lỗi](mockups/dang-nhap-loi.html) | Chờ duyệt |
| A3 | [Màn chờ lúc mở app](mockups/man-cho.html) | Chờ duyệt |
| A4 | [Màn chờ: mạng chậm](mockups/man-cho-cham.html) | Chờ duyệt |
| A5 | [Màn chờ: không kết nối được](mockups/mat-ket-noi.html) | Chờ duyệt |
| A6 | [Dải báo mất mạng](mockups/mat-mang.html) | Chờ duyệt |
| A7 | [404 (đề xuất, app chưa có)](mockups/404.html) | Chờ duyệt |
| A8 | [Mẫu đang tải, trống, lỗi](mockups/trang-thai.html) | Chờ duyệt |
| A9 | [Người giao: Đơn giao](mockups/viec-giao.html) | Chờ duyệt |
| A10 | [Người giao: chốt số thực giao](mockups/viec-chot-don.html) | Chờ duyệt |
| A11 | [Người giao: Tìm mã, vị trí](mockups/viec-tim-ma.html) | Chờ duyệt |
| A12 | [Người giao: phiếu sắp hàng](mockups/viec-sap-hang.html) | Chờ duyệt |
| A13 | [Người giao: lập phiếu sắp hàng](mockups/viec-sap-moi.html) | Chờ duyệt |
| A14 | [Người cắt: việc cần làm](mockups/viec-cat.html) | Chờ duyệt |
| A15 | [Người cắt: tự lập phiếu](mockups/viec-cat-tu.html) | Chờ duyệt |
| A16 | [Người cắt: màn báo cắt (không giá)](mockups/bao-cat.html) | Chờ duyệt |
| A17 | [Tài khoản chi nhánh không còn hoạt động](mockups/viec-loi-chi-nhanh.html) | Chờ duyệt |

### B. Màn chính

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| B1 | [Kho (trang chủ)](mockups/01-kho.html) | Chờ duyệt |
| B2 | [Đơn hàng](mockups/02-don-hang.html) | Chờ duyệt |
| B3 | [Bán / Xuất](mockups/03-ban-xuat.html) | Chờ duyệt |
| B4 | [Nhập hàng](mockups/nhap-hang.html) | Chờ duyệt |
| B5 | [Khách trả hàng](mockups/khach-tra-hang.html) | Chờ duyệt |
| B6 | [Trả hàng NCC](mockups/tra-hang-ncc.html) | Chờ duyệt |
| B7 | [Phiếu sắp hàng](mockups/phieu-sap-hang.html) | Chờ duyệt |
| B8 | [Sản xuất: Tổng quan](mockups/sx-tong-quan.html) | Chờ duyệt |
| B9 | [Sản xuất: Báo cắt hàng](mockups/sx-cat.html) | Chờ duyệt |
| B10 | [Sản xuất: Hàng cắt giao đi](mockups/sx-cat-giao.html) | Chờ duyệt |
| B11 | [Sản xuất: In, thêu](mockups/sx-in-theu.html) | Chờ duyệt |
| B12 | [Sản xuất: Giao hàng cho nhà may](mockups/sx-nha-may.html) | Chờ duyệt |
| B13 | [Sản xuất: nhận hàng về (may, giặt, in thêu)](mockups/sx-nhan-ve.html) | Chờ duyệt |
| B14 | [Sản xuất: Hàng giặt](mockups/sx-giat.html) | Chờ duyệt |
| B15 | [Sản xuất: Hoàn thiện xuất về kho](mockups/sx-hoan-thien.html) | Chờ duyệt |
| B16 | [Chi phí: Tổng quan kinh doanh](mockups/chi-phi-tong-quan.html) | Chờ duyệt |
| B17 | [Chi phí: Vốn, khoản chi](mockups/khoan-chi.html) | Chờ duyệt |
| B18 | [Chi phí: Nguyên vật liệu](mockups/nvl.html) | Chờ duyệt |
| B19 | [Chi phí: Giá thành](mockups/gia-thanh.html) | Chờ duyệt |
| B20 | [Khách, NCC (danh sách, 6 nhóm)](mockups/khach-xuong.html) | Chờ duyệt |
| B21 | [Khách, NCC: tab NCC hàng](mockups/ncc-hang.html) | Chờ duyệt |
| B22 | [Khách, NCC: tab Gia công](mockups/gia-cong.html) | Chờ duyệt |
| B23 | [Tạo mã hàng](mockups/tao-ma.html) | Chờ duyệt |
| B24 | [Thu chi](mockups/thu-chi.html) | Chờ duyệt |
| B25 | [Báo cáo](mockups/bao-cao.html) | Chờ duyệt |
| B26 | [Tiện ích, nghe nhạc](mockups/tien-ich.html) | Chờ duyệt |
| B27 | [Trò chuyện AI, tìm nhanh](mockups/hoi-ai.html) | Chờ duyệt |
| B28 | [Bàn giao](mockups/ban-giao.html) | Chờ duyệt |
| B29 | [Nhân viên](mockups/nhan-vien.html) | Chờ duyệt |
| B30 | [Trang chủ có đủ module (đề xuất)](mockups/trang-chu.html) | Chờ duyệt, so với B1 |

### C. Hàng, phiếu bán nhập

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| C1 | [Chi tiết mã hàng](mockups/chi-tiet-ma.html) | Chờ duyệt |
| C2 | [Sửa mã hàng](mockups/sua-ma.html) | Chờ duyệt |
| C3 | [Sửa số tồn (chia size)](mockups/sua-so-ton.html) | Chờ duyệt |
| C4 | [Kiểm kê, đếm lại số tồn](mockups/kiem-ke-hang.html) | Chờ duyệt |
| C5 | [Lý do sửa tồn âm](mockups/ly-do-ton-am.html) | Chờ duyệt |
| C6 | [Đã tạo mã, tạo tiếp?](mockups/da-tao-ma.html) | Chờ duyệt |
| C7 | [Trùng mã, trùng tên](mockups/trung-ten.html) | Chờ duyệt |
| C8 | [Tạo hàng loạt mã từ ảnh, file](mockups/tao-nhieu-ma.html) | Chờ duyệt |
| C9 | [Tổng thực tế một mã](mockups/tong-thuc-te.html) | Chờ duyệt |
| C10 | [Tiền vốn đang nằm trong kho](mockups/von-trong-kho.html) | Chờ duyệt |
| C11 | [Mã bán chạy sắp hết](mockups/ban-chay-sap-het.html) | Chờ duyệt |
| C12 | [Phiếu bước 2: kiểm tra, tính tiền](mockups/kiem-tra-phieu.html) | Chờ duyệt |
| C13 | [Phiếu bước 3: biên lai, xác nhận](mockups/bien-lai.html) | Chờ duyệt |
| C14 | [Chọn khách, NCC](mockups/chon-khach.html) | Chờ duyệt |
| C15 | [Chi tiết đơn](mockups/chi-tiet-don.html) | Chờ duyệt |
| C16 | [In tem](mockups/in-tem.html) | Chờ duyệt |
| C17 | [Chi tiết phiếu sắp hàng](mockups/chi-tiet-phieu-sap.html) | Chờ duyệt |
| C18 | [Phiếu còn thiếu thông tin](mockups/phieu-thieu.html) | Chờ duyệt |
| C19 | [Phiếu đã hủy, xóa, sửa](mockups/phieu-da-huy.html) | Chờ duyệt |
| C20 | [Xem phiếu đã hủy, khôi phục](mockups/xem-phieu-cu.html) | Chờ duyệt |
| C21 | [Bán thanh lý](mockups/ban-thanh-ly.html) | Chờ duyệt |
| C22 | [Hàng hóa hỏng](mockups/hang-hong.html) | Chờ duyệt |
| C23 | [Giá theo loại khách](mockups/loai-khach.html) | Chờ duyệt |
| C24 | [Đổi loại nhiều khách](mockups/doi-loai-khach.html) | Chờ duyệt |
| C25 | [Xóa để thử (chỉ bản dev)](mockups/xoa-de-thu.html) | Chờ duyệt |

### D. Khách, tiền

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| D1 | [Chi tiết khách](mockups/chi-tiet-khach.html) | Chờ duyệt |
| D2 | [Chi tiết NCC hàng](mockups/chi-tiet-ncc.html) | Chờ duyệt |
| D3 | [Thêm mới vào nhóm nào?](mockups/them-moi-nhom.html) | Chờ duyệt |
| D4 | [Thêm khách](mockups/them-khach.html) | Chờ duyệt |
| D5 | [Thêm NCC (hàng, vải, phụ liệu)](mockups/them-ncc.html) | Chờ duyệt |
| D6 | [Sửa khách, NCC](mockups/sua-khach.html) | Chờ duyệt |
| D7 | [Dùng chung giữa các nơi](mockups/dung-chung.html) | Chờ duyệt |
| D8 | [Thu, trả tiền](mockups/thu-tien.html) | Chờ duyệt |
| D9 | [Chi tiết lần thanh toán](mockups/lan-thanh-toan.html) | Chờ duyệt |
| D10 | [Khách đang nợ (sổ nợ)](mockups/khach-dang-no.html) | Chờ duyệt |
| D11 | [Sổ nợ một người](mockups/so-no.html) | Chờ duyệt |
| D12 | [Shop đang nợ (NCC, tiền công)](mockups/shop-dang-no.html) | Chờ duyệt |
| D13 | [Nợ đầu kỳ của một người](mockups/no-dau-ky.html) | Chờ duyệt |
| D14 | [Nhập nợ cũ nhiều người](mockups/nhap-no-cu.html) | Chờ duyệt |
| D15 | [Chứng từ chuyển khoản](mockups/chung-tu-ck.html) | Chờ duyệt |
| D16 | [Ghi chi phí hoạt động](mockups/ghi-chi-phi.html) | Chờ duyệt |
| D17 | [Ghi góp vốn](mockups/ghi-gop-von.html) | Chờ duyệt |
| D18 | [Ghi chi đầu tư](mockups/ghi-dau-tu.html) | Chờ duyệt |
| D19 | [Ghi rút tiền](mockups/ghi-rut-tien.html) | Chờ duyệt |
| D20 | [Chọn: lương hay chi đầu tư](mockups/chon-khoan.html) | Chờ duyệt |
| D21 | [Bảng lương nhân viên](mockups/bang-luong.html) | Chờ duyệt |
| D22 | [Thanh toán khoản chi](mockups/thanh-toan-khoan.html) | Chờ duyệt |
| D23 | [Chi tiết khoản vốn, chi](mockups/chi-tiet-khoan.html) | Chờ duyệt |
| D24 | [Tồn quỹ](mockups/ton-quy.html) | Chờ duyệt |
| D25 | [Nhập tồn quỹ đầu kỳ](mockups/ton-quy-dau-ky.html) | Chờ duyệt |
| D26 | [Vốn ban đầu](mockups/von-ban-dau.html) | Chờ duyệt |
| D27 | [Bổ sung vốn](mockups/bo-sung-von.html) | Chờ duyệt |
| D28 | [Vốn thực tế](mockups/von-thuc-te.html) | Chờ duyệt |
| D29 | [Kết sổ cuối ngày](mockups/ket-so.html) | Chờ duyệt |
| D30 | [Đơn vị vận chuyển](mockups/don-vi-van-chuyen.html) | Chờ duyệt |
| D31 | [Chi tiết đơn vị vận chuyển](mockups/chi-tiet-van-chuyen.html) | Chờ duyệt |
| D32 | [Trả tiền vận chuyển](mockups/tra-van-chuyen.html) | Chờ duyệt |
| D33 | [Thêm đơn vị vận chuyển](mockups/them-van-chuyen.html) | Chờ duyệt |
| D34 | [Tồn đầu kỳ: hàng thành phẩm](mockups/ton-dau-ky-hang.html) | Chờ duyệt |
| D35 | [Tồn đầu kỳ: hàng ở chi nhánh](mockups/ton-dau-ky-chi-nhanh.html) | Chờ duyệt |
| D36 | [Tồn đầu kỳ: nguyên vật liệu](mockups/ton-dau-ky-nvl.html) | Chờ duyệt |
| D37 | [Tồn đầu kỳ: vải](mockups/ton-dau-ky-vai.html) | Chờ duyệt |
| D38 | [Tồn đầu kỳ: đang sản xuất](mockups/ton-dau-ky-xuong.html) | Chờ duyệt |
| D39 | [Nhập tồn từ Excel: xem trước](mockups/ton-tu-excel.html) | Chờ duyệt |

### E. Sản xuất, vải, nguyên vật liệu

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| E1 | [Đưa mã đi sản xuất](mockups/dua-ma-san-xuat.html) | Chờ duyệt |
| E2 | [Hàng cắt giao đi (tất cả)](mockups/hang-cat-giao.html) | Chờ duyệt |
| E3 | [Giao hết mã QJ-5528](mockups/giao-het.html) | Chờ duyệt |
| E4 | [Kiểm tra phiếu sản xuất](mockups/kiem-tra-san-xuat.html) | Chờ duyệt |
| E5 | [Đối chiếu thừa, thiếu sau khi lưu](mockups/doi-chieu.html) | Chờ duyệt |
| E6 | [Thừa, thiếu, đền](mockups/thua-thieu-den.html) | Chờ duyệt |
| E7 | [Chi tiết phiếu sản xuất](mockups/phieu-san-xuat.html) | Chờ duyệt |
| E8 | [Sửa tiền công phiếu #3](mockups/sua-tien-cong.html) | Chờ duyệt |
| E9 | [Phiếu bổ sung số hàng thừa](mockups/phieu-bo-sung.html) | Chờ duyệt |
| E10 | [Chi tiết đơn vị gia công](mockups/don-vi-gia-cong.html) | Chờ duyệt |
| E11 | [Thêm, sửa đơn vị gia công](mockups/them-don-vi.html) | Chờ duyệt |
| E12 | [Trả tiền công](mockups/tra-tien-cong.html) | Chờ duyệt |
| E13 | [Theo dõi một công đoạn](mockups/theo-doi-cong-doan.html) | Chờ duyệt |
| E14 | [Theo dõi một đơn vị](mockups/theo-doi-don-vi.html) | Chờ duyệt |
| E15 | [Phiếu cắt: danh sách](mockups/phieu-cat.html) | Chờ duyệt |
| E16 | [Phiếu cắt: chi tiết](mockups/chi-tiet-phieu-cat.html) | Chờ duyệt |
| E17 | [Phiếu cắt: tạo, sửa](mockups/tao-phieu-cat.html) | Chờ duyệt |
| E18 | [Phiếu trở hàng: danh sách](mockups/phieu-tro.html) | Chờ duyệt |
| E19 | [Phiếu trở hàng: chi tiết](mockups/chi-tiet-phieu-tro.html) | Chờ duyệt |
| E20 | [Phiếu trở hàng: tạo, sửa](mockups/tao-phieu-tro.html) | Chờ duyệt |
| E21 | [Phiếu trở hàng: chia cho khách](mockups/chia-hang.html) | Chờ duyệt |
| E22 | [Tạo công đoạn mới](mockups/tao-cong-doan.html) | Chờ duyệt |
| E23 | [Đổi tên công đoạn](mockups/doi-ten-cong-doan.html) | Chờ duyệt |
| E24 | [Sắp xếp công đoạn](mockups/sap-xep-cong-doan.html) | Chờ duyệt |
| E25 | [Công đoạn: chuyển giao thêm](mockups/chuyen-giao-them.html) | Chờ duyệt |
| E26 | [Tồn vải (danh sách)](mockups/ton-vai.html) | Chờ duyệt |
| E27 | [Đổi cây ghép tạm](mockups/doi-cay-tam.html) | Chờ duyệt |
| E28 | [Chi tiết mã vải: Tồn](mockups/chi-tiet-vai.html) | Chờ duyệt |
| E29 | [Chi tiết mã vải: Nhập](mockups/ct-vai-nhap.html) | Chờ duyệt |
| E30 | [Chi tiết mã vải: Đã dùng](mockups/ct-vai-dung.html) | Chờ duyệt |
| E31 | [Chi tiết mã vải: Mã hàng](mockups/ct-vai-ma.html) | Chờ duyệt |
| E32 | [Chi tiết mã vải: Chờ cắt](mockups/ct-vai-cho.html) | Chờ duyệt |
| E33 | [Nhập vải, tạo mã vải](mockups/nhap-vai.html) | Chờ duyệt |
| E34 | [Nhập nhiều mã vải một lần](mockups/nhap-nhieu-vai.html) | Chờ duyệt |
| E35 | [Chi tiết phiếu nhập vải](mockups/phieu-nhap-vai.html) | Chờ duyệt |
| E36 | [Đo lại cây vải](mockups/do-cay.html) | Chờ duyệt |
| E37 | [Kiểm kê vải](mockups/kiem-ke-vai.html) | Chờ duyệt |
| E38 | [Chọn cây vải để cắt](mockups/chon-cay.html) | Chờ duyệt |
| E39 | [Chọn vải cho mã, cho màu](mockups/chon-vai-ma.html) | Chờ duyệt |
| E40 | [Vải thừa sau khi cắt](mockups/vai-thua.html) | Chờ duyệt |
| E41 | [Xuất vải lẻ, bỏ vải thừa](mockups/xuat-vai-le.html) | Chờ duyệt |
| E42 | [Trả NCC / bán vải](mockups/tra-ban-vai.html) | Chờ duyệt |
| E43 | [Báo cáo cắt vải](mockups/bao-cao-cat-vai.html) | Chờ duyệt |
| E44 | [Tạo, sửa mã NVL](mockups/tao-nvl.html) | Chờ duyệt |
| E45 | [Chi tiết mã NVL](mockups/chi-tiet-nvl.html) | Chờ duyệt |
| E46 | [Mua, nhập NVL](mockups/mua-nvl.html) | Chờ duyệt |
| E47 | [Chi tiết phiếu mua NVL](mockups/phieu-mua-nvl.html) | Chờ duyệt |
| E48 | [Xuất dùng nguyên vật liệu](mockups/xuat-dung-nvl.html) | Chờ duyệt |
| E49 | [Lịch sử tiêu hao theo mã](mockups/lich-su-tieu-hao.html) | Chờ duyệt |
| E50 | [NVL hỏng thêm](mockups/nvl-hong-them.html) | Chờ duyệt |
| E51 | [Sửa tiêu hao NVL của mã](mockups/sua-tieu-hao.html) | Chờ duyệt |
| E52 | [Tiêu hao NVL theo màu](mockups/tieu-hao-mau.html) | Chờ duyệt |
| E53 | [Nhóm phụ kiện](mockups/nhom-phu-kien.html) | Chờ duyệt |
| E54 | [Giá thành một mã](mockups/gia-thanh-ma.html) | Chờ duyệt |
| E55 | [Gắn NVL cho nhiều mã](mockups/gan-nvl.html) | Chờ duyệt |
| E56 | [NCC nguyên phụ liệu, NCC vải](mockups/chi-tiet-ncc-nvl.html) | Chờ duyệt |
| E57 | [Trả tiền NCC vải, NVL](mockups/tra-tien-ncc-nvl.html) | Chờ duyệt |

### F. Chi nhánh, chuyển và giao hàng

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| F1 | [Danh sách chi nhánh](mockups/chi-nhanh.html) | Chờ duyệt |
| F2 | [Thêm, sửa chi nhánh](mockups/sua-chi-nhanh.html) | Chờ duyệt |
| F3 | [Một chi nhánh: Trang chủ](mockups/mot-chi-nhanh.html) | Chờ duyệt |
| F4 | [Một chi nhánh: Khách](mockups/cn-khach.html) | Chờ duyệt |
| F5 | [Một chi nhánh: Đơn hàng](mockups/cn-don-hang.html) | Chờ duyệt |
| F6 | [Một chi nhánh: Thanh toán](mockups/cn-thanh-toan.html) | Chờ duyệt |
| F7 | [Một chi nhánh: Chi phí](mockups/cn-chi-phi.html) | Chờ duyệt |
| F8 | [Một chi nhánh: Báo cáo](mockups/cn-bao-cao.html) | Chờ duyệt |
| F9 | [Một chi nhánh: Bàn giao](mockups/cn-ban-giao.html) | Chờ duyệt |
| F10 | [Mã hàng ở chi nhánh](mockups/cn-ma-hang.html) | Chờ duyệt |
| F11 | [Sửa tồn ở chi nhánh](mockups/cn-sua-ton.html) | Chờ duyệt |
| F12 | [Giá riêng của chi nhánh](mockups/gia-chi-nhanh.html) | Chờ duyệt |
| F13 | [Khách ở chi nhánh](mockups/cn-mot-khach.html) | Chờ duyệt |
| F14 | [Thu nợ ở chi nhánh](mockups/cn-thu-no.html) | Chờ duyệt |
| F15 | [Công nợ khách mọi chi nhánh](mockups/cong-no-chi-nhanh.html) | Chờ duyệt |
| F16 | [Lập phiếu chi nhánh (9 loại)](mockups/lap-phieu-chi-nhanh.html) | Chờ duyệt |
| F17 | [Xác nhận phiếu chi nhánh](mockups/cn-xac-nhan.html) | Chờ duyệt |
| F18 | [Chi tiết phiếu chi nhánh](mockups/cn-chi-tiet-phieu.html) | Chờ duyệt |
| F19 | [Phiếu chuyển hàng: danh sách](mockups/phieu-chuyen.html) | Chờ duyệt |
| F20 | [Phiếu chuyển hàng: chi tiết](mockups/chi-tiet-chuyen.html) | Chờ duyệt |
| F21 | [Phiếu chuyển hàng: lý do](mockups/ly-do-chuyen.html) | Chờ duyệt |
| F22 | [Đơn giao: danh sách](mockups/don-giao.html) | Chờ duyệt |
| F23 | [Đơn giao: chi tiết, xác nhận](mockups/chi-tiet-giao.html) | Chờ duyệt |
| F24 | [Đơn giao: giao cho ai](mockups/chon-nguoi-giao.html) | Chờ duyệt |
| F25 | [Bán vào hàng đang giữ](mockups/ban-vao-hang-giu.html) | Chờ duyệt |

### G. Hệ thống, trợ giúp

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| G1 | [Cài đặt](mockups/cai-dat.html) | Chờ duyệt |
| G2 | [Cần kiểm tra](mockups/can-kiem-tra.html) | Chờ duyệt |
| G3 | [Chi tiết nhân viên, quyền](mockups/chi-tiet-nhan-vien.html) | Chờ duyệt |
| G4 | [Tạo tài khoản](mockups/tao-tai-khoan.html) | Chờ duyệt |
| G5 | [Tài khoản của tôi](mockups/tai-khoan-toi.html) | Chờ duyệt |
| G6 | [Nhập mật mã kèm lý do](mockups/mat-ma-ly-do.html) | Chờ duyệt |
| G7 | [Đặt mật mã mới](mockups/dat-mat-ma.html) | Chờ duyệt |
| G8 | [Đặt mật khẩu bảo mật](mockups/dat-mat-khau.html) | Chờ duyệt |
| G9 | [Lịch sử chỉnh sửa](mockups/lich-su-chinh-sua.html) | Chờ duyệt |
| G10 | [Xóa lịch sử](mockups/xoa-lich-su.html) | Chờ duyệt |
| G11 | [Khôi phục bản sao lưu](mockups/khoi-phuc.html) | Chờ duyệt |
| G12 | [Xóa toàn bộ dữ liệu](mockups/xoa-toan-bo.html) | Chờ duyệt |
| G13 | [Lịch sử thông báo](mockups/lich-su-thong-bao.html) | Chờ duyệt |
| G14 | [Báo quyền vừa đổi](mockups/quyen-doi.html) | Chờ duyệt |
| G15 | [Hướng dẫn sử dụng](mockups/huong-dan.html) | Chờ duyệt |
| G16 | [Chỉ đường từng bước](mockups/chi-duong.html) | Chờ duyệt |
| G17 | [Chỉnh lệnh ghim](mockups/lenh-ghim.html) | Chờ duyệt |
| G18 | [Ví dụ lệnh AI](mockups/vi-du-lenh.html) | Chờ duyệt |
| G19 | [Nhờ app AI khác](mockups/ai-khac.html) | Chờ duyệt |
| G20 | [Máy tính](mockups/may-tinh.html) | Chờ duyệt |
| G21 | [Hộp hỏi chắc chắn](mockups/hoi-chac-chan.html) | Chờ duyệt |
| G22 | [Mở lại bản nháp](mockups/ban-nhap.html) | Chờ duyệt |

### H. Bán vải

| Mã | Màn | Trạng thái |
| --- | --- | --- |
| H1 | [Kho vải](mockups/vai-kho.html) | Chờ duyệt |
| H2 | [Chi tiết mẫu vải](mockups/vai-chi-tiet.html) | Chờ duyệt |
| H3 | [Thêm, sửa mẫu vải](mockups/vai-mau.html) | Chờ duyệt |
| H4 | [Đo lại cây vải](mockups/vai-do-cay.html) | Chờ duyệt |
| H5 | [Sửa số lượng tồn kho](mockups/vai-sua-ton.html) | Chờ duyệt |
| H6 | [Mã dừng kinh doanh](mockups/vai-ma-dung.html) | Chờ duyệt |
| H7 | [Tem QR cây vải](mockups/vai-tem.html) | Chờ duyệt |
| H8 | [Kiểm kê vải](mockups/vai-kiem-ke.html) | Chờ duyệt |
| H9 | [Kiểm kê bằng tem](mockups/vai-kiem-tem.html) | Chờ duyệt |
| H10 | [Xuất file (PDF, Excel)](mockups/vai-xuat-file.html) | Chờ duyệt |
| H11 | [Nhập vải](mockups/vai-nhap.html) | Chờ duyệt |
| H12 | [Khách trả lại vải](mockups/vai-khach-tra.html) | Chờ duyệt |
| H13 | [Đơn đặt hàng NCC: danh sách](mockups/vai-don-dat.html) | Chờ duyệt |
| H14 | [Đơn đặt hàng: chi tiết](mockups/vai-don-dat-ct.html) | Chờ duyệt |
| H15 | [Đơn đặt hàng: tạo, sửa](mockups/vai-don-dat-moi.html) | Chờ duyệt |
| H16 | [Trả vải lỗi NCC](mockups/vai-tra-ncc.html) | Chờ duyệt |
| H17 | [Bán vải: chọn hàng](mockups/vai-ban.html) | Chờ duyệt |
| H18 | [Bán vải: tính tiền](mockups/vai-tinh-tien.html) | Chờ duyệt |
| H19 | [Đặt cọc, giữ hàng](mockups/vai-dat-coc.html) | Chờ duyệt |
| H20 | [Giữ hàng: lấy hàng, hủy](mockups/vai-giu-hang.html) | Chờ duyệt |
| H21 | [Quét tem cây vải](mockups/vai-quet-tem.html) | Chờ duyệt |
| H22 | [Xem phiếu bán vải](mockups/vai-hoa-don.html) | Chờ duyệt |
| H23 | [Xem phiếu nhập vải](mockups/vai-hoa-don-nhap.html) | Chờ duyệt |
| H24 | [In hóa đơn nhiệt](mockups/vai-in-nhiet.html) | Chờ duyệt |
| H25 | [Khách hàng (danh sách)](mockups/vai-khach.html) | Chờ duyệt |
| H26 | [Nhà cung cấp](mockups/vai-ncc.html) | Chờ duyệt |
| H27 | [Chi phí cửa hàng](mockups/vai-chi-phi.html) | Chờ duyệt |
| H28 | [Chi tiết khách, NCC](mockups/vai-khach-ct.html) | Chờ duyệt |
| H29 | [Thêm, sửa khách, NCC](mockups/vai-them-khach.html) | Chờ duyệt |
| H30 | [Nối với tên ở nơi khác](mockups/vai-noi-ten.html) | Chờ duyệt |
| H31 | [Nhắc nợ](mockups/vai-nhac-no.html) | Chờ duyệt |
| H32 | [Sổ công nợ](mockups/vai-so-cong-no.html) | Chờ duyệt |
| H33 | [Thu chi](mockups/vai-thu-chi.html) | Chờ duyệt |
| H34 | [Thu tiền của ai?](mockups/vai-thu-ai.html) | Chờ duyệt |
| H35 | [Trả tiền cho ai?](mockups/vai-tra-ai.html) | Chờ duyệt |
| H36 | [Thu, trả tiền](mockups/vai-thu-tien.html) | Chờ duyệt |
| H37 | [Chi tiết khoản thu](mockups/vai-khoan-thu.html) | Chờ duyệt |
| H38 | [Ghi chi phí](mockups/vai-ghi-chi-phi.html) | Chờ duyệt |
| H39 | [Lương nhân viên](mockups/vai-luong.html) | Chờ duyệt |
| H40 | [Ghi nhiều khoản chi](mockups/vai-nhieu-khoan.html) | Chờ duyệt |
| H41 | [Thu khác](mockups/vai-thu-khac.html) | Chờ duyệt |
| H42 | [Chi phí cố định hàng tháng](mockups/vai-chi-phi-co-dinh.html) | Chờ duyệt |
| H43 | [Góp, rút quỹ](mockups/vai-quy.html) | Chờ duyệt |
| H44 | [Lịch sử quỹ](mockups/vai-lich-su-quy.html) | Chờ duyệt |
| H45 | [Phiếu nhập, bán (danh sách)](mockups/vai-phieu.html) | Chờ duyệt |
| H46 | [Khôi phục phiếu đã hủy](mockups/vai-da-huy.html) | Chờ duyệt |
| H47 | [Nhật ký thao tác](mockups/vai-nhat-ky.html) | Chờ duyệt |
| H48 | [Báo cáo kinh doanh](mockups/vai-bao-cao.html) | Chờ duyệt |
| H49 | [Chốt sổ cuối ngày](mockups/vai-chot-so.html) | Chờ duyệt |
| H50 | [Ảnh chứng từ chuyển khoản](mockups/vai-chung-tu.html) | Chờ duyệt |
| H51 | [Chọn nơi làm việc](mockups/vai-chon-noi.html) | Chờ duyệt |
| H52 | [Số dư kỳ trước](mockups/vai-so-du.html) | Chờ duyệt |
| H53 | [Số dư kỳ trước: tiền](mockups/vai-so-du-tien.html) | Chờ duyệt |
| H54 | [Số dư kỳ trước: hàng tồn](mockups/vai-ton-ky-truoc.html) | Chờ duyệt |
| H55 | [Chi nhánh](mockups/vai-chi-nhanh.html) | Chờ duyệt |
| H56 | [Thêm, sửa chi nhánh](mockups/vai-sua-chi-nhanh.html) | Chờ duyệt |
| H57 | [Chuyển hàng: lập phiếu](mockups/vai-chuyen.html) | Chờ duyệt |
| H58 | [Chuyển hàng: duyệt, xác nhận](mockups/vai-duyet-chuyen.html) | Chờ duyệt |
| H59 | [Bàn giao: phiếu giao hàng](mockups/vai-ban-giao.html) | Chờ duyệt |
| H60 | [Báo hàng trở](mockups/vai-bao-tro.html) | Chờ duyệt |
| H61 | [Bàn giao: chi tiết đơn](mockups/vai-don-giao-ct.html) | Chờ duyệt |
| H62 | [Bàn giao: Lịch sử](mockups/vai-ban-giao-ls.html) | Chờ duyệt |
| H63 | [Bàn giao: Nhắn tin](mockups/vai-nhan-tin.html) | Chờ duyệt |
| H64 | [Trang người giao vải](mockups/vai-viec-giao.html) | Chờ duyệt |
| H65 | [Người giao vải: tự lập đơn đã giao](mockups/vai-viec-giao-xong.html) | Chờ duyệt |
| H66 | [Trang người cắt vải](mockups/vai-viec-cat.html) | Chờ duyệt |
| H67 | [Tài khoản và phân quyền](mockups/vai-tai-khoan.html) | Chờ duyệt |
| H68 | [Quyền của một nhân viên](mockups/vai-quyen.html) | Chờ duyệt |
| H69 | [Tài khoản của bạn](mockups/vai-tai-khoan-toi.html) | Chờ duyệt |
| H70 | [Cài đặt Bán vải](mockups/vai-cai-dat.html) | Chờ duyệt |
| H71 | [Khôi phục, xóa dữ liệu](mockups/vai-khoi-phuc.html) | Chờ duyệt |
| H72 | [Nhập mật mã chung](mockups/vai-mat-ma.html) | Chờ duyệt |
| H73 | [Phiếu chưa lưu được, mục cần rà soát](mockups/vai-ra-soat.html) | Chờ duyệt |
| H74 | [Ứng dụng nhanh](mockups/vai-ung-dung.html) | Chờ duyệt |
| H75 | [Máy tính](mockups/vai-may-tinh.html) | Chờ duyệt |
| H76 | [Trò chuyện AI, nghe nhạc](mockups/vai-tro-chuyen.html) | Chờ duyệt |
| H77 | [Hướng dẫn sử dụng](mockups/vai-huong-dan.html) | Chờ duyệt |
