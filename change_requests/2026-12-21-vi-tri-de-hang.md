# CR-019: Ô ghi vị trí để hàng ngay trên ảnh mã hàng

- Ngày yêu cầu: 21/12/2026 (yêu cầu khách đánh số "17"; không phải CR-017 của dự án)
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Có, `docs/spec/01` mục 1.2 (BR-SP-10…12, US-SP-10), `04` mục 4.1 (BR-CNH-07)
- Trạng thái dev: Đã merge vào dev — commit e3aacda, ngày 23/12/2026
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

## Đã làm

- `local/vitri.mjs`: trường `loc_<nơi>` trên mã hàng (`loc_main` cửa hàng chính), `locBad`: giá trị phải là chữ tối đa 200 ký tự (400), nhân viên chỉ sửa ô nơi mình (403), Admin, Chủ shop sửa mọi ô.
- `local/server.mjs`: kiểm `locBad` mỗi lần ghi mã hàng; nơi của nhân viên lấy theo danh sách nhân viên chi nhánh (như `myBr` của app); phục vụ, chèn `/kamy-vitri.js`.
- `local/guard.mjs` (bảng `AUTO`), `local/rightcheck.mjs`: sửa riêng ô vị trí không cần mật mã, lý do, không cần quyền sửa mã. Sửa vị trí kèm tên, giá thì vẫn như cũ.
- `local/kamy-vitri.js`: ô "📍 Vị trí" trên thẻ mã hàng, bấm ra ngoài là lưu, máy khác sửa thì tự cập nhật sau chưa tới 1 giây, đang gõ dở hoặc lưu lỗi thì giữ chữ (cả khi thẻ vẽ lại).
- Test: `test/vitri.test.mjs` (luật, quyền, mật mã, qua server), `test/ui/z-vitri.mjs` (VT-01…05 theo 5 điều kiện nghiệm thu), `test/server.test.mjs` (thẻ script).

Tự chốt thêm khi làm:

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Ô nằm ở đâu | Ngay dưới ảnh, sát góc trái, không đè lên ảnh | Điều kiện nghiệm thu 4 (không che mặt sản phẩm); đè lên ảnh thì che mất hàng khi ảnh nhỏ |
| Admin, Chủ shop mở mã | Thấy ô cửa hàng chính; server vẫn cho sửa ô chi nhánh nếu cần | App chưa có màn mã hàng riêng cho từng chi nhánh (CR-009 sẽ làm) |
| Xóa hết chữ | Lưu là ô trống, hiện lại "Ghi vị trí" | Khách nói sửa tùy ý |

Sửa sau khi soát (reviewer độc lập): chữ có dấu cách cuối làm ô thôi nhận cập nhật từ máy khác; đóng thẻ lúc đang gõ dở vẫn lưu (ca VT-06); mã mới tạo kèm vị trí cũng kiểm độ dài, kiểu chữ. Giữ nguyên: người chỉ có quyền xem mã cũng ghi được vị trí nơi mình, đúng câu "ai mở được mã hàng ở nơi đó thì sửa được".

## Ngoài phạm vi

Tìm hàng theo vị trí; sơ đồ kho.
