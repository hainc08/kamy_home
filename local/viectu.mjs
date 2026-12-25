/*
 * CR-048, CR-049: việc nhân viên tự làm ở trang việc. Hàm thuần trên dữ liệu bộ nhớ; server.mjs ghi.
 * - Nhân viên giao sửa vị trí để hàng của cửa hàng chính (loc_main), không cần mật mã, không sửa được gì khác.
 * - Nhân viên cắt tự lập phiếu cắt cho mình (cutords có self: 1), rồi cắt như phiếu được giao (catvai.mjs); chưa cắt thì bỏ được.
 */
import { locKey, LOC_MAX } from "./vitri.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const bad = (status, error) => ({ status, error });

// b: { code, v, was }. was là chữ đang hiện trên máy người sửa: máy khác vừa đổi thì không ghi đè.
export function locSet(db, b) {
  const p = own(db.products, b?.code), k = locKey("main");
  if (!p) return bad(404, "Mã này không còn, tải lại rồi tìm lại");
  if (typeof b.v !== "string" || b.v.trim().length > LOC_MAX) return bad(400, `Vị trí để hàng tối đa ${LOC_MAX} ký tự`);
  if (String(b.was ?? "") !== String(p[k] ?? "")) return bad(409, `Vị trí vừa được sửa ở máy khác thành “${p[k] || "chưa ghi"}”. Xem lại rồi lưu`);
  return { data: { [k]: b.v.trim() } };
}

// Quyền "Tự cắt hàng" của Nhân viên cắt: mặc định bật, Admin, Chủ shop tắt ở màn Nhân viên (accounts.selfcut = false).
export const canSelfCut = (db, u) => u?.role === "cut" && own(db.accounts, u.uid)?.selfcut !== false;

// Mã hàng để chọn khi tự cắt: không giá, không tồn.
export const cutCodes = (db) => Object.entries(db.products || {}).filter(([, p]) => p && !p.stop && (p.colors || []).length)
  .map(([code, p]) => ({ code, name: String(p.name || ""), colors: p.colors.map(String), img: (Array.isArray(p.images) && p.images[0]) || p.imageId || "" })).sort((a, b) => a.code.localeCompare(b.code, "vi"));

/* a: "new" { id, lines: [{ code, color }], note } | "drop" { id }. Số lượng để 0, điền theo thực tế ở màn cắt (app gọi là phiếu nháp).
   id do máy người cắt sinh: mất mạng gửi lại không ra hai phiếu. */
export function selfCut(db, u, b, now = Date.now()) {
  if (!canSelfCut(db, u) && b?.a !== "drop") return bad(403, "Bạn chưa được cấp quyền tự cắt hàng");
  const id = String(b?.id || ""), cur = own(db.cutords, id), j = own(db.cutjobs, id), who = { by: u.uid, byName: u.name };
  if (b?.a === "drop") {
    if (!cur || cur.by !== u.uid || !cur.self || j?.to !== u.uid) return bad(403, "Chỉ bỏ được phiếu do bạn tự lập");
    if (cur.status !== "open") return bad(409, "Phiếu này đã cắt xong hoặc đã xóa");
    return { ops: [
      { kind: "set", c: "cutords", id, data: { ...cur, status: "deleted", prev: "open", delAt: now, delBy: u.uid, delByName: u.name, hist: [...(cur.hist || []), { at: now, ...who, act: "Xóa phiếu", txt: "người cắt tự bỏ" }] } },
      { kind: "del", c: "cutjobs", id }] };
  }
  if (b?.a !== "new" || !/^[A-Za-z0-9]{16,40}$/.test(id)) return bad(400, "invalid-argument");
  if (cur) return cur.by === u.uid && cur.self ? { ops: [] } : bad(409, "invalid-argument");
  const L = Array.isArray(b.lines) ? b.lines : [], seen = new Set(), lines = [];
  if (!L.length || L.length > 300) return bad(400, "Chọn mã và ít nhất một màu để cắt");
  for (const l of L) {
    const p = own(db.products, l?.code), k = JSON.stringify([l?.code, l?.color]);
    if (!p || p.stop) return bad(400, `Mã ${String(l?.code ?? "")} không còn hoặc đã dừng kinh doanh`);
    if (!(p.colors || []).map(String).includes(l.color)) return bad(400, `Mã ${l.code} không có màu ${String(l.color ?? "")}`);
    if (!seen.has(k)) lines.push({ code: l.code, color: l.color, qty: 0 });
    seen.add(k);
  }
  const note = String(b.note ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  const data = { lines, note, fabs: [], fper: {}, fcol: {}, status: "open", self: 1, ...who, at: now, hist: [{ at: now, ...who, act: "Tạo phiếu", txt: "người cắt tự lập" }] };
  const no = Object.keys(db.cutords || {}).length + 1; // như onoN: thứ tự theo thời gian trong cả nhóm, phiếu mới là cuối
  return { ops: [{ kind: "set", c: "cutords", id, data }, { kind: "set", c: "cutjobs", id, data: { title: `Phiếu cắt #${no}`, to: u.uid, toName: u.name, st: "doing", startedAt: now, by: u.uid, at: now } }] };
}
