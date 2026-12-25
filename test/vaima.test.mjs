// Luật vải khai lúc tạo mã (CR-045)
import test from "node:test";
import assert from "node:assert/strict";
import { vkAny, vkOf, vkAvg, vkQty, vkCfab, vkRate } from "../local/vaima.mjs";
import { renameSlips } from "../local/rename.mjs";

const K = { main: [{ f: "VA", q: 1.3 }, { f: "LOT", q: 0.5, p: 1 }], cols: { Trắng: [{ f: "VB", q: 1.2 }], Be: [{ f: "LOT", q: 0.7, p: 1 }] } };
const gia = (f) => ({ VA: 40000, VB: 50000, LOT: 10000 })[f];
test("vải của từng màu: vải chính riêng thay vải chung, vải phụ cộng thêm", () => {
  const ids = (c) => vkOf(K, c).map((x) => x.f + x.q);
  assert.deepEqual([ids("Đen"), ids("Trắng"), ids("Be")], [["VA1.3", "LOT0.5"], ["VB1.2", "LOT0.5"], ["VA1.3", "LOT0.7"]]);
});
test("tiền vải là trung bình các màu; màu chưa khai vải không kéo số xuống", () => {
  assert.equal(vkAvg(K, ["Đen", "Trắng"], gia), 61000);
  assert.equal(vkAvg({ main: [], cols: { Trắng: [{ f: "VB", q: 1.2 }] } }, ["Đen", "Trắng"], gia), 60000);
  assert.equal(vkAvg({ main: [] }, ["Đen"], gia), 0); assert.equal(vkAny({ main: [], cols: { a: [] } }), false); assert.equal(vkAny(undefined), false);
});
test("định mức cho màn cắt, nhớ màu → vải, tiền công", () => {
  assert.deepEqual([vkQty(K, "VA", ["Đen", "Trắng"]), vkQty(K, "LOT", ["Đen", "Be"]), vkQty(K, "X", ["Đen"])], [1.3, 0.6, 0]);
  assert.deepEqual(vkCfab(K, ["Đen", "Trắng"], { Đen: [{ f: "VA", fc: "Đen than" }], Cũ: [{ f: "Z", fc: "" }] }), { Đen: [{ f: "VA", fc: "Đen than" }, { f: "LOT", fc: "" }], Cũ: [{ f: "Z", fc: "" }], Trắng: [{ f: "VB", fc: "" }, { f: "LOT", fc: "" }] });
  const r = { cat: 3000, giat0: 1000, giat: { Đen: 3000 }, col: { cat: { Trắng: 5000 } } };
  assert.deepEqual(["cat", "giat", "may"].map((s) => vkRate(r, s, ["Đen", "Trắng"])), [4000, 2000, 0]);
});
test("đổi tên màu thì vải khai theo màu đổi theo; người cắt nhận vải khai, không kèm giá", () => {
  const r = renameSlips({ bom: { A: { mats: [], vkh: K } } }, "B", { from: "A", colors: { Trắng: "Kem" }, sizes: {} }), d = r.find((x) => x.kind === "set" && x.c === "bom").data.vkh;
  assert.deepEqual([Object.keys(d.cols).sort(), d.main], [["Be", "Kem"], K.main]);
});
test("sửa định mức không đổi vải thì giữ vải của lần cắt gần nhất (CR-056)", () => {
  const k0 = { main: [{ f: "VA", q: 1.3 }], cols: {} }, old = { Đen: [{ f: "VC", fc: "" }] };
  assert.deepEqual(vkCfab({ main: [{ f: "VA", q: 1.5 }], cols: {} }, ["Đen", "Đỏ"], old, k0), { Đen: [{ f: "VC", fc: "" }], Đỏ: [{ f: "VA", fc: "" }] });
  assert.deepEqual(vkCfab({ main: [{ f: "VB", q: 1.3 }], cols: {} }, ["Đen"], old, k0), { Đen: [{ f: "VB", fc: "" }] });
});
