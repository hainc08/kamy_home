# CR-079: Bán vải: chấm công, lương theo tháng, thanh toán từng khoản chi phí

- Ngày yêu cầu: 28/12/2026 (mục 58, 59, 60, phần "làm cho cả hai bên")
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "okie đẩy lên dev đi rồi làm tiếp đợt 4 nhé")
- Trạng thái dev: Đã merge vào dev — commit 20f3603, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> mọi hạng mục trong Chi phí hoạt động mỗi khoản có nút Thanh toán riêng, trả xong hiện Đã trả và ngày trả, có lịch sử để xem lại. Làm cho cả hai bên và chi nhánh, có muốn thay đổi các giá trị đã có sẵn ở khu vực lương đều phải qua mật mã mới được điền. làm sao cho dù đã chốt lương và qua cả tháng, bạn vẫn ghi bù chi phí vào tháng cũ được. Báo cáo tháng đó, tồn quỹ, lãi lỗ và các tháng sau sẽ tự cập nhật đúng.

> Vào làm, nghỉ việc giữa tháng: mỗi nhân viên có ô Bắt đầu để ghi ngày vào làm. Khi bạn tích Nghỉ làm, app sẽ hỏi ngày nghỉ việc. Lương chỉ tính những ngày làm thật, áp dụng cả Bán vải. Sửa chấm công sau khi đã trả lương: thẻ nhân viên hiện ⚠ kèm số chênh lệch. Nếu trả thiếu thì bấm Trả thêm. Nếu trả dư bên Quần áo thì bấm Trừ lần sau. Chỗ ghi gia tăng ca khi thay đôi xong sẽ co nút xác nhận ở ngay đó ấn xác nhận việc thay đổi tăng ca được hoàn thành, mọi thứ sẽ tự động thay đôi theo ngay lập tức. Rà soát lại mọi việc bên phần lương nhân viên xem có vấn đê gì khi thêm bớt, xoá, chi phí, có tự động bù trừ vào bà cáo ra con sô chính xác không , bá cáo lại để hoàn chỉnh lại

Phần chấm công, lương đầy đủ: xem nguyên văn ở [CR-077](2026-12-28-cham-cong-luong.md).

## Đã đổi

- Bán vải có màn Lương nhân viên và Chấm công giống bên Quần áo: thêm người bằng tên và lương, chấm nghỉ sáng, nghỉ chiều, tăng ca, trả lương, ứng lương từng người, trả thêm, trừ lần sau, nghỉ làm, đi làm lại, Excel bảng lương. Dùng cho cửa hàng chính và từng chi nhánh.
- Mở từ nút Lương nhân viên ở Chi phí cửa hàng, nút Chấm công ở trang Kho, menu và ô tìm đường.
- Đổi số lương đã có, hủy lần trả, xóa nhân viên phải nhập mật mã, kể cả Admin. Mỗi lần nhập dùng cho một lần sửa.
- Mỗi khoản chi phí có trạng thái Đã trả (kèm ngày trả) hoặc Chưa trả. Khoản chưa trả có nút Thanh toán: chọn ngày trả, tiền mặt hoặc chuyển khoản, gắn ảnh.
- Danh sách chi phí lọc được Tất cả, Chưa trả, Lịch sử trả. Hủy lần trả phải nhập mật mã.
- Ghi chi phí, ghi nhiều khoản có ô Ngày trả và lựa chọn Chưa trả; chi phí cố định có thêm nút "Ghi, chưa trả".
- Ghi bù tháng cũ: Ngày chi ở tháng cũ, Ngày trả là ngày trả thật.
- Quyền mới "Chấm công nhân viên" bên Bán vải. Người chỉ có quyền này không nhận số lương.
- Danh sách lương cũ tự chuyển thành nhân viên khi server khởi động. Khoản lương đã ghi giữ nguyên.
- Sửa thêm ở cả hai bên: bấm Thôi ở hộp mật mã thì số đang gõ ở màn lương không còn bị mất.

## Cách tính đã chọn (khách đổi được)

- Ngày công Bán vải mặc định 30 như trước nay; bên Quần áo 26. Hai bên đặt riêng.
- Các cách tính khác giống CR-077.

## Số liệu thay đổi

- Tồn quỹ, tiền ra vào trong ngày tính theo ngày trả. Khoản cũ có ngày trả trùng ngày chi nên số không đổi.
- Lãi lỗ tính theo Ngày chi. Khoản chưa trả đã nằm trong chi phí, cộng vào số shop đang nợ và trừ ở Vốn thực tế.
- Lương chưa trả chưa nằm trong chi phí, giống CR-077.
- Số liệu, tiền của hai bên vẫn tách hẳn.

## Đã kiểm

- Bộ test Bán vải 762/762. `index.html` không đổi.
- Ca mới LV-01 đến LV-10 đạt ở cả hai giao diện.
- Toàn bộ ca giao diện chạy ở giao diện cũ (739 ca) và mới (736 ca), có mật mã. GDM-70 đỏ vì nút Chấm công còn biểu tượng emoji ở giao diện mới, đã sửa và chạy lại đạt. 8 ca khác đỏ lúc máy tải nặng, chạy riêng đều đạt.
- Lỗi tìm ra và đã sửa: bấm Thôi ở hộp mật mã làm mất số lương đang gõ (LGC-07, LV-02).
- Không cuộn ngang từ 320 đến 1920 px (LV-08).

## Còn lại / ghi chú

- Khoản có chọn người nhận vẫn theo công nợ của người đó như trước; danh sách có nút Trả nợ.
- App vải chạy riêng, không gắn vào Kamyhome, thì vẫn dùng bảng lương cũ.
