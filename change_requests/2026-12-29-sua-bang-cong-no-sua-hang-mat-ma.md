# CR-082: Mục 61, 63: sửa ngay trên bảng, hàng sửa, tắt bật mật mã, sửa màu mất tồn

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, khách trả lời ngày 29/12/2026 (bảng cuối)
- Trạng thái dev: Đã merge vào dev, ngày 29/12/2026: sửa màu mất tồn (`9e69729`), tắt mật mã (`20992c8`). Cùng ngày: chọn đích danh (`7b7884e`), hàng sửa (`ef964a6`), sửa trên bảng nhà gia công (`fa22e4f`), sửa trên bảng khách, NCC, vận chuyển (`611a62b`)

## Yêu cầu (nguyên văn)

**Mục 61**

> Ở mục bảng mã hàng của tất cả khách hàng nhà cung cấp bên vận chuyển những mục liên quan đến công nợ và chi phí đều có thể sửa trực tiếp số lượng mã hàng đơn giá được để điều chỉnh và thay đổi cho hợp lý, tất cả các mã hàng được điều chỉnh những phiếu nào liên quan sẽ tự cập nhập lại cho đúng với số phiếu ngày hôm đó ví dụ công nợ của mỗi bên nhà may đến cuối tháng bắt đầu xuất sổ phát sinh số lượng và giá bị sai mặc dù hàng đã chuyển trong và làm xong khi sửa lại phiếu của mã hàng bị sửa đấy sẽ tự động theo số liệu mới và sửa của ngày hôm đó tiền tổng nợ lại với nhà phân phối hoặc khách hàng đều sẽ được cộng đổi theo chỗ sửa mọi số lượng đều điều chỉnh nếu tăng lên hoặc giảm đi đều sẽ tự động tăng lên và giảm đi ở khó tồn
>
> Khi bấm sửa phải qua 1 lớp mật mã mới sửa được
>
> Ở trong thanh cài đặt của chủ shop thêm 1 nút công năng tắt và bật mật mã để khi cần sửa nhiều có thể tắt đi cho dễ làm việc xong việc thì lại bật lên chức năng mật mã đối với các thao tác sửa phiếu và xóa lại bình thường
>
> Sau khi hoàn thành đơn nhập hàng chính phẩm từ hoàn thiện về bắt buộc sẽ hiện lên bảng bù trừ thiếu hàng thừa để điều chỉnh bù trừ lại lúc này thêm 1 ô sửa hàng ở gần mục Thiếu hỏng để điền vào đó khi các nhà gia công được điền vào ô sữa thì lập tức số lượng hàng sửa đó sẽ quay lại nhà gia công đó lúc này ở giao diện nhà gia công sẽ hiện lên số hàng sửa đó như bình thường và mã đó xác định sẽ chỉ có thể chuyển về cho xưởng hoàn thiện để hoàn thiện lại lúc này giá cả sẽ không phát sinh thêm trường hợp nhà gia công không hoàn trả lại mã đó hoặc bảo hỏng chủ shop có thể vào bảng mã hàng của nhà gia công đó click vào mã hàng sửa đó và mã hàng sữa đó sẽ hiện lên chữ hỏng trừ tiền và chữ hỏng không trừ tiền nếu bấm vào chữ hỏng không trừ tiền thì mọi số lượng giữ nguyên nếu bấm vào chữ hỏng trừ tiền thì ở bảng ưu tiên sẽ điền số tiền bị trừ và công nợ lưu ý các mã hàng chuyển về nhà gia công để sửa lại sẽ hiện màu khác biệt nổi bật hơn so với bình thường để tiện theo dõi
>
> Đổi tên nhân viên: mất lịch sử trả lương và tiền ứng, tháng đã trả lại hiện chưa trả, dễ trả trùng. Sửa: đổi tên luôn trên các khoản cũ.

**Mục 63**

> Khi chuyên công đoạn hàng hoá hoặc chuyển vào hàng chính phẩm, các mã đã được chọn đích danh thì sang màn giao diện bên kia sẽ chỉ hiện các mã đó thôi, kt xem còn lỗi vặt như vậy ở các khâu nào nữa không báo cáo lại
>
> Tôi muốn điền và sửa trực tiếp trên bảng mã hàng , đang hơi mất thời gian bởi việc quay lai phiếu để sửa, khi sửa trên bảng mã hàng hệ thống tự sửa lại phiếu và cộng trừ phù hợp
>
> Khi  sửa tên mầu  của mã hàng hoặc thêm mầu mới của mã hàng đã có số lượng ở các mầu khác, app đang bắt xoá luôn tất cả số lượng của mầu đó và các mã khác, sửa lai việc này nhé, các phiếu có mầu liên quan từ trước đã được chỉnh sửa từ trước giữ nguyên, coi như phát sinh thêm việc này ko ảnh hưởng gì cả,

## Đã đổi

**Sửa mã hàng không còn mất hàng chưa chia size.** Lỗi có từ bản gốc: lưu form sửa mã thì app chỉ chép tồn theo từng size, bỏ mất số ở ô SL tổng. Đổi tên màu, thêm màu, hay chỉ đổi tên hàng đều bị. App hỏi "Các màu/size bạn đã xóa còn N sản phẩm… sẽ bị xóa khỏi kho", đồng ý là mất số, không có phiếu nào ghi lại.

- Nay ô SL tổng giữ nguyên, đổi tên màu thì đi theo tên mới, không hỏi xóa. Nhóm `giu_sl_tong` trong `HTML_FIXES`.
- Trang đang mở từ trước bị server từ chối ghi và tự tải lại (`VER` 17).
- Xóa màu còn hàng vẫn bị chặn như CR-016.
- Phiếu cũ hiện tên màu mới, số lượng và tiền giữ nguyên (BR-SP-03).
- Ca kiểm: KHO-44a, KHO-44b, KHO-45.

**Tắt, bật mật mã.** Cài đặt có thẻ "Tạm tắt mật mã", chỉ Admin và Chủ shop thấy.

- Tắt luôn phải gõ mật mã. Trong 2 giờ, tài khoản đó sửa, hủy, xóa không bị hỏi mật mã và lý do; tài khoản khác không đổi.
- Tự bật lại sau 2 giờ, khi bấm "Bật lại mật mã", khi đổi mật mã, hoặc khi server khởi động lại.
- Lịch sử chỉnh sửa vẫn ghi đủ, lý do là "Đang tắt mật mã".
- Xóa lịch sử vẫn hỏi mật mã. Phần Bán vải có mật mã riêng, không đổi.
- API `POST /api/pin/off`, luật ở `local/guard.mjs`. Ca kiểm: LD-20a, LD-20b, LD-21.

**Chọn đích danh thì phiếu chỉ hiện đúng thứ đã chọn.**

- Tích lô một màu: phiếu chỉ hiện màu đó, nút "Tất cả sang…" không lấy màu khác. Có nút "Hiện cả … khác đang ở đây" để mở rộng.
- Trang chủ › Nhập hàng thành phẩm: hiện danh sách lô đang hoàn thiện để tích trước, rồi mới mở phiếu.
- Mở phiếu từ một mã: chỉ đúng mã đó, 8506 không kéo theo 8506L. Áp dụng cả giao diện cũ.
- Ca kiểm: LO-04, LO-05, LO-06a, LO-06b.

**Hàng sửa.** Bảng đối chiếu sau khi nhập kho có thêm ô **Sửa** cạnh Hỏng, Mất.

- Điền số ở ô Sửa của nhà nào thì số đó quay lại nhà đó ngay, công nợ không đổi. Chỉ gửi về nhà gia công từng giữ mã đó, trước hoàn thiện.
- Màn của nhà gia công hiện hàng sửa màu cam. Bấm vào có ba lựa chọn: đã sửa xong, hỏng trừ tiền, hỏng không trừ tiền. Làm từng phần được.
- Đã sửa xong: điền số theo size, hàng vào thẳng kho chính phẩm. Công hoàn thiện tự tính theo giá trên phiếu nhập kho của lô đó; lô chưa ghi giá thì lấy lần gần nhất của nơi hoàn thiện, không có nữa thì hỏi. Nhà gia công không thêm công.
- Hỏng trừ tiền: số tiền điền sẵn theo giá thành tới lúc đó, sửa được, trừ vào công nợ. Hỏng không trừ tiền: công nợ giữ nguyên, shop chịu lỗ. Cả hai đều bỏ được, có hỏi mật mã.
- Phiếu trả hàng thường không lấy được hàng sửa. Giá vốn hàng sửa đi riêng, không lẫn với hàng mới cùng mã.
- Đã nhập kho hoặc đã báo hỏng thì không xóa, không đổi được phiếu gốc; phải xóa phiếu nhập hàng sửa, bỏ báo hỏng trước.
- Hàng hỏng ở nhà gia công tính là hao hụt, không vào kho chờ thanh lý.
- Ca kiểm: DC-06a, DC-06b, DC-07, DC-08, DC-09; luật ở `local/doichieu.mjs`.

**Sửa ngay trên bảng công nợ nhà gia công** (giao diện mới). Mục "Tổng thể công nợ" có nút "Sửa số lượng, đơn giá", bấm vào hỏi mật mã.

- Mỗi dòng hàng đã trả có ô số lượng và đơn giá; mỗi lần trả tiền công có ô số tiền. Dưới bảng hiện số nợ trước và sau khi sửa. Lưu một lần cho mọi dòng.
- Chỉ phiếu của dòng đó và công nợ đổi theo. Tồn kho, NVL, phiếu ở khâu sau giữ nguyên (khách chốt câu 1). Số "đang cầm" của hai nhà ở hai đầu phiếu lệch theo, muốn khớp thì sửa tiếp phiếu liên quan.
- Phiếu hoàn thiện nhập kho: sửa số lượng không đổi tồn. Phiếu nhớ số đã thực vào kho, xóa phiếu thì trừ đúng số đó, giá vốn không đổi.
- Máy khác vừa sửa cùng phiếu thì báo mở lại bảng, không ghi đè. Nhân viên chỉ sửa được phiếu mình lập.
- Chưa sửa trên bảng: đổi sang mã, màu khác; số nhận; khoản trừ đền; hàng hỏng, thiếu; hàng sửa. Vẫn mở phiếu để làm.
- Ca kiểm: SO-07a, SO-07b, SO-08, SO-09; luật ở `local/suaso.mjs`, API `POST /api/suaso`.

**Sửa ngay trên bảng công nợ khách, nhà cung cấp, bên vận chuyển.** Mục 63 "bảng mã hàng" cũng là các bảng này. Có hỏi mật mã như bảng nhà gia công, dưới bảng hiện số nợ trước và sau khi sửa.

- Khách, nhà cung cấp hàng, khách chi nhánh (giao diện mới): mỗi phiếu có ô số lượng, đơn giá từng dòng và ô Đã trả; mỗi lần trả riêng có ô số tiền. Lưu thì phiếu đổi theo, tồn kho, giá vốn, công nợ tự cộng trừ, giống hệt mở phiếu ra sửa. Số lượng 0 là bỏ dòng đó.
- Khác bảng nhà gia công: ở đây tồn kho có đổi theo số lượng.
- Nhà cung cấp NVL: sửa số lượng, đơn giá, tiền trả. Vải mua bằng đồng: sửa đơn giá; số lượng ghi theo từng cây nên sửa ở phiếu.
- Bên vận chuyển (cả hai giao diện): nút "Sửa phí, tiền đã trả". Phí mới thấp hơn số đã trả ở một lần trả riêng thì phải sửa lần trả trước. Sửa lần trả là hủy lần cũ, ghi lần mới cùng ngày, nên lần cũ còn hiện chữ "đã hủy".
- Bán vượt tồn thì hỏi lại. Máy khác vừa sửa cùng phiếu thì không ghi đè.
- Sửa nhiều phiếu một lần: lưu từng phiếu, phiếu nào không lưu được thì dừng ở đó và báo đã lưu mấy chỗ.
- Có nút "Sửa phiếu" ngay trên dòng thay cho ô nhập: phiếu bằng tệ, phiếu vải bằng tệ, phiếu trả bằng nhiều cách, phiếu có mã hoặc màu đã đổi.
- Chưa sửa trên bảng: đổi sang mã, màu khác, thêm dòng mới, phiếu từ khu sản xuất, phiếu trả hàng NVL, cước nhập vải.
- Ca kiểm: SO-10a, SO-10b, SO-11, SO-12, SO-13, SO-14, VC-20a, VC-20b; màn hình `local/kamy-bangsua.js`, luật phí vận chuyển `carFix` ở `local/vanchuyen.mjs`.

## Kết quả kiểm tra

| Việc | Kết quả |
| --- | --- |
| Đổi tên nhân viên | Đã đúng từ CR-077: khoản lương, tiền ứng cũ theo tên mới. Bán vải cũng vậy (CR-079) |
| Tích lô rồi giao: cắt, may, giặt, hoàn thiện | Phiếu chỉ hiện mã đã tích |
| Tích lô một màu | Đã sửa (trên) |
| Trang chủ › Nhập hàng thành phẩm | Đã sửa (trên) |
| Mở phiếu từ mã hàng, "Giao từng phần" | Đã sửa (trên) |
| Bảng công nợ khách, nhà cung cấp, vải, NVL | Đã sửa (trên) |
| Bảng công nợ nhà gia công | Đã sửa (trên) |
| Phiếu hoàn thiện nhập kho, tiền đã trả nhà gia công | Sửa được trên bảng công nợ (trên) |

## Khách trả lời 29/12/2026 (nguyên văn)

> 1. Không sửa theo nhé, chấp nhận thất thoát ở đó, nếu muốn sửa thì tự vào lại lịch sửa của mã đó liên quan rồi tự sửa,
> 2. Hàng sửa xong sẽ chuyển giao vào thẳng hàng thành phẩm, tiền gia công sẽ tự động tính cho bên hoàn thiện theo giá của lô đó đã được ghi từ trước.
> 3 .đúng
> 4. Ok tự bật lại sau 2 giờ hoặc chủ động bật luôn nếu muốn

| Việc | Cách làm đã chốt |
| --- | --- |
| Sửa số lượng ở bảng công nợ nhà gia công | Chỉ đổi phiếu đó và công nợ của phiếu đó. Phiếu ở khâu sau và tồn kho giữ nguyên, phần chênh coi là thất thoát, muốn khớp thì tự sửa từng phiếu |
| Hàng sửa làm xong | Vào thẳng kho thành phẩm. Công hoàn thiện tự tính theo giá đã ghi của lô đó |
| "Hỏng không trừ tiền" | Công nợ giữ nguyên, hàng rời số nhà gia công đang cầm, shop chịu lỗ |
| Tắt mật mã | Chỉ Admin, Chủ shop; nhập mật mã để tắt; chỉ tài khoản đó; tự bật lại sau 2 giờ hoặc bấm bật lại bất cứ lúc nào |
