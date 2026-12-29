// Phiếu đủ thông tin mới được ghi (CR-017)
import { test } from "node:test";
import assert from "node:assert/strict";
import { cutMiss, slipMiss, missText, sameSlip } from "../local/slipcheck.mjs";

const P = { A: { colors: ["Đen"], sizes: ["S"] }, B: { colors: [], sizes: [] } };
const l = (o = {}) => ({ code: "A", color: "Đen", size: "S", qty: 1, unit: 1000, ...o });
const miss = (c, o, ...lines) => slipMiss(c, { lines, ...o }, P).map((x) => x.miss);

test("bán, nhập, trả: giá phải lớn hơn 0", () => {
  for (const type of ["out", "in", "ret", "rets"]) {
    assert.deepEqual(miss("moves", { type }, l()), [], type);
    for (const unit of [0, null, undefined, "abc", -5, NaN]) assert.deepEqual(miss("moves", { type }, l({ unit })), ["price"], `${type} ${unit}`);
  }
  for (const type of ["out", "ret"]) assert.deepEqual(miss("bmoves", { type }, l({ unit: 0 })), ["price"]);
});
test("loại phiếu giá 0 là đúng thì không chặn", () => {
  for (const [c, o] of [["moves", { type: "in", reason: "init" }], ["moves", { type: "in", reason: "prod" }], ["moves", { type: "adj" }], ...["in", "back", "wsh", "xin", "xout", "badj"].map((type) => ["bmoves", { type }]), ["mprod", { op: "dmg" }]])
    assert.deepEqual(miss(c, o, l({ unit: 0, qty: -2 })), [], JSON.stringify(o));
});
test("xuất khác: giá 0 được, phải có ghi chú", () => {
  assert.deepEqual(miss("moves", { type: "out", reason: "other", note: "Tặng khách" }, l({ unit: 0 })), []);
  for (const note of ["", "   ", undefined]) assert.deepEqual(miss("moves", { type: "out", reason: "other", note }, l({ unit: 0 })), ["note"]);
});
test("thiếu mã, màu, size, số lượng; mã không chia màu, size thì để trống được", () => {
  assert.deepEqual(miss("moves", { type: "out" }, l({ code: "" }), l({ color: "" }), l({ size: null }), l({ qty: 0 }), l({ size: "" })), ["code", "color", "size", "qty"]);
  assert.deepEqual(miss("moves", { type: "out" }, { code: "B", color: "", size: "", qty: 1, unit: 5 }), []);
  assert.deepEqual(miss("moves", { type: "out" }), ["qty"]);
  assert.deepEqual(slipMiss("moves", { type: "out", lines: "x" }, P).map((x) => x.miss), ["qty"]);
  assert.deepEqual(miss("moves", { type: "out" }, null), ["code"]);
});
test("câu báo nêu đúng dòng", () => {
  assert.equal(missText(slipMiss("moves", { type: "out", lines: [l(), l({ unit: 0 })] }, P)[0]), "A Đen S: chưa có giá");
  assert.equal(missText({ miss: "note" }), "Ghi lý do xuất ở ô Ghi chú");
});
test("so phiếu cũ, mới: chỉ phần người dùng nhập", () => {
  const a = { type: "out", reason: "store", lines: [l({ unit: 0, cost: 5 })] };
  assert.ok(sameSlip(a, { ...a, note: "x", lines: [l({ unit: "0", cost: 9, z0: 1 })] }));
  for (const b of [undefined, { ...a, type: "in" }, { ...a, reason: "other" }, { ...a, lines: [l({ unit: 0, qty: 2 })] }, { ...a, lines: [] }]) assert.ok(!sameSlip(a, b)); assert.ok(!sameSlip(undefined, a));
});
test("phiếu báo cắt thiếu định mức (CR-056)", () => {
  const M = { V1: { fab: true }, V2: { fab: true }, C1: {} }, d = (o = {}) => ({ op: "in", stage: "cat", lines: [{ code: "A", color: "Đen", qty: 5 }, { code: "A", color: "Trắng", qty: 2 }], cfab: { "A|Đen": [{ f: "V1" }], "A|Trắng": [{ f: "V2" }] }, fper: { V1: { A: "1,2" }, V2: { A: 1 } }, ...o });
  assert.equal(cutMiss("mprod", d(), M), "");
  assert.equal(cutMiss("mprod", d({ fper: { V1: { A: 1.2 } } }), M), "A"); // Trắng cắt từ V2 chưa điền
  assert.equal(cutMiss("mprod", d({ fper: {}, fbal: { V1: { per: { A: 1 } }, V2: { per: { A: 1 } } } }), M), "");
  for (const o of [{ cfab: undefined }, { op: "ot" }, { stage: "may" }, { status: "deleted" }, { cfab: { "A|Đen": [{ f: "C1" }] }, fper: {} }]) assert.equal(cutMiss("mprod", d(o), M), "");
  assert.equal(cutMiss("cutords", d({ fper: {} }), M), "");
});

test("CR-085: dòng tặng hết thì giá 0 được, tặng một phần vẫn phải có giá", () => {
  const l = { code: "A", color: "Đen", size: "S", qty: 2, unit: 0 }, f = (tang, type = "out") => slipMiss("moves", { type, reason: "store", lines: [{ ...l, tang }] }, {}).map((x) => x.miss);
  assert.deepEqual([f(2), f(2, "ret"), f(1), f(0), f(2, "in")], [[], [], ["price"], ["price"], ["price"]]);
});
