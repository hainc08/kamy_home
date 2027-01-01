# CR-123: Cài đặt cho phép phiếu đi chi nhánh chuyển thẳng, không chờ duyệt lần đầu

- **Ngày**: 01/01/2027
- **Người yêu cầu**: khách hàng (mục 88)
- **Trạng thái dev**: Đã merge vào dev — commit e9c4286, ngày 01/01/2027

## Yêu cầu (nguyên văn)

> 88
>
> Ở phần cài đặt thêm 1 tính năng mới, (điều chỉnh hướng đi của phiếu bán hàng chính phẩm đi các chi nhánh )
> Click vào sẽ có các giao diện hiện lên
> -Trở hàng cho khách chờ chia
> + ( cho phép chuyển thẳng phiếu cho chi nhánh  , có/ không)
> -phiếu sắp hàng chờ cắt
> +( cho phép chuyển thẳng phiếu cho chi nhánh  , có/ không)
>
> Trường hợp nếu không cho phép mọi quy tắc lần lượt xác nhận phiếu giữ nguyên, trường hợp cho phép, phiếu bán đi chi nhánh sẽ đến thẳng chi nhánh không cần qua chủ shop duyệt lần đầu nữa, mọi quy tắc về sau giữ nguyên.
>
> Mục đích thay đổi hướng đi của phiếu (trở, sắp hàng) giảm bớt các khâu  nếu chủ shop muốn cho linh hoạt và cơ động hơn giảm bớt phần xác nhận lần đầu đối với phiếu đi chi nhánh

## Đã đổi

1. Cài đặt có mục **Hướng đi của phiếu đi chi nhánh**, bấm vào thì mở ra hai phần, mỗi phần chọn Có hoặc Không: **Trở hàng cho khách chờ chia**, **Phiếu sắp hàng chờ bán**. Mặc định Không. Admin, Chủ shop đổi; áp cho mọi máy.
2. **Không**: như cũ. Phiếu nằm chờ, cửa hàng chính mở ra bấm "Chuyển hàng sang chi nhánh" thì chi nhánh mới thấy.
3. **Có**: lưu phiếu là kho tổng trừ hàng và chi nhánh thấy đơn cần duyệt ngay. Chi nhánh vẫn duyệt số nhận, kho tổng vẫn xác nhận cuối.
4. Phiếu trở hàng chưa chọn nơi nhận: lúc chia, phần của chi nhánh đi thẳng, phần của khách vẫn thành phiếu sắp hàng chờ bán.
5. Hộp lưu phiếu báo trước là phiếu sẽ đi thẳng; lưu xong báo số cái và tên chi nhánh.

## Tự quyết

- Khách viết "phiếu sắp hàng chờ cắt"; app không có loại này (phiếu cắt không đi chi nhánh), nên hiểu là "Phiếu sắp hàng chờ bán" ở Trang chủ.
- Kho tổng không đủ hàng thì phiếu vẫn lưu, nằm chờ như cũ và báo thiếu mã nào. Chuyển âm kho vẫn chỉ Chủ shop, Admin bấm được (CR-085).
- Phiếu đang chờ từ trước khi bật không tự đi. Mở ra sửa rồi lưu, hoặc bấm chuyển như cũ thì đi.
- Shop có tài khoản Nhân viên giao: phiếu đi chi nhánh không còn bắt buộc chọn người giao. Không chọn thì đi thẳng. Chọn thì theo đơn giao như cũ: người giao hoàn thành là phiếu tới chi nhánh. Chia chung cho cả khách và chi nhánh thì vẫn phải chọn người giao, vì phần của khách cần.
- Phần chia ra từ phiếu trở hàng theo công tắc Trở hàng, không theo công tắc Phiếu sắp hàng.
- Người lập chỉ cần quyền lập phiếu sắp hàng (`s_pick`), không cần quyền duyệt (`s_pickok`): bỏ bước duyệt chính là yêu cầu.

## Cách làm

- `local/dithang.mjs`: `thangNen` (có đi thẳng không), `thangOps` (các bản ghi). Dùng lại `shipSplit`, `sendBr` ở `giaohang.mjs`, `step` ở `transfer.mjs`, nên phiếu chuyển giống hệt phiếu bấm tay.
- Server làm trong một lần ghi, có khóa kho: `ghiThang` ở `server.mjs`, gọi từ `/api/set`, `/api/update`, `/api/viec/pick`. Trả `thang` (đã đi) hoặc `cho` (lý do chưa đi).
- Công tắc: `settings/app.goShip`, `goPick`. Màn hình: nhóm `di_thang` trong `HTML_FIXES`, `kpXf.diSet`, `diNote`, `diBao` ở `kamy-chuyen.js`.

## Đã kiểm

- `test/dithang.test.mjs` (6 ca), `test/ui/z-dithang.mjs` (DTH-01 đến DTH-05, giao diện cũ và mới; DTH-01 thêm khổ máy tính).
- `npm test` 1033 ca đạt. Ca giao diện liên quan (chuyển hàng, đơn giao, sắp hàng, chi nhánh, Bàn giao, cài đặt): khoảng 150 ca ở mỗi giao diện đạt; PH-03 giao diện cũ lỗi chờ quá lâu một lần, chạy lại đạt.
- Chưa thử trên iPhone thật.
