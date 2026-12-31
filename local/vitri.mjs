/*
 * Vị trí để hàng (CR-019): mỗi nơi một ô chữ trên mã hàng, trường loc_<nơi> (loc_main là cửa hàng chính, loc_<id chi nhánh>).
 * Ghi không cần mật mã, lý do, quyền sửa mã (guard.mjs, rightcheck.mjs). Nhân viên chỉ sửa vị trí nơi mình; Admin, Chủ shop sửa mọi nơi.
 * Đổi mã hàng thì trường đi theo bản ghi mới. Hàm thuần, server.mjs gọi vào.
 */
export const LOC_MAX = 200;
// Thông số sản phẩm (CR-089): một ô chung cho mọi nơi, ai mở được mã thì sửa được. true: giá trị sai (400).
export const SPEC_MAX = 300;
export const specBad = (prev, next) => { const v = next?.specs; return v != null && v !== prev?.specs && (typeof v !== "string" || v.length > SPEC_MAX); };
export const isLoc = (k) => typeof k === "string" && k.startsWith("loc_");
export const locKey = (place) => "loc_" + (place || "main");
export const locKeys = (prev, next) => [...new Set([...Object.keys(prev || {}), ...Object.keys(next || {})])]
  .filter((k) => isLoc(k) && JSON.stringify(prev?.[k]) !== JSON.stringify(next?.[k]));

// Trả 400 (giá trị sai), 403 (sửa vị trí nơi khác) hoặc "" (được). Mã mới, đổi mã (prev rỗng): chỉ kiểm giá trị, nơi đi theo quyền thêm, sửa mã.
export function locBad(prev, next, { place, boss }) {
  if (!next) return "";
  for (const k of locKeys(prev, next)) {
    const v = next[k];
    if (v != null && (typeof v !== "string" || v.length > LOC_MAX)) return 400;
    if (prev && !boss && k !== locKey(place)) return 403;
  }
  return "";
}
