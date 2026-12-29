/*
 * Giá bán tự điền (CR-008 phần B, D). Hàm thuần, dùng chung cho server (bprice: 400, 403) và màn hình
 * (server ghép file này vào đầu /kamy-gia.js, nên trong đó không import).
 * - Mã hàng: price là giá lẻ của cửa hàng chính (xưởng), priceW giá buôn (0 hoặc trống: dùng giá lẻ), priceAt, priceWAt lúc đổi.
 * - Giá riêng chi nhánh: nhóm bprice, id "<chi nhánh>__<mã>", { br, code, r, w, rAt, wAt, at, by }. r, w trống: theo giá xưởng.
 * - Khách: partners.ctype "w" là khách buôn, còn lại là khách lẻ.
 * Thứ tự: giá gần nhất đã bán cho đúng khách tại đúng nơi → giá của nơi bán theo loại khách → giá xưởng theo loại khách → giá lẻ.
 */
export const GIA_MAX = 1e10;
export const isWholesale = (pa) => pa?.ctype === "w";
const pos = (v) => (+v > 0 ? Math.round(+v) : 0);
const tOf = (m) => Math.max(+m?.at || 0, +m?.editedAt || 0);

// bprice của một nơi cho một mã (đổi mã xong id cũ vẫn giữ, nên tìm theo trường và lấy bản mới nhất)
export function branchPrice(BP, br, code) {
  let best = null;
  for (const x of Object.values(BP || {})) if (x && x.br === br && x.code === code && (!best || (+x.at || 0) > (+best.at || 0))) best = x;
  return best;
}

// Giá theo tệp khách của một nơi. br "" là cửa hàng chính. Trả { price, at, kind: "r"|"w", own: giá riêng của chi nhánh }.
export function tierPrice(p, bp, wholesale) {
  const r0 = pos(p?.price), w0 = pos(p?.priceW), br = bp && { r: pos(bp.r), w: pos(bp.w) };
  if (wholesale) {
    if (br?.w) return { price: br.w, at: +bp.wAt || +bp.at || 0, kind: "w", own: true };
    if (w0) return { price: w0, at: +p.priceWAt || 0, kind: "w", own: false };
  }
  if (br?.r) return { price: br.r, at: +bp.rAt || +bp.at || 0, kind: "r", own: true };
  return { price: r0, at: +p?.priceAt || 0, kind: "r", own: false };
}

// Lần bán gần nhất mã này cho khách này tại nơi này. Ưu tiên đúng màu và size, rồi cùng màu, rồi cùng mã; cùng mức thì lấy lần sau cùng.
// Bỏ phiếu đã hủy, bán thanh lý, dòng giá 0 (xuất khác 0 đ).
// any: tính cả mọi khách (chỉ dùng khi mã chưa có giá niêm yết, CR-052).
export function lastSale({ MV, BM, br, partner, code, color, size, any }) {
  if ((!partner && !any) || !code) return null;
  const src = br ? (BM || []).filter((m) => m && m.br === br) : (MV || []).filter((m) => m && !m.br);
  let best = null;
  for (const m of src) {
    if (m.type !== "out" || (!any && m.partner !== partner) || (any && m.reason === "other") || m.status === "deleted" || /^Bán thanh lý/.test(String(m.note || ""))) continue;
    const t = tOf(m);
    for (const l of m.lines || []) {
      if (l.code !== code || !(+l.unit > 0)) continue; const u = +(l.unit0 ?? l.unit); // unit0: giá trước khi giảm cả đơn (CR-083)
      const lv = color != null && l.color === color ? (size != null && l.size === size ? 3 : 2) : 1;
      if (!best || lv > best.lv || (lv === best.lv && t > best.at)) best = { unit: Math.round(u), at: t, lv };
    }
  }
  return best;
}

// Giá tự điền cho một dòng phiếu bán. Trả { unit, last, tier, changed } hoặc null (không phải mã đang có).
export function salePrice({ P, MV, BM, PA, BP, br = "", partner = "", code, color, size }) {
  const p = P?.[code]; if (!p) return null;
  const w = !!partner && isWholesale(PA?.[partner]);
  const tier = tierPrice(p, br ? branchPrice(BP, br, code) : null, w);
  const last = lastSale({ MV, BM, br, partner, code, color, size });
  if (!last) {
    const any = tier.price ? null : lastSale({ MV, BM, br, code, color, size, any: true });
    return { unit: any ? any.unit : tier.price, last: null, any, tier, changed: false };
  }
  return { unit: last.unit, last, tier, changed: tier.at > last.at && tier.price !== last.unit };
}

const okNum = (v) => v == null || v === "" || (Number.isInteger(v) && v >= 0 && v <= GIA_MAX);
// Luật ghi bprice. place: nơi của người ghi ("main" nếu không thuộc chi nhánh nào), boss: Admin, Chủ shop, right: có quyền đổi giá chi nhánh.
// Trả "" (được), 400 (dữ liệu sai) hoặc 403.
export function bpriceBad(db, id, prev, next, { place, boss, right }) {
  const d = next || prev; if (!d) return "";
  if (next) {
    const b = db.branches?.[next.br];
    if (!b || b.status === "deleted" || !Object.hasOwn(db.products || {}, next.code) || !okNum(next.r) || !okNum(next.w)) return 400;
    if (prev && (prev.br !== next.br || prev.code !== next.code)) return 400;
    if (!prev && id !== next.br + "__" + next.code) return 400;
  }
  if (boss) return "";
  return right && place === d.br ? "" : 403;
}
// Người không có quyền Sửa giá bán (s_price, CR-031): giá phiếu bán phải là giá tự điền, giá theo loại khách, giá trên phiếu sắp hàng đang mở của khách đó,
// hoặc giá đã có trên chính phiếu đang sửa. Giá 0 của phiếu xuất khác (tặng, mẫu) không tính. Trả câu báo, "" nếu được.
export function priceBad(db, c, prev, next) {
  if (!next || next.type !== "out" || next.status === "deleted" || (c !== "moves" && c !== "bmoves")) return "";
  const br = c === "bmoves" ? next.br || "" : "", partner = next.partner || "", at = (l) => [l.code, l.color, l.size || "", Math.round(+(l.unit0 ?? l.unit) || 0)].join("|");
  if ((+next.disc || 0) > (+prev?.disc || 0)) return "Bạn chưa được cấp quyền sửa giá bán nên không giảm giá cả đơn được"; // CR-083
  const tg = (m) => (m?.lines || []).reduce((a, l) => a + (+l.tang || 0), 0); if (tg(next) > tg(prev)) return "Bạn chưa được cấp quyền sửa giá bán nên không tặng hàng được"; // CR-085
  const old = new Set((prev?.lines || []).map(at)), src = { P: db.products, MV: Object.values(db.moves || {}), BM: Object.values(db.bmoves || {}), PA: db.partners, BP: db.bprice };
  const pk = new Set(Object.values(db.picks || {}).filter((k) => k && k.status !== "done" && (k.partner || "") === partner).flatMap((k) => (k.lines || []).filter((l) => +l.unit > 0).map((l) => l.code + "|" + Math.round(+l.unit))));
  for (const l of next.lines || []) {
    const u = Math.round(+(l.unit0 ?? l.unit) || 0);
    if (old.has(at(l)) || pk.has(l.code + "|" + u) || (!u && next.reason !== "store" && next.reason !== "online")) continue;
    const s = salePrice({ ...src, br, partner, code: l.code, color: l.color, size: l.size });
    if (s && u !== s.unit && u !== s.tier.price) return `Bạn chưa được cấp quyền sửa giá bán. ${[l.code, l.color, l.size].filter(Boolean).join(" ")}: giá là ${s.unit.toLocaleString("vi-VN")}`;
  }
  return "";
}
