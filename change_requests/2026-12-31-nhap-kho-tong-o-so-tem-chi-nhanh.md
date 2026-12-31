# CR-099: Nhập kho hoàn thiện theo SL tổng, ô số lượng rộng hơn, tem chi nhánh giống cửa hàng chính

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: khách, qua chủ dự án (mục 76, 77, 80)
- Trạng thái dev: Đã merge vào dev — commit f9efd19, ngày 31/12/2026

## Yêu cầu (nguyên văn)

- Mục 76: "Đã ok trên cửa hàng chính và app của chủ shop, nhưng app của người được phân quyền ở chi nhanh khi in tem ra định dạng đang khác, sửa lại cho giống nhé"
- Mục 77: "Chuyển hàng từ xưởng hoàn thiện về hàng chính phẩm cho phép nhập tổng cả lô không cần phân size đầy đủ, đối với các mã hàng đã phân size rồi thì mới không cho nhập tổng"
- Mục 80: "Giao diện lúc nhập hàng từ hoàn thiện về xưởng thành hàng chính phẩm, các thah + - quá to, ô điền số lượng nhỏ, không hợp lý điều chỉnh lại cho hợp lý hơn có thể nhìn đc cả 3-4 con số trong 1 ô sẽ hợp lý hơn, điều chỉnh lại cho chuyên nghiệp và giao diện ok hơn, ra soát xem có giao diện nào như thế thì điều chỉnh lại"

## Đã đổi

- **Tem ở chi nhánh**: tài khoản không có quyền xem khách bị ẩn đơn giá, thành tiền trên tem dù phiếu trên màn hình vẫn hiện. Nay tem phiếu chi nhánh hiện đủ. Chi nhánh chưa khai số điện thoại, địa chỉ thì tem lấy của cửa hàng chính.
- **Nhập kho theo SL tổng**: màn hoàn thiện nhập kho có ô SL tổng cho từng màu và nút "Nhập tổng cả lô, không chia size". Màu đã chia size trong kho thì ô tổng khóa. Màu đang để ở SL tổng thì các ô size khóa. Màu chưa có hàng thì chọn một trong hai.
- Khung nhập kho hàng sửa có ô SL tổng theo cùng luật.
- **Ô số lượng**: ô nhập rộng hơn nút − +, đọc đủ 4 chữ số. Trên điện thoại mỗi size là một ô có nhãn, xếp thành lưới. Áp cho màn nhập kho và các bảng còn hẹp: Sửa số tồn, Kiểm kê, sửa tồn chi nhánh, bán chi nhánh, tạo mã.
- Mã: `local/kamy-nhapkho.js` (`window.kpNk`), nhóm `nhap_kho_tong` trong `HTML_FIXES`, `local/kamy-tem.js`, `local/kamy-doichieu.js`.

## Tự quyết

- Luật xét theo từng màu, không theo cả mã, giống phiếu bán và nhập hàng (CR-047).
- Số app tự điền theo size lúc cắt sẽ bỏ khi người dùng gõ SL tổng.
- Giá vốn, lãi lỗ không đổi: phiếu nhập tổng tính theo mã và màu.

## Đã kiểm

- NKT-01 đến NKT-05, TEM-07; các nhóm sản xuất, đối chiếu, tồn kho, chi nhánh, tem ở giao diện cũ và mới; `npm test` 800 ca đạt.

## Còn lại / ghi chú

- Số phiếu in trên tem (#7, #9) đánh theo danh sách phiếu mỗi máy nhận được, nên máy chi nhánh có thể khác máy chủ shop. Đã tách dãy số riêng ở CR-104.
- Sửa sau khi lên dev (31/12/2026): ở giao diện mới, nút − + của các bảng sản xuất trở lại 44 px như trước CR-099 (bị thu còn 32 px); màn nhập kho giữ nút hẹp để ô số rộng.
- Khách chưa gửi ảnh tem bị sai. Nếu còn khác thì cần ảnh để đối chiếu.
