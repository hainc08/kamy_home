/*
 * Phiếu đủ thông tin mới được ghi (CR-017, docs/spec/01 BR-PH-17). Server dùng trực tiếp; server cũng chèn nguyên hàm này
 * vào đầu kamy-ban.js cho màn hình, nên ở đây chỉ dùng JavaScript thuần, không import.
 */
// Loại phiếu bắt buộc có giá. Nhập ban đầu, nhập từ hoàn thiện, kiểm kê, chuyển nội bộ: giá 0 là đúng.
export const needInfo = (c, d) => (c === "moves" ? ["out", "ret", "rets"].includes(d?.type) || (d?.type === "in" && !["init", "prod"].includes(d.reason)) : c === "bmoves" && ["out", "ret"].includes(d?.type));
export function slipMiss(c, d, products = {}) {
  if (!needInfo(c, d)) return [];
  const free = c === "moves" && d.type === "out" && d.reason === "other", L = Array.isArray(d.lines) ? d.lines : [], out = []; // xuất khác: app tính 0 đ
  L.forEach((l, i) => {
    const p = products?.[l?.code] || {}, has = (v) => v !== null && v !== undefined && v !== "";
    const miss = !has(l?.code) ? "code" : p.colors?.length && !has(l.color) ? "color" : p.sizes?.length && (l.size === null || l.size === undefined) ? "size" : !(+l.qty > 0) ? "qty" : !free && !(+l.unit > 0) ? "price" : "";
    if (miss) out.push({ i, code: l?.code || "", color: l?.color || "", size: l?.size || "", miss });
  });
  if (!L.length) out.push({ i: -1, code: "", color: "", size: "", miss: "qty" });
  if (free && !String(d.note || "").trim()) out.push({ i: -1, code: "", color: "", size: "", miss: "note" });
  return out;
}
// Sửa phiếu mà loại và dòng hàng không đổi: không xét, để phiếu cũ còn thiếu giá vẫn sửa được ghi chú, khách, tiền trả.
// Chỉ so phần người dùng nhập: app tính lại giá vốn (cost) mỗi lần lưu.
export const sameSlip = (a, b) => {
  const f = (d) => JSON.stringify([d?.type || "", d?.reason || "", (Array.isArray(d?.lines) ? d.lines : []).map((l) => [l?.code || "", l?.color || "", l?.size || "", +l?.qty || 0, +l?.unit || 0].join("|")).sort()]);
  return !!a && !!b && f(a) === f(b);
};
// Khách lẻ phải trả đủ (CR-033): phiếu bán mới không chọn khách (kho tổng trừ xuất khác, chi nhánh) phải ghi paidNow
// bằng tiền hàng. Trả về số phải trả khi thiếu hoặc dư, null khi đạt. Sửa phiếu: chỉ xét khi đổi tổng tiền, đổi tiền trả hoặc bỏ khách có tên;
// chỉ sửa ghi chú thì không (phiếu cũ còn thiếu từ trước vẫn sửa được). prevPaid: tiền đã trả của phiếu cũ chưa có paidNow (tổng phiếu thu).
export const walkIn = (c, d) => ((c === "moves" && d?.type === "out" && d.reason !== "other") || (c === "bmoves" && d?.type === "out")) && !d.partner;
const slipTot = (d) => Math.round((Array.isArray(d?.lines) ? d.lines : []).reduce((a, l) => a + (+l?.qty || 0) * (+l?.unit || 0), 0));
export function walkInShort(c, prev, d, prevPaid) {
  if (!walkIn(c, d) || d.status === "deleted") return null;
  const need = slipTot(d);
  if (prev !== undefined && prev !== null) {
    const was = Math.round(prev.paidNow != null ? +prev.paidNow || 0 : +prevPaid || 0), now = d.paidNow != null ? Math.round(+d.paidNow || 0) : was;
    if (!(prev.partner && !d.partner) && slipTot(prev) === need && now === was) return null;
  }
  return need > 0 && Math.round(+d.paidNow || 0) !== need ? need : null;
}
export const walkInText = (need) => `Khách lẻ phải trả đủ ${Math.round(need).toLocaleString("vi-VN")} đ. Điền đủ tiền khách trả, hoặc chọn khách có tên nếu bán nợ.`;
export const MISS = { code: "chưa chọn mã", color: "chưa chọn màu", size: "chưa chọn size", qty: "chưa có số lượng", price: "chưa có giá" };
export const missText = (x) => (x.miss === "note" ? "Ghi lý do xuất ở ô Ghi chú" : `${[x.code, x.color, x.size].filter(Boolean).join(" ") || "Phiếu"}: ${MISS[x.miss]}`);
