/*
 * Kênh bán, giảm giá cả đơn (CR-083, docs/spec/01 mục 1.7b). Hàm thuần, dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-kenhban.js, nên trong đây không import).
 * Trên phiếu bán (moves, bmoves loại out): kenh là tên kênh (phiếu kho chính "Tại cửa hàng", "Online" vẫn theo reason như cũ),
 * disc là số tiền giảm cả đơn. Giảm giá chia vào đơn giá từng dòng theo tiền hàng: unit là giá sau giảm, unit0 là giá gốc,
 * nên công nợ, doanh thu, lãi, báo cáo, chi nhánh đọc unit như trước là đúng. Chỗ in phiếu, tự điền giá, sửa phiếu thì đọc giaGoc.
 */
export const KENH = ["Tại cửa hàng", "Online", "Facebook", "Zalo", "TikTok", "Shopee", "Giao tận nơi"];
export const kenhOf = (m) => (m?.reason === "other" ? "Xuất khác" : String(m?.kenh || "").trim() || (m?.reason === "online" ? "Online" : "Tại cửa hàng"));
const gon = (s) => String(s || "").trim().toLowerCase();
// Kênh có sẵn, rồi kênh tự tạo đã dùng trên phiếu
export function kenhList(MV, BM) {
  const L = [...KENH], S = new Set(L.map(gon));
  for (const m of [...(MV || []), ...(BM || [])]) if (m?.type === "out" && m.kenh && !S.has(gon(m.kenh))) { S.add(gon(m.kenh)); L.push(String(m.kenh).trim()); }
  return L;
}
export const giaGoc = (l) => +(l?.unit0 ?? l?.unit) || 0;
const tong = (L, f) => (L || []).reduce((a, l) => a + (+l.qty || 0) * f(l), 0);
export const tienGoc = (L) => tong(L, giaGoc);
export function chiaGiam(L, disc) {
  const T = tienGoc(L), d = Math.round(+disc || 0);
  if (!(d > 0) || !(T > d)) return L.map((l) => { if (l.unit0 === undefined) return l; const { unit0, ...x } = l; return { ...x, unit: unit0 }; });
  return L.map((l) => ({ ...l, unit0: giaGoc(l), unit: giaGoc(l) * (1 - d / T) }));
}
export function discBad(m) {
  const d = +m?.disc || 0, co = (m?.lines || []).some((l) => l?.unit0 !== undefined);
  if (!d && !co) return "";
  if (m.type !== "out" || m.reason === "other") return "Chỉ phiếu bán mới giảm giá được";
  if (!(d > 0) || !Number.isInteger(d)) return "Số tiền giảm không khớp các dòng hàng, mở lại phiếu rồi lưu";
  if (d >= tienGoc(m.lines)) return "Tiền giảm phải nhỏ hơn tiền hàng";
  return Math.abs(tienGoc(m.lines) - d - tong(m.lines, (l) => +l.unit || 0)) < 1 ? "" : "Số tiền giảm không khớp các dòng hàng, mở lại phiếu rồi lưu";
}
