/*
 * Phiếu đủ thông tin mới được ghi (CR-017, docs/spec/01 BR-PH-17). Server dùng trực tiếp; server cũng chèn nguyên hàm này
 * vào đầu kamy-ban.js cho màn hình, nên ở đây chỉ dùng JavaScript thuần, không import.
 */
// Loại phiếu bắt buộc có giá. Nhập ban đầu, nhập từ hoàn thiện, kiểm kê, chuyển nội bộ: giá 0 là đúng.
export const needInfo = (c, d) => (c === "moves" ? ["out", "ret", "rets"].includes(d?.type) || (d?.type === "in" && !["init", "prod"].includes(d.reason)) : c === "bmoves" && ["out", "ret", "buy"].includes(d?.type)); // buy: phiếu nhập NCC đang soạn ở chi nhánh, lưu xuống là loại in
// Phiếu báo cắt (CR-056): dòng màu nào đã chọn vải thì mã đó phải có định mức của vải đó. Trả về mã đầu tiên còn thiếu.
export function cutMiss(c, d, mats = {}) {
  if (c !== "mprod" || d?.op !== "in" || d.stage !== "cat" || !d.cfab || d.status === "deleted") return "";
  const per = (f, code) => [d.fbal?.[f]?.per?.[code], d.fper?.[f]?.[code]].some((v) => parseFloat(String(v ?? "").replace(",", ".")) > 0);
  const l = (d.lines || []).find((x) => +x.qty > 0 && (d.cfab[x.code + "|" + x.color] || []).some((y) => mats[y.f]?.fab && !per(y.f, x.code)));
  return l ? l.code : "";
}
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
// Nhập hàng hóa, mua vải, NVL phải có nhà cung cấp (CR-021). Tồn đầu kỳ (init), từ hoàn thiện về kho (prod) không mua của ai.
export const needSup = (c, d) => (c === "moves" && d?.type === "in" && !["init", "prod"].includes(d.reason)) || (c === "matmv" && d?.type === "buy");
export const noSup = (c, d) => !!d && needSup(c, d) && d.status !== "deleted" && !(c === "matmv" ? d.supId : d.partner);
// Phiếu mới, hoặc bỏ NCC của phiếu đang có thì chặn; phiếu cũ đã thiếu từ trước vẫn sửa phần khác được
export const supBlock = (c, prev, d) => noSup(c, d) && !noSup(c, prev);
export const supText = () => 'Chưa chọn nhà cung cấp. Mua lẻ thì tạo một nhà cung cấp, ví dụ "Mua lẻ chợ".';
export const MISS = { code: "chưa chọn mã", color: "chưa chọn màu", size: "chưa chọn size", qty: "chưa có số lượng", price: "chưa có giá", sup: "chưa chọn nhà cung cấp" };
export const missText = (x) => (x.miss === "note" ? "Ghi lý do xuất ở ô Ghi chú" : x.miss === "sup" ? "Chưa chọn nhà cung cấp" : `${[x.code, x.color, x.size].filter(Boolean).join(" ") || "Phiếu"}: ${MISS[x.miss]}`);
