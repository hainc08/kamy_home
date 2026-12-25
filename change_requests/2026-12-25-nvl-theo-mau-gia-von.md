# CR-053: NVL khai riêng theo màu bị rơi khỏi giá vốn

- Ngày yêu cầu: 25/12/2026 (lỗi có sẵn trong app gốc, phát hiện lúc soát CR-045)
- Người yêu cầu: chủ dự án
- Trạng thái dev: Đã merge vào dev — commit 33181a3, ngày 25/12/2026

## Yêu cầu (nguyên văn)

> okie sửa luôn hai lỗi đó đi nhé

Hai lỗi đã báo trước đó:

1. Mã đã có phiếu cắt thật thì NVL khai riêng theo màu không được tính vào giá vốn.
2. Bấm Lưu ở màn Giá thành thì phần NVL khai riêng theo màu bị mất.

## Nguyên nhân

1. Khi mã có phiếu cắt thật, app cộng lại tiền NVL từ danh sách chung để thay vải khai bằng vải thực tế, nên bỏ mất phần theo màu đã cộng trước đó.
2. Màn Giá thành dựng bản ghi định mức mới lúc lưu mà không chép phần theo màu.

## Đã đổi

- Giá vốn mã đã cắt = vải thực tế + NVL chung + NVL theo màu (trung bình các màu) + công + chi phí khác. Mã chưa cắt vẫn tính như cũ.
- Lưu Giá thành giữ nguyên phần theo màu. Số xem trước khớp số sau khi lưu.
- Màn Giá thành có thêm dòng "trong đó tiêu hao theo màu" để thấy phần này.
- Nhóm HTML_FIXES `nvl_theo_mau` trong `local/server.mjs`.

## Ảnh hưởng số liệu

- Giá vốn của mã đã cắt và có khai NVL theo màu **tăng lên** đúng bằng phần bị thiếu, kéo theo giá trị hàng tồn của mã đó. App tự cập nhật khi người có quyền mở app hoặc lưu giá thành.
- Hàng đã bán giữ giá vốn lúc bán, lãi cũ không đổi.
- Tiền đền một cái (BR-SX-10) tính từ giá thành nên phiếu đền lập sau này cũng tăng theo; phiếu đền cũ giữ nguyên.
- Phần theo màu đã mất do bấm Lưu trước đây **không tự có lại**, phải khai lại ở Sửa mã.

## Đã kiểm

- Giao diện VM-06 (mã đã cắt), VM-07 (mã chưa cắt): lỗi trước khi sửa, đạt sau khi sửa.

## Sửa thêm hai lỗi cùng loại

> okie sửa luôn đi, test xong thì đẩy lên dev nhé

1. **Người cắt tự báo xong phiếu** (CR-011) không trừ kho NVL theo màu vì dữ liệu gửi cho máy người cắt thiếu phần này. Nay gửi kèm (chỉ mã NVL và số lượng, không có giá), trừ kho giống hệt thủ kho báo. Phiếu đã báo trước đây **không trừ bù**, tồn hiện tại giữ nguyên.
2. **Đổi quy đổi đơn vị của NVL** nay tính lại cả định mức theo màu, giá thành không đổi. Định mức theo màu đã sai do lần đổi đơn vị trước đây phải sửa lại bằng tay ở Sửa mã.

Đã kiểm: NG-02b (so từng trường với thủ kho báo), VM-08; cả hai lỗi trước khi sửa, đạt sau khi sửa.
