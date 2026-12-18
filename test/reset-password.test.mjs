// Lệnh đặt lại mật khẩu (chế độ file).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { ROOT, startServer, login } from "./helpers.mjs";

const reset = (dir, email) => spawnSync(process.execPath, [path.join(ROOT, "local", "reset-password.mjs"), email], {
  env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir }, encoding: "utf8",
});

test("đặt lại mật khẩu rồi đăng nhập được bằng mật khẩu mới, mật khẩu cũ hết dùng", async () => {
  let s = await startServer();
  const { cookie } = await login(s.base, "quen@b.vn", "matkhaucu");
  await s.stop();

  const r = reset(s.dir, "quen@b.vn");
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.trim().split("\n");
  assert.equal(lines.length, 1);
  const m = lines[0].match(/^Mật khẩu mới của quen@b\.vn: (\S{12})$/);
  assert.ok(m, lines[0]);

  s = await startServer({ dir: s.dir });
  try {
    assert.equal((await fetch(s.base + "/api/me", { headers: { Cookie: cookie } })).status, 401); // phiên cũ bị xóa
    assert.equal((await login(s.base, "quen@b.vn", "matkhaucu")).status, 401);
    assert.equal((await login(s.base, "quen@b.vn", m[1])).status, 200);
  } finally { await s.stop(); }
});

test("email chưa có thì báo lỗi, exit 1", async () => {
  const s = await startServer();
  await s.stop();
  const r = reset(s.dir, "khongco@b.vn");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /khongco@b\.vn/);
});
