/*
 * Sửa số lượng, đơn giá, tiền đã trả ngay trên bảng công nợ nhà gia công (CR-082). Hàm thuần; server ghép vào đầu /kamy-socai.js nên không import.
 * Khách chốt 29/12/2026: chỉ phiếu đó và công nợ của nó đổi; phiếu ở khâu sau, tồn kho, NVL giữ nguyên.
 * Phiếu hoàn thiện nhập kho: dòng nhớ số đã thực vào kho ở kq, để xóa phiếu trừ đúng tồn và giá vốn tính theo số trong kho.
 */
const ssBad = (status, error) => ({ status, error }), ssN = (v) => +v || 0, ssOwn = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : null);
const ssTot = (d) => (d.lines || []).filter((l) => l.to !== "LOSS");
const ssOk = (d, u) => !!d && d.from === u && (d.op === "move" || d.op === "done" || d.op === "out" || d.op === "in") && !d.dc && !d.sx && !d.s0 && d.status !== "deleted";
// Đơn giá của một dòng; phiếu cũ chỉ có tổng tiền công thì chia đều.
function ssGia(d, l) { const T = ssTot(d); if (T.some((x) => ssN(x.wage) > 0)) return ssN(l.wage); const n = T.reduce((a, x) => a + ssN(x.qty), 0); return n ? ssN(d.wage) / n : 0; }
/* Các dòng sửa được của nhà u, mới nhất trước: { id, i (vị trí dòng trong phiếu), at, by, done, ma, mau, size, q, gia } */
export const ssRows = (docs, u) => docs.filter((d) => ssOk(d, u)).sort((a, b) => ssN(b.at) - ssN(a.at)).flatMap((d) => (d.lines || []).map((l, i) => ({ id: d.id, i, at: d.at, by: d.by, done: d.op === "done", ma: l.code, mau: l.color || "", size: l.size || "", q: ssN(l.qty), gia: ssGia(d, l), to: l.to })).filter((x) => x.to !== "LOSS" && x.q > 0));
export const ssPays = (pays) => pays.filter((y) => y && !y.kind && !y.dc && !y.rf && y.status !== "deleted");
/* b: { unit, rows: [{ id, i, code, color, was: [số, giá], qty, gia }], pays: [{ id, was, amount }] }; chỉ gửi dòng có đổi.
 * who: { uid, name, all: Admin hoặc Chủ shop, done: quyền hoàn thiện }. Trả { ops } | { status, error }: một dòng sai thì không lưu gì. */
export function ssSave(db, b, who, now) {
  const rows = Array.isArray(b.rows) ? b.rows : [], pays = Array.isArray(b.pays) ? b.pays : [], docs = new Map(), da = new Set(), ops = [], doi = "Phiếu vừa được sửa ở máy khác. Mở lại bảng rồi sửa tiếp";
  if (!rows.length && !pays.length) return ssBad(400, "Chưa có số nào thay đổi"); if (rows.length + pays.length > 2000) return ssBad(400, "Sửa quá nhiều dòng một lần");
  for (const r of rows) {
    const d0 = ssOwn(db.mprod, r?.id); if (!ssOk(d0, b.unit)) return ssBad(404, "Có phiếu không còn hoặc không sửa được ở đây");
    const l0 = Number.isInteger(r.i) ? (d0.lines || [])[r.i] : null, k = r.id + "#" + r.i, nm = `${r.code} ${r.color || ""}`.trim();
    if (!l0 || l0.to === "LOSS" || l0.code !== r.code || (l0.color || "") !== (r.color || "")) return ssBad(409, doi); if (da.has(k)) return ssBad(400, `${nm}: một dòng gửi hai lần`); da.add(k);
    if (!Array.isArray(r.was) || ssN(l0.qty) !== r.was[0] || Math.abs(ssGia(d0, l0) - r.was[1]) > 0.01) return ssBad(409, doi);
    if (!who.all && d0.by !== who.uid) return ssBad(403, "Chỉ sửa được phiếu do mình lập"); if (d0.op === "done" && !who.done) return ssBad(403, "Bạn chưa được cấp quyền hoàn thiện nhập kho");
    if (!Number.isInteger(r.qty) || r.qty <= 0 || r.qty > 1e7) return ssBad(400, `${nm}: số lượng phải từ 1. Muốn bỏ hẳn thì xóa phiếu`);
    const giu = Math.abs(r.gia - r.was[1]) < 0.01; // giá chia đều của phiếu cũ có thể lẻ
    if (typeof r.gia !== "number" || !giu && (!Number.isInteger(r.gia) || r.gia > 1e9) || r.gia < 0) return ssBad(400, `${nm}: đơn giá không hợp lệ`);
    if (!r.gia && r.was[1] > 0) return ssBad(400, `${nm}: điền đơn giá. Không tính công thì mở phiếu, bấm Sửa tiền công`);
    let d = docs.get(r.id);
    if (!d) { d = structuredClone(d0); for (const l of ssTot(d)) { const g = ssGia(d0, l); if (g > 0) l.wage = g; } docs.set(r.id, d); }
    const l = d.lines[r.i]; d.wage = ssN(d.wage) - ssN(l.qty) * ssN(l.wage) + r.qty * r.gia;
    if (d.op === "done") { const kho = l.kq ?? l.qty; if (kho === r.qty) delete l.kq; else l.kq = kho; }
    l.qty = r.qty; if (r.gia > 0) { l.wage = r.gia; delete d.nw; } else delete l.wage;
  }
  for (const [id, d] of docs) {
    d.wage = Math.max(0, Math.round(d.wage)); const cu = Math.round(ssN(db.mprod[id].wage)); if (d.wage !== cu) d.wlog = [...(d.wlog || []), { at: now, by: who.uid, byName: who.name, old: cu, new: d.wage }].slice(-30);
    ops.push({ kind: "set", c: "mprod", id, data: d });
  }
  for (const p of pays) {
    const y = ssOwn(db.mpay, p?.id); if (!y || y.unit !== b.unit || !ssPays([y]).length || da.has("$" + p.id)) return ssBad(404, "Khoản đã trả không còn hoặc không sửa được ở đây"); da.add("$" + p.id);
    if (ssN(y.amount) !== p.was) return ssBad(409, doi); if (!who.all && y.by !== who.uid) return ssBad(403, "Chỉ sửa được khoản do mình ghi");
    if (!Number.isInteger(p.amount) || p.amount <= 0 || p.amount > 1e12) return ssBad(400, "Số tiền đã trả phải lớn hơn 0. Muốn bỏ thì xóa khoản đó");
    ops.push({ kind: "set", c: "mpay", id: p.id, data: { ...y, amount: p.amount } });
  }
  return { ops };
}
