# CR-030: Ô tồn đầu kỳ ngay khi tạo mã vải, NVL, khu vực sản xuất

- Ngày yêu cầu: 22/12/2026 (khách đánh số "23", yêu cầu này tách thành CR-028, CR-029, CR-030)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa
- Trạng thái dev: **Đã merge vào dev — commit 2b46eaa, ngày 23/12/2026**
- Liên quan: CR-006 B (Nhập tồn đầu kỳ, `/api/openstock`), CR-026 (nút tạo mã vải)

## Yêu cầu (nguyên văn, cả mục 23)

> 23 - ở giao diện của nhân viên cắt hàng, khi người làm phiếu cắt hàng xong , bên giao diện nhận được phiếu khi click vào phải là chính giao diện cắt hàng như cắt hàng của giao diện chính, người cắt được phép chỉnh sửa mọi thứ trước khi xác nhận, xác nhận xong chính thức cắt xong, mã hàng chờ chuyển giao bình thường
>   Nguyên vật liệu cho thêm nút xoá để xoá đi khi không cần, chỉ xoá được khi chưa phát sinh số lượng, hoặc số lượng về 0, tất cả mọi thứ đc tạo ra đều được phép xoá đi và chỉ xoá đi khi chưa phát sinh số lượng , dữ liệu hoặc số lượng và dữ liệu về 0, ở phần tạo mã vải , nvc , khu vực sản xuất không có ô điền số lượng tồn đầu kì khi tạo bổ sung thêm

## Phần này nói về

Câu cuối của mục 23. "nvc" hiểu là NVL.

## Hiện tại (đọc từ code)

Form tạo mã vải, tạo mã NVL, thêm xưởng, đơn vị gia công đều không có ô tồn đầu kỳ. Muốn nhập tồn đầu kỳ phải sang màn "Nhập tồn đầu kỳ" (CR-006 B).

## Sau khi đổi

1. Form tạo mã vải (CR-026, giống form Nhập vải): khi có điền số lượng thì chọn "Hàng mua" (phiếu nhập, ghi nợ NCC) hay "Tồn đầu kỳ" (không ghi nợ). Mặc định "Tồn đầu kỳ" khi chưa chọn NCC.
2. Form tạo mã NVL có thêm "Tồn đầu kỳ": số lượng, đơn giá.
3. Form thêm xưởng, đơn vị gia công có thêm "Hàng đang ở xưởng lúc bắt đầu": mã, màu × size, số lượng, giá trị (giống phần khu vực sản xuất ở màn Nhập tồn đầu kỳ).
4. Để trống thì như hiện nay, tồn 0. Có điền thì lưu qua đúng đường của màn Nhập tồn đầu kỳ (`/api/openstock`), nên số ra y hệt nhập ở màn đó, và hiện cả ở màn đó để sửa sau.
5. Quyền như nhập tồn đầu kỳ: Chủ shop hoặc người có quyền `i_edit`. Server chặn như CR-006 B.

## Ảnh hưởng số liệu

Không đổi công thức: dùng chung cách tính tồn đầu kỳ đã chốt ở CR-006 B, chỉ thêm chỗ nhập.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Bắt buộc nhập tồn đầu kỳ | Không | Mã mới thường chưa có hàng |
| Lưu đi đâu | Cùng chỗ với màn Nhập tồn đầu kỳ | Một nguồn số, không lệch giữa hai màn |

## Đã làm (23/12/2026)

- Ba form gửi qua `/api/openstock`, mã mới và số lượng ghi cùng một lần. Test: `test/openstock.test.mjs` (CR-030), giao diện TM-02, TM-03, TM-05, TM-06.
- Vải đầu kỳ giữ độ dài từng cây đã gõ; nhập ở màn Nhập tồn đầu kỳ thì vẫn chia đều như cũ.

Tự chốt thêm:

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Hàng ở xưởng theo size | Chỉ theo màu | App giữ hàng ở xưởng theo màu, chưa có size; màn Nhập tồn đầu kỳ cũng vậy |
| Ô "Số lượng tồn hiện có" có sẵn ở form NVL | Đổi thành "Tồn đầu kỳ", tính vào Vốn ban đầu | Trước đây ghi thẳng vào tồn nên chênh lệch vốn tăng giả. NVL đã tạo trước bản này giữ nguyên |
| Ngày tồn đầu kỳ | Ngày sớm nhất có dữ liệu, như mặc định ở màn Nhập tồn đầu kỳ | Form tạo mã không hỏi thêm ngày |
| Nhân viên chi nhánh | Không nhập được tồn đầu kỳ NVL, vải, xưởng | Luật sẵn có của CR-006 B |
