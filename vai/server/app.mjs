/*
 * Kamy vải – server chạy trên máy (thay cho claude.ai), không cần cài thêm gói npm.
 * - Phục vụ ../web/: trang khung web/index.html (tự chèn <script src="/kamy-shim.js"> trước /app.js), /app.css,
 *   /app.js (web/js/*.js ghép thành một khối) và file tĩnh khác trong web/.
 * - Dữ liệu: MySQL (store.mjs) hoặc file JSON; ảnh, sao lưu hằng ngày: KAMY_DATA_DIR (trên máy: local/data).
 * - Đồng bộ thời gian thực qua Server-Sent Events (/api/events).
 * - Phân quyền, PIN: quyen.mjs.
 * Chạy:  npm start   (cổng trong config.json, đổi bằng biến PORT). Cấu hình: cau-hinh.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { dataDirOf, openStore } from "./cau-hinh.mjs";
import { startDaily } from "./sao-luu.mjs";
import { makeLimiter } from "./gioi-han.mjs";
import { fabRules, rightsOf, canWriteDoc, needsPin, trCancels, voidSteps, slipLack, dupCode, dupName } from "./quyen.mjs";
import { intoClosed, holdBroken, badData } from "./an-toan.mjs";
import { makeDeliv, selfDeliv, delivForm, stepDeliv, closeDeliv, freeCrew, delivOpen, workView, delivNews } from "./giao.mjs";
import { planCut, stepCut, cancelCut, reviveCut, finishCut, freeCutter, cutOpen, sameCut, cutView } from "./cat.mjs";
import { stockView, isFabImg } from "./xem-kho.mjs";
import { suaGia } from "./gia-nhap.mjs";
import { USERNAME, cleanUsername, cleanRights, checkInput, checkPassword, canManage, needsEmail, isMemberRole, hasAccounts, isWorker as workerRole, newPassword, samePassword, adminFromEnv } from "./tai-khoan.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_HTML = path.join(HERE, "..", "web", "index.html");
// Mã nguồn giao diện (CSS, JS, ảnh). Tính theo vị trí file server, không theo thư mục đang chạy.
const WEB_DIR = path.join(HERE, "..", "web");
// Chỉ phục vụ tên file phẳng trong web/ (không thư mục con, không "..").
const STATIC_NAME = /^[a-z0-9][a-z0-9_.-]*\.(css|js|png|svg|ico|webmanifest)$/i;
const STATIC_TYPE = { css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", png: "image/png", svg: "image/svg+xml", ico: "image/x-icon", webmanifest: "application/manifest+json" };
const SHIM = path.join(HERE, "kamy-shim.js");

/**
 * Dựng app Kamy vải. Chạy riêng: server.mjs. Gắn vào Kamyhome (CR-037): local/vai.mjs của Kamyhome gọi, truyền `host`.
 * @param {object} CFG cấu hình (cau-hinh.mjs)
 * @param {object|null} host tài khoản, phiên do Kamyhome giữ: { base: "/vai", who(req), get(uid), list(), sid(req) };
 *   luong (tùy chọn): luật chấm công, lương của Kamyhome (CR-079, local/luongvai.mjs) { step, lock, hide, migrate, js() }; không có thì app giữ bảng lương cũ;
 *   ba hàm đầu trả tài khoản { uid, username, name, email, role, locked, at, by }, null khi không được vào Bán vải.
 */
export async function taoApp(CFG, host = null) {
const NO_AUTH = CFG.auth === "none";
const LUONG = host?.luong || null;
const DATA = dataDirOf(CFG);
const ASSET_DIR = path.join(DATA, "assets");
fs.mkdirSync(ASSET_DIR, { recursive: true });

/* ---------- nơi lưu: MySQL (mặc định) hoặc file JSON ---------- */
const store = await openStore(CFG);
let state;
for (let i = 1; ; i++) {
  try { state = await store.init(); break; }
  catch (e) {
    if (!host && i >= 30) throw new Error("Không kết nối được nơi lưu dữ liệu: " + e.message);
    console.log(`Đang chờ MySQL... (${e.code || e.message})`);
    await new Promise((r) => setTimeout(r, host ? Math.min(i * 2000, 60e3) : 2000));
  }
}

/* ---------- tài khoản & phiên ---------- */
const accounts = state.accounts; // uid -> { uid, username, name, email, role, locked, salt, hash, at, by }
const accountOf = (uid) => (host ? host.get(uid) : Object.hasOwn(accounts, uid) ? accounts[uid] : null);
const allAccounts = () => (host ? host.list() : Object.values(accounts));
const byUsername = (name) => Object.values(accounts).find((a) => a.username === name);
const SESSION_DAYS = 180;
const sessions = state.sessions; // token -> { uid, at }
const loginLimit = makeLimiter(); // 5 lần sai / 15 phút với cùng tên tài khoản từ cùng địa chỉ → khóa cặp đó 15 phút
const nameLimit = makeLimiter({ max: 50 }); // 50 lần sai từ mọi địa chỉ → khóa tài khoản với địa chỉ chưa từng vào đúng
const knownFrom = new Set(); // "tên|địa chỉ" đã đăng nhập đúng: người lạ đoán mò không khóa được chủ
/** Tên đăng nhập đổi chủ (tạo, đổi tên, xóa): bỏ số lần sai và địa chỉ quen của người giữ tên trước. */
function forgetName(name) {
  loginLimit.resetPrefix(name + "|");
  nameLimit.reset(name);
  for (const k of knownFrom) if (k.startsWith(name + "|")) knownFrom.delete(k);
}
// Sau proxy của hosting, địa chỉ thật là mục CUỐI của X-Forwarded-For (các mục trước do người gọi tự khai được).
function ipOf(req) {
  const peer = (req.socket.remoteAddress || "").replace(/^::ffff:/, "");
  const local = !peer || peer === "::1" || /^(127|10)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(peer);
  return (local && String(req.headers["x-forwarded-for"] || "").split(",").pop().trim()) || peer;
}
const lockedMsg = (ms) => `Đăng nhập sai quá nhiều lần. Thử lại sau ${Math.ceil(ms / 60e3)} phút.`;
const NOBODY = newPassword("khong-ai-dung"); // tên lạ vẫn băm một lần: thời gian trả lời như tên có thật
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
const userOf = (a) => ({ uid: a.uid, username: a.username, name: a.name || a.username, role: a.role, admin: a.role === "admin", owner: hasAccounts(a.role) || a.role === "manager", accounts: hasAccounts(a.role) });
const tokenOf = (req) => (host ? host.sid(req) : cookieOf(req, "kamy_sid"));
const DEMO = userOf({ uid: "demo-owner", username: "demo", name: "Demo", role: "admin" });
function userByUid(uid) {
  if (NO_AUTH) return DEMO;
  const a = accountOf(uid);
  return a && !a.locked ? userOf(a) : null;
}
function who(req) {
  if (NO_AUTH) return DEMO;
  if (host) { const a = host.who(req); return a && !a.locked ? userOf(a) : null; }
  const tok = cookieOf(req, "kamy_sid"), s = Object.hasOwn(sessions, tok) ? sessions[tok] : null;
  return s && Date.now() - s.at <= SESSION_DAYS * 864e5 ? userByUid(s.uid) : null;
}
if (!NO_AUTH && !host) {
  const { account, reset, error, warn } = adminFromEnv(accounts, CFG.admin, () => newId(28));
  if (error) { await store.close(); throw new Error(error + ". Server không chạy."); }
  if (warn) console.warn(warn);
  if (account) {
    await store.saveAccount(account, reset ? "" : undefined);
    accounts[account.uid] = account;
    if (reset) {
      for (const [t, x] of Object.entries(sessions)) if (x.uid === account.uid) delete sessions[t];
      console.log("Đã đặt lại mật khẩu admin. Bỏ KAMY_ADMIN_RESET rồi chạy lại.");
    }
  }
}

/* ---------- dữ liệu ---------- */
const SAFE = /^[A-Za-z0-9_\-@.+]{1,200}$/;
const okName = (s) => typeof s === "string" && SAFE.test(s) && s !== "." && s !== ".." && s !== "prototype" && !(s in Object.prototype);
const db = state.docs; // bảng -> { id: data }
// Hằng ngày: sao lưu ra file, dọn lịch sử và phiên quá hạn.
startDaily(path.join(DATA, "backup"), state, () => store.purge(SESSION_DAYS));
if (CFG.prod && !db.settings?.shop?.liqh) console.warn("Cửa hàng đang dùng mật mã (PIN) mặc định: chủ vào Cài đặt đổi ngay.");

const isMember = (u) => rightsOf(db, u).member;
// Thành viên đọc được mọi bảng. Tài khoản (email, mật khẩu đã băm) không nằm trong db nên không gửi kèm.
const canRead = isMember;
// Quyền ghi theo vai và quyền chi tiết (server/quyen.mjs), đọc lại mỗi lần ghi (applyOps).

/* ---------- ghi: từng gói một, kiểm phiên bản, trọn gói ---------- */
// Mỗi lần ghi một bản ghi tăng phiên bản (tăng dần qua các lần khởi động). Trình duyệt gửi kèm phiên bản nó đang thấy (base);
// khác với server nghĩa là máy khác vừa đổi → 409, không ghi gì. Bản ghi chưa đổi từ lúc khởi động dùng mốc START.
const START = Date.now() * 1000;
let seq = START;
const versions = new Map(); // "bảng/id" -> phiên bản; giữ cả bản ghi đã xóa
const verOf = (key) => versions.get(key) ?? START;
const versionsFor = (u) => ({ start: START, docs: canRead(u) ? Object.fromEntries(versions) : {} });
const isObj = (d) => !!d && typeof d === "object" && !Array.isArray(d);
let turn = Promise.resolve();
/** Ghi một gói lệnh { type: "set"|"del", c, id, data?, base? }: tất cả hoặc không lệnh nào. Trả { status, ...nội dung trả lời }. */
const writeOps = (req, ops, origin, sent) => inTurn(async () => {
  const u = who(req); // đọc lại khi tới lượt: người gửi có thể vừa bị khóa hoặc đổi vai trong lúc nội dung đang tới
  if (!u) return EXPIRED;
  if (!sent) return applyOps(u, ops, origin);
  // Gói có mã (LT-009): trả lời bị rớt giữa đường thì máy gửi lại đúng mã đó, server trả lời như lần đầu, không ghi lần hai.
  const key = u.uid + "/" + sent.rid, old = batches.get(key);
  if (old) return old.none && !sent.check ? { status: 409, error: "conflict" } : old;
  // Server khởi động lại thì quên mã gói; gói đã vào nếu bản ghi mới của nó đã có.
  if ((sent.again || sent.check) && sent.probe && isMember(u) && db[sent.probe[0]]?.[sent.probe[1]]) return { status: 200, ok: true };
  const r = sent.check ? { status: 200, none: true } : await applyOps(u, ops, origin); // hỏi mà gói chưa tới: bỏ gói đó, có đến muộn cũng không ghi
  if (r.ok || r.none) { batches.set(key, r); if (batches.size > 5000) batches.delete(batches.keys().next().value); }
  return r;
});
const batches = new Map(); // "uid/mã gói" -> trả lời đã gửi
const EXPIRED = { status: 401, error: "session_expired" };
/** Mọi thay đổi (dữ liệu, tài khoản) chạy lần lượt. */
function inTurn(fn) {
  const p = turn.then(fn);
  turn = p.catch(() => {});
  return p;
}
const FAB_TABLES = new Set(["fabrics", "rolls", "moves", "holds", "deliv"]);
const crewOf = (role) => Object.fromEntries(allAccounts().filter((a) => a.role === role && !a.locked).map((a) => [a.uid, a.name || a.username]));
/** Dữ liệu cho luật đơn bàn giao (server/giao.mjs). */
const delivCtx = (id) => ({
  id, now: Date.now(), moveId: newId(), rolls: db.rolls || {}, fabrics: db.fabrics, partners: db.partners,
  places: { "": "Cửa hàng chính", ...Object.fromEntries((db.settings?.branches?.list || []).map((b) => [b.id, b.name])) },
  crew: crewOf("shipper"),
  taken: (no) => ["moves", "deliv"].some((c) => Object.values(db[c] || {}).some((d) => d.no === no)),
});
const delivWho = (u) => ({ uid: u.uid, name: u.name, owner: u.owner, worker: u.role === "shipper" });
const set = (c, id, data) => ({ type: "set", c, id, data });
/** Tin nhắn nhóm: tên, vai, giờ do server ghi. */
const chatOf = (u, text, more) => ({ text, by: u.name, byId: u.uid, role: u.role, at: Date.now(), ...more });
const newsOf = (u, id, deliv, partners = db.partners) => { const t = delivNews(deliv, { ...db, partners }); return t ? [set("chat", newId(), chatOf(u, t, { deliv: id, auto: 1 }))] : []; };
/* ---------- việc cắt (CR-004, server/cat.mjs) ---------- */
const cutWho = (u) => ({ uid: u.uid, name: u.name, owner: u.owner, cutter: u.role === "cutter" });
const cutCtx = () => ({ now: Date.now(), crew: crewOf("cutter") });
/** Phiếu `id` (đã hủy) có gốc từ một đơn bàn giao không, kể cả qua nhiều lần sửa. */
function fromDeliv(id) {
  for (let i = 0; id && i < 50; i++) {
    if (db.voids?.[id]?.m?.deliv) return true;
    id = Object.keys(db.voids || {}).find((k) => db.voids[k].repId === id);
  }
  return false;
}
/**
 * Việc cắt đi theo các lệnh ghi đơn, phiếu trong `list`: lập, sửa, bỏ, khôi phục, coi như xong. Trả { error } hoặc { ops }.
 * @param raw khóa "bảng/id" admin ghi nguyên bản (khôi phục sao lưu): bỏ qua @param back id phiếu đang khôi phục @param picks id -> { to, note }
 */
function cutOps(u, list, { raw = new Set(), back = new Set(), picks = new Map() } = {}) {
  const who = cutWho(u), c = cutCtx(), ops = [], put = (id, cut) => { if (cut) ops.push(set("cutjobs", id, cut)); };
  const plan = (o, src, prev) => {
    const { error, cut } = planCut({ src, no: o.data.no, br: o.data.br, lines: o.data.lines }, prev, picks.get(o.id), who, c);
    if (!error) put(o.id, cut);
    return error;
  };
  for (const o of list) {
    if (!["deliv", "moves"].includes(o.c) || raw.has(o.c + "/" + o.id)) continue;
    const j = db.cutjobs?.[o.id], prev = db[o.c]?.[o.id], d = o.data, live = j && j.st !== "cancel";
    const drop = () => { if (live) put(o.id, cancelCut(j, who, c.now)); }, finish = () => { if (cutOpen(j)) put(o.id, finishCut(j, who, c.now)); };
    // Hàng có từ trước khi có việc cắt: phần cắt không đổi thì không sinh việc, trừ khi chủ shop chọn người cắt.
    const cu = (lines) => sameCut(lines, d.lines) && !picks.get(o.id)?.to;
    let error;
    if (o.type === "del") drop();
    else if (o.c === "deliv") {
      if (d.st === "cancel") drop();
      else if (d.st === "done") finish();
      else if (prev && !j && cu(prev.lines)) continue;
      // Đơn tự giao: hàng đã đi, bị trả lại để sửa số thì cũng không cần cắt.
      else if (!j && d.hist?.some((h) => h.act === "self") && !picks.get(o.id)?.to) continue;
      else if (d.st === "wait" && (!prev || picks.has(o.id) || !sameCut(prev.lines, d.lines))) error = plan(o, "deliv", j);
    } else if (d.deliv || !["out", "tr"].includes(d.type)) continue;
    else if (back.has(o.id)) { if (j?.st === "cancel") put(o.id, reviveCut(j, who, c)); }
    else if (d.type === "tr" && prev) { if (["recv", "done"].includes(d.st)) finish(); else if (["rej", "cx"].includes(d.st)) drop(); }
    else if (!prev || picks.has(o.id) || !sameCut(prev.lines, d.lines)) {
      const thay = prev ? null : list.find((x) => x.c === "voids" && x.type === "set" && x.data.repId === o.id), old = thay?.id; // phiếu bị phiếu này thay
      if (!j && !db.cutjobs?.[old] && (prev || thay) && cu((prev || thay.data.m)?.lines)) continue;
      if (!(old && fromDeliv(old))) error = plan(o, "move", j || db.cutjobs?.[old]);
    }
    if (error) return { error };
  }
  return { ops };
}
/** Một bước của việc cắt: bắt đầu, xong, đổi người, mở lại. */
async function cutStep(u, id, b) {
  if (u.role !== "cutter" && !isMember(u)) return { status: 403, error: "permission-denied" };
  const j = db.cutjobs?.[id], d = db.deliv?.[id], m = db.moves?.[id];
  const gone = j?.src === "deliv" ? !["wait", "ask"].includes(d?.st) : !m || (m.type === "tr" && m.st !== "wait");
  // Số cắt thật không quá số còn của cây; phiếu lập thẳng đã trừ kho phần này rồi thì cộng lại.
  const avail = {};
  for (const l of j?.lines || []) for (const x of l.cuts) avail[x.roll] = (avail[x.roll] ?? (+db.rolls?.[x.roll]?.left || 0)) + (j.src === "move" ? x.qty : 0);
  const { error, cut } = stepCut(j, b.act, b, cutWho(u), { ...cutCtx(), gone, avail });
  if (error) return { status: { "permission-denied": 403, conflict: 409 }[error] || 400, error };
  const { status, error: bad, ok } = await commit(u, [set("cutjobs", id, cut)]);
  return { status, error: bad, ok };
}
/** Người giao, người bán hàng tự giao: lập đơn đã giao, trừ kho; người giao gõ tên khách mới thì tạo khách, tất cả trong một gói. */
async function selfStep(u, id, b) {
  if (["deliv", "moves", "voids"].some((t) => db[t]?.[id])) return { status: 409, error: "conflict" };
  const c = delivCtx(id), who = { ...delivWho(u), seller: !u.owner && !!rightsOf(db, u).rights.b_out }, more = [];
  let partner = b.partner;
  if (who.worker && !partner && typeof b.newName === "string") {
    const name = b.newName.trim().replace(/\s+/g, " ").slice(0, 120), str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
    if (!/[\p{L}\p{N}]/u.test(name)) return { status: 400, error: "giao-to" };
    const p = { kind: "customer", name, phone: str(b.phone, 40), addr: str(b.addr, 300), note: "", at: Date.now(), ...(str(b.br, 200) ? { br: str(b.br, 200) } : {}) };
    partner = newId();
    if (dupName(partner, p, undefined, db.partners)) return { status: 409, error: "dup-name" };
    c.partners = { ...c.partners, [partner]: p };
    more.push(set("partners", partner, p));
  }
  if ((Array.isArray(b.lines) ? b.lines : []).some((l) => typeof l?.fab === "string" && db.fabrics?.[l.fab]?.off)) return { status: 409, error: "giao-stock" };
  const { error, deliv, rolls } = selfDeliv(undefined, { ...b, partner }, who, c);
  if (error) return { status: { "permission-denied": 403, conflict: 409, "giao-stock": 409 }[error] || 400, error };
  // Lấn hàng đang giữ (CR-041): nhân viên bán hàng cần mật mã. Người giao đã cầm hàng đi, chủ shop xét lúc chốt đơn.
  if (!who.worker && !u.admin && !(pinUntil.get(u.uid) > Date.now()) && holdBroken([set("deliv", id, { ...deliv, st: "wait" })], db, db, new Set())) return { status: 403, error: "held-stock" };
  const { status, error: bad, ok } = await commit(u, [...more, set("deliv", id, deliv), ...Object.entries(rolls).map(([k, r]) => set("rolls", k, r)), ...(more.length ? [set("logs", newId(), { act: "edit", what: `Thêm khách ${c.partners[partner].name} khi lập đơn ${deliv.no}`, ref: partner, at: Date.now(), by: u.name })] : []), ...newsOf(u, id, deliv, c.partners)]);
  return { status, error: bad, ok };
}
/** Một bước của đơn bàn giao: đơn, kho, phiếu chuyển, cước ghi cùng lúc. */
async function delivStep(u, id, b) {
  if (u.role !== "shipper" && !isMember(u)) return { status: 403, error: "permission-denied" };
  if (b.act === "self") return selfStep(u, id, b);
  if (b.act === "sent" && u.role === "shipper" && db.deliv?.[id]?.who === u.uid && cutOpen(db.cutjobs?.[id])) return { status: 409, error: "giao-cut" };
  const c = delivCtx(id), { error, lack, deliv, rolls, move, expense } = stepDeliv(db.deliv?.[id], b.act, b, delivWho(u), c);
  if (error) return { status: { "permission-denied": 403, conflict: 409, "giao-stock": 409 }[error] || 400, error, lack };
  const { status, error: bad, ok } = await commit(u, [set("deliv", id, deliv), ...(cutOps(u, [set("deliv", id, deliv)]).ops || []), ...Object.entries(rolls || {}).map(([k, r]) => set("rolls", k, r)), ...(move ? [set("moves", c.moveId, move)] : []), ...(expense ? [set("expenses", newId(), expense)] : []), ...newsOf(u, id, deliv)]);
  return { status, error: bad, ok };
}
/* ---------- dọn tin nhắn nhóm (CR-020) ---------- */
const KEEP = [0, 1, 3, 7, 30, 90]; // số ngày giữ tin, 0 = không tự xóa
const TU_DONG = { uid: "", username: "", name: "Tự động" };
/** Xóa từng đợt để một gói không quá dài. Chỉ đụng bảng chat. */
async function dropChat(u, ids) {
  for (let i = 0; i < ids.length; i += 500) {
    const r = await commit(u, ids.slice(i, i + 500).map((id) => ({ type: "del", c: "chat", id })));
    if (!r.ok) return r;
  }
  return { status: 200, ok: true };
}
/** Tin cũ hơn hạn chủ shop đặt. */
function purgeChat() {
  const keep = db.settings?.chat?.keep;
  if (!KEEP.includes(keep) || !keep) return { status: 200, ok: true };
  const min = Date.now() - keep * 864e5;
  return dropChat(TU_DONG, Object.entries(db.chat || {}).filter(([, m]) => !(m.at >= min)).map(([id]) => id));
}
async function chatClean(u, b) {
  if (!u.owner) return { status: 403, error: "permission-denied" };
  const log = (what) => set("logs", newId(), { act: "chat", what, ref: "", at: Date.now(), by: u.name });
  if (b.act === "all") {
    const ids = Object.keys(db.chat || {}), r = await dropChat(u, ids);
    return r.ok && ids.length ? commit(u, [log(`Xóa hết ${ids.length} tin nhắn nhóm`)]).then(({ status, error, ok }) => ({ status, error, ok })) : { status: r.status, error: r.error, ok: r.ok };
  }
  if (b.act !== "keep" || !KEEP.includes(b.days)) return { status: 400, error: "invalid-argument" };
  const r = await commit(u, [set("settings", "chat", { keep: b.days, at: Date.now(), by: u.name }), log(b.days ? `Tự xóa tin nhắn nhóm sau ${b.days} ngày` : "Tắt tự xóa tin nhắn nhóm")]);
  if (!r.ok) return r;
  const { status, error, ok } = await purgeChat();
  return { status, error, ok };
}
const freeOps = (u, uid) => [...freeCrew(db.deliv, uid, u.name, Date.now()).map((x) => set("deliv", x.id, x.deliv)), ...freeCutter(db.cutjobs, uid, u.name, Date.now()).map((x) => set("cutjobs", x.id, x.cut))];
async function applyOps(u, ops, origin) {
  const w = rightsOf(db, u), pin = w.admin || pinUntil.get(u.uid) > Date.now();
  const now = new Map(), list = []; // now: bản ghi sau các lệnh đứng trước trong gói
  // Đơn chuyển được chốt hủy trong gói này: phí vận chuyển ghi kèm (cùng move) được xóa theo, như một phần của bước chốt.
  const trDrop = new Set(ops.filter((o) => o.c === "moves" && o.type !== "del" && trCancels(o.data, db.moves?.[o.id])).map((o) => o.id));
  const { keep, back, swap } = voidSteps(ops, db); // cất, khôi phục phiếu đã hủy (CR-015)
  const closing = []; // đơn bàn giao được chốt trong gói này (CR-019)
  const closes = (o) => o.c === "deliv" && o.type !== "del" && o.data.st === "done" && ops.some((x) => x.c === "moves" && x.type !== "del" && x.id === o.data.move);
  const d = {}; // bản server đặt lại, trả cho máy vừa gửi
  const extra = []; // lệnh server tự thêm: nhật ký, dòng tin của đơn
  const picks = new Map(); // người cắt, lời dặn chọn lúc lập đơn, phiếu: gửi kèm ở trường `cut`, không lưu trong đơn, phiếu
  for (const o of ops) {
    const { c, id } = o, key = c + "/" + id, del = o.type === "del";
    if (o.base !== undefined && !now.has(key) && o.base !== verOf(key)) return { status: 409, error: "conflict" };
    const prev = now.has(key) ? now.get(key) : db[c]?.[id];
    let data = del ? undefined : o.data;
    if (LUONG && !(o.raw && w.admin)) {
      // Chấm công, lương (CR-079): chỉ ghi qua /api/luong; người bị giấu số lương không ghi đè được bản đầy đủ.
      if (c === "emps" || c === "attend" || (c === "settings" && id === "luong") || (prev && w.member && LUONG.hide(w, c, id, prev) !== prev)) return { status: 403, error: "permission-denied" };
      const khoa = c === "expenses" ? LUONG.lock(db, { type: o.type, id, data }) : "";
      if (khoa) return { status: 409, error: khoa };
      if (!del && c === "settings" && id === "costs" && prev?.staffMv && isObj(data)) data = { ...data, staffMv: prev.staffMv };
    }
    if (!del && badData(c, data)) return { status: 400, error: "invalid-argument" };
    if (!del && !o.raw && (c === "deliv" || c === "moves") && isObj(data.cut)) {
      const { cut, ...rest } = data;
      data = d[list.length] = rest;
      picks.set(id, { ...(typeof cut.to === "string" ? { to: cut.to } : {}), ...(typeof cut.note === "string" ? { note: cut.note } : {}) });
    }
    // Đơn và phiếu dùng chung mã với việc cắt: hai bên không được trùng mã nhau.
    if (!del && !o.raw && !prev && (c === "deliv" || c === "moves")) for (const t of c === "deliv" ? ["moves", "voids"] : ["deliv"]) if (now.has(t + "/" + id) ? now.get(t + "/" + id) : db[t]?.[id]) return { status: 409, error: "conflict" };
    if (c === "moves" && prev && picks.has(id) && !w.rights.b_out) return { status: 403, error: "permission-denied" };
    const free = del && w.member && trDrop.has(prev?.move) && (c === "expenses" || (c === "payments" && prev.exp));
    // Người được nhập, trả NCC ghi được chi phí vận chuyển đi cùng đúng phiếu trả NCC mới trong gói (CR-022).
    const rsFee = !del && !prev && c === "expenses" && data?.cat === "ship" && data.amount > 0 && w.rights.n_in && !db.moves?.[data.move]
      && ops.some((x) => x.c === "moves" && x.type !== "del" && x.id === data.move && x.data?.type === "rs" && x.data.lines?.length && (x.data.br || "") === (data.br || ""))
      && ops.filter((x) => x.c === "expenses" && x.data?.move === data.move).length === 1;
    // Khôi phục: cần quyền hủy phiếu và mật mã; phiếu dựng lại đúng bản đã cất nên không kiểm lại quyền lập phiếu, tên, giá.
    const revive = (c === "moves" || c === "voids") && back.has(id), mark = c === "voids" && !del && (keep.has(id) || swap.has(id));
    if (revive && !w.rights.d_cancel) return { status: 403, error: "permission-denied" };
    if (!free && !rsFee && !revive && !(mark && w.member) && !(o.raw && w.admin && (c === "chat" || c === "cutjobs")) && !canWriteDoc(w, c, id, data, prev, del, db.rolls)) return { status: 403, error: "permission-denied" };
    // Admin không bị chặn: khôi phục sao lưu ghi lại cả phiếu cũ thiếu tên, thiếu giá.
    if (!w.admin && !del && !revive && slipLack(c, data, prev)) return { status: 400, error: "incomplete" };
    // Bản ghi của bảng c như sẽ có sau các lệnh đứng trước trong gói (hai mẫu cùng mã trong một gói cũng là trùng).
    const seen = () => { const t = { ...db[c] }; for (const [k, v] of now) if (k.startsWith(c + "/")) { if (v === undefined) delete t[k.slice(c.length + 1)]; else t[k.slice(c.length + 1)] = v; } return t; };
    // Phần giữ hàng đã lấy hoặc đã hủy thì máy khác không lấy, không hủy lần nữa (LT-012).
    if (c === "holds" && !del && !(o.raw && w.admin) && prev && prev.status !== "open" && data.status !== "open" && !(prev.status === "done" && data.status === "done" && prev.move === data.move)) return { status: 409, error: "conflict" };
    // Khách, nhà cung cấp còn nợ đầu kỳ thì chưa xóa được (CR-107); nợ từ phiếu đã có luật giữ phiếu ở màn hình.
    if (c === "partners" && del && !(o.raw && w.admin) && (Math.abs(+prev?.ob || 0) >= 1 || Math.abs(+prev?.obCny || 0) > 0.001)) return { status: 409, error: "partner-owes" };
    if (c === "fabrics" && !del && !(o.raw && w.admin) && dupCode(id, data, prev, seen())) return { status: 409, error: "dup-code" };
    if (c === "partners" && !del && !(o.raw && w.admin) && dupName(id, data, prev, seen())) return { status: 409, error: "dup-name" };
    if (!pin && !free && (revive || needsPin(c, data, prev, del, db.rolls))) return { status: 403, error: "pin-required" };
    if (c === "deliv" && !del && !(o.raw && w.admin)) {
      if (closes(o)) closing.push(list.length);
      else {
        const r = makeDeliv(data, prev, delivWho(u), delivCtx(id));
        if (r.error) return { status: ["conflict", "giao-stock"].includes(r.error) ? 409 : 400, error: r.error };
        data = d[list.length] = r.deliv;
      }
    }
    if (c === "chat" && !(o.raw && w.admin)) {
      if (del) { if (prev && prev.byId !== u.uid) extra.push(set("logs", newId(), { act: "chat", what: `Xóa tin nhắn của ${prev.by || "?"}`, ref: id, at: Date.now(), by: u.name })); }
      else {
        const text = typeof data.text === "string" ? data.text.trim() : "";
        if (!text || text.length > 2000) return { status: 400, error: "invalid-argument" };
        data = d[list.length] = chatOf(u, text);
      }
    }
    // Phiếu mang mã đơn bàn giao chỉ có khi chốt đơn đó trong cùng gói, hoặc khôi phục đúng phiếu đã hủy.
    if (c === "moves" && !del && !revive && !(o.raw && w.admin) && (data.deliv || "") !== (prev?.deliv || "")
      && !(!prev && ops.some((x) => x.id === data.deliv && closes(x) && x.data.move === id))) return { status: 409, error: "conflict" };
    // Trình duyệt không có mã băm PIN nên lưu thông tin cửa hàng thiếu trường này: giữ mã cũ.
    if (!del && c === "settings" && id === "shop" && data.liqh === undefined && prev?.liqh) data = { ...data, liqh: prev.liqh };
    now.set(key, data);
    list.push({ type: o.type, c, id, data });
  }
  for (const i of closing) {
    const { id, data } = list[i], r = closeDeliv(db.deliv?.[id], data.move, now.get("moves/" + data.move), delivWho(u), { ...delivCtx(id), after: (k) => (now.has("rolls/" + k) ? now.get("rolls/" + k) : db.rolls?.[k]) });
    if (r.error) return { status: { "permission-denied": 403, conflict: 409 }[r.error] || 400, error: r.error };
    now.set("deliv/" + id, (list[i].data = d[i] = r.deliv));
  }
  const after = () => { // dữ liệu sau cả gói
    const post = { ...db };
    for (const { c, id } of list) {
      if (post[c] === db[c]) post[c] = { ...db[c] };
      const v = now.get(c + "/" + id);
      if (v === undefined) delete post[c][id]; else post[c][id] = v;
    }
    return post;
  };
  // Ghi lùi vào ngày đã chốt, bán lấn hàng đang giữ (CR-041): cần mật mã.
  if (!pin) {
    if (intoClosed(list, db, swap, Date.now())) return { status: 403, error: "closed-day" };
    if (list.some((o) => o.c === "moves" || o.c === "deliv") && holdBroken(list, db, after(), back)) return { status: 403, error: "held-stock" };
  }
  // Mã vải (CR-017): xét trên dữ liệu sau cả gói. Admin khôi phục sao lưu, xóa toàn bộ (raw) thì ghi đúng như gửi lên.
  const chk = w.admin ? ops.filter((o) => !o.raw) : ops;
  if (chk.some((o) => FAB_TABLES.has(o.c))) {
    const post = after();
    const { error, open } = fabRules(chk, db, post, back);
    if (error) return { status: 409, error };
    // Hàng quay về mã đã dừng: tự kinh doanh lại, cùng gói, không cần thêm quyền hay mật mã.
    for (const id of open) {
      const { off, offBy, ...f } = post.fabrics[id];
      list.push({ type: "set", c: "fabrics", id, data: f }, { type: "set", c: "logs", id: newId(), data: { act: "fabopen", what: `Mã ${f.code}${f.name ? " " + f.name : ""} tự kinh doanh lại vì có hàng trở về`, ref: id, at: Date.now(), by: u.name } });
    }
  }
  for (const o of ops) if (o.c === "deliv" && o.type !== "del" && !(o.raw && w.admin)) extra.push(...newsOf(u, o.id, now.get("deliv/" + o.id)));
  const cuts = cutOps(u, list, { back, picks, raw: new Set(w.admin ? ops.filter((o) => o.raw).map((o) => o.c + "/" + o.id) : []) });
  if (cuts.error) return { status: cuts.error === "permission-denied" ? 403 : 400, error: cuts.error };
  list.push(...cuts.ops, ...extra);
  const r = await commit(u, list, origin);
  if (r.ok && LUONG && ops.some((o) => o.raw)) luongSau(); // khôi phục bản sao lưu cũ: chuyển danh sách lương
  return r.ok && Object.keys(d).length ? { ...r, d } : r;
}
/** Sửa giá phiếu nhập đã có cây bán (CR-117): giá vốn các phiếu đã dùng cây tính lại cùng một gói. `b.thu`: chỉ tính, không ghi. */
async function giaNhap(u, b) {
  const w = rightsOf(db, u);
  if (!w.member || !w.rights.n_in || !w.rights.d_cancel) return { status: 403, error: "permission-denied" };
  if (!okName(b.id)) return { status: 400, error: "invalid-argument" };
  const { error, ops, tom } = suaGia(db, b.id, b);
  if (error) return { status: error === "invalid-argument" ? 400 : 409, error };
  const { lai, ton, ...it } = tom, ra = w.rights.k_cost ? tom : it; // lãi, vốn chỉ trả cho người xem được giá vốn
  if (b.thu) return { status: 200, ok: true, tom: ra };
  if (!w.admin && !(pinUntil.get(u.uid) > Date.now())) return { status: 403, error: "pin-required" };
  const m = db.moves[b.id], so = (n) => Math.round(n).toLocaleString("vi-VN"), what = `Sửa giá phiếu nhập ${m.no} · ${tom.gia.map((x) => `${db.fabrics?.[x.fab]?.code || "?"} ${so(x.cu)} → ${so(x.moi)} đ`).join(", ")} · tiền phiếu ${so(+m.total || 0)} → ${so(ops[0].data.total)} đ${tom.phieu ? ` · tính lại giá vốn ${tom.phieu} phiếu bán` : ""}`;
  const r = await commit(u, [...ops, set("logs", newId(), { act: "edit", what, ref: b.id, at: Date.now(), by: u.name })]);
  return r.ok ? { status: 200, ok: true, tom: ra } : { status: r.status, error: r.error };
}
/* ---------- chấm công, lương (CR-079): luật do Kamyhome truyền vào ---------- */
async function luongApi(u, b) {
  const w = rightsOf(db, u);
  if (!w.member) return { status: 403, error: "permission-denied" };
  const r = LUONG.step(db, b, { uid: u.uid, name: u.name, cong: w.rights.l_cong || w.rights.e_edit, luong: w.rights.e_edit, place: "*" }, Date.now(), newId());
  if (!r.ops) return { status: r.status, error: r.error };
  if (!r.ops.length) return { status: 200, ok: true, ...(r.done ? { done: true } : {}) };
  // Đổi số đã có ở khu vực lương thì ai cũng phải qua mật mã, kể cả admin; mỗi lần nhập dùng cho một lần sửa.
  const pin = r.need || intoClosed(r.ops, db, new Map(), Date.now());
  if (pin && !(pinUntil.get(u.uid) > Date.now())) return { status: 428, error: "pin-required" };
  const { status, error, ok } = await commit(u, r.ops);
  if (ok && pin) pinUntil.delete(u.uid);
  return { status, error, ok, ...(r.id ? { id: r.id } : {}) };
}
const luongMoi = () => inTurn(async () => { const ops = LUONG.migrate(db, Date.now(), newId); return ops.length ? commit({ uid: "", name: "Tự động" }, ops) : { ok: true }; }).catch((e) => console.error("Chưa chuyển được danh sách lương:", e.message));
let luongCho = null;
function luongSau() { clearTimeout(luongCho); luongCho = setTimeout(luongMoi, 3000); luongCho.unref(); }
/** Ghi một gói đã kiểm quyền. */
async function commit(u, list, origin) {
  // Ghi xuống nơi lưu trước, thành công mới cập nhật bộ nhớ và báo cho các máy.
  try { await store.apply(list, u); }
  catch (e) { console.error("Lỗi ghi DB:", e.message); return { status: 503, error: "unavailable" }; }
  for (const o of list) {
    if (o.type === "set") (db[o.c] ||= {})[o.id] = o.data; else if (db[o.c]) delete db[o.c][o.id];
    versions.set(o.c + "/" + o.id, (o.v = ++seq));
  }
  broadcast(list, origin);
  return { status: 200, ok: true, v: list.map((o) => o.v) };
}

/* ---------- PIN (mật mã chung) kiểm ở server ---------- */
// Mã băm như pinHash trong web/js/00-nen.js; LIQH0 là mã mặc định khi shop chưa đặt.
const LIQH0 = "96a03d1c2b876afcc4f1b989a66dfded975555383dd55c2c52be2ee8863fa4fb";
const PIN_TTL = 2 * 60e3; // PIN đúng có hiệu lực 2 phút cho các lệnh cần PIN
const pinLimit = makeLimiter(); // 5 lần sai / 15 phút → khóa 15 phút, theo người dùng
const pinUntil = new Map(); // uid -> hết hạn
function pinMatches(v) {
  const a = Buffer.from(crypto.createHash("sha256").update("kv:" + String(v ?? "").trim()).digest("hex"));
  const b = Buffer.from(String(db.settings?.shop?.liqh || LIQH0));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Mã băm PIN không bao giờ gửi xuống trình duyệt.
const hidePin = (c, id, d) => (c === "settings" && id === "shop" && d && "liqh" in d ? (({ liqh, ...rest }) => rest)(d) : d);
/** Vai chỉ nhận dữ liệu đã lọc: nhân viên cắt, giao, chỉ xem kho. */
const isWorker = (u) => workerRole(u.role) || u.role === "viewer";
// Nhân viên cắt, giao: chỉ việc của mình, đã lọc từng trường (cutView, workView); không phiên bản, không bảng nào khác. staff của mình để máy biết khi đổi vai.
const workFor = (u) => ({ ...(u.role === "viewer" ? stockView(db) : { work: (u.role === "cutter" ? cutView : workView)(u.uid, db, Date.now()) }), staff: { [u.uid]: { role: u.role } }, $v: { start: START, docs: {} } });
/** Nhật ký tài khoản và quyền của người khác chỉ dành cho người quản tài khoản (admin, chủ shop). */
const accLog = (u, c, d) => c === "logs" && ((!u.accounts && d?.act === "account") || (d?.act === "luong" && !xemLuong(u)));
const xemLuong = (u) => { const r = rightsOf(db, u).rights; return !!(r.e_edit || r.r_view); };
/** Người không xem được lương thì nhận bản đã bỏ số lương từng người (CR-079). */
const hideLuong = (w, c, id, d) => (LUONG ? LUONG.hide(w, c, id, d) : d);
const hideAcc = (u, c, id, d) => (u.accounts || c !== "staff" || id === u.uid || !d ? d : { role: d.role, name: d.name, ...(d.locked ? { locked: 1 } : {}) });
function snapshotFor(u) {
  if (isWorker(u)) return workFor(u);
  const out = {}, read = canRead(u), w = rightsOf(db, u);
  for (const [c, docs] of Object.entries(db)) {
    const o = {};
    if (read) for (const [id, d] of Object.entries(docs)) if (!accLog(u, c, d)) o[id] = hideLuong(w, c, id, hideAcc(u, c, id, hidePin(c, id, d)));
    out[c] = o;
  }
  out.$v = versionsFor(u); // "$" không hợp lệ trong tên bảng nên không trùng bảng nào
  return out;
}

/* ---------- realtime (SSE) ---------- */
const clients = new Set(); // { res, uid, token }
const sse = (res, ev, data) => res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`);
function broadcast(list, origin) {
  const permsChanged = list.some((o) => o.c === "staff" || o.c === "invites");
  const stock = list.some((o) => ["fabrics", "rolls", "settings", "staff"].includes(o.c)); // máy Chỉ xem kho chỉ cần khi các bảng này đổi
  for (const cl of clients) {
    const u = userByUid(cl.uid);
    if (!u) continue;
    if (u.role === "viewer" && !stock) continue;
    if (isWorker(u)) {
      const x = JSON.stringify(workFor(u)); // chỉ gửi khi đơn của người này đổi: việc khác của cửa hàng không lộ ra
      if (x !== cl.work) { cl.work = x; cl.res.write(`event: snapshot\ndata: ${x}\n\n`); }
      continue;
    }
    if (!canRead(u)) continue;
    if (permsChanged) sse(cl.res, "snapshot", snapshotFor(u)); // quyền có thể đổi: gửi lại toàn bộ
    else {
      const w = rightsOf(db, u), ops = list.filter((o) => !accLog(u, o.c, o.data)).map((o) => ({ ...o, data: hideLuong(w, o.c, o.id, hidePin(o.c, o.id, o.data)), origin }));
      if (ops.length) sse(cl.res, ops.length === 1 ? "op" : "ops", ops.length === 1 ? ops[0] : ops); // cả gói một sự kiện: không máy nào thấy nửa phiếu
    }
  }
}
/** Đăng xuất mọi máy của một tài khoản, trừ phiên `except`. Phiên trong nơi lưu đã xóa cùng lúc lưu tài khoản (store.saveAccount). */
function kick(uid, except) {
  for (const [t, s] of Object.entries(sessions)) if (s.uid === uid && t !== except) delete sessions[t];
  for (const cl of clients) if (cl.uid === uid && !(except && cl.token === except)) { clients.delete(cl); cl.res.end(); }
  pinUntil.delete(uid);
}

/* ---------- quản lý tài khoản (admin, chủ shop) ---------- */
const publicAccount = (a) => ({ uid: a.uid, username: a.username, name: a.name, email: a.email, role: a.role, locked: !!a.locked, at: a.at, by: a.by, rights: isMemberRole(a.role) ? rightsOf(db, a).rights : {} });
const logOp = (u, what, ref) => ({ type: "set", c: "logs", id: newId(), data: { act: "account", what, ref, at: Date.now(), by: u.name } });
// staff/<uid> có cả với chủ shop (không quyền nào được tích): máy của người đó thấy vai đổi thì tải lại app.
const staffOp = (a, rights) => ({ type: "set", c: "staff", id: a.uid, data: { rights: cleanRights(a.role, rights), role: a.role, name: a.name, ...(a.locked ? { locked: 1 } : {}), at: Date.now() } });
const DENIED = { status: 403, error: "Không có quyền với tài khoản này" };
/**
 * Lưu tài khoản trước rồi mới lưu quyền: hỏng giữa chừng thì người mới chưa có quyền nào.
 * @param keep có giá trị ("" hoặc mã phiên) thì đăng xuất mọi máy của người đó, trừ phiên này
 */
async function saveAccount(u, a, ops, keep) {
  try { await store.saveAccount(a, keep); } catch (e) { console.error("Lỗi ghi tài khoản:", e.message); return { status: 503, error: "unavailable" }; }
  const before = accounts[a.uid]?.username;
  accounts[a.uid] = a;
  if (before !== a.username) for (const name of [before, a.username]) if (name) forgetName(name);
  if (keep !== undefined) kick(a.uid, keep);
  const r = await commit(u, ops);
  return r.status === 200 ? { status: 200, ok: true, uid: a.uid } : { ...r, error: "Đã lưu tài khoản nhưng chưa lưu được quyền và nhật ký. Mở lại tài khoản này trong danh sách, kiểm tra quyền rồi lưu lại." };
}
async function createAccount(u, b) {
  const { error, data } = checkInput(b, ["username", "name", "role", "password"]);
  if (error) return { status: 400, error };
  if (!canManage(u, data.role)) return DENIED;
  if (needsEmail(data.role) && !data.email) return { status: 400, error: "Chủ shop cần có email" };
  if (byUsername(data.username)) return { status: 409, error: "Tên tài khoản này đã có người dùng" };
  const a = { uid: newId(28), email: "", ...data, locked: false, at: Date.now(), by: u.username, ...newPassword(b.password) };
  return saveAccount(u, a, [staffOp(a, b.rights), logOp(u, `Tạo tài khoản ${a.username}`, a.uid)]);
}
async function updateAccount(u, uid, b) {
  const a = accountOf(uid);
  if (!a) return { status: 404, error: "Không có tài khoản này" };
  const self = u.admin && uid === u.uid; // admin chỉ tự đổi được tên đăng nhập, tên hiển thị và email
  if (self ? b.role !== undefined || b.locked !== undefined || b.rights !== undefined : !canManage(u, a.role)) return DENIED;
  const { error, data } = checkInput({ username: b.username, name: b.name, email: b.email, role: b.role, rights: b.rights, locked: b.locked });
  if (error) return { status: 400, error };
  if (data.role && !canManage(u, data.role)) return DENIED;
  const next = { ...a, ...data, locked: b.locked ?? !!a.locked };
  if ((data.role || data.email !== undefined) && needsEmail(next.role) && !next.email)
    return { status: 400, error: b.email === undefined ? "Chủ shop cần có email. Điền và lưu email ở khối Thông tin trước" : "Tài khoản này cần có email" };
  if (next.username !== a.username && byUsername(next.username)) return { status: 409, error: "Tên tài khoản này đã có người dùng" };
  const what = [];
  if (next.username !== a.username) what.push(`đổi tên đăng nhập thành ${next.username}`);
  if (next.name !== a.name || next.email !== a.email) what.push("sửa thông tin");
  if (next.role !== a.role) what.push("đổi vai");
  if (b.rights && isMemberRole(next.role)) what.push("đổi quyền");
  if (next.locked !== !!a.locked) what.push(next.locked ? "khóa" : "mở khóa");
  if (!what.length) return { status: 200, ok: true, uid };
  const busy = next.role !== a.role && Object.values(db.deliv || {}).filter((d) => d.who === uid && delivOpen(d)).length;
  const cutting = next.role !== a.role && Object.values(db.cutjobs || {}).filter((j) => j.who === uid && cutOpen(j)).length;
  if (cutting) return { status: 409, error: `Người này còn ${cutting} việc cắt chưa xong. Giao cho người khác trước khi đổi vai` };
  if (busy) return { status: 409, error: `Người này còn ${busy} đơn giao chưa xong. Giao cho người khác hoặc chốt đơn trước khi đổi vai` };
  const rights = b.rights || (next.role === a.role ? db.staff?.[uid]?.rights : undefined); // đổi vai: về quyền mẫu
  return saveAccount(u, next, [...(self ? [] : [staffOp(next, rights)]), ...(next.locked ? freeOps(u, uid) : []), logOp(u, `Tài khoản ${a.username}: ${what.join(", ")}`, uid)], next.locked ? "" : undefined);
}
/** Xóa hẳn tài khoản cùng mọi phiên và quyền. Phiếu, nhật ký cũ lưu sẵn tên người làm nên không đổi. */
async function deleteAccount(u, uid) {
  const a = accountOf(uid);
  if (!a) return { status: 404, error: "Không có tài khoản này" };
  if (!canManage(u, a.role)) return DENIED;
  if (!u.admin && !(pinUntil.get(u.uid) > Date.now())) return { status: 403, error: "pin-required" };
  try { await store.delAccount(uid); } catch (e) { console.error("Lỗi xóa tài khoản:", e.message); return { status: 503, error: "unavailable" }; }
  delete accounts[uid];
  kick(uid);
  forgetName(a.username);
  const r = await commit(u, [...["staff", "members"].filter((c) => db[c]?.[uid]).map((c) => ({ type: "del", c, id: uid })), ...freeOps(u, uid), logOp(u, `Xóa tài khoản ${a.username} (${a.name})`, uid)]);
  return r.status === 200 ? { status: 200, ok: true, uid } : { ...r, error: "Đã xóa tài khoản nhưng chưa ghi được nhật ký" };
}
async function setPassword(u, uid, b, token) {
  const a = accountOf(uid);
  if (!a) return { status: 404, error: "Không có tài khoản này" };
  const self = u.admin && uid === u.uid;
  if (!self && !canManage(u, a.role)) return DENIED;
  const error = checkPassword(b.password);
  if (error) return { status: 400, error };
  if (self && !(typeof b.old === "string" && samePassword(b.old, a))) return { status: 400, error: "Mật khẩu cũ chưa đúng" };
  const next = { ...a, ...newPassword(b.password) };
  const r = await saveAccount(u, next, [logOp(u, `Tài khoản ${a.username}: ${self ? "đổi" : "đặt lại"} mật khẩu`, uid)], self ? token : "");
  if (accounts[uid] !== next) return r;
  loginLimit.resetPrefix(a.username + "|");
  nameLimit.reset(a.username);
  return r;
}
/* ---------- tài khoản do Kamyhome giữ (CR-037) ---------- */
/** Màn Nhân viên bên này chỉ đổi quyền chi tiết của vai đang có. Tên, vai, mật khẩu, khóa, xóa: ở Kamyhome. */
async function hostRights(u, uid, b) {
  const a = accountOf(uid);
  if (!a) return { status: 404, error: "Không có tài khoản này" };
  if (!canManage(u, a.role) || !isMemberRole(a.role)) return DENIED;
  const { error } = checkInput({ rights: b.rights });
  if (error || !b.rights) return { status: 400, error: error || "Quyền không hợp lệ" };
  const r = await commit(u, [staffOp(a, b.rights), logOp(u, `Tài khoản ${a.username}: đổi quyền`, uid)]);
  return r.status === 200 ? { status: 200, ok: true, uid } : r;
}
/** Theo danh sách tài khoản của Kamyhome: thêm, đổi, bỏ bản quyền staff/<uid>; đổi vai thì về quyền mẫu; khóa hoặc bỏ thì thả việc đang giao. */
const syncStaff = (by = { uid: "", name: "Kamyhome" }) => inTurn(async () => {
  const L = new Map(host.list().map((a) => [a.uid, a])), ops = [], free = (uid) => ops.push(...freeOps(by, uid));
  for (const a of L.values()) {
    const old = db.staff?.[a.uid], same = old?.role === a.role;
    if (same && old.name === a.name && !!old.locked === !!a.locked) continue;
    ops.push(staffOp(a, same ? old.rights : undefined));
    if (a.locked || (old && !same)) { free(a.uid); kick(a.uid); }
  }
  for (const uid of Object.keys(db.staff || {})) if (!L.has(uid)) { free(uid); ops.push({ type: "del", c: "staff", id: uid }); kick(uid); }
  return ops.length ? commit(by, ops) : { status: 200, ok: true };
});
if (host) await syncStaff();
if (LUONG) await luongMoi();
setInterval(() => { for (const cl of clients) cl.res.write(": ping\n\n"); }, 25000).unref();
const purge = () => inTurn(purgeChat).catch((e) => console.error("Chưa tự xóa được tin nhắn:", e.message));
purge();
setInterval(purge, 600e3).unref();

/* ---------- http ---------- */
const send = (res, status, obj, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(obj));
};
async function body(req, limit = 30e6) {
  const chunks = []; let n = 0;
  for await (const ch of req) { n += ch.length; if (n > limit) throw new Error("too_large"); chunks.push(ch); }
  return Buffer.concat(chunks);
}
const jsonBody = async (req) => JSON.parse((await body(req)).toString("utf8") || "{}");

const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", pdf: "application/pdf" };
const extOf = (type) => Object.entries(MIME).find(([, m]) => m === type)?.[0] || "bin";

function appHtml() {
  const html = fs.readFileSync(APP_HTML, "utf8");
  const tag = '<script src="/kamy-shim.js"></script>\n';
  if (host) return html.replace('href="/app.css"', `href="${host.base}/app.css"`)
    .replace('<script src="/app.js"></script>', `<script>window.VAI_BASE=${JSON.stringify(host.base)}${LUONG ? ";window.VAI_LUONG=1" : ""}</script>\n<script src="${host.base}/kamy-shim.js"></script>\n<script src="${host.base}/app.js"></script>${LUONG ? `\n<script src="${host.base}/kamy-luong.js"></script>` : ""}${host.cau ? `\n<script src="${host.base}/kamy-cau.js"></script>` : ""}${host.sotien ? `\n<script src="${host.base}/kamy-sotien.js"></script>` : ""}${host.banphim ? `\n<script src="${host.base}/kamy-banphim.js"></script>` : ""}`);
  // Shim phải nạp trước mã app.
  return html.replace('<script src="/app.js"></script>', tag + '<script src="/app.js"></script>');
}

// Mã app: các file web/js/*.js ghép theo tên thành MỘT khối { … }, giống hệt khối <script> của index.html cũ
// (mọi hàm trong khối dùng được ngay từ đầu, biến let/const không lọt ra ngoài). Đọc lại mỗi lần, không cần khởi động lại.
function appJs() {
  const dir = path.join(WEB_DIR, "js");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).sort();
  // Bỏ BOM và \r phòng khi một file lỡ lưu kiểu Windows (.gitattributes đã giữ LF, đây là lớp chặn thứ hai).
  const read = (f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  return "{\n" + files.map(read).join("\n") + "\n}\n";
}

// Mã app: no-cache + ETag theo nội dung. Trình duyệt hỏi lại mỗi lần mở; mã không đổi thì nhận 304, không tải lại.
function sendApp(req, res, type, body) {
  const etag = '"' + crypto.createHash("sha1").update(body).digest("base64url") + '"';
  const headers = { "Content-Type": type, "Cache-Control": "no-cache", ETag: etag };
  if (req.headers["if-none-match"] === etag) { res.writeHead(304, headers); return res.end(); }
  res.writeHead(200, headers);
  return res.end(body);
}

const isHttps = (req) => String(req.headers["x-forwarded-proto"] || "").includes("https");

/** Trả lời một yêu cầu. Gắn vào Kamyhome thì req.url đã bỏ phần đầu /vai. */
async function handle(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
  if (CFG.noindex) res.setHeader("X-Robots-Tag", "noindex, nofollow");
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;

    if (req.method === "GET" && (p === "/" || p === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(host?.gd ? host.gd.html(appHtml()) : appHtml()); // host.gd: giao diện mới của Kamyhome (CR-062), chỉ đổi lúc phục vụ
    }
    if (req.method === "GET" && p === "/kamy-shim.js") {
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(fs.readFileSync(SHIM));
    }
    if (LUONG && req.method === "GET" && p === "/kamy-luong.js") return sendApp(req, res, STATIC_TYPE.js, LUONG.js());
    if (host?.cau && req.method === "GET" && p === "/kamy-cau.js") return sendApp(req, res, STATIC_TYPE.js, host.cau()); // câu báo thay đổi khi sửa phiếu (CR-107)
    if (host?.banphim && req.method === "GET" && p === "/kamy-banphim.js") return sendApp(req, res, STATIC_TYPE.js, host.banphim()); // bàn phím số, nút + Cây (CR-109)
    if (host?.sotien && req.method === "GET" && p === "/kamy-sotien.js") return sendApp(req, res, STATIC_TYPE.js, host.sotien()); // bớt 3 số cuối của tiền (CR-105)
    if (req.method === "GET" && p === "/app.js") {
      return sendApp(req, res, STATIC_TYPE.js, host?.gd ? host.gd.js(appJs()) : appJs());
    }
    if (req.method === "GET") {
      let name = "";
      try { name = decodeURIComponent(p.slice(1)); } catch {}
      const file = path.join(WEB_DIR, name);
      if (STATIC_NAME.test(name) && path.dirname(file) === WEB_DIR && fs.existsSync(file)) {
        const css = host?.gd && name === "app.css";
        return sendApp(req, res, STATIC_TYPE[name.split(".").pop().toLowerCase()], css ? host.gd.css(fs.readFileSync(file, "utf8")) : fs.readFileSync(file));
      }
    }
    if (req.method === "GET" && p === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(CFG.noindex ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");
    }

    if (!host && req.method === "POST" && p === "/api/login") {
      const b = await jsonBody(req);
      const username = cleanUsername(b?.username), password = typeof b?.password === "string" ? b.password : "";
      const wrong = () => send(res, 401, { error: "Sai tài khoản hoặc mật khẩu" });
      if (!USERNAME.test(username) || !password || password.length > 200) return wrong();
      const from = username + "|" + ipOf(req);
      const lock = loginLimit.blocked(from) || (knownFrom.has(from) ? 0 : nameLimit.blocked(username));
      if (lock) return send(res, 429, { error: lockedMsg(lock) }, { "Retry-After": String(Math.ceil(lock / 1000)) });
      const a = byUsername(username), right = samePassword(password, a || NOBODY);
      if (!a || !right || a.locked) {
        loginLimit.fail(from);
        if (!knownFrom.has(from)) nameLimit.fail(username);
        return wrong();
      }
      loginLimit.reset(from);
      knownFrom.add(from);
      const token = crypto.randomBytes(32).toString("hex");
      sessions[token] = { uid: a.uid, at: Date.now() };
      await store.saveSession(token, sessions[token]);
      return send(res, 200, { ok: true }, { "Set-Cookie": `kamy_sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${3600 * 24 * SESSION_DAYS}${isHttps(req) ? "; Secure" : ""}` });
    }
    if (!host && (p === "/api/logout" || p === "/logout")) {
      const tok = cookieOf(req, "kamy_sid");
      if (Object.hasOwn(sessions, tok)) {
        delete sessions[tok];
        for (const cl of clients) if (cl.token === tok) { clients.delete(cl); cl.res.end(); }
        await store.delSession(tok);
      }
      res.writeHead(302, { Location: "/", "Set-Cookie": "kamy_sid=; Path=/; Max-Age=0" });
      return res.end();
    }

    const u = who(req);
    if (p === "/api/me") {
      if (!u) return send(res, 401, { error: "login" });
      return send(res, 200, { ...u, member: isMember(u), ...(host?.home(u.uid) ? { home: 1 } : {}) });
    }
    if (!u && (p.startsWith("/api/") || p.startsWith("/_blob/"))) return send(res, 401, { error: "session_expired" });

    if (req.method === "GET" && p === "/api/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      const cl = { res, uid: u.uid, token: tokenOf(req) };
      clients.add(cl);
      const first = snapshotFor(u);
      if (isWorker(u)) cl.work = JSON.stringify(first);
      sse(res, "snapshot", first);
      req.on("close", () => clients.delete(cl));
      return;
    }
    if (p === "/api/accounts" || p.startsWith("/api/accounts/")) {
      if (!u.accounts) return send(res, 403, { error: "permission-denied" });
      const [uid, what, more] = p.slice("/api/accounts/".length).split("/");
      if (req.method === "GET" && !uid) return send(res, 200, { list: allAccounts().filter((a) => u.admin || canManage(u, a.role)).map(publicAccount) });
      if (req.method !== "POST" || more !== undefined || (what !== undefined && what !== "password" && what !== "delete")) return send(res, 404, { error: "not_found" });
      const b = await jsonBody(req);
      if (!isObj(b)) return send(res, 400, { error: "invalid-argument" });
      const { status, ...out } = await inTurn(async () => {
        const now = who(req); // đọc lại khi tới lượt: người gọi có thể vừa bị khóa hoặc đổi vai
        if (!now?.accounts) return DENIED;
        if (host) return uid && !what ? hostRights(now, uid, b) : { status: 403, error: "Tài khoản được tạo, đổi, khóa ở phần Sản xuất quần áo / bán hàng, mục Nhân viên" };
        if (!uid) return createAccount(now, b);
        if (what === "delete") return deleteAccount(now, uid);
        return what ? setPassword(now, uid, b, cookieOf(req, "kamy_sid")) : updateAccount(now, uid, b);
      });
      return send(res, status, out);
    }
    if (req.method === "POST" && p === "/api/pin") {
      if (!isMember(u)) return send(res, 403, { ok: false, error: "permission-denied" });
      const lock = pinLimit.blocked(u.uid);
      if (lock) return send(res, 429, { ok: false, error: `Nhập sai mật mã quá nhiều lần. Thử lại sau ${Math.ceil(lock / 60e3)} phút.` }, { "Retry-After": String(Math.ceil(lock / 1000)) });
      const { pin } = await jsonBody(req);
      if (!who(req)) return send(res, 401, { error: "session_expired" });
      if (!String(pin ?? "").trim() || !pinMatches(pin)) { pinLimit.fail(u.uid); return send(res, 200, { ok: false }); }
      pinLimit.reset(u.uid);
      pinUntil.set(u.uid, Date.now() + PIN_TTL);
      return send(res, 200, { ok: true });
    }
    if (LUONG && req.method === "POST" && p === "/api/luong") {
      const b = await jsonBody(req), { status, ...out } = await inTurn(async () => { const now = who(req); return now ? luongApi(now, isObj(b) ? b : {}) : EXPIRED; });
      return send(res, status, out);
    }
    if (req.method === "POST" && p === "/api/gianhap") {
      const b = await jsonBody(req), { status, ...out } = await inTurn(async () => { const now = who(req); return now ? giaNhap(now, isObj(b) ? b : {}) : EXPIRED; });
      return send(res, status, out);
    }
    if (req.method === "POST" && p === "/api/left") { // số mét mới nhất của các cây sắp bán (CR-041)
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      const b = await jsonBody(req);
      if (!Array.isArray(b?.ids) || b.ids.length > 5000 || !b.ids.every(okName)) return send(res, 400, { error: "invalid-argument" });
      return send(res, 200, { left: Object.fromEntries(b.ids.map((id) => [id, db.rolls?.[id] ? +db.rolls[id].left || 0 : null])) });
    }
    if (req.method === "POST" && (p === "/api/batch" || p === "/api/set" || p === "/api/delete")) {
      const b = await jsonBody(req);
      const ops = p === "/api/batch" ? b?.ops : [{ ...b, type: p === "/api/set" ? "set" : "del" }];
      const okId = (x) => typeof x === "string" && !!x && x.length <= 64;
      const sent = p === "/api/batch" && okId(b?.rid) ? { rid: b.rid, again: !!b.again, check: !!b.check, probe: Array.isArray(b.probe) && b.probe.length === 2 && b.probe.every(okName) ? b.probe : null } : null;
      const okOp = (o) => isObj(o) && (o.type === "set" || o.type === "del") && okName(o.c) && okName(o.id) && (o.type === "del" || isObj(o.data));
      if (!sent?.check && (!Array.isArray(ops) || !ops.length || !ops.every(okOp))) return send(res, 400, { error: "invalid-argument" });
      const { status, ...out } = await writeOps(req, ops, b.origin, sent);
      return send(res, status, out);
    }
    if (req.method === "POST" && (p.startsWith("/api/deliv/") || p.startsWith("/api/cut/"))) {
      const [, , what, ...rest] = p.split("/"), id = rest.join("/"), b = await jsonBody(req);
      if (!okName(id) || !isObj(b)) return send(res, 400, { error: "invalid-argument" });
      const { status, ...out } = await inTurn(() => { const now = who(req); return now ? (what === "cut" ? cutStep : delivStep)(now, id, b) : EXPIRED; });
      return send(res, status, out);
    }
    if (req.method === "GET" && p === "/api/deliv-form") return u.role === "shipper" ? send(res, 200, delivForm(db)) : send(res, 403, { error: "permission-denied" });
    if (req.method === "POST" && p === "/api/chat-clean") {
      const b = await jsonBody(req);
      if (!isObj(b)) return send(res, 400, { error: "invalid-argument" });
      const { status, ...out } = await inTurn(() => { const now = who(req); return now ? chatClean(now, b) : EXPIRED; });
      return send(res, status, out);
    }
    if (req.method === "POST" && p === "/api/assets") {
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      const buf = await body(req);
      if (!who(req)) return send(res, 401, { error: "session_expired" });
      const id = "local/" + Date.now() + "-" + newId(8) + "." + extOf(req.headers["content-type"]);
      fs.writeFileSync(path.join(ASSET_DIR, id.slice(6)), buf);
      return send(res, 200, { id });
    }
    if (req.method === "GET" && p.startsWith("/_blob/")) {
      const id = decodeURIComponent(p.slice(7));
      if (!isMember(u) && !(u.role === "viewer" && isFabImg(db, id))) return send(res, 403, { error: "permission-denied" });
      const f = id.startsWith("local/") ? id.slice(6) : "";
      if (!okName(f)) return send(res, 404, { error: "not_found" });
      const file = path.join(ASSET_DIR, f);
      if (!fs.existsSync(file)) return send(res, 404, { error: "not_found" });
      res.writeHead(200, { "Content-Type": MIME[f.split(".").pop()] || "application/octet-stream", "Cache-Control": "private, max-age=86400" });
      return fs.createReadStream(file).pipe(res);
    }
    send(res, 404, { error: "not_found" });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: "server_error" });
  }
}
return { handle, syncStaff, kick, kickToken: (t) => { for (const cl of clients) if (cl.token === t) { clients.delete(cl); cl.res.end(); } }, close: () => store.close(), dataDir: DATA };
}
