/*
 * Xóa công nợ về 0 (CR-114, docs/spec/02 mục công nợ). Hàm thuần, server gọi qua POST /api/xoano.
 * Mỗi lần xóa là một dòng trong xn của hồ sơ (partners, msup, munits): { id, at, v, br, by, byName, why }.
 * v: số nợ bị xóa theo chiều thường của hồ sơ (khách nợ shop, shop nợ NCC, shop nợ tiền công); âm là xóa phần trả dư.
 * br: chi nhánh (chỉ khách), rỗng là cửa hàng chính. Mọi chỗ tính công nợ trừ tổng v; phiếu, kho, quỹ, lãi lỗ không đổi.
 */
export const XN_COLL = { pa: "partners", sup: "msup", mu: "munits" };
export const xnSum = (d, br = "") => (Array.isArray(d?.xn) ? d.xn : []).filter((x) => (x.br || "") === br).reduce((a, x) => a + (+x.v || 0), 0);
const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : null), bad = (status, error) => ({ status, error });

// rows: [{ k, id, br, v, n }]; n: số lần đã xóa mà màn hình đang thấy, lệch là máy khác vừa xóa (không thì xóa hai lần thành trả dư).
export function xnGhi(db, rows, who, why, newId, now) {
  if (!Array.isArray(rows) || !rows.length) return bad(400, "Chưa chọn ai"); if (rows.length > 5000) return bad(400, "Chọn quá nhiều một lần");
  const M = new Map(), da = new Set(); let n = 0;
  for (const r of rows) {
    const c = own(XN_COLL, r?.k), d0 = c && own(db[c], r.id), br = r?.br || ""; if (!d0) return bad(404, "Có người không còn trong danh bạ, mở lại màn này");
    if (br && (r.k !== "pa" || d0.kind !== "customer" || !own(db.branches, br))) return bad(400, "Chi nhánh không đúng");
    if (typeof r.v !== "number" || !Number.isFinite(r.v) || Math.abs(r.v) < 1 || Math.abs(r.v) > 1e13) return bad(400, `${d0.name || ""}: số nợ không đúng`);
    const key = c + "/" + r.id; if (da.has(key + "|" + br)) return bad(400, "Một người gửi hai lần"); da.add(key + "|" + br);
    const cu = Array.isArray(d0.xn) ? d0.xn : []; if (r.n !== cu.length) return bad(409, `${d0.name || ""}: công nợ vừa đổi ở máy khác, mở lại màn này`);
    const o = M.get(key) || { c, id: r.id, d: { ...d0, xn: [...cu] } }; M.set(key, o);
    o.d.xn.push({ id: newId(), at: now, v: r.v, br, by: who.uid, byName: who.name, why: String(why || "").slice(0, 300) }); n++;
  }
  return { ops: [...M.values()].map((o) => ({ kind: "set", c: o.c, id: o.id, data: o.d })), n };
}
// Hoàn lại một lần xóa: nợ trở về như chưa xóa.
export function xnHoan(db, b) {
  const c = own(XN_COLL, b?.k), d = c && own(db[c], b.id), L = Array.isArray(d?.xn) ? d.xn : [];
  if (!L.some((x) => x.id === b.x)) return bad(404, "Lần xóa này đã được hoàn lại");
  return { ops: [{ kind: "set", c, id: b.id, data: { ...d, xn: L.filter((x) => x.id !== b.x) } }], n: 1 };
}
