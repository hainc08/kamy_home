// Nhân viên chi nhánh chỉ nhận, chỉ ghi dữ liệu của chi nhánh mình; giá vốn chi nhánh tính ở server (CR-009 đợt 1)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { see, brBlock, fill } from "../local/brview.mjs";
import { startServer, seedUsers, newPw, tmpDir, login, call as call0, mkAcc, setPin, ticket } from "./helpers.mjs";

const DB = { branches: { b1: { name: "Q1", staff: ["u1", "u2"] }, b2: { name: "Q2", staff: ["u3"] } }, products: { A: { code: "A", price: 9, cost: 5, cdel: { Đen: 2 }, cfab: 1, stock: { x: 1 } } },
  bmoves: { m1: { br: "b1", partner: "k9", type: "out", unit: "", mdata: { a: 1 }, lines: [{ code: "A", color: "Đen", size: "S", qty: 1, cost: 5, unit: 9 }] }, m2: { br: "b1", type: "wsh", unit: "x1", lines: [] } } };
test("see: nhóm lạ, nhóm của cửa hàng chính không gửi; bản của chi nhánh khác không gửi", () => {
  const S = (c, id, d, rep = false) => see(DB, "b1", "u1", c, id, d, rep);
  for (const c of ["moves", "payments", "capital", "mprod", "matmv", "mats", "msup", "bom", "mpay", "msupay", "carpay", "cutords", "ships", "delis", "cutjobs", "ksclose", "logs", "backups", "nhommoi"]) assert.equal(S(c, "x", { br: "b1" }), undefined, c);
  for (const c of ["bmoves", "bpays", "transfers", "chat"]) assert.deepEqual([!!S(c, "x", { br: "b1" }), S(c, "x", { br: "b2" }), S(c, "x", {})], [true, undefined, undefined], c);
  assert.deepEqual([!!S("picks", "x", { pbr: "b1" }), S("picks", "x", { pbr: "b2" }), S("picks", "x", { br: "b1" }), S("picks", "x", {})], [true, undefined, undefined, undefined], "chỉ phiếu sắp hàng do chi nhánh lập");
  assert.deepEqual([S("settings", "openstock", {}), S("settings", "fundopen", {}), !!S("settings", "app", {})], [undefined, undefined, true]);
  assert.deepEqual([S("branches", "b2", DB.branches.b2), S("staff", "u2", {}), S("members", "u2", { name: "Hai", email: "e" }), S("members", "u3", { name: "Ba" })], [undefined, undefined, { name: "Hai" }, undefined]);
  assert.deepEqual([S("munits", "x1", { name: "May A", stage: "may", phone: "1" }), S("munits", "x2", { name: "B" })], [{ name: "May A", stage: "may" }, undefined]);
});
test("see: bỏ giá vốn, phí chuyển, nợ đầu kỳ nơi khác; người xem được lãi thì nhận giá vốn", () => {
  const S = (c, id, d, rep = false) => see(DB, "b1", "u1", c, id, d, rep);
  assert.deepEqual(S("products", "A", DB.products.A), { code: "A", price: 9, stock: { x: 1 } });
  assert.equal(S("products", "A", DB.products.A, true).cost, 5);
  const m = S("bmoves", "m1", DB.bmoves.m1); assert.deepEqual([m.mdata, "cost" in m.lines[0], m.lines[0].unit, S("bmoves", "m1", DB.bmoves.m1, true).lines[0].cost], [undefined, false, 9, 5]);
  const t = S("transfers", "t", { br: "b1", fee: 9, feePd: 9, car: "c", lines: [{ cost: 1, qty: 2 }], recv: null, hold: [{ cost: 1 }] }); assert.deepEqual(t, { br: "b1", lines: [{ qty: 2 }], recv: null, hold: [{}] });
  assert.deepEqual(S("partners", "p", { kind: "customer", name: "N", branch: "b1", nd: 5 }), { kind: "customer", name: "N", branch: "b1" });
  assert.equal(S("partners", "p", { kind: "customer", branch: "b1", nd: 5, ndBr: "b1" }).nd, 5);
  assert.deepEqual([S("partners", "p", { kind: "customer", name: "Khách chính" }), S("partners", "p", { kind: "supplier", branch: "b1" }), !!S("partners", "p", { kind: "customer", share: ["b1"] }), !!S("partners", "k9", { kind: "customer" })], [undefined, undefined, true, true]);
  assert.deepEqual(S("staff", "u1", { rights: { p_cost: true, r_view: true, s_out: true } }).rights, { p_cost: false, r_view: false, r_profit: false, s_out: true });
});
test("brBlock: chặn ghi vào nơi khác kể cả đổi br; mã hàng chỉ đổi vị trí nơi mình", () => {
  const B = (c, id, a, b) => brBlock(DB, "b1", "u1", c, id, a, b), P = DB.products.A;
  assert.deepEqual([B("bmoves", "x", undefined, { br: "b1" }), B("bmoves", "x", undefined, { br: "b2" }), B("bmoves", "x", { br: "b2" }, { br: "b1" }), B("bmoves", "x", { br: "b2" }, undefined)], [false, true, true, true]);
  assert.deepEqual([B("products", "A", P, { ...P, loc_b1: "kệ 1" }), B("products", "A", P, { ...P, stock: {} }), B("products", "B", undefined, P)], [false, true, true]);
  assert.deepEqual([B("partners", "p", undefined, { kind: "customer", branch: "b1" }), B("partners", "p", { kind: "customer", share: ["b1"] }, { kind: "customer", share: ["b1"], name: "x" })], [false, true]);
  assert.deepEqual([B("picks", "x", undefined, { pbr: "b1" }), B("picks", "x", undefined, { br: "b1" }), B("picks", "x", { pbr: "b2" }, { pbr: "b1" }), B("picks", "x", undefined, { pbr: "b1", br: "b1" })], [false, true, true, true]);
  for (const c of ["moves", "payments", "capital", "mprod", "mats", "settings", "branches", "cutords"]) assert.equal(B(c, "x", undefined, { br: "b1" }), true, c);
});
test("fill: điền giá vốn cho dòng phiếu, dòng cũ giữ giá cũ; ghi cả bản không làm mất phần đã ẩn", () => {
  const L = [{ code: "A", color: "Đen", size: "S", qty: 2 }, { code: "A", color: "Trắng", size: "S", qty: 1, cost: 999 }];
  assert.deepEqual(fill(DB, "b1", "set", "bmoves", undefined, { lines: L }).lines.map((l) => l.cost), [7, 5]);
  const r = fill(DB, "b1", "set", "bmoves", DB.bmoves.m1, { br: "b1", lines: L }); assert.deepEqual([r.lines.map((l) => l.cost), r.mdata], [[5, 5], { a: 1 }]);
  assert.deepEqual(fill(DB, "b1", "set", "products", DB.products.A, { code: "A", cost: 0 }), { code: "A", cost: 5, cdel: { Đen: 2 }, cfab: 1 });
  assert.deepEqual(fill(DB, "b1", "set", "partners", { kind: "customer", branch: "b1", nd: 7 }, { kind: "customer", branch: "b1", nd: 0 }), { kind: "customer", branch: "b1", nd: 7 });
  assert.equal(fill(DB, "b1", "set", "partners", undefined, { kind: "customer" }).branch, "b1");
});

const dir = tmpDir(), PW = newPw(), PIN = "2468";
let s, own, a, b, r;
const call = (ck, p, d) => call0(s.base, ck, p, d), rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
const ghi = async (ck, c, id, data) => (await call(ck, "/api/set", { c, id, data })).status;
// Mở /api/events, gom mọi sự kiện; doi(n) chờ có sự kiện thỏa điều kiện.
async function nghe(ck) {
  const ac = new AbortController(), x = await fetch(s.base + "/api/events", { headers: { cookie: ck }, signal: ac.signal }), rd = x.body.getReader(), ev = [];
  let buf = "";
  (async () => { try { for (;;) { const { value, done } = await rd.read(); if (done) return; buf += Buffer.from(value).toString("latin1"); let i; while ((i = buf.indexOf("\n\n")) >= 0) { const m = buf.slice(0, i).match(/^(?:id: .*\n)?event: (\w+)\ndata: ([\s\S]*)$/); buf = buf.slice(i + 2); if (m) ev.push([m[1], JSON.parse(Buffer.from(m[2], "latin1").toString("utf8"))]); } } } catch { /* đóng */ } })();
  const doi = async (f, ms = 3000) => { const end = Date.now() + ms; for (;;) { const e = ev.find(f); if (e) return e[1]; if (Date.now() > end) throw new Error("Không thấy sự kiện"); await new Promise((r) => setTimeout(r, 20)); } };
  return { ev, doi, snap: () => doi((e) => e[0] === "snapshot"), dong: () => ac.abort() };
}
const l = (q, o = {}) => ({ code: "AO", color: "Đen", size: "S", qty: q, unit: 0, cost: 5, ...o });
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  const R = { s_out: true, k_view: true, k_edit: true, k_pay: true, o_view: true, p_cost: true, o_edit: true };
  a = await mkAcc(s.base, own, { user: "nva", role: "sales", rights: R }); b = await mkAcc(s.base, own, { user: "nvb", role: "sales", rights: R }); r = await mkAcc(s.base, own, { user: "nvr", role: "sales", rights: { ...R, r_view: true, r_profit: true } });
  const D = { products: { AO: { code: "AO", name: "Áo", price: 200, cost: 5, colors: ["Đen"], sizes: ["S"], stock: { Đen__S: 50 } } }, branches: { b1: { name: "Q1", staff: [a.uid, r.uid] }, b2: { name: "Q2", staff: [b.uid] } },
    partners: { kc: { kind: "customer", name: "Khách chính" }, k1: { kind: "customer", name: "Khách Q1", branch: "b1" }, k2: { kind: "customer", name: "Khách Q2", branch: "b2" }, ncc: { kind: "supplier", name: "NCC" } },
    moves: { n1: { type: "in", reason: "buy", partner: "ncc", lines: [l(10, { unit: 5 })], at: 1 }, n2: { type: "in", reason: "buy", partner: "ncc", lines: [l(10, { unit: 8, cost: 8 })], at: 2 }, x1: { type: "out", reason: "store", partner: "kc", lines: [l(8, { unit: 200 })], at: 3 } },
    bmoves: { c1: { br: "b1", type: "in", lines: [l(6)], at: 4 }, d1: { br: "b1", type: "out", partner: "k1", lines: [l(4, { unit: 200 })], at: 5 }, c2: { br: "b2", type: "in", lines: [l(3)], at: 6 } }, capital: { v: { kind: "inv", amount: 9, at: 1 } } };
  for (const [c, T] of Object.entries(D)) for (const [id, data] of Object.entries(T)) { const x = await call(own, "/api/set", { c, id, data, bulk: true }); assert.equal(x.status, 200, c + " " + id + " " + x.body.error); }
});
after(() => s?.stop());

test("snapshot: chỉ có dữ liệu chi nhánh mình và tồn cửa hàng chính, không giá vốn", async () => {
  const x = await nghe(a.cookie), d = await x.snap(); x.dong();
  assert.deepEqual([Object.keys(d.bmoves).sort(), Object.keys(d.partners), Object.keys(d.branches), Object.keys(d.moves), Object.keys(d.capital), d.products.AO.stock, "cost" in d.products.AO, d.brcost], [["c1", "d1"], ["k1"], ["b1"], [], [], { Đen__S: 50 }, false, undefined]);
  assert.ok(!/Khách chính|Khách Q2|"NCC"|"cost"/.test(JSON.stringify(d)), "không lọt tên, giá vốn");
});
test("người xem được lãi: giá vốn từng dòng đúng FIFO tính trên dữ liệu cả shop", async () => {
  const x = await nghe(r.cookie), d = await x.snap(); x.dong();
  // Kho chính 10 cái giá 5, 10 cái giá 8, đã bán 8: 6 cái sang Q1 gồm 2 cái giá 5, 4 cái giá 8 → 7
  assert.deepEqual(d.brcost.b1.line, { "bc1#0": 7, "bd1#0": 7 });
  assert.deepEqual(d.brcost.b1.S.Bb1["AO|Đen"].map((z) => [Math.round(z.q), z.c]), [[2, 7]]);
  assert.deepEqual([Object.keys(d.brcost), Object.keys(d.brcost.b1.S), d.products.AO.cost], [["b1"], ["Bb1"], 5]);
});
test("ghi vào chi nhánh khác, cửa hàng chính bị từ chối; ghi chi nhánh mình được, server điền giá vốn", async () => {
  const ban = (br, p) => ({ br, type: "out", partner: p, lines: [l(1, { unit: 200, cost: 0 })], at: 9 });
  assert.deepEqual([await ghi(a.cookie, "bmoves", "z1", ban("b2", "k2")), await ghi(a.cookie, "moves", "z2", { type: "out", reason: "store", partner: "kc", lines: [l(1, { unit: 200 })], at: 9 }), await ghi(a.cookie, "partners", "kc", { kind: "customer", name: "Đổi" })], [403, 403, 403]);
  assert.equal((await call(a.cookie, "/api/update", { c: "bmoves", id: "c2", data: { note: "x" } })).status, 403);
  assert.equal(await ghi(a.cookie, "bmoves", "z3", ban("b1", "k1")), 200); assert.equal(rec("bmoves").z3.lines[0].cost, 5);
  assert.equal(await ghi(a.cookie, "partners", "k3", { kind: "customer", name: "Khách mới" }), 200); assert.equal(rec("partners").k3.branch, "b1");
});
test("thời gian thực: phiếu nơi khác không tới máy chi nhánh; giá vốn tính lại; đổi chi nhánh thì gửi lại dữ liệu", async () => {
  const x = await nghe(a.cookie), y = await nghe(r.cookie); await x.snap(); await y.snap();
  const ban = (br, id, p) => ghi(own, "bmoves", id, { br, type: "out", partner: p, lines: [l(1, { unit: 200 })], at: 20 });
  assert.deepEqual([await ban("b2", "q2", "k2"), await ban("b1", "q1", "k1")], [200, 200]);
  await x.doi((e) => e[0] === "op" && e[1].id === "q1"); assert.ok(!x.ev.some((e) => e[0] === "op" && e[1].id === "q2"), "phiếu Q2 không tới");
  const g = await y.doi((e) => e[0] === "op" && e[1].c === "brcost" && e[1].data.line["bq1#0"] != null); assert.equal(g.data.line["bq1#0"], 7);
  assert.ok(!x.ev.some((e) => e[1].c === "brcost"), "người không xem được lãi không nhận giá vốn");
  // bỏ dùng chung thì khách biến mất
  const chia = async (share) => (await call(own, "/api/update", { c: "partners", id: "kc", data: { share }, act: { tk: await ticket(s.base, own, PIN) } })).status;
  assert.equal(await chia(["b1"]), 200); await x.doi((e) => e[1].id === "kc" && e[1].type === "set");
  assert.equal(await chia([]), 200); await x.doi((e) => e[1].id === "kc" && e[1].type === "del");
  const n = x.ev.length;
  assert.equal((await call(own, "/api/update", { c: "branches", id: "b1", data: { staff: [r.uid] }, act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  assert.equal((await call(own, "/api/update", { c: "branches", id: "b2", data: { staff: [a.uid, b.uid] }, act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  const d = await x.doi((e) => x.ev.indexOf(e) >= n && e[0] === "snapshot" && e[1].branches.b2 && !e[1].branches.b1); assert.deepEqual([Object.keys(d.bmoves).sort(), Object.keys(d.moves)], [["c2", "q2"], []]);
  x.dong(); y.dong();
});

test("vai trò Cửa hàng chi nhánh: phải chọn chi nhánh, tạo xong thuộc đúng chi nhánh; bị gỡ tên thì không nhận dữ liệu cửa hàng chính", async () => {
  const pw = newPw(), tao = (o) => call(own, "/api/accounts/create", { user: "cnq1", name: "Q1", role: "branch", password: pw, ...o });
  assert.deepEqual([(await tao({})).status, (await tao({ br: "khong" })).status], [400, 400]);
  const c = await tao({ br: "b1" }); assert.equal(c.status, 200, c.body.error); const uid = c.body.uid;
  assert.ok(rec("branches").b1.staff.includes(uid));
  const q = rec("staff")[uid].rights; assert.deepEqual([q.s_out, q.k_pay, q.r_profit, q.s_in, q.p_cost, q.i_edit, q.t_ok], [true, true, true, false, false, false, false]);
  const ck = (await login(s.base, "cnq1", pw)).cookie, x = await nghe(ck), d = await x.snap(); x.dong(); assert.deepEqual([Object.keys(d.branches), Object.keys(d.moves)], [["b1"], []]);
  assert.equal(await ghi(ck, "picks", "pk1", { partner: "k1", lines: [l(1)], status: "open", at: 9 }), 200); assert.deepEqual([rec("picks").pk1.pbr, rec("picks").pk1.br], ["b1", undefined]);
  assert.equal(await ghi(ck, "picks", "pk2", { partner: "k2", pbr: "b1", lines: [l(1)], status: "open", at: 9 }), 409, "khách của Q2");
  const sua = (b) => call(own, "/api/accounts/update", { uid, ...b });
  assert.equal((await sua({ br: "" })).status, 400); assert.equal((await sua({ br: "b2" })).status, 200); assert.deepEqual([rec("branches").b1.staff.includes(uid), rec("branches").b2.staff.includes(uid)], [false, true]);
  // chi nhánh bị xóa
  assert.equal((await call(own, "/api/update", { c: "branches", id: "b2", data: { status: "deleted" }, act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  const y = await nghe(ck), e = await y.snap(); y.dong(); assert.deepEqual([Object.keys(e.branches), Object.keys(e.bmoves), Object.keys(e.partners), Object.keys(e.moves), Object.keys(e.capital)], [[], [], [], [], []]);
  assert.equal(await ghi(ck, "moves", "m9", { type: "out", reason: "store", partner: "kc", lines: [l(1, { unit: 200 })], at: 9 }), 403);
  // đổi vai trò sang Cửa hàng chi nhánh
  assert.equal((await call(own, "/api/accounts/update", { uid: b.uid, role: "branch" })).status, 400, "chi nhánh cũ đã xóa, chưa chọn chi nhánh mới");
  assert.equal((await call(own, "/api/accounts/update", { uid: b.uid, role: "branch", br: "b1" })).status, 200); assert.ok(rec("branches").b1.staff.includes(b.uid));
});
