// Tài khoản, vai trò và quyền ở server khi có đăng nhập thật (docs/spec/06 mục 6.1–6.2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { startServer, login, call as call0, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";

const ENV = { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@test.local,chu2@test.local" };
const PW = newPw(), PIN = "48213", dir = tmpDir();
let s, own, A = {};
const call = (ck, p, b) => call0(s.base, ck, p, b);
const set = (ck, c, id, data) => call(ck, "/api/set", { c, id, data }).then((r) => r.status);
const rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));

before(async () => {
  // Dữ liệu đời cũ: Admin, một nhân viên đã ghép, một người mới chỉ có lời mời, một người đã bị xóa.
  seedUsers(dir, [{ email: "chu@test.local", pw: PW }, { email: "chu2@test.local", pw: PW }, { email: "cu@test.local", pw: PW, uid: "uidcu" }, { email: "moi@test.local", pw: PW, uid: "uidmoi" }, { email: "xoa@test.local", pw: PW, uid: "uidxoa" }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  fs.writeFileSync(path.join(dir, "db", "staff.json"), JSON.stringify({ uidcu: { rights: { s_out: true, s_in: true } } }));
  fs.writeFileSync(path.join(dir, "db", "invites.json"), JSON.stringify({ "moi@test.local": { rights: { s_out: true } } }));
  s = await startServer({ dir, env: ENV });
  own = (await login(s.base, "chu", PW)).cookie;
  await setPin(s.base, own, PIN);
  A.shop = await mkAcc(s.base, own, { user: "chushop", role: "shop", email: "shop@test.local" });
  for (const role of ["sales", "stock", "cut", "ship"]) A[role] = await mkAcc(s.base, A.shop.cookie, { user: "nv_" + role, role });
});
after(() => s?.stop());

test("tài khoản cũ đăng nhập bằng phần trước @ với mật khẩu cũ, giữ uid; email không đăng nhập được", async () => {
  const l = await login(s.base, " CU ", PW);
  assert.equal(l.status, 200, "không phân biệt hoa thường, bỏ khoảng trắng");
  const me = (await call(l.cookie, "/api/me")).body;
  assert.deepEqual([me.uid, me.user, me.role, me.owner], ["uidcu", "cu", "stock", false]);
  assert.equal((await login(s.base, "moi", PW)).status, 200, "quyền từ lời mời cũ chuyển sang tài khoản");
  assert.deepEqual(rec("invites"), {});
  assert.equal((await login(s.base, "chu@test.local", PW)).status, 401);
  assert.equal((await login(s.base, "xoa", PW)).status, 403, "người đã bị xóa khỏi shop vẫn bị chặn");
});

test("sai tài khoản và sai mật khẩu trả lời y như nhau; tài khoản khóa chỉ báo khi đúng mật khẩu", async () => {
  const a = await login(s.base, "khong_co", "saisaisai"), b = await login(s.base, "chu2", "saisaisai"), c = await login(s.base, "xoa", "saisaisai");
  assert.deepEqual([a.status, b.status, c.status], [401, 401, 401]);
  assert.equal(a.body.error, "Tài khoản hoặc mật khẩu không đúng");
  assert.deepEqual([b.body, c.body], [a.body, a.body]);
  for (let i = 0; i < 4; i++) await login(s.base, "khong_co", "saisaisai");
  assert.equal((await login(s.base, "khong_co", "saisaisai")).status, 429, "tên không có cũng bị khóa như tên có thật");
  for (const u of ["__proto__", "constructor", "toString", "", null, {}]) assert.equal((await login(s.base, u, PW)).status, 401, String(u));
});

test("không còn tự đăng ký", async () => {
  assert.equal((await login(s.base, "nguoila", PW)).status, 401);
  assert.equal((await call("", "/api/login", { email: "chu@test.local", password: PW })).status, 401);
});

test("tạo tài khoản: kiểm tên, email, mật khẩu, trùng", async () => {
  const mk = (o) => call(own, "/api/accounts/create", { user: "thu_" + Math.random().toString(36).slice(2, 8), role: "sales", password: PW, ...o });
  for (const user of ["Có Dấu", "a", "a b", "a@b", "-x", "x".repeat(40)]) assert.equal((await mk({ user })).status, 400, user);
  for (const email of ["sai", "a@b", "a b@c.vn"]) assert.equal((await mk({ email })).status, 400, email);
  assert.equal((await mk({ role: "shop" })).status, 400, "Chủ shop phải có email");
  assert.equal((await mk({ email: "SHOP@test.local" })).status, 400, "trùng email");
  assert.equal((await mk({ email: "chu2@test.local" })).status, 400, "email Admin");
  assert.equal((await mk({ password: "123" })).status, 400);
  assert.equal((await mk({ user: "trungten", password: "trungten" })).status, 400);
  assert.equal((await mk({ role: "admin" })).status, 400, "không tạo được Admin qua web");
  assert.equal((await mk({ user: "NV_Sales" })).status, 409, "trùng tên");
  const two = await Promise.all([mk({ user: "cungluc" }), mk({ user: "cungluc" })]);
  assert.deepEqual(two.map((r) => r.status).sort(), [200, 409], "hai người tạo cùng lúc");
  assert.equal((await mk({ email: "" })).status, 200, "Member không bắt buộc email");
});

test("Chủ shop: tạo, sửa, khóa, đặt lại, xóa Member; không đụng được Admin, Chủ shop khác", async () => {
  const ck = A.shop.cookie, x2 = await mkAcc(s.base, own, { user: "chushop2", role: "shop", email: "shop2@test.local" });
  const adminUid = (await call(own, "/api/me")).body.uid;
  const L = (await call(ck, "/api/accounts")).body.items;
  assert.equal(L.find((x) => x.uid === adminUid).email, "", "không lộ email Admin");
  assert.deepEqual([L.find((x) => x.uid === adminUid).can, L.find((x) => x.uid === x2.uid).can, L.find((x) => x.uid === A.sales.uid).can], ["", "", "all"]);
  assert.equal((await call(ck, "/api/accounts/create", { user: "leo", role: "shop", email: "leo@t.vn", password: PW })).status, 403);
  for (const uid of [adminUid, x2.uid, A.shop.uid]) for (const [op, b] of [["update", { name: "x" }], ["update", { locked: true }], ["password", { password: PW }], ["delete", {}]])
    assert.equal((await call(ck, "/api/accounts/" + op, { uid, ...b })).status, 403, op);
  assert.equal((await call(ck, "/api/accounts/update", { uid: A.sales.uid, role: "shop", email: "l@t.vn" })).status, 403);
  assert.equal((await call(ck, "/api/accounts/update", { uid: A.sales.uid, rights: { s_out: true, a_staff: true } })).status, 200);
  assert.equal(rec("staff")[A.sales.uid].rights.a_staff, false, "không cấp được quyền quản lý tài khoản");
});

test("Chủ shop không đặt mật mã, không sao lưu, khôi phục, không ghi thẳng bảng tài khoản", async () => {
  const ck = A.shop.cookie;
  for (const c of ["pin", "secure", "backups", "staff", "invites", "meta", "accounts", "cutjobs", "shipjobs"]) assert.equal(await set(ck, c, "main", { x: 1 }), 403, c);
  for (const c of ["accounts", "cutjobs", "shipjobs"]) assert.equal(await set(own, c, "main", { x: 1 }), 403, "kể cả Admin: " + c);
  assert.equal((await call(ck, "/api/delete", { c: "pin", id: "main" })).status, 403);
  assert.equal(await set(ck, "settings", "main", { x: 1 }), 403);
  assert.equal(await set(ck, "products", "A1", { code: "A1" }), 200);
  assert.equal((await call(ck, "/api/audit")).status, 200);
});

test("Member gọi thẳng API quản lý tài khoản: 403", async () => {
  for (const r of ["sales", "stock", "cut", "ship"]) {
    const ck = A[r].cookie;
    assert.equal((await call(ck, "/api/accounts")).status, 403, r);
    for (const op of ["create", "update", "password", "delete"]) assert.equal((await call(ck, "/api/accounts/" + op, { uid: A[r].uid, user: "hack", role: "sales", password: PW, rights: { i_edit: true } })).status, 403, r + " " + op);
    assert.equal(await set(ck, "staff", A[r].uid, { rights: { a_staff: true } }), 403);
    assert.equal((await call(ck, "/api/audit")).status, 403);
  }
});

test("đặt lại mật khẩu: cũ hết dùng, mới dùng được, mọi máy bị đăng xuất, lịch sử không có mật khẩu", async () => {
  const m = await mkAcc(s.base, own, { user: "datlai", role: "sales" }), m2 = (await login(s.base, "datlai", m.pw)).cookie, moi = newPw();
  for (let i = 0; i < 5; i++) await login(s.base, "datlai", "saisaisai");
  assert.equal((await call(A.shop.cookie, "/api/accounts/password", { uid: m.uid, password: moi })).status, 200);
  for (const ck of [m.cookie, m2]) assert.equal((await call(ck, "/api/me")).status, 401);
  assert.equal((await login(s.base, "datlai", m.pw)).status, 401);
  assert.equal((await login(s.base, "datlai", moi)).status, 200, "đặt lại xóa luôn khóa do nhập sai");
  const raw = JSON.stringify((await call(own, "/api/audit?limit=500")).body) + JSON.stringify(rec("accounts"));
  assert.ok(raw.includes("pwAt") && !raw.includes(moi) && !raw.includes(m.pw) && !/"(hash|salt|password)"/.test(raw));
});

test("khóa, đổi vai trò, xóa: đăng xuất ngay; mở khóa thì vào lại được; đặt lại được tên vừa xóa", async () => {
  const m = await mkAcc(s.base, own, { user: "khoa", role: "sales" }), up = (b) => call(own, "/api/accounts/update", { uid: m.uid, ...b });
  assert.equal((await up({ locked: true })).status, 200);
  assert.equal((await call(m.cookie, "/api/me")).status, 401);
  const l = await login(s.base, "khoa", m.pw);
  assert.equal(l.status, 403);
  assert.match(l.body.error, /đang bị khóa/);
  await up({ locked: false });
  const c2 = (await login(s.base, "khoa", m.pw)).cookie;
  assert.equal((await call(c2, "/api/me")).status, 200);
  await up({ role: "cut" });
  assert.equal((await call(c2, "/api/me")).status, 401, "đổi vai trò");
  const c3 = (await login(s.base, "khoa", m.pw)).cookie;
  assert.equal((await call(c3, "/api/viec")).status, 200);
  assert.equal(rec("staff")[m.uid], undefined);
  assert.equal((await call(own, "/api/accounts/delete", { uid: m.uid, act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  assert.equal((await call(c3, "/api/viec")).status, 401);
  assert.equal((await login(s.base, "khoa", m.pw)).status, 401);
  assert.equal((await call(own, "/api/accounts/create", { user: "khoa", role: "ship", password: PW })).status, 200);
});

test("đổi tên tài khoản, tên hiển thị; Admin sửa được tên Admin nhưng không khóa, xóa, đổi vai trò", async () => {
  const uid = (await call((await login(s.base, "chu2", PW)).cookie, "/api/me")).body.uid;
  assert.equal((await call(own, "/api/accounts/update", { uid, user: "chuhai" })).status, 200);
  assert.equal((await login(s.base, "chu2", PW)).status, 401);
  assert.equal((await login(s.base, "chuhai", PW)).status, 200);
  for (const b of [{ locked: true }, { role: "sales" }, { email: "x@y.vn" }]) assert.equal((await call(own, "/api/accounts/update", { uid, ...b })).status, 403);
  assert.equal((await call(own, "/api/accounts/delete", { uid })).status, 403);
  assert.equal((await call(own, "/api/accounts/password", { uid, password: PW })).status, 403);
});

test("tồn đầu kỳ: Admin hoặc người có quyền Ghi vốn (i_edit); cài đặt khác chỉ Admin", async () => {
  const kt = await mkAcc(s.base, own, { user: "ketoan", role: "sales", rights: { i_edit: true } });
  assert.equal(await set(kt.cookie, "settings", "openstock", { rows: [] }), 200);
  assert.equal(await set(A.stock.cookie, "settings", "openstock", { rows: [] }), 403);
  assert.equal(await set(kt.cookie, "settings", "fundopen", { v: 1 }), 403);
});

test("lịch sử ghi đúng tên người sửa, không giả tên được", async () => {
  const uid = A.stock.uid;
  assert.equal(await set(A.stock.cookie, "members", uid, { name: "Chủ shop", email: "chu@test.local", seenAt: 1 }), 200);
  assert.equal(rec("members")[uid].name, "nv_stock");
  assert.equal(await set(A.stock.cookie, "members", A.sales.uid, { name: "giả" }), 403);
  assert.equal((await call(A.stock.cookie, "/api/delete", { c: "members", id: uid })).status, 403);
  await set(A.stock.cookie, "products", "Q1", { code: "Q1", price: 1 });
  const e = (await call(own, "/api/audit")).body.items.find((x) => x.id === "Q1");
  assert.deepEqual([e.name, e.owner], ["nv_stock", false]);
});

test("không tự cấp được quyền qua tên bảng __proto__", async () => {
  for (const c of ["__proto__", "constructor", "toString"]) assert.equal(await set(A.stock.cookie, c, "a_staff", { x: 1 }), 400, c);
  assert.equal(await set(A.stock.cookie, "partners", "__proto__", { x: 1 }), 400);
});

test("khởi động lại: tài khoản, khóa và phiên còn nguyên, không đặt tên lại", async () => {
  const before = rec("accounts");
  await s.stop();
  s = await startServer({ dir, env: ENV });
  assert.deepEqual(rec("accounts"), before);
  assert.equal((await call(A.shop.cookie, "/api/me")).body.role, "shop");
  assert.equal((await login(s.base, "nv_ship", A.ship.pw)).status, 200);
});

// Gửi nửa yêu cầu, chờ làm xong việc khác rồi gửi nốt.
function half(ck, p, body) {
  const u = new URL(s.base + p), t = JSON.stringify(body);
  const req = http.request({ host: u.hostname, port: u.port, path: u.pathname, method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(t), Cookie: ck } });
  const done = new Promise((ok, no) => { req.on("response", (r) => { r.resume(); ok(r.statusCode); }); req.on("error", no); });
  req.write(t.slice(0, 5));
  return { finish: () => { req.end(t.slice(5)); return done; } };
}
test("yêu cầu đang gửi dở lúc bị khóa, xóa thì không làm được gì nữa", async () => {
  const boss = await mkAcc(s.base, own, { user: "dang_do", role: "shop", email: "dangdo@test.local" });
  const kho = await mkAcc(s.base, own, { user: "kho_do", role: "stock" }), cat = await mkAcc(s.base, own, { user: "cat_do", role: "cut" });
  const L = [
    half(boss.cookie, "/api/accounts/create", { user: "cua_sau", role: "stock", password: newPw() }),
    half(boss.cookie, "/api/accounts/password", { uid: A.sales.uid, password: newPw() }),
    half(kho.cookie, "/api/set", { c: "products", id: "DO1", data: { code: "DO1" } }),
    half(kho.cookie, "/api/job/assign", { k: "cut", id: "x", uid: "" }),
    half(cat.cookie, "/api/viec/act", { id: "x", a: "start" }),
    half(kho.cookie, "/api/assets", { x: 1 }),
  ];
  await new Promise((r) => setTimeout(r, 300)); // server đã nhận phần đầu
  assert.equal((await call(own, "/api/accounts/delete", { uid: boss.uid, act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  for (const x of [kho, cat]) assert.equal((await call(own, "/api/accounts/update", { uid: x.uid, locked: true })).status, 200);
  assert.deepEqual(await Promise.all(L.map((x) => x.finish())), [401, 401, 401, 401, 401, 401]);
  assert.equal(Object.values(rec("accounts")).some((a) => a.user === "cua_sau"), false);
  assert.equal((await login(s.base, "nv_sales", A.sales.pw)).status, 200, "mật khẩu người khác không bị đổi");
});

test("khôi phục bản sao lưu cũ thiếu quyền của người mới: khởi động lại thì có quyền mẫu, vẫn đăng nhập được; người bị khóa thì không", async () => {
  const moi = await mkAcc(s.base, own, { user: "sau_luu", role: "stock" }), khoa = await mkAcc(s.base, own, { user: "khoa_luu", role: "sales" });
  await call(own, "/api/accounts/update", { uid: khoa.uid, locked: true });
  await s.stop();
  for (const c of ["staff", "members"]) { const f = path.join(dir, "db", c + ".json"), d = JSON.parse(fs.readFileSync(f, "utf8")); delete d[moi.uid]; delete d[khoa.uid]; fs.writeFileSync(f, JSON.stringify(d)); }
  s = await startServer({ dir, env: ENV });
  assert.equal((await login(s.base, "sau_luu", moi.pw)).status, 200);
  assert.equal(rec("staff")[moi.uid].rights.s_in, true);
  assert.equal(rec("members")[moi.uid].name, "sau_luu");
  assert.equal((await login(s.base, "khoa_luu", khoa.pw)).status, 403);
});

test("khôi phục bản sao lưu cũ: người đã thôi làm Chủ shop không lấy lại toàn quyền", async () => {
  const x = await mkAcc(s.base, own, { user: "thoi_chu", role: "shop", email: "thoichu@test.local" }), cu = rec("staff")[x.uid];
  assert.equal((await call(own, "/api/accounts/update", { uid: x.uid, role: "sales" })).status, 200);
  const mau = rec("staff")[x.uid].rights;
  await s.stop();
  const f = path.join(dir, "db", "staff.json"), d = JSON.parse(fs.readFileSync(f, "utf8"));
  fs.writeFileSync(f, JSON.stringify({ ...d, [x.uid]: cu }));
  s = await startServer({ dir, env: ENV });
  assert.deepEqual(rec("staff")[x.uid].rights, mau);
});

test("xóa tài khoản hỏng giữa chừng: tài khoản chỉ bị khóa, quyền còn nguyên; bấm xóa lại thì xong và dùng lại được tên", async () => {
  const m = await mkAcc(s.base, own, { user: "xoado", role: "sales" }), f = path.join(dir, "users.json"), giu = f + ".giu";
  const xoa = async () => call(own, "/api/accounts/delete", { uid: m.uid, act: { tk: await ticket(s.base, own, PIN) } });
  const st = rec("staff")[m.uid]; fs.renameSync(f, giu); fs.mkdirSync(f); // không ghi được bảng người dùng
  let r; try { r = await xoa(); } finally { fs.rmdirSync(f); fs.renameSync(giu, f); }
  assert.equal(r.status, 503); assert.match(r.body.error, /đã bị khóa/);
  assert.deepEqual([rec("accounts")[m.uid].locked, rec("staff")[m.uid]], [true, st], "bị khóa, quyền còn nguyên");
  assert.equal((await login(s.base, "xoado", m.pw)).status, 403);
  assert.equal((await xoa()).status, 200, "xóa lại");
  assert.deepEqual(["accounts", "staff", "members"].map((c) => rec(c)[m.uid]), [undefined, undefined, undefined]);
  assert.equal((await call(own, "/api/accounts/create", { user: "xoado", role: "sales", password: PW })).status, 200, "tên dùng lại được");
});
test("tài khoản còn sót từ lần xóa hỏng (không còn mật khẩu) không giữ tên, email", async () => {
  const d = tmpDir(); seedUsers(d, [{ email: "chu@test.local", pw: PW }]); fs.mkdirSync(path.join(d, "db"), { recursive: true });
  fs.writeFileSync(path.join(d, "db", "accounts.json"), JSON.stringify({ uidsot: { user: "sot", name: "Sót", email: "sot@test.local", role: "shop", locked: true, at: 1 } }));
  const t = await startServer({ dir: d, env: ENV });
  try {
    const o = (await login(t.base, "chu", PW)).cookie;
    assert.equal((await call0(t.base, o, "/api/accounts/create", { user: "sot", role: "shop", email: "sot@test.local", password: PW })).status, 200);
    assert.equal((await login(t.base, "sot", PW)).status, 200);
    assert.equal((await call0(t.base, o, "/api/accounts/create", { user: "sot", role: "sales", password: PW })).status, 409, "tên đang dùng thật vẫn bị chặn");
  } finally { await t.stop(); }
});
