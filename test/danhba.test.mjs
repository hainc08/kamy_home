import test from "node:test";
import assert from "node:assert/strict";
import { danhBa, chuaXem } from "../local/danhba.mjs";
const l = (qty, unit) => [{ code: "A", color: "Đen", size: "S", qty, unit }];
const D = { PA: { k: { name: "Khách" }, x: { name: "An" }, n: { name: "NCC" } }, MV: [{ id: "a", type: "out", partner: "k", at: 5, lines: l(2, 100) }, { id: "z", type: "adj", partner: "k", at: 99, lines: l(1, 1) }], PY: [{ partner: "k", move: "a", dir: "in", amount: 50, at: 5 }, { partner: "k", dir: "in", amount: 30, at: 7 }],
  BRS: { b: { name: "Q1" }, c: { name: "Đã xóa", status: "deleted" } }, BM: [{ id: "m", br: "b", type: "out", partner: "k", at: 9, lines: l(1, 200) }, { id: "h", br: "b", type: "in", at: 20, status: "deleted", lines: l(1, 0) }], BPY: [{ br: "b", bmove: "m", partner: "k", dir: "in", amount: 9, at: 9 }],
  MSUP: { v: { name: "Vải" } }, MMV: [{ type: "buy", supId: "v", at: 3, lines: [{ mat: "V", qty: 2, price: 40 }] }, { type: "use", at: 4, xr: { kind: "ret", sup: "v", amount: 40 } }], MSPAY: [{ sup: "v", amount: 10, at: 2 }],
  MU: { u: { name: "May" } }, MP: [{ op: "in", from: "", at: 1, lines: [{ code: "A", color: "Đen", qty: 6, to: "u" }, { code: "A", color: "Đỏ", qty: 4, to: "u" }] }, { op: "move", from: "u", at: 6, wage: 70, lines: [{ code: "A", color: "Đen", qty: 5, to: "g" }] }], MPY: [{ unit: "u", amount: 20, kind: "pen", at: 6.5 }] };
test("gom giao dịch từng người, mới nhất đứng đầu; tiền kèm phiếu không tính hai lần; phiếu xóa, chi nhánh xóa bỏ ra", () => {
  const L = danhBa(D), g = (k) => L.find((x) => x.k === k)?.E.map((e) => [e.at, e.t, e.q, e.v]);
  assert.deepEqual(L.map((x) => x.k), ["pa:k", "br:b", "mu:u", "sup:v", "pa:x", "pa:n"]);
  assert.deepEqual(g("pa:k"), [[9, "out", 1, 200], [7, "tien-in", undefined, 30], [5, "out", 2, 200]]); assert.deepEqual(g("br:b"), [[9, "out", 1, 200]]);
  assert.deepEqual(g("sup:v"), [[4, "tra", undefined, 40], [3, "mua", undefined, 80], [2, "tien-out", undefined, 10]]); assert.deepEqual(g("mu:u"), [[6.5, "den", undefined, 20], [6, "giao", 5, 70], [1, "nhan", 10, undefined]]);
});
test("số chưa xem: tính từ lúc bắt đầu dùng, xem rồi thì về 0, có thêm thì lên lại", () => {
  const k = danhBa(D).find((x) => x.k === "pa:k"); assert.equal(chuaXem(k, { t0: 0, s: {} }), 3); assert.equal(chuaXem(k, { t0: 6, s: {} }), 2); assert.equal(chuaXem(k, { t0: 6, s: { "pa:k": 9 } }), 0); assert.equal(chuaXem(k, { t0: 6, s: { "pa:k": 8 } }), 1);
});
test("nhóm không được xem thì không có trong danh bạ", () => assert.deepEqual(danhBa({ MU: D.MU, MP: D.MP, MV: D.MV, PY: D.PY }).map((x) => x.k), ["mu:u"]));
