// CR-037 đợt 4: chuyển dữ liệu Kamy vải vào phần Bán vải; xem trước, trùng tên, gộp người, đối chiếu số liệu.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { ROOT, startServer, seedUsers, newPw, login, call, mkAcc, tmpDir } from "./helpers.mjs";
import { hashPw } from "../local/auth.mjs";
import { writeBackup, readBackup } from "../vai/server/sao-luu.mjs";
import { FIXTURE_DIR } from "../vai/test/fixtures/shop-basic/index.mjs";

const OWN = "chu@x.vn", id = () => crypto.randomBytes(14).toString("hex");
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } };
const acc = (o) => { const pw = newPw(), salt = id(); return { pw, uid: id(), name: o.username, email: "", role: "sales", locked: false, at: 1, by: "", salt, hash: hashPw(pw, salt), ...o }; };

/** Kamyhome có Admin "chu" và một Bán hàng "lan"; file sao lưu Kamy vải là bộ mẫu shop-basic kèm các tài khoản đưa vào. */
async function dung(list, sua = () => {}) {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: OWN, pw }]);
  const s = await startServer({ dir, env: { OWNER_EMAILS: OWN } }), own = (await login(s.base, "chu", pw)).cookie, lan = await mkAcc(s.base, own, { user: "lan", role: "sales", email: "lan@x.vn" });
  await s.stop();
  const docs = Object.fromEntries(fs.readdirSync(FIXTURE_DIR).map((f) => [f.slice(0, -5), read(path.join(FIXTURE_DIR, f))]));
  docs.staff = Object.fromEntries(list.filter((a) => a.role !== "admin").map((a) => [a.uid, { name: a.name, role: a.role, locked: a.locked, rights: { b_out: true, r_view: true } }]));
  sua(docs, list);
  const src = tmpDir(), file = writeBackup(src, { docs, accounts: Object.fromEntries(list.map(({ pw: _, ...a }) => [a.uid, a])) }, Date.now());
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(KAMY_|MYSQL_|VAI_|DB_|OWNER_EMAILS)/.test(k)));
  const run = (...a) => { const r = spawnSync(process.execPath, [path.join(ROOT, "local", "import-vai.mjs"), file, ...a], { env: { ...env, KAMY_DB: "file", KAMY_DATA_DIR: dir, VAI_DB: "file" }, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
  return { dir, src, docs, lan, pw, run, accs: () => read(path.join(dir, "db", "accounts.json")), vai: (c) => read(path.join(dir, "vai", "db", c + ".json")), mo: () => startServer({ dir, env: { OWNER_EMAILS: OWN, VAI_DB: "file" } }) };
}
const mo = async (d) => { const s = await d.mo(); for (let i = 0; i < 100 && (await (await fetch(s.base + "/healthz")).json()).vai !== "on"; i++) await new Promise((r) => setTimeout(r, 100)); return s; };

test("xem trước không ghi gì; --ghi chuyển đủ, số liệu khớp; đăng nhập bằng mật khẩu cũ; quyền chi tiết giữ nguyên", async () => {
  const chu = acc({ username: "chuvai", role: "owner", email: "v@x.vn" }), ad = acc({ username: "quantri", role: "admin" }), nv = acc({ username: "nvvai" }), khoa = acc({ username: "nghiviec", locked: true });
  const d = await dung([chu, ad, nv, khoa]), truoc = d.accs();
  const xem = d.run(); assert.equal(xem.code, 0, xem.out); assert.match(xem.out, /Mới xem trước/); assert.deepEqual([d.accs(), d.vai("moves")], [truoc, {}]);
  const r = d.run("--ghi"); assert.equal(r.code, 0, r.out); assert.match(r.out, /khớp file nguồn/);
  for (const c of ["moves", "rolls", "partners", "payments", "settings"]) assert.deepEqual(d.vai(c), d.docs[c], c);
  const A = d.accs(); assert.deepEqual([chu, ad, nv, khoa].map((x) => [A[x.uid].role, A[x.uid].vai, A[x.uid].locked]), [["fab", "owner", false], ["fab", "owner", false], ["fab", "sales", false], ["fab", "sales", true]]);
  assert.ok(!JSON.stringify(A).includes(nv.hash), "mật khẩu không nằm trong bản ghi tài khoản");
  for (const [k, v] of Object.entries(truoc)) assert.deepEqual(A[k], v, "tài khoản Kamyhome giữ nguyên");
  const s = await mo(d);
  try {
    const l = await login(s.base, "nvvai", nv.pw); assert.equal(l.status, 200);
    assert.equal((await call(s.base, l.cookie, "/vai/api/me")).body.role, "sales"); assert.equal((await call(s.base, l.cookie, "/api/me")).status, 403);
    assert.equal(d.vai("staff")[nv.uid].rights.r_view, true, "quyền riêng đã đặt bên vải còn nguyên");
    assert.equal((await login(s.base, "nghiviec", khoa.pw)).status, 403);
  } finally { await s.stop(); }
  // chạy lại: đã có dữ liệu thì phải nói rõ --ghi-de, và cất bản cũ
  const lai = d.run("--ghi"); assert.equal(lai.code, 1); assert.match(lai.out, /--ghi-de/);
  const de = d.run("--ghi", "--ghi-de"); assert.equal(de.code, 0, de.out); assert.match(de.out, /đã chuyển lần trước/);
  const cat = fs.readdirSync(path.join(d.dir, "vai", "backup")).find((f) => f.startsWith("truoc-khi-chuyen")); assert.deepEqual(readBackup(path.join(d.dir, "vai", "backup", cat)).docs.moves, d.docs.moves);
});

test("trùng tên, trùng email: liệt kê và không ghi; --gop đổi người trong mọi phiếu; --ten tách hai người", async () => {
  const lan = acc({ username: "lan" }), mail = acc({ username: "lan2", email: "LAN@x.vn" }), gach = acc({ username: "nv-moi" });
  const d = await dung([lan, mail, gach], (docs) => { const m = Object.values(docs.moves)[0]; m.by = lan.uid; docs.logs = { l1: { at: 1, by: lan.uid, act: "x" } }; }), truoc = d.accs();
  const r = d.run("--ghi"); assert.equal(r.code, 1);
  for (const t of [/lan: trùng tên/, /lan2: trùng email với tài khoản lan/, /nv-moi: Tài khoản gồm/]) assert.match(r.out, t);
  assert.deepEqual([d.accs(), d.vai("moves")], [truoc, {}], "vướng thì không ghi gì");
  const ok = d.run("--ghi", "--gop=lan", "--ten=lan2:lan3,nv-moi:nvmoi"); assert.equal(ok.code, 0, ok.out);
  const A = d.accs(); assert.deepEqual([A[d.lan.uid].role, A[d.lan.uid].vai, A[lan.uid], A[mail.uid].user, A[gach.uid].user], ["sales", "sales", undefined, "lan3", "nvmoi"]);
  assert.equal(d.vai("logs").l1.by, d.lan.uid); assert.ok(d.vai("staff")[d.lan.uid]); assert.ok(!JSON.stringify([d.vai("moves"), d.vai("staff")]).includes(lan.uid));
  const s = await mo(d);
  try {
    assert.notEqual((await login(s.base, "lan", lan.pw)).status, 200, "giữ mật khẩu Kamyhome, không phải mật khẩu bên vải");
    const l = await login(s.base, "lan", d.lan.pw); assert.deepEqual([(await call(s.base, l.cookie, "/api/me")).status, (await call(s.base, l.cookie, "/vai/api/me")).status], [200, 200]);
  } finally { await s.stop(); }
});

test("gộp người đang khóa bên vải thì không mở Bán vải; không gộp được vào Nhân viên cắt; ảnh chép sang, thiếu thì báo", async () => {
  const lan = acc({ username: "lan", locked: true }), anh = "1700000000000-abcdefgh.jpg";
  const d = await dung([lan], (docs) => { Object.values(docs.fabrics)[0].img = "local/" + anh; });
  assert.match(d.run().out, /Ảnh dùng trong dữ liệu: 1, thiếu 1/);
  fs.writeFileSync(path.join(d.src, anh), "x");
  const r = d.run("--ghi", "--gop=lan", "--anh=" + d.src); assert.equal(r.code, 0, r.out); assert.match(r.out, /thiếu 0/);
  assert.equal(d.accs()[d.lan.uid].vai || "", ""); assert.ok(fs.existsSync(path.join(d.dir, "vai", "assets", anh)));
  const f = path.join(d.dir, "db", "accounts.json"), A = read(f); A[d.lan.uid].role = "cut"; fs.writeFileSync(f, JSON.stringify(A));
  const x = d.run("--ghi", "--ghi-de", "--gop=lan"); assert.equal(x.code, 1); assert.match(x.out, /Nhân viên cắt/);
});
