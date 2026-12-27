// NVL trừ lúc giao may, giao hoàn thiện; số lô giặt (CR-068, local/nvlgiao.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { nvKhau, nvCo, nvChua, nvDong, nvSan, nvTach, nvCon, nvPha, nvTruoc, loGiat } from "../local/nvlgiao.mjs";

const ORD = ["cat", "theu", "may", "giat", "ht"], U = { t: "theu", m: "may", m2: "may", g: "giat", h: "ht" }, st = (u) => (u === "CUT" ? "cat" : U[u] || "");
const l = (q, to, o = {}) => ({ code: "A", color: "Đen", qty: q, to, ...o }), K = "A|Đen";
const S = (docs) => { const s = nvSan(docs, st, ORD); return [s.may[K] || 0, s.ht[K] || 0]; };
const T = (d, docs = []) => nvTach(d, nvSan(docs, st, ORD), st, ORD), so = (r) => ["may", "ht"].map((k) => r.can[k].reduce((a, x) => a + x.qty, 0));
const cu = (o) => ({ op: "in", from: "", ...o }), moi = (o) => ({ op: "in", from: "", nv: {}, ...o });

test("khâu của NVL theo ô tích; chưa tích thì hiện hai bên, trừ lúc giao may", () => {
  const may = { nvMay: true }, ht = { nvHt: true }, hai = { nvMay: true, nvHt: true }, chua = {}, vai = { fab: true };
  assert.deepEqual([may, ht, hai, chua, vai].map(nvKhau), ["may", "ht", "may", "may", "vai"]);
  assert.deepEqual([may, ht, hai, chua, vai].map((m) => [nvCo(m, "may"), nvCo(m, "ht")]), [[true, false], [false, true], [true, true], [true, true], [false, false]]);
  assert.deepEqual([may, chua, vai].map(nvChua), [false, true, false]);
  assert.deepEqual([nvDong({ nk: "ht" }, hai), nvDong({ nk: "ht" }, may), nvDong({}, hai)], ["ht", "may", "may"]);
});
test("báo cắt chỉ trừ vải; giao may trừ NVL may; giặt không trừ; hoàn thiện trừ NVL hoàn thiện", () => {
  assert.deepEqual(nvPha(moi({ stage: "cat", lines: [l(10, "CUT")] }), st, ORD), ["vai"]);
  assert.deepEqual(nvPha(moi({ stage: "may", from: "CUT", lines: [l(10, "m")] }), st, ORD), ["may"]);
  assert.deepEqual(nvPha({ op: "move", from: "m", lines: [l(10, "g")] }, st, ORD), []);
  assert.deepEqual(nvPha({ op: "move", from: "g", lines: [l(10, "h")] }, st, ORD), ["ht"]);
  assert.deepEqual(nvPha({ op: "move", from: "CUT", lines: [l(10, "t")] }, st, ORD), []);
  assert.deepEqual(nvPha({ op: "done", from: "h", lines: [l(10, "KHO")] }, st, ORD), []);
});
test("bỏ qua khâu may: trừ ở nơi đến đầu tiên sau may; hàng giao thẳng không qua cắt", () => {
  assert.deepEqual(nvPha(moi({ from: "CUT", lines: [l(10, "g")] }), st, ORD), ["may"]);
  assert.deepEqual(nvPha(moi({ from: "CUT", lines: [l(10, "h")] }), st, ORD), ["may", "ht"]);
  assert.deepEqual(nvPha(moi({ stage: "may", lines: [l(10, "m")] }), st, ORD), ["vai", "may"]);
  assert.deepEqual(nvPha(moi({ stage: "theu", lines: [l(10, "t")] }), st, ORD), ["vai"]);
  assert.deepEqual(nvPha(moi({ stage: "giat", lines: [l(10, "g")] }), st, ORD), []);
  assert.deepEqual(nvPha(moi({ stage: "ht", lines: [l(10, "h")] }), st, ORD), ["ht"]);
});
test("hàng cắt theo cách cũ đã trừ đủ: giao đi không trừ nữa", () => {
  const D = [cu({ stage: "cat", lines: [l(100, "CUT")] })];
  assert.deepEqual(S(D), [100, 100]);
  const r = T(moi({ from: "CUT", lines: [l(60, "m")] }), D);
  assert.deepEqual([so(r), r.nv], [[0, 0], { may: { [K]: 60 } }]);
});
test("hàng cũ và mới lẫn nhau: chỉ trừ phần chưa trừ, không lần nào trừ hai lần", () => {
  const D = [cu({ stage: "cat", lines: [l(100, "CUT")] }), moi({ stage: "cat", lines: [l(50, "CUT")] })];
  const a = moi({ from: "CUT", lines: [l(120, "m")] }), r = T(a, D); assert.deepEqual([so(r), r.nv.may[K]], [[20, 0], 100]);
  D.push({ ...a, nv: r.nv }); assert.deepEqual(S(D), [0, 100]);
  const b = { op: "move", from: "m", lines: [l(120, "h")] }, r2 = T(b, D); assert.deepEqual([so(r2), r2.nv.ht[K]], [[0, 20], 100]);
  D.push({ ...b, nv: r2.nv }); assert.deepEqual(S(D), [0, 0]);
});
test("hàng cũ đã giao may từ trước, giờ mới tới hoàn thiện: coi là đã trừ đủ", () => {
  const D = [cu({ lines: [l(100, "CUT")] }), cu({ from: "CUT", lines: [l(100, "m")] })];
  assert.deepEqual(S(D), [0, 100]); assert.deepEqual(so(T({ op: "move", from: "m", lines: [l(100, "h")] }, D)), [0, 0]);
});
test("tồn đầu kỳ ở xưởng coi là đã trừ đủ", () => assert.deepEqual(so(T({ op: "move", from: "m", lines: [l(30, "h")] }, [{ op: "ot", from: "", lines: [l(30, "m")] }])), [0, 0]));
test("xóa phiếu giao thì phần đã trừ sẵn trở lại, giao lại vẫn đúng", () => {
  const D = [cu({ lines: [l(100, "CUT")] })], a = moi({ from: "CUT", lines: [l(100, "m")] }); a.nv = T(a, D).nv;
  assert.deepEqual(S([...D, a]), [0, 100]); assert.deepEqual(S(D), [100, 100]);
});
test("hàng hỏng không trừ NVL; phần đã trừ sẵn dành cho hàng tốt trước", () => {
  const D = [cu({ lines: [l(50, "CUT")] }), moi({ lines: [l(50, "CUT")] })], r = T(moi({ from: "CUT", lines: [l(10, "LOSS"), l(45, "m")] }), D);
  assert.deepEqual([so(r), r.nv.may[K], r.nv.ht[K]], [[0, 0], 50, 10]);
  assert.deepEqual(so(T(moi({ from: "CUT", lines: [l(10, "LOSS"), l(45, "m")] }), [D[1]])), [45, 0]);
});
test("phiếu đã lưu: tính lại đúng phần phải trừ để khôi phục", () => {
  assert.deepEqual(nvCon(moi({ from: "CUT", nv: { may: { [K]: 100 } }, lines: [l(80, "m"), l(40, "m2")] }), st, ORD).may.map((x) => [x.to, x.qty]), [["m2", 20]]);
});
test("đã trừ sẵn không vượt số hàng đang có trước khâu đó; phiếu đối chiếu, thanh lý bỏ qua", () => {
  assert.deepEqual(S([cu({ lines: [l(20, "CUT")] }), { op: "move", dc: "x", from: "h", lines: [l(5, "LOSS")] }, { op: "dmg", lines: [l(9, "")] }]), [20, 20]);
  assert.deepEqual(S([cu({ from: "CUT", lines: [l(30, "m")] }), moi({ lines: [l(100, "CUT")] })])[0], 0);
});
test("đổi thứ tự công đoạn: tính theo thứ tự shop đặt", () => {
  const O = ["cat", "may", "theu", "giat", "ht"];
  assert.deepEqual(nvPha(moi({ from: "CUT", lines: [l(1, "t")] }), st, O), ["may"]); assert.deepEqual(nvPha({ op: "move", from: "m", lines: [l(1, "t")] }, st, O), []);
});

test("số lô giặt: tăng dần từng lần giao, tới 100 thì về 1; phiếu không giao giặt không có số", () => {
  const D = {}, giao = (o) => { const d = { op: "move", from: "m", at: Object.keys(D).length + 1, lines: [l(5, "g")], ...o }, lg = loGiat(D, U, d); D["p" + Object.keys(D).length] = lg ? { ...d, lg } : d; return lg; };
  const U0 = { ...U }; void U0;
  assert.deepEqual([giao(), giao(), giao({ lines: [l(5, "h")] }), giao()], [{ g: 1 }, { g: 2 }, null, { g: 3 }]);
  for (let i = 4; i <= 100; i++) assert.equal(giao().g, i);
  assert.equal(giao().g, 1); assert.equal(giao().g, 2);
});
test("hai nhà giặt trong một phiếu là hai lô; hàng trả về, tồn đầu kỳ không đánh số", () => {
  const V = { ...U, g2: "giat" };
  assert.deepEqual(loGiat({}, V, { op: "move", from: "m", at: 1, lines: [l(1, "g"), l(2, "g2"), l(3, "g")] }), { g: 1, g2: 2 });
  assert.equal(loGiat({}, V, { op: "ot", from: "", at: 1, lines: [l(1, "g")] }), null);
  assert.equal(loGiat({}, V, { op: "move", from: "g", at: 1, lines: [l(1, "g2")] }).g2, 1);
});
test("nơi nằm trước khâu nào", () => assert.deepEqual([["may", "CUT"], ["may", "m"], ["ht", "m"], ["ht", "h"], ["ht", "x"]].map(([k, u]) => nvTruoc(k, u, st, ORD)), [true, false, true, false, false]));
