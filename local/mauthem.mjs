/*
 * Chia thêm màu khi giao sang hoàn thiện (CR-090): một màu đem đi giặt ra nhiều màu. Hàm thuần.
 * Dòng phiếu mang color là màu hoàn thiện nhận, c0 là màu gốc ở nơi giao. Chỗ nào trừ hàng của nơi giao (from) thì đọc l.c0 || l.color.
 */
export function mauBad(d, prev, db) {
  if (!d || !Array.isArray(d.lines)) return "";
  for (const [i, l] of d.lines.entries()) {
    const c0 = l?.c0; if (c0 === undefined) continue;
    const cu = prev?.lines?.[i]; if (cu && cu.c0 === c0 && cu.color === l.color && cu.to === l.to) continue; // phiếu đã có, sửa phần khác
    if (typeof c0 !== "string" || !c0 || c0 === l.color || d.op !== "move" || !d.from || d.from === "CUT" || l.to === "LOSS" || db.munits?.[l.to]?.stage !== "ht") return "Chỉ chia thêm màu khi giao hàng sang hoàn thiện";
    const p = db.products?.[l.code]; if (p && !(p.colors || []).includes(l.color)) return `Mã ${l.code} chưa có màu ${l.color}. Sửa mã để thêm màu trước`;
  }
  return "";
}
