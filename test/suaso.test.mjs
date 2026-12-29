// CR-082: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng công nợ nhà gia công (suaso.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { ssRows, ssSave } from "../local/suaso.mjs";

const ME = { uid: "a", name: "Chủ", all: true, done: true }, l = (qty, to, o = {}) => ({ code: "AO", color: "Đen", qty, to, ...o });
const DB = () => ({ mprod: {
  n: { op: "in", stage: "may", from: "CUT", by: "a", lines: [l(100, "m1")], at: 1 },
  t: { op: "move", stage: "may", from: "m1", by: "b", lines: [l(60, "g1", { wage: 20000 }), l(30, "g1", { color: "Trắng", wage: 22000 }), l(2, "LOSS")], wage: 1860000, at: 2 },
  c: { op: "move", stage: "may", from: "m1", by: "a", lines: [l(5, "g1"), l(5, "g1", { color: "Trắng" })], wage: 100000, at: 3 }, // phiếu cũ chỉ có tổng tiền công
  k: { op: "done", stage: "ht", from: "h1", by: "a", moveId: "x", lines: [l(50, "KHO", { size: "S", wage: 2000 })], wage: 100000, at: 4 },
  s: { op: "move", stage: "may", from: "m1", by: "a", sx: "q", dc: "k", lines: [l(3, "h1", { sua: 1 })], at: 5 },
}, mpay: { p: { unit: "m1", amount: 500000, method: "cash", at: 6 }, d: { unit: "m1", amount: 90000, kind: "pen", method: "pen", at: 7 } } });
const r = (o) => ({ id: "t", i: 0, code: "AO", color: "Đen", was: [60, 20000], qty: 60, gia: 20000, ...o });
const luu = (db, rows, pays = [], unit = "m1", who = ME) => ssSave(db, { unit, rows, pays }, who, 99);

test("bảng sửa: mỗi dòng hàng tốt đã trả một dòng; bỏ hàng hỏng, hàng sửa, phiếu của nơi khác", () => {
  const D = Object.entries(DB().mprod).map(([id, d]) => ({ id, ...d }));
  assert.deepEqual(ssRows(D, "m1").map((x) => [x.id, x.i, x.mau, x.q, x.gia]), [["c", 0, "Đen", 5, 10000], ["c", 1, "Trắng", 5, 10000], ["t", 0, "Đen", 60, 20000], ["t", 1, "Trắng", 30, 22000]]);
  assert.deepEqual(ssRows(D, "h1").map((x) => [x.id, x.size, x.q]), [["k", "S", 50]]);
});
test("sửa số lượng, đơn giá: chỉ phiếu đó đổi, tiền công tính lại, có dòng lịch sử", () => {
  const db = DB(), x = luu(db, [r({ qty: 55, gia: 21000 })]); assert.equal(x.ops.length, 1); const d = x.ops[0].data;
  assert.deepEqual([x.ops[0].id, d.lines[0].qty, d.lines[0].wage, d.lines[1].qty, d.lines[2].qty, d.wage], ["t", 55, 21000, 30, 2, 55 * 21000 + 660000]);
  assert.deepEqual(d.wlog, [{ at: 99, by: "a", byName: "Chủ", old: 1860000, new: 1815000 }]); assert.equal(db.mprod.t.lines[0].qty, 60, "không sửa bản trong bộ nhớ");
});
test("phiếu cũ chỉ có tổng tiền công: dòng không sửa giữ đúng tiền", () => {
  const d = luu(DB(), [{ id: "c", i: 0, code: "AO", color: "Đen", was: [5, 10000], qty: 8, gia: 10000 }]).ops[0].data;
  assert.deepEqual([d.wage, d.lines.map((x) => x.wage)], [130000, [10000, 10000]]);
});
test("phiếu nhập kho: tồn không đổi, dòng nhớ số đã vào kho, sửa lần hai vẫn nhớ số đầu", () => {
  const db = DB(), k = (q, was) => ({ id: "k", i: 0, code: "AO", color: "Đen", was: [was, 2000], qty: q, gia: 2000 });
  const a = luu(db, [k(45, 50)], [], "h1"); assert.deepEqual(a.ops.map((o) => o.c), ["mprod"]); assert.deepEqual([a.ops[0].data.lines[0].qty, a.ops[0].data.lines[0].kq, a.ops[0].data.wage], [45, 50, 90000]);
  db.mprod.k = a.ops[0].data; assert.equal(luu(db, [k(48, 45)], [], "h1").ops[0].data.lines[0].kq, 50); assert.equal(luu(db, [k(50, 45)], [], "h1").ops[0].data.lines[0].kq, undefined, "về đúng số cũ thì bỏ");
});
test("sửa tiền đã trả; khoản trừ đền không sửa ở đây", () => {
  const x = luu(DB(), [], [{ id: "p", was: 500000, amount: 450000 }]); assert.deepEqual([x.ops[0].c, x.ops[0].data.amount, x.ops[0].data.method], ["mpay", 450000, "cash"]);
  assert.ok(luu(DB(), [], [{ id: "d", was: 90000, amount: 1 }]).error); assert.ok(luu(DB(), [], [{ id: "p", was: 500000, amount: 0 }]).error); assert.ok(luu(DB(), [], [{ id: "p", was: 500000, amount: 1 }], "g1").error);
});
test("số không hợp lệ, phiếu vừa đổi ở máy khác, phiếu của nơi khác thì không lưu gì", () => {
  for (const o of [{ qty: 0 }, { qty: 1.5 }, { qty: -1 }, { gia: -1 }, { gia: 0 }, { gia: 1.5 }, { qty: "9" }, { i: 2, was: [2, 0] }, { i: 9 }, { color: "Trắng" }, { id: "constructor" }, { id: "zz" }]) assert.ok(luu(DB(), [r({ qty: 50, ...o })]).error, JSON.stringify(o));
  assert.equal(luu(DB(), [r({ was: [61, 20000], qty: 50 })]).status, 409); assert.ok(luu(DB(), [r({ qty: 50 })], [], "g1").error);
  assert.ok(luu(DB(), [r({ qty: 50 }), r({ qty: 40 })]).error, "một dòng gửi hai lần"); assert.ok(luu(DB(), [{ id: "s", i: 0, code: "AO", color: "Đen", was: [3, 0], qty: 1, gia: 0 }]).error, "hàng sửa"); assert.ok(luu(DB(), []).error, "không có gì đổi");
});
test("nhân viên chỉ sửa phiếu mình lập; phiếu nhập kho cần quyền hoàn thiện", () => {
  assert.equal(luu(DB(), [r({ qty: 50 })], [], "m1", { ...ME, all: false }).status, 403); assert.ok(luu(DB(), [r({ qty: 50 })], [], "m1", { ...ME, uid: "b", all: false }).ops);
  assert.equal(luu(DB(), [{ id: "k", i: 0, code: "AO", color: "Đen", was: [50, 2000], qty: 45, gia: 2000 }], [], "h1", { ...ME, done: false }).status, 403);
});
