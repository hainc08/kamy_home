/*
 * Kênh bán, giảm giá cả đơn (CR-083, docs/spec/01 mục 1.7b). Hàm thuần, dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-kenhban.js, nên trong đây không import).
 * Trên phiếu bán (moves, bmoves loại out): kenh là tên kênh (phiếu kho chính "Tại cửa hàng", "Online" vẫn theo reason như cũ),
 * disc là số tiền giảm cả đơn. Giảm giá chia vào đơn giá từng dòng theo tiền hàng: unit là giá sau giảm, unit0 là giá gốc,
 * nên công nợ, doanh thu, lãi, báo cáo, chi nhánh đọc unit như trước là đúng. Chỗ in phiếu, tự điền giá, sửa phiếu thì đọc giaGoc.
 * Hàng tặng (CR-085): tang trên dòng là số cái tặng trong qty; unit0 giữ giá gốc, unit là tiền thu chia đều cho cả qty (tặng hết thì 0). Phiếu khách trả: tang là số cái tặng trả lại, không hoàn tiền.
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
export const tangOf = (l) => Math.min(+l?.qty || 0, Math.max(0, Math.floor(+l?.tang || 0)));
const tong = (L, f) => (L || []).reduce((a, l) => a + (+l.qty || 0) * f(l), 0);
export const tienTang = (L) => (L || []).reduce((a, l) => a + tangOf(l) * giaGoc(l), 0);
export const tienGoc = (L) => tong(L, giaGoc) - tienTang(L); // tiền hàng theo giá gốc, không tính cái tặng
// Hoa hồng theo % đặt sẵn của nhân viên sale (CR-086): tính trên tiền khách phải trả, tức đã trừ hàng tặng và giảm giá cả đơn
export const hhTinh = (pt, L, disc) => Math.round((Math.max(0, tienGoc(L) - (+disc || 0)) * (+pt || 0)) / 100);
export const hhBad = (x) => (x?.hh === undefined ? "" : x.kind !== "sale" ? "Chỉ nhân viên sale mới đặt % hoa hồng" : typeof x.hh === "number" && x.hh >= 0 && x.hh <= 100 ? "" : "Hoa hồng đặt sẵn phải từ 0 đến 100%");
export function chiaGiam(L, disc) {
  const T = tienGoc(L), d0 = Math.round(+disc || 0), d = d0 > 0 && T > d0 ? d0 : 0;
  return L.map((l) => {
    const g = tangOf(l), { unit0, tang, ...x } = l;
    if (!d && !g) return unit0 === undefined && tang === undefined ? l : { ...x, unit: giaGoc(l) };
    return { ...x, unit0: giaGoc(l), unit: ((giaGoc(l) * (l.qty - g)) / l.qty) * (d ? 1 - d / T : 1), ...(g ? { tang: g } : {}) };
  });
}
export function discBad(m) {
  const d = +m?.disc || 0, co = (m?.lines || []).some((l) => l?.unit0 !== undefined), t = (m?.lines || []).filter((l) => l?.tang !== undefined);
  if (!d && !co && !t.length) return "";
  if (t.length) {
    if (!(m.type === "out" && m.reason !== "other") && m.type !== "ret") return "Chỉ phiếu bán, phiếu khách trả mới có hàng tặng";
    if (t.some((l) => !(Number.isInteger(l.tang) && l.tang > 0 && l.tang <= +l.qty))) return "Số cái tặng phải từ 1 đến số lượng của dòng";
    if (!d) return Math.abs(tienGoc(m.lines) - tong(m.lines, (l) => +l.unit || 0)) < 1 ? "" : "Tiền hàng tặng không khớp các dòng hàng, mở lại phiếu rồi lưu";
  }
  if (m.type !== "out" || m.reason === "other") return "Chỉ phiếu bán mới giảm giá được";
  if (!(d > 0) || !Number.isInteger(d)) return "Số tiền giảm không khớp các dòng hàng, mở lại phiếu rồi lưu";
  if (d >= tienGoc(m.lines)) return "Tiền giảm phải nhỏ hơn tiền hàng";
  return Math.abs(tienGoc(m.lines) - d - tong(m.lines, (l) => +l.unit || 0)) < 1 ? "" : "Số tiền giảm không khớp các dòng hàng, mở lại phiếu rồi lưu";
}
