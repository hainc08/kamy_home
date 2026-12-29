// Lô hàng còn ở từng nơi gia công (CR-067): mỗi phiếu giao là một lô, hàng ra trừ vào lô vào trước
import test from "node:test";
import assert from "node:assert/strict";
import { loOf } from "../local/lohang.mjs";

const L = (color, qty, to, code = "A1") => ({ code, color, qty, to }), co = (u) => u !== "xoa";
const gon = (D) => loOf(D, co).map((x) => [x.id, x.u, x.q]);

test("mỗi phiếu giao là một lô, mới nhất đứng trước; một phiếu giao hai nơi là hai lô", () => {
  const D = [{ id: "a", op: "in", lines: [L("Đen", 10, "m1"), L("Trắng", 5, "m1")], at: 1 }, { id: "b", op: "in", from: "CUT", lines: [L("Đen", 4, "m1"), L("Đen", 6, "m2")], at: 2 }];
  assert.deepEqual(gon(D), [["b", "m1", 4], ["b", "m2", 6], ["a", "m1", 15]]);
});
test("hàng chuyển đi trừ lô vào trước; chuyển hết thì lô mất, sang nơi mới thành lô mới", () => {
  const D = [{ id: "a", op: "in", lines: [L("Đen", 10, "m1")], at: 1 }, { id: "b", op: "in", lines: [L("Đen", 8, "m1")], at: 2 }, { id: "c", op: "move", from: "m1", lines: [L("Đen", 12, "g1")], at: 3 }];
  assert.deepEqual(gon(D), [["c", "g1", 12], ["b", "m1", 6]]);
});
test("chỉ trừ đúng mã, đúng màu", () => {
  const D = [{ id: "a", op: "in", lines: [L("Đen", 10, "m1"), L("Đen", 7, "m1", "B2")], at: 1 }, { id: "c", op: "move", from: "m1", lines: [L("Đen", 10, "g1")], at: 3 }], x = loOf(D, co).find((l) => l.u === "m1");
  assert.deepEqual([x.q, x.ma], [7, { B2: { "Đen": 7 } }]);
});
test("nhập kho, hao hụt không thành lô; hàng thừa cộng lại cho nơi giao", () => {
  const D = [{ id: "a", op: "in", lines: [L("Đen", 10, "h1")], at: 1 }, { id: "d", op: "done", from: "h1", lines: [L("Đen", 6, "KHO"), L("Đen", 1, "LOSS")], extra: [{ code: "A1", color: "Đen", qty: 2 }], at: 2 }];
  assert.deepEqual(gon(D), [["a", "h1", 5]]);
});
test("nơi đã xóa không tính; phiếu thanh lý hàng hỏng không có nơi nhận", () => {
  assert.deepEqual(gon([{ id: "a", op: "in", lines: [L("Đen", 10, "xoa")], at: 1 }, { id: "t", op: "dmg", lines: [{ code: "A1", color: "Đen", qty: 1 }], at: 2 }]), []);
});
test("tổng số cái của các lô bằng số nơi đó đang cầm, kể cả phiếu xuất ghi trước phiếu nhập", () => {
  const D = [{ id: "c", op: "move", from: "m1", lines: [L("Đen", 3, "g1")], at: 1 }, { id: "a", op: "in", lines: [L("Đen", 10, "m1")], at: 5 }];
  assert.deepEqual(gon(D), [["a", "m1", 7], ["c", "g1", 3]]);
});
test("hàng gửi sửa là lô riêng, giao hàng thường không trừ vào; sửa xong thì hết (CR-082)", () => {
  const D = [{ id: "a", op: "in", lines: [L("Đen", 10, "m1")], at: 1 }, { id: "s", op: "move", from: "h1", s0: 1, lines: [{ ...L("Đen", 3, "m1"), sua: 1 }], at: 2 }, { id: "c", op: "move", from: "m1", lines: [L("Đen", 10, "g1")], at: 3 }];
  const m = (D) => loOf(D, (u) => u === "m1").map((x) => [x.id, x.q, x.sua || 0]);
  assert.deepEqual(m(D), [["s", 3, 1]]); assert.deepEqual(m([...D, { id: "x", op: "move", from: "m1", lines: [{ ...L("Đen", 3, "h1"), sua: 1 }], at: 4 }]), []);
});
