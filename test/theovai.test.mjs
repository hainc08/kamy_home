// CR-060: luật của mục Theo dõi vải — local/theovai.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { tvKind, tvSum, tvWait, tvCodes, tvCan } from "../local/theovai.mjs";

const use = (qty, o = {}) => ({ type: "use", lines: [{ mat: "V1", qty, price: 40000 }], ...o });
test("phân loại lần dùng vải", () => {
  const K = [[{ auto: true }, "cat"], [{ auto: true, loss: true }, "hong"], [{ xr: { kind: "ret" } }, "tra"], [{ xr: { kind: "sell" } }, "ban"], [{ fscrap: true }, "vun"], [{ fadj: {} }, "do"], [{ fkk: {} }, "kk"], [{ fle: {} }, "le"], [{ ot: true }, "dk"], [{}, "khac"]];
  for (const [o, k] of K) assert.equal(tvKind(use(1, o)).k, k);
});
test("cộng theo loại: đủ mét, đủ tiền, bỏ mã vải khác", () => {
  const S = tvSum([use(10, { auto: true }), use(5, { auto: true }), use(2, { fkk: {} }), { type: "use", lines: [{ mat: "V2", qty: 9, price: 1 }] }, { type: "buy", lines: [{ mat: "V1", qty: 100, price: 1 }] }], "V1");
  assert.deepEqual(S.map((x) => [x.k, x.n, x.m, x.v]), [["cat", 2, 15, 600000], ["kk", 1, 2, 80000]]);
});
test("phiếu chờ cắt: cần bao nhiêu mét theo từng màu vải, thiếu định mức thì nói rõ", () => {
  const CO = [
    { id: "a", status: "open", at: 1, fabs: ["V1"], fper: { V1: { "AO-01": "1,5" } }, lines: [{ code: "AO-01", color: "Đen", qty: 20 }, { code: "AO-01", color: "Be", qty: 10 }, { code: "QU-1", color: "Đen", qty: 4 }] },
    { id: "b", status: "open", at: 2, fabs: ["V1", "V2"], cfab: { "AO-01|Đen": [{ f: "V2", fc: "" }], "AO-01|Trắng": [{ f: "V1", fc: "Kem" }] }, fper: { V1: { "AO-01": 2 } }, lines: [{ code: "AO-01", color: "Đen", qty: 5 }, { code: "AO-01", color: "Trắng", qty: 5 }] },
    { id: "c", status: "done", fabs: ["V1"], lines: [{ code: "AO-01", color: "Đen", qty: 99 }] }, { id: "d", status: "open", fabs: ["V2"], lines: [{ code: "AO-01", color: "Đen", qty: 9 }] },
  ];
  const W = tvWait(CO, "V1", () => 0);
  assert.deepEqual(W.map((x) => [x.id, x.n, x.m, x.col, x.miss]), [["a", 34, 45, { "Đen": 30, Be: 15 }, ["QU-1"]], ["b", 5, 10, { Kem: 10 }, []]]);
  assert.equal(tvWait(CO, "V1", (c) => (c === "QU-1" ? 1 : 0))[0].m, 49, "lấy định mức đã nhớ khi phiếu không ghi");
});
test("mã hàng dùng vải: định mức, thực tế từ phiếu cắt, còn cắt được", () => {
  const MMV = [use(30, { auto: true, prod: "p1", bycode: { "AO-01": { n: 20, m: { V1: 30 } } } }), use(1, { auto: true, prod: "p9", bycode: { "AO-01": { n: 20, m: { V1: 1 } } } })];
  const L = tvCodes({ MMV, id: "V1", codes: ["AO-01", "QU-1"], per: (c) => (c === "AO-01" ? 1.4 : 2), isCut: (p) => p === "p1", free: 71 });
  assert.deepEqual(L, [{ code: "AO-01", per: 1.4, n: 20, m: 31, real: 1.55, can: 50 }, { code: "QU-1", per: 2, n: 0, m: 0, real: 0, can: 35 }]);
  assert.equal(tvCan(-3, 1), 0); assert.equal(tvCan(10, 0), null);
});
