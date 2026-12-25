// Admin bật, tắt quyền của Chủ shop, mất thật ở server (CR-023)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call as call0, mkAcc, setPin, ticket } from "./helpers.mjs";
import { RIGHT_KEYS } from "../local/accounts.mjs";

const ENV = { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@t.vn,chu2@t.vn" }, PW = newPw(), PIN = "2468", dir = tmpDir();
let s, own, own2, cs, cs2, nv, adminUid;
const call = (ck, p, b) => call0(s.base, ck, p, b);
const rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
const all = (off = []) => Object.fromEntries(RIGHT_KEYS.map((k) => [k, !off.includes(k)]));
const tat = async (...off) => { const r = await call(own, "/api/accounts/update", { uid: cs.uid, rights: all(off) }); assert.equal(r.status, 200, r.body.error); };
const ghi = async (ck, c, id, data) => (await call(ck, "/api/set", { c, id, data })).status;
const L = [{ code: "AO", color: "Đen", size: "S", qty: 1, unit: 10, cost: 5 }];

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }, { email: "chu2@t.vn", pw: PW }]);
  s = await startServer({ dir, env: ENV });
  own = (await login(s.base, "chu", PW)).cookie; own2 = (await login(s.base, "chu2", PW)).cookie; await setPin(s.base, own, PIN);
  adminUid = (await call(own2, "/api/me")).body.uid;
  cs = await mkAcc(s.base, own, { user: "cs", role: "shop", email: "cs@t.vn" }); cs2 = await mkAcc(s.base, own, { user: "cs2", role: "shop", email: "cs2@t.vn" });
  nv = await mkAcc(s.base, own, { user: "nv", role: "sales" });
  for (const [c, id, d] of [["products", "AO", { code: "AO", name: "Áo", price: 10, cost: 5, colors: ["Đen"], sizes: ["S"], stock: { Đen__S: 50 } }], ["branches", "b1", { name: "Q1", staff: [] }], ["partners", "k1", { kind: "customer", name: "Lan" }]]) assert.equal(await ghi(own, c, id, d), 200);
});
after(() => s?.stop());

test("Chủ shop mới có đủ quyền; Admin tắt quyền nào thì server chặn quyền đó, bật lại thì ghi được", async () => {
  assert.deepEqual(rec("staff")[cs.uid].rights, all());
  await tat("i_edit", "s_in", "f_edit");
  assert.equal(await ghi(cs.cookie, "capital", "c1", { kind: "exp", amount: 1 }), 403);
  assert.equal(await ghi(cs.cookie, "moves", "n1", { type: "in", partner: "", lines: L, at: 1 }), 403);
  assert.equal(await ghi(cs.cookie, "settings", "openstock", { rows: [] }), 403);
  assert.equal(fs.existsSync(path.join(dir, "db", "capital.json")) && !!rec("capital").c1, false);
  assert.equal(await ghi(cs.cookie, "moves", "b1", { type: "out", reason: "store", partner: "k1", lines: L, at: 1 }), 200, "quyền còn bật vẫn làm được");
  assert.equal(await ghi(cs2.cookie, "capital", "c2", { kind: "exp", amount: 1 }), 200, "Chủ shop khác không bị ảnh hưởng");
  await tat();
  assert.equal(await ghi(cs.cookie, "capital", "c1", { kind: "exp", amount: 1 }), 200);
});
test("phiên của Chủ shop không bị đăng xuất khi đổi quyền; quản lý tài khoản vẫn theo vai trò", async () => {
  await tat(...RIGHT_KEYS);
  assert.equal((await call(cs.cookie, "/api/me")).status, 200);
  assert.equal((await call(cs.cookie, "/api/accounts")).status, 200);
  assert.deepEqual([rec("staff")[cs.uid].rights.a_staff, rec("staff")[cs.uid].rights.p_view], [true, true]);
  await tat();
});
test("Chủ shop không đổi được quyền của Admin, Chủ shop khác, chính mình; đổi được của nhân viên", async () => {
  await tat("r_profit");
  const cu = rec("staff");
  for (const uid of [cs.uid, cs2.uid, adminUid]) assert.equal((await call(cs.cookie, "/api/accounts/update", { uid, rights: all() })).status, 403);
  assert.equal(await ghi(cs.cookie, "staff", cs.uid, { rights: all() }), 403);
  assert.deepEqual(rec("staff"), cu);
  assert.equal((await call(cs.cookie, "/api/accounts/update", { uid: nv.uid, rights: { s_out: true, k_view: true } })).status, 200);
  await tat();
});
test("Admin giữ nguyên đủ quyền: không ai đổi được", async () => {
  assert.equal((await call(own, "/api/accounts/update", { uid: adminUid, rights: {} })).status, 403);
  assert.equal(await ghi(own2, "capital", "ad", { kind: "exp", amount: 1 }), 200);
});
test("Chủ shop không cấp được cho nhân viên quyền mà mình đang bị tắt", async () => {
  await tat("k_view", "r_profit");
  const up = (rights) => call(cs.cookie, "/api/accounts/update", { uid: nv.uid, rights });
  assert.equal((await up({ s_out: true, k_view: true })).status, 200, "nhân viên có sẵn thì giữ được");
  assert.equal((await up({ s_out: true, r_profit: true })).status, 403);
  assert.equal(!!rec("staff")[nv.uid].rights.r_profit, false);
  const x = await mkAcc(s.base, cs.cookie, { user: "moi", role: "sales" }), r = rec("staff")[x.uid].rights;
  assert.deepEqual([r.s_out, r.k_view], [true, false], "tạo mới: quyền mẫu trừ phần đang bị tắt");
  await tat();
});
test("lịch sử, chuyển hàng, dừng kinh doanh theo quyền", async () => {
  await tat("h_view", "p_del", "t_ok");
  assert.equal((await call(cs.cookie, "/api/audit")).status, 403);
  assert.equal((await call(cs.cookie, "/api/slips?tab=huy")).status, 403);
  const t1 = await ticket(s.base, cs.cookie, PIN);
  assert.equal((await call(cs.cookie, "/api/update", { c: "products", id: "AO", data: { stop: 1 }, act: { tk: t1 } })).status, 403);
  const xf = (b) => call(cs.cookie, "/api/transfer", { origin: "t", ...b });
  assert.equal((await xf({ a: "create", id: "x1", type: "in", br: "b1", lines: L })).status, 200, "còn quyền bán, nhập nên lập được phiếu");
  assert.equal((await xf({ a: "accept", id: "x1", st: "wait_br", lines: L })).status, 403, "không xác nhận được");
  await tat("s_in", "s_out");
  assert.equal((await xf({ a: "create", id: "x2", type: "in", br: "b1", lines: L })).status, 403);
  assert.equal((await call(cs.cookie, "/api/audit")).status, 200);
  await tat();
});
test("tắt xem giá vốn: lịch sử không kèm giá vốn, vẫn thấy dòng tài khoản", async () => {
  const tk = await ticket(s.base, own, PIN);
  assert.equal((await call(own, "/api/set", { c: "products", id: "AO", data: { ...rec("products").AO, cost: 777, name: "Áo mới" }, act: { tk } })).status, 200);
  await tat("p_cost");
  const it = JSON.stringify((await call(cs.cookie, "/api/audit")).body);
  assert.equal(/[^0-9a-z]777[^0-9a-z]/i.test(it), false); assert.equal(it.includes("Áo mới"), true); // số 777 đứng riêng, không khớp nhầm mốc giờ, mã ngẫu nhiên
 assert.equal(it.includes('"c":"accounts"'), true);
  await tat();
  assert.equal(/[^0-9a-z]777[^0-9a-z]/i.test(JSON.stringify((await call(cs.cookie, "/api/audit")).body)), true);
});
test("Chủ shop có từ trước (bản ghi quyền cũ thiếu khóa): khởi động lại nhận đủ quyền; đã đặt quyền thì giữ nguyên", async () => {
  await call(own, "/api/accounts/update", { uid: cs2.uid, rights: all(["r_profit"]) });
  await s.stop();
  const f = path.join(dir, "db", "staff.json"), d = JSON.parse(fs.readFileSync(f, "utf8"));
  d[cs.uid] = { rights: { p_view: true, a_staff: true, s_out: true } };
  fs.writeFileSync(f, JSON.stringify(d));
  s = await startServer({ dir, env: ENV });
  assert.deepEqual(rec("staff")[cs.uid].rights, all());
  assert.equal(rec("staff")[cs2.uid].rights.r_profit, false);
});

test("CR-024 mục 7: nhân viên chỉ xem không nhận thu chi, vốn, giá vốn khi không có quyền xem; người lập phiếu vẫn nhận giá vốn", async () => {
  const snap = async (ck) => {
    const ac = new AbortController(), r = await fetch(s.base + "/api/events", { signal: ac.signal, headers: { cookie: ck } }), rd = r.body.getReader();
    for (let buf = ""; ;) { buf += new TextDecoder().decode((await rd.read()).value); const m = buf.match(/event: snapshot\ndata: (.*)\n\n/); if (m) { ac.abort(); return JSON.parse(m[1]); } }
  };
  assert.equal(await ghi(own, "payments", "tt1", { partner: "k1", amount: 7, method: "cash", at: 1 }), 200);
  assert.equal(await ghi(own, "capital", "v1", { kind: "inv", amount: 9, at: 1 }), 200);
  assert.equal(await ghi(own, "ksclose", "2026-12-22", { day: "2026-12-22", book: 5, counted: 4, diff: -1, at: 1 }), 200);
  const xem = await mkAcc(s.base, own, { user: "chixem", role: "sales", rights: {} });
  const du = await mkAcc(s.base, own, { user: "xemdu", role: "sales", rights: { k_view: true, i_view: true, p_cost: true } });
  const ban = await mkAcc(s.base, own, { user: "banhang", role: "sales", rights: { s_out: true } });
  const a = await snap(xem.cookie), b = await snap(du.cookie), c = await snap(ban.cookie);
  assert.deepEqual([Object.keys(a.payments || {}), Object.keys(a.capital || {}), Object.keys(a.ksclose || {}), a.products.AO.cost, typeof a.products.AO.stock?.Đen__S], [[], [], [], undefined, "number"]);
  assert.deepEqual([!!b.payments.tt1, !!b.capital.v1, !!b.ksclose?.["2026-12-22"], b.products.AO.cost], [true, true, true, rec("products").AO.cost]);
  assert.equal(c.products.AO.cost, rec("products").AO.cost, "bán hàng cần giá vốn để tính giá vốn dòng phiếu");
});

test("CR-025: chỉ Admin, Chủ shop ghi được khoản rút tiền; nhân viên có quyền ghi vốn vẫn ghi được chi phí thường", async () => {
  const ke = await mkAcc(s.base, own, { user: "ketoan", role: "sales", rights: { i_view: true, i_edit: true } });
  const k = (kind) => ({ kind, cat: "Khác", amount: 1000, method: "cash", paid: true, at: 1 });
  assert.deepEqual([await ghi(ke.cookie, "capital", "r1", k("draw")), await ghi(ke.cookie, "capital", "r2", k("exp"))], [403, 200]);
  await tat(); assert.equal(await ghi(cs.cookie, "capital", "r3", k("draw")), 200, "Chủ shop");
  assert.equal(await ghi(own, "capital", "r4", k("draw")), 200, "Admin");
});

test("CR-024 mục 7 (soát): bản ghi quyền đời cũ thiếu khóa thì bù như app (s_pick theo s_out, m_* theo s_in, m_pay theo k_pay)", async () => {
  const cu = await mkAcc(s.base, own, { user: "doicu", role: "stock", rights: {} });
  assert.equal(await ghi(own, "staff", cu.uid, { ...rec("staff")[cu.uid], rights: { p_view: true, s_in: true, s_out: true } }), 200);
  assert.deepEqual([await ghi(cu.cookie, "munits", "xcu", { stage: "may", name: "Xưởng đời cũ" }), await ghi(cu.cookie, "picks", "kcu", { status: "open", lines: [], at: 1 }), await ghi(cu.cookie, "mpay", "pcu", { unit: "xcu", amount: 1, method: "cash", at: 1 })], [200, 200, 403]);
});
test("CR-003: Chủ shop lưu được Cài đặt chung, danh mục chi phí, công đoạn; nhân viên thường thì không", async () => {
  await tat();
  const luu = (ck) => Promise.all(["app", "expmulti", "stages", "fundopen", "la"].map((id) => ghi(ck, "settings", id, { at: 1 })));
  assert.deepEqual(await luu(cs.cookie), [200, 200, 200, 200, 403]); // tồn quỹ đầu kỳ: Admin, Chủ shop
  assert.deepEqual(await luu(nv.cookie), [403, 403, 403, 403, 403]);
  await tat("r_profit"); assert.equal(await ghi(cs.cookie, "settings", "fundopen", { rows: [], at: 2 }), 403, "tắt quyền xem lợi nhuận thì không ghi tồn quỹ đầu kỳ");
  await tat("i_edit", "m_edit");
  assert.deepEqual((await luu(cs.cookie)).slice(0, 3), [200, 403, 403], "tắt quyền chi phí, sản xuất thì chỉ còn Cài đặt chung");
  await tat();
  const kt = await mkAcc(s.base, own, { user: "ktcaidat", role: "acct" });
  assert.deepEqual((await luu(kt.cookie)).slice(0, 2), [403, 200], "Kế toán lưu danh mục chi phí, không sửa Cài đặt chung");
});

test("bảng lương: chỉ người xem hoặc ghi chi phí nhận được; người khác vẫn nhận đủ số tiền khoản chi", async () => {
  const EM = { cats: ["Điện"], emps: [{ name: "Lan Kín", base: 7654321 }], wd: 26 }, LG = { kind: "exp", cat: "Lương nhân viên", amount: 7000000, emp: "Lan Kín", salBase: 7654321, offDays: 2, workDays: 26, note: "Lương Lan Kín (lương tháng 7.654.321 đ)", paid: true, method: "cash", at: 1 };
  const mo = async (ck) => { const ac = new AbortController(), r = await fetch(s.base + "/api/events", { signal: ac.signal, headers: { cookie: ck } }), rd = r.body.getReader(), o = { t: "" };
    (async () => { try { for (;;) { const x = await rd.read(); if (x.done) return; o.t += new TextDecoder().decode(x.value, { stream: true }); } } catch { /* đã đóng */ } })();
    o.dong = () => ac.abort(); for (let i = 0; i < 100 && !/event: snapshot\ndata: .*\n\n/.test(o.t); i++) await new Promise((k) => setTimeout(k, 20)); return o; };
  assert.equal(await ghi(own, "settings", "expmulti", EM), 200); assert.equal(await ghi(own, "capital", "lg1", LG), 200);
  const T = {}; for (const [n, role] of [["lgban", "sales"], ["lgkho", "stock"], ["lgketoan", "acct"]]) T[n] = await mo((await mkAcc(s.base, own, { user: n, role })).cookie);
  // Ghi tiếp trong lúc các máy đang mở app
  assert.equal(await ghi(own, "settings", "expmulti", { ...EM, wd: 27 }), 200); assert.equal(await ghi(own, "capital", "lg2", { ...LG, amount: 7000001 }), 200); assert.equal(await ghi(own, "capital", "dien", { kind: "exp", cat: "Điện", note: "Tiền điện tháng", amount: 5, at: 1 }), 200);
  for (let i = 0; i < 100 && !Object.values(T).every((o) => /Tiền điện tháng/.test(o.t)); i++) await new Promise((k) => setTimeout(k, 20));
  for (const o of Object.values(T)) o.dong();
  for (const n of ["lgban", "lgkho"]) { assert.doesNotMatch(T[n].t, /Lan Kín|7654321|7\.654\.321|"emps"/, n); assert.match(T[n].t, /"amount":7000000\b/, n); assert.match(T[n].t, /"amount":7000001\b/, n); }
  for (const x of [/"base":7654321/, /"wd":27/, /"salBase":7654321/]) assert.match(T.lgketoan.t, x, "kế toán vẫn đủ");
});
