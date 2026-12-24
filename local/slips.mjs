/*
 * Mục "Phiếu đã hủy, xóa, sửa" (CR-015, docs/spec/06 mục 6.10): gom Nhật ký hủy xóa (logs), phiếu chuyển đã hủy (transfers)
 * và lịch sử sửa (audit) thành một kiểu dòng. Hàm thuần; server.mjs lọc quyền (viewDoc, viewAudit) rồi mới gửi.
 * Row: { key, tab: huy|xoa|sua, kind, c, id, at, uid, name, why, slipAt, br, title, ty, pa, back, done }
 *   key: l:<mã nhật ký>, t:<mã phiếu chuyển>, a:<mã dòng lịch sử>. done: lúc khôi phục (1: đã có lại, không rõ lúc nào), 0: chưa.
 *   back: khoiphuc | laplai (lập phiếu chuyển mới) | sua (mở bản cũ trong form sửa) | "" (chỉ xem).
 */
import { opOf } from "./audit-view.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
// Phiếu mà lần người dùng sửa được giữ nguyên cả bản trước khi sửa (trường was trong dòng lịch sử).
export const SLIPS = new Set(["moves", "bmoves", "payments", "bpays", "capital", "matmv", "picks", "cutords", "ships", "mprod", "mpay", "msupay"]);
const KIND = { move: "moves", pay: "payments", product: "products", partner: "partners", chat: "chat", pick: "picks", prod: "mprod", mpay: "mpay", bmove: "bmoves", branch: "branches", bpay: "bpays", cutord: "cutords", ship: "ships", capital: "capital", msup: "msup", msupay: "msupay", bom: "bom", mat: "mats", matmv: "matmv", munit: "munits" };
const SOFT = new Set(["bmove", "bpay", "cutord", "ship"]); // xóa mềm: bản ghi còn, status = deleted
const isXf = (c, d) => c === "bmoves" && (d?.type === "in" || d?.type === "back"); // phiếu chuyển hàng hai bên: transfer.mjs lo
const brOf = (d) => String(d?.br || d?.toBr || d?.pbr || d?.branch || "");

export const logDoc = (x) => (x?.kind === "move" ? x.data?.move : x?.data) || null;
const logId = (x) => { const d = logDoc(x); return String((x.kind === "bom" ? String(x.title || "").replace(/^Định mức\s*/, "").trim() : x.kind === "product" ? d?.code : d?.id) || ""); };

// Lần xóa mới nhất của từng thứ: "loại|mã" → lúc xóa. Lập một lần cho cả danh sách, đừng dò lại nhật ký cho từng dòng.
export function lastLogs(db) {
  const m = new Map();
  for (const x of Object.values(db.logs || {})) { const i = x && logId(x); if (i) { const k = x.kind + "|" + i; m.set(k, Math.max(m.get(k) || 0, +x.at || 0)); } }
  return m;
}
export function fromLog(id, x, db, last = lastLogs(db)) {
  const c = KIND[x.kind] || "", d = logDoc(x), did = logId(x), cur = own(db[c], did), at = +x.at || 0;
  const again = !!did && last.get(x.kind + "|" + did) > at; // đã có lại rồi bị xóa lần nữa
  const done = +x.restoredAt || ((cur && cur.status !== "deleted") || again ? 1 : 0);
  const no = done || !c || !d || !did || d.toBr || x.kind === "branch" || (x.kind === "prod" && d.op === "done") || (SOFT.has(x.kind) && !cur);
  return {
    key: "l:" + id, tab: x.kind === "move" ? "huy" : "xoa", kind: String(x.kind || ""), c, id: did, at, uid: x.by || "", name: x.byName || "", why: x.why || "", slipAt: +d?.at || 0, br: brOf(d),
    title: String(x.title || ""), ty: String(d?.type || ""), pa: String(d?.partner || ""), back: no ? "" : isXf(c, d) ? "laplai" : "khoiphuc", done,
  };
}
export function fromTransfer(id, t) {
  if (t?.st !== "cancel") return null;
  return { key: "t:" + id, tab: "huy", kind: "xfer", c: "transfers", id, at: +t.hist?.at(-1)?.at || +t.x?.at || +t.at || 0, uid: t.x?.by || "", name: t.x?.byName || "", why: t.x?.reason || "", slipAt: +t.at || 0, br: brOf(t), title: "", ty: t.type || "", pa: "", back: "laplai", done: 0 };
}
// Phiếu hiện tại (d) còn mở được form sửa của app không.
const EDIT = {
  moves: (d) => d.type !== "adj" && d.reason !== "prod" && !d.toBr, bmoves: (d) => ["out", "ret", "xin", "xout"].includes(d.type), payments: () => true, capital: (d) => d.kind !== "frt", matmv: (d) => ["buy", "use"].includes(d.type) && !d.fab && !d.fkk,
  picks: (d) => d.status !== "done", cutords: (d) => d.status === "open", ships: (d) => d.status === "open" && !(d.picks || []).length,
};
export function fromAudit(aid, e, db) {
  if (e.op !== "edit" || e.auto || !SLIPS.has(e.c) || opOf(e) !== "edit" || isXf(e.c, { type: e.ty })) return null;
  const d = own(db[e.c], e.id), gone = !d || d.status === "deleted";
  return {
    key: "a:" + aid, tab: "sua", kind: e.c, c: e.c, id: e.id, at: e.at, uid: e.uid, name: e.name, why: e.why || "", slipAt: +d?.at || 0, br: e.br || "", title: "", ty: e.ty || "", pa: e.pa || "",
    ch: e.ch || [], back: e.w && !gone && own(EDIT, e.c)?.(d) ? "sua" : "", done: 0, ...(gone ? { gone: 1 } : {}),
  };
}
// Tổng số cái và tiền của một phiếu (đã che phần không được xem).
export function sumOf(c, d) {
  const L = (Array.isArray(d?.lines) ? d.lines : []).filter((l) => l && typeof l === "object"), add = (f) => L.reduce((a, l) => a + f(l), 0), n = (v) => +v || 0;
  return { qty: c === "matmv" ? 0 : add((l) => Math.abs(n(l.qty))), amount: Math.round(d?.amount != null ? n(d.amount) : c === "matmv" ? add((l) => n(l.qty) * n(l.price)) : add((l) => n(l.qty) * n(l.unit))) };
}
// Mã hàng có trong phiếu, để tìm theo mã.
export const codesOf = (d) => [...new Set((Array.isArray(d?.lines) ? d.lines : []).map((l) => l?.code).filter(Boolean))].slice(0, 100);
