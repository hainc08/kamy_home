// Kiểm quyền ở server khi có đăng nhập thật (KAMY_AUTH mặc định, chỉ người được mời mới đăng ký). Chạy: npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "kamyhome-auth-"));
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `http://127.0.0.1:${PORT}`;
const OWNER = "chu@test.local";
const ENV = { ...process.env, KAMY_DB: "file", KAMY_AUTH: "password", KAMY_SIGNUP: "invite", OWNER_EMAILS: OWNER, KAMY_DATA_DIR: DIR, PORT: String(PORT), HOST: "127.0.0.1" };
const PW = crypto.randomBytes(9).toString("hex"); // mật khẩu thử sinh ngẫu nhiên, chỉ trong bộ nhớ
let srv;

async function login(email, name) {
  const r = await fetch(BASE + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: PW, name }) });
  const ck = (r.headers.get("set-cookie") || "").split(";")[0];
  return { status: r.status, body: await r.json().catch(() => ({})), ck };
}
const call = async (ck, p, body) => {
  const r = await fetch(BASE + p, body === undefined ? { headers: { cookie: ck } } : { method: "POST", headers: { "Content-Type": "application/json", cookie: ck }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

before(async () => {
  srv = spawn(process.execPath, [path.join(ROOT, "local", "server.mjs")], { env: ENV, stdio: "pipe" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE + "/robots.txt")).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server không lên");
});
after(() => { srv?.kill(); });

let own;
test("chủ shop đăng nhập; email chưa được mời bị từ chối", async () => {
  own = (await login(OWNER, "Chủ")).ck;
  assert.ok(own);
  assert.equal((await login("la@test.local")).status, 403);
});

test("quyền Quản lý nhân viên: sửa được nhân viên, lời mời; người thường thì không", async () => {
  await call(own, "/api/set", { c: "invites", id: "ql@test.local", data: { name: "QL", rights: { a_staff: true } } });
  await call(own, "/api/set", { c: "invites", id: "bh@test.local", data: { name: "BH", rights: { s_out: true } } });
  const ql = (await login("ql@test.local", "QL")).ck, bh = (await login("bh@test.local", "BH")).ck;
  assert.equal((await call(ql, "/api/set", { c: "invites", id: "moi@test.local", data: { rights: {} } })).status, 200);
  assert.equal((await call(bh, "/api/set", { c: "invites", id: "moi2@test.local", data: { rights: {} } })).status, 403);
  assert.equal((await call(ql, "/api/set", { c: "pin", id: "main", data: { hash: "x" } })).status, 403, "mật mã vẫn chỉ chủ shop");
  assert.equal((await call(ql, "/api/audit")).status, 200, "người quản lý nhân viên xem được lịch sử");
  assert.equal((await call(bh, "/api/audit")).status, 403);
});

test("tồn đầu kỳ: chủ shop hoặc người có quyền Ghi vốn (i_edit); cài đặt khác chỉ chủ shop", async () => {
  await call(own, "/api/set", { c: "invites", id: "kt@test.local", data: { rights: { i_edit: true } } });
  const kt = (await login("kt@test.local", "KT")).ck, bh = (await login("bh@test.local")).ck;
  assert.equal((await call(kt, "/api/set", { c: "settings", id: "openstock", data: { rows: [] } })).status, 200);
  assert.equal((await call(bh, "/api/set", { c: "settings", id: "openstock", data: { rows: [] } })).status, 403);
  assert.equal((await call(kt, "/api/set", { c: "settings", id: "fundopen", data: { v: 1 } })).status, 403);
});

test("xóa nhân viên: đăng xuất ngay mọi máy và không đăng nhập lại được", async () => {
  await call(own, "/api/set", { c: "invites", id: "xoa@test.local", data: { rights: { s_out: true } } });
  const x = await login("xoa@test.local", "Xóa");
  assert.equal(x.status, 200);
  const me = await call(x.ck, "/api/me");
  await call(own, "/api/set", { c: "staff", id: me.body.uid, data: { rights: { s_out: true } } });
  await call(own, "/api/delete", { c: "invites", id: "xoa@test.local" });
  assert.equal((await call(x.ck, "/api/me")).status, 200, "còn là nhân viên (đã ghép) thì vẫn vào");
  await call(own, "/api/delete", { c: "staff", id: me.body.uid });
  assert.equal((await call(x.ck, "/api/me")).status, 401, "phiên cũ bị hủy");
  const again = await login("xoa@test.local");
  assert.equal(again.status, 403);
  assert.match(again.body.error, /không còn quyền/);
});

test("lịch sử ghi đúng tên người sửa", async () => {
  await call(own, "/api/set", { c: "members", id: "x", data: {} });
  const ql = (await login("ql@test.local")).ck;
  await call(ql, "/api/set", { c: "products", id: "Q1", data: { code: "Q1", price: 1 }, act: { id: "a", btn: "Lưu mã hàng", ctx: "" } });
  const L = (await call(own, "/api/audit")).body.items.filter((e) => e.id === "Q1");
  assert.equal(L.length, 1);
  assert.equal(L[0].name, "QL");
  assert.equal(L[0].owner, false);
});

test("người quản lý nhân viên ghép và xóa trọn vẹn (staff, members, invites) như app làm", async () => {
  await call(own, "/api/set", { c: "invites", id: "gh@test.local", data: { rights: { s_out: true } } });
  const ql = (await login("ql@test.local")).ck, gh = await login("gh@test.local", "GH"), bh = (await login("bh@test.local")).ck;
  const uid = (await call(gh.ck, "/api/me")).body.uid;
  assert.equal((await call(ql, "/api/set", { c: "staff", id: uid, data: { rights: { s_out: true } } })).status, 200);
  assert.equal((await call(ql, "/api/set", { c: "members", id: uid, data: { name: "GH", email: "gh@test.local" } })).status, 200, "ghép: ghi members");
  assert.equal((await call(ql, "/api/delete", { c: "invites", id: "gh@test.local" })).status, 200);
  assert.equal((await call(bh, "/api/set", { c: "members", id: uid, data: { name: "giả" } })).status, 403, "người thường không sửa tên người khác");
  assert.equal((await call(ql, "/api/delete", { c: "staff", id: uid })).status, 200);
  assert.equal((await call(ql, "/api/delete", { c: "members", id: uid })).status, 200, "xóa: bỏ khỏi danh sách");
  assert.equal((await call(gh.ck, "/api/me")).status, 401, "người bị xóa văng ra ngay");
  assert.equal((await login("gh@test.local")).status, 403);
});

test("nhân viên không tự cấp được quyền qua tên bảng __proto__", async () => {
  const bh = (await login("bh@test.local")).ck;
  for (const c of ["__proto__", "constructor", "toString"])
    assert.equal((await call(bh, "/api/set", { c, id: "a_staff", data: { x: 1 } })).status, 400, c);
  assert.equal((await call(bh, "/api/set", { c: "partners", id: "__proto__", data: { x: 1 } })).status, 400);
  assert.equal((await call(bh, "/api/audit")).status, 403);
  assert.equal((await call(bh, "/api/set", { c: "invites", id: "z@test.local", data: {} })).status, 403);
});
