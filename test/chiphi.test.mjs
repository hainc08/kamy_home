// Chi phí, lương từng chi nhánh (CR-009 đợt 3): local/chiphi.mjs, brview.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { capBr, capBad, costSum, salDups, SAL } from "../local/chiphi.mjs";
import { see } from "../local/brview.mjs";

const db = { branches: { b1: { name: "Q1" }, b2: { name: "Q2", status: "deleted" } }, bmoves: { t1: { br: "b1", type: "in" } }, transfers: { t2: { br: "b1" } } };
const e = (o) => ({ kind: "exp", cat: "Điện", amount: 100, at: 5, ...o });

test("khoản chi thuộc nơi nào: theo br, phí chuyển hàng theo chi nhánh nhận, còn lại là cửa hàng chính", () => {
  assert.deepEqual([e(), e({ br: "b1" }), e({ bmove: "t1" }), e({ trip: "t2" }), e({ bmove: "t1", br: "" }), e({ trip: "mv-1" }), { kind: "cap", br: "b1" }].map((x) => capBr(db, x)), ["", "b1", "b1", "b1", "", "", ""]);
});
test("ghi nơi chịu chi phí: chi nhánh phải còn, chỉ khoản chi phí", () => {
  assert.equal(capBad(db, undefined, e()), ""); assert.equal(capBad(db, undefined, e({ br: "b1" })), ""); assert.equal(capBad(db, e({ br: "b2" }), e({ br: "b2", note: "x" })), "", "khoản cũ của chi nhánh đã xóa vẫn sửa được");
  for (const x of [e({ br: "b2" }), e({ br: "la" }), e({ br: 1 }), { kind: "inv", br: "b1" }, { kind: "draw", br: "b1" }]) assert.notEqual(capBad(db, undefined, x), "");
});
test("tổng chi phí, lương, chưa trả của một nơi", () => {
  const L = [e({ br: "b1" }), e({ br: "b1", cat: SAL, amount: 700, paid: false }), e({ bmove: "t1", amount: 30 }), e({ amount: 9 }), e({ br: "b1", at: 99 }), e({ br: "b1", status: "deleted" })];
  const s = costSum(db, L, "b1", 0, 10); assert.deepEqual([s.exp, s.sal, s.due, s.L.length], [130, 700, 700, 3]); assert.equal(costSum(db, L, "", 0, 10).exp, 9);
});
test("trùng người trong cùng tháng, không phân biệt dấu, chữ hoa", () => {
  const at = new Date(2026, 11, 3).getTime(), L = [e({ cat: SAL, emp: "Nguyễn Lan", at })];
  assert.equal(salDups(L, ["nguyen  lan"], new Date(2026, 11, 30)).length, 1); assert.equal(salDups(L, ["Nguyễn Lan"], new Date(2027, 0, 3)).length, 0); assert.equal(salDups(L, ["Hoa"], at).length, 0);
});
test("máy chi nhánh: chỉ người xem được lãi nhận chi phí của chi nhánh mình, không có tên và lương tháng từng người", () => {
  const s = e({ br: "b1", cat: SAL, emp: "Lan", salBase: 9, offDays: 1, workDays: 26, note: "Lương Lan" });
  assert.equal(see(db, "b1", "u", "capital", "x", s, false), undefined); assert.equal(see(db, "b3", "u", "capital", "x", s, true), undefined); assert.equal(see(db, "b1", "u", "capital", "x", e(), true), undefined); assert.equal(see(db, "b1", "u", "capital", "x", { kind: "cap", br: "b1" }, true), undefined);
  const x = see(db, "b1", "u", "capital", "x", s, true); assert.ok(!/Lan|salBase|offDays/.test(JSON.stringify(x))); assert.equal(x.amount, 100);
  assert.equal(see(db, "b1", "u", "capital", "x", e({ bmove: "t1" }), true).br, "b1");
});
