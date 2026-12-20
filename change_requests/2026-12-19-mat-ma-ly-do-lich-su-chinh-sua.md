# CR-005: Sửa gì cũng phải nhập mật mã, ghi lý do; màn Lịch sử chỉnh sửa

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi (20/12/2026, `docs/spec/06` mục 6.3, 6.9; `00` mục 3.2; `07` mục 7.4)
- Trạng thái dev: Đã merge vào dev — commit 4276f6c, ngày 20/12/2026; đã lên trang dev 20/12/2026, chờ chủ dự án test
- Liên quan: CR-001 (đã có màn Lịch sử thay đổi), CR-004 (lý do hủy phiếu chuyển hàng)

## Yêu cầu (nguyên văn)

> khi bấm vào ô huỷ phiếu của bất cứ đơn vị nào đều có mục ghi chú huỷ phiếu để làm rõ lý do huỷ phiếu

> Tất cả các thao tác chỉnh sửa bất cứ việc gì đều phải qua 1 bước xác minh mật mã, kèm ghi chú lý do chỉnh sửa, mọi lịch sử chỉnh sửa sẽ được lưu ở 1 giao diện thư mực riêng, nằm dưới chi nhánh cửa hàng có tên lịch sử chỉnh sửa. Khi click vào mọi thứ sẽ được sắp xếp gọn gàng dễ nhìn dẽ hiểu và chuyên nghiệp, có thể tìm theo ngày bình thường

## Hiện tại và sau khi đổi

| | Hiện tại | Sau khi đổi |
| --- | --- | --- |
| Mật mã | Đã có, nhưng chỉ hỏi khi Admin đã đặt. Đúng một lần thì 30 giây sau không hỏi lại | Luôn hỏi khi sửa, hủy, xóa, khôi phục |
| Lý do | Chỉ hỏi khi sửa ô tồn đang âm | Bắt buộc ghi ở mọi lần sửa, hủy, xóa, khôi phục |
| Nơi kiểm mật mã | Trên trình duyệt | Trên server (xem Rủi ro) |
| Lịch sử | Có màn "Lịch sử thay đổi" trong mục Nhân viên: ai, lúc nào, số cũ → số mới, lọc theo ngày. Không có lý do | Đổi tên "Lịch sử chỉnh sửa", nằm ngay dưới mục Chi nhánh ở trang chủ, có lý do |

## Quy tắc

1. Phải nhập mật mã và lý do khi **sửa, hủy, xóa, khôi phục** dữ liệu đã lưu: phiếu, thanh toán, mã hàng, số tồn, khách và NCC, sản xuất, vải và NVL, chi phí và vốn, chi nhánh, đầu kỳ.
2. Không hỏi khi tạo mới, xem, in, nhắn tin, xác nhận đơn (CR-004) và đổi cài đặt riêng của máy.
3. Mật mã và lý do nằm chung **một hộp**. Có sẵn vài lý do để bấm nhanh (Nhập sai số lượng, Sai giá, Khách đổi ý, Khác) và ô gõ thêm. Chọn "Khác" thì phải gõ.
4. Không có lý do thì không lưu. Lý do tối đa 300 ký tự.
5. Một lần bấm có thể làm đổi nhiều chỗ (phiếu, tồn, công nợ) nhưng chỉ hỏi một lần và hiện một mục trong lịch sử.
6. Nhập sai 5 lần thì khóa 5 phút như hiện nay, nhưng đếm ở server theo tài khoản.
7. Không ai sửa được lịch sử. Xóa thì chỉ theo CR-010.
8. Nhập đúng mật mã thì **5 phút** sau không hỏi lại mật mã trên máy đó. Lý do vẫn phải ghi mỗi lần.
9. Một mật mã chung cho cả shop. Chưa đặt thì không cho sửa, hủy, xóa.
10. Xem lịch sử: Admin, Chủ shop, và người được tích quyền mới **"Xem lịch sử chỉnh sửa"**. Người của chi nhánh được ủy quyền chỉ thấy lịch sử chi nhánh mình. Giá vốn, chi phí, lương trong lịch sử bị ẩn với người không có quyền xem các mục đó, để không lộ số liệu qua đường này.
11. Mật mã không bao giờ xuất hiện trong lịch sử, nhật ký hay file sao lưu.

## Màn Lịch sử chỉnh sửa

- Nhóm theo ngày, mới nhất ở trên. Mỗi mục có: giờ, người sửa, nơi (kho tổng hoặc chi nhánh nào), việc đã làm, **lý do**, số cũ → số mới.
- Mỗi mục gọn trong vài dòng, bấm vào mới mở chi tiết từng thay đổi.
- Tìm theo ngày (Hôm nay, 7 ngày, 30 ngày, từ ngày đến ngày), theo người, theo chi nhánh, theo loại việc, và gõ chữ để tìm mã hàng hoặc số phiếu.
- Mặc định chỉ hiện sửa, hủy, xóa, khôi phục. Muốn xem cả phần thêm mới thì bấm "Hiện cả tạo mới".
- Dòng cũ trước CR này ghi "Không có lý do".

## Điều kiện nghiệm thu

1. Sửa phiếu bán từ 3 cái còn 2, nhập đúng mật mã và lý do "Khách đổi ý": lịch sử có một mục ghi đủ người, giờ, 3 → 2 và lý do.
2. Để trống lý do, hoặc sai mật mã: không có dữ liệu nào bị đổi.
3. Sửa hai phiếu trong 5 phút: lần hai không hỏi mật mã nhưng vẫn phải ghi lý do. Quá 5 phút thì hỏi lại mật mã.
4. Gửi lệnh sửa, xóa phiếu thẳng lên server mà thiếu mật mã hoặc lý do: bị từ chối.
5. Chọn từ ngày đến ngày: chỉ hiện đúng các mục trong khoảng đó.
6. Tạo phiếu mới và bán hàng bình thường không bị hỏi mật mã.
7. Người không được ủy quyền không thấy màn Lịch sử, gọi thẳng lên server cũng bị từ chối.
8. Hiển thị đúng trên điện thoại và máy tính.

## Rủi ro

- **Mật mã hiện chưa chặn thật.** App kiểm ngay trên trình duyệt và mọi nhân viên đều tải về được mã băm, mật mã 4 số có thể dò ra. Cần chuyển phần kiểm sang server.
- Một lần bán cũng tự cập nhật tồn của mã hàng, nên server phải phân biệt người dùng sửa với app tự cập nhật. Cách làm cụ thể phải có bản thiết kế trước khi code.
- Hỏi mật mã ở mọi lần sửa sẽ làm chậm người dùng nhiều, nhất là lúc chỉnh liên tục. Khoảng 5 phút không hỏi lại giảm bớt việc này.

## Đã chốt với khách (20/12/2026)

| Câu | Khách trả lời | Áp dụng |
| --- | --- | --- |
| 5.1 | Mật mã chung | Như đề xuất |
| 5.2 | Không hỏi lại trong 5 phút | 5 phút thay cho 30 giây. Lý do vẫn ghi mỗi lần, đúng yêu cầu gốc |
| 5.3 | Chưa cho sửa | Như đề xuất |
| 5.4 | Được ủy quyền là được xem | Thêm quyền "Xem lịch sử chỉnh sửa" |

## Đã đổi

- Server kiểm mật mã và lý do, thiếu thì từ chối: `local/guard.mjs`, `local/server.mjs`. Áp dụng cho mọi người, kể cả Admin.
- Hộp mật mã kèm lý do, màn Lịch sử chỉnh sửa: `local/kamy-patch.js`. Lọc theo quyền người xem: `local/audit-view.mjs`.
- Quyền mới "Xem lịch sử chỉnh sửa" trong màn Nhân viên, nhóm Quản trị. Mặc định không ai có.
- Mã băm mật mã không còn gửi về trình duyệt và không còn chép vào lịch sử. Dòng lịch sử cũ ghi lúc đặt mật mã trước đây có thể còn mã băm: đặt mật mã mới, hoặc xóa dòng đó (CR-010).

## Đã kiểm

`test/guard.test.mjs`, `test/ticket.test.mjs`, `test/audit-view.test.mjs`; giao diện LD-01..LD-13, SU-01..SU-04, SU-07, SU-08, và cả bộ giao diện ở chế độ bắt buộc mật mã (`--guard`).

## Lưu ý khi đưa lên

Admin phải đặt mật mã ngay sau khi cập nhật. Chưa đặt thì không ai sửa, hủy, xóa được.

## Ngoài phạm vi

Trang việc của Nhân viên cắt, Nhân viên giao; xuất PDF lịch sử; hoàn tác thẳng từ màn lịch sử (Nhật ký hủy xóa vẫn khôi phục được như cũ).
