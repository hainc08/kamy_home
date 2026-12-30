// Lô hàng còn nằm ở từng nơi gia công (CR-067). Mỗi phiếu giao tới một nơi là một lô; hàng nơi đó giao đi, trả về trừ vào lô vào trước.
// Tổng các lô bằng số app đang tính (mHoldOf), ở đây chỉ chia số đó theo phiếu. Server chép hàm này vào đầu /kamy-trangchu.js nên không import.
export function loOf(docs, co) {
  const vao = {}, ra = {}, k = (u, l, s) => u + "|" + l.code + "|" + l.color + (s ? "|sua" : ""); // hàng gửi sửa (CR-082) là lô riêng, giao hàng thường không trừ vào
  for (const d of docs) {
    if (d.op === "dmg") continue;
    for (const l of d.lines || []) {
      const q = +l.qty || 0; if (!q) continue;
      if (d.from) { const i = k(d.from, l.c0 ? { ...l, color: l.c0 } : l, l.sua && !d.s0); // c0: màu gốc ở nơi giao (CR-090)
        ra[i] = (ra[i] || 0) + q; }
      if (d.op !== "done" && l.to && co(l.to)) (vao[k(l.to, l, l.sua)] ||= []).push({ d, u: l.to, l, q });
    }
    if (d.from) for (const l of d.extra || []) { const i = k(d.from, l); ra[i] = (ra[i] || 0) - (+l.qty || 0); }
  }
  const lo = new Map();
  for (const i in vao) {
    let r = ra[i] || 0;
    for (const x of vao[i].sort((a, b) => (a.d.at || 0) - (b.d.at || 0))) {
      const q = x.q - r; if (q <= 0) { r = -q; continue; }
      r = 0;
      const id = x.d.id + "|" + x.u; let o = lo.get(id); if (!o) lo.set(id, (o = { id: x.d.id, u: x.u, at: x.d.at || 0, q: 0, ma: {}, ...(x.l.sua ? { sua: 1 } : {}) }));
      const m = (o.ma[x.l.code] ||= {}); m[x.l.color] = (m[x.l.color] || 0) + q; o.q += q;
    }
  }
  return [...lo.values()].sort((a, b) => b.at - a.at);
}
