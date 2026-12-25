/*
 * Theo dõi vải (CR-060, docs/spec/03 mục 3.6). Hàm thuần: server ghép file này vào đầu /kamy-theovai.js, nên trong đây không import.
 * Chỉ đọc và cộng để hiển thị: tồn, giá, công nợ vẫn do app tính.
 */
const tvNum = (v) => +String(v ?? "").trim().replace(/\s/g, "").replace(",", ".") || 0;
const tvR = (n) => Math.round(n * 1000) / 1000;
// Một lần dùng vải thuộc loại nào. Loại phiếu dùng vải mới thì thêm vào đây.
export function tvKind(x) {
  const [k, t] = x.auto ? (x.loss ? ["hong", "Hàng hỏng, trả lại"] : ["cat", "Cắt hàng"])
    : x.xr ? (x.xr.kind === "ret" ? ["tra", "Trả nhà cung cấp"] : ["ban", "Bán lại vải"])
    : x.fscrap ? ["vun", "Bỏ vải vụn"] : x.fadj ? ["do", "Đo lại cây"] : x.fkk ? ["kk", "Kiểm kê"] : x.fle ? ["le", "Cây lẻ, vải thừa"] : x.ot ? ["dk", "Điều chỉnh đầu kỳ"] : ["khac", "Xuất dùng khác"];
  return { k, t };
}
const tvLn = (x, id) => (x.lines || []).filter((l) => l.mat === id);
// Cộng các lần dùng theo loại, nhiều mét trước
export function tvSum(MMV, id) {
  const O = {};
  for (const x of MMV) {
    const L = x.type === "use" ? tvLn(x, id) : []; if (!L.length) continue;
    const { k, t } = tvKind(x), o = (O[k] ||= { k, t, n: 0, m: 0, v: 0 }); o.n++;
    for (const l of L) { o.m += +l.qty || 0; o.v += (+l.qty || 0) * (+l.price || 0); }
  }
  return Object.values(O).map((o) => ({ ...o, m: tvR(o.m), v: Math.round(o.v) })).sort((a, b) => b.m - a.m);
}
/*
 * Phiếu cắt hàng còn chờ cắt có dùng mã vải id: cần bao nhiêu mét, theo màu vải.
 * Phiếu có cfab ("mã|màu" → [{ f, fc }]) thì chỉ tính màu hàng có chọn vải này; phiếu cũ thì mọi màu. per(mã): định mức đã nhớ, dùng khi phiếu không ghi.
 */
export function tvWait(CO, id, per) {
  const R = [];
  for (const k of CO) {
    if (k.status !== "open" || !(k.fabs || (k.fab ? [k.fab] : [])).includes(id)) continue;
    const fp = (k.fabs ? k.fper?.[id] : k.fper) || {}, cf = k.cfab || {}, o = { id: k.id, at: +k.at || 0, catTo: k.catTo || "", n: 0, m: 0, col: {}, codes: {}, miss: [] };
    for (const l of k.lines || []) {
      const c = cf[l.code + "|" + l.color], x = c?.length ? c.find((y) => y.f === id) : null, q = +l.qty || 0; if (c?.length && !x) continue;
      const d = tvNum(fp[l.code]) || per(l.code) || 0, col = x?.fc || (typeof k.fcol?.[id] === "string" && k.fcol[id]) || l.color || "", m = q * d;
      const g = (o.codes[l.code] ||= { code: l.code, n: 0, per: d, m: 0 }); g.n += q; g.m = tvR(g.m + m); o.n += q; o.m = tvR(o.m + m);
      if (m > 0) o.col[col] = tvR((o.col[col] || 0) + m); else if (!d && !o.miss.includes(l.code)) o.miss.push(l.code);
    }
    if (o.n || o.miss.length) R.push({ ...o, codes: Object.values(o.codes) });
  }
  return R.sort((a, b) => a.at - b.at);
}
// Còn cắt được mấy cái; null là chưa có định mức
export const tvCan = (m, per) => (per > 0 ? Math.max(0, Math.floor(m / per + 1e-9)) : null);
// Mã hàng dùng vải này: định mức, số cái và mét đã cắt, m/cái thực tế. Số cái chỉ đếm ở phiếu báo cắt (isCut), phiếu bổ sung chỉ cộng mét.
export function tvCodes({ MMV, id, codes, per, isCut, free }) {
  const O = {}, g = (c) => (O[c] ||= { code: c, per: per(c) || 0, n: 0, m: 0 });
  for (const c of codes) g(c);
  for (const x of MMV) if (x.type === "use" && x.auto && !x.loss) for (const [c, b] of Object.entries(x.bycode || {})) { const q = +b.m?.[id] || 0; if (!q) continue; const o = g(c); o.m += q; if (isCut(x.prod)) o.n += +b.n || 0; }
  return Object.values(O).map((o) => ({ ...o, m: tvR(o.m), real: o.n ? tvR(o.m / o.n) : 0, can: tvCan(free, o.per || (o.n ? o.m / o.n : 0)) })).sort((a, b) => b.n - a.n || a.code.localeCompare(b.code, "vi", { numeric: true }));
}
