# CR-019: Ô ghi vị trí để hàng ngay trên ảnh mã hàng

- Ngày yêu cầu: 21/12/2026 (yêu cầu khách đánh số "17"; không phải CR-017 của dự án)
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/01` mục 1.2, `04` mục 4.1 sau khi duyệt)
- Trạng thái dev: **Chưa làm**, đợt 3, sau CR-014 phần A, B (chưa merge vào dev)
- Liên quan: CR-005 (mật mã khi sửa: mục này được miễn), CR-007 (màn chi tiết mã), CR-009 (giao diện chi nhánh)

## Yêu cầu (nguyên văn)

> khi ta bấm tìm mã hàng chính phẩm, trên góc màn hình của ảnh sản phẩm sẽ có 1 ô ghi vị trí mã hàng đang để đâu, thiết kế ô chữ để ta có thể viết và mô tả lên đó vị trí nơi để hàng có thể sửa riêng trên mục đó mà không cần mật mã hay thao tác gì cả chỉnh sửa tuỳ ý trên đó , của hàng chính và chi nhánh sẽ hiển thị như vậy và sửa chữa bổ sung như vậ nhưng khi xem ở đâu sẽ theo vị trí ở đo ở giao diện nhỏ này không cần xem chung

## Hiện tại

App chưa có chỗ nào ghi vị trí để hàng. CR-007 nói hàng đang ở khâu nào (kho, chi nhánh, xưởng), không phải kệ nào, nên không trùng.

## Sau khi đổi

1. Mở một mã hàng thì ở góc ảnh có ô "📍 Vị trí", ví dụ "Kệ 3, tầng 2, thùng xanh". Mã chưa có ảnh vẫn có ô này. Chưa ghi thì hiện "Ghi vị trí".
2. Bấm vào ô là gõ được ngay. Gõ xong bấm ra ngoài là lưu, không hỏi mật mã, lý do hay xác nhận. Tối đa 200 ký tự, được xuống dòng.
3. Mỗi nơi có vị trí riêng: cửa hàng chính một ô, mỗi chi nhánh một ô. Đang ở nơi nào thì chỉ thấy và sửa vị trí của nơi đó.
4. Ai mở được mã hàng ở nơi đó thì sửa được. Người của chi nhánh không sửa được vị trí của nơi khác, server cũng chặn.
5. Hai máy cùng mở thì máy kia tự cập nhật. Máy đang gõ dở không bị đè chữ.
6. Đổi mã hàng thì vị trí đi theo mã mới.

## Ảnh hưởng số liệu

Không có. Chỉ là chữ ghi chú, không đổi tồn, giá hay công nợ.

## Điều kiện nghiệm thu

1. Ở cửa hàng chính ghi "Kệ 3" cho mã A: tải lại trang vẫn còn, không bị hỏi mật mã.
2. Chi nhánh 1 mở mã A: ô trống. Ghi "Tủ kính": cửa hàng chính vẫn thấy "Kệ 3".
3. Người của chi nhánh 1 gửi thẳng lệnh sửa vị trí của cửa hàng chính: server từ chối.
4. Màn rộng 360: ô không che mặt sản phẩm, không tràn ngang.
5. Mất mạng lúc lưu: báo chưa lưu, chữ vừa gõ còn nguyên.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Có ghi vào Lịch sử chỉnh sửa không | Có ghi ngầm, không hỏi gì | Tra được ai đổi, người dùng không thêm thao tác |
| Vị trí theo màu, size | Không, một ô chữ cho cả mã | Khách muốn ô chữ tự do, cần thì gõ "Đen kệ 1, Trắng kệ 2" |

## Ngoài phạm vi

Tìm hàng theo vị trí; sơ đồ kho.
