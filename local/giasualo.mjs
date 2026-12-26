/*
 * Sửa giá, xóa, khôi phục phiếu mua vải, NVL sau khi đã dùng (CR-063): giá ghi trên phiếu đã dùng và bản cân vải ở phiếu cắt phải theo giá mới,
 * không thì hàng làm từ lô đó giữ giá vốn cũ. Phiếu bằng tệ còn qua thêm tygialo.mjs khi trả tiền; cả hai chỉ cộng phần chênh nên không đè nhau.
 * Hàm thuần: trả các bản cần ghi, server.mjs ghi cùng một lần với phiếu mua (writeMany).
 */
import { firstBuy, otRows } from "./openstock.mjs";

const EPS = 1e-9, num = (v) => (Number.isFinite(+v) ? +v : 0), r6 = (v) => Math.round(v * 1e6) / 1e6, isBuy = (d) => d?.type === "buy" && d.status !== "deleted";
const qtyOf = (d, mat) => (d.lines || []).reduce((a, l) => a + (l.mat === mat ? num(l.qty) : 0), 0);

// db: dữ liệu sau khi ghi phiếu id (tồn trên mats đã theo phiếu mới, app ghi tồn trước).
export function matShift(db, id, prev, next) {
  const a0 = isBuy(prev), a1 = isBuy(next); if (!a0 && !a1) return [];
  const before = { ...db, matmv: { ...db.matmv } }; if (prev) before.matmv[id] = prev; else delete before.matmv[id];
  const mats = new Set([...(a0 ? prev.lines || [] : []), ...(a1 ? next.lines || [] : [])].map((l) => l.mat));
  const list = (o, mat) => Object.entries(o.matmv || {}).map(([k, d]) => ({ ...d, id: k })).filter((d) => d.status !== "deleted" && qtyOf(d, mat)).sort((x, y) => num(x.at) - num(y.at) || (y.type === "buy") - (x.type === "buy"));
  const lot = (d, mat, j) => { const L = isBuy(d) ? d.lines || [] : [], l = j >= 0 ? L[j] : L.find((x) => x.mat === mat); return l?.mat === mat ? num(l.price) : null; };
  const lotD = (mat, j = -1) => { const x = lot(prev, mat, j), y = lot(next, mat, j); return x === null || y === null ? 0 : y - x; };
  const D = {}; // phiếu dùng → { mat: chênh giá }
  for (const mat of mats) {
    const m = db.mats?.[mat]; if (!m) continue;
    const A = list(db, mat), B = list(before, mat), O = Math.max(0, num(m.stock) - A.reduce((s, d) => s + (d.type === "buy" ? 1 : -1) * qtyOf(d, mat), 0));
    const run = (docs, p0) => {
      let s = O, p = O > EPS ? p0 : null; const out = {};
      for (const d of docs) { const q = qtyOf(d, mat); if (d.type === "buy") { const v = d.lines.reduce((x, l) => x + (l.mat === mat ? num(l.qty) * num(l.price) : 0), 0); p = s > EPS && p !== null ? (s * p + v) / (s + q) : v / q; s += q; } else { out[d.id] = p; s -= q; } }
      return out;
    };
    const rolls = (d) => { const f = d.froll?.[mat]; return f && typeof f === "object" ? Object.entries(f) : null; };
    let p0 = 0; // giá của phần tồn có từ trước mọi phiếu: suy từ giá đã ghi trên phiếu dùng sớm nhất
    if (O > EPS) { const c = run(B, 0), k = run(B, 1), u = B.find((d) => d.type !== "buy" && !rolls(d) && k[d.id] - c[d.id] > EPS); if (u) p0 = Math.max(0, (num(u.lines.find((l) => l.mat === mat).price) - c[u.id]) / (k[u.id] - c[u.id])); }
    const waits = otRows(db).some((r) => r?.mat === mat && !r.adj && r.ap === id), step = waits ? num(firstBuy(db, "mat", mat)?.price) - num(firstBuy(before, "mat", mat)?.price) : 0;
    const x = run(B, p0), y = run(A, p0 + step);
    for (const d of A) {
      if (d.type === "buy") continue;
      const R = rolls(d); let dp = 0;
      if (R) { let q = 0, v = 0; for (const [k, n] of R) { q += num(n); if (k.split(":")[0] === id) v += num(n) * lotD(mat); } dp = q > EPS ? v / q : 0; }
      else if (x[d.id] != null && y[d.id] != null) dp = y[d.id] - x[d.id];
      if (Math.abs(dp) > 1e-6) (D[d.id] ||= {})[mat] = dp;
    }
  }
  const ops = [];
  for (const [u, dm] of Object.entries(D)) {
    const d = db.matmv[u], set = (c, k, data) => ops.push({ kind: "set", c, id: k, data, auto: true });
    set("matmv", u, { ...d, lines: d.lines.map((l) => (dm[l.mat] ? { ...l, price: Math.max(0, r6(num(l.price) + dm[l.mat])) } : l)) });
    const pd = d.auto && d.prod && !d.fle ? db.mprod?.[d.prod] : null; if (!pd?.fbal) continue; // bản cân vải dùng để tính tiền vải của mã
    const fb = { ...pd.fbal }; let hit = false;
    for (const [mat, dp] of Object.entries(dm)) { const b = fb[mat]; if (!b) continue; hit = true; fb[mat] = { ...b, price: Math.max(0, Math.round((num(b.price) + dp) * 100) / 100), ...(Array.isArray(b.rolls) ? { rolls: b.rolls.map((r) => (String(r.key || "").split(":")[0] === id ? { ...r, price: num(r.price) + lotD(mat) } : r)) } : {}) }; }
    if (hit) set("mprod", d.prod, { ...pd, fbal: fb });
  }
  return ops;
}
