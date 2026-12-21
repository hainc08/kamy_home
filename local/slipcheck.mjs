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
export const MISS = { code: "chưa chọn mã", color: "chưa chọn màu", size: "chưa chọn size", qty: "chưa có số lượng", price: "chưa có giá" };
export const missText = (x) => (x.miss === "note" ? "Ghi lý do xuất ở ô Ghi chú" : `${[x.code, x.color, x.size].filter(Boolean).join(" ") || "Phiếu"}: ${MISS[x.miss]}`);
