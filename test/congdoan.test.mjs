// CR-020: mỗi mã chỉ hiện công đoạn của mã đó; công đoạn còn cầm hàng hoặc có giá công thì luôn hiện.
import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleSet, filterDst, addUsed, suggest, hasRate } from "../local/congdoan.mjs";

const SORD = ["cat", "theu", "may", "giat", "ht"];
const MU = { t1: { stage: "theu" }, m1: { stage: "may" }, g1: { stage: "giat" }, h1: { stage: "ht" } };
const off = () => false;
const ctx = (o = {}) => ({ codes: ["A"], P: { A: { stages: ["may"] }, B: { stages: ["theu"] }, C: {} }, MP: [], MU, MH: {}, ...o });

test("Mã đã khai: chỉ cắt, hoàn thiện và công đoạn đã tích", () => {
  assert.deepEqual([...visibleSet(ctx())].sort(), ["cat", "ht", "may"]);
});

test("Giao từ cắt chỉ hiện nhà may; In thêu, Giặt nằm ở công đoạn đã ẩn", () => {
  const r = filterDst(["theu"], "cat", SORD, off, visibleSet(ctx()), false);
  assert.deepEqual(r.list, ["may"]);
  assert.deepEqual(r.hidden, ["theu"]);
  const all = filterDst(["theu"], "cat", SORD, off, visibleSet(ctx()), true);
  assert.deepEqual(all.list, ["theu", "may"]);
});

test("Công đoạn đang cầm hàng của mã hoặc có giá công thì luôn hiện", () => {
  const v = visibleSet(ctx({ MH: { g1: { A: { Đỏ: 20 } } } }));
  assert.ok(v.has("giat"));
  const w = visibleSet(ctx({ P: { A: { stages: ["may"], mrates: { theu: 5000 } } } }));
  assert.ok(w.has("theu"));
  assert.ok(hasRate({ mrates: { giat: { Đỏ: 3000 } } }, "giat"));
  assert.ok(hasRate({ mrates: { col: { may: { Đỏ: 1 } } } }, "may"));
  assert.ok(!hasRate({ mrates: { may: 0 } }, "may"));
});

test("Phiếu nhiều mã hiện công đoạn của tất cả các mã", () => {
  assert.deepEqual([...visibleSet(ctx({ codes: ["A", "B"] }))].sort(), ["cat", "ht", "may", "theu"]);
});

test("Mã cũ chưa khai: form gợi ý theo công đoạn đã từng qua; phiếu sản xuất vẫn hiện đủ cho tới khi khai", () => {
  const MP = [{ op: "in", lines: [{ code: "C", to: "g1", qty: 5 }] }, { op: "in", lines: [{ code: "Z", to: "t1", qty: 5 }] }];
  assert.deepEqual(suggest({ code: "C", p: {}, MP, MU }), ["giat"]);
  assert.equal(suggest({ code: "C", p: {}, MP: [], MU }), null);
  assert.equal(visibleSet(ctx({ codes: ["C"] })), null);
  assert.equal(visibleSet(ctx({ codes: ["C"], MP })), null, "mã đang làm lần đầu không bị ẩn công đoạn kế tiếp");
  assert.equal(visibleSet(ctx({ codes: ["A", "C"], MP })), null, "phiếu có mã chưa khai thì hiện đủ");
});

test("Chưa có mã nào trên phiếu: hiện đủ như cũ", () => {
  assert.equal(visibleSet(ctx({ codes: [] })), null);
  assert.deepEqual(filterDst(["theu"], "cat", SORD, off, null, false), { list: ["theu"], hidden: [] });
});

test("Tắt công đoạn cho cả shop được ưu tiên", () => {
  const v = new Set(["cat", "ht", "may", "theu"]);
  const r = filterDst(["may"], "cat", SORD, (x) => x === "theu", v, true);
  assert.ok(!r.list.includes("theu"));
});

test("Dùng công đoạn đã ẩn thì thêm vào danh sách của mã; mã chưa khai, mã khác không đổi", () => {
  const P = { A: { stages: ["may"] }, B: { stages: ["theu"] }, C: {} };
  const d = { op: "move", lines: [{ code: "A", to: "g1", qty: 3 }, { code: "C", to: "g1", qty: 1 }, { code: "B", to: "t1", qty: 1 }, { code: "A", to: "LOSS", qty: 1 }, { code: "A", to: "h1", qty: 1 }] };
  assert.deepEqual(addUsed(d, P, MU), { A: ["may", "giat"] });
});
