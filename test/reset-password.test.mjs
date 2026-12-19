// Lệnh đặt lại mật khẩu và tạo Admin đầu tiên (chế độ file).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, startServer, login, seedUsers, newPw, tmpDir } from "./helpers.mjs";

const OWNERS = { OWNER_EMAILS: "quen@b.vn" };
const reset = (dir, arg, env = OWNERS) => spawnSync(process.execPath, [path.join(ROOT, "local", "reset-password.mjs"), arg], {
  env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir, ...env }, encoding: "utf8",
});
const out = (r) => { const m = r.stdout.trim().match(/^Tài khoản: (\S+)\r?\nMật khẩu mới: (\S{12})$/); assert.ok(m, r.stdout + r.stderr); return { user: m[1], pw: m[2] }; };

test("đặt lại mật khẩu bằng tên tài khoản hoặc email Admin; mật khẩu và phiên cũ hết dùng", async () => {
  const dir = tmpDir(), cu = newPw();
  seedUsers(dir, [{ email: "quen@b.vn", pw: cu }]);
  let s = await startServer({ dir, env: OWNERS });
  const { cookie } = await login(s.base, "quen", cu);
  await s.stop();
  for (const arg of ["quen", "quen@b.vn"]) {
    const { user, pw } = out(reset(dir, arg));
    assert.equal(user, "quen");
    s = await startServer({ dir, env: OWNERS });
    try {
      assert.equal((await fetch(s.base + "/api/me", { headers: { Cookie: cookie } })).status, 401);
      assert.equal((await login(s.base, "quen", cu)).status, 401);
      assert.equal((await login(s.base, "quen", pw)).status, 200);
    } finally { await s.stop(); }
  }
});

test("máy chủ trống: tạo Admin đầu tiên, đăng nhập được với toàn quyền", async () => {
  const dir = tmpDir(), { user, pw } = out(reset(dir, "quen@b.vn"));
  const s = await startServer({ dir, env: OWNERS });
  try {
    const l = await login(s.base, user, pw);
    assert.equal(l.status, 200);
    const me = await (await fetch(s.base + "/api/me", { headers: { Cookie: l.cookie } })).json();
    assert.deepEqual([me.owner, me.role, me.user], [true, "admin", "quen"]);
  } finally { await s.stop(); }
});

test("tài khoản không có, hoặc email không nằm trong OWNER_EMAILS: báo lỗi, exit 1, không tạo gì", () => {
  const dir = tmpDir();
  for (const arg of ["khongco", "khongco@b.vn"]) {
    const r = reset(dir, arg);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /khongco/);
  }
  const f = path.join(dir, "users.json");
  assert.deepEqual(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}, {});
});
