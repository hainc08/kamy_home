/*
 * Màu còn để ở SL tổng (chưa chia size), CR-047, docs/spec/01 BR-PH-05. Hàm thuần, dùng ở các luồng server tự ghi tồn;
 * màn hình có luật giống hệt ở nhóm sl_tong của HTML_FIXES.
 * Phiếu luôn ghi đúng size. Màu đang ở SL tổng thì dòng phiếu mang thêm số đã lấy từ hoặc cộng vào ô SL tổng:
 *   z0: ở nơi lập phiếu (kho chính với phiếu của kho chính, phiếu chuyển đi; chi nhánh với phiếu chi nhánh bán, trả);
 *   z1: ở nơi nhận hàng (chi nhánh nhận, khách trả ở chi nhánh, kho chính nhận hàng trả về).
 * Dòng không có z0, z1 thì tính vào đúng ô size, như mọi phiếu có từ trước.
 */
// "s": đã chia size; "t": đang ở SL tổng; "": chưa có hàng (tính theo size). get: khóa "Màu__Size" → số tồn.
export const md = (get, sizes, color) => ((sizes || []).some((z) => +get(color + "__" + z)) ? "s" : +get(color + "__") ? "t" : "");
// Trả các dòng mới có trường f ("z0" | "z1") khi màu đang ở SL tổng. was: dòng của chính phiếu này trước khi sửa, để màu vừa hết hàng vẫn về SL tổng như lúc lập.
export function plan(products, L, f, get, was = []) {
  return (L || []).map((l) => {
    const { [f]: _, ...x } = l, p = products?.[l.code], m = l.size && l.qty > 0 && p ? md((k) => get(l.code, k), p.sizes, l.color) : "s";
    return m === "t" || (!m && was.some((o) => o.code === l.code && o.color === l.color && +o[f] > 0)) ? { ...x, [f]: l.qty } : x;
  });
}
export const mainGet = (db) => (code, k) => db.products?.[code]?.stock?.[k];
export const mapGet = (S) => (code, k) => S.get(code + "|" + k); // S của branchStock
// Đổi số lượng của dòng: đang tính cả vào SL tổng thì vẫn cả.
export const requant = (l, qty) => ({ ...l, qty, ...(+l.z0 > 0 && l.z0 >= l.qty ? { z0: qty } : {}) });
// Số cái theo từng ô tồn: Map "mã|Màu__Size" → số.
export function cells(L, f) {
  const o = new Map(), add = (k, v) => v && o.set(k, (o.get(k) || 0) + v);
  for (const l of L || []) { const q = +l.qty || 0, z = Math.min(Math.max(q, 0), Math.max(0, +l[f] || 0)), c = l.code + "|" + l.color + "__"; add(c + l.size, q - z); add(c, z); }
  return o;
}
export const cellName = (k) => { const i = k.indexOf("|"), j = k.lastIndexOf("__"), z = k.slice(j + 2); return `${k.slice(0, i)} ${k.slice(i + 1, j)} ${z ? "size " + z : "SL tổng"}`; };
