// CR-117: Bán vải, sửa giá phiếu nhập đã có cây bán: giá vốn mọi phiếu đã dùng cây tính lại theo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { suaGia } from "../vai/server/gia-nhap.mjs";

// N1 nhập 2 cây 100 m giá 40.000. r1: bán 30 (B1), chuyển 20 sang Q1 (CK1, cây r3, Q1 bán 5), kiểm kho −2, trả NCC 10, đang chuyển 8 (CK2), phiếu bán đã hủy.
const cut = (roll, qty, cost = 40000, o = {}) => ({ roll, qty, cost, ...o }), ln = (cuts, price = 60000) => { const qty = cuts.reduce((a, c) => a + c.qty, 0); return { fab: "f1", color: "Đen", qty, price, amt: qty * price, cost: cuts.reduce((a, c) => a + c.qty * (c.cost ?? 40000), 0), cuts }; };
const mv = (type, no, lines, o = {}) => ({ type, no, lines, cost: lines.reduce((a, l) => a + l.cost, 0), total: 0, at: 5, ...o });
const DB = () => ({
  fabrics: { f1: { code: "K01", unit: "m", cost: 40000, price: 60000 }, f2: { code: "K02", unit: "m", cost: 9000 } },
  rolls: { r1: { fab: "f1", len: 100, left: 30, cost: 40000, at: 1, src: "n1" }, r2: { fab: "f1", len: 100, left: 100, cost: 40000, at: 1, src: "n1" }, r3: { fab: "f1", len: 20, left: 15, cost: 40000, at: 3, src: "c1", br: "q1", tr: 1 }, r9: { fab: "f2", len: 50, left: 40, cost: 9000, at: 1, src: "n1" } },
  moves: {
    n1: { type: "in", no: "N1", partner: "ncc", total: 8450000, at: 1, lines: [{ fab: "f1", color: "Đen", lens: [100, 100], qty: 200, price: 40000, cost: 40000, rolls: ["r1", "r2"] }, { fab: "f2", color: "", lens: [50], qty: 50, price: 9000, cost: 9000, rolls: ["r9"] }],
      buy: [{ code: "K01", cur: "vnd", cny: 0, rate: 0, vnd: 8000000, kg: 0, kgp: 0, ship: 0, k: 1 }, { code: "K02", cur: "vnd", cny: 0, rate: 0, vnd: 450000, kg: 0, kgp: 0, ship: 0, k: 1 }] },
    b1: mv("out", "B1", [ln([cut("r1", 30)])]), b2: mv("out", "B2", [ln([cut("r3", 5)])], { br: "q1" }), b9: mv("out", "B9", [{ ...ln([cut("r9", 10, 9000)]), fab: "f2" }]),
    c1: mv("tr", "CK1", [ln([cut("r1", 20, 40000, { nr: "r3" })], 0)], { to: "q1", st: "done" }), c2: mv("tr", "CK2", [ln([cut("r1", 8)], 0)], { to: "q1", st: "wait" }),
    k1: { type: "adj", no: "K1", at: 6, lines: [{ fab: "f1", roll: "r1", from: 72, to: 70, cost: 40000 }], kk: { reason: "Kiểm", amt: -80000 } },
    t1: mv("rs", "TN1", [{ ...ln([{ roll: "r1", qty: 10 }], 40000), cost: 400000 }], { total: 400000, partner: "ncc" }),
  },
  voids: { x1: { no: "B0", type: "out", m: mv("out", "B0", [ln([cut("r1", 4)])]), rl: [], py: [], ex: [], ho: [] } }, payments: {},
});
const gia = (o = {}) => ({ total: 8450000, items: [{ fab: "f1", cu: 40000, cur: "vnd", price: 50000, ship: 0, ...o }] });
const sau = (db, r) => { const x = structuredClone(db); for (const o of r.ops) (x[o.c] ||= {})[o.id] = o.data; return x; };

test("đơn đồng: cây, phiếu nhập, mọi phiếu đã dùng cây theo giá mới; mã khác giữ nguyên", () => {
  const db = DB(), r = suaGia(db, "n1", gia()), x = sau(db, r), m = x.moves; assert.equal(r.error, undefined);
  assert.deepEqual(["r1", "r2", "r3", "r9"].map((k) => [x.rolls[k].cost, x.rolls[k].left]), [[50000, 30], [50000, 100], [50000, 15], [9000, 40]]);
  assert.deepEqual([m.n1.total, m.n1.lines[0].price, m.n1.lines[0].cost, m.n1.buy[0].vnd, m.n1.lines[1], m.n1.buy[1]], [10450000, 50000, 50000, 10000000, db.moves.n1.lines[1], db.moves.n1.buy[1]]);
  for (const [k, v] of [["b1", 1500000], ["b2", 250000], ["c1", 1000000], ["c2", 400000], ["t1", 500000]]) assert.deepEqual([m[k].cost, m[k].lines[0].cost], [v, v], k);
  assert.equal(m.b1.lines[0].cuts[0].cost, 50000); assert.equal(m.t1.lines[0].cuts[0].cost, undefined); assert.equal(m.t1.total, 400000, "tiền NCC hoàn giữ nguyên");
  assert.deepEqual([m.k1.lines[0].cost, m.k1.kk.amt], [50000, -100000]); assert.deepEqual(m.b9, db.moves.b9); assert.equal(x.voids.x1.m.cost, 200000, "phiếu đã hủy, khôi phục lại đúng giá mới"); assert.equal(x.fabrics.f1.cost, 50000);
  assert.equal(r.ops.some((o) => ["payments", "expenses"].includes(o.c)), false);
});
test("câu báo: tiền phiếu tăng bao nhiêu thì nằm hết ở lãi giảm, hàng còn, hàng đang chuyển", () => {
  const { tom } = suaGia(DB(), "n1", gia());
  // bán 35, kiểm mất 2, trả NCC 10 → 47 m; còn 145 m; đang chuyển 8 m
  assert.deepEqual([tom.no, tom.lai, tom.ton, tom.phieu], [2000000, -470000, 1530000, 2]); assert.equal(tom.no, tom.ton - tom.lai);
});
test("cây đo thiếu lúc bán: phần thiếu cũng theo giá mới", () => {
  const db = DB(); db.moves.b1.lines[0].cuts[0].book = 31; db.rolls.r1.left = 29; const { tom } = suaGia(db, "n1", gia()); assert.deepEqual([tom.lai, tom.ton], [-480000, 1520000]);
});
test("giá tệ và cước: giá vốn một mét gồm cước; cước của đơn vị vận chuyển theo", () => {
  const db = DB(); Object.assign(db.moves.n1, { shipTo: "xe", ship: 0 }); const x = sau(db, suaGia(db, "n1", gia({ cur: "cny", price: 0, cny: 12.5, rate: 3600, ship: 1000000 })));
  assert.deepEqual([x.moves.n1.buy[0].cur, x.moves.n1.buy[0].cny, x.moves.n1.buy[0].rate, x.moves.n1.buy[0].vnd, x.moves.n1.buy[0].ship], ["cny", 12.5, 3600, 9000000, 1000000]); assert.deepEqual([x.moves.n1.total, x.moves.n1.ship, x.rolls.r1.cost], [10450000, 1000000, 50000]);
});
test("nhập theo yard: giá gõ theo yard, giá vốn theo mét", () => {
  const db = DB(), l = db.moves.n1.lines[0]; Object.assign(l, { yd: [100, 118.72], k: 0.9144 }); const x = sau(db, suaGia(db, "n1", gia({ price: 40000 }))); assert.deepEqual([x.moves.n1.buy[0].vnd, x.rolls.r1.cost], [8748800, 43744]);
});
test("phiếu cũ không có phần giá nhập, mã đã nhập lô mới hơn: giá của mã giữ theo lô mới", () => {
  const db = DB(); delete db.moves.n1.buy; db.rolls.r8 = { fab: "f1", len: 10, left: 10, cost: 47000, at: 9, src: "n2" }; db.fabrics.f1.cost = 47000;
  const x = sau(db, suaGia(db, "n1", gia())); assert.deepEqual([x.moves.n1.total, x.moves.n1.buy, x.fabrics.f1.cost, x.rolls.r8.cost], [10450000, undefined, 47000, 47000]);
});
test("từ chối: máy khác vừa đổi, số sai, không phải phiếu nhập, cước ít hơn tiền đã trả nhà xe", () => {
  const e = (b, id = "n1", db = DB()) => suaGia(db, id, b).error;
  assert.equal(e({ ...gia(), total: 1 }), "conflict"); assert.equal(e(gia({ cu: 1 })), "conflict"); assert.equal(e(gia(), "khong"), "conflict"); assert.equal(e(gia(), "b1"), "invalid-argument");
  for (const o of [{ price: 0 }, { price: -1 }, { price: "x" }, { price: NaN }, { ship: -1 }, { cur: "cny", cny: 0, rate: 3600 }, { cur: "cny", cny: 10, rate: 0 }, { cur: "usd" }, { fab: "f5" }, { price: 1e15 }]) assert.equal(e(gia(o)), "invalid-argument", JSON.stringify(o));
  assert.equal(e({ total: 8450000, items: [] }), "invalid-argument"); assert.equal(e({ total: 8450000, items: [gia().items[0], gia().items[0]] }), "invalid-argument"); assert.equal(e(null), "invalid-argument");
  const db = DB(); Object.assign(db.moves.n1, { shipTo: "xe", ship: 500000 }); db.moves.n1.buy[0].ship = 500000; db.moves.n1.buy[0].vnd = 7500000; db.payments.p = { move: "n1", ship: 1, amount: 300000 }; assert.equal(e(gia({ ship: 200000 }), "n1", db), "ship-paid");
});

/* ---------- qua server ---------- */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { startServer, seedUsers, newPw, login, call, mkAcc, tmpDir } from "./helpers.mjs";
const PIN = "2468", OWN = "chu@x.vn", cho = (ms) => new Promise((r) => setTimeout(r, ms));
async function shop() {
  const dir = tmpDir(), pw = newPw(), vd = path.join(dir, "vai", "db"); seedUsers(dir, [{ email: OWN, pw }]); fs.mkdirSync(vd, { recursive: true });
  const D = { ...DB(), partners: { ncc: { kind: "supplier", name: "Xưởng", at: 1 } }, settings: { shop: { name: "V", liqh: crypto.createHash("sha256").update("kv:" + PIN).digest("hex") } } };
  for (const [c, x] of Object.entries(D)) fs.writeFileSync(path.join(vd, c + ".json"), JSON.stringify(x));
  const s = await startServer({ dir, env: { OWNER_EMAILS: OWN, VAI_DB: "file" } }); for (let i = 0; i < 100 && (await (await fetch(s.base + "/healthz")).json()).vai !== "on"; i++) await cho(60);
  const own = (await login(s.base, "chu", pw)).cookie; return { ...s, own, vdb: (c) => JSON.parse(fs.readFileSync(path.join(vd, c + ".json"), "utf8")) };
}
test("API: hỏi trước không ghi; người thường cần quyền và mật mã; ghi một lần, có nhật ký; gửi lại thì báo đã đổi", async () => {
  const s = await shop(); try {
    const go = (ck, b) => call(s.base, ck, "/vai/api/gianhap", { id: "n1", ...gia(), ...b });
    const chu = await mkAcc(s.base, s.own, { user: "chu2", role: "fab", vai: "owner" }), ban = await mkAcc(s.base, s.own, { user: "ban1", role: "fab", vai: "sales" });
    assert.equal((await go(ban.cookie)).status, 403, "bán hàng"); let r = await go(s.own, { thu: 1 }); assert.deepEqual([r.status, r.body.tom.no, r.body.tom.lai], [200, 2000000, -470000]); assert.equal(s.vdb("moves").n1.total, 8450000, "chỉ hỏi");
    assert.equal((await go(chu.cookie)).body.error, "pin-required"); assert.equal((await call(s.base, chu.cookie, "/vai/api/pin", { pin: PIN })).body.ok, true);
    r = await go(chu.cookie); assert.equal(r.status, 200, JSON.stringify(r.body)); await cho(200);
    assert.deepEqual([s.vdb("moves").n1.total, s.vdb("moves").b2.cost, s.vdb("rolls").r3.cost], [10450000, 250000, 50000]); assert.match(Object.values(s.vdb("logs")).at(-1).what, /Sửa giá phiếu nhập N1 · K01 40\.000 → 50\.000 đ .*8\.450\.000 → 10\.450\.000 đ · tính lại giá vốn 2 phiếu bán/);
    assert.equal((await go(s.own)).status, 409, "gửi lại");
  } finally { await s.stop(); }
});
