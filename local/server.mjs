/*
 * Kamyhome – server chạy app ngoài claude.ai. Dựng từ server của Kamy vải (kamyvai-web/local/server.mjs).
 * - Phục vụ ../index.html, tự chèn <script src="/kamy-shim.js"> trước thẻ <script> đầu tiên (file gốc giữ nguyên).
 * - Dữ liệu: MySQL (bảng docs) hoặc file JSON (KAMY_DB=file); ảnh: <data>/assets/.
 * - Đồng bộ thời gian thực qua Server-Sent Events (/api/events).
 * - Quyền: docs/spec/07-du-lieu.md mục 7.4. 31 quyền chi tiết vẫn kiểm ở trình duyệt.
 * Chạy:  node local/server.mjs   (cổng mặc định 8091, đổi bằng biến PORT hoặc config.json)
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore } from "./store.mjs";
import { checkConfig, effectiveEnv } from "./config-check.mjs";
import { hashPw } from "./auth.mjs";
import { writeBackup, pruneBackups, latestBackupAt, msUntilNext2am } from "./backup.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_HTML = path.join(HERE, "..", "index.html");
const SHIM = path.join(HERE, "kamy-shim.js");

const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } };
const config = readJson(path.join(HERE, "config.json"), {});
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));

// KAMY_DATA_DIR: đặt thư mục dữ liệu (ảnh) ngoài thư mục code khi chạy trên hosting
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");
const ASSET_DIR = path.join(DATA, "assets");
for (const d of [DATA, ASSET_DIR]) fs.mkdirSync(d, { recursive: true });

const PORT = +(process.env.PORT || config.port || 8091);
const HOST = process.env.HOST || config.host || "127.0.0.1";
// KAMY_SIGNUP=invite: chỉ chủ (OWNER_EMAILS) và người đã được mời mới tạo được tài khoản. Bắt buộc khi đưa lên mạng.
const SIGNUP = process.env.KAMY_SIGNUP || config.signup || "open";
const NOINDEX = (process.env.KAMY_NOINDEX || "") === "1";
// KAMY_AUTH=none: bản demo không đăng nhập – mọi người vào là chủ shop "Demo". KHÔNG dùng cho bản thật.
const NO_AUTH = (process.env.KAMY_AUTH || config.auth || "password") === "none";
const DEMO_EMAIL = "demo@kamyhome.local";
const DEMO_UID = "demo-owner";
const COOKIE = "kamyhome_sid";

{
  const { errors, warnings } = checkConfig(effectiveEnv(process.env, config));
  for (const w of warnings) console.warn("Cảnh báo cấu hình:", w);
  if (errors.length) { for (const e of errors) console.error("Lỗi cấu hình:", e); process.exit(1); }
}
const STARTED = Date.now();

/* ---------- nơi lưu: MySQL (mặc định) hoặc file JSON ---------- */
const store = (process.env.KAMY_DB || config.db || "mysql") === "mysql" ? await mysqlStore(process.env) : fileStore(DATA);
let state;
for (let i = 1; ; i++) {
  try { state = await store.init(); break; }
  catch (e) {
    if (i >= 30) { console.error("Không kết nối được nơi lưu dữ liệu:", e.message); process.exit(1); }
    console.log(`Đang chờ MySQL... (${e.code || e.message})`);
    await new Promise((r) => setTimeout(r, 2000));
  }
}
// Chủ cửa hàng: email trong config.json / OWNER_EMAILS, nếu trống thì người đăng ký đầu tiên.
const ownerEmails = () => {
  const list = [...(config.ownerEmails || []), ...String(process.env.OWNER_EMAILS || "").split(",")]
    .map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  if (NO_AUTH) list.push(DEMO_EMAIL);
  return list.length ? list : state.owners;
};

/* ---------- tài khoản & phiên ---------- */
const users = state.users; // email -> { uid, name, salt, hash }
if (NO_AUTH) users[DEMO_EMAIL] ||= { uid: DEMO_UID, name: "Demo", salt: "", hash: "" }; // chỉ trong bộ nhớ
const sessions = state.sessions; // token -> { email, at }
const newId = (n = 20) => {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const b = crypto.randomBytes(n);
  let s = ""; for (let i = 0; i < n; i++) s += a[b[i] % a.length];
  return s;
};
const cookieOf = (req, k) => {
  const m = (req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(k + "="));
  return m ? decodeURIComponent(m.slice(k.length + 1)) : "";
};
function userByEmail(email) {
  const x = users[email];
  return x ? { uid: x.uid, email, name: x.name || "", owner: ownerEmails().includes(email) } : null;
}
const SESSION_MS = 180 * 24 * 3600 * 1000; // NFR-01: phiên hết hạn sau 180 ngày
function who(req) {
  if (NO_AUTH) return userByEmail(DEMO_EMAIL);
  const tok = cookieOf(req, COOKIE), s = sessions[tok];
  if (!s) return null;
  if (!(Date.now() - (+s.at || 0) < SESSION_MS)) { delete sessions[tok]; store.delSession(tok).catch(() => {}); return null; }
  return userByEmail(s.email);
}

// Chống dò mật khẩu: sai 5 lần trong 15 phút thì khóa email đó 15 phút (tính trong bộ nhớ).
const FAIL_MAX = 5, FAIL_WIN = 15 * 60 * 1000;
const fails = new Map(); // email -> [mốc thời gian sai]
const failsOf = (email) => { const L = (fails.get(email) || []).filter((t) => Date.now() - t < FAIL_WIN); fails.set(email, L); return L; };

// Chặn trang web khác gửi lệnh ghi bằng cookie của người dùng: Origin (nếu có) phải trùng Host
// hoặc X-Forwarded-Host (sau proxy Hostinger). Trang lạ không tự đặt được X-Forwarded-Host mà không qua CORS preflight.
const sameOrigin = (req) => {
  const o = req.headers.origin;
  if (!o) return true;
  const hosts = [req.headers.host, ...String(req.headers["x-forwarded-host"] || "").split(",")].map((h) => String(h || "").trim()).filter(Boolean);
  return hosts.some((h) => o === `http://${h}` || o === `https://${h}`);
};

/* ---------- dữ liệu & quyền ---------- */
const SAFE = /^[A-Za-z0-9_\-@.+]{1,200}$/;
const okName = (s) => typeof s === "string" && SAFE.test(s) && s !== "." && s !== "..";
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const db = state.docs; // bảng -> { id: data }
const stop = async () => { try { await store.close(); } finally { process.exit(0); } };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

const isMember = (u) => !!u && (u.owner || !!db.staff?.[u.uid] || !!db.invites?.[u.email]);
const OWNER_ONLY = new Set(["backups", "secure"]);
const OWNER_WRITE = new Set(["staff", "invites", "settings", "pin"]);
function canRead(u, c, id) {
  if (!u) return false;
  if (OWNER_ONLY.has(c)) return u.owner;
  if (isMember(u)) return true;
  // Người chưa được mời: chỉ thấy lời mời / quyền của chính mình (để app biết trạng thái).
  return (c === "invites" && id === u.email) || (c === "staff" && id === u.uid);
}
function canWrite(u, c, id) {
  if (!u) return false;
  if (u.owner) return true;
  if (OWNER_ONLY.has(c) || OWNER_WRITE.has(c)) return false;
  if (c === "members") return isMember(u) && id === u.uid;
  return isMember(u);
}
function snapshotFor(u) {
  const out = {};
  for (const [c, docs] of Object.entries(db)) {
    const o = {};
    for (const [id, d] of Object.entries(docs)) if (canRead(u, c, id)) o[id] = d;
    out[c] = o;
  }
  return out;
}

/* ---------- realtime (SSE) ---------- */
const clients = new Set(); // { res, email }
const sse = (res, ev, data) => res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`);
function broadcast(op) {
  const permsChanged = op.c === "staff" || op.c === "invites";
  for (const cl of clients) {
    const u = userByEmail(cl.email);
    if (!u) continue;
    if (permsChanged) sse(cl.res, "snapshot", snapshotFor(u)); // quyền có thể đổi: gửi lại toàn bộ
    else if (canRead(u, op.c, op.id)) sse(cl.res, "op", op);
  }
}
setInterval(() => { for (const cl of clients) cl.res.write(": ping\n\n"); }, 25000);

/* Ghi một bản ghi: xuống nơi lưu trước, thành công mới giữ trong bộ nhớ và báo cho các máy khác.
   kind: "set" (thay cả bản), "merge" (trộn nông vào bản cũ), "update" (trộn nông, bản phải có sẵn), "del". */
async function writeDoc(kind, c, id, data, origin) {
  const t = (db[c] ||= {});
  const had = Object.prototype.hasOwnProperty.call(t, id), prev = had ? t[id] : undefined;
  if (kind === "update" && !had) return { status: 404, error: "not-found" };
  let next;
  if (kind === "set") next = data;
  else if (kind === "merge" || kind === "update") next = { ...(had && isObj(prev) ? prev : {}), ...data };
  if (kind === "del") delete t[id]; else t[id] = next;
  try {
    if (kind === "del") await store.delDoc(c, id); else await store.saveDoc(c, id, next);
  } catch (e) {
    if (had) t[id] = prev; else delete t[id];
    console.error("Lỗi ghi DB:", e.message);
    return { status: 503, error: "unavailable" };
  }
  broadcast(kind === "del" ? { type: "del", c, id, origin } : { type: "set", c, id, data: next, origin });
  return { status: 200 };
}

// Khóa ngắn khi ghi tồn kho (doc.acquire trong app). Chỉ trong bộ nhớ, tự hết hạn.
const locks = new Map(); // "c/id" -> { holder, until }
function acquire(c, id, holder, ttlMs) {
  const k = c + "/" + id, now = Date.now(), cur = locks.get(k);
  if (cur && cur.until > now && cur.holder !== holder) return false;
  locks.set(k, { holder, until: now + Math.min(Math.max(+ttlMs || 3000, 100), 30000) });
  return true;
}

/* ---------- http ---------- */
const send = (res, status, obj, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(obj));
};
async function body(req, limit = 60e6) {
  const chunks = []; let n = 0;
  for await (const ch of req) { n += ch.length; if (n > limit) throw new Error("too_large"); chunks.push(ch); }
  return Buffer.concat(chunks);
}
const jsonBody = async (req) => JSON.parse((await body(req)).toString("utf8") || "{}");

const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", pdf: "application/pdf", json: "application/json" };
const extOf = (type) => Object.entries(MIME).find(([, m]) => m === String(type || "").split(";")[0].trim())?.[0] || "bin";
const assetFile = (id) => {
  const f = typeof id === "string" && id.startsWith("local/") ? id.slice(6) : "";
  return okName(f) ? path.join(ASSET_DIR, f) : null;
};
// Ảnh cũ từ claude.ai: giữ nguyên id trong dữ liệu, file nằm ở assets/legacy/<id>.<đuôi> (nạp bằng import-assets.mjs).
const LEGACY_ID = /^[A-Za-z0-9_\-.]{1,200}$/;
const legacyFile = (id) => {
  if (typeof id !== "string" || !LEGACY_ID.test(id) || id === "." || id === "..") return null;
  for (const ext of Object.keys(MIME)) {
    const f = path.join(ASSET_DIR, "legacy", id + "." + ext);
    if (fs.existsSync(f)) return f;
  }
  return null;
};

/* Sửa lỗi CSS của prototype khi phục vụ trang (file index.html giữ nguyên).
   Dòng 51 mở @media(max-width:520px){ mà quên đóng; dấu } đóng lại nằm cuối dòng 66. Kết quả: 15 dòng CSS chung
   (lưới menu trang chủ #hgo, màu và khung từng màn, nút quay lại) chỉ chạy trên màn ≤ 520px, máy tính bị vỡ bố cục.
   Dời dấu } về cuối dòng 51. Điện thoại không đổi gì. Không khớp đúng chuỗi (khách đã sửa file) thì bỏ qua. */
// Mỗi phần tử là một nhóm cặp [chuỗi cũ, chuỗi mới]: cả nhóm cùng khớp (mỗi chuỗi đúng một lần) mới sửa, nhóm khác không ảnh hưởng.
const HTML_FIXES = [
  [
    ["#back span{font-size:14px}\n.kq{", "#back span{font-size:14px}}\n.kq{"],
    ["border:2px solid var(--ac);font-weight:800}}\n#stat{", "border:2px solid var(--ac);font-weight:800}\n#stat{"],
  ],
  // Link trong thư mời nhân viên, Excel, file xuất trỏ về domain đang chạy thay vì artifact trên claude.ai.
  [["APP_LINK='https://claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr';", "APP_LINK=location.origin+'/';"]],
];
function appHtml() {
  let html = fs.readFileSync(APP_HTML, "utf8").replace(/\r\n/g, "\n");
  for (const group of HTML_FIXES)
    if (group.every(([a]) => html.split(a).length === 2)) for (const [a, b] of group) html = html.replace(a, b);
  return html.replace(/<script>/, '<script src="/kamy-shim.js"></script>\n<script>');
}

const isHttps = (req) => String(req.headers["x-forwarded-proto"] || "").includes("https");

const server = http.createServer(async (req, res) => {
  if (NOINDEX) res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
  if (isHttps(req)) res.setHeader("Strict-Transport-Security", "max-age=15552000");
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;

    if (req.method === "GET" && (p === "/" || p === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(appHtml());
    }
    if (req.method === "GET" && p === "/kamy-shim.js") {
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(fs.readFileSync(SHIM));
    }
    if (req.method === "GET" && p === "/healthz") {
      let n = 0;
      for (const docs of Object.values(db)) n += Object.keys(docs).length;
      return send(res, 200, { ok: true, store: store.kind, docs: n, uptimeS: Math.round((Date.now() - STARTED) / 1000) });
    }
    if (req.method === "GET" && p === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(NOINDEX ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");
    }

    if (req.method === "POST" && !sameOrigin(req)) return send(res, 403, { error: "bad-origin" });

    /* đăng nhập: email lần đầu = đăng ký với mật khẩu đó */
    if (req.method === "POST" && p === "/api/login") {
      const { email: e0, password, name } = await jsonBody(req);
      const email = String(e0 || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "Email không hợp lệ" });
      if (!password || String(password).length < 6) return send(res, 400, { error: "Mật khẩu cần ít nhất 6 ký tự" });
      let u = users[email];
      if (u) {
        if (failsOf(email).length >= FAIL_MAX) return send(res, 429, { error: "Sai quá nhiều lần, thử lại sau 15 phút" });
        if (!u.hash || hashPw(password, u.salt) !== u.hash) { failsOf(email).push(Date.now()); return send(res, 401, { error: "Sai mật khẩu" }); }
        fails.delete(email);
        if (name && !u.name) { u.name = String(name).slice(0, 80); await store.saveUser(email, u); }
      } else {
        if (SIGNUP === "invite" && !ownerEmails().includes(email) && !db.invites?.[email])
          return send(res, 403, { error: "Email này chưa được chủ cửa hàng mời" });
        const salt = crypto.randomBytes(16).toString("hex");
        u = { uid: newId(28), name: String(name || email.split("@")[0]).slice(0, 80), salt, hash: hashPw(password, salt) };
        users[email] = u; // gán trước khi ghi: store file ghi cả bảng users
        await store.saveUser(email, u);
        if (SIGNUP !== "invite" && !ownerEmails().length) {
          await store.setOwners([email]);
          state.owners = [email];
        }
      }
      const token = crypto.randomBytes(32).toString("hex");
      sessions[token] = { email, at: Date.now() };
      await store.saveSession(token, sessions[token]);
      return send(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${3600 * 24 * 180}${isHttps(req) ? "; Secure" : ""}` });
    }
    if (p === "/api/logout" || p === "/logout") {
      const tok = cookieOf(req, COOKIE);
      if (sessions[tok]) { delete sessions[tok]; await store.delSession(tok); }
      res.writeHead(302, { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0` });
      return res.end();
    }

    const u = who(req);
    if (p === "/api/me") {
      if (!u) return send(res, 401, { error: "login" });
      return send(res, 200, { uid: u.uid, email: u.email, name: u.name, owner: u.owner, member: isMember(u), demo: NO_AUTH });
    }
    if (!u && (p.startsWith("/api/") || p.startsWith("/_blob/"))) return send(res, 401, { error: "session_expired" });

    if (req.method === "GET" && p === "/api/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      const cl = { res, email: u.email };
      clients.add(cl);
      sse(res, "snapshot", snapshotFor(u));
      req.on("close", () => clients.delete(cl));
      return;
    }
    if (req.method === "POST" && (p === "/api/set" || p === "/api/update" || p === "/api/delete")) {
      const { c, id, data, merge, origin } = await jsonBody(req);
      if (!okName(c) || !okName(id)) return send(res, 400, { error: "invalid-argument" });
      if (!canWrite(u, c, id)) return send(res, 403, { error: "permission-denied" });
      if (p !== "/api/delete" && !isObj(data)) return send(res, 400, { error: "invalid-argument" });
      const kind = p === "/api/delete" ? "del" : p === "/api/update" ? "update" : merge ? "merge" : "set";
      const r = await writeDoc(kind, c, id, data, origin);
      return r.status === 200 ? send(res, 200, { ok: true }) : send(res, r.status, { error: r.error });
    }
    if (req.method === "POST" && p === "/api/acquire") {
      const { c, id, holder, ttlMs } = await jsonBody(req);
      if (!okName(c) || !okName(id)) return send(res, 400, { error: "invalid-argument" });
      if (!canWrite(u, c, id)) return send(res, 403, { error: "permission-denied" });
      return send(res, 200, { acquired: acquire(c, id, String(holder || u.uid), ttlMs) });
    }
    if (req.method === "POST" && p === "/api/profiles") {
      if (!u.owner) return send(res, 403, { error: "permission-denied" });
      const { ids } = await jsonBody(req);
      const want = new Set(Array.isArray(ids) ? ids.map(String) : []);
      const out = {};
      for (const [email, x] of Object.entries(users)) if (want.has(x.uid)) out[x.uid] = { name: x.name || "", email };
      return send(res, 200, out);
    }
    if (req.method === "POST" && p === "/api/assets") {
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      const buf = await body(req);
      const id = "local/" + Date.now() + "-" + newId(8) + "." + extOf(req.headers["content-type"]);
      fs.writeFileSync(assetFile(id), buf);
      return send(res, 200, { id });
    }
    if (req.method === "POST" && p === "/api/assets/delete") {
      if (!u.owner) return send(res, 403, { error: "permission-denied" });
      const file = assetFile((await jsonBody(req)).id);
      if (file && fs.existsSync(file)) fs.unlinkSync(file);
      return send(res, 200, { ok: true });
    }
    if (req.method === "GET" && p.startsWith("/_blob/")) {
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      let id; try { id = decodeURIComponent(p.slice(7)); } catch { id = ""; }
      const file = id.startsWith("local/") ? assetFile(id) : legacyFile(id);
      if (!file || !fs.existsSync(file)) return send(res, 404, { error: "not_found" });
      res.writeHead(200, { "Content-Type": MIME[file.split(".").pop()] || "application/octet-stream", "Cache-Control": "private, max-age=86400" });
      return fs.createReadStream(file).pipe(res);
    }
    send(res, 404, { error: "not_found" });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: "server_error" });
  }
});
// Trên hosting (Hostinger) cổng/socket do biến PORT cấp: lắng nghe đúng giá trị đó, không gắn host từ config.json.
const listenArgs = process.env.PORT ? (process.env.HOST ? [process.env.PORT, process.env.HOST] : [process.env.PORT]) : [PORT, HOST];
/* ---------- sao lưu tự động (NFR-06): khi khởi động nếu bản mới nhất quá 24 giờ, rồi 02:00 giờ VN mỗi ngày ---------- */
const BACKUP_DIR = path.join(DATA, "backups");
function runBackup() {
  try {
    const f = writeBackup(BACKUP_DIR, db);
    const removed = pruneBackups(BACKUP_DIR, 14);
    console.log("Đã sao lưu:", path.basename(f), removed.length ? `(xóa ${removed.length} bản cũ)` : "");
  } catch (e) { console.error("Sao lưu lỗi:", e.message); }
}
if (Date.now() - latestBackupAt(BACKUP_DIR) > 24 * 3600 * 1000) setImmediate(runBackup);
(function schedule() { setTimeout(() => { runBackup(); schedule(); }, msUntilNext2am()).unref(); })();

server.listen(...listenArgs, () => {
  console.log(`Kamyhome đang chạy: ${listenArgs.join(" ")}${NO_AUTH ? " (bản demo, không đăng nhập)" : ""}`);
  console.log(`Nơi lưu: ${store.kind}; ảnh ở: ${ASSET_DIR}`);
});
