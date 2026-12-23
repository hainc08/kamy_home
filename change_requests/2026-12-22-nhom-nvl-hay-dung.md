# CR-032: NVL hay dùng lên đầu, nhóm phụ kiện khi tạo mã hàng

- Ngày yêu cầu: 22/12/2026
- Người yêu cầu: khách hàng, qua chủ dự án
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/03` mục 3.6, phần tiêu hao NVL)
- Trạng thái dev: **Đã merge vào dev — commit 991f822, ngày 23/12/2026**
- Liên quan: CR-008 (tạo mã tiếp; bảng định mức mở từ hộp hỏi sau khi lưu mã), CR-030 (tồn đầu kỳ khi tạo)

## Yêu cầu (nguyên văn)

> khi tạo 1 mã hàng ở phần nguyên vật liệu tiêu hao danh sách hiện lên đang theo thứ tự , tôi muốn hệ thống tự ghi nhớ, đẩy tất cả các nguyên vật liệu hay dùng đến lên đầu theo thứ tự từ nhiều đến ít dùng để chọn cho nhanh, ở phần này thay đổi thêm 1 chút cho thêm tính năng tạo nhóm phụ kiện hay dùng, click vào ta sẽ tạo được nhiều nhóm , mỗi nhóm có đặc thù dùng nguyên vật liệu chung , ví dụ tạo nhóm tên quần bò click vào sẽ tích tất cả các nvl hay dùng,  xác nhận 1 cái là là tạo xong quần bò sẽ hiện lên ở danh sách tích nvl tiêu hao, khi người tao mã bấm tích vào quần bò  lúc này ở danh sách nguyên vật liệu liên quan đã tích sẵn từ đầu sẽ mặc định hiện lên, rút ngắn quá trính tích nvl cho người nhập, ta có thể thêm nhiều thư mục tương tự như áo, váy , yếm ....v.vv để tạo mã hàng 1 cách đầy đủ và nhanh hơn, các mã được tích sẽ tự động rồn lên phía trên để cập nhập vào ô tiêu sô lượng cho tiện là việc không phải kéo lên và tránh bỏ sót

## Hiện tại (đọc từ code)

Màn "Tiêu hao nguyên vật liệu · mã X" (`bomEdit`, index.html ~dòng 3494, chỉ hiện NVL, không hiện vải):
- Danh sách NVL xếp theo mã A→Z, mỗi dòng một ô tích và một ô số lượng cho 1 sản phẩm (để trống = định mức chung).
- Tích rồi vẫn nằm nguyên chỗ cũ; nhiều NVL thì phải kéo tìm, dễ sót.
- Không có nhóm nào; mỗi mã mới phải tích lại từ đầu.
- Cần quyền ghi vốn, NVL (`i_edit`).

## Sau khi đổi

1. **NVL hay dùng lên đầu.** Danh sách xếp theo số mã hàng đang dùng NVL đó (đếm từ định mức các mã hàng đã lưu), nhiều trước, ít sau; bằng nhau thì theo mã A→Z. Cạnh tên hiện "dùng ở 12 mã". App tự đếm lại mỗi lần lưu định mức, không cần ai cập nhật.
2. **Đã tích thì dồn lên trên cùng.** NVL đã tích (của mã đang sửa, hoặc vừa tích) nằm thành khối riêng ở đầu danh sách, có tiêu đề "Đã chọn (5)", để điền số lượng ngay, không phải kéo. Bỏ tích thì NVL về lại chỗ cũ trong danh sách.
3. **Nhóm phụ kiện.** Phía trên danh sách có hàng nút nhóm: "Quần bò", "Áo", "Váy", "Yếm"…, cuối hàng là "+ Tạo nhóm".
   - Tạo nhóm: gõ tên, tích các NVL thuộc nhóm, bấm "Lưu nhóm". Tạo được bao nhiêu nhóm cũng được.
   - Bấm một nhóm khi tạo, sửa mã: mọi NVL của nhóm được tích sẵn và dồn lên khối "Đã chọn". Bấm thêm nhóm khác thì cộng thêm NVL của nhóm đó (không bỏ cái đã tích). Bỏ tích từng NVL vẫn được.
   - Sửa nhóm: đổi tên, thêm bớt NVL. Xóa nhóm: không ảnh hưởng mã hàng nào đã lưu.
   - NVL đã bị xóa thì tự bỏ khỏi nhóm.
4. Số lượng: nhóm chỉ nhớ danh sách NVL, không nhớ số lượng. Tích qua nhóm thì ô số lượng để trống = theo định mức chung như hiện nay, người nhập điền số riêng nếu cần.
5. Dữ liệu: nhóm lưu ở nhóm dữ liệu mới `matgroups` (`{name, mats: [mã NVL], at, by}`), ghi cần `i_edit`, server chặn như các nhóm NVL khác; đưa vào sao lưu. Không đổi bảng database (vẫn bảng `docs`).

## Ảnh hưởng số liệu

Không đổi tiền, tồn, giá vốn. Chỉ đổi cách chọn NVL. Giá thành mã hàng vẫn tính từ định mức đã lưu như cũ.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| "Hay dùng" đếm thế nào | Số mã hàng có NVL đó trong định mức | Đếm được ngay từ dữ liệu có sẵn, không cần ghi thêm; đúng ý "dùng nhiều" khi tạo mã |
| Nhóm có nhớ số lượng không | Không, chỉ nhớ danh sách NVL | Cùng là "quần bò" nhưng mỗi mẫu dùng số khuy, khóa khác nhau; để trống thì theo định mức chung như nay |
| Bấm hai nhóm | Cộng dồn | Một mã có thể vừa thuộc "quần bò" vừa cần phụ kiện của nhóm khác |
| Ai tạo, sửa nhóm | Người có quyền ghi vốn, NVL (`i_edit`), như người sửa định mức | Cùng màn, cùng quyền |
| Vải có vào nhóm không | Không | Màn này chỉ hiện NVL; vải chọn ở phiếu cắt |

## Kiểm thử dự kiến

1. Có 3 mã dùng KHUY, 1 mã dùng CHI: mở định mức mã mới thì KHUY đứng trên CHI, ghi "dùng ở 3 mã".
2. Tích CHI ở cuối danh sách: CHI lên khối "Đã chọn" ở đầu, điền được số ngay; bỏ tích thì về chỗ cũ.
3. Tạo nhóm "Quần bò" gồm KHUY, KHOA, CHI; mở mã mới, bấm "Quần bò": cả ba được tích, nằm trong "Đã chọn"; lưu thì định mức có đúng ba NVL, số lượng theo định mức chung.
4. Bấm "Quần bò" rồi "Áo": NVL của cả hai nhóm đều được tích, không trùng.
5. Xóa NVL KHOA: nhóm "Quần bò" còn KHUY, CHI.
6. Nhân viên không có `i_edit` gọi thẳng server ghi `matgroups`: 403.

## Đã làm (23/12/2026)

- `local/kamy-nhomnvl.js` xếp lại các dòng có sẵn của bảng tiêu hao; test giao diện NN-01…NN-04, `test/rightcheck.test.mjs`.
- Gõ số lượng vào NVL chưa tích thì app tự tích như cũ, rời ô mới dồn lên trên, để không mất con trỏ khi đang gõ.

Tự chốt thêm: tạo, sửa, xóa nhóm không hỏi mật mã và lý do, vì nhóm chỉ giúp tích nhanh, không đổi số liệu. Tạo nhóm khi đang có NVL đã tích thì nhóm mới tích sẵn các NVL đó.

Sửa kèm (lỗi của CR-008): giá bán riêng từng chi nhánh (`bprice`) thiếu trong bản sao lưu bấm tay của app, khôi phục thì mất. Bản sao lưu bấm tay tạo trước bản này không có giá riêng; sao lưu tự động của server vẫn đủ.
