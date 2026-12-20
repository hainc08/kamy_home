/*
 * Đổi mã hàng, tên màu, tên size thì mọi phiếu đã có đổi theo (BR-SP-03). Hàm thuần trên dữ liệu bộ nhớ; server.mjs ghi cùng một lần với mã hàng.
 * App tự đổi moves. Phiếu chuyển chưa xong do transfer.mjs (rename) lo vì còn kiểm màu, size và ghi vào lịch sử phiếu.
 * Thêm nhóm dữ liệu mới có chứa mã hàng thì thêm vào COLLS kèm ca trong test/rename.test.mjs.
 */
import { isOpen } from "./transfer.mjs";

const COLLS = ["bmoves", "transfers", "mprod", "mpay", "picks", "ships", "cutords", "cutjobs", "matmv", "logs"];
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);

// ren: { from, colors: {cũ: mới}, sizes: {cũ: mới} }; to: mã sau khi lưu (có thể trùng from). Trả các bản cần ghi.
export function renameSlips(db, to, ren) {
  const { from } = ren, color = (v) => own(ren.colors, v) ?? v, size = (v) => own(ren.sizes, v) ?? v, ops = [];
  const keys = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]));
  const byCode = (o) => (Object.hasOwn(o, to) ? o : keys(o, (k) => (k === from ? to : k)));
  const byColor = (o) => keys(o, (k) => (k.startsWith(from + "|") ? to + "|" + color(k.slice(from.length + 1)) : k));
  const walk = (v, k) => {
    if (Array.isArray(v)) return v.map((x) => walk(x));
    if (!isObj(v)) return v;
    const o = Object.fromEntries(Object.entries(v).map(([n, x]) => [n, walk(x, n)]));
    if (k === "bycode") return byCode(o);
    if (k === "fper") return Object.fromEntries(Object.entries(o).map(([f, x]) => [f, isObj(x) ? byCode(x) : x]));
    if (k === "cfab") return byColor(o);
    return o.code === from ? { ...o, code: to, ...(o.color ? { color: color(o.color) } : {}), ...(o.size ? { size: size(o.size) } : {}) } : o;
  };
  const put = (c, id, d) => { const n = walk(d); if (JSON.stringify(n) !== JSON.stringify(d)) ops.push({ kind: "set", c, id, data: n, auto: true }); };
  for (const c of COLLS) for (const [id, d] of Object.entries(db[c] || {})) {
    if ((c === "transfers" && isOpen(d)) || (c === "logs" && (d.kind === "product" || d.kind === "bom"))) continue;
    put(c, id, d);
  }
  const ot = own(db.settings, "openstock"); if (ot) put("settings", "openstock", ot);
  const b = own(db.bom, from), moved = to !== from;
  if (b && !(moved && own(db.bom, to))) {
    const n = isObj(b.cmats) ? { ...b, cmats: keys(b.cmats, color) } : b;
    if (moved || JSON.stringify(n) !== JSON.stringify(b)) ops.push({ kind: "set", c: "bom", id: to, data: n, auto: true });
    if (moved) ops.push({ kind: "del", c: "bom", id: from });
  }
  return ops;
}
