# CR-114: Sao lưu 30 ngày, khôi phục và xóa toàn bộ cần mật khẩu 3 lần, xóa công nợ về 0

- Ngày yêu cầu: 01/01/2027 (mục 83)
- Người yêu cầu: khách
- Trạng thái dev: Đã merge vào dev — commit a7644f6, ngày 01/01/2027

## Yêu cầu (nguyên văn)

"83
Chức năng tìm kiếm trong báo cáo hơi thừa , bỏ đi hoặc bổ sung tính năng
Chức năng khôi phục về ngày cho phép
sao lưu tự động dữ liệu số lượng trên toàn bố hệ thống mỗi ngày, trong vòng 30 ngày sẽ tự động mất đi , cứ như thế mỗi ngày,
Muốn trực tiếp gõ khôi phục về ngày nào đều phải gõ 3 lần mật mã mới đc thông qua
Xoá toàn bộ dữ liệu yêu cầu mật mã 3 lần mới được xoá đi
thêm mục xoá công nợ,
Click vào sẽ hiện lên các khách, nhà cung cấp, tính cả chi nhánh luôn được tạo ra, chọn lựa và cho phép xoá công nợ về 0 , mà không ảnh hưởng đến dữ liệu hàng hoá, nhớ tính tất cả các bên gia công, phân luồng dễ nhìn tách biệt"

Khách chốt thêm: "chỉ đưa sô nợ về 0 không liên quan đên lãi lỗ múc đính dùng để chỉnh sửa cho khớp thực tế đối với các shop cập nhập cũ sang mới còn nhiều vấn đề cần chỉnh sửa ko cập nhập đc đúng công nợ".

## Đã đổi

- **Sao lưu mỗi ngày**: server tự sao lưu lúc 2 giờ sáng, không cần ai mở app. Mỗi bản giữ 30 ngày rồi tự xóa, và hiện ngay trong danh sách Khôi phục ở Cài đặt.
- **Khôi phục về ngày**: có ô chọn ngày, lấy bản cuối cùng của ngày đó. Ngày không có bản thì báo và chỉ ra bản gần nhất trước đó.
- **Mật khẩu 3 lần**: khôi phục và xóa toàn bộ phải gõ đúng mật khẩu bảo mật 3 lần. Server kiểm lại cả 3, sai là không chạy.
- **Xóa công nợ**: nút trong Cài đặt, gõ "xóa công nợ" ở ô tìm nhanh cũng ra. Danh sách chia nhóm: khách cửa hàng chính, khách từng chi nhánh, NCC hàng, NCC vải, NCC phụ liệu, từng loại nhà gia công. Tích từng người hoặc cả nhóm.
- Xóa xong số nợ về 0. Phiếu, hàng hóa, tồn quỹ, lãi lỗ giữ nguyên. Sổ công nợ có dòng "Xóa công nợ" ghi ngày, người làm, lý do.
- Thẻ Đã xóa liệt kê các lần xóa, bấm Hoàn lại thì nợ trở về số cũ.
- **Báo cáo**: bỏ ô Hỏi AI ở đầu màn. Ô tìm chung vẫn tìm được mọi thứ.

## Tự quyết

- "Mật mã 3 lần" dùng **mật khẩu bảo mật** (mật khẩu đang dùng cho xóa toàn bộ), không dùng mật mã thao tác vì nhân viên cũng biết mật mã đó. Chưa đặt thì app mở chỗ đặt. Chỉ Admin khôi phục, xóa toàn bộ được.
- Bản bấm tay "Sao lưu ngay" không tự xóa sau 30 ngày. Luôn giữ ít nhất 3 bản hằng ngày mới nhất, phòng khi server tắt lâu ngày.
- Trước khi khôi phục, xóa toàn bộ hoặc xóa công nợ, server tự sao lưu. Không sao lưu được thì không làm.
- Xóa công nợ: Admin và Chủ shop, luôn hỏi mật mã thao tác và lý do, kể cả khi đang tạm tắt mật mã.
- Người đang trả dư cũng nằm trong danh sách, xóa thì phần dư về 0.
- Vốn thực tế đổi theo số nợ đã xóa. Vốn ban đầu cộng cùng số đó (dòng "Chỉnh công nợ cho khớp thực tế") nên phần lãi so với vốn không đổi.
- Nhà cung cấp tính bằng tệ: giá vốn của lô đã nhập giữ nguyên sau khi xóa nợ.
- Chưa gồm: nợ đơn vị vận chuyển, hoa hồng sale, lương, chi phí chưa trả, và phần Bán vải.

## Cách làm

- `local/backup.mjs` (tên file, hạn 30 ngày), `local/khoiphuc.mjs` (tính phần cần ghi), `POST /api/saoluu`, màn hình `local/kamy-saoluu.js`.
- `local/xoano.mjs`, `POST /api/xoano`, màn hình `local/kamy-xoano.js`. Lần xóa nằm ở trường `xn` của `partners`, `msup`, `munits`; nợ đầu kỳ `nd` giữ nguyên.
- Nhóm `xoa_cong_no`, `sao_luu_30`, `bo_hoi_bao_cao` trong `HTML_FIXES`.

## Đã kiểm

- XN-01: 8 bên còn nợ (có một khách trả dư) về 0; tồn quỹ, giá trị kho, mọi phiếu, lãi so với vốn không đổi; hoàn lại cả 8 thì đúng số cũ. Chạy trên điện thoại và máy tính, giao diện cũ và mới.
- XN-02 đến XN-05, SL-01, SL-03, TR-09, LGC-13, NN-04: nợ mới sau khi xóa, chặn nhân viên, khôi phục theo ngày, gõ sai mật khẩu.
- `test/xoano.test.mjs` (10 ca): hai máy cùng xóa, nợ tệ, chi nhánh, hạn 30 ngày, khôi phục đúng dữ liệu trước khi xóa.
- `npm test` 830/830; 333 ca giao diện liên quan đều đạt.
- Chưa thử trên MySQL thật và iPhone thật.
