import test from "node:test";
import assert from "node:assert/strict";
import { soXuong, dongHang, soDu, conNo } from "../local/socai.mjs";
import { loOf } from "../local/lohang.mjs";
const l = (color, qty, to, o) => ({ code: "A1", color, qty, to, ...o });
test("ghép lần nhận với lần trả, trừ lô trước; hàng hỏng tách riêng", () => {
  const D = [{ id: "n1", op: "in", from: "", at: 1, lines: [l("Đen", 60, "m1"), l("Trắng", 40, "m1")] }, { id: "n2", op: "in", from: "", at: 2, lines: [l("Đen", 50, "m1")] },
    { id: "t1", op: "move", from: "m1", at: 3, wage: 1400000, lines: [l("Đen", 70, "g1", { wage: 20000 }), l("Đen", 2, "LOSS")] }];
  const r = soXuong(D, "m1");
  assert.deepEqual(r.xong.map((x) => [x.vao, x.ra, x.mau, x.q, x.hong, x.tien]), [["n2", "t1", { Đen: 10 }, 10, 0, 200000], ["n2", "t1", { Đen: 2 }, 0, 2, 0], ["n1", "t1", { Đen: 60 }, 60, 0, 1200000]]);
  assert.deepEqual(r.cam.map((x) => [x.vao, x.mau, x.q, x.nhan]), [["n2", { Đen: 38 }, 38, 50], ["n1", { Trắng: 40 }, 40, 40]]);
  assert.deepEqual(r.tong, { cam: 78, tra: 70, hong: 2, tien: 1400000 });
  assert.equal(loOf(D, (u) => u === "m1").reduce((a, x) => a + x.q, 0), r.tong.cam);
});
test("màu khác giá thì tách dòng; cùng giá thì gộp", () => {
  const r = soXuong([{ id: "n", op: "in", at: 1, lines: [l("Đen", 5, "g"), l("Trắng", 5, "g"), l("Đỏ", 5, "g")] }, { id: "t", op: "move", from: "g", at: 2, wage: 35000, lines: [l("Đen", 5, "h", { wage: 2000 }), l("Trắng", 5, "h", { wage: 2000 }), l("Đỏ", 5, "h", { wage: 3000 })] }], "g");
  assert.deepEqual(r.xong.map((x) => [x.mau, x.gia, x.tien]), [[{ Đen: 5, Trắng: 5 }, 2000, 20000], [{ Đỏ: 5 }, 3000, 15000]]);
});
test("tổng tiền luôn bằng tiền công trên phiếu: phiếu cũ không có giá từng dòng, phiếu làm tròn, trả thừa", () => {
  const D = [{ id: "n", op: "in", at: 1, lines: [l("Đen", 7, "m")] }, { id: "t", op: "move", from: "m", at: 2, wage: 100000, lines: [l("Đen", 9, "g")] }, { id: "k", op: "move", from: "m", at: 3, wage: 50001, extra: [{ code: "A1", color: "Đỏ", qty: 3 }], lines: [l("Đỏ", 3, "g", { wage: 16667 })] }];
  const r = soXuong(D, "m"); assert.equal(r.tong.tien, 150001); assert.equal(r.tong.cam, 0); assert.equal(r.xong.filter((x) => !x.vao).reduce((a, x) => a + x.q, 0), 5);
});
test("phiếu thanh lý, hoàn thiện nhập kho", () => {
  const r = soXuong([{ id: "n", op: "in", at: 1, lines: [l("Đen", 10, "h")] }, { id: "k", op: "done", from: "h", at: 2, lines: [l("Đen", 6, "KHO", { size: "S" }), l("Đen", 2, "KHO", { size: "M" })] }, { id: "d", op: "dmg", from: "h", at: 3, lines: [l("Đen", 1, "")] }], "h");
  assert.deepEqual([r.tong.cam, r.xong.length, r.xong[0].q], [2, 1, 8]);
});
test("hàng tồn đầu kỳ ở xưởng có dấu riêng, cả phần đã trả lẫn còn cầm", () => {
  const r = soXuong([{ id: "o", op: "ot", at: 1, lines: [l("Đen", 10, "m")] }, { id: "t", op: "move", from: "m", at: 2, wage: 8, lines: [l("Đen", 4, "g", { wage: 2 })] }], "m"); assert.deepEqual([r.cam[0].dk, r.cam[0].q, r.xong[0].dk], [1, 6, 1]);
});
test("dòng hàng gộp màu, size cùng giá; sổ có số dư, mới nhất trước", () => {
  assert.deepEqual(dongHang([{ code: "A", color: "Đen", size: "S", qty: 1, unit: 5 }, { code: "A", color: "Đen", size: "M", qty: 2, unit: 5 }, { code: "A", color: "Đỏ", size: "M", qty: 1, unit: 6 }]).map((x) => [x.ma, x.q, x.gia, x.mau]), [["A", 3, 5, { Đen: 3 }], ["A", 1, 6, { Đỏ: 1 }]]);
  assert.deepEqual(soDu([{ at: 3, tra: 40, i: "b" }, { at: 1, no: 100, tra: 20, i: "a" }], 10).map((x) => [x.i, x.du]), [["b", 50], ["a", 90]]);
});
test("tiền đã trả trừ vào phiếu làm trước; còn nợ đầu kỳ thì chưa phiếu nào được trừ", () => {
  const R = [{ ratAt: 3, tien: 50 }, { ratAt: 1, tien: 100 }, { ratAt: 2, tien: 0 }], c = (t) => R.map((x) => conNo(R, t).get(x));
  assert.deepEqual(c(120), [30, 0, 0]); assert.deepEqual(c(-40), [50, 100, 0]); assert.deepEqual(c(500), [0, 0, 0]);
  const S = [{ ratAt: 5, at: 2, tien: 10 }, { ratAt: 5, at: 1, tien: 10 }]; assert.deepEqual(S.map((x) => conNo(S, 10).get(x)), [10, 0], "cùng phiếu trả: lô nhận trước");
});
test("hàng gửi sửa là dòng riêng, hàng trả thường không trừ vào (CR-082)", () => {
  const l = (qty, to, o = {}) => ({ code: "A", color: "Đen", qty, to, ...o });
  const D = [{ id: "a", op: "in", at: 1, lines: [l(10, "m1")] }, { id: "s", op: "move", from: "h1", s0: 1, at: 2, lines: [l(3, "m1", { sua: 1 })] }, { id: "c", op: "move", from: "m1", at: 3, wage: 80, lines: [l(8, "g1", { wage: 10 })] }];
  const r = soXuong(D, "m1"); assert.deepEqual(r.cam.map((x) => [x.vao, x.ma, x.mau, x.q, x.sua || 0]), [["s", "A", { Đen: 3 }, 3, 1], ["a", "A", { Đen: 2 }, 2, 0]]); assert.equal(r.tong.tien, 80);
  const z = soXuong([...D, { id: "x", op: "move", from: "m1", sx: "s", at: 4, lines: [l(3, "h1", { sua: 1 })] }], "m1"); assert.deepEqual([z.cam.length, z.tong.tien, z.xong[0].sua], [1, 80, 1]);
});
