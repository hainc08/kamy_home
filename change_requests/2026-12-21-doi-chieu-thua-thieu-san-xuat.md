# CR-018: Đối chiếu thừa, thiếu từ lúc cắt đến khi nhập kho, chọn nơi chịu trách nhiệm

- Ngày yêu cầu: 21/12/2026 (phần sau của yêu cầu khách đánh số "16"; số này không phải CR-016 của dự án)
- Người yêu cầu: khách hàng (chủ dự án chuyển lại)
- Spec đã chốt: Rồi, `docs/spec/03` mục 3.3, `docs/spec/07`
- Trạng thái dev: Chưa merge vào dev. Đã code 24/12/2026, chủ dự án đã duyệt nội dung 21/12/2026
- Liên quan: CR-017 (phần đầu của cùng yêu cầu), CR-011 (người cắt), CR-006 (tồn đầu kỳ ở các công đoạn), CR-007 (số hàng ở từng công đoạn), CR-005 (mật mã, lý do)

## Yêu cầu (nguyên văn)

> Hàng đã cắt ra giao đi các cộng đoạn nếu có thiếu hay thừa vẫn làm bình thường nhưng đến công đoạn nhập vào hàng chính phẩm sau khi cộng tất cả số lượng nhập , hao hụt, thừa .... đều sẽ cộng trừ phù hợp vào các phiếu đã giao đi các công đoạn đều được cộng trừ phù hợp nếu có phát sình từ lúc sinh ra mã hàng,  ví dụ đã cắt 100 cái, giao đi đến công đoạn nào nào đầu tiên nếu phát sinh trả hàng thừa thiếu sẽ cộng trừ phù hợp cho công đoạn đầu, lối tiếp như thế cho đến lúc nhập vào khâu hoàn thiện  cuối cùng, nếu có phát sinh thiếu mất hay hỏng sẽ điền và ô đã có sẵn sau khi tạo xong đơn sẽ hiện ra bảng danh sách các nhà cung cấp liên quan đến quy trình tạo ra sản phẩm đó, nếu thừa hay thiếu hỏng mất hàng đều hiện bảng đó để lựa chọn xem nhà nào làm mất hỏng hay thừa để bù trừ số lượng và công nợ cho lịch sử đơn hàng đó, nếu thừa thì bù số lượng cho công đoạn phía trước có liên quan, nếu thiếu sẽ cập nhập đẩy đủ 1 danh sách gọn gàng dễ nhỉ ở phần công nợ của các nhà gia công, cũng như thợ cắt

## Đã có và còn thiếu

| Việc | Hiện tại | Cần làm |
| --- | --- | --- |
| Thừa, thiếu ở từng công đoạn vẫn làm tiếp được | Đã có: chỉ cảnh báo, vẫn lưu | Giữ nguyên |
| Ô ghi thiếu, hỏng và ô thừa | Đã có: "Hao hụt, hàng lỗi", "Thừa hàng" | Giữ nguyên |
| Trừ tiền đền | Chỉ trừ được cho **nơi đang trả hàng**. Hoàn thiện phát hiện thiếu do nhà may thì chỉ bỏ tích được, không chuyển sang nhà may | Chọn được đúng nơi làm mất, hỏng |
| Hàng thừa | Cộng hết cho nơi đang trả hàng | Chọn được nơi phía trước để bù số lượng |
| Thợ cắt | Không có khoản đền | Chọn được thợ cắt |
| Danh sách thừa, thiếu, đền | Nằm rải trong sổ của từng nơi | Một danh sách chung ở phần công nợ |
| Hàng **mất** ở hoàn thiện | Đang tính như hàng hỏng còn giữ: thử mất 5 cái thì kho chờ thanh lý tăng 5 cái, bán được | Tách Hỏng và Mất |

## Quy tắc

### A. Ở các công đoạn giữa

Giữ như hiện nay, kể cả ô trừ đền cho nơi đang trả hàng. Khoản nào đã trừ ở đây thì cuối cùng **không hỏi và không trừ lần nữa**.

### B. Bảng đối chiếu khi nhập kho

1. Lưu phiếu hoàn thiện nhập kho có dòng thiếu, hỏng hoặc thừa thì tự mở bảng đối chiếu. Phiếu nhập kho đã lưu xong, tồn kho không phải chờ bảng này.
2. Mỗi mã, mỗi màu có một thẻ: đã cắt bao nhiêu, từng nơi đã nhận, đã trả, báo hỏng, báo thừa, đang giữ bao nhiêu, đã nhập kho bao nhiêu, và số còn lệch.
3. Dưới đó là các nơi **đã từng giữ** mã và màu này, từ thợ cắt đến hoàn thiện. Nơi có số nhận và trả lệch nhau thì ghi rõ để dễ nhận ra. App chỉ gợi ý, người dùng chọn.
4. Một số lệch chia được cho nhiều nơi, ví dụ thiếu 5: nhà may 3, giặt 2. Có thêm lựa chọn **"Shop chịu"**. Tổng phải bằng số lệch thì mới lưu.
5. Với hàng thiếu, chọn **Hỏng** (còn hàng, vào kho chờ thanh lý) hoặc **Mất** (không còn hàng, không vào kho chờ thanh lý).
6. Chưa rõ ai làm mất thì bấm **"Để sau"**. Khoản đó nằm ở danh sách với chữ "Chưa xác định", trang Bàn giao nhắc số khoản đang chờ.

### C. Hàng thiếu, hỏng

1. Nơi được chọn bị trừ công nợ: **giá trị cái đó trước khi tới tay họ** (vải, NVL, công các nơi trước) **cộng tiền công họ đã nhận cho cái đó**. Tổng này bằng đúng số họ mất nếu báo ngay lúc trả hàng: không được công và bị trừ đền như app đang tính.
2. Thợ cắt bị trừ tiền vải và NVL của cái đó.
3. Công của các nơi làm sau nơi có lỗi: shop chịu, không cộng vào khoản đền.
4. Số tiền tự điền, người có quyền trả công sửa được trước khi lưu, ghi lý do nếu sửa.
5. Mã chưa có giá thành: vẫn ghi số lượng và nơi chịu, tiền để "Chưa có giá thành", điền sau.

### D. Hàng thừa

1. Chọn nơi phía trước để bù. Nơi đó đang giữ hàng (nhận 100, mới trả 90) thì số đang giữ giảm đúng số thừa.
2. Nơi đó đã báo thiếu và bị trừ đền thì **hoàn lại** khoản đền theo đúng giá đã trừ, tối đa bằng số đã trừ.
3. Tiền công của số thừa cho nơi được bù tự điền theo giá công của phiếu, bỏ trống được. App chỉ cộng một lần.
4. Không nơi nào nhận thì ghi như hiện nay: thừa ở hoàn thiện.

### E. Danh sách ở phần công nợ

1. Mục **"Thừa, thiếu, đền"** trong công nợ gia công: ngày, mã, màu, thiếu/hỏng/mất/thừa, số lượng, số tiền, phiếu gốc, trạng thái (Chưa xác định, Đã trừ, Đã hoàn, Shop chịu).
2. Lọc theo từng nơi, từng thợ cắt, theo ngày, theo mã. Có dòng tổng số cái và tổng tiền. Cùng danh sách này hiện trong sổ của từng nơi.
3. Trên điện thoại mỗi khoản là một dòng gọn, bấm vào mới mở chi tiết.

### F. Thợ cắt có sổ công nợ

Mỗi tài khoản Nhân viên cắt gắn với một dòng trong danh sách tổ cắt; chưa có thì app tạo. Công nợ thợ cắt dùng cùng sổ với các nhà gia công. Phiếu cũ không biết ai cắt thì chọn thợ cắt bằng tay. Thợ cắt không tự xem được số tiền này ở trang việc của họ (giữ nguyên tắc của CR-003).

### G. Sửa, xóa, quyền

1. Chọn nơi chịu và lưu tiền cần quyền trả công và quyền sửa sản xuất. Người không có quyền vẫn nhập kho được, khoản lệch vào "Chưa xác định".
2. Đổi nơi chịu sau khi lưu: có mật mã, lý do; khoản cũ được bỏ và khoản mới ghi cùng một lúc.
3. Xóa phiếu nhập kho thì các khoản đền, hoàn, bù số lượng của phiếu đó cũng được bỏ.
4. Server ghi tất cả thay đổi của một lần đối chiếu trọn vẹn, bấm hai lần chỉ ghi một lần.

## Ví dụ

Một cái áo: vải và NVL 60.000, in 5.000, may 15.000, giặt 4.000. Cắt 100, hoàn thiện nhập kho 95, thiếu 5. Chọn nhà may mất 3, giặt hỏng 2.

| Nơi | Cách tính một cái | Số cái | Trừ công nợ |
| --- | --- | --- | --- |
| Nhà may | 60.000 + 5.000 + công may 15.000 = 80.000 | 3 | 240.000 |
| Giặt | 60.000 + 5.000 + 15.000 + công giặt 4.000 = 84.000 | 2 | 168.000 |

Kho chính tăng 95. Kho chờ thanh lý tăng 2, không phải 5.

## Ảnh hưởng số liệu

- Công thức số đang giữ, tiền công và công nợ gia công **không đổi**. Bù số lượng là một phiếu chuyển từ nơi được chọn về hoàn thiện; khoản đền và hoàn dùng loại "trừ đền" app đang có, không tính vào tồn quỹ.
- **Có một điểm đổi:** hàng ghi "Mất" không còn vào kho chờ thanh lý. Chỉ áp dụng cho phiếu mới, phiếu cũ giữ nguyên.
- App tự bỏ các khoản đền có phiếu gốc đã bị xóa sau 60 giây. Khoản đền mới phải gắn đúng phiếu gốc, có ca kiểm riêng.

## Giới hạn cần biết

App theo dõi hàng theo **mã và màu**, không theo từng đợt cắt. Hai đợt cắt cùng mã, cùng màu chạy song song thì bảng đối chiếu hiện số gộp, kèm danh sách phiếu theo ngày để người dùng tự nhận ra đợt nào.

## Điều kiện nghiệm thu

1. Làm đúng ví dụ trên: công nợ, tồn kho, kho chờ thanh lý khớp từng số.
2. Nhà may trả 95/100 và đã bị trừ đền 5 ở công đoạn may, hoàn thiện nhập đủ 95: không mở bảng, không trừ thêm.
3. Nhà may trả 90/100, 10 cái chưa rõ. Hoàn thiện đếm được 93, chọn bù thừa 3 cho nhà may: nhà may còn giữ 7, hoàn thiện giữ 0, kho tăng 93.
4. Nhà may đã bị trừ đền 5, sau đó tìm thấy 2 cái: hoàn lại đúng tiền của 2 cái.
5. Chia thiếu 5 thành 3 và 1: chưa lưu được, báo còn 1 cái chưa chọn.
6. Bấm "Để sau": kho đã nhập, khoản lệch nằm ở "Chưa xác định", xử lý sau ra cùng kết quả.
7. Xóa phiếu nhập kho: công nợ và số đang giữ của mọi nơi trở về như trước.
8. Người không có quyền trả công gửi thẳng khoản đền lên server: bị từ chối.
9. Danh sách, bảng đối chiếu xem được trên điện thoại 360, không vuốt ngang.

## Đã tự chốt, không hỏi khách

| Điểm | Đã chọn | Vì sao |
| --- | --- | --- |
| Mức đền | Giá trị trước công đoạn đó + công của chính nơi đó | Bằng cách app đang tính khi báo ngay lúc trả hàng, phát hiện sớm hay muộn đều ra một số |
| Công các nơi làm sau | Shop chịu | Quy tắc đền hiện có không tính phần này |
| Chưa biết ai làm mất | "Để sau", không chặn nhập kho | Khách viết "vẫn làm bình thường" |
| Không ai có lỗi | "Shop chịu" | App đang cho bỏ tích khi lỗi do vải |
| Danh sách "nhà cung cấp" | Các nơi gia công và thợ cắt đã giữ hàng, không gồm người bán vải | Khách nói cập nhật ở công nợ nhà gia công và thợ cắt |

## Tự chốt khi code (24/12/2026)

- Chỉ phiếu nhập kho lưu từ bản này trở đi mới bị hỏi; phiếu cũ giữ nguyên.
- Ô "Trừ đền" trên phiếu hoàn thiện bỏ đi, thay bằng bảng đối chiếu. Các công đoạn giữa giữ ô này.
- Lời nhắc khoản chưa xác định đặt ở cả trang chủ và trang Bàn giao.
- Hàng Hỏng đã bán thanh lý rồi thì không đổi sang Mất được nữa.
- Khoản đền đã được hoàn ở phiếu sau thì phải sửa phiếu sau trước.

## Ngoài phạm vi

Đền của người bán vải; trừ lương nhân viên; theo dõi hàng theo từng đợt cắt.
