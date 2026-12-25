// CR-012: đơn giao từ phiếu sắp hàng: người giao chốt số thực tế, cửa hàng xác nhận cuối (docs/spec/03 mục 3.8). Luật thuần và API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";
import { deliAssign, deliList, deliWork, deliStep, shipSplit, pickLock, heldLines, liveDeli } from "../local/giaohang.mjs";
import { leftOver, renameSlips } from "../local/rename.mjs";
import { inTransit } from "../local/transfer.mjs";

const K = "Đen__S", L = (qty, o = {}) => ({ code: "A01", color: "Đen", size: "S", qty, ...o });
const DB = (o = {}) => ({
  accounts: { g1: { role: "ship", name: "Giao 1" }, g2: { role: "ship", name: "Giao 2" }, g3: { role: "ship", name: "Khóa", locked: true }, c1: { role: "cut", name: "Cắt" } },
  products: { A01: { code: "A01", name: "Áo", colors: ["Đen"], sizes: ["S"], cost: 70000, cdel: { "Đen": 5000 }, price: 200000, stock: { [K]: 20 } } },
  partners: { lan: { kind: "customer", name: "Chị Lan", phone: "0901", address: "Hà Nội", nd: 999 } }, branches: { b1: { name: "Q1", phone: "028", addr: "Quận 1" } },
  picks: { p1: { partner: "lan", br: "", reason: "store", lines: [L(10, { unit: 180000 })], note: "chiều", status: "open", ship: "s1", by: "u", at: 5 } },
  ships: { s1: { partner: "lan", lines: [L(10, { unit: 180000 })], dist: { 0: 10 }, picks: ["p1"], status: "done", at: 4 } },
  delis: {}, transfers: {}, bmoves: {}, moves: {}, payments: {}, logs: {}, ...o,
});
const BOSS = { uid: "cs", name: "Chủ", ok: true }, G1 = { uid: "g1", name: "Giao 1" }, G2 = { uid: "g2", name: "Giao 2" }, IDS = { move: "m1", pay: "y1", log: "lg1" };
const run = (db, r) => { assert.equal(r.error, undefined, r.error); for (const o of r.ops) { db[o.c] ||= {}; if (o.kind === "del") delete db[o.c][o.id]; else db[o.c][o.id] = o.data; } return r; };
const giao = (db, qty = 8) => { run(db, deliAssign(db, { id: "p1", uid: "g1" }, BOSS, 10)); if (qty != null) run(db, deliWork(db, G1, { a: "done", id: "p1", v: 5, lines: [L(qty)] }, "x1", 20)); return db; };
const st = (db) => db.products.A01.stock[K];

test("giao việc: chỉ nhân viên giao đang hoạt động; đổi, bỏ người; kho chưa đổi", () => {
  const db = DB();
  for (const uid of ["g3", "c1", "zz"]) assert.equal(deliAssign(db, { id: "p1", uid }, BOSS).status, 400);
  assert.equal(deliAssign(db, { id: "p9", uid: "g1" }, BOSS).status, 404);
  giao(db, null);
  assert.equal(db.delis.p1.st, "todo"); assert.equal(st(db), 20);
  assert.deepEqual(deliAssign(db, { id: "p1", uid: "g1" }, BOSS).ops, []);
  run(db, deliAssign(db, { id: "p1", uid: "g2" }, BOSS)); assert.equal(db.delis.p1.toName, "Giao 2");
  assert.equal(deliList(db, "g1").length, 0); assert.equal(deliList(db, "g2").length, 1);
  run(db, deliAssign(db, { id: "p1", uid: "" }, BOSS)); assert.equal(db.delis.p1, undefined);
});
test("người giao thấy đủ phiếu, không có giá, tiền, công nợ", () => {
  const db = giao(DB(), null), [x] = deliList(db, "g1");
  assert.deepEqual([x.name, x.phone, x.address, x.note, x.lines[0].need, x.lines[0].qty, x.lines[0].have], ["Chị Lan", "0901", "Hà Nội", "chiều", 10, 10, 20]);
  assert.doesNotMatch(JSON.stringify(x), /180000|200000|70000|999|unit|cost|price|"nd"/);
  assert.doesNotMatch(JSON.stringify(giao(DB()).delis), /180000|75000|unit|cost/);
});
test("hoàn thành 8: kho giảm 8, đang giao khách 8, chưa có đơn bán; phiếu sắp hàng bị khóa", () => {
  const db = giao(DB());
  assert.equal(st(db), 12); assert.deepEqual(heldLines(db), [L(8)]); assert.equal(inTransit(db).A01, undefined);
  assert.deepEqual(db.delis.p1.lines, [L(8, { need: 10 })]); assert.deepEqual(db.moves, {});
  assert.match(pickLock(db, "p1"), /chờ xác nhận cuối/);
  assert.deepEqual(leftOver(db, "A01"), ["kho tổng 12", "đang giao khách 8"]);
  assert.equal(deliList(db, "g1")[0].st, "wait");
  assert.equal(deliAssign(db, { id: "p1", uid: "g2" }, BOSS).status, 409);
});
test("số thực tế sai, quá tồn, thiếu dòng, phiếu vừa sửa, người khác: không ghi", () => {
  const db = giao(DB(), null), w = (b, u = G1) => deliWork(db, u, { a: "done", id: "p1", v: 5, lines: [L(8)], ...b }, "x1");
  assert.equal(w({}, G2).status, 403);
  for (const lines of [[], [L(-1)], [L(1.5)], [L(8), L(1)], [L(8, { color: "Đỏ" })], [L(0)], null]) assert.equal(w({ lines }).status, 400, JSON.stringify(lines));
  assert.match(w({ lines: [L(21)] }).error, /không đủ/); assert.equal(w({ v: 4 }).status, 409);
  assert.equal(w({ a: "cancel", reason: "  " }).status, 400); assert.equal(w({ a: "confirm" }).status, 400);
  assert.equal(st(db), 20); run(db, w({ lines: [L(15)] })); assert.equal(w({}).status, 409); assert.equal(st(db), 5);
});
test("xác nhận cuối: một đơn bán theo số thực tế, giá vốn theo màu, khách nợ; bấm lần hai bị từ chối", () => {
  const db = giao(DB()), b = { a: "confirm", id: "p1", st: "wait", units: { "A01|Đen|S": 180000 }, paid: 0 };
  assert.equal(deliStep(db, b, { ...BOSS, ok: false }, IDS).status, 403);
  assert.equal(deliStep(db, { ...b, units: {} }, BOSS, IDS).status, 422);
  run(db, deliStep(db, b, BOSS, IDS, 30));
  assert.deepEqual(db.moves.m1.lines, [L(8, { unit: 180000, cost: 75000 })]); assert.equal(db.moves.m1.partner, "lan"); assert.equal(db.moves.m1.at, 30);
  assert.deepEqual([st(db), heldLines(db), db.payments, db.picks.p1.status, db.picks.p1.moveId, db.delis.p1.st], [12, [], {}, "done", "m1", "done"]);
  assert.equal(deliStep(db, b, BOSS, { ...IDS, move: "m2" }).status, 409);
  assert.equal(pickLock(db, "p1"), "");
});
test("khách lẻ phải trả đủ; tiền thu và phí trở hàng vào cùng lúc với đơn bán", () => {
  const db = DB(); Object.assign(db.picks.p1, { partner: "", fee: 30000, feePd: 30000, feeM: "cash" }); giao(db);
  const b = { a: "confirm", id: "p1", st: "wait", units: { "A01|Đen|S": 100 }, paid: 700, method: "transfer" };
  assert.equal(deliStep(db, b, BOSS, IDS).status, 422);
  run(db, deliStep(db, { ...b, paid: 800 }, BOSS, IDS));
  assert.deepEqual([db.moves.m1.paidNow, db.payments.y1.amount, db.payments.y1.method, db.payments.y1.move], [800, 800, "transfer", "m1"]);
  assert.equal(db.capital["mv-m1-phi"].amount, 30000);
});
test("trả lại, hủy: cần lý do, hàng về kho; hủy trả số đã chia về phiếu trở hàng", () => {
  let db = giao(DB());
  assert.equal(deliStep(db, { a: "back", id: "p1", st: "wait" }, BOSS, IDS).status, 400);
  run(db, deliStep(db, { a: "back", id: "p1", st: "wait", reason: "đếm lại" }, BOSS, IDS));
  assert.deepEqual([st(db), db.delis.p1.st, heldLines(db)], [20, "todo", []]); assert.equal(deliList(db, "g1")[0].back, "đếm lại"); assert.equal(deliList(db, "g1")[0].lines[0].qty, 10);
  run(db, deliWork(db, G1, { a: "done", id: "p1", v: 5, lines: [L(3)] }, "x1")); assert.equal(st(db), 17);
  assert.equal(deliStep(db, { a: "cancel", id: "p1", st: "wait" }, BOSS, IDS).status, 400);
  run(db, deliStep(db, { a: "cancel", id: "p1", st: "wait", reason: "khách đổi ý" }, BOSS, IDS));
  assert.deepEqual([st(db), db.delis.p1.st, db.picks.p1, db.ships.s1.status, db.ships.s1.dist[0], db.ships.s1.picks], [20, "cancel", undefined, "open", 0, []]);
  assert.match(db.logs.lg1.detail, /khách đổi ý/);
});
test("người giao xin hủy: đồng ý thì hủy, không đồng ý thì về chờ giao, đổi được người", () => {
  const x = (db) => run(db, deliWork(db, G1, { a: "cancel", id: "p1", v: 5, reason: "Hết hàng" }, "x1"));
  let db = giao(DB(), null); x(db); assert.equal(db.delis.p1.st, "x"); assert.equal(st(db), 20); assert.match(pickLock(db, "p1"), /xin hủy/);
  assert.equal(deliStep(db, { a: "confirm", id: "p1", st: "x" }, BOSS, IDS).status, 409);
  run(db, deliStep(db, { a: "agree", id: "p1", st: "x" }, BOSS, IDS)); assert.deepEqual([st(db), db.delis.p1.st, db.delis.p1.x.reason, db.moves], [20, "cancel", "Hết hàng", {}]);
  db = giao(DB(), null); x(db); assert.equal(deliStep(db, { a: "refuse", id: "p1", st: "x", uid: "g3" }, BOSS, IDS).status, 400);
  run(db, deliStep(db, { a: "refuse", id: "p1", st: "x", uid: "g2" }, BOSS, IDS)); assert.deepEqual([db.delis.p1.st, db.delis.p1.to], ["todo", "g2"]);
});
test("đi chi nhánh: thành phiếu chuyển chờ chi nhánh duyệt theo số thực tế, giữ phí", () => {
  const db = DB(); Object.assign(db.picks.p1, { partner: "", br: "b1", fee: 9000, feePd: 9000 }); giao(db);
  const t = db.transfers.x1;
  assert.deepEqual([t.st, t.br, t.lines[0].qty, t.lines[0].cost, t.fee, st(db)], ["wait_br", "b1", 8, 75000, 9000, 12]);
  assert.deepEqual([db.delis.p1.st, db.picks.p1.status, db.picks.p1.bmove, heldLines(db)], ["done", "done", "x1", []]);
});
test("phiếu trở hàng có nơi nhận: tạo phiếu sắp hàng và việc giao; chưa có nơi nhận thì thôi", () => {
  const db = DB({ picks: {} }), s = { partner: "lan", br: "", lines: [L(10, { unit: 5 })], dist: {}, picks: [], status: "open", note: "HN", at: 9 };
  const r = shipSplit(db, "s2", s, "g1", BOSS, "k1", 9);
  assert.deepEqual([r.ship.status, r.ship.picks, r.ship.dist], ["done", ["k1"], { 0: 10 }]);
  assert.deepEqual(r.ops.map((o) => o.c), ["picks", "delis"]); assert.equal(r.ops[0].data.lines[0].unit, 5); assert.match(r.ops[0].data.note, /phiếu trở hàng #2 · HN/);
  assert.deepEqual(shipSplit(db, "s2", { ...s, partner: "" }, "g1", BOSS, "k1").ops, []); assert.equal(shipSplit(db, "s2", s, "g3", BOSS, "k1").status, 400);
});
test("bán theo cách cũ thì đơn chờ giao hết hiệu lực; đổi mã đổi cả đơn giao", () => {
  const db = giao(DB(), null); db.picks.p1.status = "done"; assert.equal(liveDeli(db, "p1"), null); assert.equal(deliList(db, "g1").length, 0);
  assert.equal(deliWork(db, G1, { a: "done", id: "p1", v: 5, lines: [L(8)] }, "x1").status, 409);
  const d2 = giao(DB()); assert.equal(renameSlips(d2, "A01", { from: "A01", colors: { "Đen": "Đen tuyền" }, sizes: {} }).find((o) => o.c === "delis").data.hold[0].color, "Đen tuyền");
});

/* ---------- API ---------- */
const PIN = "2468"; let S; const stops = []; after(async () => { for (const s of stops) await s(); });
before(async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const g1 = await mkAcc(s.base, own, { user: "giaomot", role: "ship" }), g2 = await mkAcc(s.base, own, { user: "giaohai", role: "ship" });
  const ban = await mkAcc(s.base, own, { user: "banhang", role: "sales", rights: { s_out: true, s_pick: true } }), kho = await mkAcc(s.base, own, { user: "xacnhan", role: "sales", rights: { t_ok: true } });
  const set = (c, id, data, ck = own, act) => call(s.base, ck, "/api/set", { c, id, data, act });
  await set("products", "A01", { code: "A01", colors: ["Đen"], sizes: ["S"], cost: 100, stock: { [K]: 100 } }); await set("partners", "lan", { kind: "customer", name: "Lan" });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  S = { base: s.base, own, g1, g2, ban, kho, set, all, stock: () => all("products").A01.stock[K] };
});
const mkPick = async (id, o = {}, ck = S.ban.cookie) => { const r = await S.set("picks", id, { partner: "lan", reason: "store", lines: [L(10, { unit: 500 })], status: "open", at: 1, giao: S.g1.uid, ...o }, ck); assert.equal(r.status, 200, JSON.stringify(r.body)); };
const viec = async (g, id) => (await call(S.base, g.cookie, "/api/viec")).body.giao.find((x) => x.id === id);
const done = async (id, qty, g = S.g1, o = {}) => call(S.base, g.cookie, "/api/viec/giao", { a: "done", id, v: (await viec(S.g1, id))?.v, lines: [L(qty)], ...o });
const step = (ck, b) => call(S.base, ck, "/api/giao", b);

test("API: lưu phiếu kèm người giao là máy người giao có đơn; hoàn thành rồi xác nhận cuối", async () => {
  await mkPick("k1"); assert.equal(S.all("picks").k1.giao, undefined);
  assert.equal((await viec(S.g1, "k1")).lines[0].need, 10); assert.equal(await viec(S.g2, "k1"), undefined);
  assert.doesNotMatch(JSON.stringify((await call(S.base, S.g1.cookie, "/api/viec")).body.giao), /:500\b|unit|cost/);
  const s0 = S.stock();
  assert.equal((await done("k1", 8, S.g2)).status, 403); assert.equal((await done("k1", 8)).status, 200); assert.equal(S.stock(), s0 - 8);
  assert.equal((await done("k1", 8, S.g1, { v: 1 })).status, 409); assert.equal(S.stock(), s0 - 8);
  const b = { a: "confirm", id: "k1", st: "wait", units: { "A01|Đen|S": 500 }, paid: 0 };
  for (const w of [S.g1, S.ban]) assert.equal((await step(w.cookie, b)).status, 403);
  const two = await Promise.all([step(S.own, b), step(S.kho.cookie, b)]); assert.deepEqual(two.map((r) => r.status).sort(), [200, 409]);
  const M = Object.values(S.all("moves")); assert.equal(M.length, 1); assert.equal(M[0].lines[0].qty, 8); assert.equal(S.stock(), s0 - 8);
});
test("API: chờ xác nhận thì không sửa, xóa, bán phiếu sắp hàng ở chỗ khác; không ghi thẳng delis", async () => {
  await mkPick("k2"); await done("k2", 5);
  for (const r of [await call(S.base, S.own, "/api/update", { c: "picks", id: "k2", data: { status: "done", moveId: "zz" } }), await call(S.base, S.own, "/api/delete", { c: "picks", id: "k2" })]) assert.equal(r.status, 409, JSON.stringify(r.body));
  assert.equal((await S.set("delis", "k2", { st: "done" }, S.ban.cookie)).status, 403);
  assert.equal((await call(S.base, S.own, "/api/update", { c: "products", id: "A01", data: { colors: ["Đỏ"] } })).status, 409);
});
test("API: hủy cần mật mã và lý do, trả lại không cần mật mã", async () => {
  await mkPick("k3"); const s0 = S.stock(); await done("k3", 4);
  assert.equal((await step(S.own, { a: "back", id: "k3", st: "wait", reason: "đếm lại" })).status, 200); assert.equal(S.stock(), s0); assert.equal((await viec(S.g1, "k3")).back, "đếm lại");
  await done("k3", 4); const no = await step(S.own, { a: "cancel", id: "k3", st: "wait", reason: "x", act: { id: "a1" } }); assert.equal(no.status, 428);
  const act = { id: "a2", tk: await ticket(S.base, S.own, PIN, "khách đổi ý") }; const ok = await step(S.own, { a: "cancel", id: "k3", st: "wait", act }); assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(S.stock(), s0); assert.equal(S.all("delis").k3.x.reason, "khách đổi ý"); assert.equal(S.all("picks").k3, undefined);
});
test("API: phiếu trở hàng có khách và người giao thành phiếu sắp hàng, việc giao cùng lúc; người giao sai thì không lưu", async () => {
  const s = { partner: "lan", br: "", lines: [L(3, { unit: 9 })], dist: {}, picks: [], status: "open", at: 7 };
  assert.equal((await S.set("ships", "s9", { ...s, giao: S.ban.uid }, S.ban.cookie)).status, 400); assert.equal(S.all("ships").s9, undefined);
  assert.equal((await S.set("ships", "s9", { ...s, giao: S.g1.uid }, S.ban.cookie)).status, 200);
  const x = S.all("ships").s9; assert.deepEqual([x.status, x.giao], ["done", undefined]); assert.ok(await viec(S.g1, x.picks[0]));
  assert.equal((await step(S.ban.cookie, { a: "assign", id: x.picks[0], uid: S.g2.uid })).status, 200); assert.ok(await viec(S.g2, x.picks[0]));
  assert.deepEqual((await call(S.base, S.ban.cookie, "/api/giao")).body.items.map((w) => w.uid).sort(), [S.g1.uid, S.g2.uid].sort());
});
