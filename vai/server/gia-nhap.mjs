// Sửa giá phiếu nhập đã có cây bán, chuyển hoặc kiểm kho (CR-117). Hàm thuần: không đổi `db`, trả các lệnh ghi cùng một gói.
// Số cây, số mét, tồn kho giữ nguyên. Giá vốn của cây đổi thì mọi phiếu đã dùng cây đổi theo, ở mọi chi nhánh.
// Phiếu loại mới có chép giá vốn của cây thì thêm vào `doi`.

const num = (v) => +v || 0;
const r2 = (n) => Math.round((num(n) + Number.EPSILON) * 100) / 100;
const MAX = 1e12;
const tien = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX;
const key = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[\s.\-_]+/g, "");

/**
 * @param b { total, items: [{ fab, cu, cur: "vnd"|"cny", price, cny, rate, ship }] }: total, cu là số máy gửi đang thấy (khác thì báo conflict);
 *   price, cny là giá một đơn vị lúc nhập (yard nếu phiếu ghi yard), chưa gồm cước.
 * @returns { error } hoặc { ops, tom: { no, lai, ton, phieu, gia: [{ fab, cu, moi }] } }; no: tiền phiếu tăng, lai: lãi đổi, ton: hàng còn và đang chuyển đổi, phieu: số phiếu bán tính lại
 */
export function suaGia(db, id, b) {
  const m = db.moves?.[id], bad = { error: "invalid-argument" };
  if (!b || !Array.isArray(b.items) || !b.items.length || new Set(b.items.map((x) => x?.fab)).size !== b.items.length) return bad;
  if (!m) return { error: "conflict" };
  if (m.type !== "in") return bad;
  if (num(m.total) !== b.total) return { error: "conflict" };
  const n = { ...m, lines: [...(m.lines || [])] }, G = new Map(), gia = []; // G: cây -> [giá cũ, giá mới]
  if (m.buy) n.buy = [...m.buy];
  let dTot = 0, dShip = 0;
  for (const it of b.items) {
    const L = (m.lines || []).filter((l) => l.fab === it?.fab), cny = it?.cur === "cny";
    if (!L.length || !["vnd", "cny"].includes(it.cur) || !tien(it.ship) || !(cny ? tien(it.cny) && it.cny > 0 && tien(it.rate) && it.rate > 0 : tien(it.price) && it.price > 0)) return bad;
    if (L.some((l) => num(l.cost) !== it.cu)) return { error: "conflict" };
    const Q = r2(L.reduce((a, l) => a + num(l.qty), 0)), q = r2(L.reduce((a, l) => a + (l.yd ? l.yd.reduce((x, y) => x + num(y), 0) : num(l.qty)), 0));
    const vnd = Math.round(q * (cny ? it.cny * it.rate : it.price)), tot = vnd + it.ship, moi = Q > 0 ? Math.round(tot / Q) : 0;
    if (!(moi > 0) || tot > MAX) return bad;
    const i = (m.buy || []).findIndex((x) => key(x.code) === key(db.fabrics?.[it.fab]?.code)), bu = m.buy?.[i];
    dTot += tot - (bu ? num(bu.vnd) + num(bu.ship) : L.reduce((a, l) => a + Math.round(num(l.qty) * num(l.price)), 0)); dShip += it.ship - num(bu?.ship);
    const nb = { ...(bu || { code: db.fabrics?.[it.fab]?.code || "", kg: 0, kgp: 0, k: num(L[0].k) || 1 }), cur: it.cur, cny: cny ? it.cny : 0, rate: cny ? it.rate : 0, vnd, ship: it.ship };
    if (bu) n.buy[i] = nb; else if (cny || it.ship) n.buy = [...(n.buy || []), nb]; // phiếu cũ chưa có phần giá nhập
    n.lines = n.lines.map((l) => (l.fab === it.fab ? { ...l, price: moi, cost: moi } : l));
    for (const r of L.flatMap((l) => l.rolls || [])) G.set(r, [db.rolls?.[r] ? num(db.rolls[r].cost) : it.cu, moi]);
    gia.push({ fab: it.fab, cu: it.cu, moi });
  }
  n.total = num(m.total) + dTot;
  if (m.shipTo) {
    n.ship = num(m.ship) + dShip;
    if (n.ship < Object.values(db.payments || {}).reduce((a, y) => a + (y?.move === id && y.ship ? num(y.amount) : 0), 0)) return { error: "ship-paid" };
  }
  // Cây sinh ra ở nơi nhận chuyển hàng mang giá của cây gốc, kể cả chuyển tiếp nhiều lần.
  const M = Object.entries(db.moves || {});
  for (let more = true; more;) {
    more = false;
    for (const [, x] of M) if (x?.type === "tr") for (const l of x.lines || []) for (const c of l.cuts || []) if (c.nr && G.has(c.roll) && !G.has(c.nr)) { G.set(c.nr, [db.rolls?.[c.nr] ? num(db.rolls[c.nr].cost) : num(c.cost), G.get(c.roll)[1]]); more = true; }
  }
  const tom = { no: dTot, lai: 0, ton: 0, phieu: 0, gia };
  /** Phiếu `x` với giá mới; không dùng cây nào trong G thì trả undefined. */
  const doi = (x, dem) => {
    let hit = false, dk = 0;
    const lines = (x?.lines || []).map((l) => {
      if (x.type === "adj") {
        if (!G.has(l.roll)) return l;
        const d = G.get(l.roll)[1] - num(l.cost), lech = num(l.from) - num(l.to); hit = true; dk -= lech * d;
        if (dem && !x.ob) tom.lai -= lech * d;
        return { ...l, cost: G.get(l.roll)[1] };
      }
      if (!(l.cuts || []).some((c) => G.has(c.roll))) return l;
      hit = true; let d = 0;
      const cuts = l.cuts.map((c) => {
        const g = G.get(c.roll); if (!g) return c;
        const k = g[1] - num(c.cost ?? g[0]); d += num(c.qty) * k;
        if (dem && x.type === "out" && c.book != null) tom.lai -= (num(c.book) - num(c.qty)) * k;
        return c.cost === undefined ? c : { ...c, cost: g[1] };
      });
      const cost = cuts.every((c) => c.cost !== undefined) ? Math.round(cuts.reduce((a, c) => a + num(c.qty) * num(c.cost), 0)) : Math.round(num(l.cost) + d);
      if (dem && (x.type === "out" || x.type === "rs")) tom.lai -= cost - num(l.cost);
      if (dem && x.type === "tr" && ["wait", "recv", "ask", "rej"].includes(x.st)) tom.ton += cost - num(l.cost);
      return { ...l, cost, cuts };
    });
    if (!hit) return undefined;
    if (dem && x.type === "out") tom.phieu++;
    return { ...x, lines, ...(x.type === "adj" ? {} : { cost: lines.reduce((a, l) => a + num(l.cost), 0) }), ...(x.kk?.amt !== undefined ? { kk: { ...x.kk, amt: Math.round(num(x.kk.amt) + dk) } } : {}) };
  };
  const ops = [{ type: "set", c: "moves", id, data: n }], ghi = (c, k, data) => ops.push({ type: "set", c, id: k, data });
  for (const [k, [, moi]] of G) { const r = db.rolls?.[k]; if (r) { tom.ton += num(r.left) * (moi - num(r.cost)); ghi("rolls", k, { ...r, cost: moi }); } }
  for (const [k, x] of M) if (k !== id) { const y = doi(x, true); if (y) ghi("moves", k, y); }
  // Phiếu đã hủy: khôi phục lại thì cũng theo giá mới.
  for (const [k, v] of Object.entries(db.voids || {})) {
    const y = doi(v?.m, false), rl = (v?.rl || []).map((x) => (G.has(x.id) && x.d ? { ...x, d: { ...x.d, cost: G.get(x.id)[1] } } : x));
    if (y || rl.some((x, i) => x !== v.rl[i])) ghi("voids", k, { ...v, ...(y ? { m: y } : {}), rl });
  }
  // Giá nhập ghi ở mẫu vải là giá của lô mới nhất: lô đang sửa là lô mới nhất thì đổi theo.
  for (const { fab, cu, moi } of gia) {
    const f = db.fabrics?.[fab], last = Object.entries(db.rolls || {}).filter(([, r]) => r?.fab === fab && !r.ret).sort((a, c) => num(c[1].at) - num(a[1].at))[0];
    if (f && num(f.cost) === cu && last && G.has(last[0])) ghi("fabrics", fab, { ...f, cost: moi });
  }
  tom.lai = Math.round(tom.lai); tom.ton = Math.round(tom.ton);
  return { ops, tom };
}
