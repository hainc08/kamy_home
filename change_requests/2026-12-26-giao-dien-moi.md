# CR-062: Giao diện mới, đợt 1 (nền, menu, Trang chủ, Kho)

- Ngày yêu cầu: 26/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (mockup trong `design/`, bảng màu xanh chàm, gom 8 nút sản xuất của mỗi mã vào nút "Sản xuất", chốt 26/12/2026)
- Trạng thái dev: Chưa merge vào dev (đang ở nhánh `giao-dien-moi`, chờ chủ dự án thử)

## Yêu cầu (nguyên văn)

> okie gom lại nhé, làm liền một phiên
> màu chọn màu xanh chàm 1 nhé
> tạo một branch mới để tôi test ok trước khi xác nhận release deploy

Chỉ đổi giao diện: không thêm, bớt chức năng, trường dữ liệu, luồng nghiệp vụ, công thức.

## Đã đổi

- Cờ `KAMY_GD=moi` ở server. Không đặt thì trang giống từng byte bản cũ; tắt lại chỉ cần bỏ biến này.
- Màu xanh chàm, phông Be Vietnam Pro tự phục vụ, nút, ô nhập, bảng, bảng trượt cho mọi màn.
- Menu trái trên máy tính, thanh dưới và hai tấm Lập phiếu, Thêm trên điện thoại.
- Trang chủ tách khỏi Kho: bốn số chính, việc cần xử lý, sáu nhóm mục.
- Kho: bốn số, bộ lọc, mỗi mã một hàng, các nút sản xuất gom vào nút Sản xuất.
- Chi tiết: `docs/spec/06-he-thong.md`, BR-GM-01 đến 10.

## Khác mockup

- Dòng phụ của ô Vải là số mã vải hoặc số màu sắp hết; ô Nhân viên không có dòng phụ.
- Các thanh việc cần xử lý xếp dọc, không ghép đôi trên máy tính.
- Bảng Chi tiết hàng tồn kho giữ dạng bảng của app.
- Khu vực sản xuất không lặp lại năm nút công đoạn, vì các thẻ ngay phía trên đã mở đúng các màn đó.
- Các màn khác mới đổi màu, chữ, nút; bố cục theo mockup làm ở các đợt sau.

## Khác yêu cầu cũ, cần chủ dự án xem khi thử

- CR-058 yêu cầu hai nút Nguyên vật liệu / chi phí / lương công nhân và Nhập tồn đầu kỳ nổi bật, trải hết hàng, nền đậm. Theo mockup, hai mục này là ô thường trong nhóm.
- CR-005 yêu cầu nút Lịch sử chỉnh sửa nằm ngay dưới Chi nhánh. Theo mockup, nút là một ô trong nhóm.

## Kiểm

- Ca SU-01, MN-08, MN-09 kiểm vị trí và màu nút cũ, chỉ chạy khi tắt giao diện mới (`cu: 1`); GDM-51 kiểm thay phần quyền, mục ẩn, tên, bấm mở.
- GDM-50: tồn, giá vốn, công nợ, tồn quỹ, báo cáo bằng nhau giữa hai giao diện với cùng dữ liệu.

## Yêu cầu tiếp (26/12/2026)

> giao diện mới đã thay hoàn toàn chưa hay còn phần nào chưa làm thì làm nốt đi để tôi review và cập nhật vào dev

- Đã xong: lớp dùng chung cho mọi màn và bảng trượt (icon thay emoji, ô chọn lọc trên điện thoại, dải số liệu, dòng danh sách, màn chi nhánh).
- Đã sửa sau lượt soát: nút ở màn chi nhánh khó đọc, PDF kho bị vỡ, số tiền đè nhau ở màn hẹp hoặc chữ lớn, mở menu làm mất phần đang sửa ở màn Nhân viên, gõ câu lệnh bị nhảy sang Kho, chi nhánh mất nút Hướng dẫn và Nghe nhạc, Báo cáo bị ẩn mà vẫn hiện doanh thu (ca GDM-52 đến 57).
- Phiếu và Đơn hàng theo mockup (`local/giaodien/phieu.css`): bán, nhập, khách trả, trả NCC, sắp hàng, kiểm tra phiếu, biên lai, chi tiết đơn, danh sách đơn. Ca GDM-62 đến 65. Khác mockup: bước kiểm tra để một cột ở máy tính; mã, màu, size vẫn là ba ô chọn như app; trên điện thoại nút + rồi − nằm trên ô nhập (khách yêu cầu ở CR-052), mã trên 5 size giữ nút thấp như cũ để thấy hai màu cùng lúc (CR-017).
- Sửa kèm: Chỉ đường từng bước trên điện thoại không mở được bài NVL vì nút đã gom vào ô chọn.
- Còn lại: bố cục từng màn theo mockup (khách, tiền, báo cáo, sản xuất, vải, chi phí, chi nhánh, cài đặt); đăng nhập, màn chờ, trang 404, trang việc, báo cắt của người cắt; phần Bán vải.
