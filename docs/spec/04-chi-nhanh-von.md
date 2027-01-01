# 04 — Chi nhánh, chi phí / đầu tư / vốn, chi lương, đầu kỳ

## 4.1 Chi nhánh

**Trường (`branches`):** name (✔ "Cần nhập tên chi nhánh"), phone, addr, note, staff[uid], emails[], status (`deleted` = xóa mềm), hist. Chỉ chủ hoặc quản lý thêm/sửa: "Chỉ chủ shop hoặc quản lý được thêm, sửa chi nhánh".

**Giá bán ở chi nhánh (CR-008):** phiếu bán chi nhánh tự điền giá gần nhất đã bán cho khách đó ở chính chi nhánh, rồi giá riêng của chi nhánh (`bprice`) theo loại khách, rồi giá xưởng; chi nhánh đổi giá chỉ ảnh hưởng khách mua ở chi nhánh đó. Chi tiết, quyền `b_price`: docs/spec/01 mục 1.4 (BR-PH-20).

**Tồn chi nhánh** không lưu sẵn; tính từ `bmoves` (trừ `status:'deleted'`) theo dấu dưới đây.

**Loại phiếu chi nhánh (`bmoves.type`)**

| type | Nghĩa | Tồn CN | Kho tổng | Vượt tồn |
| --- | --- | --- | --- | --- |
| in | Nhận hàng từ kho tổng (có phí vận chuyển). Chỉ ghi khi phiếu chuyển hoàn tất (§4.1a) | + | − (lúc lập phiếu chuyển) | Chặn |
| out | Bán hàng (giá, công nợ) | − | | **Cảnh báo** "Lưu vẫn được, tồn chi nhánh sẽ âm." |
| ret | Khách trả hàng | + (0 nếu `restock:false`) | | |
| back | Trả về kho tổng; `dest:'good'` vào kho chính, `'dmg'` vào hàng hỏng. Còn `xf:1` là đang chờ kho tổng nhận | − | + (good, lúc kho tổng xác nhận) | Chặn |
| wsh | Gửi lại xưởng → tạo `mprod {op:'in', br}` | − | | Chặn |
| xin | Nhập khác | + | | |
| xout | Xuất khác (hỏng, tặng), tính vào hao hụt | − | | Chặn |
| badj | Chia lại size (tổng không đổi) | ± | | |

Lỗi chặn: "Không lưu được: vượt tồn {kho tổng | chi nhánh} (…)".

Riêng chuyển từ kho tổng (CR-085): Admin, Chủ shop thấy cảnh báo và nút "Vẫn chuyển", kho tổng âm; server chỉ nhận `force` của hai cấp này. Chi nhánh nhận nhiều hơn số gửi mà kho tổng không đủ thì vẫn chặn.

**Trường `bmoves`:** br, type, partner, lines, restock, dest, unit, note, mdoc, mdata, status, hist, xf.

- BR-CNH-01. Quyền theo từng loại phiếu, server chặn (BR-CNR-09). Nút Gửi lại xưởng (wsh) cần thêm `m_view`. Phiếu in, back đi theo quyền ở §4.1a.
- BR-CNH-02. Thanh toán (`bpays {br, partner, amount, method, dir, bmove, note, status}`): bán cho khách lẻ mặc định trả đủ; khách có tên mặc định trả 0. dir = in khi bán, out khi khách trả.
- BR-CNH-03. Công nợ khách chi nhánh: `brBal = ndBr-nợ đầu kỳ + Σ tiền bán − Σ tiền khách trả − thu + chi`.
- BR-CNH-04. Phí chuyển hàng (chỉ loại in, TM/CK) → `capital {kind:'exp', cat:'Chuyển hàng chi nhánh', paid:true, bmove}`; ghi lúc hoàn tất, mã `<mã phiếu>-phi`; hủy phiếu thì xóa khoản chi. Chuyển hàng không tính doanh thu.
- BR-CNH-05. Xóa/khôi phục phiếu chi nhánh: xóa mềm, đảo kho, xóa mềm `bpays` đi kèm và phiếu xưởng của `wsh`. Không áp dụng cho in, back: hai loại này hủy theo §4.1a, đã hủy thì không khôi phục, lập phiếu mới. Phiếu `wsh` mà xưởng đã chuyển hàng đi thì không xóa được; phiếu sản xuất đi kèm chỉ xóa qua phiếu chi nhánh (CR-024).
- BR-CNH-05b. Lập lại phiếu chuyển đã hủy (CR-086): nút ở phiếu `transfers` trạng thái `cancel` mở phiếu mới cùng loại, chi nhánh, hàng, ghi chú; không mang theo phí. Quyền như lúc lập phiếu. Dòng có mã, màu, size không còn thì bỏ và báo.
- BR-CNH-06. Nhân viên chi nhánh bị khóa trong chi nhánh của mình, chỉ chọn khách chi nhánh đó; không lập phiếu nhận hàng từ kho tổng (kho tổng gửi, chi nhánh xác nhận). Mẫu vai trò Cửa hàng chi nhánh không có `m_view` nên không thấy nút Gửi lại xưởng.

US-CNH-01. Given kho tổng mã A 20, When chuyển 10 sang chi nhánh B phí 30.000 tiền mặt, B xác nhận đủ và kho tổng xác nhận cuối, Then kho tổng 10, tồn B = 10, chi phí "Chuyển hàng chi nhánh" 30.000 đã trả, doanh thu không đổi.
US-CNH-02. Given nhân viên thuộc chi nhánh B, When mở màn chi nhánh, Then chỉ thấy B, không thấy nút nhận hàng từ kho tổng.
- BR-CNH-07. Vị trí để hàng (CR-019): mỗi chi nhánh có ô vị trí riêng trên thẻ mã hàng, nhân viên chi nhánh chỉ thấy và sửa ô của chi nhánh mình (spec 01 mục 1.2, BR-SP-10…12).

### 4.1b Màn chi nhánh như cửa hàng riêng (CR-009, `local/kamy-chinhanh.js`)

- BR-CNR-01. Màn chi nhánh phủ cả màn hình, menu: Trang chủ, Khách (`k_view`), Đơn hàng (`o_view`, `s_out` hoặc `s_pick`), Thanh toán (`k_view`), Báo cáo (`r_view`), Chi phí (Admin, Chủ shop: `i_view`; nhân viên chi nhánh: `r_view` và `r_profit`), Bàn giao (`c_view`). Thiếu quyền thì mục ẩn. Điện thoại ở dưới, máy tính ở trên.
- BR-CNR-02. Mỗi mã ở trang chủ hiện "Chi nhánh n · Cửa hàng chính m", dưới là số từng màu của mỗi nơi (CR-093). Mã chi nhánh chưa có mà cửa hàng chính còn hàng vẫn hiện, không bán được; chỉ người của cửa hàng chính thấy nút lấy hàng từ kho tổng.
- BR-CNR-03. Admin, Chủ shop có ô "Nơi làm việc" ở trang chủ và trong màn chi nhánh. Chọn chi nhánh thì thấy đúng màn của chi nhánh đó, chọn Cửa hàng chính thì quay về.
- BR-CNR-04. Phiếu sắp hàng của chi nhánh: `picks` có `pbr`, không trừ kho, không lẫn vào danh sách của cửa hàng chính, chưa giao được cho Nhân viên giao (server 400). Chuyển thành phiếu bán (`s_pickok`) thì ghi `bmoves` bán và đánh dấu `status:'done', bmove`.
- BR-CNR-05. Bàn giao của chi nhánh: `chat` có `br`. Tin chi nhánh không hiện ở Bàn giao của cửa hàng chính; Admin, Chủ shop đọc ở màn chi nhánh, số tin mới hiện ở ô Nơi làm việc.
- BR-CNR-06. Thanh toán: chỉ `bpays` của chi nhánh, lọc theo ngày, tiền vào hay ra, tiền mặt hay chuyển khoản.
- BR-CNR-07. In tem phiếu chi nhánh ghi tên, địa chỉ, điện thoại chi nhánh. Số phiếu bán, phiếu thu, phiếu sắp hàng của mỗi chi nhánh đánh riêng từ 1, giống nhau ở máy chi nhánh và máy chủ shop (CR-104).
- BR-CNR-08. Vai trò Cửa hàng chi nhánh bắt buộc có chi nhánh. Chi nhánh bị xóa thì tài khoản không nhận dữ liệu nào, màn hình báo "Chưa có chi nhánh".
- BR-CNR-09 (CR-043). Quyền ở chi nhánh như cửa hàng chính, server chặn 403: lập phiếu bán, xuất khác, gửi lại xưởng `s_out`; khách trả `s_ret`; nhập khác `s_in`; kiểm kê `s_count`; sửa phiếu `o_edit` (cả phiếu người khác lập trong chi nhánh); hủy, khôi phục `o_cancel`; thu nợ `k_pay`; xóa khoản thu `y_del`. Khoản thu đi kèm phiếu theo quyền của phiếu. Tạo, sửa, xóa chi nhánh, gán người: chỉ Admin, Chủ shop.
- BR-CNR-10 (CR-043). Admin, Chủ shop tạo tài khoản ngay ở màn chi nhánh ("+ Tạo tài khoản", chi nhánh chọn sẵn). Chi tiết tài khoản vai trò `branch` chỉ hiện quyền có tác dụng ở chi nhánh; quyền không hiện giữ nguyên khi lưu. Chưa có chi nhánh thì vai trò vẫn hiện kèm lời nhắc tạo chi nhánh trước.
- BR-CNR-11 (CR-043). Form phiếu chi nhánh chiếm cả trang, có thanh loại phiếu theo quyền và menu chi nhánh; nhân viên chi nhánh không thấy ô chọn chi nhánh. Đang soạn dở mà đổi loại hoặc rời trang thì hỏi trước.

### 4.1c Chi nhánh nhập hàng nhà cung cấp (CR-009 F, `local/nhapcn.mjs`)

- BR-NCN-01. Quyền `b_in`, mặc định tắt (Chủ shop theo `s_in`). Người có quyền chỉ nhập cho chi nhánh mình; Admin, Chủ shop nhập cho mọi chi nhánh. Nhân viên cửa hàng chính không dùng được dù có tích.
- BR-NCN-02. Phiếu có nhà cung cấp, số lượng, giá nhập (bắt buộc, một mã một giá), số trả ngay từ 0 đến tổng tiền, để trống là ghi nợ hết. Chỉ nhập mã đã có. Giá gợi ý là giá lần nhập gần nhất của chính chi nhánh.
- BR-NCN-03. Một lần lưu ghi cùng lúc `moves/<id>` (nhập mua, `toBr` là chi nhánh), `payments` nếu có trả, `bmoves/<id>` (type `in`, `buy:1`). Nợ nhà cung cấp, Tồn quỹ, báo cáo tổng tính theo công thức sẵn có. Tồn và giá vốn bình quân ở cửa hàng chính không đổi.
- BR-NCN-04. Giá vốn: lô vào thẳng hàng đợi FIFO của chi nhánh (`rcBuild1` vá ở nhóm `nhap_chi_nhanh`), không lấy lô của cửa hàng chính.
- BR-NCN-05. Sửa (`o_edit`), hủy (`o_cancel`) cần mật mã và lý do, đổi đủ cả ba bản. Bớt số hàng đã bán hoặc xuất đi thì bị chặn (409); chỉ đổi giá thì được. Hủy ghi một dòng nhật ký, không khôi phục được. Hủy khi hàng đã bán bớt: Admin, Chủ shop bấm Vẫn hủy thì được, tồn chi nhánh âm, hàng đã bán giữ giá vốn lúc bán; người khác bị chặn (CR-088).
- BR-NCN-06. Chỉ ghi qua `POST /api/nhapcn`; ghi thẳng `moves`, `bmoves` của phiếu này bị từ chối (409), trừ sao lưu, khôi phục của Admin. Ở cửa hàng chính, Sửa hoặc Hủy phiếu mua này mở phiếu bên chi nhánh.
- BR-NCN-07. Máy chi nhánh chỉ nhận tên nhà cung cấp, không nhận số nợ, điện thoại. Người không có `b_in`, không xem lãi chỉ thấy số lượng, không thấy giá nhập và nhà cung cấp.

US-NCN-01. Given B có quyền nhập, When nhập 10 cái giá 100.000, trả 400.000, Then tồn B +10, Tồn quỹ −400.000, nợ NCC +600.000, vốn sau khi trả hết nợ không đổi; bán 1 cái của lô này thì giá vốn 100.000.

### 4.1d Trang chủ, tìm kiếm chi nhánh (CR-116, `local/kamy-trangcn.js`)

Chỉ ở giao diện mới. Chỉ đổi cách hiện, quyền và số liệu theo §4.1, §4.1b.

- BR-TCN-01. Trang chủ và Kho là hai mục. Trang chủ dưới 1024 px là danh sách: Bán hàng, Phiếu chuyển hàng, Phiếu sắp hàng chờ bán, Nhận từ kho tổng, Nhập hàng NCC, Khách trả hàng, Trả về kho, Gửi lại xưởng, Nhập khác, Xuất khác, Nhập tồn đầu kỳ, Chấm công, nợ vận chuyển, nợ sale. Dòng chỉ hiện khi người xem có quyền làm việc đó. Số đỏ là số phiếu đang chờ.
- BR-TCN-02. Từ 1024 px là lưới năm nhóm và bốn số: doanh thu hôm nay, khách đang nợ (k_view), hàng ở chi nhánh, bán hôm nay. Tài khoản chi nhánh có menu trái.
- BR-TCN-03. Danh bạ (k_view): khách của chi nhánh và NCC trên phiếu nhập của chi nhánh, xếp theo lần phát sinh gần nhất. Nhân viên chi nhánh bấm NCC thì mở phiếu nhập gần nhất vì máy không có danh bạ NCC.
- BR-TCN-04. Ô tìm kiếm của tài khoản chi nhánh ra mọi mục, khách, mã, phiếu, NCC, đơn vị vận chuyển, nhân viên sale trong quyền. Chủ shop đang mở chi nhánh thì mục của chi nhánh đứng trước, ghi tên chi nhánh.

### 4.1a Chuyển hàng hai bên xác nhận (CR-004)

Mỗi phiếu chuyển là một bản `transfers`. Mọi bước đi qua `POST /api/transfer`, server kiểm quyền và ghi tất cả các bản liên quan một lần.

| `st` | Nghĩa | Bên xử lý | Làm được |
| --- | --- | --- | --- |
| `wait_br` | Chờ chi nhánh duyệt | Chi nhánh | Xác nhận đủ, sửa số nhận rồi xác nhận |
| `wait_main` | Chờ kho tổng xác nhận | Kho tổng | Xác nhận hoàn tất; trả lại để kiểm (có lý do); với hàng trả về: không nhận (có lý do) |
| `x_br` | Chi nhánh xin hủy | Kho tổng | Đồng ý, không đồng ý |
| `x_main` | Kho tổng xin hủy | Chi nhánh | Đồng ý, không đồng ý |
| `done` | Hoàn tất | Một trong hai | Xin hủy |
| `cancel` | Đã hủy | — | — |

- BR-CH-01. Kho tổng gửi: trừ kho tổng ngay lúc lập phiếu, chi nhánh chưa cộng. Thiếu hàng thì không lập được, báo mã, màu, size thiếu.
- BR-CH-02. Chi nhánh chỉ cộng khi kho tổng xác nhận cuối, theo số chi nhánh nhận. Nhận thiếu thì phần thiếu quay về kho tổng; nhận nhiều hơn thì kho tổng trừ thêm, không đủ thì chặn. Chỉ sửa số của dòng đã gửi; nhận 0 cái thì phải hủy phiếu.
- BR-CH-03. Chi nhánh trả về: chi nhánh trừ ngay, kho tổng xác nhận một lần là xong. Kho tổng không nhận thì hàng quay về chi nhánh.
- BR-CH-04. Hủy: một bên xin kèm lý do (mật mã theo `06` §6.3), bên kia đồng ý mới hủy. Không đồng ý thì phiếu về trạng thái trước đó. Hủy phiếu đã hoàn tất thì trả tồn như cũ và xóa khoản phí; tồn chi nhánh sẽ âm ở mã nào thì hộp hỏi báo trước.
- BR-CH-05. Bên kho tổng: Admin, Chủ shop, hoặc người có quyền `t_ok` và không thuộc chi nhánh nào. Lập phiếu gửi đi chỉ cần `s_out` hoặc `s_in`; người lập được xin hủy phiếu của mình. Bên chi nhánh: nhân viên đúng chi nhánh có `s_out` hoặc `s_in`; Admin, Chủ shop làm thay, nhật ký phiếu ghi "xác nhận thay".
- BR-CH-06. Hai máy bấm cùng lúc: máy sau nhận 409 "Phiếu này vừa được xử lý ở máy khác", tồn không đổi thêm. Gửi lại do mất mạng không tạo phiếu thứ hai.
- BR-CH-06a. Mất mạng lúc gửi rồi sửa nội dung và gửi lại: nếu phiếu trước đã tới nơi thì app báo số cái của phiếu đó và hỏi "Gửi thêm phiếu này" hay không; không tự thành hai phiếu.
- BR-CH-06b. Phiếu chuyển hàng có nút Xuất PDF (quyền `x_pdf`), kèm nhật ký phiếu.
- BR-CH-07. Mã đang chuyển vẫn sửa được thông tin, gồm đổi mã, tên màu, tên size: phiếu chưa xong đổi theo trong cùng một lần ghi và ghi vào nhật ký phiếu. Chỉ không được xóa mã, màu, size có trong phiếu chưa xong, và không xóa chi nhánh đó.
- BR-CH-08. Ngày của phiếu trong báo cáo, và của khoản phí chuyển hàng, là ngày lập phiếu. Xác nhận muộn thì số của ngày lập phiếu đổi theo; nhật ký phiếu vẫn ghi giờ thật của từng bước.
- BR-CH-09. Áp dụng cho mọi đường tạo phiếu: màn Chi nhánh, Phiếu xuất, phiếu sắp hàng, phiếu trở hàng. Phiếu có trước CR-004 coi như hoàn tất.
- BR-CH-13 (CR-123, `local/dithang.mjs`). Hai công tắc ở Cài đặt, mục Hướng đi của phiếu đi chi nhánh: `settings/app.goShip` (phiếu trở hàng và phần chia từ phiếu đó), `goPick` (phiếu sắp hàng lập riêng, kể cả Nhân viên giao lập). Mặc định tắt: phiếu chờ cửa hàng chính bấm chuyển. Bật: lưu phiếu mới hoặc lưu bản sửa của phiếu đang chờ thì server lập luôn phiếu chuyển `wait_br` trong cùng một lần ghi, kho tổng trừ theo BR-CH-01; các bước sau không đổi. Kho tổng thiếu thì phiếu vẫn lưu, nằm chờ, báo lý do. Phiếu có chọn người giao thì theo đơn giao (`03` §3.8). Phiếu chờ từ trước khi bật không tự đi; khôi phục phiếu đã xóa cũng nằm chờ.
- BR-CH-10. Phiếu trả hàng về kho tổng chỉ nhân viên bán của chi nhánh đó, Chủ shop, Admin lập được; Chủ shop, Admin lập thì nhật ký phiếu ghi làm thay chi nhánh. Nhân viên cửa hàng chính, Thủ kho bị server từ chối và không thấy nút.
- BR-CH-12. "Hàng đang chuyển" là hàng của shop: hiện ở chi tiết mã và tính vào Vốn thực tế, Tổng tài sản, Tiền vốn trong kho (`05` §5.5).
- BR-CH-11. Chỉ Admin, Chủ shop gán hoặc bỏ nhân viên của chi nhánh (server chặn), vì việc này quyết định ai được xác nhận bên nào.

**Màn hình.** Trong chi nhánh: thanh đỏ "Có N đơn mới cần duyệt", thanh phiếu kho tổng xin hủy. Trang chủ: thanh cam "Có N đơn từ chi nhánh chờ xác nhận (… xác nhận, … xin hủy)". Nút "Phiếu chuyển hàng" mở danh sách Cần xử lý, Đang chờ bên kia, Đã xong. Chi tiết phiếu có cột Gửi, Nhận (dòng lệch tô màu) và nhật ký phiếu. Hết việc thì thanh tự mất, máy bên kia thấy ngay.

US-CH-01. Given kho tổng 20, When gửi 10 sang B, Then kho tổng 10, đang chuyển 10, B 0, Vốn thực tế không đổi. US-CH-02. Given phiếu trên, When B nhận 8 và kho tổng xác nhận, Then kho tổng 12, B 8, đang chuyển 0. US-CH-03. Given nhân viên chi nhánh C, When gọi thẳng server để xác nhận phiếu của B, Then bị từ chối 403.

## 4.2 Chi phí, đầu tư, vốn (`capital`, i_edit)

Mở ở trang chủ, nút **Nguyên vật liệu / chi phí / lương công nhân** (cần `i_view`, CR-058; `06` §6.7).

| kind | Nhãn | Hạng mục mặc định | Tồn quỹ |
| --- | --- | --- | --- |
| cap | Góp vốn | Vốn ban đầu, Góp thêm vốn, Bổ sung vốn | Cộng (luôn coi như đã trả) |
| inv | Chi đầu tư | Máy móc, thiết bị; Sửa sang cửa hàng; Kệ, tủ, trang trí; Khác | Trừ khi đã trả |
| exp | Chi phí hoạt động | Mặt bằng; Lương nhân viên; Điện, nước, mạng; Vận chuyển; Quảng cáo; Bao bì; Khác | Trừ khi đã trả |
| draw | Rút tiền (CR-025) | Chi tiêu cá nhân, gia đình; Chủ lấy lãi; Việc chung ngoài shop; Trả nợ riêng; Đầu tư riêng; Cho mượn; Khác | Trừ ngay (luôn coi như đã trả). Không phải chi phí, không trừ lãi. Chỉ Admin, Chủ shop ghi (server 403); mở từ nút Rút tiền ở Tồn quỹ hoặc Vốn và chi phí; sửa, xóa cần mật mã và lý do |

Trường: kind, cat, amount ("Nhập số tiền"), method, paid (mặc định "Chưa thanh toán"), pays, note, at; lương thêm emp, salBase, offDays, workDays; bổ sung vốn thêm vb:true; phí chi nhánh thêm bmove. Hai loại do server ghi, không nhập ở form này: phí vận chuyển (`exp` có `trip`, `car`, CR-014) và trả cước nhập vải (`kind:'frt'`, chỉ trừ Tồn quỹ, không phải chi phí, CR-041); xem `05` §5.5.

### 4.2a Chi phí, lương của từng nơi (CR-009, `local/chiphi.mjs`)

- BR-CPN-01. Khoản `exp` có `br` là nơi chịu; chuỗi trống là cửa hàng chính. Khoản chưa có `br`: phí chuyển hàng tính cho chi nhánh nhận, còn lại là cửa hàng chính. Góp vốn, đầu tư, rút tiền luôn ở cửa hàng chính (server 400 nếu gắn chi nhánh, hoặc chi nhánh không còn).
- BR-CPN-02. Form chi phí có ô "Của nơi nào", mặc định Cửa hàng chính; mở từ chi nhánh thì điền sẵn chi nhánh đó. Bảng lương nhớ nhân viên theo nơi (`expmulti.emps[].br`). Danh sách Vốn và chi phí lọc được theo nơi.
- BR-CPN-03. Trùng người, trùng tháng, dù khác nơi, thì hỏi lại trước khi lưu.
- BR-CPN-04. Tiền chi vẫn trừ Tồn quỹ chung. Công thức báo cáo tổng không đổi.
- BR-CPN-05. Nhân viên chi nhánh có `r_profit` xem được chi phí của chi nhánh mình, không ghi được; khoản lương không kèm tên, lương tháng, ngày nghỉ, ghi chú.

US-CPN-01. Given chi nhánh B, C, When Chủ shop ghi tiền điện 500.000 cho B, Then lãi ròng B giảm 500.000, báo cáo tổng giảm 500.000, C không đổi.

### 4.2b Thanh toán từng khoản (CR-076, `local/kamy-thanhtoan.js`)

- BR-TT-01. Khoản `exp`, `inv` chưa trả có nút Thanh toán ngay trên dòng (cần `i_edit`), ở danh sách cửa hàng chính và mục Chi phí của chi nhánh. Trả xong ghi `paid`, `method`, `paidAt`, `paidBy`, `paidByName`; dòng hiện "Đã trả" kèm ngày. Máy chi nhánh chỉ xem.
- BR-TT-02. Lọc Tất cả (theo ngày của khoản), Chưa trả (mọi thời gian), Lịch sử trả (theo ngày trả).
- BR-TT-03. Hủy lần trả là sửa khoản đã trả nên cần mật mã và lý do (server 428). Phí vận chuyển (`car`), ứng lương (`adv`), khoản lương 0 đ không hủy ở đây.
- BR-TT-04. Ghi mới hoặc sửa với Đã thanh toán có ô Ngày trả, tự theo ngày của khoản tới khi người dùng đổi.
- BR-TT-05. Lãi lỗ theo `at`; Tồn quỹ theo `paidAt` (thiếu thì `at`).

US-TT-01. Given khoản tháng trước 2.000.000 chưa trả, When hôm nay bấm Thanh toán, Then chi phí tháng trước không đổi, tồn quỹ cuối tháng trước không đổi, tồn quỹ hôm nay giảm 2.000.000.

US-TT-02. Given đã qua tháng, When ghi bù 3.000.000 ngày 10 tháng trước, Đã thanh toán, Then chi phí và tồn quỹ tháng trước cùng tính 3.000.000, các tháng sau theo đó.

## 4.3 Chi phí nhiều hạng mục và chi lương

**Mục đích.** Ghi cả tháng chi phí một lần, trong đó có bảng "Lương nhân viên".

- BR-LG-00. Bảng lương mẫu, tên người, lương tháng, ngày nghỉ ở khoản chi lương chỉ gửi xuống máy người có i_view hoặc i_edit. Người khác chỉ nhận số tiền khoản chi (để Tồn quỹ, Kết sổ không sai).
Từ CR-077 mọi thao tác lương nằm ở màn Lương nhân viên (§4.3a), form chi phí chỉ còn nút mở màn đó. BR-LG-01 và BR-LG-05, 06 dưới đây là cách cũ, giữ để đọc khoản lương ghi trước CR-077.

- BR-LG-01. Mẫu lưu ở `settings/expmulti {cats, emps[{name, base, last, br}], wd}`; wd = ngày công/tháng, mặc định 26.
- BR-LG-02. Thực nhận = max(0, round(lương tháng − ngày nghỉ × lương tháng ÷ wd)).
- BR-LG-03. Mỗi nhân viên ghi một `capital {kind:'exp', cat:'Lương nhân viên', emp, salBase, offDays, workDays}`; mỗi hạng mục khác có tiền thành một khoản riêng.
- BR-LG-04 (CR-061). **Ứng lương**: mỗi nhân viên có ô Ứng lương, bấm Xác nhận là lưu ngay một `capital {kind:'exp', cat:'Lương nhân viên', emp, adv:1, paid:true}` theo Hình thức, Ngày của form; Tồn quỹ giảm ngay. Dưới tên hiện tổng đã ứng, từng ngày, từng số.
- BR-LG-05 (CR-061). Còn lại = thực nhận (BR-LG-02) − mọi khoản ứng chưa trừ của người đó ở đúng nơi (cửa hàng chính hoặc chi nhánh), không cắt theo tháng. Âm thì hiện đỏ, có dấu "-".
- BR-LG-06 (CR-061). Lưu lương: khoản lương ghi số còn lại (không dưới 0) và `advs {id khoản ứng: số đã trừ}`, cũ trước. Ứng quá lương: khoản lương 0 đ, phần chưa trừ để kỳ sau. Tổng chi phí lương = khoản ứng + khoản lương, không tính hai lần.
- BR-LG-07 (CR-061). Server chặn (409): khoản ứng thiếu tên hoặc số tiền; trừ quá số đã ứng, kể cả khi hai máy cùng lưu; trừ của người khác, nơi khác; xóa, giảm, đổi tên khoản ứng đã trừ (xóa khoản lương trước). Luật ở `local/ungluong.mjs`.
- BR-LG-08 (CR-061). `adv`, `advs` không gửi cho người không xem được chi phí, như BR-LG-00. Khoản ứng không tính là trùng lương trong tháng.
- Lỗi: "Có dòng lương chưa ghi tên nhân viên", "Điền số tiền vào ít nhất một hạng mục".

US-LG-01. Given nhân viên lương 7.800.000, wd 26, When nghỉ 2 ngày, Then khoản lương = 7.200.000.

US-LG-02 (CR-061). Given Lan lương 7.800.000 đã ứng 500.000 và 1.000.000, When lưu lương, Then khoản lương = 6.300.000, tổng chi phí lương của Lan = 7.800.000. Given đã ứng 8.100.000, Then Còn lại hiện -300.000 đ màu đỏ và kỳ sau trừ tiếp 300.000.

### 4.3a Chấm công, lương theo tháng (CR-077, `local/luong.mjs`, `local/kamy-luong.js`)

Chỉ ghi qua `POST /api/luong`. Dữ liệu: `emps`, `attend`, `settings/luong` (`07`). Dùng cho cửa hàng chính và từng chi nhánh, danh sách nhân viên tách theo nơi.

- BR-CC-01. Chấm theo ngày: nghỉ sáng, nghỉ chiều (mỗi buổi nửa ngày), tăng ca 0 đến 9 lần. Không có dấu là đi làm đủ. Chấm trước được tới hết tháng sau. Chỉ chấm cho người đang làm ngày đó.
- BR-CC-02. Cần `l_cong` (hoặc `i_edit`). Nhân viên chi nhánh chỉ chấm nơi mình. Người có `l_cong` mà không có `i_view`, `i_edit` nhận tên và chấm công, không nhận số tiền.
- BR-CC-03. Lương tháng = round(lương × ngày làm ÷ số ngày của tháng) − round(ngày nghỉ × lương ÷ ngày công) + tăng ca, phần trước tăng ca không dưới 0. Ngày làm đếm theo Bắt đầu và ngày nghỉ việc.
- BR-CC-04. Lương tháng, ngày công lưu theo mốc tháng; giá tăng ca lưu theo mốc ngày: đổi giá áp từ hôm nay, từ tháng sau hoặc cả tháng đang xem. Giá riêng của một người được ưu tiên hơn giá chung.
- BR-CC-05. Trả lương ghi `capital` có `eid`, `salm` (tháng của lương). Phải trả = lương tháng − đã trả − trả dư kỳ trước (`trud`) − ứng chưa trừ (`advs`). `at` nằm trong tháng của lương, `paidAt` là ngày trả: lãi lỗ vào tháng của lương, Tồn quỹ trừ ngày trả. Số phải trả đổi giữa chừng thì server từ chối (409).
- BR-CC-06. Tháng đã qua mà chưa trả đủ được nhắc ở đầu bảng, tính từ `emps.from`. Tháng đã trả mà lệch thì không nhắc (BR-CC-07). Lương chưa trả không vào chi phí, lãi lỗ, Vốn thực tế.
- BR-CC-07 (CR-087). Chấm công, lương đổi sau khi trả: phần dư tự trừ, phần thiếu tự cộng vào lần trả lương sau của người đó (`trud`: dương là trừ, âm là cộng), chi phí vào tháng của lần trả sau. Số mang sang luôn tính lại từ các khoản đã trả và lương đúng của từng tháng, không lưu riêng. Trả thiếu vẫn bấm Trả thêm được ngay, khi đó chi phí vào tháng cũ. `emps.tru` là phần Trừ lần sau bấm tay trước CR-087, chỉ còn đọc.
- BR-CC-08. Nghỉ làm phải trả hết lương tới ngày làm việc cuối; người nghỉ ẩn khỏi danh sách, Đi làm lại mở lần làm việc mới. Người đã có chấm công hoặc lương không xóa được.
- BR-CC-09. Cần mật mã và lý do: xóa; sửa tên, lương, ngày vào làm, ngày công, giá tăng ca đã có; hủy lần trả; sửa chấm công đã ghi của ngày cũ. Thêm người, chấm mới, trả, ứng thì không.
- BR-CC-10. Khoản trả lương có `eid` không sửa, xóa, khôi phục thẳng (409); hủy ở màn lương, để lại dòng ở Phiếu đã hủy, xóa.
- BR-CC-11. `settings/expmulti.emps` cũ chuyển một lần thành `emps` (đánh dấu `mv`). Tháng có khoản lương cũ (không `eid`) coi là đã xong.
- BR-CC-12 (CR-087). Ngày công mặc định 30. Lúc khởi động, shop đang để nguyên 26 được đổi sang 30 từ sau tháng gần nhất đã trả lương; shop đã đặt số khác giữ nguyên.
- BR-CC-13 (CR-087). Báo cáo một tháng chỉ coi là chốt khi mọi người trong bảng lương của tháng đó đã được trả. Chưa đủ thì Báo cáo, Tổng quan, Kết sổ, báo cáo chi nhánh, báo cáo Bán vải hiện dòng đỏ "Lương tháng … chưa thanh toán gọn!" (`lgChua`), tính các tháng có ngày mồng 1 nằm trong kỳ đang xem. Chỉ hiện cho người có `i_view` hoặc `i_edit`; không đổi số nào của báo cáo.

US-CC-01. Given lương 7.800.000, ngày công 26, tăng ca 50.000, When nghỉ cả ngày và tăng ca một lần, Then lương 7.550.000.

US-CC-03 (CR-087). Given đã trả lương tháng 11 thiếu 300.000, When trả lương tháng 12 là 7.800.000, Then phải trả 8.100.000, chi phí tháng 11 không đổi.

US-CC-02. Given tháng trước chưa trả 7.800.000, When trả hôm nay, Then chi phí tháng trước tăng 7.800.000, tồn quỹ cuối tháng trước không đổi, tồn quỹ hôm nay giảm 7.800.000.

US-CC-03. Given đã trả 7.500.000, When bỏ một ngày nghỉ, Then thẻ báo thiếu 300.000.

Không có BHXH, thuế TNCN (G5).

## 4.4 Đầu kỳ

**Tồn quỹ đầu kỳ (`settings/fundopen`)** — xem: i_view + r_profit; nhập, sửa, xóa: thêm điều kiện là Admin hoặc Chủ shop (server chặn người khác):
`{rows:[{id:'fo…', at (00:00), cash, bank, note ≤ 120, by, byName, ed}], at, by, byName}`. Form: Ngày (mặc định ngày có dữ liệu đầu tiên), 💵 Tiền mặt, 🏦 Tài khoản, Lý do. Chỉ cộng vào Tồn quỹ và Vốn ban đầu.

**Tồn đầu kỳ (`settings/openstock`)** `{rows:[…]}`:

| k | Loại | Trường dòng | Hệ quả | Quyền |
| --- | --- | --- | --- | --- |
| p | Hàng kho chính | code, lines[{code, color, size, qty, unit=cost, cost}], mv, at, val | Tạo `moves {type:'in', reason:'init', note:'Tồn đầu kỳ'}`, cộng tồn | f_edit + s_in |
| b | Hàng chi nhánh | br, lines, bm | Tạo `bmoves type 'xin'` | f_edit + s_in; nhân viên chi nhánh chỉ cần f_edit (BR-DK-11) |
| m | NVL | mat, qty, price, adj? | Cộng tồn NVL | f_edit |
| f | Vải | mat, cols[{color, m, n cây, fr}], price, adj? | Dựng phiếu mua ảo `ot_` để có tồn theo cây | f_edit |
| sx | Hàng đang ở xưởng (CR-006 B) | unit, code, lines[{code, color, qty, cost}], mp | Tạo `mprod` op `ot`: xưởng giữ đủ số, giá trị đi theo hàng vào giá vốn | f_edit + m_edit |

- BR-DK-00. Lưu và xóa đi qua `POST /api/openstock` (`local/openstock.mjs`): mọi bản ghi cùng một lần hoặc không gì cả; bấm lại sau khi mất mạng không cộng hai lần. Mã hàng, NVL, vải, nơi gia công tạo ngay trong màn chỉ được lưu cùng lúc với số lượng.
- BR-DK-01. Mọi dòng có `val` = giá trị chốt lúc lưu (giá vốn theo màu hoặc giá NVL) và by, byName, ed.
- BR-DK-02. NVL/vải nhập số âm = "Điều chỉnh giảm", định giá theo giá đầu kỳ cũ nhất; không trừ quá số đang có; không trừ được vải đầu kỳ đã cắt.
- BR-DK-03. Xóa một dòng → hoàn lại tồn. Xóa mã/NVL/vải → dòng của mã đó không tính vào Vốn ban đầu. Xóa toàn bộ dữ liệu → xóa cả tồn đầu kỳ và tồn quỹ đầu kỳ.
- BR-DK-04. Không phải doanh thu/chi phí.
- BR-DK-05. Giá trị một cái đang ở xưởng = vải, NVL và công các công đoạn trước (`penPer`, đúng cách Vốn thực tế đang tính hàng đang sản xuất), nên Vốn ban đầu và Vốn thực tế cùng tăng. Chỉ tính khi định mức có đủ giá mọi NVL, hoặc mã đã có vải cắt thật; chưa đủ thì 0 đ.
- BR-DK-06. Chưa có giá vẫn lưu được, giá trị 0 đ và đánh dấu `np`. Khi có giá lần đầu, app tự tính lại **một lần** (dòng đầu kỳ và phiếu gốc, nên giá vốn hàng đã bán cũng đúng), sau đó đổi giá không đổi nữa. Dòng 0 đ lưu trước CR-006 có nút "Cập nhật theo giá hiện nay". Lần mua đầu tiên của thứ đang chờ giá lấy thẳng giá mua, không bình quân với số 0 đ. Dòng nhớ phiếu mua đó (`ap`): sửa hoặc hủy đúng phiếu này thì giá trị đầu kỳ và giá vốn tính lại theo giá đúng; hủy mà không còn lần mua nào thì về 0 đ, chờ giá. Phiếu mua khác không ảnh hưởng.
- BR-DK-08. Phần bớt nhập lúc chưa có giá cũng được tính khi có giá. Đổi quy đổi đơn vị NVL thì số lượng dòng đầu kỳ đổi theo, giá trị giữ nguyên.
- BR-DK-09. Quyền lưu, xóa, áp giá kiểm ở server theo từng loại dòng như bảng trên. Người thuộc một chi nhánh chỉ đụng được dòng của chi nhánh đó.
- BR-DK-07. Hàng đầu kỳ ở xưởng đã chuyển đi thì không xóa được dòng: "Hàng đã chuyển đi N cái, không xóa được".
- BR-DK-10. **Nhập từ Excel** (CR-051) cho hàng ở cửa hàng chính và chi nhánh: mỗi dòng mã, màu, size, số lượng; nhận cột theo tiêu đề. Xem trước rồi mới lưu. Dòng sai báo đỏ kèm lý do và không nhập; dòng trùng cộng dồn; size trống là SL tổng; dòng trống số lượng bỏ qua. Lưu đi qua đúng đường của BR-DK-00.
- BR-DK-11. **Khu riêng của chi nhánh** (CR-051): nút Nhập tồn đầu kỳ ở màn chi nhánh, chỉ hiện và chỉ ghi được chi nhánh đó. Nhân viên chi nhánh cần quyền `f_edit` (ở chi nhánh tên là "Nhập tồn đầu kỳ của chi nhánh", mặc định tắt), không cần `s_in`, không tạo được mã mới. Server chỉ gửi dòng của chi nhánh đó, bỏ giá trị và giá vốn khi người đó không có `r_profit`.
- BR-DK-12. Số cái ở tab Đang sản xuất chỉ nhận số nguyên từ 0 ("1.000" là một nghìn). Gõ số âm, số lẻ, chữ: ô viền đỏ, không tính, không cho lưu.
- Lệnh AI `open_stock` chỉ điền sẵn, người dùng tự bấm lưu.
