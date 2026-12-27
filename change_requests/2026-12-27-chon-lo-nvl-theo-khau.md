# CR-068: Chọn lô để giao, NVL trừ lúc giao may và giao hoàn thiện, số lô giặt

- Ngày yêu cầu: 26/12/2026 (mục 51 B)
- Người yêu cầu: khách, chủ dự án chuyển
- Spec đã chốt: Rồi (27/12/2026, chủ dự án duyệt đề xuất đợt 3, kể cả cách xử lý NVL cũ chưa tích)
- Trạng thái dev: Đã merge vào dev — commit 64167cc, ngày 27/12/2026

## Yêu cầu (nguyên văn)

> bấm vào cắt hàng giao diện sẽ hiện lên các dòng danh sách mã hàng được cắt theo thứ tự lần lượt: tên mã hàng mầu , số lượng trên các mầu , tổng hàng, sắp xếp theo dòng gọn để dễ nhìn [...] lúc cắt chuyển lô hàng sang nhà may hoặc in thêu sẽ tích được 1 lúc nhiều lô để có thể giao cùng 1 lúc cho đơn vị gia công tiếp theo , như vậy sẽ thêm 1 ô tích tất cả hoặc tích từng lô

> khi bấm vào nhà gia công lập tức sẽ chuyển qua giao diện khu vực sản xuất tương ứng với công đoạn đó, quy trình thì như đã setup oke hoàn hảo rồi có điều được điền số lượng và nhà gia công chỉ định rồi

> mục tạo nguyên vật liệu sẽ có 2 chỗ tích nhỏ ( giao đi để may ) và ( giao đi để hoàn thiện) phải tích vào mới tạo nvl xong được, như vậy khi giao đi bên may về tiêu hao nguyên vật liệu sẽ chỉ hiện những nvl đã được tích để giao đi may thôi [...] nguyên liệu tiêu hao sẽ được hiển thị số lượng cần bên cạnh

> các lô giao lần lượt cho bên giặt sẽ có thứ tự tự update từ lô 1- lô 100 [...] đến lô 100 thì lại quay về lô 1 tuần hoàn như thế mãi

## Đã đổi

**NVL trừ kho lúc giao, không trừ lúc báo cắt nữa** (cả hai giao diện)

- Báo cắt chỉ trừ vải. NVL giao may trừ lúc giao cho nhà may; NVL giao hoàn thiện trừ lúc giao cho nơi hoàn thiện. Tổng NVL trừ cho một cái và giá thành không đổi, chỉ đổi thời điểm.
- Tạo mã NVL (kể cả ở màn Nhập tồn đầu kỳ) phải tích Giao đi để may, Giao đi để hoàn thiện, hoặc cả hai.
- NVL cũ chưa tích: hiện ở cả hai bên kèm chữ nhắc, định mức trừ lúc giao may. Mục NVL có dòng nhắc và nút Chọn ngay để tích một lượt nhiều mã, không hỏi mật mã ở lần chọn đầu.
- Hộp xác nhận lúc giao có bảng NVL của đúng khâu: NVL trong định mức của mã tích sẵn, NVL khác của khâu cũng liệt kê để tích thêm, bên cạnh là số cần cho phiếu. Bỏ tích thì không trừ.
- Hàng cắt trước ngày đổi đã trừ NVL từ lúc báo cắt, tồn đầu kỳ ở xưởng cũng vậy: giao may, giao hoàn thiện không trừ lần nữa, hộp xác nhận ghi rõ số cái này.
- Giá trị hàng đang làm và tiền đền chỉ gồm NVL đã giao. NVL chưa giao vẫn nằm trong kho, nên tổng Vốn thực tế không đổi.
- Xóa phiếu giao thì NVL về kho, khôi phục thì trừ lại đúng một lần.

**Số lô giặt**: mỗi phiếu giao cho nơi giặt được server đánh số từ 1 đến 100 rồi quay về 1, chung cho mọi nhà giặt. Số hiện ở danh sách lô và trên phiếu. Phiếu giặt cũ không có số.

**Chọn lô** (giao diện mới)

- Trang chủ, bấm Cắt hàng: các lô cắt xong, mỗi lô một hàng gồm mã, số lượng từng màu, tổng, giờ. Tích từng lô hoặc tất cả, bấm tên nơi nhận thì mở phiếu giao ở Khu vực sản xuất, đã chọn nơi nhận và điền số lượng.
- Bấm In thêu, Nhà may, Giặt, Hoàn thiện: hàng chờ giao đến và danh sách nhà gia công. Có tích lô thì bấm tên để giao, không tích thì bấm tên để xem các lô nhà đó đang cầm.
- Phiếu chỉ hiện mã của lô đã tích, có nút hiện cả mã khác. Lưu, kiểm số, giá công vẫn là phiếu cũ.

## Đã kiểm

- Test mới: `test/nvlgiao.test.mjs`, `test/logiat-api.test.mjs`; ca giao diện NLG-01 đến 06, LO-01 đến 03. NVL-04, NVL-05, NG-02b, TT-01 viết lại theo luật mới.
- `npm test` 658/658.
- Giao diện mới có mật mã, đủ 682 ca: lượt đầu 678 đạt, 4 lỗi. TT-01 kỳ vọng NVL trừ lúc báo cắt nên đổi theo luật mới, số tiền ở các bước sau và ở cuối giữ nguyên. KHO-10, CR-08, NV-04 trượt khi máy tải nặng, chạy lại đạt.
- Giao diện cũ, 75 ca nhóm sản xuất, NVL, vải, vòng đời xưởng: đạt.
- Sửa kèm: máy vừa giao có lúc không thấy số lô cho tới khi tải lại trang.

## Còn lại / ghi chú

- Mỗi phiếu chỉ giao từ một nơi (như phiếu cũ): tích lô ở nơi thứ hai thì bỏ tích nơi thứ nhất.
- Giao từ cắt thẳng sang nhà may chỉ có khi shop đã nối hai công đoạn trong Cài đặt, hoặc mã không khai In thêu.
- Mở phiếu nhập kho từ hoàn thiện: số lượng điền theo size nên không điền sẵn được.
- Đợt 4 chưa làm: bảng cho khách, NCC, nhà gia công (52, 53), danh bạ báo giao dịch mới, quét QR, rà soát công nợ (57).
