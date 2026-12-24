# CR-002: Khôi phục lệnh ghim và nút đính kèm ảnh, file ở các ô tìm kiếm

- Ngày yêu cầu: 19/12/2026
- Người yêu cầu: chủ dự án
- Commit demo: 5f14d8a
- Spec đã chốt: Rồi (24/12/2026, `docs/spec/06` BR-AI-04)
- Trạng thái dev: Đã merge vào dev — commit f29f121, ngày 19/12/2026; đã lên trang dev

## Yêu cầu (nguyên văn)

> Lệnh gim câu lệnh cũ đã mất khôi phục lại cái tính năng gim này ở giao diện tìm kiếm chính
>
> Ở các ô tim kiếm toàn khu vực đang mất biểu tượng click vào để dán ảnh, file, bổ sung lại, kiểm tra lại đã

## Nguyên nhân

Hai tính năng không bị xóa. App tự ẩn chúng khi không có AI, mà bản chạy ngoài claude.ai chưa bật AI (`sample` = null).

## Đã đổi

- Lệnh ghim và nút ✏️ Chỉnh lệnh ghim hiện lại dưới ô tìm kiếm chính; nút đính kèm (dấu +) hiện lại ở mọi ô có nút này trong bản gốc.
- Gửi file hoặc lệnh ghim mà app không tự xử lý được: mở bảng "Nhờ app AI khác đọc giúp" có sẵn của app (chép lệnh và ảnh sang ChatGPT, Gemini…, dán kết quả về, kiểm tra rồi mới lưu). Không gọi AI trả phí.
- Chữ gõ tay chạy như trước, không bị đẩy sang AI.
- Ô ở form tạo, sửa mã đi chung đường với ô tìm kiếm chính để bảng có ảnh và chỗ dán kết quả.
- Người không có quyền `x_ai` vẫn không thấy lệnh ghim và nút đính kèm (giữ điều kiện của bản gốc).
- File: `local/kamy-shim.js` (dịch vụ `sample_tay`), `local/server.mjs` (nhóm HTML_FIXES `ai_tat_van_hien`), `local/kamy-patch.js`, `test/server.test.mjs`, `AGENTS.md`.

## Đã kiểm

- `npm test` 15/15; `index.html` giống `ref/kamyhome-index.txt`.
- Trình duyệt ở 375px và 1440px: thêm, sửa, đổi thứ tự, bỏ, lưu lệnh ghim, tải lại trang còn nguyên; gắn file, gửi ở đủ 17 ô; dán JSON tạo mã mở đúng form điền sẵn, chưa tự lưu; không có lỗi console.
- So với bản cũ: 30 tình huống gõ tìm kiếm, lệnh và 4 tình huống thêm mã trong phiếu cho kết quả giống hệt.
- Chưa thử riêng: tài khoản không có quyền `x_ai` (bản demo vào thẳng quyền chủ shop).

## Còn lại / ghi chú

- App chưa tự đọc ảnh, file. Muốn tự đọc phải bật AI thật (cần khóa API trả phí và nên có đăng nhập trước).
- Lệnh ghim lưu trên từng máy, từng địa chỉ web: lệnh đã ghim trên claude.ai phải nhập lại.
- Ô thêm mã trong phiếu và ô hỏi đáp: bảng chỉ chép được lệnh chữ, không kèm ảnh và không có chỗ dán kết quả về (giới hạn của bản gốc).
