# CR-094: Câu bot chưa trả lời được, báo nhân viên khi khách để lại số

- Ngày yêu cầu: 31/12/2026
- Người yêu cầu: chủ dự án
- Spec đã chốt: Rồi (31/12/2026, `docs/spec/06-he-thong.md` BR-BCF-14, BR-BCF-15)
- Trạng thái dev: Đã merge vào dev — commit 58bcc36, ngày 31/12/2026

## Yêu cầu (nguyên văn)

> phần admin tôi có nên quản lý các câu hỏi và trả lời không nhỉ

> okie push đi rồi làm tiếp hai phần đó

Hai phần đã đề xuất và được đồng ý: danh sách "Câu bot chưa trả lời được" trong admin; báo nhân viên ngay khi khách để lại số điện thoại.

## Đã đổi

- Cài đặt → Bot Zalo có mục **Câu bot chưa trả lời được**, câu nhiều người hỏi đứng trước. Trả lời: câu hỏi xuống mục Hỏi đáp, điền rồi Lưu thì rời danh sách, bot dùng sau khoảng một phút. Bỏ qua: xóa khỏi danh sách, khách hỏi lại thì hiện lại. Khung ở Cài đặt ghi số câu đang chờ.
- Bot gửi câu hỏi về app (`POST /api/bot/cauhoi`) sau khi đã trả lời khách. Không gửi câu mặc cả, báo hàng lỗi, đòi gặp nhân viên, tin có số điện thoại.
- Khách để lại số: nhân viên nhận tin có tên, số, nhu cầu, lệnh trả lời. AI quên lưu thì code tự lưu và báo. Cùng số, cùng nhu cầu thì chỉ báo một lần.

## Đã kiểm

- `npm test` 776/776; `pytest` 188/188, gồm TH-11, TH-12 nối app thật; ca giao diện `BZ-` 11/11 trên cả giao diện cũ và mới.
- AI thật với khách ảo: khách để lại số 3/3 lần nhân viên nhận tin; câu thiếu thông tin vào đúng danh sách. Chưa thử trên Zalo thật.

## Còn lại / ghi chú

- App không giữ tên, số điện thoại, mã chat của khách; số điện thoại lẫn trong câu bị che. Tối đa 200 câu, đầy thì bỏ câu ít người hỏi và cũ nhất.
- Câu giống nghĩa nhưng khác chữ ("ship Lào không", "gửi sang Lào được không") là hai dòng.
- App tắt đúng lúc bot gửi thì câu đó không vào danh sách; nhân viên vẫn nhận tin trên Zalo.
- AI có lúc tự suy từ thông tin shop: đã ghi "toàn quốc" thì một lần bot trả lời luôn là không ship Lào, nên câu đó không vào danh sách.

## Sửa sau khi thử trên Zalo thật, 31/12/2026

**Trạng thái dev**: Đã merge vào dev — commit 2613661, ngày 31/12/2026

Yêu cầu, nguyên văn: "tôi đã lưu câu trả lời tuy nhiên khi hỏi lại vẫn ko nhận được câu trả lời", "bị trùng câu hỏi".

- Bot tải cài đặt mỗi phút, khách hỏi trước lúc tải thì bot vẫn trả lời theo bản cũ và ghi câu đó vào danh sách lần nữa. Nay có tin nhắn thì bot hỏi lại app ngay (bản đang giữ cũ hơn 5 giây).
- Câu đã có trong hỏi đáp đang dùng không hiện ở danh sách nữa; bấm Trả lời một câu đã có thì mở câu cũ; lưu hai câu hỏi trùng thì báo.
- Luật: BR-BCF-17. Test: BZ-13, `test/botcf.test.mjs`, `zalo_bot/test_bot.py`.
