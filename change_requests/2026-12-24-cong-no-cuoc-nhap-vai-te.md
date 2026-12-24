# CR-041: Nhập vải: công nợ bên vận chuyển riêng; công nợ NCC vải hiện cả tệ và đồng

- Ngày yêu cầu: 24/12/2026 (khách đánh số "37", ý 4 và 5)
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa có câu trả lời riêng của khách; chủ dự án cho làm trước trong lúc chờ khách (24/12/2026)
- Trạng thái dev: Đã merge vào dev — commit 28ac6cc, ngày 24/12/2026
- Liên quan: CR-014 B (đơn vị vận chuyển), CR-022 (phiếu nhập bằng tệ), CR-038 (nhập nhiều mã vải)

## Yêu cầu (nguyên văn)

> Ở mục nhập vải của bên quần áo, khi điền cước vận chuyển theo kg của lô hàng, thì sẽ tạo thêm ô nhà cc mới ở đó phát sinh theo dõi công nợ với bên vận chuyển nhập vải này để theo dõi, dòng tiền lô hàng sẽ phân bổ để theo dõi công nợ hợp lý với 2 luồng, ncc vải, và bên vận chuyển khi nhập vải,
>
> Ở nhà cung cấp vải nếu nhập hàng theo giá tệ thì công nợ hiển thị thêm cả giá tệ và giá vnd để tiện theo dõi hơn khi trả tiền sẽ trả giá tệ và  có ô tỉ giá để điền vào và quy ra ra vnđ

## Hiện tại (đọc từ code)

- Cước nhập vải cộng chung vào nợ nhà cung cấp vải.
- Danh bạ đơn vị vận chuyển và công nợ vận chuyển đã có (CR-014 B), nhưng chưa dùng cho phiếu nhập vải.
- Trả nhà cung cấp bằng tệ, điền tỷ giá, tự quy ra đồng: **đã có** (CR-022). Phiếu có dòng giá gốc bằng tệ và số tệ còn nợ. Cần rà để mọi chỗ hiện nợ NCC vải đều có đủ hai số.

## Sau khi đổi

**A. Hai luồng công nợ khi nhập vải (phần Sản xuất quần áo)**

1. Có tiền cước thì hiện thêm khung **Bên vận chuyển**: chọn đơn vị, nút "+ Thêm mới", ô Đã trả, nút Trả đủ, hình thức trả.
2. Tiền vải ghi nợ nhà cung cấp vải. Tiền cước ghi nợ bên vận chuyển. Dưới phiếu hiện hai dòng nợ riêng.
3. Trả tiền bên nào chỉ trừ nợ bên đó. Trả cước ở màn Đơn vị vận chuyển đang có.
4. Giá vốn vải vẫn gồm cước như hiện nay. Cước này **không** ghi thêm vào chi phí, để không bị trừ lãi hai lần.
5. Nhập nhiều mã (CR-038): cả lô một bên vận chuyển.

**B. Công nợ NCC vải bằng tệ**

1. Danh sách nhà cung cấp, chi tiết nhà cung cấp, từng phiếu, màn trả tiền, bản in và file xuất: nợ bằng tệ hiện **cả số tệ và số đồng**.
2. Trả tiền: gõ số tệ và tỷ giá, app hiện ngay số đồng trừ Tồn quỹ. NCC đang nợ tệ thì ô trả mở sẵn ở tệ.
3. NCC nợ cả tệ lẫn đồng thì hiện hai phần riêng và tổng bằng đồng.

## Đã tự chốt (sửa được nếu khách muốn khác)

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Còn nợ cước mà chưa chọn bên vận chuyển | Không lưu, có báo; trả đủ ngay thì không bắt buộc | Cùng luật CR-014 B |
| Phiếu cũ | Cước vẫn nằm trong nợ NCC vải | Không tự đổi công nợ đã có |
| Sửa phiếu cũ | Chọn thêm bên vận chuyển được, lúc đó cước mới chuyển sang | Để shop tự tách khi cần |
| Hủy phiếu nhập đã trả cước | Tiền đã trả giữ là trả trước cho bên vận chuyển | Tiền đã ra khỏi quỹ, giống cách của NCC |
| Cước ghi bằng tệ | Nợ bên vận chuyển cũng hiện tệ và đồng, trả theo tỷ giá lúc trả | Giống CR-022 |
| Mua NVL, nhập hàng thành phẩm | Giữ như hiện nay | Khách chỉ nêu nhập vải |

## Ảnh hưởng số liệu

- Phiếu mới: nợ NCC vải giảm đúng bằng tiền cước, nợ vận chuyển tăng đúng số đó. Tổng nợ, giá vốn, lãi, Vốn thực tế không đổi.
- Tồn quỹ chỉ trừ khi trả tiền, ở từng bên.

## Nghiệm thu

1. Nhập vải 3.500.000 đ, cước 500.000 đ, chưa trả: nợ NCC 3.500.000 đ, nợ vận chuyển 500.000 đ, giá vốn cả lô 4.000.000 đ, lãi không đổi.
2. Trả cước 200.000 đ: Tồn quỹ giảm 200.000 đ, nợ vận chuyển còn 300.000 đ, nợ NCC không đổi.
3. Sửa tiền cước, hủy phiếu, khôi phục: cả hai công nợ và giá vốn về đúng số.
4. Nợ 1.000 tệ, trả 400 tệ tỷ giá 3.600: quỹ giảm 1.440.000 đ, còn nợ 600 tệ kèm số đồng tạm tính, ở mọi màn đều cùng số.
5. Phiếu cũ: mọi số trước và sau cập nhật bằng nhau.

## Đã làm (24/12/2026)

- Kiểm: `test/cuoc.test.mjs`, `test/cuoc-api.test.mjs`, ca giao diện CU-01 đến CU-06 (đủ 5 điều kiện nghiệm thu).
- Tiền cước đã trả hiện ở Chi phí, vốn với tên "Trả cước nhập vải", chỉ xem; sửa ở phiếu nhập vải, hủy ở màn Đơn vị vận chuyển.
