// Mục phiếu đã hủy, xóa, sửa: gom ba nguồn thành một danh sách (CR-015)
import test from "node:test";
import assert from "node:assert/strict";
import { SLIPS, fromLog, lastLogs, fromTransfer, fromAudit, sumOf } from "../local/slips.mjs";

const L = (qty = 2, o = {}) => ({ code: "A", color: "Đen", size: "S", qty, unit: 10, cost: 7, ...o });
const log = (kind, data, o = {}) => ({ kind, title: "T", at: 50, by: "u", byName: "N", data, ...o });
const pick = (r, ks) => Object.fromEntries(ks.map((k) => [k, r[k]]));
const K = ["tab", "c", "id", "back", "done"];

test("phiếu kho hủy vào thẻ Đã hủy, loại khác vào thẻ Đã xóa", () => {
  const r = fromLog("x", log("move", { move: { id: "m", type: "out", at: 5, partner: "p", lines: [L()] }, pays: [] }, { why: "Nhầm" }), {});
  assert.deepEqual(pick(r, K), { tab: "huy", c: "moves", id: "m", back: "khoiphuc", done: 0 });
  assert.deepEqual(pick(r, ["key", "slipAt", "ty", "pa", "why", "name", "at"]), { key: "l:x", slipAt: 5, ty: "out", pa: "p", why: "Nhầm", name: "N", at: 50 });
  assert.deepEqual(pick(fromLog("x", log("pay", { id: "y", amount: 9 }), {}), K), { tab: "xoa", c: "payments", id: "y", back: "khoiphuc", done: 0 });
});
test("đã khôi phục: theo restoredAt, phiếu đang có lại, hoặc đã bị xóa lần nữa sau đó", () => {
  const x = log("bmove", { id: "b", type: "out", br: "b1" });
  assert.deepEqual(pick(fromLog("x", x, { bmoves: { b: { status: "deleted" } } }), K), { tab: "xoa", c: "bmoves", id: "b", back: "khoiphuc", done: 0 });
  const r = fromLog("x", x, { bmoves: { b: { status: "" } } }); assert.deepEqual([r.back, r.done > 0, r.br], ["", true, "b1"]);
  assert.equal(fromLog("x", { ...x, restoredAt: 77 }, { bmoves: { b: { status: "deleted" } } }).done, 77);
  const db = { bmoves: { b: { status: "deleted" } }, logs: { x, y: { ...x, at: 60 } } };
  assert.deepEqual([fromLog("x", x, db).back, fromLog("y", db.logs.y, db).back], ["", "khoiphuc"]);
  assert.equal(fromLog("x", log("pick", { id: "k" }), { picks: { k: {} } }).back, "");
});
test("CR-029: xưởng đã xóa khôi phục được", () => {
  const x = log("munit", { id: "m9", stage: "may", name: "Xưởng 9" });
  assert.deepEqual(pick(fromLog("x", x, {}), K), { tab: "xoa", c: "munits", id: "m9", back: "khoiphuc", done: 0 });
  assert.equal(fromLog("x", x, { munits: { m9: {} } }).back, "");
});
test("loại không khôi phục được", () => {
  for (const [k, d] of [["prod", { id: "x", op: "done" }], ["reset", null], ["branch", { id: "b" }], ["pay", null], ["bmove", { id: "mat", type: "out" }]]) assert.equal(fromLog("x", log(k, d), {}).back, "", k);
  assert.equal(fromLog("x", log("bmove", { id: "b", type: "in" }), { bmoves: { b: { status: "deleted" } } }).back, "laplai");
  assert.equal(fromLog("x", log("la", {}), {})?.tab, "xoa", "loại lạ vẫn hiện, không mất dấu");
});
test("phiếu chuyển hàng: chỉ phiếu đã hủy", () => {
  const t = { st: "cancel", type: "in", br: "b1", at: 5, lines: [L()], x: { by: "u", byName: "N", reason: "Nhầm", at: 8 }, hist: [{ at: 5 }, { at: 9 }] };
  assert.deepEqual(pick(fromTransfer("t", t), [...K, "key", "at", "why", "name", "br", "slipAt"]), { tab: "huy", c: "transfers", id: "t", back: "laplai", done: 0, key: "t:t", at: 9, why: "Nhầm", name: "N", br: "b1", slipAt: 5 });
  for (const st of ["wait_br", "wait_main", "x_br", "done"]) assert.equal(fromTransfer("t", { ...t, st }), null);
});
test("phiếu đã sửa: chỉ lần người dùng sửa", () => {
  const e = { op: "edit", c: "moves", id: "m", at: 9, uid: "u", name: "N", ty: "out", w: 1, why: "Sai giá", ch: [["note", '"a"', '"b"']] }, db = { moves: { m: { type: "out", at: 5 } } };
  const r = fromAudit("a1", e, db); assert.deepEqual(pick(r, [...K, "key", "slipAt", "why"]), { tab: "sua", c: "moves", id: "m", back: "sua", done: 0, key: "a:a1", slipAt: 5, why: "Sai giá" }); assert.equal(r.ch.length, 1);
  for (const o of [{ auto: 1 }, { op: "add" }, { op: "del" }, { c: "products" }, { ch: [["status", '""', '"deleted"']] }, { ch: [["status", '"deleted"', '""']] }, { c: "bmoves", ty: "in" }]) assert.equal(fromAudit("a", { ...e, ...o }, db), null, JSON.stringify(o));
  assert.equal(fromAudit("a", { ...e, w: undefined }, db).back, "", "chưa lưu bản cũ");
  const gone = fromAudit("a", e, { moves: {} }); assert.deepEqual([gone.back, gone.gone], ["", 1]);
  for (const [c, d, b] of [["moves", { type: "in", reason: "prod" }, ""], ["bmoves", { type: "out" }, "sua"], ["bmoves", { type: "wsh" }, ""], ["picks", { status: "done" }, ""], ["picks", {}, "sua"], ["cutords", { status: "open" }, "sua"], ["cutords", { status: "done" }, ""], ["ships", { status: "open", picks: ["k"] }, ""], ["ships", { status: "open" }, "sua"], ["mprod", {}, ""], ["payments", {}, "sua"], ["capital", {}, "sua"]])
    assert.equal(fromAudit("a", { ...e, c, ty: d.type }, { [c]: { m: d } }).back, b, c + JSON.stringify(d));
  assert.ok(SLIPS.has("msupay") && !SLIPS.has("transfers"));
});
test("tóm tắt số lượng, số tiền", () => {
  assert.deepEqual(sumOf("moves", { lines: [L(2), L(3)] }), { qty: 5, amount: 50 });
  assert.deepEqual(sumOf("moves", { lines: [{ qty: 2 }] }), { qty: 2, amount: 0 });
  assert.deepEqual(sumOf("payments", { amount: 9 }), { qty: 0, amount: 9 }); assert.deepEqual(sumOf("matmv", { type: "buy", lines: [{ qty: 2, price: 4 }] }), { qty: 0, amount: 8 });
  assert.deepEqual(sumOf("x", null), { qty: 0, amount: 0 });
});

test("nhật ký hỏng không làm sập; 10.000 dòng nhật ký vẫn nhanh", () => {
  assert.deepEqual(sumOf("moves", { lines: [null, { qty: 2, unit: 5 }] }), { qty: 2, amount: 10 });
  const logs = Object.fromEntries(Array.from({ length: 10000 }, (_, i) => ["l" + i, { kind: "pay", at: i, data: { id: "y" + (i % 9000), amount: 1 } }])), db = { logs }, last = lastLogs(db), t = Date.now();
  const done = Object.entries(logs).filter(([id, x]) => fromLog(id, x, db, last).done).length;
  assert.equal(done, 1000); assert.ok(Date.now() - t < 1000, "quá chậm: " + (Date.now() - t));
});
