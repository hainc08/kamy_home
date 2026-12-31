/*
 * Mật mã và lý do khi sửa, hủy, xóa, khôi phục (CR-005, docs/spec/06 mục 6.3). Không biết HTTP, server.mjs gọi vào.
 * App ghi từng bản một, nhiều lần ghi đè là app tự cập nhật (bán một đơn thì ghi lại tồn của mã). needTicket phân biệt
 * "người dùng sửa dữ liệu đã lưu" với "app tự cập nhật". Sửa bảng AUTO thì thêm ca ở test/guard.test.mjs.
 */
import crypto from "node:crypto";
import { promisify } from "node:util";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Không phải dữ liệu bán hàng, hoặc đã có quyền riêng.
const FREE = new Set(["chat", "notifs", "reads", "nreads", "members", "proofs", "matskip", "matgroups", "meta", "invites", "backups", "secure", "pin", "staff", "logs"]);
const ANY = ["updatedAt", "hist"];
const DONE = ["status", "doneAt", "doneBy", "doneByName"];
const ND = ["nd", "ndAt", "ndNote", "ndBy", "ndByName", "ndUp", "ndH", "ndBr"]; // nợ đầu kỳ
// Trường app tự cập nhật: danh sách, hoặc hàm (cũ, mới) trả danh sách.
const step = (a, b, from, to, f) => (from.includes(a.status || "open") && to.includes(b.status) ? f : []);
// Trả tiền phiếu vải, NVL: chỉ được thêm lần trả và tăng số đã trả; bớt hoặc đổi lần trả cũ là sửa.
const payAdded = (a, b) => {
  const x = Array.isArray(a.pays) ? a.pays : [], y = Array.isArray(b.pays) ? b.pays : [];
  return y.length > x.length && x.every((v, i) => same(v, y[i])) && (+b.paid || 0) >= (+a.paid || 0);
};
// Đo cây vải: chỉ thêm số đo (cols[].ma) cho cây chưa đo; đo lại hoặc đổi phần khác là sửa.
const rollMeasured = (a, b) => {
  const bare = (f) => ({ ...f, cols: (f.cols || []).map(({ ma, ...c }) => c) });
  return isObj(a) && isObj(b) && Array.isArray(a.cols) && Array.isArray(b.cols) && same(bare(a), bare(b)) &&
    a.cols.every((c, i) => Object.entries(c.ma || {}).every(([k, v]) => same(v, b.cols[i].ma?.[k])));
};
const AUTO = {
  products: (a, b) => ["stock", "cost", "costPrev", "costLock", "mrates", "cfab", "cdel", "stages", "specs", ...[...Object.keys(a), ...Object.keys(b)].filter((k) => k.startsWith("loc_"))], // loc_: vị trí để hàng (CR-019)
  mats: (a) => ["stock", "price", "lastPrice", "pricePrev", "imgs", "colors", "allQty", "fw", "gsm", ...(a.nvMay || a.nvHt ? [] : ["nvMay", "nvHt"]), ...(a.name ? [] : ["name"])],
  matmv: (a, b) => [...(payAdded(a, b) ? ["paid", "pays"] : []), ...(rollMeasured(a.fab, b.fab) ? ["fab"] : []), "froll", "flost", ...(a.auto ? ["lines"] : [])],
  capital: (a, b) => (!a.paid && b.paid ? ["paid", "method", "paidAt", "paidBy", "paidByName", "paidNote"] : []),
  mprod: (a, b) => { const w = (+b.wage || 0) - (+a.wage || 0), x = (+b.xwage || 0) - (+a.xwage || 0); return x > 0 && Math.abs(w - x) < 1 ? ["wage", "xwage"] : []; },
  bmoves: ["fee", "feeM", "feeCap"],
  partners: (a) => [...(a.branch ? [] : ["branch"]), ...(+a.nd ? [] : ND)],
  msup: (a) => ["fab", ...(+a.nd ? [] : ND)],
  munits: (a) => (+a.nd ? [] : ND),
  branches: ["staff", "emails"],
  picks: (a, b) => step(a, b, ["open"], ["done"], [...DONE, "moveId", "bmove"]),
  ships: (a, b) => step(a, b, ["open", "part"], ["part", "done"], ["status", "dist", "picks", "pkn"]),
  cutords: (a, b) => step(a, b, ["open"], ["done"], [...DONE, "cut", "mdoc"]),
};
export const freeColl = (c) => FREE.has(c);
export const autoColl = (c) => Object.hasOwn(AUTO, c); // nhóm mà lần sửa không cần vé nghĩa là app tự cập nhật
// Ghi lại một bản đã xóa hẳn (có trong Nhật ký hủy xóa) là khôi phục. Mã hàng, định mức, NVL có thể được tạo mới trùng mã nên so cả nội dung.
export function isRestore(c, id, next, db) {
  if (FREE.has(c)) return false;
  for (const x of Object.values(db.logs || {})) {
    const d = x?.data;
    if (!isObj(d)) continue;
    if (c === "products") { if (x.kind === "product" && d.code === id && Object.keys(d).every((k) => k === "updatedAt" || same(d[k], next[k]))) return true; }
    else if (c === "bom") { if (x.kind === "bom" && String(x.title || "").replace(/^Định mức\s*/, "").trim() === id && same(d, next)) return true; }
    else if (c === "mats") { if (x.kind === "mat" && d.id === id && Object.keys(d).every((k) => k === "id" || same(d[k], next[k]))) return true; }
    else if (d.id === id || d.move?.id === id || (Array.isArray(d.pays) && d.pays.some((y) => y?.id === id))) return true;
  }
  return false;
}
// Danh sách đầu kỳ: thêm dòng thì được, đổi hoặc bỏ dòng đã có thì cần vé.
function rowsChanged(a, b) {
  const n = new Map((Array.isArray(b?.rows) ? b.rows : []).map((r, i) => [r?.id ?? i, r]));
  return (Array.isArray(a?.rows) ? a.rows : []).some((r, i) => !same(r, n.get(r?.id ?? i)));
}

// kind: set | merge | update | del. next: bản sau khi trộn. db: dữ liệu đang có (để xem phiếu gốc còn không).
export function needTicket(kind, c, id, prev, next, db = {}) {
  if (FREE.has(c)) return false;
  if (kind === "del") {
    if (prev === undefined) return false;
    return !(c === "mpay" && prev.kind === "pen" && prev.prod && !Object.hasOwn(db.mprod || {}, prev.prod)); // app tự dọn mỗi 60 giây
  }
  if (prev === undefined) return c === "bprice" || (c === "moves" && next.type === "adj") || (c === "bmoves" && next.type === "badj") || (c === "matmv" && !!next.fkk) || isRestore(c, id, next, db);
  if (c === "bom") return false;
  if (c === "settings") return (id === "openstock" || id === "fundopen") && rowsChanged(prev, next);
  const a = isObj(prev) ? prev : {}, b = isObj(next) ? next : {};
  if ((a.status === "deleted") !== (b.status === "deleted")) return true;
  const rule = Object.hasOwn(AUTO, c) ? AUTO[c] : [], ok = new Set([...ANY, ...(typeof rule === "function" ? rule(a, b) : rule)]);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].some((k) => !ok.has(k) && !same(a[k], b[k]));
}

const pbkdf2 = promisify(crypto.pbkdf2);
// So mật mã (pin/main) hoặc mật khẩu bảo mật (secure/owner) với mã băm app đã lưu: pwHash trong index.html.
export async function checkHash(text, d) {
  if (!d?.hash || !d.salt || !(d.iter > 0)) return false;
  const want = Buffer.from(String(d.hash), "base64"), got = await pbkdf2(String(text), Buffer.from(String(d.salt), "base64"), d.iter, 32, "sha256");
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

export const TICKET_MS = 60 * 60000, FREE_MS = 5 * 60000, LOCK_MS = 5 * 60000, OFF_MS = 120 * 60000, OFF_WHY = "Đang tắt mật mã", FAILS = 5, REASON_MAX = 300;
// Vé thao tác, miễn hỏi lại, đếm sai. Chỉ trong bộ nhớ: server khởi động lại thì hỏi lại.
export function makeGuard({ now = Date.now } = {}) {
  const tickets = new Map(), free = new Map(), fails = new Map(), offs = new Map(); // vé -> {session, uid, reason, until}; phiên -> hạn; tài khoản -> {n, until}
  const left = (t) => Math.max(0, (t || 0) - now());
  return {
    // lax: vé cấp khi chủ shop đang tắt mật mã (CR-082), hết hiệu lực khi bật lại, không dùng để xóa lịch sử.
    issue(session, uid, reason, lax = false) {
      const r = typeof reason === "string" ? reason.replace(/\s+/g, " ").trim() : "";
      if (!r || r.length > REASON_MAX) throw new RangeError("reason");
      for (const [k, t] of tickets) if (!left(t.until)) tickets.delete(k);
      for (const [k, t] of free) if (!left(t)) free.delete(k);
      const id = crypto.randomBytes(18).toString("base64url");
      tickets.set(id, { session, uid, reason: r, lax, until: now() + TICKET_MS });
      return id;
    },
    take(session, id) {
      const t = typeof id === "string" ? tickets.get(id) : null;
      return t && t.session === session && left(t.until) && !(t.lax && !left(offs.get(t.uid))) ? t.reason : null;
    },
    // Thao tác (act) đã dùng vé: phần app tự cập nhật trong cùng thao tác cũng ghi lý do.
    mark(id, act) { const t = tickets.get(id); if (t && act) t.act = act; },
    fresh: (id) => !!tickets.get(id) && !tickets.get(id).act, // chưa dùng cho lần ghi cần vé nào
    marked: (id, act) => !!act && tickets.get(id)?.act === act,
    free: (session) => left(free.get(session)),
    passed(session) { free.set(session, now() + FREE_MS); },
    lax: (id) => !!tickets.get(id)?.lax,
    off: (uid) => left(offs.get(uid)),
    setOff(uid) { offs.set(uid, now() + OFF_MS); },
    setOn(uid) { offs.delete(uid); },
    relock() { free.clear(); offs.clear(); }, // đổi mật mã: mọi máy nhập lại
    fail(uid) {
      const f = fails.get(uid), n = (f && !(f.until && !left(f.until)) ? f.n : 0) + 1;
      fails.set(uid, { n, until: n >= FAILS ? now() + LOCK_MS : 0 });
      return n >= FAILS ? { wait: LOCK_MS } : { left: FAILS - n };
    },
    locked: (uid) => left(fails.get(uid)?.until),
    reset(uid) { fails.delete(uid); },
  };
}
