// Chi nhánh nhập hàng nhà cung cấp (CR-009 đợt 4): local/nhapcn.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { step, suppliers } from "../local/nhapcn.mjs";
import { branchStock } from "../local/transfer.mjs";

const DB = () => ({
  branches: { b1: { name: "Q1" }, b2: { name: "Q2" } }, partners: { s1: { kind: "supplier", name: "NCC A", phone: "09" }, k1: { kind: "customer", name: "Khách" } },
  products: { A: { code: "A", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 5 }, cost: 70 } }, moves: {}, bmoves: {}, payments: {},
});
const W = { uid: "u", name: "Lan", branch: "b1", ok: true, edit: true, cancel: true };
const L = (qty = 10, unit = 100000) => [{ code: "A", color: "Đen", size: "S", qty, unit }];
const run = (db, b, w = W) => { const r = step(db, b, w, 1000); for (const o of r.ops || []) if (o.kind === "del") delete db[o.c][o.id]; else db[o.c][o.id] = o.data; return r; };
const save = (o) => ({ a: "save", id: "p1", br: "b1", sup: "s1", lines: L(), paid: 400000, method: "cash", ...o });
const ton = (db) => branchStock(db, "b1").get("A|Đen__S") || 0;

test("nhập 10 cái giá 100.000, trả 400.000: tồn chi nhánh +10, phiếu mua của NCC, tiền ra 400.000, mã hàng không đổi", () => {
  const db = DB(), p0 = JSON.stringify(db.products), r = run(db, save());
  assert.equal(r.error, undefined); assert.equal(ton(db), 10); assert.equal(JSON.stringify(db.products), p0);
  const m = db.moves.p1; assert.deepEqual([m.type, m.partner, m.toBr, m.br, m.lines[0].unit, m.lines[0].cost], ["in", "s1", "b1", undefined, 100000, 100000]);
  assert.deepEqual(Object.values(db.payments).map((y) => [y.dir, y.amount, y.partner, y.move, y.method]), [["out", 400000, "s1", "p1", "cash"]]);
  assert.equal(db.bmoves.p1.at, m.at); assert.equal(run(db, save()).ops.length, 0, "gửi lại không ghi lần hai");
});
test("trả 0 thì không có khoản tiền; trả quá tổng, thiếu giá, sai NCC, sai mã thì không ghi", () => {
  const db = DB(); run(db, save({ paid: 0 })); assert.equal(Object.keys(db.payments).length, 0);
  const c = (o) => step(DB(), save(o), W, 1).status;
  assert.deepEqual([c({ paid: 1000001 }), c({ paid: -1 }), c({ lines: L(10, 0) }), c({ lines: L(0) }), c({ lines: L(1.5) }), c({ lines: [] }), c({ sup: "k1" }), c({ sup: "" }), c({ lines: [{ ...L()[0], color: "Đỏ" }] }), c({ a: "x" })], [400, 400, 400, 400, 400, 400, 422, 422, 400, 400]);
});
test("quyền: chưa tích, chi nhánh khác, nhân viên cửa hàng chính bị từ chối; Chủ shop có quyền thì được", () => {
  const c = (w, o) => step(DB(), save(o), { ...W, ...w }, 1).status;
  assert.deepEqual([c({ ok: false }), c({}, { br: "b2" }), c({ branch: "" }), c({ boss: true, branch: "" }), c({ boss: true, branch: "", ok: false })], [403, 403, 403, undefined, 403]);
  const db = DB(); run(db, save()); assert.equal(step(db, { a: "cancel", id: "p1" }, { ...W, cancel: false }).status, 403); assert.equal(step(db, save({ a: "edit" }), { ...W, edit: false }).status, 403);
  assert.equal(step(db, save({ a: "edit", br: "b2" }), { ...W, branch: "b2" }).status, 403, "sửa phiếu nơi khác");
});
test("sửa: thay cả ba bản, giữ ngày; đổi giá được cả khi đã bán hết", () => {
  const db = DB(); run(db, save()); db.bmoves.x = { br: "b1", type: "out", lines: L(8) };
  assert.equal(step(db, save({ a: "edit", lines: L(7) }), W).status, 409); assert.equal(run(db, save({ a: "edit", lines: L(8, 90000), paid: 100000, method: "transfer" })).error, undefined);
  assert.deepEqual([ton(db), db.moves.p1.lines[0].unit, db.moves.p1.at], [0, 90000, 1000]); assert.deepEqual(Object.values(db.payments).map((y) => [y.amount, y.method]), [[100000, "transfer"]]);
  run(db, save({ a: "edit", lines: L(8), paid: 0 })); assert.equal(Object.keys(db.payments).length, 0);
});
test("hủy: trả lại hết; hàng đã bán thì không hủy được", () => {
  const db = DB(); run(db, save()); db.bmoves.x = { br: "b1", type: "out", lines: L(1) }; assert.equal(step(db, { a: "cancel", id: "p1" }, W).status, 409);
  delete db.bmoves.x; run(db, { a: "cancel", id: "p1" }); assert.deepEqual([ton(db), Object.keys(db.moves), Object.keys(db.payments), db.bmoves.p1.status], [0, [], [], "deleted"]); assert.equal(step(db, { a: "cancel", id: "p1" }, W).status, 409);
});
test("CR-088: hàng đã bán, Chủ shop bấm Vẫn hủy thì hủy được, tồn âm; người khác vẫn bị chặn", () => {
  const db = DB(), boss = { ...W, boss: true, branch: "" }; run(db, save()); db.bmoves.x = { br: "b1", type: "out", lines: L(4) };
  const r0 = step(db, { a: "cancel", id: "p1" }, boss); assert.deepEqual([r0.status, r0.short], [409, "A Đen size S (còn 6)"]);
  const r1 = step(db, { a: "cancel", id: "p1", force: true }, W); assert.deepEqual([r1.status, r1.short], [409, undefined]);
  assert.equal(step(db, { a: "cancel", id: "p1", force: true }, { ...boss, cancel: false }).status, 403);
  run(db, { a: "cancel", id: "p1", force: true }, boss);
  assert.deepEqual([ton(db), Object.keys(db.moves), Object.keys(db.payments), db.bmoves.p1.status, db.bmoves.p1.hist.at(-1).txt], [-4, [], [], "deleted", "10 cái, tồn chi nhánh âm"]);
});
test("danh sách nhà cung cấp chỉ có mã và tên", () => assert.deepEqual(suppliers(DB()), [{ id: "s1", name: "NCC A" }]));
