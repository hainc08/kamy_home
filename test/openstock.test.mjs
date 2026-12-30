import { test } from "node:test";
import assert from "node:assert/strict";
import { save, remove, reprice, rescale, follow, otBlock, holdAt, catFix } from "../local/openstock.mjs";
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
test("đổi quy đổi NVL: số lượng dòng đầu kỳ đổi theo, giá trị giữ nguyên", () => {
  const db = DB(); run(db, save(db, S([{ k: "m", mat: "N0", qty: 10 }, { k: "m", mat: "N", qty: 4 }]), W));
  const to = (id, o) => { const prev = db.mats[id], next = { ...prev, ...o }, ops = rescale(db, id, prev, next, W); db.mats[id] = next; for (const x of ops) db[x.c][x.id] = x.data; return ops.length; };
  assert.equal(to("N0", { unit: "m", buyUnit: "cuộn", per: 5000, price: 6 }), 1); assert.equal(to("N", { unit: "g", buyUnit: "kg", per: 10, price: 50 }), 1); assert.equal(to("N", { price: 60 }), 0);
  const rows = run(db, reprice(db, { items: db.settings.openstock.rows.map((r) => ({ id: r.id })) }, W)); assert.deepEqual(rows.map((r) => [r.qty, r.price, r.val]), [[50000, 6, 300000], [40, 50, 2000]]);
});
test("bớt tồn khi chưa có giá: có giá thì phần bớt cũng tính", () => {
  const db = DB(); run(db, save(db, S([{ k: "m", mat: "N0", qty: 10 }]), W)); run(db, save(db, S([{ k: "m", mat: "N0", qty: -3 }], { key: "abcdefgh13" }), W));
  db.mats.N0.price = 30000; const rows = run(db, reprice(db, { items: [{ id: db.settings.openstock.rows[0].id }] }, W)); assert.deepEqual(rows.map((r) => r.val), [300000, -90000]);
});
test("sửa, hủy đúng phiếu mua đã cho giá lần đầu: giá trị đầu kỳ đổi theo; phiếu mua khác thì không", () => {
  const db = { ...DB(), matmv: {}, bom: { A: { mats: [{ mat: "N0", qty: 2 }] } } }, all = () => ({ items: db.settings.openstock.rows.map((r) => ({ id: r.id, per: 7000 })) });
  let rows = run(db, save(db, S([{ k: "m", mat: "N0", qty: 10 }, { k: "p", code: "Z", lines: [L("Đen", 10)] }, { k: "sx", unit: "m1", code: "A", lines: [L("Đen", 5)], np: 1 }]), W));
  const put = (c, id, data) => { const prev = db[c][id]; if (data) db[c][id] = data; else delete db[c][id]; for (const x of follow(db, c, id, prev, W)) db[x.c][x.id] = x.data; rows = db.settings.openstock.rows; };
  const buy = (price, at = 9) => ({ type: "buy", at, lines: [{ mat: "N0", qty: 10, price }] }), inn = (unit, at = 9) => ({ type: "in", at, lines: [{ code: "Z", color: "Đen", size: "S", qty: 10, unit }] });
  put("matmv", "b1", buy(300000)); put("matmv", "b2", buy(900000, 10)); put("moves", "i1", inn(500000)); put("moves", "i2", inn(800000, 10));
  db.mats.N0.price = 600000; db.products.Z.cost = 650000; rows = run(db, reprice(db, all(), W)); assert.deepEqual(rows.map((r) => r.val), [3000000, 5000000, 35000]); // giá của lần mua đầu, không phải bình quân
  put("matmv", "b2", buy(1, 10)); put("moves", "i2", null); assert.deepEqual(rows.map((r) => r.val), [3000000, 5000000, 35000]);
  put("matmv", "b1", buy(30000)); put("moves", "i1", inn(50000)); assert.deepEqual(rows.map((r) => [r.val, r.np || 0]), [[300000, 0], [500000, 0], [0, 1]]); // hàng ở xưởng tính lại theo giá NVL đã sửa
  assert.deepEqual([db.moves[rows[1].mv].lines[0].cost, db.mprod[rows[2].mp].lines[0].ov], [50000, 0]); rows = run(db, reprice(db, all(), W)); assert.equal(rows[2].val, 35000);
  put("matmv", "b2", null); put("matmv", "b1", null); put("moves", "i1", null); assert.deepEqual(rows.map((r) => [r.val, r.np || 0]), [[0, 1], [0, 1], [0, 1]]);
});
test("quyền xóa, áp giá theo từng loại; người của chi nhánh chỉ đụng chi nhánh mình", () => {
  const db = DB(); db.branches.b2 = { name: "Q2" }; const R = [{ k: "p", code: "A", lines: [L("Đen", 1)] }, { k: "b", br: "b1", lines: [{ code: "A", ...L("Đen", 1) }] }, { k: "b", br: "b2", lines: [{ code: "A", ...L("Đen", 1) }] }, { k: "m", mat: "N", qty: 1 }, { k: "sx", unit: "m1", code: "A", lines: [L("Đen", 1)], np: 1 }];
  const at = (o) => R.map((r) => save(DB2(), S([r]), { ...W, ...o }).status || 200), DB2 = () => { const x = DB(); x.branches.b2 = { name: "Q2" }; return x; }, rows = run(db, save(db, S(R), W)), del = (o) => rows.map((r) => remove(db, { id: r.id }, { ...W, ...o }).status || 200);
  for (const f of [at, del]) { assert.deepEqual(f({ branch: "b1" }), [403, 200, 403, 403, 403]); assert.deepEqual(f({ make: false }), [200, 200, 200, 200, 403]); assert.deepEqual(f({ sell: false }), [403, 403, 403, 200, 200]); }
  assert.ok(reprice(db, { items: [{ id: rows[4].id, per: 1 }] }, { ...W, make: false }).done); assert.ok(reprice(db, { items: [{ id: rows[4].id, per: 1 }] }, { ...W, branch: "b1" }).done);
});
test("CR-030: tạo NVL có quy đổi, mức báo, định mức cùng tồn đầu kỳ trong một lần", () => {
  const db = DB(), mats = [{ code: "CUC", name: "Cúc", unit: "cái", buyUnit: "hộp", per: 100, price: 500, minStock: 50, norm: 2, normAuto: false, note: "ghi chú" }];
  const rows = run(db, save(db, S([{ k: "m", mat: "CUC", qty: 300 }], { mats }), W)), { at, by, ...m } = db.mats.CUC;
  assert.deepEqual(m, { code: "CUC", name: "Cúc", unit: "cái", buyUnit: "hộp", per: 100, price: 500, stock: 300, minStock: 50, note: "ghi chú", norm: 2, normAuto: false }); assert.equal(rows[0].val, 150000);
  for (const bad of [{ per: -1 }, { per: "x" }, { minStock: -5 }, { norm: -1 }]) assert.match(save(DB(), S([{ k: "m", mat: "CUC", qty: 1 }], { mats: [{ ...mats[0], ...bad }] }), W).error, /không đúng/);
});
test("CR-030: vải đầu kỳ giữ độ dài từng cây, ảnh", () => {
  const db = DB(), mats = [{ code: "V9", name: "Kaki", fab: true, colors: ["Đen"], price: 40000, imgs: ["abc-1", "local/17-aB3.jpg", "x/../y", 5] }], c = { color: "Đen", m: 95.5, n: 9, rl: [50, 45.5] };
  const rows = run(db, save(db, S([{ k: "f", mat: "V9", cols: [c] }], { mats }), W));
  assert.deepEqual([rows[0].cols, rows[0].val, db.mats.V9.stock, db.mats.V9.imgs], [[{ color: "Đen", m: 95.5, n: 2, rl: [50, 45.5] }], 3820000, 95.5, ["abc-1", "local/17-aB3.jpg"]]);
  for (const rl of [[50, 40], [95.5, 0], [100, -4.5], ["a"]]) assert.match(save(DB(), S([{ k: "f", mat: "V", cols: [{ ...c, rl }] }]), W).error, /cây vải/);
});
test("CR-030: xưởng mới kèm ghi chú và hàng đang giữ", () => {
  const db = DB(); run(db, save(db, S([{ k: "sx", unit: "newunit0001", code: "A", lines: [{ color: "Đen", qty: 7 }], per: 100 }], { units: [{ id: "newunit0001", stage: "may", name: "May Ba", phone: "09", note: "gần chợ" }] }), W));
  assert.deepEqual([db.munits.newunit0001.note, holdAt(db, "newunit0001", "A", "Đen")], ["gần chợ", 7]);
});
test("CR-040: vải đầu kỳ theo yard: server tự tính mét, giữ số yard từng cây", () => {
  const mats = [{ code: "V9", name: "Kaki", fab: true, colors: ["Đen"], price: 40000 }], c = { color: "Đen", m: 283.007, n: 1, yd: [109, 98.5, 102] };
  const db = DB(), rows = run(db, save(db, S([{ k: "f", mat: "V9", yk: 0.9144, cols: [c] }], { mats }), W));
  assert.deepEqual([rows[0].cols, rows[0].yk, rows[0].val, db.mats.V9.stock], [[{ color: "Đen", m: 283.007, n: 3, yd: [109, 98.5, 102] }], 0.9144, 11320280, 283.007]);
  const bad = (r) => save(DB(), S([{ k: "f", mat: "V", yk: 0.9144, cols: [c], ...r }]), W).error || "";
  for (const r of [{ yk: 0 }, { yk: -1 }, { yk: 50 }, { yk: "x" }]) assert.match(bad(r), /quy đổi/);
  for (const x of [{ m: 300 }, { yd: [] }, { yd: undefined }, { yd: [109, 0, 200.5] }, { yd: ["a"] }]) assert.match(bad({ cols: [{ ...c, ...x }] }), /số yard/);
});
test("NVL mới giữ hai ô giao may, giao hoàn thiện (CR-068)", () => {
  const db = DB(); run(db, save(db, S([{ k: "m", mat: "M1", qty: 1 }, { k: "m", mat: "M2", qty: 1 }], { mats: [{ code: "M1", price: 1, nvMay: true, nvHt: false }, { code: "M2", price: 1 }] }), W));
  assert.deepEqual([db.mats.M1.nvMay, db.mats.M1.nvHt, "nvMay" in db.mats.M2], [true, false, false]);
});

/* ---------- hàng cắt đầu kỳ nằm ở kho cắt nháp CUT, không nằm ở tổ cắt (CR-092) ---------- */
const CUTDB = (o = {}) => { const db = DB(); db.munits.c1 = { stage: "cat", name: "Tổ cắt A" }; Object.assign(db.mprod ||= {}, o); return db; };
test("hàng đang ở khâu cắt: chọn tổ cắt hay CUT thì phiếu và dòng đầu kỳ đều ghi CUT", () => {
  for (const unit of ["c1", "CUT"]) {
    const db = CUTDB(), rows = run(db, save(db, S([{ k: "sx", unit, code: "A", lines: [L("Đen", 30)], per: 50 }]), W)), d = db.mprod[rows[0].mp];
    assert.deepEqual([rows[0].unit, d.stage, d.lines.map((l) => [l.to, l.qty, l.ov])], ["CUT", "cat", [["CUT", 30, 1500]]]);
    db.mprod.g = { op: "in", stage: "may", from: "CUT", lines: [{ code: "A", color: "Đen", qty: 12, to: "m1" }], at: 9e12 };
    assert.equal(holdAt(db, "CUT", "A", "Đen"), 18); assert.match(remove(db, { id: rows[0].id }, W).error, /đã chuyển đi 12 cái/);
  }
});
test("dữ liệu cũ nằm ở tổ cắt: chuyển về CUT, bỏ đúng số thừa ghi nhầm, chạy lại không đổi gì", () => {
  const go = (from, q, x, at) => ({ op: "in", stage: "may", from, lines: [{ code: "A", color: "Đen", qty: q, to: "m1" }], at, ...(x ? { extra: [{ code: "A", color: "Đen", qty: x }] } : {}) });
  const cu = () => { const db = CUTDB({ o1: { op: "ot", stage: "cat", from: "", lines: [{ code: "A", color: "Đen", qty: 30, to: "c1", ov: 1500 }], ot: "r1", at: 10 } }); db.settings.openstock = { rows: [{ id: "r1", k: "sx", unit: "c1", code: "A", lines: [{ color: "Đen", qty: 30, cost: 50 }], mp: "o1" }] }; return db; };
  const sua = (db) => { for (const o of catFix(db)) db[o.c][o.id] = o.data; return [holdAt(db, "CUT", "A", "Đen"), holdAt(db, "c1", "A", "Đen"), holdAt(db, "m1", "A", "Đen")]; };
  let db = cu(); db.mprod.g = go("CUT", 30, 30, 20); assert.deepEqual(sua(db), [0, 0, 30]); assert.equal("extra" in db.mprod.g, false); assert.equal(db.settings.openstock.rows[0].unit, "CUT"); assert.deepEqual(catFix(db), []);
  db = cu(); db.mprod.g = go("CUT", 10, 10, 20); assert.deepEqual(sua(db), [20, 0, 10]); // mới giao một phần
  db = cu(); db.mprod.g = go("CUT", 35, 35, 20); assert.deepEqual(sua(db), [0, 0, 35]); assert.equal(db.mprod.g.extra[0].qty, 5); // thừa thật 5 cái
  db = cu(); db.mprod.g = go("CUT", 30, 0, 20); assert.deepEqual(sua(db), [0, 0, 30]); // không ghi thừa, CUT đang âm
  db = cu(); db.mprod.g = go("CUT", 40, 40, 5); db.mprod.h = go("CUT", 30, 30, 20); assert.deepEqual(sua(db), [0, 0, 70]); assert.equal(db.mprod.g.extra[0].qty, 40); // phiếu trước ngày đầu kỳ không đụng
  db = cu(); db.mprod.g = go("c1", 30, 0, 20); assert.deepEqual(catFix(db), []); // dữ liệu rất cũ: tổ cắt tự giao, đang khớp
  db = DB(); assert.deepEqual(catFix(db), []);
});
