/*
 * Phiếu nhập bằng tệ (CR-022, docs/spec/03 mục 3.6). Hàm thuần, dùng chung cho server (tygialo.mjs) và màn hình
 * (server ghép file này vào đầu /kamy-tygia.js, nên trong đó không import).
 * - Phiếu mua (matmv buy, moves in) có fx: { rate, ship, sc: "cny"|"vnd", cp: [tiền tệ của từng dòng] } là giá gốc, không bao giờ đổi.
 *   Phiếu vải cũ chỉ có fab.cny, fab.rate, fab.ship thì suy ra cùng dạng. price, unit, cost trên dòng là giá thực tế.
 * - Lần trả bằng tệ (msupay, payments): { cny, rate, amount } với amount là số đồng thực trả.
 * - Tiền trừ vào phiếu cũ nhất trước. Tiền đồng trừ phần nợ đồng trước, còn dư mới trừ phần tệ theo tỷ giá trên phiếu.
 *   Trả trước còn dư giữ tỷ giá lúc trả, dùng cho phiếu sau.
 */
const tgN = (v) => { const n = +v; return Number.isFinite(n) ? n : 0; };
export const r2 = (v) => Math.round(tgN(v) * 100) / 100;

export function fxOf(d) {
  if (!d) return null;
  const x = d.fx, L = Array.isArray(d.lines) ? d.lines : [];
  if (x && tgN(x.rate) > 0 && Array.isArray(x.cp) && x.cp.length === L.length) return { rate: tgN(x.rate), ship: Math.max(0, tgN(x.ship)), sc: x.sc === "cny" ? "cny" : "vnd", cp: x.cp.map((v) => Math.max(0, tgN(v))) };
  const f = d.fab;
  if (d.type === "buy" && f && f.cur !== "vnd" && tgN(f.cny) > 0 && tgN(f.rate) > 1 && tgN(f.q) > 0 && L.length === 1) {
    // Phiếu cũ chưa từng tính lại (chưa có fx): tiền trên phiếu phải khớp giá tệ đã ghi, không khớp thì coi là phiếu đồng, giữ nguyên số.
    const o = { rate: tgN(f.rate), ship: Math.max(0, tgN(f.ship)), sc: "vnd", cp: [tgN(f.q) * tgN(f.cny)] };
    if (Math.abs(o.cp[0] * o.rate + o.ship - tgN(L[0].qty) * tgN(L[0].price)) < 2) return o;
  }
  return null;
}
export const fxC = (x) => x.cp.reduce((a, v) => a + v, 0) + (x.sc === "cny" ? x.ship : 0); // tổng tệ phải trả
export const fxV = (x) => (x.sc === "cny" ? 0 : x.ship);                                      // phần ghi bằng đồng (cước)
// Cước nhập vải nợ bên vận chuyển riêng (CR-041): phiếu có frt { car, paid, method }. Số cước lấy từ fx (tệ) hoặc fab.ship (đồng).
// Phiếu không có frt (phiếu cũ): cước nằm trong nợ nhà cung cấp như trước. C: tệ, V: đồng, rate: tỷ giá trên phiếu.
export function frtOf(d) {
  if (!d || d.type !== "buy" || !d.frt || typeof d.frt !== "object") return null;
  const x = fxOf(d), C = x && x.sc === "cny" ? x.ship : 0, V = C ? 0 : x ? (x.sc === "cny" ? 0 : x.ship) : Math.max(0, tgN(d.fab?.ship));
  return C > 0 || V > 0 ? { car: String(d.frt.car || ""), paid: Math.max(0, Math.round(tgN(d.frt.paid))), method: d.frt.method === "transfer" ? "transfer" : "cash", C, V, rate: x ? x.rate : 1 } : null;
}
// Tiền đồng của từng dòng ở một tỷ giá (cước bằng tệ có tỷ giá thực trả riêng thì đưa vào shipRate); cước chia theo tiền hàng, chưa có giá thì chia theo số lượng.
export function lineTotals(x, rate, qtys, shipRate = rate) {
  const S = x.cp.reduce((a, v) => a + v, 0), Q = (qtys || []).reduce((a, v) => a + tgN(v), 0), ship = x.sc === "cny" ? x.ship * shipRate : x.ship;
  return x.cp.map((v, i) => v * rate + ship * (S > 0 ? v / S : Q > 0 ? tgN(qtys[i]) / Q : 1 / x.cp.length));
}

/* ev: { at, id, xoa: số nợ bị xóa (CR-114): mọi phần còn nợ, còn trả trước tới lúc đó về 0, lệch với số đã xóa thì giữ phần lệch }
   | { at, id, slip: { C, rate, V } } | { at, id, pay: { vnd } | { cny, rate }, to? }. to: trả riêng cho một phiếu, dư thì vào chung.
   Trả { slips: { id: { C, V, rate, eff, cLeft, vLeft } }, pre: { cny: [{ cny, rate }], vnd } }. eff: tỷ giá thực tế bình quân của phiếu. */
export function ledger(ev) {
  const S = {}, open = [], pc = []; let pv = 0;
  const cnyTo = (s, cny, rate) => { // trừ tệ, trả phần dư
    if (!(s.cLeft > 0) || !(cny > 0)) return cny;
    const all = Math.abs(cny - s.cLeft) < 0.011, c = all ? cny : Math.min(cny, s.cLeft);
    s.val += c * rate; s.cLeft = all ? 0 : s.cLeft - c; return all ? 0 : cny - c;
  };
  const vTo = (s, v) => { const a = Math.min(v, s.vLeft); s.vLeft -= a; if (s.vLeft < 0.5) s.vLeft = 0; return v - a; };
  const vcTo = (s, v) => { // tiền đồng trả cho phần tệ: theo tỷ giá trên phiếu
    if (!(s.cLeft > 0) || !(v > 0)) return v;
    const need = s.cLeft * s.rate; if (v > need - 1) { s.val += need; s.cLeft = 0; return Math.max(0, v - need); }
    s.val += v; s.cLeft -= v / s.rate; return 0;
  };
  const L = [...ev].sort((a, b) => tgN(a.at) - tgN(b.at) || (a.slip ? 0 : 1) - (b.slip ? 0 : 1) || String(a.id).localeCompare(String(b.id)));
  for (const e of L) {
    if (e.xoa !== undefined) {
      let d = -pv - pc.reduce((a, p) => a + p.cny * p.rate, 0) - tgN(e.xoa);
      for (const s of open) { d += s.cLeft * s.rate + s.vLeft; s.val += s.cLeft * s.rate; s.cLeft = s.vLeft = 0; }
      pc.length = 0; pv = 0; if (d < -1.5) pv = -d;
      if (d > 1.5) open.push((S["xn-" + e.id] = { C: 0, V: d, rate: 1, cLeft: 0, vLeft: d, val: 0 })); // phiếu cũ sửa tăng tiền sau khi xóa nợ
      continue;
    }
    if (e.slip) {
      const s = S[e.id] = { C: e.slip.C, V: e.slip.V, rate: e.slip.rate, cLeft: e.slip.C, vLeft: e.slip.V, val: 0 }; open.push(s);
      while (pc.length && s.cLeft > 0) { pc[0].cny = cnyTo(s, pc[0].cny, pc[0].rate); if (pc[0].cny > 0) break; pc.shift(); }
      if (pv > 0) pv = vcTo(s, vTo(s, pv));
      continue;
    }
    const own = e.to !== undefined ? S[e.to] : null, T = own ? [own, ...open.filter((s) => s !== own)] : open;
    if (tgN(e.pay.cny) > 0 && tgN(e.pay.rate) > 0) {
      let c = tgN(e.pay.cny); for (const s of T) c = cnyTo(s, c, tgN(e.pay.rate)); if (c > 0) pc.push({ cny: c, rate: tgN(e.pay.rate) });
    } else {
      let v = tgN(e.pay.vnd); if (own) v = vcTo(own, vTo(own, v));
      for (const s of T) v = vTo(s, v); for (const s of T) v = vcTo(s, v); if (v > 0) pv += v;
    }
  }
  for (const s of Object.values(S)) { s.eff = s.C > 0 ? (s.val + s.cLeft * s.rate) / s.C : s.rate; delete s.val; }
  return { slips: S, pre: { cny: pc, vnd: pv } };
}
const pay = (y) => { const c = tgN(y.cny), a = tgN(y.amount); return c > 0 && a > 0 ? { cny: c, rate: a / c } : { vnd: a }; };
const sumOf = (L, f) => (L || []).reduce((a, l) => a + tgN(l.qty) * tgN(l[f]), 0);
const slipEv = (d, id, f) => { const x = fxOf(d), z = frtOf(d); return { at: d.at, id, slip: x ? { C: fxC(x) - (z ? z.C : 0), rate: x.rate, V: fxV(x) - (z ? z.V : 0) } : { C: 0, rate: 1, V: Math.max(0, sumOf(d.lines, f) - (z ? z.V : 0)) } }; };
const opening = (nd) => { const v = Math.round(tgN(nd)); return v > 0 ? [{ at: 0, id: "", slip: { C: 0, rate: 1, V: v } }] : v < 0 ? [{ at: 0, id: "", pay: { vnd: -v } }] : []; };

const xoaEv = (xn) => (Array.isArray(xn) ? xn : []).filter((x) => x && !x.br).map((x) => ({ at: x.at, id: x.id, xoa: tgN(x.v) }));

// Nhà cung cấp vải, NVL. slips: [phiếu matmv có id], pays: [msupay có id], nd: nợ đầu kỳ, xn: các lần xóa công nợ.
export function matLedger(sup, slips, pays, nd, xn) {
  const ev = [...opening(nd), ...xoaEv(xn)];
  for (const x of slips) {
    if (!x || x.status === "deleted") continue;
    if (x.type === "buy" && x.supId === sup) {
      const e = slipEv(x, x.id, "price"); ev.push(e); const ps = Array.isArray(x.pays) ? x.pays : [];
      const all = e.slip.C * e.slip.rate + e.slip.V, pd = x.paid == null ? all : tgN(x.paid), first = pd - ps.reduce((a, p) => a + tgN(p.amount), 0);
      if (first > 0) ev.push({ at: x.at, id: x.id, pay: { vnd: first }, to: x.id });
      ps.forEach((p, i) => ev.push({ at: Math.max(tgN(p.at), tgN(x.at)), id: x.id + "#" + i, pay: pay(p), to: x.id }));
    } else if (x.xr?.kind === "ret" && x.xr.sup === sup) ev.push({ at: x.at, id: x.id, pay: { vnd: tgN(x.xr.amount) } });
  }
  for (const p of pays) if (p && p.sup === sup && p.status !== "deleted") ev.push({ at: p.at, id: p.id, pay: pay(p) });
  return ledger(ev);
}
// Cước nhập vải của một bên vận chuyển. slips: [matmv có id], caps: [capital có id]; khoản kind "frt" là tiền đã trả, mm: trả ngay lúc ghi phiếu đó.
export function carLedger(car, slips, caps) {
  const ev = [];
  for (const d of slips) { const z = d && d.status !== "deleted" ? frtOf(d) : null; if (z && z.car === car) ev.push({ at: d.at, id: d.id, slip: { C: z.C, V: z.V, rate: z.rate } }); }
  for (const y of caps) if (y && y.kind === "frt" && y.car === car && y.status !== "deleted") ev.push({ at: y.paidAt || y.at, id: y.id, pay: pay(y), ...(y.mm ? { to: y.mm } : {}) });
  return ledger(ev);
}
// Nhà cung cấp hàng hóa. slips: [moves có id], pays: [payments có id], nd: nợ đầu kỳ (dương là shop nợ).
export function goodsLedger(pid, slips, pays, nd, xn) {
  const ev = [...opening(nd), ...xoaEv(xn)];
  for (const m of slips) {
    if (!m || m.partner !== pid || m.status === "deleted") continue;
    if (m.type === "in") ev.push(slipEv(m, m.id, "unit"));
    else if (m.type === "rets") ev.push({ at: m.at, id: m.id, pay: { vnd: sumOf(m.lines, "unit") } });
  }
  for (const y of pays) {
    if (!y || y.partner !== pid || y.status === "deleted") continue;
    if (y.dir === "in") ev.push({ at: y.at, id: y.id, slip: { C: 0, rate: 1, V: tgN(y.amount) } });
    else ev.push({ at: y.at, id: y.id, pay: pay(y), ...(y.move ? { to: y.move } : {}) });
  }
  return ledger(ev);
}
// Tổng còn nợ của một nhà cung cấp: tệ (âm là trả trước) và đồng.
export function oweOf(L) {
  let cny = 0, vnd = 0; for (const s of Object.values(L.slips)) { cny += s.cLeft; vnd += s.vLeft; }
  return { cny: r2(cny - L.pre.cny.reduce((a, p) => a + p.cny, 0)), vnd: Math.round(vnd - L.pre.vnd) };
}
// Lần trả bằng tệ gửi lên có đúng không: số đồng phải bằng tệ × tỷ giá.
export function fxPayBad(y) {
  if (!y || y.cny === undefined) return "";
  const c = +y.cny, r = +y.rate, a = +y.amount;
  return !(c > 0) || !(r >= 100 && r <= 1e6) || !(Math.abs(a - c * r) <= 1) ? "Số tệ, tỷ giá và số đồng không khớp nhau" : "";
}
export function fxSlipBad(d) {
  if (!d || d.fx === undefined || d.fx === null) return "";
  const x = d.fx, n = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e12;
  return !(x.rate >= 100 && x.rate <= 1e6) || !n(x.ship) || !["cny", "vnd"].includes(x.sc) || !Array.isArray(x.cp) || x.cp.length !== (d.lines || []).length || !x.cp.every(n) ? "Giá tệ, tỷ giá trên phiếu không đúng" : "";
}
