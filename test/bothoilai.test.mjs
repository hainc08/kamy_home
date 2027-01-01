// Khách hỏi chưa rõ: tìm mã gần giống để hỏi lại (CR-121). Dữ liệu bịa.
import test from "node:test";
import assert from "node:assert/strict";
import { traHang, traHangBot } from "../local/bot.mjs";
import * as L from "../local/botluat.mjs";
import { dung, noi, tool, baoNv, STAFF, KHACH } from "./zalo-gia.mjs";

const eq = assert.deepEqual, P = (code, name, o = {}) => ({ code, name, price: 185000, priceW: 111000, cost: 91234, colors: ["Đen", "Trắng"], sizes: ["S"], stock: { "Đen__S": 573 }, ...o });
const DB = (...L) => ({ products: Object.fromEntries(L.map((p) => [p.code, p])) }), db = DB(P("7732", "Quần jean ống rộng"), P("7741", "Quần kaki"), P("A01", "Áo thun"), P("0301", "Váy hoa"), P("7733", "Mã đã dừng", { stop: true }));
const gan = (ma) => traHangBot(db, { ma }).gan?.map((x) => x.ma);
test("gõ thiếu, thừa, đảo, sai một ký tự thì ra mã gần giống", () => { for (const m of ["773", "77322", "7723", "7735", " 77 3"]) assert.ok(gan(m)?.includes("7732"), m); eq(gan("0310"), ["0301"]); eq(gan("a1"), undefined); eq(gan("a02"), ["A01"]); });
test("mã khác hẳn, quá ngắn, mã đã dừng bán thì không gợi ý", () => { eq(gan("9999"), undefined); eq(gan("7"), undefined); assert.ok(!gan("7734").includes("7733")); });
test("có đúng mã thì không gợi ý; tối đa 3 mã; không lộ giá, số tồn", () => {
  eq(gan("7732"), undefined); const x = traHangBot(DB(...["1231", "1232", "1233", "1235", "1236"].map((c) => P(c, "Áo " + c))), { ma: "1234" }); eq(x.gan.length, 3);
  eq(Object.keys(x.gan[0]), ["ma", "ten"]); assert.ok(!/185000|111000|91234|573/.test(JSON.stringify(x)));
});
test("khách gõ mã vào ô từ khóa cũng gợi ý; từ khóa chữ thì không", () => { eq(traHangBot(db, { tim: "7723" }).gan?.[0].ma, "7732"); eq(traHangBot(db, { tim: "mũ len" }), { items: [], them: false }); });
test("tìm theo tên kèm màu", () => { eq(traHangBot(db, { tim: "áo trắng" }).items.map((x) => x.ma), ["A01"]); eq(traHangBot(db, { tim: "áo đỏ" }).items, []); eq(traHang(db, { tim: "áo trắng" }).items, [], "API cho bot Python giữ nguyên"); });

const GAN = { items: [], them: false, gan: [{ ma: "7732", ten: "Quần jean ống rộng" }] }, HOI = "Dạ em chưa thấy mã 773, anh/chị hỏi mã 7732 Quần jean ống rộng phải không ạ?";
const ca = (ten, fn) => test(ten, async () => { const s = dung(); s.hang = GAN; await fn(s); });
ca("có mã gần giống mà AI đòi báo nhân viên ngay thì chặn, bắt hỏi lại khách", async (s) => { s.ai = [tool("tra_hang", { ma: "773" }), baoNv("không thấy mã 773"), noi(HOI)]; await s.nhan("mã 773 giá nhiêu"); eq(s.toi(KHACH), [HOI]); eq(s.toi(STAFF), []); eq(s.cauHoi, []); eq(s.ketQua(), L.CHUA_BAO_GAN); });
ca("đã hỏi lại mà khách nói không phải thì cho báo nhân viên", async (s) => {
  s.ai = [tool("tra_hang", { ma: "773" }), noi(HOI), tool("tra_hang", { ma: "773" }), baoNv("không thấy mã 773"), noi("Dạ em đã báo nhân viên ạ")]; await s.nhan("mã 773 giá nhiêu", "không, mã 773 cơ"); eq(s.toi(STAFF).length, 1);
});
ca("khách đòi gặp nhân viên thì không chặn", async (s) => { s.ai = [tool("tra_hang", { ma: "773" }), baoNv("khách muốn gặp nhân viên"), noi("Dạ em đã báo nhân viên ạ")]; await s.nhan("mã 773, cho gặp nhân viên"); eq(s.toi(STAFF).length, 1); });
ca("AI vẫn đòi báo lần hai trong cùng lượt thì cho báo", async (s) => { s.ai = [tool("tra_hang", { ma: "773" }), baoNv("a"), baoNv("a"), noi("Dạ em đã báo nhân viên ạ")]; await s.nhan("mã 773 giá nhiêu"); eq(s.toi(STAFF).length, 1); });
test("câu đáp \"không phải\" không vào danh sách câu chưa trả lời được", () => { for (const x of ["không phải, mã khác cơ", "Ko phải đâu", "k phải mã đó"]) eq(L.cauChuaBiet(x, "khách hỏi mã 773", false), "", x); eq(L.cauChuaBiet("Không phải hàng Trung Quốc chứ?", "x", false), "Không phải hàng Trung Quốc chứ?"); });
