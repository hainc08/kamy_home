// CR-047: phiếu ghi theo size cho màu còn để ở SL tổng thì kho trừ, cộng vào SL tổng; màu đã chia size thì đúng size.
import { test } from "node:test";
import assert from "node:assert/strict";
import { step, branchStock } from "../local/transfer.mjs";
import { step as buy } from "../local/nhapcn.mjs";
import { deliWork, deliStep, deliList } from "../local/giaohang.mjs";
import { md } from "../local/sltong.mjs";

const T0 = "Đen__", S = "Đen__S";
const BOSS = { uid: "chu", name: "Chủ", boss: true, branch: "", ok: true, edit: true, cancel: true }, KHO = { uid: "kho", name: "Kho", tOk: true, sell: true, branch: "" }, B1 = { uid: "nv1", name: "Q1", sell: true, branch: "b1" };
const L = (qty, size = "S") => [{ code: "A", color: "Đen", size, qty, cost: 100 }];
const mk = (stock, br = {}, o = {}) => ({ products: { A: { code: "A", colors: ["Đen"], sizes: ["S", "M"], stock, cost: 100 } }, branches: { b1: { name: "Q1" } }, partners: { n1: { kind: "supplier", name: "N" }, k1: { kind: "customer", name: "K" } },
  bmoves: { x0: { br: "b1", type: "xin", at: 1, lines: Object.entries(br).map(([k, qty]) => ({ code: "A", color: "Đen", size: k.split("__")[1], qty })) } }, ...o });
const put = (db, r) => { assert.equal(r.error, undefined); for (const o of r.ops) { const t = (db[o.c] ||= {}); if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; } return r; };
const go = (db, a, who, o = {}) => step(db, { id: "t1", a, ...(a === "create" ? {} : { st: db.transfers.t1.st }), ...o }, who, 1000);
const nz = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)), kho = (db) => nz(db.products.A.stock), cn = (db) => nz(Object.fromEntries([...branchStock(db, "b1")].map(([k, v]) => [k.split("|")[1], v])));

test("màu ở đâu: size, SL tổng hay chưa có hàng", () => {
  const f = (o) => md((k) => o[k], ["S", "M"], "Đen");
  assert.deepEqual([f({ [T0]: 5 }), f({ [S]: 5 }), f({ [T0]: 5, [S]: 1 }), f({}), f({ [T0]: -2 })], ["t", "s", "s", "", "t"]);
});
test("chuyển theo size: kho ở SL tổng thì trừ SL tổng, chi nhánh đã chia size thì cộng đúng size; hủy thì về như cũ", () => {
  const db = mk({ [T0]: 30 }, { [S]: 2 });
  put(db, go(db, "create", KHO, { type: "in", br: "b1", lines: L(10) })); assert.deepEqual(kho(db), { [T0]: 20 });
  put(db, go(db, "accept", B1, { recv: L(12) })); assert.deepEqual(kho(db), { [T0]: 18 }, "nhận dư 2");
  put(db, go(db, "confirm", KHO)); assert.deepEqual([kho(db), cn(db), db.bmoves.t1.lines[0].size], [{ [T0]: 18 }, { [S]: 14 }, "S"]);
  put(db, go(db, "cancel", KHO, { reason: "x" })); put(db, go(db, "agree", BOSS)); assert.deepEqual([kho(db), cn(db)], [{ [T0]: 30 }, { [S]: 2 }]);
});
test("nhận thiếu: phần thiếu về lại SL tổng của kho", () => {
  const db = mk({ [T0]: 30 }); put(db, go(db, "create", KHO, { type: "in", br: "b1", lines: L(10) })); put(db, go(db, "accept", B1, { recv: L(7) })); put(db, go(db, "confirm", KHO));
  assert.deepEqual([kho(db), cn(db)], [{ [T0]: 23 }, { [S]: 7 }]);
});
test("kho đã chia size, chi nhánh ở SL tổng: kho trừ size, chi nhánh cộng SL tổng", () => {
  const db = mk({ [S]: 30 }, { [T0]: 5 }); put(db, go(db, "create", KHO, { type: "in", br: "b1", lines: L(10) })); put(db, go(db, "accept", B1, { recv: L(10) })); put(db, go(db, "confirm", KHO));
  assert.deepEqual([kho(db), cn(db)], [{ [S]: 20 }, { [T0]: 15 }]);
});
test("vượt SL tổng thì báo số còn của SL tổng", () => {
  const db = mk({ [T0]: 5 }); const r = go(db, "create", KHO, { type: "in", br: "b1", lines: [...L(3), ...L(3, "M")] }); assert.equal(r.status, 409); assert.match(r.error, /SL tổng.*còn 5/);
});
test("trả hàng tốt về kho: mỗi bên theo cách đang để; hủy thì về như cũ", () => {
  const db = mk({ [T0]: 30 }, { [T0]: 8 });
  put(db, go(db, "create", B1, { type: "back", br: "b1", dest: "good", lines: L(3) })); assert.deepEqual(cn(db), { [T0]: 5 });
  put(db, go(db, "confirm", KHO)); assert.deepEqual([kho(db), cn(db)], [{ [T0]: 33 }, { [T0]: 5 }]);
  put(db, go(db, "cancel", KHO, { reason: "x" })); put(db, go(db, "agree", BOSS)); assert.deepEqual([kho(db), cn(db)], [{ [T0]: 30 }, { [T0]: 8 }]);
  const d2 = mk({ [T0]: 30 }, { [T0]: 8 }); const r = go(d2, "create", B1, { type: "back", br: "b1", dest: "good", lines: [...L(5), ...L(5, "M")] }); assert.equal(r.status, 409); assert.match(r.error, /còn 8/);
});
test("chi nhánh nhập nhà cung cấp theo size khi đang ở SL tổng; sửa, hủy vẫn đúng", () => {
  const db = mk({}, { [T0]: 5 }), W = (a, o) => buy(db, { a, id: "m1", br: "b1", sup: "n1", paid: 0, ...o }, BOSS, 1000), ln = (q) => [{ code: "A", color: "Đen", size: "S", qty: q, unit: 100 }];
  put(db, W("save", { lines: ln(10) })); assert.deepEqual(cn(db), { [T0]: 15 });
  put(db, W("edit", { lines: ln(6) })); assert.deepEqual(cn(db), { [T0]: 11 });
  db.bmoves.b9 = { br: "b1", type: "out", lines: [{ ...L(9)[0], z0: 9 }] }; assert.equal(W("cancel").status, 409); assert.equal(W("edit", { lines: ln(1) }).status, 409);
  delete db.bmoves.b9; put(db, W("cancel")); assert.deepEqual(cn(db), { [T0]: 5 });
});
test("đơn giao của người giao: trừ SL tổng, trả lại đúng SL tổng, phiếu bán giữ z0", () => {
  const mk2 = () => mk({ [T0]: 30 }, {}, { accounts: { g: { name: "Giao", title: "ship", status: "active" } }, picks: { p1: { status: "open", partner: "k1", reason: "store", at: 5, lines: L(4) } }, delis: { p1: { to: "g", toName: "Giao", st: "todo", at: 5, hist: [] } } });
  const db = mk2(); assert.equal(deliList(db, "g")[0].lines[0].have, 30, "số còn là SL tổng");
  put(db, deliWork(db, { uid: "g", name: "Giao" }, { a: "done", id: "p1", v: 5, lines: L(4) }, "n1", 1000)); assert.deepEqual(kho(db), { [T0]: 26 });
  const d2 = structuredClone(db); put(d2, deliStep(d2, { a: "back", id: "p1", st: "wait", reason: "x" }, { ...BOSS }, {}, 1000)); assert.deepEqual(kho(d2), { [T0]: 30 });
  put(db, deliStep(db, { a: "confirm", id: "p1", st: "wait", units: { "A|Đen|S": 200, "A|Đen__S": 200 }, paid: 0 }, { ...BOSS }, { move: "mv", pay: "py", log: "lg" }, 1000));
  assert.deepEqual([kho(db), db.moves.mv.lines[0].size, db.moves.mv.lines[0].z0], [{ [T0]: 26 }, "S", 4]);
});
