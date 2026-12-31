// Danh bạ dưới Trang chủ (CR-071): ai có giao dịch lúc nào. Chỉ đọc. Server chép tệp này vào đầu /kamy-danhba.js nên không import.
const dbQ = (L) => (L || []).reduce((a, l) => a + Math.abs(+l.qty || 0), 0);
const dbT = (L) => Math.round((L || []).reduce((a, l) => a + (+l.qty || 0) * (+(l.unit ?? l.price) || 0), 0));

/* d: { PA, MV, PY, BRS, BM, BPY, MSUP, MMV, MSPAY, MU, MP, MPY } (nhóm nào không được xem thì bỏ trống).
 * Trả [{ k: "pa:id" | "br:id" | "sup:id" | "mu:id", id, ten, E: [{ at, t (loại), q (số cái), v (tiền), br }] }], E mới nhất trước; người có giao dịch mới nhất đứng đầu, chưa có giao dịch thì theo tên. */
export function danhBa(d) {
  const M = new Map(), vals = (o) => Object.entries(o || {}).filter(([, x]) => x && x.status !== "deleted");
  const them = (k, X) => { for (const [id, x] of vals(X)) M.set(k + ":" + id, { k: k + ":" + id, id, ten: x.name || "", x, E: [] }); };
  them("pa", d.PA); them("br", d.BRS); them("sup", d.MSUP); them("mu", d.MU);
  const ghi = (k, e) => { const o = M.get(k); if (o && e.at) o.E.push(e); };
  const co = (L) => (L || []).filter((x) => x && x.status !== "deleted");
  const phieu = new Set([...co(d.MV), ...(d.MS || [])].map((m) => m.id)), phieuCn = new Set(co(d.BM).map((m) => m.id));
  for (const m of co(d.MV)) if (m.partner && m.type !== "adj") ghi("pa:" + m.partner, { at: m.at, t: m.type, q: dbQ(m.lines), v: m.type === "out" && m.reason === "other" ? 0 : dbT(m.lines) });
  for (const x of d.MS || []) ghi("pa:" + x.partner, { at: x.at, t: "vl", v: +x.amount || 0 }); // bán vải, NVL (CR-102)
  for (const y of co(d.PY)) if (y.partner && !phieu.has(y.move || y.mat)) ghi("pa:" + y.partner, { at: y.at, t: "tien-" + y.dir, v: +y.amount || 0 }); // tiền kèm phiếu đã tính trong phiếu
  for (const m of co(d.BM)) { const e = { at: m.at, t: m.buy ? "buy" : m.type, q: dbQ(m.lines), v: m.type === "out" || m.type === "ret" ? dbT(m.lines) : 0, br: m.br }; ghi("br:" + m.br, e); if (m.partner) ghi("pa:" + m.partner, e); }
  for (const y of co(d.BPY)) if (!phieuCn.has(y.bmove)) { const e = { at: y.at, t: "tien-" + y.dir, v: +y.amount || 0, br: y.br }; ghi("br:" + y.br, e); if (y.partner) ghi("pa:" + y.partner, e); }
  for (const x of co(d.MMV)) if (x.type === "buy" && x.supId && !x.ot) ghi("sup:" + x.supId, { at: x.at, t: "mua", v: dbT(x.lines) }); else if (x.xr?.kind === "ret") ghi("sup:" + x.xr.sup, { at: x.at, t: "tra", v: +x.xr.amount || 0 });
  for (const p of co(d.MSPAY)) ghi("sup:" + p.sup, { at: p.at, t: "tien-out", v: +p.amount || 0 });
  for (const m of co(d.MP)) {
    if (m.op === "dmg" || m.op === "ot") continue;
    const N = {}; if (m.op !== "done") for (const l of m.lines || []) if (l.to && l.to !== m.from) N[l.to] = (N[l.to] || 0) + (+l.qty || 0);
    for (const u in N) ghi("mu:" + u, { at: m.at, t: "nhan", q: N[u] }); if (m.from) ghi("mu:" + m.from, { at: m.at, t: "giao", q: dbQ(m.lines), v: +m.wage || 0 });
  }
  for (const y of co(d.MPY)) ghi("mu:" + y.unit, { at: y.at, t: y.kind === "pen" ? "den" : "tien-out", v: +y.amount || 0 });
  const L = [...M.values()]; for (const o of L) o.E.sort((a, b) => b.at - a.at);
  return L.sort((a, b) => (b.E[0]?.at || 0) - (a.E[0]?.at || 0) || a.ten.localeCompare(b.ten, "vi"));
}
/* Số giao dịch phát sinh sau lần xem gần nhất. xem: { t0 (lúc bắt đầu dùng trên máy này), s: { k: lúc xem } } */
export const chuaXem = (o, xem) => { const t = Math.max(xem.t0 || 0, xem.s?.[o.k] || 0); return o.E.filter((e) => e.at > t).length; };
