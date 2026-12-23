# CR-014: Tách riêng tệp khách, NCC, đơn vị vận chuyển của từng nơi; công nợ vận chuyển; không cho trùng tên

- Ngày yêu cầu: 20/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/02` mục 2.1, `04` mục 4.1, `03` mục 3.5 sau khi duyệt)
- Trạng thái dev: **Phần C đã merge vào dev — commit 5c47cb9, ngày 21/12/2026** (chờ test); **Phần B đã merge vào dev — commit 9f77cb4, ngày 22/12/2026**; **Phần A đã merge vào dev — commit c7325ee, ngày 23/12/2026**. Khách đã chốt ngày 20/12/2026, xem mục "Đã chốt với khách". Kế hoạch phần C: `docs/superpowers/plans/2026-12-21-dau-ky-chan-trung.md`
- Liên quan: CR-006 (chặn mã hàng trùng), CR-008 (giá theo tệp khách), CR-009 (chi nhánh có tệp khách riêng, server chỉ gửi dữ liệu của chi nhánh đó, nhập hàng NCC), CR-012 (phiếu trở hàng)

## Yêu cầu (nguyên văn)

> 4 tất cả các tệp khách của hàng va chi nhánh sẽ là riêng biệt mọi thứ khi bán đơn không lưu thông tin của nhau khi click vào ô chọn khách hàng cũng như bên vận chuyện hoặc có thể nhà cung cấp, trừ trường hợp chung 1 khách , khi có khách/ ncc / đơn vị vận chuyển chung tên ở mọi giao diện nào cũng không được phép xác nhận đặt tên khách /hoặc ncc/ đơn vị vận chuyển bắt buộc phải ghi thêm kí tự riêng để phân biệt,

Khách trả lời thêm, 20/12/2026 (câu 14.1, phí vận chuyển trả ngay hay ghi nợ):

> mặc định là chưa thah toán nêu thánh toán sẽ tự điền, theo dõi thêm công nợ riêng cho từng đơn vị , nhưng trong giao diện của hàng chính đều có thể xem được mọi thông tin của chi nhánh
>
> Quy luật chung, phân luồng mọi thứ riêng nhưng gian hàng chính luôn kiểm soát thống kê mọi thứ của các chi nhánh

## Hiện tại

| Việc | Đang thế nào |
| --- | --- |
| Tệp khách | Đã tách một phần: khách tạo ở chi nhánh chỉ hiện ở chi nhánh đó, khách tạo ở cửa hàng chính chỉ hiện ở cửa hàng chính |
| Khách lẫn sang nơi khác | Khách từng có phiếu hoặc thanh toán ở nơi nào thì tự hiện thêm ở nơi đó. Không có chỗ đánh dấu "khách chung" |
| Công nợ | Cửa hàng chính và từng chi nhánh đã tính riêng, kể cả với cùng một khách |
| Nhà cung cấp | Một danh sách chung, chưa chia theo nơi |
| Đơn vị vận chuyển | **Chưa có.** Phiếu trở hàng chỉ có ô Phí vận chuyển và người giao là nhân viên |
| Phí vận chuyển | Chuyển hàng sang chi nhánh là ghi ngay một khoản chi phí **đã thanh toán**, trừ Tồn quỹ liền. Không ghi nợ ai |
| Trùng tên khách, NCC hàng | **Không kiểm**, tạo hai người cùng tên được |
| Trùng tên NCC vải, NPL | Không báo, app âm thầm dùng NCC cũ, số điện thoại và địa chỉ vừa gõ bị bỏ |
| Trùng tên đơn vị gia công | Đã chặn, trong cùng công đoạn |
| Nhập nợ đầu kỳ hàng loạt | Tìm người theo tên và lấy người **đầu tiên** khớp. Có hai người trùng tên thì nợ có thể ghi nhầm người |

## Quy tắc chung (khách chốt 20/12/2026)

> Quy luật chung, phân luồng mọi thứ riêng nhưng gian hàng chính luôn kiểm soát thống kê mọi thứ của các chi nhánh

1. **Tách riêng:** khách, NCC, đơn vị vận chuyển, phiếu, công nợ, chi phí, lương, báo cáo đều ghi rõ thuộc nơi nào. Chi nhánh chỉ thấy phần của mình.
2. **Cửa hàng chính thấy hết:** mỗi màn danh sách và thống kê ở cửa hàng chính có bộ lọc "Tất cả / Cửa hàng chính / từng chi nhánh". Số "Tất cả" luôn bằng tổng các nơi cộng lại.
3. **Ai được xem:** Admin, Chủ shop xem và thao tác được mọi thứ. Nhân viên cửa hàng chính theo quyền được cấp; báo cáo, chi phí, lương của chi nhánh vẫn chỉ Admin, Chủ shop.
4. Tính năng mới nào có dữ liệu của chi nhánh cũng phải theo ba điều trên.

## Phần A. Tách tệp theo nơi

1. Mỗi khách, NCC, đơn vị vận chuyển thuộc một nơi: cửa hàng chính hoặc một chi nhánh. Tạo ở đâu thì thuộc nơi đó.
2. Mọi ô chọn, ô tìm, gợi ý, danh bạ và lệnh AI ở một nơi chỉ hiện người của nơi đó và người dùng chung.
3. **Dùng chung:** Admin, Chủ shop mở thẻ người đó, chọn "Dùng chung" và tích những nơi được dùng. Vẫn là một người, một tên. Công nợ, giá đã nhớ (CR-008) và lịch sử mua tính riêng từng nơi như hiện nay.
4. Bán cho một khách không tự làm khách đó thành dùng chung nữa.
5. **Cửa hàng chính xem được mọi chi nhánh:** khách, NCC, đơn vị vận chuyển, phiếu và công nợ, có nhãn ghi nơi và bộ lọc theo nơi. Nhân viên cửa hàng chính xem theo quyền đang có (xem công nợ, xem tiền). Riêng báo cáo, chi phí, lương của chi nhánh vẫn chỉ Admin, Chủ shop xem, như đã chốt ở CR-009. Ô chọn khách lúc bán hàng vẫn chỉ hiện khách của cửa hàng chính và khách dùng chung. Nhân viên chi nhánh chỉ thấy nơi mình. Phần server không gửi dữ liệu nơi khác làm trong CR-009.
6. Nhà cung cấp cũng chia theo nơi. Nợ NCC của chi nhánh vẫn là nợ của shop và trả từ Tồn quỹ chung, theo CR-009 phần F đã chốt.

## Phần B. Đơn vị vận chuyển

1. Thêm danh bạ đơn vị vận chuyển: tên, số điện thoại, địa chỉ, ghi chú.
2. Phiếu trở hàng có ô chọn đơn vị vận chuyển, có nút "+ Thêm mới". Không bắt buộc chọn. Tên in trên phiếu.
3. Đơn vị vận chuyển khác với người giao (nhân viên có tài khoản, CR-003): một phiếu có thể có cả hai.
4. Ô Phí vận chuyển có ở phiếu chuyển sang chi nhánh (như hiện nay) và thêm ở phiếu trở cho khách. Đây là phí **shop trả**, không cộng vào tiền khách nợ. Khách tự trả cước thì để trống.

### Công nợ vận chuyển

1. Phí vận chuyển mặc định là **Chưa thanh toán**. Ô "Đã trả" để trống, người ghi phiếu tự điền số tiền nếu đã trả; có nút "Trả đủ" để điền nhanh. Chọn Tiền mặt hoặc Chuyển khoản.
2. Còn nợ thì bắt buộc chọn đơn vị vận chuyển, để biết nợ ai. Trả đủ ngay thì không bắt buộc.
3. Mỗi đơn vị có công nợ riêng: tổng phí, đã trả, còn nợ, danh sách từng chuyến. Đơn vị dùng chung nhiều nơi thì xem được tổng và tách theo từng nơi.
4. Trả nợ: mở đơn vị, bấm "Thanh toán", nhập số tiền. Tiền trừ vào chuyến cũ nhất trước, trả một phần được. Không cho trả quá số đang nợ.
5. Cách tính dùng đúng quy tắc khoản chi "Chưa thanh toán" app đang có: phí tính vào **chi phí ngay khi ghi**, **Tồn quỹ chỉ trừ khi trả tiền**. Không đổi công thức.
6. Ai trả được tiền: người có quyền ghi chi phí (`i_edit`). Nhân viên chi nhánh ghi phí và thấy nợ của nơi mình, không trả nợ thay. Trả từ Tồn quỹ chung.
7. Phí ghi lúc phiếu hoàn tất (CR-004, CR-012), tính cho nơi nhận hàng (CR-009). Hủy phiếu thì xóa phí và phần nợ. Nếu phí đã trả, báo rõ số tiền sẽ cộng lại vào Tồn quỹ trước khi xác nhận.
8. Sửa, hủy một lần thanh toán phải có mật mã và lý do (CR-005).
9. Phí đã ghi trước khi cập nhật giữ nguyên là đã thanh toán.
10. Cước mua vải không thuộc phần này: cước đó đang nằm trong giá vải, giữ nguyên.

## Phần C. Không cho trùng tên

1. Tên không được trùng với người cùng loại ở **bất cứ nơi nào** trong shop. Bốn loại: khách hàng; nhà cung cấp (hàng, vải, NPL); đơn vị vận chuyển; đơn vị gia công (trong cùng công đoạn, như hiện nay).
2. Khác loại thì được trùng. Ví dụ một người vừa là khách vừa là NCC.
3. So tên không phân biệt chữ hoa, dấu tiếng Việt, khoảng trắng thừa: "Chị Hoa", "chị hoà", "CHI  HOA" là trùng. App đang tìm người theo tên không phân biệt chữ hoa và dấu, nên để lọt thì có thể ghi nhầm nợ.
4. Trùng thì báo ngay khi gõ và **khóa nút xác nhận**. Có gợi ý tên thêm số điện thoại hoặc khu vực, ví dụ "Chị Hoa 0912", "Chị Hoa Quận 1", bấm là điền.
5. Người trùng thuộc nơi mình thì có nút "Dùng người này". Thuộc nơi khác thì chỉ báo "Tên này đã có, thêm ký tự để phân biệt", không lộ số điện thoại hay công nợ.
6. Áp dụng ở mọi chỗ tạo hoặc đổi tên: form bán, nhập hàng, chi nhánh, danh bạ, mua vải và NPL, phiếu trở hàng, nhập nợ đầu kỳ hàng loạt, lệnh AI, khôi phục từ Nhật ký.
7. Server kiểm lại, để hai máy cùng tạo một tên thì chỉ máy đầu lưu được.
8. NCC vải, NPL: bỏ cách âm thầm dùng NCC cũ, thay bằng báo trùng.

## Dữ liệu đang có

1. Không tự đổi tên, không tự gộp, không xóa ai.
2. Khách đã giao dịch ở nhiều nơi: đánh dấu dùng chung đúng những nơi đó, để phiếu và công nợ cũ không bị mất khỏi màn hình.
3. NCC đang có: thuộc cửa hàng chính.
4. Danh bạ có nhóm "Tên đang trùng" cho Admin, Chủ shop sửa dần. Sửa số điện thoại của người đang trùng tên vẫn lưu được, nhưng đổi tên thì phải khác mọi người.
5. Nhập nợ đầu kỳ hàng loạt gặp tên có hai người cũ thì bắt chọn đúng người, không tự lấy người đầu tiên.

## Điều kiện nghiệm thu

1. Tạo khách "Lan Q1" ở chi nhánh B: ô chọn khách của cửa hàng chính và chi nhánh C không có, tìm cũng không ra.
2. Đánh dấu dùng chung cho cửa hàng chính và B: hai nơi thấy, C không thấy. Bán nợ 500.000 ở B: nợ tại cửa hàng chính không đổi.
3. Cửa hàng chính đã có "Chị Hoa". Tạo "chị hoà" ở chi nhánh B: không lưu được. Đổi thành "Chị Hoa Q1": lưu được.
4. Điều 3 đúng ở mọi chỗ trong quy tắc C6, và khi gửi thẳng lên server.
5. Hai máy cùng tạo một tên: chỉ một người được tạo.
6. NCC và đơn vị vận chuyển: như điều 1 và 3.
7. Trước và sau khi cập nhật: số khách, NCC, công nợ từng người, tồn quỹ giống hệt nhau.
8. Chuyển hàng sang chi nhánh B, phí 200.000, đơn vị "Xe Tùng", không điền đã trả: chi phí +200.000, Tồn quỹ không đổi, nợ Xe Tùng 200.000. Trả 150.000: Tồn quỹ −150.000, còn nợ 50.000, chi phí không đổi.
9. Phí 200.000, bấm "Trả đủ" lúc ghi phiếu: chi phí +200.000, Tồn quỹ −200.000, không có nợ.
10. Còn nợ mà chưa chọn đơn vị vận chuyển: không lưu được, có báo.
11. Hủy phiếu ở điều 8 khi đã trả 150.000: hết nợ 50.000, Tồn quỹ +150.000, chi phí −200.000.
12. Hai đơn vị vận chuyển: trả nợ người này, nợ người kia không đổi.
13. Cửa hàng chính lọc chi nhánh B: thấy khách, NCC, đơn vị vận chuyển và công nợ của B. Nhân viên B không thấy của cửa hàng chính và C.
14. Nợ vận chuyển ở cửa hàng chính 100.000, B 200.000, C 50.000: lọc "Tất cả" ra 350.000, lọc từng nơi ra đúng số của nơi đó. Khách nợ và nợ NCC cũng vậy.
15. Đúng trên cả điện thoại và máy tính.

## Đã chốt với khách, 20/12/2026

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 14.1 | Mặc định chưa thanh toán, có thanh toán thì tự điền; theo dõi công nợ riêng từng đơn vị | Phần B, mục Công nợ vận chuyển |
| Thêm | Giao diện cửa hàng chính xem được mọi thông tin của chi nhánh | Phần A, điều 5 |

## Chủ dự án đã đồng ý, 20/12/2026

**Thêm dòng "Đơn vị vận chuyển" vào phần "Shop còn nợ" của báo cáo Vốn thực tế.** Hiện phần này chỉ gồm NCC hàng, NCC vải và NVL, xưởng gia công. Nếu không thêm, phí vận chuyển còn nợ đã tính vào chi phí nhưng không nằm trong số shop đang nợ, nên "Sau khi trả hết nợ" và "So với vốn ban đầu" cao hơn thực tế đúng bằng số nợ vận chuyển. Ví dụ nợ Xe Tùng 200.000 thì hai số này cao hơn 200.000. Đây là thay đổi công thức báo cáo chủ dự án đã đồng ý ngày 20/12/2026. Các số khác (Tồn quỹ, Vốn thực tế, lãi lỗ) giữ nguyên.

## Tự chốt, không hỏi khách

- NCC chia theo nơi: khách viết "hoặc có thể", chọn chia cho đồng nhất với khách hàng.
- Chặn trùng trên toàn shop chứ không chỉ trong một nơi: theo chữ "ở mọi giao diện nào cũng không được phép".
- Phí còn nợ bắt buộc có tên đơn vị vận chuyển; tiền trả trừ vào chuyến cũ nhất trước.
- "Xem được mọi thông tin của chi nhánh" không mở báo cáo, chi phí, lương của chi nhánh cho nhân viên cửa hàng chính: giữ điều khách đã chốt ở CR-009.
- Công nợ khách dùng chung tính riêng từng nơi: giữ như hiện nay.

## Chủ dự án chốt, 22/12/2026

- Phí chuyển hàng sang chi nhánh vẫn tính vào chi phí của cửa hàng chính trong đợt này; đến CR-009 (báo cáo, chi phí riêng từng chi nhánh) mới tính cho nơi nhận. Lãi từng chi nhánh giữ như hiện nay, tổng lãi cả shop không đổi.
- NCC chưa chia theo nơi trong đợt này (chi nhánh chưa nhập hàng NCC được); chia khi làm CR-009. Khách hàng và đơn vị vận chuyển chia theo nơi ngay.

## Đã làm phần B, 22/12/2026

- Danh bạ đơn vị vận chuyển: nút "🚚 Đơn vị vận chuyển" ở màn Khách / nhà cung cấp. Có tên, số điện thoại, địa chỉ, ghi chú; tên không trùng (luật phần C); xóa được khi chưa có chuyến, lần trả nào. Ở chi nhánh chỉ thấy đơn vị của nơi mình; cửa hàng chính thấy hết, có nhãn nơi.
- Phiếu chuyển hàng sang chi nhánh và phiếu trở hàng cho khách: ô chọn đơn vị vận chuyển (có "+ Thêm mới"), ô Đã trả, nút Trả đủ, dòng báo còn nợ bao nhiêu. Còn nợ mà chưa chọn đơn vị thì không lưu được, cả khi gửi thẳng lên server. Tên đơn vị và còn nợ in trên phiếu.
- Phí ghi lúc phiếu hoàn tất: phiếu chuyển hàng lúc kho tổng xác nhận; phiếu trở cho khách lúc phiếu sắp hàng thành phiếu bán. Chi phí tính đủ ngay; Tồn quỹ chỉ trừ phần đã trả.
- Màn chi tiết đơn vị: tổng phí, đã trả, còn nợ, từng chuyến, các lần trả. "Thanh toán": trừ chuyến cũ nhất trước, trả một phần được, không trả quá số nợ. Cần quyền ghi chi phí; nhân viên chi nhánh chỉ xem. Hủy một lần trả cần mật mã và lý do.
- Hủy phiếu có phí: xóa phần phí chưa trả và phần trả ngay lúc ghi phiếu (phần này cộng lại vào Tồn quỹ). Phần đã trả cho đơn vị ở màn Công nợ vận chuyển vẫn giữ là chi phí, để Tồn quỹ những ngày đã qua (có thể đã kết sổ) không tự đổi; muốn bỏ thì hủy lần trả đó trước. Hộp xác nhận báo trước từng phần.
- Vốn thực tế: dòng "Đơn vị vận chuyển" ở mục Shop còn nợ (chủ dự án đồng ý 20/12/2026); phí này không còn nằm ở dòng "Chi phí chưa trả" của phần đối chiếu.
- Code: luật `local/vanchuyen.mjs`, API `POST /api/vanchuyen`, màn hình `local/kamy-vanchuyen.js`, nhóm `van_chuyen` trong HTML_FIXES, sửa `local/transfer.mjs`, `local/kamy-chuyen.js`, `rightcheck.mjs` (nhóm `carriers`), `dupcheck.mjs`, `usecheck.mjs`. Sao lưu toàn bộ có `carriers`, `carpay`.

### Tự chốt khi làm phần B (không ảnh hưởng tổng tiền)

- Phiếu trở hàng chưa chọn người nhận (chia cho nhiều khách) không có ô phí: không biết phí thuộc khách nào.
- Phiếu đang mở từ trước khi cập nhật (chưa có ô Đã trả) giữ như cũ: phí coi như đã trả lúc hoàn tất.
- Sửa một lần trả = hủy lần đó rồi trả lại.
- Khôi phục một phiếu bán đã hủy (Phiếu đã hủy, xóa, sửa) không tự ghi lại phí vận chuyển của nó: khi hủy phiếu bán, app mở lại phiếu sắp hàng, phí đi theo lần bán sau từ phiếu sắp hàng đó; tự ghi lại lúc khôi phục thì bán lại sẽ tính phí hai lần. Ghi lại bằng tay ở mục chi phí nếu cần.
- Trang mở từ trước khi cập nhật phải tải lại mới ghi được (tăng phiên bản trang lên 9), để không bán, hủy phiếu có phí bằng code cũ.

## Đã làm phần A, 23/12/2026

- Mỗi khách, đơn vị vận chuyển thuộc nơi tạo. Ô chọn, ô tìm ở mỗi nơi chỉ hiện người của nơi đó và người dùng chung nơi đó. Bán hàng không còn tự làm khách thành dùng chung (trước đây khách có phiếu ở nơi nào thì tự hiện ở nơi đó).
- Nút "Dùng chung" ở thẻ khách, thẻ khách chi nhánh, thẻ đơn vị vận chuyển: chỉ Admin, Chủ shop; tích những nơi được dùng, cần mật mã và lý do. Thẻ ghi "📍 Dùng ở: …".
- Dữ liệu cũ: lúc server khởi động, khách đã có phiếu hoặc thanh toán ở nơi khác được đánh dấu dùng chung đúng những nơi đó. Màn hình mọi nơi giữ như trước, không đổi tên, không gộp, không xóa ai, không đổi số tiền.
- Server chặn lập phiếu bán, phiếu chi nhánh, phiếu trở hàng, sắp hàng, phiếu chuyển hàng chọn khách hoặc đơn vị vận chuyển không dùng ở nơi đó.
- Danh bạ cửa hàng chính: thêm ô "khách cả shop đang nợ" (khách xưởng + khách chi nhánh). Danh bạ đơn vị vận chuyển có bộ lọc Tất cả / Cửa hàng chính / từng chi nhánh, có nhãn nơi, tổng nợ theo bộ lọc.
- Code: luật `local/share.mjs` (server ghép vào đầu `/kamy-chung.js`), màn hình `local/kamy-chung.js`, nhóm `dung_chung` trong HTML_FIXES (thay `paInG` của app), sửa `local/kamy-vanchuyen.js`, `local/transfer.mjs`, `local/server.mjs`.

### Tự chốt khi làm phần A (không ảnh hưởng tổng tiền)

- Không cho bỏ dùng chung ở nơi khách còn công nợ (khách nợ hoặc shop nợ khách), để còn chỗ thu, trả nợ.
- Đơn vị vận chuyển lọc theo nơi tạo. Nợ vận chuyển hiện vẫn là nợ của cửa hàng chính (chủ dự án chốt 22/12/2026), nên chưa tách nợ một đơn vị theo từng nơi; làm ở CR-009.
- Danh sách "Khách chi nhánh" ở cửa hàng chính vẫn hiện khách đã có giao dịch ở chi nhánh, để xem và thu nợ cũ; chỉ ô chọn lúc lập phiếu mới theo dùng chung.
- Nhân viên chi nhánh vẫn nhận dữ liệu cả shop từ server (chỉ màn hình lọc); server không gửi dữ liệu nơi khác làm ở CR-009, như CR đã ghi.

### Sửa sau khi soát độc lập, 23/12/2026

- App tự gán nơi tạo cho khách chưa có nơi khi chọn ở phiếu chi nhánh: nay khách đang dùng chung giữ nguyên nơi tạo (trước khi sửa, khách cửa hàng chính dùng chung cho Q1 bị chuyển hẳn sang Q1, mất khỏi Khách xưởng).
- Đổi nơi tạo của khách, đơn vị vận chuyển đã có: chỉ Admin, Chủ shop (server 403).
- Sửa thông tin đơn vị vận chuyển không ghi đè nơi, dùng chung mà máy khác vừa đổi.
- Đánh dấu dữ liệu cũ: đi qua phiếu một lần, ghi một lần; tính cả phiếu sắp hàng, phiếu trở hàng đang có ở cửa hàng chính.

## Ngoài phạm vi

Gộp hai người trùng thành một; tự đổi tên dữ liệu cũ; chặn trùng số điện thoại; kết nối phần mềm của đơn vị vận chuyển.

## Thứ tự làm

Phần C làm cùng CR-006 (cùng kiểu chặn trùng). Phần A, B làm trước CR-008, vì giá theo tệp khách cần biết khách thuộc nơi nào.
