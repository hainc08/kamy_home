/*
 * Đổi mã hàng, tên màu, tên size thì mọi phiếu đã có đổi theo (BR-SP-03). Hàm thuần trên dữ liệu bộ nhớ; server.mjs ghi cùng một lần với mã hàng.
 * Phiếu chuyển chưa xong do transfer.mjs (rename) lo vì còn kiểm màu, size và ghi vào lịch sử phiếu.
 * Thêm nhóm dữ liệu mới có chứa mã hàng thì thêm vào COLLS kèm ca trong test/rename.test.mjs.
 */
import { isOpen, branchStock } from "./transfer.mjs";
import { heldLines } from "./giaohang.mjs";

const COLLS = ["moves", "bmoves", "transfers", "mprod", "mpay", "picks", "ships", "cutords", "cutjobs", "matmv", "logs", "bprice", "delis", "recons"];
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
    if (k === "nv") return Object.fromEntries(Object.entries(o).map(([f, x]) => [f, isObj(x) ? byColor(x) : x])); // số cái đã trừ NVL từ trước (CR-068)
    return o.code === from ? { ...o, code: to, ...(o.color ? { color: color(o.color) } : {}), ...(o.c0 ? { c0: color(o.c0) } : {}), ...(o.size ? { size: size(o.size) } : {}) } : o;
  };
  const put = (c, id, d) => { const n = walk(d); if (JSON.stringify(n) !== JSON.stringify(d)) ops.push({ kind: "set", c, id, data: n, auto: true }); };
  for (const c of COLLS) for (const [id, d] of Object.entries(db[c] || {})) {
    if ((c === "transfers" && isOpen(d)) || (c === "logs" && (d.kind === "product" || d.kind === "bom"))) continue;
    put(c, id, d);
  }
  const ot = own(db.settings, "openstock"); if (ot) put("settings", "openstock", ot);
  const b = own(db.bom, from), moved = to !== from;
  if (b && !(moved && own(db.bom, to))) {
    const n = { ...b, ...(isObj(b.cmats) ? { cmats: keys(b.cmats, color) } : {}), ...(isObj(b.vkh?.cols) ? { vkh: { ...b.vkh, cols: keys(b.vkh.cols, color) } } : {}) };
    if (moved || JSON.stringify(n) !== JSON.stringify(b)) ops.push({ kind: "set", c: "bom", id: to, data: n, auto: true });
    if (moved) ops.push({ kind: "del", c: "bom", id: from });
  }
  return ops;
}

// Nơi còn giữ mã này (CR-016): mọi nơi đều 0 mới đổi được mã. Trả ["kho tổng 5", ...]; số âm cũng là chưa về 0.
// only(màu, size): chỉ xét các ô đó, mặc định mọi ô. Xưởng chỉ giữ theo màu nên size là undefined.
export function leftOver(db, code, only = () => true) {
  const cell = (k) => { const i = k.lastIndexOf("__"); return only(k.slice(0, i), k.slice(i + 2)); };
  const out = [], add = (name, n, some) => { if (some) out.push(n ? `${name} ${n}` : `${name} lệch size`); }; // tổng 0 mà từng size khác 0
  const st = Object.entries(own(db.products, code)?.stock || {}).filter(([k]) => cell(k)).map(([, v]) => +v || 0);
  add("kho tổng", st.reduce((a, v) => a + v, 0), st.some(Boolean));
  for (const [id, b] of Object.entries(db.branches || {})) {
    if (b.status === "deleted") continue;
    const q = [...branchStock(db, id)].filter(([k]) => k.startsWith(code + "|") && cell(k.slice(code.length + 1))).map(([, v]) => v);
    add(b.name || "chi nhánh", q.reduce((a, v) => a + v, 0), q.some(Boolean));
  }
  const xf = Object.values(db.transfers || {}).filter(isOpen).flatMap((t) => t.lines.filter((l) => l.code === code && only(l.color, l.size)));
  add("đang chuyển", xf.reduce((a, l) => a + (+l.qty || 0), 0), xf.length);
  const dg = heldLines(db).filter((l) => l.code === code && only(l.color, l.size)); // CR-012
  add("đang giao khách", dg.reduce((a, l) => a + (+l.qty || 0), 0), dg.length);
  const H = {}, hold = (u, l, v) => { if (only(l.color) && (u === "CUT" || own(db.munits, u))) { const o = (H[u] ||= {}); o[l.color] = (o[l.color] || 0) + v; } }; // như mHoldOf trong app; CUT âm là giao không qua phiếu cắt, không phải hàng
  for (const d of Object.values(db.mprod || {})) {
    for (const l of d.lines || []) if (l.code === code) { const q = +l.qty || 0; if (d.from) hold(d.from, l.c0 ? { ...l, color: l.c0 } : l, -q); if (d.op !== "done") hold(l.to, l, q); }
    if (d.from) for (const l of d.extra || []) if (l.code === code) hold(d.from, l, +l.qty || 0);
  }
  for (const [u, o] of Object.entries(H)) { const q = Object.values(o).map((v) => (u === "CUT" ? Math.max(0, v) : v)); add(u === "CUT" ? "đã cắt chưa giao" : db.munits[u].name || "xưởng", q.reduce((a, v) => a + v, 0), q.some(Boolean)); }
  return out;
}
// Sửa mã hàng mà bỏ màu, size còn hàng ở bất cứ đâu (CR-016). ren: đổi tên kèm theo, không tính là bỏ. Trả câu báo lỗi, "" nếu được.
export function dropBlock(db, code, prev, next, ren) {
  const gone = (f) => { const m = ren?.[f] || {}, to = new Set(Object.values(m)), keep = new Set(next[f] || []); return (prev[f] || []).filter((v) => (own(m, v) === undefined ? !keep.has(v) || to.has(v) : !keep.has(m[v]))); };
  for (const [f, name] of [["colors", "màu"], ["sizes", "size"]]) for (const v of gone(f)) {
    const L = leftOver(db, code, (c, z) => (f === "colors" ? c : z) === v);
    if (L.length) return `${code} ${name} ${v} còn hàng (${L.join(", ")}), về 0 hết mới xóa được`;
  }
  return "";
}
