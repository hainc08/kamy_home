/*
 * Kamyhome – server chạy app ngoài claude.ai. Dựng từ server của Kamy vải (kamyvai-web/local/server.mjs).
 * - Phục vụ ../index.html, tự chèn <script src="/kamy-shim.js"> trước thẻ <script> đầu tiên (file gốc giữ nguyên).
 * - Dữ liệu: MySQL (bảng docs) hoặc file JSON (KAMY_DB=file); ảnh: <data>/assets/.
 * - Đồng bộ thời gian thực qua Server-Sent Events (/api/events).
 * - Tài khoản 3 cấp (Admin, Chủ shop, Member): accounts.mjs. Người cắt, người giao chỉ có trang việc của mình: jobs.mjs, viec.html.
 * - Quyền: docs/spec/07-du-lieu.md mục 7.4. 31 quyền chi tiết vẫn kiểm ở trình duyệt.
 * Chạy:  node local/server.mjs   (cổng mặc định 8091, đổi bằng biến PORT hoặc config.json)
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { promisify } from "node:util";
import { gdOn, gdCss, gdFixed, gdMau, gdTrang, gdVai, gdIcon, GD_SCRIPT, GD_SCRIPT_CAT, GD_404, GD_DIR, GD_FILES, GD_FONTS, revOf } from "./giaodien.mjs";
import { loOf } from "./lohang.mjs";
import { taoKho, conMoi, taoNhatKy } from "./tainhanh.mjs";
import { MAN_CHO } from "./mancho.mjs";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore, okName, AUDIT, ACCOUNTS } from "./store.mjs";
import { checkConfig, effectiveEnv } from "./config-check.mjs";
import { hashPw } from "./auth.mjs";
import { ROLES, MEMBER, WORKER, NO_STAFF, VAI_ROLES, RIGHT_KEYS, SPLIT, fillRights, cleanRights, overGrant, staffDoc, normUser, checkUser, checkEmail, checkPw, migrateAccounts } from "./accounts.mjs";
import { JOB_COLLS, cutList, shipList, assign, workerAct, vnDay } from "./jobs.mjs";
import { needTicket, checkHash, makeGuard, OFF_WHY, autoColl, freeColl, isRestore } from "./guard.mjs";
import { lacks } from "./rightcheck.mjs";
import { step as xfStep, busy as xfBusy, rename as xfRename, pending as xfPending } from "./transfer.mjs";
import { phiBad, phiSync } from "./phidon.mjs"; // phí, hoa hồng, giảm giá trên phiếu bán (CR-083)
import { exOf, exNote, feeBad, feeOps, tripIds, tripDelIds, payOps, unpayOps, carFix, frtBad, frtSync } from "./vanchuyen.mjs";
import { legacyIndex, legacyShare, shareBad, placeBlock, usableAt } from "./share.mjs";
import { locBad, specBad } from "./vitri.mjs";
import { mauBad } from "./mauthem.mjs";
import { amBad, AM_NO } from "./catvai.mjs";
import { bpriceBad, priceBad } from "./giaban.mjs";
import { COST_F, see, usedAt, brBlock, fill, costLines } from "./brview.mjs";
import { capBad, SAL } from "./chiphi.mjs";
import { advBad } from "./ungluong.mjs";
import { lgStep, lgBlock, lgMigrate } from "./luong.mjs";
import { lvStep, lvLock, lvHide, lvMigrate } from "./luongvai.mjs";
import { costReady, costAll, costOf, fabAll } from "./giavon.mjs";
import { xtOn, view as xtView, clear as xtClear, reset as xtReset } from "./xoathu.mjs";
import { step as buyStep, isBuy, suppliers } from "./nhapcn.mjs";
import { lotOps } from "./nhapvai.mjs";
import { deliAssign, deliList, deliWork, deliStep, shipSplit, pickLock, deliJobs } from "./giaohang.mjs";
import { thangNen, thangOps } from "./dithang.mjs"; // phiếu đi chi nhánh không chờ duyệt lần đầu (CR-123)
import { locSet, canSelfCut, cutCodes, selfCut } from "./viectu.mjs";
import { cutSnap, cutDone, cutTo, CAT_COLLS, job as catJob } from "./catvai.mjs";
import { scSnap, scLuu, scMo, scId } from "./suacat.mjs";
import { bvBad, bvSync, bvBoot } from "./banvl.mjs"; // bán lại vải, NVL cho khách (CR-102)
import { dcSave, dcDrop, dcBlock, dcSuaStep, dcSuaDone } from "./doichieu.mjs";
import { ssSave } from "./suaso.mjs";
import { loGiat } from "./nvlgiao.mjs";
import { khoList, pickAct, myPicks, canPick, imgOk, customers, places } from "./viecpick.mjs";
import { renameSlips, leftOver, dropBlock } from "./rename.mjs";
import { SLIPS, fromLog, lastLogs, fromTransfer, fromAudit, sumOf, codesOf, logDoc } from "./slips.mjs";
import { cutMiss, slipMiss, slipStop, missText, sameSlip, walkInShort, walkInText, supBlock, supText } from "./slipcheck.mjs";
import { usedBy, useText } from "./usecheck.mjs";
import { dupBlock } from "./dupcheck.mjs";
import { save as otSave, remove as otRemove, reprice as otReprice, follow, rescale, otBlock, lockCodes, catFix } from "./openstock.mjs";
import { viewAudit, viewDoc, opOf } from "./audit-view.mjs";
import { fxPayBad, fxSlipBad } from "./tygia.mjs";
import { recalc, SLOW, FAST } from "./tygialo.mjs";
import { matShift } from "./giasualo.mjs";
import { pensOf, penDrop, penBack, keepPens, takePens } from "./tienden.mjs";
import { moVai, vaiConfig } from "./vai.mjs";
import { aiConfig, aiCheck, makeAi } from "./ai.mjs";
import { botAiConfig, makeBotAi } from "./botai.mjs";
import { makeBotZalo, khoaWebhook, opsXoaKhach } from "./botzalo.mjs";
import { traHang, traHangBot, khoaDung } from "./bot.mjs";
import { makeBotNb } from "./botnb.mjs";
import { SHOP_O, SO_DO_GOC, soDoBot, cfSach, cfNhac, cfBot, cfMoi, cqGop, cqDem, cqCon, cqXoa } from "./botcf.mjs";
import { writeBackup, pruneBackups, latestBackupAt, msUntilNext2am, listBackups, infoOf, readBackup, BACKUP_RE, KEEP_DAYS } from "./backup.mjs";
import { bkOf, snapOf, wipeOps } from "./khoiphuc.mjs";
import { XN_COLL, xnGhi, xnHoan } from "./xoano.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_HTML = path.join(HERE, "..", "index.html");
const SHIM = path.join(HERE, "kamy-shim.js");
const CLIENT_VER = 17; // bằng VER trong kamy-shim.js
const PATCH = path.join(HERE, "kamy-patch.js"); // tính năng thêm chạy sau script của app (lý do sửa tồn âm, lịch sử thay đổi)
const ACC_JS = path.join(HERE, "kamy-tai-khoan.js"); // màn Nhân viên theo tài khoản, giao việc, đăng xuất (bản có đăng nhập)
const PH_JS = path.join(HERE, "kamy-phieu.js"); // phiếu đã hủy, xóa, sửa (CR-015)
const BAN_JS = path.join(HERE, "kamy-ban.js"), CHECK_JS = path.join(HERE, "slipcheck.mjs"), TRUNG_JS = path.join(HERE, "kamy-trung.js"), DUP_JS = path.join(HERE, "dupcheck.mjs"), DK_JS = path.join(HERE, "kamy-dauky.js"), GS_JS = path.join(HERE, "giasua.mjs"), CONG_JS = path.join(HERE, "kamy-cong.js"), PC_JS = path.join(HERE, "kamy-phieucat.js"), GY_JS = path.join(HERE, "kamy-goiy.js"), XOA_JS = path.join(HERE, "kamy-xoa.js"), KS_JS = path.join(HERE, "kamy-ketso.js"), USE_JS = path.join(HERE, "usecheck.mjs"), VC_JS = path.join(HERE, "kamy-vanchuyen.js"), VCR_JS = path.join(HERE, "vanchuyen.mjs"), CHUNG_JS = path.join(HERE, "kamy-chung.js"), SHARE_JS = path.join(HERE, "share.mjs"), VITRI_JS = path.join(HERE, "kamy-vitri.js"), YD_JS = path.join(HERE, "kamy-yard.js"), GIA_JS = path.join(HERE, "kamy-gia.js"), GIAR_JS = path.join(HERE, "giaban.mjs"), TONG_JS = path.join(HERE, "kamy-tong.js"), TONGR_JS = path.join(HERE, "tong.mjs"), CD_JS = path.join(HERE, "kamy-congdoan.js"), CN_JS = path.join(HERE, "kamy-chinhanh.js"), CDR_JS = path.join(HERE, "congdoan.mjs"), TM_JS = path.join(HERE, "kamy-taoma.js"), NN_JS = path.join(HERE, "kamy-nhomnvl.js"), TG_JS = path.join(HERE, "kamy-tygia.js"), TGR_JS = path.join(HERE, "tygia.mjs"); // màn bán, nhập trên điện thoại, phiếu thiếu thông tin (CR-017)
const XF_JS = path.join(HERE, "kamy-chuyen.js"); // chuyển hàng hai bên xác nhận (CR-004)
const GH_JS = path.join(HERE, "kamy-giaohang.js"); // đơn giao từ phiếu sắp hàng (CR-012)
const LOGIN_HTML = path.join(HERE, "login.html"), VIEC_HTML = path.join(HERE, "viec.html"), CAT_JS = path.join(HERE, "kamy-cat.js");

const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } };
const config = readJson(path.join(HERE, "config.json"), {});
if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));

// KAMY_DATA_DIR: đặt thư mục dữ liệu (ảnh) ngoài thư mục code khi chạy trên hosting
const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data");
const ASSET_DIR = path.join(DATA, "assets");
for (const d of [DATA, ASSET_DIR]) fs.mkdirSync(d, { recursive: true });

const PORT = +(process.env.PORT || config.port || 8091);
const HOST = process.env.HOST || config.host || "127.0.0.1";
const NOINDEX = (process.env.KAMY_NOINDEX || "") === "1";
// KAMY_AUTH=none: bản demo không đăng nhập – mọi người vào là chủ shop "Demo". KHÔNG dùng cho bản thật.
const NO_AUTH = (process.env.KAMY_AUTH || config.auth || "password") === "none";
// Bắt buộc mật mã và lý do khi sửa, hủy, xóa (CR-005). Có đăng nhập thì luôn bật; KAMY_GUARD=on chỉ để bật khi thử không đăng nhập.
const GUARD = !NO_AUTH || process.env.KAMY_GUARD === "on";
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
const users = state.users; // khóa (email, hoặc "u:<uid>" với tài khoản tạo mới) -> { uid, name, salt, hash }
if (NO_AUTH) users[DEMO_EMAIL] ||= { uid: DEMO_UID, name: "Demo", salt: "", hash: "" }; // chỉ trong bộ nhớ
const sessions = state.sessions; // token -> { email: khóa tài khoản, at }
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
// Admin (owner) chỉ xét theo khóa email trong OWNER_EMAILS, không theo role hay email khai trong tài khoản.
function userByKey(key) {
  const x = Object.hasOwn(users, key) ? users[key] : null;
  if (!x) return null;
  const a = state.docs[ACCOUNTS]?.[x.uid] || {}, owner = ownerEmails().includes(key);
  return { uid: x.uid, key, user: a.user || "", email: a.email ?? (key.includes("@") ? key : ""), name: a.name || x.name || "", owner, role: owner ? "admin" : a.role || "", locked: !owner && !!a.locked, vai: owner ? "admin" : VAI_ROLES.includes(a.vai) ? a.vai : "" };
}
const keyOfUid = (uid) => Object.keys(users).find((k) => users[k].uid === uid) || "";
const keyOfUser = (user) => { const e = Object.entries(state.docs[ACCOUNTS] || {}).find(([id, a]) => a.user === user && keyOfUid(id)); return e ? keyOfUid(e[0]) : ""; }; // tài khoản không còn mật khẩu (lần xóa cũ bị hỏng) không giữ tên
const SESSION_MS = 180 * 24 * 3600 * 1000; // NFR-01: phiên hết hạn sau 180 ngày
function whoAny(req) {
  if (NO_AUTH) return userByKey(DEMO_EMAIL);
  const tok = cookieOf(req, COOKIE), s = sessions[tok];
  if (!s) return null;
  if (!(Date.now() - (+s.at || 0) < SESSION_MS)) { delete sessions[tok]; store.delSession(tok).catch(() => {}); return null; }
  const u = userByKey(s.email);
  return canEnter(u) ? u : null;
}
// Người dùng của Kamyhome. Người chỉ được vào Bán vải (CR-037) không phải thành viên, whoAny mới thấy.
function who(req) { const u = whoAny(req); return isMember(u) ? u : null; }

// Chống dò mật khẩu: sai 5 lần trong 15 phút thì khóa tên tài khoản đó 15 phút, kể cả tên không có (tính trong bộ nhớ).
const FAIL_MAX = 5, FAIL_WIN = 15 * 60 * 1000;
const fails = new Map(); // tài khoản -> [mốc thời gian sai]
const failsOf = (user) => (fails.get(user) || []).filter((t) => Date.now() - t < FAIL_WIN);
function addFail(user) {
  if (fails.size > 5000) for (const k of [...fails.keys()]) if (!failsOf(k).length) fails.delete(k); // dọn tên đã hết hạn
  fails.set(user, [...failsOf(user), Date.now()]);
}

// Chặn trang web khác gửi lệnh ghi bằng cookie của người dùng: Origin (nếu có) phải trùng Host
// hoặc X-Forwarded-Host (sau proxy Hostinger). Trang lạ không tự đặt được X-Forwarded-Host mà không qua CORS preflight.
const sameOrigin = (req) => {
  const o = req.headers.origin;
  if (!o) return true;
  const hosts = [req.headers.host, ...String(req.headers["x-forwarded-host"] || "").split(",")].map((h) => String(h || "").trim()).filter(Boolean);
  return hosts.some((h) => o === `http://${h}` || o === `https://${h}`);
};

/* ---------- mật mã và lý do (guard.mjs) ---------- */
const guard = makeGuard();
const AUTO = Symbol("auto"); // lần sửa app tự cập nhật, không phải người dùng sửa
const RES = Symbol("res"); // ghi lại bản đã xóa hẳn: khôi phục
const USED = Symbol("used"); // vé đã dùng cho lần ghi cần vé
const WHY = Symbol("why"); // lý do server đã kiểm, gắn vào act; máy khách gửi JSON không giả được
const sidOf = (req) => (NO_AUTH ? "demo" : cookieOf(req, COOKIE));
// Mã băm mật mã chỉ ở server: máy nào cũng chỉ biết "đã đặt, lúc nào".
const pub = (c, d) => (c === "pin" && d?.hash ? { hash: "x", at: d.at } : d);
// Trả act có kèm lý do nếu vé dùng được, null nếu cần vé mà không có.
// Vé quá hạn thì từ chối ngay từ lần ghi đầu của thao tác, kể cả phần app tự cập nhật, để không lưu nửa chừng; nhắn tin, thông báo… thì cho qua.
function withTicket(req, act, need, c = "") {
  const a = isObj(act) ? act : {}, why = guard.take(sidOf(req), a.tk), id = String(a.id || "");
  if (GUARD && why === null && (need || (a.tk && !freeColl(c)))) return null;
  if (why !== null && need) guard.mark(a.tk, id);
  const used = why !== null && (need || guard.marked(a.tk, id));
  return { ...a, ...(used ? { [USED]: true } : {}), ...(used || (why !== null && id && guard.fresh(a.tk) && !freeColl(c)) ? { [WHY]: why } : {}) };
}
let pinChain = Promise.resolve(); // kiểm lần lượt: gửi dồn nhiều mật mã một lúc vẫn chỉ được 5 lần sai
const pinSerial = (fn) => { const p = pinChain.then(fn); pinChain = p.catch(() => {}); return p; };
async function pinTicket(req, u, b) {
  const sid = sidOf(req), d = db.pin?.main;
  if (!d?.hash) return [409, { error: "pin-unset" }];
  if (b.strict !== true && pinOff(u)) return [200, { ticket: guard.issue(sid, u.uid, OFF_WHY, true), free: guard.free(sid), off: pinOff(u) }];
  const wait = guard.locked(u.uid);
  if (wait) return [423, { error: "pin-locked", wait }];
  const r = typeof b.reason === "string" ? b.reason.trim() : "";
  if (!r || r.length > 300) return [400, { error: "reason" }];
  if (!guard.free(sid) || (b.strict === true && pinOff(u))) {
    const bad = await pinBad(u, b.pin, d);
    if (bad) return bad;
    guard.passed(sid);
  }
  return [200, { ticket: guard.issue(sid, u.uid, r), free: guard.free(sid) }];
}
async function pinBad(u, pin, d) {
  if (!pin) return [403, { error: "pin-needed" }];
  if (!(await checkHash(String(pin).slice(0, 50), d))) {
    const f = guard.fail(u.uid);
    return f.wait ? [423, { error: "pin-locked", wait: f.wait }] : [403, { error: "pin-wrong", left: f.left }];
  }
  guard.reset(u.uid);
}
// Tạm tắt mật mã (CR-082): Admin, Chủ shop, cho riêng tài khoản đó, tự bật lại sau 2 giờ. Tắt luôn phải nhập mật mã, kể cả vừa nhập xong.
const pinOff = (u) => (canManageStaff(u) ? guard.off(u.uid) : 0);
async function pinSwitch(u, b) {
  if (!canManageStaff(u)) return [403, { error: "permission-denied" }];
  if (b.off !== true) { guard.setOn(u.uid); return [200, { off: 0 }]; }
  const d = db.pin?.main, wait = guard.locked(u.uid);
  if (!d?.hash) return [409, { error: "pin-unset" }];
  if (wait) return [423, { error: "pin-locked", wait }];
  const bad = await pinBad(u, b.pin, d);
  if (bad) return bad;
  guard.setOff(u.uid);
  return [200, { off: guard.off(u.uid) }];
}

// Các dòng lịch sử được chọn, kèm dòng khác của cùng một lần bấm (cùng người, cùng act, cách nhau dưới 20 giây): màn hình có thể đang ẩn phần app tự cập nhật.
async function auditCluster(ids) {
  const out = new Set(), T = (id) => parseInt(id.slice(0, 8), 36), key = (t) => Math.max(0, t).toString(36).padStart(8, "0");
  for (const id of ids) {
    const t = T(id);
    if (out.has(id) || !(t > 0)) continue;
    const rows = await store.listAudit({ lo: key(t - 20000), hi: key(t + 20001), limit: 5000 }), me = rows.find(([x]) => x === id)?.[1];
    if (!me) continue;
    for (const [x, e] of rows) if (x === id || (me.act && e.act === me.act && e.uid === me.uid && !x.endsWith("_keep"))) out.add(x);
  }
  return [...out];
}

// Mật khẩu bảo mật của Admin (secure/owner). Trả null nếu đúng, không thì [mã lỗi, nội dung].
async function checkOwnerPw(u, pw) {
  const d = db.secure?.owner, key = "pw:" + u.uid, wait = guard.locked(key);
  if (!d?.hash) return [409, { error: "pw-unset" }];
  if (wait) return [423, { error: "pw-locked", wait }];
  if (await checkHash(String(pw ?? "").slice(0, 200), d)) { guard.reset(key); return null; }
  const f = guard.fail(key);
  return f.wait ? [423, { error: "pw-locked", wait: f.wait }] : [403, { error: "pw-wrong", left: f.left }];
}

/* ---------- dữ liệu & quyền ---------- */
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const db = state.docs; // bảng -> { id: data }
const stop = async () => { try { await vai.close().catch(() => {}); await store.close(); } finally { process.exit(0); } };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

const isWorker = (u) => !!u && !u.owner && WORKER.includes(u.role);
const isMember = (u) => !!u && (u.owner || (!u.locked && (isWorker(u) || (["shop", ...MEMBER].includes(u.role) && !!db.staff?.[u.uid]))));
const canEnter = (u) => isMember(u) || (!!u?.vai && !u.locked); // đăng nhập được: vào Kamyhome, hoặc Bán vải
/* ---------- phần Bán vải (/vai/, CR-037): dữ liệu riêng, dùng chung tài khoản và phiên ---------- */
const vaiAcc = (u) => { const a = u?.vai ? db[ACCOUNTS]?.[u.uid] || {} : null; return a && { uid: u.uid, username: u.user || u.name, name: u.name || u.user, email: u.email, role: u.vai, locked: u.locked, at: a.at || 0, by: a.by || "" }; };
const vai = moVai(vaiConfig(process.env, DATA), {
  gd: gdOn(process.env) ? gdVai : null, // giao diện mới (CR-062)
  cau: () => kho("/vai/kamy-cau.js", () => `(function () {\n${rd(path.join(HERE, "suaphieu.mjs")).replace(/^export /gm, "")}\nwindow.kpCau = { spCau, spDong, spKho };\n})();\n`).body, // câu báo khi sửa phiếu (CR-107)
  banphim: () => scriptOf("/kamy-banphim.js").body, // bàn phím số không nhảy về chữ cái (CR-109)
  sotien: () => scriptOf("/kamy-sotien.js").body, // bớt 3 số cuối (CR-105)
  luong: { step: lvStep, lock: lvLock, hide: lvHide, migrate: lvMigrate, js: () => kho("/vai/kamy-luong.js", () => (GD ? gdMau(luongVaiJs()) : luongVaiJs())).body }, // chấm công, lương (CR-079)
  who: (req) => vaiAcc(whoAny(req)), get: (uid) => vaiAcc(userByKey(keyOfUid(uid))), sid: (req) => sidOf(req),
  list: () => Object.keys(users).map((k) => vaiAcc(userByKey(k))).filter(Boolean), home: (uid) => isMember(userByKey(keyOfUid(uid))),
});
/* ---------- AI (CR-035, ai.mjs): khóa Cloudflare chỉ ở server ---------- */
const AI_CFG = aiConfig(process.env), ai = makeAi(AI_CFG);
if (AI_CFG.half && !AI_CFG.on) console.error("AI chưa bật: CF_ACCOUNT_ID phải đủ 32 ký tự và phải có CF_AI_TOKEN.");
const canAi = (u) => ai.on && isMember(u) && !isWorker(u) && hasRight(u, "x_ai");
// Quyền chi tiết của nhân viên: staff/{uid}.rights. Lời mời (invites) của bản cũ không còn cấp quyền.
// Admin luôn đủ quyền. Chủ shop theo quyền Admin đặt (CR-023); bản ghi từ trước chưa có rv thì đủ quyền.
// Bản ghi đời cũ thiếu khóa thì bù như rightsOf của app: s_pick theo s_out, m_view/m_edit/m_done theo s_in, m_pay theo k_pay.
const LEGACY = { s_pick: ["s_pick", "s_out"], b_price: ["b_price", "s_out"], m_view: ["m_view", "s_in"], m_edit: ["m_view", "s_in"], m_done: ["m_view", "s_in"], m_pay: ["m_pay", "k_pay"] };
const hasRight = (u, k) => {
  if (u.owner) return true; const d = db.staff?.[u.uid], r = d?.rights;
  if (u.role === "shop" && !!d && !d.rv) return true;
  if (!isObj(r)) return false;
  if (Object.hasOwn(r, k)) return !!r[k];
  if (SPLIT[k]) return !!SPLIT[k](Object.fromEntries(["i_edit", "p_edit", "s_out", "s_in", "r_view", "m_edit"].map((x) => [x, hasRight(u, x)])), u.role); // CR-031
  const L = LEGACY[k]; return !!L && !Object.hasOwn(r, L[0]) && !!r[L[1]];
};
const canManageStaff = (u) => isMember(u) && (u.owner || u.role === "shop");
const canHistory = (u) => isMember(u) && !isWorker(u) && hasRight(u, "h_view");
// Người xem lịch sử: all thấy hết; boss (Chủ shop bị tắt bớt quyền) thấy mọi chi nhánh, tài khoản, nhưng bị che phần thiếu quyền.
const viewerOf = (u) => { const boss = canManageStaff(u); return { all: boss && RIGHT_KEYS.every((k) => hasRight(u, k)), boss, right: (k) => hasRight(u, k), branch: boss ? "" : branchOf(u) }; };
// Chi nhánh của nhân viên, như myBr trong app: có tên trong danh sách nhân viên của chi nhánh còn hoạt động.
// Tài khoản Cửa hàng chi nhánh mà chi nhánh đã xóa hoặc bị gỡ tên thì trả NO_BR: không thuộc đâu, không được nhận dữ liệu cửa hàng chính.
const NO_BR = "-";
const branchOf = (u) => Object.entries(db.branches || {}).find(([, b]) => b.status !== "deleted" && ((b.staff || []).includes(u.uid) || (u.email && (b.emails || []).includes(u.email))))?.[0] || (u.role === "branch" ? NO_BR : "");
const canAssign = (u) => isMember(u) && (u.owner || hasRight(u, "j_give")) && (canManageStaff(u) || !branchOf(u)); // việc cắt, giao là của cửa hàng chính
const OWNER_ONLY = new Set(["backups", "secure", "invites"]);
// Chỉ server ghi (có API riêng kiểm từng việc), kể cả Admin cũng không ghi thẳng.
const BOTCF = "botcf"; // cấu hình bot Zalo (CR-081): không gửi cho máy nào, kể cả Admin; đọc ghi qua /api/botcauhinh
const BOTQ = "botq"; // câu bot chưa trả lời được (CR-094): cùng luật xem với botcf
const BOT_RIENG = new Set(["botchat", "botkh", "botst", "botnb"]); // chat, khách để lại số, số tin trong ngày của bot Zalo (CR-120): không gửi cho máy nào, không vào lịch sử, sao lưu
const SERVER_ONLY = new Set([AUDIT, ACCOUNTS, BOTCF, BOTQ, ...BOT_RIENG, "msell", ...JOB_COLLS]);
function canRead(u, c, id) {
  if (!isMember(u) || isWorker(u) || c === AUDIT || c === ACCOUNTS || c === BOTCF || c === BOTQ || BOT_RIENG.has(c)) return false;
  if (c === "logs") return canManageStaff(u); // có giá vốn: người khác xem qua /api/slips đã lọc quyền
  return !OWNER_ONLY.has(c) || u.owner;
}
function canWrite(u, c, id) {
  if (!isMember(u) || isWorker(u) || SERVER_ONLY.has(c)) return false;
  if (u.owner) return true;
  if (c === "carpay") return false; // lần trả đơn vị vận chuyển: qua /api/vanchuyen (CR-014 B)
  if (c === "recons") return false; // đối chiếu thừa, thiếu: qua /api/doichieu (CR-018)
  if (c === "delis") return false; // đơn giao: qua /api/giao, /api/viec/giao (CR-012)
  if (c === "emps" || c === "attend" || (c === "settings" && id === "luong")) return false; // chấm công, lương: qua /api/luong (CR-077)
  if (c === "transfers") return false; // phiếu chuyển hàng: qua /api/transfer. Admin ghi thẳng được để khôi phục bản sao lưu
  // Nhân viên, quyền: chỉ qua /api/accounts. meta giữ tên chủ phần mềm. pin: mật mã hỏi khi sửa, xóa.
  if (OWNER_ONLY.has(c) || c === "staff" || c === "meta" || c === "pin") return false;
  // Tồn đầu kỳ: Admin hoặc người được ủy quyền "Ghi vốn, chi phí, NVL". Cài đặt khác: chỉ Admin.
  // app: màn Cài đặt chung, fundopen: tồn quỹ đầu kỳ, chỉ Admin, Chủ shop. expmulti: hạng mục chi phí, bảng lương hay dùng ở form chi phí của cửa hàng chính.
  if (c === "settings") return (id === "openstock" && hasRight(u, "f_edit")) || (id === "stages" && hasRight(u, "m_edit")) || (id === "app" && u.role === "shop") || (id === "fundopen" && u.role === "shop") || (id === "expmulti" && hasRight(u, "i_edit") && (u.role === "shop" || !branchOf(u)));
  if (c === "members") return id === u.uid;
  if (c === "branches") return u.role === "shop"; // tạo, sửa, xóa chi nhánh, gán người: Admin, Chủ shop (CR-043)
  return true;
}
// Người không còn là thành viên (bị xóa khỏi Nhân viên, lời mời bị gỡ): đăng xuất mọi máy, ngắt realtime.
async function kickNonMembers() {
  for (const [tok, s] of Object.entries(sessions)) {
    if (!canEnter(userByKey(s.email))) { delete sessions[tok]; await store.delSession(tok).catch(() => {}); }
  }
  for (const cl of [...clients]) {
    if (!isMember(userByKey(cl.key))) { clients.delete(cl); cl.res.end(); }
  }
}
// Đăng xuất mọi máy của một tài khoản (khóa, xóa, đặt lại mật khẩu, đổi vai trò).
async function dropSessions(key) {
  for (const [tok, s] of Object.entries(sessions)) if (s.email === key) { delete sessions[tok]; await store.delSession(tok).catch(() => {}); }
  for (const cl of [...clients]) if (cl.key === key) { clients.delete(cl); cl.res.end(); }
  vai.kick(users[key]?.uid);
}

/* ---------- lịch sử thay đổi ----------
   Mỗi lần ghi thành công ghi một dòng: ai, lúc nào, nút đã bấm (shim gửi kèm), thêm/sửa/xóa bản nào, trường nào đổi từ gì sang gì.
   Bỏ các bảng ghi tự động (đã đọc, giờ mở app, nhật ký xóa...) và các trường chỉ là dấu thời gian. */
const AUDIT_SKIP = new Set([AUDIT, "botq", ...BOT_RIENG, "msell", "reads", "nreads", "meta", "members", "notifs", "logs", "chat", "backups", "secure"]);
const AUDIT_IGNORE = new Set(["updatedAt", "editedAt", "seenAt", "by", "byName", "hist", "ed", "_t"]);
// Một dòng hàng rút gọn: chỉ các trường đơn (mã, màu, size, số lượng, giá...), bỏ danh sách con.
const pickRow = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && typeof v !== "object" && v !== "").slice(0, 20)
  .map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 60) : v]));
// Giá trị lưu vào lịch sử: chuỗi JSON ngắn. Mảng dài: dòng hàng giữ 10 dòng chính, còn lại chỉ đếm số mục; chuỗi dài cắt bớt.
function clip(v) {
  if (v === undefined) return undefined;
  let s = JSON.stringify(v);
  if (s.length <= 300) return s;
  if (Array.isArray(v)) {
    s = v.length && isObj(v[0]) && "qty" in v[0]
      ? JSON.stringify(v.slice(0, 10).map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.qty, unit: l.unit })).concat(v.length > 10 ? [{ more: v.length - 10 }] : []))
      : JSON.stringify({ _n: v.length });
    if (s.length <= 1500) return s;
    return JSON.stringify({ _n: v.length });
  }
  if (isObj(v)) return JSON.stringify({ ...pickRow(v), _n: Object.keys(v).length });
  return JSON.stringify(String(v).slice(0, 280) + "…");
}
// Mảng các object: so từng dòng theo id, hoặc mã + màu + size (dòng trùng thì đánh số), không theo vị trí.
const rowName = (r) => [r.code, r.color, r.size].filter(Boolean).join(" ") || String(r.mat || r.name || r.id || "");
function keyRows(list) {
  const m = new Map();
  list.forEach((r, i) => {
    const name = rowName(r) || "dòng " + (i + 1), base = r.id ? "id:" + r.id : name;
    let k = base, n = 1;
    while (m.has(k)) k = base + " (" + ++n + ")";
    m.set(k, { r, label: n > 1 ? name + " (" + n + ")" : name });
  });
  return m;
}
const isRows = (v) => Array.isArray(v) && v.length > 0 && v.every(isObj);
const DIFF_MAX = 200;
// Trả về [[đường dẫn, cũ, mới]] tới tận trường đã đổi. Quá DIFF_MAX thì out.cut = số chỗ đổi không lưu chi tiết.
function auditDiff(prev, next, c) {
  const out = [];
  out.cut = 0;
  const add = (p, x, y) => { if (out.length < DIFF_MAX) out.push([p, clip(x), clip(y)]); else out.cut++; };
  const whole = !isObj(prev) || !Object.keys(prev).length; // thêm mới: giữ gọn theo trường, không tách từng dòng
  const walk = (p, x, y, depth) => {
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (!whole && depth < 6 && (isRows(x) || isRows(y)) && [x, y].every((v) => v === undefined || (Array.isArray(v) && v.every(isObj)))) {
      const a = keyRows(x || []), b = keyRows(y || []);
      for (const k of new Set([...a.keys(), ...b.keys()])) {
        const u = a.get(k), v = b.get(k), q = p + "." + (v || u).label;
        if (u && v && [u.r, v.r].some((r) => Object.values(r).some((z) => z !== null && typeof z === "object"))) walk(q, u.r, v.r, depth + 1);
        else if (JSON.stringify(u?.r) !== JSON.stringify(v?.r)) add(q, u && pickRow(u.r), v && pickRow(v.r));
      }
      return;
    }
    if (depth < 6 && (isObj(x) || isObj(y))) {
      const xo = isObj(x) ? x : {}, yo = isObj(y) ? y : {};
      if (depth > 1 && (!isObj(x) || !isObj(y))) return add(p, x, y);
      for (const k of new Set([...Object.keys(xo), ...Object.keys(yo)])) {
        if (AUDIT_IGNORE.has(k) || (depth === 0 && c === "settings" && k === "at")) continue; // settings.at chỉ là giờ lưu
        walk(p ? p + "." + k : k, xo[k], yo[k], depth + 1);
      }
      return;
    }
    add(p, x, y);
  };
  walk("", isObj(prev) ? prev : {}, isObj(next) ? next : {}, 0);
  return out;
}
const brOf = (d) => (isObj(d) ? String(d.br || d.pbr || d.branch || "") : ""); // chi nhánh của bản ghi
const docTitle = (d) => (isObj(d) ? String(d.code || d.name || d.title || d.text || d.note || "").slice(0, 120) : "");
function displayName(u) {
  if (NO_AUTH) return "Chủ shop";
  return u.name || u.user || u.email;
}
// Mã dòng lịch sử: thời điểm (hệ 36) + số đếm, tăng dần kể cả khi ghi nhiều dòng trong cùng mili giây.
let auditSeq = 0;
const auditId = (at) => at.toString(36).padStart(8, "0") + "-" + (auditSeq++ % 36 ** 5).toString(36).padStart(5, "0") + newId(4);
async function audit(u, act, kind, c, id, prev, next) {
  if (!u || AUDIT_SKIP.has(c)) return;
  if (c === "pin") { prev = prev && { at: prev.at }; next = next && { at: next.at }; } // mã băm mật mã không vào lịch sử
  if (c === BOTCF) { prev = prev?.data; next = next?.data; } // chỉ nội dung đã đổi, không chép các bản cũ
  const op = kind === "del" ? "del" : prev === undefined ? "add" : "edit";
  const ch = op === "del" ? [] : auditDiff(op === "add" ? {} : prev, next, c);
  if (op === "edit" && !ch.length) return;
  const was = op === "edit" && !act?.[AUTO] && SLIPS.has(c) && !(c === "bmoves" && isXf(prev)) ? JSON.stringify(prev) : ""; // bản đầy đủ trước khi sửa, cho mục phiếu đã sửa
  const at = Date.now();
  const e = {
    at, uid: u.uid, name: displayName(u), owner: !!u.owner, op, c, id,
    t: docTitle(next) || docTitle(prev), ch, ...(ch.cut ? { cut: ch.cut } : {}),
    ...(op === "del" ? { old: clip(prev) } : {}), ...(was && was.length <= 200000 ? { w: 1, was } : {}),
    ...(op !== "del" && isObj(next) && next.type ? { ty: String(next.type) } : op === "del" && isObj(prev) && prev.type ? { ty: String(prev.type) } : {}),
    ...(op !== "del" && isObj(next) && next.partner ? { pa: String(next.partner) } : {}),
    ...(isObj(next) && next.reason ? { rs: String(next.reason) } : isObj(prev) && prev.reason ? { rs: String(prev.reason) } : {}),
    ...(isObj(act) ? { act: String(act.id || "").slice(0, 40), btn: String(act.btn || "").slice(0, 80), ctx: String(act.ctx || "").slice(0, 120), ...(act[WHY] ? { why: act[WHY] } : {}) } : {}),
    ...(op === "edit" && act?.[AUTO] ? { auto: 1 } : {}), ...(act?.[RES] ? { res: 1 } : {}), ...(op === "add" && next?.fkk ? { kk: 1 } : {}),
    ...(c === "branches" || brOf(next) || brOf(prev) ? { br: c === "branches" ? id : brOf(next) || brOf(prev) } : {}),
  };
  const aid = auditId(at);
  try { await store.addAudit(aid, e); } catch (err) { console.error("Lỗi ghi lịch sử:", err.message); }
}
// Không gửi lương, thu chi, giá vốn cho nhân viên không có quyền xem (CR-024 mục 7). Chỉ khi người đó không lập phiếu nào:
// app tính giá vốn dòng phiếu, giá vốn trung bình khi nhập ngay trên máy người lập, bỏ đi thì số sai.
const WRITES = ["s_in", "s_ret", "s_out", "s_rets", "s_pick", "p_add", "p_edit", "p_del", "m_edit", "m_done", "m_pay", "i_edit", "f_edit", "s_count", "o_edit", "o_cancel", "k_pay", "k_edit", "k_del", "y_del"];
function hideOf(u) {
  if (!u || u.owner || canManageStaff(u)) return null;
  const h = (k) => hasRight(u, k), w = WRITES.some(h);
  // Quản lý sản xuất (CR-031): không gửi thu chi, vốn, quỹ xuống máy, dù có quyền ghi phiếu
  // Lương từng người: chỉ người xem hoặc ghi vốn, chi phí. Số tiền khoản chi vẫn gửi để Tồn quỹ, Kết sổ trên máy đó không sai.
  const sal = !h("i_view") && !h("i_edit"), cong = sal && !h("l_cong"), C = { emps: cong, attend: cong }; // không chấm công, không xem lương thì không nhận danh sách nhân viên (CR-077)
  if (w) return u.role === "prod" ? { ...C, sal, capital: !h("i_view"), payments: !h("k_view") && !h("k_pay"), msell: !h("k_view") && !h("k_pay"), bpays: !h("k_view") && !h("k_pay"), carpay: !h("i_view"), ksclose: !h("k_view") } : sal ? { ...C, sal } : null;
  return { ...C, sal, capital: !h("i_view"), payments: !h("k_view"), msell: !h("k_view"), bpays: !h("k_view"), mpay: !h("m_pay"), recons: !h("m_pay"), msupay: !h("i_view"), carpay: !h("i_view"), ksclose: !h("k_view"), cost: !h("p_cost") };
}
const SAL_F = ["emp", "salBase", "offDays", "workDays", "adv", "advs", "eid", "salm", "lamDays", "otN", "otM", "trud"], EMP_F = ["base", "ot", "tru"];
function viewOf(H, c, d, id) {
  if (!H) return d;
  if (H[c] === true || (H.sal && c === "settings" && (id === "expmulti" || id === "luong"))) return undefined;
  if (H.sal && c === "emps" && isObj(d)) { const x = { ...d }; for (const k of EMP_F) delete x[k]; return x; }
  if (H.sal && c === "capital" && isObj(d) && (d.cat === SAL || d.emp)) { const x = { ...d, note: "" }; for (const k of SAL_F) delete x[k]; return x; }
  if (c === "products" && H.cost && isObj(d)) { const x = { ...d }; for (const k of COST_F) delete x[k]; return x; }
  return d;
}
/* Nhân viên chi nhánh chỉ nhận dữ liệu của chi nhánh mình (CR-009, brview.mjs). cl.sent: những bản đã gửi xuống máy này,
   để báo xóa đúng bản không còn được xem mà không nhắc tới bản chưa từng gửi. */
const brUser = (u) => (!u || u.owner || canManageStaff(u) || isWorker(u) ? "" : branchOf(u));
const seesCost = (u) => hasRight(u, "r_profit");
/* Phiên nhận dữ liệu của một máy chi nhánh (CR-124): nhớ những bản đã gửi xuống máy đó để rớt mạng nối lại chỉ gửi phần đã lỡ.
   Mã phiên nối sau mã nhật ký: <lần chạy>.<số>.<người>.<phiên>. Máy đã rời quá 10 phút thì bỏ, lúc đó nhận lại đủ. */
const brPhien = new Map(); // phiên -> { key, br, sent, at, cost }
let costV = 0; // tăng khi có phiếu làm giá vốn đổi
function brMoi(u, br) {
  const now = Date.now(), mo = new Set([...clients].map((cl) => cl.ph)), nghi = [...brPhien].filter(([, x]) => !mo.has(x)).sort((a, b) => a[1].at - b[1].at);
  nghi.forEach(([k, x], i) => { if (now - x.at > 600e3 || nghi.length - i > 60) brPhien.delete(k); });
  const ph = { id: crypto.randomBytes(9).toString("base64url"), key: u.key, br, sent: new Set(), at: now, cost: costV };
  brPhien.set(ph.id, ph); return ph;
}
const maCl = (cl) => nhatKy.ma(cl.key) + (cl.ph ? "." + cl.ph.id : "");
function brSnapshot(u, br, cl) {
  const out = {}, used = usedAt(db, br), rep = seesCost(u);
  for (const [c, docs] of Object.entries(db)) {
    const o = (out[c] = {});
    for (const [id, d] of Object.entries(docs)) { const x = canRead(u, c, id) ? see(db, br, u.uid, c, id, pub(c, d), rep, used) : undefined; if (x) { o[id] = x; cl?.sent?.add(c + "/" + id); } }
  }
  if (rep) try { out.brcost = { [br]: costOf(db, br) }; } catch (e) { console.error("Lỗi tính giá vốn chi nhánh:", e.message); }
  return out;
}
function brSend(cl, u, br, op) {
  const k = op.c + "/" + op.id, x = op.type === "set" && canRead(u, op.c, op.id) ? see(db, br, u.uid, op.c, op.id, op.data, seesCost(u)) : undefined;
  if (x) { cl.sent.add(k); sse(cl.res, "op", { ...op, data: x }, maCl(cl)); }
  else if (cl.sent.has(k)) sse(cl.res, "op", { type: "del", c: op.c, id: op.id, origin: op.origin }, maCl(cl)); // giữ k: tin này có thể rơi vào kết nối đã đứt, lúc nối lại còn gửi lại được
  if (op.c === "bmoves" && x?.unit && !cl.sent.has("munits/" + x.unit) && db.munits?.[x.unit]) brSend(cl, u, br, { type: "set", c: "munits", id: x.unit, data: db.munits[x.unit] });
}
// Giá vốn phụ thuộc phiếu của cả shop: ghi xong một lượt mới tính, và chỉ khi có người chi nhánh xem được lãi đang mở app.
const COST_C = new Set(["bmoves", "moves", "mprod", "matmv", "mats", "munits"]);
let brcTimer = null;
function brcTouch(c) {
  if (!COST_C.has(c) || brcTimer || ![...clients].some((cl) => cl.br && seesCost(userByKey(cl.key)))) return;
  brcTimer = setTimeout(() => {
    brcTimer = null;
    let R = null;
    for (const cl of clients) {
      const u = userByKey(cl.key); if (!cl.br || !u || !seesCost(u) || brUser(u) !== cl.br) continue;
      try { sse(cl.res, "op", { type: "set", c: "brcost", id: cl.br, data: costOf(db, cl.br, (R ||= costAll(db))) }, maCl(cl)); cl.ph.cost = costV; } catch (e) { console.error("Lỗi tính giá vốn chi nhánh:", e.message); return; }
    }
  }, 400);
  brcTimer.unref();
}
function snapshotFor(u, cl) {
  const br = brUser(u);
  if (cl) { cl.br = br; cl.ph = br ? brMoi(u, br) : null; cl.sent = cl.ph?.sent; }
  if (br) return brSnapshot(u, br, cl);
  const out = {}, H = hideOf(u);
  for (const [c, docs] of Object.entries(db)) {
    const o = {};
    if (H && H[c] === true) { out[c] = o; continue; }
    for (const [id, d] of Object.entries(docs)) if (canRead(u, c, id)) { const x = viewOf(H, c, pub(c, d), id); if (x !== undefined) o[id] = x; }
    out[c] = o;
  }
  return out;
}

/* ---------- realtime (SSE) ---------- */
const clients = new Set(); // { res, key }
const sse = (res, ev, data, id) => res.write(`${id ? `id: ${id}\n` : ""}event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`);
const gz = promisify(zlib.gzip);
const nhatKy = taoNhatKy(); // các thay đổi gần nhất, cho máy nối lại (CR-057)
const doiQuyen = (op) => op.c === "staff" || op.c === "invites" || op.c === ACCOUNTS;
// Một thay đổi như người này được xem; undefined: không được thấy.
function opFor(u, op) {
  if (!canRead(u, op.c, op.id)) return undefined;
  const H = hideOf(u); if (!H) return op;
  if (H[op.c] === true) return undefined;
  if (op.type !== "set") return op;
  const data = viewOf(H, op.c, op.data, op.id); return data === undefined ? undefined : { ...op, data };
}
// Thay đổi này có thể làm danh sách việc của người cắt, người giao khác đi không. Chỉ báo "tải lại", không gửi dữ liệu.
function touchesWorker(u, op) {
  if (JOB_COLLS.includes(op.c)) return true;
  if (u.role === "cut") return op.c === "cutords" && db.cutjobs?.[op.id]?.to === u.uid;
  return op.c === "partners" || (op.c === "moves" && db.shipjobs?.[op.id]?.to === u.uid) || op.c === "picks" || op.c === "delis" || (op.c === "logs" && op.data?.kind === "pick") || (op.c === ACCOUNTS && op.id === u.uid);
}
const KHO_COLLS = ["products", "bmoves", "transfers", "branches"]; // đổi thì bản rút gọn mã hàng của Nhân viên giao khác đi (CR-027)
function broadcast(op) {
  const permsChanged = op.c === "staff" || op.c === "invites";
  if (BOT_RIENG.has(op.c)) return; // không máy nào được xem; ghi nhật ký thì máy nối lại phải tải hết từ đầu
  nhatKy.ghi(op); if (COST_C.has(op.c)) costV++;
  for (const cl of clients) {
    const u = userByKey(cl.key);
    if (!u) continue;
    if (isWorker(u)) { if (touchesWorker(u, op)) sse(cl.res, "viec", {}); if (u.role === "ship" && KHO_COLLS.includes(op.c)) sse(cl.res, "kho", {}); if (cl.cat && CAT_COLLS.has(op.c)) sse(cl.res, "cat", {}); }
    else if (permsChanged || brUser(u) !== cl.br) sse(cl.res, "snapshot", snapshotFor(u, cl), maCl(cl)); // quyền, chi nhánh có thể đổi: gửi lại toàn bộ
    else if (cl.br) brSend(cl, u, cl.br, op);
    else { const x = opFor(u, op); if (x) sse(cl.res, "op", x, nhatKy.ma(cl.key)); }
  }
  brcTouch(op.c);
}
setInterval(() => { for (const cl of clients) cl.res.write(": ping\n\n"); }, 25000);

/* Ghi một bản ghi: xuống nơi lưu trước, thành công mới giữ trong bộ nhớ và báo cho các máy khác.
   kind: "set" (thay cả bản), "merge" (trộn nông vào bản cũ), "update" (trộn nông, bản phải có sẵn), "del". */
async function writeDoc(kind, c, id, data, origin, who = null, act = null) {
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
  broadcast(kind === "del" ? { type: "del", c, id, origin } : { type: "set", c, id, data: pub(c, next), origin });
  if (c === "pin") guard.relock();
  if (c === "staff" || c === "invites") await kickNonMembers();
  if (!(kind === "del" && !had)) await audit(who, act, kind, c, id, prev, next);
  tgTouch(c, who);
  return { status: 200 };
}

/* ---------- chuyển hàng hai bên xác nhận (CR-004, transfer.mjs) ---------- */
// Ghi nhiều bản như một: hoặc vào đủ, hoặc không bản nào.
// one: xóa hàng loạt (CR-050) chỉ để lại một dòng lịch sử, không ghi từng bản.
async function writeMany(ops, who, act, one = "") {
  const L = ops.map((o) => {
    const t = (db[o.c] ||= {}), had = Object.hasOwn(t, o.id), prev = had ? t[o.id] : undefined;
    if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data;
    return { ...o, had, prev };
  });
  try { await store.saveMany(ops); }
  catch (e) {
    for (const o of L.reverse()) if (db[o.c][o.id] === (o.kind === "del" ? undefined : o.data)) { if (o.had) db[o.c][o.id] = o.prev; else delete db[o.c][o.id]; }
    console.error("Lỗi ghi DB:", e.message);
    return { status: 503, error: "Chưa lưu được, thử lại sau" };
  }
  for (const o of L) broadcast(o.kind === "del" ? { type: "del", c: o.c, id: o.id } : { type: "set", c: o.c, id: o.id, data: o.data });
  if (one) { const at = Date.now(); await store.addAudit(auditId(at) + "_keep", { at, uid: who.uid, name: displayName(who), owner: !!who.owner, op: "wipe", c: "audit", id: "", t: "", ch: [], n: ops.length, xt: one, act: act.id, btn: act.btn, ctx: "" }).catch((e) => console.error("Lỗi ghi lịch sử:", e.message)); }
  else for (const o of L) await audit(who, (o.auto ?? o.c === "products") ? { ...act, [AUTO]: true } : act, o.kind, o.c, o.id, o.prev, o.kind === "del" ? undefined : o.data);
  for (const o of L) tgTouch(o.c, who);
  return { status: 200 };
}
/* ---------- giá thực tế của lô nhập bằng tệ (CR-022, tygialo.mjs) ----------
   Chạy sau khi ghi xong một lượt: app ghi một phiếu làm nhiều bước (tồn, phiếu, tiền), tính giữa chừng thì số lệch.
   Khôi phục, xóa toàn bộ (bulk) thì chờ 3 giây sau lần ghi cuối. Chạy lại không đổi gì nên gọi thừa không sao. */
let tgTimer = null, tgAt = 0;
function tgTouch(c, who, bulk) {
  const wait = bulk ? 3000 : SLOW.has(c) ? 1000 : FAST.has(c) ? 300 : 0; if (!wait) return;
  const at = Date.now() + wait; if (tgTimer && at <= tgAt) return;
  clearTimeout(tgTimer); tgAt = at; tgTimer = setTimeout(() => { tgTimer = null; tgRun(who).catch((e) => console.error("Lỗi tính lại giá tệ:", e.message)); }, wait); tgTimer.unref();
}
const tgRun = (who) => xfSerial(async () => {
  const by = who ? { uid: who.uid, name: displayName(who) } : { uid: "", name: "" }, ops = recalc(db, by); if (!ops.length) return;
  const codes = [...new Set(ops.filter((o) => o.c === "products").map((o) => o.id))].sort();
  const r = await withLocks(codes, () => { const L = recalc(db, by); return L.length ? writeMany(L, who, { id: "kptg", btn: "Tính lại giá theo tỷ giá thực trả", ctx: "" }) : { status: 200 }; });
  if (r.status !== 200) tgTouch("matmv", who);
});
let xfChain = Promise.resolve(); // từng phiếu một: hai máy bấm cùng lúc thì máy sau thấy phiếu đã đổi
const xfSerial = (fn) => { const p = xfChain.then(fn); xfChain = p.catch(() => {}); return p; };
// App ghi tồn theo kiểu đọc rồi ghi cả bảng tồn, có khóa products/<mã> trong lúc đó: chờ khóa thì hai bên không đè số của nhau.
async function withLocks(codes, fn) {
  const holder = "xf:" + newId(8), end = Date.now() + 4000, got = [];
  try {
    for (const code of codes) {
      while (!acquire("products", code, holder, 15000)) { if (Date.now() > end) throw new Deny(409, "Kho đang bận, thử lại sau vài giây"); await new Promise((r) => setTimeout(r, 60)); }
      got.push("products/" + code);
    }
    return await fn();
  } finally { for (const k of got) if (locks.get(k)?.holder === holder) locks.delete(k); }
}
/* ---------- xóa tồn kho, xóa dữ liệu báo cáo để thử app (CR-050, xoathu.mjs) ---------- */
const XT_ON = xtOn(process.env);
async function xoathuApi(b, u) {
  if (!XT_ON) throw new Deny(404, "not-found");
  if (!u.owner) throw new Deny(403, "Chỉ Admin mới xóa được");
  if (b.a === "xem") return xtView(db);
  if (b.a !== "ton" && b.a !== "bao") throw new Deny(400, "invalid-argument");
  const pw = await pinSerial(() => checkOwnerPw(u, b.password)); if (pw) return { status: pw[0], ...pw[1] };
  if (!Object.values(db.backups || {}).some((k) => k.kind === "before-thu" && Date.now() - k.at < 10 * 60000)) throw new Deny(409, "Chưa có bản sao lưu vừa tạo nên chưa xóa gì");
  return xfSerial(() => withLocks(Object.keys(db.products || {}).sort(), async () => {
    const who = { uid: u.uid, name: displayName(u) }, ton = b.a === "ton", r = ton ? xtClear(db, b.pick, who, fabAll(db)) : xtReset(db, who, fabAll(db), costAll(db));
    if (r.error) throw new Deny(r.status, r.error);
    if (!r.ops.length) return { ok: true, n: 0 };
    const w = await writeMany(r.ops, u, { id: "kpxt", btn: ton ? "Xóa tồn kho" : "Xóa dữ liệu báo cáo" }, ton ? `Xóa tồn kho: ${r.what.join(", ")}` : `Xóa dữ liệu báo cáo: ${r.n} phiếu, khoản thu chi; số tồn thành tồn đầu kỳ`);
    if (w.error) throw new Deny(w.status, w.error);
    return { ok: true, n: r.ops.length, what: r.what };
  }));
}
/* ---------- sao lưu, khôi phục, xóa toàn bộ, xóa công nợ (CR-114) ---------- */
const BACKUP_DIR = path.join(DATA, "backups"), BK_WHO = { uid: "", name: "" };
// Tạo file sao lưu rồi ghi vào danh sách ở Cài đặt (nhóm backups, trường file). Ném lỗi khi không ghi được file.
async function saoLuu(kind = "auto", u = null) {
  const f = path.basename(writeBackup(BACKUP_DIR, db, Date.now(), kind)), removed = pruneBackups(BACKUP_DIR);
  console.log("Đã sao lưu:", f, removed.length ? `(xóa ${removed.length} bản cũ)` : "");
  await soBanLuu(f, u); return f;
}
// Danh sách khớp với file trong thư mục: file chưa có dòng thì thêm, dòng mất file thì bỏ. Bản app tự tạo trước đây (không phải bản bấm tay) cũng hết hạn sau 30 ngày.
async function soBanLuu(moi = "", u = null) {
  const co = new Set(listBackups(BACKUP_DIR)), da = new Set(), ops = [], het = Date.now() - KEEP_DAYS * 864e5, bo = [];
  for (const [id, d] of Object.entries(db.backups || {})) {
    if (d.file) { if (co.has(d.file)) da.add(d.file); else ops.push({ kind: "del", c: "backups", id }); }
    else if (d.kind !== "manual" && +d.at < het) { ops.push({ kind: "del", c: "backups", id }); const p = assetFile(d.assetId); if (p) bo.push(p); }
  }
  for (const f of co) if (!da.has(f)) { const o = infoOf(f); ops.push({ kind: "set", c: "backups", id: f.replace(/\.json\.gz$/, ""), data: { at: o.at, kind: o.kind, file: f, by: f === moi && u ? u.uid : "", ...(f === moi ? { counts: Object.fromEntries(Object.entries(db).map(([c, m]) => [c, Object.keys(m || {}).length])) } : {}) } }); }
  if (!ops.length) return;
  const w = await writeMany(ops, BK_WHO, {}); if (w.error) throw new Error(w.error);
  for (const p of bo) fs.promises.unlink(p).catch(() => {});
}
const baLan = (u, L) => pinSerial(async () => { for (const p of L) { const r = await checkOwnerPw(u, p); if (r) return r; } return null; });
async function saoluuApi(b, u) {
  if (!u.owner) throw new Deny(403, "Chỉ Admin mới khôi phục, xóa được dữ liệu");
  const sai = (r) => ({ status: r[0], ...r[1] });
  if (b.a === "thu") { const r = await baLan(u, [b.password]); return r ? sai(r) : { ok: true }; }
  if (b.a !== "khoiphuc" && b.a !== "xoahet") throw new Deny(400, "invalid-argument");
  if (!Array.isArray(b.pws) || b.pws.length !== 3) throw new Deny(400, "Cần gõ mật khẩu bảo mật 3 lần");
  const r = await baLan(u, b.pws); if (r) return sai(r);
  const BK = bkOf(appHtml()), kp = b.a === "khoiphuc";
  return xfSerial(() => withLocks(Object.keys(db.products || {}).sort(), async () => {
    let snap = null, luc = "";
    if (kp) {
      const d = typeof b.id === "string" && Object.hasOwn(db.backups || {}, b.id) ? db.backups[b.id] : null; if (!d) throw new Deny(404, "Bản sao lưu này không còn");
      try { snap = snapOf(d.file ? (BACKUP_RE.test(d.file) ? readBackup(BACKUP_DIR, d.file) : null) : JSON.parse(fs.readFileSync(assetFile(d.assetId), "utf8")), BK); } catch (e) { console.error("Đọc bản sao lưu lỗi:", e.message); }
      if (!snap) throw new Deny(409, "Bản sao lưu bị lỗi, không đọc được. Chưa đổi gì");
      luc = new Date(d.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
    }
    try { await saoLuu(kp ? "before-restore" : "before-reset", u); } catch (e) { console.error("Sao lưu lỗi:", e.message); throw new Deny(503, `Không sao lưu được nên chưa ${kp ? "khôi phục" : "xóa"} gì`); }
    const ops = wipeOps(db, BK, snap, u.uid, Date.now()); if (!ops.length) return { ok: true, n: 0 };
    const w = await writeMany(ops, u, { id: "kpsl", btn: kp ? "Khôi phục" : "Xóa toàn bộ dữ liệu" }, kp ? `Khôi phục dữ liệu về lúc ${luc}` : `Xóa toàn bộ dữ liệu: ${ops.length} bản ghi`);
    if (w.error) throw new Deny(w.status, w.error);
    const bv = bvBoot(db); if (bv.length) await writeMany(bv, u, { [AUTO]: true }); // bản tóm tắt bán lại vải, NVL (CR-102)
    return { ok: true, n: ops.length };
  }));
}
// Xóa công nợ về 0, hoàn lại: chỉ Admin, Chủ shop, luôn cần mật mã và lý do. Không đổi phiếu, kho, quỹ, lãi lỗ.
async function xoanoApi(req, b, whoNow) {
  const u = whoNow(); if (!canManageStaff(u)) throw new Deny(403, "Chỉ Admin, Chủ shop mới xóa được công nợ");
  if (b.a !== "xoa" && b.a !== "hoan") throw new Deny(400, "invalid-argument");
  const act = withTicket(req, b.act, true, "partners"); if (!act) throw new Deny(428, "ticket");
  const lam = () => (b.a === "xoa" ? xnGhi(db, b.rows, { uid: u.uid, name: displayName(u) }, act[WHY], newId, Date.now()) : xnHoan(db, b));
  let r = lam(); if (r.error) throw new Deny(r.status, r.error);
  if (b.a === "xoa") { try { await saoLuu("before-xoano", u); } catch (e) { console.error("Sao lưu lỗi:", e.message); throw new Deny(503, "Không sao lưu được nên chưa xóa gì"); } r = lam(); if (r.error) throw new Deny(r.status, r.error); }
  const w = await writeMany(r.ops, u, { ...act, btn: b.a === "xoa" ? "Xóa công nợ" : "Hoàn lại công nợ đã xóa" }); if (w.error) throw new Deny(w.status, w.error);
  return { ok: true, n: r.n };
}
/* ---------- tồn đầu kỳ (CR-006, openstock.mjs): số lượng, mã mới, phiếu gốc và danh sách vào cùng một lần ---------- */
async function openstockApi(req, b, whoNow) {
  if (!["save", "del", "price"].includes(b.a)) throw new Deny(400, "invalid-argument");
  const codes = [...new Set(lockCodes(db, b).filter((c) => okName(c) && Object.hasOwn(db.products || {}, c)))].sort();
  return withLocks(codes, async () => {
    const u = whoNow(), boss = canManageStaff(u), has = (k) => hasRight(u, k), at = boss ? "" : branchOf(u); // sau khi chờ khóa
    const who = { uid: u.uid, name: displayName(u), edit: has("f_edit"), sell: has("s_in") || !!at, make: has("m_edit") && !at, add: has("p_add") && !at, branch: at }; // ở chi nhánh chỉ cần ô quyền Nhập tồn đầu kỳ (f_edit), CR-051
    const r = (b.a === "save" ? otSave : b.a === "del" ? otRemove : otReprice)(db, b, who);
    if (r.error) throw new Deny(r.status, r.error);
    if (!r.ops.length) return { ok: true, done: true };
    const need = b.a === "del" || (b.a === "price" && b.force === true), act = withTicket(req, b.act, need, "settings");
    if (!act) throw new Deny(428, "ticket");
    const w = await writeMany(r.ops, u, act);
    if (w.error) throw new Deny(w.status, w.error);
    return { ok: true };
  });
}
async function transferApi(req, b, whoNow) {
  if (!okName(b.id) || b.id.length > 100) throw new Deny(400, "invalid-argument");
  const src = (b.a === "create" ? b : db.transfers?.[b.id] || db.bmoves?.[b.id])?.lines;
  const codes = [...new Set((Array.isArray(src) ? src : []).map((l) => l?.code).filter((c) => okName(c) && Object.hasOwn(db.products || {}, c)))].sort();
  return withLocks(codes, async () => {
    const u = whoNow(), boss = canManageStaff(u); // sau khi chờ khóa
    const who = { uid: u.uid, name: displayName(u), boss, tOk: hasRight(u, "t_ok"), sell: hasRight(u, "s_out") || hasRight(u, "s_in"), branch: boss ? "" : branchOf(u) };
    // Chủ shop đứng được cả hai bên nhưng vẫn cần quyền: lập, xin hủy thì bán hoặc nhập; các bước trả lời thì xác nhận chuyển hàng.
    if (boss && !(["create", "cancel"].includes(b.a) ? who.sell : who.tOk)) throw new Deny(403, "Bạn chưa được cấp quyền làm bước này");
    const act = b.a === "cancel" ? withTicket(req, b.act, true) : isObj(b.act) ? { ...b.act } : {};
    if (!act) throw new Deny(428, "ticket");
    const reason = b.a === "cancel" && GUARD ? act[WHY] : typeof b.reason === "string" ? b.reason.trim().slice(0, 300) : "";
    if (reason) act[WHY] = reason;
    const atBr = brUser(u);
    if (atBr && b.a === "create") b = { ...b, lines: costLines(db, b.lines) };
    const r = xfStep(db, { ...b, reason }, who);
    if (r.sent) return { sent: r.sent, qty: r.qty };
    if (r.error) throw new Deny(r.status, r.error);
    if (r.ops.length) { const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error); }
    return { ok: true, st: r.doc.st, doc: atBr ? see(db, atBr, u.uid, "transfers", b.id, r.doc, seesCost(u)) : r.doc };
  });
}
/* ---------- nhập một lúc nhiều mã vải (CR-038, nhapvai.mjs): kiểm từng phiếu như /api/set, ghi cả lô một lần ---------- */
async function fabLotApi(req, b, whoNow) {
  const u = whoNow(), by = { uid: u.uid, name: displayName(u) }, r = lotOps(db, b, by);
  if (r.error) throw new Deny(r.status, r.error);
  if (r.done) return { ok: true, done: true };
  const has = (k) => hasRight(u, k), T = { ...db, mats: { ...db.mats }, matmv: { ...db.matmv } }, ops = [];
  for (const x of r.items) {
    const no = (st, m) => { throw new Deny(st, `${x.code}: ${m}`); };
    for (const [c, id, prev, next] of [["mats", x.mid, x.was, x.mat], ["matmv", x.id, undefined, x.doc]]) {
      if (brUser(u) || !canWrite(u, c, id) || (!u.owner && lacks(has, "set", c, id, prev, next, db))) throw new Deny(403, "permission-denied");
      const same = dupBlock(T, "set", c, id, prev, next); if (same) no(409, same);
      T[c][id] = next; ops.push({ kind: "set", c, id, data: next, auto: c === "mats" && !!prev });
    }
    const miss = slipMiss("matmv", x.doc, db.products)[0]; if (miss) no(422, "Phiếu chưa đủ thông tin. " + missText(miss));
    if (supBlock("matmv", undefined, x.doc)) no(422, supText());
    const m = (x.doc.fx ? fxSlipBad(x.doc) : "") || frtBad(T, x.doc); if (m) no(422, m);
    const pb = placeBlock(T, "matmv", undefined, x.doc); if (pb) no(409, pb);
  }
  for (const x of r.items) ops.push(...frtSync(T, x.id, x.doc, by));
  const act = withTicket(req, b.act, false, "matmv"), w = await writeMany(ops, u, act);
  if (w.error) throw new Deny(w.status, w.error);
  return { ok: true };
}
/* ---------- chi nhánh nhập hàng nhà cung cấp (CR-009, nhapcn.mjs) ---------- */
async function buyApi(req, b, whoNow) {
  if (!okName(b.id) || b.id.length > 100) throw new Deny(400, "invalid-argument");
  const codes = [...new Set([...(Array.isArray(b.lines) ? b.lines : []), ...(db.bmoves?.[b.id]?.lines || [])].map((l) => l?.code).filter((c) => okName(c) && Object.hasOwn(db.products || {}, c)))].sort();
  return withLocks(codes, async () => {
    const u = whoNow(), boss = canManageStaff(u), at = brUser(u), who = { uid: u.uid, name: displayName(u), boss, branch: boss ? "" : branchOf(u), ok: hasRight(u, "b_in"), edit: hasRight(u, "o_edit"), cancel: hasRight(u, "o_cancel") };
    const r = buyStep(db, { ...b, log: newId(), reason: "" }, who);
    if (r.error) throw new Deny(r.status, r.error, r.short ? { short: r.short } : undefined);
    const act = withTicket(req, b.act, b.a !== "save");
    if (!act) throw new Deny(428, "ticket");
    if (act[WHY]) for (const o of r.ops) if (o.c === "logs") o.data.why = act[WHY];
    if (r.ops.length) { const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error); }
    return { ok: true, doc: at ? see(db, at, u.uid, "bmoves", b.id, r.doc, seesCost(u)) : r.doc };
  });
}
/* ---------- phiếu đi chi nhánh chuyển thẳng (CR-123, dithang.mjs) ---------- */
// Gọi trong xfSerial. ghi(): cách ghi như cũ, dùng khi chưa chuyển thẳng được; khi đó cho là lý do để báo người lập phiếu.
async function ghiThang(c, id, next, u, act, ghi, them = []) {
  const codes = [...new Set((next.lines || []).map((l) => l?.code).filter((x) => okName(x) && Object.hasOwn(db.products || {}, x)))].sort(), truoc = db[c]?.[id];
  return withLocks(codes, async () => {
    if (db[c]?.[id] !== truoc) return { status: 409, error: "Phiếu vừa được sửa ở máy khác. Xem lại phiếu rồi làm lại" };
    const t = thangOps(db, c, id, next, { uid: u.uid, name: displayName(u) }, { pick: newId(), xf: newId() });
    if (t.error) return { ...(await ghi()), cho: t.error };
    const w = await writeMany([...t.ops, ...them], u, act);
    return w.status === 200 ? { ...w, thang: { br: t.br, qty: t.qty } } : w;
  });
}
const baoThang = (r) => (r.thang ? { thang: r.thang } : r.cho ? { cho: r.cho } : {});
/* ---------- đơn giao từ phiếu sắp hàng (CR-012, giaohang.mjs) ---------- */
const canGiao = (u) => canAssign(u) || (hasRight(u, "s_pick") && !branchOf(u)); // người lập phiếu trở hàng, phiếu sắp hàng chọn được người giao
const shipWorkers = () => Object.entries(db[ACCOUNTS] || {}).filter(([, a]) => a.role === "ship" && !a.locked).map(([uid, a]) => ({ uid, name: a.name, user: a.user }));
// work: người giao gọi từ trang việc (done, cancel). Còn lại là cửa hàng: assign, confirm, back, cancel, agree, refuse.
async function deliApi(req, b, whoNow, work) {
  if (!okName(b.id) || b.id.length > 200) throw new Deny(400, "invalid-argument");
  const d = db.delis?.[b.id], L = [...(d?.hold || []), ...(db.picks?.[b.id]?.lines || [])];
  const codes = b.a === "assign" ? [] : [...new Set(L.map((l) => l?.code).filter((c) => okName(c) && Object.hasOwn(db.products || {}, c)))].sort();
  return withLocks(codes, async () => {
    const u = whoNow(), who = { uid: u.uid, name: displayName(u), ok: hasRight(u, "t_ok") && (canManageStaff(u) || !branchOf(u)) }; // sau khi chờ khóa
    if (b.a === "assign" && !work && !canGiao(u)) throw new Deny(403, "Bạn chưa được cấp quyền giao đơn");
    if (b.a !== "assign" && !work && !who.ok) throw new Deny(403, "Bạn chưa được cấp quyền Xác nhận chuyển hàng, đơn giao");
    const act = b.a === "cancel" && !work ? withTicket(req, b.act, true) : isObj(b.act) ? { ...b.act } : {};
    if (!act) throw new Deny(428, "ticket");
    const reason = b.a === "cancel" && !work && GUARD ? act[WHY] : typeof b.reason === "string" ? b.reason.trim().slice(0, 300) : "";
    if (reason) act[WHY] = reason;
    const x = { ...b, reason };
    const r = work ? deliWork(db, who, x, newId()) : b.a === "assign" ? deliAssign(db, x, who) : deliStep(db, x, who, { move: newId(), pay: newId(), log: newId() });
    if (r.error) throw new Deny(r.status, r.error);
    if (b.a === "confirm" && !work && !u.owner && !hasRight(u, "s_price")) { const m = priceBad(db, "moves", null, r.ops.find((o) => o.c === "moves")?.data); if (m) throw new Deny(422, m); }
    if (r.ops.length) { const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error); }
    return { ok: true, ...(work ? {} : { doc: r.doc || null }) };
  });
}
/* ---------- phí vận chuyển, công nợ đơn vị vận chuyển (CR-014 phần B, vanchuyen.mjs) ---------- */
// fee: phiếu bán vừa làm từ phiếu sắp hàng có phí trở hàng thì ghi phí; unfee: phiếu bán đã hủy thì xóa phí;
// pay: trả nợ một đơn vị (chuyến cũ trước); unpay: hủy một lần trả (cần mật mã và lý do).
async function carrierApi(req, b, whoNow) {
  const u = whoNow(), has = (k) => hasRight(u, k), who = { uid: u.uid, name: displayName(u) }, now = Date.now();
  const sell = ["s_in", "s_ret", "s_out", "s_rets", "s_pick"].some(has);
  let ops = [], act = isObj(b.act) ? { ...b.act } : {};
  if (b.a === "fee") {
    if (!sell) throw new Deny(403, "Bạn chưa được cấp quyền bán hàng");
    const k = typeof b.pick === "string" ? db.picks?.[b.pick] : null, m = typeof b.move === "string" ? db.moves?.[b.move] : null;
    if (!k || !m || m.status === "deleted" || (k.moveId || k.move) !== b.move) throw new Deny(404, "Không tìm thấy phiếu bán làm từ phiếu sắp hàng này");
    const x = exOf(k, b.ex), trip = "mv-" + b.move; // ex: chi phí phát sinh người duyệt ghi lúc xác nhận (CR-042), thay phí ghi sẵn trên phiếu
    if (!x.fee || k.br || tripIds(db, trip).length) return { ok: true, done: true };
    must(feeBad(db, x));
    ops = feeOps(trip, trip.slice(0, 190), { ...x, at: m.at || now, cat: "Vận chuyển trở hàng", note: exNote(x, db.partners?.[m.partner]?.name), ref: { move: b.move, pick: b.pick }, who });
  } else if (b.a === "unfee") {
    if (!sell && !has("o_cancel")) throw new Deny(403, "Bạn chưa được cấp quyền hủy phiếu");
    const m = typeof b.move === "string" ? db.moves?.[b.move] : null;
    if (m && m.status !== "deleted") throw new Deny(409, "Phiếu bán này vẫn còn");
    ops = tripDelIds(db, "mv-" + b.move).map((id) => ({ kind: "del", c: "capital", id }));
  } else if (b.a === "fix") { // CR-082: sửa phí, tiền đã trả ngay trên bảng
    if (!has("i_edit")) throw new Deny(403, "Bạn chưa được cấp quyền ghi chi phí, trả tiền");
    if (!canManageStaff(u) && branchOf(u)) throw new Deny(403, "Nhân viên chi nhánh không sửa công nợ vận chuyển, báo cửa hàng chính");
    if (!okName(b.id) || b.id.length > 40) throw new Deny(400, "invalid-argument");
    const r = carFix(db, b, who, now, b.id);
    if (r.error) throw new Deny(r.status, r.error);
    act = withTicket(req, b.act, true, "capital");
    if (!act) throw new Deny(428, "ticket");
    ops = r.ops;
  } else if (b.a === "pay" || b.a === "unpay") {
    if (!has("i_edit")) throw new Deny(403, "Bạn chưa được cấp quyền ghi chi phí, trả tiền");
    if (!canManageStaff(u) && branchOf(u)) throw new Deny(403, "Nhân viên chi nhánh không trả nợ vận chuyển, báo cửa hàng chính trả");
    if (!okName(b.id) || b.id.length > 60) throw new Deny(400, "invalid-argument");
    if (b.a === "pay") {
      const old = db.carpay?.[b.id];
      if (old) { if (old.by === u.uid) return { ok: true, done: true }; throw new Deny(409, "Lần trả này đã có, tải lại trang"); } // gửi lại do mất mạng
      const r = payOps(db, { car: b.car, amount: b.amount, ...(b.cny === undefined ? {} : { cny: b.cny, rate: b.rate }), method: b.method, note: b.note, now, who, id: b.id });
      if (r.error) throw new Deny(r.status, r.error);
      ops = r.ops;
    } else {
      act = withTicket(req, b.act, true, "carpay");
      if (!act) throw new Deny(428, "ticket");
      const r = unpayOps(db, b.id, who, now);
      if (r.error) throw new Deny(r.status, r.error);
      ops = r.ops;
    }
  } else throw new Deny(400, "invalid-argument");
  if (!ops.length) return { ok: true, done: true };
  const w = await writeMany(ops, u, act);
  if (w.error) throw new Deny(w.status, w.error);
  return { ok: true };
}
/* ---------- đối chiếu thừa, thiếu lúc nhập kho (CR-018, doichieu.mjs) ---------- */
async function reconApi(req, b, whoNow) {
  const u = whoNow();
  if (!hasRight(u, "m_pay") || !hasRight(u, "m_edit")) throw new Deny(403, "Bạn chưa được cấp quyền trả công, sửa sản xuất");
  if (!canManageStaff(u) && branchOf(u)) throw new Deny(403, "Nhân viên chi nhánh không đối chiếu hàng sản xuất");
  const workers = Object.fromEntries(Object.entries(db[ACCOUNTS] || {}).filter(([, a]) => a.role === "cut").map(([uid, a]) => [uid, a.name || a.user]));
  const w0 = { uid: u.uid, name: displayName(u) }, r = b.a ? dcSuaStep(db, b, w0, Date.now(), newId()) : dcSave(db, b, w0, Date.now(), workers); // a: hàng sửa (CR-082)
  if (r.error) throw new Deny(r.status, r.error);
  if (r.done) return { ok: true, done: true };
  const act = r.change ? withTicket(req, b.act, true, "recons") : isObj(b.act) ? { ...b.act } : {};
  if (!act) throw new Deny(428, "ticket");
  const w = await writeMany(r.ops, u, act);
  if (w.error) throw new Deny(w.status, w.error);
  return { ok: true };
}
/* ---------- sửa ngay trên bảng công nợ nhà gia công (CR-082, suaso.mjs): luôn cần mật mã ---------- */
async function suaSoApi(req, b, whoNow) {
  const u = whoNow();
  if (!hasRight(u, "m_pay") || !hasRight(u, "m_edit")) throw new Deny(403, "Bạn chưa được cấp quyền trả công, sửa sản xuất");
  if (!canManageStaff(u) && branchOf(u)) throw new Deny(403, "Nhân viên chi nhánh không sửa công nợ nhà gia công");
  const r = ssSave(db, b, { uid: u.uid, name: displayName(u), all: canManageStaff(u), done: hasRight(u, "m_done") }, Date.now());
  if (r.error) throw new Deny(r.status, r.error);
  const act = withTicket(req, b.act, true, "mprod"); if (!act) throw new Deny(428, "ticket");
  const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error);
  return { ok: true, n: r.ops.length };
}
/* ---------- sửa phiếu báo cắt đã lưu (CR-101, suacat.mjs): luôn cần mật mã ---------- */
// Quyền như nút Xóa phiếu của app: Admin, Chủ shop, hoặc người lập phiếu có quyền sửa sản xuất
const suaCatDuoc = (u, d) => isMember(u) && !isWorker(u) && hasRight(u, "m_edit") && (canManageStaff(u) || (!branchOf(u) && !!d && d.by === u.uid));
async function suaCatApi(req, b, whoNow) {
  const u = whoNow(); if (!suaCatDuoc(u, db.mprod?.[b.id])) throw new Deny(403, "Bạn không sửa được phiếu này");
  const r = scLuu(db, { uid: u.uid, name: displayName(u) }, b, newId);
  if (r.done) return { ok: true }; if (r.error) throw new Deny(r.status, r.error);
  const act = withTicket(req, b.act, true, "mprod"); if (!act) throw new Deny(428, "ticket");
  const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error);
  return { ok: true };
}
/* ---------- bot Zalo chạy trong server (CR-120, botzalo.mjs) ---------- */
const ghiCauHoi = (h, ly) => xfSerial(async () => { const ops = cqGop(db[BOTQ], h, ly, Date.now()); return ops.length ? writeMany(ops, { uid: "bot" }, {}) : { status: 400, error: "bad-request" }; });
const botTraHang = (q) => traHang(db, q, soDoBot(db[BOTCF]?.khach?.data?.soDo));
const ZALO = (() => {
  const token = (process.env.ZALO_BOT_TOKEN || "").trim(), cf = botAiConfig(process.env);
  if (!token || !cf) return null;
  const gia = process.env.ZALO_API_URL || ""; // chỉ để test
  return { khoa: khoaWebhook(token), bot: makeBotZalo({
    token, staff: (process.env.STAFF_CHAT_ID || "").trim(), ai: makeBotAi(cf), ...(/^http:\/\/127\.0\.0\.1:\d+$/.test(gia) ? { url: gia } : {}),
    kho: {
      chat: (id) => db.botchat?.[id], dsChat: () => Object.entries(db.botchat || {}), khach: (id) => db.botkh?.[id], dem: () => db.botst?.ngay,
      ghi: async (ops) => { const w = await writeMany(ops, { uid: "bot" }, {}); if (w.error) throw new Error("ghi-loi"); },
    },
    cauHinh: () => cfBot(db[BOTCF]?.khach), traHang: (q) => traHangBot(db, q, soDoBot(db[BOTCF]?.khach?.data?.soDo)), baoCauHoi: ghiCauHoi,
  }) };
})();
/* ---------- cấu hình bot khách hàng (CR-081, botcf.mjs) ---------- */
let botTT = null; // tín hiệu gần nhất của bot: chỉ trong bộ nhớ, không vào database, lịch sử
const botTrangThai = () => {
  const ngoai = botTT ? { ...botTT, song: Date.now() - botTT.at < 3 * 60000 } : null; // bot Python chạy riêng
  if (!ZALO || (ngoai?.song && !NOI_KHACH.day())) return ngoai;
  return { ...ZALO.bot.trangThai(), at: Date.now(), v: db[BOTCF]?.khach?.v || 0, song: true, trong: true };
};
/* Nối Zalo với trang này (CR-120). Một token chỉ nối một nơi: trang dev và bản thật dùng chung token thì nối bên này là bên kia mất.
   Dùng chung cho bot khách (/api/bot/zalo) và bot nhân viên (/api/bot/zalonb, CR-122). layBot(): { khoa, bot } hoặc null. */
function taoNoi(duong, layBot) {
  let nho = { at: 0, dc: "", la: "" }; // dc: địa chỉ Zalo đang gửi tin tới, "" là chưa nối, null là không hỏi được; la: địa chỉ của trang này
  const diaChi = (goc) => goc + duong;
  async function hoi(req, moi) {
    const Z = layBot();
    if (moi || Date.now() - nho.at > 60e3) {
      const [r, ten] = await Promise.all([Z.bot.goi("getWebhookInfo"), Z.bot.hoiTen()]);
      nho = { ...nho, at: Date.now(), dc: r.ok ? String(r.result?.url || "") : r.error_code === 404 && ten ? "" : null }; // chưa nối thì Zalo trả 404
    }
    const { dc } = nho; if (dc === null) return "loi"; if (!dc) return "chua";
    const nha = [req.headers.host, ...String(req.headers["x-forwarded-host"] || "").split(",")].map((h) => String(h || "").trim()).filter(Boolean);
    const day = nha.some((h) => dc === diaChi("https://" + h) || dc === diaChi("http://" + h));
    nho.la = day ? dc : ""; return day ? "day" : "khac";
  }
  async function dat(req, b, u) {
    const Z = layBot();
    if (!u.owner) throw new Deny(403, "permission-denied");
    if (typeof b?.bat !== "boolean") throw new Deny(400, "bad-request");
    if (!Z) throw new Deny(409, "Máy chủ chưa khai đủ khóa của bot");
    const ngat = () => Z.bot.goi("deleteWebhook"), HONG = "Zalo chưa nhận, thử lại sau";
    if (!b.bat) {
      const noi = await hoi(req, true);
      if (noi === "khac") throw new Deny(409, "Bot đang nối với trang khác, vào trang đó để ngắt");
      if (noi === "loi" || (noi === "day" && !(await ngat()).ok)) throw new Deny(502, HONG);
    } else {
      const goc = String(req.headers.origin || ""), la = diaChi(goc); // sameOrigin đã kiểm Origin là trang này
      if (!goc || !(goc.startsWith("https://") || process.env.ZALO_API_URL)) throw new Deny(400, "Chỉ nối được khi mở app bằng địa chỉ https");
      const noi = await hoi(req, true), cu = noi === "khac" ? nho.dc : ""; if (noi === "loi") throw new Deny(502, HONG);
      if (cu && b.gianh !== true) throw new Deny(409, "Bot đang nối với trang khác. Bấm Nối Zalo lần nữa để chuyển về đây");
      const noiToi = async (url) => { const r = await Z.bot.goi("setWebhook", { url, secret_token: Z.khoa }); return { ok: r.ok, goiDuoc: r.ok && r.result?.verification?.ok !== false }; };
      const r = await noiToi(la);
      if (!r.ok) { nho.at = 0; throw new Deny(502, HONG); }
      if (!r.goiDuoc) { // trả về trang cũ: khóa tính từ token nên hai trang dùng chung
        const lai = cu && (await noiToi(cu)).ok; if (!lai) await ngat(); nho.at = 0;
        throw new Deny(502, "Zalo không gọi được tới trang này nên chưa nối. " + (!cu ? "Thử lại sau vài phút" : lai ? "Bot đã nối lại với trang cũ" : "Trang cũ cũng đã mất kết nối, vào trang cũ bấm Nối Zalo"));
      }
    }
    return { noi: await hoi(req, true) };
  }
  return { hoi, dat, day: () => !!nho.la && nho.dc === nho.la };
}
const NOI_KHACH = taoNoi("/api/bot/zalo", () => ZALO), NOI_NB = taoNoi("/api/bot/zalonb", () => ZALO_NB);
const thieuZalo = () => ["ZALO_BOT_TOKEN", "GEMINI_API_KEY", "STAFF_CHAT_ID"].filter((k) => !(process.env[k] || "").trim());
/* ---------- bot cho nhóm nhân viên (CR-122, botnb.mjs) ---------- */
const NB_TOKEN = (process.env.ZALO_BOT_NB_TOKEN || "").trim(), nbTrung = () => !!NB_TOKEN && NB_TOKEN === (process.env.ZALO_BOT_TOKEN || "").trim(); // trùng token thì khách nhắn cũng vào bot này: không chạy
const ZALO_NB = (() => {
  if (!NB_TOKEN || nbTrung()) return null;
  const cf = botAiConfig(process.env), gia = process.env.ZALO_API_URL || "";
  return { khoa: khoaWebhook(NB_TOKEN), bot: makeBotNb({ token: NB_TOKEN, ai: cf ? makeBotAi(cf) : null, db: () => db, ...(/^http:\/\/127\.0\.0\.1:\d+$/.test(gia) ? { url: gia } : {}),
    ghi: async (ops) => { const w = await writeMany(ops, { uid: "bot" }, {}); if (w.error) throw new Error("ghi-loi"); } }) };
})();
async function botNbApi(req, b, whoNow) {
  const u = whoNow(); if (!u.owner) throw new Deny(403, "permission-denied");
  if (b.a === "noi") return NOI_NB.dat(req, b, u);
  if (b.a !== "duyet" && b.a !== "bo") throw new Deny(400, "bad-request");
  if (!ZALO_NB) throw new Deny(409, "Máy chủ chưa khai đủ khóa của bot");
  if (!(await (b.a === "duyet" ? ZALO_NB.bot.duyet(b.ma, displayName(u)) : ZALO_NB.bot.bo(b.ma)))) throw new Deny(404, "Nhóm này không còn trong danh sách");
  return { ok: true, nhom: ZALO_NB.bot.nhom() };
}
async function botcfApi(req, b, whoNow) {
  const u = whoNow(); if (!canManageStaff(u)) throw new Deny(403, "permission-denied");
  const x = cfSach(b.data); if (x.error) throw new Deny(400, x.error, x.o ? { o: x.o } : {});
  const cu = db[BOTCF]?.khach;
  if (b.v !== (cu?.v || 0)) throw new Deny(409, `${cu?.byName || "Người khác"} vừa lưu bản khác. Chữ bạn đang gõ vẫn còn, tải bản mới để so lại.`);
  const act = withTicket(req, b.act, !!cu, BOTCF); if (!act) throw new Deny(428, "ticket");
  if (!("soDo" in x.data) && cu?.data?.soDo) x.data.soDo = cu.data.soDo; // trang mở từ trước, bản cũ chưa có bảng số đo: giữ bảng đang lưu (CR-096)
  const data = cfMoi(cu, x.data, { uid: u.uid, name: displayName(u) }, Date.now());
  okWrite(await writeMany([{ kind: "set", c: BOTCF, id: "khach", data }, ...cqXoa(db[BOTQ], b.xong)], u, act)); // xong: câu chưa trả lời được vừa điền câu trả lời (CR-094)
  return { ok: true, v: data.v, nhac: cfNhac(x.data, db.products), ...(act[USED] ? { why: true } : {}) };
}
/* ---------- chấm công, lương nhân viên (CR-077, luong.mjs) ---------- */
async function luongApi(req, b, whoNow) {
  const u = whoNow(); if (!isMember(u) || isWorker(u)) throw new Deny(403, "permission-denied");
  const mgr = canManageStaff(u), br = mgr ? "" : branchOf(u), luong = hasRight(u, "i_edit") && !br;
  const r = lgStep(db, b, { uid: u.uid, name: displayName(u), cong: hasRight(u, "l_cong") || luong, luong, place: mgr || luong ? "*" : br }, Date.now(), newId());
  if (r.error) throw new Deny(r.status, r.error);
  if (!r.ops.length) return { ok: true, done: true };
  const act = withTicket(req, b.act, !!r.need, "emps"); if (!act) throw new Deny(428, "ticket");
  const w = await writeMany(r.ops, u, act); if (w.error) throw new Deny(w.status, w.error);
  return { ok: true, ...(r.id ? { id: r.id } : {}), ...(act[USED] ? { why: true } : {}) };
}
// Danh sách lương cũ (settings/expmulti) thành hồ sơ nhân viên: lúc khởi động và sau khi khôi phục bản sao lưu cũ
async function luongMoi() {
  const ops = lgMigrate(db, Date.now(), newId); if (!ops.length) return;
  await store.saveMany(ops); for (const o of ops) { (db[o.c] ||= {})[o.id] = o.data; broadcast({ type: "set", c: o.c, id: o.id, data: o.data }); }
  console.log(`Đã chuyển ${ops.filter((o) => o.c === "emps").length} nhân viên từ bảng lương cũ sang Lương nhân viên (CR-077)`);
}
// Ghi thẳng làm hỏng phiếu đang chuyển: trả câu báo lỗi, "" nếu được.
function transferBlock(c, id, prev, next) {
  if (c === "products" && prev) {
    for (const k of xfBusy(db, id)) {
      const i = k.lastIndexOf("__"), color = k.slice(0, i), size = k.slice(i + 2);
      if (!next || !(next.colors || []).includes(color) || (size && !(next.sizes || []).includes(size))) return `Mã ${id} ${color} ${size} đang nằm trong phiếu chuyển hàng chưa xong`;
    }
  }
  if (c === "branches" && prev && (!next || next.status === "deleted") && xfPending(db, id)) return "Chi nhánh còn phiếu chuyển hàng chưa xong";
  return "";
}
const XF_KEYS = ["br", "type", "lines", "status", "dest", "fee", "feeM", "feeCap", "at", "xf"];
const isXf = (d) => d?.type === "in" || d?.type === "back";
const xfDirect = (prev, next) => (isXf(prev) || isXf(next)) && (!prev || !next || XF_KEYS.some((k) => JSON.stringify(prev[k]) !== JSON.stringify(next[k])));

/* ---------- tài khoản (docs/spec/06 mục 6.2) ---------- */
const memberDoc = (a, prev) => ({ joinedAt: Date.now(), ...(prev || {}), role: a.role === "shop" ? "editor" : "contributor", name: a.name, email: a.email || "" });
// Lúc khởi động (CR-014 A): khách cũ đã có phiếu, thanh toán ở nơi khác thì đánh dấu dùng chung đúng những nơi đó, để màn hình mọi nơi giữ như trước.
// Chỉ chạm khách chưa có trường share; dữ liệu nạp lại từ bản cũ thì lần khởi động sau tự làm.
{
  const idx = legacyIndex(db), ops = [];
  for (const [id, p] of Object.entries(db.partners || {})) {
    if (!p || p.kind !== "customer" || Object.hasOwn(p, "share")) continue;
    const share = legacyShare(db, id, p, idx);
    if (share.length) ops.push({ kind: "set", c: "partners", id, data: { ...p, share } });
  }
  if (ops.length) { // một lần ghi (một giao dịch MySQL, một lần ghi file)
    await store.saveMany(ops);
    for (const o of ops) db.partners[o.id] = o.data;
    console.log(`Đã đánh dấu dùng chung cho ${ops.length} khách đã mua ở nhiều nơi (CR-014 A)`);
  }
}
{ // CR-102: bản tóm tắt bán lại vải, NVL cho khách, dựng lại từ phiếu khi dữ liệu nạp từ file
  const ops = bvBoot(db);
  if (ops.length) { await store.saveMany(ops); for (const o of ops) if (o.kind === "del") delete db[o.c][o.id]; else (db[o.c] ||= {})[o.id] = o.data; }
}
{ // CR-092: hàng cắt đầu kỳ nhập nhầm chỗ thì chuyển về kho cắt nháp
  const ops = catFix(db);
  if (ops.length) { await store.saveMany(ops); for (const o of ops) db[o.c][o.id] = o.data; console.log(`Đã chuyển hàng cắt đầu kỳ về kho cắt nháp: ${ops.length} bản ghi (CR-092)`); }
}
await luongMoi();
// Lúc khởi động: tài khoản đăng nhập bằng email từ trước được đặt tên (phần trước @), giữ nguyên mật khẩu và quyền.
if (!NO_AUTH) {
  const m = migrateAccounts({ users, docs: db, ownerEmails: ownerEmails() });
  const put = async (c, id, d) => { (db[c] ||= {})[id] = d; await store.saveDoc(c, id, d); };
  for (const [id, d] of Object.entries(m.staff)) await put("staff", id, d);
  for (const [id, d] of Object.entries(m.accounts)) await put(ACCOUNTS, id, d);
  for (const e of m.dropInvites) { delete db.invites[e]; await store.delDoc("invites", e); }
  // Khôi phục bản sao lưu cũ: người được tạo, đổi vai trò sau bản đó thiếu hoặc sai dòng quyền, thì nhận lại quyền mẫu của vai trò.
  for (const [uid, a] of Object.entries(db[ACCOUNTS] || {})) {
    const key = keyOfUid(uid);
    if (!key || userByKey(key).owner || NO_STAFF.includes(a.role) || !a.role) continue;
    const r = db.staff?.[uid]?.rights;
    if (db.staff?.[uid] && !!r?.a_staff === (a.role === "shop") && (a.role !== "shop" || db.staff[uid].rv)) continue; // a_staff lệch vai trò: quyền của vai trò cũ; Chủ shop chưa có rv: từ trước CR-023
    await put("staff", uid, staffDoc(cleanRights(a.role)));
    if (!db.members?.[uid]) await put("members", uid, memberDoc(a));
    console.log(`Tài khoản ${a.user} thiếu hoặc sai dòng quyền, đã đặt lại quyền mẫu của vai trò`);
  }
  // CR-043, chạy một lần: trước đây Khách trả, xóa khoản thu ở chi nhánh chỉ cần quyền Bán hàng. Tài khoản Cửa hàng chi nhánh được bật sẵn hai quyền đó để không mất việc.
  if (!db.meta?.cr043) {
    for (const [uid, a] of Object.entries(db[ACCOUNTS] || {})) {
      const st = db.staff?.[uid]; if (a.role !== "branch" || !isObj(st?.rights) || !st.rights.s_out) continue;
      await put("staff", uid, staffDoc({ ...st.rights, s_ret: true, y_del: true }));
    }
    await put("meta", "cr043", { at: Date.now() });
  }
  const n = Object.keys(m.accounts).length;
  if (n) console.log(`Đã đặt tên tài khoản cho ${n} người đăng nhập bằng email trước đây`);
  if (!Object.keys(users).some((k) => ownerEmails().includes(k))) console.warn("Chưa có tài khoản Admin. Tạo bằng: node local/reset-password.mjs <email trong OWNER_EMAILS>");
}
// Mọi thay đổi tài khoản chạy lần lượt: hai người tạo cùng một tên thì chỉ một người được.
let accChain = Promise.resolve();
const serial = (fn) => { const p = accChain.then(fn); accChain = p.catch(() => {}); return p; };
class Deny extends Error { constructor(status, msg, more) { super(msg); this.status = status; this.more = more; } } // more: trường gửi kèm câu báo
const must = (msg, status = 400) => { if (msg) throw new Deny(status, msg); }; // msg rỗng hoặc false: hợp lệ
const okWrite = (r) => { if (r.status !== 200) throw new Deny(r.status, "Chưa lưu được, thử lại sau"); };

// "all": toàn bộ; "name": chỉ tên tài khoản, tên hiển thị (Admin sửa Admin); "": không được đụng vào.
const canEditAcc = (u, x) => (x.owner ? (u.owner ? "name" : "") : u.owner || (MEMBER.includes(x.role) && x.vai !== "owner") ? "all" : "");
function accountList(u) {
  const jobs = {}; // số việc chưa xong của từng người cắt, người giao
  for (const [id, j] of Object.entries(db.cutjobs || {})) if (db.cutords?.[id]?.status === "open") jobs[j.to] = (jobs[j.to] || 0) + 1;
  for (const [id, j] of Object.entries(db.shipjobs || {})) if (j.st !== "done" && db.moves?.[id]) jobs[j.to] = (jobs[j.to] || 0) + 1;
  for (const [uid, n] of Object.entries(deliJobs(db))) jobs[uid] = (jobs[uid] || 0) + n; // đơn giao từ phiếu sắp hàng (CR-012)
  return Object.keys(users).map((k) => userByKey(k)).filter((x) => db[ACCOUNTS]?.[x.uid]).map((x) => ({
    uid: x.uid, user: x.user, name: x.name, role: x.role, locked: x.locked, vai: x.vai, seenAt: +db.members?.[x.uid]?.seenAt || 0, jobs: jobs[x.uid] || 0,
    email: x.owner && !u.owner ? "" : x.email, can: canEditAcc(u, x), ...(x.role === "ship" && !x.owner ? { rights: { s_pick: db[ACCOUNTS][x.uid].pick !== false } } : x.role === "cut" && !x.owner ? { rights: { m_edit: db[ACCOUNTS][x.uid].selfcut !== false } } : db.staff?.[x.uid] && !x.owner ? { rights: fillRights(db.staff[x.uid].rights || {}, x.role) } : {}),
  }));
}
function mustEmail(email, uid) {
  must(checkEmail(email));
  must(ownerEmails().includes(email) && "Email này là của Admin, hãy dùng email khác");
  const dup = Object.entries(db[ACCOUNTS] || {}).some(([id, a]) => id !== uid && a.email === email && keyOfUid(id)) || (Object.hasOwn(users, email) && users[email].uid !== uid);
  must(dup && "Email này đã dùng cho tài khoản khác");
}
const mustFree = (user, uid) => must(Object.entries(db[ACCOUNTS] || {}).some(([id, a]) => id !== uid && a.user === user && keyOfUid(id)) && "Tên tài khoản này đã có người dùng", 409);
const mustRole = (u, role) => {
  must(!(MEMBER.includes(role) || role === "shop" || role === "fab") && "Chọn vai trò cho tài khoản");
  must(role === "shop" && !u.owner && "Chỉ Admin cấp được vai trò Chủ shop", 403);
  must(role === "fab" && !u.owner && "Chỉ Admin cho vào phần Bán vải được", 403);
};
// Vai trò bên Bán vải (CR-037): chỉ Admin đặt. Người cắt, người giao của Kamyhome chỉ có trang việc của mình.
function vaiOf(u, role, vai) {
  const r = String(vai || "");
  must(!!r && !u.owner && "Chỉ Admin cho vào phần Bán vải được", 403);
  must(!!r && !VAI_ROLES.includes(r) && "Chọn vai trò bên Bán vải");
  must(!!r && WORKER.includes(role) && "Nhân viên cắt, Nhân viên giao không vào phần Bán vải được. Đổi vai trò trước");
  must(role === "fab" && !r && "Chọn vai trò bên Bán vải");
  return r;
}
const liveBranch = (id) => typeof id === "string" && Object.hasOwn(db.branches || {}, id) && db.branches[id].status !== "deleted";
// Vai trò Cửa hàng chi nhánh gắn với đúng một chi nhánh (CR-009). Ghi tên vào danh sách nhân viên của chi nhánh đó, gỡ khỏi chi nhánh khác.
async function putBranch(uid, br, write) {
  for (const [id, b] of Object.entries(db.branches || {})) {
    const L = b.staff || [], has = L.includes(uid);
    if (has !== (id === br)) await write("update", "branches", id, { staff: id === br ? [...L, uid] : L.filter((x) => x !== uid) });
  }
}
const cleanName = (s, d) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || d;
const cleanEmail = (s) => String(s ?? "").trim().toLowerCase();

async function accountApi(op, b, u, req) {
  let act = b.act;
  const write = async (kind, c, uid, d) => okWrite(await writeDoc(kind, c, uid, d, "", u, act));
  if (op === "create") {
    const user = normUser(b.user), email = cleanEmail(b.email), role = String(b.role || "");
    mustRole(u, role);
    must(checkUser(user)); mustFree(user);
    must(role === "shop" && !email && "Tài khoản Chủ shop cần có email");
    if (email) mustEmail(email);
    must(role === "branch" && !liveBranch(b.br) && "Chọn chi nhánh cho tài khoản Cửa hàng chi nhánh");
    must(checkPw(b.password, user));
    const fab = vaiOf(u, role, b.vai);
    const rights = cleanRights(role);
    for (const k of RIGHT_KEYS) if (k !== "p_view" && k !== "a_staff" && !hasRight(u, k)) rights[k] = false; // không cấp quyền mà người tạo đang bị tắt
    const uid = newId(28), key = "u:" + uid, salt = crypto.randomBytes(16).toString("hex"), name = cleanName(b.name, user);
    const a = { user, name, email, role, locked: false, at: Date.now(), by: u.uid, ...(fab ? { vai: fab } : {}) };
    users[key] = { uid, name, salt, hash: hashPw(b.password, salt) };
    try {
      await store.saveUser(key, users[key]);
      if (!NO_STAFF.includes(role)) {
        await write("set", "members", uid, memberDoc(a));
        await write("set", "staff", uid, staffDoc(rights));
      }
      if (role === "branch") await putBranch(uid, b.br, write);
      await write("set", ACCOUNTS, uid, role === "ship" && !hasRight(u, "s_pick") ? { ...a, pick: false } : role === "cut" && !hasRight(u, "m_edit") ? { ...a, selfcut: false } : a); // không cấp quyền mà người tạo đang bị tắt
    } catch (e) {
      delete users[key];
      await store.delUser(key).catch(() => {});
      for (const c of ["members", "staff"]) if (db[c]?.[uid]) await writeDoc("del", c, uid, null, "", u, act);
      if (role === "branch") await putBranch(uid, "", write).catch(() => {});
      if (e instanceof Deny) throw e;
      console.error("Lỗi tạo tài khoản:", e.message);
      throw new Deny(503, "Chưa lưu được, thử lại sau");
    }
    return { uid, user };
  }
  const uid = String(b.uid || ""), key = keyOfUid(uid), x = key ? userByKey(key) : null;
  const cur = x && Object.hasOwn(db[ACCOUNTS] || {}, uid) ? db[ACCOUNTS][uid] : null;
  must(!cur && "Không tìm thấy tài khoản này", 404);
  const can = canEditAcc(u, x);
  must((!can || (can === "name" && op !== "update")) && "Không có quyền sửa tài khoản này", 403);
  if (op === "update") {
    const a = { ...cur };
    must(can === "name" && ["email", "role", "locked", "rights", "vai"].some((k) => b[k] !== undefined) && "Với Admin chỉ sửa được tên tài khoản và tên hiển thị", 403);
    if (b.user !== undefined) { a.user = normUser(b.user); must(checkUser(a.user)); mustFree(a.user, uid); }
    if (b.name !== undefined) a.name = cleanName(b.name, a.user);
    if (b.role !== undefined) { mustRole(u, b.role); a.role = b.role; }
    if (b.email !== undefined) { a.email = cleanEmail(b.email); if (a.email && a.email !== cur.email) mustEmail(a.email, uid); }
    must(a.role === "shop" && !a.email && "Tài khoản Chủ shop cần có email");
    if (b.locked !== undefined) a.locked = !!b.locked;
    const worker = NO_STAFF.includes(a.role), newRole = a.role !== cur.role;
    const toBr = b.br !== undefined ? String(b.br || "") : newRole && a.role === "branch" ? branchOf({ uid, email: a.email }) : null; // null: không đổi nơi làm việc
    must(a.role === "branch" && toBr !== null && !liveBranch(toBr) && "Chọn chi nhánh cho tài khoản Cửa hàng chi nhánh");
    must(toBr && !liveBranch(toBr) && "Không tìm thấy chi nhánh này");
    if (b.vai !== undefined || newRole) { // đổi sang người cắt, người giao thì thôi vào Bán vải
      const fab = b.vai !== undefined ? (must(!u.owner && "Chỉ Admin cho vào phần Bán vải được", 403), vaiOf(u, a.role, b.vai)) : WORKER.includes(a.role) ? "" : cur.vai || "";
      must(a.role === "fab" && !fab && "Chọn vai trò bên Bán vải");
      if (fab) a.vai = fab; else delete a.vai;
    }
    // Nhân viên giao chỉ có một quyền: Lập phiếu sắp hàng (CR-027), lưu ở accounts.pick, mặc định bật
    const shipR = a.role === "ship" && !newRole && isObj(b.rights) && Object.keys(b.rights).every((k) => k === "s_pick");
    if (shipR && b.rights.s_pick !== undefined) {
      must(!!b.rights.s_pick && cur.pick === false && !hasRight(u, "s_pick") && "Chỉ cấp được quyền mà bạn đang có", 403);
      a.pick = !!b.rights.s_pick;
    }
    // Nhân viên cắt chỉ có một quyền: Tự cắt hàng (CR-049), lưu ở accounts.selfcut, mặc định bật
    const cutR = a.role === "cut" && !newRole && isObj(b.rights) && Object.keys(b.rights).every((k) => k === "m_edit");
    if (cutR && b.rights.m_edit !== undefined) {
      must(!!b.rights.m_edit && cur.selfcut === false && !hasRight(u, "m_edit") && "Chỉ cấp được quyền mà bạn đang có", 403);
      a.selfcut = !!b.rights.m_edit;
    }
    if (newRole) { delete a.selfcut; if (a.role === "cut" && !hasRight(u, "m_edit")) a.selfcut = false; }
    if (newRole) { delete a.pick; if (a.role === "ship" && !hasRight(u, "s_pick")) a.pick = false; }
    must(b.rights !== undefined && !shipR && !cutR && (!isObj(b.rights) || worker) && "Vai trò này không có quyền chi tiết");
    const old = db.staff?.[uid], rights = !x.owner && !worker && (newRole || b.rights || !old) ? cleanRights(a.role, b.rights) : null;
    if (rights) {
      if (!b.rights) for (const k of RIGHT_KEYS) if (k !== "p_view" && k !== "a_staff" && !hasRight(u, k)) rights[k] = false;
      must(overGrant(rights, newRole ? null : old?.rights, (k) => hasRight(u, k)) && "Chỉ cấp được quyền mà bạn đang có", 403);
    }
    if (!x.owner && (newRole || (a.locked && !cur.locked))) await dropSessions(key);
    if (!x.owner) {
      if (!worker) {
        await write("set", "members", uid, memberDoc(a, db.members?.[uid]));
        if (toBr !== null) await putBranch(uid, toBr, write);
        if (rights) await write("set", "staff", uid, staffDoc(rights));
      }
      await write("set", ACCOUNTS, uid, a);
      if (worker) for (const c of ["staff", "members"]) if (db[c]?.[uid]) await write("del", c, uid, null);
    } else await write("set", ACCOUNTS, uid, a);
    return { uid, user: a.user };
  }
  if (op === "password") {
    must(!!cur.vai && !u.owner && "Người này vào được cả phần Bán vải, chỉ Admin đặt lại được mật khẩu", 403);
    must(checkPw(b.password, cur.user));
    const old = users[key], salt = crypto.randomBytes(16).toString("hex");
    users[key] = { ...old, salt, hash: hashPw(b.password, salt) };
    try { await store.saveUser(key, users[key]); }
    catch (e) { users[key] = old; console.error("Lỗi ghi DB:", e.message); throw new Deny(503, "Chưa lưu được, thử lại sau"); }
    fails.delete(cur.user);
    await dropSessions(key);
    await write("set", ACCOUNTS, uid, { ...cur, pwAt: Date.now() }); // lịch sử ghi "đã đặt lại", không có mật khẩu
    return { uid };
  }
  if (op === "delete") {
    act = withTicket(req, act, true);
    must(!act && "Cần nhập mật mã và lý do để xóa tài khoản", 428);
    // Khóa trước: lỗi giữa chừng thì tài khoản vẫn không vào được.
    await write("set", ACCOUNTS, uid, { ...cur, locked: true });
    await dropSessions(key);
    // Bỏ mật khẩu trước, rồi bỏ tài khoản, quyền trong một lần ghi. Hỏng ở bước nào cũng còn trong danh sách để bấm xóa lại, quyền chưa mất.
    const old = users[key], stop = () => { throw new Deny(503, "Chưa xóa được, tài khoản đã bị khóa. Bấm Xóa lại lần nữa"); };
    delete users[key];
    try { await store.delUser(key); }
    catch (e) { users[key] = old; console.error("Lỗi ghi DB:", e.message); stop(); }
    const r = await writeMany(["staff", "members", ACCOUNTS].filter((c) => db[c]?.[uid]).map((c) => ({ kind: "del", c, id: uid })), u, act);
    if (r.status !== 200) { users[key] = old; await store.saveUser(key, old).catch((e) => console.error("Lỗi ghi DB:", e.message)); stop(); }
    return { uid };
  }
  throw new Deny(404, "not_found");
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
const jsonBody = async (req, limit) => JSON.parse((await body(req, limit)).toString("utf8") || "{}");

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
   Dời dấu } về cuối dòng 51. Điện thoại không đổi gì.
   Mỗi nhóm chỉ áp khi MỌI chuỗi của nhóm khớp đúng một lần (khách đã sửa file thì nhóm đó bỏ qua, nhóm khác vẫn chạy). */
const HTML_FIXES = {
  // CR-066: tên hiện trên giao diện là KAMY. Không đổi BRAND: đó là khóa lưu cài đặt, bản nháp trên máy người dùng
  ten_kamy: [["<title>kamyhome</title>", "<title>KAMY</title>"], ["<h1>kamy<b>home</b></h1>", "<h1>KAMY</h1>"]],
  // CR-059: phông chữ Google tải sau, không chặn trang vẽ; mạng chậm thì màn chờ vẫn hiện ngay.
  phong_chu: [
    ['&display=swap" rel="stylesheet">', '&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'">'],
  ],
  // Script của app nằm trong một khối { }: biến let/const và hàm async không ra phạm vi toàn cục.
  // Mở một cửa đọc (getter, đọc lúc gọi) cho kamy-patch.js. Thiếu nhóm này thì patch tự tắt phần cần dữ liệu app.
  // Quyền xem lịch sử chỉnh sửa: ô tích trong màn Nhân viên, nhóm Quản trị.
  bao_doi_quyen: [["toast('Chủ shop vừa thay đổi quyền của bạn. App", "toast('Quyền của bạn vừa được thay đổi. App"]], // Chủ shop cũng bị Admin đổi quyền (CR-023)
  quyen_lich_su: [["['Quản trị',[['a_staff','Quản lý nhân viên']]]", "['Quản trị',[['a_staff','Quản lý nhân viên'],['h_view','Xem lịch sử chỉnh sửa'],['t_ok','Xác nhận chuyển hàng, đơn giao']]]"]],
  kp_app: [
    ["<script>\n{\nconst $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];",
     "<script>\n{\nconst $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];" +
     "window.KPAPP={get isOwn(){return isOwn},get admin(){return admin},get P(){return P},get PA(){return PA},get MB(){return MB}," +
     "get OT(){return OT},get BRS(){return BRS},ask:(...a)=>ask(...a),get db(){return db},get me(){return me},get TYPES(){return TYPES},get editing(){return editing||PICK_EDIT},get REASON(){return REASON},get RGR(){return RGR}," +
     "R:k=>R(k),K:(c,z)=>K(c,z),myNm:()=>myNm(),toast:(...a)=>toast(...a),get BRC(){return BRC},sheet:h=>sheet(h),close:()=>close(),myBr:()=>myBr(),otSave:r=>otSave(r),otPc:(c,o)=>otPc(c,o),otFirst:()=>otFirst(),brStock:b=>brStock(b),get MH(){return MH},get MP(){return MP},get MU(){return MU},fifoVal:w=>fifoVal(w),pcost:(c,o)=>pcost(c,o)," +
     // CR-015 (kamy-phieu.js): hàm khôi phục và form sửa của app
     "get MV(){return MV},get PY(){return PY},get BM(){return BM},get BPY(){return BPY},get CO(){return CO},get SH(){return SH},get MATS(){return MATS},get MSUP(){return MSUP},get BRTY(){return BRTY},get BS(){return BS},ono:i=>ono(i),slH:(k,a)=>slH(k,a),slLoad:()=>slLoad(),brLoad:()=>brLoad(),leaveOk:l=>leaveOk(l)," +
     "restoreLog:x=>restoreLog(x),brRestore:m=>brRestore(m),bPaidOf:m=>bPaidOf(m),openConfirm:o=>openConfirm(o),brNew:(t,b,p)=>brNew(t,b,p),brDraw:()=>brDraw(),viewOrder:i=>viewOrder(i),brDoc:i=>brDoc(i),viewPay:i=>viewPay(i),capForm:(k,p)=>capForm(k,p),matMove:(t,p)=>matMove(t,p),loadPick:(k,t)=>loadPick(k,t),coEdit:k=>coEdit(k),shEdit:k=>shEdit(k),paInG:(k,b)=>paInG(k,b),openPartner:i=>openPartner(i),openProduct:c=>openProduct(c),supForm:i=>supForm(i),mUnitForm:(i,s)=>mUnitForm(i,s),balance:i=>balance(i)," +
     // CR-006 B (kamy-dauky.js), gợi ý mã (kamy-goiy.js)
     "exportPdf:(...a)=>exportPdf(...a),coNew:async c=>{await coEdit(null);if(PRD.cord&&!PRD.cord.id)mAdd(c)},get BOM(){return BOM},get loaded(){return loaded},get STG(){return STG},get OTS(){return OTS},set dirty(v){sheetDirty=v},penPer:(c,s)=>penPer(c,s),bomMats:(c,b)=>bomMats(c,b),fabCostOf:c=>fabCostOf(c),fabRolls:i=>fabRolls(i),fabCols:i=>fabCols(i),SFLOW:()=>SFLOW(),mUnits:s=>mUnits(s),otDraw:()=>otDraw(),otProds:()=>otProds(),otSum:()=>otSum(),otVal:()=>otVal(),otCnt:()=>otCnt(),otSumH:(v,c,t)=>otSumH(v,c,t),otDay:a=>otDay(a),money:v=>money(v),renderKho:()=>renderKho(),invSoon:()=>invSoon(),newSz:()=>newSz(),isCmd:t=>isCmd(t),norm:t=>norm(t),imgUrl:p=>imgsOf(p).length?imgUrl(p):'',coView:i=>coView(i),get PRD(){return PRD},renderProd:()=>renderProd(),editId:c=>c==='picks'?PICK_EDIT:c==='cutords'?PRD.cord&&PRD.cord.id:SHIP&&SHIP.id};"],
  ],
  // Mã trùng, tên trùng (CR-006 A, CR-014 C, kamy-trung.js): ô tên mang theo loại và nơi, "Dùng người này" trả luôn người đang có.
  // Thêm khách từ chi nhánh thì truyền chi nhánh ngay lúc tạo, không tạo thành khách xưởng rồi mới chuyển.
  chan_trung: [
    ['<input id="np-n" class="in"><label', '<input id="np-n" class="in" data-dk="${kind}" data-db="${esc(br||\'\')}"><label'],
    ['<input id="np-n" class="in" value=', '<input id="np-n" class="in" data-dk="${kind}" data-db="${esc(opt.br||\'\')}" value='],
    ["$('#sh2').onclick=async e=>{if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');res(null)}if(", "$('#sh2').onclick=async e=>{const us=e.target.closest('[data-kpuse]');if(us){$('#ov2').classList.remove('on');return res(us.dataset.kpuse)}if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');res(null)}if("],
    ["$('#sh2').onclick=async e=>{if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');return res(null)}", "$('#sh2').onclick=async e=>{const us=e.target.closest('[data-kpuse]');if(us){$('#ov2').classList.remove('on');return res(us.dataset.kpuse)}if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');return res(null)}"],
    ["newPartnerQuick('customer');if(pid)", "newPartnerQuick('customer',id);if(pid)"],
    ["const id=await newPartnerQuick('customer');if(id)", "const id=await newPartnerQuick('customer',br);if(id)"],
    ['<input id="ep-n" class="in"', '<input id="ep-n" class="in" data-dx="${esc(id||\'\')}" data-db="${esc(p.branch||\'\')}"'],
    ['id="isn" value', 'id="isn" data-dx="${esc(id||\'\')}" value'],
    ['<input id="mu-n" class="in"', '<input id="mu-n" class="in" data-dx="${esc(id||\'\')}" data-ds="${esc(st)}"'],
    ["P[x.code]?'Mã này đã có trong kho, sẽ bỏ qua'", "(window.kpTrung?kpTrung.codeDup(x.code):P[x.code])?(window.kpTrung?kpTrung.codeDup(x.code):'Mã này đã có trong kho')"],
    ["data-bok${good?'':' disabled'}", "data-bok${good===L.length?'':' disabled'}"],
    ["const dup=x=>{const id=findPartner(x.name,x.kind);return id&&norm(PA[id].name)===norm(x.name)};", "const dup=x=>window.kpTrung?kpTrung.pDup(x,L):(id=>id&&norm(PA[id].name)===norm(x.name))(findPartner(x.name,x.kind));"],
    ["${dup(x)?'<div class=\"hint\" style=\"color:var(--bad);margin:4px 0 0\">Tên này đã có trong danh bạ, sẽ bỏ qua.</div>':''}", "<div class=\"hint\" data-kpd${dup(x)?'':' hidden'} style=\"color:var(--bad);margin:4px 0 0\">Tên này đã có, thêm ký tự để phân biệt.</div>"],
    ['data-bok>Xác nhận thêm tất cả', "data-bok${L.some(dup)?' disabled':''}>Xác nhận thêm tất cả"],
    ["if(c&&k)L[+c.dataset.bi][k]=e.target.value};", "if(c&&k){L[+c.dataset.bi][k]=e.target.value;window.kpTrung&&kpTrung.pMark(L)}};"],
    // Nhập nợ đầu kỳ hàng loạt: tên của người ở nơi khác thì báo, tên có nhiều người thì hỏi chọn ai.
    ["const f=ndFind(r.t,r.name);if(!f){s.classList", "const f=ndFind(r.t,r.name);const tk=!f&&window.kpTrung&&kpTrung.ndTaken(r);if(tk){s.classList.add('w');s.textContent='⚠ '+tk;return}if(!f){s.classList"],
    ["s.textContent='✓ Đã có trong danh bạ'+", "s.textContent=(window.kpTrung&&kpTrung.ndMany(r)||'✓ Đã có trong danh bạ')+"],
    ["const F=L.map(r=>({r,f:ndFind(r.t,r.name)}));", "const F=window.kpTrung?await kpTrung.ndResolve(L,ndFind):L.map(r=>({r,f:ndFind(r.t,r.name)}));if(!F)return;"],
  ],
  // Phiếu thiếu giá, thông tin thì khóa nút lưu và chỉ chỗ thiếu (CR-017, kamy-ban.js). Đổi lý do xuất thì vẽ lại vì "Xuất khác" được để giá 0.
  phieu_thieu: [
    ["const errs=validate(C.type,R,C.edit,C.restock);", "let errs=validate(C.type,R,C.edit,C.restock);if(window.kpErrs)errs=kpErrs(C,R,errs);"],
    ["const errs=validate(C.type,lines,C.edit,C.restock);", "if(!window.kpErrs)return toast('Trang chưa tải đủ. Tải lại trang rồi lưu lại, kho và công nợ chưa thay đổi.',8000),false;const errs=kpErrs(C,lines,validate(C.type,lines,C.edit,C.restock));"],
    ["if(el.id==='ct-r'){C.reason=el.value;return}", "if(el.id==='ct-r'){C.reason=el.value;draw();return}"],
    ["if(t==='wsh'&&!MU[BS.unit])return toast('Chọn xưởng nhận hàng');", "if(t==='wsh'&&!MU[BS.unit])return toast('Chọn xưởng nhận hàng');if(!window.kpBsStop)return toast('Trang chưa tải đủ. Tải lại trang rồi lưu lại, kho và công nợ chưa thay đổi.',8000);if(kpBsStop(t,L))return;"],
    // Sửa phiếu nhập ban đầu: app bỏ mất loại "nhập ban đầu", phiếu giá 0 thành phiếu nhập thiếu giá.
    ["await db.doc('moves/'+old.id).set({type:C.type,reason:C.type==='out'?C.reason:'',", "await db.doc('moves/'+old.id).set({type:C.type,reason:C.type==='out'?C.reason:C.type==='in'&&old.reason==='init'?'init':'',"],
  ],
  // Chủ shop khôi phục được như Admin (CR-015); Nhật ký hủy, xóa chuyển vào Cài đặt (kamy-phieu.js).
  chu_shop_khoi_phuc: [
    ["async function restoreLog(x){if(!isOwn||!x.data||x.restoredAt)return;", "async function restoreLog(x){if(!(isOwn||window.kpBoss&&kpBoss())||!x.data||x.restoredAt)return;"],
    ["if(!isOwn||!x.data||x.restoredAt)return;const d=x.data,k=x.kind;", "if(!(isOwn||window.kpBoss&&kpBoss())||!x.data||x.restoredAt)return;const d=x.data,k=x.kind;"],
    ["||!x.data.id||x.restoredAt||!isOwn||MP.some(", "||!x.data.id||x.restoredAt||!(isOwn||window.kpBoss&&kpBoss())||MP.some("],
  ],
  huong_dan_khoi_phuc: [
    ["<b>Nhật ký hủy, xóa</b> (chủ shop xem ở Nhân viên).", "<b>Cài đặt › Phiếu đã hủy, xóa, sửa</b>."],
    ["chủ shop xem <b>Nhật ký hủy, xóa</b> ở Nhân viên và bấm", "chủ shop vào <b>Cài đặt › Phiếu đã hủy, xóa, sửa</b> và bấm"],
  ],
  // Mật mã và lý do (CR-005): hộp hỏi ở kamy-patch.js thay hộp mật mã của app khi server bật chặn (window.kpPinGate, kpPinAsk).
  mat_ma_ly_do: [
    ["function pinGate(what){", "function pinGate(what){if(window.kpPinGate)return kpPinGate(what);"],
    ["if(!b||!pinNeed(b))return;if(!PIN_LD||(PIN&&PIN.hash&&Date.now()>=PIN_OK)){", "if(!b||!pinNeed(b))return;if(window.kpPinAsk?kpPinAsk(b):!PIN_LD||(PIN&&PIN.hash&&Date.now()>=PIN_OK)){"],
    ["if(await pinGate(t))b.click()}},true);", "if(await pinGate(t)){window.kpPinPass=b;b.click()}}},true);"],
    ["kể cả lệnh AI.`:'Chưa đặt mật mã. Hiện ai có quyền cũng sửa, xóa được mà không cần mật mã.'", "kể cả lệnh AI.`+(window.kpPinGate?' Lần nào cũng phải ghi lý do.':''):window.kpPinGate?'Chưa đặt mật mã. Phải đặt thì mọi người mới sửa, hủy, xóa, khôi phục được.':'Chưa đặt mật mã. Hiện ai có quyền cũng sửa, xóa được mà không cần mật mã.'"],
  ],
  bao_thieu_mat_ma: [
    ["const c=String(e?.code||'');return c==='invalid_argument'", "const c=String(e?.code||'');return c==='ticket'?'Chưa lưu vì chưa nhập mật mã và lý do.':e?.kpMsg?e.kpMsg:c==='invalid_argument'"],
  ],
  // Chuyển hàng hai bên xác nhận (CR-004): lập, xem, hủy phiếu nhận hàng và trả về kho đi qua kamy-chuyen.js; phí do server ghi lúc hoàn tất.
  chuyen_hang: [
    ["async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();", "async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();if((t==='in'||t==='back')&&!BS.edit)return kpXf.create(BS,L);"],
    ["if(t==='in'&&fee>0){try{const now=Date.now();", "if(t==='in'&&fee>0&&!window.kpXf){try{const now=Date.now();"],
    ["async function brDel(m){", "async function brDel(m){if(m.type==='in'||m.type==='back')return kpXf.cancel(m);"],
    ["async function brRestore(m){", "async function brRestore(m){if(m.type==='in'||m.type==='back')return kpXf.noRestore(m);"],
    ["function brDoc(id){navMark(brDoc,[id]);", "function brDoc(id){navMark(brDoc,[id]);if(window.kpXf&&kpXf.open(id))return;"],
    ["if(code!==editing&&!await ask(`Đổi mã <b>", "if(kpXf.busy(editing,fCol,fSz)||kpXf.noDrop(editing,fCol,fSz)||code!==editing&&kpXf.noRen(editing))return;if(code!==editing&&!await ask(`Đổi mã <b>"],
    ["canType('out')&&['back','📤 Trả về kho (lỗi, hỏng)']", "canType('out')&&kpXf.canBack(id)&&['back','📤 Trả về kho (lỗi, hỏng)']"],
    ["async function delProduct(code){const p=P[code];if(!p)return;", "async function delProduct(code){const p=P[code];if(!p)return;return kpXf.stop(code);"],
    ["await db.doc('products/'+code).set({...P[editing],...data,stock:st});", "kpXf.ren(editing,code,fCol,fSz);await db.doc('products/'+code).set({...P[editing],...data,stock:st});"],
    ["for(const m of MV.filter(m=>(m.lines||[]).some(l=>l.code===editing))){const lines=m.lines.map(l=>l.code!==editing?l:{...l,code,color:cm[l.color]||l.color,size:zm[l.size]||l.size});await db.doc('moves/'+m.id).update({lines})}", ""], // server đổi mọi phiếu cùng lúc (rename.mjs)
    ["{const ch=(OT.rows||[]).some(r=>r.code===editing);if(ch)await otSave((OT.rows||[]).map(r=>r.code===editing?{...r,code}:r))}", "{}"], // server đổi tồn đầu kỳ cùng lúc (rename.mjs)
    ["m.type!=='back'||m.dest!=='dmg'", "m.type!=='back'||m.dest!=='dmg'||m.xf"],
    ["const BK_COLS=['matskip',", "const BK_COLS=['transfers','matskip',"],
  ],
  // Không xóa mã, chỉ dừng kinh doanh; còn hàng thì không đổi mã (CR-016). Luật ở server, kamy-chuyen.js (noRen, lock, stop, noStop).
  dung_kinh_doanh: [
    ["['p_del','Xóa mã']", "['p_del','Dừng kinh doanh mã']"],
    ["data-delp>Xóa mã</button>", "data-delp>${p.stop?'Kinh doanh lại':'Dừng kinh doanh'}</button>"],
    ["<h2 style=\"margin:0\">${esc(p.code)}</h2>", "<h2 style=\"margin:0\">${esc(p.code)}${p.stop?' <span class=\"kpstop\">Dừng kinh doanh</span>':''}</h2>"],
    ["<div class=\"cd\">${esc(p.code)}</div><div class=\"nm\">${esc(p.name||'')}${p.price?' · <span style=\"white-space:nowrap\">'", "<div class=\"cd\">${esc(p.code)}${p.stop?' <span class=\"kpstop\">Dừng kinh doanh</span>':''}</div><div class=\"nm\">${esc(p.name||'')}${p.price?' · <span style=\"white-space:nowrap\">'"],
    ["const i=+b.dataset.cdel,c=fCol[i],q=colQty(c);", "const i=+b.dataset.cdel,c=fCol[i],q=colQty(c);if(editing&&c.orig&&kpXf.noDrop(editing,fCol.filter(x=>x!==c),fSz))return;"],
    ["const i=+b.dataset.zdel,z=fSz[i],q=szQty(z);", "const i=+b.dataset.zdel,z=fSz[i],q=szQty(z);if(editing&&z.orig&&kpXf.noDrop(editing,fCol,fSz.filter(x=>x!==z)))return;"],
    ["$('#fcode').value=p.code;", "$('#fcode').value=p.code;window.kpXf&&kpXf.lock(code);"],
    ["editing=null;fImgs=[];galRender();$('#pf').reset();", "editing=null;fImgs=[];galRender();$('#pf').reset();window.kpXf&&kpXf.lock(null);"],
    ["(n,p)=>n>0&&n<=lowT(p)", "(n,p)=>n>0&&n<=lowT(p)&&!p?.stop"],
    ["else if(!KF)arr.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));", "else if(!KF)arr.sort((a,b)=>(!!a.stop-!!b.stop)||(b.updatedAt||0)-(a.updatedAt||0));"],
    ["function addLine(code){", "function addLine(code){if(PT==='in'&&kpXf.noStop([code]))return;"],
    ["zPlan(lines,C.type,C.edit);if(C.edit)return applyEdit(C,lines);", "if(C.type==='in'&&!C.edit&&kpXf.noStop(lines.map(l=>l.code)))return false;zPlan(lines,C.type,C.edit);if(C.edit)return applyEdit(C,lines);"],
    ["function coSave(){", "function coSave(){if(!PRD.cord.id&&kpXf.noStop(PRD.codes))return;"],
    ["const {L,err,warn,ext}=mCollect();const EXA=", "const {L,err,warn,ext}=mCollect();if(t==='cat'&&op==='in'&&!PRD.cdone&&kpXf.noStop(L.map(l=>l.code)))return;const EXA="],
    ["async function wipe(prog){let n=0;", "async function wipe(prog){window.kpBulk=true;try{let n=0;"],
    ["FO={rows:[]}}catch{}return n}", "FO={rows:[]}}catch{}return n}finally{window.kpBulk=false}}"],
    // Khôi phục: ghi lại đúng như bản sao lưu, kể cả phiếu cũ thiếu giá, người trùng tên từ trước.
    ["let n=0;\n  for(const [c,x] of all){await db.doc(c+'/'+x.id).set(x.data);", "let n=0;window.kpBulk=true;\n  for(const [c,x] of all){await db.doc(c+'/'+x.id).set(x.data);"],
    ["'Khôi phục chưa xong: '+(err?.message||writeErr(err)),6000)}bkBusy=false};", "'Khôi phục chưa xong: '+(err?.message||writeErr(err)),6000)}finally{window.kpBulk=false}bkBusy=false};"],
  ],
  // Hàng đang chuyển: tính vào Vốn thực tế (đúng giá vốn từng đợt: lô kho tổng phủ thêm số đang đi đường) và hiện ở chi tiết mã.
  dang_chuyen: [
    ["const pools=RC.S[w]||{};let v=0;", "const pools=RC.S[w==='M+'?'M':w]||{};let v=0;"],
    ["const qOf={};if(w==='M'){", "const qOf={};if(w==='M+')for(const c in P)for(const [k,q] of Object.entries(kpXf.qty(c))){const kk=c+'|'+k.split('__')[0];qOf[kk]=(qOf[kk]||0)+q}if(w==='M'||w==='M+'){"],
    ["r.all=r.tq+r.kho+r.brT+r.wip+r.nvl+r.fab+r.kh;", "r.tr=kpXf.value();r.all=r.tq+r.kho+r.tr+r.brT+r.wip+r.nvl+r.fab+r.kh;"],
    ["v.wip?[row('Hàng đang sản xuất (vải, NVL, công đã làm)',v.wip)]:[]", "v.tr?[row('🚚 Hàng đang chuyển giữa kho tổng và chi nhánh',v.tr)]:[],v.wip?[row('Hàng đang sản xuất (vải, NVL, công đã làm)',v.wip)]:[]"],
    ["v.kho+v.brT+v.wip+v.nvl+v.fab)", "v.kho+v.tr+v.brT+v.wip+v.nvl+v.fab)"],
    ["const all=total(p)+L.reduce(", "const all=total(p)+kpXf.total(code)+L.reduce("],
    ["const all=total(p)+me0+L.reduce(", "const all=total(p)+kpXf.total(code)+me0+L.reduce("],
    ["· kho chính ${total(p)}${L.map(", "· kho chính ${total(p)}${kpXf.note(code)}${L.map("],
    ["· kho chính ${total(p)} · ${esc(brName(id))}", "· kho chính ${total(p)}${kpXf.note(code)} · ${esc(brName(id))}"],
  ],
  // Cùng phần hàng đang chuyển đó ở hai chỗ tính tổng tài sản khác: Tổng quan đầu tư và Tiền vốn trong kho.
  dang_chuyen_tai_san: [
    ["br=Math.round(br);fab=Math.round(fab);wip=Math.round(wip);\n return `${br?", "br=Math.round(br);fab=Math.round(fab);wip=Math.round(wip);const tr=kpXf.value();\n return `${tr?`<div><b class=\"money\">${money(tr)}</b><span>hàng đang chuyển giữa kho tổng và chi nhánh</span></div>`:''}${br?"],
    ["money(sv+mv+invAll+br+fab+wip)", "money(sv+mv+invAll+tr+br+fab+wip)"],
    ["+capBr().reduce((a,x)=>a+x.v,0);\n{const _kc=kCapSheet;", "+capBr().reduce((a,x)=>a+x.v,0)+(window.kpXf?kpXf.cost():0);\n{const _kc=kCapSheet;"],
    ["const tb=B.reduce((a,x)=>a+x.v,0);\n  const p1=", "const tb=B.reduce((a,x)=>a+x.v,0),kt=kpXf.cost();\n  const p1="],
    ["${money(main+tb)}</span></b><br>Kho chính: ${money(main)}", "${money(main+tb+kt)}</span></b><br>Kho chính: ${money(main)}${kt?`<br>🚚 Đang chuyển: ${money(kt)}`:''}"],
  ],
  css_media_520: [
    ["#back span{font-size:14px}\n.kq{", "#back span{font-size:14px}}\n.kq{"],
    ["border:2px solid var(--ac);font-weight:800}}\n#stat{", "border:2px solid var(--ac);font-weight:800}\n#stat{"],
  ],
  // Tồn đang âm: phiếu làm tồn TĂNG (nhập, khách trả) luôn được lưu; chỉ chặn phiếu làm tồn giảm xuống dưới 0.
  ton_am_cho_nhap: [
    ["if(ch[k]<0&&!(opt.neg&&dv<0))short.push(", "if(ch[k]<0&&dv<0&&!opt.neg)short.push("],
  ],
  // Kiểm kê sửa ô đang âm: hỏi lý do (sai tồn đầu kỳ / hao hụt, mất, thừa) – xử lý ở kamy-patch.js.
  ton_am_ly_do: [
    ["if(!lines.length)return close();y.disabled=true;", "if(!lines.length)return close();const kpR=cnt?await kpNegReason(code,lines,p):{r:''};if(!kpR)return;y.disabled=true;"],
    ["await db.collection('moves').add({type:'adj',reason:'',partner:'',note:cnt?'':'Chia lại size',lines,by:me||'',byName:myNm(),at:Date.now()});",
     "await kpAdjMove(kpR,{type:'adj',reason:'',partner:'',note:cnt?'':'Chia lại size',lines,by:me||'',byName:myNm(),at:Date.now()});"],
  ],
  // Nhập tồn đầu kỳ: chỉ chủ shop hoặc người được ủy quyền "Ghi vốn, chi phí, NVL" (server cũng chỉ cho nhóm này lưu).
  ton_dau_ky_quyen: [
    ["const otCan=()=>otCanP()||otCanM();", "const otCan=()=>(isOwn||R('i_edit'))&&(otCanP()||otCanM());"],
  ],
  // Hàng đang ở xưởng lúc bắt đầu dùng app (CR-006 B): phiếu mprod op "ot" mang giá trị ov, giá vốn đi theo hàng; dòng k "sx" vào Vốn ban đầu.
  // Lần mua đầu tiên của thứ đang chờ giá quyết định giá, không bình quân với số 0 đ.
  dau_ky_gia: [
    ["const c=(base+add)/q;", "const c=(base+add+(d.op==='ot'?+l.ov||0:0))/q;"],
    ["if(!d||d.op==='done')continue;for(const l of d.lines||[]){if(l.to!==u", "if(!d||d.op==='done'||d.op==='ot')continue;for(const l of d.lines||[]){if(l.to!==u"],
    ["up.price=s0>0?rp((s0*p0+amt)/(s0+dq)):rp(amt/dq);", "up.price=s0>0&&!(!(p0>0)&&window.kpOt&&kpOt.wait('mat',id))?rp((s0*p0+amt)/(s0+dq)):rp(amt/dq);"],
    ["if(!(S>0)&&ca.dq>0)nc=ca.damt/ca.dq", "if((!(S>0)||(!(c0>0)&&window.kpOt&&kpOt.wait('p',code)))&&ca.dq>0)nc=ca.damt/ca.dq"],
    // Sửa, hủy phiếu mua đã cho giá lần đầu: phần tồn đầu kỳ tính lại theo giá đúng, không giữ giá gõ nhầm.
    ["let p=mavgRun(id,Math.max(0,O),pO,after);", "{const z=window.kpOt&&kpOt.first(id,after);if(z!=null)pO=z}let p=mavgRun(id,Math.max(0,O),pO,after);"],
    ["(typeof pcost==='function'?pcost(l.code,l.color):+P[l.code]?.cost||0)};\n try{const r=await stockApply(D,CA,", "(typeof pcost==='function'?pcost(l.code,l.color):+P[l.code]?.cost||0)};window.kpOt&&kpOt.fix(CA,old,C.type==='in'?lines:[]);\n try{const r=await stockApply(D,CA,"],
    ["addDL(D,l,-d*(+l.qty||0));addCA(CA,m.type,l,-1)}\n", "addDL(D,l,-d*(+l.qty||0));addCA(CA,m.type,l,-1)}window.kpOt&&kpOt.fix(CA,m,[]);\n"],
    ["const r={adj:0,cash:0,bank:0,p:0,b:0,m:0,f:0,", "const r={adj:0,cash:0,bank:0,p:0,b:0,m:0,f:0,sx:0,"],
    ["for(const k of ['adj','cash','bank','p','b','m','f','kh','ncc'", "for(const k of ['adj','cash','bank','p','b','m','f','sx','kh','ncc'"],
    ["r.goods=r.p+r.b+r.m+r.f;", "r.goods=r.p+r.b+r.m+r.f+r.sx;"],
    ["row('Vải',v.f,v.f<0?'−':'')]", "row('Vải',v.f,v.f<0?'−':''),...(v.sx?[row('Hàng đang sản xuất',v.sx)]:[])]"],
    ["(r.k==='m'||r.k==='f')?!!MATS[r.mat]:true)", "(r.k==='m'||r.k==='f')?!!MATS[r.mat]:r.k==='sx'?!!P[r.code]:true)"],
    ["const lab=d.op==='in'?", "const lab=d.op==='ot'?'Tồn đầu kỳ':d.op==='in'?"],
    ["${d.op==='in'?mOpLab(d.stage,'in'):d.op==='done'", "${d.op==='ot'?'Tồn đầu kỳ':d.op==='in'?mOpLab(d.stage,'in'):d.op==='done'"],
    ["esc((d.from==='CUT'?mOpLab('cat','out'):d.op==='in'", "esc((d.op==='ot'?'Tồn đầu kỳ':d.from==='CUT'?mOpLab('cat','out'):d.op==='in'"],
    ["${d.from&&d.from!==''?' · từ '+esc(mName(d.from)):''}", "${d.op==='ot'?' · Tồn đầu kỳ':d.from&&d.from!==''?' · từ '+esc(mName(d.from)):''}"],
    ["d.op==='in'?'Giao / nhập':", "d.op==='ot'?'Tồn đầu kỳ':d.op==='in'?'Giao / nhập':"],
    ["'Trả hàng'):'Nhận hàng'", "'Trả hàng'):d.op==='ot'?'Tồn đầu kỳ':'Nhận hàng'"],
    ["if('mpdel' in b.dataset){", "if('mpdel' in b.dataset){if(d.op==='ot'){close();return otDel(d.ot)}"],
  ],
  // Màn Nhập tồn đầu kỳ nối vào kamy-dauky.js: tab Đang sản xuất, tạo mã ngay trong màn (ghép tạm vào P, MATS, MU lúc vẽ), lưu và xóa qua /api/openstock.
  dau_ky_man_hinh: [
    ["return{p:Math.round(p),b:Math.round(b),m:Math.round(m),f:Math.round(f)}}", "return{p:Math.round(p),b:Math.round(b),m:Math.round(m),f:Math.round(f),sx:kpOt.val()}}"],
    ["return{p,b,m,f,fs}}", "return{p,b,m,f,fs,sx:kpOt.cnt()}}"],
    ["const v=otVal(),c=otCnt(),tot=v.p+v.b+v.m+v.f;\n w.innerHTML", "const v=otVal(),c=otCnt(),tot=v.p+v.b+v.m+v.f+v.sx;\n w.innerHTML"],
    ["otSumH(v,c,v.p+v.b+v.m+v.f)}", "otSumH(v,c,v.p+v.b+v.m+v.f+v.sx)}"],
    ["return ps.length?`<div><b>Sẽ nhập: ", "if(c.sx)ps.push(`đang sản xuất ${c.sx} cái (${money(v.sx)})`);return ps.length?`<div><b>Sẽ nhập: "],
    ["f:otCanM()&&(typeof fabCan!=='function'||fabCan())}", "f:otCanM()&&(typeof fabCan!=='function'||fabCan()),sx:R('m_edit')}"],
    ["['f','🧵 Vải']].filter(([k])=>can[k]);", "['f','🧵 Vải'],['sx','🏭 Đang sản xuất']].filter(([k])=>can[k]);"],
    ["<div id=\"otb\">${", "<div id=\"otb\">${kpOt.bar(OTS.tab)}${OTS.tab==='sx'?kpOt.tab():"],
    ["L.sort((a,b)=>String(a.code).localeCompare(String(b.code),'vi',{numeric:true}));return L.slice(0,40)}", "L.sort((a,b)=>(b.kpn||0)-(a.kpn||0)||String(a.code).localeCompare(String(b.code),'vi',{numeric:true}));return L.slice(0,40)}"],
    ["function otTabM(){const L=Object.values(MATS).filter(m=>!m.fab).sort((a,b)=>", "function otTabM(){const L=Object.values(MATS).filter(m=>!m.fab).sort((a,b)=>(b.kpn||0)-(a.kpn||0)||"],
    ["function otTabF(){const L=Object.values(MATS).filter(m=>m.fab).sort((a,b)=>", "function otTabF(){const L=Object.values(MATS).filter(m=>m.fab).sort((a,b)=>(b.kpn||0)-(a.kpn||0)||"],
    ["<div class=\"otg\">", "<div class=\"otg\">${cs.some(c=>!(otPc(code,c)>0))?`<div class=\"hint kpo0\" style=\"margin:6px 0 0\">${kpOt.NO}</div>`:''}"],
    ["· giá ${money(m.price)}/${esc(m.unit||'')}</div>", "· giá ${money(m.price)}/${esc(m.unit||'')}${+m.price>0?'':`<br><span class=\"kpo0\">${kpOt.NO}</span>`}</div>"],
    ["· giá ${money(m.price)}/m</div>", "· giá ${money(m.price)}/m${+m.price>0?'':`<br><span class=\"kpo0\">${kpOt.NO}</span>`}</div>"],
    ["const lab=r=>r.k==='p'?", "const lab=r=>r.k==='sx'?kpOt.lab(r):r.k==='p'?"],
    ["· giá trị ${money(r.val)}${r.byName?' · '+esc(r.byName):''}</div>", "· giá trị ${money(r.val)}${r.byName?' · '+esc(r.byName):''}</div>${kpOt.tag(r)}"],
    ["F:{},day:''};\n sheet('<div id=\"otw\"></div>')", "F:{},day:''};kpOt.reset();\n sheet('<div id=\"otw\"></div>')"],
    ["if(sheetDirty&&otCnt().p+otCnt().b+otCnt().m+otCnt().f>0&&", "if(sheetDirty&&(otCnt().p+otCnt().b+otCnt().m+otCnt().f+otCnt().sx>0||kpOt.nw())&&"],
    ["async function otCommit(btn){", "async function otCommit(btn){return kpOt.commit(btn);"],
    ["async function otDel(id){", "async function otDel(id){return kpOt.del(id);"],
    ["Nhập tồn đầu kỳ (hàng, chi nhánh, NVL, vải)</span>", "Nhập tồn đầu kỳ (hàng, chi nhánh, xưởng, NVL, vải)</span>"],
    ["$('#gopen')?.addEventListener('click',()=>otView());", "$('#gopen')?.addEventListener('click',()=>otView());\n{const W=f=>function(){const D=window.kpOt&&kpOt.drafts();if(!D)return f.apply(this,arguments);const p=P,m=MATS,u=MU;P={...P,...D.products};MATS={...MATS,...D.mats};MU={...MU,...D.units};try{return f.apply(this,arguments)}finally{P=p;MATS=m;MU=u}};otDraw=W(otDraw);otVal=W(otVal);KPAPP.otN=f=>W(f)()}"],
  ],
  // Màn Nhân viên: quản lý theo tài khoản (kamy-tai-khoan.js). Bản demo không có file đó nên giữ màn gốc.
  nhan_vien_tai_khoan: [
    ["async function renderStaff(){\n const el=$('#nv');", "async function renderStaff(){\n const el=$('#nv');if(window.kpStaff&&admin)return kpStaff(el);"],
  ],
  // Phiếu cắt, đơn bán: thêm khung chọn người cắt, người giao (kamy-tai-khoan.js).
  giao_viec: [
    ["function viewOrder(id){navMark(viewOrder,arguments);", "function viewOrder(id){navMark(viewOrder,arguments);if(window.kpJob)setTimeout(()=>kpJob('ship',id),0);"],
    ["function coView(id){navMark(coView,[id]);", "function coView(id){navMark(coView,[id]);if(window.kpJob)setTimeout(()=>kpJob('cut',id),0);"],
  ],
  // Link trong thư mời nhân viên, Excel, file xuất trỏ về domain đang chạy thay vì artifact trên claude.ai.
  link_domain: [
    ["APP_LINK='https://claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr';", "APP_LINK=location.origin+'/';"],
  ],
  // AI tắt: vẫn hiện lệnh ghim và nút đính kèm (sample_tay của shim, sample.off=1). Chữ gõ tay chạy như khi không có AI;
  // chỉ file đính kèm và lệnh ghim mới mở bảng "Nhờ app AI khác".
  ai_tat_van_hien: [
    ["claude.use('sample').then(s=>{sample=s?aiWrap(s):s;attVis()});",
     "claude.use('sample').then(async s=>{const k=s?null:await claude.use('sample_tay');sample=s||k?aiWrap(s||k):null;if(k)sample.off=1;attVis()});"],
    ["if(tx==null){if(sample&&t.split(/\\s+/).length>=2&&!localHit(t))return aiCommand(t,'');if(!isCmd(t)){if(sample&&t.split(",
     "if(tx==null){const kpP=window.kpPinOn;window.kpPinOn=0;if(kpP&&sample&&sample.off&&!(isCmd(t)&&localParse(t).items.length))return aiCommand(t,'');" +
     "if(sample&&!sample.off&&t.split(/\\s+/).length>=2&&!localHit(t))return aiCommand(t,'');if(!isCmd(t)){if(sample&&!sample.off&&t.split("],
    ["toast(sample?'AI đang đọc lệnh…'", "toast(sample&&!sample.off?'AI đang đọc lệnh…'"],
    ["if(sample){try{r=await aiParse(t)}", "if(sample&&!sample.off){try{r=await aiParse(t)}"],
    ["return sample&&t.split(/\\s+/).length>=2?aiCommand(t,''):go(t)}", "return sample&&!sample.off&&t.split(/\\s+/).length>=2?aiCommand(t,''):go(t)}"],
    ["if(id==='pq'&&sample&&t.split(", "if(id==='pq'&&sample&&!sample.off&&t.split("],
    ["if(id==='gq'&&(!sample||t.split(", "if(id==='gq'&&(!sample||sample.off||t.split("],
    ["if(!sample||t.split(/\\s+/).length<2){inp.dispatchEvent", "if(!sample||sample.off||t.split(/\\s+/).length<2){inp.dispatchEvent"],
    ["${sample&&RT.x_ai?'Thêm mã, hoặc nhờ AI", "${sample&&!sample.off&&RT.x_ai?'Thêm mã, hoặc nhờ AI"],
    ["${sample&&RT.x_ai?'Gõ mã, hoặc nhờ AI", "${sample&&!sample.off&&RT.x_ai?'Gõ mã, hoặc nhờ AI"],
    ["if(sample&&RT.x_ai&&(AT||t.split(/\\s+/).length>=2)){", "if(sample&&RT.x_ai&&(AT||!sample.off&&t.split(/\\s+/).length>=2)){AI_TXT=t;"],
    // Form tạo/sửa mã: đi chung đường với ô tìm chính để bảng có đúng lệnh, ảnh và chỗ dán kết quả.
    ["Điền mã hàng theo tài liệu và ảnh đính kèm, chèn ảnh sản phẩm':'');if(!t)return;",
     "Điền mã hàng theo tài liệu và ảnh đính kèm, chèn ảnh sản phẩm':'');if(!t)return;if(sample.off)return aiCommand((editing?'Sửa mã '+editing+': ':'Tạo mã hàng mới: ')+t,'fq','fq');"],
    ["toast(err?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút. File", "toast(sample&&sample.off?'Làm theo bảng đang mở. File vẫn còn đính kèm.':err?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút. File"],
    ["toast(er?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút. File", "toast(sample&&sample.off?'Làm theo bảng đang mở. File vẫn còn đính kèm.':er?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút. File"],
    ["if(!r){if(err?.code==='rate_limited')toast(", "if(!r){if(err?.code==='rate_limited'&&!(sample&&sample.off))toast("],
    ["let items=[];if(sample){toast('AI đang đọc…'", "let items=[];if(sample&&!sample.off){toast('AI đang đọc…'"],
    ["!=='vi'&&sample?'<button class=\"btn g s\" data-i18ai", "!=='vi'&&sample&&!sample.off?'<button class=\"btn g s\" data-i18ai"],
    ["?'Kết quả từ AI khác':'⚠ AI của app đang bận hoặc đã hết lượt'", "?'Kết quả từ AI khác':(sample&&sample.off?'Nhờ app AI khác đọc giúp':'⚠ AI của app đang bận hoặc đã hết lượt')"],
    ["nhập vải'):'⚠ AI của app đang bận hoặc đã hết lượt'", "nhập vải'):(sample&&sample.off?'Nhờ app AI khác đọc giúp':'⚠ AI của app đang bận hoặc đã hết lượt')"],
    ["const q=$('#q');q.value=p.t;q.dispatchEvent(new Event('input',{bubbles:true}));", "const q=$('#q');q.value=p.t;q.dispatchEvent(new Event('input',{bubbles:true}));window.kpPinOn=1;"],
  ],
  // Yêu cầu 20 (CR-024). App giữ số vừa ghi thêm 5 giây đè lên số máy khác gửi tới rồi không vẽ lại: bỏ ngay khi server đã nhận.
  hai_may_cung_luc: [
    ["pr.then(()=>{Pn.until=Date.now()+5000},", "pr.then(()=>{if(window.kpResnap){LVP[c]=(LVP[c]||[]).filter(p=>p!==Pn);kpResnap(c)}else Pn.until=Date.now()+5000},"],
    ["lvRestore(c,id,old);liveRefresh(c);if(fast)", "lvRestore(c,id,old);window.kpResnap&&kpResnap(c);liveRefresh(c);if(fast)"],
  ],
  // Hai máy cùng mở một form sửa: ô nào người lưu sau không đổi thì giữ số mới của máy kia (kpKeep ở kamy-patch.js).
  hai_may_sua_ma: [
    ["function editProduct(code){const p=P[code];if(!p)return;", "function editProduct(code){const p=P[code];if(!p)return;window.kpKeep&&kpKeep.open(p);"],
    ["set({...P[editing],...data,stock:st});", "set({...P[editing],...(window.kpKeep?kpKeep.prod(P[editing],data,st):{...data,stock:st})});"],
  ],
  hai_may_sua_khach: [
    ["function editPartner(id,pre){const p=", "function editPartner(id,pre){const kp0=id&&!pre?PA[id]:null;const p="],
    ["await db.doc('partners/'+id).update(d);openPartner(id)}else{const ref=db.collection('partners')", "await db.doc('partners/'+id).update(kp0&&window.kpKeep?kpKeep.diff(kp0,d):d);openPartner(id)}else{const ref=db.collection('partners')"],
  ],
  // Khôi phục phiếu NVL: liveDb đã thêm phiếu vào danh sách, app thêm lần nữa nên nợ NCC, tồn quỹ trên máy đó bị tính hai lần.
  khoi_phuc_nvl: [
    ["set(noId(d));MMV=[{...d},...MMV]}", "set(noId(d));MMV=[{...d},...MMV.filter(y=>y.id!==d.id)]}"],
  ],
  // Phiếu chi nhánh gửi lại xưởng: xưởng đã chuyển hàng đi thì không xóa được, như phiếu giao xưởng; xóa ở màn chi nhánh, không xóa lẻ phiếu sản xuất đi kèm.
  gui_xuong_da_chuyen: [
    [" if(!await ask(`Xóa phiếu <b>${esc(BRTY[m.type])}</b>", " if(m.type==='wsh'&&m.mdoc){const H2=mHoldOf(MP.filter(x=>x.id!==m.mdoc)),ng=[...new Set((m.lines||[]).filter(l=>(H2[m.unit]?.[l.code]?.[l.color]||0)<0).map(l=>l.code+' '+l.color))];if(ng.length)return toast('Không xóa được: '+(MU[m.unit]?.name||'xưởng')+' đã chuyển hàng của phiếu này đi ('+ng.slice(0,3).join(', ')+'). Hãy xóa phiếu sau của xưởng trước.',7000)}\n if(!await ask(`Xóa phiếu <b>${esc(BRTY[m.type])}</b>"],
    ["if('mpdel' in b.dataset){", "if('mpdel' in b.dataset){const kb=typeof BM!=='undefined'&&BM.find(x=>x.mdoc===d.id&&x.status!=='deleted');if(kb)return toast('Phiếu này do '+brName(kb.br)+' gửi lại xưởng. Vào Chi nhánh, mở phiếu '+ono(kb.id)+' rồi xóa ở đó để hàng về lại chi nhánh.',7000);"],
  ],
  // Tiền đền trừ vào tiền công, không ra khỏi két: Kết sổ không ghi là tiền chi, khớp Tồn quỹ.
  ket_so_tien_den: [
    ["for(const y of MPY)if(inR(y.at))addOut('Trả tiền công',", "for(const y of MPY)if(inR(y.at)&&y.kind!=='pen')addOut('Trả tiền công',"],
  ],
  // CR-024 mục 1: hàng chi nhánh gửi lại xưởng mang theo giá vốn FIFO đã trừ khỏi chi nhánh; rcBuild lặp đến khi giá gửi xưởng ổn định (tối đa 4 lượt)
  wsh_gia_von: [
    ["function rcBuild(){if(RCOST)return RCOST;const R={line:{},imp:{},loss:{}};RCOST=R;setTimeout(()=>{RCOST=null},0);", "function rcBuild(){if(RCOST)return RCOST;let W={},R;for(let n=0;n<4;n++){R=rcBuild1(W);const W2=R.wshC||{};if(JSON.stringify(W2)===JSON.stringify(W))break;W=W2}RCOST=R;setTimeout(()=>{RCOST=null},0);return R}\nfunction rcBuild1(WSH){const R={line:{},imp:{},loss:{},dmg:{},wshC:{}};RCOST=R;"],
    ["if(d.from){const t=take(P_(d.from,k),q);base=t.v+(t.miss>0&&t.v>0?t.miss*(t.v/(q-t.miss)):0)}", "if(d.from){const t=take(P_(d.from,k),q);base=t.v+(t.miss>0&&t.v>0?t.miss*(t.v/(q-t.miss)):0)}else if(WSH[d.id]&&WSH[d.id][k]!=null)base=q*WSH[d.id][k];"],
    ["else if(m.type==='out'||m.type==='xout'||m.type==='wsh')use(w,l,pre+i);", "else if(m.type==='out'||m.type==='xout')use(w,l,pre+i);else if(m.type==='wsh'){const c=use(w,l,pre+i);if(m.mdoc&&c!=null){const A=R._wa=R._wa||{},z=A[m.mdoc+'|'+k]=A[m.mdoc+'|'+k]||{q:0,v:0};z.q+=q;z.v+=q*c;(R.wshC[m.mdoc]=R.wshC[m.mdoc]||{})[k]=Math.round(z.v/z.q*1000)/1000}}"],
  ],
  // CR-024 mục 2, 3: hàng hỏng chi nhánh trả về giữ giá vốn ở lớp hàng hỏng (hỏng ở hoàn thiện giá 0 vì đã tính lỗ lúc báo hỏng); bán thanh lý lấy giá vốn từ đó, tiền vào Tồn quỹ, Kết sổ, tab Báo cáo
  hang_hong_thanh_ly: [
    ["const pools={},P_=(u,k)=>{", "const DV=[];const pools={},P_=(u,k)=>{"],
    ["for(const d of [...MP].filter(Boolean).sort((a,b)=>(a.at||0)-(b.at||0))){const ls=d.lines||[];if(!ls.length)continue;", "for(const d of [...MP].filter(Boolean).sort((a,b)=>(a.at||0)-(b.at||0))){const ls=d.lines||[];if(!ls.length)continue;if(d.op==='dmg'){DV.push({at:+d.at||0,d});continue}"],
    ["if(l.to==='LOSS'){R.loss[d.id+'#'+i]=base;return}", "if(l.to==='LOSS'){R.loss[d.id+'#'+i]=base;if(MU[d.from]?.stage==='ht')DV.push({at:+d.at||0,k,q,c:0});return}"],
    ["else if(m.type==='back'){const c=use(w,l,pre+i);SP('M',k).push({q,c})}", "else if(m.type==='back'){const c=use(w,l,pre+i);if(m.dest==='good')SP('M',k).push({q,c});else if(c!=null)DV.push({at:+m.at||0,k,q,c})}"],
    ["R.S=S;R.last=last;", "DV.sort((a,b)=>a.at-b.at||(a.d?1:0)-(b.d?1:0));const DP={};for(const e of DV){if(e.d){let v=0;for(const l of e.d.lines||[]){const kk=K(l.code,l.color);v+=take(DP[kk]=DP[kk]||[],+l.qty||0).v}R.dmg[e.d.id]=v}else(DP[e.k]=DP[e.k]||[]).push({q:e.q,c:e.c})}R.D=DP;R.S=S;R.last=last;"],
    ["try{for(const d of MP)if(d.op==='dmg'&&(d.at||0)>=f&&(d.at||0)<=t)rev+=+d.total||0}catch{}", "try{const RD=rcBuild().dmg||{};for(const d of MP)if(d.op==='dmg'&&(d.at||0)>=f&&(d.at||0)<=t){rev+=+d.total||0;cogs+=+RD[d.id]||0}}catch{}"],
    ["r.tr=kpXf.value();r.all=r.tq+r.kho+r.tr+r.brT+r.wip+r.nvl+r.fab+r.kh;", "r.tr=kpXf.value();try{const D=rcBuild().D||{};r.dmg=Math.round(Object.values(D).reduce((a,L)=>a+L.reduce((b,x)=>b+x.q*x.c,0),0))}catch{r.dmg=0}r.all=r.tq+r.kho+r.tr+r.brT+r.wip+r.nvl+r.fab+r.kh+r.dmg;"],
    ["try{for(const x of MMV)if(ok(x)&&x.type==='buy')add(x,-bPaid(x))}catch{}", "try{for(const x of MMV)if(ok(x)&&x.type==='buy')add(x,-bPaid(x))}catch{}try{for(const d of MP)if(ok(d)&&d.op==='dmg'&&d.kind!=='gift')add(d,+d.total||0)}catch{}"],
    ["if(typeof MSPAY!=='undefined')for(const p of MSPAY)if(inR(p.at))addOut('Trả NCC NVL',", "if(typeof MP!=='undefined')for(const d of MP)if(d.op==='dmg'&&d.kind!=='gift'&&d.status!=='deleted'&&inR(d.at)&&+d.total>0){o.cin[d.method==='transfer'?'transfer':'cash']+=+d.total;o.tl=(o.tl||0)+(+d.total)}if(typeof MSPAY!=='undefined')for(const p of MSPAY)if(inR(p.at))addOut('Trả NCC NVL',"],
    [" let cin={cash:0,transfer:0},cout=0;for(const y of PY){if((y.at||0)<from", " try{const RD=rcBuild().dmg||{};for(const d of MP)if(d.op==='dmg'&&(d.at||0)>=from&&(d.at||0)<=to){rev+=+d.total||0;cogs+=+RD[d.id]||0}}catch{}\n let cin={cash:0,transfer:0},cout=0;for(const y of PY){if((y.at||0)<from"],
  ],
  // CR-024 mục 4: màn Vốn thực tế có dòng hàng hỏng chờ thanh lý và phần giải thích vì sao So với vốn ban đầu khác lãi (đầu tư đã chi, chi phí chưa trả, nhập khác ở chi nhánh). Không đổi số
  von_giai_thich: [
    ["v.wip?[row('Hàng đang sản xuất (vải, NVL, công đã làm)',v.wip)]:[]", "v.wip?[row('Hàng đang sản xuất (vải, NVL, công đã làm)',v.wip)]:[],v.dmg?[row('Hàng hỏng chờ thanh lý (giữ giá vốn, bán đi mới tính lãi lỗ)',v.dmg)]:[]"],
    ["v.kho+v.tr+v.brT+v.wip+v.nvl+v.fab)", "v.kho+v.tr+v.brT+v.wip+v.nvl+v.fab+(v.dmg||0))"],
    [" <div class=\"card\" style=\"margin:12px 0 0;padding:10px\"><div>Sau khi trả hết nợ:", " ${(()=>{let inv=0,un=0,xin=0;try{inv=capSum(CAPS,'inv')}catch{}try{un=CAPS.filter(x=>x.kind==='exp'&&!capPaid(x)).reduce((a,x)=>a+(+x.amount||0),0)}catch{}try{for(const m of BM)if(m.type==='xin'&&m.status!=='deleted')for(const l of m.lines||[])xin+=(+l.qty||0)*lcost(l,m)}catch{}xin=Math.round(xin);const L=[inv&&row('Đã chi đầu tư: làm tiền giảm, không tính vào lãi lỗ',inv),un&&row('Chi phí chưa trả: đã trừ vào lãi, tiền chưa ra khỏi quỹ',un),xin&&row('Hàng Nhập khác ở chi nhánh: làm hàng tăng, không tính vào lãi lỗ',xin)].filter(Boolean);return L.length?`<h3 style=\"margin:14px 0 6px\">ℹ️ Vì sao So với vốn ban đầu khác lãi</h3><div class=\"hint\" style=\"margin:0 0 6px\">Các khoản dưới đây làm Vốn thực tế đổi mà không đổi lãi (hoặc ngược lại). Chỉ để đối chiếu, đã có trong các số ở trên.</div><div class=\"wrapx\"><table class=\"inv-tb\"><tbody>${L.join('')}</tbody></table></div>`:''})()}\n <div class=\"card\" style=\"margin:12px 0 0;padding:10px\"><div>Sau khi trả hết nợ:"],
  ],
  // CR-024 mục 5: xóa, hủy phiếu sau thì hỏi rõ rồi đưa phiếu trước về đúng trạng thái: phiếu cắt về Chờ cắt, phiếu sắp hàng mở lại, phiếu trở hàng trả lại số đã chia. Không đổi tiền
  huy_phieu_sau: [
    ["await db.doc('mprod/'+d.id).delete();try{await matAutoUndo(d.id)}catch{}", "await db.doc('mprod/'+d.id).delete();try{await matAutoUndo(d.id)}catch{}try{const q=await db.collection('cutords').get();for(const x of q.docs){const c={id:x.id,...x.data()};if(c.mdoc===d.id&&c.status==='done'){await db.doc('cutords/'+c.id).update({status:'open',cut:[],mdoc:'',doneAt:0,hist:slH(c,'Phiếu báo cắt đã xóa, về Chờ cắt')});CO=CO.map(y=>y.id===c.id?{...y,status:'open',cut:[],mdoc:'',doneAt:0}:y)}}}catch(e){console.warn(e)}"],
    ["'Số hàng đang cầm sẽ tính lại như chưa có phiếu này.'}`,'Xóa','Xóa phiếu sản xuất?')", "'Số hàng đang cầm sẽ tính lại như chưa có phiếu này.'}${(d.lines||[]).some(l=>l.to==='CUT')?' Phiếu cắt đã báo cắt bằng phiếu này sẽ <b>về Chờ cắt</b> để báo cắt lại.':''}`,'Xóa','Xóa phiếu sản xuất?')"],
    ["Số lượng sẽ được hoàn lại kho, khoản tiền đi kèm và công nợ của phiếu cũng bị xóa.`,'Hủy phiếu')", "Số lượng sẽ được hoàn lại kho, khoản tiền đi kèm và công nợ của phiếu cũng bị xóa.${PK.some(k=>(k.moveId||k.move)===m.id)?' Phiếu sắp hàng tạo ra đơn này sẽ <b>mở lại</b> để soạn, bán lại.':''}`,'Hủy phiếu')"],
    ["await db.doc('moves/'+m.id).delete();{const ps=ps0;logDel('move',", "await db.doc('moves/'+m.id).delete();try{const q=await db.collection('picks').get();for(const x of q.docs){const k={id:x.id,...x.data()};if((k.moveId||k.move)===m.id&&k.status==='done')await db.doc('picks/'+k.id).update({status:'open',moveId:'',move:'',doneAt:0,hist:slH(k,'Phiếu bán đã hủy, mở lại')})}}catch(e){console.warn(e)}{const ps=ps0;logDel('move',"],
    ["if('pkdel' in t.dataset){if(!await ask(`Xóa <b>phiếu sắp hàng ${ono(k.id)}</b> (${pkQty(k)} sản phẩm)? Kho không thay đổi.`", "if('pkdel' in t.dataset){if(!await ask(`Xóa <b>phiếu sắp hàng ${ono(k.id)}</b> (${pkQty(k)} sản phẩm)? Kho không thay đổi.${k.ship?' Số hàng đã chia từ phiếu trở hàng sẽ <b>được trả lại</b> để chia lại.':''}`"],
    ["try{await db.doc('picks/'+k.id).delete();logDel('pick',", "try{await db.doc('picks/'+k.id).delete();if(k.ship)try{const s0=await db.doc('ships/'+k.ship).get();if(s0.exists){const h={id:s0.id,...s0.data()},hl=h.lines||[],dist={...(h.dist||{})};for(const l of k.lines||[]){const i=hl.findIndex(x=>x.code===l.code&&x.color===l.color&&(x.size||'')===(l.size||''));if(i>=0)dist[i]=Math.max(0,(+dist[i]||0)-(+l.qty||0))}const left=Object.values(dist).some(v=>+v>0);await db.doc('ships/'+h.id).update({dist,picks:(h.picks||[]).filter(x=>x!==k.id),status:left?'part':'open',hist:slH(h,'Phiếu sắp hàng đã xóa, trả lại số đã chia')})}}catch(e){console.warn(e)}logDel('pick',"],
  ],
  // CR-024 mục 6: hủy đơn mà khách đã trả riêng thì báo trước khách sẽ dư bao nhiêu; sửa phiếu bán giữ ảnh chứng từ cho khoản thu mới; mở Cài đặt từ màn nào cũng vẽ danh sách sao lưu
  canh_bao_sot: [
    ["' Phiếu sắp hàng tạo ra đơn này sẽ <b>mở lại</b> để soạn, bán lại.':''}`,'Hủy phiếu')", "' Phiếu sắp hàng tạo ra đơn này sẽ <b>mở lại</b> để soạn, bán lại.':''}${(()=>{try{if(m.type!=='out'||!m.partner)return '';const nb=balance(m.partner)-amt(m)+ps0.filter(y=>y.dir==='in').reduce((a,y)=>a+(+y.amount||0),0);return nb<0?`<br><br><b>Lưu ý:</b> khách đã trả riêng (không gắn với phiếu này). Sau khi hủy, khách sẽ <b>dư ${money(-nb)}</b>: công nợ âm, shop đang giữ tiền của khách.`:''}catch{return ''}})()}`,'Hủy phiếu')"],
    ["if(!same){for(const y of pays)await db.doc('payments/'+y.id).delete();if(C.paid>0)await db.collection('payments').add({partner:C.partner||'',amount:C.paid,method:C.method,dir,move:old.id,note:'',by:me||'',byName:myNm(),at:pays[0]?.at||old.at})}", "if(!same){const pf0=[];for(const y of pays){try{const g=await db.doc('proofs/payments__'+y.id).get();if(g.exists)pf0.push({id:y.id,...g.data()})}catch{}}for(const y of pays)await db.doc('payments/'+y.id).delete();if(C.paid>0){const nr=await db.collection('payments').add({partner:C.partner||'',amount:C.paid,method:C.method,dir,move:old.id,note:'',by:me||'',byName:myNm(),at:pays[0]?.at||old.at});if(pf0.length&&nr&&nr.id){try{await db.doc('proofs/payments__'+nr.id).set({...pf0[0],id:nr.id,col:'payments',imgs:pf0.flatMap(x=>x.imgs||[]),at:Date.now()});for(const x of pf0)await db.doc('proofs/payments__'+x.id).delete()}catch(e){console.warn(e)}}}}"],
    ["function renderBackups(){$('#bkw').hidden=!isOwn;renderLogs();pwRender();if(!isOwn||!$('#v-nhanvien').classList.contains('on'))return;", "function renderBackups(){$('#bkw').hidden=!isOwn;renderLogs();pwRender();if(!isOwn)return;"],
  ],
  // CR-024 mục 6: chỗ đặt mục Cần kiểm tra đầu màn Cài đặt (kamy-patch.js điền vào)
  can_kiem_tra: [
    ["$('#sh').innerHTML=`<div id=\"setw\"><h2 style=\"margin:0 0 10px\">Cài đặt</h2>", "$('#sh').innerHTML=`<div id=\"setw\"><h2 style=\"margin:0 0 10px\">Cài đặt</h2>${own||admin?(setTimeout(()=>{const e=document.getElementById('kpchk');if(e&&!e.dataset.done&&window.kpCanKT)kpCanKT.fill(e)},0),'<div id=\"kpchk\"></div>'):''}"],
  ],
  // CR-024 mục 7: chi tiết mã hàng chỉ hiện giá vốn cho người có quyền Xem giá vốn
  an_gia_von: [
    ["${pv.partners&&p.cost?' · giá vốn '+money(p.cost):''}", "${pv.partners&&R('p_cost')&&p.cost?' · giá vốn '+money(p.cost):''}"],
  ],
  // CR-025: Rút tiền là loại khoản thứ tư của Vốn và chi phí. Trừ tồn quỹ, vào tiền ra của Kết sổ, không phải chi phí nên không trừ lãi; Vốn thực tế giảm và ghi rõ Đã rút. Chỉ Admin, Chủ shop (server chặn)
  rut_tien_quy: [
    ["exp:'Chi phí hoạt động'};", "exp:'Chi phí hoạt động',draw:'Rút tiền'};"],
    ["Được trừ vào lợi nhuận của kỳ đó.'}", "Được trừ vào lợi nhuận của kỳ đó.',draw:'Tiền chủ lấy ra khỏi gian hàng để dùng riêng (lấy lãi, tiêu cá nhân, cho mượn…). Làm tiền và Vốn thực tế giảm. Không phải chi phí, không trừ vào lãi.'}"],
    ["'Bao bì','Khác']}", "'Bao bì','Khác'],draw:['Chi tiêu cá nhân, gia đình','Chủ lấy lãi','Việc chung ngoài shop','Trả nợ riêng','Đầu tư riêng','Cho mượn','Khác']}"],
    ["const capPaid=x=>x.kind==='cap'||x.paid!==false", "const capPaid=x=>x.kind==='cap'||x.kind==='draw'||x.paid!==false"],
    ["Object.entries(CAPK).map(([k,n])=>", "Object.entries(CAPK).filter(([k])=>k!=='draw'||admin||K==='draw').map(([k,n])=>"],
    ["<div id=\"icpw\"${K==='cap'?' hidden':''}>", "<div id=\"icpw\"${K==='cap'||K==='draw'?' hidden':''}>"],
    ["$('#icpw').hidden=K==='cap';", "$('#icpw').hidden=K==='cap'||K==='draw';"],
    ["...(K!=='cap'?{paid:PD_,", "...(K==='draw'?{paid:true}:K!=='cap'?{paid:PD_,"],
    ["${x.kind!=='cap'?`<span>Trạng thái</span>", "${x.kind!=='cap'&&x.kind!=='draw'?`<span>Trạng thái</span>"],
    ["add(y.kind==='exp'?'Chi phí hoạt động':'Chi đầu tư',y,", "add(y.kind==='exp'?'Chi phí hoạt động':y.kind==='draw'?'Rút tiền':'Chi đầu tư',y,"],
    ["${['cap','inv','exp'].map(k=>", "${['cap','inv','exp',...(capSum(L,'draw')?['draw']:[])].map(k=>"],
    ["+ Chi phí hoạt động</button><button class=\"btn g s\" data-icnew=\"cap\">+ Góp vốn</button>", "+ Chi phí hoạt động</button><button class=\"btn g s\" data-icnew=\"cap\">+ Góp vốn</button>${admin?'<button class=\"btn g s\" data-icnew=\"draw\">💸 Rút tiền</button>':''}"],
    ["<div class=\"row\" style=\"margin-top:12px\"><button class=\"btn g\" data-x>Đóng</button></div>`);$('#sh').onclick=e=>{if(e.target.closest('[data-x]'))close()}}", "<div class=\"row\" style=\"margin-top:12px\">${admin&&R('i_edit')?'<button class=\"btn\" data-tqrut>💸 Rút tiền</button>':''}<button class=\"btn g\" data-x>Đóng</button></div>`);$('#sh').onclick=e=>{if(e.target.closest('[data-x]'))close()}}document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#sh [data-tqrut]'))capForm('draw')});"],
    [".ivtag.exp{background:#fee2e2;color:#991b1b}", ".ivtag.exp{background:#fee2e2;color:#991b1b}.ivtag.draw{background:#fce7f3;color:#9d174d}"],
    ["const L=[inv&&row('Đã chi đầu tư", "const dr=(()=>{try{return capSum(CAPS.filter(x=>x.status!=='deleted'),'draw')}catch{return 0}})(),L=[dr&&row('Đã rút tiền ra khỏi gian hàng: làm tiền giảm, không tính vào lãi lỗ',dr),inv&&row('Đã chi đầu tư"],
  ],
  // CR-029: còn tồn, còn phiếu đang hiệu lực thì không xóa, báo lý do (kamy-xoa.js, luật ở usecheck.mjs, server kiểm lại); mã vải có nút Xóa; mã hàng tạo nhầm xóa hẳn được
  xoa_chua_phat_sinh: [
    ["if('md' in d){if(!await ask(`Xóa mã NVL", "if('md' in d){if(window.kpXoa&&kpXoa.no('mats',id))return;if(!await ask(`Xóa mã NVL"],
    ["if('sdel' in d){if(!await ask(", "if('sdel' in d){if(window.kpXoa&&kpXoa.no('msup',id))return;if(!await ask("],
    ["if(e.target.closest('[data-del]')){if(MP.some(d=>d.from===id", "if(e.target.closest('[data-del]')){if(window.kpXoa&&kpXoa.no('munits',id))return;if(MP.some(d=>d.from===id"],
    ["else if('dl' in b.dataset){if(!R('k_del'))return toast('Bạn chưa được cấp quyền xóa');", "else if('dl' in b.dataset){if(!R('k_del'))return toast('Bạn chưa được cấp quyền xóa');if(window.kpXoa&&kpXoa.no('partners',id))return;"],
    ["<button class=\"btn g\" data-fvmat>Xem ở nguyên vật liệu</button>", "<button class=\"btn g\" data-fvmat>Xem ở nguyên vật liệu</button>${ed?'<button class=\"btn r\" data-fvdel>Xóa mã vải</button>':''}"],
    ["if('fvmat' in d)return matView(id);", "if('fvmat' in d)return matView(id);if('fvdel' in d){if(window.kpXoa&&kpXoa.no('mats',id))return;matView(id);return setTimeout(()=>{const x=$('#sh [data-md]');if(x)x.click()},0)}"],
    ["$('#fdel').onclick=()=>R('p_del')?delProduct(editing):toast('Bạn chưa được cấp quyền xóa mã');", "$('#fdel').onclick=()=>R('p_del')?delProduct(editing):toast('Bạn chưa được cấp quyền xóa mã');window.kpLogDel=logDel;"],
  ],
  // CR-029: xóa xưởng, nhà gia công cũng ghi Nhật ký hủy xóa và khôi phục được như NVL, NCC.
  khoi_phuc_xuong: [
    ["try{await db.doc('munits/'+id).delete();delete MU[id];renderProd();toast('Đã xóa')}", "try{await db.doc('munits/'+id).delete();delete MU[id];logDel('munit',(STG[st]||'Xưởng')+' · '+x.name,[x.phone,x.note].filter(Boolean).join(' · '),{...x,id});renderProd();toast('Đã xóa')}"],
    ["{const XK=['capital','msup',", "{const XK=['munit','capital','msup',"],
    ["const L0={capital:'Xóa chi phí, vốn',", "const L0={munit:'Xóa xưởng, nhà gia công',capital:'Xóa chi phí, vốn',"],
    ["else if(k==='msup'){if(MSUP[d.id])", "else if(k==='munit'){if(MU[d.id])return toast('Xưởng này đang có rồi');if(!STG[d.stage])return toast('Công đoạn của xưởng này không còn nên không khôi phục được.',5000);await db.doc('munits/'+d.id).set(noId(d));MU[d.id]=noId(d);try{renderProd()}catch{}}\n    else if(k==='msup'){if(MSUP[d.id])"],
  ],
  // CR-003: Chủ shop sửa được màn Cài đặt chung như Admin (server: canWrite settings/app).
  // Tồn quỹ đầu kỳ: Admin, Chủ shop nhập, sửa, xóa; người khác chỉ xem nên không hiện nút (server: canWrite settings/fundopen).
  quy_dau_ky_chu_shop: [
    ["const ed=foCan();", "const ed=foCan()&&(isOwn||!!(window.kpBoss&&kpBoss()));"],
    ["function foForm(id){if(!foCan())return toast('Bạn chưa được cấp quyền xem tiền của shop');", "function foForm(id){if(!foCan())return toast('Bạn chưa được cấp quyền xem tiền của shop');if(!isOwn&&!(window.kpBoss&&kpBoss()))return toast('Chỉ Admin, Chủ shop nhập được tồn quỹ đầu kỳ');"],
  ],
  cai_dat_chu_shop: [["function openSettings(){const own=isOwn,", "function openSettings(){const own=isOwn||!!(window.kpBoss&&kpBoss()),"]],
  // Soát cuối CR-024: chi tiết Tồn quỹ có dòng bán thanh lý (khớp tổng); hủy đơn mở lại phiếu sắp hàng thì nhớ đơn cũ (was) để Cần kiểm tra báo khi đơn được khôi phục
  soat_cr024: [
    ["add(y.kind==='exp'?'Chi phí hoạt động':y.kind==='draw'?'Rút tiền':'Chi đầu tư',y,-(+y.amount||0))}}catch{}", "add(y.kind==='exp'?'Chi phí hoạt động':y.kind==='draw'?'Rút tiền':'Chi đầu tư',y,-(+y.amount||0))}}catch{}try{for(const d of MP)if(ok(d)&&d.op==='dmg'&&d.kind!=='gift'&&+d.total>0)add('Bán thanh lý hàng hỏng',d,+d.total)}catch{}"],
    ["update({status:'open',moveId:'',move:'',doneAt:0,hist:slH(k,'Phiếu bán đã hủy, mở lại')})", "update({status:'open',moveId:'',move:'',was:m.id,doneAt:0,hist:slH(k,'Phiếu bán đã hủy, mở lại')})"],
  ],
  // Câu 1 khách trả lời 22/12 (CR-024): hàng hỏng ở hoàn thiện chưa tính lỗ lúc báo hỏng; vào kho hàng hỏng mang giá vốn lô trừ tiền xưởng đền (chia theo giá trị các dòng hỏng, không âm); lãi lỗ tính khi thanh lý. Công đoạn khác vẫn là hao hụt (BR-SX-11)
  hong_xuong_cho_tl: [
    ["const mo=mat[d.id]||{};const kho={};", "const mo=mat[d.id]||{};const kho={};const HL=[];"],
    ["if(MU[d.from]?.stage==='ht')DV.push({at:+d.at||0,k,q,c:0});return}", "if(MU[d.from]?.stage==='ht')HL.push({k,q,b:base});return}"],
    ["else P_(l.to,k).push({q,c})});", "else P_(l.to,k).push({q,c})});if(HL.length){let pn=0;try{pn=MPY.filter(y=>y&&y.kind==='pen'&&y.prod===d.id).reduce((a,y)=>a+(+y.amount||0),0)}catch{}const B=HL.reduce((a,h)=>a+(+h.b||0),0);for(const h of HL)DV.push({at:+d.at||0,k:h.k,q:h.q,c:Math.max(0,(+h.b||0)-(B>0?pn*(+h.b||0)/B:0))/h.q})}"],
    ["const st=MU[d.from]?.stage||'cat';let v=0;", "const st=MU[d.from]?.stage||'cat';if(st==='ht'&&(()=>{try{return !rcBuild().err}catch{return false}})())continue;let v=0;"],
  ],
  // CR-036: tồn quỹ đi theo thời gian (từng dòng tồn quỹ đầu kỳ ở đúng ngày ghi; phiếu mua NVL trả sau tính ở ngày trả, giữ cách trả của phiếu; khoản trả sau mốc đang xem chỉ cộng, không gây tự trừ); bên nào xuống dưới 0 mà bên kia còn tiền thì phần thiếu tự trừ sang bên kia, tối đa số bên kia đang có (bên kia có tiền sau đó thì bù ngay lúc đó). Tổng không đổi. r.xf tổng đã bù, r.xfL từng lần; dòng tự trừ ở chi tiết Tồn quỹ và Kết sổ; window.kpTq cho kamy-patch.js báo sau khi lưu
  tu_bu_quy: [
    ["const add=(x,v)=>{r[M(x)]+=+v||0};", "const EV=[];const add=(x,v)=>{v=+v||0;r[M(x)]+=v;if(v)EV.push({at:+(x&&(x.paidAt||x.at))||0,s:M(x),v})};"],
    ["try{for(const x of MMV)if(ok(x)&&x.type==='buy')add(x,-bPaid(x))}catch{}", "try{for(const x of MMV)if(ok(x)&&x.type==='buy'){let rest=bPaid(x);const ps=x.pays||[];const first=Math.max(0,rest-ps.reduce((a,p)=>a+(+p.amount||0),0));add({method:x.method,at:x.at},-first);rest-=first;for(const p of ps){const m=Math.min(rest,+p.amount||0);if(m>0){add({method:x.method,at:+p.at||x.at},-m);rest-=m}}}}catch{}"],
    ["r.cash=Math.round(r.cash);r.bank=Math.round(r.bank);r.all=r.cash+r.bank;return r}", "try{let o={cash:0,bank:0};try{const z=foSum(t);o={cash:+z.cash||0,bank:+z.bank||0};for(const w of FO.rows||[])if((+w.at||0)<=t){if(+w.cash)EV.push({at:+w.at||0,s:'cash',v:+w.cash});if(+w.bank)EV.push({at:+w.at||0,s:'bank',v:+w.bank})}}catch{}const xf={toCash:0,toBank:0},L=[];let c=0,b=0;EV.sort((x,y)=>x.at-y.at||y.v-x.v);for(const e of EV){if(e.s==='cash')c+=e.v;else b+=e.v;if(e.at>t)continue;if(c<0&&b>0){const m=Math.min(-c,b);c+=m;b-=m;xf.toCash+=m;L.push({at:e.at,to:'cash',m})}else if(b<0&&c>0){const m=Math.min(-b,c);b+=m;c-=m;xf.toBank+=m;L.push({at:e.at,to:'bank',m})}}r.cash=c-o.cash;r.bank=b-o.bank;xf.toCash=Math.round(xf.toCash);xf.toBank=Math.round(xf.toBank);r.xf=xf;r.xfL=L}catch{}r.cash=Math.round(r.cash);r.bank=Math.round(r.bank);r.all=r.cash+r.bank;return r}"],
    ["return Object.entries(R).map(([l,v])=>({l,cash:Math.round(v.cash),bank:Math.round(v.bank)}))}", "try{const X=tqData(t).xf||{};if(X.toCash)R['Tự trừ từ tài khoản bù tiền mặt']={cash:X.toCash,bank:-X.toCash};if(X.toBank)R['Tự trừ từ tiền mặt bù tài khoản']={cash:-X.toBank,bank:X.toBank}}catch{}return Object.entries(R).map(([l,v])=>({l,cash:Math.round(v.cash),bank:Math.round(v.bank)}))}"],
    ["o.outs.sort((a,b)=>(a.at||0)-(b.at||0));return o}", "o.xf={toCash:0,toBank:0};try{for(const e of tqData(t).xfL||[]){if(!inR(e.at))continue;if(e.to==='cash')o.xf.toCash+=e.m;else o.xf.toBank+=e.m}o.xf.toCash=Math.round(o.xf.toCash);o.xf.toBank=Math.round(o.xf.toBank)}catch{}o.outs.sort((a,b)=>(a.at||0)-(b.at||0));return o}"],
    ["tile(money(x.cin.cash-x.cout.cash),'tiền mặt chênh lệch trong ngày (thu trừ chi)',x.cin.cash-x.cout.cash>=0?'neg':'pos')", "(()=>{const xc=x.xf?x.xf.toCash-x.xf.toBank:0,d=x.cin.cash-x.cout.cash+xc;return tile(money(d),'tiền mặt chênh lệch trong ngày (thu trừ chi'+(xc?', cộng phần tự trừ':'')+')',d>=0?'neg':'pos')})()"],
    ["${mo&&x.capIn?`<div class=\"hint\" style=\"margin:0 0 6px\">Trong tiền thu có", "${mo&&x.xf&&(x.xf.toCash||x.xf.toBank)?`<div class=\"hint\" style=\"margin:0 0 6px\">Tự trừ giữa hai quỹ (không tính vào thu, chi): ${x.xf.toCash?money(x.xf.toCash)+' từ tài khoản bù tiền mặt':''}${x.xf.toCash&&x.xf.toBank?'; ':''}${x.xf.toBank?money(x.xf.toBank)+' từ tiền mặt bù tài khoản':''}.</div>`:''}${mo&&x.capIn?`<div class=\"hint\" style=\"margin:0 0 6px\">Trong tiền thu có"],
    ["r.open=Math.round(o.cash+o.bank)}catch{}return r}}", "r.open=Math.round(o.cash+o.bank)}catch{}return r}}window.kpTq=t=>tqData(t);"],
    ["Tiền mặt và tài khoản tách theo cách trả ghi trên từng phiếu.", "Tiền mặt và tài khoản tách theo cách trả ghi trên từng phiếu; khoản chi vượt số đang có ở bên nào thì phần thiếu tự trừ sang bên kia."],
  ],
  // CR-034: Kết sổ có phần đếm tiền mặt và chốt sổ ngày (local/kamy-ketso.js, bản ghi ksclose); sao lưu toàn bộ có ksclose
  ket_so_dem: [
    ["function ksRender(){const w=$('#ksb');if(w)w.innerHTML=ksHTML()}", "function ksRender(){const w=$('#ksb');if(w)w.innerHTML=ksHTML();try{window.kpKS&&kpKS.mount(rng('ks'),RG.ks)}catch{}}"],
    ["<div id=\"ksb\">${ksHTML()}</div>`);", "<div id=\"ksb\">${ksHTML()}</div><div id=\"kpks\"></div>`);try{window.kpKS&&kpKS.mount(rng('ks'),RG.ks)}catch{}"],
    ["const BK_COLS=['transfers','matskip',", "const BK_COLS=['transfers','ksclose','matskip',"],
    ["pdfBtn('Ket so',()=>$('#ksb').innerHTML,", "pdfBtn('Ket so',()=>$('#ksb').innerHTML+(window.kpKS&&kpKS.pdf?kpKS.pdf():''),"],
  ],
  // CR-033: phiếu bán mới cho khách lẻ (không chọn khách, không phải xuất khác) phải trả đủ tiền hàng mới lưu được, ở kho tổng và chi nhánh; phiếu ghi paidNow để server kiểm lại (slipcheck.mjs). Sửa phiếu cũ không xét
  khach_le_tra_du: [
    ["const perr=C.pname&&!C.partner;const bad=errs.some(isE)||!R.length||perr;", "const perr=C.pname&&!C.partner;const kle=C.type==='out'&&C.reason!=='other'&&!C.partner&&!C.pname&&R.length>0&&tot>0&&Math.round(+C.paid||0)!==Math.round(tot)&&(!C.edit||!!window.kpCheck&&kpCheck.walkInShort('moves',C.edit,{type:'out',reason:C.reason,partner:'',lines:[{qty:1,unit:tot}],paidNow:+C.paid||0},PY.filter(y=>y.move===C.edit.id).reduce((a,y)=>a+(+y.amount||0),0))!=null);const bad=errs.some(isE)||!R.length||perr||kle;"],
    ["${!C.partner&&debt&&tot?`", "${kle?`<span class=\"em\" data-kle style=\"grid-column:1/-1;color:#c62828;font-size:13px;font-weight:600\">Khách lẻ phải trả đủ ${money(tot)}. Điền đủ tiền khách trả, hoặc chọn khách có tên nếu bán nợ.</span>`:''}${!kle&&!C.partner&&debt&&tot?`"],
    ["${bad&&R.length?'<div class=\"note\">Có chỗ sai", "${bad&&R.length&&!kle?'<div class=\"note\">Có chỗ sai"],
    ["zPlan(lines,C.type,C.edit);if(C.edit)return applyEdit(C,lines);", "zPlan(lines,C.type,C.edit);if(C.type==='out'&&C.reason!=='other'&&!C.partner){const tt=Math.round(lines.reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0));if(tt>0&&Math.round(+C.paid||0)!==tt&&(!C.edit||!!window.kpCheck&&kpCheck.walkInShort('moves',C.edit,{type:'out',reason:C.reason,partner:'',lines,paidNow:+C.paid||0},PY.filter(y=>y.move===C.edit.id).reduce((a,y)=>a+(+y.amount||0),0))!=null))return toast('Khách lẻ phải trả đủ '+money(tt)+'. Điền đủ tiền khách trả, hoặc chọn khách có tên nếu bán nợ.',5000),false}if(C.edit)return applyEdit(C,lines);"],
    ["costAt[l.code])})),by:me||'',byName:myNm(),at:Date.now()});", "costAt[l.code])})),by:me||'',byName:myNm(),at:Date.now(),...(C.type==='out'&&C.reason!=='other'&&!C.partner?{paidNow:Math.round(+C.paid||0)}:{})});"],
    ["async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();", "async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();if(t==='out'&&!BS.partner){const tt=Math.round(L.reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0));if(tt>0&&Math.round(+paid||0)!==tt&&(!BS.edit||!!window.kpCheck&&(()=>{const o=BM.find(m=>m.id===BS.edit);return !!o&&kpCheck.walkInShort('bmoves',o,{type:'out',partner:'',lines:L,paidNow:+paid||0},BPY.filter(z=>z.bmove===o.id&&z.status!=='deleted').reduce((a,z)=>a+(+z.amount||0),0))!=null})()))return toast('Khách lẻ phải trả đủ '+money(tt)+'. Điền đủ tiền khách trả, hoặc chọn khách có tên nếu bán nợ.',5000),null}"],
    ["hist:bH(null,'Tạo phiếu','')};", "hist:bH(null,'Tạo phiếu',''),...(t==='out'&&!BS.partner?{paidNow:Math.round(+paid||0)}:{})};"],
    ["by:old.by||'',byName:old.byName||'',at:old.at,editedAt:Date.now(),editedBy:me||'',editedByName:myNm()});", "by:old.by||'',byName:old.byName||'',at:old.at,editedAt:Date.now(),editedBy:me||'',editedByName:myNm(),...(C.type==='out'&&C.reason!=='other'&&!C.partner?{paidNow:Math.round(+C.paid||0)}:{})});"],
    ["editedByName:myNm(),hist:bH(old,'Sửa phiếu',", "editedByName:myNm(),...(t==='out'&&!BS.partner?{paidNow:Math.round(+paid||0)}:{}),hist:bH(old,'Sửa phiếu',"],
  ],
  // CR-021: nhập hàng, mua NVL, nhập vải phải chọn nhà cung cấp (server chặn ở slipcheck.mjs). Phiếu cũ đã thiếu NCC vẫn sửa phần khác được
  bat_buoc_ncc: [
    ["const SID=$('#fbsup').value,T0=Math.round(c.tot),PD=SID?pd(T0):T0;", "const SID=$('#fbsup').value,T0=Math.round(c.tot),PD=SID?pd(T0):T0;if(!SID&&!(EX&&!EX.supId))return ivT('Chưa chọn nhà cung cấp. Mua lẻ thì tạo một nhà cung cấp, ví dụ \"Mua lẻ chợ\".',6000);"],
    ["'Không ghi nhà cung cấp: tính là <b>đã trả đủ</b>. Chọn nhà cung cấp để ghi nợ.'", "(EX&&!EX.supId?'Không ghi nhà cung cấp: tính là <b>đã trả đủ</b>. Chọn nhà cung cấp để ghi nợ.':'<span style=\"color:#c62828;font-weight:600\">Chưa chọn nhà cung cấp. Mua lẻ thì bấm + NCC mới, ví dụ Mua lẻ chợ.</span>')"],
    ["const SID=type==='buy'?$('#mmsup').value:'',T0=", "const SID=type==='buy'?$('#mmsup').value:'';if(type==='buy'&&!SID&&!(EX&&!EX.supId))return ivT('Chưa chọn nhà cung cấp. Mua lẻ thì tạo một nhà cung cấp, ví dụ \"Mua lẻ chợ\".',6000);const T0="],
    ["$('#mms').hidden=!!sid;", "$('#mms').hidden=!!sid||!(EX&&!EX.supId);"],
    ["const bad=errs.some(isE)||!R.length||perr||kle;", "const nsup=C.type==='in'&&!['init','prod'].includes(C.reason)&&!C.partner&&!C.pname&&!(C.edit&&!C.edit.partner);const bad=errs.some(isE)||!R.length||perr||kle||nsup;"],
    ["${kle?`<span class=\"em\" data-kle", "${nsup?`<span class=\"em\" data-nsup style=\"grid-column:1/-1;color:#c62828;font-size:13px;font-weight:600\">Chưa chọn nhà cung cấp. Bấm ô Nhà cung cấp để chọn; mua lẻ thì tạo một nhà cung cấp, ví dụ Mua lẻ chợ.</span>`:''}${kle?`<span class=\"em\" data-kle"],
    ["${bad&&R.length&&!kle?", "${bad&&R.length&&!kle&&!nsup?"],
    ["get MSUP(){return MSUP},", "get MSUP(){return MSUP},get MMV(){return MMV},matEdit:x=>matEdit(x),"],
  ],
  // CR-021 phần B: tiền đã trả trước, trả dư cho NCC hàng, NCC NVL vải, xưởng cộng vào vốn; khách trả trước, trả dư là khoản shop còn nợ. Mỗi người tính riêng, không bù trừ
  tra_truoc_vao_von: [
    ["r.owe=r.nccH+r.nccM+r.xuong;r.net=r.all-r.owe;", "r.pre=0;try{for(const id of Object.keys(PA))if(PA[id].kind==='supplier')r.pre+=Math.max(0,balance(id))}catch{}try{for(const id of Object.keys(MSUP))r.pre+=Math.max(0,-supStat(id).owe)}catch{}try{for(const u of Object.keys(MU))r.pre+=Math.max(0,-mOwe(u))}catch{}r.khDu=0;try{for(const x of rcvRows())for(const [,v] of x.parts)r.khDu+=Math.max(0,-v)}catch{}r.pre=Math.round(r.pre);r.khDu=Math.round(r.khDu);r.all+=r.pre;r.owe=r.nccH+r.nccM+r.xuong+r.khDu;r.net=r.all-r.owe;"],
    ["${sec('📒 Khách đang nợ shop',[row('Khách kho chính và chi nhánh',v.kh)],v.kh)}", "${sec('📒 Khách đang nợ shop',[row('Khách kho chính và chi nhánh',v.kh)],v.kh)}${v.pre?sec('💵 Đã trả trước',[row('Đã trả trước cho nhà cung cấp, xưởng',v.pre)],v.pre):''}"],
    ["row('Tiền công xưởng gia công',v.xuong)],v.owe)}", "row('Tiền công xưởng gia công',v.xuong),row('Khách trả trước, trả dư',v.khDu)],v.owe)}"],
    ["<span><b>Tổng đang nợ</b></span><b class=\"money ibig pos\">${money(T)}</b></div>", "<span><b>Tổng đang nợ</b></span><b class=\"money ibig pos\">${money(T)}</b></div>${(()=>{const L=HS.filter(o=>o.o<0).map(o=>[PA[o.id].name,-o.o]).concat(sups.filter(o=>o.owe<0).map(o=>[o.s.name,-o.owe]),U.flatMap(([,X])=>X.filter(o=>o.o<0).map(o=>[o.x.name,-o.o])));const S=L.reduce((a,x)=>a+x[1],0);return S>0?`<div class=\"tot\" style=\"margin:0 0 8px\"><span><b>Đang trả trước</b></span><b class=\"money ibig\">${money(S)}</b></div><div class=\"hint\" style=\"margin:0 0 6px\">Shop đã trả trước, trả dư cho: ${L.map(x=>esc(x[0])+' '+money(x[1])).join(', ')}. Tiền này được tính vào Vốn thực tế; lần mua sau tự trừ vào.</div>`:''})()}"],
  ],
  van_chuyen: [
    // KPAPP mở thêm SHIP (phiếu trở hàng đang soạn), PK (phiếu sắp hàng) cho kamy-vanchuyen.js
    ["get BS(){return BS},", "get BS(){return BS},get SHIP(){return SHIP},get PK(){return PK},"],
    ["const BK_COLS=['transfers','ksclose','matskip',", "const BK_COLS=['transfers','ksclose','carriers','carpay','matskip',"], // sao lưu toàn bộ có đơn vị vận chuyển, các lần trả
    // phiếu trở hàng: phí lưu cả khi trở cho khách, kèm đơn vị vận chuyển, số đã trả
    ["br:SHIP.tb||'',fee:SHIP.tb?(+SHIP.fee||0):0,editedAt", "br:SHIP.tb||'',fee:SHIP.tb||SHIP.tp?(+SHIP.fee||0):0,...(window.kpVc?kpVc.fields(SHIP.tb||SHIP.tp?SHIP:{}):{}),editedAt"],
    ["br:SHIP.tb||'',fee:SHIP.tb?(+SHIP.fee||0):0}:x)", "br:SHIP.tb||'',fee:SHIP.tb||SHIP.tp?(+SHIP.fee||0):0,...(window.kpVc?kpVc.fields(SHIP.tb||SHIP.tp?SHIP:{}):{})}:x)"],
    ["br:SHIP.tb||'',fee:SHIP.tb?(+SHIP.fee||0):0,status:'open'", "br:SHIP.tb||'',fee:SHIP.tb||SHIP.tp?(+SHIP.fee||0):0,...(window.kpVc?kpVc.fields(SHIP.tb||SHIP.tp?SHIP:{}):{}),status:'open'"],
    ["try{if(SHIP&&k)SHIP.fee=+k.fee||0}catch{}", "try{if(SHIP&&k){SHIP.fee=+k.fee||0;SHIP.car=k.car||'';SHIP.feePd=k.feePd===undefined?+k.fee||0:+k.feePd||0;SHIP.feeM=k.feeM||'cash'}}catch{}"],
    // phiếu sắp hàng từ phiếu trở hàng mang theo phí (phiếu cũ chưa có feePd: coi như đã trả, như trước)
    ["fee:k.br?(+k.fee||0):0,reason:'store'", "fee:+k.fee||0,car:k.car||'',feePd:k.feePd===undefined?(+k.fee||0):+k.feePd||0,feeM:k.feeM||'cash',reason:'store'"],
    ["BS.pick=k.id;if(+k.fee>0&&!+BS.fee){BS.fee=+k.fee;", "BS.pick=k.id;BS.pickV=+k.editedAt||+k.at||0;if(+k.fee>0&&!+BS.fee){BS.fee=+k.fee;BS.car=k.car||'';BS.feePd=k.feePd===undefined?+k.fee:+k.feePd||0;"],
    // phiếu bán làm từ phiếu sắp hàng có phí: ghi phí; hủy phiếu bán: xóa phí, báo trước phần đã trả cộng lại Tồn quỹ
    ["doneAt:Date.now(),doneBy:me||'',doneByName:myNm()})}catch(err){toast('Đã bán xong, nhưng chưa đánh dấu được phiếu sắp hàng", "doneAt:Date.now(),doneBy:me||'',doneByName:myNm()});window.kpVc&&kpVc.fee(id,mv)}catch(err){toast('Đã bán xong, nhưng chưa đánh dấu được phiếu sắp hàng"],
    ["await db.doc('moves/'+m.id).delete();try{const q=await db.collection('picks').get();", "await db.doc('moves/'+m.id).delete();try{window.kpVc&&await kpVc.unfee(m.id)}catch{}try{const q=await db.collection('picks').get();"],
    ["' Phiếu sắp hàng tạo ra đơn này sẽ <b>mở lại</b> để soạn, bán lại.':''}", "' Phiếu sắp hàng tạo ra đơn này sẽ <b>mở lại</b> để soạn, bán lại.':''}${window.kpVc?kpVc.backMsg('mv-'+m.id):''}"],
    // Vốn thực tế: phí vận chuyển còn nợ vào "Shop còn nợ" (chủ dự án đồng ý 20/12/2026); không tính hai lần ở dòng "Chi phí chưa trả"
    ["r.owe=r.nccH+r.nccM+r.xuong+r.khDu;r.net=r.all-r.owe;", "r.vc=0;try{for(const x of CAPS)if(x.kind==='exp'&&x.car&&x.status!=='deleted'&&!capPaid(x))r.vc+=+x.amount||0}catch{}r.vc=Math.round(r.vc);r.owe=r.nccH+r.nccM+r.xuong+r.khDu+r.vc;r.net=r.all-r.owe;"],
    ["row('Khách trả trước, trả dư',v.khDu)],v.owe)}", "row('Khách trả trước, trả dư',v.khDu),row('Đơn vị vận chuyển',v.vc)],v.owe)}"],
    ["un=CAPS.filter(x=>x.kind==='exp'&&!capPaid(x))", "un=CAPS.filter(x=>x.kind==='exp'&&!capPaid(x)&&!x.car)"],
    // phiếu in: tên đơn vị vận chuyển, đã trả hay còn nợ
    ["(${m.feeM==='transfer'?'chuyển khoản':'tiền mặt'}), đã ghi vào mục chi phí.", "(${m.feeM==='transfer'?'chuyển khoản':'tiền mặt'})${window.kpVc?kpVc.feeTxt(m):''}, đã ghi vào mục chi phí."],
    ["{const _h=shHTML;shHTML=function(k){if(!k?.br)return _h.apply(this,arguments);", "{const _h=shHTML;shHTML=function(k){if(!k?.br){let h=_h.apply(this,arguments);try{if(+k?.fee>0){const i=h.indexOf('</table>');if(i>0)h=h.slice(0,i+8)+'<div class=\"inv-n\">Phí vận chuyển shop trả: <b>'+money(k.fee)+'</b>'+(window.kpVc?kpVc.feeTxt(k):'')+'</div>'+h.slice(i+8)}}catch{}return h}"],
    ["' Phí vận chuyển: <b>'+money(k.fee)+'</b>':''}</div>`+h.slice(i+8)}catch{}return h}}\n{const _ph=pickHTML", "' Phí vận chuyển: <b>'+money(k.fee)+'</b>'+(window.kpVc?kpVc.feeTxt(k):''):''}</div>`+h.slice(i+8)}catch{}return h}}\n{const _ph=pickHTML"],
  ],
  // CR-027: KPAPP mở openPicks (thanh báo phiếu sắp hàng chờ duyệt ở trang chủ mở danh sách Chờ chuyển), như nút ở Bàn giao
  sap_hang_giao: [
    ["get PK(){return PK},", "get PK(){return PK},openPicks:async()=>{if(!await leaveOk('Chuyển trang'))return;show('phieu');setType(canType('pick')?'pick':'out');PKF='open';renderPicks();setTimeout(()=>{try{$('#pkw').scrollIntoView({behavior:'smooth',block:'start'})}catch{}},200)},"],
  ],
  dung_chung: [
    // CR-014 A: ô chọn khách ở mỗi nơi chỉ hiện khách của nơi đó và khách dùng chung (share). Không còn tự hiện khách ở nơi đã từng có phiếu (dữ liệu cũ đã đánh dấu dùng chung lúc server khởi động).
    ["function paInG(kind,br){if(kind!=='customer')return (id,p)=>!!p&&p.kind===kind;if(br){const S=paBrSet(br);return (id,p)=>!!p&&p.kind==='customer'&&(p.branch===br||(!p.branch&&S.has(id)))}const S=paWsSet();return (id,p)=>!!p&&p.kind==='customer'&&(!p.branch||S.has(id))}", "function paInG(kind,br){if(kind!=='customer')return (id,p)=>!!p&&p.kind===kind;const k=br||'main';return (id,p)=>!!p&&p.kind==='customer'&&((p.branch||'main')===k||(Array.isArray(p.share)&&p.share.includes(k)))}"],
    // KPAPP mở thêm PTX (thẻ khách đang mở), công nợ khách ở chi nhánh, vẽ lại danh bạ cho kamy-chung.js
    ["get BS(){return BS},", "get BS(){return BS},get PTX(){return PTX},"],
    ["balance:i=>balance(i),", "balance:i=>balance(i),brBal:(b,i)=>brBal(b,i),brPartner:(b,i)=>brPartner(b,i),renderPartners:()=>renderPartners(),"],
    // Chọn hoặc tạo nhanh khách ở phiếu chi nhánh: app tự gán nơi tạo cho khách chưa có nơi. Khách đang dùng chung thì giữ nơi tạo, không thì mất khỏi nơi cũ.
    ["if(r&&BS.br&&PA[r]&&!PA[r].branch){", "if(r&&BS.br&&PA[r]&&!PA[r].branch&&!(PA[r].share||[]).length){"],
    ["try{await db.doc('partners/'+pid).update({branch:id});PA[pid]&&(PA[pid].branch=id)}catch{}", "try{if(!(PA[pid]?.share||[]).length){await db.doc('partners/'+pid).update({branch:id});PA[pid]&&(PA[pid].branch=id)}}catch{}"],
    ["try{await db.doc('partners/'+id).update({branch:BS.br||''});PA[id]&&(PA[id].branch=BS.br||'')}catch{}", "try{if(!(PA[id]?.share||[]).length){await db.doc('partners/'+id).update({branch:BS.br||''});PA[id]&&(PA[id].branch=BS.br||'')}}catch{}"],
    ["try{await db.doc('partners/'+id).update({branch:br});PA[id]&&(PA[id].branch=br)}catch{}", "try{if(!(PA[id]?.share||[]).length){await db.doc('partners/'+id).update({branch:br});PA[id]&&(PA[id].branch=br)}}catch{}"],
    // Danh bạ cửa hàng chính: tổng khách cả shop đang nợ = khách kho chính + khách các chi nhánh
    ["try{if(khOk('brc'))add('brc',money(khBrRows().reduce((a,r)=>a+Math.max(0,r.v),0)),'khách chi nhánh đang nợ','pos')}catch{}", "try{if(khOk('brc'))add('brc',money(khBrRows().reduce((a,r)=>a+Math.max(0,r.v),0)),'khách chi nhánh đang nợ','pos')}catch{}try{if(khOk('brc')){const v=Object.keys(PA).filter(id=>PA[id].kind==='customer').reduce((a,id)=>a+Math.max(0,balance(id)),0)+khBrRows().reduce((a,r)=>a+Math.max(0,r.v),0);T.push(`<div id=\"kpallkh\"><b class=\"money pos\">${money(v)}</b><span>khách cả shop đang nợ</span></div>`)}}catch{}"],
  ],
  // CR-008 A: tạo mã mới xong hỏi tạo tiếp (local/kamy-gia.js); chọn Có thì giữ giá, màu, size, giá gia công, NVL; mã, tên, ảnh, tồn ban đầu để trống. Bảng định mức không tự bật
  tao_ma_tiep: [
    ["resetForm();$('#q').value=code;navRet();try{renderKho()}catch{}", "const KG=isNew&&window.kpGia?{...kpGia.snap(),colors:fColors(),sizes:[...fSizes],rc:Object.fromEntries(fCol.filter(c=>c.name.trim()).map(c=>[c.name.trim(),Object.fromEntries(SORD.map(st=>[st,FRGV[st+'|'+frK(c)]||'']))])),vk:window.kpVk?kpVk.snap():null}:null;resetForm();if(KG){kpGia.again(code,{bom:INV_FULL&&R('i_edit')}).then(a=>{if(a==='more'){fCol=KG.colors.map(n=>({orig:null,name:n}));colorList();fSz=KG.sizes.map(n=>({orig:null,name:n}));sizeChips();kpGia.fill(KG);if(KG.vk)kpVk.fill(KG.vk);for(const c of fCol)for(const st of SORD){const v=KG.rc[c.name]?.[st];if(v)FRGV[st+'|'+frK(c)]=v}try{fRateGiat()}catch{}fDirty=false;setTimeout(()=>{try{$('#fcode').focus()}catch{}},60)}else{$('#q').value='';navRet();try{renderKho()}catch{}if(a==='bom')setTimeout(()=>{try{bomEdit(code)}catch{}},350)}})}else{$('#q').value=code;navRet();try{renderKho()}catch{}}"],
    ["if(isNew&&INV_FULL&&R('i_edit'))setTimeout(()=>{try{bomEdit(code)}catch{}},350);", "if(isNew&&!KG&&INV_FULL&&R('i_edit'))setTimeout(()=>{try{bomEdit(code)}catch{}},350);"],
  ],
  // CR-008 B, D: giá tự điền theo khách và tệp khách (local/giaban.mjs), dòng nguồn giá dưới ô giá, giá buôn trên mã hàng, quyền đổi giá chi nhánh b_price
  gia_ban: [
    ["const defUnit=(type,code,partner,color,size)=>{const p=P[code];if(!p)return 0;", "const defUnit=(type,code,partner,color,size)=>{const p=P[code];if(!p)return 0;if(type==='out'&&window.kpGia){const g=kpGia.unit({code,partner,color,size,br:''});if(g!=null)return g}"],
    ["function bsDefPrice(code){const p=P[code];if(!p)return 0;", "function bsDefPrice(code){const p=P[code];if(!p)return 0;if(BS.type==='out'&&window.kpGia){const g=kpGia.unit({code,partner:BS.partner||'',br:BS.br||''});if(g!=null)return g}"],
    ["<label>Thành tiền<input inputmode=\"numeric\" data-i=\"${i}\" data-f=\"line\" value=\"${((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>", "<label>Thành tiền<input inputmode=\"numeric\" data-i=\"${i}\" data-f=\"line\" value=\"${((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>${window.kpGia?kpGia.hint({type:C.type,code:r.code,partner:C.partner||'',color:r.color,size:r.size,br:'',unit:r.unit,at:'i:'+i}):''}"],
    ["value=\"${vn(bsPrice(c))}\"></div>`:''}", "value=\"${vn(bsPrice(c))}\"></div>${window.kpGia?kpGia.hint({type:BS.type,code:c,partner:BS.partner||'',br:BS.br||'',unit:bsPrice(c),at:'b:'+c}):''}`:''}"],
    ["<label class=\"f\" for=\"fprice\">Giá bán (đ)</label><input id=\"fprice\" class=\"in\" inputmode=\"numeric\" placeholder=\"VD: 180000\"></div></div>", "<label class=\"f\" for=\"fprice\">Giá lẻ (đ)</label><input id=\"fprice\" class=\"in\" inputmode=\"numeric\" placeholder=\"VD: 180000\"></div>\n  <div style=\"flex:1;min-width:150px\"><label class=\"f\" for=\"fpricew\">Giá buôn (đ)</label><input id=\"fpricew\" class=\"in\" inputmode=\"numeric\" placeholder=\"Trống: dùng giá lẻ\"></div></div>"],
    ["$('#fprice').value=p.price||'';", "$('#fprice').value=p.price||'';if($('#fpricew'))$('#fpricew').value=p.priceW||'';"],
    ["price:num($('#fprice').value),", "price:num($('#fprice').value),priceW:num($('#fpricew')?.value||''),"],
    ["await db.doc('products/'+code).set({...data,stock:st,createdAt:Date.now(),by:me||''});", "await db.doc('products/'+code).set({...data,stock:st,createdAt:Date.now(),by:me||'',priceAt:Date.now(),...(data.priceW?{priceWAt:Date.now()}:{})});"],
    ["['p_edit','Sửa mã'],", "['p_edit','Sửa mã'],['b_price','Đổi giá bán ở chi nhánh'],"],
    ["if(rec.rights.s_pick===undefined)r.s_pick=!!rec.rights.s_out;", "if(rec.rights.s_pick===undefined)r.s_pick=!!rec.rights.s_out;if(rec.rights.b_price===undefined)r.b_price=!!rec.rights.s_out;"],
  ],
  // CR-007: tổng thực tế một mã (local/kamy-tong.js, luật ở tong.mjs): thẻ mã, chi tiết mã có thêm Đã cắt chưa giao, Chờ cắt,
  // chi nhánh, đang chuyển; ô Gõ mã hàng khu sản xuất có dòng gọn. Chỉ đổi phần hiển thị.
  tong_thuc_te: [
    ["function mpLine(code){", "function mpLine(code){if(window.kpTong)return kpTong.line(code);"],
    ["function mpTable(code){", "function mpTable(code){if(window.kpTong)return kpTong.table(code);"],
    ["<div class=\"sb\">${esc(p.name||'')} · ${esc((p.colors||[]).join(', '))}</div></div><span class=\"btn s\" style=\"display:inline-flex;align-items:center\">+ Chọn</span>", "<div class=\"sb\">${esc(p.name||'')} · ${esc((p.colors||[]).join(', '))}</div>${mpLine(p.code)}</div><span class=\"btn s\" style=\"display:inline-flex;align-items:center\">+ Chọn</span>"],
  ],
  // CR-020: công đoạn riêng của từng mã (local/kamy-congdoan.js, luật ở congdoan.mjs): mDstOf lọc theo mã trên phiếu, nút
  // "+ Công đoạn đã ẩn", lưu phiếu xong thêm công đoạn vừa dùng, hàng ô công đoạn ở khung giá gia công. Đặt sau gia_ban.
  cong_doan: [
    ["const mDstOf=st=>{", "const mDstOf=st=>window.kpCd?kpCd.dst(st,mDstOf0(st)):mDstOf0(st),mDstOf0=st=>{"],
    ["<button class=\"btn g s\" data-munew=\"${st}\">+ Thêm ${STN[st]}</button></div>`).join('')}`}}", "<button class=\"btn g s\" data-munew=\"${st}\">+ Thêm ${STN[st]}</button></div>`).join('')}${window.kpCd?kpCd.more(t):''}`}}"],
    ["renderMLines();toast('Đã thêm mã '+c)}", "renderMLines();if(window.kpCd)kpCd.codes();toast('Đã thêm mã '+c)}"],
    ["MH=mHoldOf(MP);if(d.op==='in')mRateRemember(d);", "MH=mHoldOf(MP);if(d.op==='in')mRateRemember(d);if(window.kpCd)kpCd.used(d);"],
    ["FR0=JSON.stringify(fRateRead())}", "FR0=JSON.stringify(fRateRead());if(window.kpCd)kpCd.form(code)}"],
    ["priceW:num($('#fpricew')?.value||''),", "priceW:num($('#fpricew')?.value||''),...(window.kpCd?kpCd.val():{}),"],
  ],
  // CR-026: nút "+ Tạo mã vải" ở màn Vải mở đúng form Nhập vải, số cây và số mét để trống được (local/kamy-taoma.js). Hàng mua thì app lưu như cũ.
  tao_ma_vai: [
    ["function fabForm(id,EX){if(!R('i_edit'))return noPerm();", "function fabForm(id,EX,NEW){NEW=NEW&&!!window.kpMv;if(!R('i_edit'))return noPerm();"],
    [":'Nhập vải · tạo mã vải'}</h2>", ":NEW?'Tạo mã vải':'Nhập vải · tạo mã vải'}</h2>${NEW?kpMv.head():''}"],
    [" <div class=\"fbsec\">Nhà cung cấp, thanh toán</div>", " ${NEW?kpMv.pick():''}<div class=\"fbsec\">Nhà cung cấp${NEW?'':', thanh toán'}</div>"],
    ["${EX?'Lưu thay đổi':'Lưu nhập vải'}</button>", "${EX?'Lưu thay đổi':NEW?'Tạo mã vải':'Lưu nhập vải'}</button>"],
    ["const owe=()=>{const sid=$('#fbsup').value,T_=calc().tot;", "const owe=()=>{if(NEW)kpMv.upd(calc().Q);const sid=$('#fbsup').value,T_=calc().tot;"],
    ["if(!('fbok' in d))return;", "if(!('fbok' in d))return;if(NEW&&await kpMv.vai({F,calc,rlQ,b,up:async f=>assets?assets.upload(await shrink(f)):null,werr:writeErr,go:c=>{try{renderInv()}catch{}fabView(c)}})!=='mua')return;"],
    ["flex:none\">+ Nhập vải</button>':''}</div>", "flex:none\">+ Nhập vải</button>':''}</div>${ed&&window.kpMv?'<button class=\"btn g s\" data-kpfbm style=\"width:100%;margin:0 0 8px\">+ Tạo mã vải</button>':''}"],
    ["if('fbnew' in d)return fabForm(null);", "if('fbnew' in d)return fabForm(null);if('kpfbm' in d)return fabForm(null,null,1);"],
  ],
  // CR-030: ô tồn đầu kỳ ở form tạo NVL, thêm xưởng đi qua /api/openstock; vải đầu kỳ giữ độ dài từng cây (rl).
  ton_khi_tao: [
    ["rl=Array.from({length:n},(_,j)=>j<n-1?each:Math.round((+c.m-each*(n-1))*1000)/1000)", "rl=Array.isArray(c.rl)&&c.rl.length===n?c.rl.map(Number):Array.from({length:n},(_,j)=>j<n-1?each:Math.round((+c.m-each*(n-1))*1000)/1000)"],
    ["Số lượng tồn hiện có (theo đơn vị mua, không tính là khoản mua)", "Tồn đầu kỳ (theo đơn vị mua; không ghi nợ, không tính là khoản mua)"],
    ["*per*1e6)/1e6:0;await db.doc('mats/'+code).set({...doc,stock:st0,at:Date.now(),by:me||''});MATS[code]={...doc,stock:st0,id:code}}", "*per*1e6)/1e6:0;if(st0>0&&window.kpMv){if(!await kpMv.nvl(code,doc,st0)){b.disabled=false;return}}else{await db.doc('mats/'+code).set({...doc,stock:st0,at:Date.now(),by:me||''});MATS[code]={...doc,stock:st0,id:code}}}"],
    ["`<div class=\"hint\">Đang cầm ${mSum(MH[id])} cái.</div>`:''}", "`<div class=\"hint\">Đang cầm ${mSum(MH[id])} cái.</div>`:window.kpMv?kpMv.box(st):''}"],
    ["note:$('#mu-o').value.trim()};try{", "note:$('#mu-o').value.trim()};if(!id&&window.kpMv&&kpMv.unitN()){const r=await kpMv.unit(data,e.target.closest('[data-y]'));if(r)done(r);return}try{"],
  ],
  // CR-040: tồn đầu kỳ có ô tìm mã vải, NVL; vải nhập từng cây theo yard (local/kamy-dauky.js). Dòng có yk đọc như phiếu nhập theo yard.
  dau_ky_yard: [
    ["return `<div class=\"hint\" style=\"margin:0 0 8px\">Điền số lượng đang có sẵn theo <b>đơn vị dùng</b>", "return kpOt.find(L,'NVL')+`<div class=\"hint\" style=\"margin:0 0 8px\">Điền số lượng đang có sẵn theo <b>đơn vị dùng</b>"],
    ["${L.map(m=>`<div class=\"card otm\"", "${kpOt.hit(L).map(m=>`<div class=\"card otm\""],
    ["return `<div class=\"hint\" style=\"margin:0 0 8px\">Điền số <b>mét</b> vải đang có sẵn theo từng màu, và số cây (không điền thì tính 1 cây).", "return kpOt.find(L,'vải')+`<div class=\"hint\" style=\"margin:0 0 8px\">Điền <b>số yard từng cây</b> để kho theo dõi theo cây, cả yard và mét. Muốn nhanh thì chỉ điền tổng số <b>mét</b> và số cây (không điền thì tính 1 cây), khi đó kho chỉ theo dõi theo mét."],
    ["${L.map(m=>{const id=m.id||m.code;const cs=(m.colors&&m.colors.length?m.colors:['']);", "${kpOt.hit(L).map(m=>{const id=m.id||m.code;const cs=(m.colors&&m.colors.length?m.colors:['']);"],
    ["${cs.map(c=>`<div class=\"otfr\"><span class=\"otfc\">${esc(c||'Chưa rõ màu')}</span>", "${cs.map(c=>`${kpOt.yBox(id,c,o[c])}<div class=\"otfr\"><span class=\"otfc\">Tổng số mét, số cây</span>"],
    ["placeholder=\"Số mét\"><button type=\"button\" class=\"btn g s\" data-otneg data-nopin style=\"min-width:0;padding:0\">", "placeholder=\"Số mét\"${kpOt.yOff(o[c])}><button type=\"button\" class=\"btn g s\" data-otneg data-nopin${kpOt.yOff(o[c])} style=\"min-width:0;padding:0\">"],
    ["placeholder=\"Số cây\">", "placeholder=\"Số cây\"${kpOt.yOff(o[c])}>"],
    ["(r.cols||[]).reduce((a,c)=>a+(+c.m||0),0)*100)/100)} m`;const lab2=", "(r.cols||[]).reduce((a,c)=>a+(+c.m||0),0)*100)/100)} m${kpOt.labY(r)}`;const lab2="],
    ["rl=Array.isArray(c.rl)&&c.rl.length===n?", "rl=r.yk>0&&Array.isArray(c.yd)&&c.yd.length===n?c.yd.map(Number):Array.isArray(c.rl)&&c.rl.length===n?"],
    ["fab:{cols,unit:'m',factor:1}", "fab:{cols,unit:r.yk>0?'y':'m',factor:+r.yk||1}"],
  ],
  // CR-039 mục 4: tồn vải hiện cả yard và mét (local/kamy-yard.js). Chỉ hiển thị.
  hien_yard: [
    ["· còn ${fq(Math.round(o.left*100)/100)} m${o.scrap?' · vụn':''}`;", "· còn ${kpYd.roll(o)}${o.scrap?' · vụn':''}`;"],
    ["<b class=\"${o.left<0?'neg':''}\">${m2(o.left)} m</b></span></div>", "<b class=\"${o.left<0?'neg':''}\">${kpYd.col(o)}</b></span></div>"],
    ["<b>còn ${m2(r.left)} m</b>${r.scrap", "<b>còn ${kpYd.roll(r)}</b>${r.scrap"],
    ["['Còn <b>'+m2(r.left)+' m</b>'+(r.scrap", "['Còn <b>'+kpYd.roll(r)+'</b>'+(r.scrap"],
    ["<b>${esc(m.code)} ${esc(m.name||'')}</b><span class=\"hint\" style=\"margin:0\">${+m.scrapM>0?", "<div><b>${esc(m.code)} ${esc(m.name||'')}</b><div>Tổng còn <b>${kpYd.mat(m.id,m.stock)}</b></div></div><span class=\"hint\" style=\"margin:0\">${+m.scrapM>0?"],
    ["<th>Mã vải</th><th>Màu</th><th class=\"r\">Cây nhập</th><th class=\"r\">Mét nhập</th><th class=\"r\">Đã dùng</th><th class=\"r\">Mét còn</th>", "<th>Mã vải</th><th>Màu</th><th class=\"r\">Cây nhập</th><th class=\"r\">Mét nhập</th><th class=\"r\">Đã dùng</th><th class=\"r\">Mét còn</th><th class=\"r\">Yard còn</th>"],
    ["<td class=\"r n ${fbCls(r.left)}\">${fq(Math.round(r.left*100)/100)}</td>", "<td class=\"r n ${fbCls(r.left)}\">${fq(Math.round(r.left*100)/100)}</td><td class=\"r\">${kpYd.colV(r)}</td>"],
    ["<th>Tên</th><th>Màu</th><th class=\"r\">Cây nhập</th><th class=\"r\">Mét nhập</th><th class=\"r\">Đã dùng</th><th class=\"r\">Mét còn</th>", "<th>Tên</th><th>Màu</th><th class=\"r\">Cây nhập</th><th class=\"r\">Mét nhập</th><th class=\"r\">Đã dùng</th><th class=\"r\">Mét còn</th><th class=\"r\">Yard còn</th>"],
    ["<td class=\"r\"><b>${fq(Math.round(r.left*100)/100)}</b></td><td class=\"r\">${fq(r.rl)}</td>", "<td class=\"r\"><b>${fq(Math.round(r.left*100)/100)}</b></td><td class=\"r\">${kpYd.colV(r)}</td><td class=\"r\">${fq(r.rl)}</td>"],
    ["<tr><td colspan=\"11\">Không có dòng nào.</td></tr>'}</tbody><tfoot><tr><td colspan=\"7\">Tổng ${a.length} dòng</td><td class=\"r\">${fq(Math.round(a.reduce((s,r)=>s+r.left,0)*100)/100)}</td>", "<tr><td colspan=\"12\">Không có dòng nào.</td></tr>'}</tbody><tfoot><tr><td colspan=\"7\">Tổng ${a.length} dòng</td><td class=\"r\">${fq(Math.round(a.reduce((s,r)=>s+r.left,0)*100)/100)}</td><td class=\"r\">${kpYd.sumV(a)}</td>"],
    ["· còn <b>${fq(Math.round(tl*10)/10)} m</b> ·", "· còn <b>${kpYd.sum(a,tl)}</b> ·"],
    ["<b>${fq(Math.round(left*10)/10)}</b><span>mét còn</span>", "<b>${fq(Math.round(left*10)/10)}</b><span>mét còn${kpYd.kho(L)}</span>"],
    ["· còn <b class=\"${(+m.stock||0)<0?'pos':''}\">${fq(Math.round((+m.stock||0)*100)/100)} m</b></div><div class=\"hint\" style=\"margin:2px 0 0\">${cs.map(o=>`${esc(fabColLab(o.color))}: ${fq(o.rl)} cây · ${fq(Math.round(o.left*10)/10)} m`)", "· còn <b class=\"${(+m.stock||0)<0?'pos':''}\">${kpYd.sum(cs,m.stock)}</b></div><div class=\"hint\" style=\"margin:2px 0 0\">${cs.map(o=>`${esc(fabColLab(o.color))}: ${fq(o.rl)} cây · ${kpYd.col(o)}`)"],
    ["<span>Còn</span><b>${fq(Math.round((+m.stock||0)*100)/100)} m</b><span>Giá trị tồn</span>", "<span>Còn</span><b>${kpYd.sum(cs,m.stock)}</b><span>Giá trị tồn</span>"],
    ["· còn <b>${fq(Math.round((+m.stock||0)*100)/100)} m</b></div></div><button class=\"btn g s\" data-fabrm=", "· còn <b>${kpYd.sum(cs,m.stock)}</b></div></div><button class=\"btn g s\" data-fabrm="],
    ["style=\"color:inherit\">${fq(Math.round(o.left*100)/100)} m</b></span></b></div>", "style=\"color:inherit\">${kpYd.col(o)}</b></span></b></div>"],
    ["font-size:13px;white-space:nowrap\">· ${fq(o.rl)} cây${o.le?", "font-size:13px\">· ${fq(o.rl)} cây${o.le?"],
    ["<div style=\"font-size:11px;color:#64748b\">còn ${fq(Math.round(r.left*10)/10)} m</div>", "<div style=\"font-size:11px;color:#64748b\">còn ${kpYd.roll(r)}</div>"],
    ["sổ còn ${fq(Math.round(r.left*100)/100)} m${r.tmp?", "sổ còn ${kpYd.roll(r)}${r.tmp?"],
    ["yard:r.ma!=null?r.ma:r.q,unit:r.unit,", "yard:r.ma!=null?r.ma:r.q,unit:r.unit,k:r.k,"],
    ["<td class=\"r\">${fq(r.start)}</td><td class=\"r\"><b>${fq(r.used)}</b></td><td class=\"r\"${rem>0.05?' style=\"color:#c2410c;font-weight:700\"':''}>${fq(rem)}</td>", "<td class=\"r\">${fq(r.start)}${kpYd.part(r,r.start)}</td><td class=\"r\"><b>${fq(r.used)}</b>${kpYd.part(r,r.used)}</td><td class=\"r\"${rem>0.05?' style=\"color:#c2410c;font-weight:700\"':''}>${fq(rem)}${kpYd.part(r,rem)}</td>"],
    ["'Số cây còn','m đã nhập','m đã dùng','m còn','Giá / m','Giá trị tồn']", "'Số cây còn','m đã nhập','m đã dùng','m còn','yard còn','Giá / m','Giá trị tồn']"],
    ["o.rl||0,EXN(o.inM),EXN(o.used),EXN(o.left),+m.price||0,", "o.rl||0,EXN(o.inM),EXN(o.used),EXN(o.left),kpYd.colN(o),+m.price||0,"],
    ["'Ngày nhập','m ban đầu','m đã dùng','m còn','Ghi chú']", "'Ngày nhập','m ban đầu','m đã dùng','m còn','yard còn','Ghi chú']"],
    ["EXD(o.at),EXN(o.m0),EXN(o.used),EXN(o.left),o.scrap?", "EXD(o.at),EXN(o.m0),EXN(o.used),EXN(o.left),o.unit==='y'&&o.k>0?EXN(o.left/o.k):'',o.scrap?"],
  ],
  // CR-032: NVL hay dùng lên đầu, khối Đã chọn, nhóm phụ kiện ở bảng tiêu hao NVL (local/kamy-nhomnvl.js); sao lưu bấm tay có thêm nhóm và giá riêng chi nhánh.
  nhom_nvl: [
    [" $('#sh').oninput=e=>{sheetDirty=true;const q=e.target.dataset?.mq;", " if(window.kpNn)kpNn.open();$('#sh').oninput=e=>{sheetDirty=true;const q=e.target.dataset?.mq;"],
    ["'branches','bmoves','bpays'],BK_KIND", "'branches','bmoves','bpays','bprice','matgroups'],BK_KIND"],
  ],
  // CR-065: phiếu chờ cắt mở ra có sẵn mã, màu, size, vải (local/kamy-phieucat.js); bản nháp giữ số theo size và phiếu đang cắt
  phieu_cho_cat: [
    ["{const _rp=renderProd;renderProd=function(){coAutoLink();const r=_rp.apply(this,arguments);", "window.KPPC={coEdit:(k,c)=>coEdit(k,c),coList:()=>coList()};\n{const _rp=renderProd;renderProd=function(){coAutoLink();const r=_rp.apply(this,arguments);window.kpPc&&kpPc.list();"],
    ["PRD.cdone=C[0].id;PRD.cauto=true}catch{}}", "PRD.cdone=C[0].id;PRD.cauto=true;window.kpPc&&kpPc.auto(C[0])}catch{}}"],
    ["if(b.dataset.colink){e.stopPropagation();e.preventDefault();", "if(b.dataset.colink){e.stopPropagation();e.preventDefault();if(window.kpPc&&kpPc.link(b.dataset.colink))return;"],
    ["(PRD.coskip=PRD.coskip||[]).push(PRD.cdone);PRD.cauto=false;", "window.kpPc&&kpPc.skip();(PRD.coskip=PRD.coskip||[]).push(PRD.cdone);PRD.cauto=false;"],
    ["froll:JSON.parse(JSON.stringify(PRD.froll||{}))}}catch{}\n if(fDirty", "froll:JSON.parse(JSON.stringify(PRD.froll||{})),...(window.kpPc?kpPc.keep():{})}}catch{}\n if(fDirty"],
    ["froll:d.prod.froll||{}});renderProd()}", "froll:d.prod.froll||{}});window.kpPc&&kpPc.back(d.prod);renderProd()}"],
    ["<td>${esc(x.co)}</td><td class=\"r\"><b>${x.p||'—'}</b></td>", "<td>${esc(x.co)}${window.kpPc?kpPc.sz(k,x.c,x.co):''}</td><td class=\"r\"><b>${x.p||'—'}</b></td>"],
    ["<td>${esc(l.color)}</td><td class=\"r\"><b>${l.qty||'—'}</b></td></tr>`).join('')}</tbody></table>\n <div class=\"note\" style=\"margin-top:8px\">${tq?", "<td>${esc(l.color)}${window.kpPc?kpPc.sz(PRD,l.code,l.color):''}</td><td class=\"r\"><b>${l.qty||'—'}</b></td></tr>`).join('')}</tbody></table>\n <div class=\"note\" style=\"margin-top:8px\">${tq?"],
  ],
  // CR-064: phiếu phải có giá mới xác nhận được. Giao xưởng, xưởng trả hàng: thiếu giá thì chặn, muốn 0 đồng phải tích "Không tính công" (nw:1);
  // người không có quyền m_pay vẫn lưu được, phiếu nằm ở "Phiếu còn thiếu thông tin". Mua NVL, vải, trả NCC, bán lại: bỏ hộp "Vẫn lưu". Màn hình ở local/kamy-cong.js.
  bat_buoc_gia: [
    ["if(type==='buy'&&ls.some(l=>!(l.price>0))&&!await ask('Có dòng chưa nhập đơn giá (tính 0 đ). Vẫn lưu?','Vẫn lưu','Thiếu đơn giá'))return;", "if(type==='buy'&&ls.some(l=>!(l.price>0)))return ivT('Chưa nhập đơn giá: '+ls.filter(l=>!(l.price>0)).map(l=>MATS[l.mat]?.code||l.mat).join(', '),6000);"],
    ["if(!(c.tot>0)&&!await ask('Chưa có giá (tính 0 đ). Vẫn lưu?','Vẫn lưu','Thiếu giá'))return;", "if(!(c.tot>0))return ivT('Nhập giá vải rồi mới lưu được',6000);"],
    ["if(!(a>0)&&!await ask('Số tiền đang là 0 đ. Vẫn lưu?','Vẫn lưu','Chưa có số tiền'))return;", "if(!(a>0))return ivT('Nhập số tiền rồi mới lưu được',6000);"],
    ["if(K==='sell'&&!to)return toast('Nhập tên người mua');", "if(K==='sell'&&!to)return toast('Nhập tên người mua');if(!(a>0))return toast('Nhập số tiền rồi mới lưu được',6000);"],
    ["(để trống được, khi trả hàng nhập sau).</div>`:''}`}", ". Bấm Quay lại bổ sung để điền.</div>`:''}`}"],
    ["chưa có nữa thì nhập tay. Để trống nếu chưa tính công, sửa lại sau được.</div>", "chưa có nữa thì nhập tay. Phải có giá mới xác nhận được.</div>"],
    ["<label class=\"f\" for=\"mn\">Ghi chú</label><input id=\"mn\" class=\"in\" placeholder=\"VD: hẹn trả thứ Bảy\">", "${window.kpCong?kpCong.box({op:op==='in'||CX?'in':t==='ht'?'done':'move',stage:CX?'may':t,from:op==='in'?'':PRD.src,lines:L}):''}<label class=\"f\" for=\"mn\">Ghi chú</label><input id=\"mn\" class=\"in\" placeholder=\"VD: hẹn trả thứ Bảy\">"],
    ["if('mok' in b.dataset){const W=WG?wages():{},T=wtot();", "if('mok' in b.dataset){const W=WG?wages():{},T=wtot();if(window.kpCong&&kpCong.stop({op:op==='in'||CX?'in':t==='ht'?'done':'move',stage:CX?'may':t,from:op==='in'?'':PRD.src,lines:L.map(l=>WG&&l.to!=='LOSS'&&W[wk(l)]?{...l,wage:W[wk(l)]}:l)}))return;"],
    ["...(RTT?{rateT:RTT}:{}),...(EXA.length", "...(RTT?{rateT:RTT}:{}),...(NWK?{nw:1}:{}),...(EXA.length"],
    ["b.disabled=true;b.textContent='Đang lưu…';\n   const lines=L.map(l=>WG&&", "const NWK=!!$('#mnw')?.checked;b.disabled=true;b.textContent='Đang lưu…';\n   const lines=L.map(l=>WG&&"],
    ["${d.note?' Ghi chú: '+esc(d.note):''}</div><div class=\"inv-sig pdfonly\"><div>Người giao<br>", "${window.kpCong?kpCong.note(d):''}${d.note?' Ghi chú: '+esc(d.note):''}</div><div class=\"inv-sig pdfonly\"><div>Người giao<br>"],
    ["${cw?'<button class=\"btn\" data-mwed>Sửa tiền công</button>':''}", "${cw?'<button class=\"btn\" data-mwed>Sửa tiền công</button>':''}${window.kpCong?kpCong.btn(d):''}"],
    ["if('mwed' in b.dataset)return mWageEdit(d);", "if('mwed' in b.dataset)return mWageEdit(d);if('mred' in b.dataset)return kpCong.rate(d);"],
    ["<b class=\"money\" id=\"mwt\"></b></div>\n <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-mwok>", "<b class=\"money\" id=\"mwt\"></b></div>${window.kpCong?kpCong.tick(d.nw):''}\n <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-mwok>"],
    ["if('mwok' in b.dataset){const o=W(),T=tot(),old=+d.wage||0;if(T===old&&", "if('mwok' in b.dataset){const o=W(),T=tot(),old=+d.wage||0,nw=$('#mnw')?.checked?1:0;if(window.kpCong&&kpCong.stop({...d,nw,lines:(d.lines||[]).map(l=>l.to==='LOSS'?l:{...l,wage:o[wk(l)]})}))return;if(nw===(+d.nw||0)&&T===old&&"],
    ["await db.doc('mprod/'+d.id).update({lines,wage:T,wlog});const nd={...d,lines,wage:T,wlog};", "const nwu=nw===(+d.nw||0)?{}:{nw};await db.doc('mprod/'+d.id).update({lines,wage:T,wlog,...nwu});const nd={...d,lines,wage:T,wlog,...nwu};"],
  ],
  // CR-063: sửa, hủy, khôi phục phiếu nhập sau khi đã bán: giá vốn mã chạy lại theo thứ tự phiếu (giasua.mjs qua kpOt.fix), không cộng trừ thẳng.
  gia_von_sua_phieu: [
    ["const ca=p.costLock?null:CA[code];if(ca&&(ca.dq||ca.damt)){", "const ca=p.costLock?null:CA[code];if(ca&&(ca.dq||ca.damt||ca.set>=0)){"],
    ["let nc=c0;\n   if(S+ca.dq>0){", "let nc=ca.set>=0?ca.set:c0;\n   if(!(ca.set>=0)&&S+ca.dq>0){"],
    ["addDL(D,l,k*(+l.qty||0));addCA(CA,m.type,l,1)}\n", "addDL(D,l,k*(+l.qty||0));addCA(CA,m.type,l,1)}window.kpOt&&kpOt.fix(CA,{...m,lines:[]},m.lines||[]);\n"],
  ],
  // Chủ dự án chốt 26/12/2026 (CR-063): trả hàng, vải, NVL cho nhà cung cấp giá khác giá vốn thì phần chênh vào lãi, lỗ (rsDiff), hiện thành dòng riêng; trước đây kho giảm theo giá vốn, nợ giảm theo giá trả, phần chênh không vào đâu.
  tra_ncc_vao_lai: [
    ["// lãi chi nhánh, hao hụt sản xuất\n", "// lãi chi nhánh, hao hụt sản xuất\nfunction rsDiff(f,t){let v=0;const inR=x=>(x.at||0)>=f&&(x.at||0)<=t&&x.status!=='deleted';try{for(const m of MV)if(m.type==='rets'&&inR(m))for(const l of m.lines||[])v+=(+l.qty||0)*((+l.unit||0)-lcost(l,m));for(const x of MMV)if(x.xr&&x.xr.kind==='ret'&&inR(x))v+=(+x.xr.amount||0)-xrCost(x)}catch{}return Math.round(v)}\n"],
    ["const b=f14Br(f,t),pl=f14ProdLoss(f,t);return{...r,rev:", "const b=f14Br(f,t),pl=f14ProdLoss(f,t),rs=rsDiff(f,t);return{...r,rs,rev:"],
    ["loss:r.loss+b.loss+pl.all,brRev", "loss:r.loss+b.loss+pl.all-rs,brRev"],
    ["loss=0,ch={store:0,online:0};\n", "loss=0,ch={store:0,online:0};const RS=rsDiff(from,to);\n"],
    ["<div><b class=\"money ${rev-cogs-loss>=0?'neg':'pos'}\">${money(rev-cogs-loss)}</b><span>lợi nhuận sau hao hụt</span></div>${R('i_view')?invRepTiles(from,to,rev-cogs-loss):''}", "${RS?`<div><b class=\"money ${RS>=0?'neg':'pos'}\">${money(RS)}</b><span>chênh lệch trả hàng NCC</span></div>`:''}<div><b class=\"money ${rev-cogs-loss+RS>=0?'neg':'pos'}\">${money(rev-cogs-loss+RS)}</b><span>lợi nhuận sau hao hụt</span></div>${R('i_view')?invRepTiles(from,to,rev-cogs-loss+RS):''}"],
    ["'tiền bán trừ tiền vốn hàng đã bán',0,1],\n", "'tiền bán trừ tiền vốn hàng đã bán',0,1],\n [/^chênh lệch trả hàng NCC/,'lai','Chênh lệch trả hàng NCC','giá trả trừ giá vốn',0,1.5],\n"],
    ["o.outs.sort((a,b)=>(a.at||0)-(b.at||0));return o}", "o.outs.sort((a,b)=>(a.at||0)-(b.at||0));o.rs=rsDiff(f,t);return o}"],
    ["net=gp-x.loss-x.exp;", "net=gp-x.loss-x.exp+x.rs;"],
    ["'hao hụt (hàng hỏng, tặng, kiểm kho)'):''}", "'hao hụt (hàng hỏng, tặng, kiểm kho)'):''}${x.rs?tile(money(x.rs),'chênh lệch trả hàng NCC',x.rs>=0?'neg':'pos'):''}"],
    ["const {rev,cogs,loss}=invProfit(f,t);\n const exp=capSum(L,'exp')", "const {rev,cogs,loss,rs=0}=invProfit(f,t);\n const exp=capSum(L,'exp')"],
    ["<div><b class=\"money\">${money(loss)}</b><span>hao hụt (hỏng, tặng, kiểm kho, vải thừa, hàng lỗi sản xuất)</span></div>", "<div><b class=\"money\">${money(loss+rs)}</b><span>hao hụt (hỏng, tặng, kiểm kho, vải thừa, hàng lỗi sản xuất)</span></div>${rs?`<div><b class=\"money ${rs>=0?'neg':'pos'}\">${money(rs)}</b><span>chênh lệch trả hàng NCC (giá trả trừ giá vốn)</span></div>`:''}"],
    ["− hao hụt − chi phí hoạt động.${INV_FULL?", "− hao hụt − chi phí hoạt động${rs?', cộng chênh lệch trả hàng NCC':''}.${INV_FULL?"],
    ["Tồn kho giảm, nợ NCC giảm.'", "Tồn kho giảm, nợ NCC giảm. Giá trả khác giá vốn thì phần chênh tính vào lãi, lỗ.'"],
  ],
  // CR-022: phiếu nhập bằng tệ, trả nhà cung cấp bằng tệ (local/kamy-tygia.js); giá thực tế của lô do server tính lại (tygialo.mjs).
  ty_gia: [
    ["coView:i=>coView(i),get PRD()", "coView:i=>coView(i),get MSPAY(){return MSPAY},rcBuild:()=>rcBuild(),get PRD()"],
    ["b+=y.dir==='in'?-(+y.amount||0):(+y.amount||0);return b}", "b+=y.dir==='in'?-(+y.amount||0):(+y.amount||0);return Math.abs(b)<.5?0:b}"],
    ["function buyDue(x){if(!x||x.type!=='buy')return 0;", "function buyDue(x){if(!x||x.type!=='buy')return 0;{const z=window.kpTg?kpTg.due(x):null;if(z!=null)return z}"],
    ["function payItem(k,x){if(!R('i_edit'))return noPerm();", "function payItem(k,x){if(!R('i_edit'))return noPerm();if(k==='m'&&x.supId&&window.kpTg&&kpTg.is(x))return supPay(x.supId);"],
    ["C[x.m.id]=Math.round(x.raw-k2)}}\n return C}", "C[x.m.id]=Math.round(x.raw-k2)}}\n try{if(window.kpTg)kpTg.slips(C)}catch{}return C}"],
    ["${p.method==='transfer'?'Chuyển khoản':'Tiền mặt'}${p.note?' · '+esc(p.note):''} · 👤", "${p.method==='transfer'?'Chuyển khoản':'Tiền mặt'}${window.kpTg?kpTg.txt(p):''}${p.note?' · '+esc(p.note):''} · 👤"],
    ["${ndBar('sup',id,'sup')}<h3", "${ndBar('sup',id,'sup')}${window.kpTg?kpTg.oweTxt('sup',id):''}<h3"],
    ["${ndBar('pa',id,'pa')}", "${ndBar('pa',id,'pa')}${window.kpTg&&!cust?kpTg.oweTxt('pa',id):''}"],
    ["<b>${p.method==='transfer'?'Chuyển khoản':'Tiền mặt'}</b></div>${p.note?", "<b>${p.method==='transfer'?'Chuyển khoản':'Tiền mặt'}</b></div>${window.kpTg&&p.cny?`<div class=\"inv-n\">Trả bằng tệ${kpTg.txt(p)}</div>`:''}${p.note?"],
    ["${money(buyDue(x))}</b></div>${(x.pays||[]).length?", "${money(buyDue(x))}</b></div>${window.kpTg?kpTg.note(x):''}${(x.pays||[]).length?"],
    ["f.cny?['Giá vải',fq(f.cny)+' NDT × '+fq(f.rate)]:null", "f.cny&&f.cur!=='vnd'?['Giá vải',fq(f.cny)+' NDT × '+fq(f.rate)]:null,window.kpTg&&kpTg.is(x)?['Gốc, thực tế',kpTg.note(x)]:null"],
    ["${(+l.unit||0).toLocaleString('vi-VN')}</td><td class=\"r\"><b>${(l.qty*(+l.unit||0)).toLocaleString('vi-VN')}</b></td>`:''}</tr>`).join('')}</tbody></table>\n ${mo?`<div class=\"inv-sum\"><span>Tổng số lượng", "${Math.round(+l.unit||0).toLocaleString('vi-VN')}</td><td class=\"r\"><b>${Math.round(l.qty*(+l.unit||0)).toLocaleString('vi-VN')}</b></td>`:''}</tr>`).join('')}</tbody></table>\n ${mo?`<div class=\"inv-sum\"><span>Tổng số lượng"],
    [":`<div class=\"inv-n\">Tổng ${qty} sản phẩm.</div>`}", "+(window.kpTg?kpTg.note(m):''):`<div class=\"inv-n\">Tổng ${qty} sản phẩm.</div>`}"],
    ["<span>Số tiền</span><b class=\"ibig\">${money(y.amount)}</b>${y.note?", "<span>Số tiền</span><b class=\"ibig\">${money(y.amount)}</b>${window.kpTg&&y.cny?`<span>Trả bằng tệ</span><b>${kpTg.txt(y).slice(3)}</b>`:''}${y.note?"],
    ["<br><b class=\"money\">${money(y.amount)}</b>${y.note?' · '+esc(y.note):''}", "<br><b class=\"money\">${money(y.amount)}</b>${window.kpTg?kpTg.txt(y):''}${y.note?' · '+esc(y.note):''}"],
    ["<input id=\"vp-a\" class=\"in\" inputmode=\"numeric\" value=\"${(+y.amount||0).toLocaleString('vi-VN')}\"${can?'':' disabled'}>", "<input id=\"vp-a\" class=\"in\" inputmode=\"numeric\" value=\"${(+y.amount||0).toLocaleString('vi-VN')}\"${can&&!y.cny?'':' disabled'}>${y.cny&&window.kpTg?`<div class=\"hint\">Trả bằng tệ${kpTg.txt(y)}. Cần đổi số tệ hay tỷ giá thì xóa lần trả này rồi ghi lại.</div>`:''}"],
    ["<div class=\"hint\" id=\"ipyo\"></div>\n", "<div class=\"hint\" id=\"ipyo\"></div><div id=\"kptp\"></div>\n"],
    [" const oweT=()=>{sid=$('#ipys').value;const o=supStat(sid).owe;", " const TP=window.kpTg?kpTg.pay('sup',()=>$('#ipys').value,'#ipya'):null;const oweT=()=>{sid=$('#ipys').value;if(TP)TP.upd();const o=supStat(sid).owe;"],
    ["$$('#ipym button').forEach(x=>x.classList.toggle('on',x===b));return}\n", "$$('#ipym button').forEach(x=>x.classList.toggle('on',x===b));return}if(TP&&TP.click(b))return;\n"],
    ["if('pyall' in d){const o=", "if('pyall' in d){if(TP&&TP.all())return;const o="],
    ["if(!sid)return ivT('Chọn nhà cung cấp');if(!(a>0))return ivT('Nhập số tiền trả');const o=supStat(sid).owe;\n   if(a>o&&", "if(!sid)return ivT('Chọn nhà cung cấp');if(TP&&TP.bad())return ivT(TP.bad());if(!(a>0))return ivT('Nhập số tiền trả');const o=supStat(sid).owe,ov=TP?TP.over():null;\n   if((ov!=null?ov:a>o)&&"],
    ["const doc={sup:sid,supName:MSUP[sid].name,amount:a,method:M,", "const doc={sup:sid,supName:MSUP[sid].name,amount:a,...(TP?TP.put():{}),method:M,"],
    [" <label class=\"f\" for=\"pf-a\">Số tiền</label>", " <div id=\"kptp\"></div><label class=\"f\" for=\"pf-a\">Số tiền</label>"],
    ["<button class=\"btn\" data-sv>Xác nhận</button><button class=\"btn g\" data-x>Hủy</button></div>`);\n $('#sh').onclick=async e=>{const t=e.target.closest('button');if(!t)return;\n  if(t.dataset.m){method=", "<button class=\"btn\" data-sv>Xác nhận</button><button class=\"btn g\" data-x>Hủy</button></div>`);const TP=dir==='out'&&p.kind==='supplier'&&window.kpTg?kpTg.pay('pa',()=>id,'#pf-a',pre.amount>0):null;if(TP)TP.upd();\n $('#sh').onclick=async e=>{const t=e.target.closest('button');if(!t)return;if(TP&&TP.click(t))return;\n  if(t.dataset.m){method="],
    ["{const a=num($('#pf-a').value);if(!(a>0))return toast('Nhập số tiền');\n", "{if(TP&&TP.bad())return toast(TP.bad());const a=num($('#pf-a').value);if(!(a>0))return toast('Nhập số tiền');\n"],
    ["add({partner:id,amount:a,method,dir,move:'',", "add({partner:id,amount:a,...(TP?TP.put():{}),method,dir,move:'',"],
    ["price:l.price!=null?l.price:(l.mat&&MATS[l.mat]?bPr(MATS[l.mat]):'')}));\n", "price:l.price!=null?l.price:(l.mat&&MATS[l.mat]?bPr(MATS[l.mat]):'')}));const TG=type==='buy'&&window.kpTg?kpTg.ctl(EX):null;if(TG&&TG.on)L.forEach((l,i)=>{l.cy=TG.unit(i,qtyIn(l.qty))});const tgR=()=>L.filter(l=>l.mat&&qtyIn(l.qty)>0),tgQ=X=>X.map(l=>({q:qtyIn(l.qty),cy:qtyIn(l.cy)})),mmP=l=>{if(!TG||!TG.on)return numIn(l.price);const X=tgR(),i=X.indexOf(l);return i<0?0:TG.calc(tgQ(X)).tot[i]/qtyIn(l.qty)};\n"],
    ["q=qtyIn(l.qty),p=numIn(l.price),st=+m.stock||0;", "q=qtyIn(l.qty),p=mmP(l),st=+m.stock||0;"],
    ["const mmTot=()=>L.reduce((a,l)=>a+qtyIn(l.qty)*numIn(l.price),0);", "const mmTot=()=>L.reduce((a,l)=>a+qtyIn(l.qty)*mmP(l),0);"],
    ["const draw=()=>{const tot=L.reduce((a,l)=>a+qtyIn(l.qty)*numIn(l.price),0);$('#mml')", "const draw=()=>{const tot=mmTot();$('#mml')"],
    ["${type==='buy'?`<input class=\"in\" data-li=\"${i}\" data-f=\"price\" inputmode=\"numeric\"", "${TG&&TG.on?`<input class=\"in\" data-li=\"${i}\" data-f=\"cy\" inputmode=\"decimal\" placeholder=\"Tệ${bU(MATS[l.mat])?'/'+esc(bU(MATS[l.mat])):''}\" value=\"${esc(l.cy||'')}\">`:type==='buy'?`<input class=\"in\" data-li=\"${i}\" data-f=\"price\" inputmode=\"numeric\""],
    [" <div class=\"hint\" style=\"margin:6px 0\">${type==='buy'?'Nguyên vật liệu · số lượng", " ${TG?TG.html():''}<div class=\"hint\" style=\"margin:6px 0\">${type==='buy'?'Nguyên vật liệu · số lượng"],
    ["e=>{const t=e.target;if(t.id==='mmsup'){mmOwe();return}", "e=>{const t=e.target;if(TG&&TG.input(t)){sheetDirty=true;$$('#mml [data-mi]').forEach(x=>{x.innerHTML=mmInfo(L[+x.dataset.mi])});$('#mmt').textContent=money(mmTot());mmOwe();return}if(t.id==='mmsup'){mmOwe();return}"],
    ["if(mi)mi.innerHTML=mmInfo(l);if($('#mmt'))$('#mmt').textContent=money(L.reduce((a,l)=>a+qtyIn(l.qty)*numIn(l.price),0));mmOwe()}};mmOwe();", "if(mi)mi.innerHTML=mmInfo(l);if(TG&&TG.on)$$('#mml [data-mi]').forEach(x=>{x.innerHTML=mmInfo(L[+x.dataset.mi])});if($('#mmt'))$('#mmt').textContent=money(mmTot());mmOwe()}};mmOwe();"],
    ["  if('ladd' in d){L.push({mat:'',qty:'',price:''});", "  if(TG&&TG.click(b)){draw();mmOwe();return}if('ladd' in d){L.push({mat:'',qty:'',price:''});"],
    ["price:+MATS[l.mat]?.price||0};const p=numIn(l.price);\n", "price:+MATS[l.mat]?.price||0};const p=mmP(l);\n"],
    ["if(!ls.length)return ivT('Chưa có dòng nào đủ NVL và số lượng');\n", "if(!ls.length)return ivT('Chưa có dòng nào đủ NVL và số lượng');if(TG&&TG.bad())return ivT(TG.bad());const FXD=TG?TG.put(tgQ(tgR())):{};\n"],
    ["dateAt($('#mmd').value),...(type==='buy'?{supplier:SID?MSUP[SID].name:$('#mms').value.trim(),method:M,paid:PD,...(SID?{supId:SID}:{})}:{})},b);", "dateAt($('#mmd').value),...FXD,...(type==='buy'?{supplier:SID?MSUP[SID].name:$('#mms').value.trim(),method:M,paid:PD,...(SID?{supId:SID}:{})}:{})},b);"],
    ["mxrGet==='function'?mxrGet():{}),...(type==='buy'", "mxrGet==='function'?mxrGet():{}),...FXD,...(type==='buy'"],
    ["<label class=\"f\" for=\"fby\">Giá 1 <span class=\"fbul\">${F.unit}</span> (tệ)</label>", "<label class=\"f\" for=\"fby\">Giá 1 <span class=\"fbul\">${F.unit}</span> (<span id=\"kptgy\">tệ</span>)</label>"],
    [" <div class=\"fbsec\">Giá và cước</div>\n", " <div class=\"fbsec\">Giá và cước</div><div class=\"row\" id=\"kptgf\" style=\"gap:8px;align-items:center\"></div>\n"],
    ["placeholder=\"Cước đ\" style=\"flex:1.2;min-width:0\"></div>\n", "placeholder=\"Cước đ\" style=\"flex:1.2;min-width:0\"></div><div class=\"row\" id=\"kptgk\" style=\"gap:8px;align-items:center;margin-top:6px\"></div>\n"],
    [" const rlQ=r=>r.rl.map(qtyIn).filter(x=>x>0);\n", " const rlQ=r=>r.rl.map(qtyIn).filter(x=>x>0);const TF=window.kpTg?kpTg.fab(EX):null;if(TF)TF.init();\n"],
    ["cny=qtyIn($('#fby').value),rate=numIn($('#fbr').value),vnd=Math.round(Q*cny*rate),ship=numIn($('#fbs').value),tot=", "tg=TF?TF.calc(Q):null,cny=tg?tg.cny:qtyIn($('#fby').value),rate=tg?tg.rate:numIn($('#fbr').value),vnd=tg?tg.vnd:Math.round(Q*cny*rate),ship=tg?tg.ship:numIn($('#fbs').value),tot="],
    ["vnd&&cny?`${fq(Q)} × ${fq(cny)} tệ × ${rate.toLocaleString('vi-VN')}`:''", "vnd&&cny&&rate>1?`${fq(Q)} × ${fq(cny)} tệ × ${rate.toLocaleString('vi-VN')}`:''"],
    ["  if(t.id==='fbkg'||t.id==='fbkp'){", "  if(TF&&TF.input(t)){sheetDirty=true;return owe()}if(t.id==='fbkg'||t.id==='fbkp'){"],
    ["  if(d.fbir!=null){F.imgs.splice(", "  if(TF&&TF.click(b))return owe();if(d.fbir!=null){F.imgs.splice("],
    ["ship:c.ship,kg:qtyIn($('#fbkg').value)||0,kgp:numIn($('#fbkp').value)||0,total:", "ship:c.ship,kg:qtyIn($('#fbkg').value)||0,kgp:TF?TF.kgp():numIn($('#fbkp').value)||0,...(c.rate>1?{}:{cur:'vnd'}),total:"],
    ["...(SID?{supId:SID}:{}),fab};", "...(SID?{supId:SID}:{}),fab,...(TF?TF.put(c):{})};"],
    ["rate:c.rate||last.rate,kgp:numIn($('#fbkp').value)||last.kgp,", "rate:(c.rate>1?c.rate:0)||last.rate,kgp:(TF&&TF.sc==='cny'?0:numIn($('#fbkp').value))||last.kgp,"],
    [" const sumR=()=>R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0);\n", " const TG=window.kpTg?kpTg.ctl(C.edit&&C.edit.type==='in'?C.edit:null):null;if(TG&&TG.on)R.forEach((r,i)=>{r.cy=TG.unit(i,r.qty)});if(TG&&kpTg.stash){const z=kpTg.stash;kpTg.stash=null;if(FP&&C.type==='in'){Object.assign(TG,z.s);R.forEach(r=>{r.cy=z.cy[r.code+'|'+r.color+'|'+r.size]||''})}}const tgOn=()=>C.type==='in'&&!!TG&&TG.on,tgQ=()=>R.map(r=>({q:r.qty||0,cy:qtyIn(r.cy)})),tgA=()=>{if(!tgOn())return;const z=TG.calc(tgQ()).tot;R.forEach((r,i)=>{r.unit=r.qty>0?z[i]/r.qty:0;r.uTouched=true})};\n const sumR=()=>R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0);\n"],
    ["  let errs=validate(C.type,R,C.edit,C.restock);if(window.kpErrs)", "  tgA();C.fx=C.type==='in'&&TG?TG.put(tgQ()):{};let errs=validate(C.type,R,C.edit,C.restock);if(window.kpErrs)"],
    ["const bad=errs.some(isE)||!R.length||perr||kle||nsup;", "const tgBad=C.type==='in'&&TG?TG.bad():'';const bad=errs.some(isE)||!R.length||perr||kle||nsup||!!tgBad;"],
    ["  <div style=\"margin-top:10px\" id=\"ct-lines\">", "  ${C.type==='in'&&TG?TG.html()+(tgBad?`<div class=\"em\">${tgBad}</div>`:''):''}<div style=\"margin-top:10px\" id=\"ct-lines\">"],
    ["    <label>${C.type==='ret'?'Giá trả / 1 cái'", "    <label>${tgOn()?`Giá nhập / 1 cái (tệ)<input inputmode=\"decimal\" data-i=\"${i}\" data-f=\"cy\" value=\"${esc(r.cy||'')}\"></label><label>Ra đồng / 1 cái<input readonly value=\"${Math.round(r.unit||0).toLocaleString('vi-VN')}\"></label><label>Thành tiền (đ)<input readonly value=\"${Math.round((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>`:`${C.type==='ret'?'Giá trả / 1 cái'"],
    ["data-f=\"line\" value=\"${((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>${window.kpGia?", "data-f=\"line\" value=\"${((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>`}${window.kpGia?"],
    ["  if(el.id==='ct-r'){C.reason=el.value;draw();return}", "  if(tgOn()&&TG.input(el)){draw();return}if(el.id==='ct-r'){C.reason=el.value;draw();return}"],
    ["if('ctgo' in t.dataset)return ctGo();\n", "if('ctgo' in t.dataset)return ctGo();if(C.type==='in'&&TG&&TG.click(t)){if(!TG.on)R.forEach(r=>{r.unit=Math.round(r.unit||0)});return draw()}\n"],
    ["  PSTASH={type:C.type,units:", "  if(tgOn())kpTg.stash={s:{on:true,rate:TG.rate,ship:TG.ship,sc:TG.sc},cy:Object.fromEntries(R.map(r=>[r.code+'|'+r.color+'|'+r.size,r.cy||'']))};PSTASH={type:C.type,units:"],
    ["${r.qty} × ${(+r.unit||0).toLocaleString('vi-VN')}</td>", "${r.qty} × ${Math.round(+r.unit||0).toLocaleString('vi-VN')}</td>"],
    ["unit:+l.unit||0,cost:oc(l)})),by:old.by", "unit:+l.unit||0,cost:C.type==='in'&&(+l.unit>0||C.fx&&'fx' in C.fx)?+l.unit||0:oc(l)})),...(C.fx||{}),by:old.by"],
    ["pcost(l.code,l.color,costAt[l.code]):costAt[l.code])})),by:me||''", "pcost(l.code,l.color,costAt[l.code]):costAt[l.code])})),...(C.fx||{}),by:me||''"],
  ],
  // CR-041: cước nhập vải nợ bên vận chuyển riêng (phiếu có frt, luật ở tygia.mjs, vanchuyen.mjs, màn hình window.kpFr ở kamy-vanchuyen.js); nợ NCC bằng tệ hiện cả tệ và đồng (kpTg.duo). mvSup: phần tiền của nhà cung cấp trên phiếu.
  cuoc_vai: [
    ["const bPaid=x=>x.paid!=null?Math.min(+x.paid||0,mvAmt(x)):mvAmt(x);", "const mvSup=x=>mvAmt(x)-(window.kpFr?kpFr.amt(x):0),bPaid=x=>x.paid!=null?Math.min(+x.paid||0,mvSup(x)):mvSup(x);"],
    ["const own=Math.max(0,Math.round(mvAmt(x)-bPaid(x)));", "const own=Math.max(0,Math.round(mvSup(x)-bPaid(x)));"],
    ["const d=Math.max(0,Math.round(mvAmt(y)-bPaid(y)))", "const d=Math.max(0,Math.round(mvSup(y)-bPaid(y)))"],
    ["const up={paid:Math.min(Math.round(mvAmt(x)),", "const up={paid:Math.min(Math.round(mvSup(x)),"],
    ["x.supId===id){buy+=mvAmt(x);paid+=bPaid(x)}", "x.supId===id){buy+=mvSup(x);paid+=bPaid(x)}"],
    ["mvAmt(x)-bPaid(x)>0?'Nợ thêm <b class=\"pos\">'+money(mvAmt(x)-bPaid(x))+'</b>':'',when(x.at)])}</div><b class=\"money\">${money(mvAmt(x))}</b></div>`", "mvSup(x)-bPaid(x)>0?'Nợ thêm <b class=\"pos\">'+money(mvSup(x)-bPaid(x))+'</b>':'',window.kpTg?kpTg.gross(x):'',when(x.at)])}</div><b class=\"money\">${money(mvSup(x))}</b></div>`"],
    ["B.reduce((a,x)=>a+mvAmt(x),0))}</b><span>mua NVL từ NCC trong kỳ</span>", "B.reduce((a,x)=>a+mvSup(x),0))}</b><span>mua NVL từ NCC trong kỳ</span>"],
    ["const bT=B.reduce((a,x)=>a+mvAmt(x),0)", "const bT=B.reduce((a,x)=>a+mvSup(x),0)"],
    ["<td class=\"r\"><b>${money(mvAmt(x))}</b></td><td class=\"r\">${money(bPaid(x))}</td>", "<td class=\"r\"><b>${money(mvSup(x))}</b>${window.kpTg&&kpTg.gross(x)?`<br><small>${kpTg.gross(x)}</small>`:''}</td><td class=\"r\">${money(bPaid(x))}</td>"],
    ["x.supId===id&&x.fab){fb+=mvAmt(x);n++}", "x.supId===id&&x.fab){fb+=mvSup(x);n++}"],
    ["L.push(dbItem(x.at,mvAmt(x),dbGrp(x.lines,'mat','price')));", "L.push(dbItem(x.at,mvSup(x),dbGrp(window.kpFr?kpFr.lines(x):x.lines,'mat','price')));"],
    ["<span>Đã thanh toán</span><b>${money(Math.round(mvAmt(x))-buyDue(x))}</b><span>Chưa thanh toán</span>", "<span>${window.kpFr&&kpFr.on(x)?'Đã trả nhà cung cấp':'Đã thanh toán'}</span><b>${money(Math.round(mvSup(x))-buyDue(x))}</b><span>${window.kpFr&&kpFr.on(x)?'Còn nợ nhà cung cấp':'Chưa thanh toán'}</span>"],
    ["</b></div>${window.kpTg?kpTg.note(x):''}${(x.pays||[]).length?", "</b></div>${window.kpFr?kpFr.doc(x):''}${window.kpTg?kpTg.note(x):''}${(x.pays||[]).length?"],
    ["+money(f.ship)]:null]),", "+money(f.ship)+(window.kpFr?kpFr.tag(x):'')]:null]),"],
    ["'trừ lại':'cộng lại'} số trên phiếu.`,'Xóa','Xóa phiếu NVL?')", "'trừ lại':'cộng lại'} số trên phiếu.${window.kpFr?kpFr.delMsg(x):''}`,'Xóa','Xóa phiếu NVL?')"],
    // tiền trả bên vận chuyển vải: khoản capital kind 'frt', chỉ trừ Tồn quỹ; sửa, hủy ở màn Đơn vị vận chuyển
    ["const CAPK={", "const CAPK={frt:'Trả cước nhập vải',"],
    ["const CAPH={", "const CAPH={frt:'Tiền cước đã trả cho bên vận chuyển vải. Cước đã nằm trong giá vốn vải nên không tính vào chi phí. Muốn sửa, hủy thì vào Khách / nhà cung cấp, Đơn vị vận chuyển, hoặc sửa phiếu nhập vải.',"],
    [".filter(([k])=>k!=='draw'||admin||K==='draw')", ".filter(([k])=>k!=='frt'&&(k!=='draw'||admin||K==='draw'))"],
    ["MMV.find(y=>y.id===id);if(!x)return;const ed=R('i_edit');", "MMV.find(y=>y.id===id);if(!x)return;const ed=R('i_edit')&&!(k==='c'&&x.kind==='frt');"],
    ["add(y.kind==='exp'?'Chi phí hoạt động':y.kind==='draw'?'Rút tiền':'Chi đầu tư',y,", "add(y.kind==='exp'?'Chi phí hoạt động':y.kind==='draw'?'Rút tiền':y.kind==='frt'?'Trả cước nhập vải':'Chi đầu tư',y,"],
    ["r.vc=Math.round(r.vc);r.owe=", "try{const z=window.kpFr?kpFr.net():null;if(z){r.vc+=z.owe;r.pre+=z.pre;r.all+=z.pre}}catch{}r.vc=Math.round(r.vc);r.owe="],
    // form Nhập vải
    ["<div class=\"hint\" id=\"fbowe\"></div>\n", "<div class=\"hint\" id=\"fbowe\"></div><div id=\"kpfr\"></div>\n"],
    ["if(TF)TF.init();\n", "if(TF)TF.init();const FR=window.kpFr?kpFr.form(EX,TF,()=>{sheetDirty=true;owe()}):null;\n"],
    ["if(NEW)kpMv.upd(calc().Q);const sid=$('#fbsup').value,T_=calc().tot;", "if(NEW)kpMv.upd(calc().Q);const sid=$('#fbsup').value,cc=calc(),T_=cc.tot-(FR?FR.part(cc):0);if(FR)FR.upd(cc);"],
    ["$('#sh').oninput=$('#sh').onchange=e=>{const t=e.target;if(t.dataset.fr!=null){", "$('#sh').oninput=$('#sh').onchange=e=>{const t=e.target;if(FR&&FR.input(t)){sheetDirty=true;return owe()}if(t.dataset.fr!=null){"],
    ["  if(TF&&TF.click(b))return owe();", "  if(FR&&FR.click(b))return;if(TF&&TF.click(b))return owe();"],
    ["T0=Math.round(c.tot),PD=SID?pd(T0):T0;", "T0=Math.round(c.tot),TS=T0-(FR?FR.part(c):0),PD=SID?pd(TS):TS;{const m=FR?FR.bad(c):'';if(m)return ivT(m,5000)}"],
    ["fab,...(TF?TF.put(c):{})};", "fab,...(TF?TF.put(c):{}),...(FR?FR.put(c):{})};"],
    // nợ NCC bằng tệ: cả tệ và đồng ở mọi danh sách, bản in, file xuất
    ["${st.owe>=0?money(st.owe):'Trả dư '+money(-st.owe)}</b>${st.owe>0&&R('i_edit')?", "${st.owe>=0?money(st.owe):'Trả dư '+money(-st.owe)}</b>${window.kpTg?kpTg.duo(s.id):''}${st.owe>0&&R('i_edit')?"],
    ["<div class=\"bl\">${khBal(st.owe)}</div></div>`}})}", "<div class=\"bl\">${khBal(st.owe)}${window.kpTg?kpTg.duo(s.id):''}</div></div>`}})}"],
    ["${s.owe>0?'Nợ '+money(s.owe):s.owe<0?'Trả dư '+money(-s.owe):'Hết nợ'}</b></div>`)", "${s.owe>0?'Nợ '+money(s.owe):s.owe<0?'Trả dư '+money(-s.owe):'Hết nợ'}${window.kpTg?kpTg.duo(s.id):''}</b></div>`)"],
    ["${s.id===v?' selected':''}>${esc(s.name)}${supStat(s.id).owe>0?' · nợ '+money(supStat(s.id).owe):''}</option>`", "${s.id===v?' selected':''}>${esc(s.name)}${supStat(s.id).owe>0?' · nợ '+money(supStat(s.id).owe)+(window.kpTg&&kpTg.duoT(s.id)?' ('+kpTg.duoT(s.id)+')':''):''}</option>`"],
    ["· đã trả ${money(o.paid)}`,o.owe)).join('')", "· đã trả ${money(o.paid)}${window.kpTg?kpTg.duo(o.s.id):''}`,o.owe)).join('')"],
    ["${ndBar('sup',id,'dt')}\n", "${ndBar('sup',id,'dt')}${window.kpTg?kpTg.oweTxt('sup',id):''}\n"],
    ["ph:s.phone||'',v:supStat(s.id).owe})}", "ph:s.phone||'',cy:window.kpTg?kpTg.duo(s.id):'',v:supStat(s.id).owe})}"],
    ["<b class=\"money ${x.v>0?'dbpos':'dbz'}\">${money(x.v)}</b><span class=\"dbch\">", "<b class=\"money ${x.v>0?'dbpos':'dbz'}\">${money(x.v)}${x.cy||''}</b><span class=\"dbch\">"],
    ["Math.abs(D.owe),'dbowe'+(D.owe>0?' on':''))}</div>", "Math.abs(D.owe),'dbowe'+(D.owe>0?' on':''))}</div>${(g==='fab'||g==='npl')&&window.kpTg?kpTg.oweTxt('sup',id):''}"],
    ["'Tổng đã mua','Nợ đầu kỳ','Đã trả','Còn nợ']];for(const [id,s] of Object.entries(MSUP))", "'Tổng đã mua','Nợ đầu kỳ','Đã trả','Còn nợ','Trong đó còn nợ (tệ)']];for(const [id,s] of Object.entries(MSUP))"],
    ["Math.round(t.paid||0),Math.round(t.owe||0)])}return [{name:'NCC'", "Math.round(t.paid||0),Math.round(t.owe||0),window.kpTg?kpTg.cny(id):0])}return [{name:'NCC'"],
    // tổng công nợ: thêm bên vận chuyển khi có cước nhập vải tách riêng
    ["T+=Math.max(0,supStat(id).owe)}catch{}try{if(R('m_pay'))", "T+=Math.max(0,supStat(id).owe)}catch{}try{if(window.kpFr&&INV_FULL&&R('i_view'))for(const o of kpFr.list())T+=Math.max(0,o.owe)}catch{}try{if(R('m_pay'))"],
    ["const T=sups.reduce((a,o)=>a+pos(o.owe),0)+", "const VCS=window.kpFr&&INV_FULL&&R('i_view')?kpFr.list():[];const T=VCS.reduce((a,o)=>a+pos(o.owe),0)+sups.reduce((a,o)=>a+pos(o.owe),0)+"],
    [" ${U.map(([st,L])=>`<h3 class=\"stc-${st}\" style=\"margin:14px 0 6px;color:var(--sc)\">", " ${VCS.length?`<h3 style=\"margin:14px 0 6px\">Đơn vị vận chuyển · ${money(VCS.reduce((a,o)=>a+pos(o.owe),0))}</h3>${VCS.map(o=>row('v',o.id,o.name,'cước nhập vải, phí vận chuyển'+o.cy,o.owe)).join('')}`:''}\n ${U.map(([st,L])=>`<h3 class=\"stc-${st}\" style=\"margin:14px 0 6px;color:var(--sc)\">"],
    ["k==='s'?debtSup(id):k==='p'?", "k==='v'?kpVc.view(id):k==='s'?debtSup(id):k==='p'?"],
  ],
  // CR-039: ô tích "NCC đã nhân quy đổi" ở form Nhập vải (fab.nk): giá gõ vào là giá 1 mét, tiền vải = số mét × giá. QB: số lượng nhân với giá.
  ncc_nhan: [
    ["<input class=\"in\" id=\"fbk\" inputmode=\"decimal\" value=\"${esc(f0.factor!=null?String(f0.factor).replace('.',','):(last['k_'+F.unit]||defF(F.unit)))}\">", "<div class=\"row\" style=\"gap:10px;align-items:center;flex-wrap:nowrap\"><input class=\"in\" id=\"fbk\" inputmode=\"decimal\" value=\"${esc(f0.factor!=null?String(f0.factor).replace('.',','):(last['k_'+F.unit]||defF(F.unit)))}\" style=\"flex:1;min-width:0\"><label id=\"fbnkw\" style=\"flex:1.3;min-width:0;display:flex;gap:8px;align-items:center;min-height:44px;font-weight:600;cursor:pointer\"><input type=\"checkbox\" id=\"fbnk\"${(EX?f0.nk:1)?' checked':''} style=\"width:20px;height:20px;flex:none\"><span>NCC đã nhân quy đổi</span></label></div><div class=\"hint\" id=\"fbnkh\" style=\"margin:4px 0 0\"></div>"],
    ["<label class=\"f\" for=\"fby\">Giá 1 <span class=\"fbul\">${F.unit}</span>", "<label class=\"f\" for=\"fby\">Giá 1 <span class=\"fbul\" id=\"fbyu\">${F.unit}</span>"],
    ["const calc=()=>{const K=k();", "const NK=()=>F.unit==='y'&&$('#fbnk').checked;const calc=()=>{const K=k();"],
    ["const Mt=Math.round(Q*K*1000)/1000,tg=TF?TF.calc(Q):null,", "const Mt=Math.round(Q*K*1000)/1000,nk=NK(),QB=nk?Mt:Q,tg=TF?TF.calc(QB):null,"],
    ["vnd=tg?tg.vnd:Math.round(Q*cny*rate),", "vnd=tg?tg.vnd:Math.round(QB*cny*rate),"],
    ["$('#fbv').title=vnd&&cny&&rate>1?`${fq(Q)} × ", "$('#fbyu').textContent=nk?'m':F.unit;$('#fbnkw').style.visibility=F.unit==='y'?'':'hidden';$('#fbnkh').textContent=F.unit!=='y'?'':nk?'Giá gõ vào là giá 1 mét, tiền vải = số mét × giá.':'Không tích: tiền vải = số yard × giá 1 yard.';$('#fbv').title=vnd&&cny&&rate>1?`${fq(QB)} × "],
    ["return{Q,RL,Mt,cny,rate,vnd,ship,tot,ppm,K}};", "return{Q,QB,nk,RL,Mt,cny,rate,vnd,ship,tot,ppm,K}};"],
    ["const fab={unit:F.unit,factor:c.K,cny:c.cny,", "const fab={unit:F.unit,factor:c.K,...(c.nk?{nk:1}:{}),cny:c.cny,"],
    ["fq(f.cny)+' NDT × '+fq(f.rate)]", "fq(f.cny)+' NDT'+(f.nk?' / m (NCC đã nhân quy đổi)':'')+' × '+fq(f.rate)]"],
  ],
  // CR-038: năm ô khổ × gam/m² và nhập một lúc nhiều mã vải (local/kamy-nhapvai.js, luật local/nhapvai.mjs, ghi qua POST /api/nhapvai). take: form đã kiểm xong một mã, chưa ghi.
  nhap_nhieu_vai: [
    ["${NEW?kpMv.head():''}\n", "${NEW?kpMv.head():''}<div id=\"kpnvt\"></div>\n"],
    [" <label class=\"f\">Cước: số kg × giá 1 kg</label><div class=\"row\"", " <div class=\"kpnvck\"><label class=\"f\">Cước: số kg × giá 1 kg</label><div class=\"row\""],
    ["<div class=\"row\" id=\"kptgk\" style=\"gap:8px;align-items:center;margin-top:6px\"></div>\n", "<div class=\"row\" id=\"kptgk\" style=\"gap:8px;align-items:center;margin-top:6px\"></div></div>${window.kpNv?kpNv.box(EX,m):''}\n"],
    [" <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-fbok ", " <div id=\"kpnvm\"></div><div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-fbok "],
    ["if(FR)FR.upd(cc);", "if(FR)FR.upd(cc);if(window.kpNv)kpNv.upd(cc);"],
    [" imgDraw();rows();owe();\n {const AT=[]", " imgDraw();rows();owe();if(window.kpNv)kpNv.reg({F,TF,FR,owe,EX,NEW,form:i=>fabForm(i||null),hub:()=>fabHub('ton')});\n {const AT=[]"],
    ["  if(!('fbok' in d))return;if(NEW&&", "  if(!('fbok' in d))return;if(!EX&&window.kpNv&&kpNv.go())return;if(NEW&&"],
    ["cols:cols.map(r=>({...r,m:Math.round(r.q*c.K*1000)/1000}))};\n", "cols:cols.map(r=>({...r,m:Math.round(r.q*c.K*1000)/1000})),...(window.kpNv?kpNv.put(c,EX):{})};\n"],
    ["  b.disabled=true;b.textContent='Đang lưu…';\n  try{for(const f of F.nf)", "  if(window.kpNv&&kpNv.take({code,name,cols,up:async f=>assets?assets.upload(await shrink(f)):null,doc:{type:'buy',lines:ls,at:dateAt($('#fbd').value),...extra}}))return;\n  b.disabled=true;b.textContent='Đang lưu…';\n  try{for(const f of F.nf)"],
    ["const up={imgs:F.imgs,colors,...(name?{name}:{})};await db.doc('mats/'+fid)", "const up={imgs:F.imgs,colors,...(name?{name}:{}),...(window.kpNv?kpNv.mat():{})};await db.doc('mats/'+fid)"],
    ["fab:true,imgs:F.imgs,colors,minStock:0,norm:0,normAuto:false,note:'',", "fab:true,imgs:F.imgs,colors,...(window.kpNv?kpNv.mat():{}),minStock:0,norm:0,normAuto:false,note:'',"],
    ["${window.kpFr?kpFr.doc(x):''}", "${window.kpFr?kpFr.doc(x):''}${window.kpNv?kpNv.doc(x):''}"],
  ],
  // CR-012: đơn giao từ phiếu sắp hàng (local/kamy-giaohang.js, luật giaohang.mjs): người giao chọn lúc lưu, lúc chia phiếu trở hàng; cảnh báo bán vào hàng đang giữ.
  don_giao: [
    ["<label class=\"f\" for=\"sh-n\">Ghi chú</label>", "${window.kpGh&&(SHIP.tp||SHIP.tb)?kpGh.box():''}<label class=\"f\" for=\"sh-n\">Ghi chú</label>"],
    ["if('shok' in b.dataset){b.disabled=true;", "if('shok' in b.dataset){const GH=window.kpGh?kpGh.boxOk(!!(SHIP.tp||SHIP.tb)):{};if(!GH)return;b.disabled=true;"],
    ["await db.doc('ships/'+k.id).update({lines,note,", "await db.doc('ships/'+k.id).update({...GH,lines,note,"],
    ["await ref.set(x);nid=ref.id;if(!SH", "await ref.set({...x,...GH});nid=ref.id;if(!SH"],
    ["  <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-sdok", "  ${window.kpGh&&S.us.length?kpGh.box():''}<div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-sdok"],
    ["if(!G.length)return toast('Chưa chia cho khách nào');", "if(!G.length)return toast('Chưa chia cho khách nào');const GH=window.kpGh?kpGh.boxOk(true):{};if(!GH)return;"],
    ["await ref.set(p);ids.push(ref.id);", "await ref.set({...p,...GH});ids.push(ref.id);"],
    [" const ls=idx.map(i=>{const l=k.lines[i];return{code:l.code,color:l.color,size:l.size,qty:shLeft(k,i)", " const GH=window.kpGh?await kpGh.ask():{};if(!GH)return;const ls=idx.map(i=>{const l=k.lines[i];return{code:l.code,color:l.color,size:l.size,qty:shLeft(k,i)"],
    ["await ref.set(p);try{pickChat({...p,id:ref.id})}catch{}\n", "await ref.set({...p,...GH});try{pickChat({...p,id:ref.id})}catch{}\n"],
    ["function viewPick(k0){navMark(viewPick,arguments);", "function viewPick(k0){navMark(viewPick,arguments);if(window.kpGh)setTimeout(()=>kpGh.pick(k0.id),0);"],
    ["'⚠ Cảnh báo bán âm kho'))return}", "'⚠ Cảnh báo bán âm kho'))return;if(window.kpGh&&!await kpGh.saleOk(C,R))return}"],
    ["const BK_COLS=['transfers','ksclose',", "const BK_COLS=['transfers','delis','ksclose',"],
    ["row('🚚 Hàng đang chuyển giữa kho tổng và chi nhánh',v.tr)", "row(kpXf.name('🚚 Hàng đang chuyển giữa kho tổng và chi nhánh'),v.tr)"],
    ["<span>hàng đang chuyển giữa kho tổng và chi nhánh</span>", "<span>${kpXf.name('hàng đang chuyển giữa kho tổng và chi nhánh')}</span>"],
    ["<br>🚚 Đang chuyển: ${money(kt)}", "<br>${kpXf.name('🚚 Đang chuyển')}: ${money(kt)}"],
  ],
  // CR-042: ô chi phí phát sinh (shop chịu) lúc duyệt phiếu sắp hàng thành phiếu bán; nhớ phiên bản phiếu để báo khi người lập vừa sửa
  chi_phi_phat_sinh: [
    ["  <label class=\"f\" for=\"ct-n\">Ghi chú</label><input id=\"ct-n\"", "  ${C.pick&&!C.edit&&C.type==='out'&&window.kpVc?kpVc.exBox(C,PK.find(x=>x.id===C.pick),C.pick):''}<label class=\"f\" for=\"ct-n\">Ghi chú</label><input id=\"ct-n\""],
    ["if(type==='out')PICK_SRC=k.id;else PICK_EDIT=k.id;", "if(type==='out'){PICK_SRC=k.id;window.kpPkV={id:k.id,v:+k.editedAt||+k.at||0}}else PICK_EDIT=k.id;"],
  ],
  // CR-031: thêm quyền tách từ quyền cũ; tài khoản chưa có khóa mới thì theo quyền cũ (bảng y hệt SPLIT ở accounts.mjs).
  quyen_tach: [
    ["['p_edit','Sửa mã'],", "['p_edit','Sửa mã'],['s_count','Kiểm kê, sửa số tồn'],"],
    ["['s_pick','Tạo phiếu sắp hàng']", "['s_pick','Tạo phiếu sắp hàng'],['s_pickok','Chuyển phiếu sắp hàng thành phiếu bán'],['s_price','Sửa giá bán trên phiếu']"],
    ["['m_pay','Tiền công nhà may, giặt (xem, trả)']", "['m_pay','Tiền công nhà may, giặt (xem, trả)'],['f_edit','Vải, NVL, định mức: tạo mã, nhập, xuất; tồn đầu kỳ'],['j_give','Giao việc cắt, giao hàng'],['d_del','Xóa xưởng, vải, NVL, NCC vải chưa phát sinh']"],
    ["['i_edit','Ghi vốn, chi phí, nguyên vật liệu, giá thành']", "['i_edit','Ghi vốn, chi phí, lương, trả nhà cung cấp vải, NVL'],['l_cong','Chấm công nhân viên'],['y_draw','Rút tiền (chỉ Chủ shop)']"],
    ["['r_profit','Xem lợi nhuận']", "['r_profit','Xem lợi nhuận'],['y_fund','Xem Tồn quỹ, Kết sổ']"],
    ["if(rec.rights.b_price===undefined)r.b_price=!!rec.rights.s_out;", "if(rec.rights.b_price===undefined)r.b_price=!!rec.rights.s_out;{const z=rec.rights,ro=window.KPME&&KPME.role,N={f_edit:z.i_edit,s_count:z.p_edit,s_price:z.s_out,s_pickok:z.s_out||z.s_in,y_fund:z.r_view,d_del:z.i_edit||z.m_edit,j_give:ro==='shop'||ro==='stock',y_draw:ro==='shop'&&z.i_edit,b_in:ro==='shop'&&z.s_in,l_cong:z.i_edit||ro==='stock'};for(const k in N)if(z[k]===undefined)r[k]=!!N[k]}"],
    ["function adjust(code,mode){const p=P[code];if(!p)return;", "function adjust(code,mode){const p=P[code];if(!p)return;if(!R('s_count'))return noPerm();"],
    ["function brAdj(id,code){const p=P[code];if(!p||!BRS[id])return;", "function brAdj(id,code){const p=P[code];if(!p||!BRS[id])return;if(!R('s_count'))return noPerm();"],
    ["${open&&R('s_out')?'<button class=\"btn\" data-pkconv>", "${open&&R('s_out')&&R('s_pickok')?'<button class=\"btn\" data-pkconv>"],
    ["function ksView(){if(!pv.reports)", "function ksView(){if(!pv.reports||!R('y_fund'))"],
    ["if(b)b.hidden=!pv.reports;const b2=$('#rks');if(b2)b2.hidden=!pv.reports}", "if(b)b.hidden=!pv.reports||!R('y_fund');const b2=$('#rks');if(b2)b2.hidden=!pv.reports||!R('y_fund')}"],
    ["if(!k||!R('i_view')||!R('r_profit')||", "if(!k||!R('y_fund')||!R('i_view')||!R('r_profit')||"],
    ["${admin&&R('i_edit')?'<button class=\"btn\" data-tqrut>", "${admin&&R('y_draw')?'<button class=\"btn\" data-tqrut>"],
    ["k==='npl')return INV_FULL&&R('i_view')", "k==='npl')return INV_FULL&&(R('i_view')||R('f_edit'))"],
    ["if(!(INV_FULL&&R('i_view')&&Object.keys(MATS).length))return '';", "if(!(INV_FULL&&(R('i_view')||R('f_edit'))&&Object.keys(MATS).length))return '';"],
    ["show=INV_FULL&&R('i_view')&&Object.keys(MATS).length>0", "show=INV_FULL&&(R('i_view')||R('f_edit'))&&Object.keys(MATS).length>0"],
    ["if(!INV_FULL||!R('i_view'))return[];", "if(!INV_FULL||!(R('i_view')||R('f_edit')))return[];"],
  ],
  // CR-009: máy nhân viên chi nhánh không có phiếu của cả shop nên dùng giá vốn server đã tính (giavon.mjs)
  chi_nhanh_rieng: [
    ["function rcBuild(){if(RCOST)return RCOST;let W={},R;", "function rcBuild(){if(RCOST)return RCOST;{const z=window.kpBrc&&kpBrc();if(z)return z}let W={},R;"],
    ["rcBuild:()=>rcBuild(),get PRD()", "rcBuild:()=>rcBuild(),brRe:()=>brRe(),get PRD()"],
  ],
  // CR-009 đợt 2: màn chi nhánh như cửa hàng chính (local/kamy-chinhanh.js), phiếu sắp hàng riêng (picks.pbr), bàn giao riêng (chat.br), in tem phiếu chi nhánh
  chi_nhanh_man_hinh: [
    ["/* ---------- bấm mã hàng: tồn kho chính và từng chi nhánh ---------- */", "BRTY.pick='Phiếu sắp hàng';BRIC.pick='📋';{const _d=brDoc;brDoc=function(id){if(window.kpCn&&kpCn.pick(id))return;return _d.apply(this,arguments)}}\n" +
      "{const _a=brAct;brAct=function(){const L=_a.apply(this,arguments);if(canType('pick'))L.splice(L.length&&L[0][0]==='out'?1:0,0,['pick','📋 Phiếu sắp hàng']);return L}}\n" +
      "window.KPCNA={get BRT(){return BRT},set BRT(v){BRT=v},get BRC(){return BRC},brView:i=>brView(i),brTab:()=>brTab(),brDoc:i=>brDoc(i),brStat:(i,f,t)=>brStat(i,f,t),brSum:o=>brSum(o),brCollect:(b,p)=>brCollect(b,p),pickPartner:(k,c,o)=>pickPartner(k,c,o)," +
      "pickHTML:k=>pickHTML(k),pdfBtn:(...a)=>pdfBtn(...a),img:p=>img(p),total:p=>total(p),dateCtl:i=>dateCtl(i),rng:i=>rng(i),when:t=>when(t),money:n=>money(n),norm:t=>norm(t),canType:t=>canType(t),ding:()=>ding(),logDel:(...a)=>logDel(...a),writeErr:e=>writeErr(e),METHOD,setPK:v=>{PK=v},setCM:v=>{CM=v},get CAPS(){return CAPS},capForm:(k,p)=>capForm(k,p),invDoc:(k,i)=>invDoc(k,i),capPaid:x=>capPaid(x),renderInv:()=>renderInv(),invProfit:(f,t)=>invProfit(f,t),brRepData:(i,f,t)=>brRepData(i,f,t),brLoss:(ids,f,t)=>BM.reduce((a,m)=>m.type==='xout'&&m.status!=='deleted'&&ids.includes(m.br)&&(m.at||0)>=f&&(m.at||0)<=t?a+(m.lines||[]).reduce((s,l)=>s+(+l.qty||0)*lcost(l,m),0):a,0),exPlace:v=>{if(!EXS)return;(EXS.by=EXS.by||{})[EXS.br||'']=EXS.emps;EXS.br=v;EXS.emps=EXS.by[v]||exEmps(v);exRecalc();exDraw()},exOpen:()=>{if(!EXS)return;EXS.open=true;if(!EXS.emps.length)EXS.emps.push({name:'',base:0,off:0,amt:0});exDraw();$('#icml .exsal')?.scrollIntoView({block:'start'})}};\n{const _cl=close;close=function(){const r=_cl.apply(this,arguments);if(window.kpCn)kpCn.closed();return r}}\n" +
      "/* ---------- bấm mã hàng: tồn kho chính và từng chi nhánh ---------- */"],
    ["function brView(id,keep){const b=BRS[id];if(!b)return brHome(keep);", "function brView(id,keep){const b=BRS[id];if(!b)return brHome(keep);if(window.kpCn)kpCn.fix();"],
    ["const sw=brList().length>1?", "const sw=window.kpCn?kpCn.head(id):brList().length>1?"],
    ["<div class=\"kp\" style=\"margin:10px 0\">${brAct(id)", "<div class=\"kp\" data-cnact style=\"margin:10px 0\">${brAct(id)"],
    ["<div class=\"seg\" style=\"margin:8px 0 10px\">${BRTABS.map(([k,l])=>`<button data-brt=\"${k}\" class=\"${BRT===k?'on':''}\">${l}</button>`).join('')}</div>", "${window.kpCn?kpCn.nav(BRT,id):`<div class=\"seg\" style=\"margin:8px 0 10px\">${BRTABS.map(([k,l])=>`<button data-brt=\"${k}\" class=\"${BRT===k?'on':''}\">${l}</button>`).join('')}</div>`}"],
    ["function brTab(){const id=BRC,w=$('#brtv');if(!w)return;const q=norm(BRQ.trim());", "function brTab(){const id=BRC,w=$('#brtv');if(!w)return;const q=norm(BRQ.trim());if(window.kpCn&&kpCn.draw(id,BRT,q,w))return;"],
    ["w.innerHTML=`${dateCtl('br')}<div class=\"seg\" style=\"margin:0 0 8px;flex-wrap:wrap\">${[['all','Tất cả']", "w.innerHTML=`${window.kpCn?kpCn.sub('slips',id):''}${dateCtl('br')}<div class=\"seg\" style=\"margin:0 0 8px;flex-wrap:wrap\">${[['all','Tất cả']"],
    ["const d=t.dataset;if(t.closest('.sbar'))return;", "const d=t.dataset;if(t.closest('.sbar'))return;if(window.kpCn&&kpCn.click(t,id))return;"],
    ["async function brNew(type,br,pre={}){if(!brOK())", "async function brNew(type,br,pre={}){if(!(type==='pick'?canType('pick'):brOK()))"],
    ["${brPriced(t)?`<label class=\"f\" for=\"bs-p\">Khách hàng</label>", "${brPriced(t)||t==='pick'?`<label class=\"f\" for=\"bs-p\">Khách hàng</label>"],
    ["<small>còn ${brSum(src[p.code])}</small></button>`", "<small>còn ${brSum(src[p.code])}${BS.type==='in'?'':' · cửa hàng chính '+total(p)}</small></button>`"],
    ["if(t!=='ret'&&t!=='xin'){const old=BS.edit?", "if(t!=='ret'&&t!=='xin'&&t!=='pick'){const old=BS.edit?"],
    ["async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();", "async function brCommit(L,paid){const t=BS.type,br=BS.br,now=Date.now();if(t==='pick')return kpCn.savePick(BS,L);"],
    ["if(t==='in'&&pk){try{await db.doc('picks/'+pk)", "if(t==='out'&&pk)await kpCn.pickDone(pk,id);if(t==='in'&&pk){try{await db.doc('picks/'+pk)"],
    ["PK=s.docs.map(d=>({...d.data(),id:d.id}));try{renderPicks();pkMode()}catch{}", "{const L=s.docs.map(d=>({...d.data(),id:d.id}));if(window.kpCn)PK=kpCn.setPicks(L);else{(window.kpCnQ=window.kpCnQ||{}).picks=L;PK=L.filter(k=>!k.pbr)}}try{renderPicks();pkMode()}catch{}"],
    ["function onChat(docs){const prev=cmMax;", "function onChat(docs){if(window.kpCn)docs=kpCn.setChat(docs);else{(window.kpCnQ=window.kpCnQ||{}).chat=docs;docs=docs.filter(m=>!m.br)}const prev=cmMax;"],
    ["()=>PK,()=>MMV,", "()=>PK,()=>window.kpCnPk||[],()=>MMV,"],
    ["function temData(m){const pa=PA[m.partner],pays=PY.filter(y=>y.move===m.id),", "function temData(m){const pa=PA[m.partner],pays=m.br?BPY.filter(y=>y.bmove===m.id&&y.status!=='deleted'):PY.filter(y=>y.move===m.id),"],
    ["'kamyhome')}</div><div class=\"t-c t-tt\">${T}</div>", "'kamyhome')}</div>${m.br&&BRS[m.br]?`<div class=\"t-c t-sm\">${esc([brName(m.br),BRS[m.br].addr,BRS[m.br].phone].filter(Boolean).join(' · '))}</div>`:''}<div class=\"t-c t-tt\">${T}</div>"],
    ["const m=MV.find(x=>x.id===id);if(!m)return toast('Chưa tải xong phiếu, thử lại sau giây lát');", "const m=MV.find(x=>x.id===id)||BM.find(x=>x.id===id);if(!m)return toast('Chưa tải xong phiếu, thử lại sau giây lát');"],
    ["if('vo' in b.dataset)return viewOrder(id);\n  if(b.dataset.sz", "if('vo' in b.dataset)return m.br?brDoc(id):viewOrder(id);\n  if(b.dataset.sz"],
    ["<div class=\"row\" style=\"gap:6px;margin-top:12px\">${can&&!del&&ed?", "<div class=\"row\" style=\"gap:6px;margin-top:12px\">${!del&&brPriced(m.type)&&R('x_tem')?'<button class=\"btn g\" data-bdtem>In tem</button>':''}${can&&!del&&ed?"],
    ["if('bddel' in d)return brDel(m);if('bdrs' in d)", "if('bdtem' in d)return printSheet(m.id);if('bddel' in d)return brDel(m);if('bdrs' in d)"],
  ],
  // CR-009 đợt 3: chi phí, lương của từng nơi (local/chiphi.mjs, kamy-chinhanh.js); công thức lãi tổng không đổi
  chi_phi_noi: [
    ["<div class=\"hint\" id=\"ickh\" style=\"margin:0 0 6px\">${CAPH[K]}</div>", "<div class=\"hint\" id=\"ickh\" style=\"margin:0 0 6px\">${CAPH[K]}</div>${window.kpCn?kpCn.capPlace(E,pre,K):''}"],
    ["const doc={kind:K,cat:c,amount:a,", "const doc={kind:K,...(window.kpCn?kpCn.capBrOf(K,E):{}),cat:c,amount:a,"],
    ["const doc={kind:'exp',cat:x.cat,", "const doc={kind:'exp',...(window.kpCn?kpCn.capBrOf('exp',null):{}),cat:x.cat,"],
    [" b.disabled=true;let ok=0,sum=0;const now=Date.now();\n try{for(const x of L){const doc", " if(window.kpCn&&!await kpCn.salDup(L,at))return;b.disabled=true;let ok=0,sum=0;const now=Date.now();\n try{for(const x of L){const doc"],
    ["function exmInit(pre){", "const exEmps=br=>{const L=(EXM.emps||[]).filter(e=>e&&e.name&&(e.br||'')===(br||''));const M=L.length||!br?L:brStaffOf(br).map(n=>({name:n,base:0}));return M.map(e=>{const b=+e.base||+e.amt||0;return {name:String(e.name),base:b,off:0,amt:b,last:+e.last||0}})};\nfunction exmInit(pre){const br0=window.kpCn?kpCn.exBr():'';"],
    [" const emps=(EXM.emps||[]).filter(e=>e&&e.name).map(e=>{const b=+e.base||+e.amt||0;return {name:String(e.name),base:b,off:0,amt:b,last:+e.last||0}});", " const emps=exEmps(br0);"],
    ["EXS={rows,emps,open:false,", "EXS={rows,emps,br:br0,open:false,"],
    ["const emps=EXS.emps.filter(x=>String(x.name).trim()).map(x=>({name:String(x.name).trim().slice(0,60),base:+x.base||0,last:+x.amt>0?+x.amt:(+x.last||0)}));", "const ebr=EXS.br||'',emps=[...(EXM.emps||[]).filter(e=>e&&(e.br||'')!==ebr),...EXS.emps.filter(x=>String(x.name).trim()).map(x=>({name:String(x.name).trim().slice(0,60),base:+x.base||0,last:+x.amt>0?+x.amt:(+x.last||0),...(ebr?{br:ebr}:{})}))];"],
    [":esc(x.cat||'')}</div><div class=\"sb\">${dueH}", ":esc(x.cat||'')}</div><div class=\"sb\">${!isM&&window.kpCn?kpCn.tag(x):''}${dueH}"],
    ["L=L.filter(x=>norm([CAPK[x.kind],x.cat,x.note,x.amount,whoN(x.by,x.byName)].join(' ')).includes(q));const ed=R('i_edit');", "L=L.filter(x=>norm([CAPK[x.kind],x.cat,x.note,x.amount,whoN(x.by,x.byName)].join(' ')).includes(q));if(window.kpCn)L=kpCn.capFilter(L);const ed=R('i_edit');"],
    ["+ Chi đầu tư / Lương nhân viên</button></div>`:''}${dateCtl('iv')}`;", "+ Chi đầu tư / Lương nhân viên</button></div>`:''}${window.kpCn?kpCn.capSel():''}${dateCtl('iv')}`;"],
    ["<span>Hạng mục</span><b>${esc(x.cat||'')}</b><span>Số tiền</span>", "<span>Hạng mục</span><b>${esc(x.cat||'')}</b>${x.kind==='exp'&&window.kpCn?kpCn.docPlace(x):''}<span>Số tiền</span>"],
    ["const r=[['Ngày','Loại','Hạng mục','Số tiền','Hình thức','Ghi chú']];for(const c of CAPS.filter(", "const r=[['Ngày','Loại','Hạng mục','Số tiền','Hình thức','Ghi chú','Của nơi']];for(const c of CAPS.filter("],
    ["r.push([EXD(c.at),CAPK[c.kind]||c.kind,c.cat||'',+c.amount||0,METHOD[c.method]||c.method||'',c.note||'']);return [{name:'Vốn, khoản chi'", "r.push([EXD(c.at),CAPK[c.kind]||c.kind,c.cat||'',+c.amount||0,METHOD[c.method]||c.method||'',c.note||'',window.kpCn?kpCn.placeName(c):'']);return [{name:'Vốn, khoản chi'"],
    ["<span>lợi nhuận gộp</span></div>`:''}<div><b class=\"money\">${money(x.cin)}</b>", "<span>lợi nhuận gộp</span></div>`:''}${window.kpCn?kpCn.repTiles(ids,f,t,x):''}<div><b class=\"money\">${money(x.cin)}</b>"],
    ["Bấm vào chi nhánh để xem báo cáo riêng.</div>`;", "Bấm vào chi nhánh để xem báo cáo riêng.</div>${window.kpCn?kpCn.places(f,t):''}`;"],
  ],
  // CR-009 đợt 4: chi nhánh nhập hàng nhà cung cấp (nhapcn.mjs). Lô hàng vào thẳng chi nhánh, không qua kho tổng; form dùng chung với phiếu chi nhánh, loại đang soạn là buy.
  nhap_chi_nhanh: [
    ["['s_in','Nhập hàng'],['s_ret','Nhận khách trả']]]", "['s_in','Nhập hàng'],['s_ret','Nhận khách trả'],['b_in','Chi nhánh nhập hàng nhà cung cấp']]]"],
    ["(R.imp[m.id]||{})[k]??(+l.cost||0);else SP('M',k).push({q,c:+l.cost||0})}", "(R.imp[m.id]||{})[k]??(+l.cost||0);else SP(m.toBr?'B'+m.toBr:'M',k).push({q,c:+l.cost||0})}"],
    ["if(m.type==='in'){const c=use('M',l,pre+i);SP(w,k).push({q,c})}", "if(m.type==='in'&&m.buy)R.line[pre+i]=+l.cost||0;else if(m.type==='in'){const c=use('M',l,pre+i);SP(w,k).push({q,c})}"],
    ["const brPriced=t=>t==='out'||t==='ret';", "const brPriced=t=>t==='out'||t==='ret'||t==='buy';"],
    ["BRTY.pick='Phiếu sắp hàng';BRIC.pick='📋';", "BRTY.pick='Phiếu sắp hàng';BRIC.pick='📋';BRTY.buy='Nhập hàng nhà cung cấp';BRIC.buy='🧾';"],
    ["{if(window.kpCn&&kpCn.pick(id))return;return _d.apply(this,arguments)}}", "{if(window.kpCn&&(kpCn.pick(id)||kpCn.buyDoc(id)))return;return _d.apply(this,arguments)}}"],
    ["['pick','📋 Phiếu sắp hàng']);return L}}", "['pick','📋 Phiếu sắp hàng']);if(R('b_in'))L.push(['buy','🧾 Nhập hàng NCC']);return L}}"],
    ["if(!(type==='pick'?canType('pick'):brOK()))", "if(!(type==='pick'?canType('pick'):type==='buy'?R('b_in'):brOK()))"],
    ["edit:pre.edit||null,from:pre.from||''};\n for(const c of pre.codes||[])if(P[c]&&!BS", "edit:pre.edit||null,from:pre.from||'',sup:pre.sup||'',supName:pre.supName||''};\n for(const c of pre.codes||[])if(P[c]&&!BS"],
    ["function bsDefPrice(code){const p=P[code];if(!p)return 0;", "function bsDefPrice(code){const p=P[code];if(!p)return 0;if(BS.type==='buy')return kpCn.buyPrice(BS.br,code);"],
    ["${brPriced(t)||t==='pick'?`<label class=\"f\" for=\"bs-p\">Khách hàng</label>", "${t==='buy'?kpCn.buyHead(BS):brPriced(t)||t==='pick'?`<label class=\"f\" for=\"bs-p\">Khách hàng</label>"],
    ["<label class=\"f\" for=\"bs-pd\">${t==='out'?", "<label class=\"f\" for=\"bs-pd\">${t==='buy'?'Trả nhà cung cấp ngay':t==='out'?"],
    ["placeholder=\"${t==='out'?'Để trống: khách lẻ", "placeholder=\"${t==='buy'?'Để trống: ghi nợ hết':t==='out'?'Để trống: khách lẻ"],
    ["if('bspick' in d){const r=await pickPartner('customer',BS.partner,{br:BS.br});", "if('cnsup' in d){const r=await kpCn.pickSup(BS.sup);if(r&&BS){BS.sup=r.id;BS.supName=r.name;sheetDirty=true;bsKeep()}return}if('bspick' in d){const r=await pickPartner('customer',BS.partner,{br:BS.br});"],
    ["if(t==='wsh'&&!MU[BS.unit])return toast('Chọn xưởng nhận hàng');", "if(t==='wsh'&&!MU[BS.unit])return toast('Chọn xưởng nhận hàng');if(t==='buy'&&!BS.sup)return toast('Chọn nhà cung cấp trước');"],
    ["if(t!=='ret'&&t!=='xin'&&t!=='pick'){const old=BS.edit?", "if(t!=='ret'&&t!=='xin'&&t!=='pick'&&t!=='buy'){const old=BS.edit?"],
    ["if(t==='ret'&&paid==null)paid=BS.partner?0:T;", "if(t==='ret'&&paid==null)paid=BS.partner?0:T;if(t==='buy'){paid=paid||0;if(paid>T)return toast('Số tiền trả lớn hơn tiền hàng '+money(T)+'. Sửa lại số tiền trả.',5000)}"],
    ["${dst}${brPriced(t)?' · '+esc(BS.partner?", "${dst}${t==='buy'?' · '+esc(BS.supName):brPriced(t)?' · '+esc(BS.partner?"],
    ["<span>${t==='out'?'Khách trả ngay':'Shop hoàn tiền'} (", "<span>${t==='buy'?'Trả nhà cung cấp ngay':t==='out'?'Khách trả ngay':'Shop hoàn tiền'} ("],
    [":brPriced(t)&&T-paid>0&&t==='out'?", ":t==='buy'?`<div class=\"note\" style=\"margin-top:8px\">${T-paid>0?'Còn nợ '+esc(BS.supName)+' <b>'+money(T-paid)+'</b>':'Đã trả đủ nhà cung cấp'}. Hàng vào thẳng tồn chi nhánh.</div>`:brPriced(t)&&T-paid>0&&t==='out'?"],
    ["if(t==='pick')return kpCn.savePick(BS,L);", "if(t==='pick')return kpCn.savePick(BS,L);if(t==='buy')return kpCn.saveBuy(BS,L,paid);"],
    ["${esc(BRSH[m.type]||'')} · ${bQty(m)} cái${m.partner?", "${esc(m.buy?'Nhập NCC':BRSH[m.type]||'')} · ${bQty(m)} cái${m.supName?' · '+esc(m.supName):''}${m.partner?"],
    ["<div><b>${x.inQ}</b><span>nhận từ kho tổng</span></div>", "<div><b>${x.inQ}</b><span>nhập vào (kho tổng, nhà cung cấp)</span></div>"],
    ["function editOrder(id){const m=MV.find(x=>x.id===id);if(!m||m.type==='adj')return;", "function editOrder(id){const m=MV.find(x=>x.id===id);if(!m||m.type==='adj')return;if(m.toBr)return brDoc(id);"],
    ["const m=MV.find(x=>x.id===t.dataset.undo);if(!m)return;", "const m=MV.find(x=>x.id===t.dataset.undo);if(!m)return;if(m.toBr)return brDoc(m.id);"],
  ],
  // CR-035: lệnh AI "thêm nhân viên…" tìm ô nhập của màn Nhân viên cũ; màn mới (kamy-tai-khoan.js) không có ô đó.
  ai_nhan_vien: [["if(!await nav('nhanvien'))return;await renderStaff();\n", "if(!await nav('nhanvien'))return;await renderStaff();if(!$('#ivE'))return toast('Tạo tài khoản, đổi vai trò, khóa tài khoản ngay ở màn Nhân viên này.',5000);\n"]],
  // CR-043: nút ở màn chi nhánh theo đúng quyền như cửa hàng chính (server: rightcheck.mjs); form phiếu chi nhánh có thanh loại phiếu và menu. Đặt sau nhap_chi_nhanh.
  chi_nhanh_quyen: [
    ["canType('out')&&['ret','↩️ Khách trả (hoàn trả)']", "canType('ret')&&['ret','↩️ Khách trả (hoàn trả)']"],
    [":type==='buy'?R('b_in'):brOK()))return toast('Bạn chưa được cấp quyền mục này');", ":type==='buy'?R('b_in'):type==='ret'?canType('ret'):brOK()))return toast('Bạn chưa được cấp quyền mục này');if(pre.edit&&type!=='pick'&&!R('o_edit'))return noPerm();"],
    ["${can&&!del&&ed?'<button class=\"btn g\" data-bded>", "${can&&!del&&ed&&R('o_edit')?'<button class=\"btn g\" data-bded>"],
    ["${can?(del?'<button class=\"btn\" data-bdrs>", "${can&&R('o_cancel')?(del?'<button class=\"btn\" data-bdrs>"],
    ["async function brDel(m){", "async function brDel(m){if(!R('o_cancel'))return noPerm();"],
    ["async function brRestore(m){", "async function brRestore(m){if(!R('o_cancel'))return noPerm();"],
    ["${canType('out')?`<div><button class=\"btn g s\" data-bydel=", "${R('y_del')?`<div><button class=\"btn g s\" data-bydel="],
    ["${canType('out')?'<button class=\"btn\" data-bcol>💵 Thu nợ</button><button", "${R('k_pay')?'<button class=\"btn\" data-bcol>💵 Thu nợ</button>':''}${canType('out')?'<button"],
    ["function brCollect(id,pid,pre){", "function brCollect(id,pid,pre){if(!R('k_pay'))return noPerm();"],
    ["catch{}\n bsDrawLines();\n $('#bsq').addEventListener(", "catch{}\n bsDrawLines();if(window.kpCn)kpCn.form(BS);\n $('#bsq').addEventListener("],
    ["window.KPCNA={get BRT(){return BRT}", "window.KPCNA={brAct:i=>brAct(i),brCust:i=>brCust(i),get BRT(){return BRT}"],
  ],
  // CR-018: đối chiếu thừa, thiếu lúc hoàn thiện nhập kho (doichieu.mjs, kamy-doichieu.js). Phiếu mới có dòng thiếu, thừa mang dcw: 1; hàng ghi Mất nằm ở lost của phiếu:
  // không vào kho chờ thanh lý, phần không ai đền là hao hụt (R.lost). Khoản đền của bảng đối chiếu trừ vào đúng mã, màu. vc: giá vốn mỗi cái của hàng tìm thấy lại (= tiền đền đã hoàn).
  // Ô "Trừ đền" của app chỉ còn ở các công đoạn giữa. Đặt sau hong_xuong_cho_tl, don_giao.
  doi_chieu: [
    ["get RGR(){return RGR},", "get RGR(){return RGR},viewMDoc:d=>viewMDoc(d),"],
    ["...(EXA.length?{extra:EXA}:{})},MN,BC);", "...(EXA.length?{extra:EXA}:{}),...(window.kpDc&&t==='ht'&&op==='out'&&(lq>0||EXA.length)?{dcw:1}:{})},MN,BC);"],
    ["try{if(EXA.length)await mExtraSlip(ok,EXA,src,t)}catch{}if(lq>0)matLossAsk(", "try{if(EXA.length)await mExtraSlip(ok,EXA,src,t)}catch{}try{if(t==='ht'&&window.kpDc)await kpDc.after(ok)}catch{}if(lq>0)matLossAsk("],
    ["const st=MU[PRD.src].stage;const L=(mCollect().L||[]).filter(l=>l.to==='LOSS');", "const st=MU[PRD.src].stage;if(st==='ht'&&window.kpDc){PEN=null;return}const L=(mCollect().L||[]).filter(l=>l.to==='LOSS');"],
    ["if(l.to==='LOSS'){const k=l.code+'|'+l.color;o[k]=(o[k]||0)+(+l.qty||0)}}return o}", "if(l.to==='LOSS'){const k=l.code+'|'+l.color;o[k]=(o[k]||0)+(+l.qty||0)}for(const l of d.lost||[]){const k=l.code+'|'+l.color;o[k]=(o[k]||0)-(+l.qty||0)}}return o}"],
    ["if(d.from){const t=take(P_(d.from,k),q);", "if(d.dc&&l.vc!=null)base=q*(+l.vc||0);else if(d.from){const t=take(P_(d.from,k),q);"],
    ["let pn=0;try{pn=MPY.filter(y=>y&&y.kind==='pen'&&y.prod===d.id).reduce((a,y)=>a+(+y.amount||0),0)}catch{}const B=HL.reduce((a,h)=>a+(+h.b||0),0);for(const h of HL)DV.push({at:+d.at||0,k:h.k,q:h.q,c:Math.max(0,(+h.b||0)-(B>0?pn*(+h.b||0)/B:0))/h.q})}",
     "let ps=[];try{ps=MPY.filter(y=>y&&y.kind==='pen'&&y.prod===d.id)}catch{}const pn=ps.filter(y=>!y.dc).reduce((a,y)=>a+(+y.amount||0),0);const pk=(k,m)=>ps.filter(y=>y.dc&&!!y.mat===m&&K(y.code,y.color)===k).reduce((a,y)=>a+(+y.amount||0),0);const B=HL.reduce((a,h)=>a+(+h.b||0),0);const G={};for(const h of HL){const g=G[h.k]=G[h.k]||{q:0,b:0};g.q+=h.q;g.b+=+h.b||0}for(const [k,g] of Object.entries(G)){const m=Math.min(g.q,(d.lost||[]).reduce((a,l)=>a+(K(l.code,l.color)===k?+l.qty||0:0),0)),v=g.b-(B>0?pn*g.b/B:0),h=g.q-m;if(m>0){R.lost=R.lost||{};R.lost[d.id]=(R.lost[d.id]||0)+Math.max(0,v*m/g.q-pk(k,true))}if(h>0)DV.push({at:+d.at||0,k,q:h,c:Math.max(0,v*h/g.q-pk(k,false))/h})}}"],
    ["if(st==='ht'&&(()=>{try{return !rcBuild().err}catch{return false}})())continue;", "if(st==='ht'&&(()=>{try{return !rcBuild().err}catch{return false}})()){prod+=(rcBuild().lost||{})[d.id]||0;continue}"],
    ["<div class=\"row\" style=\"margin-top:14px;justify-content:center\">${cw?'<button class=\"btn\" data-mwed>", "<div class=\"row\" style=\"margin-top:14px;justify-content:center\">${window.kpDc?kpDc.btn(d):''}${cw?'<button class=\"btn\" data-mwed>"],
    ["Bấm vào từng nơi để xem lịch sử theo ngày, tháng, năm và xuất PDF đối chiếu.</div>", "Bấm vào từng nơi để xem lịch sử theo ngày, tháng, năm và xuất PDF đối chiếu.</div>${window.kpDc?kpDc.link():''}"],
    [" <div class=\"tot\" style=\"margin-top:10px\"><span>Tiền công trong kỳ</span>", " ${window.kpDc?kpDc.unitHTML(u):''}<div class=\"tot\" style=\"margin-top:10px\"><span>Tiền công trong kỳ</span>"],
    ["<h3 style=\"margin:14px 0 6px\">💸 Khoản trừ đền (${pens.length})</h3>", "${window.kpDc?kpDc.unitHTML(id):''}<h3 style=\"margin:14px 0 6px\">💸 Khoản trừ đền (${pens.length})</h3>"],
    ["${METHOD[y.method]||''}${y.note?' · '+esc(y.note):''}</div><div class=\"sb\">${when(y.at)}</div></div><b class=\"money neg\">−${money(y.amount)}</b>", "${METHOD[y.method]||''}${y.note?' · '+esc(y.note):''}</div><div class=\"sb\">${when(y.at)}</div></div><b class=\"money neg\">${+y.amount<0?'+':'−'}${money(Math.abs(+y.amount||0))}</b>"],
    ["const BK_COLS=['transfers','delis',", "const BK_COLS=['transfers','recons','delis',"],
  ],
  // CR-011: chọn người cắt ngay ở hộp lưu phiếu cắt (kpCatTo ở kamy-tai-khoan.js), lưu xong về Bàn giao; trang /viec/cat của người cắt (kamy-cat.js).
  cat_vai: [
    [" <label class=\"f\" for=\"co-n\">Ghi chú cho người cắt</label>", " ${!k&&window.kpCatBox?kpCatBox():''}<label class=\"f\" for=\"co-n\">Ghi chú cho người cắt</label>"],
    ["if('cook' in b.dataset){b.disabled=true;", "if('cook' in b.dataset){const kpT=!k&&window.kpCatTo?kpCatTo():'me';if(!kpT)return toast('Chọn người cắt để lưu phiếu',4500);b.disabled=true;"],
    ["hist:slH(null,'Tạo phiếu',tq+' cái')};await ref.set(x);nid=ref.id;", "hist:slH(null,'Tạo phiếu',tq+' cái')};await ref.set(window.kpCatTo?{...x,catTo:kpT}:x);nid=ref.id;"],
    ["setTimeout(()=>coView(nid),300)}catch(err){b.disabled=false;b.textContent='Lưu';toast(writeErr(err))}", "if(k||!pv.chat)setTimeout(()=>coView(nid),300);else show('chat')}catch(err){b.disabled=false;b.textContent='Lưu phiếu cắt hàng';toast(writeErr(err))}"],
    [" if(r&&F){fabBomSave(F,BC).catch(()=>{});if(F.lp)", " if(r&&F){const kpb=fabBomSave(F,BC).catch(()=>{});if(window.KPCUT)await kpb;if(F.lp)"],
    ["const ch=FLEFT;FLEFT=null;if(ch)setTimeout(()=>fabLeftApply(LL,codes,r,ch),800);", "const ch=FLEFT;FLEFT=null;if(window.KPCUT)KPCUT.wait=()=>fabLeftApply(LL,codes,r,ch||'keep');else if(ch)setTimeout(()=>fabLeftApply(LL,codes,r,ch),800);"],
    ["{const _fw=fabWriteOff;fabWriteOff=function(f,key,q,reason,extra={}){if(FLWHY", "if(window.KPCUT){window.KPCATA={reset:()=>mReset(),coEdit:(k,c)=>coEdit(k,c),fabSel:()=>fabSel(),fabAct:f=>fabAct(f),lines:()=>fabLinesNow(),left:()=>FLEFT};const _kc=mSaveDoc;mSaveDoc=function(){return KPCUT.save(()=>_kc.apply(this,arguments))}}\n{const _fw=fabWriteOff;fabWriteOff=function(f,key,q,reason,extra={}){if(FLWHY"],
  ],
  // CR-011: người cắt không thấy giá vải, tiền vải.
  cat_an_gia: [
    ["<div class=\"hint\" style=\"margin:0\">Giá 1 m ≈ <b>${money(m.price)}</b> · còn <b>", "<div class=\"hint\" style=\"margin:0\">${window.KPCUT?'':`Giá 1 m ≈ <b>${money(m.price)}</b> · `}còn <b>"],
    ["per>0?`≈ <b>${money(per*p)}</b> / sp${n?` · ${n} cái", "per>0?`${window.KPCUT?'':`≈ <b>${money(per*p)}</b> / sp`}${n?` · ${n} cái"],
    [" m</b> ≈ ${money(TC)} · còn ", " m</b>${window.KPCUT?'':' ≈ '+money(TC)} · còn "],
    ["s.innerHTML=`<b>Tiền vải 1 sản phẩm:</b> ${", "s.innerHTML=window.KPCUT?'':`<b>Tiền vải 1 sản phẩm:</b> ${"],
    ["<small>${money(m.price)}/m</small>", "<small>${window.KPCUT?'còn '+fq(Math.round((+m.stock||0)*100)/100)+' m':money(m.price)+'/m'}</small>"],
    [" m/sp ≈ ${money(p*b.price)}/sp`", " m/sp${window.KPCUT?'':' ≈ '+money(p*b.price)+'/sp'}`"],
    [" · tiền vải ≈ <b>${money(Math.round((nr?b.t:b.need)*b.price))}</b></div></div>`", "${window.KPCUT?'':` · tiền vải ≈ <b>${money(Math.round((nr?b.t:b.need)*b.price))}</b>`}</div></div>`"],
  ],
  // CR-044: nút mở thẳng màn hình khi gõ tên, mã, việc cần làm ở Hỏi AI và Bàn giao (kamy-timnhanh.js, luật ở timnhanh.mjs)
  tim_nhanh: [
    ["window.salAI=salAI;", "window.salAI=salAI;window.KPTN={get pv(){return pv},get full(){return full},get MV(){return MV},get CO(){return CO},get PK(){return PK},get BM(){return BM},show:v=>show(v),setType:t=>setType(t),viewOk:v=>viewOk(v),canType:t=>canType(t),hgoUpd:()=>hgoUpd(),fabCan:()=>fabCan(),brOK:()=>brOK(),brAct:i=>brAct(i),exGo:(r,n)=>exGo(r,n),dbList:x=>dbList(x),debtUnit:i=>debtUnit(i),mUnitView:i=>mUnitView(i),supView:i=>supView(i),matView:i=>matView(i),fabView:i=>fabView(i),fabHub:t=>fabHub(t),fabForm:i=>fabForm(i),fabCount:()=>fabCount(),fabXOut:()=>fabXOut(),openPartner:(i,t)=>openPartner(i,t),brPartner:(b,i)=>brPartner(b,i),viewOrder:i=>viewOrder(i),viewPick:k=>viewPick(k),salAI:r=>salAI(r),openSettings:()=>openSettings(),openGuide:()=>openGuide(),ntHist:()=>ntHist(),renderChat:()=>renderChat(),dmgView:()=>dmgView(),cutView:()=>cutView(),matHist:c=>matHist(c),tqView:()=>tqView(),noCu:()=>ndTypes().length,quyOk:()=>R('y_fund')&&R('i_view')&&R('r_profit')&&pv.reports&&pv.partners};"],
    ["if(!sample)return toast('AI chưa sẵn sàng trên máy này. Mở ❓", "{const z=t&&!AT.length&&window.kpTn?kpTn.send(t,!!sample&&!sample.off):null;if(z){i.value='';CH.push({r:'user',t,at:Date.now()},{r:'assistant',t:z.t,kt:z.kt,go:z.go,at:Date.now()});chSave();chatRender();me_el();return}}if(!sample)return toast('AI chưa sẵn sàng trên máy này. Mở ❓"],
    ["tourBtns(m.go):''}<button class=\"md\" data-cdel", "tourBtns(m.go):''}${m.r!=='user'&&m.kt&&window.kpTn?kpTn.btns(m.kt):''}<button class=\"md\" data-cdel"],
    [">Mở phiếu sắp hàng</button>`:''}<div class=\"cf\">", ">Mở phiếu sắp hàng</button>`:window.kpTn?kpTn.msg(m.text):''}<div class=\"cf\">"],
    ["placeholder='Hỏi cách dùng phần mềm…'", "placeholder='Gõ tên, mã, việc cần làm…'"],
  ],
  // CR-046: sửa mã vải chưa có số lượng đủ ô như lúc tạo; mã sai định dạng không báo nhầm là mất mạng
  sua_ma_vai: [
    ["Sửa mã vải ${esc(m.code)}</h2><label class=\"f\" for=\"fin\">", "Sửa mã vải ${esc(m.code)}</h2>${window.kpMv?kpMv.full(id):''}<label class=\"f\" for=\"fin\">"],
    ["scrapM:qtyIn($('#fisc').value)||0};await db.doc('mats/'+id).update(up);", "scrapM:qtyIn($('#fisc').value)||0};if(window.kpMv){const r=await kpMv.fullSave(id,up,writeErr);if(r===''){b.disabled=false;b.textContent='Lưu';return}if(r){sheetDirty=false;toast('Đã lưu mã vải');try{renderInv()}catch{}return fabView(r)}}await db.doc('mats/'+id).update(up);"],
  ],
  huong_dan_sl_tong: [
    ["Màu đang ở SL tổng thì các ô size bị khóa (xám). Màu đã chia size thì ô SL tổng bị khóa. Màu chưa có hàng: gõ bên nào thì bên kia khóa lại.", "Màn bán, nhập hàng luôn hiện đủ các ô size để gõ. Màu chưa chia size thì số gõ vào size nào cũng trừ, cộng ở SL tổng. Màu đã chia size thì trừ, cộng đúng size đó."],
    ["steps(['Gõ số lượng vào ô <b>SL tổng</b> của màu đó (VD bán 30 cái 7615 Đen).','Các ô size của màu đó bị khóa, không ghi theo size được.','Một phiếu cũng không được ghi cùng lúc cả size và SL tổng cho cùng một màu.'])", "steps(['Gõ số lượng vào từng size như bình thường (VD bán 7615 Đen: M 10, L 20), hoặc gõ vào ô <b>SL tổng</b> nếu không cần ghi size.','Phiếu và hóa đơn ghi đúng size đã gõ, còn kho trừ hết ở ô <b>SL tổng</b>.','Sau này muốn quản lý theo size thì vào <b>Sửa số tồn</b> chia ra từng size.'])"],
    ["chỉ hiện ô đang có hàng cho dễ nhìn: màu chưa chia size chỉ hiện ô <b>SL tổng</b>, màu đã chia size chỉ hiện các size còn số. Size hết hàng được ẩn, màu hết sạch ghi <b>hết hàng</b>. Màn nhập hàng vẫn hiện đủ ô.", "luôn hiện đủ mọi màu, mọi size, mỗi ô có nút − và +. Cột <b>SL tổng</b> luôn hiện: gõ theo size thì ô này tự cộng và khóa lại; màu chưa chia size gõ thẳng vào ô này thì các size khóa lại."],
    ["Màu chưa chia size: gõ vào cột <b>SL tổng</b>, các ô size bị khóa. Màu đã chia size thì ô SL tổng bị khóa (xem mục Số lượng tổng).", "Màu chưa chia size vẫn gõ theo size được, kho trừ ở <b>SL tổng</b> (xem mục Số lượng tổng)."],
  ],
  bao_sai_dinh_dang: [
    [":'Chưa lưu được do mạng chập chờn hoặc lỗi tạm thời.", ":c==='invalid-argument'?'Chưa lưu được: có ô ghi sai định dạng (mã, tên có ký tự lạ, hoặc số không đúng). Xem lại các ô vừa điền rồi lưu lại.':'Chưa lưu được do mạng chập chờn hoặc lỗi tạm thời."],
  ],
  // CR-047: màn bán, nhập luôn hiện đủ màu, size. Màu đang ở SL tổng thì ghi theo size, kho trừ, cộng vào SL tổng:
  // z0 ở nơi lập phiếu, z1 ở nơi nhận hàng (khách trả ở chi nhánh). Luật giống local/sltong.mjs của server. Đặt cuối.
  sl_tong: [
    ["function zClr(L){for(const l of L||[])if('z0' in l)l.z0=undefined,Reflect.deleteProperty(l,'z0');return L}", "function zClr(L){for(const l of L||[])for(const f of ['z0','z1'])if(f in l)Reflect.deleteProperty(l,f);return L}\nfunction zMd(code,color,have){const p=P[code];if(!p)return 's';for(const z of p.sizes||[])if(+have(code,K(color,z)))return 's';return +have(code,K(color,''))?'t':''}\nfunction zPut(L,f,have,was){for(const l of L||[]){if(!l.size||!(+l.qty>0))continue;const m=zMd(l.code,l.color,have);if(m==='t'||(!m&&(was||[]).some(o=>o.code===l.code&&o.color===l.color&&+o[f]>0)))l[f]=+l.qty}return L}\nfunction zShort(L,src,old){const C={},H={},add=(o,l,q)=>{const z=Math.min(q,Math.max(0,+l.z0||0));for(const [s,v] of [[l.size,q-z],['',z]])if(v){const k=JSON.stringify([l.code,l.color,s]);o[k]=(o[k]||0)+v}};for(const l of L)add(C,l,+l.qty||0);if(old&&brSg(old)<0)for(const l of old.lines||[])add(H,l,+l.qty||0);const out=[];for(const [k,q] of Object.entries(C)){const [c,co,s]=JSON.parse(k),h=(+(src[c]||{})[K(co,s)]||0)+(H[k]||0);if(q>h)out.push(`${c} ${co} ${szL(s)} còn ${h}, ghi ${q}`)}return out}"],
    ["function zPlanCore(L,have){", "function zPlanCore(L,have,was){"],
    [" /* 16/12: không còn tự lấy từ SL tổng; mỗi màu chỉ ở ô tổng HOẶC ở size (z0 chỉ còn trên phiếu cũ) */\n return L}", " return zPut(L,'z0',have,was)}"],
    ["function zPlan(L,type,old){if(!(type==='out'||type==='rets'))return zClr(L);", "function zPlan(L,type,old){"],
    ["(+(P[c]?.stock||{})[k]||0)+(off[c+'|'+k]||0))}\n/* ô nhập trên phiếu", "(+(P[c]?.stock||{})[k]||0)+(off[c+'|'+k]||0),old?.lines)}\n/* ô nhập trên phiếu"],
    ["(+(src[c]||{})[k]||0)+(off[c+'|'+k]||0))}else zClr(L)}catch{}return L}}", "(+(src[c]||{})[k]||0)+(off[c+'|'+k]||0),old?.lines)}else{zClr(L);if(t==='ret'&&BS.br){const S=brStock(BS.br),old=BS.edit?BM.find(m=>m.id===BS.edit):null,off={};if(old&&brSg(old)>0)for(const l of old.lines||[]){const q=+l.qty||0,z=Math.min(q,Math.max(0,+l.z1||0));for(const [s,v] of [[l.size,q-z],['',z]]){const k=l.code+'|'+K(l.color,s);off[k]=(off[k]||0)+v}}zPut(L,'z1',(c,k)=>(+(S[c]||{})[k]||0)-(off[c+'|'+k]||0),old?.lines)}}}catch{}return L}}"],
    ["z=s<0?Math.min(Math.max(q,0),Math.max(0,+l.z0||0)):0;const k=K(l.color,l.size);c[k]=(c[k]||0)+s*(q-z);", "z=Math.min(Math.max(q,0),Math.max(0,+(s<0?l.z0:l.z1)||0));const k=K(l.color,l.size);c[k]=(c[k]||0)+s*(q-z);"],
    // kiểm tồn: dòng tính vào SL tổng thì so với SL tổng
    ["const have=(+(p.stock||{})[K(r.color,r.size)]||0)+(off[k]||0);\n", "const zs=z0&&z0>=r.qty?'':r.size,kz=r.code+'|'+K(r.color,zs),have=(+(p.stock||{})[K(r.color,zs)]||0)+(off[kz]||0);\n"],
    ["if(type==='out'&&need[k]>have)return `⚠ Vượt tồn: ${r.code} ${r.color} ${szL(r.size)} còn ${have}, bán ${need[k]} → kho sẽ âm ${need[k]-have}`;", "if(type==='out'&&need[kz]>have)return `⚠ Vượt tồn: ${r.code} ${r.color} ${szL(zs)} còn ${have}, bán ${need[kz]} → kho sẽ âm ${need[kz]-have}`;"],
    ["if(type==='rets'&&need[k]>have)return `Chỉ còn ${Math.max(0,have)} cái ${r.color} ${szL(r.size)}`;", "if(type==='rets'&&need[kz]>have)return `Chỉ còn ${Math.max(0,have)} cái ${r.color} ${szL(zs)}`;"],
    ["if(old&&dn>0&&have+need[k]<0)", "if(old&&dn>0&&have+need[kz]<0)"],
    ["for(const l of L){const k=K(l.color,l.size);let have=+(src[l.code]||{})[k]||0;if(old)for(const o of old.lines||[])if(o.code===l.code&&o.color===l.color&&o.size===l.size)have+=(+o.qty||0)*(-brSg(old));const need=l.size===''?L.filter(x=>x.code===l.code&&x.color===l.color).reduce((a,x)=>a+(x.size===''?x.qty:Math.max(0,+x.z0||0)),0):L.filter(x=>x.code===l.code&&x.color===l.color&&x.size===l.size).reduce((a,x)=>a+x.qty-Math.max(0,+x.z0||0),0);if(need>have&&!short.some(s=>s.startsWith(l.code+' '+l.color+' '+szL(l.size))))short.push(`${l.code} ${l.color} ${szL(l.size)} còn ${have}, ghi ${need}`)}}\n", "short.push(...zShort(L,src,old))}\n"],
    // bảng nhập số
    ["markOver=function(){const on=PT==='out'||PT==='pick'||PT==='rets';const rows=new Set($$('#plines input[data-have]').map(i=>i.closest('tr')));\n for(const tr of rows){if(!tr)continue;const ins=[...tr.querySelectorAll('input[data-have]')];let B=0;\n  for(const i of ins){const h=+i.dataset.have||0,v=+i.value||0;let o=false,tk=0;if(on){if('tz' in i.dataset)o=v>h;else{const sh=Math.max(0,v-Math.max(0,h));tk=Math.min(sh,Math.max(0,B));B-=tk;o=sh-tk>0}}\n   i.classList.toggle('over',o);const sm=i.closest('td')?.querySelector('small');if(sm)sm.textContent=o?`còn ${h} ⚠ vượt ${v-h-tk}`:tk?`còn ${h} · lấy ${tk} từ SL tổng`:`còn ${h}`}}};\n", "function zRows(sel,on){for(const tr of new Set($$(sel).map(i=>i.closest('tr')))){if(!tr)continue;const ins=[...tr.querySelectorAll('input')],tz=ins.find(i=>'tz' in i.dataset),sz=ins.filter(i=>i!==tz),hs=sz.some(i=>zHave(i)),ht=tz?zHave(tz):0,t=!hs&&!!ht,sum=ins.reduce((a,i)=>a+(+i.value||0),0);for(const i of ins){const v=+i.value||0,h=t?ht:zHave(i),n=t?sum:v,o=on&&v>0&&n>h;i.classList.toggle('over',o);const sm=i.closest('td')?.querySelector('small'),s=t&&i!==tz?(o?'⚠ vượt':'tính ở tổng'):on&&n>h?`còn ${h}, vượt ${n-h}`:`còn ${h}`;if(sm&&sm.textContent!==s)sm.textContent=s}}}\nmarkOver=function(){zRows('#plines input[data-have]',PT==='out'||PT==='pick'||PT==='rets')};\n"],
    ["bsOver=function(){if(!BS)return;const on=BS.type!=='ret'&&BS.type!=='xin';const rows=new Set($$('#bsl input[data-bq]').map(i=>i.closest('tr')));\n for(const tr of rows){if(!tr)continue;const ins=[...tr.querySelectorAll('input[data-bq]')];const H=i=>{const sm=i.closest('td')?.querySelector('small');if(!sm)return 0;if(sm.dataset.h==null)sm.dataset.h=(sm.textContent.match(/-?\\d+/)||['0'])[0];return +sm.dataset.h||0};\n  let B=0;\n  for(const i of ins){const h=H(i),v=+i.value||0;let o=false,tk=0;if(on){if('tz' in i.dataset)o=v>h;else{const sh=Math.max(0,v-Math.max(0,h));tk=Math.min(sh,Math.max(0,B));B-=tk;o=sh-tk>0}}\n   i.classList.toggle('over',o);const sm=i.closest('td')?.querySelector('small');if(sm)sm.textContent=o?`còn ${h} ⚠ vượt ${v-h-tk}`:tk?`còn ${h} · lấy ${tk} từ SL tổng`:`còn ${h}`}}};\n", "bsOver=function(){if(BS)zRows('#bsl input[data-bq]',['out','in','back','wsh','xout','pick'].includes(BS.type))};\n"],
    ["function zMixErr(lines,stOf){", "function zMixErr(lines,stOf,strict){"],
    ["if(x.S&&x.T)return{", "if(x.S&&x.T&&(strict||m!=='t'))return{"],
    ["if(m==='t'&&x.S)return{", "if(strict&&m==='t'&&x.S)return{"],
    ["zMixErr(KL,c=>P[c]?.stock||{})", "zMixErr(KL,c=>P[c]?.stock||{},1)"],
    ["const e=zMixErr(L,c=>P[c]?.stock||{});if(e)return toast(e.t,8000)}", "const e=zMixErr(L,c=>P[c]?.stock||{},1);if(e)return toast(e.t,8000)}"],
    ["const e=zMixErr(L,c=>bs[c]||{});if(e)return toast(brName(br)", "const e=zMixErr(L,c=>bs[c]||{},1);if(e)return toast(brName(br)"],
    // không xóa, không khóa số đã điền sẵn (duyệt phiếu sắp hàng bị mất số)
    ["const L=(arr,on,msg)=>{for(const i of arr){if(on&&i.value&&!(hS&&hT)){", "const F=box.matches('#plines tr,#bsl tr');if(F){for(const [a,on,msg] of [[sz,m==='t'&&!hT,'Màu này đang ghi ở SL tổng'],[tz,m==='s','Màu này đã chia size']])for(const i of a){const off=on&&!(+i.value>0);if(i.disabled!==off)i.disabled=off;i.classList.toggle('zlk',off);i.title=off?msg:''}box.classList.toggle('zmix',hS&&hT);return}\n const L=(arr,on,msg)=>{for(const i of arr){if(on&&i.value&&!(hS&&hT)){"],
    ["['out','in','back','wsh','xout'].includes(BS.type))o.push(bl);return o}", "['out','in','back','wsh','xout','pick'].includes(BS.type))o.push(bl);return o}"],
    ["const show=!i.classList.contains('zlk')&&(h!==0||v>0);", "const dash=x=>x&&(x.dataset.s==='—'||/__—$/.test(x.dataset.k||'')),noz=[...tr.querySelectorAll('input')].some(dash);const show='tz' in i.dataset?noz||(!i.classList.contains('zlk')&&(h!==0||v>0)):!dash(i)||h!==0||v>0;"],
    // tồn đổi ở máy khác thì chỉ cập nhật số còn, không vẽ lại ô đang gõ
    [" $('#plines').innerHTML=PL.filter(c=>P[c]).map(c=>{", " const sig=PT+JSON.stringify(PL.filter(c=>P[c]).map(c=>{const p=P[c];return[c,p.name,p.colors,p.sizes,p.imageId,p.images]}));if(PL.length&&$('#plines').kpSig===sig&&$('#plines .card')){$$('#plines input[data-have]').forEach(i=>{i.dataset.have=+(P[i.dataset.code]?.stock||{})[K(i.dataset.c,i.dataset.s)]||0});$$('#plines .card').forEach(x=>{const p=P[x.querySelector('[data-rm]')?.dataset.rm],e=x.querySelector('.hint');if(p&&e)e.textContent=`${p.name||''} · còn ${total(p)}`});$('#psave').disabled=false;markOver();return zLkSoon()}$('#plines').kpSig=sig;\n $('#plines').innerHTML=PL.filter(c=>P[c]).map(c=>{"],
  ],
  // CR-045: chọn vải, định mức ngay ở form tạo mã (local/kamy-vaima.js, luật local/vaima.mjs). Vải khai lưu ở bom.vkh, chỉ tính vào giá vốn khi mã chưa có phiếu cắt thật.
  vai_tao_ma: [
    ["FR0=JSON.stringify(fRateRead());if(window.kpCd)kpCd.form(code)}", "FR0=JSON.stringify(fRateRead());if(window.kpCd)kpCd.form(code);try{window.kpVk&&kpVk.draw(code,{inv:INV_FULL,cols:()=>fCol.filter(c=>c.name.trim()).map(c=>({k:frK(c),name:c.name.trim(),orig:c.orig})),redraw:()=>fRateGiat(),rates:()=>fRateRead(),mats:()=>fMatRead(),cost:(c,b)=>costOf(c,b),touch:()=>{fDirty=true}})}catch{}}"],
    ["return `<td><input class=\"in${frDiff(v,cm[st])?' frdiff':''}\"", "return `<td>${st==='cat'&&window.kpVk?kpVk.cell(k):''}<input class=\"in${frDiff(v,cm[st])?' frdiff':''}\""],
    ["const FM=(()=>{try{return fMatRead()}catch{return null}})();", "const FM=(()=>{try{return fMatRead()}catch{return null}})();const FVK=(()=>{try{return window.kpVk?kpVk.take():null}catch{return null}})();"],
    ["try{await fMatSave(code,FMold,FM)}catch(err){toast('Chưa lưu được nguyên vật liệu: '+writeErr(err),5000)}", "try{await fMatSave(code,FMold,FM)}catch(err){toast('Chưa lưu được nguyên vật liệu: '+writeErr(err),5000)}\n  try{if(FVK)await kpVk.save(code,FVK,FMold)}catch(err){toast('Chưa lưu được vải của mã: '+writeErr(err),5000)}"],
    ["r.ft=fc?Math.round(fc.v):0;r.fab=fc;r.total=Math.round(r.mt+r.wt+r.ot+r.ft);return r}}", "r.ft=fc?Math.round(fc.v):0;r.fab=fc;r.total=Math.round(r.mt+r.wt+r.ot+r.ft);return r}}\n{const _kc=costOf;costOf=function(code,b){const r=_kc.apply(this,arguments);return window.kpVk?kpVk.cost(code,b,r,SORD):r}}"],
    ["return x?qtyIn(x.qty):0}\nfunction fabPerOf", "return (b.some(y=>y.mat===f)?0:window.kpVk?.per(code,f))||(x?qtyIn(x.qty):0)}\nfunction fabPerOf"],
    ["return c?Math.max(0,(c.total||0)-(c.ft||0)):0}catch{return 0}}", "return c?Math.max(0,(c.total||0)-(c.ft||0)-(c.kh||0)):0}catch{return 0}}"],
    ["const X={mats:(b0?.mats||[])", "const X={kpw:1,mats:(b0?.mats||[])"],
    ["const doc={mats,wage:w,other:numIn(X.other)", "const doc={...(b0?.vkh?{vkh:b0.vkh}:{}),mats,wage:w,other:numIn(X.other)"],
    ["<span>Nguyên vật liệu</span><b class=\"money\">${money(c.mt)}</b>", "${c.kh?`<span>Vải (định mức lúc tạo mã)</span><b class=\"money\">${money(c.kh)}</b>`:''}<span>Nguyên vật liệu</span><b class=\"money\">${money(c.mt-(c.kh||0))}</b>"],
    ["'NVL <b>'+money(c.mt)+'</b>'", "c.kh?'Vải <b>'+money(c.kh)+'</b>':'','NVL <b>'+money(c.mt-(c.kh||0))+'</b>'"],
  ],
  // CR-074: nút Xuất Excel đi qua exportPdf (kamy-excel.js); số điện thoại, dãy số dài (mã vạch, tài khoản) giữ nguyên chữ, không thành số
  xuat_excel: [
    ["async function exportPdf(src,title,sub,fbase){", "async function exportPdf(src,title,sub,fbase){if(window.kpXls&&kpXls.on())return kpXls.xuat(src,title,fbase);"],
    ["function exVal(s){s=String(s??'').replace(/\\s+/g,' ').trim();", "function exVal(s){s=String(s??'').replace(/\\s+/g,' ').trim();if(/^0\\d+$|^\\d{12,}$/.test(s))return s;"],
    // Lỗi có sẵn: "+300.000 đ" thành số âm; ô gộp cột làm lệch dòng Tổng
    ["if(isFinite(n))return m[1]?-n:n}return s}", "if(isFinite(n))return m[1]&&m[1]!=='+'?-n:n}return s}"],
    ["[...tr.cells].map(td=>exVal(td.innerText||td.textContent))", "[...tr.cells].flatMap(td=>[exVal(td.innerText||td.textContent),...Array(Math.max(0,(td.colSpan||1)-1)).fill('')])"],
    ["/* ---- mở đúng màn hình rồi trả về phần cần xuất ---- */", `window.KPXE={EXB,exVal:s=>exVal(s),exTab:t=>exTab(t),exLines:e=>exLines(e),exXlsx:(t,s)=>exXlsx(t,s),ok:()=>!!downloads,tab:()=>PRD.tab==='all'?'':PRD.tab,
maKho:()=>new Set([...$$('#list [data-open]')].map(e=>e.dataset.open).concat((KMORE.list||[]).map(p=>p.code||p))),
khach:()=>{const k=KK,K={customer:'Khách hàng',supplier:'Nhà cung cấp'},r=[['Loại','Tên','SĐT','Địa chỉ','Nơi','Ghi chú','Công nợ (+ họ nợ shop, − shop nợ họ)']];for(const [id,p] of Object.entries(PA).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'vi'))){if(!p||(K[k]&&p.kind!==k))continue;r.push([K[p.kind]||'',p.name||'',String(p.phone||''),p.address||'',p.branch?brName(p.branch):'Cửa hàng chính',p.note||'',Math.round(p.branch?brBal(p.branch,id):balance(id))])}return [{name:'Danh bạ',rows:r}]},
chat:()=>{const [f,t]=rng('ch');const r=[['Lúc','Người gửi','Nội dung']];for(const m of CM)if((m.at||0)>=f&&(m.at||0)<=t)r.push([EXD(m.at),whoN(m.by,m.byName),m.text||'']);return [{name:'Bàn giao',rows:r}]},
sap:()=>{const r=[['Ngày','Số phiếu','Khách','Trạng thái','Mã','Màu','Size','Số lượng','Ghi chú']];for(const k of PK)if(!PKF||(PKF==='done')===(k.status==='done'))for(const l of k.lines||[])r.push([EXD(k.at),ono(k.id),pkName(k),k.status==='done'?'Đã chuyển':'Chờ chuyển',l.code,l.color||'',l.size||'',+l.qty||0,k.note||'']);return [{name:'Phiếu sắp hàng',rows:r}]},
cat:()=>{const r=[['Ngày','Số phiếu','Trạng thái','Mã','Màu','Dự tính cắt','Đã cắt','Người lập','Ghi chú']];for(const k of CO){if(COF!=='all'&&k.status!==COF)continue;const m=new Map(),a=(L,i)=>{for(const l of L||[]){const x=l.code+'|'+(l.color||'');if(!m.has(x))m.set(x,[l.code,l.color||'',0,0]);m.get(x)[i]+=+l.qty||0}};a(k.lines,2);a(k.cut,3);for(const x of m.values())r.push([EXD(k.at),ono(k.id),COST[k.status]||'',...x,whoN(k.by,k.byName),k.note||''])}return [{name:'Phiếu cắt hàng',rows:r}]},
no:()=>{const r=[['Tên','SĐT','Nơi, công đoạn','Còn nợ']];for(const x of dbPeople(DBL.g))if(DBL.all||x.v>0)r.push([x.name,String(x.ph||''),String(x.sub||'').replace(/^[^\\p{L}\\p{N}]+/u,''),x.v]);return [{name:'Công nợ',rows:r}]}};
/* ---- mở đúng màn hình rồi trả về phần cần xuất ---- */`],
  ],
  // CR-050: phiếu xt của xoathu.mjs dọn sạch giá vốn ở nơi bị xóa tồn với giá trị 0 đ (không thành lỗ). Để cả khi nút đã ẩn: phiếu cũ vẫn phải tính đúng.
  xoa_thu: [
    ["if(!bm&&m.type==='adj'){const g={};", "if(m.xt){(m.lines||[]).forEach((l,i)=>{SP(bm?'B'+m.br:'M',K(l.code,l.color)).length=0;R.line[pre+i]=0});continue}\n   if(!bm&&m.type==='adj'){const g={};"],
    ["if(d.op==='dmg'){DV.push({at:+d.at||0,d});continue}", "if(d.op==='dmg'){DV.push({at:+d.at||0,d});continue}if(d.xt){for(const l of ls)P_(l.to,K(l.code,l.color)).length=0;continue}"],
    ["R.dmg[e.d.id]=v}", "R.dmg[e.d.id]=e.d.xt?0:v}"],
    ["R.D=DP;R.S=S;", "R.D=DP;R.P=pools;R.S=S;"],
    ["'before-reset':'Trước khi xóa toàn bộ',", "'before-reset':'Trước khi xóa toàn bộ','before-thu':'Trước khi xóa tồn kho, báo cáo',"],
    ["let BK=[],bkBusy=false;", "let BK=[],bkBusy=false;window.KPXT={makeBackup:k=>makeBackup(k),get SEC(){return SEC},pwSet:o=>pwSet(o),get busy(){return bkBusy},set busy(v){bkBusy=v}};"],
  ],
  // CR-052: ô giá chung cạnh mã ở màn chọn số lượng (kpGia.gc, bsBox ở kamy-gia.js), giá riêng từng màu ở phiếu chi nhánh (BS.prc). Đặt sau nhap_chi_nhanh.
  gia_chung: [
    ["function markOver(){", "window.KPGC={get type(){return PT},get partner(){return PP},get codes(){return PL},get stash(){return PSTASH},get pick(){return PICK_SRC&&PK.find(k=>k.id===PICK_SRC)||null},bsTot:()=>bsTot()};function markOver(){"],
    ["markOver=function(){zRows(", "markOver=function(){window.kpGia&&kpGia.gc();zRows("],
    [" openConfirm({type:PT,reason:$('#preason').value,partner:PP,items:lines,", " kpGia.gcApply(lines);openConfirm({type:PT,reason:$('#preason').value,partner:PP,items:lines,"],
    ["{const _st=setType;setType=function(t){if(t!=='pick')SHIP=null;return _st.apply(this,arguments)}}", "{const _st=setType;setType=function(t){if(t!=='pick')SHIP=null;const r=_st.apply(this,arguments);window.kpGia&&kpGia.gc();return r}}"],
    ["function bsDefPrice(code){", "function bsDefPrice(code,color,size){"],
    ["kpGia.unit({code,partner:BS.partner||'',br:BS.br||''})", "kpGia.unit({code,color,size,partner:BS.partner||'',br:BS.br||''})"],
    ["function bsPrice(c){return BS.pr[c]!=null?BS.pr[c]:bsDefPrice(c)}", "function bsPrice(c,co,sz){const u=kpGia.bsOwn(BS,c,co);return u!=null?u:BS.pr[c]!=null?BS.pr[c]:bsDefPrice(c,co,sz)}"],
    ["unit:brPriced(BS.type)?bsPrice(c):0", "unit:brPriced(BS.type)?bsPrice(c,co,sz):0"],
    [" if(pre.paid!=null)BS.paid=String(pre.paid);", " kpGia.bsLoad(BS,pre.lines);if(pre.paid!=null)BS.paid=String(pre.paid);"],
    ["<button class=\"btn g s\" data-bsrm=", "${brPriced(BS.type)?kpGia.bsBox(c,BS.type,bsPrice(c)):''}<button class=\"btn g s\" data-bsrm="],
    ["${bsMx(c,src[c])}${brPriced(BS.type)?`<div class=\"row\" style=\"align-items:center;gap:8px;margin-top:6px\"><label class=\"f\" style=\"margin:0\" for=\"bsp-${esc(c)}\">Giá mỗi cái</label><input id=\"bsp-${esc(c)}\" class=\"in\" data-bsp=\"${esc(c)}\" inputmode=\"numeric\" style=\"max-width:160px\" value=\"${vn(bsPrice(c))}\"></div>", "${brPriced(BS.type)?'<div class=\"hint kpgcs\" hidden></div>':''}${bsMx(c,src[c])}${brPriced(BS.type)?`${kpGia.bsMore(c,BS)}"],
    ["function bsTot(){const L=bsLines();", "function bsTot(){const L=bsLines();if(brPriced(BS.type))kpGia.bsSync(BS,L,bsPrice);"],
    ["money(q*bsPrice(c))", "money(L.filter(l=>l.code===c).reduce((a,l)=>a+l.qty*l.unit,0))"],
  ],
  // CR-051: nhập tồn đầu kỳ từ Excel (kamy-tonexcel.js), màn riêng của một chi nhánh (kpOt.openBr).
  // CR-053: tiêu hao NVL theo màu (bom.cmats) vẫn vào giá vốn khi mã đã cắt thật, không mất khi lưu màn Giá thành. Đặt sau vai_tao_ma.
  nvl_theo_mau: [
    ["U=Object.entries(BOM).filter(([,bm])=>(bm.mats||[]).some(x=>x.mat===m.id));MV_=", "U=Object.entries(BOM).filter(([,bm])=>[...(bm.mats||[]),...Object.values(bm.cmats||{}).flat()].some(x=>x?.mat===m.id));MV_="],
    ["for(const [c,bm] of U){const mats=bm.mats.map(x=>x.mat===m.id?{...x,qty:Math.round(qtyIn(x.qty)*f*1e6)/1e6}:x);await db.doc('bom/'+c).update({mats});BOM[c]={...bm,mats}}", "for(const [c,bm] of U){const fx=a=>(a||[]).map(x=>x.mat===m.id?{...x,qty:Math.round(qtyIn(x.qty)*f*1e6)/1e6}:x);const up={mats:fx(bm.mats)};if(bm.cmats)up.cmats=Object.fromEntries(Object.entries(bm.cmats).map(([k,a])=>[k,fx(a)]));await db.doc('bom/'+c).update(up);BOM[c]={...bm,...up}}"],
    ["r.mats=(r.mats||[]).filter(x=>!(x.m?.fab&&fc.det[x.mat]));r.mt=r.mats.reduce((a,x)=>a+x.c,0)}", "r.mats=(r.mats||[]).filter(x=>!(x.m?.fab&&fc.det[x.mat]));r.mt=r.mats.reduce((a,x)=>a+x.c,0)+(r.cmc||0)}"],
    ["const X={kpw:1,mats:(b0?.mats||[])", "const X={kpw:1,cmats:b0?.cmats,mats:(b0?.mats||[])"],
    ["const doc={...(b0?.vkh?{vkh:b0.vkh}:{}),mats,wage:w", "const CM=(BOM[code]||b0)?.cmats,doc={...(b0?.vkh?{vkh:b0.vkh}:{}),...(CM?{cmats:CM}:{}),mats,wage:w"],
    ["<b class=\"money\">${money(c.mt-(c.kh||0))}</b>${c.w.cat?", "<b class=\"money\">${money(c.mt-(c.kh||0))}</b>${c.cmc?`<span class=\"hint\" style=\"margin:0\">trong đó tiêu hao theo màu (trung bình các màu)</span><span class=\"hint\" style=\"margin:0;text-align:right\">${money(c.cmc)}</span>`:''}${c.w.cat?"],
  ],
  nhap_ton_excel: [
    ["const xlsLoad=()=>xlsLib||(", "window.KPXL={load:()=>xlsLoad(),otView:()=>otView(),get downloads(){return downloads}};const xlsLoad=()=>xlsLib||("],
    ["function otView(){if(!otCan())return noPerm();", "function otView(){kpOt.br=kpOt.nx||'';kpOt.nx='';if(!(kpOt.br?R('f_edit'):otCan()))return noPerm();"],
    ["sx:R('m_edit')};if(!can[OTS.tab])", "sx:R('m_edit')};if(kpOt.br)for(const k in can)can[k]=k==='b';if(!can[OTS.tab])"],
    ["function otTabB(){const B=typeof brList==='function'?brList():[];", "function otTabB(){const B=(typeof brList==='function'?brList():[]).filter(b=>!kpOt.br||b.id===kpOt.br);"],
    ["function otHist(){const L=[...(OT.rows||[])]", "function otHist(){const L=(OT.rows||[]).filter(r=>!kpOt.br||r.k==='b'&&r.br===kpOt.br)"],
    ["· giá trị ${money(r.val)}${r.byName", "${kpOt.hide()?'':` · giá trị ${money(r.val)}`}${r.byName"],
    ["function otSumH(v,c,tot){const ps=[];", "function otSumH(v,c,tot){if(kpOt.hide()&&c.b)return `<div><b>Sẽ nhập: ${c.b} cái</b></div>`;const ps=[];"],
    ["${cs.some(c=>!(otPc(code,c)>0))?", "${!kpOt.hide()&&cs.some(c=>!(otPc(code,c)>0))?"],
    ["${esc(c)} <span class=\"hint\" style=\"margin:0\">· ${money(otPc(code,c))}/cái</span>", "${esc(c)}${kpOt.hide()?'':` <span class=\"hint\" style=\"margin:0\">· ${money(otPc(code,c))}/cái</span>`}"],
  ],
  // CR-057: quyền của tài khoản có ngay từ /api/me. Trước đây lúc mở app tính tạm quyền mặc định nên nút Nguyên vật liệu / chi phí hiện, mất rồi mới hiện lại.
  quyen_tu_dau: [
    // Chưa biết là ai thì theo lần mở trước trên máy này, không coi như đủ quyền: nút không lóe lên với người không được xem.
    ["let RT=RALL(),editor", "let RT=(()=>{const r=RALL();try{r.i_view=localStorage.getItem('kpiv')==='1'}catch{r.i_view=false}return r})(),editor"],
    ["for(const k of RW)RT[k]=false;\n admin=full", "for(const k of RW)RT[k]=false;if(user&&me)try{localStorage.setItem('kpiv',RT.i_view?'1':'0')}catch{}\n admin=full"],
    ["canW=await user.can('data.write')}\n computePerm();", "canW=await user.can('data.write');if(me&&!isOwn&&window.KPME&&KPME.rec)ST={...ST,[me]:KPME.rec}}\n computePerm();"],
    ["Ẩn các mục không dùng</h3><div class=\"hint\" style=\"margin:0 0 8px\">Ẩn với mọi người dùng gian hàng này. Bật lại lúc nào cũng được.", "Ẩn các mục không dùng</h3><div class=\"hint\" style=\"margin:0 0 8px\">Ô có dấu ☑ là mục <b>đang ẩn</b>, áp cho mọi người dùng gian hàng này. Bấm lần nữa để hiện lại."],
  ],
  // CR-055: trong chi nhánh, sửa mã hàng chỉ còn sửa giá bán của chi nhánh đó (hộp giá ở kamy-gia.js). Nhân viên chi nhánh đi đường nào tới form sửa mã cũng ra hộp giá.
  // CR-068, CR-082: phiếu mở từ mã, lô đã chọn đích danh chỉ hiện đúng mã (PRD.loc có "mã") hoặc đúng màu ("mã|màu"), cả nút điền hết. Gõ ô tìm thì tìm trong mọi mã.
  chon_dich_danh: [
    ["function mReset(keepTab){", "function kpMH(u){const o=MH[u]||{};return window.kpDc?kpDc.bot(u,o):o}\nfunction kpLocO(o){const L=PRD.loc;if(!L||$('#gq').value.trim())return o;const r={};for(const c in o){if(L.includes(c)){r[c]=o[c];continue}for(const m in o[c])if(L.includes(c+'|'+m))(r[c]||={})[m]=o[c][m]}return r}\nfunction mReset(keepTab){PRD.loc=null;"],
    ["const mHeldCols=c=>Object.entries((MH[PRD.src]||{})[c]||{})", "const mHeldCols=c=>Object.entries(kpLocO(kpMH(PRD.src))[c]||{})"],
    ["const h=(+((MH[PRD.src]||{})[c]||{})[co]||0)+Math.max(0,", "const h=(+((kpMH(PRD.src))[c]||{})[co]||0)+Math.max(0,"],
    ["if(op==='out'){const o=MH[PRD.src]||{},use={};", "if(op==='out'){const o=kpMH(PRD.src),use={};"],
    [" const o=MH[PRD.src]||{};let codes=Object.keys(o).filter(c=>mSum(o[c])>0).sort();", " const kpO=kpMH(PRD.src),o=kpLocO(kpO);let codes=Object.keys(o).filter(c=>mSum(o[c])>0).sort();if(o!==kpO){const m=Object.keys(kpO).filter(c=>mSum(kpO[c])>0&&!codes.includes(c)).length,k=codes.reduce((a,c)=>a+Object.keys(kpO[c]).filter(x=>kpO[c][x]>0&&!(x in o[c])).length,0),s=[m?m+' mã':'',k?k+' màu':''].filter(Boolean).join(', ');if(s)$('#msug').innerHTML=`<button type=\"button\" class=\"btn g s\" data-loboloc>Hiện cả ${s} khác đang ở đây</button>`}"],
    ["· ${esc(mName(PRD.src))} đang cầm ${mSum(o[c])}</div>", "· ${esc(mName(PRD.src))} đang cầm ${mSum(kpO[c])}</div>"],
    ["$('#gq').oninput=()=>renderMLines();", "$('#gq').oninput=()=>renderMLines();$('#msug').addEventListener('click',e=>{if(e.target.closest('[data-loboloc]')){PRD.loc=null;renderMLines()}});"],
    ["PRD.src=us[0][0];\n $('#gq').value=code;renderProd();", "PRD.src=us[0][0];\n PRD.loc=[code];renderProd();"],
    ["PRD.src='CUT';$('#gq').value=code||'';renderProd();", "PRD.src='CUT';PRD.loc=code?[code]:null;renderProd();"],
  ],
  // CR-082: hàng sửa (doichieu.mjs). Giá vốn hàng sửa đi riêng ("mã|màu~s") để không lẫn với hàng mới cùng mã ở nhà gia công; giá trị dở dang tính như ở hoàn thiện.
  hang_sua: [
    ["else if(d.from){const t=take(P_(d.from,k),q);", "else if(d.from){const t=take(P_(d.from,l.sua&&!d.s0?k+'~s':k),q);"],
    ["else P_(l.to,k).push({q,c})});if(HL.length)", "else P_(l.to,l.sua?k+'~s':k).push({q,c})});if(HL.length)"],
    ["if(l.to!==u||l.code!==code||(color!=null&&l.color!==color))continue;const q=+l.qty||0;if(!q)continue;Q+=q;", "if(l.to!==u||l.sua||l.code!==code||(color!=null&&l.color!==color))continue;const q=+l.qty||0;if(!q)continue;Q+=q;"],
    ["catch{}wip+=n*pp}}}", "catch{}wip+=n*pp+(window.kpDc?kpDc.wip(u,c,st):0)}}}"],
    ["catch{}r.wip+=n*pp}}}", "catch{}r.wip+=n*pp+(window.kpDc?kpDc.wip(u,c,st):0)}}}"],
    ["if(q)rows.push(`<tr><td><b>${esc(c)}</b></td><td>${esc(co)}</td><td><b>${q}</b></td></tr>`);", "if(q)rows.push(`<tr><td><b>${esc(c)}</b></td><td>${esc(co)}</td><td><b>${q}</b>${window.kpDc?kpDc.suaTag(id,c,co):''}</td></tr>`);"],
    [":'<div class=\"hint\">Không cầm hàng nào.</div>'}\n ${pay?`<h3", ":'<div class=\"hint\">Không cầm hàng nào.</div>'}${window.kpDc?kpDc.suaHTML(id):''}\n ${pay?`<h3"],
    ["<td><b class=\"${q<0?'neg':''}\">${q}</b></td></tr>`);\n  return `<div class=\"card stc-${st}\"", "<td><b class=\"${q<0?'neg':''}\">${q}</b>${window.kpDc?kpDc.suaTag(u,c,co):''}</td></tr>`);\n  return `<div class=\"card stc-${st}\""],
    ["mOpLab(d.stage,'out');add(lab,", "(d.s0?'Gửi hàng sửa':mOpLab(d.stage,'out'));add(lab,"],
    ["mOpLab(d.stage,'out')} · ${q} cái</div><div class=\"sb\">", "(d.s0?'Gửi hàng sửa':mOpLab(d.stage,'out'))} · ${q} cái</div><div class=\"sb\">"],
    ["mOpLab(d.stage,'out')).toUpperCase())}", "(d.s0?'Gửi hàng sửa':mOpLab(d.stage,'out'))).toUpperCase())}"],
    ["async function mSaveDoc(d,MN,BC){", "window.KPDCA={luu:d=>{NVL_ADD=null;return mSaveDoc(d)},get P(){return P}};async function mSaveDoc(d,MN,BC){"],
    ["if(d.op==='ot'){close();return otDel(d.ot)}", "if(d.op==='ot'){close();return otDel(d.ot)}{const s=window.kpDc&&kpDc.giu(d.id);if(s)return toast(s,7000)}"],
  ],
  // CR-082: số lượng phiếu nhập kho sửa trên bảng công nợ không đổi tồn, dòng nhớ số đã vào kho ở kq (suaso.mjs): xóa phiếu trừ đúng số đó, giá vốn cũng tính theo số đó.
  sua_tren_bang: [
    ["if(l.to==='KHO')addD(D,l.code,l.color,l.size,-l.qty);const r=await stockApply(D,{});if(r.short)return toast(shortMsg(r.short),6000);if(d.moveId)", "if(l.to==='KHO')addD(D,l.code,l.color,l.size,-(l.kq??l.qty));const r=await stockApply(D,{});if(r.short)return toast(shortMsg(r.short),6000);if(d.moveId)"],
    ["o.q+=q;o.v+=q*c}else P_(l.to,", "const kq=+l.kq||q;o.q+=kq;o.v+=kq*c}else P_(l.to,"],
  ],
  // CR-084 (mục 66): mục Thông tin cửa hàng trong Cài đặt; tiêu đề, số tài khoản, dòng cuối, cỡ chữ của phiếu bán. Màn hình ở local/kamy-cuahang.js (window.kpCh).
  cua_hang: [
    [" <div class=\"sec\"><h3>Thông tin cửa hàng</h3><div class=\"hint\" style=\"margin:0 0 8px\">In lên hóa đơn, phiếu, tem và file PDF.</div>\n  <label class=\"f\" for=\"ssn\">Tên cửa hàng</label><input class=\"in\" id=\"ssn\" data-sh=\"name\" placeholder=\"${esc(BRAND)}\" value=\"${esc(X.shop.name||'')}\">\n  <label class=\"f\" for=\"ssa\">Địa chỉ</label><input class=\"in\" id=\"ssa\" data-sh=\"addr\" value=\"${esc(X.shop.addr||'')}\">\n  <label class=\"f\" for=\"ssp\">Số điện thoại</label><input class=\"in\" id=\"ssp\" data-sh=\"phone\" inputmode=\"tel\" value=\"${esc(X.shop.phone||'')}\">\n  <label class=\"f\">Logo</label><div class=\"row\" style=\"gap:8px;align-items:center\">${X.shop.logo?`<img src=\"${esc(X.shop.logo)}\" alt=\"Logo\" style=\"max-height:48px;max-width:120px;border:1px solid var(--line);border-radius:8px\">`:'<span class=\"hint\" style=\"margin:0\">Chưa có logo</span>'}${assets?'<button class=\"btn g s\" data-logo>Chọn ảnh logo</button>':''}${X.shop.logo?'<button class=\"btn g s\" data-nologo>Bỏ logo</button>':''}</div><input type=\"file\" id=\"slogo\" accept=\"image/*\" hidden></div>\n", ""],
    ["${own?'':'<div class=\"note\">Các mục dưới đây chỉ chủ shop thay đổi được.</div>'}", "${window.kpCh?kpCh.muc(X,own,!!assets):''}\n ${own?'':'<div class=\"note\">Các mục dưới đây chỉ chủ shop thay đổi được.</div>'}"],
    ["<div class=\"grid2\">${NMK.map(", "<div class=\"hint\" style=\"margin:0 0 8px\">Tiêu đề phiếu bán đặt ở mục Thông tin cửa hàng.</div><div class=\"grid2\">${NMK.map("],
    ["return `<div class=\"inv\"><div class=\"inv-h\"><div><div class=\"inv-t\">${esc((window.__SET||{}).names&&__SET.names[m.type]?", "return `<div class=\"inv${m.type==='out'?' kpban':''}\"><div class=\"inv-h\"><div><div class=\"inv-t\">${esc(m.type==='out'&&window.kpCh?kpCh.tieuDe('out').toUpperCase():(window.__SET||{}).names&&__SET.names[m.type]?"],
    ["<div class=\"inv-sig pdfonly\"><div>${kind==='customer'?'Khách hàng':'Nhà cung cấp'}", "${m.type==='out'&&window.kpCh?kpCh.cuoi():''}<div class=\"inv-sig pdfonly\"><div>${kind==='customer'?'Khách hàng':'Nhà cung cấp'}"],
    ["pdfBtn((m.type==='out'?'Hoa don ':'Phieu ')", "pdfBtn((m.type==='out'?(window.kpCh?kpCh.tieuDe('out'):'Hoa don')+' ':'Phieu ')"],
    ["${m.type!=='adj'&&R('x_tem')?`<button class=\"btn g\" data-tem>In tem</button>`:''}", "${m.type!=='adj'&&R('x_tem')?`<button class=\"btn g\" data-tem>In tem</button>`:''}${window.kpCh?kpCh.nut(m):''}"],
    ["const T={out:'HÓA ĐƠN BÁN HÀNG',in:'PHIẾU NHẬP HÀNG',ret:'PHIẾU KHÁCH TRẢ HÀNG'", "const T={out:window.kpCh?kpCh.tieuDe('out').toUpperCase():'HÓA ĐƠN BÁN HÀNG',in:'PHIẾU NHẬP HÀNG',ret:'PHIẾU KHÁCH TRẢ HÀNG'"],
    ["  box.appendChild(c);document.body.appendChild(box);", "  box.appendChild(c);document.body.appendChild(box);window.kpCh?.phong(box,'.kpban');"],
    ["<div class=\"inv\"><div class=\"inv-h\"><div><div class=\"inv-t\">${esc(BRTY[m.type]||'').toUpperCase()}", "<div class=\"inv${m.type==='out'?' kpban':''}\"><div class=\"inv-h\"><div><div class=\"inv-t\">${esc(window.kpCh&&(m.type==='out'||m.type==='in')?kpCh.tieuDe(m.type):BRTY[m.type]||'').toUpperCase()}"],
    ["${m.note?`<div class=\"hint\">Ghi chú: ${esc(m.note)}</div>`:''}</div>`}\n", "${m.note?`<div class=\"hint\">Ghi chú: ${esc(m.note)}</div>`:''}${m.type==='out'&&window.kpCh?kpCh.cuoi():''}</div>`}\n"],
    ["'<button class=\"btn g\" data-bded>Sửa</button>':''}", "'<button class=\"btn g\" data-bded>Sửa</button>':''}${!del&&window.kpCh?kpCh.nut(m):''}"],
    ["sheet(`<div id=\"bsw\">", "sheet(`<div id=\"bsw\" data-bt=\"${t}\">"],
    ["function shopName(){", "window.KPCHA={temData:m=>temData(m),no:m=>m.br?brBal(m.br,m.partner):slipOwe(m),shopName:()=>shopName(),ono:x=>ono(x),when:x=>when(x),szT:x=>szT(x),toast:(...a)=>toast(...a),get pv(){return pv},tim:id=>MV.find(x=>x.id===id)||BM.find(x=>x.id===id)};\nfunction shopName(){"],
  ],
  // CR-097: In ngay mở bảng in của máy; Ảnh, PDF trên điện thoại mở bảng Chia sẻ. Màn hình ở local/kamy-tem.js (window.kpTem).
  in_tem: [
    ["<label class=\"f\">Kiểu file</label><div class=\"seg\" id=\"temfm\"><button data-fm=\"pdf\" class=\"${T.fmt==='pdf'?'on':''}\">PDF</button><button data-fm=\"png\" class=\"${T.fmt==='png'?'on':''}\">Ảnh PNG</button></div><div class=\"hint\" style=\"margin:4px 2px 0\">PDF: in qua AirPrint. Ảnh: mở bằng app của máy in nhiệt Bluetooth.</div>", "${kpTem.chon(T)}"],
    ["if(b.dataset.sz||b.dataset.fm){const T2=LS.get('tem',{sz:'k80',fmt:'pdf'});if(b.dataset.sz)T2.sz=b.dataset.sz;if(b.dataset.fm)T2.fmt=b.dataset.fm;", "if(b.dataset.sz||b.dataset.w){const T2=LS.get('tem',{sz:'k80',fmt:'pdf'});if(b.dataset.sz)T2.sz=b.dataset.sz;if(b.dataset.w){T2.w=b.dataset.w;kpTem.doi(T2.w)}"],
    ["return temSave(m,b.dataset.tem==='gl'?'gl':T2.sz,T2.fmt)", "const k=b.dataset.tem==='gl'?'gl':T2.sz,w=kpTem.cach(T2),lk=kpTem.loiKho(k);if(lk)return toast(lk,5000);return w==='in'?kpTem.in(k==='gl'?temLabel(m):temBill(m),k,k!=='gl'&&m.type==='out',()=>temSave(m,k,'png')):temSave(m,k,w)"],
    // CR-103: khổ giấy chọn ở kpTem.chon; dựng, chia trang, ghép PDF ở kamy-tem.js
    ["<label class=\"f\">Khổ giấy máy in</label><div class=\"seg\" id=\"temsz\"><button data-sz=\"k80\" class=\"${T.sz==='k80'?'on':''}\">K80 (80mm)</button><button data-sz=\"k58\" class=\"${T.sz==='k58'?'on':''}\">K58 (58mm)</button></div>", ""],
    ["const K={k80:[80,288],k58:[58,200],gl:[100,380]}[kind];", "const dz=kpTem.dung(kind==='gl'?temLabel(m):temBill(m),kind,kind!=='gl'&&m.type==='out');"],
    ["box=document.createElement('div');box.className='temdoc '+kind;box.style.width=K[1]+'px';box.innerHTML=kind==='gl'?temLabel(m):temBill(m);document.body.appendChild(box);", "box=dz.box;kpTem.chiaTrang(dz);"],
    ["+ono(m.id).slice(1)+'-'+kind.toUpperCase();let blob,fn;", "+ono(m.id).slice(1)+'-'+dz.ten;let blob,fn;"],
    ["else{const w=K[0],h=Math.max(30,Math.ceil(w*cv.height/cv.width));const {jsPDF}=window.jspdf;const pdf=new jsPDF({unit:'mm',format:[w,h],orientation:h>=w?'portrait':'landscape',compress:true});pdf.addImage(cv.toDataURL('image/png'),'PNG',0,0,w,h);blob=pdf.output('blob');fn=base+'.pdf'}", "else{blob=kpTem.pdf(window.jspdf.jsPDF,cv,dz);fn=base+'.pdf'}"],
    ["số đơn và tiền thu hộ, khổ rộng 100mm.</p>", "số đơn và tiền thu hộ. Tem nhỏ tự bỏ bớt danh sách hàng.</p>"],
    ["window.__lastPdf=blob;await downloads.save({filename:fn,data:blob});toast('Đã lưu tem.", "window.__lastPdf=blob;if(await kpTem.gui(blob,fn,toast))return;await downloads.save({filename:fn,data:blob});toast('Đã lưu tem."],
  ],
  // CR-098: tem hóa đơn theo mẫu giấy của khách (kpTem.bill), ảnh QR tài khoản; chọn logo trước đây không lưu được vì upload chỉ trả id.
  tem_mau: [
    ["function temBill(m){", "function temBill(m){if(window.kpTem)return kpTem.bill(m,temData(m),{mo:pv.partners,ten:shopName(),so:ono(m.id),tt:({out:window.kpCh?kpCh.tieuDe('out').toUpperCase():'HÓA ĐƠN BÁN HÀNG',in:'PHIẾU NHẬP HÀNG',ret:'PHIẾU KHÁCH TRẢ HÀNG',rets:'PHIẾU TRẢ HÀNG NCC'})[m.type]||'PHIẾU',cn:m.br&&BRS[m.br]?{name:brName(m.br),addr:BRS[m.br].addr,phone:BRS[m.br].phone}:null});"],
    ["if('nologo' in d){X.shop.logo='';draw();return}", "if('nologo' in d){X.shop.logo='';draw();return}if('noqrtk' in d){X.shop.qr='';draw();return}"],
    ["if('logo' in d){const fi=$('#slogo');", "if('logo' in d||'qrtk' in d){const kq='qrtk' in d,fi=$('#slogo');"],
    ["toast('Đang tải logo…',20000);try{const up=await assets.upload(await shrink(fl));X.shop.logo=up.url||'';draw();sheetDirty=true;toast('Đã chọn logo, bấm Lưu cài đặt')}", "toast('Đang tải ảnh…',20000);try{const up=await assets.upload(await kpTem.thuNho(fl));grab();X.shop[kq?'qr':'logo']='/_blob/'+up.id;draw();sheetDirty=true;toast(kq?'Đã chọn ảnh QR, bấm Lưu cài đặt':'Đã chọn logo, bấm Lưu cài đặt')}"],
  ],
  // CR-081: khung Bot Zalo trong Cài đặt, ngay sau Thông tin cửa hàng; đặt sau cua_hang vì nối vào chuỗi của nhóm đó. Màn hình ở local/kamy-bot.js (window.kpBot).
  bot_zalo: [
    ["${window.kpCh?kpCh.muc(X,own,!!assets):''}", "${window.kpCh?kpCh.muc(X,own,!!assets):''}${window.kpBot?kpBot.nut():''}"],
  ],
  // CR-083 (mục 65): từng ô âm đã đỏ sẵn, số tổng của mã âm thì chưa. Kho, chi tiết mã, danh sách mã ở chi nhánh.
  ton_am: [
    ["còn <b style=\"color:var(--ink)\">${total(p)}</b>", "còn <b${total(p)<0?' class=\"negc\"':''} style=\"color:var(--ink)\">${total(p)}</b>"],
    ["\"tt\">Còn <b>${total(p)}</b>", "\"tt\">Còn <b${total(p)<0?' class=\"negc\"':''}>${total(p)}</b>"],
    ["<b>${brSum(S[c])}</b><button class=\"brsua\"", "<b${brSum(S[c])<0?' class=\"negc\"':''}>${brSum(S[c])}</b><button class=\"brsua\""],
    ["Tồn ở ${esc(brName(id))}: ${brSum(S)} cái</h3>", "Tồn ở ${esc(brName(id))}: <span${brSum(S)<0?' class=\"negc\"':''}>${brSum(S)}</span> cái</h3>"],
    ["Kho chính phẩm: ${total(p)} cái</h3>", "Kho chính phẩm: <span${total(p)<0?' class=\"negc\"':''}>${total(p)}</span> cái</h3>"],
    ["${L.length} chi nhánh: ${all.toLocaleString('vi-VN')} cái</b>", "${L.length} chi nhánh: <span${all<0?' class=\"negc\"':''}>${all.toLocaleString('vi-VN')}</span> cái</b>"],
    ["các chi nhánh: ${all.toLocaleString('vi-VN')} cái</b>", "các chi nhánh: <span${all<0?' class=\"negc\"':''}>${all.toLocaleString('vi-VN')}</span> cái</b>"],
    ["has.map(x=>`<h3 style=\"margin:10px 0 6px\">🏬 ${esc(x.b.name)}: ${x.n} cái</h3>", "has.map(x=>`<h3 style=\"margin:10px 0 6px\">🏬 ${esc(x.b.name)}: <span${x.n<0?' class=\"negc\"':''}>${x.n}</span> cái</h3>"],
    ["some(v=>v)).map(x=>`<h3 style=\"margin:10px 0 6px\">🏬 ${esc(x.b.name)}: ${x.n} cái</h3>", "some(v=>v)).map(x=>`<h3 style=\"margin:10px 0 6px\">🏬 ${esc(x.b.name)}: <span${x.n<0?' class=\"negc\"':''}>${x.n}</span> cái</h3>"],
  ],
  // CR-082: form sửa mã chỉ chép tồn theo từng size nên bỏ mất hàng chưa chia size (ô SL tổng, khóa "Màu__"). Giữ ô đó theo tên màu mới.
  giu_sl_tong: [
    ["if(!row||!zr)lost+=+old[k]||0}", "if(!row||(s&&!zr))lost+=+old[k]||0}"],
    ["+(c.orig&&z.orig?(+old[K(c.orig,z.orig)]||0):0)}}\n", "+(c.orig&&z.orig?(+old[K(c.orig,z.orig)]||0):0)}const z0=c.orig?old[K(c.orig,'')]:undefined;if(z0!==undefined)st[K(nm,'')]=(st[K(nm,'')]||0)+(+z0||0)}\n"],
  ],
  sua_gia_cn: [
    ["const ed=(typeof R==='function'?R('p_edit'):perm.products);row.insertAdjacentHTML", "const ed=!!window.kpGia&&kpGia.canBr(id);row.insertAdjacentHTML"],
    ["data-bpe>Sửa mã, màu, size</button>", "data-bpe>💰 Sửa giá bán</button>"],
    ["if(e.target.closest('[data-bpe]')){close();return editProduct(code)}", "if(e.target.closest('[data-bpe]'))return kpGia.editBr(id,code,()=>{if($('#sh [data-bpe]'))brCode(id,code)});"],
    ["${esc(p.name||'')}${p.price?' · giá bán '+money(p.price):''}</div></div></div>\n <h3 style=\"margin:12px 0 6px\">Tồn ở ", "${esc(p.name||'')}${(g=>g?' · giá bán '+money(g):'')(window.kpGia?kpGia.unit({code,br:id,partner:''}):p.price)}</div></div></div>\n <h3 style=\"margin:12px 0 6px\">Tồn ở "],
    ["function editProduct(code){const p=P[code];if(!p)return;", "function editProduct(code){const p=P[code];if(!p)return;if(window.kpGia&&kpGia.brOnly(code))return;"],
    ["Nút <b>Sửa mã, màu, size</b> ở đó để thêm màu, size cho mã.", "Nút <b>Sửa giá bán</b> ở đó để đổi giá riêng của chi nhánh; thêm màu, size thì mở mã ở Kho cửa hàng chính."],
    ["Bấm <b>Sửa mã, màu, size</b> để sửa mã ngay tại đó.", "Bấm <b>💰 Sửa giá bán</b> để đổi giá bán riêng của chi nhánh; sửa màu, size thì mở mã ở Kho cửa hàng chính."],
  ],
  // CR-056: màn báo cắt tự chọn lại vải (vải lần gần nhất, chưa có thì vải khai lúc tạo mã); định mức để trống cho người cắt điền, số cũ chỉ ghi bên cạnh.
  // PRD.fplan: định mức dự tính trên phiếu. Lập phiếu (PRD.cord) vẫn điền sẵn để ước lượng vải.
  cat_dinh_muc: [
    ["if(v!=null&&String(v).trim()!=='')return qtyIn(v);return fabDef(code,f)}", "if(v!=null&&String(v).trim()!=='')return qtyIn(v);return kpAsk()?0:fabDef(code,f)}\nconst kpAsk=()=>fabOn()&&!PRD.cord;\nconst kpDm=(c,f)=>{const n=kpAsk()?0:fabDef(c,f);return n?String(n).replace('.',','):''};\nconst kpDh=(c,f)=>{if(!kpAsk())return '';const n=qtyIn(PRD.fplan?.[f]?.[c]||'')||fabDef(c,f);return n>0?`<small style=\"display:block;font-weight:400;color:#64748b;white-space:nowrap\">cũ ${String(n).replace('.',',')}</small>`:''};\nconst kpThieu=c=>!fabAnyPer(c)||fsCols(c).some(co=>+(PRD.q||{})[c+'|'+co+'|CUT']>0&&(cfGet(c,co)||[]).some((x,j)=>!j&&MATS[x.f]&&!(fabPerOf(c,x.f)>0)));"],
    ["const v=PRD.fper?.[f]?.[c]!=null?PRD.fper[f][c]:(fabDef(c,f)?String(fabDef(c,f)).replace('.',','):'');return `<div class=\"row\"", "const v=PRD.fper?.[f]?.[c]!=null?PRD.fper[f][c]:kpDm(c,f);return `<div class=\"row\""],
    ["const p=(per&&per[l.code])||fabDef(l.code,f)||0;if(!(p>0))continue;", "const p=(per&&per[l.code])||(kpAsk()?0:fabDef(l.code,f))||0;if(!(p>0))continue;"],
    ["+(A?`<div style=\"margin-top:4px;padding:6px 8px;border-radius:8px;background:${A.short", "+(A&&kpAsk()&&!PRD.codes.some(c=>fabPerOf(c,f)>0)?'<div class=\"pos\" style=\"margin-top:4px\">Chưa điền định mức (số mét vải cho 1 cái).</div>':A?`<div style=\"margin-top:4px;padding:6px 8px;border-radius:8px;background:${A.short"],
    ["mReset=function(){PRD.fabs=[];PRD.fper={};PRD.fcol={};", "mReset=function(){PRD.fabs=[];PRD.fper={};PRD.fplan={};PRD.fcol={};"],
    ["PRD.fper=JSON.parse(JSON.stringify(fperOfDoc(k)));", "PRD.fplan=JSON.parse(JSON.stringify(fperOfDoc(k)));PRD.fper=PRD.cord?JSON.parse(JSON.stringify(PRD.fplan)):{};"],
    ["if(S.length===1)return PRD.codes.slice();return PRD.codes.filter(c=>{const v=PRD.fper?.[f]?.[c];", "if(S.length===1)return PRD.codes.slice();return PRD.codes.filter(c=>{const v=PRD.fper?.[f]?.[c]||PRD.fplan?.[f]?.[c];"],
    ["const vv=v!=null&&String(v).trim()!=='0'?v:(fabDef(c,f)?String(fabDef(c,f)).replace('.',','):'');const cols=", "const vv=v!=null&&String(v).trim()!=='0'?v:kpDm(c,f);const cols="],
    ["placeholder=\"m / 1 sp\" value=\"${esc(vv)}\"><span>m / 1 sp${cut?'':' <small>(không bắt buộc)</small>'}</span></div><div class=\"fsr2\">", "placeholder=\"m / 1 sp\" value=\"${esc(vv)}\"><span>m / 1 sp${cut?'':' <small>(không bắt buộc)</small>'}${kpDh(c,f)}</span></div><div class=\"fsr2\">"],
    ["v:(fabDef(c,mf.f)?String(fabDef(c,mf.f)).replace('.',','):'');", "v:kpDm(c,mf.f);"],
    ["placeholder=\"0,0\" value=\"${esc(vv)}\"><span>m/sp</span></label>`)}", "placeholder=\"0,0\" value=\"${esc(vv)}\"><span>m/sp${kpDh(c,mf.f)}</span></label>`)}"],
    ["v:(fabDef(c,x.f)?String(fabDef(c,x.f)).replace('.',','):'');", "v:kpDm(c,x.f);"],
    ["placeholder=\"0,0\" value=\"${esc(vv)}\">m/sp</label>", "placeholder=\"0,0\" value=\"${esc(vv)}\"><span>m/sp${kpDh(c,x.f)}</span></label>"],
    ["const cs=Object.keys(fabCodeN()||{});const miss=cs.filter(c=>!fabAnyPer(c));\n if(miss.length){const bx=[...$$('#mlines .cfpw input[data-fper]'),...$$('#fabw [data-fper]')].filter(i=>miss.some(c=>i.dataset.fper.endsWith('|'+c)));", "const cs=Object.keys(fabCodeN()||{});const miss=cs.filter(kpThieu);\n if(miss.length){const bx=[...$$('#mlines .cfpw input[data-fper]'),...$$('#fabw [data-fper]')].filter(i=>!(qtyIn(i.value)>0)&&miss.some(c=>i.dataset.fper.endsWith('|'+c)));"],
    ["const a=(rem[co]||[]).filter(x=>MATS[x.f]);if(a.length)", "let a=(rem[co]||[]).filter(x=>MATS[x.f]);if(!a.length)a=(window.kpVk?.fab(c,co)||[]).filter(x=>MATS[x.f]);if(a.length)"],
    ["if(cfAny())cfSync();else cfLegacy();renderProd()}", "if(cfAny())cfSync();else cfLegacy();if(!PRD.cord){let ch=false;for(const c of PRD.codes)for(const co of fsCols(c)){const kk=cfK(c,co);if((PRD.cfab[kk]||[]).length)continue;let a=(P[c]?.cfab?.[co]||[]).filter(x=>MATS[x.f]);if(!a.length)a=(window.kpVk?.fab(c,co)||[]).filter(x=>MATS[x.f]);if(a.length){PRD.cfab[kk]=cfClone(a);ch=true}}if(ch)cfSync()}renderProd()}"],
  ],
  // CR-058: mục Nguyên vật liệu / chi phí không cho ẩn trong Cài đặt nữa, dấu ẩn đã lưu cũng bỏ qua (khách tích nhầm nên mất khỏi trang chủ). Ai thấy mục này chỉ còn theo quyền i_view.
  nvl_khong_an: [
    ["for(const t of h.types||[])css+=", "for(const t of (h.types||[]).filter(x=>x!=='inv'))css+="],
    ["types:[...(S0.hide?.types||[])]}", "types:(S0.hide?.types||[]).filter(x=>x!=='inv')}"],
    ["['in','out','ret','rets','pick','prod','inv'].map(k=>`<button class=\"chip", "['in','out','ret','rets','pick','prod'].map(k=>`<button class=\"chip"],
    ["if(!a.includes(d.ht)&&a.length>=6)", "if(!a.includes(d.ht)&&a.length>=5)"],
  ],
  // CR-058: tên mới của mục và hai nút nổi bật ở trang chủ. Tên cũ đã lưu trong Cài đặt cũng đổi theo; tên shop tự đặt khác thì giữ.
  nvl_noi_bat: [
    ["let INVLAB='Nguyên vật liệu / chi phí';", "let INVLAB='Nguyên vật liệu / chi phí / lương công nhân';"],
    ["INVLAB=n.inv||NM0.inv;", "INVLAB=n.inv&&n.inv!=='Nguyên vật liệu / chi phí'?n.inv:NM0.inv;"],
    ["Thêm ở mục Nguyên vật liệu / chi phí.", "Thêm ở mục Nguyên vật liệu / chi phí / lương công nhân."],
    ["(trong Nguyên vật liệu / chi phí)", "(trong Nguyên vật liệu / chi phí / lương công nhân)"],
    ["Vào <b>Nguyên vật liệu / chi phí</b>", "Vào <b>Nguyên vật liệu / chi phí / lương công nhân</b>"],
    ["(Nguyên vật liệu / chi phí) bấm", "(Nguyên vật liệu / chi phí / lương công nhân) bấm"],
    [".filter(vis).map(s=>w.querySelector(':scope>'+s));L.forEach", ".filter(s=>s!=='#ginv'&&vis(s)).map(s=>w.querySelector(':scope>'+s));L.forEach"],
    ["#hgo>.btn:active{transform:scale(.97)}", "#hgo>#ginv,#hgo>#gopen{grid-column:1/-1!important;flex-direction:row!important;justify-content:center!important;align-items:center!important;gap:12px;min-height:64px!important;padding:9px 12px!important;border:0!important;color:#fff!important;font-size:16px!important;font-weight:800!important}\n#hgo>#ginv{background:linear-gradient(135deg,#7c3aed,#4f46e5)!important;box-shadow:0 4px 12px rgba(79,70,229,.3)}#hgo>#gopen{background:linear-gradient(135deg,#0f766e,#0e7490)!important;box-shadow:0 4px 12px rgba(15,118,110,.3)}\n#hgo>#ginv[hidden],#hgo>#gopen[hidden]{display:none!important}#hgo>#ginv .hgi,#hgo>#gopen .hgi{background:rgba(255,255,255,.92)}\n#hgo>.btn:active{transform:scale(.97)}"],
  ],
  // CR-061: ứng lương trong bảng lương (local/ungluong.mjs, kamy-ungluong.js); đặt cuối vì nối sau chi_phi_noi
  ung_luong: [
    ["const exRecalc=()=>EXS.emps.forEach(e=>e.amt=exPay(e));", "const exRecalc=()=>{EXS.emps.forEach(e=>e.amt=exPay(e));window.kpUl?.calc?.(EXS)};"],
    ["const exSal=()=>EXS.emps.reduce((t,e)=>t+(+e.amt||0),0);", "const exSal=()=>EXS.emps.reduce((t,e)=>t+Math.max(0,+(e.net??e.amt)||0),0);\nwindow.KPULA={get EXS(){return EXS},get EXM(){return EXM},get CAPS(){return CAPS},set CAPS(v){CAPS=v},get db(){return db},get me(){return me},get dirty(){return sheetDirty},set dirty(v){sheetDirty=v},money,numIn,dateAt,ivT:m=>ivT(m),myNm:()=>myNm(),toast:(...a)=>toast(...a),writeErr:e=>writeErr(e),exRecalc:()=>exRecalc(),exDraw:()=>exDraw(),exTotUpd:()=>exTotUpd(),persist:()=>exmPersist(),renderInv:()=>renderInv()};"],
    ["lương 1 ngày = lương tháng ÷ ${esc(EXS.wd)}</div>${EXS.emps.map(", "lương 1 ngày = lương tháng ÷ ${esc(EXS.wd)}</div>${window.kpUl?.head(EXS)||''}${EXS.emps.map("],
    ["aria-label=\"Bỏ nhân viên\">✕</button></div>\n", "aria-label=\"Bỏ nhân viên\">✕</button></div>${window.kpUl?.note(e)||''}\n"],
    ["<b data-exer=\"${j}\">${money(e.amt||0)}</b></div></div></div>`)", "<b data-exer=\"${j}\"${e.net<0?' class=\"kpam\"':''}>${money(e.net??e.amt??0)}</b></div></div>${window.kpUl?.box(e,j)||''}</div>`)"],
    ["<div class=\"hint\" style=\"margin:4px 0 0\">Còn lại = lương tháng − ngày nghỉ × (lương tháng ÷ ngày công). ", "<div class=\"hint\" style=\"margin:4px 0 0\">Còn lại = lương tháng − ngày nghỉ × (lương tháng ÷ ngày công) − tiền đã ứng. Ứng quá lương thì phần âm tự trừ vào kỳ sau. "],
    ["if(x)x.textContent=money(e.amt||0)});sheetDirty=true;exTotUpd();return}", "if(x)window.kpUl?kpUl.rem(x,e):x.textContent=money(e.amt||0)});sheetDirty=true;exTotUpd();return}"],
    ["L.push({cat:EXSAL,amount:+x.amt,emp:String(x.name).trim(),", "L.push({cat:EXSAL,amount:+x.amt,...(window.kpUl?kpUl.pay(x):{}),emp:String(x.name).trim(),"],
    ["ngày)`:'')+(note?' · '+note:''))", "ngày)`:'')+(x.ung?`, đã ứng ${(+x.ung).toLocaleString('vi-VN')} đ`:'')+(note?' · '+note:''))"],
    ["...(PD?{paidAt:now,paidBy:me||'',paidByName:myNm()}:{}),...(x.emp?{emp:x.emp,", "...(PD?{paidAt:now,paidBy:me||'',paidByName:myNm()}:{}),...(x.advs?{advs:x.advs,...(x.amount>0?{}:{paid:true})}:{}),...(x.emp?{emp:x.emp,"],
    ["${x.kind==='exp'&&window.kpCn?kpCn.docPlace(x):''}<span>Số tiền</span>", "${x.kind==='exp'&&window.kpCn?kpCn.docPlace(x):''}${window.kpUl?kpUl.doc(x):''}<span>Số tiền</span>"],
    ["ngày nghỉ mỗi lần gõ lại.',", "ngày nghỉ mỗi lần gõ lại.','Nhân viên ứng lương: gõ số tiền vào ô <b>Ứng lương</b>, bấm <b>Xác nhận</b> là lưu ngay. Các lần ứng hiện nhỏ dưới tên, tự trừ vào số Còn lại; ứng quá lương thì số hiện đỏ và trừ tiếp vào kỳ sau.',"],
  ],
  // CR-060: Theo dõi vải ở trang chủ, trang chi tiết mã vải chia thẻ (local/theovai.mjs, kamy-theovai.js); đặt sau tim_nhanh, hien_yard
  theo_vai: [
    ["window.salAI=salAI;window.KPTN=", "window.KPTVA={get BOM(){return BOM},get MP(){return MP},money,when:t=>when(t),kvl:r=>kvl(r),fabCan:()=>fabCan(),fabL:()=>fabL(),fabCols:i=>fabCols(i),fabLow:()=>fabLow(),fabTh:(m,s)=>fabTh(m,s),buyDue:x=>buyDue(x),fabView:i=>fabView(i),fabHub:t=>fabHub(t)};\n{const _k=renderKho,_t=renderTon,_i=renderInv,g=f=>function(){const r=f.apply(this,arguments);try{window.kpTv?.touch()}catch{}return r};renderKho=g(_k);renderTon=g(_t);renderInv=g(_i)}\nwindow.salAI=salAI;window.KPTN="],
    ["sheet(`<div id=\"fabvw\"><h2", "sheet(`<div id=\"fabvw\" data-t=\"${window.kpTv?kpTv.tabs(id,0,0,0)&&kpTv.cur(id):''}\"><h2"],
    ["<div class=\"tot\"><span>Giá 1 m (bình quân)</span><b class=\"money\">${money(m.price)}</b><span>Còn</span><b>${kpYd.sum(cs,m.stock)}</b><span>Giá trị tồn</span><b class=\"money\">${money(Math.max(0,+m.stock||0)*(+m.price||0))}</b></div>\n <h3 style=\"margin:14px 0 8px\">Tồn theo màu</h3>${cs.length?fabColCards(cs):'<div class=\"hint\">Chưa nhập.</div>'}\n", "${window.kpTv?kpTv.kpi(m,cs)+kpTv.tabs(id,cs.length,B.length,fabUses(id).length):`<div class=\"tot\"><span>Giá 1 m (bình quân)</span><b class=\"money\">${money(m.price)}</b><span>Còn</span><b>${kpYd.sum(cs,m.stock)}</b><span>Giá trị tồn</span><b class=\"money\">${money(Math.max(0,+m.stock||0)*(+m.price||0))}</b></div>`}\n <div data-tvs=\"ton\"><h3 style=\"margin:14px 0 8px\">Tồn theo màu</h3>${cs.length?fabColCards(cs):'<div class=\"hint\">Chưa nhập.</div>'}</div>\n"],
    [" ${used.length?`<h3 style=\"margin:14px 0 4px\">Mã hàng đang dùng vải này</h3>", " ${window.kpTv?`<div data-tvs=\"ma\">${kpTv.codes(id)}</div><div data-tvs=\"cho\">${kpTv.waits(id)}</div>`:used.length?`<h3 style=\"margin:14px 0 4px\">Mã hàng đang dùng vải này</h3>"],
    ["<h3 style=\"margin:14px 0 8px\">Các lần nhập vải</h3>${B.map(x=>fabBuyCard(x,id,ed)).join('')||'<div class=\"hint\">Chưa có.</div>'}\n", "<div data-tvs=\"nhap\"><h3 style=\"margin:14px 0 8px\">Các lần nhập vải</h3>${window.kpTv?.buys(id,B)||''}${B.map(x=>fabBuyCard(x,id,ed)).join('')||'<div class=\"hint\">Chưa có.</div>'}</div>\n"],
    ["<h3 style=\"margin:14px 0 8px\">Đã dùng khi cắt</h3>${U.map(x=>fabUseCard(x,id)).join('')||'<div class=\"hint\">Chưa dùng.</div>'}</div>", "<div data-tvs=\"dung\"><h3 style=\"margin:14px 0 8px\">Đã dùng</h3>${window.kpTv?.uses(id,fabUses(id).length)||''}${U.map(x=>fabUseCard(x,id)).join('')||'<div class=\"hint\">Chưa dùng.</div>'}</div></div>"],
    ["+ Nhập thêm vải này</button><button class=\"btn g\" data-fvinfo>", "+ Nhập thêm vải này</button><button class=\"btn g\" data-fvkk>Kiểm kê</button><button class=\"btn g\" data-fvxo>Trả NCC, bán vải</button><button class=\"btn g\" data-fvinfo>"],
    ["if('fvadd' in d)return fabForm(id);", "if('fvadd' in d)return fabForm(id);if('fvkk' in d)return fabCount(id);if('fvxo' in d)return fabXOut(id);"],
    [" return icard(when(x.at),'',m2(l.qty)+' m'", " return icard(when(x.at),window.kpTv?kpTv.loai(x):'',m2(l.qty)+' m'"],
  ],
  // CR-068: báo cắt chỉ trừ vải; NVL trừ lúc giao may, giao hoàn thiện theo hai ô tích của NVL (local/nvlgiao.mjs, kamy-nvlgiao.js); số lô giặt lg do server đánh
  nvl_theo_khau: [
    ["const MTon=['cat','theu','may'].includes(t)&&op==='in'&&", "const MTon=(window.kpNg?kpNg.on(t,op,L):['cat','theu','may'].includes(t)&&op==='in')&&"],
    ["from:op==='in'?'':PRD.src,lines,note:", "from:op==='in'?'':PRD.src,lines,...(window.kpNg?kpNg.dau(op,L):{}),note:"],
    ["if(d.op==='in'&&d.from!=='CUT'&&['cat','theu','may'].includes(d.stage))try{await matAutoUse(ref.id,d,MN,BC)}", "if(d.nv&&window.kpNg?kpNg.tru(d):d.op==='in'&&d.from!=='CUT'&&['cat','theu','may'].includes(d.stage))try{await matAutoUse(ref.id,d,MN,BC)}"],
    ["const n=MN||matNeed(d.lines);", "const n=MN||(d.nv&&window.kpNg?kpNg.need(d):matNeed(d.lines));"],
    ["bycode:BC||mhBC(d.lines),note:d.stage==='cat'?", "bycode:BC||(d.nv&&window.kpNg?kpNg.bc(d):mhBC(d.lines)),note:d.stage==='cat'?"],
    ["'Giao nhà may: '+[...new Set((d.lines||[]).map(l=>mName(l.to)))].join(', '),at:Date.now()", "'Giao nhà may: '+[...new Set((d.lines||[]).map(l=>mName(l.to)))].join(', '),...(d.nv&&window.kpNg?kpNg.moc(d):{}),at:Date.now()"],
    ["try{if(d.op==='in'&&d.from!=='CUT'&&['cat','theu','may'].includes(d.stage)&&!MMV.some(", "try{if((d.nv&&window.kpNg?kpNg.tru(d):d.op==='in'&&d.from!=='CUT'&&['cat','theu','may'].includes(d.stage))&&!MMV.some("],
    ["h.n+=+o.n||0;h.v+=v}", "if(window.kpNg)kpNg.dem(h,x,+o.n||0);else h.n+=+o.n||0;h.v+=v}"],
    ["x.auto?'Giao nhà may':''", "x.nvp==='ht'?'Giao hoàn thiện':x.auto?'Giao nhà may':''"],
    ["const need=matNeed(L),sh=mMatShort(need);", "const need=window.kpNg?kpNg.canL(L):matNeed(L),sh=mMatShort(need);"],
    ["if(!m||!(q>0))continue;if(sh.includes(x.mat))", "if(!m||!(q>0)||window.kpNg&&!kpNg.dung(x))continue;if(sh.includes(x.mat))"],
    ["['cat','theu','may'].includes(PRD.tab)&&PRD.op==='in'&&INV_FULL", "(window.kpNg?kpNg.xem():['cat','theu','may'].includes(PRD.tab)&&PRD.op==='in')&&INV_FULL"],
    ["for(const x of bomMats(l.code)){if(!MATS[x.mat])continue;const r=X[x.mat]", "for(const x of bomMats(l.code)){if(!MATS[x.mat]||window.kpNg&&!kpNg.thua(u,x))continue;const r=X[x.mat]"],
    ["NVL của số hàng này đã trừ lúc báo cắt.", "NVL đã giao kèm số hàng này thì đã trừ kho lúc giao."],
    ["<label class=\"f\" for=\"imnote\">Ghi chú</label>", "${window.kpNg?kpNg.form(m):''}<label class=\"f\" for=\"imnote\">Ghi chú</label>"],
    ["if(!name)return ivT('Nhập tên nguyên vật liệu');", "if(!name)return ivT('Nhập tên nguyên vật liệu');if(window.kpNg){const x=kpNg.thieu(m);if(x)return ivT(x)}"],
    ["note:$('#imnote').value.trim()};", "note:$('#imnote').value.trim(),...(window.kpNg?kpNg.luu(m):{})};"],
    ["${cvOf(m)?`<div class=\"note\" style=\"margin:0 0 8px\">Mua theo", "${window.kpNg&&!m.fab?`<div class=\"hint\" style=\"margin:0 0 8px\">Giao đi để: ${kpNg.nhan(m)}</div>`:''}${cvOf(m)?`<div class=\"note\" style=\"margin:0 0 8px\">Mua theo"],
    ["khi giao hàng cho nhà may, NVL tự trừ theo định mức.", "khi giao may, giao hoàn thiện, NVL tự trừ theo định mức."],
    ["→ <b>${esc(mName(u))}</b>: ${ls.reduce(", "→ <b>${esc(mName(u))}</b>${d.lg?.[u]?' · Lô '+(+d.lg[u]):''}: ${ls.reduce("],
    ["window.salAI=salAI;window.KPTN=", "window.KPNG={get MP(){return MP},get MU(){return MU},get MATS(){return MATS},get BOM(){return BOM},get P(){return P},get PRD(){return PRD},get SORD(){return SORD},get db(){return db},get me(){return me},set dirty(v){sheetDirty=v},R:k=>R(k),qtyIn:v=>qtyIn(v),fq:n=>fq(n),normOf:m=>normOf(m),bomMats:(c,b)=>bomMats(c,b),cmOf:c=>cmOf(c),cmList:(c,o)=>cmList(c,o),cmRows:o=>cmRows(o),mName:u=>mName(u),costOf:c=>costOf(c),toast:(...a)=>toast(...a),writeErr:e=>writeErr(e),invSoon:()=>invSoon(),sheet:x=>sheet(x),close:()=>close(),renderInv:()=>renderInv(),pen0:(c,s)=>penPer(c,s)};\n{const _b=mtBuild,_h=mtHTML,_u=mtUpd,_s=mtSaveBom,_p=penPer,_i=invMats;mtBuild=function(L){return window.kpNg?kpNg.build(L,_b):_b.apply(this,arguments)};mtHTML=function(MT){const r=_h.apply(this,arguments);return window.kpNg?kpNg.html(MT,r):r};mtUpd=function(MT){const r=_u.apply(this,arguments);window.kpNg&&kpNg.upd(MT);return r};mtSaveBom=async function(MT){return window.kpNg?kpNg.save(MT):_s.apply(this,arguments)};KPNG.pen0=(c,s)=>_p(c,s);window.penPer=penPer=function(c,s){const v=_p.apply(this,arguments);return window.kpNg&&v>0?Math.max(0,v-kpNg.cho(c,s)):v};invMats=function(){const r=_i.apply(this,arguments);try{window.kpNg&&kpNg.nhac()}catch{}return r}}\nwindow.salAI=salAI;window.KPTN="],
  ],  // CR-069: tiền bán lại vải, NVL vào Tồn quỹ, chi tiết Tồn quỹ, Kết sổ (LỆCH-10, Q15); trước đây chỉ vào lãi
  ban_lai_quy: [
    ["if(ok(d)&&d.op==='dmg'&&d.kind!=='gift')add(d,+d.total||0)}catch{}", "if(ok(d)&&d.op==='dmg'&&d.kind!=='gift')add(d,+d.total||0)}catch{}try{for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell')add({method:x.xr.method,at:x.at},+x.xr.amount||0)}catch{}"],
    ["add('Bán thanh lý hàng hỏng',d,+d.total)}catch{}", "add('Bán thanh lý hàng hỏng',d,+d.total)}catch{}try{for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell')add('Bán lại vải, NVL',x.xr,+x.xr.amount||0)}catch{}"],
    ["o.tl=(o.tl||0)+(+d.total)}", "o.tl=(o.tl||0)+(+d.total)}if(typeof MMV!=='undefined')for(const x of MMV)if(x.xr?.kind==='sell'&&x.status!=='deleted'&&inR(x.at))o.cin[x.xr.method==='transfer'?'transfer':'cash']+=+x.xr.amount||0;"],
  ],
  // CR-069: ô Đã trả ngay lớn hơn tiền phiếu thì báo; trước đây máy tự cắt bớt nên sửa phiếu giảm là quỹ tự tăng. Phiếu bằng tệ giữ như cũ (tổng tiền đổi theo tỷ giá hôm trả)
  tra_qua_phieu: [
    ["PD=type==='buy'?mmPd(T0):0;", "PD=type==='buy'?mmPd(T0):0;if(type==='buy'&&!FULL&&!(TG&&TG.on)&&numIn($('#mmpaid')?.value||'')>T0+1)return ivT('Số tiền trả lớn hơn tiền hàng '+money(T0)+'. Sửa lại số tiền trả; phần trả thêm ghi ở nút Trả tiền nhà cung cấp.',7000);"],
    ["PD=SID?pd(TS):TS;", "PD=SID?pd(TS):TS;if(SID&&!FULL&&!(TF&&TF.on)&&numIn($('#fbpaid').value)>TS+1)return ivT('Số tiền trả lớn hơn tiền hàng '+money(TS)+'. Sửa lại số tiền trả; phần trả thêm ghi ở nút Trả tiền nhà cung cấp.',7000);"],
  ],

  // CR-076: từng khoản chi có nút Thanh toán, ngày trả, lịch sử trả (kamy-thanhtoan.js). Tồn quỹ trừ theo ngày trả như Kết sổ; lãi lỗ vẫn theo ngày của khoản chi.
  // Đặt trước an_san_xuat. Nơi mới cộng tiền ra từ capital, matmv vào quỹ thì dùng kpNgayTra, kpTraMua.
  thanh_toan: [
    ["const capDue=L=>", "const kpNgayTra=y=>y.kind==='cap'||y.kind==='draw'?y.at:(y.paidAt||y.at);const kpTraMua=(x,f,t)=>{let rest=bPaid(x),s=0;const ps=x.pays||[],i=a=>(a||0)>=f&&(a||0)<=t,first=Math.max(0,rest-ps.reduce((a,p)=>a+(+p.amount||0),0));if(i(x.at))s+=first;rest-=first;for(const p of ps){const m=Math.min(rest,+p.amount||0);if(m>0){if(i(+p.at||x.at))s+=m;rest-=m}}return s};\nconst capDue=L=>"],
    ["if(ok(x)&&x.type==='buy')o+=bPaid(x)}catch{}try{for(const y of CAPS)if(ok(y)){if(y.kind==='cap')i+=", "if(x.type==='buy'&&x.status!=='deleted')o+=kpTraMua(x,f,t)}catch{}try{for(const y of CAPS)if(ok({status:y.status,at:kpNgayTra(y)})){if(y.kind==='cap')i+="],
    ["if(m>0){add({method:x.method,at:+p.at||x.at},-m);rest-=m}", "if(m>0){if((+p.at||x.at)<=t)add({method:x.method,at:+p.at||x.at},-m);rest-=m}"],
    ["for(const y of CAPS)if(ok(y)){if(y.kind==='cap')add(y,+y.amount);", "for(const y of CAPS)if(ok({status:y.status,at:kpNgayTra(y)})){if(y.kind==='cap')add(y,+y.amount);"],
    ["add('Mua vải, NVL',x,-bPaid(x))", "add('Mua vải, NVL',x,-kpTraMua(x,-Infinity,t))"],
    ["for(const y of CAPS)if(ok(y)){if(y.kind==='cap')add('Góp vốn'", "for(const y of CAPS)if(ok({status:y.status,at:kpNgayTra(y)})){if(y.kind==='cap')add('Góp vốn'"],
    ["kpCn.tag(x):''}${dueH}", "kpCn.tag(x):''}${!isM&&window.kpTt?kpTt.chu(x):dueH}"],
    ["<b class=\"money ${x.kind==='cap'?'neg':''}\">${x.type==='use'?(x.xr?money(x.xr.amount):''):money(amt)}</b></div>`}", "${(b=>!isM&&window.kpTt?kpTt.tien(x,b):b)(`<b class=\"money ${x.kind==='cap'?'neg':''}\">${x.type==='use'?(x.xr?money(x.xr.amount):''):money(amt)}</b>`)}</div>`}"],
    ["function invCaps(q){const [f,t]=rng('iv');let L=CAPS.filter(x=>(x.at||0)>=f&&(x.at||0)<=t);", "function invCaps(q){const [f,t]=rng('iv');let L=window.kpTt?kpTt.list(CAPS,f,t):CAPS.filter(x=>(x.at||0)>=f&&(x.at||0)<=t);"],
    ["${window.kpCn?kpCn.capSel():''}${dateCtl('iv')}`;", "${window.kpCn?kpCn.capSel():''}${dateCtl('iv')}${window.kpTt?kpTt.loc():''}`;"],
    ["<div id=\"icl\"><h3 style=\"margin:10px 0 6px\">${esc(ivLab())}</h3>", "<div id=\"icl\"><h3 style=\"margin:10px 0 6px\">${window.kpTt?.kt==='due'?'Chưa trả, mọi thời gian':(window.kpTt?.kt==='paid'?'Lịch sử trả · ':'')+esc(ivLab())}</h3>"],
    ["Khi trả tiền, mở khoản này và bấm Thanh toán.</div>", "Khi trả tiền thì bấm Thanh toán ở khoản này.</div>${window.kpTt?kpTt.oNgay(E,PD_,V.at):''}"],
    ["{paidAt:Date.now(),paidBy:me||'',paidByName:myNm()}:{})}:{})};b.disabled=true;", "{paidAt:window.kpTt?kpTt.ngayTra(E):Date.now(),paidBy:me||'',paidByName:myNm()}:PD_&&window.kpTt&&kpTt.ngayTra(E)!==(E.paidAt||E.at)?{paidAt:kpTt.ngayTra(E)}:{})}:{})};b.disabled=true;"],
    ["paid:PD,...(PD?{paidAt:now,", "paid:PD,...(PD?{paidAt:window.kpTt?kpTt.ngayTra(null):now,"],
    ["'Đã thanh toán'+(x.paidAt?' · '+when(x.paidAt):'')", "'Đã thanh toán'+(x.paidAt?' · '+when(x.paidAt):'')+(x.paidByName?' · '+esc(x.paidByName):'')"],
    ["'<button class=\"btn\" data-ipay>Thanh toán</button>':''}", "'<button class=\"btn\" data-ipay>Thanh toán</button>':''}${ed&&k==='c'&&window.kpTt?kpTt.nutHuy(x):''}"],
    ["if('ipay' in d)return payItem(k,x);", "if('ipay' in d)return payItem(k,x);if('kptth' in d)return kpTt.huy(x);"],
    ["'Ghi chú','Của nơi']];for(const c of CAPS.filter(c=>(c.at||0)>=f&&(c.at||0)<=t).sort((a,b)=>(b.at||0)-(a.at||0)))", "'Ghi chú','Của nơi','Trạng thái','Ngày trả']];for(const c of (window.kpTt?kpTt.list(CAPS,f,t):CAPS.filter(c=>(c.at||0)>=f&&(c.at||0)<=t)).sort((a,b)=>(b.at||0)-(a.at||0)))"],
    ["c.note||'',window.kpCn?kpCn.placeName(c):''])", "c.note||'',window.kpCn?kpCn.placeName(c):'',capPaid(c)?'Đã trả':'Chưa trả',capPaid(c)?EXD(kpNgayTra(c)):''])"],
    ["window.KPCNA={brAct:", "window.KPTT={payItem:(k,x)=>payItem(k,x),capPaid:x=>capPaid(x),get CAPS(){return CAPS},dat:(i,u)=>{CAPS=CAPS.map(y=>y.id===i?{...y,...u}:y)},money,ymd:d=>ymd(d),dateAt:v=>dateAt(v),renderInv:()=>renderInv(),close:()=>close(),writeErr:e=>writeErr(e)};window.KPCNA={brAct:"],
  ],
  // CR-077: chấm công, lương nhân viên (luong.mjs, kamy-luong.js). Bảng lương cũ trong form chi phí thành nút mở màn lương; đặt sau ung_luong, thanh_toan.
  bang_luong: [
    ["const exEmps=br=>{", "const exEmps=br=>{if(window.kpLg)return [];"],
    ["function exSalHTML(i){const n=", "function exSalHTML(i){if(window.kpLg)return kpLg.nut(i,EXS.br);const n="],
    ["const ebr=EXS.br||'',emps=[...(EXM.emps||[]).filter(e=>e&&(e.br||'')!==ebr),", "const ebr=EXS.br||'',emps=[...(EXM.emps||[]).filter(e=>e&&(window.kpLg||(e.br||'')!==ebr)),"],
    ["function salAI(r){if(!R('i_edit'))return noPerm();", "function salAI(r){if(!R('i_edit'))return noPerm();if(window.kpLg)return kpLg.ai(r);"],
    ["if(d.isc==='sal'){close();capForm('exp');", "if(d.isc==='sal'){close();if(window.kpLg)return kpLg.mo('');capForm('exp');"],
    ["<small>Bảng lương nhiều nhân viên: lương tháng, ngày nghỉ, app tự tính số còn lại</small>", "<small>Chấm công, tăng ca, ứng lương, trả lương từng người</small>"],
    ["&&!(k==='c'&&x.kind==='frt');", "&&!(k==='c'&&(x.kind==='frt'||window.kpLg&&kpLg.la(x)));"],
    ["<button class=\"btn r\" data-idel>Xóa</button>':''}<button class=\"btn g\" data-x>Đóng</button></div>${x.auto?", "<button class=\"btn r\" data-idel>Xóa</button>':''}${k==='c'&&window.kpLg?kpLg.nutPhieu(x):''}<button class=\"btn g\" data-x>Đóng</button></div>${x.auto?"],
    ["$('#gopen')?.addEventListener('click',()=>otView());", "$('#gopen')?.addEventListener('click',()=>otView());\n{const w=$('#hgo');if(w&&!$('#glg'))w.insertAdjacentHTML('beforeend','<button class=\"btn g hgb hgw3\" id=\"glg\" style=\"--hc:var(--ac,#1a56b8);order:20\" hidden><i class=\"hgi\">🕘</i><span class=\"hgt\">Chấm công</span></button>')}window.KPLG={invDoc:i=>invDoc('c',i)};\n{const _g=hgoUpd;hgoUpd=function(){const r=_g.apply(this,arguments);try{window.kpLg?.touch()}catch{}return r}}"],
    ["const BK_COLS=['transfers','recons',", "const BK_COLS=['transfers','emps','attend','recons',"],
    ["const BK_CFG=['openstock','fundopen'];", "const BK_CFG=['openstock','fundopen','luong'];"], // ngày công, giá tăng ca
    ["h('Lương nhân viên hàng loạt')+steps(['Bấm nút tím <b>+ Chi đầu tư / Lương nhân viên</b> → <b>👥 Lương nhân viên</b> (hoặc bấm khung tím Lương nhân viên trong Chi phí hoạt động).','Mỗi nhân viên một dòng: tên (sửa được), <b>Lương tháng</b>, <b>Ngày nghỉ</b>. App tự tính <b>Còn lại</b> = lương tháng − ngày nghỉ × (lương tháng ÷ ngày công).','Ngày công mặc định 26 ngày/tháng, sửa được ở đầu bảng lương. Lương tháng và tên tự nhớ cho lần sau; ngày nghỉ mỗi lần gõ lại.','Nhân viên ứng lương: gõ số tiền vào ô <b>Ứng lương</b>, bấm <b>Xác nhận</b> là lưu ngay. Các lần ứng hiện nhỏ dưới tên, tự trừ vào số Còn lại; ứng quá lương thì số hiện đỏ và trừ tiếp vào kỳ sau.','Bấm <b>+ Thêm nhân viên</b> để thêm, ✕ để bỏ người đã nghỉ (khoản lương cũ vẫn giữ).','Bấm <b>Lưu</b>: mỗi nhân viên ghi thành 1 khoản chi \"Lương nhân viên\" (ghi chú có tên, lương tháng, số ngày nghỉ). Trả xong thì mở khoản đó bấm Thanh toán.'])", "h('Chấm công, lương nhân viên')+steps(['Mở: nút <b>Chấm công</b> ở trang chủ, hoặc <b>+ Chi đầu tư / Lương nhân viên</b> → <b>Lương nhân viên</b>.','Thêm người: điền tên, lương tháng ở cuối bảng lương, bấm <b>Thêm nhân viên</b>.','Thẻ <b>Chấm công</b>: bấm ô Sáng, Chiều, Tăng ca của một ngày, chọn nhiều người một lúc rồi bấm Xác nhận. Bấm ô của từng người để sửa.','Mỗi người có nút <b>Trả lương</b>, <b>Ứng lương</b>, <b>Sửa</b>, <b>Nghỉ làm</b>. Phải trả hết lương mới cho nghỉ làm được.','Tháng chưa trả vẫn giữ lại và báo ở đầu bảng lương. Sửa chấm công sau khi đã trả thì thẻ báo số chênh lệch: bấm <b>Trả thêm</b> hoặc <b>Trừ lần sau</b>.','Bấm <b>Excel bảng lương</b> để tải danh sách, bảng lương, chấm công, chi phí của tháng.'])"],
    ["trả lương Lan 7,8 triệu nghỉ 2 ngày, Hoa 6,5 triệu\", app mở sẵn bảng lương đã điền để kiểm tra rồi bấm Lưu.", "trả lương nhân viên\", app mở màn Lương nhân viên."],
    ["{id:'luong',t:'Trả lương nhân viên hàng loạt (lương tháng, ngày nghỉ)',k:'luong nhan vien tra luong bang luong ngay nghi luong thang cham cong chi dau tu',go:['kho','#ginv','[data-icsal]'],steps:[\n   {s:'#sh [data-isc=\"sal\"]',t:'Bấm \"Lương nhân viên\".'},{s:'#icml [data-exen]',t:'Mỗi dòng một nhân viên: sửa tên nếu cần, bấm \"+ Thêm nhân viên\" để thêm người.'},\n   {s:'#icml [data-exeb]',t:'Gõ lương tháng (lần sau app tự điền lại).'},{s:'#icml [data-exeo]',t:'Gõ số ngày nghỉ, app tự tính lương còn lại (lương 1 ngày = lương tháng ÷ ngày công, mặc định 26).'},\n   {s:'#sh [data-pd]',t:'Chọn \"Đã thanh toán\" hoặc \"Chưa thanh toán\".'},{s:'#sh [data-icok]',t:'Bấm \"Lưu\": mỗi nhân viên ghi thành 1 khoản chi lương.'}]},", "{id:'luong',t:'Chấm công, trả lương nhân viên',k:'luong nhan vien tra luong bang luong ngay nghi luong thang cham cong tang ca ung luong',go:['kho','#ginv','[data-icsal]'],steps:[\n   {s:'#sh [data-isc=\"sal\"]',t:'Bấm \"Lương nhân viên\".'},{s:'#lgten',t:'Thêm người: gõ tên, lương tháng rồi bấm \"Thêm nhân viên\".',opt:1},{s:'#kplgw [data-lg=\"tab\"][data-v=\"cong\"]',t:'Bấm \"Chấm công\" để ghi ai nghỉ, ai tăng ca từng ngày.',opt:1},\n   {s:'#kplgw [data-lg=\"mo\"][data-k=\"pay\"]',t:'Bấm \"Trả lương\" ở từng người, chọn hình thức, ngày trả rồi xác nhận.',opt:1}]},"],
    ["{s:'#icml [data-exsal]',t:'Bấm \"Lương nhân viên\" để mở bảng lương: mỗi nhân viên gõ lương tháng và số ngày nghỉ, app tự tính số còn lại (lương 1 ngày = lương tháng ÷ ngày công, mặc định 26). Sửa tên, thêm, bỏ nhân viên được; lương tháng tự nhớ cho lần sau.',opt:1},", "{s:'#icml [data-lgmo]',t:'Lương nhân viên có màn riêng: bấm để chấm công, ứng lương, trả lương từng người.',opt:1},"],
    ["Bấm \"Lưu\": mỗi hạng mục có tiền (và mỗi nhân viên) ghi thành 1 khoản chi riêng.", "Bấm \"Lưu\": mỗi hạng mục có tiền ghi thành 1 khoản chi riêng."],
  ],
  // CR-075: shop chỉ mua bán thì ẩn hẳn phần sản xuất. settings/app.hide.parts: sx, vai, nvl, gc, gt.
  // Chỉ chặn chỗ hiện (R('m_view'), fabCan, khOk…). R('m_pay') giữ nguyên vì các tổng công nợ đọc nó: số tiền không được đổi khi ẩn.
  // window.KPCUT (trang người cắt) không bị ẩn. Màn mới của phần sản xuất thì hỏi kpAn(<phần>).
  an_san_xuat: [
    ["const R=k=>!!RT[k];", "const kpAn=p=>{try{const h=window.__SET?.hide||{};return !window.KPCUT&&!!((h.parts||[]).includes(p)||p==='sx'&&(h.types||[]).includes('prod'))}catch{return false}};window.kpAn=kpAn;const kpBan=()=>kpAn('sx')&&kpAn('vai')&&kpAn('nvl');const R=k=>!!RT[k]&&!((k==='m_view'||k==='m_edit'||k==='m_done')&&kpAn('sx'));"],
    ["function fabCan(){return INV_FULL&&", "function fabCan(){return INV_FULL&&!kpAn('vai')&&"],
    ["function matLowList(){try{if(!INV_FULL||", "function matLowList(){try{if(!INV_FULL||kpAn('nvl')||"],
    ["nv.hidden=!(INV_FULL&&", "nv.hidden=!(INV_FULL&&!kpAn('nvl')&&"],
    ["if(k==='fab'||k==='npl')return INV_FULL&&", "if(k==='fab'||k==='npl')return INV_FULL&&!kpAn(k==='fab'?'vai':'nvl')&&"],
    ["if(k==='gc')return R('m_view')||R('m_pay')", "if(k==='gc')return !kpAn('gc')&&(R('m_view')||R('m_pay'))"],
    ["if(b)b.hidden=mv;if(mv&&IV.tab==='sup')IV.tab='all'", "if(b)b.hidden=mv||kpAn('nvl');if(mv&&IV.tab==='sup')IV.tab='all';for(const [k,p] of [['mat','nvl'],['cost','gt'],['sup','nvl']]){const x=$('#itab [data-it=\"'+k+'\"]');if(!x)continue;if(k!=='sup')x.hidden=kpAn(p);if(kpAn(p)&&IV.tab===k)IV.tab='all'}"],
    ["if(INV_FULL&&R('i_edit')){T.push(['fab','NCC vải (shop nợ NCC)']);T.push(['npl','NCC nguyên phụ liệu (shop nợ NCC)'])}if(R('m_edit')&&R('m_pay'))", "if(INV_FULL&&R('i_edit')){if(!kpAn('vai'))T.push(['fab','NCC vải (shop nợ NCC)']);if(!kpAn('nvl'))T.push(['npl','NCC nguyên phụ liệu (shop nợ NCC)'])}if(R('m_edit')&&R('m_pay')&&!kpAn('gc'))"],
    ["b:otCanP()&&HASBR(),m:otCanM(),", "b:otCanP()&&HASBR(),m:otCanM()&&!kpAn('nvl'),"],
    ["show=INV_FULL&&(R('i_view')||R('f_edit'))&&", "show=INV_FULL&&!kpAn('nvl')&&!kpAn('gt')&&(R('i_view')||R('f_edit'))&&"],
    ["function matSec(code){if(!(INV_FULL&&", "function matSec(code){if(!(INV_FULL&&!kpAn('nvl')&&!kpAn('gt')&&"],
    ["ok=R('m_pay')&&R('m_view')", "ok=R('m_pay')&&R('m_view')&&!kpAn('gt')"],
    ["${INV_FULL?`<div><b class=\"money\">${money(buy)}</b>", "${INV_FULL&&(buy||!kpAn('nvl')||!kpAn('vai'))?`<div><b class=\"money\">${money(buy)}</b>"],
    ["${INV_FULL?`<div><b class=\"money\">${money(mv)}</b>", "${INV_FULL&&(mv||supOweAll()||!kpAn('nvl')||!kpAn('vai'))?`<div><b class=\"money\">${money(mv)}</b>"],
    ["${sups.length||INV_FULL&&R('i_view')?`<h3", "${sups.some(o=>o.owe)||!(kpAn('nvl')&&kpAn('vai'))&&(sups.length||INV_FULL&&R('i_view'))?`<h3"],
    ["U=pay?SORD.map(st=>[st,mUnits(st).map(([u,x])=>({u,x,w:mWage(u),p:mPaid(u),o:mOwe(u)})).sort((a,b)=>b.o-a.o)]):[];", "U=pay?SORD.map(st=>[st,mUnits(st).map(([u,x])=>({u,x,w:mWage(u),p:mPaid(u),o:mOwe(u)})).sort((a,b)=>b.o-a.o)]).filter(([,L])=>!kpAn('gc')||L.some(o=>o.o)):[];"],
    ["?n.inv:NM0.inv;PRODLAB=", "?n.inv:kpAn('nvl')&&kpAn('vai')?'Chi phí / vốn / lương nhân viên':NM0.inv;PRODLAB="],
    // Câu chữ khi shop chỉ mua bán (kpBan)
    ["<span>Shop đang nợ (NCC, tiền công)</span>", "<span>Shop đang nợ (NCC${kpBan()?'':', tiền công'})</span>"],
    ["tiền, hàng, NVL, vải, khách nợ đang có", "tiền, hàng${kpBan()?'':', NVL, vải'}, khách nợ đang có"],
    ["<span>hao hụt (hỏng, tặng, kiểm kho, vải thừa, hàng lỗi sản xuất)</span>", "<span>hao hụt (hỏng, tặng, kiểm kho${kpBan()?'':', vải thừa, hàng lỗi sản xuất'})</span>"],
    ["<span>tổng tài sản đang có (hàng, vải, NVL, đầu tư)</span>", "<span>tổng tài sản đang có (hàng, ${kpBan()?'':'vải, NVL, '}đầu tư)</span>"],
    ["${INV_FULL?' Tiền mua nguyên vật liệu và tiền công không", "${INV_FULL&&!kpBan()?' Tiền mua nguyên vật liệu và tiền công không"],
    ["<h2 style=\"margin:0\">Shop đang nợ NCC, tiền công</h2>", "<h2 style=\"margin:0\">Shop đang nợ NCC${kpBan()?'':', tiền công'}</h2>"],
    [" let st=$('#setcss');if(!st)", " if(kpAn('sx')||kpAn('vai'))css+='[data-fcrep]{display:none!important}';if(kpAn('nvl'))css+='[data-imbuy]{display:none!important}';if(kpAn('sx'))css+='.kgmb,.kq [data-kq=cret],.kq [data-kq=tret],.kq [data-kq=mret],.kq [data-kq=gret],.kq [data-kq=hret]{display:none!important}';\n let st=$('#setcss');if(!st)"],
    ["if((h.views||[]).includes(cur()))show('kho');", "{const k=['sx','vai','nvl','gc','gt'].map(kpAn).join();if(window._kpAnK!==k){const c=window._kpAnK!=null||k.includes('true');window._kpAnK=k;if(c){const g=$('#gopen .hgt');if(g)g.textContent='Nhập tồn đầu kỳ ('+['hàng','chi nhánh',!kpAn('sx')&&'xưởng',!kpAn('nvl')&&'NVL',!kpAn('vai')&&'vải'].filter(Boolean).join(', ')+')'}if(c&&permReady){try{computePerm()}catch{}try{renderKho();renderPartners()}catch{}}}}\n if((h.views||[]).includes(cur()))show('kho');"],
    ["types:(S0.hide?.types||[]).filter(x=>x!=='inv')}", "types:(S0.hide?.types||[]).filter(x=>x!=='inv'&&x!=='prod'),parts:[...new Set([...(S0.hide?.parts||[]),...((S0.hide?.types||[]).includes('prod')?['sx']:[])])]}"],
    ["${['in','out','ret','rets','pick','prod'].map(k=>`<button class=\"chip${X.hide.types.includes(k)?' on':''}\" data-ht=\"${k}\">${X.hide.types.includes(k)?'☑':'☐'} ${esc(X.names[k]||NM0[k])}</button>`).join('')}</div>", "${['in','out','ret','rets','pick'].map(k=>`<button class=\"chip${X.hide.types.includes(k)?' on':''}\" data-ht=\"${k}\">${X.hide.types.includes(k)?'☑':'☐'} ${esc(X.names[k]||NM0[k])}</button>`).join('')}</div>\n  <div class=\"hint\" style=\"margin:10px 0 4px\">Phần sản xuất, vải, nguyên vật liệu. Shop chỉ mua bán, không sản xuất thì ẩn hết. Chỉ ẩn khỏi màn hình, dữ liệu và số tiền giữ nguyên.</div><div class=\"row\" style=\"gap:6px\"><button class=\"btn g s\" data-hpall>${KPAN.every(([k])=>X.hide.parts.includes(k))?'Hiện lại tất cả':'Ẩn hết phần sản xuất'}</button>${KPAN.map(([k,n])=>`<button class=\"chip${X.hide.parts.includes(k)?' on':''}\" data-hp=\"${k}\">${X.hide.parts.includes(k)?'☑':'☐'} ${n}</button>`).join('')}</div>"],
    ["if(!a.includes(d.ht)&&a.length>=5)return", "if(!a.includes(d.ht)&&a.length>=4)return"],
    ["if(d.ht){const a=X.hide.types;", "if('hpall' in d){X.hide.parts=KPAN.every(([k])=>X.hide.parts.includes(k))?[]:KPAN.map(([k])=>k);draw();return}\n  if(d.hp){const a=X.hide.parts;a.includes(d.hp)?a.splice(a.indexOf(d.hp),1):a.push(d.hp);draw();return}\n  if(d.ht){const a=X.hide.types;"],
    ["if('setok' in d){if(!own){sheetDirty=false;return close()}grab();", "if('setok' in d){if(!own){sheetDirty=false;return close()}grab();{const c=kpAnCon(X.hide.parts.filter(k=>!kpAn(k)));if(c.length&&!await ask('Phần sắp ẩn vẫn còn: '+c.join('; ')+'. Ẩn rồi thì không thấy các mục này để làm tiếp, số tiền vẫn tính như cũ. Vẫn ẩn?','Vẫn ẩn'))return}"],
    ["function openSettings(){const own=", "const KPAN=[['sx','Khu vực sản xuất (cắt, in thêu, may, giặt, hoàn thiện)'],['vai','Vải (nhập, tồn, cây vải, nhà cung cấp vải)'],['nvl','Nguyên vật liệu (nhập, tồn, nhà cung cấp)'],['gc','Nhà gia công, tiền công'],['gt','Giá gia công, giá thành ở mã hàng']];\n" +
      "// Việc còn dở ở phần sắp ẩn, để báo trước khi ẩn\n" +
      "function kpAnCon(L){const o=[],g=f=>{try{return +f()||0}catch{return 0}},n=v=>v.toLocaleString('vi-VN',{maximumFractionDigits:1});if(L.includes('sx')){const q=g(()=>mTot()+mSum(MH.CUT)),c=g(()=>CO.filter(k=>k.status==='open').length);if(q)o.push(n(q)+' cái hàng đang sản xuất');if(c)o.push(n(c)+' phiếu chờ cắt')}\n" +
      " if(L.includes('gc')){const v=g(()=>Object.keys(MU).reduce((a,u)=>a+Math.max(0,mOwe(u)),0));if(v)o.push(money(v)+' tiền công chưa trả')}\n" +
      " for(const [p,f,t] of [['vai',true,'vải'],['nvl',false,'nguyên vật liệu']])if(L.includes(p)){const c=g(()=>Object.values(MATS).filter(m=>!!m.fab===f&&(+m.stock||0)>0).length),v=g(()=>(f?fabSup():nplSup()).reduce((a,s)=>a+Math.max(0,supStat(s.id).owe),0));if(c)o.push(n(c)+' mã '+t+' còn tồn');if(v)o.push(money(v)+' nợ nhà cung cấp '+t)}return o}\n" +
      "function openSettings(){const own="],
  ],
  // CR-083 (mục 65): kênh bán, phí vận chuyển, hoa hồng sale, giảm giá cả đơn trên phiếu bán, phiếu khách trả ở cửa hàng chính và chi nhánh. Khung nhập window.kpKb ở local/kamy-kenhban.js; dòng hàng trên màn hình là giá gốc, lúc lưu mới chia giảm giá vào unit (unit0 giữ giá gốc). Đặt cuối.
  kenh_ban: [
    ["const amt=m=>m&&m.type==='out'&&m.reason==='other'?0:(m.lines||[]).reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0);", "const amt=m=>m&&m.type==='out'&&m.reason==='other'?0:(m.disc?Math.round:Number)((m.lines||[]).reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0));"],
    ["const bAmt=m=>(m.lines||[]).reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0);", "const bAmt=m=>(m.disc?Math.round:Number)((m.lines||[]).reduce((a,l)=>a+(+l.qty||0)*(+l.unit||0),0));"],
    ["if(l.color===color&&l.size===size)return +l.unit||0;if(hit==null)hit=+l.unit||0}}", "if(l.color===color&&l.size===size)return window.kpKb&&type==='ret'?kpKb.giaTra(l):+l.unit||0;if(hit==null)hit=window.kpKb&&type==='ret'?kpKb.giaTra(l):+l.unit||0}}"],
    ["const l=(m.lines||[]).find(x=>x.code===code);if(l)return +l.unit||0}}return +p.price||0}", "const l=(m.lines||[]).find(x=>x.code===code);if(l)return window.kpKb?kpKb.giaTra(l):+l.unit||0}}return +p.price||0}"],
    ["  <select id=\"preason\" class=\"in\" style=\"max-width:280px\"><option value=\"store\">Bán tại cửa hàng</option><option value=\"online\">Bán online</option><option value=\"other\">Xuất khác (hỏng, tặng…)</option></select></div>", "  <div class=\"row\" style=\"gap:8px\"><select id=\"preason\" class=\"in\" style=\"max-width:280px\"><option value=\"store\">Bán tại cửa hàng</option><option value=\"online\">Bán online</option><option value=\"other\">Xuất khác (hỏng, tặng…)</option></select><button type=\"button\" class=\"btn g kpkbn\" id=\"kpkbp\" data-kpkb=\"p\" data-nopin hidden>📂 Kênh bán / chi phí phát sinh</button></div><div class=\"kpkbt\" id=\"kpkbpt\" hidden></div></div>"],
    ["$('#preasonw').hidden=t!=='out'&&t!=='pick';partSel();", "$('#preasonw').hidden=t!=='out'&&t!=='pick';window.kpKb&&kpKb.veP(t,PL.length);partSel();"],
    ["PL.length=0;$('#pq').value='';PICK_SRC=null;PICK_EDIT=null;pkMode();renderPhieu()};", "PL.length=0;window.kpKb&&kpKb.xoa();$('#pq').value='';PICK_SRC=null;PICK_EDIT=null;pkMode();renderPhieu()};"],
    ["openConfirm({type:PT,reason:$('#preason').value,", "openConfirm({type:PT,...(PT==='out'&&window.kpKb?{kb:kpKb.P()}:{}),reason:$('#preason').value,"],
    ["if($('#preason')&&C.type==='out')$('#preason').value=C.reason;", "if($('#preason')&&C.type==='out'){$('#preason').value=C.reason;window.kpKb&&kpKb.veP()}"],
    ["lines:ph,pickSrc:PICK_SRC,pickEdit:PICK_EDIT}}", "lines:ph,pickSrc:PICK_SRC,pickEdit:PICK_EDIT,kb:PT==='out'&&window.kpKb?kpKb.P():null}}"],
    ["fillPhieu(p.lines||[]);pkMode()}", "fillPhieu(p.lines||[]);pkMode();window.kpKb&&kpKb.lay(p.kb)}"],
    ["edit:o.edit||null,queue:o.queue||null,pick:o.pick||null};", "edit:o.edit||null,queue:o.queue||null,pick:o.pick||null,kb:window.kpKb?o.kb||kpKb.of(o.edit):null};"],
    ["const sumR=()=>R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0);\n", "const sumR=()=>R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0)-(C.kb?kpKb.giam(C,R):0);\n"],
    ["const bad=errs.some(isE)||!R.length||perr||kle||nsup||!!tgBad;", "const kbb=C.kb?kpKb.bad(C,R):'',bad=errs.some(isE)||!R.length||perr||kle||nsup||!!tgBad||!!kbb;"],
    ["<option value=\"other\"${C.reason==='other'?' selected':''}>Xuất khác (hỏng, tặng)</option></select>`:''}", "<option value=\"other\"${C.reason==='other'?' selected':''}>Xuất khác (hỏng, tặng)</option></select>${C.kb?kpKb.nut(C,()=>R,draw,!!C.pick&&!C.edit):''}`:''}"],
    ["if(el.id==='ct-r'){C.reason=el.value;draw();return}", "if(el.id==='ct-r'){C.reason=el.value;if(C.kb)C.kb.kenh='';draw();return}"],
    ["Cộng hàng trả lại vào kho</label>`:''}</div>\n", "Cộng hàng trả lại vào kho</label>`:''}</div>${C.kb&&C.type==='ret'?kpKb.tra(C,()=>R,draw):''}\n"],
    ["<div class=\"tot\"><span>Tổng tiền hàng</span><b class=\"money\">${money(tot)}</b>", "<div class=\"tot\">${C.kb?kpKb.dongC(C,R):''}<span>${C.kb&&kpKb.giam(C,R)?'Khách phải trả':'Tổng tiền hàng'}</span><b class=\"money\">${money(tot)}</b>"],
    ["${bad&&R.length&&!kle&&!nsup?", "${bad&&R.length&&!kle&&!nsup&&!kbb?"],
    ["${C.type==='out'?' · '+esc(REASON[C.reason]||''):''}</div></div>", "${C.type==='out'?' · '+esc(window.kpKb?kpKb.tenC(C):REASON[C.reason]||''):''}</div></div>"],
    ["  <span>Tổng ${qty} sản phẩm</span><b class=\"money\">${money(tot)}</b>\n", "  ${C.kb?kpKb.dongC(C,R):''}<span>Tổng ${qty} sản phẩm</span><b class=\"money\">${money(tot)}</b>\n"],
    ["${C.note?' Ghi chú: '+esc(C.note):''}</div></div>\n", "${C.note?' Ghi chú: '+esc(C.note):''}${C.kb?kpKb.tomC(C,R):''}</div></div>\n"],
    ["function orderExplain(C,R){const tot=R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0),", "function orderExplain(C,R){const tot=R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0)-(C.kb?kpKb.giam(C,R):0),"],
    ["zPlan(lines,C.type,C.edit);if(C.type==='out'&&C.reason!=='other'&&!C.partner){", "if(window.kpKb){const kbm=kpKb.bad(C,lines);if(kbm)return toast(kbm,5000),false;C.kbp=kpKb.put(C,lines);lines=kpKb.chia(C,lines)}zPlan(lines,C.type,C.edit);if(C.type==='out'&&C.reason!=='other'&&!C.partner){"],
    ["...(l.z0>0?{z0:l.z0}:{}),unit:+l.unit||0,cost:C.type==='in'&&(+l.unit>0||C.fx&&'fx' in C.fx)?+l.unit||0:oc(l)})),...(C.fx||{}),", "...(l.z0>0?{z0:l.z0}:{}),unit:+l.unit||0,...(l.unit0!=null?{unit0:l.unit0}:{}),cost:C.type==='in'&&(+l.unit>0||C.fx&&'fx' in C.fx)?+l.unit||0:oc(l)})),...(C.fx||{}),...(C.kbp||{}),"],
    ["...(l.z0>0?{z0:l.z0}:{}),unit:+l.unit||0,cost:C.type==='in'?(+l.unit||0):(typeof pcost==='function'?pcost(l.code,l.color,costAt[l.code]):costAt[l.code])})),...(C.fx||{}),", "...(l.z0>0?{z0:l.z0}:{}),unit:+l.unit||0,...(l.unit0!=null?{unit0:l.unit0}:{}),cost:C.type==='in'?(+l.unit||0):(typeof pcost==='function'?pcost(l.code,l.color,costAt[l.code]):costAt[l.code])})),...(C.fx||{}),...(C.kbp||{}),"],
    ["  if(C.type==='out'&&C.reason!=='other')LAST_SALE=ref.id;", "  window.kpKb&&kpKb.xoa();if(C.type==='out'&&C.reason!=='other')LAST_SALE=ref.id;"],
    ["size:l.size,qty:+l.qty||0,price:+l.unit||0})),paid:pays.reduce", "size:l.size,qty:+l.qty||0,price:(+(l.unit0??l.unit)||0)})),paid:pays.reduce"],
    ["${m.type==='out'&&REASON[m.reason]?`<span>Kênh bán</span><b>${esc(REASON[m.reason])}</b>`:''}", "${m.type==='out'&&REASON[m.reason]?`<span>Kênh bán</span><b>${esc(window.kpKb?kpKb.ten(m):REASON[m.reason])}</b>`:''}"],
    ["<td class=\"r\">${Math.round(+l.unit||0).toLocaleString('vi-VN')}</td><td class=\"r\"><b>${Math.round(l.qty*(+l.unit||0)).toLocaleString('vi-VN')}</b></td>`:''}</tr>`).join('')}</tbody></table>\n ${mo?`<div class=\"inv-sum\"><span>Tổng số lượng</span><b>${qty} sản phẩm</b><span>Tổng tiền hàng</span>", "<td class=\"r\">${Math.round(+(l.unit0??l.unit)||0).toLocaleString('vi-VN')}</td><td class=\"r\"><b>${Math.round(l.qty*(+(l.unit0??l.unit)||0)).toLocaleString('vi-VN')}</b></td>`:''}</tr>`).join('')}</tbody></table>\n ${mo?`<div class=\"inv-sum\"><span>Tổng số lượng</span><b>${qty} sản phẩm</b>${window.kpKb?kpKb.dong(m):''}<span>${+m.disc>0?'Khách phải trả':'Tổng tiền hàng'}</span>"],
    ["· ${l.qty}${mo?' x '+v(l.unit):''}</span>${mo?`<b>${v(l.qty*(+l.unit||0))}</b>`:''}", "· ${l.qty}${mo?' x '+v(+(l.unit0??l.unit)||0):''}</span>${mo?`<b>${v(l.qty*(+(l.unit0??l.unit)||0))}</b>`:''}"],
    [" ${mo?`<div class=\"t-tln t-big\"><span>Tổng tiền</span>", " ${mo?`${window.kpKb?kpKb.dongTem(m):''}<div class=\"t-tln t-big\"><span>Tổng tiền</span>"],
    [" sheet(`${invoiceHTML(m)}\n", " sheet(`${invoiceHTML(m)}${window.kpKb?kpKb.noi(m):''}\n"],
    [" const rows=PV.map(p=>({p,q:sold[p.code]||0}))", " window.kpKb&&kpKb.baoCao(from,to);const rows=PV.map(p=>({p,q:sold[p.code]||0}))"],
    ["'<div class=\"hint\">Chưa bán được mã nào trong kỳ.</div>'}`}", "'<div class=\"hint\">Chưa bán được mã nào trong kỳ.</div>'}${window.kpKb?kpKb.bang(ids,f,t):''}`}"],
    ["r.vc=Math.round(r.vc);r.owe=r.nccH+r.nccM+r.xuong+r.khDu+r.vc;", "r.sl=0;try{const z=kpVc.von();r.vc-=z.tru;r.sl=Math.round(z.sale);r.pre+=z.pre;r.all+=z.pre}catch{}r.vc=Math.round(r.vc);r.owe=r.nccH+r.nccM+r.xuong+r.khDu+r.vc+r.sl;"],
    ["row('Đơn vị vận chuyển',v.vc)]", "row('Đơn vị vận chuyển',v.vc),row('Nhân viên sale',v.sl)]"],
    ["sup:pre.sup||'',supName:pre.supName||''};\n", "sup:pre.sup||'',supName:pre.supName||'',kb:window.kpKb?pre.kb||kpKb.of(pre.edit&&type!=='pick'?BM.find(m=>m.id===pre.edit):null):null};\n"],
    ["if(l.unit!=null&&l.unit!=='')BS.pr[l.code]=+l.unit}\n", "if(l.unit!=null&&l.unit!=='')BS.pr[l.code]=+(l.unit0??l.unit)}\n"],
    [" ${t==='ret'?`<label class=\"chip\" style=\"margin-top:10px\"><input type=\"checkbox\" id=\"bs-rs\"${BS.restock?' checked':''}> Cộng hàng trả lại vào tồn chi nhánh</label>`:''}\n", " ${t==='out'&&BS.kb?`<div style=\"margin-top:10px\" id=\"kpkbb\">${kpKb.nut(BS,bsLines,bsKeep)}</div>`:''}\n ${t==='ret'?`<label class=\"chip\" style=\"margin-top:10px\"><input type=\"checkbox\" id=\"bs-rs\"${BS.restock?' checked':''}> Cộng hàng trả lại vào tồn chi nhánh</label>${BS.kb?`<div id=\"kpkbb\">${kpKb.tra(BS,bsLines,bsKeep)}</div>`:''}`:''}\n"],
    ["if('bsfull' in d){const T=bsLines().reduce((a,l)=>a+l.qty*l.unit,0);BS.paid=String(T);", "if('bsfull' in d){const L9=bsLines(),T=L9.reduce((a,l)=>a+l.qty*l.unit,0)-(BS.kb?kpKb.giam(BS,L9):0);BS.paid=String(T);"], ["if(r.paidFull&&BS){const T=bsLines().reduce((a,l)=>a+l.qty*l.unit,0);BS.paid=String(T);", "if(r.paidFull&&BS){const L9=bsLines(),T=L9.reduce((a,l)=>a+l.qty*l.unit,0)-(BS.kb?kpKb.giam(BS,L9):0);BS.paid=String(T);"],
    ["const Q=L.reduce((a,l)=>a+l.qty,0),T=L.reduce((a,l)=>a+l.qty*l.unit,0);const w=$('#bstot');if(w)w.innerHTML=Q?`<div class=\"tot\" style=\"margin-top:8px\"><span>Tổng", "const Q=L.reduce((a,l)=>a+l.qty,0),T=L.reduce((a,l)=>a+l.qty*l.unit,0)-(BS.kb?kpKb.giam(BS,L):0);if(BS.kb&&BS.type==='ret'&&$('#kpkbb')&&!$('#kpkbb').contains(document.activeElement))$('#kpkbb').innerHTML=kpKb.tra(BS,bsLines,bsKeep);const w=$('#bstot');if(w)w.innerHTML=Q?`<div class=\"tot\" style=\"margin-top:8px\">${BS.kb?kpKb.dongC(BS,L):''}<span>Tổng"],
    ["const Q=L.reduce((a,l)=>a+l.qty,0),T=L.reduce((a,l)=>a+l.qty*l.unit,0);let paid=", "if(BS.kb){const m=kpKb.bad(BS,L);if(m)return toast(m,5000)}const Q=L.reduce((a,l)=>a+l.qty,0),T=L.reduce((a,l)=>a+l.qty*l.unit,0)-(BS.kb?kpKb.giam(BS,L):0);let paid="],
    [" <div class=\"tot\" style=\"margin-top:8px\"><span>Tổng ${Q} sản phẩm</span><b class=\"money\">${brPriced(t)?money(T):''}</b>", " <div class=\"tot\" style=\"margin-top:8px\">${BS.kb?kpKb.dongC(BS,L):''}<span>Tổng ${Q} sản phẩm</span><b class=\"money\">${brPriced(t)?money(T):''}</b>"],
    [" ${BS.note?`<div class=\"hint\">Ghi chú: ${esc(BS.note)}</div>`:''}\n <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-y>", " ${BS.note?`<div class=\"hint\">Ghi chú: ${esc(BS.note)}</div>`:''}${BS.kb?`<div class=\"hint\">${kpKb.tomC(BS,L).replace(/^<br>/,'')}</div>`:''}\n <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-y>"],
    ["if(t==='buy')return kpCn.saveBuy(BS,L,paid);", "if(t==='buy')return kpCn.saveBuy(BS,L,paid);const kbp=window.kpKb&&(t==='out'||t==='ret')?kpKb.put(BS,L):{};if(window.kpKb&&t==='out')L=kpKb.chia(BS,L);"],
    ["note:BS.note.slice(0,300),editedAt:now,", "note:BS.note.slice(0,300),...kbp,editedAt:now,"],
    ["Object.assign(old,{partner:BS.partner||'',lines:L,note:BS.note.slice(0,300)});", "Object.assign(old,{partner:BS.partner||'',lines:L,note:BS.note.slice(0,300),...kbp});"],
    ["unit:t==='wsh'?BS.unit:'',note:BS.note.slice(0,300),by:me||''", "unit:t==='wsh'?BS.unit:'',note:BS.note.slice(0,300),...kbp,by:me||''"],
    ["<td class=\"r\">${vn(l.unit)}</td><td class=\"r\"><b>${money(l.qty*l.unit)}</b></td>`:''}</tr>`).join('')).join('')}", "<td class=\"r\">${vn(+(l.unit0??l.unit)||0)}</td><td class=\"r\"><b>${money(l.qty*(+(l.unit0??l.unit)||0))}</b></td>`:''}</tr>`).join('')).join('')}"],
    ["padding:10px 0 0\"><span>Tổng ${bQty(m)} sản phẩm</span>", "padding:10px 0 0\">${pr&&window.kpKb?kpKb.dong(m):''}<span>Tổng ${bQty(m)} sản phẩm</span>"],
    ["<div id=\"bdv\">${bDocHTML(m)}</div>\n", "<div id=\"bdv\">${bDocHTML(m)}</div>${window.kpKb?kpKb.noi(m):''}\n"],
    ["Tồn chi nhánh sẽ âm: ${esc(neg.join(', '))}</b>.`:''} Khôi phục lại được.`", "Tồn chi nhánh sẽ âm: ${esc(neg.join(', '))}</b>.`:''} Khôi phục lại được.${window.kpVc?kpVc.backMsg('bm-'+m.id):''}`"],
  ],
  // CR-083: mạng chậm, đang lưu mà quay lại bấm lưu lần nữa thì phiếu ghi trùng. Khóa window.kpLuu (tự hết sau 60 giây) cho phiếu cửa hàng chính và chi nhánh; brCommit giữ đúng phiếu đang lưu. Đặt sau kenh_ban.
  khoa_luu: [
    ["t.disabled=true;t.textContent='Đang lưu…';const ok=await apply(C,R);if(ok){", "if(Date.now()-(window.kpLuu||0)<6e4)return toast('Phiếu đang lưu, đợi một chút.',3000);window.kpLuu=Date.now();t.disabled=true;t.textContent='Đang lưu…';let ok=false;try{ok=await apply(C,R)}finally{window.kpLuu=0}if(ok){"],
    ["else if('back' in t.dataset){C.step='';draw();$('#sh').scrollTop=0}", "else if('back' in t.dataset){if(Date.now()-(window.kpLuu||0)<6e4)return toast('Phiếu đang lưu, đợi một chút.',3000);C.step='';draw();$('#sh').scrollTop=0}"],
    ["async function brCommit(L,paid){const t=BS.type,", "function brCommit(L,paid){return brCommit0(L,paid,BS)}async function brCommit0(L,paid,BS){const t=BS.type,"],
    ["$('#sh2').onclick=async e=>{if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');return}const y=e.target.closest('[data-y]');if(!y)return;y.disabled=true;const id=await brCommit(L,paid);if(id){", "$('#sh2').onclick=async e=>{if(!e.target.closest('[data-n],[data-y]'))return;if(Date.now()-(window.kpLuu||0)<6e4)return toast('Phiếu đang lưu, đợi một chút.',3000);if(e.target.closest('[data-n]')){$('#ov2').classList.remove('on');return}const y=e.target.closest('[data-y]'),B0=BS;window.kpLuu=Date.now();y.disabled=true;let id=null;try{id=await brCommit(L,paid)}finally{window.kpLuu=0}if(id&&BS!==B0)return;if(id){"],
  ],
  // CR-085: hàng tặng trên từng dòng, bớt phần lẻ cho khách lẻ (kpKb), Chủ shop vẫn chuyển khi kho tổng thiếu (BS.force). Đặt sau khoa_luu.
  noi_ban_hang: [
    ["const amt=m=>m&&m.type==='out'&&m.reason==='other'?0:(m.disc?Math.round:Number)(", "const amt=m=>m&&m.type==='out'&&m.reason==='other'?0:(m.disc||(m.lines||[]).some(l=>l.tang)?Math.round:Number)("],
    ["const bAmt=m=>(m.disc?Math.round:Number)(", "const bAmt=m=>(m.disc||(m.lines||[]).some(l=>l.tang)?Math.round:Number)("],
    [",uTouched:i.price!=null}});\n", ",uTouched:i.price!=null,...(+i.tang>0?{tang:+i.tang}:{})}});\n"],
    ["data-f=\"line\" value=\"${((r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label></div>`}", "data-f=\"line\" value=\"${((C.kb?kpKb.thu(C,r):r.qty||0)*(r.unit||0)).toLocaleString('vi-VN')}\"></label>${C.kb?kpKb.oTang(C,r,i):''}</div>`}"],
    ["  if(f==='qty')R[i].qty=Math.max(0,Math.round(+el.value||0));else if(f==='unit')", "  if(f==='tang'){R[i].tang=Math.min(R[i].qty||0,Math.max(0,Math.round(+el.value||0)));return draw()}if(f==='qty')R[i].qty=Math.max(0,Math.round(+el.value||0));else if(f==='unit')"],
    ["else if(f==='line'){const q=R[i].qty||1;", "else if(f==='line'){const q=(C.kb?kpKb.thu(C,R[i]):R[i].qty)||1;"],
    ["hoặc chọn khách có tên nếu bán nợ.</span>`:''}", "hoặc chọn khách có tên nếu bán nợ.${C.kb?'<br>'+kpKb.nutBot(C,tot,C.paid):''}</span>`:''}"],
    ["<span>${C.kb&&kpKb.giam(C,R)?'Khách phải trả':'Tổng tiền hàng'}</span>", "<span>${C.kb&&kpKb.giam(C,R)?C.type==='ret'?'Phải hoàn khách':'Khách phải trả':'Tổng tiền hàng'}</span>"],
    ["${r.qty} × ${Math.round(+r.unit||0).toLocaleString('vi-VN')}</td>", "${r.qty}${C.kb&&(C.type==='ret'||C.type==='out'&&C.reason!=='other')?kpKb.nhan(r):''} × ${Math.round(+r.unit||0).toLocaleString('vi-VN')}</td>"],
    ["...(l.unit0!=null?{unit0:l.unit0}:{}),cost:C.type==='in'&&(+l.unit>0", "...(l.unit0!=null?{unit0:l.unit0}:{}),...(l.tang>0?{tang:l.tang}:{}),cost:C.type==='in'&&(+l.unit>0"],
    ["...(l.unit0!=null?{unit0:l.unit0}:{}),cost:C.type==='in'?(+l.unit||0):(typeof pcost", "...(l.unit0!=null?{unit0:l.unit0}:{}),...(l.tang>0?{tang:l.tang}:{}),cost:C.type==='in'?(+l.unit||0):(typeof pcost"],
    ["price:(+(l.unit0??l.unit)||0)})),paid:pays.reduce", "price:(+(l.unit0??l.unit)||0),tang:l.tang})),paid:pays.reduce"],
    ["paid:C.paidTouched?C.paid:undefined,method:C.method,note:C.note};\n", "tang:Object.fromEntries(R.filter(r=>r.tang>0).map(r=>[r.code+'|'+r.color+'|'+r.size,r.tang])),paid:C.paidTouched?C.paid:undefined,method:C.method,note:C.note};\n"],
    ["const u=ST.units[l.code+'|'+l.color+'|'+l.size];if(u!=null)l.price=u}", "const k=l.code+'|'+l.color+'|'+l.size,u=ST.units[k];if(u!=null)l.price=u;if(ST.tang?.[k])l.tang=Math.min(l.qty,ST.tang[k])}"],
    ["${m.type==='adj'&&l.qty>0?'+':''}${l.qty}</td>${mo?`<td class=\"r\">${Math.round(+(l.unit0", "${m.type==='adj'&&l.qty>0?'+':''}${l.qty}${window.kpKb?kpKb.nhan(l):''}</td>${mo?`<td class=\"r\">${Math.round(+(l.unit0"],
    ["<span>${+m.disc>0?'Khách phải trả':'Tổng tiền hàng'}</span>", "<span>${window.kpKb&&kpKb.coTru(m)?m.type==='ret'?'Phải hoàn khách':'Khách phải trả':'Tổng tiền hàng'}</span>"],
    ["· ${l.qty}${mo?' x '+v(+(l.unit0??l.unit)||0):''}</span>", "· ${l.qty}${window.kpKb?kpKb.nhan(l):''}${mo?' x '+v(+(l.unit0??l.unit)||0):''}</span>"],
    ["<td class=\"r\">${l.qty}</td>${pr?`<td class=\"r\">${vn(+(l.unit0", "<td class=\"r\">${l.qty}${window.kpKb?kpKb.nhan(l):''}</td>${pr?`<td class=\"r\">${vn(+(l.unit0"],
    ["L.push({code:c,color:co,size:sz,qty:q,unit:brPriced(BS.type)?bsPrice(c,co,sz):0,", "L.push({code:c,color:co,size:sz,qty:q,...(window.kpKb&&(BS.type==='out'||BS.type==='ret')?kpKb.tangB(BS,c,k):{}),unit:brPriced(BS.type)?bsPrice(c,co,sz):0,"],
    ["BS.pr[l.code]=+(l.unit0??l.unit)}\n", "BS.pr[l.code]=+(l.unit0??l.unit);if(l.tang>0){const tg=BS.tg=BS.tg||{};tg[l.code+'|'+k]=(tg[l.code+'|'+k]||0)+l.tang}}\n"],
    ["if(short.length&&['in','back','wsh','xout'].includes(t))return toast(`Không lưu được: vượt tồn ${t==='in'?'kho tổng':'chi nhánh'} (${short.join('; ')}). Cách sửa: giảm số lượng cho bằng số còn, hoặc nhập hàng vào ${t==='in'?'kho tổng':'chi nhánh'} trước.`,9000);", "BS.force=t==='in'&&short.length>0&&!BS.edit&&!!window.kpXf?.boss?.();if(short.length&&!BS.force&&['in','back','wsh','xout'].includes(t))return toast(`Không lưu được: vượt tồn ${t==='in'?'kho tổng':'chi nhánh'} (${short.join('; ')}). Cách sửa: giảm số lượng cho bằng số còn, hoặc nhập hàng vào ${t==='in'?'kho tổng':'chi nhánh'} trước${t==='in'?', hoặc nhờ Chủ shop chuyển':''}.`,9000);"],
    ["<td class=\"r\">${l.qty}</td>${brPriced(t)?`<td class=\"r\">${money(l.qty*l.unit)}</td>`:''}</tr>`", "<td class=\"r\">${l.qty}${window.kpKb?kpKb.nhan(l):''}</td>${brPriced(t)?`<td class=\"r\">${money(l.qty*l.unit)}</td>`:''}</tr>`"],
    ["T-paid>0&&t==='out'?'<div class=\"note\">Khách lẻ chưa trả đủ, khoản thiếu không ghi nợ cho ai. Quay lại chọn tên khách nếu muốn ghi nợ.</div>'", "T-paid>0&&t==='out'?'<div class=\"note\">Khách lẻ chưa trả đủ, khoản thiếu không ghi nợ cho ai. Quay lại chọn tên khách nếu muốn ghi nợ.'+(window.kpKb?'<br>'+kpKb.nutBot(BS,T,paid):'')+'</div>'"],
    ["<button class=\"btn\" data-y>${BS.edit?'Xác nhận sửa':'Xác nhận'}</button>", "<button class=\"btn\" data-y>${BS.edit?'Xác nhận sửa':BS.force?'Vẫn chuyển':'Xác nhận'}</button>"],
    ["$('#sh2').onclick=async e=>{if(!e.target.closest('[data-n],[data-y]'))return;", "$('#sh2').onclick=async e=>{const bt=e.target.closest('[data-kpbot]');if(bt){kpKb.bot(BS,L,bt.dataset.kpbot);bsKeep();return bsConfirm()}if(!e.target.closest('[data-n],[data-y]'))return;"],
    ["if(window.kpKb&&t==='out')L=kpKb.chia(BS,L);", "if(window.kpKb&&(t==='out'||t==='ret'))L=kpKb.chia(BS,L);"],
  ],
  // CR-087: dòng chữ đỏ ở báo cáo khi tháng trong kỳ chưa trả đủ lương (kpLg.nhac ở kamy-luong.js); Báo cáo, Tổng quan thêm Tháng này, Tháng trước; không đổi số nào. Đặt sau kenh_ban, bang_luong.
  nhac_luong: [
    ["[[1,'Hôm nay'],[7,'7 ngày'],[30,'30 ngày'],[0,'Tất cả'],[-1,'Chọn ngày…']]).map(", "[[1,'Hôm nay'],[7,'7 ngày'],[30,'30 ngày'],...(id==='rp'||id==='iv'?[[-2,'Tháng này'],[-5,'Tháng trước']]:[]),[0,'Tất cả'],[-1,'Chọn ngày…']]).map("],
    ["function rngLabel(id){const g=RG[id];", "function rngLabel(id){const g=RG[id];if((id==='rp'||id==='iv')&&(g.d===-2||g.d===-5)){const d=new Date();d.setDate(1);if(g.d===-5)d.setMonth(d.getMonth()-1);return 'Tháng '+(d.getMonth()+1)+'/'+d.getFullYear()+' · '}"],
    ["const ivLab=()=>(ivInit(),RG.iv.d)===-1?", "const ivLab=()=>[-1,-2,-5].includes((ivInit(),RG.iv.d))?"],
    ["<tr><td>${x.m}/${x.y}</td><td>${money(x.rev)}</td>", "<tr><td>${x.m}/${x.y}${window.kpLg?kpLg.nhacO(x.y+'-'+String(x.m).padStart(2,'0')):''}</td><td>${money(x.rev)}</td>"],
    ["window.kpKb&&kpKb.baoCao(from,to);const rows=", "window.kpKb&&kpKb.baoCao(from,to);window.kpLg&&kpLg.baoCao(from,to);const rows="],
    ["Kết quả kinh doanh · ${esc(ivLab())}</h3>", "Kết quả kinh doanh · ${esc(ivLab())}</h3>${window.kpLg?kpLg.nhac(f,t):''}"],
    ["<h3 style=\"margin:12px 0 6px\">📈 Lãi</h3>", "<h3 style=\"margin:12px 0 6px\">📈 Lãi</h3>${window.kpLg?kpLg.nhac(...rng('ks')):''}"],
    ["${esc(rngLabel('br').replace(/ · $/,'')||'Tất cả')}</div><div class=\"kp\">\n <div><b>${x.sold-x.retQ}</b>", "${esc(rngLabel('br').replace(/ · $/,'')||'Tất cả')}</div>${window.kpLg?kpLg.nhac(f,t,ids):''}<div class=\"kp\">\n <div><b>${x.sold-x.retQ}</b>"],
  ],
  // CR-090: giao sang hoàn thiện chia thêm màu, dòng phiếu mang c0 là màu gốc (kamy-mauthem.js, mauthem.mjs). Đặt cuối.
  mau_them: [
    ["d.from)add(d.from,l.code,l.color,-q)", "d.from)add(d.from,l.code,l.c0||l.color,-q)"],
    ["function mReset(keepTab){PRD.loc=null;", "function mReset(keepTab){PRD.mau={};PRD.loc=null;"],
    ["PRD.q[c+'|'+co+'|'+x]||0));return Math.max(0,h-o)};", "PRD.q[c+'|'+co+'|'+x]||0));if(window.kpMau)o+=kpMau.tong(c,co);return Math.max(0,h-o)};"],
    ["${mRateTd(c,co,HC)}</tr>`).join('')}</tbody></table></div></div>`;", "${mRateTd(c,co,HC)}</tr>${window.kpMau?kpMau.dong(c,co,DC,mRateOn(c,HC)):''}`).join('')}</tbody></table></div></div>`;"],
    ["function mCollect(){", "window.KPMA={get PRD(){return PRD},get P(){return P},get MU(){return MU},cam:u=>kpMH(u),o:k=>mCell(k),ve:()=>renderMLines()};\nfunction mCollect(){"],
    ["const [code,color,x]=k.split('|');\n  if(op==='in'){", "const [code,color,x,c2]=k.split('|');\n  if(op==='in'){"],
    ["else if(t!=='ht'){if(!PRD.dst.includes(x))continue;L.push({code,color,qty:q,to:x})}", "else if(t!=='ht'){if(!PRD.dst.includes(x)||c2&&!(window.kpMau&&kpMau.duoc(x)))continue;L.push(c2?{code,color:c2,qty:q,to:x,c0:color}:{code,color,qty:q,to:x})}"],
    ["for(const l of L){const k=l.code+'|'+l.color;use[k]=(use[k]||0)+l.qty}", "for(const l of L){const k=l.code+'|'+(l.c0||l.color);use[k]=(use[k]||0)+l.qty}"],
    ["const mWD=k=>{const [c,co]=k.split('|');return co!=null?mLineRate(c,co).r:mRateV(c)};", "const mWD=k=>{const [c,co]=k.split('|');if(co==null)return mRateV(c);const S=L.filter(l=>l.code===c&&l.color===co),g=S.length&&S.every(l=>l.c0)?S[0].c0:co;return mLineRate(c,g).r||mRateV(c)};"],
    ["<td>${esc(l.color)}</td>${sz&&u==='KHO'?", "<td>${esc(l.color)}${window.kpMau?kpMau.nhan(l):''}</td>${sz&&u==='KHO'?"],
    ["<td>${esc(l.color)}</td>${zz?", "<td>${esc(l.color)}${window.kpMau?kpMau.nhan(l):''}</td>${zz?"],
    ["const v=((H[d.from]||{})[l.code]||{})[l.color]||0;if(v<0)bad.push(mName(d.from)+' '+l.code+' '+l.color)}", "const co=l.c0||l.color,v=((H[d.from]||{})[l.code]||{})[co]||0;if(v<0)bad.push(mName(d.from)+' '+l.code+' '+co)}"],
    ["take(P_(d.from,l.sua&&!d.s0?k+'~s':k),q)", "take(P_(d.from,l.c0?K(l.code,l.c0):l.sua&&!d.s0?k+'~s':k),q)"],
    ["const up=f14Up(s,code,color,memo,dep+1)", "const up=f14Up(s,code,l.c0&&color!=null?l.c0:color,memo,dep+1)"],
  ],
  // CR-091: nút Tạo từ Excel ở màn Vải, NVL (kamy-tonexcel.js).
  // CR-092: hàng cắt đầu kỳ (op ot vào CUT) tính là đã cắt ở màn Hàng cắt giao đi.
  cat_dau_ky: [
    ["for(const d of MP){if(d.stage==='cat'&&d.op==='in'&&d.from!=='CUT'){for(const l of d.lines||[]){if(l.to==='LOSS')continue;const x=g(l.code);", "for(const d of MP){if(d.stage==='cat'&&(d.op==='in'||d.op==='ot')&&d.from!=='CUT'){for(const l of d.lines||[]){if(l.to==='LOSS'||d.op==='ot'&&!(l.to==='CUT'&&+l.qty>0))continue;const x=g(l.code);"],
  ],
  // CR-093: cột SL tổng luôn hiện ở màn bán. Gõ size thì ô tổng khóa và hiện số cộng (chỉ là chữ mờ thay chỗ, giá trị ô vẫn trống nên phiếu không tính hai lần); gõ tổng thì khóa các size.
  // Nút − + của ô khóa cũng khóa. Hộp Kiểm tra của chi nhánh và dòng Mã này có giá 1 cái. Đặt sau sl_tong.
  tong_tu_cong: [
    ["for(const [a,on,msg] of [[sz,m==='t'&&!hT,'Màu này đang ghi ở SL tổng'],[tz,m==='s','Màu này đã chia size']])for(const i of a){const off=on&&!(+i.value>0);if(i.disabled!==off)i.disabled=off;i.classList.toggle('zlk',off);i.title=off?msg:''}", "const cg=sz.reduce((a,i)=>a+Math.max(0,+i.value||0),0);for(const [a,on,msg] of [[sz,tT&&!tS&&!hS,'Đang ghi ở SL tổng. Xóa số ở ô SL tổng thì mới ghi theo size được'],[tz,hS||tS,'Tự cộng từ các size']])for(const i of a){const off=on&&!(+i.value>0);if(i.disabled!==off)i.disabled=off;i.classList.toggle('zlk',off);i.title=off?msg:'';for(const b of i.closest('.stp')?.querySelectorAll('button')||[])if(b.disabled!==off)b.disabled=off;if(a===tz){const t=off&&cg?cg.toLocaleString('vi-VN'):'';if(i.placeholder!==t)i.placeholder=t;i.classList.toggle('ztc',!!t)}}"],
    ["const show='tz' in i.dataset?noz||(!i.classList.contains('zlk')&&(h!==0||v>0)):!dash(i)||h!==0||v>0;", "const show='tz' in i.dataset||!dash(i)||h!==0||v>0;"],
    ["s=t&&i!==tz?(o?'⚠ vượt':'tính ở tổng')", "s=hs&&i===tz&&!v?'tự cộng':t&&i!==tz?(o?'⚠ vượt':'tính ở tổng')"],
    ["<style>input.zlk{background:#eee!important;opacity:.45}", "<style>input.zlk{background:#eee!important;opacity:.45}.stp>button:disabled{opacity:.35;cursor:default}input.zlk.ztc{opacity:1}input.ztc::placeholder{color:var(--ink,#111)!important;opacity:1;font-weight:800;text-align:center}"],
    ["<th>Màu · size</th><th class=\"r\">SL</th>${brPriced(t)?'<th class=\"r\">Tiền</th>':''}", "<th>Màu · size</th><th class=\"r\">SL</th>${brPriced(t)?'<th class=\"r\">Giá 1 cái</th><th class=\"r\">Thành tiền</th>':''}"],
    ["${brPriced(t)?`<td class=\"r\">${money(l.qty*l.unit)}</td>`:''}</tr>`).join('')}</tbody></table></div>", "${brPriced(t)?`<td class=\"r\">${vn(l.unit)}</td><td class=\"r\">${money(l.qty*l.unit)}</td>`:''}</tr>`).join('')}</tbody></table></div>"],
    ["e.textContent=q?`Mã này: ${q} cái${brPriced(BS.type)?' · '+money(L.filter(l=>l.code===c).reduce((a,l)=>a+l.qty*l.unit,0)):''}`:''}", "const G={};for(const l of L)if(l.code===c)G[l.unit]=(G[l.unit]||0)+l.qty;const gs=Object.entries(G);e.textContent=q?`Mã này: ${brPriced(BS.type)?gs.map(([u,n])=>`${n} cái × ${vn(+u)}`).join(' + ')+' = '+money(gs.reduce((a,[u,n])=>a+n*u,0)):q+' cái'}`:''}"],
  ],
  tao_tu_excel: [
    ["window.KPXL={load:()=>xlsLoad(),", "window.KPXL={fabHub:()=>fabHub(),renderInv:()=>renderInv(),load:()=>xlsLoad(),"],
    ["style=\"width:100%;margin:0 0 8px\">+ Tạo mã vải</button>':''}", "style=\"width:100%;margin:0 0 8px\">+ Tạo mã vải</button>'+(window.kpXl&&kpXl.may('f')?'<div class=\"row\" style=\"margin:0 0 8px\">'+kpXl.nut('f')+'</div>':''):''}"],
    ["data-imnew>+ Tạo mã NVL</button>", "data-imnew>+ Tạo mã NVL</button>${window.kpXl?kpXl.nut('m'):''}"],
  ],
  // CR-091: công tắc Tiêu hao vải/NVL ở Cài đặt (settings/app.cutNeg): thiếu vải vẫn xác nhận phiếu cắt. Số mét âm ở matmv.fam[vải][màu], bản cân vải fbal[vải].am. Đặt cuối.
  cat_am: [
    ["const FTOL=0.03;", "const FTOL=0.03;\nconst kpAmOn=()=>!!window.__SET?.cutNeg;\nfunction kpAmNeed(f,lines){const per={};for(const c of PRD.codes)per[c]=fabPerOf(c,f);const W=fabPlanCols(lines||fabLinesNow(),f,per,PRD.fcol?.[f]),RS=fabRolls(f),o={};for(const [c,m] of Object.entries(W))if(c&&m>0.0005&&!RS.some(r=>r.color===c&&r.left>0.05))o[c]=m;return{W,o,het:Object.values(W).some(m=>m>0.0005)&&Object.entries(W).every(([c,m])=>!(m>0.0005)||o[c]!=null)}}"],
    ["const cols=[...new Set(SR.map(r=>r.color))];\n const need={};", "const cols=[...new Set([...SR.map(r=>r.color),...(kpAmOn()?Object.keys(kpAmNeed(f,lines).o):[])])];let amt=0;\n const need={};"],
    ["if(a>0.0005)short+=a;", "let am=0;if(a>0.0005&&kpAmOn()){am=R3(a);amt+=am;a=0}if(a>0.0005)short+=a;"],
    ["short:a>0.0005?R3(a):0,left:R3(Math.max(0,pu-us)),n:rr.length}}", "short:a>0.0005?R3(a):0,am,left:R3(Math.max(0,pu-us)),n:rr.length}}"],
    ["for(const v of Object.values(o))t+=v;t=R3(t);nd=R3(nd);", "for(const v of Object.values(o))t+=v;const tr=R3(t);amt=R3(amt);t=R3(t+amt);nd=R3(nd);"],
    ["return{map:o,t,need:nd,pulled,left:R3(pulled-t),", "return{map:o,t,am:amt,need:nd,pulled,left:R3(pulled-tr),"],
    ["${A.short>0.0005?` · <b class=\"pos\">thiếu ${Object.entries(A.pc||{})", "${A.am>0?` · <b class=\"pos\">cắt âm ${Object.entries(A.pc||{}).filter(([,x])=>x.am>0).map(([co,x])=>'màu '+esc(fabColLab(co))+' '+fq(x.am)+' m').join(', ')}</b>`:''}${A.short>0.0005?` · <b class=\"pos\">thiếu ${Object.entries(A.pc||{})"],
    ["${A.short<=0.0005&&A.over<=0.0005&&A.left<=0.05?' · <b style", "${A.short<=0.0005&&!(A.am>0)&&A.over<=0.0005&&A.left<=0.05?' · <b style"],
    ["if(A&&A.t>0){act[f]=A.map;const ex=Object.values(fabUncov(fabPlanCols(d.lines,f,per[f],col[f]),A.map,f)).reduce((a,b)=>a+b,0)", "if(A&&A.t>0){act[f]=A.map;if(A.am>0)(F.am=F.am||{})[f]=Object.fromEntries(Object.entries(A.pc).filter(([,x])=>x.am>0).map(([c,x])=>[c,x.am]));const ex=Object.entries(fabUncov(fabPlanCols(d.lines,f,per[f],col[f]),A.map,f)).reduce((a,[c,b])=>a+(A.pc[c]?.am>0?0:b),0)"],
    ["for(const [c,a0] of Object.entries(un)){let a=a0;", "for(const [c,a0] of Object.entries(un)){if(F.am?.[f]?.[c]>0)continue;let a=a0;"],
    ["if(x)bc[x.color]=(bc[x.color]||0)+m}for(const c of Object.keys(bc))", "if(x)bc[x.color]=(bc[x.color]||0)+m}for(const [c,m] of Object.entries(F.am?.[f]||{}))bc[c]=(bc[c]||0)+m;for(const c of Object.keys(bc))"],
    ["a-=t}}}if(Object.keys(al).length)(o.__r=o.__r||{})[f]=al;", "a-=t}}if(a>0.0005&&F&&kpAmOn()){const lf=Math.max(0,+fabCols(f).find(x=>x.color===c)?.left||0),am=Math.round(Math.min(a,Math.max(0,a0-lf))*1000)/1000;if(am>0)((F.am=F.am||{})[f]=F.am[f]||{})[c]=am}}if(Object.keys(al).length)(o.__r=o.__r||{})[f]=al;"],
    ["const fr=o.__r;delete o.__r;return Object.keys(o).length?{fcol:o,...(fr?{froll:fr}:{})}:{}}", "const fr=o.__r,fam=window.FABCTX?.am;delete o.__r;return Object.keys(o).length?{fcol:o,...(fr?{froll:fr}:{}),...(fam?{fam}:{})}:{}}"],
    ["const used=rolls.reduce((a,x)=>a+x.used,0),pv=used>0?rolls.reduce((a,x)=>a+x.used*(x.price||0),0)/used:(+m.price||0);", "const used=rolls.reduce((a,x)=>a+x.used,0),n0=!A&&kpAmOn()&&need>0?kpAmNeed(f,lines):null,am0=n0?Math.round(Object.entries(n0.W).reduce((a,[c,v])=>a+Math.max(0,v-Math.max(0,+fabCols(f).find(x=>x.color===c)?.left||0)),0)*1000)/1000:0,am=A?A.am:am0,pv=used+(A?am:0)>0?(rolls.reduce((a,x)=>a+x.used*(x.price||0),0)+(A?am:0)*(+m.price||0))/(used+(A?am:0)):(+m.price||0);"],
    ["t:A?A.t:0,left:A?A.left:0,short:A?A.short:0,", "t:A?A.t:am0>0?need:0,...(am>0?{am}:{}),left:A?A.left:0,short:A?A.short:0,"],
    ["${b.short>0.0005?` · <b style=\"color:#dc2626\">thiếu ${fq(b.short)} m</b>`:''}", "${b.am>0?` · <b style=\"color:#dc2626\">cắt âm ${fq(b.am)} m</b>`:''}${b.short>0.0005?` · <b style=\"color:#dc2626\">thiếu ${fq(b.short)} m</b>`:''}"],
    ["${nr&&b.short<=0.0005&&b.over", "${nr&&!(b.am>0)&&b.short<=0.0005&&b.over"],
    ["if(+b.short>0.05)F.push({f,code:b.code||f,name:b.name||'',color:'',price,short:Math.round(+b.short*10)/10,", "if(+(b.short||b.am)>0.05)F.push({f,code:b.code||f,name:b.name||'',color:'',price,short:Math.round(+(b.short||b.am)*10)/10,"],
    ["if(!fabRolls(f).some(r=>r.left>0.05))continue;if(!(PRD.froll?.[f]||[]).length){", "if(!fabRolls(f).some(r=>r.left>0.05))continue;if(!(PRD.froll?.[f]||[]).length&&!(kpAmOn()&&kpAmNeed(f).het)){"],
    ["function fabColMismatch(f){const RS=fabRolls(f);if(!RS.some(r=>r.left>0.05))return '';", "function fabColMismatch(f){const RS=fabRolls(f);if(!RS.some(r=>r.left>0.05))return '';if(kpAmOn()&&!(PRD.froll?.[f]||[]).length&&kpAmNeed(f).het)return '';"],
    ["else if(!SC[k])out.push(`Màu <b>", "else if(!SC[k]&&!(kpAmOn()&&!RS.some(r=>norm(r.color)===k&&r.left>0.05)))out.push(`Màu <b>"],
    ["const W_=[];for(const f of fabSel()){const A=fabAct(f);if(!A)continue;const c=MATS[f].code;", "const W_=[];for(const f of fabSel()){const A=fabAct(f);{const L=A?Object.entries(A.pc).filter(([,x])=>x.am>0).map(([co,x])=>[co,x.need,x.pulled,x.am]):kpAmOn()?Object.entries(kpAmNeed(f).W).map(([co,n])=>{const g=Math.max(0,+fabCols(f).find(x=>x.color===co)?.left||0);return[co,n,g,Math.round((n-g)*1000)/1000]}).filter(x=>x[3]>0.0005):[];if(L.length)W_.push(L.map(([co,n,g,a])=>`Vải <b>${esc(MATS[f].code)}</b> màu <b>${esc(fabColLab(co))}</b>: cần ${fq(n)} m, có ${fq(g)} m → <b class=\"pos\">cắt âm ${fq(a)} m</b>.`).join('<br>')+'<br><span class=\"hint\" style=\"margin:0\">Vẫn lưu được vì shop đang bật Tiêu hao vải/NVL âm ở Cài đặt. Tồn vải sẽ âm phần này, tiền vải vẫn tính đủ vào giá vốn.</span>')}if(!A)continue;const c=MATS[f].code;"],
    ["<div data-tvs=\"ton\"><h3 style=\"margin:14px 0 8px\">Tồn theo màu</h3>", "<div data-tvs=\"ton\"><h3 style=\"margin:14px 0 8px\">Tồn theo màu</h3>${(()=>{const o={};for(const x of MMV)for(const [c,q] of Object.entries(x.fam?.[id]||{}))o[c]=(o[c]||0)+(+q||0);const L=Object.entries(o).filter(([,q])=>q>0);return L.length?`<div class=\"note\" id=\"kpam\" style=\"margin:0 0 8px\">Đã cắt âm ${L.map(([c,q])=>`<b>${esc(fabColLab(c))} ${fq(Math.round(q*100)/100)} m</b>`).join(', ')}. Tồn đã trừ phần này, nên nhỏ hơn tổng số mét các cây đang còn.</div>`:''})()}"],
    [" <div class=\"sec\"><h3>Ẩn các mục không dùng</h3>", " <div class=\"sec\" id=\"kpcn\"><h3>Tiêu hao vải/NVL</h3><div class=\"row\" style=\"gap:6px\"><button class=\"chip${X.cutNeg?' on':''}\" data-cneg aria-pressed=\"${!!X.cutNeg}\">${X.cutNeg?'☑':'☐'} Cho phép tiêu hao vải, NVL âm</button></div><div class=\"hint\" style=\"margin:6px 0 0\">Bật: vải không đủ mét vẫn xác nhận được phiếu cắt, tồn vải ghi số âm, tiền vải vẫn tính đủ vào giá vốn. Tắt: thiếu vải thì không xác nhận được phiếu cắt. NVL thiếu thì app chỉ nhắc, không chặn, dù bật hay tắt.</div></div>\n <div class=\"sec\"><h3>Ẩn các mục không dùng</h3>"],
    ["if('hpall' in d){", "if('cneg' in d){X.cutNeg=!X.cutNeg;draw();return}\n  if('hpall' in d){"],
  ],
  // CR-099: hoàn thiện nhập kho có ô SL tổng cho màu chưa chia size, bố cục ô nhập (kamy-nhapkho.js); tem của phiếu chi nhánh theo phiếu trên màn hình. Đặt cuối.
  nhap_kho_tong: [
    ["<div class=\"wrapx\"><table class=\"mx\"><thead><tr><th>Màu / Size</th>${(p.sizes||[]).map(z=>`<th>${esc(z)}</th>`).join('')}<th>Hao hụt, lỗi</th>", "${window.kpNk?kpNk.nut(c,HC):''}<div class=\"wrapx\"><table class=\"mx kpnk\"><thead><tr><th>Màu / Size</th>${(p.sizes||[]).map(z=>`<th>${esc(z)}</th>`).join('')}<th>SL tổng</th><th>Hao hụt, lỗi</th>"],
    ["filter(co=>o[c][co]>0).map(co=>`<tr><td>${esc(co)}<small style=\"display:block;font-weight:400\">cầm ${o[c][co]}</small></td>${(p.sizes||[]).map(z=>`<td>${mCell(c+'|'+co+'|'+z)}</td>`).join('')}<td>${mCell(c+'|'+co+'|LOSS')}</td><td>${mCell(c+'|'+co+'|EXTRA')}</td>", "filter(co=>o[c][co]>0).map(co=>`<tr data-nk=\"${esc(c+'|'+co)}\"><td>${esc(co)}<small style=\"display:block;font-weight:400\">cầm ${o[c][co]}</small></td>${(p.sizes||[]).map(z=>`<td data-l=\"${esc(z)}\">${mCell(c+'|'+co+'|'+z)}</td>`).join('')}<td data-l=\"SL tổng\" class=\"nkt\">${mCell(c+'|'+co+'|')}</td><td data-l=\"Hao hụt, lỗi\">${mCell(c+'|'+co+'|LOSS')}</td><td data-l=\"Thừa hàng\">${mCell(c+'|'+co+'|EXTRA')}</td>"],
    ["!(p.colors||[]).includes(l.color)||!(p.sizes||[]).includes(l.size))err.push(", "!(p.colors||[]).includes(l.color)||l.size&&!(p.sizes||[]).includes(l.size))err.push("],
    ["${sz&&u==='KHO'?`<td>${esc(l.size||'')}</td>`:''}", "${sz&&u==='KHO'?`<td>${esc(l.size||'SL tổng')}</td>`:''}"],
    ["${zz?`<td>${esc(l.size||'')}</td>`:''}", "${zz?`<td>${esc(l.size||'SL tổng')}</td>`:''}"],
    ["if(PRD.szdone[dk]||!(+q>0))continue;", "if(PRD.szdone[dk]||!(+q>0)||+PRD.q[c+'|'+co+'|']>0||window.kpNk&&kpNk.kieu(c,co)==='t')continue;"],
    ["if(szHtMode()){szHtMark();setTimeout(szHtFill,0)}return r}}", "if(szHtMode()){szHtMark();setTimeout(szHtFill,0);if(window.kpNk)setTimeout(kpNk.khoa,0)}return r}}"],
    ["function stepAll(){for(const i of document.querySelectorAll(STP_SEL)){", "function stepAll(){if(window.kpNk)setTimeout(kpNk.khoa,0);for(const i of document.querySelectorAll(STP_SEL)){"],
    ["kpTem.bill(m,temData(m),{mo:pv.partners,", "kpTem.bill(m,temData(m),{mo:pv.partners||!!m.br,"],
    ["${pv.partners?`<div class=\"t-tln t-big\" style=\"margin-top:4px\"><span>${owe>0?'Thu hộ (COD)'", "${pv.partners||m.br?`<div class=\"t-tln t-big\" style=\"margin-top:4px\"><span>${owe>0?'Thu hộ (COD)'"],
  ],
  // CR-100: công tắc bớt 3 số cuối của tiền (settings/app.money3), đổi chữ đang hiện và cách gõ ô tiền (CR-113), đều ở kamy-sotien.js. PDF, Excel lấy lại số đầy đủ trước khi chép.
  tien_gon: [
    ["function applySettings(){window.__SET=SET;", "function applySettings(){window.__SET=SET;window.kpSt?.ve();"],
    [" <div class=\"sec\" id=\"kpcn\">", " <div class=\"sec\" id=\"kpst\"><h3>Chỉnh hiển thị số tiền</h3><div class=\"row\" style=\"gap:6px\"><button class=\"chip${X.money3?' on':''}\" data-mny3 aria-pressed=\"${!!X.money3}\">${X.money3?'☑':'☐'} Bớt 3 số cuối</button></div><div class=\"hint\" style=\"margin:6px 0 0\" data-du>Bật: 1.250.000 đ hiện là 1.250k ở mọi màn hình, mọi máy, cả chi nhánh. Ô nhập tiền có chữ k ở cuối: gõ 150 là 150.000, gõ 45,5 là 45.500. Ô giá tệ, tỷ giá, số lượng, mét, yard gõ như cũ. Số lẻ được làm tròn khi hiện, số liệu không đổi. Hộp hỏi xác nhận, tem, bản in, PDF, Excel vẫn ghi số đầy đủ. Tắt: hiện đủ, gõ đủ số như cũ.</div></div>\n <div class=\"sec\" id=\"kpcn\">"],
    ["if('cneg' in d){", "if('mny3' in d){X.money3=!X.money3;draw();return}\n  if('cneg' in d){"],
    ["if(window.kpXls&&kpXls.on())return kpXls.xuat(src,title,fbase);", "if(window.kpXls&&kpXls.on()){window.kpSt?.tam();try{return await kpXls.xuat(src,title,fbase)}finally{window.kpSt?.lai()}}"],
    ["const c=src.cloneNode(true);c.removeAttribute('id');c.classList.remove('on');", "window.kpSt?.tam();const c=src.cloneNode(true);window.kpSt?.lai();c.removeAttribute('id');c.classList.remove('on');"],
  ],
  // CR-101: nút Sửa phiếu ở phiếu báo cắt, mở /suacat (suacat.mjs, kamy-cat.js). Màn đó lấy lại định mức, ghi chú của phiếu cũ.
  sua_phieu_cat: [
    ["${can?'<button class=\"btn r\" data-mpdel>Xóa phiếu</button>':''}", "${can&&d.op==='in'&&d.stage==='cat'&&!d.from&&!d.dc&&!window.KPCUT?'<button class=\"btn\" data-mpsua data-nopin>Sửa phiếu</button>':''}${can?'<button class=\"btn r\" data-mpdel>Xóa phiếu</button>':''}"],
    ["  if('mwed' in b.dataset)return mWageEdit(d);", "  if('mpsua' in b.dataset)return kpPc.sua(d.id);\n  if('mwed' in b.dataset)return mWageEdit(d);"],
  ],
  // CR-104: số phiếu của mỗi chi nhánh đếm riêng từ 1 (phiếu, phiếu thu, phiếu sắp hàng của chi nhánh), nên máy chi nhánh và máy chủ shop hiện cùng một số.
  so_phieu_rieng: [
    ["const m=new Map();s.forEach((x,i)=>m.set(String(x.id),i+1));c={len:arr.length,m}", "const m=new Map(),g={},cn=arr===BM||arr===BPY||arr===window.kpCnPk;s.forEach(x=>{const k=cn?String(x.pbr||x.br||''):'';g[k]=(g[k]||0)+1;m.set(String(x.id),g[k])});c={len:arr.length,m}"],
  ],
  // CR-102: bán lại vải, NVL cho khách, ghi nợ chung với hàng thành phẩm (banvl.mjs, kamy-banvl.js). Có khách thì tiền thu nằm ở payments, không cộng quỹ từ matmv nữa.
  ban_vat_lieu: [
    ["$('#fxal').textContent=K==='ret'?'Số tiền NCC trừ vào công nợ':'Tiền bán thu về'", "$('#fxal').textContent=K==='ret'?'Số tiền NCC trừ vào công nợ':'Tiền bán'"],
    ["$('#mxl').textContent=MXK==='ret'?'Số tiền NCC trừ vào công nợ':'Tiền bán thu về'", "$('#mxl').textContent=MXK==='ret'?'Số tiền NCC trừ vào công nợ':'Tiền bán'"],
    ["let SLIPOWE=null;\n", "let SLIPOWE=null;RG.bv={d:-2};window.KPBV={get PA(){return PA},get PY(){return PY},get MMV(){return MMV},get MATS(){return MATS},get MSUP(){return MSUP},money:v=>money(v),fq:v=>fq(v),when:t=>when(t),mvAmt:x=>mvAmt(x),supStat:id=>supStat(id),balance:id=>balance(id),slip:()=>slipOweMap(),R:k=>R(k),toast:(...a)=>toast(...a),sheet:h=>sheet(h),close:()=>close(),nav:f=>navMark(f,[]),cb:(k,f)=>{RGcb[k]=f},rng:k=>rng(k),dateCtl:k=>dateCtl(k),pdfBtn:(...a)=>pdfBtn(...a),paInG:(k,b)=>paInG(k,b),openPartner:id=>openPartner(id),moNcc:id=>supView(id),invDoc:(k,id)=>invDoc(k,id),get themKhach(){return !!perm.partners},ve:()=>{SLIPOWE=null;try{renderPartners()}catch{}},\nluuXr:async(id,xr)=>{const u={xr,editedAt:Date.now(),editedBy:me||'',editedByName:myNm()};try{await db.doc('matmv/'+id).update(u);MMV=MMV.map(y=>y.id===id?{...y,...u}:y);SLIPOWE=null;renderInv();return true}catch(e){toast('Chưa lưu được: '+writeErr(e),6000);return false}},\ntao:async(name,phone)=>{if(!perm.partners){toast('Bạn chưa được cấp quyền thêm khách');return ''}try{const ref=db.collection('partners').doc(),d={kind:'customer',name,phone:phone||'',address:'',bank:'',note:'',updatedAt:Date.now(),createdAt:Date.now(),by:me||''};await ref.set(d);if(!PA[ref.id])PA={...PA,[ref.id]:d};toast('Đã tạo khách '+name);return ref.id}catch(e){toast(writeErr(e),6000);return ''}}};\n"],
    ["function balance(pid){let b=paNd(pid);", "function balance(pid){let b=paNd(pid);if(window.kpBv)b+=kpBv.no(pid);"],
    [" for(const [k,arr] of Object.entries(by)){const [p,t]=k.split('|');arr.sort(", " if(window.kpBv)kpBv.chia(by);for(const [k,arr] of Object.entries(by)){const [p,t]=k.split('|');arr.sort("],
    [":[...ms.map(m=>({at:m.at,m})),...(tab==='hang'?[]:ys.filter(y=>!y.move).map(y=>({at:y.at,y})))]", ":[...ms.map(m=>({at:m.at,m})),...(window.kpBv?kpBv.cua(id).map(s=>({at:s.at,s})):[]),...(tab==='hang'?[]:ys.filter(y=>!y.move&&!(y.mat&&window.kpBv?.co(y.mat))).map(y=>({at:y.at,y})))]"],
    ["${(ev.map(x=>x.m?moveRow(x.m):payRow(x.y)).join('')+(tab==='tien'?", "${(ev.map(x=>x.s?kpBv.dong(x.s):x.m?moveRow(x.m):payRow(x.y)).join('')+(tab==='tien'?"],
    ["[sumT('ret'),`trả lại (${qT('ret')} sp)`],", "[sumT('ret'),`trả lại (${qT('ret')} sp)`],[window.kpBv?kpBv.tong(id):0,'đã mua vải, NVL'],"],
    ["const rows=PTX.ev.map((e,i)=>{if(e.m){", "const rows=PTX.ev.map((e,i)=>{if(e.s){const z=kpBv.pdf(e.s,i);aT+=e.s.amount;pay+=z.tra;return z.h}if(e.m){"],
    ["o.newDebt=Math.round(MV.filter(m=>outIds.has(m.id)).reduce((a,m)=>a+slipOwe(m),0))}catch{}", "o.newDebt=Math.round(MV.filter(m=>outIds.has(m.id)).reduce((a,m)=>a+slipOwe(m),0)+(window.kpBv?kpBv.noMoi(inR):0))}catch{}"],
    ["if(x.xr?.kind==='sell'&&x.status!=='deleted'&&inR(x.at))", "if(x.xr?.kind==='sell'&&!x.xr.partner&&x.status!=='deleted'&&inR(x.at))"],
    ["for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell')add({", "for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell'&&!x.xr.partner)add({"],
    ["for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell')add('Bán lại vải, NVL'", "for(const x of MMV)if(ok(x)&&x.xr?.kind==='sell'&&!x.xr.partner)add('Bán lại vải, NVL'"],
    ["<div id=\"fxh\">${hist()}</div>`);draw();\n", "<div id=\"fxh\">${hist()}</div>`);draw();window.kpBv?.gan('fx');\n"],
    ["if(K==='sell'&&!to)return toast('Nhập tên người mua');", "if(K==='sell'&&!to)return toast('Nhập tên người mua');if(K==='sell'&&window.kpBv){const m=kpBv.bad('fx');if(m)return toast(m,6000)}"],
    ["cho <b>${esc(to)}</b>, thu <b>${money(a)}</b> (giá vốn", "cho <b>${esc(to)}</b>, ${window.kpBv?kpBv.hoi('fx'):`thu <b>${money(a)}</b>`} (giá vốn"],
    ["method:$('#fxmm .on')?.dataset.fxmm||'cash'}", "method:$('#fxmm .on')?.dataset.fxmm||'cash',...(window.kpBv?kpBv.xr('fx'):{})}"],
    [":'Đã ghi bán vải, thu '+money(a),3500);", ":'Đã ghi bán vải '+money(a),3500);window.kpBv?.xong('fx');"],
    ["'bán cho '+esc(x.xr.to||'')+' · thu '+money(x.xr.amount)+' · lãi '", "'bán cho '+esc(x.xr.to||'')+(window.kpBv?kpBv.thu(x):' · thu '+money(x.xr.amount))+' · lãi '"],
    ["style=\"margin:4px 0 0\"></div></div>`);mxUpd()}catch{}return r}}", "style=\"margin:4px 0 0\"></div></div>`);mxUpd();window.kpBv?.gan('mx')}catch{}return r}}"],
    ["method:$('#mxm .on')?.dataset.mxm||'cash'}}}", "method:$('#mxm .on')?.dataset.mxm||'cash',...(window.kpBv?kpBv.xr('mx'):{})}}}"],
    ["return ivT('Nhập tên người mua');", "return ivT('Nhập tên người mua');if(MXK==='sell'&&window.kpBv){const m=kpBv.bad('mx');if(m)return ivT(m,6000)}"],
    ["</b>, thu <b>${money(a)}</b>, giá vốn ${money(c)}, ", "</b>, ${window.kpBv?kpBv.hoi('mx'):`thu <b>${money(a)}</b>`}, giá vốn ${money(c)}, "],
    ["when(p.at)).join('; ')}</div>`:''}`:''}${x.note?", "when(p.at)).join('; ')}</div>`:''}`:''}${window.kpBv?kpBv.phieu(x):''}${x.note?"],
    ["${ed&&!x.auto?'<button class=\"btn r\" data-idel>Xóa</button>':''}", "${k==='m'&&window.kpBv?kpBv.nut(x):''}${ed&&!x.auto?'<button class=\"btn r\" data-idel>Xóa</button>':''}"],
    ["if('ied' in d)return k==='c'?capForm", "if('bvsua' in d)return kpBv.sua(x);if('ied' in d)return k==='c'?capForm"],
    ["<button class=\"btn g s\" data-fbkh>Công nợ NCC ›</button>", "<button class=\"btn g s\" data-fbkh>Công nợ NCC ›</button>${R('i_view')&&window.kpBv?'<button class=\"btn g s\" data-bvmo=\"vai\">Mua bán vải ›</button>':''}"],
    ["<button class=\"btn g s\" data-imhist>📜 Lịch sử tiêu hao theo mã</button></div>", "<button class=\"btn g s\" data-imhist>📜 Lịch sử tiêu hao theo mã</button>${window.kpBv?'<button class=\"btn g s\" data-bvmo=\"nvl\">Mua bán NVL ›</button>':''}</div>"],
  ],
  // CR-108: khung trượt chỉ cuộn dọc. Ô ngày trên iPhone có bề rộng riêng, thò ra ngoài khung làm cả khung kéo ngang được. Bảng rộng vẫn cuộn ngang trong khung riêng của nó.
  chong_truot: [
    [".shx{background:var(--bg);width:100%;max-width:800px;max-height:92vh;overflow:auto;", "input[type=date],input[type=time],input[type=month],input[type=datetime-local]{min-width:0;max-width:100%;box-sizing:border-box}@supports(-webkit-touch-callout:none){input[type=date],input[type=time],input[type=month],input[type=datetime-local]{-webkit-appearance:none;appearance:none;min-height:44px}}\n.kpbox,.kpkbb,.kpnvp,#kph,#lgpop>div,#gdtam>div{overflow-x:hidden!important;overscroll-behavior-x:none}\n.shx{background:var(--bg);width:100%;max-width:800px;max-height:92vh;overflow:hidden auto;overscroll-behavior-x:none;"],
  ],
  // CR-107: sửa phiếu thì báo một câu mọi thứ thay đổi trước khi lưu, báo ngày đã chốt sổ, chọn bù kho (b) hoặc không bù (a: kho giữ nguyên, chênh lệch ghi phiếu điều chỉnh). Màn hình kamy-suaphieu.js, câu chữ suaphieu.mjs. Đặt sau ban_vat_lieu.
  sua_phieu: [
    ["let SLIPOWE=null;", "let SLIPOWE=null;window.KPSP={get PA(){return PA},get PY(){return PY},get BM(){return BM},get MATS(){return MATS},get db(){return db},get me(){return me},amt:m=>amt(m),delta:(t,r)=>delta(t,r),brSg:m=>brSg(m),bAmt:m=>bAmt(m),bPaidOf:m=>bPaidOf(m),brPriced:t=>brPriced(t),brName:b=>brName(b),mvSup:x=>mvSup(x),bPaid:x=>bPaid(x),pcost:(c,o)=>pcost(c,o),orderExplain:(C,R)=>orderExplain(C,R),ono:i=>ono(i),myNm:()=>myNm(),R:k=>!!R(k)};"],
    ["if(!await ask(orderExplain(C,R),C.edit?'Xác nhận sửa':'Xác nhận','Xác nhận hóa đơn'))return;", "if(C.edit&&window.kpSp){C.kho=await kpSp.don(C,R,C.type==='out'&&C.reason==='other'?0:R.reduce((a,r)=>a+(r.qty||0)*(r.unit||0),0)-(C.kb?kpKb.giam(C,R):0));if(!C.kho)return}else if(!await ask(orderExplain(C,R),C.edit?'Xác nhận sửa':'Xác nhận','Xác nhận hóa đơn'))return;"],
    ["try{const r=await stockApply(D,CA,{neg:C.type==='out'});if(r.short){toast(shortMsg(r.short),6000);return false}\n  await db.doc('moves/'+old.id).set(", "const giu=C.kho==='a'&&!!window.kpSp,cu0={...old,lines:(old.lines||[]).map(l=>({...l}))};try{const r=await stockApply(giu?{}:D,CA,{neg:C.type==='out'});if(r.short){toast(shortMsg(r.short),6000);return false}\n  await db.doc('moves/'+old.id).set("],
    ["toast('Đã sửa phiếu. Kho và công nợ đã tính lại theo số mới.',4000);return true}", "if(giu)await kpSp.buKho(cu0,lines,dN);toast(giu?'Đã sửa phiếu. Kho giữ nguyên, phần chênh đã ghi vào điều chỉnh kho.':'Đã sửa phiếu. Kho và công nợ đã tính lại theo số mới.',4000);return true}"],
    [" <div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-y>${BS.edit?'Xác nhận sửa':BS.force?'Vẫn chuyển':'Xác nhận'}</button>", " ${BS.edit&&window.kpSp?kpSp.cn(BS,L,paid,T):''}<div class=\"row\" style=\"margin-top:14px\"><button class=\"btn\" data-y>${BS.edit?'Xác nhận sửa':BS.force?'Vẫn chuyển':'Xác nhận'}</button>"],
    ["window.kpLuu=Date.now();y.disabled=true;let id=null;try{id=await brCommit(L,paid)}", "window.kpLuu=Date.now();y.disabled=true;if(BS.edit&&window.kpSp)BS.kho=kpSp.cachCn();let id=null;try{id=await brCommit(L,paid)}"],
    ["if(!old)return toast('Không tìm thấy phiếu cũ'),null;\n", "if(!old)return toast('Không tìm thấy phiếu cũ'),null;const giu=BS.kho==='a'&&window.kpSp?{m:{...old},K:kpSp.cnTinh(old,L,t==='ret'?!!BS.restock:undefined)}:null;\n"],
    ["Object.assign(old,{partner:BS.partner||'',lines:L,note:BS.note.slice(0,300),...kbp});toast('Đã sửa phiếu');return old.id}", "Object.assign(old,{partner:BS.partner||'',lines:L,note:BS.note.slice(0,300),...kbp});if(giu)await kpSp.buCn(giu.m,giu.K);toast(giu?'Đã sửa phiếu. Kho giữ nguyên, phần chênh ghi vào nhập khác, xuất khác.':'Đã sửa phiếu');return old.id}"],
    ["if(!await ask(`Lưu thay đổi phiếu ${ono(x.id)}? Tồn nguyên vật liệu", "if(!await ask(`Lưu thay đổi phiếu ${ono(x.id)}? ${window.kpSp?'<br>'+kpSp.nvl(x,ls,doc):''}Tồn nguyên vật liệu"],
    ["cho <b>${esc(supName(p.sup,p.supName))}</b>? Số nợ sẽ tăng lại.`", "cho <b>${esc(supName(p.sup,p.supName))}</b>? Số nợ sẽ tăng lại.${window.kpSp?kpSp.chot(p.at):''}`"],
    ["số trên phiếu.${window.kpFr?kpFr.delMsg(x):''}`", "số trên phiếu.${window.kpFr?kpFr.delMsg(x):''}${window.kpSp?kpSp.chot(x.at):''}`"],
    ["${money(y.amount)}? Công nợ sẽ được tính lại.`", "${money(y.amount)}? Công nợ sẽ được tính lại.${window.kpSp?kpSp.chot(y.at):''}`"],
    ["khoản tiền đi kèm và công nợ của phiếu cũng bị xóa.${PK.some(", "khoản tiền đi kèm và công nợ của phiếu cũng bị xóa.${window.kpSp?kpSp.chot(m.at):''}${PK.some("],
    ["ngày ${when(y.at)}? Công nợ sẽ tính lại.`", "ngày ${when(y.at)}? Công nợ sẽ tính lại.${window.kpSp?kpSp.chot(y.at):''}`"],
    ["Khôi phục lại được.${window.kpVc?kpVc.backMsg('bm-'+m.id):''}`", "Khôi phục lại được.${window.kpVc?kpVc.backMsg('bm-'+m.id):''}${window.kpSp?kpSp.chot(m.at):''}`"],
  ],
  // CR-109: bàn phím số không nhảy về chữ cái. Ô đang gõ không bị vẽ lại (kpGiu), ô gõ nhiều số dùng bàn phím số kèm nút + Cây. Chỗ mới vẽ lại màn trong lúc gõ thì gọi kpGiu. Màn hình kamy-banphim.js.
  ban_phim_so: [
    ["OTS.q=t.value;const pos=t.selectionStart;otDraw();", "OTS.q=t.value;const pos=t.selectionStart;(window.kpGiu?kpGiu(()=>otDraw()):otDraw());"],
    ["S.t=setTimeout(()=>{const a=document.activeElement?.dataset?.sdq;draw();", "S.t=setTimeout(()=>{const a=document.activeElement?.dataset?.sdq;(window.kpGiu?kpGiu(()=>draw()):draw());"],
    ["if(q){q.addEventListener('input',()=>{clearTimeout(q._t);q._t=setTimeout(()=>{const p=q.selectionStart;fcView();", "if(q){if(!q.kpq)q.addEventListener('input',()=>{q.kpq=1;clearTimeout(q._t);q._t=setTimeout(()=>{const p=q.selectionStart;(window.kpGiu?kpGiu(()=>fcView()):fcView());"],
    ["<input class=\"in\" data-frp=\"${i}\" placeholder=\"Dán nhanh nhiều cây, cách nhau dấu cách: 45 48,5 50\" style=\"margin-top:6px\"><div class=\"hint\" data-frm=", "<div class=\"kpcach\" style=\"margin-top:6px\"><input class=\"in\" inputmode=\"decimal\" data-frp=\"${i}\" placeholder=\"Dán nhanh nhiều cây: 45 48,5 50\"><button type=\"button\" class=\"btn g s\" data-kpcach data-nopin>+ Cây</button></div><div class=\"hint\" data-frm="],
  ],
  // CR-110: màn Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng, mỗi nơi có loại đơn riêng. Màn hình kamy-donhang.js.
  don_theo_noi: [
    ["let DT='';", "let DT='';window.KPDON={get DT(){return DT},set DT(v){DT=v},get MV(){return MV},get BM(){return BM},get MP(){return MP},get PK(){return PK},get CO(){return CO},get PA(){return PA},get STG(){return STG},get tien(){return pv.partners},R:k=>!!R(k),canType:t=>canType(t),brOK:()=>brOK()&&brList().length>0,brList:()=>brList(),brName:b=>brName(b),brPriced:t=>brPriced(t),bAmt:m=>bAmt(m),bPaidOf:m=>bPaidOf(m),brDoc:i=>brDoc(i),mName:u=>mName(u),mOpLab:(s,o)=>mOpLab(s,o),viewMDoc:d=>viewMDoc(d),viewPick:k=>viewPick(k),coView:i=>coView(i),whoN:(u,n)=>whoN(u,n),when:t=>when(t),money:n=>money(n),norm:x=>norm(x),rngLabel:i=>rngLabel(i),ve:()=>renderOrders()};"],
    ["const q=norm($('#dq').value);const money_=pv.partners;", "const q=norm($('#dq').value);const money_=pv.partners;if(window.kpDon&&kpDon.ve(from,to,q))return;"],
    ["let L=MV.filter(m=>(!DT||m.type===DT)", "let L=MV.filter(m=>!(window.kpDon&&kpDon.bo(m))&&(!DT||m.type===DT)"],
    ["function ordersPdf(){", "function ordersPdf(){{const t=window.kpDon&&kpDon.pdf();if(t)return t}"],
    ["[$('#dtype .on')?.textContent,$('#dsum').textContent]", "[window.kpDon&&kpDon.ten(),$('#dtype .on')?.textContent,$('#dsum').textContent]"],
    ["apply:r=>{$(`#dtype", "apply:r=>{window.kpDon&&kpDon.chinh();$(`#dtype"],
    ["BM=s.docs.map(d=>({...d.data(),id:d.id}));brRe()", "BM=s.docs.map(d=>({...d.data(),id:d.id}));brRe();window.kpDon&&kpDon.moi()"],
    ["BPY=s.docs.map(d=>({...d.data(),id:d.id}));brRe()", "BPY=s.docs.map(d=>({...d.data(),id:d.id}));brRe();window.kpDon&&kpDon.moi()"],
    ["MH=mHoldOf(MP);try{renderProd();if(cur()==='kho')renderKho()}catch{}", "MH=mHoldOf(MP);try{renderProd();if(cur()==='kho')renderKho();window.kpDon&&kpDon.moi()}catch{}"],
  ],
  // CR-111: bán, trả, xuất dùng NVL theo đơn vị tự chọn (đơn vị mua, đơn vị dùng, đơn vị khác), đơn giá từng dòng; bán vải có đơn giá theo mét, yard, cây. Kho vẫn trừ theo đơn vị dùng, price trên dòng vẫn là giá vốn. Màn hình kpBv ở kamy-banvl.js. Đặt cuối.
  ban_theo_don_vi: [
    ["L=(pre.lines&&pre.lines.length?pre.lines:[{}]).map(l=>({mat:l.mat||'',qty:l.qty||'',", "L=(pre.lines&&pre.lines.length?pre.lines:[{}]).map(l=>({...(type==='use'&&window.kpBv?kpBv.moD(l):{}),mat:l.mat||'',qty:l.qty||'',"],
    ["u=esc(m.unit||''),q=qtyIn(l.qty),p=mmP(l),st=+m.stock||0;", "u=esc(m.unit||''),q=qtyIn(l.qty)*(type==='use'&&window.kpBv?kpBv.hs(l):1),p=mmP(l),st=+m.stock||0;"],
    ["if(type==='use'&&q)h+=` · còn lại", "if(type==='use'&&window.kpBv)h+=kpBv.tt(l);if(type==='use'&&q)h+=` · còn lại"],
    ["const draw=()=>{const tot=mmTot();$('#mml').innerHTML=L.map(", "const draw=()=>{if(type==='use'&&window.kpBv)return kpBv.ve(L,opts,mmInfo);const tot=mmTot();$('#mml').innerHTML=L.map("],
    ["'Nguyên vật liệu · số lượng (theo đơn vị dùng)'", "'Nguyên vật liệu · số lượng · đơn vị (tự quy đổi ra đơn vị dùng để trừ kho)'"],
    ["const l=L[+t.dataset.li];l[t.dataset.f]=t.value;if(", "const l=L[+t.dataset.li],kv=l[t.dataset.f];l[t.dataset.f]=t.value;if(type==='use'&&window.kpBv&&kpBv.go(t,l,kv,e))return draw();if("],
    ["if('mmok' in d){const ls=L.filter(", "if('mmok' in d){if(type==='use'&&window.kpBv){const k=kpBv.loi(L);if(k)return ivT(k,6000)}const ls=L.filter("],
    ["if(type!=='buy')return{mat:l.mat,qty:q,price:+MATS[l.mat]?.price||0};", "if(type!=='buy')return{mat:l.mat,qty:window.kpBv?kpBv.sl(l):q,price:+MATS[l.mat]?.price||0,...(window.kpBv?kpBv.ghi(l):{})};"],
    ["{mat:l.mat,qty:String(l.qty).replace('.',',')});\n matMove(x.type,", "{mat:l.mat,qty:String(l.sq>0?l.sq:l.qty).replace('.',','),cu:l});\n matMove(x.type,"],
    ["function mxCost(){let v=0;", "function mxCost(){if(window.kpBv)return kpBv.von();let v=0;"],
    ["const c=mxCost();if(!MXA&&$('#mxamt'))$('#mxamt').value=c?c.toLocaleString('vi-VN'):'';", "const c=mxCost(),cb=window.kpBv?kpBv.tien():c;if(!MXA&&$('#mxamt'))$('#mxamt').value=cb?cb.toLocaleString('vi-VN'):'';"],
    ["MXK=k.dataset.mxk;mxUpd();return}", "MXK=k.dataset.mxk;mxUpd();if(window.kpBv){kpBv.doi();mxUpd()}return}"],
    ["if(!$('#mxk')||!e.target.closest?.('#sh'))return;if(e.target.id==='mxamt'){", "if(!$('#mxk')||!e.target.closest?.('#sh'))return;if(e.target.dataset.f==='gb')MXA=false;if(e.target.id==='mxamt'){"],
    ["e.stopPropagation();e.preventDefault();const a=numIn($('#mxamt').value||''),c=mxCost();", "e.stopPropagation();e.preventDefault();{const k=window.kpBv?kpBv.loi():'';if(k)return ivT(k,6000)}const a=numIn($('#mxamt').value||''),c=mxCost();"],
    ["if(!A)$('#fxa').value=c?c.toLocaleString('vi-VN'):'';", "{const v=window.kpBv?kpBv.vai(pick,fabRolls(f),c):c;if(!A)$('#fxa').value=v?v.toLocaleString('vi-VN'):''}"],
    ["  if(t.id==='fxa'){A=true;", "  if(t.id==='fxp'||t.id==='fxu')A=false;if(t.id==='fxa'){A=true;"],
    ["lines:[{mat:f,qty:q,price:q>0?c/q:+MATS[f].price||0}],froll:{[f]:fr}", "lines:[{mat:f,qty:q,price:q>0?c/q:+MATS[f].price||0,...(window.kpBv?kpBv.vaiGhi():{})}],froll:{[f]:fr}"],
    ["<tbody>${(x.lines||[]).map(l=>`<tr><td>${esc(matN(l.mat))}</td><td class=\"r\">${l.bq?", "<tbody>${(x.lines||[]).map(l=>l.sq>0&&l.su!==MATS[l.mat]?.unit?{...l,bq:l.sq,bu:l.su}:l).map(l=>`<tr><td>${esc(matN(l.mat))}</td><td class=\"r\">${l.bq?"],
    ["get themKhach(){return !!perm.partners},", "get themKhach(){return !!perm.partners},qtyIn:v=>qtyIn(v),cvOf:m=>cvOf(m),"],
  ],
  // CR-112: ảnh hàng chỉ tải khi bấm (kamy-anh.js): danh mục Kho, mã của chi nhánh, báo cáo Hàng bán nhiều, bán ít (đóng sẵn, mở mới vẽ). Danh sách mã mới có ảnh thì gọi kpAnh.o thay cho img. Đặt cuối.
  anh_khi_bam: [
    [" <h3>Hàng bán nhiều, bán ít</h3>\n", " <button type=\"button\" class=\"btn g nopdf\" id=\"rmo\" aria-expanded=\"false\" aria-controls=\"rmow\" data-nopin>Hàng bán nhiều, bán ít <span>Bấm để xem</span></button><div id=\"rmow\" hidden>\n"],
    [" <div id=\"rlist\"></div>\n", " <div id=\"rlist\"></div></div>\n"],
    ["$('#rdir').onclick=e=>{", "window.kpRmo=()=>renderReport();$('#rdir').onclick=e=>{"],
    ["$('#rlist').innerHTML=rows.length?rows.map((r,i)=>`<div class=\"rk\"><span class=\"n\">${i+1}</span>${img(r.p)}", "if(window.kpAnh){kpAnh.noi(window.kpRmo)}$('#rlist').innerHTML=window.kpAnh&&!kpAnh.bao?'':rows.length?rows.map((r,i)=>`<div class=\"rk\"><span class=\"n\">${i+1}</span>${window.kpAnh?kpAnh.o(r.p,img):img(r.p)}"],
    ["<div class=\"phw\">${img(p)}${imgsOf(p).length>1?", "<div class=\"phw\">${window.kpAnh?kpAnh.o(p,img):img(p)}${imgsOf(p).length>1?"],
    ["return `<div class=\"pr\" data-brcode=\"${esc(c)}\" style=\"width:100%;cursor:pointer;grid-template-columns:56px minmax(0,1fr) auto;align-items:center\"><div style=\"width:52px;height:52px;overflow:hidden;border-radius:10px\">${img(p,'ph','width:52px;height:52px;object-fit:cover;border-radius:10px;font-size:12px')}", "return `<div class=\"pr\" data-brcode=\"${esc(c)}\" style=\"width:100%;cursor:pointer;grid-template-columns:56px minmax(0,1fr) auto;align-items:center\"><div style=\"width:52px;height:52px;overflow:hidden;border-radius:10px\">${((...a)=>window.kpAnh?kpAnh.o(a[0],img,a[1],a[2]):img(...a))(p,'ph','width:52px;height:52px;object-fit:cover;border-radius:10px;font-size:12px')}"],
  ],
  // CR-114 (mục 83): xóa công nợ về 0. Lần xóa nằm ở xn trên hồ sơ khách, NCC, xưởng (local/xoano.mjs); mọi chỗ tính nợ trừ xnOf. Màn hình: window.kpXn ở local/kamy-xoano.js.
  xoa_cong_no: [
    ["function ndDoc(k,id){", "function xnL(k,id,br){const d=ndDoc(k,id);return Array.isArray(d&&d.xn)?d.xn.filter(x=>(x.br||'')===(br||'')):[]}\nfunction xnOf(k,id,br){return xnL(k,id,br).reduce((a,x)=>a+(+x.v||0),0)}\nfunction xnRow(k,id,br){const v=xnOf(k,id,br);return v?`<span>Đã xóa công nợ</span><b class=\"money\">${ndAmt(-v)}</b>`:''}\nfunction ndDoc(k,id){"],
    ["function balance(pid){let b=paNd(pid);", "function balance(pid){let b=paNd(pid)-(PA[pid]?.kind==='supplier'?-1:1)*xnOf('pa',pid);"],
    ["const nd=ndOf('sup',id);return{buy,paid,nd,owe:Math.round(buy+nd-paid)}}", "const nd=ndOf('sup',id),xn=xnOf('sup',id);return{buy,paid,nd,xn,owe:Math.round(buy+nd-paid-xn)}}"],
    ["r.owe=Math.round(r.buy+(r.nd||0)-r.paid)}return r}}", "r.owe=Math.round(r.buy+(r.nd||0)-r.paid-(r.xn||0))}return r}}"],
    ["mOwe=u=>mWage(u)+ndOf('mu',u)-mPaid(u);", "mOwe=u=>mWage(u)+ndOf('mu',u)-mPaid(u)-xnOf('mu',u);"],
    ["owe=wage+ndOf('mu',id)-paid-pen;", "owe=wage+ndOf('mu',id)-paid-pen-xnOf('mu',id);"],
    ["<div><span>Nợ đầu kỳ</span><b>${ndAmt(ndOf('mu',id))}</b></div>`:''}", "<div><span>Nợ đầu kỳ</span><b>${ndAmt(ndOf('mu',id))}</b></div>`:''}${xnOf('mu',id)?`<div><span>Đã xóa công nợ</span><b>${ndAmt(-xnOf('mu',id))}</b></div>`:''}"],
    ["b+=Math.round(+p.nd||0)}catch{}for(const m of BM)", "b+=Math.round(+p.nd||0);for(const x of p&&p.xn||[])if(x.br&&(!br||x.br===br))b-=+x.v||0}catch{}for(const m of BM)"],
    [" <div class=\"tot\"><span><b>Công nợ ở ${esc(brName(id))}</b></span>", " <div class=\"tot\">${xnRow('pa',pid,id)}<span><b>Công nợ ở ${esc(brName(id))}</b></span>"],
    ["if(!x.supId||!own)return own;let pool=MSPAY.filter(p=>p.sup===x.supId).reduce((a,p)=>a+(+p.amount||0),0)-Math.max(0,ndOf('sup',x.supId));", "if(!x.supId||!own)return own;const xn=xnOf('sup',x.supId);if(xn&&supStat(x.supId).owe<=0)return 0;let pool=MSPAY.filter(p=>p.sup===x.supId).reduce((a,p)=>a+(+p.amount||0),0)-Math.max(0,ndOf('sup',x.supId))+xn;"],
    ["async function ndSave(k,id,o){", "{const a=ndKp;ndKp=function(id){const v=xnOf('pa',id);return a(id)+(v?`<div><b class=\"money\">${ndAmt(-v)}</b><span>đã xóa công nợ</span></div>`:'')}}\n{const a=ndTot;ndTot=function(k,id){return a(k,id)+xnRow(k,id)}}\n{const a=ndPinfo;ndPinfo=function(id){const v=xnOf('pa',id);return a(id)+(v?`<div><span>Đã xóa công nợ</span><b style=\"font-size:16px\">${ndAmt(-v)}</b></div>`:'')}}\n{const a=ndLine;ndLine=function(k,id,inR){return a(k,id,inR)+xnL(k,id).filter(x=>!inR||inR(x)).map(x=>`<div class=\"pr ndl\" style=\"width:100%;grid-template-columns:minmax(0,1fr) auto\"><div><div class=\"nm\">Xóa công nợ</div><div class=\"sb\">${when(x.at)}${x.why?' · '+esc(x.why):''} · 👤 ${esc(whoN(x.by,x.byName))}</div></div><b class=\"money\">${ndAmt(-x.v)}</b></div>`).join('')}}\n{const a=ndPdfRow;ndPdfRow=function(id,n){let L=[];try{const [f,t]=rng('pt');L=xnL('pa',id).filter(x=>x.at>=f&&x.at<=t)}catch{}return a(id,n)+L.map(x=>`<tr><td></td><td>${ndDay(x.at)}</td><td><b>Xóa công nợ</b>${x.why?'<br>'+esc(x.why):''}</td><td class=\"r\"></td><td class=\"r\">${x.v>0?'−':''}${vn(Math.abs(x.v))}</td><td class=\"r\"></td></tr>`).join('')}}\nasync function ndSave(k,id,o){"],
    ["const r={adj:0,cash:0,bank:0,p:0,", "const r={xn:0,adj:0,cash:0,bank:0,p:0,"],
    [" try{for(const id in MU)r.xuong+=ndOf('mu',id)}catch{}\n", " try{for(const id in MU)r.xuong+=ndOf('mu',id)}catch{}\n try{const s=d=>(d&&d.xn||[]).reduce((a,x)=>a+(+x.v||0),0);for(const id in PA)r.xn+=(PA[id].kind==='supplier'?1:-1)*s(PA[id]);for(const id in MSUP)r.xn+=s(MSUP[id]);for(const id in MU)r.xn+=s(MU[id]);r.xn=Math.round(r.xn)}catch{}\n"],
    ["r.base=r.cash+r.bank+r.goods+r.kh-r.ncc-r.xuong;", "r.base=r.cash+r.bank+r.goods+r.kh-r.ncc-r.xuong+r.xn;"],
    ["${money(v.kh-v.ncc-v.xuong+v.add)}", "${money(v.kh-v.ncc-v.xuong+v.xn+v.add)}"],
    ["row('Shop nợ tiền công xưởng (trừ)',v.xuong,'−')],v.kh-v.ncc-v.xuong)}", "row('Shop nợ tiền công xưởng (trừ)',v.xuong,'−'),...(v.xn?[row('Chỉnh công nợ cho khớp thực tế (màn Xóa công nợ)',v.xn,v.xn<0?'−':'+')]:[])],v.kh-v.ncc-v.xuong+v.xn)}"],
    ["window.salAI=salAI;window.KPTN={", "window.KPXN={st:()=>SORD.map(k=>['u:'+k,STG[k]]),br:()=>brList().map(b=>['b:'+b.id,'Khách chi nhánh '+b.name]),brTen:b=>brName(b),doc:(k,id)=>ndDoc(k,id),hs:()=>[['pa',PA],['sup',MSUP],['mu',MU]],who:x=>whoN(x.by,x.byName),ds:()=>{const L=[],add=(g,k,id,br,v,d)=>{if(d&&Math.abs(v)>=1)L.push({g,k,id,br,v,ten:d.name||'(không tên)',sdt:d.phone||'',n:(d.xn||[]).length})},B=brList();for(const [id,p] of Object.entries(PA)){if(p.kind==='supplier')add('ncc','pa',id,'',-balance(id),p);else{add('kh','pa',id,'',balance(id),p);for(const b of B)add('b:'+b.id,'pa',id,b.id,brBal(b.id,id),p)}}for(const [id,s] of Object.entries(MSUP))add(s.fab||fabOnlySup(s)?'vai':'nvl','sup',id,'',supStat(id).owe,s);for(const [id,u] of Object.entries(MU))add('u:'+u.stage,'mu',id,'',mOwe(id),u);return L}};window.salAI=salAI;window.KPTN={"],
    ["${window.kpBot?kpBot.nut():''}", "${window.kpBot?kpBot.nut():''}${window.kpXn?kpXn.nut():''}"],
  ],
  // CR-114 (mục 83): server tự sao lưu mỗi ngày, giữ 30 ngày; khôi phục, xóa toàn bộ chạy ở server sau khi gõ đúng mật khẩu bảo mật 3 lần (local/kamy-saoluu.js).
  sao_luu_30: [
    ["async function bkAuto(){if(!isOwn||!assets||bkBusy)return;", "async function bkAuto(){return;"],
    ["window.KPXT={makeBackup:", "window.KPXT={get BK(){return BK},count:c=>bkCount(c),makeBackup:"],
    ["'before-restore':'Trước khi khôi phục'}", "'before-restore':'Trước khi khôi phục','before-xoano':'Trước khi xóa công nợ'}"],
    ["Mỗi ngày phần mềm tự sao lưu một bản khi chủ shop mở lên. Bản sao lưu gồm", "Mỗi ngày lúc 2 giờ sáng phần mềm tự sao lưu một bản, không cần mở app. Bản tự động giữ 30 ngày rồi tự xóa; bản bạn bấm Sao lưu ngay thì giữ tới khi bạn xóa. Bản sao lưu gồm"],
    ["Cần nhập mật khẩu này khi xóa toàn bộ dữ liệu.'", "Cần nhập mật khẩu này 3 lần khi khôi phục hoặc xóa toàn bộ dữ liệu.'"],
    ["để bảo vệ chức năng xóa toàn bộ dữ liệu.'", "để dùng được chức năng khôi phục và xóa toàn bộ dữ liệu.'"],
    ["có thể khôi phục.','Tiếp tục'))return;\n sheet(", "có thể khôi phục.','Tiếp tục'))return;\n if(window.kpSl)return kpSl.xoaHet();\n sheet("],
    ["nên vẫn quay lại được.`,'Khôi phục'))return;\n bkBusy=true;", "nên vẫn quay lại được.`,'Khôi phục'))return;\n if(window.kpSl)return kpSl.khoiPhuc(b.id,when);\n bkBusy=true;"],
    ["<div id=\"bkperw\"></div>", "<div id=\"kpbkd\"></div><div id=\"bkperw\"></div>"],
  ],
  // CR-114 (mục 83): ô Hỏi AI ở đầu Báo cáo trùng với ô tìm chung, khách chọn bỏ
  bo_hoi_bao_cao: [["<div class=\"bar sbar\" data-s=\"rq\">", "<div class=\"bar sbar\" data-s=\"rq\" style=\"display:none!important\">"]],
  // CR-115 (mục 82): việc đang chờ thành từng dòng trong luồng tin Bàn giao (window.kpTin ở local/kamy-tinviec.js)
  tin_viec: [
    ["const L=CM.filter(m=>(m.at||0)>=f&&(m.at||0)<=t&&(!q||norm((m.text||'')+' '+(m.name||'')).includes(q)));\n $('#csum').textContent=(q||RG.ch.d)?`${L.length} tin nhắn", "let L=CM.filter(m=>(m.at||0)>=f&&(m.at||0)<=t&&(!q||norm((m.text||'')+' '+(m.name||'')).includes(q)));const nT=L.length;if(window.kpTin)L=kpTin.tron(L,f,t,q);\n $('#csum').textContent=(q||RG.ch.d)?`${nT} tin nhắn"],
    ["last=dl;const mine=m.by===me;", "last=dl;if(m.viec)return sep+kpTin.dong(m);const mine=m.by===me;"],
    ["window.salAI=salAI;window.KPTN={", "window.KPTIN={get CO(){return CO},get SH(){return SH},get PK(){return PK},R:k=>R(k),SHOK:()=>SHOK(),ono:i=>ono(i),pkName:k=>pkName(k),norm:s=>norm(s),coView:i=>coView(i),shView:i=>shView(i),viewPick:k=>viewPick(k),renderChat:()=>renderChat()};window.salAI=salAI;window.KPTN={"],
  ],
  // CR-118: gõ vài ký tự ra mã vải, NVL đã có (chonma.mjs, kamy-chonma.js). Lưu vào mã vải đã có từ form trống thì giữ ảnh cũ của mã. Đặt sau ncc_nhan, nhap_nhieu_vai.
  chon_ma: [
    ["hub:()=>fabHub('ton')});", "hub:()=>fabHub('ton')});if(!m&&window.kpCm)kpCm.vai({F,NEW,owe,img:imgDraw});"],
    ["const up={imgs:F.imgs,colors,", "const up={imgs:!m&&window.kpCm?kpCm.anh(ex,F):F.imgs,colors,"],
    ["function matForm(id,pre={}){", "window.KPCM={vai:id=>fabForm(id),mua:id=>matMove('buy',{lines:[{mat:id}]})};function matForm(id,pre={}){"],
  ],
  // CR-123: công tắc cho phiếu trở hàng, phiếu sắp hàng đi thẳng tới chi nhánh (settings/app.goShip, goPick; luật dithang.mjs). Đặt sau don_giao, tien_gon.
  di_thang: [
    [" <div class=\"sec\" id=\"kpst\">", "${window.kpXf?kpXf.diSet(X):''}\n <div class=\"sec\" id=\"kpst\">"],
    ["if('mny3' in d){", "if(d.dith){const [f,v]=d.dith.split('|');X[f]=v==='1';draw();return}\n  if('mny3' in d){"],
    ["${window.kpGh&&(SHIP.tp||SHIP.tb)?kpGh.box():''}", "${window.kpXf?kpXf.diNote(SHIP.tb,'goShip'):''}${window.kpGh&&(SHIP.tp||SHIP.tb)?kpGh.box(!!SHIP.tb&&kpXf.di('goShip')):''}"],
    ["kpGh.boxOk(!!(SHIP.tp||SHIP.tb))", "kpGh.boxOk(!!(SHIP.tp||SHIP.tb),!!SHIP.tb&&kpXf.di('goShip'))"],
    ["${window.kpGh&&S.us.length?kpGh.box():''}", "${window.kpXf?kpXf.diNote(S.us.filter(u=>String(u).startsWith('br:')).map(u=>u.slice(3)),'goShip'):''}${window.kpGh&&S.us.length?kpGh.box(kpXf.di('goShip')&&S.us.every(u=>String(u).startsWith('br:'))):''}"],
    ["const GH=window.kpGh?kpGh.boxOk(true):{};", "const GH=window.kpGh?kpGh.boxOk(true,kpXf.di('goShip')&&G.every(g=>String(g.u).startsWith('br:'))):{};"],
    ["const GH=window.kpGh?await kpGh.ask():{};", "const GH=window.kpGh?await kpGh.ask(!!k.br&&kpXf.di('goShip')):{};"],
    ["(p.status==='done'?'đã bán':'chờ bán')", "(p.status==='done'?(p.br?'đã chuyển hàng':'đã bán'):p.br?'chờ chuyển':'chờ bán')"],
    ["async function pickChat(k){try{", "async function pickChat(k){if(window.kpDi?.has(k.id))return;try{"],
    ["     try{await db.collection('chat').add({text:(`🚚 Phiếu trở hàng", "     if(!window.kpDi?.has(nid))try{await db.collection('chat').add({text:(`🚚 Phiếu trở hàng"],
    [" <label class=\"f\" for=\"pk-n\">", " ${window.kpXf?kpXf.diNote(ed?.br,ed?.ship?'goShip':'goPick',ed?.id):''}<label class=\"f\" for=\"pk-n\">"],
  ],
};
// Quyền i_edit tách đôi (CR-031): vải, NVL, giá thành, tồn đầu kỳ theo f_edit; chi phí, vốn, lương, trả nhà cung cấp giữ i_edit.
// App kiểm R('i_edit') ở hơn 60 chỗ nên đổi theo hàm chứa nó, chạy sau HTML_FIXES. Màn có cả hai loại nút (EITHER) thì hiện khi có một trong hai, server vẫn chặn từng việc.
const MONEY = new Set(["payItem", "invCaps", "capForm", "supPay", "supPayDoc", "icSalPick", "salAI", "tqView"]), EITHER = new Set(["invOverview", "invDoc", "invAI", "invSync"]);
function splitEdit(html) {
  let fn = "";
  return html.replace(/function (\w+)\(|R\('i_edit'\)/g, (m, name) => {
    if (name) { fn = name; return m; }
    return MONEY.has(fn) ? m : EITHER.has(fn) ? "(R('i_edit')||R('f_edit'))" : "R('f_edit')";
  });
}
/* ---------- script của trang (CR-057): dựng một lần, địa chỉ kèm phiên bản nên máy chỉ tải lại khi có bản mới ---------- */
const GD = gdOn(process.env); // giao diện mới (CR-062): KAMY_GD=moi hoặc trang dev
const rd = (f) => fs.readFileSync(f, "utf8"), kho = taoKho([HERE], [APP_HTML, ...(GD ? GD_FILES : [])]);
// Màn lương của phần Bán vải (CR-079): cùng luật, cùng màn với /kamy-luong.js, thêm lớp đổi dữ liệu luongvai.mjs
const luongVaiJs = () => `(function () {\n"use strict";\n${["luong.mjs", "luongvai.mjs"].map((f) => rd(path.join(HERE, f)).replace(/^import .*$/gm, "").replace(/^export /gm, "")).join("\n")}\nwindow.lvDB = lvDB;\n${rd(path.join(HERE, "kamy-luong.js"))}\n})();\n`;
const SCRIPT = {
  "/kamy-cat.js": () => rd(CAT_JS),
  "/kamy-shim.js": () => rd(SHIM),
  "/kamy-giaohang.js": () => rd(GH_JS),
  "/kamy-patch.js": () => rd(PATCH),
  "/kamy-chuyen.js": () => rd(XF_JS),
  "/kamy-phieu.js": () => rd(PH_JS),
  "/kamy-dauky.js": () => `(function () {\n${rd(GS_JS).replace(/^export /gm, "")}\n${rd(DK_JS)}\n})();\n`, // giá vốn khi sửa, hủy phiếu nhập cũ (CR-063)
  "/kamy-cong.js": () => rd(CONG_JS), // giá gia công, tiền công bắt buộc (CR-064)
  "/kamy-phieucat.js": () => rd(PC_JS), // phiếu chờ cắt ở màn Báo cắt (CR-065)
  "/kamy-goiy.js": () => rd(GY_JS),
  "/kamy-mauthem.js": () => rd(path.join(HERE, "kamy-mauthem.js")), // chia thêm màu khi giao sang hoàn thiện (CR-090)
  "/kamy-ketso.js": () => rd(KS_JS),
  "/kamy-vitri.js": () => rd(VITRI_JS),
  "/kamy-yard.js": () => rd(YD_JS),
  "/kamy-taoma.js": () => rd(TM_JS),
  "/kamy-nhomnvl.js": () => rd(NN_JS),
  "/kamy-tai-khoan.js": () => rd(ACC_JS),
  "/kamy-timnhanh.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "timnhanh.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-timnhanh.js"))}\n})();\n`, // luật khớp tên dùng chung với test
  "/kamy-ban.js": () => `(function () {\n${rd(CHECK_JS).replace(/^export /gm, "")}\nwindow.kpCheck = { slipMiss, slipStop, workKey, missText, sameSlip, walkInShort, walkInText, needSup, noSup, supBlock, supText };\n})();\n` + rd(BAN_JS), // luật phiếu đủ thông tin dùng chung một bản với server
  "/kamy-trung.js": () => `(function () {\n${rd(DUP_JS).replace(/^export /gm, "")}\nwindow.kpDup = { codeKey, nameKey, codeTaken, namesLike, nameTaken, suggestNames, codeBad, codeFix };\n})();\n` + rd(TRUNG_JS), // luật trùng mã, trùng tên dùng chung một bản với server
  "/kamy-chung.js": () => `(function () {\n${rd(SHARE_JS).replace(/^export /gm, "")}\nwindow.kpShare = { MAIN, homeOf, usableAt };\n${rd(CHUNG_JS)}\n})();\n`, // khách, đơn vị vận chuyển dùng chung nhiều nơi, cùng luật với server (CR-014 A)
  "/kamy-doichieu.js": () => `(function () {\n${rd(path.join(HERE, "doichieu.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-doichieu.js"))}\n})();\n`, // đối chiếu thừa, thiếu: màn hình tính như server (CR-018)
  "/kamy-nhapvai.js": () => `(function () {\n${rd(path.join(HERE, "nhapvai.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-nhapvai.js"))}\n})();\n`, // chia cước, số kg tính như server (CR-038)
  "/kamy-vanchuyen.js": () => `(function () {\n${rd(TGR_JS).replace(/^export /gm, "")}\n${rd(VCR_JS).replace(/^import .*$/gm, "").replace(/^export /gm, "")}\n${rd(VC_JS)}\n})();\n`, // công nợ vận chuyển tính như server (CR-014 B)
  "/kamy-congdoan.js": () => `(function () {\n${rd(CDR_JS).replace(/^export /gm, "")}\n${rd(CD_JS)}\n})();\n`, // công đoạn riêng của từng mã (CR-020)
  "/kamy-chinhanh.js": () => `(function () {\n${rd(path.join(HERE, "chiphi.mjs")).replace(/^export /gm, "")}\n${rd(CN_JS)}\n})();\n`, // màn chi nhánh, chi phí từng nơi (CR-009)
  "/kamy-tong.js": () => `(function () {\n${rd(TONGR_JS).replace(/^export /gm, "")}\n${rd(TONG_JS)}\n})();\n`, // tổng thực tế một mã (CR-007)
  "/kamy-tygia.js": () => `(function () {\n${rd(TGR_JS).replace(/^export /gm, "")}\n${rd(TG_JS)}\n})();\n`, // phiếu nhập bằng tệ, trả nhà cung cấp bằng tệ (CR-022)
  "/kamy-vaima.js": () => `(function () {\n${rd(path.join(HERE, "vaima.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-vaima.js"))}\n})();\n`, // vải và định mức lúc tạo mã (CR-045)
  "/kamy-gia.js": () => `(function () {\n${rd(GIAR_JS).replace(/^export /gm, "")}\n${rd(GIA_JS)}\n})();\n`, // giá tự điền theo khách, giá lẻ, giá buôn (CR-008)
  "/kamy-tonexcel.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "tonexcel.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-tonexcel.js"))}\n})();\n`, // luật đọc bảng Excel dùng chung với test (CR-051)
  "/kamy-kenhban.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "kenhban.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-kenhban.js"))}\n})();\n`, // kênh bán, chi phí phát sinh, giảm giá trên phiếu bán (CR-083)
  "/kamy-tem.js": () => rd(path.join(HERE, "kamy-tem.js")), // In tem (CR-097)
  "/kamy-chonma.js": () => `(function () {\n${rd(path.join(HERE, "chonma.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-chonma.js"))}\n})();\n`, // gõ tìm mã vải, NVL đã có (CR-118)
  "/kamy-banvl.js": () => `(function () {\n${rd(path.join(HERE, "banvl.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-banvl.js"))}\n})();\n`, // bán lại vải, NVL cho khách, công nợ chung (CR-102)
  "/kamy-saoluu.js": () => rd(path.join(HERE, "kamy-saoluu.js")), // khôi phục, xóa toàn bộ: gõ mật khẩu 3 lần (CR-114)
  "/kamy-xoano.js": () => rd(path.join(HERE, "kamy-xoano.js")), // màn Xóa công nợ (CR-114)
  "/kamy-tinviec.js": () => rd(path.join(HERE, "kamy-tinviec.js")), // việc đang chờ trong luồng tin Bàn giao (CR-115)
  "/kamy-sotien.js": () => rd(path.join(HERE, "kamy-sotien.js")), // hiện tiền bớt 3 số cuối (CR-100)
  "/kamy-banphim.js": () => rd(path.join(HERE, "kamy-banphim.js")), // bàn phím số không nhảy về chữ cái (CR-109)
  "/kamy-anh.js": () => rd(path.join(HERE, "kamy-anh.js")), // ảnh hàng chỉ tải khi bấm (CR-112)
  "/kamy-donhang.js": () => rd(path.join(HERE, "kamy-donhang.js")), // Đơn hàng tách cửa hàng chính, chi nhánh, xưởng (CR-110)
  "/kamy-nhapkho.js": () => rd(path.join(HERE, "kamy-nhapkho.js")), // hoàn thiện nhập kho: ô SL tổng, bố cục ô số lượng (CR-099)
  "/kamy-suaphieu.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "suaphieu.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-suaphieu.js"))}\n})();\n`, // câu báo thay đổi, bù kho khi sửa phiếu (CR-107)
  "/kamy-cuahang.js": () => rd(path.join(HERE, "kamy-cuahang.js")), // Thông tin cửa hàng, chữ in trên phiếu (CR-084)
  "/kamy-bot.js": () => `window.kpCqDem = ${cqDem};\n` + rd(path.join(HERE, "kamy-bot.js")), // màn cài đặt bot Zalo (CR-081)
  "/kamy-excel.js": () => rd(path.join(HERE, "kamy-excel.js")), // nút Xuất Excel (CR-074)
  "/kamy-luong.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "luong.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-luong.js"))}\n})();\n`, // chấm công, lương (CR-077)
  "/kamy-thanhtoan.js": () => rd(path.join(HERE, "kamy-thanhtoan.js")), // thanh toán từng khoản chi (CR-076)
  "/kamy-ungluong.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "ungluong.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-ungluong.js"))}\n})();\n`, // ứng lương, cùng luật với server (CR-061)
  "/kamy-nvlgiao.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "nvlgiao.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-nvlgiao.js"))}\n})();\n`, // NVL trừ theo khâu (CR-068)
  "/kamy-theovai.js": () => `(function () {\n"use strict";\n${rd(path.join(HERE, "theovai.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-theovai.js"))}\n})();\n`, // Theo dõi vải (CR-060)
  ...(XT_ON ? { "/kamy-xoathu.js": () => rd(path.join(HERE, "kamy-xoathu.js")) } : {}), // CR-050, chỉ có khi đang bật
  ...(GD ? { "/kamy-khung.js": () => gdIcon() + rd(path.join(HERE, "kamy-khung.js")), "/kamy-trangchu.js": () => revOf + "\n" + loOf + "\n" + rd(path.join(HERE, "kamy-trangchu.js")), "/kamy-lo.js": () => loOf + "\n" + rd(path.join(HERE, "kamy-lo.js")), "/kamy-jsqr.js": () => rd(path.join(HERE, "thuvien", "jsqr.js")), "/kamy-qr.js": () => `(function () {\n${rd(path.join(HERE, "maqr.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-qr.js"))}\n})();\n`, "/kamy-danhba.js": () => `(function () {\n${rd(path.join(HERE, "danhba.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-danhba.js"))}\n})();\n`, "/kamy-socai.js": () => `(function () {\n${rd(path.join(HERE, "socai.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "suaso.mjs")).replace(/^export /gm, "")}\n${rd(path.join(HERE, "kamy-socai.js"))}\n${rd(path.join(HERE, "kamy-bangsua.js"))}\n})();\n`, "/kamy-tim.js": () => rd(path.join(HERE, "kamy-tim.js")), "/kamy-trangcn.js": () => rd(path.join(HERE, "kamy-trangcn.js")), "/kamy-man.js": () => rd(path.join(HERE, "kamy-man.js")), "/kamy-vaikhung.js": () => gdIcon() + rd(path.join(HERE, "kamy-vaikhung.js")) } : {}), // khung giao diện mới (CR-062)
  "/kamy-xoa.js": () => `(function () {\n${rd(USE_JS).replace(/^export /gm, "")}\nwindow.kpUse = { usedBy, useText };\n})();\nconst { usedBy, useText } = window.kpUse;\n` + rd(XOA_JS), // luật xóa khi chưa phát sinh dùng chung một bản với server (CR-029)
};
const scriptOf = (p) => kho(p, GD ? () => gdMau(SCRIPT[p]()) : SCRIPT[p]);

// Thay chuỗi trên trang 1,5 MB mất cả giây và chặn mọi máy khác: làm một lần, giữ lại. Dữ liệu riêng của phiếu cắt chèn sau.
function buildHtml(cut) {
  let html = fs.readFileSync(APP_HTML, "utf8").replace(/\r\n/g, "\n");
  for (const [k, pairs] of Object.entries(HTML_FIXES))
    if (pairs.every(([a]) => html.split(a).length === 2)) for (const [a, b] of pairs) html = html.replace(a, () => b);
    else console.warn("Nhóm sửa trang không khớp, bỏ qua: " + k);
  const end = html.lastIndexOf("</body>");
  if (end >= 0) html = html.slice(0, end) + (cut ? "" : '<script src="/kamy-saoluu.js"></script>\n<script src="/kamy-xoano.js"></script>\n<script src="/kamy-tinviec.js"></script>\n') + (NO_AUTH || cut ? "" : '<script src="/kamy-tai-khoan.js"></script>\n<script src="/kamy-bot.js"></script>\n') + '<script src="/kamy-patch.js"></script>\n<script src="/kamy-chinhanh.js"></script>\n<script src="/kamy-chuyen.js"></script>\n<script src="/kamy-suaphieu.js"></script>\n<script src="/kamy-phieu.js"></script>\n<script src="/kamy-ban.js"></script>\n<script src="/kamy-cong.js"></script>\n<script src="/kamy-phieucat.js"></script>\n<script src="/kamy-trung.js"></script>\n<script src="/kamy-yard.js"></script>\n<script src="/kamy-dauky.js"></script>\n<script src="/kamy-tonexcel.js"></script>\n<script src="/kamy-ungluong.js"></script>\n<script src="/kamy-excel.js"></script>\n<script src="/kamy-thanhtoan.js"></script>\n<script src="/kamy-luong.js"></script>\n<script src="/kamy-theovai.js"></script>\n<script src="/kamy-nvlgiao.js"></script>\n<script src="/kamy-goiy.js"></script>\n<script src="/kamy-xoa.js"></script>\n<script src="/kamy-ketso.js"></script>\n<script src="/kamy-chung.js"></script>\n<script src="/kamy-vanchuyen.js"></script>\n<script src="/kamy-nhapvai.js"></script>\n<script src="/kamy-vitri.js"></script>\n<script src="/kamy-gia.js"></script>\n<script src="/kamy-vaima.js"></script>\n<script src="/kamy-tong.js"></script>\n<script src="/kamy-congdoan.js"></script>\n<script src="/kamy-taoma.js"></script>\n<script src="/kamy-nhomnvl.js"></script>\n<script src="/kamy-tygia.js"></script>\n<script src="/kamy-giaohang.js"></script>\n<script src="/kamy-doichieu.js"></script>\n<script src="/kamy-timnhanh.js"></script>\n<script src="/kamy-cuahang.js"></script>\n<script src="/kamy-tem.js"></script>\n<script src="/kamy-kenhban.js"></script>\n<script src="/kamy-mauthem.js"></script>\n<script src="/kamy-nhapkho.js"></script>\n<script src="/kamy-banvl.js"></script>\n<script src="/kamy-chonma.js"></script>\n<script src="/kamy-sotien.js"></script>\n<script src="/kamy-banphim.js"></script>\n<script src="/kamy-donhang.js"></script>\n' + (XT_ON && !cut ? '<script src="/kamy-xoathu.js"></script>\n' : "") + (cut ? '<script src="/kamy-cat.js"></script>\n' : "") + html.slice(end);
  html = splitEdit(html);
  const gd = GD; if (gd) html = gdFixed(html).replace(/<\/body>(?![\s\S]*<\/body>)/, () => (cut ? GD_SCRIPT_CAT : GD_SCRIPT) + "</body>");
  return html.replace(/<script>/, () => (cut ? CUT_AT : "") + '<script src="/kamy-shim.js"></script><script src="/kamy-anh.js"></script>\n<script>')
    .replace("</head><body>", () => "</head><body>" + MAN_CHO + (gd ? `<style id="gdcss">\n${gdCss()}</style>\n` : "")) // sau bước trên: script của màn chờ không phải chỗ chèn shim
    .replace(/<script src="(\/kamy-[\w-]+\.js)">/g, (m, p) => (Object.hasOwn(SCRIPT, p) ? `<script src="${p}?v=${scriptOf(p).tag}">` : m));
}
const CUT_AT = "<!--kpcut-->";
const appPage = (cut) => kho(cut ? "trang-cat" : "trang", () => buildHtml(!!cut));
const appHtml = (cut = null) => (cut ? appPage(true).s.replace(CUT_AT, () => `<script>window.KPCUT=${JSON.stringify(cut).replace(/</g, "\\u003c")}</script>\n`) : appPage(false).s);

costReady(appHtml()); // hàm tính giá vốn lấy từ chính trang đang phục vụ (CR-009)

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
      const x = whoAny(req), u = isMember(x) ? x : null;
      // Người chỉ có Bán vải, hoặc máy đang chọn giao diện Bán vải (cookie do nút chuyển đặt). Bán vải đang hỏng thì vẫn vào Kamyhome.
      if (x?.vai && (!u || (vai.on && !isWorker(u) && cookieOf(req, "kp_gd") === "vai"))) { res.writeHead(302, { Location: "/vai/", "Cache-Control": "no-store" }); return res.end(); }
      if (u && !isWorker(u)) { // khung app không có dữ liệu: máy giữ lại, mỗi lần mở chỉ hỏi còn mới không
        const x = appPage(false), h = { "Cache-Control": "private, no-cache", ETag: `"${x.tag}"`, Vary: "Cookie" };
        if (conMoi(req, x.tag)) { res.writeHead(304, h); return res.end(); }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", ...h }); return res.end(x.body);
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(GD ? kho(!u ? "dang-nhap" : "viec", () => gdTrang(rd(!u ? LOGIN_HTML : VIEC_HTML), !!u)).body : fs.readFileSync(!u ? LOGIN_HTML : VIEC_HTML));
    }
    // CR-011: Nhân viên cắt mở một phiếu của mình, là chính màn cắt hàng của app trên dữ liệu không giá
    if (req.method === "GET" && p === "/viec/cat") {
      const x = whoAny(req), id = url.searchParams.get("id") || "", w = isMember(x) && isWorker(x) && x.role === "cut" ? catJob(db, x.uid, id) : null;
      if (!w) { res.writeHead(302, { Location: "/", "Cache-Control": "no-store" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(appHtml({ id, uid: x.uid, name: x.name, st: w.j.st, no: cutList(db, x.uid).items.find((y) => y.id === id)?.no || "" }));
    }
    // CR-101: sửa phiếu báo cắt đã lưu, cùng màn cắt hàng, dữ liệu như thể phiếu chưa có
    if (req.method === "GET" && p === "/suacat") {
      const u = whoAny(req), id = url.searchParams.get("id") || "", ok = suaCatDuoc(u, Object.hasOwn(db.mprod || {}, id) ? db.mprod[id] : null) && !scMo(db, id, u).error;
      if (!ok) { res.writeHead(302, { Location: "/", "Cache-Control": "no-store" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(appHtml({ id: scId(id), sua: id, uid: u.uid, name: displayName(u), st: "doing", no: "", guard: GUARD }));
    }
    if (req.method === "GET" && Object.hasOwn(SCRIPT, p)) {
      const x = scriptOf(p), dung = url.searchParams.get("v") === x.tag;
      if (!dung && conMoi(req, x.tag)) { res.writeHead(304, { ETag: `"${x.tag}"`, "Cache-Control": "no-cache" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": dung ? "public, max-age=31536000, immutable" : "no-cache", ETag: `"${x.tag}"` });
      return res.end(x.body);
    }
    if (GD && req.method === "GET" && p.startsWith("/gd/font/") && GD_FONTS.has(p.slice(9))) {
      res.writeHead(200, { "Content-Type": "font/woff2", "Cache-Control": "public, max-age=31536000, immutable" });
      return res.end(fs.readFileSync(path.join(GD_DIR, "fonts", p.slice(9))));
    }
    if (req.method === "GET" && p === "/healthz") {
      let n = 0;
      for (const docs of Object.values(db)) n += Object.keys(docs).length;
      return send(res, 200, { ok: true, store: store.kind, docs: n, vai: vai.state, uptimeS: Math.round((Date.now() - STARTED) / 1000) });
    }
    if (req.method === "GET" && p === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end(NOINDEX ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nAllow: /\n");
    }
    /* Bot Zalo tra mã hàng (CR-078, bot.mjs): khóa riêng, chỉ đọc, không qua phiên đăng nhập. Chưa khai khóa đủ dài thì coi như không có. */
    if (p === "/api/bot/hang") {
      const khoa = process.env.KAMY_BOT_TOKEN || "";
      if (khoa.length < 32 || req.method !== "GET") return send(res, 404, { error: "not-found" });
      if (!khoaDung(req.headers.authorization, khoa)) return send(res, 401, { error: "unauthorized" });
      const ma = (url.searchParams.get("ma") || "").trim(), tim = (url.searchParams.get("tim") || "").trim();
      return ma || tim ? send(res, 200, botTraHang({ ma, tim })) : send(res, 400, { error: "Thiếu ma hoặc tim" });
    }
    // Bot tải cấu hình, báo trạng thái (CR-081): cùng khóa, cùng thứ tự kiểm như trên
    if (p === "/api/bot/cauhinh" || p === "/api/bot/trangthai") {
      const khoa = process.env.KAMY_BOT_TOKEN || "", tai = p === "/api/bot/cauhinh";
      if (khoa.length < 32 || req.method !== (tai ? "GET" : "POST")) return send(res, 404, { error: "not-found" });
      if (!khoaDung(req.headers.authorization, khoa)) return send(res, 401, { error: "unauthorized" });
      const x = cfBot(db[BOTCF]?.khach), tag = `"${x.v}-${crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16)}"`; // theo nội dung: app khác, sau khi khôi phục sao lưu có thể trùng số bản; bản app mới thêm trường thì bot cũng tải lại
      if (tai) {
        if (String(req.headers["if-none-match"] || "").replace(/^W\//, "") === tag) { res.writeHead(304, { ETag: tag, "Cache-Control": "no-store" }); return res.end(); }
        return send(res, 200, x, { ETag: tag });
      }
      let b; try { b = await jsonBody(req, 2048); } catch (e) { return send(res, e.message === "too_large" ? 413 : 400, { error: "bad-request" }); }
      const chu = (s) => (typeof s === "string" ? s.slice(0, 80) : ""), so = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
      botTT = { at: Date.now(), v: so(b?.v), ten: chu(b?.ten), ai: chu(b?.ai), loi: chu(b?.loi), tin: so(b?.tin) };
      return send(res, 200, { ok: true, v: x.v });
    }

    // Bot báo câu chưa trả lời được (CR-094)
    if (p === "/api/bot/cauhoi") {
      const khoa = process.env.KAMY_BOT_TOKEN || "";
      if (khoa.length < 32 || req.method !== "POST") return send(res, 404, { error: "not-found" });
      if (!khoaDung(req.headers.authorization, khoa)) return send(res, 401, { error: "unauthorized" });
      let b; try { b = await jsonBody(req, 8192); } catch (e) { return send(res, e.message === "too_large" ? 413 : 400, { error: "bad-request" }); }
      const w = await ghiCauHoi(b?.h, b?.ly);
      return w?.error ? send(res, w.status, { error: w.error }) : send(res, 200, { ok: true });
    }

    // Zalo đẩy tin của khách tới (CR-120): ghi vào hàng chờ rồi trả 200 ngay, trả lời sau
    if (p === "/api/bot/zalo" || p === "/api/bot/zalonb") {
      const ZALO_P = p === "/api/bot/zalo" ? ZALO : ZALO_NB;
      if (!ZALO_P || req.method !== "POST") return send(res, 404, { error: "not-found" });
      if (!khoaDung("Bearer " + (req.headers["x-bot-api-secret-token"] || ""), ZALO_P.khoa)) return send(res, 403, { error: "forbidden" });
      let b; try { b = await jsonBody(req, 65536); } catch (e) { return send(res, e.message === "too_large" ? 413 : 400, { error: "bad-request" }); }
      await ZALO_P.bot.nhan(b);
      return send(res, 200, { ok: true });
    }

    if (req.method === "POST" && !sameOrigin(req)) return send(res, 403, { error: "bad-origin" });
    if (p === "/vai" || p.startsWith("/vai/")) return await vai.route(req, res, url, !!whoAny(req));

    /* Đăng nhập bằng tài khoản. Không tự đăng ký. Sai tên hay sai mật khẩu trả lời như nhau, kể cả thời gian. */
    if (req.method === "POST" && p === "/api/login") {
      const b = await jsonBody(req, 1e5), user = normUser(b?.user).slice(0, 64), password = String(b?.password ?? "").slice(0, 500);
      if (failsOf(user).length >= FAIL_MAX) return send(res, 429, { error: "Sai quá nhiều lần, thử lại sau 15 phút" });
      const email = user ? keyOfUser(user) : "", x = email ? users[email] : null;
      const ok = hashPw(password, x?.salt || "kamyhome") === x?.hash;
      if (!x || !ok) { addFail(user); return send(res, 401, { error: "Tài khoản hoặc mật khẩu không đúng" }); }
      fails.delete(user);
      if (!canEnter(userByKey(email))) return send(res, 403, { error: "Tài khoản đang bị khóa. Liên hệ quản trị." });
      const token = crypto.randomBytes(32).toString("hex");
      sessions[token] = { email, at: Date.now() };
      await store.saveSession(token, sessions[token]);
      return send(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${3600 * 24 * 180}${isHttps(req) ? "; Secure" : ""}` });
    }
    if (p === "/api/logout" || p === "/logout") {
      const tok = cookieOf(req, COOKIE);
      if (sessions[tok]) { delete sessions[tok]; await store.delSession(tok); vai.kickToken(tok); }
      res.writeHead(302, { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0` });
      return res.end();
    }

    let u = who(req);
    // Gọi sau khi nhận xong nội dung: trong lúc chờ, người này có thể đã bị khóa, xóa hoặc đổi vai trò.
    const still = () => { const role = u.role; u = who(req); if (!u || u.role !== role || !isMember(u)) throw new Deny(401, "session_expired"); };
    if (u && isWorker(u) && p.startsWith("/api/viec")) {
      if (req.method === "GET" && p === "/api/viec") {
        const day = url.searchParams.get("day") || "";
        const L = u.role === "cut" ? cutList(db, u.uid) : shipList(db, u.uid, /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : vnDay());
        const pk = u.role === "ship" ? { giao: deliList(db, u.uid, L.day), pick: canPick(db, u), picks: myPicks(db, u.uid), ...(canPick(db, u) ? { customers: customers(db), places: places(db) } : {}) } : { self: canSelfCut(db, u) };
        return send(res, 200, { name: u.name, role: u.role, ...L, ...pk });
      }
      // CR-027: Nhân viên giao tìm mã, xem tồn và vị trí (không giá), lập, sửa, hủy phiếu sắp hàng của mình
      if (req.method === "GET" && p === "/api/viec/kho") {
        if (u.role !== "ship") return send(res, 403, { error: "permission-denied" });
        return send(res, 200, khoList(db, u));
      }
      // CR-048: người giao đo, ghi lại vị trí để hàng của cửa hàng chính; không mật mã, không sửa được trường khác
      if (req.method === "POST" && p === "/api/viec/loc") {
        if (u.role !== "ship") return send(res, 403, { error: "permission-denied" });
        const b = await jsonBody(req, 1e5);
        still();
        const r = locSet(db, isObj(b) ? b : {});
        if (r.error) return send(res, r.status, { error: r.error });
        const w = await writeDoc("update", "products", b.code, { ...r.data, updatedAt: Date.now() }, "", u, isObj(b.act) ? b.act : {});
        return w.status === 200 ? send(res, 200, { ok: true }) : send(res, w.status, { error: "Chưa lưu được, thử lại sau" });
      }
      // CR-049: người cắt tự lập phiếu cắt cho mình, hoặc bỏ phiếu tự lập chưa cắt
      if (p === "/api/viec/tucat") {
        if (u.role !== "cut") return send(res, 403, { error: "permission-denied" });
        if (req.method === "GET") return canSelfCut(db, u) ? send(res, 200, { items: cutCodes(db) }) : send(res, 403, { error: "permission-denied" });
        const b = await jsonBody(req, 1e6);
        const r = await xfSerial(async () => {
          still();
          const x = selfCut(db, u, isObj(b) ? b : {});
          if (x.error || !x.ops.length) return x;
          const w = await writeMany(x.ops, u, isObj(b.act) ? b.act : {});
          return w.status === 200 ? {} : { status: w.status, error: "Chưa lưu được, thử lại sau" };
        });
        return r.error ? send(res, r.status, { error: r.error }) : send(res, 200, { ok: true, id: b.id });
      }
      // CR-012: người giao hoàn thành (kho trừ theo số thực tế) hoặc xin hủy đơn
      if (req.method === "POST" && p === "/api/viec/giao") {
        if (u.role !== "ship") return send(res, 403, { error: "permission-denied" });
        const b = await jsonBody(req, 1e6);
        return send(res, 200, await xfSerial(() => deliApi(req, isObj(b) ? b : {}, () => { still(); return u; }, true)));
      }
      if (req.method === "POST" && p === "/api/viec/pick") {
        if (u.role !== "ship") return send(res, 403, { error: "permission-denied" });
        const b = await jsonBody(req, 1e6);
        still();
        const r = pickAct(db, u, isObj(b) ? b : {}, Date.now(), newId());
        if (r.error) return send(res, r.status, { error: r.error });
        const k = r.ops[0], di = k.kind === "set" && thangNen(db, "picks", k.id, db.picks?.[k.id], k.data), ghi = () => writeMany(r.ops, u, b.act);
        const w = di ? await xfSerial(() => ghiThang("picks", k.id, k.data, u, isObj(b.act) ? b.act : {}, ghi)) : await ghi();
        if (w.status !== 200) return send(res, w.status, { error: w.status === 409 ? w.error : "Chưa lưu được, thử lại sau" });
        return send(res, 200, { ok: true, id: r.id || b.id, ...baoThang(w) });
      }
      if (req.method === "GET" && p === "/api/viec/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
        const cl = { res, key: u.key, cat: u.role === "cut" && url.searchParams.has("cat") };
        clients.add(cl);
        sse(res, "viec", {});
        req.on("close", () => clients.delete(cl));
        return;
      }
      if (req.method === "GET" && p === "/api/viec/cut") {
        const s = u.role === "cut" ? cutSnap(db, u, url.searchParams.get("id") || "") : null;
        return s ? send(res, 200, s) : send(res, 403, { error: "permission-denied" });
      }
      // Người cắt xác nhận xong: phiếu báo cắt, trừ vải, định mức, phiếu cắt, tin Bàn giao vào cùng một lần ghi (CR-011)
      if (req.method === "POST" && p === "/api/viec/cut") {
        if (u.role !== "cut") return send(res, 403, { error: "permission-denied" });
        const b = await jsonBody(req, 3e6);
        const r = await xfSerial(async () => {
          still();
          const x = cutDone(db, { uid: u.uid, name: u.name }, isObj(b) ? b : {}, newId);
          if (x.error || x.done) return x;
          const text = `✂️ ${x.title} đã cắt xong, ${x.n} cái, chờ chuyển giao. Người cắt: ${u.name}.`;
          x.ops.push({ kind: "set", c: "chat", id: newId(), data: { text: text.slice(0, 2000), by: u.uid, name: u.name, role: "staff", at: Date.now() }, auto: true });
          const w = await writeMany(x.ops, u, isObj(b.act) ? b.act : {});
          return w.status === 200 ? { done: true } : { status: w.status, error: "Chưa lưu được, thử lại sau" };
        });
        return r.error ? send(res, r.status, { error: r.error }) : send(res, 200, { ok: true });
      }
      if (req.method === "POST" && p === "/api/viec/act") {
        const b = await jsonBody(req, 1e6);
        still();
        const r = workerAct(db, u, isObj(b) ? b : {});
        if (r.error) return send(res, r.status, { error: r.error });
        const w = await writeDoc("set", r.c, r.id, r.data, "", u, b.act);
        if (w.status !== 200) return send(res, w.status, { error: "Chưa lưu được, thử lại sau" });
        return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: "not_found" });
    }
    const shipImg = () => { try { return req.method === "GET" && imgOk(db, decodeURIComponent(p.slice(7))); } catch { return false; } }; // ảnh mã hàng cho phần tìm mã (CR-027), màn cắt (CR-011)
    if (u && isWorker(u) && (p.startsWith("/api/") || (p.startsWith("/_blob/") && !shipImg()))) return send(res, 403, { error: "permission-denied" });
    if (p === "/api/me") {
      if (!u) return whoAny(req) ? send(res, 403, { error: "permission-denied" }) : send(res, 401, { error: "login" });
      return send(res, 200, { uid: u.uid, user: u.user, email: u.email, name: u.name, owner: u.owner, role: u.role, member: isMember(u), demo: NO_AUTH, guard: GUARD, rec: u.owner || isWorker(u) ? null : db.staff?.[u.uid] || null, ai: ai.on && isMember(u) && !isWorker(u) ? 1 : 0, vai: vai.state !== "off" && u.vai ? 1 : 0, ...(XT_ON && u.owner ? { xt: 1 } : {}) });
    }
    if (!u && (p.startsWith("/api/") || p.startsWith("/_blob/"))) return whoAny(req) ? send(res, 403, { error: "permission-denied" }) : send(res, 401, { error: "session_expired" });

    // Dữ liệu lúc mở app, gửi nén; sau đó máy mở /api/events?last=<id>. Chi nhánh: cùng đường này, đã lọc theo chi nhánh (CR-124).
    if (req.method === "GET" && p === "/api/snapshot") {
      if (isWorker(u)) { res.writeHead(204, { "Cache-Control": "no-store" }); return res.end(); }
      const cl = { key: u.key }, docs = snapshotFor(u, cl), body = JSON.stringify({ id: maCl(cl), ver: CLIENT_VER, docs });
      if (!/\bgzip\b/.test(String(req.headers["accept-encoding"] || ""))) return res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }).end(body);
      const z = await gz(body, { level: 5 });
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Encoding": "gzip", Vary: "Accept-Encoding" }); return res.end(z);
    }
    if (req.method === "GET" && p === "/api/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      const cl = { res, key: u.key };
      clients.add(cl);
      sse(res, "ver", CLIENT_VER);
      // Máy nối lại: đưa mã cuối đã nhận thì chỉ gửi phần đã lỡ. Máy chi nhánh phải còn phiên của đúng người, đúng chi nhánh; mã của chi nhánh không dùng được khi người đó đã về cửa hàng chính.
      const ma = String(url.searchParams.get("last") || req.headers["last-event-id"] || ""), br = brUser(u), pid = ma.split(".")[3], ph = pid ? brPhien.get(pid) : null;
      const lo = (br ? ph && ph.key === u.key && ph.br === br : !pid) ? nhatKy.sau(ma, u.key, doiQuyen) : null;
      if (lo && br) { Object.assign(cl, { br, ph, sent: ph.sent }); for (const op of lo) brSend(cl, u, br, op); sse(res, "du", 1, maCl(cl)); if (ph.cost !== costV) brcTouch("bmoves"); }
      else if (lo) { cl.br = ""; for (const op of lo) { const x = opFor(u, op); if (x) sse(res, "op", x); } sse(res, "du", 1, nhatKy.ma(u.key)); }
      else { const docs = snapshotFor(u, cl); sse(res, "snapshot", docs, maCl(cl)); }
      req.on("close", () => { clients.delete(cl); if (cl.ph) cl.ph.at = Date.now(); });
      return;
    }
    if (req.method === "POST" && (p === "/api/set" || p === "/api/update" || p === "/api/delete")) {
      let { c, id, data, merge, origin, act, v, ren, bulk } = await jsonBody(req);
      still();
      // Trang mở từ trước bản này (shim luôn gửi origin) trừ kho trước rồi mới ghi phiếu: chặn từ lần ghi đầu để kho không bị trừ mà không có phiếu.
      if (origin && v !== CLIENT_VER) return send(res, 409, { error: "Phần mềm vừa có bản mới, tải lại trang rồi làm lại" });
      if (!okName(c) || !okName(id)) return send(res, 400, { error: "invalid-argument" });
      if (!canWrite(u, c, id)) return send(res, 403, { error: "permission-denied" });
      if (p !== "/api/delete" && !isObj(data)) return send(res, 400, { error: "invalid-argument" });
      const kind = p === "/api/delete" ? "del" : p === "/api/update" ? "update" : merge ? "merge" : "set";
      if (c === "members" && !u.owner) { // app tự ghi giờ mở app; tên, email lấy từ tài khoản để không giả tên được
        if (kind === "del") return send(res, 403, { error: "permission-denied" });
        data = { ...data, name: u.name, email: u.email };
      }
      if (c === "pin" && kind !== "del" && !(id === "main" && kind === "set" && String(data.hash || "").length > 20)) return send(res, 400, { error: "invalid-argument" });
      // CR-012: phiếu sắp hàng, phiếu trở hàng gửi kèm người giao (giao): tách ra, đơn giao ghi cùng một lần với phiếu
      let giao = "";
      if ((c === "picks" || c === "ships") && isObj(data) && "giao" in data) { const { giao: g, ...rest } = data; data = rest; giao = typeof g === "string" ? g : ""; }
      // CR-011: phiếu cắt mới gửi kèm người cắt (catTo): phiếu và việc ghi cùng một lần
      let cat = "";
      if (c === "cutords" && isObj(data) && "catTo" in data) { const { catTo: g, ...rest } = data; data = rest; cat = cutTo(g); }
      if (c === "mprod" && isObj(data) && "kpen" in data) { const { kpen, ...rest } = data; data = rest; } // khoản đền lấy từ nhật ký, không tin bản gửi lên (CR-063)
      if (c === "mprod" && isObj(data) && ("lg" in data || "lgAt" in data) && !(u.owner && bulk === true) && !isRestore(c, id, data, db)) { const { lg, lgAt, ...rest } = data; data = rest; } // số lô giặt do server đánh (CR-068)
      const prev = Object.hasOwn(db[c] || {}, id) ? db[c][id] : undefined, atBr = brUser(u);
      if (atBr && kind !== "del") data = fill(db, atBr, kind, c, prev, data); // máy chi nhánh không biết giá vốn, phần đã ẩn (CR-009)
      const next = kind === "del" ? undefined : kind === "set" ? data : { ...(isObj(prev) ? prev : {}), ...data };
      if (atBr && brBlock(db, atBr, u.uid, c, id, prev, next)) return send(res, 403, { error: "Chỉ ghi được dữ liệu của chi nhánh mình" });
      if (giao && !canGiao(u)) return send(res, 403, { error: "permission-denied" });
      if ((c === "moves" || c === "bmoves") && (isBuy(prev) || isBuy(next)) && !(u.owner && bulk === true)) return send(res, 409, { error: "Phiếu nhập hàng của chi nhánh: sửa hoặc hủy ở màn chi nhánh" }); // chỉ ghi qua /api/nhapcn
      if (c === "bmoves" && !u.owner && xfDirect(prev, next)) return send(res, 403, { error: "permission-denied" });
      // Ai thuộc chi nhánh nào quyết định được xác nhận bên nào của phiếu chuyển: chỉ Admin, Chủ shop gán.
      if (c === "branches" && !canManageStaff(u) && ["staff", "emails"].some((k) => JSON.stringify(prev?.[k] || []) !== JSON.stringify(next?.[k] || []))) return send(res, 403, { error: "permission-denied" });
      // Quyền chi tiết của Chủ shop (CR-023). Bán hàng, Thủ kho: phần lớn vẫn kiểm ở app.
      if (!u.owner && lacks((k) => hasRight(u, k), kind, c, id, prev ?? (ren?.from && db.products?.[ren.from]) ?? undefined, next, db)) return send(res, 403, { error: "permission-denied" });
      if (!u.owner && kind !== "del" && !hasRight(u, "s_price") && !isRestore(c, id, next, db)) { const m = priceBad(db, c, prev, next); if (m) return send(res, 422, { error: m }); } // CR-031
      // Rút tiền ra khỏi gian hàng chỉ Admin, Chủ shop (CR-025)
      if (c === "capital" && [prev, next].some((x) => x?.kind === "draw") && !u.owner && u.role !== "shop") return send(res, 403, { error: "permission-denied" });
      // Tiền đã trả bên vận chuyển vải (CR-041): chỉ ghi theo phiếu nhập vải hoặc lần trả ở /api/vanchuyen
      if (c === "capital" && [prev, next].some((x) => x?.kind === "frt") && !(u.owner && bulk === true)) return send(res, 409, { error: "Tiền trả cước nhập vải: sửa ở phiếu nhập vải, hoặc hủy lần trả ở màn Đơn vị vận chuyển" });
      // Phiếu thiếu giá, màu, số lượng không được ghi (CR-017). Phiếu cũ còn thiếu vẫn sửa được phần khác, khôi phục được.
      if (kind !== "del" && !(u.owner && bulk === true) && !sameSlip(prev, next)) {
        const dm = !prev && cutMiss(c, next, db.mats); if (dm && !isRestore(c, id, next, db)) return send(res, 422, { code: "failed-precondition", error: `Mã ${dm} chưa điền định mức vải (số mét cho 1 cái). Điền rồi lưu lại` });
        const miss = c === "mprod" || c === "matmv" ? (c === "matmv" || hasRight(u, "m_pay") ? slipStop(c, prev, next) : null) : slipMiss(c, next, db.products)[0]; // không có quyền xem giá thì vẫn giao, nhận được: phiếu chờ người khác điền giá (CR-064)
        if (miss && !isRestore(c, id, next, db)) return send(res, 422, { error: "Phiếu chưa đủ thông tin. " + missText(miss) });
      }
      if (c === "mprod" && kind !== "del" && !(u.owner && bulk === true) && !isRestore(c, id, next, db)) { const mb = mauBad(next, prev, db); if (mb) return send(res, 422, { error: mb }); if (!prev && amBad(next, db)) return send(res, 422, { error: AM_NO }); } // chia thêm màu (CR-090), cắt âm (CR-091)
      // Khách lẻ phải trả đủ (CR-033): phiếu bán không chọn khách; sửa phiếu chỉ xét khi đổi tiền hàng, tiền trả, bỏ khách
      if (kind !== "del" && !(u.owner && bulk === true)) {
        const pp = prev && (c === "moves" || c === "bmoves") ? Object.values(db[c === "moves" ? "payments" : "bpays"] || {}).filter((y) => y && y.status !== "deleted" && y[c === "moves" ? "move" : "bmove"] === id).reduce((a, y) => a + (+y.amount || 0), 0) : 0;
        const need = walkInShort(c, prev, next, pp);
        if (need != null && !isRestore(c, id, next, db)) return send(res, 422, { error: walkInText(need) });
      }
      // Nhập hàng, mua vải, NVL phải có nhà cung cấp (CR-021)
      if (kind !== "del" && !(u.owner && bulk === true) && supBlock(c, prev, next) && !isRestore(c, id, next, db)) return send(res, 422, { error: supText() });
      // Số tệ, tỷ giá trên phiếu nhập và lần trả phải khớp (CR-022)
      if (kind !== "del" && !(u.owner && bulk === true)) {
        const fb = c === "msupay" || c === "payments" ? fxPayBad(next) : (c === "matmv" || c === "moves") && JSON.stringify(prev?.fx) !== JSON.stringify(next?.fx) ? fxSlipBad(next) : "";
        if (fb) return send(res, 422, { error: fb });
        // Cước nhập vải nợ bên vận chuyển (CR-041): còn nợ phải có đơn vị, không trả quá cước
        const vm = c === "matmv" && ["frt", "fx"].concat("fab").some((k) => JSON.stringify(prev?.[k]) !== JSON.stringify(next?.[k])) ? frtBad(db, next) : "";
        if (vm) return send(res, 422, { error: vm });
      }
      if (c === "matmv" && kind !== "del" && !(u.owner && bulk === true)) { const m = bvBad(db, prev, next, (k) => usableAt(k, "main", "partners")); if (m) return send(res, 422, { error: m }); } // bán lại vải, NVL cho khách (CR-102)
      if (kind !== "del" && !(u.owner && bulk === true) && !isRestore(c, id, next, db)) { const m = phiBad(db, c, prev, next); if (m) return send(res, 422, { error: m }); } // kênh bán, giảm giá, phí, hoa hồng (CR-083)
      if (c === "capital" && kind !== "del" && !(u.owner && bulk === true)) { const m = capBad(db, prev, next); if (m) return send(res, 400, { error: m }); } // chi phí thuộc nơi nào (CR-009)
      if (c === "capital" && !(u.owner && bulk === true)) { const m = advBad(db, id, prev, next); if (m) return send(res, 409, { error: m }); } // ứng lương (CR-061)
      if (!(u.owner && bulk === true)) { const m = lgBlock(c, prev, next); if (m) return send(res, 409, { error: m }); } // khoản trả lương: qua /api/luong (CR-077)
      if (c === "settings" && id === "expmulti" && next) { if (!(u.owner && bulk === true)) { if (prev?.mv && kind === "set") data = { ...data, mv: 1 }; } else if (!next.mv) setTimeout(() => xfSerial(luongMoi).catch((e) => console.error("Lỗi chuyển bảng lương:", e.message)), 3000).unref(); }
      // Tách tệp theo nơi (CR-014 A): dùng chung chỉ Admin, Chủ shop đổi; phiếu chỉ chọn khách, đơn vị vận chuyển của nơi đó
      if (kind !== "del" && !(u.owner && bulk === true)) {
        const sb = shareBad(db, c, prev, next, canManageStaff(u));
        if (sb) return send(res, sb, { error: sb === 403 ? "Chỉ Admin, Chủ shop đổi được nơi dùng chung" : "invalid-argument" });
        const pb = isRestore(c, id, next, db) ? "" : placeBlock(db, c, prev, next);
        if (pb) return send(res, 409, { error: pb });
      }
      // Vị trí để hàng (CR-019): nhân viên chỉ sửa vị trí nơi mình
      if (c === "products" && kind !== "del") {
        if (specBad(prev, next)) return send(res, 400, { error: "Thông số tối đa 300 ký tự" });
        const lb = locBad(prev, next, { place: branchOf(u) || "main", boss: canManageStaff(u) });
        if (lb) return send(res, lb, { error: lb === 403 ? "Chỉ sửa được vị trí để hàng của nơi mình" : "Vị trí để hàng tối đa 200 ký tự" });
      }
      // Giá bán riêng của chi nhánh (CR-008): nhân viên chỉ đổi giá chi nhánh mình, cần quyền đổi giá
      if (c === "bprice" && !(u.owner && bulk === true)) {
        const gb = bpriceBad(db, id, prev, next, { place: branchOf(u) || "main", boss: canManageStaff(u), right: hasRight(u, "b_price") });
        if (gb) return send(res, gb, { error: gb === 403 ? "Chỉ đổi được giá bán của chi nhánh mình, cần quyền Đổi giá bán ở chi nhánh" : "invalid-argument" });
      }
      if (kind !== "del" && (c === "ships" || c === "picks") && +next?.fee > 0 && ["fee", "feePd", "car"].some((k) => next[k] !== prev?.[k])) { // CR-014 B: phí còn nợ phải có đơn vị vận chuyển
        const m = feeBad(db, { fee: +next.fee, paid: next.feePd === undefined ? +next.fee : +next.feePd, car: next.car || "" });
        if (m) return send(res, 422, { error: m });
      }
      // Mã hàng không xóa, chỉ dừng kinh doanh (CR-016). bulk: Admin xóa toàn bộ dữ liệu hoặc khôi phục bản sao lưu.
      // Xóa được khi chưa phát sinh: còn tồn, còn phiếu đang hiệu lực thì không (CR-029). Mã hàng đã có thì chỉ dừng kinh doanh (CR-016).
      if (kind === "del" && prev && !(u.owner && bulk === true)) { const L = usedBy(db, c, id); if (L.length) return send(res, 409, { error: c === "products" ? `Mã hàng đã có hàng hoặc có phiếu (${L.join("; ")}), không xóa được, chỉ dừng kinh doanh` : useText(L) }); }
      if (c === "products" && kind !== "del" && !hasRight(u, "p_del") && JSON.stringify((prev || db.products?.[ren?.from])?.stop) !== JSON.stringify(next.stop)) return send(res, 403, { error: "permission-denied" });
      // Sửa mã hàng có kèm đổi mã, tên màu, tên size: mọi phiếu đổi theo trong cùng một lần ghi.
      ren = c === "products" && kind === "set" && isObj(ren) && okName(ren.from) ? { from: ren.from, colors: isObj(ren.colors) ? ren.colors : {}, sizes: isObj(ren.sizes) ? ren.sizes : {} } : null;
      if (ren && [...Object.values(ren.colors), ...Object.values(ren.sizes)].some((x) => typeof x !== "string")) return send(res, 400, { error: "invalid-argument" });
      if (ren && ren.from !== id && (prev || !Object.hasOwn(db.products || {}, ren.from))) return send(res, 400, { error: "invalid-argument" });
      // Mã trùng, tên trùng: tạo mới, đổi tên, khôi phục đều không được (CR-006, CR-014). Không có await giữa đây và lúc ghi, nên hai máy bấm cùng lúc vẫn chỉ một máy được.
      const dup = () => (u.owner && bulk === true ? "" : dupBlock(db, kind, c, id, prev, next, ren?.from));
      const plan = () => { // đổi mã: mọi nơi phải hết hàng, mã cũ bỏ trong cùng lần ghi
        const moved = ren.from !== id, left = moved ? leftOver(db, ren.from) : [];
        const same = moved && dup();
        if (same) return { status: 409, error: same };
        if (left.length) return { status: 409, error: `${ren.from} còn hàng (${left.join(", ")}), về 0 hết mới đổi được mã` };
        const t = xfRename(db, id, next, ren, { uid: u.uid, name: displayName(u) });
        return t.error ? t : { ops: [...t.ops, ...renameSlips(db, id, ren), ...(moved ? [{ kind: "del", c: "products", id: ren.from }] : [])] };
      };
      const prevPens = c === "mprod" && kind === "del" ? pensOf(db, id) : [];
      if (c === "logs" && kind === "set" && prev === undefined && data.kind === "prod" && isObj(data.data)) { const { kpen, ...d } = data.data, k = takePens(d.id); data = { ...data, data: k.length ? { ...d, kpen: k } : d }; }
      const dcb = u.owner && bulk === true ? "" : dcBlock(c, prev, next); // khoản đền, phiếu bù của bảng đối chiếu (CR-018)
      if (dcb) return send(res, 409, { error: dcb });
      if (kind !== "del" && Object.values(XN_COLL).includes(c) && !(u.owner && bulk === true) && JSON.stringify(prev?.xn) !== JSON.stringify(next.xn) && !isRestore(c, id, next, db)) return send(res, 409, { error: "Công nợ đã xóa chỉ đổi được ở màn Xóa công nợ" }); // CR-114
      if (c === "backups" && kind === "del" && BACKUP_RE.test(prev?.file || "")) await fs.promises.unlink(path.join(BACKUP_DIR, prev.file)).catch(() => {}); // còn file thì lần khởi động sau dòng này hiện lại
      const dcDel = () => { // xóa phiếu trả hàng của xưởng: khoản đền của phiếu bỏ cùng lúc; khôi phục phiếu thì khoản đền về lại (CR-063, tienden.mjs)
        if (c !== "mprod" || (u.owner && bulk === true)) return { ops: [] };
        if (kind !== "del") return { ops: kind === "set" && !prev && isRestore(c, id, next, db) ? penBack(db, id) : [] };
        if (!prev) return { ops: [] };
        const x = dcDrop(db, id); return x.error ? x : { ops: [...x.ops, ...penDrop(db, id)] };
      }, dcd = dcDel();
      const suaOps = () => (c === "mprod" && kind === "set" && !prev && data.sx && data.op === "done" && !(u.owner && bulk === true) ? dcSuaDone(db, id, data, { uid: u.uid, name: displayName(u) }) : { ops: [] }), sua = suaOps(); // nhập kho hàng sửa (CR-082)
      if (sua.error) return send(res, sua.status, { error: sua.error });
      if (dcd.error) return send(res, dcd.status, { error: dcd.error });
      const locked = c === "picks" && prev && !(u.owner && bulk === true) ? pickLock(db, id) : ""; // người giao đã giao hoặc đang xin hủy (CR-012)
      if (locked) return send(res, 409, { error: locked });
      const opening = u.owner && bulk === true ? "" : otBlock(c, prev, next);
      if (opening) return send(res, 409, { error: opening });
      const same = dup();
      if (same) return send(res, 409, { error: same });
      // Tồn đầu kỳ đi theo: sửa, hủy phiếu mua đã cho giá lần đầu; đổi quy đổi đơn vị NVL (CR-006).
      const by = { uid: u.uid, name: displayName(u) }, after = () => { const t = { ...db[c], [id]: next }; if (!next) delete t[id]; return { ...db, [c]: t }; };
      const opened = () => (u.owner && bulk === true ? [] : c === "mats" ? rescale(db, id, prev, next, by) : (c === "matmv" || c === "moves") && kind !== "update" && prev ? follow(after(), c, id, prev, by) : []), used = () => (c === "matmv" && kind !== "update" && kind !== "merge" && !(u.owner && bulk === true) && (prev || isRestore(c, id, next, db)) ? matShift(after(), id, prev, next) : []), freight = () => (c === "matmv" && !(u.owner && bulk === true) ? frtSync(after(), id, next, by) : []);
      const bvl = () => (c === "matmv" ? bvSync(db, id, prev, next, u.owner && bulk === true) : []);
      const phi = () => (u.owner && bulk === true ? { ops: [] } : phiSync(after(), c, id, prev, next, by)), ph = phi();
      if (ph.error) return send(res, ph.status, { error: ph.error });
      const moved = ren ? plan() : { ops: [] };
      if (moved.error) return send(res, moved.status, { error: moved.error });
      const block = (moved.ops.length ? "" : transferBlock(c, id, prev, next)) || (c === "products" && next && prev && !(u.owner && bulk === true) ? dropBlock(db, id, prev, next, ren) : "");
      if (block) return send(res, 409, { error: block });
      if (!canManageStaff(u)) {
        if (c === "logs" && (kind !== "set" || prev !== undefined)) return send(res, 403, { error: "permission-denied" }); // nhân viên chỉ thêm dòng mới
        if (kind !== "del" && (prev === undefined ? isRestore(c, id, data, db) : prev?.status === "deleted" && next.status !== "deleted")) return send(res, 403, { error: "permission-denied" }); // khôi phục: Admin, Chủ shop (CR-015)
      } else if (c === "logs" && kind === "del" && !u.owner) return send(res, 403, { error: "permission-denied" });
      const need = !!moved.ops.length || !(kind === "update" && prev === undefined) && needTicket(kind, c, id, prev, next, db);
      act = withTicket(req, act, need, c);
      if (!act) return send(res, 428, { error: "ticket" });
      if (!need && autoColl(c)) act[AUTO] = true;
      if (c === "logs" && kind !== "del") { const { why, ...d } = data; data = prev === undefined && act[WHY] ? { ...d, why: act[WHY] } : d; } // lý do lấy từ vé
      if (need && prev === undefined && isRestore(c, id, data, db)) act[RES] = true;
      const giaoOps = () => {
        const w = { uid: u.uid, name: displayName(u) };
        if (c === "picks") { const r = deliAssign(db, { id, uid: giao, pick: next }, w); return r.error ? r : { ops: [{ kind: "set", c, id, data: next, auto: false }, ...r.ops] }; }
        const r = shipSplit(db, id, next, giao, w, newId()); return r.error ? r : { ops: [{ kind: "set", c, id, data: r.ship, auto: false }, ...r.ops] };
      };
      const danhLo = () => { // tính ngay trước lúc ghi: hai máy giao giặt cùng lúc không trùng số
        const lg = c === "mprod" && kind === "set" && !prev && !data.lg && !(u.owner && bulk === true) ? loGiat(db.mprod || {}, db.munits || {}, data) : null;
        if (lg) data = { ...data, lg, lgAt: Date.now() }; return !!lg;
      };
      const catOps = () => { const a = assign({ ...db, cutords: { ...db.cutords, [id]: next } }, { k: "cut", id, uid: cat }, u.uid); return a.error ? a : { ops: [{ kind: "set", c, id, data: next, auto: false }, { kind: "set", c: a.c, id: a.id, data: a.data, auto: false }] }; };
      const di = !giao && kind !== "del" && !(u.owner && bulk === true) && thangNen(db, c, id, prev, next) && !isRestore(c, id, next, db); // CR-123
      if (danhLo()) origin = ""; // có số lô thì máy vừa ghi cũng phải nhận lại bản này
      const r = cat && kind === "set" && !prev && !NO_AUTH ? await xfSerial(() => { const m = catOps(); return m.error ? m : writeMany(m.ops, u, act); })
        : di ? await xfSerial(() => ghiThang(c, id, next, u, act, () => writeDoc(kind, c, id, data, origin, u, act)))
        : giao && kind !== "del" ? await xfSerial(() => { const m = giaoOps(); return m.error ? m : writeMany(m.ops, u, act); })
        : moved.ops.length
        ? await xfSerial(() => { const m = plan(); return m.error ? m : writeMany([{ kind: "set", c, id, data, auto: false }, ...m.ops], u, act); }) // tính lại khi tới lượt: phiếu có thể vừa đổi bước
        : dcd.ops.length ? await xfSerial(() => { const m = dcDel(); return m.error ? m : writeMany([kind === "del" ? { kind, c, id, auto: false } : { kind: "set", c, id, data: next, auto: false }, ...m.ops], u, act).then((w) => { if (w.status === 200 && kind === "del") keepPens(id, prevPens); return w; }); })
        : sua.ops.length ? await xfSerial(() => { const m = suaOps(); return m.error ? m : writeMany([{ kind: "set", c, id, data: next, auto: false }, ...m.ops], u, act); })
        : ph.ops.length || opened().length || freight().length || used().length || bvl().length ? await xfSerial(() => { const f = phi(); return f.error ? f : writeMany([kind === "del" ? { kind, c, id, auto: false } : { kind: "set", c, id, data: next, auto: false }, ...f.ops, ...opened(), ...freight(), ...used(), ...bvl()], u, act); })
        : await writeDoc(kind, c, id, data, origin, u, act);
      if (u.owner && bulk === true) tgTouch(c, u, true);
      return r.status === 200 ? send(res, 200, { ok: true, ...(act[USED] ? { why: true } : {}), ...baoThang(r) }) : send(res, r.status, { error: r.error });
    }
    if (req.method === "GET" && p === "/api/pin") return isMember(u) ? send(res, 200, { set: !!db.pin?.main?.hash, free: guard.free(sidOf(req)), off: pinOff(u) }) : send(res, 403, { error: "permission-denied" });
    if (req.method === "POST" && p === "/api/pin/off") {
      const b = await jsonBody(req, 1e4);
      still();
      const [st, out] = await pinSerial(() => pinSwitch(u, isObj(b) ? b : {}));
      return send(res, st, out);
    }
    if (req.method === "POST" && p === "/api/pin/ticket") {
      const b = await jsonBody(req, 1e5);
      still();
      const [st, out] = await pinSerial(() => pinTicket(req, u, isObj(b) ? b : {}));
      return send(res, st, out);
    }
    if (req.method === "POST" && p === "/api/transfer") {
      const b = await jsonBody(req, 5e6);
      return send(res, 200, await xfSerial(() => transferApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/nhapvai") {
      const b = await jsonBody(req, 5e6);
      return send(res, 200, await xfSerial(() => fabLotApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (p === "/api/nhapcn") {
      if (!hasRight(u, "b_in")) return send(res, 403, { error: "Bạn chưa được cấp quyền nhập hàng nhà cung cấp" });
      if (req.method === "GET") return send(res, 200, { items: suppliers(db) });
      const b = await jsonBody(req, 5e6);
      return send(res, 200, await xfSerial(() => buyApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "GET" && p === "/api/giao") return canGiao(u) || hasRight(u, "t_ok") ? send(res, 200, { items: shipWorkers() }) : send(res, 403, { error: "permission-denied" });
    if (req.method === "POST" && p === "/api/giao") {
      const b = await jsonBody(req, 1e6);
      return send(res, 200, await xfSerial(() => deliApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/vanchuyen") {
      const b = await jsonBody(req, 1e5);
      return send(res, 200, await xfSerial(() => carrierApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/doichieu") {
      const b = await jsonBody(req, 1e6);
      return send(res, 200, await xfSerial(() => reconApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (p === "/api/suacat" && req.method === "GET") {
      const id = url.searchParams.get("id") || ""; if (!suaCatDuoc(u, Object.hasOwn(db.mprod || {}, id) ? db.mprod[id] : null)) return send(res, 403, { error: "permission-denied" });
      const s = scSnap(db, { uid: u.uid, name: displayName(u) }, id); return s.error ? send(res, s.status, { error: s.error }) : send(res, 200, s);
    }
    if (req.method === "POST" && p === "/api/suacat") {
      const b = await jsonBody(req, 3e6);
      return send(res, 200, await xfSerial(() => suaCatApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/saoluu") {
      const b = await jsonBody(req, 1e4); still();
      const r = await saoluuApi(isObj(b) ? b : {}, u); return send(res, r.status || 200, r);
    }
    if (req.method === "POST" && p === "/api/xoano") {
      const b = await jsonBody(req, 3e6);
      return send(res, 200, await xfSerial(() => xoanoApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/suaso") {
      const b = await jsonBody(req, 1e6);
      return send(res, 200, await xfSerial(() => suaSoApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (p === "/api/botcauhinh") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      if (req.method === "GET") { const x = db[BOTCF]?.khach; return send(res, 200, { v: x?.v || 0, data: x?.data || null, at: x?.at || 0, byName: x?.byName || "", cu: x?.cu || [], tt: botTrangThai(), o: SHOP_O, sd: SO_DO_GOC, cq: cqCon(db[BOTQ], x?.data?.hoiDap) }); }
      if (req.method === "POST") { const b = await jsonBody(req, 1e6); return send(res, 200, await xfSerial(() => botcfApi(req, isObj(b) ? b : {}, () => { still(); return u; }))); }
    }
    if (p === "/api/botcauhinh/noi") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      if (req.method === "GET") return send(res, 200, { co: !!ZALO, thieu: u.owner ? thieuZalo() : [], sua: !!u.owner, noi: ZALO ? await NOI_KHACH.hoi(req) : "" });
      if (req.method === "POST") { const b = await jsonBody(req, 2048); still(); return send(res, 200, await NOI_KHACH.dat(req, b, u)); }
    }
    if (p === "/api/botcauhinh/nb") { // bot nhân viên (CR-122)
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      if (req.method === "GET") return send(res, 200, { co: !!ZALO_NB, trung: nbTrung(), sua: !!u.owner, noi: ZALO_NB ? await NOI_NB.hoi(req) : "", ten: ZALO_NB ? await ZALO_NB.bot.hoiTen() : "", nhom: ZALO_NB ? ZALO_NB.bot.nhom() : [] });
      if (req.method === "POST") { const b = await jsonBody(req, 2048); return send(res, 200, await botNbApi(req, isObj(b) ? b : {}, () => { still(); return u; })); }
    }
    // Khách để lại số cho bot (CR-120): không kèm mã chat
    if (req.method === "GET" && p === "/api/botcauhinh/khach") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      return send(res, 200, { items: Object.entries(db.botkh || {}).map(([id, d]) => ({ id, ten: d.ten, sdt: d.sdt, nhuCau: d.nhuCau, at: d.at })).sort((a, b) => b.at - a.at) });
    }
    if (req.method === "POST" && p === "/api/botcauhinh/khach/xoa") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      const b = await jsonBody(req, 2048), id = String(b?.id || "");
      still(); if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      if (!Object.hasOwn(db.botkh || {}, id)) return send(res, 404, { error: "not-found" });
      if (ZALO) await ZALO.bot.xoaKhach(id); else okWrite(await writeMany(opsXoaKhach(db.botkh, db.botchat, id), u, {}));
      return send(res, 200, { ok: true });
    }
    if (req.method === "POST" && p === "/api/botcauhinh/boqua") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      const b = await jsonBody(req, 2048);
      await xfSerial(async () => { still(); if (!canManageStaff(u)) throw new Deny(403, "permission-denied"); const ops = cqXoa(db[BOTQ], [b?.id]); if (ops.length) okWrite(await writeMany(ops, u, {})); });
      return send(res, 200, { ok: true });
    }
    if (req.method === "POST" && p === "/api/luong") {
      const b = await jsonBody(req, 1e6);
      return send(res, 200, await xfSerial(() => luongApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/openstock") {
      const b = await jsonBody(req, 5e6);
      return send(res, 200, await xfSerial(() => openstockApi(req, isObj(b) ? b : {}, () => { still(); return u; })));
    }
    if (req.method === "POST" && p === "/api/xoathu") {
      const b = await jsonBody(req, 1e5); still();
      const r = await xoathuApi(isObj(b) ? b : {}, u); return send(res, r.status || 200, r);
    }
    if (req.method === "POST" && p === "/api/acquire") {
      const { c, id, holder, ttlMs } = await jsonBody(req);
      still();
      if (!okName(c) || !okName(id)) return send(res, 400, { error: "invalid-argument" });
      if (!canWrite(u, c, id)) return send(res, 403, { error: "permission-denied" });
      return send(res, 200, { acquired: acquire(c, id, String(holder || u.uid), ttlMs) });
    }
    if (p === "/api/accounts" || p.startsWith("/api/accounts/")) {
      if (NO_AUTH || !canManageStaff(u)) return send(res, 403, { error: NO_AUTH ? "Bản demo không có đăng nhập nên không tạo tài khoản" : "Không có quyền quản lý tài khoản" });
      if (req.method === "GET") return send(res, 200, { me: u.uid, owner: u.owner, vaiOn: vai.state !== "off", items: accountList(u) });
      const b = await jsonBody(req, 1e5);
      return send(res, 200, await serial(async () => { still(); try { return await accountApi(p.slice(14), isObj(b) ? b : {}, u, req); } finally { vai.sync({ uid: u.uid, name: displayName(u) }); } })); // kiểm lại khi tới lượt
    }
    if (req.method === "GET" && p === "/api/workers") {
      const all = canAssign(u), mk = isMember(u) && (canManageStaff(u) || !branchOf(u)) && hasRight(u, "m_edit"); // người lập phiếu cắt được chọn người cắt (CR-011)
      if (!all && !mk) return send(res, 403, { error: "permission-denied" });
      const wait = {}; for (const [id, j] of Object.entries(db.cutjobs || {})) if (db.cutords?.[id]?.status === "open") wait[j.to] = (wait[j.to] || 0) + 1;
      return send(res, 200, { items: Object.entries(db[ACCOUNTS] || {}).filter(([, a]) => (all ? WORKER.includes(a.role) : a.role === "cut") && !a.locked).map(([uid, a]) => ({ uid, name: a.name, user: a.user, role: a.role, ...(a.role === "cut" ? { wait: wait[uid] || 0 } : {}) })) });
    }
    if (req.method === "POST" && p === "/api/job/assign") {
      if (NO_AUTH || !canAssign(u)) return send(res, 403, { error: "Không có quyền giao việc" });
      const b = await jsonBody(req, 1e5);
      still();
      const r = assign(db, isObj(b) ? b : {}, u.uid);
      if (r.error) return send(res, r.status, { error: r.error });
      const w = r.c ? await writeDoc(r.del ? "del" : "set", r.c, r.id, r.data, "", u, b.act) : { status: 200 };
      return w.status === 200 ? send(res, 200, { ok: true }) : send(res, w.status, { error: "Chưa lưu được, thử lại sau" });
    }
    if (req.method === "POST" && p === "/api/profiles") {
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      const { ids } = await jsonBody(req);
      still();
      const want = new Set(Array.isArray(ids) ? ids.map(String) : []);
      const out = {};
      for (const key of Object.keys(users)) { const x = userByKey(key); if (want.has(x.uid)) out[x.uid] = { name: x.name, email: x.owner && !u.owner ? "" : x.email }; }
      return send(res, 200, out);
    }
    // Lịch sử chỉnh sửa: Admin, Chủ shop, người có quyền h_view (dòng và trường được xem: audit-view.mjs). Mới nhất trước, mỗi trang tối đa 2000 dòng.
    // ?from=&to= (ms), uid=, op=add|edit|del|res (theo opOf), br=<mã chi nhánh>|main, add=0 bỏ dòng tạo mới và app tự cập nhật, trừ dòng có lý do, limit=, before=<next của trang trước> để xem phần cũ hơn.
    if (req.method === "GET" && p === "/api/audit") {
      if (!canHistory(u)) return send(res, 403, { error: "permission-denied" });
      const viewer = viewerOf(u);
      const qs = url.searchParams, ms = (k) => Math.max(0, Math.floor(+qs.get(k) || 0));
      const limit = Math.min(Math.max(ms("limit") || 2000, 1), 2000), uid = qs.get("uid") || "", op = qs.get("op") || "", br = qs.get("br") || "", noAdd = qs.get("add") === "0";
      const lo = ms("from").toString(36).padStart(8, "0");
      let hi = qs.has("to") ? (ms("to") + 1).toString(36).padStart(8, "0") : "~";
      const cur = qs.get("before") || "";
      if (cur && cur < hi) hi = cur;
      const items = [];
      let next = "";
      for (let scanned = 0; items.length < limit; ) { // lọc theo người, thao tác: đọc từng đợt tới khi đủ trang
        const rows = await store.listAudit({ lo, hi, limit: 2000 });
        for (const [id, e0] of rows) {
          hi = id;
          const k = opOf(e0);
          if ((uid && e0.uid !== uid) || (op && (k !== op || e0.auto)) || (br && (e0.br || "main") !== br) || (noAdd && !e0.why && (k === "add" || e0.auto))) continue;
          const e = viewAudit(e0, viewer);
          if (e) items.push({ ...e, k, aid: id }); // id: mã bản ghi, aid: mã dòng lịch sử
          if (items.length >= limit) break;
        }
        scanned += rows.length;
        if (rows.length < 2000 && (!rows.length || hi === rows.at(-1)[0])) { next = ""; break; }
        next = hi;
        if (scanned >= 20000) break; // trang sau đọc tiếp từ đây
      }
      const people = Object.keys(users).map((key) => userByKey(key)).map((x) => [x.uid, displayName(x)]);
      return send(res, 200, { items, next, people });
    }
    // Mục phiếu đã hủy, xóa, sửa (CR-015). ?tab=huy|xoa|sua, from=&to= (ms, lúc hủy/xóa/sửa), kind=<nhóm,nhóm>, br=<mã>|main, limit=, before=<next>
    // AI (CR-035): không ghi dữ liệu nào, chỉ trả lời. JSON thì trả một lần; trò chuyện thì trả dần từng dòng {t}, dòng cuối {text, calls} hoặc {error}.
    if (req.method === "POST" && p === "/api/ai") {
      if (!canAi(u)) return send(res, 403, { error: "permission-denied" });
      const b = await jsonBody(req, 25e6).catch(() => null), q = aiCheck(b);
      still(); if (!canAi(u)) return send(res, 403, { error: "permission-denied" });
      if (typeof q === "string") return send(res, q === "too_large" ? 413 : 400, { error: q });
      const off = new AbortController(); res.on("close", () => { if (!res.writableFinished) off.abort(); });
      const out = (x) => {
        if (off.signal.aborted) return;
        if (!res.headersSent) res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" });
        res.write(JSON.stringify(x) + "\n");
      };
      try { out(await ai.run(q, { uid: u.uid, signal: off.signal, onText: q.json ? null : (t) => out({ t }) })); } catch (e) { if (!e.ai) throw e; out({ error: e.ai.code, text: e.ai.text }); }
      return res.end();
    }
    if (req.method === "GET" && (p === "/api/slips" || p === "/api/slips/one")) {
      if (!canHistory(u)) return send(res, 403, { error: "permission-denied" });
      const viewer = viewerOf(u), all = viewer.boss, qs = url.searchParams;
      const shut = (r) => (all ? r : { ...r, back: "" }); // người khác chỉ xem
      const logView = (x, r) => { const d = viewDoc(r.c, logDoc(x), r.br, viewer); return d || (all ? {} : null); };
      if (p.endsWith("one")) {
        const key = qs.get("key") || "", id = key.slice(2), get = (c) => (Object.hasOwn(db[c] || {}, id) ? db[c][id] : null), now = (r) => viewDoc(r.c, Object.hasOwn(db[r.c] || {}, r.id) ? db[r.c][r.id] : null, r.br, viewer);
        let r = null, old = null, log;
        if (key.startsWith("l:") && get("logs")) {
          const x = get("logs"); r = fromLog(id, x, db); old = logView(x, r);
          if (all) log = { ...x, id }; // app khôi phục từ đúng dòng nhật ký này
          if (old && x.kind === "move" && hasRight(u, "k_view")) old = { ...old, pays: x.data?.pays || [] };
        } else if (key.startsWith("t:") && get("transfers")) { r = fromTransfer(id, get("transfers")); old = r && viewDoc("transfers", get("transfers"), r.br, viewer); }
        else if (key.startsWith("a:")) {
          const [[aid, e0] = []] = await store.listAudit({ lo: id, hi: id + "~", limit: 1, full: true }), e = aid === id ? viewAudit(e0, viewer) : null;
          r = e && fromAudit(id, e, db); old = r && (e.was ? JSON.parse(e.was) : {});
        }
        if (!r || !old) return send(res, 404, { error: "not_found" });
        return send(res, 200, { row: { ...shut(r), sum: sumOf(r.c, old) }, old, now: now(r), ...(log ? { log } : {}) });
      }
      const tab = qs.get("tab") || "huy", num = (k, d) => (qs.has(k) ? +qs.get(k) || 0 : d), from = num("from", 0), to = num("to", Infinity), br = qs.get("br") || "", before = qs.get("before") || "";
      const limit = Math.min(Math.max(Math.floor(num("limit", 200)), 1), 500), kinds = new Set((qs.get("kind") || "").split(",").filter(Boolean));
      const fit = (r) => r && r.tab === tab && r.at >= from && r.at <= to && (!kinds.size || kinds.has(r.c)) && (!br || (r.br || "main") === br);
      const items = []; let next = "";
      if (tab === "sua") {
        const T = (t) => Math.max(0, Math.floor(t)).toString(36).padStart(8, "0"), lo = T(from);
        let hi = to === Infinity ? "~" : T(to + 1);
        if (before && before < hi) hi = before;
        for (let scanned = 0; ; ) {
          const rows = await store.listAudit({ lo, hi, limit: 2000 });
          for (const [aid, e0] of rows) {
            hi = aid;
            const r = fromAudit(aid, e0, db), e = fit(r) && viewAudit(e0, viewer);
            if (!e) continue;
            const d = viewDoc(r.c, db[r.c]?.[r.id], r.br, viewer);
            items.push({ ...shut(r), ch: e.ch, sum: sumOf(r.c, d), codes: codesOf(d) });
            if (items.length >= limit) break;
          }
          scanned += rows.length;
          if (rows.length < 2000 && (!rows.length || hi === rows.at(-1)[0])) break;
          if (items.length >= limit || scanned >= 20000) { next = hi; break; }
        }
      } else {
        const K = (r) => r.at.toString(36).padStart(9, "0") + "|" + r.key, L = [], last = lastLogs(db), safe = (f) => { try { return f(); } catch { return null; } }; // một dòng hỏng không làm mất cả danh sách
        for (const [id, x] of Object.entries(db.logs || {})) { const r = safe(() => fromLog(id, x, db, last)); if (fit(r)) L.push([r, () => logView(x, r)]); }
        if (tab === "huy") for (const [id, t] of Object.entries(db.transfers || {})) { const r = fromTransfer(id, t); if (fit(r)) L.push([r, () => viewDoc("transfers", t, r.br, viewer)]); }
        L.sort((a, b) => (K(a[0]) < K(b[0]) ? 1 : -1));
        for (const [r, see] of L) {
          if (before && K(r) >= before) continue;
          const d = safe(see); if (!d) continue;
          if (items.length >= limit) { next = K(items.at(-1)); break; }
          items.push({ ...shut(r), sum: sumOf(r.c, d), codes: codesOf(d) });
        }
      }
      return send(res, 200, { items, next });
    }
    /* Xóa lịch sử (CR-010): Admin, Chủ shop. Ghi dấu vết trước rồi mới xóa; dấu vết (mã kết thúc bằng _keep) không xóa được. */
    if (req.method === "POST" && (p === "/api/audit/delete" || p === "/api/audit/wipe")) {
      const b = await jsonBody(req, 1e6);
      still();
      if (!canManageStaff(u)) return send(res, 403, { error: "permission-denied" });
      const at = Date.now(), all = p.endsWith("wipe"), lo = at.toString(36).padStart(8, "0"); // xóa tất cả: chỉ dòng ghi trước lúc này
      let why = "", ids = [];
      if (all) {
        const r = await pinSerial(() => checkOwnerPw(u, b?.password));
        if (r) return send(res, ...r);
      } else {
        ids = [...new Set((Array.isArray(b?.ids) ? b.ids : []).map(String))].filter((x) => x && x.length < 60 && !x.endsWith("_keep"));
        if (!ids.length || ids.length > 500) return send(res, 400, { error: "invalid-argument" });
        const act = withTicket(req, b.act, true);
        if (!act || guard.lax(b.act?.tk)) return send(res, 428, { error: "ticket" });
        why = act[WHY] || "";
        ids = await auditCluster(ids);
      }
      const n = all ? await store.countAudit({ before: lo }) : ids.length;
      if (!n) return send(res, 200, { n });
      await store.addAudit(auditId(at) + "_keep", { at, uid: u.uid, name: displayName(u), owner: !!u.owner, op: "wipe", c: "audit", id: "", t: "", ch: [], n, ...(all ? { all: 1 } : {}), ...(why ? { why } : {}) });
      if (all) await store.wipeAudit(lo); else await store.delAudit(ids);
      return send(res, 200, { n });
    }
    if (req.method === "POST" && p === "/api/assets") {
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      const buf = await body(req);
      still();
      const id = "local/" + Date.now() + "-" + newId(8) + "." + extOf(req.headers["content-type"]);
      fs.writeFileSync(assetFile(id), buf);
      return send(res, 200, { id });
    }
    if (req.method === "POST" && p === "/api/assets/delete") {
      if (!u.owner) return send(res, 403, { error: "permission-denied" });
      const { id } = await jsonBody(req);
      still();
      const file = assetFile(id);
      if (file && fs.existsSync(file)) fs.unlinkSync(file);
      return send(res, 200, { ok: true });
    }
    if (req.method === "GET" && p.startsWith("/_blob/")) {
      if (!isMember(u)) return send(res, 403, { error: "permission-denied" });
      let id; try { id = decodeURIComponent(p.slice(7)); } catch { id = ""; }
      const file = id.startsWith("local/") ? assetFile(id) : legacyFile(id);
      if (!file || !fs.existsSync(file)) return send(res, 404, { error: "not_found" });
      res.writeHead(200, { "Content-Type": MIME[file.split(".").pop()] || "application/octet-stream", "Cache-Control": "private, max-age=2592000, immutable" }); // id ảnh không đổi nội dung: máy giữ 30 ngày (CR-112)
      return fs.createReadStream(file).pipe(res);
    }
    if (GD && req.method === "GET" && !p.startsWith("/api/") && String(req.headers.accept || "").includes("text/html")) { res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); return res.end(gdTrang(GD_404)); }
    send(res, 404, { error: "not_found" });
  } catch (e) {
    if (e instanceof Deny && !res.headersSent) return send(res, e.status, { error: e.message, ...e.more });
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: "server_error" });
  }
});
// Trên hosting (Hostinger) cổng/socket do biến PORT cấp: lắng nghe đúng giá trị đó, không gắn host từ config.json.
const listenArgs = process.env.PORT ? (process.env.HOST ? [process.env.PORT, process.env.HOST] : [process.env.PORT]) : [PORT, HOST];
/* ---------- sao lưu tự động (NFR-06): khi khởi động nếu bản mới nhất quá 24 giờ, rồi 02:00 giờ VN mỗi ngày ---------- */
const runBackup = () => saoLuu().catch((e) => console.error("Sao lưu lỗi:", e.message));
setImmediate(() => (Date.now() - latestBackupAt(BACKUP_DIR) > 24 * 3600 * 1000 ? runBackup() : soBanLuu().catch((e) => console.error("Danh sách sao lưu lỗi:", e.message))));
(function schedule() { setTimeout(() => { runBackup(); schedule(); }, msUntilNext2am()).unref(); })();

await tgRun(null).catch((e) => console.error("Lỗi tính lại giá tệ:", e.message));
server.listen(...listenArgs, () => {
  console.log(`Kamyhome đang chạy: ${listenArgs.join(" ")}${NO_AUTH ? " (bản demo, không đăng nhập)" : ""}`);
  console.log(`Nơi lưu: ${store.kind}; ảnh ở: ${ASSET_DIR}`);
  if (ZALO) {
    const don = () => ZALO.bot.don().catch((e) => console.error("Bot Zalo, dọn chat cũ:", e?.name));
    ZALO.bot.chayTiep().catch((e) => console.error("Bot Zalo, tin còn chờ:", e?.name)).then(don);
    setInterval(don, 24 * 3600e3).unref();
    setInterval(() => ZALO.bot.chayTiep().catch(() => {}), 5 * 60e3).unref(); // tin lần trước chưa báo được ai
  }
});
