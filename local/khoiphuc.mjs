/*
 * Khôi phục một bản sao lưu, xóa toàn bộ dữ liệu (CR-114, docs/spec/06 mục 6.6). Hàm thuần: trả các bản cần ghi, server ghi một lần (writeMany).
 * cols: các nhóm nằm trong sao lưu, cfg: các bản settings đi kèm; lấy từ BK_COLS, BK_CFG của trang (bkOf).
 * Nhân viên, tài khoản, cài đặt chung, lịch sử chỉnh sửa, ảnh không nằm trong phạm vi.
 */
const isO = (x) => !!x && typeof x === "object" && !Array.isArray(x), ID = (s) => typeof s === "string" && s.length > 0 && s.length <= 300;
export function bkOf(html) {
  const L = (k) => { const m = html.match(new RegExp(k + "=\\[('[^\\]]*')\\]")); return m ? m[1].split(",").map((s) => s.trim().slice(1, -1)) : []; }, cols = L("BK_COLS"), cfg = L("BK_CFG");
  if (!cols.includes("products") || !cols.includes("moves") || !cfg.includes("openstock")) throw new Error("Không đọc được danh sách nhóm sao lưu trong trang");
  return { cols, cfg };
}
// Bản của app: { cols, cfg }. Bản của server (by: "server-backup"): cài đặt nằm trong cols.settings.
export function snapOf(x, { cols, cfg }) {
  if (!isO(x?.cols)) return null;
  const C = {}, F = {};
  for (const c of cols) { C[c] = {}; for (const r of Array.isArray(x.cols[c]) ? x.cols[c] : []) { if (!ID(r?.id) || !isO(r.data)) return null; C[c][r.id] = r.data; } }
  for (const k of cfg) { const d = isO(x.cfg) ? x.cfg[k] : (x.cols.settings || []).find((r) => r.id === k)?.data; if (isO(d)) F[k] = d; }
  return { cols: C, cfg: F };
}
const J = JSON.stringify;
// snap null: xóa sạch. Chỉ ghi phần khác hiện tại.
export function wipeOps(db, { cols, cfg }, snap, by, now) {
  const ops = [];
  for (const c of cols) {
    const S = snap ? snap.cols[c] : {};
    for (const id of Object.keys(db[c] || {})) if (!Object.hasOwn(S, id)) ops.push({ kind: "del", c, id });
    for (const [id, d] of Object.entries(S)) if (!Object.hasOwn(db[c] || {}, id) || J(db[c][id]) !== J(d)) ops.push({ kind: "set", c, id, data: d });
  }
  for (const k of cfg) {
    const cu = db.settings?.[k], m = snap?.cfg[k] || (cu?.rows?.length ? { rows: [], at: now, by } : null);
    if (m && J(cu) !== J(m)) ops.push({ kind: "set", c: "settings", id: k, data: m });
  }
  if (!snap) for (const id of Object.keys(db.logs || {})) ops.push({ kind: "del", c: "logs", id });
  return ops;
}
