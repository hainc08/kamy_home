// CR-018: đối chiếu thừa, thiếu lúc hoàn thiện nhập kho (doichieu.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { dcSave, dcDrop, dcFlow, dcPool, dcOpen, dcBlock, dcBack, dcSua, dcSuaWage, dcSuaDone, dcSuaStep, dcKeep, dcItems } from "../local/doichieu.mjs";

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
// ---------- hàng sửa (CR-082) ----------
const SUA = [{ to: "m1", qty: 3, t: "sua" }, { to: "g1", qty: 2, t: "hong", amount: 168000, auto: 168000 }];
const gui = () => { const db = DB(100, 95); for (const x of db.mprod.d.lines) if (x.to === "KHO") x.wage = 2000; return run(db, dcSave(db, thieu(SUA), ME, T0 + 9)); };
const xong = (db, id, qty, o = {}) => { const s = dcSua(db)[0], d = { op: "done", stage: "ht", from: "h1", sx: s.id, lines: [l(qty, "KHO", { size: "S", sua: 1 })], at: T0 + 50, ...o }, r = dcSuaDone(db, id, d, ME); return r.error ? r : run(db, { ops: [{ kind: "set", c: "mprod", id, data: d }, ...r.ops] }); };
test("gửi sửa 3: hàng về lại nhà may, không trừ tiền, hàng hỏng chờ thanh lý chỉ còn 2, hoàn thiện không lệch", () => {
  const n = gui(), s = dcSua(n);
  assert.deepEqual(s.map((x) => [x.unit, x.ht, x.qty, x.left]), [["m1", "h1", 3, 3]]);
  assert.deepEqual([hold(n, "m1"), hold(n, "g1"), hold(n, "h1"), dcPool(n, "AO", "Đen"), pens(n)], [3, 0, 0, 2, [["g1", 168000]]]);
  assert.equal(dcOpen(n.mprod.d, n.recons.d).length, 0); assert.ok(dcItems(n).some((x) => x.st === "fix" && x.left === 3));
  for (const x of Object.values(n.mprod)) if (x.s0) assert.equal(x.wage, undefined, "không thêm công");
});
test("gửi sửa hết: phiếu nhập kho không còn dòng thiếu; đổi lại thành shop chịu thì trả đúng như cũ", () => {
  const db = DB(100, 95), n = run(db, dcSave(db, thieu([{ to: "m1", qty: 5, t: "sua" }]), ME, 9));
  assert.equal(n.mprod.d.lines.some((x) => x.to === "LOSS"), false); assert.equal(dcPool(n, "AO", "Đen"), 0);
  const c = dcSave(n, thieu([{ to: "shop", qty: 5, t: "hong" }]), ME, 10); assert.equal(c.change, true); const b = run(n, c);
  assert.deepEqual([dcSua(b).length, hold(b, "m1"), dcPool(b, "AO", "Đen"), b.mprod.d.lines.find((x) => x.to === "LOSS").qty], [0, 0, 5, 5]);
});
test("chỉ gửi về nhà gia công từng giữ, trước hoàn thiện", () => {
  const db = DB(100, 95);
  for (const to of ["h1", "shop", "u:tho", "m2"]) assert.ok(dcSave(db, thieu([{ to, qty: 5, t: "sua" }]), ME, 1).error, to);
});
test("sửa xong 2: công theo giá lô, hàng rời nhà may, qua hoàn thiện rồi vào kho; không nhập quá số còn", () => {
  const n = gui(); assert.deepEqual(dcSuaWage(n, dcSua(n)[0]), { wage: 2000 });
  assert.match(xong(n, "x", 4).error, /Chỉ còn 3/); assert.ok(xong(n, "x", 2, { from: "g1" }).error); assert.ok(xong(n, "x", 1, { lines: [{ ...l(1, "KHO"), color: "Đỏ" }] }).error);
  const x = xong(n, "x", 2); assert.deepEqual([dcSua(x)[0].left, hold(x, "m1"), hold(x, "h1")], [1, 1, 0]); assert.equal(x.mprod["sx-x"].wage, undefined);
  assert.match(xong(x, "y", 2).error, /Chỉ còn 1/);
  // xóa phiếu nhập hàng sửa: hàng về lại nhà may
  const z = run(x, { ops: [{ kind: "del", c: "mprod", id: "x" }, ...dcDrop(x, "x").ops] }); assert.deepEqual([dcSua(z)[0].left, hold(z, "m1"), hold(z, "h1")], [3, 3, 0]);
});
test("báo hỏng: không trừ tiền thì công nợ giữ nguyên; có trừ thì thêm khoản đền; bỏ được", () => {
  const n = gui(), id = dcSua(n)[0].id, a = run(n, dcSuaStep(n, { a: "hong", id, qty: 1 }, ME, 60, "k1"));
  assert.deepEqual([dcSua(a)[0].left, hold(a, "m1"), dcPool(a, "AO", "Đen"), pens(a)], [2, 2, 2, [["g1", 168000]]], "hỏng ở nhà gia công là hao hụt, không vào kho chờ thanh lý");
  const b = run(a, dcSuaStep(a, { a: "hong", id, qty: 2, amount: 160000 }, ME, 61, "k2")); assert.deepEqual([dcSua(b)[0].left, hold(b, "m1"), pens(b)], [0, 0, [["g1", 168000], ["m1", 160000]]]);
  assert.ok(dcSuaStep(b, { a: "hong", id, qty: 1 }, ME, 62, "k3").error); assert.ok(dcSuaStep(n, { a: "hong", id, qty: 1.5 }, ME, 1, "k").error); assert.ok(dcSuaStep(n, { a: "hong", id, qty: 1, amount: -5 }, ME, 1, "k").error);
  const u = dcSuaStep(b, { a: "bo", id: "sh-k2" }, ME, 63, "k4"); assert.equal(u.change, true); const c = run(b, u); assert.deepEqual([dcSua(c)[0].left, pens(c)], [2, [["g1", 168000]]]);
  assert.ok(dcSuaStep(b, { a: "bo", id: "d" }, ME, 1, "k").error);
});
test("đã sửa xong hoặc báo hỏng thì không đổi, không xóa phiếu gốc; chưa thì xóa được và sạch", () => {
  const n = gui(), x = xong(n, "x", 1); assert.equal(dcKeep(n, "d"), ""); assert.match(dcKeep(x, "d"), /đã nhập kho/);
  assert.equal(dcDrop(x, "d").status, 409); assert.equal(dcSave(x, thieu(VD), ME, 70).status, 409);
  const z = structuredClone(n); delete z.mprod.d; const a = run(z, dcDrop(n, "d")); assert.deepEqual(Object.keys(a.mprod).sort(), ["c", "g", "m", "w"]); assert.deepEqual([a.mpay, a.recons], [{}, {}]);
});
test("không sửa thẳng phiếu gửi sửa, phiếu hàng sửa về; phiếu nhập hàng sửa mới thì được", () => {
  const n = gui(), s = dcSua(n)[0], S = n.mprod[s.id], x = xong(n, "x", 1);
  assert.ok(dcBlock("mprod", S, { ...S, note: "a", lines: [] })); assert.ok(dcBlock("mprod", S, null)); assert.ok(dcBlock("mprod", x.mprod["sx-x"], null));
  assert.ok(dcBlock("mprod", null, { op: "move", sx: s.id, dc: "d", lines: [] })); assert.ok(!dcBlock("mprod", null, x.mprod.x));
});
