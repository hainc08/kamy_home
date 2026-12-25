# CR-046: Báo đúng nguyên nhân khi mã sai định dạng; sửa đủ ô mã vải chưa có số lượng

- Ngày yêu cầu: 25/12/2026 (khách đánh số 40, tách phần)
- Người yêu cầu: khách hàng
- Spec đã chốt: Rồi (25/12/2026; docs/spec/01 BR-SP-17, docs/spec/03 BR-VAI-12)
- Trạng thái dev: Đã merge vào dev — commit eaf94a2, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> Khi xoá mã hàng xong, hiện cảnh báo chưa thực hiện và lỗi mã vải , sửa lại không phát cảnh báo không liên quan như thế
>
> Tạo mã vải không được lý do mất mạng. Vv...v ghi trên màn hình cảnh báo sửa lai, chỉ rõ nguyên nhân để sửa tên đúng định dạng mới được lưu
>
> Nhập mã vải ko quay laii sửa được mọi thứ như tạo khi chưa có sl / Xư lý lại các việc trên

## Đã đổi

- Mã hàng, mã vải, mã NVL sai định dạng: báo ngay dưới ô, chỉ đúng ký tự sai, khóa nút Lưu, có nút dùng mã gợi ý (VẢI ĐỎ → VAI-DO). Không còn báo mất mạng.
- Mã vải chưa phát sinh số lượng: "Sửa mã vải" sửa được mã, màu, khổ, gam/m², giá. Đã có số lượng thì chỉ sửa được các ô như trước. Đang nằm trong định mức của mã hàng thì khóa ô mã.

## Đã kiểm

- Ca riêng: `test/dupcode.test.mjs`, SVM-01 đến SVM-05.
- toàn bộ test server (557 ca) và toàn bộ testcase giao diện trên bề rộng điện thoại (547 ca) với mật mã bật. Các ca hỏng ở lượt đầu đã sửa hoặc chạy lại đều đạt; 3 ca bố cục cần dữ liệu demo nên không kết luận.
- Ca mới, sửa ở cỡ màn máy tính: 54/54 đạt.

## Còn lại

- Cảnh báo "chưa thực hiện, lỗi mã vải" hiện sau khi xóa mã hàng: chưa dựng lại được, chờ khách gửi ảnh hoặc video.
