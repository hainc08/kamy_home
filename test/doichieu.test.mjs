// CR-018: đối chiếu thừa, thiếu lúc hoàn thiện nhập kho (doichieu.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { dcSave, dcDrop, dcFlow, dcPool, dcOpen, dcBlock, dcBack } from "../local/doichieu.mjs";

const T0 = 1e6, ME = { uid: "a", name: "Chủ" };
const l = (qty, to, o = {}) => ({ code: "AO", color: "Đen", qty, to, ...o });
const DB = (may, ht, extra) => ({
  munits: { m1: { stage: "may", name: "May A" }, g1: { stage: "giat", name: "Giặt B" }, h1: { stage: "ht", name: "Hoàn thiện" }, m2: { stage: "may", name: "May khác" } },
  mprod: {
    c: { op: "in", stage: "cat", from: "", by: "tho", lines: [l(100, "CUT")], at: T0 },
    g: { op: "in", stage: "may", from: "CUT", lines: [l(100, "m1", { rate: 15000 })], at: T0 + 1 },
    m: { op: "move", stage: "may", from: "m1", lines: [l(may, "g1", { wage: 15000 })], wage: may * 15000, at: T0 + 2 },
    w: { op: "move", stage: "giat", from: "g1", lines: [l(may, "h1", { wage: 4000 })], wage: may * 4000, at: T0 + 3 },
    d: { op: "done", stage: "ht", from: "h1", dcw: 1, lines: [l(ht, "KHO"), ...(ht < may ? [l(may - ht, "LOSS")] : [])], ...(extra ? { extra: [l(extra)].map(({ to, ...x }) => x) } : {}), at: T0 + 4 },
  }, mpay: {}, recons: {}, bmoves: {},
});
const run = (db, r) => { assert.ok(r.ops, JSON.stringify(r)); const n = structuredClone(db); for (const o of r.ops) { n[o.c] ||= {}; if (o.kind === "del") delete n[o.c][o.id]; else n[o.c][o.id] = structuredClone(o.data); } return n; };
const thieu = (shares) => ({ id: "d", rows: [{ kind: "thieu", code: "AO", color: "Đen", shares }] });
const thua = (shares) => ({ id: "d", rows: [{ kind: "thua", code: "AO", color: "Đen", shares }] });
const pens = (db) => Object.values(db.mpay).map((y) => [y.unit, y.amount]).sort();
const hold = (db, u) => dcFlow(db, "AO", "Đen").units[u]?.hold || 0;
const VD = [{ to: "m1", qty: 3, t: "mat", amount: 240000, auto: 240000 }, { to: "g1", qty: 2, t: "hong", amount: 168000, auto: 168000 }];

test("ví dụ của CR: nhà may mất 3, giặt hỏng 2; kho chờ thanh lý tăng 2", () => {
  const db = DB(100, 95), r = dcSave(db, thieu(VD), ME, T0 + 9), n = run(db, r);
  assert.equal(r.change, false);
  assert.deepEqual(pens(n), [["g1", 168000], ["m1", 240000]]);
  assert.equal(dcPool(n, "AO", "Đen"), 2); assert.equal(dcPool(db, "AO", "Đen"), 5);
  assert.equal(dcOpen(db.mprod.d, null).length, 1); assert.equal(dcOpen(n.mprod.d, n.recons.d).length, 0);
  assert.deepEqual(dcSave(n, thieu(VD), ME, T0 + 10), { done: true }, "bấm hai lần");
});
test("chia chưa đủ, chọn nơi lạ, sửa tiền không ghi lý do thì không lưu", () => {
  const db = DB(100, 95), S = (s) => dcSave(db, thieu(s), ME, 1);
  assert.match(S([{ ...VD[0] }, { ...VD[1], qty: 1 }]).error, /còn 1 cái chưa chọn/);
  assert.match(S([{ to: "m2", qty: 5, t: "mat", amount: 1 }]).error, /chưa từng giữ/);
  assert.match(S([{ to: "m1", qty: 5, t: "mat", amount: 1, auto: 2 }]).error, /ghi lý do/);
  assert.match(S([{ to: "m1", qty: 5, amount: 1 }]).error, /Hỏng hay Mất/);
  assert.match(S([{ to: "m1", qty: -5, t: "mat" }]).error, /không hợp lệ/);
});
test("shop chịu: không khoản đền; chưa có giá thành: điền tiền sau không cần vé, đổi nơi chịu thì cần", () => {
  const db = DB(100, 95);
  assert.deepEqual(pens(run(db, dcSave(db, thieu([{ to: "shop", qty: 5, t: "mat" }]), ME, 1))), []);
  const n = run(db, dcSave(db, thieu([{ to: "m1", qty: 5, t: "mat", amount: null }]), ME, 1)); assert.deepEqual(pens(n), []);
  const f = dcSave(n, thieu([{ to: "m1", qty: 5, t: "mat", amount: 400000 }]), ME, 2); assert.equal(f.change, false);
  const n2 = run(n, f); assert.deepEqual(pens(n2), [["m1", 400000]]);
  const c = dcSave(n2, thieu(VD), ME, 3); assert.equal(c.change, true); const n3 = run(n2, c);
  assert.deepEqual(pens(n3), [["g1", 168000], ["m1", 240000]]); assert.deepEqual(n3.mprod.d.lost, [{ code: "AO", color: "Đen", qty: 3 }]);
});
test("thừa 3, nhà may còn giữ 10: bù xong còn 7, hoàn thiện 0; xóa phiếu thì về như trước", () => {
  const db = DB(90, 93, 3); assert.deepEqual([hold(db, "m1"), hold(db, "h1")], [10, 0]);
  const n = run(db, dcSave(db, thua([{ to: "m1", qty: 3, wage: 15000 }]), ME, 9));
  assert.deepEqual([hold(n, "m1"), hold(n, "h1"), n.mprod["dc-d-1"].wage, pens(n).length], [7, 0, 45000, 0]);
  const z = structuredClone(n); delete z.mprod.d; const a = run(z, { ops: dcDrop(n, "d").ops });
  const b = structuredClone(db); delete b.mprod.d; assert.deepEqual([a.mprod, a.mpay, a.recons], [b.mprod, b.mpay, b.recons]);
  const doi = run(n, dcSave(n, thua([{ to: "none", qty: 3 }]), ME, 10)); assert.deepEqual([hold(doi, "m1"), hold(doi, "h1"), doi.mprod.d.extra], [10, 0, db.mprod.d.extra]);
});
test("nhà may đã đền 5, tìm thấy 2: hoàn đúng tiền 2 cái, không hoàn quá số đã trừ", () => {
  const db = DB(95, 97, 2); db.mprod.m.lines.push(l(5, "LOSS")); db.mpay.p = { unit: "m1", kind: "pen", method: "pen", amount: 325000, prod: "m", lines: [{ code: "AO", qty: 5, per: 65000, cols: ["Đen 5"] }], at: 1 };
  const n = run(db, dcSave(db, thua([{ to: "m1", qty: 2 }]), ME, 9));
  assert.deepEqual([hold(n, "m1"), hold(n, "h1"), pens(n)], [0, 0, [["m1", -130000], ["m1", 325000]]]);
  assert.equal(n.mprod["dc-d-1"].lines[0].vc, 65000);
  assert.equal(dcBack(n, "m1", "AO", "Đen", 9).max, 3);
  assert.match(dcSave(db, thua([{ to: "g1", qty: 2 }]), ME, 9).error, /không bù 2 cái được/);
});
test("ghi Mất khi hàng hỏng đã bán thanh lý thì chặn", () => {
  const db = DB(100, 95); db.mprod.tl = { op: "dmg", lines: [l(4)], at: T0 + 5 };
  assert.match(dcSave(db, thieu(VD), ME, 9).error, /đã bán thanh lý/);
});
test("thợ cắt: gắn dòng trùng tên, chưa có thì tạo; tài khoản lạ thì chặn", () => {
  const db = DB(100, 95), S = [{ to: "u:tho", qty: 5, t: "mat", amount: 300000 }], W = { tho: "Anh Thợ" };
  const n = run(db, dcSave(db, thieu(S), ME, 9, W)); assert.deepEqual([n.munits["cat-tho"].stage, n.munits["cat-tho"].uid, pens(n)], ["cat", "tho", [["cat-tho", 300000]]]);
  db.munits.c1 = { stage: "cat", name: "anh thợ" }; const k = run(db, dcSave(db, thieu(S), ME, 9, W)); assert.deepEqual([k.munits.c1.uid, pens(k)], ["tho", [["c1", 300000]]]);
  assert.match(dcSave(db, thieu(S), ME, 9).error, /không còn tài khoản/);
});
test("khoản đền, phiếu bù của bảng đối chiếu không ghi thẳng được; sửa tiền công phiếu vẫn được", () => {
  assert.ok(dcBlock("mpay", { dc: "d" }, undefined)); assert.ok(dcBlock("mpay", undefined, { dc: "d", amount: -5 })); assert.ok(dcBlock("mprod", { lost: [1] }, { lost: [] }));
  assert.equal(dcBlock("mprod", { lost: [1], wage: 1 }, { lost: [1], wage: 2 }), ""); assert.equal(dcBlock("mpay", undefined, { kind: "pen" }), "");
});
