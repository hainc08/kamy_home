// Khởi một server con cho test (chế độ file, thư mục dữ liệu tạm).
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { hashPw } from "../local/auth.mjs";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const tmpDir = (p = "kamyhome-test-") => fs.mkdtempSync(path.join(os.tmpdir(), p));

// Cổng trống do hệ điều hành cấp: chọn ngẫu nhiên có lúc trùng, test nối nhầm sang server của lượt chạy khác.
const freePort = () => new Promise((ok, no) => { const s = net.createServer().once("error", no).listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });

// startServer({env, dir}) -> { base, dir, stop() }. env cộng thêm vào KAMY_DB=file, KAMY_DATA_DIR=dir, PORT ngẫu nhiên.
export async function startServer({ env = {}, dir = tmpDir(), port } = {}, lan = 1) {
  const own = !port;
  port ||= await freePort();
  const base = `http://127.0.0.1:${port}`;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(KAMY_|MYSQL_|VAI_|DB_|OWNER_EMAILS|ZALO_|GEMINI_|STAFF_CHAT_ID)/.test(k)));
  const srv = spawn(process.execPath, [path.join(ROOT, "local", "server.mjs")], {
    env: { ...clean, CF_ACCOUNT_ID: "", CF_AI_TOKEN: "", KAMY_DB: "file", KAMY_DATA_DIR: dir, PORT: String(port), HOST: "127.0.0.1", ...env }, stdio: "pipe",
  });
  let out = ""; srv.stdout.on("data", (d) => (out += d)); srv.stderr.on("data", (d) => (out += d));
  // Chỉ nhận khi chính server này báo đang nghe: cổng vừa nhả có thể đã vào tay tiến trình khác, server đó cũng trả lời /healthz.
  for (let i = 0; i < 150; i++) {
    if (own && lan < 4 && /EADDRINUSE/.test(out)) { srv.kill(); return startServer({ env, dir }, lan + 1); }
    if (out.includes("Kamyhome đang chạy")) try { await fetch(base + "/healthz"); return { base, dir, port, stop: () => new Promise((r) => { srv.once("exit", r); srv.kill(); }) }; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  srv.kill();
  throw new Error("server không lên:\n" + out);
}

// Tài khoản Admin như đã có từ trước (bảng users khóa bằng email); server đặt tên = phần trước @ lúc khởi động.
export function seedUsers(dir, list) {
  const f = path.join(dir, "users.json"), users = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  for (const { email, pw, uid = crypto.randomBytes(14).toString("hex"), name = email.split("@")[0] } of list) {
    const salt = crypto.randomBytes(16).toString("hex");
    users[email] = { uid, name, salt, hash: hashPw(pw, salt) };
  }
  fs.writeFileSync(f, JSON.stringify(users));
}
export const newPw = () => crypto.randomBytes(9).toString("hex"); // mật khẩu thử, chỉ trong bộ nhớ

// Đăng nhập bằng tài khoản. Trả { status, body, cookie }.
export async function login(base, user, password) {
  const r = await fetch(base + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user, password }) });
  const sc = r.headers.get("set-cookie") || "";
  return { status: r.status, body: await r.json().catch(() => ({})), cookie: sc.split(";")[0] };
}
// Gọi API: có body thì POST, không thì GET.
export async function call(base, cookie, p, body) {
  const h = cookie ? { Cookie: cookie } : {};
  const r = await fetch(base + p, body === undefined ? { headers: h, redirect: "manual" } : { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
// Admin đặt mật mã thao tác như app làm (pinSet trong index.html), số vòng băm nhỏ cho nhanh.
export async function setPin(base, admin, pin) {
  const salt = crypto.randomBytes(16), iter = 1000, hash = crypto.pbkdf2Sync(pin, salt, iter, 32, "sha256").toString("base64");
  const r = await call(base, admin, "/api/set", { c: "pin", id: "main", data: { salt: salt.toString("base64"), iter, hash, at: Date.now(), by: "" } });
  if (r.status !== 200) throw new Error("đặt mật mã: " + r.status);
}
// Nhập mật mã và lý do, trả mã vé để gửi kèm act.tk.
export async function ticket(base, cookie, pin, reason = "Nhập sai số lượng") {
  const r = await call(base, cookie, "/api/pin/ticket", { pin, reason });
  if (r.status !== 200) throw new Error(`xin vé: ${r.status} ${r.body.error}`);
  return r.body.ticket;
}
// Tạo tài khoản qua API rồi đăng nhập. Trả { uid, cookie, pw }.
export async function mkAcc(base, admin, o) {
  const pw = o.password || newPw(), r = await call(base, admin, "/api/accounts/create", { name: o.user, ...o, password: pw });
  if (r.status !== 200) throw new Error(`tạo ${o.user}: ${r.status} ${r.body.error}`);
  if (o.rights) { const x = await call(base, admin, "/api/accounts/update", { uid: r.body.uid, rights: o.rights }); if (x.status !== 200) throw new Error("đặt quyền: " + x.body.error); }
  const l = await login(base, o.user, pw);
  return { uid: r.body.uid, cookie: l.cookie, pw };
}
