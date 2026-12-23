# CR-020: Mỗi mã hàng chỉ hiện công đoạn của mã đó

- Ngày yêu cầu: 21/12/2026 (yêu cầu khách đánh số "18"; không phải CR-018 của dự án)
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Chưa (sẽ sửa `docs/spec/03` mục 3.1, 3.3 sau khi duyệt)
- Trạng thái dev: **Chưa làm**, đợt 4, làm cùng CR-011 (chưa merge vào dev)
- Liên quan: CR-011 (phiếu cắt), CR-018 (hoàn thiện nhập kho), CR-006 phần B (hàng đang ở xưởng), CR-007 (hiện hàng ở từng công đoạn)

## Yêu cầu (nguyên văn)

> Các mã hàng khi đã được thiết lập công đoạn rồi , lần sau không hiện lên các công đoạn thừa không cần đến nữa sẽ ẩn đi các công đoạn liên quan trừ khi click để giống như tạo công đoạn đã ẩn vao tránh nhìn nhầm lẫn

## Hiện tại

- App chỉ tắt được công đoạn cho **cả shop** (Cài đặt công đoạn).
- Từng mã hàng không có danh sách công đoạn riêng. Mã không qua in, thêu hay giặt vẫn thấy đủ các công đoạn đó khi khai giá thành và khi giao hàng.

## Sau khi đổi

1. Mỗi mã hàng có danh sách công đoạn của mình. Khai ở màn giá thành của mã, chỉ cần tích một lần. Cắt và Hoàn thiện luôn có.
2. Khai rồi thì ở màn giá thành và ở bước chọn nơi giao hàng của mã đó chỉ hiện công đoạn đã tích.
3. Cuối danh sách có nút "+ Công đoạn đã ẩn (2)". Bấm vào thì hiện ra để chọn. Dùng công đoạn nào thì app thêm công đoạn đó vào danh sách của mã.
4. Mã cũ chưa khai: app gợi ý sẵn theo các công đoạn mã đó đã từng qua và đã có giá công. Mã chưa từng sản xuất thì hiện đủ cho tới khi khai.
5. Một phiếu có nhiều mã thì hiện công đoạn của tất cả các mã trong phiếu.
6. **Không ẩn công đoạn còn liên quan tới số liệu:** đang cầm hàng của mã đó hoặc đã có giá công lớn hơn 0 thì luôn hiện.
7. Cài đặt tắt công đoạn cho cả shop giữ như cũ và được ưu tiên trước.

## Ảnh hưởng số liệu

Không có. Chỉ đổi cái gì hiện trên màn hình. Giá thành, tiền công, số xưởng đang giữ tính như cũ.

## Điều kiện nghiệm thu

1. Mã A tích Cắt, May, Hoàn thiện: giao hàng từ Cắt chỉ hiện nhà may, không hiện In thêu, Giặt.
2. Bấm "+ Công đoạn đã ẩn", chọn Giặt và lưu phiếu: lần sau mã A có Giặt.
3. Mã A đang có 20 cái ở Giặt, bỏ tích Giặt: vẫn hiện Giặt cho tới khi hết hàng.
4. Giá thành của mọi mã trước và sau khi cập nhật bằng nhau.
5. Mã B không bị ảnh hưởng khi đổi công đoạn của mã A.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Ẩn hay cấm | Chỉ ẩn, vẫn mở ra dùng được | Khách nói "trừ khi click" |
| Ai khai được | Người có quyền sửa giá thành hoặc sản xuất như hiện nay | Không thêm quyền mới |

## Đã làm (23/12/2026)

- Form mã hàng, khung giá gia công có hàng ô **Công đoạn của mã này** (Cắt, Hoàn thiện luôn có). Bỏ tích thì ẩn ô giá của công đoạn đó, trừ khi ô đó đã có giá. Lưu vào trường `stages` của mã.
- Phiếu sản xuất, phần Chuyển đến: mã đã khai chỉ hiện công đoạn đã tích. Công đoạn kế tiếp bị bỏ thì lấy công đoạn đang bật sau nó. Cuối danh sách có nút "+ Công đoạn đã ẩn (N)".
- Công đoạn đang cầm hàng của mã, có giá công, hoặc có nơi đã tích trên phiếu thì luôn hiện. Lưu phiếu giao sang công đoạn chưa tích thì app thêm công đoạn đó vào mã.
- Mã mới thêm vào phiếu thì danh sách nơi nhận vẽ lại theo mã.
- Mã nguồn: `local/congdoan.mjs` (test `test/congdoan.test.mjs`), `local/kamy-congdoan.js`, nhóm `cong_doan` trong `HTML_FIXES`, `local/rightcheck.mjs`, `local/guard.mjs` (`stages` là trường tự cập nhật). Testcase giao diện CGD-01 đến CGD-04.

## Tự chốt thêm

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Mã cũ chưa khai | Form tích sẵn công đoạn mã đã từng qua; phiếu sản xuất vẫn hiện đủ cho tới khi khai | Mã đang làm lần đầu chưa từng qua công đoạn kế tiếp; nếu ẩn theo lịch sử thì nhà may trả hàng sẽ không thấy Giặt |
| Mở form mà không đổi ô công đoạn | Lưu mã vẫn để là chưa khai | Không tự biến mọi mã cũ thành "đã khai" chỉ vì sửa giá |
| Thêm công đoạn khi lưu phiếu | Không cần quyền sửa mã, không hỏi mật mã | Chỉ đổi cái hiện trên màn hình, người sản xuất thường không có quyền sửa mã |
