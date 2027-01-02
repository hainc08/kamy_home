# CR-124: Tài khoản chi nhánh mở app nhanh như tài khoản khác

- **Ngày**: 02/01/2027
- **Người yêu cầu**: khách hàng (mục 89)
- **Trạng thái dev**: Đã merge vào dev — commit cd89469, ngày 02/01/2027

## Yêu cầu (nguyên văn)

> 89
> Khi đăng nhập vào tài khoản chi nhánh , app hiện lên rất chậm so với chủ shop, nhân viên cắt, và các nhân viên được phân quyền khác, kt khắc phục để đăng nhập được mượt hơn nhanh hơn

## Nguyên nhân

Tài khoản chi nhánh không được dùng đường tải nhanh của CR-057. Máy chi nhánh gọi một lượt thừa, rồi nhận toàn bộ dữ liệu không nén qua kênh tin. Mỗi lần rớt mạng nối lại cũng tải lại từ đầu.

## Đã đổi

1. Dữ liệu chi nhánh tải nén ngay lúc mở app, như các tài khoản khác. Vẫn lọc riêng: chi nhánh không nhận dữ liệu của nơi khác.
2. Rớt mạng rồi nối lại trong 10 phút thì chỉ nhận phần đã lỡ.
3. Đổi quyền, đổi chi nhánh thì nhận lại toàn bộ theo quyền mới, như trước.

Không đổi số liệu, quyền hay màn hình nào.

## Số đo (máy lập trình, giả lập mạng chậm và điện thoại yếu, 500 mã, 10.000 phiếu, không dùng bộ nhớ đệm)

| Việc | Trước | Sau |
|---|---|---|
| Dữ liệu chi nhánh phải tải | 1.234 KB | 84 KB |
| Chi nhánh: từ lúc mở tới lúc dùng được | 23,4–23,5 giây | 17,6–17,7 giây |
| Chủ shop, cùng điều kiện (để so) | 18,6 giây | 18,6 giây |

Phần lớn thời gian còn lại là tải trang và mã giao diện lần đầu, tài khoản nào cũng như nhau; mở lại thì máy dùng bản đã lưu.

## Đã kiểm

- `test/nhanh.test.mjs`: ba ca chi nhánh (tải nén và lọc đúng; nối lại chỉ nhận phần đã lỡ; đổi chi nhánh, mã của người khác thì nhận lại toàn bộ). `test/brview.test.mjs` giữ nguyên các ca lọc dữ liệu.
- Giao diện: MN-10.
- Chưa đo trên điện thoại thật và trên trang dev bằng tài khoản chi nhánh.
- Sửa kèm ca thử sao lưu ghi cứng ngày 12/2026 nên sang năm mới thì báo lỗi; luật sao lưu không đổi.
