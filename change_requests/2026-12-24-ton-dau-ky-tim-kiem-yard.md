# CR-040: Tồn đầu kỳ: tìm nhanh mã vải, NVL và nhập từng cây theo yard

- Ngày yêu cầu: 24/12/2026 (khách đánh số "37", ý 2 và 3)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa có câu trả lời riêng của khách; chủ dự án cho làm trước trong lúc chờ khách (24/12/2026)
- Trạng thái dev: Đã merge vào dev — commit 79ec7c8, ngày 24/12/2026
- Liên quan: CR-006 B (tồn đầu kỳ), CR-030 (tồn đầu kỳ khi tạo), CR-039 (tồn kho hiện yard và mét)

## Yêu cầu (nguyên văn)

> Thêm ô mục tìm kiếm có chức năng tìm kiếm mã nguyên vật liệu và mã vải ở mục  nhập tồn kho đầu kì và click vào 2 ô mục này phải có thanh tìm kiếm nhanh
>
> Ở phần nhập tồn kho kì trước cho vải thêm ô để viết sô cây theo yard có thể viết được nhiều số yard ở ô này, chỉ cần bấm dấu cách là là viết số yard cây khác luôn và 1 ô quy đổi để mặc định 0,9144 có thể chỉnh sửa sau mới đến số mét tổng , nếu điền vào ô mét tổng luôn thì kho chỉ có thể kiểm soát theo m không kiểm soát theo yard đc vân cho phép phương an này khi muốn điền nhanh và mọi thứ sẽ như hiện trạng tính năng ban đầu của nó nêu điền vào thanh yard thì quản lý vải tồn kho sẽ theo cây và yard được

## Hiện tại (đọc từ code)

- Màn Nhập tồn đầu kỳ chỉ có ô tìm mã hàng thành phẩm. Tab Nguyên vật liệu và tab Vải liệt kê hết, không có ô tìm.
- Tab Vải: mỗi màu điền tổng số mét và số cây; app chia đều số mét cho số cây.

## Sau khi đổi

1. Tab **Nguyên vật liệu** và tab **Vải** có thanh tìm ở đầu, tìm theo mã hoặc tên, gõ không dấu cũng ra. Số đã điền ở mã đang bị lọc ẩn vẫn còn và vẫn được lưu.
2. Tab Vải, mỗi màu có theo thứ tự:
   - **Số yard từng cây**: gõ nhiều số cách nhau bằng dấu cách, ví dụ `109 98,5 102` là 3 cây.
   - **Quy đổi 1 yard = ? mét**: mặc định 0,9144, sửa được.
   - **Tổng số mét**, **số cây**: tự tính khi có số yard.
3. Điền yard: kho lưu từng cây đúng số yard, xem và cắt theo cây, hiện cả yard và mét như CR-039.
4. Chỉ điền tổng mét (và số cây): như hiện nay, chỉ theo dõi bằng mét. Đây là cách điền nhanh.

## Đã tự chốt (sửa được nếu khách muốn khác)

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Đã có số yard thì ô tổng mét, số cây | Khóa, chỉ hiện số tính ra; xóa số yard thì mở lại | Tránh hai số khác nhau cho một màu |
| Dán số lẻ | Nhận dấu phẩy và dấu chấm (98,5 hoặc 98.5) | Người gõ dùng cả hai |
| Gõ sai chữ, số 0, số âm trong ô yard | Báo đỏ đúng số sai, không lưu | Tránh mất cây mà không biết |
| Bớt tồn (nút ±) | Vẫn theo mét như hiện nay | Khách không nêu |
| Tồn đầu kỳ đã lưu trước đây | Giữ nguyên theo mét | Không có số yard từng cây để tính |
| Thứ tự làm | Sau CR-039 | Dùng chung phần hiện yard và mét |

## Ảnh hưởng số liệu

Không đổi công thức: tồn mét và Vốn ban đầu = tổng mét × giá, như hiện nay.

## Nghiệm thu

1. Gõ `109 98,5 102`, quy đổi 0,9144: ra 3 cây, 309,5 y, tổng 283,01 m; lưu xong tồn vải có đúng 3 cây đó.
2. Đổi quy đổi thành 0,9: tổng mét thành 278,55 m ngay.
3. Chỉ điền tổng 120 m, 2 cây: kết quả giống hệt trước khi có CR này.
4. Tìm "kaki", "kẹp", "kep" ở hai tab: ra đúng mã; điền số, xóa chữ tìm, số vẫn còn.
5. Màn 360 px không tràn ngang.
