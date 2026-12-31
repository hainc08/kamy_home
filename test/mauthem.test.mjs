// Giao sang hoàn thiện chia thêm màu (CR-090): dòng có c0 là màu gốc, nơi giao trừ theo c0, hoàn thiện nhận theo color
import test from "node:test";
import assert from "node:assert/strict";
import { mauBad } from "../local/mauthem.mjs";
import { loOf } from "../local/lohang.mjs";
import { holdAt } from "../local/openstock.mjs";
import { leftOver, renameSlips } from "../local/rename.mjs";
import { holds } from "../local/xoathu.mjs";
import { dcFlow } from "../local/doichieu.mjs";
import { soXuong } from "../local/socai.mjs";
import { nvSan, nvTach } from "../local/nvlgiao.mjs";

const l = (color, qty, to, o = {}) => ({ code: "A", color, qty, to, ...o });
const DB = () => ({
  products: { A: { code: "A", colors: ["Đậm", "Vừa", "Nhạt"], sizes: ["S"], stock: {} } }, munits: { g: { stage: "giat", name: "Giặt" }, h: { stage: "ht", name: "HT" }, m: { stage: "may", name: "May" } },
  mprod: { i: { id: "i", op: "in", stage: "giat", from: "", lines: [l("Đậm", 300, "g")], at: 1 }, x: { id: "x", op: "move", stage: "giat", from: "g", wage: 270000, lines: [l("Đậm", 100, "h", { wage: 1000 }), l("Vừa", 120, "h", { c0: "Đậm", wage: 1000 }), l("Nhạt", 50, "h", { c0: "Đậm", wage: 1000 })], at: 2 } },
});
const MAU = ["Đậm", "Vừa", "Nhạt"];

test("số đang cầm: nơi giao trừ hết vào màu gốc, hoàn thiện nhận từng màu; mọi nơi tính ra như nhau", () => {
  const db = DB(), D = Object.values(db.mprod);
  assert.deepEqual([MAU.map((c) => holdAt(db, "g", "A", c)), MAU.map((c) => holdAt(db, "h", "A", c))], [[30, 0, 0], [100, 120, 50]]);
  assert.deepEqual(holds(db), { g: { A: { "Đậm": 30 } }, h: { A: { "Đậm": 100, "Vừa": 120, "Nhạt": 50 } } });
  assert.deepEqual(loOf(D, () => true).map((o) => [o.u, o.q, o.ma]), [["h", 270, { A: { "Đậm": 100, "Vừa": 120, "Nhạt": 50 } }], ["g", 30, { A: { "Đậm": 30 } }]]);
  assert.deepEqual(leftOver(db, "A").sort(), ["Giặt 30", "HT 270"].sort());
  assert.deepEqual(MAU.map((c) => { const u = dcFlow(db, "A", c).units.g; return [u.got, u.gave, u.hold]; }), [[300, 270, 30], [120, 120, 0], [50, 50, 0]]);
});
test("sổ nhà giặt: trừ đúng lô đã nhận, hiện màu đã trả, tiền công không đổi", () => {
  const s = soXuong(Object.values(DB().mprod), "g");
  assert.deepEqual([s.tong.cam, s.tong.tra, s.tong.tien, s.cam[0].mau], [30, 270, 270000, { "Đậm": 30 }]);
  assert.deepEqual([s.xong.length, s.xong[0].vao, s.xong[0].mau], [1, "i", { "Đậm": 100, "Vừa": 120, "Nhạt": 50 }]);
});
test("NVL hoàn thiện: hàng đã trừ từ trước nhận ra theo màu gốc, không trừ lần hai", () => {
  const ORD = ["cat", "may", "giat", "ht"], st = (u) => DB().munits[u]?.stage || "", cu = [DB().mprod.i], x = { ...DB().mprod.x, id: "" };
  assert.deepEqual(nvTach(x, nvSan(cu, st, ORD), st, ORD).can.ht, []);
  const moi = [{ ...cu[0], nv: {} }]; assert.equal(nvTach(x, nvSan(moi, st, ORD), st, ORD).can.ht.reduce((a, y) => a + y.qty, 0), 270);
  const sau = nvSan([cu[0], { ...x, nv: nvTach(x, nvSan(cu, st, ORD), st, ORD).nv }], st, ORD); assert.deepEqual([sau.ht, sau.giu.ht], [{ "A|Đậm": 30 }, { "A|Đậm": 30, }]);
});
test("đổi tên màu thì màu gốc trên phiếu đổi theo", () => {
  const o = renameSlips(DB(), "A", { from: "A", colors: { "Đậm": "Than" }, sizes: {} }).find((x) => x.id === "x").data;
  assert.deepEqual(o.lines.map((x) => [x.color, x.c0]), [["Than", undefined], ["Vừa", "Than"], ["Nhạt", "Than"]]);
});
test("mauBad: chỉ khi giao sang hoàn thiện, màu phải có trong mã", () => {
  const db = DB(), x = db.mprod.x, w = (o, d = {}) => mauBad({ ...x, ...d, lines: [l("Vừa", 1, "h", { c0: "Đậm", ...o })] }, null, db);
  assert.equal(mauBad(x, null, db), ""); assert.equal(w({}), "");
  for (const [o, d] of [[{ to: "m" }], [{ to: "LOSS" }], [{ c0: "Vừa" }], [{ c0: 5 }], [{}, { op: "in" }], [{}, { from: "CUT" }]]) assert.match(w(o, d), /hoàn thiện/, JSON.stringify([o, d]));
  assert.match(w({ color: "Tím" }), /chưa có màu Tím/);
  db.products.A.colors = ["Đậm"]; assert.equal(mauBad({ ...x, note: "a" }, x, db), "", "phiếu đã có thì vẫn sửa được");
});
