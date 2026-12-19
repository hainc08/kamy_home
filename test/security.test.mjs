// Bảo mật đăng nhập và gọi API khi KHÔNG ở chế độ demo.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, seedUsers, tmpDir } from "./helpers.mjs";

// Các tài khoản thử đều là Admin có sẵn; tên tài khoản là phần trước @.
const ENV = { OWNER_EMAILS: "chu@b.vn,khoa@b.vn,dem@b.vn,con@b.vn,cu@b.vn" };
let s;
before(async () => {
  const dir = tmpDir();
  seedUsers(dir, ENV.OWNER_EMAILS.split(",").map((email) => ({ email, pw: "matkhau1" })));
  s = await startServer({ dir, env: ENV });
});
after(async () => { await s?.stop(); });

test("sai 5 lần thì khóa 15 phút, kể cả lần sau nhập đúng", async () => {
  assert.equal((await login(s.base, "khoa", "matkhau1")).status, 200);
  for (let i = 0; i < 5; i++) assert.equal((await login(s.base, "khoa", "sai-sai-sai")).status, 401);
  const r = await login(s.base, "khoa", "matkhau1");
  assert.equal(r.status, 429);
  assert.equal(r.body.error, "Sai quá nhiều lần, thử lại sau 15 phút");
});

test("đăng nhập đúng xóa bộ đếm sai", async () => {
  await login(s.base, "dem", "matkhau1");
  for (let i = 0; i < 4; i++) await login(s.base, "dem", "sai-sai-sai");
  assert.equal((await login(s.base, "dem", "matkhau1")).status, 200);
  for (let i = 0; i < 4; i++) await login(s.base, "dem", "sai-sai-sai");
  assert.equal((await login(s.base, "dem", "matkhau1")).status, 200);
});

test("POST có Origin lạ bị chặn, cùng nguồn thì qua", async () => {
  const { cookie } = await login(s.base, "chu", "matkhau1");
  const post = (origin) => fetch(s.base + "/api/set", {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, ...(origin ? { Origin: origin } : {}) },
    body: JSON.stringify({ c: "partners", id: "o1", data: { name: "x" } }),
  });
  const bad = await post("https://evil.example");
  assert.equal(bad.status, 403);
  assert.equal((await bad.json()).error, "bad-origin");
  assert.equal((await post(s.base)).status, 200);
});

test("header bảo mật có mặt", async () => {
  const r = await fetch(s.base + "/");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(r.headers.get("referrer-policy"), "same-origin");
  const h = await fetch(s.base + "/", { headers: { "X-Forwarded-Proto": "https" } });
  assert.match(h.headers.get("strict-transport-security") || "", /max-age=15552000/);
});

test("tài khoản và phiên còn sau khi khởi động lại", async () => {
  const { cookie } = await login(s.base, "con", "matkhau1");
  await s.stop();
  s = await startServer({ dir: s.dir, env: ENV });
  assert.equal((await fetch(s.base + "/api/me", { headers: { Cookie: cookie } })).status, 200);
});

test("phiên quá 180 ngày bị từ chối", async () => {
  const { cookie } = await login(s.base, "cu", "matkhau1");
  const token = cookie.split("=")[1];
  assert.equal((await fetch(s.base + "/api/me", { headers: { Cookie: cookie } })).status, 200);
  await s.stop();
  const f = path.join(s.dir, "sessions.json");
  const all = JSON.parse(fs.readFileSync(f, "utf8"));
  all[token].at = Date.now() - 181 * 24 * 3600 * 1000;
  fs.writeFileSync(f, JSON.stringify(all));
  s = await startServer({ dir: s.dir, env: ENV });
  assert.equal((await fetch(s.base + "/api/me", { headers: { Cookie: cookie } })).status, 401);
});

test("sau proxy: Origin khớp X-Forwarded-Host thì qua, Origin lạ vẫn bị chặn", async () => {
  const { cookie } = await login(s.base, "chu", "matkhau1");
  const post = (origin) => fetch(s.base + "/api/set", {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, Origin: origin, "X-Forwarded-Host": "kamyhome.example.vn", "X-Forwarded-Proto": "https" },
    body: JSON.stringify({ c: "partners", id: "o2", data: { name: "y" } }),
  });
  assert.equal((await post("https://kamyhome.example.vn")).status, 200);
  assert.equal((await post("https://evil.example")).status, 403);
});
