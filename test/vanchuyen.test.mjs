// CR-014 phần B: phí vận chuyển, công nợ từng đơn vị vận chuyển, trả nợ chuyến cũ trước.
import { test } from "node:test";
import assert from "node:assert/strict";
import { feeBad, feeOps, carStat, payOps, unpayOps, tripIds, tripDelIds, carFix } from "../local/vanchuyen.mjs";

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

// CR-082: sửa phí chuyến, tiền đã trả ngay trên bảng của đơn vị vận chuyển
const phi = (db, trip, fee, paid, at) => apply(db, feeOps(trip, trip, { fee, paid, method: "cash", car: "xt", at, cat: "Vận chuyển trở hàng", note: "n", who }));
const sua = (db, b) => { const r = carFix(db, { car: "xt", ...b }, who, 999, "N"); if (r.ops) apply(db, r.ops); return r; };

test("carFix: đổi phí chuyến chưa trả, trả một phần, trả đủ: chi phí và nợ theo, tiền đã trả giữ nguyên", () => {
  let db = phi(base(), "A", 200000, 0, 100);
  assert.ok(!sua(db, { rows: [{ trip: "A", was: 200000, fee: 250000 }] }).error); assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [250000, 0, 250000]);
  db = phi(base(), "A", 200000, 50000, 100);
  sua(db, { rows: [{ trip: "A", was: 200000, fee: 120000 }] }); assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [120000, 50000, 70000]);
  db = phi(base(), "A", 200000, 200000, 100);
  sua(db, { rows: [{ trip: "A", was: 200000, fee: 230000 }] }); assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [230000, 200000, 30000]);
  const n = Object.values(db.capital).find((x) => x.paid === false); assert.deepEqual([n.trip, n.paidAt, n.car, n.at], ["A", undefined, "xt", 100]);
});

test("carFix: phí mới thấp hơn số đã trả: bớt phần trả lúc ghi phiếu, không đụng lần trả riêng", () => {
  let db = phi(base(), "A", 200000, 200000, 100);
  sua(db, { rows: [{ trip: "A", was: 200000, fee: 180000 }] }); assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [180000, 180000, 0]);
  db = phi(base(), "A", 200000, 0, 100); apply(db, payOps(db, { car: "xt", amount: 150000, method: "cash", now: 200, who, id: "P" }).ops);
  const r = sua(db, { rows: [{ trip: "A", was: 200000, fee: 120000 }] }); assert.equal(r.status, 409); assert.match(r.error, /đã trả 150.000/i); assert.equal(chi(db), 200000);
});

test("carFix: phí ghi trên phiếu chuyển chi nhánh đổi theo", () => {
  const db = phi({ ...base(), bmoves: { A: { type: "in", br: "b1", fee: 200000, lines: [] } } }, "A", 200000, 0, 100);
  sua(db, { rows: [{ trip: "A", was: 200000, fee: 90000 }] }); assert.equal(db.bmoves.A.fee, 90000); assert.equal(db.bmoves.A.br, "b1");
});

test("carFix: sửa số tiền một lần trả: giữ ngày, cách trả; nợ tính lại từ chuyến cũ nhất", () => {
  const db = phi(phi(base(), "A", 200000, 0, 100), "B", 100000, 0, 150); apply(db, payOps(db, { car: "xt", amount: 250000, method: "transfer", note: "ck", now: 200, who, id: "P" }).ops);
  const r = sua(db, { pays: [{ id: "P", was: 250000, amount: 220000 }] }); assert.ok(!r.error, r.error);
  assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [300000, 220000, 80000]);
  const L = Object.values(db.carpay).filter((x) => x.status !== "deleted"); assert.deepEqual([L.length, L[0].amount, L[0].at, L[0].method, L[0].note], [1, 220000, 200, "transfer", "ck"]);
  assert.ok(Object.values(db.capital).filter((x) => x.paid).every((x) => x.paidAt === 200));
  const id = Object.keys(db.carpay).find((k) => db.carpay[k].status !== "deleted"); const r2 = carFix(db, { car: "xt", pays: [{ id, was: 220000, amount: 300000 }] }, who, 1000, "M"); apply(db, r2.ops);
  assert.deepEqual([chi(db), quy(db), carStat(db, "xt").owe], [300000, 300000, 0], "sửa lần hai không mất, không nhân đôi khoản nào");
});

test("carFix: trả quá nợ, số cũ sai, cước nhập vải, trả bằng tệ thì từ chối", () => {
  const db = phi(base(), "A", 200000, 0, 100); apply(db, payOps(db, { car: "xt", amount: 50000, method: "cash", now: 200, who, id: "P" }).ops); db.carpay.F = { car: "xt", amount: 10, mm: "z", at: 1 }; db.carpay.T = { car: "xt", amount: 10, cny: 1, rate: 10, at: 1 };
  const k = JSON.stringify(db), st = (b) => carFix(db, { car: "xt", ...b }, who, 9, "N").status;
  assert.deepEqual([st({ pays: [{ id: "P", was: 50000, amount: 900000 }] }), st({ pays: [{ id: "P", was: 1, amount: 40000 }] }), st({ rows: [{ trip: "A", was: 1, fee: 5 }] }), st({ rows: [{ trip: "mm-z", was: 1, fee: 5 }] }), st({ pays: [{ id: "F", was: 10, amount: 5 }] }), st({ pays: [{ id: "T", was: 10, amount: 5 }] }), st({ rows: [{ trip: "A", was: 200000, fee: 0 }] }), st({})], [409, 409, 409, 409, 409, 409, 400, 400]);
  assert.equal(JSON.stringify(db), k, "không đổi dữ liệu");
});
