// Phiếu xưởng, phiếu mua NVL, vải phải có giá (CR-064)
import { test } from "node:test";
import assert from "node:assert/strict";
import { slipMiss, slipStop, missText } from "../local/slipcheck.mjs";

const m = (c, d) => slipMiss(c, d).map((x) => x.miss), L = (o) => ({ code: "A", color: "Đen", qty: 5, to: "m1", ...o });
test("giao xưởng phải có giá gia công, xưởng trả phải có tiền công", () => {
  assert.deepEqual(m("mprod", { op: "in", stage: "may", from: "", lines: [L()] }), ["rate"]);
  assert.deepEqual(m("mprod", { op: "in", stage: "may", from: "CUT", lines: [L({ rate: 9 }), L({ to: "LOSS" })] }), []);
  assert.deepEqual(m("mprod", { op: "move", stage: "may", from: "m1", lines: [L({ to: "g1" }), L({ to: "LOSS" })] }), ["wage"]);
  assert.deepEqual(m("mprod", { op: "done", stage: "ht", from: "h1", lines: [L({ to: "KHO", wage: 5 })] }), []);
});
test("không xét: báo cắt, không tính công, tồn đầu kỳ, đối chiếu, hàng hỏng, hàng chi nhánh gửi", () => {
  for (const o of [{ op: "in", stage: "cat", from: "" }, { op: "in", stage: "may", nw: 1 }, { op: "ot", stage: "may" }, { op: "done", from: "h1", dc: "x" }, { op: "dmg", from: "m1" }, { op: "in", stage: "may", br: "b1" }, { op: "move", from: "CUT" }])
    assert.deepEqual(m("mprod", { lines: [L()], ...o }), [], JSON.stringify(o));
});
test("mua NVL, vải phải có đơn giá; trả NCC, bán lại phải có số tiền", () => {
  assert.deepEqual(m("matmv", { type: "buy", lines: [{ mat: "CHI", qty: 2, price: 0 }, { mat: "CUC", qty: 2, price: 5 }] }), ["price"]);
  assert.deepEqual(m("matmv", { type: "use", lines: [{ mat: "CHI", qty: 2, price: 0 }] }), []);
  assert.deepEqual(m("matmv", { type: "use", lines: [{ mat: "CHI", qty: 2, price: 1 }], xr: { kind: "sell", amount: 0 } }), ["amt"]);
  assert.match(missText({ code: "CHI", miss: "price" }), /CHI: chưa có giá/);
});
test("phiếu cũ đã thiếu từ trước vẫn sửa phần khác được; đang đủ mà bỏ giá thì chặn", () => {
  const d = { op: "move", stage: "may", from: "m1", lines: [L({ to: "g1" })] }, ok = { ...d, lines: [L({ to: "g1", wage: 5 })] };
  assert.equal(slipStop("mprod", undefined, d)?.miss, "wage"); assert.equal(slipStop("mprod", d, { ...d, note: "x" }), null);
  assert.equal(slipStop("mprod", ok, d)?.miss, "wage"); assert.equal(slipStop("mprod", d, ok), null);
  const b = { type: "buy", lines: [{ mat: "CHI", qty: 2, price: 0 }] };
  assert.equal(slipStop("matmv", b, { ...b, lines: [{ mat: "CHI", qty: 3, price: 0 }] }), null); assert.equal(slipStop("matmv", null, b)?.miss, "price");
});
