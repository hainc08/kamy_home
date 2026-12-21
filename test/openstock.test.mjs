import { test } from "node:test";
import assert from "node:assert/strict";
import { save, remove, reprice, otBlock, holdAt } from "../local/openstock.mjs";
import { renameSlips, leftOver } from "../local/rename.mjs";

const W = { uid: "u", name: "U", edit: true, sell: true, make: true, add: true }, KEY = "abcdefgh12";
const DB = () => ({
  products: { A: { code: "A", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: { "Đen__S": 2 }, cost: 50000, cdel: { "Đỏ": 5000 }, createdAt: 1 }, Z: { code: "Z", colors: ["Đen"], sizes: ["S"], stock: {}, cost: 0, createdAt: 1 } },
  mats: { N: { code: "N", name: "Cúc", price: 500, stock: 1, at: 1 }, N0: { code: "N0", name: "Chỉ", price: 0, stock: 0, at: 1 }, V: { code: "V", fab: true, price: 40000, stock: 5, colors: ["Đen"], at: 1 } },
  munits: { m1: { stage: "may", name: "May" } }, branches: { b1: { name: "Q1" } }, settings: {}, moves: {}, bmoves: {}, mprod: {},
});
const run = (db, r) => { assert.equal(r.error, undefined); for (const o of r.ops) { db[o.c] ||= {}; if (o.kind === "del") delete db[o.c][o.id]; else db[o.c][o.id] = o.data; } return db.settings.openstock?.rows || []; };
const S = (rows, o = {}) => ({ a: "save", key: KEY, at: 5, rows, ...o });
const L = (color, qty, o = {}) => ({ color, size: "S", qty, ...o });

test("lưu cả năm khu vực và mã mới trong một lần", () => {
  const db = DB(), rows = run(db, save(db, S([
    { k: "p", code: "B05", lines: [L("Đen", 10), L("Đỏ", 5)] }, { k: "p", code: "A", lines: [L("Đỏ", 3)] }, { k: "b", br: "b1", lines: [{ code: "A", ...L("Đen", 4) }] }, { k: "m", mat: "N", qty: 10 }, { k: "m", mat: "CHI9", qty: 2 }, { k: "f", mat: "V", cols: [{ color: "Đen", m: 12.5, n: 2 }] }, { k: "sx", unit: "newunit0001", code: "B05", lines: [{ color: "Đen", qty: 100 }], per: 65000 },
  ], { products: [{ code: "B05", name: "Áo", cost: 1000, colors: ["Đen", "Đỏ"], sizes: ["S"] }], mats: [{ code: "chi9", name: "Chỉ 9", unit: "cuộn", price: 300 }], units: [{ id: "newunit0001", stage: "may", name: "May Hai" }] }), W));
  assert.deepEqual([db.products.B05.stock, db.products.A.stock, db.mats.N.stock, db.mats.CHI9.stock, db.mats.V.stock], [{ "Đen__S": 10, "Đỏ__S": 5 }, { "Đen__S": 2, "Đỏ__S": 3 }, 11, 2, 17.5]);
  assert.deepEqual(rows.map((r) => r.val), [15000, 165000, 200000, 5000, 600, 500000, 6500000]); assert.ok(rows.every((r) => !r.np));
  const d = db.mprod[rows[6].mp]; assert.deepEqual([d.op, d.from, d.wage, d.ot, d.lines], ["ot", "", 0, rows[6].id, [{ code: "B05", color: "Đen", qty: 100, to: "newunit0001", ov: 6500000 }]]); assert.equal(holdAt(db, "newunit0001", "B05", "Đen"), 100);
  assert.equal(db.moves[rows[0].mv].reason, "init"); assert.equal(db.bmoves[rows[2].bm].type, "xin"); assert.deepEqual(save(db, S([{ k: "m", mat: "N", qty: 10 }]), W), { ops: [], done: true });
});
test("một dòng sai thì không ghi gì", () => {
  const good = { k: "m", mat: "N", qty: 1 };
  for (const [r, re, o] of [[{ k: "p", code: "A", lines: [L("Tím", 1)] }, /không có màu/], [{ k: "p", code: "A", lines: [L("Đen", 1.5)] }, /số lượng/], [{ k: "p", code: "Q", lines: [L("Đen", 1)] }, /không có trong kho/], [{ k: "m", mat: "N", qty: -5 }, /trừ quá/], [{ k: "sx", unit: "x", code: "A", lines: [L("Đen", 1)], per: 1 }, /Xưởng/], [{ k: "sx", unit: "m1", code: "A", lines: [L("Đen", 1)], per: -1 }, /Giá trị/], [good, /đã có/, { products: [{ code: "A", colors: ["x"], sizes: ["S"] }] }], [good, /đã có/, { units: [{ id: "newunit0001", stage: "may", name: " may " }] }], [good, /đã có/, { mats: [{ code: "n", name: "" }] }]]) { const x = save(DB(), S([good, r], o), W); assert.match(x.error, re); assert.equal(x.ops, undefined); }
});
test("quyền", () => {
  const rows = { p: { k: "p", code: "A", lines: [L("Đen", 1)] }, sx: { k: "sx", unit: "m1", code: "A", lines: [L("Đen", 1)], per: 1 }, m: { k: "m", mat: "N", qty: 1 } }, st = (o, r, x) => save(DB(), S([r], x), { ...W, ...o }).status;
  assert.deepEqual([st({ edit: false }, rows.m), st({ sell: false }, rows.p), st({ make: false }, rows.sx), st({ add: false }, rows.m, { products: [{ code: "B", colors: ["x"], sizes: ["S"] }] }), st({}, rows.sx), st({ sell: false, make: false, add: false }, rows.m)], [403, 403, 403, 403, undefined, undefined]);
});
test("xóa dòng: trả lại tồn; hàng ở xưởng đã chuyển đi thì không xóa được", () => {
  const db = DB(); let rows = run(db, save(db, S([{ k: "p", code: "A", lines: [L("Đen", 3)] }, { k: "sx", unit: "m1", code: "A", lines: [L("Đen", 100)], per: 1 }, { k: "m", mat: "N", qty: 4 }]), W)); const [p, sx, m] = rows;
  db.mprod.x = { op: "out", from: "m1", lines: [{ code: "A", color: "Đen", qty: 95, to: "h1" }], at: 9 }; assert.match(remove(db, { id: sx.id }, W).error, /đã chuyển đi 95 cái/); delete db.mprod.x;
  for (const r of [p, sx, m]) rows = run(db, remove(db, { id: r.id }, W)); assert.deepEqual([rows, db.mprod, db.moves, db.products.A.stock, db.mats.N.stock], [[], {}, {}, { "Đen__S": 2 }, 1]);
  db.settings.openstock.rows = [p]; db.products.A.stock = { "Đen__S": 1 }; assert.match(remove(db, { id: p.id }, W).error, /kho không đủ/);
});
test("có giá lần đầu: áp một lần, sửa cả phiếu gốc", () => {
  const db = DB(); let rows = run(db, save(db, S([{ k: "p", code: "Z", lines: [L("Đen", 10)] }, { k: "sx", unit: "m1", code: "Z", lines: [L("Đen", 100)], per: 9, np: 1 }, { k: "m", mat: "N0", qty: 10 }, { k: "m", mat: "N", qty: 10 }]), W));
  assert.deepEqual(rows.map((r) => [r.val, r.np || 0]), [[0, 1], [0, 1], [0, 1], [5000, 0]]); const all = { items: rows.map((r) => ({ id: r.id, per: 65000 })) };
  db.products.Z.cost = 50000; db.mats.N.price = 9; rows = run(db, reprice(db, all, W)); assert.deepEqual(rows.map((r) => [r.val, r.np || 0]), [[500000, 0], [6500000, 0], [0, 1], [5000, 0]]);
  assert.deepEqual([db.moves[rows[0].mv].lines[0].cost, db.mprod[rows[1].mp].lines[0].ov], [50000, 6500000]);
  db.products.Z.cost = 70000; assert.deepEqual(reprice(db, all, W), { ops: [], done: true });
  db.mats.N0.price = 30000; rows = run(db, reprice(db, all, W)); assert.deepEqual([rows[2].val, rows[2].np, db.mats.N0.stock], [300000, undefined, 10]);
});
test("dòng 0 đ cũ chỉ đổi khi người dùng bấm", () => {
  const db = DB(); db.settings.openstock = { rows: [{ id: "x", k: "p", code: "A", lines: [{ code: "A", color: "Đen", size: "S", qty: 2, cost: 0, unit: 0 }], mv: "mm", val: 0 }] };
  assert.ok(reprice(db, { items: [{ id: "x" }] }, W).done); assert.equal(run(db, reprice(db, { items: [{ id: "x" }], force: true }, W))[0].val, 100000); assert.ok(reprice(db, { items: [{ id: "x" }], force: true }, W).done);
});
test("ghi thẳng bị chặn; đổi mã, đổi màu theo cả phiếu và dòng", () => {
  const db = DB(), rows = run(db, save(db, S([{ k: "sx", unit: "m1", code: "A", lines: [L("Đen", 7)], per: 2 }]), W)), d = db.mprod[rows[0].mp], o = db.settings.openstock;
  assert.ok(otBlock("mprod", d, undefined)); assert.ok(otBlock("mprod", undefined, d)); assert.ok(otBlock("settings", o, { rows: [] })); assert.equal(otBlock("settings", o, { rows: [...rows, { k: "p" }] }), ""); assert.equal(otBlock("mprod", { op: "in" }, { op: "in" }), "");
  assert.deepEqual(leftOver(db, "A"), ["kho tổng 2", "May 7"]);
  for (const x of renameSlips(db, "A2", { from: "A", colors: { "Đen": "Đen tuyền" }, sizes: {} })) db[x.c][x.id] = x.data;
  const r = db.settings.openstock.rows[0]; assert.deepEqual([r.code, r.lines[0].code, r.lines[0].color, r.val, db.mprod[r.mp].lines[0].ov], ["A2", "A2", "Đen tuyền", 14, 14]); assert.equal(holdAt(db, "m1", "A2", "Đen tuyền"), 7);
});
