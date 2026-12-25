/*
 * Đọc bảng tồn đầu kỳ từ Excel (CR-051). Hàm thuần, server ghép vào đầu /kamy-tonexcel.js nên không import ở đây.
 * Mỗi dòng: mã + màu + size + số lượng. Có dòng tiêu đề thì nhận cột theo tên, không có thì theo đúng thứ tự đó.
 */
export const xlFold = (v) => String(v ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const xlBare = (v) => xlFold(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const COLS = [["code", /^(ma|ma hang|ma sp|ma san pham|code|sku)$/], ["color", /^(mau|mau sac|color)$/], ["size", /^(size|co|kich co)$/], ["qty", /^(sl|so luong|so luong ton|ton|ton kho|qty|quantity)$/]];
// Số lượng: số nguyên dương. Chữ "1.200", "1,200" là một nghìn hai. Trả { q } | { empty } | { bad }.
export function xlQty(v) {
  if (v === null || v === undefined || String(v).trim() === "") return { empty: true };
  const s = String(v).trim(), n = typeof v === "number" ? v : /^\d{1,3}([.,]\d{3})+$/.test(s) ? +s.replace(/[.,]/g, "") : /^\d+$/.test(s) ? +s : NaN;
  return n === 0 ? { empty: true } : Number.isInteger(n) && n > 0 && n <= 1e7 ? { q: n } : { bad: true };
}
// aoa: mảng dòng của sheet. P: { mã: { code, colors, sizes } }. Trả { rows: [{ n (số dòng trong file), code, color, size, qty, err? , dup? }], ok, bad, sum }.
export function xlParse(aoa, P) {
  const by = new Map(Object.values(P || {}).map((p) => [xlFold(p.code), p])), rows = [], seen = new Map();
  let at = { code: 0, color: 1, size: 2, qty: 3 }, from = 0;
  for (let i = 0; i < Math.min(aoa.length, 15); i++) {
    const o = {}; (aoa[i] || []).forEach((c, k) => { const t = xlBare(c); for (const [f, re] of COLS) if (o[f] === undefined && re.test(t)) o[f] = k; });
    if (o.code !== undefined && o.qty !== undefined) { at = o; from = i + 1; break; }
  }
  for (let i = from; i < aoa.length; i++) {
    const L = aoa[i] || [], cell = (f) => (at[f] === undefined ? "" : String(L[at[f]] ?? "").trim());
    const r = { n: i + 1, code: cell("code"), color: cell("color"), size: cell("size"), qty: cell("qty") }, q = xlQty(at.qty === undefined ? "" : L[at.qty]);
    if (q.empty) continue; // dòng chưa điền số
    const p = by.get(xlFold(r.code)), pick = (A, v) => (A || []).find((x) => xlFold(x) === xlFold(v));
    if (!r.code) r.err = "Thiếu mã hàng";
    else if (!p) r.err = `Không có mã ${r.code}`;
    else {
      r.code = p.code; const c = pick(p.colors, r.color), tot = /^(sl tong|tong)?$/.test(xlBare(r.size)), z = tot ? "" : pick(p.sizes, r.size);
      if (c === undefined) r.err = `${r.color ? `Không có màu ${r.color}` : "Thiếu màu"}. Mã này có: ${(p.colors || []).join(", ")}`;
      else if (z === undefined) r.err = `Không có size ${r.size}. Mã này có: ${(p.sizes || []).join(", ")}`;
      else { r.color = c; r.size = z; }
    }
    if (q.bad) r.err = r.err || "Số lượng phải là số nguyên lớn hơn 0"; else r.qty = q.q;
    if (!r.err) { const k = [r.code, r.color, r.size].join("|"); if (seen.has(k)) r.dup = seen.get(k); else seen.set(k, r.n); }
    rows.push(r);
  }
  const ok = rows.filter((r) => !r.err); return { rows, ok: ok.length, bad: rows.length - ok.length, sum: ok.reduce((a, r) => a + r.qty, 0) };
}
// Gom dòng đúng thành { mã: { "Màu__Size": số } }, dòng trùng cộng dồn.
export function xlCells(rows) { const o = {}; for (const r of rows) if (!r.err) { const k = r.color + "__" + r.size, c = (o[r.code] ||= {}); c[k] = (c[k] || 0) + r.qty; } return o; }
// File mẫu: mọi mã, màu, size đang có, cột số lượng để trống.
export function xlTemplate(P) {
  const L = Object.values(P || {}).filter((p) => !p.stop).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true })).flatMap((p) => (p.colors || []).flatMap((c) => (p.sizes?.length ? p.sizes : [""]).map((z) => [p.code, c, z, ""])));
  return [["Mã hàng", "Màu", "Size", "Số lượng"], ...L];
}
