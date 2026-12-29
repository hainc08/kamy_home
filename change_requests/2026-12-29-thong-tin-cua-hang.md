# CR-084: Mục 66: Thông tin cửa hàng in lên hóa đơn và tin nhắn gửi khách

- Ngày yêu cầu: 29/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: chủ dự án đồng ý ngày 29/12/2026
- Trạng thái dev: Đã merge vào dev — commit 893b1e4, ngày 29/12/2026

## Yêu cầu (nguyên văn)

> 66- Ở phần cài đặt thêm thư mục có tên
> Thông tin cửa hàng mục đích  In lên hóa đơn và tin nhắn gửi khách. click vào
> Sẽ có các mục sau:
>
> Tên cửa hàng:........
>
> Số điện thoại:......
>
> Địa chỉ:.....
>
> Dòng cuối hóa đơn: .......
>
> Số tài khoản nhận tiền: ........
>
> Tiêu đề phiếu bán:.....
>
> Cỡ chữ màn Bán vải và phiếu bán: tuỳ chọn chỉnh
>
> Lưu ý đối với việc chuyển hàng đi chi nhánh thì tiêu đề hoá đơn sẽ có tên là hàng chung chuyển bội bộ, đối với bán hàng sẽ là phiếu tạm tính cho phép chỉnh sưa thêm mục này cho cơ động
>
> Phần này thay đổi , phiếu bán hàng sẽ thay đổi theo

## Đã đổi

- Cài đặt có mục Thông tin cửa hàng, bấm mới mở: tên, số điện thoại, địa chỉ, dòng cuối, số tài khoản, tiêu đề phiếu bán, tiêu đề phiếu chuyển đi chi nhánh, cỡ chữ, logo.
- Phiếu bán (xem, PDF, giấy nhiệt K80/K58, cả ở chi nhánh) dùng tiêu đề, số tài khoản, dòng cuối này. Mặc định "Phiếu tạm tính".
- Phiếu chuyển hàng đi chi nhánh mặc định "Hàng trung chuyển nội bộ", không in số tài khoản.
- Cỡ chữ 70–160% cho màn bán hàng và phiếu bán, nhớ theo từng máy.
- Nút Chép tin nhắn ở phiếu bán: chép mã hàng, tiền, còn nợ, số tài khoản để dán vào Zalo.

## Tự quyết

- "Chung chuyển bội bộ" hiểu là "trung chuyển nội bộ".
- Phiếu bán luôn ghi một tiêu đề, kể cả khi khách đã trả đủ.
- Tiêu đề phiếu bán không còn lấy theo tên tab Bán / Xuất đã đổi trong Cài đặt.
- Đổi xong thì phiếu cũ mở lại cũng hiện thông tin mới; file đã tải về giữ nguyên.
- Số còn nợ trong tin nhắn tính tới lúc bấm (đã trừ tiền trả thêm, hàng trả lại), có thể nhỏ hơn số in trên phiếu.
- Màn Cài đặt của Bán vải giữ nguyên, thông tin hai bên không dùng chung.
- Chỉ đổi chữ in; không đụng tồn, công nợ, lãi lỗ.
