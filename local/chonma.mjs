// Gõ vài ký tự ra mã vải, NVL đã có (CR-118). Dùng chung cho test và trình duyệt (server ghép vào đầu /kamy-chonma.js), nên không import gì ở đây.
const cmNorm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
const cmGon = (s) => cmNorm(s).replace(/[^a-z0-9]/g, ""), cmTu = (s) => cmNorm(s).split(/[^a-z0-9]+/).filter(Boolean);
// Số ký tự sai khác ít nhất giữa a và một đoạn đầu của b: gõ dở một từ vẫn so được.
function cmLech(a, b) {
  let d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(d[j] + 1, r[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = r; }
  return Math.min(...d);
}
const cmThua = (a, b) => { let i = 0; for (const c of b) if (c === a[i]) i++; return i === a.length; }; // a là b bớt đi vài ký tự
// Hạng càng nhỏ càng khớp; từ 6 trở lên là chỉ gần giống; -1 là không liên quan.
function cmHang(m, q) {
  const qc = cmGon(q), c = cmGon(m.code), n = cmGon(m.name), W = [c, ...cmTu(m.code), ...cmTu(m.name)], T = cmTu(q); if (!qc) return -1;
  if (c === qc) return 0; if (c.startsWith(qc)) return 1; if (c.includes(qc)) return 2;
  if (T.every((t) => W.some((w) => w.startsWith(t)))) return 3; if (T.every((t) => W.some((w) => w.includes(t))) || n.includes(qc)) return 4;
  const gan = (t) => W.some((w) => w.includes(t) || (t.length >= 4 && w[0] === t[0] && cmLech(t, w) <= (t.length > 6 ? 2 : 1)));
  return T.every(gan) ? 6 : qc.length >= 3 && /\d/.test(qc) && c[0] === qc[0] && cmThua(qc, c) ? 7 : -1;
}
// L: [{ id, code, name }]. Chưa gõ gì thì trả cả danh sách theo mã. Có mã khớp thật thì không kèm mã chỉ gần giống.
export function cmTim(L, q, max = 40) {
  const so = (a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true });
  if (!cmGon(q)) return [...L].sort(so).slice(0, max);
  const R = L.map((m) => ({ m, h: cmHang(m, q) })).filter((x) => x.h >= 0), min = Math.min(...R.map((x) => x.h));
  return (min === 0 ? R.filter((x) => x.h === 0) : min < 6 ? R.filter((x) => x.h < 6) : R).sort((a, b) => a.h - b.h || so(a.m, b.m)).map((x) => x.m).slice(0, max);
}
