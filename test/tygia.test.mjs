import { test } from "node:test";
import assert from "node:assert/strict";
import { ledger, matLedger, goodsLedger, oweOf, fxOf, fxPayBad, fxSlipBad } from "../local/tygia.mjs";
import { recalc } from "../local/tygialo.mjs";

const W = { uid: "u", name: "U" }, near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, `${m || ""}: ${a} khác ${b}`);
const run = (db) => { const ops = recalc(db, W, 99); for (const o of ops) (db[o.c] ||= {})[o.id] = structuredClone(o.data); return ops.length; };
const FX = { rate: 3500, ship: 500000, sc: "vnd", cp: [1000] };
const owe = (db, s = "v") => oweOf(matLedger(s, Object.entries(db.matmv).map(([id, d]) => ({ ...d, id })), Object.entries(db.msupay).map(([id, d]) => ({ ...d, id })), db.msup[s]?.nd));
const M = (o = {}) => ({ mats: { V: { code: "V", unit: "m", stock: 100, price: 40000 } }, msup: { v: { name: "NCC" } }, msupay: {}, matmv: { b: { type: "buy", supId: "v", paid: 0, at: 1, lines: [{ mat: "V", qty: 100, price: 40000 }], fx: FX } }, products: {}, moves: {}, payments: {}, partners: {}, settings: {}, mprod: {}, bmoves: {}, ...o });
const P1 = { sup: "v", cny: 400, rate: 3600, amount: 1440000, at: 10 }, P2 = { sup: "v", cny: 600, rate: 3550, amount: 2130000, at: 20 };

test("ví dụ của khách: 40.000 → 40.400 → 40.700, xóa lần trả thì về như cũ", () => {
  const db = M(), p = () => db.matmv.b.lines[0].price, snap = JSON.stringify(db);
  assert.equal(run(db), 0); assert.deepEqual(owe(db), { cny: 1000, vnd: 500000 });
  db.msupay.a = P1; run(db); near(p(), 40400); assert.equal(db.mats.V.price, 40400); assert.deepEqual(owe(db), { cny: 600, vnd: 500000 }); assert.equal(run(db), 0, "chạy lại không đổi");
  db.msupay.c = P2; run(db); near(p(), 40700); assert.equal(db.mats.V.price, 40700); assert.deepEqual(owe(db), { cny: 0, vnd: 500000 }); assert.deepEqual(db.matmv.b.fx, FX);
  db.msupay.d = { sup: "v", amount: 500000, at: 30 }; assert.equal(run(db), 0); assert.deepEqual(owe(db), { cny: 0, vnd: 0 });
  delete db.msupay.a; delete db.msupay.c; delete db.msupay.d; run(db); near(p(), 40000); assert.equal(JSON.stringify(db), snap);
});
test("NVL đã dùng một phần: phần đã dùng và phần còn lại cùng đổi, không mất đồng nào", () => {
  const db = M(); db.mats.V.stock = 60; db.matmv.u = { type: "use", at: 5, lines: [{ mat: "V", qty: 40, price: 40000 }] };
  db.msupay = { a: P1, c: P2 }; run(db); assert.deepEqual([db.matmv.u.lines[0].price, db.mats.V.price], [40700, 40700]);
  db.msupay = {}; run(db); assert.deepEqual([db.matmv.u.lines[0].price, db.mats.V.price], [40000, 40000]);
});
test("giá bình quân có hai lô: chỉ phần của lô tệ đổi, tổng chênh giữ nguyên", () => {
  const db = M(); db.matmv.x = { type: "buy", supId: "z", paid: 0, at: 2, lines: [{ mat: "V", qty: 100, price: 20000 }] }; db.matmv.u = { type: "use", at: 5, lines: [{ mat: "V", qty: 50, price: 30000 }] }; db.mats.V = { ...db.mats.V, stock: 150, price: 30000 };
  db.msupay = { a: P1, c: P2 }; run(db); assert.deepEqual([db.matmv.u.lines[0].price, db.mats.V.price, db.matmv.x.lines[0].price], [30350, 30350, 20000]); assert.equal(50 * 350 + 150 * 350, 70000);
});
test("vải lấy từng cây: theo lô có cây đó; bản chụp trên phiếu cắt đổi theo", () => {
  const db = M(); db.matmv.x = { type: "buy", supId: "z", paid: 0, at: 2, lines: [{ mat: "V", qty: 100, price: 20000 }] }; db.mats.V = { ...db.mats.V, stock: 160, price: 30000 };
  db.matmv.u = { type: "use", auto: true, prod: "p", at: 5, lines: [{ mat: "V", qty: 40, price: 40000 }], froll: { V: { "b:0:0": 40 } } }; db.mprod.p = { fbal: { V: { price: 40000, t: 40, rolls: [{ key: "b:0:0", price: 40000 }, { key: "x:0:0", price: 20000 }] } } };
  db.msupay = { a: P1, c: P2 }; run(db); near(db.matmv.u.lines[0].price, 40700); assert.deepEqual([db.mprod.p.fbal.V.price, ...db.mprod.p.fbal.V.rolls.map((r) => Math.round(r.price))], [40700, 40700, 20000]);
});
test("hàng hóa: giá nhập, giá vốn dòng và giá vốn mã đổi theo; mã khóa giá vốn thì giữ", () => {
  const db = M({ matmv: {}, products: { A: { stock: { "Đen__S": 60 }, cost: 40000 } }, moves: { b: { type: "in", partner: "n", at: 1, lines: [{ code: "A", color: "Đen", size: "S", qty: 100, unit: 40000, cost: 40000 }], fx: FX }, o: { type: "out", at: 5, lines: [{ code: "A", color: "Đen", size: "S", qty: 40, unit: 90000, cost: 40000 }] } } });
  db.payments = { a: { partner: "n", dir: "out", cny: 400, rate: 3600, amount: 1440000, at: 10 }, c: { partner: "n", dir: "out", cny: 600, rate: 3550, amount: 2130000, at: 20 } };
  run(db); const l = db.moves.b.lines[0]; near(l.unit, 40700); near(l.cost, 40700); assert.equal(db.products.A.cost, 40700);
  const G = goodsLedger("n", Object.entries(db.moves).map(([id, d]) => ({ ...d, id })), Object.entries(db.payments).map(([id, d]) => ({ ...d, id })), 0); assert.deepEqual(oweOf(G), { cny: 0, vnd: 500000 });
  db.payments = {}; run(db); near(db.moves.b.lines[0].unit, 40000); assert.equal(db.products.A.cost, 40000);
  db.products.A.costLock = true; db.payments = { a: { partner: "n", dir: "out", cny: 1000, rate: 3600, amount: 3600000, at: 10 } }; run(db); near(db.moves.b.lines[0].unit, 41000); assert.equal(db.products.A.cost, 40000);
});
test("trả trước bằng tệ giữ tỷ giá lúc trả, dùng cho phiếu sau; phiếu cũ nhất trước", () => {
  const db = M(); db.matmv.b.at = 50; db.msupay = { a: P1 }; run(db); near(db.matmv.b.lines[0].price, 40400);
  const s = ledger([{ at: 1, id: "1", slip: { C: 100, rate: 3500, V: 0 } }, { at: 2, id: "2", slip: { C: 100, rate: 3500, V: 0 } }, { at: 3, id: "p", pay: { cny: 150, rate: 3600 } }]).slips;
  assert.deepEqual([s[1].cLeft, s[1].eff, s[2].cLeft, s[2].eff], [0, 3600, 50, 3550]);
});
test("cước bằng tệ cũng theo tỷ giá thực trả; trả bằng đồng thì theo tỷ giá trên phiếu", () => {
  const db = M(); db.matmv.b.fx = { rate: 3500, ship: 100, sc: "cny", cp: [1000] }; db.matmv.b.lines[0].price = 38500; db.mats.V.price = 38500;
  db.msupay = { a: { sup: "v", cny: 1100, rate: 3600, amount: 3960000, at: 9 } }; run(db); near(db.matmv.b.lines[0].price, 39600);
  db.msupay = { a: { sup: "v", amount: 3850000, at: 9 } }; run(db); near(db.matmv.b.lines[0].price, 38500); assert.deepEqual(owe(db), { cny: 0, vnd: 0 });
});
test("nhiều dòng: cước chia theo tiền hàng, đơn vị mua (bp) đổi theo", () => {
  const db = M({ mats: { V: { stock: 10, price: 0, unit: "m" }, C: { stock: 200, price: 0, unit: "cái", buyUnit: "hộp", per: 100 } } }); db.matmv.b = { type: "buy", supId: "v", paid: 0, at: 1, lines: [{ mat: "V", qty: 10, price: 262500 }, { mat: "C", qty: 200, price: 4375, bq: 2, bu: "hộp", bp: 437500 }], fx: { rate: 3500, ship: 0, sc: "vnd", cp: [750, 250] } };
  db.msupay = { a: { sup: "v", cny: 1000, rate: 3600, amount: 3600000, at: 9 } }; run(db); const L = db.matmv.b.lines; near(L[0].price, 270000); near(L[1].price, 4500); near(L[1].bp, 450000);
});
test("phiếu vải cũ: trả đủ rồi hoặc trả bằng đồng thì không đổi; phiếu đồng không bị đụng", () => {
  const f = { cny: 12, rate: 3550, q: 100.5, ship: 300000, unit: "m", factor: 1 }, T0 = Math.round(100.5 * 12 * 3550) + 300000, old = { type: "buy", supId: "v", at: 1, lines: [{ mat: "V", qty: 100.5, price: T0 / 100.5 }], fab: f };
  for (const paid of [undefined, 0, 1000000, T0]) { const db = M(); db.matmv = { b: { ...old, ...(paid === undefined ? {} : { paid }) }, d: { type: "buy", supId: "v", paid: 5, at: 3, lines: [{ mat: "V", qty: 3, price: 7 }] } }; db.msupay = { a: { sup: "v", amount: 900000, at: 9 } }; assert.equal(run(db), 0, "paid " + paid); }
  assert.equal(fxOf({ ...old, fab: { ...f, cur: "vnd" } }), null); assert.equal(fxOf({ type: "buy", lines: [{}] }), null);
});
test("nợ đầu kỳ, trả hàng NCC trừ phần đồng trước", () => {
  const db = M(); db.msup.v.nd = 200000; db.msupay = { a: { sup: "v", amount: 200000, at: 9 } }; assert.deepEqual(owe(db), { cny: 1000, vnd: 500000 });
  db.matmv.r = { type: "use", at: 8, lines: [{ mat: "V", qty: 1, price: 40000 }], xr: { kind: "ret", sup: "v", amount: 500000 } }; assert.deepEqual(owe(db), { cny: 1000, vnd: 0 });
});
test("tồn đầu kỳ lấy giá theo phiếu tệ đầu tiên thì đổi theo", () => {
  const db = M(); db.mats.V.stock = 110; db.settings.openstock = { rows: [{ id: "o", k: "m", mat: "V", qty: 10, price: 40000, val: 400000, ap: "b" }] };
  db.msupay = { a: P1, c: P2 }; run(db); assert.deepEqual([db.settings.openstock.rows[0].val, db.mats.V.price], [407000, 40700]);
});
test("kiểm số gửi lên", () => {
  assert.equal(fxPayBad({ amount: 5 }), ""); assert.equal(fxPayBad(P1), ""); assert.ok(fxPayBad({ ...P1, amount: 1 })); assert.ok(fxPayBad({ ...P1, rate: 3 }));
  assert.equal(fxSlipBad({ lines: [{}], fx: FX }), ""); assert.ok(fxSlipBad({ lines: [{}, {}], fx: FX })); assert.ok(fxSlipBad({ lines: [{}], fx: { ...FX, rate: 0 } })); assert.equal(fxSlipBad({ lines: [] }), "");
});
