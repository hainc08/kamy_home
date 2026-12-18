// Khởi một server con cho test (chế độ file, thư mục dữ liệu tạm).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const tmpDir = (p = "kamyhome-test-") => fs.mkdtempSync(path.join(os.tmpdir(), p));

// startServer({env, dir}) -> { base, dir, stop() }. env cộng thêm vào KAMY_DB=file, KAMY_DATA_DIR=dir, PORT ngẫu nhiên.
export async function startServer({ env = {}, dir = tmpDir() } = {}) {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(KAMY_|MYSQL_|DB_|OWNER_EMAILS)/.test(k)));
  const srv = spawn(process.execPath, [path.join(ROOT, "local", "server.mjs")], {
    env: { ...clean, KAMY_DB: "file", KAMY_DATA_DIR: dir, PORT: String(port), HOST: "127.0.0.1", ...env }, stdio: "pipe",
  });
  let out = ""; srv.stdout.on("data", (d) => (out += d)); srv.stderr.on("data", (d) => (out += d));
  for (let i = 0; i < 50; i++) {
    try { await fetch(base + "/healthz"); return { base, dir, stop: () => new Promise((r) => { srv.once("exit", r); srv.kill(); }) }; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  srv.kill();
  throw new Error("server không lên:\n" + out);
}

// Đăng nhập (email mới = đăng ký). Trả { status, cookie }.
export async function login(base, email, password) {
  const r = await fetch(base + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  const sc = r.headers.get("set-cookie") || "";
  return { status: r.status, body: await r.json().catch(() => ({})), cookie: sc.split(";")[0] };
}
