// Sổ của từng nhà gia công, khách, nhà cung cấp (CR-070): chia phiếu thành dòng bảng, tổng luôn bằng số nợ app đang tính. Chỉ đọc.
// Server chép tệp này vào đầu /kamy-socai.js nên không import.
const so = (v) => +v || 0, som = (a, b) => (a.at || 0) - (b.at || 0);

/* Nhà gia công u. Hàng trả trừ vào lần nhận trước (cùng cách chia lô ở lohang.mjs), từng mã, từng màu.
 * Hàng gửi sửa (CR-082, dòng có sua) là lô riêng: hàng trả thường không trừ vào, dòng có sua: 1.
 * Trả { cam, xong, tong }: cam là lô còn giữ { vao, at, ma, mau, q (còn giữ), nhan (đã nhận của lô) };
 * xong là phần đã trả { vao, at, ra, ratAt, ma, mau, q, hong, gia, tien }; q gồm hàng tốt, hong là hàng hỏng, mất. Tổng tien = tổng tiền công trên phiếu. */
export function soXuong(docs, u) {
  const vao = new Map(), k = (l, s) => l.code + "|" + l.color + (s ? "|sua" : ""), them = (l, x) => { const i = k(l, x.sua); if (!vao.has(i)) vao.set(i, []); vao.get(i).push({ ...x, ma: l.code, m: l.color }); };
  const L = docs.filter((d) => d && d.op !== "dmg").sort(som);
  for (const d of L) {
    if (d.op !== "done") for (const l of d.lines || []) if (l.to === u && so(l.qty)) them(l, { id: d.id, at: d.at || 0, q: so(l.qty), left: so(l.qty), ...(d.op === "ot" ? { dk: 1 } : {}), ...(l.sua ? { sua: 1 } : {}) });
    if (d.from === u) for (const l of d.extra || []) if (so(l.qty) > 0) them(l, { id: "", at: 0, q: so(l.qty), left: so(l.qty) });
  }
  const xong = [];
  for (const d of L) {
    if (d.from !== u) continue;
    const G = (d.lines || []).filter((l) => so(l.qty)), tot = G.filter((l) => l.to !== "LOSS"), wage = so(d.wage), P = [];
    const sum = tot.reduce((a, l) => a + so(l.qty) * so(l.wage), 0), n = tot.reduce((a, l) => a + so(l.qty), 0), deu = !sum && wage && n ? wage / n : 0; // phiếu cũ chỉ có tổng tiền công
    for (const l of G) {
      let r = so(l.qty); const sua = l.sua ? { sua: 1 } : {}, hong = l.to === "LOSS", gia = hong ? 0 : so(l.wage) || deu;
      const cat = (v, q) => P.push({ ...sua, vao: v?.id || "", ...(v?.dk ? { dk: 1 } : {}), at: v?.at || 0, ra: d.id, ratAt: d.at || 0, ma: l.code, mau: { [l.color]: q }, q: hong ? 0 : q, hong: hong ? q : 0, gia, tien: Math.round(gia * q) });
      for (const v of vao.get(k(l.c0 ? { ...l, color: l.c0 } : l, l.sua && !d.s0)) || []) { if (r <= 0) break; const q = Math.min(r, v.left); if (q <= 0) continue; v.left -= q; r -= q; cat(v, q); }
      if (r > 0) cat(null, r); // trả nhiều hơn số đã nhận
    }
    const lech = Math.round(wage) - P.reduce((a, x) => a + x.tien, 0), cuoi = P.filter((x) => x.q).at(-1) || P.at(-1);
    if (lech) { if (cuoi) cuoi.tien += lech; else P.push({ vao: "", at: 0, ra: d.id, ratAt: d.at || 0, ma: "", mau: {}, q: 0, hong: 0, gia: 0, tien: lech }); }
    xong.push(...gop(P, (x) => [x.vao, x.ra, x.ma, x.gia, x.q ? 1 : 0, x.sua || 0].join("|")));
  }
  const cam = [];
  for (const X of vao.values()) for (const v of X) if (v.left > 0) cam.push({ vao: v.id, ...(v.dk ? { dk: 1 } : {}), ...(v.sua ? { sua: 1 } : {}), at: v.at, ma: v.ma, mau: { [v.m]: v.left }, q: v.left, nhan: v.q });
  const C = gop(cam, (x) => x.vao + "|" + x.ma).sort((a, b) => b.at - a.at || cmp(a.ma, b.ma));
  xong.sort((a, b) => b.ratAt - a.ratAt || b.at - a.at || cmp(a.ma, b.ma));
  return { cam: C, xong, tong: { cam: C.reduce((a, x) => a + x.q, 0), tra: xong.reduce((a, x) => a + x.q, 0), hong: xong.reduce((a, x) => a + x.hong, 0), tien: xong.reduce((a, x) => a + x.tien, 0) } };
}
const cmp = (a, b) => String(a).localeCompare(String(b), "vi", { numeric: true });
function gop(X, khoa) {
  const m = new Map();
  for (const x of X) {
    const i = khoa(x), o = m.get(i); if (!o) { m.set(i, { ...x, mau: { ...x.mau } }); continue; }
    for (const c in x.mau) o.mau[c] = (o.mau[c] || 0) + x.mau[c];
    for (const f of ["q", "hong", "tien", "nhan"]) if (f in x) o[f] += x[f];
  }
  return [...m.values()];
}

/* Dòng hàng của một phiếu: gộp màu, size cùng mã cùng giá. */
export function dongHang(lines) {
  const m = new Map();
  for (const l of lines || []) {
    const q = so(l.qty), g = so(l.unit), i = l.code + "|" + g; let o = m.get(i); if (!o) m.set(i, (o = { ma: l.code, gia: g, q: 0, mau: {} }));
    o.q += q; o.mau[l.color] = (o.mau[l.color] || 0) + q;
  }
  return [...m.values()];
}

/* Sổ có số dư sau từng giao dịch. ev: { at, no (tăng nợ), tra (giảm nợ), ... }; dau: nợ đầu kỳ. Trả mới nhất trước, mỗi dòng có du. */
export function soDu(ev, dau = 0) {
  let d = so(dau);
  return ev.map((x, i) => ({ x, i })).sort((a, b) => som(a.x, b.x) || a.i - b.i).map(({ x }) => { d += so(x.no) - so(x.tra); return { ...x, du: Math.round(d) || 0 }; }).reverse();
}

/* Tiền đã trả trừ vào công việc làm trước. rows: { at, tien }; tra: tổng đã trả sau khi trừ nợ đầu kỳ. Trả Map(dòng → còn nợ). */
export function conNo(rows, tra, luc = (x) => x.ratAt || x.at || 0) {
  let c = so(tra); const m = new Map();
  for (const x of rows.map((x, i) => [x, i]).sort((a, b) => luc(a[0]) - luc(b[0]) || so(a[0].at) - so(b[0].at) || a[1] - b[1]).map((z) => z[0])) { const t = so(x.tien), d = Math.max(0, Math.min(c, t)); m.set(x, Math.round(t - d)); c -= d; }
  return m;
}
