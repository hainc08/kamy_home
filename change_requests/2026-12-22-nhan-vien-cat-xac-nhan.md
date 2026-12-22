# CR-028: Nhân viên cắt mở phiếu bằng màn cắt hàng như trang chính và tự xác nhận cắt xong

- Ngày yêu cầu: 22/12/2026 (khách đánh số "23", yêu cầu này tách thành CR-028, CR-029, CR-030)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa
- Trạng thái dev: **Gộp vào CR-011** (22/12/2026). CR-011 đã có cùng yêu cầu từ 20/12; làm theo CR-011, file này chỉ để tra cứu
- Liên quan: CR-003 (trang việc của Nhân viên cắt), CR-005 (mật mã khi sửa sau khi xác nhận), CR-023 (quyền)

## Yêu cầu (nguyên văn, cả mục 23)

> 23 - ở giao diện của nhân viên cắt hàng, khi người làm phiếu cắt hàng xong , bên giao diện nhận được phiếu khi click vào phải là chính giao diện cắt hàng như cắt hàng của giao diện chính, người cắt được phép chỉnh sửa mọi thứ trước khi xác nhận, xác nhận xong chính thức cắt xong, mã hàng chờ chuyển giao bình thường
>   Nguyên vật liệu cho thêm nút xoá để xoá đi khi không cần, chỉ xoá được khi chưa phát sinh số lượng, hoặc số lượng về 0, tất cả mọi thứ đc tạo ra đều được phép xoá đi và chỉ xoá đi khi chưa phát sinh số lượng , dữ liệu hoặc số lượng và dữ liệu về 0, ở phần tạo mã vải , nvc , khu vực sản xuất không có ô điền số lượng tồn đầu kì khi tạo bổ sung thêm

## Phần này nói về

Câu đầu của mục 23: màn của nhân viên cắt.

## Hiện tại (đọc từ code)

- Nhân viên cắt chỉ vào trang việc (`local/viec.html`). Bấm vào phiếu thì ra danh sách mã, màu và ô "số đã cắt" theo từng màu. Chưa có size, chưa có vải dùng, chưa thêm hay bớt dòng được.
- Nhân viên cắt bấm "Báo cắt xong" thì phiếu sang "chờ xác nhận". Chủ shop phải bấm "Báo đã cắt" trong app thì mới trừ vải và hàng mới vào phiếu cắt nháp chờ giao may.

## Sau khi đổi

1. Bấm vào phiếu được giao thì mở đúng màn cắt hàng của trang chính: mã, màu × size, vải dùng (cây, số mét) và ghi chú, đã điền sẵn những gì người lập phiếu ghi.
2. Trước khi xác nhận, người cắt sửa được mọi ô: thêm hoặc bớt mã, màu, size, số lượng, số vải thực dùng, ghi chú.
3. Bấm "Xác nhận cắt xong" là xong chính thức, không chờ chủ shop duyệt. App làm đúng như khi chủ shop bấm "Báo đã cắt": trừ vải, hàng vào phiếu cắt nháp chờ giao may như bình thường. Công thức tính giữ nguyên.
4. Trang chủ của Chủ shop hiện báo "Phiếu cắt … đã cắt xong" (ai cắt, bao nhiêu cái). Sau khi xác nhận, người cắt không sửa được nữa. Chủ shop vẫn sửa hoặc hủy được như mọi phiếu, kèm mật mã và lý do (CR-005).
5. Người cắt không thấy giá vải, giá vốn hay tiền công. Server chỉ cho người cắt ghi phiếu cắt được giao cho chính mình, khi phiếu còn chờ cắt.

## Ảnh hưởng số liệu

Không đổi công thức. Khác ở chỗ người bấm xác nhận: số vải người cắt nhập đi thẳng vào tồn vải và giá vốn mã hàng, không qua chủ shop kiểm. Đây là điều khách yêu cầu ("xác nhận xong chính thức cắt xong").

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Có cần chủ shop duyệt lần nữa | Không, người cắt xác nhận là xong | Khách nói rõ |
| Cách làm | Người cắt dùng chính hàm cắt hàng của app, không viết lại phép tính ở trang việc | Viết lại dễ làm lệch tồn vải, giá vốn |
| Người cắt có thấy giá | Không | Không cần cho việc cắt |
