# CR-077: Chấm công, tăng ca, lương nhân viên theo tháng

- Ngày yêu cầu: 28/12/2026 (mục 58, 59, 60)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (28/12/2026, chủ dự án: "okie theo đề xuất, làm tiếp đợt 3 đi nhé")
- Trạng thái dev: Đã merge vào dev — commit f3bb221, ngày 28/12/2026

## Yêu cầu (nguyên văn)

> Ở bảng châm công lương nhân viên, ở mục thêm nhân viên lưu tên lưu lương là tạo được 1 nhân viên không phải thao tác nhiều, xoá nhân viên phải có mật mã mới xoá được, thêm mục chi nghỉ làm để ẩn đi cần thì lại tích vào chi đi làm lại, thêm 1 mục chấm công hàng ngày bên cạnh , bấm vào sẽ hiện lên mục chọn năm/ từng tháng 1-12 bấm vào tháng nào sẽ hiện lên bảng chấm công lương nhân viên theo số ngày của 1 tháng đó, , trình bầy theo kiểu excel như sau, tên nhân viên nằm hằng dọc, số ngày liên tiếp ở hàng ngang trên đỉnh, vi dụ ngày 1 trên đỉnh đầu sẽ có 3 ô nằm liên tiếp nhau theo hang dọc, gọn vơi ô ngày đó để điền tên nhân viên nghỉ ngày hôm đó, ô 1 buổi sáng, ô 2 buổi chiều , ô 3 tăng ca, ô tuy nhỏ nhưng click vào sẽ hiện tên tất cả nhân viên lên ta co thể chọn 1 lúc nhiều người hoặc tất cả 1 lúc đến khi nào xong thì xác nhận, lại, lập tức những người được chọn ở đó sẽ báo danh nghỉ phép , sẽ bị trừ ngày công phía dưới , nếu nghỉ cả 2 buổi ô tương ứng sẽ ghi nghĩ cả ngày, hết tháng sẽ tự động tính ngày nghỉ vào phần ngày nghỉ ở mục lương nhân viên, riêng mục tăng ca khi tên được tích vào sẽ là được công thêm sô lần tăng ca vào 1 mục khác của tháng đó, tổng tăng ca sẽ nhắn giá tuỳ chọn theo ngày và ra giá tiền, lúc này ở ô tính tiền lương cho nhân viện sẽ thêm mục lương thưởng tăng ca được cộng theo mục chấm lương tăng ca đã chốt , các ô phía dưới của bảng sẽ có thể thay đổi được dụ đã được mặc định, có thể nhầm lẫn khi chấm công người dùng click vào sửa , nghỉa nửa buổi hoặc cả buổi lại cũng như không nghỉ. Bản có thê thêm bớt bổ sung hợp lý để có thể có 1 bảng chấm công hoàn hảo chuyên nghiệp dễ dùng nhất. Bảng chấm công nhân viên tôi muốn sẽ hiên lên giao diện của thủ kho, được phép phân quyền cho nhân viên thủ kho được hoặc không được sử dụng thư mục đó sẽ được

> Trường hợp qua 1 tháng chưa xác nhận trả lương, sẽ vẫn lưu lại đợi đến khi xác nhận xong, tháng sau sẽ lưu lạ tồn đọng âm, chưa lấy lương của tháng trước, mọi thứ đều được phép chỉnh sửa lại, để tính toán chi phí cơ động và chuẩn xác nhất. Trình bầy gia diện lương công nhân tối ưu chuyên nghiệp, gọn gàng dễ nhìn hoàn hảo nhất có thể

> Lương tăng ca đã điền vào là giữ nguyên, thời điểm thay đổi tiền công tăng ca những ngày tăng ca trước đó sẽ giữ nguyên ở các ngày trong tháng , hoặc thay đổi các ngày trong tháng tiếp theo luôn, lúc bấm vào giá tiến tăng ca sẽ lựa chọn 2 loại này để dễ tính toán cơ đông hơn. Ở giao diện lương nhân viên khi bấm nghỉ làm phát thanh toán lương xong mới được phép xác nhận cho nghỉ làm, Mỗi 1 nhân viên sẽ có nút trả lương, lúc nào bấm thì mới hoàn thành trả lương, cho người đó, phần lưu 3 khoản này đang bị click vào là trả lương luôn, phần đó chỉ được dùng để xác nhận thêm nhân viên mới. Áp dụng của cả các chi nhánh phần lương công nhân mọi bổ sung thêm cho của hàng chính, chi nhánh phần lương nhân viên cũng bổ sung như vậy. Ở giao diện trang chủ chính thêm thư mục chấm công , khi nào có thông tin nhập phát sinh dữ liệu ở giao diện đó thì sẽ có cảnh báo đỏ ở giao diện đó khi click vào sẽ chỉ hiện tên người nghỉ được tích ngày hôm đó hoặc người tăng ca , chỉ để xem thôi không cần gì cả,

> có muốn thay đổi các giá trị đã có sẵn ở khu vực lương đều phải qua mật mã mới được điền. (...) Khu vực lương nhân viên kiểm tra các tính huống có thể xay ra trong qua chình làm, và điền thông tin xem có gì bất cập báo cáo lại. Áp dụng cả chi nhánh nữa nhé. bổ sung thêm tính năng xuât excel ở phần lương nhân viên, khi xuất ra sẽ hiện danh sách đầy đủ của nhân viên, và bảng lương đầy đủ, ngày nghỉ, số ngày đươc tính lương, lương tháng tiền ứg, tổng còn lại bao nhiêu đầy đủ kể cả tăng ca, mọi số liệu cần thiết cập nhập lên ko cần thiết bỏ qua, mục đích chỉ để xem tổng thể, cả phần chi phí, liệt kê gọn gàng

> Vào làm, nghỉ việc giữa tháng: mỗi nhân viên có ô Bắt đầu để ghi ngày vào làm. Khi bạn tích Nghỉ làm, app sẽ hỏi ngày nghỉ việc. Lương chỉ tính những ngày làm thật, áp dụng cả Bán vải. Sửa chấm công sau khi đã trả lương: thẻ nhân viên hiện ⚠ kèm số chênh lệch. Nếu trả thiếu thì bấm Trả thêm. Nếu trả dư bên Quần áo thì bấm Trừ lần sau. Chỗ ghi gia tăng ca khi thay đôi xong sẽ co nút xác nhận ở ngay đó ấn xác nhận việc thay đổi tăng ca được hoàn thành, mọi thứ sẽ tự động thay đôi theo ngay lập tức. Rà soát lại mọi việc bên phần lương nhân viên xem có vấn đê gì khi thêm bớt, xoá, chi phí, có tự động bù trừ vào bà cáo ra con sô chính xác không , bá cáo lại để hoàn chỉnh lại

## Đã đổi

- Màn mới Lương nhân viên có hai thẻ Bảng lương và Chấm công, chọn năm và tháng 1 đến 12. Dùng cho cửa hàng chính và từng chi nhánh.
- Thêm nhân viên chỉ cần tên và lương tháng. Lưu không còn là trả lương.
- Chấm công: hàng ngang là ngày, trên mỗi ngày có ba ô Sáng, Chiều, Tăng ca. Bấm ô chọn nhiều người hoặc tất cả rồi xác nhận. Bấm ô của từng người để sửa riêng. Nghỉ hai buổi ghi "Cả ngày".
- Bảng lương tự trừ ngày nghỉ, cộng tăng ca, trừ tiền đã ứng. Mỗi người có nút Trả lương riêng.
- Tháng chưa trả được giữ lại và nhắc ở đầu bảng. Trả muộn thì chi phí vào tháng của lương, tiền trừ vào ngày trả.
- Đổi giá tăng ca có nút xác nhận tại chỗ, chọn từ hôm nay, từ tháng sau hoặc cả tháng đang xem. Từng người có thể có giá riêng.
- Sửa chấm công sau khi trả: thẻ báo trả thiếu hoặc trả dư, có nút Trả thêm, Trừ lần sau.
- Nghỉ làm: hỏi ngày làm việc cuối, phải trả hết lương mới cho nghỉ; người nghỉ được ẩn, có Đi làm lại.
- Xóa nhân viên, sửa tên, lương, ngày vào làm, ngày công, giá tăng ca đã có, hủy lần trả, sửa chấm công của ngày cũ: phải có mật mã và lý do.
- Trang chủ có mục Chấm công, số đỏ khi có dữ liệu mới, bấm vào xem ai nghỉ, ai tăng ca hôm nay.
- Quyền mới "Chấm công nhân viên": Thủ kho có sẵn, tắt được ở màn Nhân viên. Người chỉ có quyền này không nhận số tiền lương nào.
- Excel bảng lương gồm nhân viên, bảng lương, chấm công, chi phí của tháng.
- Danh sách lương cũ tự chuyển thành nhân viên khi server khởi động. Khoản lương đã ghi trước đây giữ nguyên.

## Cách tính đã chọn (khách đổi được)

- Tăng ca tính theo lần, một ngày tối đa 9 lần.
- Vào làm, nghỉ việc giữa tháng: lương tháng × số ngày làm ÷ số ngày của tháng, rồi trừ ngày nghỉ (lương tháng ÷ ngày công). Ngày công Quần áo mặc định 26.
- Nhân viên đã có chấm công hoặc lương thì không xóa được, chỉ cho nghỉ làm, để giữ sổ cũ.

## Số liệu thay đổi

- Lương vẫn là khoản chi "Lương nhân viên", chỉ tính vào lãi lỗ và tồn quỹ khi đã bấm Trả lương. Khoản cũ không đổi.

## Đã kiểm

- `npm test` 689/689; `index.html` không đổi.
- Ca mới LGC-01 đến LGC-14, UL-01 đến UL-06 viết lại theo màn mới, đạt ở cả hai giao diện, có mật mã.
- Toàn bộ ca giao diện chạy ở cả hai giao diện, có mật mã. Các ca lỗi lúc đầu là số đếm quyền, thứ tự nút trang chủ và hai lỗi dưới đây; sửa xong chạy lại đều đạt.
- Lỗi tìm ra và đã sửa: bản sao lưu bấm tay thiếu ngày công, giá tăng ca (LGC-13); mạng chậm thì việc bấm thứ hai bị bỏ qua không báo (LGC-14).
- Đo từ 320 đến 1920 px, hai giao diện: trang không cuộn ngang, bảng chấm công cuộn trong khung, tự mở tới ngày hôm nay.

## Còn lại / ghi chú

- Lương chưa trả chưa nằm trong chi phí, lãi lỗ và Vốn thực tế, chỉ hiện ở màn lương. Muốn lãi lỗ tính lương ngay khi hết tháng thì cần khách chốt.
- Không có BHXH, thuế TNCN.
- Bán vải: làm ở đợt sau.
