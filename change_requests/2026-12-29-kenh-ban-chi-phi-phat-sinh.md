# CR-083: Mục 65: kênh bán, phí vận chuyển, hoa hồng sale, chiết khấu trên phiếu bán; tồn âm màu đỏ

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, khách trả lời 3 câu ngày 29/12/2026 (cuối file)
- Trạng thái dev: Phần tồn âm đã merge vào dev — commit db614b3, ngày 29/12/2026; phần kênh bán, chi phí phát sinh: Đã merge vào dev — commit 0d1d27c, ngày 29/12/2026

## Yêu cầu (nguyên văn)

> Khi hàng bán âm số lượng tồn, phải hiện số lượng âm lên, và mầu đỏ ở ô tồn số lượng mầu, mã hàng đó
> . Khi bán đơn hàng sẽ hiện lên thêm bảng sau,
> -📣 Kênh bán
> +Tại cửa hàng
> +Online
> +Facebook
> +Zalo
> +TikTok
> +Shopee
> +Giao tận nơi
> + Kênh khác ( có thể tự tạo)
>
> -🚚 Phí vận chuyển  tích vào sẽ chọn đơn vị vận chuyển( có thể tạo mới đơn vị vận chuyển) bảng giá tiền để điền
>
> -🧑‍💼 Nhân viên sale (hoa hồng)
> Tích vào sẽ chọn nhân viên sale ( có thể tạo mới nhân viên sale) bảng giá tiền để điền
> 🏷 Chiết khấu, giảm giá có ô để điền giá cho đơn hàng đó,
> - sẽ phát sinh thêm công nợ đối với đơn vị vận chuyển, nhân viên sale, mọi thứ liên quan đều được cập nhập báo cáo đầy đủ đối với hạng mục này xem chi tiết bảng nợ excel như các ncc và khách hàng như bình thương, mọi tính năng cần thiết đều thể hiện lên trang chủ khi có phát sinh sô lượng, làm ở cả chi nhanh luôn, hiện tại chuyển hàng đi chi nhánh không cần nhân viên sale
> - lưu ý mục (kênh bán-các bên vận chuyển và sale sẽ nằm gọn trong 1 giao diện nhỏ) bên cạnh ô bán tại của hàng ghi tên thư mục là kênh bán/ chi phí phát sinh

## Đã đổi

**Tồn âm màu đỏ.** Ô màu × size âm đã đỏ sẵn từ trước. Nay số tổng của mã cũng đỏ khi âm: thẻ mã ở Kho, chi tiết mã, danh sách mã ở chi nhánh. Nhóm `ton_am` trong `HTML_FIXES`, ca kiểm AM-01.

**Khung Kênh bán / chi phí phát sinh.** Nút nằm cạnh ô bán tại cửa hàng ở màn Bán hàng, ở bước kiểm tra trước khi lưu và ở phiếu bán của chi nhánh. Một khung nhỏ có bốn mục; đóng lại hiện dòng tóm tắt.

| Mục | Cách làm |
| --- | --- |
| Kênh bán | 7 kênh có sẵn và "+ Kênh khác" gõ tên tự tạo; kênh đã dùng một lần thì lần sau có sẵn. "Xuất khác (hỏng, tặng)" vẫn riêng và không có khung |
| Phí vận chuyển | Tích, chọn hoặc thêm mới đơn vị, điền tiền phí và số đã trả. Shop chịu: vào chi phí, chưa trả thì là nợ của đơn vị |
| Nhân viên sale | Tích, chọn hoặc thêm mới người, điền hoa hồng và số đã trả. Danh bạ, bảng nợ, trả tiền, sửa trên bảng, Excel giống đơn vị vận chuyển |
| Giảm giá | Điền số tiền hoặc %, trừ vào tiền khách phải trả, doanh thu và lãi. Phiếu in giữ giá gốc từng dòng, thêm dòng Giảm giá. Cần quyền sửa giá bán |

- Đơn làm từ phiếu sắp hàng: phí vận chuyển vẫn ghi ở ô Chi phí phát sinh có từ CR-042, khung mới không hỏi lại.
- Phí, hoa hồng của đơn ở chi nhánh tính vào chi phí của chi nhánh đó. Phiếu chuyển hàng sang chi nhánh không có sale.
- Phí, hoa hồng chỉ hiện cho shop ở chi tiết đơn, không in lên phiếu của khách.
- Khách trả hàng: "Hoàn theo" Giá gốc (mặc định) hoặc Giá sau giảm; "Hoa hồng sale" Giữ nguyên (mặc định) hoặc Trừ lại. Trừ lại thì app gợi ý số tiền theo phần hàng trả, sửa được.
- Hủy đơn: phần phí, hoa hồng ghi lúc bán bị bỏ theo; khoản đã trả riêng ở bảng công nợ thì giữ lại.
- Báo cáo có bảng theo kênh và theo nhân viên sale (kho chính và từng chi nhánh). Vốn thực tế có dòng Nhân viên sale. Trang chủ có Nợ vận chuyển, Nợ nhân viên sale, chỉ hiện khi còn nợ.
- Đơn có giảm giá thì không sửa thẳng trên bảng công nợ khách; bấm vào dòng để mở phiếu mà sửa.

Tệp: `local/kenhban.mjs`, `local/phidon.mjs`, `local/kamy-kenhban.js`, nhóm `kenh_ban`. Ca kiểm KB-01 đến KB-06, `test/kenhban.test.mjs`, `test/kenhban-api.test.mjs`.

## Khách trả lời (29/12/2026)

> 1 shop chịu
> 2 hoàn theo mã giá gốc, thêm nút tuy chọn để lựa chọn cho cơ động,
> 3 cũng sẽ cho tuỳ chọn để lựa chọn cho phù hợp va cơ động,
>
> Kt xem còn mục nào bị bó buộc và không cơ động báo cáo lại

Ba câu đã hỏi: (1) phí vận chuyển ai chịu; (2) đơn đã giảm giá mà khách trả một phần thì hoàn theo giá nào; (3) khách trả hàng thì hoa hồng có trừ lại không.

## Lỗi có từ trước, tìm ra lúc kiểm (29/12/2026, đã merge vào dev — commit 20d3098)

- Mạng chậm, phiếu đang lưu mà quay lại rồi bấm lưu lần nữa thì phiếu bị ghi trùng, ở cả cửa hàng chính và chi nhánh. Nhóm `khoa_luu` trong `local/server.mjs` giữ một lần lưu, báo "Phiếu đang lưu, đợi một chút."; khóa tự hết sau 60 giây. Ca KB-08a, KB-08b, KB-10.
- Nút đính kèm đôi khi hiện dấu + thay vì ghim giấy (`kep` trong `local/kamy-man.js`). Ca KB-09.

## Rà các mục còn bó buộc

Mục 1, 3, 4 đã làm ở [CR-085](2026-12-29-chuyen-thieu-bot-le-hang-tang.md); mục 7 và % hoa hồng đặt sẵn của mục 5 đã làm ở [CR-086](2026-12-29-lap-lai-phieu-hoa-hong-dat-san.md). Mục 6 đã làm ở [CR-088](2026-12-30-huy-phieu-nhap-da-ban.md). Mục 2 và phần còn lại của mục 5: khách trả lời ngày 30/12/2026 là giữ như cũ.

| # | Đang chặn | Đề xuất |
| --- | --- | --- |
| 1 | Chuyển hàng sang chi nhánh: kho tổng thiếu hàng là không cho lập phiếu, trong khi bán hàng thì cho âm (`local/transfer.mjs`) | Cho Chủ shop bấm "Vẫn chuyển", tồn âm màu đỏ |
| 2 | Trả tiền đơn vị vận chuyển, nhân viên sale không được quá số đang nợ (`local/vanchuyen.mjs`), trong khi nhà cung cấp thì trả trước được | Cho trả trước, phần dư bù vào chuyến, đơn sau |
| 3 | Khách lẻ phải trả đủ đúng số tiền (CR-033) | Cho Chủ shop bấm "Bớt phần lẻ", ghi thành giảm giá |
| 4 | Đơn bán có dòng giá 0 (hàng tặng kèm) không lưu được, phải tách phiếu Xuất khác (CR-064) | Thêm ô "Tặng" ở từng dòng của phiếu bán |
| 5 | Một đơn chỉ một đơn vị vận chuyển, một nhân viên sale; hoa hồng điền tay | Cho đặt sẵn % hoa hồng của từng người, app tự điền, vẫn sửa được |
| 6 | Hủy phiếu nhập hàng nhà cung cấp ở chi nhánh khi hàng đã bán bớt thì bị chặn (`local/nhapcn.mjs`) | Cho Chủ shop hủy, tồn âm màu đỏ |
| 7 | Phiếu chuyển hàng đã hủy không khôi phục được, phải lập phiếu mới (CR-004) | Thêm nút "Lập lại phiếu này", điền sẵn hàng |
| 8 | Đơn bằng tệ, đơn có giảm giá không sửa thẳng trên bảng công nợ (CR-082, CR-083) | Giữ: sửa ở phiếu mới thấy đủ số |
| 9 | Nhập hàng phải chọn nhà cung cấp (CR-021); báo cắt phải có định mức vải (CR-056); sửa, hủy phải có mật mã và lý do (CR-005) | Giữ: khách đã yêu cầu; mật mã tắt tạm 2 giờ được |
