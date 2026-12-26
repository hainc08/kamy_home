/*
 * Giá vốn bình quân của mã hàng khi sửa, hủy phiếu nhập cũ (CR-063). Server ghép nguyên file này vào đầu kamy-dauky.js, nên không import.
 * App cộng trừ thẳng tiền của phiếu vào số hàng còn lại, nên hàng của phiếu đã bán bớt thì ra giá sai. Ở đây chạy lại bình quân theo thứ tự các phiếu.
 */
// W: { moves, bmoves }. now: { stock, cost } đang có. old: phiếu nhập đang sửa. lines: dòng mới, null là hủy phiếu.
// old bỏ trống: chạy lại từ đầu, trả về bình quân đúng theo các phiếu; null khi kho còn hàng không có phiếu nên không biết chắc.
// open: { q: { id phiếu đầu kỳ: số cái đang lấy giá theo phiếu này }, d: phần giá đổi }. Trả về giá bình quân mới, null nếu không tính được.
export function goodsAvg(W, code, now, old, lines, open) {
  const num = (v) => (Number.isFinite(+v) ? +v : 0), live = (d) => d && d.status !== "deleted", ev = [];
  const add = (d, L, sg) => { let q = 0, pq = 0, v = 0; for (const l of L || []) { if (l.code !== code) continue; q += sg * num(l.qty); if (d.type === "in" && !d.br && num(l.unit) > 0) { pq += num(l.qty); v += num(l.qty) * num(l.unit); } } return { at: num(d.at), q, pq, v }; };
  const push = (d, sg, br) => { const x = { ...d, br }, b = add(x, d.lines, sg), o = !br && open?.q?.[d.id], a = old && d.id === old.id && !br ? add(x, lines, sg) : o ? { ...b, v: Math.max(0, b.v + o * open.d) } : b; if (b.q || a.q) ev.push({ b, a }); };
  for (const d of W.moves || []) if (live(d) && !d.toBr) { const sg = d.type === "in" || d.type === "adj" || (d.type === "ret" && d.restock !== false) ? 1 : d.type === "out" || d.type === "rets" ? -1 : 0; if (sg) push(d, sg, false); }
  for (const d of W.bmoves || []) if (live(d) && !d.buy) { const sg = d.type === "in" ? -1 : d.type === "back" && d.dest === "good" ? 1 : 0; if (sg) push(d, sg, true); }
  ev.sort((x, y) => x.b.at - y.b.at || y.b.q - x.b.q);
  const O = Math.max(0, num(now.stock) - ev.reduce((a, e) => a + e.b.q, 0));
  const run = (k, p0) => { let s = O, p = O > 0 ? p0 : null; for (const { [k]: e } of ev) { if (e.pq > 0) p = s > 0 && p !== null ? (s * p + e.v) / (s + e.pq) : e.v / e.pq; s = Math.max(0, s + e.q); } return p; };
  if (!old) return O > 0 ? null : run("b", 0);
  let p0 = 0;
  if (O > 0) { const c = run("b", 0), k = run("b", 1) - c; p0 = k > 1e-9 ? Math.max(0, (num(now.cost) - c) / k) : num(now.cost); }
  const b = run("b", p0), a = run("a", p0);
  return a === null || b === null ? null : Math.max(0, num(now.cost) + a - b);
}
