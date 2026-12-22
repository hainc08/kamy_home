// CR-014 phần B: phí vận chuyển, công nợ từng đơn vị vận chuyển, trả nợ chuyến cũ trước.
import { test } from "node:test";
import assert from "node:assert/strict";
import { feeBad, feeOps, carStat, payOps, unpayOps, tripIds, tripDelIds } from "../local/vanchuyen.mjs";

const who = { uid: "u1", name: "Lan" };
const apply = (db, ops) => { for (const o of ops) { const t = (db[o.c] ||= {}); if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; } return db; };
const base = () => ({ carriers: { xt: { name: "Xe Tùng" }, xh: { name: "Xe Hải" }, old: { name: "Cũ", status: "deleted" } }, capital: {} });
const quy = (db) => Object.values(db.capital).filter((x) => x.paid !== false).reduce((a, x) => a + x.amount, 0); // phần trừ Tồn quỹ
const chi = (db) => Object.values(db.capital).reduce((a, x) => a + x.amount, 0); // phần tính vào chi phí

test("feeBad: còn nợ thì phải có đơn vị vận chuyển còn hoạt động; trả đủ thì không bắt buộc", () => {
  const db = base();
  assert.match(feeBad(db, { fee: 200000, paid: 0, car: "" }), /chọn đơn vị vận chuyển/);
  assert.equal(feeBad(db, { fee: 200000, paid: 200000, car: "" }), "");
  assert.equal(feeBad(db, { fee: 200000, paid: 0, car: "xt" }), "");
  assert.match(feeBad(db, { fee: 200000, paid: 0, car: "old" }), /không còn/);
  assert.match(feeBad(db, { fee: 200000, paid: 250000, car: "xt" }), /lớn hơn phí/);
  assert.match(feeBad(db, { fee: -1, paid: 0, car: "xt" }), /không hợp lệ/);
  assert.equal(feeBad(db, { fee: 0, paid: 0, car: "" }), "");
});

test("feeOps: chưa trả thì một khoản Chưa thanh toán; trả đủ một khoản đã trả; trả một phần thì hai khoản", () => {
  const o = { fee: 200000, method: "cash", car: "xt", at: 100, cat: "Chuyển hàng chi nhánh", note: "n", ref: { bmove: "B1" }, who };
  let db = apply(base(), feeOps("B1", "B1", { ...o, paid: 0 }));
  assert.equal(chi(db), 200000); assert.equal(quy(db), 0);
  assert.deepEqual(Object.keys(db.capital), ["B1-phi"]);
  assert.equal(db.capital["B1-phi"].paid, false); assert.equal(db.capital["B1-phi"].trip, "B1"); assert.equal(db.capital["B1-phi"].bmove, "B1");
  db = apply(base(), feeOps("B1", "B1", { ...o, paid: 200000 }));
  assert.equal(quy(db), 200000); assert.equal(db.capital["B1-phi"].paidAt, 100);
  db = apply(base(), feeOps("B1", "B1", { ...o, paid: 50000 }));
  assert.equal(chi(db), 200000); assert.equal(quy(db), 50000); assert.equal(Object.keys(db.capital).length, 2);
});

test("payOps: trả chuyến cũ trước, trả một phần, không cho trả quá số nợ; người khác không đổi", () => {
  let db = base();
  apply(db, feeOps("B1", "B1", { fee: 200000, paid: 0, method: "cash", car: "xt", at: 100, cat: "c", ref: {}, who }));
  apply(db, feeOps("B2", "B2", { fee: 100000, paid: 0, method: "cash", car: "xt", at: 200, cat: "c", ref: {}, who }));
  apply(db, feeOps("B3", "B3", { fee: 70000, paid: 0, method: "cash", car: "xh", at: 50, cat: "c", ref: {}, who }));
  assert.equal(carStat(db, "xt").owe, 300000);
  assert.match(payOps(db, { car: "xt", amount: 300001, method: "cash", now: 500, who, id: "p0" }).error, /không trả quá/);
  assert.match(payOps(db, { car: "xt", amount: 0, method: "cash", now: 500, who, id: "p0" }).error, /số tiền/);
  const r = payOps(db, { car: "xt", amount: 150000, method: "transfer", now: 500, who, id: "p1" });
  assert.equal(r.error, undefined); apply(db, r.ops);
  const s = carStat(db, "xt");
  assert.equal(s.owe, 150000); assert.equal(s.paid, 150000); assert.equal(s.fee, 300000);
  assert.deepEqual(s.trips.map((t) => [t.trip, t.owe]), [["B1", 50000], ["B2", 100000]]);
  assert.equal(carStat(db, "xh").owe, 70000);
  assert.equal(chi(db), 370000); assert.equal(quy(db), 150000);
  const paid = Object.values(db.capital).find((x) => x.carpay === "p1");
  assert.equal(paid.paidAt, 500); assert.equal(paid.method, "transfer"); assert.equal(paid.trip, "B1");
  assert.deepEqual(db.carpay.p1.parts.map((p) => p.amt), [150000]);
  assert.equal(db.carpay.p1.amount, 150000); assert.equal(db.carpay.p1.car, "xt");
  // trả tiếp 200.000: hết B1 (50.000) rồi B2 (100.000) là 150.000 — quá số nợ
  assert.match(payOps(db, { car: "xt", amount: 200000, method: "cash", now: 600, who, id: "p2" }).error, /không trả quá/);
  apply(db, payOps(db, { car: "xt", amount: 150000, method: "cash", now: 600, who, id: "p2" }).ops);
  assert.equal(carStat(db, "xt").owe, 0); assert.equal(quy(db), 300000);
});

test("unpayOps: hủy một lần trả thì nợ và Tồn quỹ về như trước, chi phí không đổi", () => {
  const db = base();
  apply(db, feeOps("B1", "B1", { fee: 200000, paid: 0, method: "cash", car: "xt", at: 100, cat: "c", ref: {}, who }));
  apply(db, payOps(db, { car: "xt", amount: 150000, method: "cash", now: 500, who, id: "p1" }).ops);
  apply(db, payOps(db, { car: "xt", amount: 50000, method: "cash", now: 600, who, id: "p2" }).ops);
  apply(db, unpayOps(db, "p1", who, 700).ops);
  assert.equal(carStat(db, "xt").owe, 150000); assert.equal(quy(db), 50000); assert.equal(chi(db), 200000);
  assert.equal(db.carpay.p1.status, "deleted");
  assert.match(unpayOps(db, "p1", who, 800).error, /đã hủy/);
  assert.match(unpayOps(db, "nope", who, 800).error, /Không tìm thấy/);
});

test("hủy chuyến: tripIds trả mọi khoản của chuyến, kể cả phần đã tách khi trả", () => {
  const db = base();
  apply(db, feeOps("B1", "B1", { fee: 200000, paid: 0, method: "cash", car: "xt", at: 100, cat: "c", ref: {}, who }));
  apply(db, payOps(db, { car: "xt", amount: 150000, method: "cash", now: 500, who, id: "p1" }).ops);
  const ids = tripIds(db, "B1");
  assert.equal(ids.length, 2);
  const back = ids.reduce((a, id) => a + (db.capital[id].paid !== false ? db.capital[id].amount : 0), 0);
  assert.equal(back, 150000); // cộng lại vào Tồn quỹ khi hủy
  for (const id of ids) delete db.capital[id];
  assert.equal(carStat(db, "xt").owe, 0); assert.equal(chi(db), 0);
});

test("tripDelIds: hủy chuyến xóa phần chưa trả và phần trả lúc ghi phiếu; phần đã trả qua một lần trả còn hiệu lực thì giữ", () => {
  const db = base();
  db.capital = { "a-phi": { kind: "exp", trip: "a", car: "xt", amount: 50, paid: true, paidAt: 1 }, "a-phi-n": { kind: "exp", trip: "a", car: "xt", amount: 30, paid: false },
    "a-phi-n-p1": { kind: "exp", trip: "a", car: "xt", amount: 20, paid: true, carpay: "p1" }, "a-phi-q": { kind: "exp", trip: "a", car: "xt", amount: 9, paid: true, carpay: "p2" }, b: { kind: "exp", trip: "b", amount: 1 } };
  db.carpay = { p1: { car: "xt" }, p2: { car: "xt", status: "deleted" } };
  assert.deepEqual(tripDelIds(db, "a").sort(), ["a-phi", "a-phi-n", "a-phi-q"]);
});
