// CR-041: cước nhập vải nợ bên vận chuyển riêng, không nằm trong nợ nhà cung cấp, không vào chi phí.
import { test } from "node:test";
import assert from "node:assert/strict";
import { recalc } from "../local/tygialo.mjs";
import { matLedger, oweOf, frtOf } from "../local/tygia.mjs";
import { carStat, payOps, unpayOps, frtSync, frtBad, feeOps } from "../local/vanchuyen.mjs";

const who = { uid: "u1", name: "Lan" };
const run = (db, ops) => { for (const o of ops) { const t = (db[o.c] ||= {}); if (o.kind === "del") delete t[o.id]; else t[o.id] = structuredClone(o.data); } return db; };
const L = (o) => Object.entries(o || {}).map(([id, d]) => ({ ...d, id }));
const ncc = (db) => oweOf(matLedger("v", L(db.matmv), L(db.msupay), db.msup.v.nd));
const quy = (db) => Object.values(db.capital).reduce((a, x) => a + (x.paid !== false ? x.amount : 0), 0);
const chi = (db) => Object.values(db.capital).filter((x) => x.kind === "exp").reduce((a, x) => a + x.amount, 0);
const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) <= e, `${a} khác ${b}`);
const S = (o = {}) => ({ type: "buy", supId: "v", paid: 0, at: 10, lines: [{ mat: "V", qty: 100, price: 40000 }], fab: { q: 100, cny: 35000, rate: 1, cur: "vnd", ship: 500000, total: 4000000 }, frt: { car: "xt", paid: 0, method: "cash" }, ...o });
const C = (o = {}) => S({ lines: [{ mat: "V", qty: 100, price: 38500 }], fab: { q: 100, cny: 10, rate: 3500, ship: 350000, total: 3850000 }, fx: { rate: 3500, ship: 100, sc: "cny", cp: [1000] }, ...o });
const DB = (b) => ({ mats: { V: { unit: "m", stock: 100, price: b.lines[0].price } }, msup: { v: { name: "NCC" } }, msupay: {}, matmv: { b }, carriers: { xt: { name: "Xe Tùng" }, xh: { name: "Xe Hải" } }, capital: {}, carpay: {}, products: {}, moves: {}, payments: {}, partners: {}, settings: {}, mprod: {}, bmoves: {} });
const save = (db, id, next) => { run(db, [next ? { kind: "set", c: "matmv", id, data: next } : { kind: "del", c: "matmv", id }, ...frtSync(db, id, next, who)]); return db; };

test("tách nợ: vải 3.500.000 nợ NCC, cước 500.000 nợ bên vận chuyển; phiếu cũ giữ nguyên", () => {
  const db = DB(S());
  assert.deepEqual(ncc(db), { cny: 0, vnd: 3500000 }); assert.equal(carStat(db, "xt").owe, 500000); assert.equal(chi(db), 0);
  assert.equal(recalc(db, who, 1).length, 0, "giá vốn không đổi");
  const old = DB(S({ frt: undefined })); assert.equal(frtOf(old.matmv.b), null); assert.deepEqual(ncc(old), { cny: 0, vnd: 4000000 }); assert.equal(carStat(old, "xt").owe, 0);
});
test("trả cước 200.000: quỹ trừ 200.000, còn nợ 300.000, nợ NCC không đổi, không vào chi phí; hủy lần trả thì về như cũ", () => {
  const db = DB(S()); assert.equal(payOps(db, { car: "xt", amount: 600000, now: 20, who, id: "p" }).status, 409);
  run(db, payOps(db, { car: "xt", amount: 200000, method: "transfer", now: 20, who, id: "p" }).ops);
  assert.deepEqual([quy(db), chi(db), carStat(db, "xt").owe, ncc(db).vnd], [200000, 0, 300000, 3500000]);
  assert.deepEqual(L(db.capital).map((x) => [x.kind, x.method, x.car, x.carpay]), [["frt", "transfer", "xt", "p"]]);
  run(db, unpayOps(db, "p", who, 30).ops); assert.deepEqual([quy(db), carStat(db, "xt").owe], [0, 500000]);
});
test("trả lúc ghi phiếu: một lần trả; sửa số, bỏ trả, ghi lại không nhân đôi", () => {
  const db = DB(S()), f = (paid) => S({ frt: { car: "xt", paid, method: "cash" } });
  save(db, "b", f(200000)); assert.deepEqual([quy(db), carStat(db, "xt").owe, Object.keys(db.carpay)], [200000, 300000, ["fr-b"]]);
  assert.equal(frtSync(db, "b", f(200000), who).length, 0, "ghi lại không đổi gì");
  save(db, "b", f(500000)); assert.deepEqual([quy(db), carStat(db, "xt").owe], [500000, 0]);
  save(db, "b", f(0)); assert.deepEqual([quy(db), carStat(db, "xt").owe, L(db.carpay).length], [0, 500000, 0]);
  save(db, "b", f(200000)); run(db, unpayOps(db, "fr-b", who, 40).ops);
  assert.deepEqual([quy(db), carStat(db, "xt").owe, db.matmv.b.frt.paid], [0, 500000, 0], "hủy ở màn vận chuyển thì phiếu cũng về 0");
});
test("đổi bên vận chuyển, đổi tiền cước: nợ theo số mới", () => {
  const db = DB(S()); save(db, "b", S({ frt: { car: "xh", paid: 100000, method: "cash" }, fab: { ...S().fab, ship: 700000 }, lines: [{ mat: "V", qty: 100, price: 42000 }] }));
  assert.deepEqual([carStat(db, "xt").owe, carStat(db, "xh").owe, ncc(db).vnd], [0, 600000, 3500000]);
});
test("xóa phiếu: hết nợ, tiền đã trả thành trả trước và trừ vào phiếu sau; khôi phục về đúng số cũ", () => {
  const b = S({ frt: { car: "xt", paid: 200000, method: "cash" } }), db = DB(S()); save(db, "b", b);
  save(db, "b", undefined); assert.deepEqual([quy(db), carStat(db, "xt").owe, ncc(db).vnd], [200000, -200000, 0]);
  db.matmv.z = S({ at: 50 }); assert.equal(carStat(db, "xt").owe, 300000); delete db.matmv.z;
  save(db, "b", b); assert.deepEqual([quy(db), carStat(db, "xt").owe], [200000, 300000]);
});
test("trả đủ không chọn bên vận chuyển: không nợ ai; xóa phiếu thì tiền về quỹ", () => {
  const db = DB(S()); save(db, "b", S({ frt: { car: "", paid: 500000, method: "cash" } })); assert.deepEqual([quy(db), L(db.carpay).length], [500000, 0]);
  save(db, "b", undefined); assert.equal(quy(db), 0);
});
test("frtBad: còn nợ phải chọn bên vận chuyển; trả đủ thì không bắt buộc; không trả quá cước", () => {
  const db = DB(S()), f = (car, paid) => frtBad(db, S({ frt: { car, paid } }));
  assert.match(f("", 0), /chọn đơn vị vận chuyển/); assert.equal(f("", 500000), ""); assert.equal(f("xt", 0), ""); assert.match(f("xt", 600000), /lớn hơn/); assert.match(f("mat", 0), /không còn/);
  assert.equal(frtBad(db, C({ frt: { car: "xt", paid: 350000 } })), ""); assert.equal(frtBad(db, S({ frt: undefined })), "");
});
test("cước bằng tệ: nợ hiện tệ, trả theo tỷ giá lúc trả thì giá vốn lô theo tiền thực trả; nợ NCC tính riêng tỷ giá", () => {
  const db = DB(C()); assert.deepEqual(ncc(db), { cny: 1000, vnd: 0 }); let s = carStat(db, "xt"); assert.deepEqual([s.cny, s.owe], [100, 350000]);
  assert.equal(payOps(db, { car: "xt", cny: 101, rate: 3600, now: 20, who, id: "p" }).status, 409); assert.equal(payOps(db, { car: "xt", cny: 40, rate: 5, now: 20, who, id: "p" }).status, 400);
  run(db, payOps(db, { car: "xt", cny: 40, rate: 3600, now: 20, who, id: "p" }).ops); s = carStat(db, "xt");
  assert.deepEqual([quy(db), s.cny, s.owe, db.carpay.p.cny], [144000, 60, 210000, 40]);
  run(db, recalc(db, who, 1)); near(db.matmv.b.lines[0].price, 38540); assert.equal(recalc(db, who, 1).length, 0);
  db.msupay.a = { sup: "v", cny: 1000, rate: 3600, amount: 3600000, at: 30 }; run(db, recalc(db, who, 1)); near(db.matmv.b.lines[0].price, 39540); assert.deepEqual(ncc(db), { cny: 0, vnd: 0 });
  run(db, payOps(db, { car: "xt", amount: 210000, now: 40, who, id: "q" }).ops); s = carStat(db, "xt"); assert.deepEqual([s.cny, s.owe], [0, 0]);
});
test("một đơn vị vừa có phí chuyển hàng vừa có cước vải: trả khoản cũ trước, chi phí chỉ tính phí chuyển hàng", () => {
  const db = DB(S()); run(db, feeOps("B1", "B1", { fee: 200000, paid: 0, method: "cash", car: "xt", at: 5, cat: "c", ref: {}, who }));
  assert.equal(carStat(db, "xt").owe, 700000); run(db, payOps(db, { car: "xt", amount: 300000, now: 20, who, id: "p" }).ops);
  assert.deepEqual([quy(db), chi(db), carStat(db, "xt").owe], [300000, 200000, 400000]); assert.deepEqual(carStat(db, "xt").trips.map((t) => t.owe), [0, 400000]);
  run(db, unpayOps(db, "p", who, 30).ops); assert.deepEqual([quy(db), chi(db), carStat(db, "xt").owe], [0, 200000, 700000]);
});
