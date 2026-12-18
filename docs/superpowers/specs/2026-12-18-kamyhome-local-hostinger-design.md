# Kamyhome chạy ngoài claude.ai (local → Hostinger, MySQL) – thiết kế

Ngày: 18/12/2026. Nguồn: `docs/data/kamyhome-spec-trien-khai.md` (spec của khách), `index.html` (prototype artifact, giữ nguyên byte), dự án mẫu `C:\Users\Admin\work\kamyvai-web` (stack đã chạy thật cho app Kamy vải).

## Mục đích

Khách đã làm kamyhome dưới dạng prototype artifact trên Claude mobile. Cần dựng lại để chạy hoàn chỉnh trên máy (local) rồi đưa lên Hostinger, dữ liệu trong MySQL. Hành vi app phải giống hệt bản khách đã dùng và duyệt.

## Mục tiêu / không làm / thất bại nếu

- **Mục tiêu:** mở `http://127.0.0.1:8091` chạy đủ các màn của kamyhome: lưu dữ liệu vào MySQL, đăng nhập, ảnh, cập nhật thời gian thực giữa nhiều máy, tải PDF/Excel, giọng nói. Nạp được file "Tải toàn bộ dữ liệu (JSON)" của khách. Deploy lên Hostinger theo đúng cách đang làm với kamyvai.
- **Không làm (đợt này):** viết lại giao diện; chuyển logic tồn kho, giá vốn FIFO, công nợ lên server; tách bảng quan hệ; kiểm 31 quyền chi tiết ở server (hướng B trong spec).
- **Thất bại nếu:** phải sửa nội dung `index.html` gốc; số liệu (tồn, công nợ, lãi lỗ) khác bản trên claude.ai khi cùng dữ liệu; mất dữ liệu khi ghi đồng thời từ hai máy.

## Cách làm đã chọn (Approaches)

1. **Shim `window.claude` + server Node + MySQL dạng bảng tài liệu (đã chọn).** Dùng lại stack kamyvai-web. Nhanh, giữ đúng 100% hành vi. Đánh đổi: logic và phần lớn phân quyền vẫn ở trình duyệt.
2. Viết lại toàn bộ (frontend module, MySQL quan hệ, logic ở server): bền nhất nhưng hàng tháng công, dễ lệch số. Không chọn đợt này.
3. Cách 1 rồi chuyển dần sang 2: là hướng đi tiếp sau này. Thiết kế đợt này không chặn đường đó (bảng `docs` giữ `id` cũ).

Người dùng chọn: **cách 1, dùng lại stack kamyvai-web**.

## Stack (theo kamyvai-web)

- Node.js ≥ 20, ES module, `node:http` thuần, phụ thuộc duy nhất `mysql2`.
- MySQL 8.4 qua Docker Compose ở local; Hostinger dùng MySQL của hosting (biến `DB_*`).
- Dự phòng lưu file JSON (`KAMY_DB=file`) khi không có MySQL.
- Realtime: Server-Sent Events `/api/events` (snapshot đầu + từng thay đổi).

## Cấu trúc thư mục

```
kamy_home/
├─ index.html              prototype gốc, KHÔNG sửa (server tự chèn shim khi phục vụ)
├─ ref/kamyhome-index.txt  bản gốc để đối chiếu
├─ package.json            "start": "node local/server.mjs"
├─ local/
│  ├─ server.mjs           chép từ kamyvai, đổi tên/cổng/cookie, thêm API mới
│  ├─ store.mjs            chép nguyên từ kamyvai
│  ├─ kamy-shim.js         chép từ kamyvai, bổ sung phần thiếu (dưới)
│  ├─ mysql-init/01-schema.sql   chép nguyên (docs, users, sessions, meta)
│  ├─ docker-compose.yml, .env.example, config.json, chay-kamy.bat
│  └─ import-json.mjs      MỚI: nạp file Tải toàn bộ dữ liệu vào bảng docs
└─ docs/
```

## Phần khác so với kamyvai (lấy từ code kamyhome)

Shim (`kamy-shim.js`):

| Thiếu | Kamyhome dùng ở | Làm |
| --- | --- | --- |
| `doc.set(data, {merge:true})` | lớp `liveDb` | trộn nông vào bản ghi cũ ở server |
| `doc.update(obj)` | 69 chỗ, khóa phẳng (không có đường dẫn có dấu chấm, không có FieldValue) | trộn nông; bản ghi chưa có thì báo lỗi `not-found` như Firestore |
| `collection.add(data)` | 16 chỗ (lớp `liveDb` cũng gọi `collection.doc()` không tham số) | sinh id, `set`, trả về docRef |
| `doc.acquire({holder, ttlMs})` | ghi tồn kho (dòng ~1734); app tự chịu được khi không có | khóa ngắn ở server, trả `{acquired}` |
| `user.profiles(ids)` | danh sách nhân viên (dòng ~3059) | API `/api/profiles` trả `{uid:{name,email}}` |
| `assets.delete(id)` | xóa file sao lưu | API xóa file trong `data/assets` |
| `sample(messages, opts)`, `sample.json(prompt, opts)` | AI ở ô tìm kiếm, điền phiếu, Hỏi AI, dịch | xem mục AI |

Merge và update làm **ở server** (đọc bản trong bộ nhớ, trộn, ghi, phát cho máy khác), để hai máy cùng sửa một bản ghi không ghi đè nhau. Các lệnh ghi đi qua hàng đợi tuần tự sẵn có trong `store.mjs`.

Server (`server.mjs`): đổi tên hiển thị "Kamyhome", cổng mặc định 8091 (tránh đụng kamyvai 8090), cookie `kamyhome_sid`. Bỏ phần theme riêng của kamyvai (`theme-vai.css`). Thêm `/api/update`, `/api/acquire`, `/api/profiles`, `/api/assets/delete`, `/api/ai`. Quyền: giữ `canRead`/`canWrite` của kamyvai, cộng 7 quy tắc trong spec mục 5 (`backups`, `secure` chỉ chủ đọc ghi; `pin` mọi người đọc, chủ ghi; `staff`, `invites` chỉ quản trị ghi; `members/{uid}` tự ghi).

Ảnh: id dạng `local/<tên file>`, xem qua `/_blob/{id}` như cũ. Ảnh cũ trên claude.ai chưa tải về được (spec mục 6) nên app hiện ô trống cho các ảnh đó.

## AI (quyết định của tôi, sửa được)

`/api/ai` trên server gọi Claude API khi có biến `ANTHROPIC_API_KEY`, hỗ trợ trả chữ dạng stream (`onText({text})` nhận toàn bộ chữ tính đến lúc đó, không phải từng mẩu; dạng trả về cuối cùng đối chiếu theo chỗ gọi trong `index.html`), ảnh đính kèm, `modelTier` quick/default, và `sample.json`. Không có khóa thì shim trả `sample = null`: app tự ẩn nút AI, vẫn dùng tay đủ. Phần gọi công cụ (`tools`, ví dụ danh sách bài hát) chạy vòng lặp ở trình duyệt. Làm AI **sau cùng**, các phần khác không phụ thuộc vào nó.

## Dữ liệu cũ

`local/import-json.mjs <file.json>`: đọc `cols` trong file Tải toàn bộ dữ liệu, ghi vào bảng `docs` giữ nguyên `id`, in so sánh với `counts`. Bỏ qua `secure`, `pin` (đặt lại trên web mới). Uid Claude cũ không đăng nhập được: chủ đăng ký email mới, nhân viên mời lại (ánh xạ uid để sau).

## Chạy và deploy

- Local: `cd local && docker compose up -d` → `npm install` → `npm start`. Hoặc `KAMY_DB=file npm start` không cần Docker.
- Hostinger: website Node.js, MySQL của hosting, biến `DB_*`, `PORT`, `OWNER_EMAILS`, `KAMY_SIGNUP=invite`, `KAMY_DATA_DIR` (thư mục ảnh ngoài thư mục code), tùy chọn `ANTHROPIC_API_KEY`. Có thể bật bản demo cho khách xem với `KAMY_AUTH=none` + `KAMY_NOINDEX=1`. Tên miền chốt khi deploy.
- Link `https://claude.ai/artifact/...` ghi cứng trong thư mời và Excel: giữ nguyên đợt này (không sửa `index.html`), ghi vào danh sách việc sau.

## Kiểm tra xong

Chạy local với MySQL, đăng nhập chủ, rồi làm một vòng: tạo mã có màu/size + ảnh → phiếu nhập → bán → thu tiền → xem công nợ, báo cáo → sửa và hủy phiếu → khôi phục từ nhật ký → sao lưu, khôi phục. Mở 2 trình duyệt thấy cập nhật tức thì. Tắt bật server, dữ liệu còn. Nạp thử một file JSON mẫu (nếu khách gửi) và so `counts`.

## Để người làm tự quyết

Cách chia commit; nội dung `.env.example`; giao diện form đăng nhập (đổi tên, màu theo kamyhome #d81b60); thời gian hết hạn khóa `acquire` (mặc định theo `ttlMs`).
