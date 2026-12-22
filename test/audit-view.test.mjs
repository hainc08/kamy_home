// Ai xem được dòng lịch sử nào, thấy những gì (CR-005). Dùng hàm thuần, phần API ở test/ticket.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { viewAudit, opOf } from "../local/audit-view.mjs";

const J = JSON.stringify;
const who = (rights = [], branch = "") => ({ all: false, right: (k) => rights.includes(k), branch });
const e = (c, o = {}) => ({ op: "edit", c, id: "x", ch: [["note", '"a"', '"b"']], ...o });

test("Admin, Chủ shop thấy nguyên dòng", () => {
  const x = e("capital", { ch: [["amount", "1", "2"]] });
  assert.equal(viewAudit(x, { all: true }), x);
});
test("nhóm dữ liệu không có quyền xem thì không thấy dòng", () => {
  for (const [c, r] of [["capital", "i_view"], ["mats", "i_view"], ["settings", "i_view"], ["mpay", "m_pay"], ["mprod", "m_view"], ["payments", "k_view"], ["bpays", "k_view"], ["partners", "k_view"], ["ksclose", "k_view"]]) {
    assert.equal(viewAudit(e(c), who()), null, c);
    assert.ok(viewAudit(e(c), who([r, "m_pay", "p_cost"])), c + " có " + r);
  }
  for (const c of ["accounts", "staff", "invites", "pin"]) assert.equal(viewAudit(e(c), who(["h_view", "i_view", "m_pay", "k_view", "p_cost"])), null, c);
  assert.ok(viewAudit(e("products"), who()));
});
test("thiếu p_cost: không còn giá vốn ở đường dẫn, trong dòng hàng, trong bản đã xóa, giá nhập", () => {
  const row = J({ code: "A", qty: 1, unit: 5000, cost: 4321 });
  const x = e("products", { ch: [["cost", "4321", "4400"], ["costPrev", undefined, J({ c0: 4321 })], ["price", "1", "2"]], old: J({ code: "A", cost: 4321 }) });
  const v = viewAudit(x, who());
  assert.deepEqual(v.ch, [["price", "1", "2"]]); assert.ok(!J(v).includes("4321"));
  const ban = viewAudit(e("moves", { ty: "out", ch: [["lines.A Đen", row, J([JSON.parse(row)])]] }), who());
  assert.ok(!J(ban).includes("4321") && J(ban).includes("5000"), "phiếu bán còn giá bán");
  const nhap = viewAudit(e("moves", { ty: "in", ch: [["lines.A Đen", row, row], ["note", '"a"', '"b"']] }), who());
  assert.ok(!J(nhap).includes("5000"), "phiếu nhập: đơn giá chính là giá vốn");
  assert.ok(J(viewAudit(x, who(["p_cost"]))).includes("4321"));
});
test("che xong không còn gì để xem thì bỏ dòng", () => {
  assert.equal(viewAudit(e("products", { ch: [["cost", "1", "2"]] }), who()), null);
});
test("thiếu m_pay: không thấy tiền công", () => {
  const v = viewAudit(e("mprod", { ch: [["wage", "777", "888"], ["lines.A", J({ qty: 1, rate: 777 }), J({ qty: 2, rate: 777 })]] }), who(["m_view"]));
  assert.ok(!/777|888/.test(J(v))); assert.equal(v.ch.length, 1);
});
test("người của chi nhánh chỉ thấy dòng của chi nhánh mình", () => {
  const w = who(["k_view"], "b1");
  assert.ok(viewAudit(e("bmoves", { br: "b1" }), w));
  assert.equal(viewAudit(e("bmoves", { br: "b2" }), w), null);
  assert.equal(viewAudit(e("products"), w), null, "dòng của cửa hàng chính");
});
test("loại việc: xóa mềm là xóa, mở lại là khôi phục", () => {
  assert.equal(opOf(e("bmoves", { ch: [["status", undefined, '"deleted"']] })), "del");
  assert.equal(opOf(e("bmoves", { ch: [["status", '"deleted"', '""']] })), "res");
  assert.equal(opOf(e("cutords", { ch: [["status", '"open"', '"done"']] })), "edit");
  assert.equal(opOf(e("moves", { op: "add", ty: "adj" })), "edit", "kiểm kê là sửa tồn");
  assert.equal(opOf(e("moves", { op: "add", ty: "out" })), "add");
  assert.equal(opOf(e("moves", { op: "del" })), "del");
});
