// Nhân viên cắt hoàn thành phiếu cắt, vải trừ ngay (CR-011): luật ở local/catvai.mjs và API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call as call0, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";
import { cutSnap, cutDone, rolls } from "../local/catvai.mjs";

const U = { uid: "c1", name: "Bạn cắt" }, NOW = 1.7e12;
const KIN = ["88777", "99123", "40111", "45222", "41234", "533", "7111", "NCC Vải Kín", "Chị Lan"];
// Tìm nguyên số: mốc giờ 13 chữ số có thể tình cờ chứa 533 ở giữa. Trả đoạn chữ quanh chỗ lộ, "" nếu không lộ.
const lo = (s, x) => { const m = new RegExp(`(?<![0-9A-Za-z])${x}(?![0-9A-Za-z])`).exec(s); return m ? s.slice(Math.max(0, m.index - 40), m.index + 40) : ""; };
const DB = () => ({
  products: { A1: { code: "A1", name: "Áo", colors: ["Đen"], sizes: ["S"], cost: 88777, price: 99123, stock: { "Đen__S": 9 } } },
  mats: { V1: { code: "V1", name: "Kaki", unit: "m", price: 41234, stock: 200, fab: true, colors: ["Đen"] }, C1: { code: "C1", name: "Cúc", unit: "cái", price: 533, stock: 1000 } },
  matmv: { b1: { type: "buy", at: 1, supId: "n", supplier: "NCC Vải Kín", paid: 5, lines: [{ mat: "V1", qty: 200, price: 40111 }], fab: { factor: 1, unit: "m", total: 8022200, cols: [{ color: "Đen", rolls: 2, rl: [100, 100], m: 200 }] } }, n1: { type: "buy", at: 1, lines: [{ mat: "C1", qty: 1000, price: 533 }] } },
  bom: { A1: { wage: { may: 7111 }, other: 45222, lock: true, mats: [{ mat: "C1", qty: 5, lp: 533 }] } },
  partners: { k: { name: "Chị Lan" } }, settings: { app: { shop: "Shop" }, openstock: { rows: [{ id: "o", k: "f", mat: "V1", at: 1, price: 40111, cols: [] }, { id: "p", k: "cash", amt: 88777 }] } },
  cutords: { k1: { status: "open", at: 1, by: "x", byName: "Kho", lines: [{ code: "A1", color: "Đen", qty: 50 }], fabs: ["V1"], fper: { V1: { A1: 1 } }, fbal: { V1: { price: 40111 } }, hist: [] }, k2: { status: "open", at: 2, lines: [{ code: "A1", color: "Đen", qty: 5 }] } },
  cutjobs: { k1: { title: "Phiếu cắt #1", to: "c1", toName: "Bạn cắt", st: "doing", by: "x", at: 1 }, k2: { title: "Phiếu cắt #2", to: "c2", st: "todo", by: "x", at: 1 } }, mprod: {},
});
const goi = (db, o = {}) => ({ id: "k1", pid: "PIDPIDPID01", rev: cutSnap(db, U, "k1")?.rev,
  doc: { lines: [{ code: "A1", color: "Đen", qty: 48, to: "CUT" }], note: "", fabs: ["V1"], fper: { V1: { A1: 1 } }, fbal: { V1: { per: { A1: 1 }, need: 48, pulled: 100, t: 48, left: 52, short: 0, over: 0, price: 1, rolls: [{ key: "b1:0:0", color: "Đen", start: 100, used: 48, lost: 0, price: 1 }] } } },
  use: [{ lines: [{ mat: "V1", qty: 48, price: 1 }, { mat: "C1", qty: 240, price: 1 }], froll: { V1: { "b1:0:0": 48 } }, fcol: { V1: { "Đen": 48 } }, bycode: { A1: { n: 48, m: { V1: 48, C1: 240 } } } }], bom: { A1: [{ mat: "V1", qty: 1 }] }, ...o });
let k = 0; const id = () => "id" + ++k;
const lam = (db, o) => cutDone(db, U, goi(db, o), id, NOW);

test("dữ liệu gửi người cắt: không giá, tiền, nhà cung cấp, khách; chỉ phiếu của mình còn chờ cắt", () => {
  const db = DB(), s = JSON.stringify(cutSnap(db, U, "k1"));
  for (const x of KIN) assert.equal(lo(s, x), "", "lộ " + x);
  assert.deepEqual(Object.keys(cutSnap(db, U, "k1").docs.cutords), ["k1"]);
  for (const x of ["k2", "khongco", "__proto__"]) assert.equal(cutSnap(db, U, x), null, x);
  db.cutords.k1.status = "done"; assert.equal(cutSnap(db, U, "k1"), null);
});

test("ghi đủ các bản trong một lần; giá do server tính, bỏ qua giá máy gửi lên", () => {
  const db = DB(), r = lam(db), g = (c) => r.ops.filter((o) => o.c === c).map((o) => o.data);
  assert.equal(r.error, undefined);
  assert.deepEqual(g("mats").map((m) => m.stock), [152, 760]);
  assert.deepEqual(g("matmv")[0].lines.map((l) => l.price), [40111, 533]);
  assert.equal(g("mprod")[0].fbal.V1.price, 40111);
  assert.equal(g("mprod")[0].fbal.V1.rolls[0].price, 40111);
  assert.deepEqual(g("bom")[0].mats, [{ mat: "V1", qty: 1, lp: 40111 }, { mat: "C1", qty: 5, lp: 533 }]);
  assert.deepEqual([g("bom")[0].wage, g("bom")[0].other], [{ may: 7111 }, 45222], "giữ công, chi phí khác");
  const c = g("cutords")[0]; assert.deepEqual([c.status, c.doneBy, c.mdoc, c.cut[0].qty, c.hist.at(-1).txt], ["done", "c1", "PIDPIDPID01", 48, "48 cái"]);
  for (const o of r.ops) db[o.c][o.id] = o.data;
  assert.equal(rolls(db, "V1")["b1:0:0"].left, 52);
  assert.deepEqual(cutDone(db, U, goi(DB()), id, NOW), { done: true }, "gửi lại cùng gói: không trừ lần hai");
  assert.equal(cutDone(db, U, { ...goi(DB()), pid: "PIDPIDPID02" }, id, NOW).status, 409);
});

test("gói sai thì từ chối, không ghi gì", () => {
  const sua = (f) => { const db = DB(), g = structuredClone(goi(db)); f(g, db); return cutDone(db, U, g, id, NOW).status; };
  const T = [
    [403, (g) => (g.id = "k2")], [403, (g) => (g.id = "__proto__")], [400, (g) => (g.pid = "x")], [409, (g) => (g.rev = "cu")],
    [409, (g, db) => (db.mats.V1.stock = 10)], [409, (g, db) => (db.cutords.k1.status = "deleted")],
    [400, (g) => (g.doc.lines[0].qty = -1)], [400, (g) => (g.doc.lines[0].qty = 1.5)], [400, (g) => (g.doc.lines[0].to = "xuong")], [400, (g) => (g.doc.lines[0].code = "LA")], [400, (g) => g.doc.lines.push({ ...g.doc.lines[0] })], [422, (g) => (g.doc.lines = [])],
    [422, (g) => (g.doc.csz = { "A1|Đen": { S: 10 } })], [422, (g) => (g.doc.fbal = {})], [422, (g) => { g.doc.fbal.V1.rolls = []; g.doc.fbal.V1.t = 0; }],
    [400, (g) => (g.doc.fbal.V1.rolls[0].key = "b9:0:0")], [400, (g) => (g.doc.fbal.V1.t = 20)], [400, (g) => (g.use = [])], [400, (g) => (g.use[0].lines[0].qty = 5)], [400, (g) => (g.use[0].lines[0].qty = -48)], [400, (g) => (g.use[0].lines[0].mat = "__proto__")], [400, (g) => (g.use[0].froll.V1 = { "b9:0:0": 48 })],
    [400, (g) => g.use.push({ lines: [{ mat: "C1", qty: 9 }], fle: { reason: "Đưa vải đổi/bán", key: "b1:0:0" } })], [400, (g) => g.use.push({ lines: [{ mat: "V1", qty: 9 }], fle: { reason: "Lấy riêng", key: "b1:0:0" } })],
  ];
  T.forEach(([st, f], i) => assert.equal(sua(f), st, `ca ${i}: ${f}`));
});

test("cắt âm (CR-091): chỉ nhận khi Cài đặt đang bật; tồn âm, tiền vải tính đủ; người cắt nhận được công tắc", () => {
  const am = (db, x = {}) => { const g = goi(db); g.doc.lines[0].qty = 120; Object.assign(g.doc.fbal.V1, { need: 120, t: 120, pulled: 100, left: 0, am: 20, rolls: [{ key: "b1:0:0", color: "Đen", start: 100, used: 100, lost: 0, price: 1 }] }); g.use[0] = { lines: [{ mat: "V1", qty: 120, price: 1 }], froll: { V1: { "b1:0:0": 100 } }, fcol: { V1: { "Đen": 120 } }, fam: { V1: { "Đen": 20 } }, bycode: { A1: { n: 120, m: { V1: 120 } } }, ...x }; return cutDone(db, U, g, id, NOW); };
  assert.equal(am(DB()).status, 422); const db = DB(); db.settings.app.cutNeg = true; db.mats.V1.stock = 100; assert.equal(cutSnap(db, U, "k1").docs.settings.app.cutNeg, true);
  const r = am(db), g = (c) => r.ops.find((o) => o.c === c).data; assert.equal(r.error, undefined);
  assert.deepEqual([g("mats").stock, g("matmv").fam, g("mprod").fbal.V1.am, g("mprod").fbal.V1.t], [-20, { V1: { "Đen": 20 } }, 20, 120]);
  const gia = Math.round((100 * 40111 + 20 * 41234) / 1.2) / 100; assert.deepEqual([g("matmv").lines[0].price, g("mprod").fbal.V1.price], [gia, gia]);
  assert.equal(am(db, { fam: { C1: { "Đen": 1 } } }).status, 400);
});
test("vải thừa ghi hao hụt: trừ thêm, giá của cây; không dùng quá số còn của cây", () => {
  const db = DB(), g = goi(db), le = (q) => ({ lines: [{ mat: "V1", qty: q }], fle: { reason: "Hao hụt khi cắt", key: "b1:0:0", no: 1, why: "Loang" } });
  const r = cutDone(db, U, { ...g, use: [...g.use, le(52)] }, id, NOW), x = r.ops.filter((o) => o.c === "matmv").at(-1).data;
  assert.deepEqual([x.lines[0].price, x.fle.short, x.fle.why, x.fle.prod], [40111, true, "Loang", "PIDPIDPID01"]);
  assert.equal(r.ops.find((o) => o.c === "mats" && o.id === "V1").data.stock, 100);
  assert.equal(cutDone(db, U, { ...g, use: [...g.use, le(80)] }, id, NOW).status, 400, "cây chỉ còn 52 m sau khi cắt");
});

/* ---------- qua server ---------- */
const PW = newPw(), PIN = "48213", dir = tmpDir();
let s, own, A = {};
const call = (ck, p, b) => call0(s.base, ck, p, b);
const rec = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  for (const [n, role] of [["kho", "stock"], ["ban", "sales"], ["cat1", "cut"], ["cat2", "cut"], ["giao", "ship"]]) A[n] = await mkAcc(s.base, own, { user: n + "_tk", role });
  const d = DB(); for (const c of ["products", "mats", "matmv", "bom"]) for (const [i, data] of Object.entries(d[c])) assert.equal((await call(own, "/api/set", { c, id: i, data, bulk: true })).status, 200, c + i);
});
after(() => s?.stop());
const moi = (ck, i, catTo) => call(ck, "/api/set", { c: "cutords", id: i, data: { status: "open", at: Date.now(), by: "x", byName: "Kho", lines: [{ code: "A1", color: "Đen", qty: 50 }], fabs: ["V1"], hist: [], ...(catTo === undefined ? {} : { catTo }) } });

test("lưu phiếu cắt kèm người cắt: phiếu và việc ghi cùng lúc; người không hợp lệ thì không lưu phiếu", async () => {
  assert.equal((await moi(A.kho.cookie, "p1", A.cat1.uid)).status, 200);
  assert.deepEqual([rec("cutjobs").p1.to, rec("cutjobs").p1.st, "catTo" in rec("cutords").p1], [A.cat1.uid, "todo", false]);
  assert.equal((await moi(A.kho.cookie, "p2", A.giao.uid)).status, 400);
  assert.equal(rec("cutords").p2, undefined);
  assert.equal((await moi(A.kho.cookie, "p3", "me")).status, 200);
  assert.deepEqual([rec("cutords").p3.status, rec("cutjobs").p3], ["open", undefined], "tôi tự cắt");
  const L = (await call(A.kho.cookie, "/api/workers")).body.items.filter((x) => x.role === "cut");
  assert.deepEqual(L.map((x) => x.wait), [1, 0]);
  assert.equal((await call(A.ban.cookie, "/api/workers")).status, 403);
});

test("người cắt hoàn thành qua API; người khác, máy khác không ghi thay; xóa phiếu báo cắt thì việc trở lại người cắt", async () => {
  for (const w of ["cat2", "giao"]) { assert.equal((await call(A[w].cookie, "/api/viec/cut?id=p1")).status, 403, w); assert.equal((await call(A[w].cookie, "/api/viec/cut", { id: "p1" })).status, 403, w); }
  assert.ok([403, 404].includes((await call(A.kho.cookie, "/api/viec/cut?id=p1")).status), "thủ kho không dùng đường này");
  const snap = await call(A.cat1.cookie, "/api/viec/cut?id=p1"); assert.equal(snap.status, 200);
  for (const x of KIN) assert.equal(lo(JSON.stringify(snap.body), x), "", "lộ " + x);
  const html = await (await fetch(s.base + "/viec/cat?id=p1", { headers: { Cookie: A.cat1.cookie } })).text(); assert.match(html, /window\.KPCUT=/); assert.match(html, /kamy-cat\.js/); assert.doesNotMatch(html, /kamy-tai-khoan\.js/);
  const g = { ...goi(DB()), id: "p1", rev: snap.body.rev, act: { btn: "Xác nhận đã cắt" } };
  const [a, b] = await Promise.all([call(A.cat1.cookie, "/api/viec/cut", g), call(A.cat1.cookie, "/api/viec/cut", g)]);
  assert.deepEqual([a.status, b.status], [200, 200], JSON.stringify([a.body, b.body]));
  assert.equal(rec("mats").V1.stock, 152, "bấm hai lần chỉ trừ một lần");
  assert.deepEqual([rec("cutords").p1.status, Object.keys(rec("mprod"))], ["done", ["PIDPIDPID01"]]);
  assert.match(Object.values(rec("chat")).at(-1).text, /Phiếu cắt #1 đã cắt xong, 48 cái, chờ chuyển giao/);
  const v = (await call(A.cat1.cookie, "/api/viec")).body; assert.deepEqual([v.items.length, v.done.map((x) => x.id), v.done[0].lines[0].qty], [0, ["p1"], 48]);
  const L = (await call(own, "/api/audit?limit=100")).body.items; assert.ok(L.some((e) => e.c === "cutords" && e.id === "p1" && e.name === "cat1_tk"), "lịch sử ghi người cắt");
  assert.equal((await call(own, "/api/delete", { c: "mprod", id: "PIDPIDPID01", act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  assert.equal((await call(own, "/api/update", { c: "cutords", id: "p1", data: { status: "open", cut: [], mdoc: "", doneAt: 0 }, act: { tk: await ticket(s.base, own, PIN) } })).status, 200, "app tự gửi kèm khi xóa phiếu báo cắt (HTML_FIXES)");
  assert.equal(rec("cutords").p1.status, "open"); assert.deepEqual((await call(A.cat1.cookie, "/api/viec")).body.items.map((x) => x.id), ["p1"]);
});
