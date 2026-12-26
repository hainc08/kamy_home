// Sửa, xóa, khôi phục phiếu mua cũ (CR-063): giá vốn mã hàng và giá trên các phiếu đã dùng phải theo giá mới.
import test from "node:test";
import assert from "node:assert/strict";
import { goodsAvg } from "../local/giasua.mjs";
import { matShift } from "../local/giasualo.mjs";

const L = (qty, unit, code = "A") => ({ code, color: "Đen", size: "S", qty, unit });
const inn = (id, at, qty, unit, x = {}) => ({ id, type: "in", at, lines: [L(qty, unit)], ...x });
const out = (id, at, qty) => ({ id, type: "out", at, lines: [L(qty, 200000)] });

test("sửa giá nhập sau khi đã bán: giá vốn mã là giá mới, không trừ nhầm phần đã bán", () => {
  const a = inn("a", 1, 10, 120000), W = { moves: [out("b", 2, 4), a], bmoves: [] };
  assert.equal(goodsAvg(W, "A", { stock: 6, cost: 120000 }, a, [L(10, 100000)]), 100000);
});
test("bình quân nhiều lô, có tồn sẵn từ trước", () => {
  // 5 cái có sẵn giá 60.000, nhập 5 × 100.000 → 80.000, bán 4, nhập 4 × 120.000 → (6×80 + 4×120)/10 = 96.000
  const a = inn("a", 1, 5, 100000), W = { moves: [a, out("b", 2, 4), inn("c", 3, 4, 120000)], bmoves: [] };
  // sửa a thành 140.000: (5×60+5×140)/10 = 100.000; (6×100 + 4×120)/10 = 108.000
  assert.ok(Math.abs(goodsAvg(W, "A", { stock: 10, cost: 96000 }, a, [L(5, 140000)]) - 108000) < 1);
});
test("hủy một trong hai lô đã bán bớt: còn đúng giá lô kia", () => {
  const a = inn("a", 1, 10, 120000), W = { moves: [a, inn("c", 2, 10, 100000), out("b", 3, 5)], bmoves: [] };
  assert.ok(Math.abs(goodsAvg(W, "A", { stock: 15, cost: 110000 }, a, null) - 100000) < 1);
});
test("chuyển chi nhánh, khách trả, hàng từ hoàn thiện không đổi bình quân; phiếu chi nhánh tự nhập bỏ qua", () => {
  const a = inn("a", 1, 10, 100000), W = { moves: [a, inn("p", 3, 5, 0, { reason: "prod" }), { ...out("r", 4, 1), type: "ret", restock: true }, inn("n", 2, 9, 1, { toBr: "b1" })], bmoves: [{ id: "x", at: 2, type: "in", lines: [L(4, 0)] }] };
  assert.equal(goodsAvg(W, "A", { stock: 12, cost: 100000 }, a, [L(10, 130000)]), 130000);
});
test("hàng đầu kỳ lấy giá theo phiếu đang sửa thì đổi theo", () => {
  const a = inn("a", 2, 10, 100000), o = { ...inn("o", 1, 5, 100000), reason: "init" };
  assert.equal(goodsAvg({ moves: [o, a], bmoves: [] }, "A", { stock: 15, cost: 100000 }, a, [L(10, 120000)], { q: { o: 5 }, d: 20000 }), 120000);
});
test("chạy lại từ đầu: đúng khi mọi hàng đều có phiếu, còn hàng không phiếu thì không đoán", () => {
  const W = { moves: [{ id: "a", type: "in", at: 1, lines: [{ code: "A", qty: 10, unit: 100 }] }, { id: "b", type: "out", at: 2, lines: [{ code: "A", qty: 4, unit: 200 }] }, { id: "c", type: "in", at: 3, lines: [{ code: "A", qty: 6, unit: 200 }] }] };
  assert.equal(goodsAvg(W, "A", { stock: 12, cost: 7 }), 150); assert.equal(goodsAvg(W, "A", { stock: 13, cost: 7 }), null);
});
test("không còn lô nào có giá thì không đoán", () => {
  const a = inn("a", 1, 10, 100000);
  assert.equal(goodsAvg({ moves: [a], bmoves: [] }, "A", { stock: 10, cost: 100000 }, a, null), null);
});

const M = (qty, price, mat = "CHI") => ({ mat, qty, price });
const DB = (matmv, stock, extra = {}) => ({ mats: { CHI: { stock, price: 0 }, V1: { stock, fab: true } }, matmv, mprod: {}, ...extra });
const buy = (at, ...lines) => ({ type: "buy", at, lines }), use = (at, ...lines) => ({ type: "use", at, lines, auto: true });
const run = (db, id, next) => { const prev = db.matmv[id], n = { ...db, matmv: { ...db.matmv, [id]: next } }; if (!next) delete n.matmv[id]; return Object.fromEntries(matShift(n, id, prev, next).map((o) => [o.c + "/" + o.id, o.data])); };

test("sửa giá chỉ đã dùng một phần: phiếu dùng theo giá mới", () => {
  const db = DB({ a: buy(1, M(100, 20000)), u: use(2, M(40, 20000)) }, 60);
  assert.equal(run(db, "a", buy(1, M(100, 30000)))["matmv/u"].lines[0].price, 30000);
});
test("phiếu dùng trước lần mua đang sửa thì giữ nguyên", () => {
  const db = DB({ z: buy(1, M(50, 10000)), u: use(2, M(20, 10000)), a: buy(3, M(100, 20000)) }, 130);
  assert.deepEqual(run(db, "a", buy(3, M(100, 30000))), {});
});
test("tồn có sẵn từ trước giữ giá cũ của nó", () => {
  // 100 cái có sẵn giá 10.000 + mua 100 × 20.000 → 15.000; dùng 50. Mua thành 30.000 → 20.000
  const db = DB({ a: buy(1, M(100, 20000)), u: use(2, M(50, 15000)) }, 150);
  assert.equal(run(db, "a", buy(1, M(100, 30000)))["matmv/u"].lines[0].price, 20000);
});
test("vải lấy theo cây: chỉ phiếu lấy cây của lô đó đổi giá, bản cân vải trên phiếu cắt đổi theo", () => {
  const matmv = { a: buy(1, M(100, 40000, "V1")), b: buy(1, M(100, 60000, "V1")), u: { ...use(2, M(60, 40000, "V1")), prod: "c1", froll: { V1: { "a:0": 60 } } }, w: { ...use(3, M(30, 60000, "V1")), prod: "c2", froll: { V1: { "b:0": 30 } } } };
  const db = DB(matmv, 110, { mprod: { c1: { op: "in", stage: "cat", fbal: { V1: { price: 40000, rolls: [{ key: "a:0", price: 40000 }] } } } } });
  const r = run(db, "a", buy(1, M(100, 50000, "V1")));
  assert.equal(r["matmv/u"].lines[0].price, 50000);
  assert.equal(r["matmv/w"], undefined);
  assert.equal(r["mprod/c1"].fbal.V1.price, 50000);
  assert.equal(r["mprod/c1"].fbal.V1.rolls[0].price, 50000);
});
test("xóa rồi khôi phục phiếu mua: giá phiếu dùng về đúng như trước khi xóa", () => {
  const db = DB({ z: buy(1, M(100, 10000)), a: buy(2, M(100, 30000)), u: use(3, M(50, 20000)) }, 150), a = db.matmv.a;
  const del = { ...DB({ z: db.matmv.z, u: db.matmv.u }, 50) }, r = matShift(del, "a", a, undefined);
  assert.equal(r[0].data.lines[0].price, 10000);
  const back = { ...DB({ z: db.matmv.z, a, u: r[0].data }, 150) };
  assert.equal(matShift(back, "a", undefined, a)[0].data.lines[0].price, 20000);
});
test("phiếu dùng, phiếu trả NCC, sửa ghi chú: không đụng gì", () => {
  const db = DB({ a: buy(1, M(100, 20000)), u: use(2, M(40, 20000)) }, 60);
  assert.deepEqual(run(db, "a", { ...db.matmv.a, note: "x" }), {});
  assert.deepEqual(run(db, "u", use(2, M(30, 20000))), {});
});
