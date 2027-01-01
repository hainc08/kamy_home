// CR-037: phần Bán vải ở /vai/ dùng chung tài khoản, tách dữ liệu, chặn ở server theo từng phần.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, login, call, mkAcc, tmpDir } from "./helpers.mjs";
import { vaiConfig } from "../local/vai.mjs";
import { VAI_ROLES } from "../local/accounts.mjs";

const OWN = "chu@x.vn", wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what, ms = 8000) { for (const t = Date.now(); ;) { const v = await fn(); if (v) return v; if (Date.now() - t > ms) throw new Error("đợi quá lâu: " + what); await wait(50); } }
async function shop(env = { VAI_DB: "file" }) {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: OWN, pw }]);
  const s = await startServer({ dir, env: { OWNER_EMAILS: OWN, ...env } }), own = (await login(s.base, "chu", pw)).cookie;
  if (env.VAI_DB) await until(async () => (await (await fetch(s.base + "/healthz")).json()).vai === "on", "Bán vải chạy");
  return { ...s, own, pw };
}
const page = async (s, cookie, p) => { const r = await fetch(s.base + p, { headers: cookie ? { Cookie: cookie } : {}, redirect: "manual" }); return { status: r.status, to: r.headers.get("location"), text: await r.text() }; };
const vdb = (s, c) => { try { return JSON.parse(fs.readFileSync(path.join(s.dir, "vai", "db", c + ".json"), "utf8")); } catch { return {}; } };
const hdb = (s) => Object.fromEntries(fs.readdirSync(path.join(s.dir, "db")).filter((f) => !/^(audit|accounts|staff|members)/.test(f)).map((f) => [f, fs.readFileSync(path.join(s.dir, "db", f), "utf8")]));

test("cấu hình: chưa khai thì tắt; trùng database, thiếu mật khẩu, production dùng file thì báo lỗi", () => {
  assert.equal(vaiConfig({}, "/d"), null);
  const my = { MYSQL_DATABASE: "kamy", VAI_MYSQL_DATABASE: "vai", VAI_MYSQL_USER: "u", VAI_MYSQL_PASSWORD: "x" };
  const { cfg } = vaiConfig(my, "/d");
  assert.deepEqual([cfg.db, cfg.mysql.MYSQL_DATABASE, cfg.mysql.MYSQL_USER, cfg.dataDir], ["mysql", "vai", "u", path.join("/d", "vai")]);
  assert.match(vaiConfig({ ...my, VAI_MYSQL_DATABASE: "KAMY" }, "/d").error, /phải khác/);
  assert.match(vaiConfig({ ...my, MYSQL_DATABASE: "", DB_NAME: "vai" }, "/d").error, /phải khác/);
  assert.match(vaiConfig({ ...my, VAI_MYSQL_PASSWORD: "" }, "/d").error, /Thiếu/);
  assert.match(vaiConfig({ VAI_DB: "file", KAMY_ENV: "production" }, "/d").error, /Production/);
});

test("chưa bật: Kamyhome như cũ, /vai/ báo chưa bật; khai sai cũng không làm Kamyhome dừng", async () => {
  for (const env of [{}, { VAI_MYSQL_DATABASE: "x" }]) {
    const s = await shop(env);
    try {
      assert.equal((await call(s.base, s.own, "/api/me")).body.vai, 0);
      const r = await page(s, s.own, "/vai/"); assert.equal(r.status, 503); assert.match(r.text, /chưa được bật/);
      assert.equal((await page(s, s.own + "; kp_gd=vai", "/")).status, 200, "cookie giao diện không nhốt người dùng ngoài Kamyhome");
    } finally { await s.stop(); }
  }
});

test("database Bán vải không kết nối được: Kamyhome vẫn ghi, đọc bình thường, tắt được", async () => {
  const s = await shop({ VAI_MYSQL_DATABASE: "x", VAI_MYSQL_USER: "u", VAI_MYSQL_PASSWORD: "p", VAI_MYSQL_HOST: "127.0.0.1", VAI_MYSQL_PORT: "1" });
  try {
    assert.equal((await call(s.base, s.own, "/api/set", { c: "partners", id: "k1", data: { kind: "customer", name: "Lan" } })).status, 200);
    assert.equal((await call(s.base, s.own, "/vai/api/me")).status, 503);
    assert.equal((await page(s, s.own + "; kp_gd=vai", "/")).status, 200);
  } finally { await s.stop(); }
});

test("Admin đăng nhập một lần vào được cả hai; trang, mã, ảnh ở dưới /vai; dữ liệu không lẫn nhau", async () => {
  const s = await shop();
  try {
    assert.equal((await call(s.base, s.own, "/api/me")).body.vai, 1);
    const me = (await call(s.base, s.own, "/vai/api/me")).body;
    assert.deepEqual([me.role, me.admin, me.home, me.username], ["admin", true, 1, "chu"]);
    assert.deepEqual([(await page(s, s.own, "/vai")).to, (await page(s, null, "/vai/")).to, (await page(s, s.own + "; kp_gd=vai", "/")).to], ["/vai/", "/", "/vai/"]);
    const h = (await page(s, s.own, "/vai/")).text;
    for (const f of ["/vai/app.css", "/vai/kamy-shim.js", "/vai/app.js", "/vai/kamy-cau.js"]) { assert.ok(h.includes(`"${f}"`), f); assert.equal((await page(s, s.own, f)).status, 200, f); }
    assert.ok(!/(src|href)="\/(?!vai\/)/.test(h), "không còn đường dẫn gốc");
    const before = hdb(s);
    assert.equal((await call(s.base, s.own, "/vai/api/set", { c: "partners", id: "v1", data: { kind: "customer", name: "Khách vải", phone: "09", at: 1 } })).status, 200);
    assert.deepEqual(hdb(s), before, "Kamyhome không đổi");
    assert.equal((await call(s.base, s.own, "/api/set", { c: "partners", id: "h1", data: { kind: "customer", name: "Khách quần áo" } })).status, 200);
    assert.deepEqual(Object.keys(vdb(s, "partners")), ["v1"]);
    for (const p of ["/vai/api/accounts", "/vai/api/accounts/x/password", "/vai/api/accounts/x/delete"]) assert.equal((await call(s.base, s.own, p, { username: "abc", role: "sales", name: "a", password: "123456" })).status, 403, p);
    const evil = await fetch(s.base + "/vai/api/set", { method: "POST", headers: { Cookie: s.own, Origin: "https://xau.vn", "Content-Type": "application/json" }, body: "{}" });
    assert.equal(evil.status, 403);
  } finally { await s.stop(); }
});

test("quyền vào từng phần: chỉ Admin bật; người chỉ có một phần gọi thẳng phần kia bị từ chối", async () => {
  const s = await shop();
  try {
    const boss = await mkAcc(s.base, s.own, { user: "chushop", role: "shop", email: "s@x.vn" }), ban = await mkAcc(s.base, s.own, { user: "banhang", role: "sales" });
    for (const c of [boss.cookie, ban.cookie]) { assert.equal((await call(s.base, c, "/vai/api/me")).status, 403); assert.equal((await page(s, c, "/vai/")).to, "/"); assert.equal((await call(s.base, c, "/api/me")).body.vai, 0); }
    // Chủ shop không tự bật được cho mình hay cho nhân viên
    for (const b of [{ uid: ban.uid, vai: "owner" }, { uid: ban.uid, role: "fab" }]) assert.equal((await call(s.base, boss.cookie, "/api/accounts/update", b)).status, 403, JSON.stringify(b));
    assert.equal((await call(s.base, boss.cookie, "/api/accounts/create", { user: "lau", password: newPw(), role: "fab", vai: "owner" })).status, 403);
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: ban.uid, vai: "admin" })).status, 400);
    // Chỉ Bán vải
    const vai = await mkAcc(s.base, s.own, { user: "banvai", role: "fab", vai: "sales" });
    assert.equal((await page(s, vai.cookie, "/")).to, "/vai/");
    for (const p of ["/api/me", "/api/events", "/api/accounts", "/api/slips", "/_blob/x"]) assert.equal((await call(s.base, vai.cookie, p)).status, 403, p);
    assert.equal((await call(s.base, vai.cookie, "/api/set", { c: "partners", id: "x", data: { name: "a" } })).status, 403);
    const me = (await call(s.base, vai.cookie, "/vai/api/me")).body; assert.deepEqual([me.role, me.home, me.member], ["sales", undefined, true]);
    await until(() => vdb(s, "staff")[vai.uid]?.rights.b_out, "quyền mẫu Bán hàng");
    assert.equal((await call(s.base, boss.cookie, "/api/accounts/update", { uid: vai.uid, locked: true })).status, 403, "Chủ shop không đụng được người chỉ có Bán vải");
    // Cho người bán hàng vào cả hai; đặt lại mật khẩu của họ thì chỉ Admin
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: ban.uid, vai: "stock" })).status, 200);
    assert.equal((await call(s.base, ban.cookie, "/vai/api/me")).body.role, "stock");
    assert.equal((await call(s.base, boss.cookie, "/api/accounts/password", { uid: ban.uid, password: newPw() })).status, 403);
    // Không cho người cắt, người giao; đổi sang người cắt thì mất phần Bán vải
    const cat = await mkAcc(s.base, s.own, { user: "nvcat", role: "cut" });
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: cat.uid, vai: "sales" })).status, 400);
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: ban.uid, role: "cut" })).status, 200);
    assert.equal((await call(s.base, s.own, "/api/accounts")).body.items.find((x) => x.uid === ban.uid).vai, "");
  } finally { await s.stop(); }
});

test("quyền chi tiết sửa ở bên Bán vải; đổi vai về quyền mẫu; khóa, thôi cho vào thì mất ngay cả luồng trực tiếp", async () => {
  const s = await shop();
  try {
    const chu = await mkAcc(s.base, s.own, { user: "chuvai", role: "fab", vai: "owner" }), nv = await mkAcc(s.base, s.own, { user: "nvvai", role: "sales", vai: "sales" });
    await call(s.base, s.own, "/api/accounts/update", { uid: nv.uid, vai: "sales" });
    await until(() => vdb(s, "staff")[nv.uid], "dòng quyền");
    const L = (await call(s.base, chu.cookie, "/vai/api/accounts")).body.list; assert.ok(L.some((x) => x.uid === nv.uid && x.rights.b_out));
    assert.equal((await call(s.base, chu.cookie, "/vai/api/accounts/" + nv.uid, { rights: { p_view: true } })).status, 200);
    assert.deepEqual([vdb(s, "staff")[nv.uid].rights.b_out, vdb(s, "staff")[nv.uid].rights.p_view], [false, true]);
    assert.equal((await call(s.base, nv.cookie, "/vai/api/accounts/" + nv.uid, { rights: { b_out: true } })).status, 403);
    const es = await fetch(s.base + "/vai/api/events", { headers: { Cookie: nv.cookie } }), rd = es.body.getReader(); await rd.read();
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: nv.uid, vai: "stock" })).status, 200);
    await until(() => vdb(s, "staff")[nv.uid]?.role === "stock", "đổi vai"); assert.equal(vdb(s, "staff")[nv.uid].rights.n_in, true);
    await Promise.race([(async () => { while (!(await rd.read()).done); })(), wait(5000).then(() => { throw new Error("luồng trực tiếp chưa ngắt"); })]);
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: nv.uid, vai: "" })).status, 200);
    assert.equal((await call(s.base, nv.cookie, "/vai/api/me")).status, 403); assert.equal((await call(s.base, nv.cookie, "/api/me")).status, 200, "Kamyhome vẫn vào được");
    await until(() => !vdb(s, "staff")[nv.uid], "bỏ dòng quyền");
    assert.equal((await call(s.base, s.own, "/api/accounts/update", { uid: chu.uid, locked: true })).status, 200);
    assert.equal((await call(s.base, chu.cookie, "/vai/api/me")).status, 401, "khóa thì đăng xuất cả hai phần");
    assert.equal((await login(s.base, "chuvai", chu.pw)).status, 403);
  } finally { await s.stop(); }
});

test("vai trò bên Bán vải khớp với danh sách của app Kamy vải", async () => {
  const { isMemberRole } = await import("../vai/server/tai-khoan.mjs");
  assert.ok(VAI_ROLES.every((r) => r === "owner" || isMemberRole(r)));
});
