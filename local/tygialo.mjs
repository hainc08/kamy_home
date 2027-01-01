/*
 * Giá thực tế của lô nhập bằng tệ (CR-022): sau mỗi lần trả tiền, sửa, xóa phiếu hoặc lần trả, tính lại giá cả lô từ các lần trả
 * rồi ghi vào phiếu nhập, phiếu đã dùng, giá bình quân. Hàm thuần: trả các bản cần ghi, server.mjs ghi trong một lần (writeMany).
 * Chỉ cộng phần chênh so với giá đang ghi trên phiếu, nên chạy lại nhiều lần không đổi gì; phiếu bằng đồng không bao giờ bị đụng tới.
 */
import { fxOf, frtOf, matLedger, carLedger, goodsLedger, lineTotals } from "./tygia.mjs";
import { follow, firstBuy, otRows } from "./openstock.mjs";

const EPS = 1e-9, num = (v) => (Number.isFinite(+v) ? +v : 0), r6 = (v) => Math.round(v * 1e6) / 1e6;
const list = (o) => Object.entries(o || {}).map(([id, d]) => ({ ...d, id }));
const live = (d) => d && d.status !== "deleted";
const norm = (s) => String(s || "").trim().toLowerCase();
const conv = (m) => +m?.per > 0 && m.buyUnit && norm(m.buyUnit) !== norm(m.unit);

export function recalc(db, who, now = Date.now()) {
  const D = { ...db }, ops = new Map();
  const put = (c, id, data) => { if (D[c] === db[c]) D[c] = { ...db[c] }; D[c][id] = data; ops.set(c + "/" + id, { kind: "set", c, id, data, auto: true }); };
  const was = {}; // phiếu nhập vừa đổi giá: "matmv/id" → bản cũ

  /* ---- 1. giá thực tế trên phiếu nhập ---- */
  const mm = list(db.matmv), mv = list(db.moves), msp = list(db.msupay), py = list(db.payments);
  const cl = {}, cap = list(db.capital); // cước bằng tệ nợ bên vận chuyển: tỷ giá thực trả của bên đó (CR-041)
  const shipRate = (d) => { const z = c041(d); return z ? (cl[z.car] ||= carLedger(z.car, mm, cap)).slips[d.id]?.eff : undefined; }, c041 = (d) => { const z = frtOf(d); return z?.car && z.C ? z : null; };
  const reprice = (c, slips, led, keyOf, fields) => {
    const cache = {};
    for (const d of slips) {
      const x = live(d) && fxOf(d); if (!x) continue;
      const k = keyOf(d), s = k ? (cache[k] ||= led(k)).slips[d.id] : null, tot = lineTotals(x, s ? s.eff : x.rate, d.lines.map((l) => l.qty), frtOf(d) ? shipRate(d) ?? x.rate : undefined);
      if (d.lines.every((l, i) => Math.abs(num(l.qty) * num(l[fields[0]]) - tot[i]) < 0.6)) continue;
      const { id, ...o } = d; was[c + "/" + id] = o;
      put(c, id, { ...o, fx: x, lines: d.lines.map((l, i) => { if (!(num(l.qty) > 0)) return l; const p = tot[i] / l.qty, n = { ...l }; for (const f of fields) n[f] = p; if (l.bp !== undefined && num(l.bq) > 0) n.bp = tot[i] / l.bq; return n; }) });
    }
  };
  reprice("matmv", mm.filter((d) => d.type === "buy"), (k) => matLedger(k, mm, msp, db.msup?.[k]?.nd, db.msup?.[k]?.xn), (d) => d.supId || "", ["price"]);
  reprice("moves", mv.filter((d) => d.type === "in"), (k) => goodsLedger(k, mv, py, db.partners?.[k]?.ndBr ? 0 : db.partners?.[k]?.nd, db.partners?.[k]?.xn), (d) => d.partner || "", ["unit", "cost"]);
  if (!Object.keys(was).length) return [];

  /* ---- 2. tồn đầu kỳ lấy giá theo lần mua đầu ---- */
  const first = (o) => { const m = {}; for (const k of Object.keys(was)) if (k.startsWith("matmv/")) for (const l of was[k].lines) m[l.mat] ??= firstBuy(o, "mat", l.mat); return m; };
  const f0 = first(db), f1 = first(D);
  for (const [k, prev] of Object.entries(was)) { const i = k.indexOf("/"); for (const o of follow(D, k.slice(0, i), k.slice(i + 1), prev, who, now)) put(o.c, o.id, o.data); }

  /* ---- 3. vải, NVL: phiếu đã dùng và giá bình quân ---- */
  const dOf = (id, i) => { const o = was["matmv/" + id]; return o ? num(D.matmv[id].lines[i].price) - num(o.lines[i].price) : 0; }; // chênh của một dòng nhập
  const mats = new Set(Object.entries(was).filter(([k]) => k.startsWith("matmv/")).flatMap(([, o]) => o.lines.map((l) => l.mat)));
  const useD = {}; // "phiếu dùng" → { dòng: chênh giá }
  for (const mat of mats) {
    const m = db.mats?.[mat]; if (!m) continue;
    const docs = mm.filter((d) => live(d) && (d.lines || []).some((l) => l.mat === mat)).sort((a, b) => num(a.at) - num(b.at) || (a.type === "buy" ? 0 : 1) - (b.type === "buy" ? 0 : 1));
    const net = docs.reduce((a, d) => a + d.lines.reduce((s, l) => s + (l.mat === mat ? (d.type === "buy" ? 1 : -1) * num(l.qty) : 0), 0), 0);
    const a = f0[mat], z = f1[mat], waits = otRows(db).some((r) => r?.mat === mat && !r.adj && r.ap && r.ap === a?.id);
    let s = Math.max(0, num(m.stock) - net), p = waits && a?.id === z?.id ? z.price - a.price : 0;
    for (const d of docs) {
      let q = 0, v = 0; d.lines.forEach((l, i) => { if (l.mat !== mat) return; q += num(l.qty); if (d.type === "buy") v += num(l.qty) * dOf(d.id, i); }); if (!q) continue;
      if (d.type === "buy") { p = s > EPS ? (s * p + v) / (s + q) : v / q; s += q; continue; }
      let dp = p; const fr = d.froll?.[mat]; // vải lấy từng cây thì theo giá của lô có cây đó
      if (fr && typeof fr === "object") { let fq = 0, fv = 0; for (const [k, n] of Object.entries(fr)) { const bid = k.split(":")[0], b = db.matmv?.[bid], i = (b?.lines || []).findIndex((l) => l.mat === mat); fq += num(n); fv += num(n) * (i >= 0 ? dOf(bid, i) : 0); } if (fq > EPS) dp = fv / fq; }
      d.lines.forEach((l, i) => { if (l.mat === mat && Math.abs(dp) > EPS) (useD[d.id] ||= {})[i] = dp; });
      s -= q;
    }
    if (Math.abs(p) > EPS) { // lastPrice, pricePrev giữ như app ghi lúc mua
      const rp = (v) => (conv(m) ? Math.round(v * 100) / 100 : Math.round(v)), cur = D.mats[mat];
      put("mats", mat, { ...cur, price: Math.max(0, rp(num(cur.price) + p)) });
    }
  }
  for (const [id, L] of Object.entries(useD)) {
    const u = D.matmv[id]; put("matmv", id, { ...u, lines: u.lines.map((l, i) => (L[i] ? { ...l, price: Math.max(0, r6(num(l.price) + L[i])) } : l)) });
    // Bản chụp cân vải trên phiếu cắt (fbal) dùng để tính tiền vải của mã
    const pd = u.auto && u.prod && !u.fle ? D.mprod?.[u.prod] : null; if (!pd?.fbal) continue;
    const fb = { ...pd.fbal }; let hit = false;
    u.lines.forEach((l, i) => { const b = fb[l.mat]; if (!L[i] || !b) return; hit = true; fb[l.mat] = { ...b, price: Math.max(0, Math.round((num(b.price) + L[i]) * 100) / 100), ...(Array.isArray(b.rolls) ? { rolls: b.rolls.map((r) => { const bid = String(r.key || "").split(":")[0], j = (db.matmv?.[bid]?.lines || []).findIndex((y) => y.mat === l.mat); return j >= 0 && dOf(bid, j) ? { ...r, price: num(r.price) + dOf(bid, j) } : r; }) } : {}) }; });
    if (hit) put("mprod", u.prod, { ...pd, fbal: fb });
  }

  /* ---- 4. hàng hóa: giá vốn bình quân của mã (báo cáo lãi đi theo từng lô trên phiếu nhập) ---- */
  const codes = new Set(Object.entries(was).filter(([k]) => k.startsWith("moves/")).flatMap(([, o]) => o.lines.map((l) => l.code)));
  for (const code of codes) {
    const pr = D.products?.[code]; if (!pr || pr.costLock) continue;
    const ev = [], add = (d, sg) => { let q = 0, v = 0; (d.lines || []).forEach((l, i) => { if (l.code !== code) return; q += sg * num(l.qty); const o = was["moves/" + d.id]; if (o && sg > 0) v += num(l.qty) * (num(D.moves[d.id].lines[i].unit) - num(o.lines[i].unit)); }); if (q) ev.push({ at: num(d.at), q, v }); };
    for (const d of mv) if (live(d) && !d.toBr) add(d, d.type === "in" || (d.type === "ret" && d.restock !== false) || d.type === "adj" ? 1 : d.type === "out" || d.type === "rets" ? -1 : 0);
    for (const d of list(db.bmoves)) if (live(d) && !d.buy) add(d, d.type === "in" ? -1 : d.type === "back" && d.dest === "good" ? 1 : 0);
    ev.sort((a, b) => a.at - b.at || b.q - a.q);
    let s = Math.max(0, Object.values(pr.stock || {}).reduce((a, v) => a + num(v), 0) - ev.reduce((a, e) => a + e.q, 0)), p = 0;
    for (const e of ev) { if (e.q > 0) p = s > EPS ? (s * p + e.v) / (s + e.q) : e.v / e.q; s = Math.max(0, s + e.q); }
    if (Math.abs(p) >= 0.5) put("products", code, { ...pr, cost: Math.max(0, Math.round(num(pr.cost) + p)), updatedAt: now });
  }
  return [...ops.values()];
}
// Nhóm dữ liệu làm đổi giá thực tế. Phiếu vải, NVL được app ghi làm nhiều bước (phiếu, rồi tồn), nên chờ ghi xong mới tính.
export const SLOW = new Set(["matmv", "mats"]), FAST = new Set(["capital", "msupay", "payments", "moves", "msup", "partners"]);
