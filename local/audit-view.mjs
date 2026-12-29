/*
 * Lịch sử chỉnh sửa: ai xem được dòng nào, thấy những gì (CR-005, docs/spec/06 mục 6.9). Hàm thuần.
 * Dòng lịch sử: { at, uid, name, op: add|edit|del|wipe, c, id, ch: [[đường dẫn, cũ, mới]], old, ty, br, why, ... }; cũ, mới là chuỗi JSON.
 */
const NEED = {
  capital: "i_view", mats: "i_view", matmv: "i_view", bom: "i_view", msup: "i_view", msupay: "i_view", settings: "i_view", emps: "i_view", attend: "l_cong",
  mpay: "m_pay", recons: "m_pay", mprod: "m_view", munits: "m_view", cutords: "m_view", payments: "k_view", bpays: "k_view", partners: "k_view", ksclose: "k_view",
};
const ADMIN = new Set(["accounts", "staff", "invites", "pin", "botcf"]);
const COST = ["cost", "costPrev", "costLock", "cdel", "cfab"], WAGE = ["wage", "xwage", "wlog", "rate", "mrates"];
const BUY = new Set(["in", "rets", "xin"]); // phiếu nhập, trả NCC: đơn giá chính là giá vốn

const scrub = (v, bad) => (Array.isArray(v) ? v.map((x) => scrub(x, bad)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => !bad.has(k)).map(([k, x]) => [k, scrub(x, bad)])) : v);
const clean = (s, bad) => { if (typeof s !== "string") return s; try { return JSON.stringify(scrub(JSON.parse(s), bad)); } catch { return undefined; } };

// viewer: { all } với Admin, Chủ shop đủ quyền; Chủ shop bị tắt bớt quyền: { boss, right }; không thì { right: (khóa quyền) => bool, branch: chi nhánh của người xem hoặc "" }.
export function viewAudit(e, { all, boss, right, branch } = {}) {
  if (all) return e;
  if ((ADMIN.has(e.c) && !boss) || (NEED[e.c] && !right(NEED[e.c]))) return null;
  if (branch && e.br !== branch) return null;
  const bad = new Set([...(right("p_cost") ? [] : [...COST, ...(BUY.has(e.ty) ? ["unit"] : [])]), ...(right("m_pay") ? [] : WAGE)]);
  if (!bad.size) return e;
  const ch = (e.ch || []).filter(([p]) => !p.split(".").some((k) => bad.has(k))).map(([p, a, b]) => [p, clean(a, bad), clean(b, bad)]).filter(([, a, b]) => a !== b);
  if (e.op === "edit" && !ch.length) return null;
  return { ...e, ch, ...(e.old !== undefined ? { old: clean(e.old, bad) } : {}), ...(e.was !== undefined ? { was: clean(e.was, bad) } : {}) };
}

// Cùng luật đó cho cả một bản ghi (mục phiếu đã hủy, xóa, sửa). Trả bản đã che, null nếu không được xem. Tin nhắn, việc xóa toàn bộ: chỉ Admin, Chủ shop.
export function viewDoc(c, d, br, viewer) {
  if (viewer.all) return d;
  if (!c || (c === "chat" && !(viewer.boss && viewer.right("c_view"))) || !d) return null;
  const e = viewAudit({ op: "del", c, br, ty: d.type, ch: [], old: JSON.stringify(d) }, viewer);
  return e && JSON.parse(e.old);
}

// Loại việc người xem hiểu: xóa mềm (status = deleted) là xóa, mở lại hoặc ghi lại bản đã xóa hẳn là khôi phục, kiểm kê (hàng, vải) là sửa tồn.
export function opOf(e) {
  if (e.op === "add") return e.res ? "res" : e.kk || e.ty === "adj" || e.ty === "badj" ? "edit" : "add";
  if (e.op !== "edit") return e.op;
  const st = (e.ch || []).find(([p]) => p === "status");
  return st?.[2] === '"deleted"' ? "del" : st?.[1] === '"deleted"' ? "res" : "edit";
}
