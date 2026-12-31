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

/* ---------- vải, NVL, tạo mã mới từ file (CR-091) ---------- */
// Cột của từng loại file: [khóa, tên cột trong file mẫu, tên khác cũng nhận]. p hàng, f vải, m NVL.
export const XL_NEW = {
  p: [["code", "Mã hàng", /^(ma|ma sp|ma san pham|code|sku)$/], ["name", "Tên hàng", /^(ten|ten san pham|ten sp)$/], ["color", "Màu", /^(mau sac|color)$/], ["size", "Size", /^(co|kich co)$/], ["qty", "Số lượng", /^(sl|so luong ton|ton|ton kho)$/], ["cost", "Giá vốn", /^(gia nhap|von)$/], ["price", "Giá bán", /^(gia|gia le)$/]],
  f: [["code", "Mã vải", /^(ma|code)$/], ["name", "Tên vải", /^(ten)$/], ["color", "Màu", /^(mau sac|color)$/], ["qty", "Số mét", /^(met|so luong|sl|ton)$/], ["n", "Số cây", /^(cay|so cuon)$/], ["price", "Giá một mét", /^(gia|don gia)$/]],
  m: [["code", "Mã NVL", /^(ma|code)$/], ["name", "Tên NVL", /^(ten)$/], ["unit", "Đơn vị", /^(dvt|don vi tinh|don vi dung)$/], ["qty", "Số lượng", /^(sl|so luong ton|ton)$/], ["price", "Giá một đơn vị", /^(gia|don gia)$/], ["may", "Giao may", /^(may)$/], ["ht", "Giao hoàn thiện", /^(hoan thien)$/]],
};
export const XL_FILL = { f: ["code", "name", "color", "qty", "n"], m: ["code", "name", "unit", "qty"] }; // file điền tồn đầu kỳ cho mã đã có
const xlHead = (kind, keys) => (keys ? XL_NEW[kind].filter(([k]) => keys.includes(k)) : XL_NEW[kind]);
// Số có phần lẻ (mét, giá). Chữ "1.200", "1,200" là một nghìn hai; "1,5" là một rưỡi. Trống trả null, sai trả NaN.
export function xlNum(v) {
  if (v === null || v === undefined || String(v).trim() === "") return null;
  if (typeof v === "number") return v; const s = String(v).trim();
  return /^\d{1,3}([.,]\d{3})+$/.test(s) ? +s.replace(/[.,]/g, "") : /^\d{1,3}(\.\d{3})+,\d+$/.test(s) ? +s.replace(/\./g, "").replace(",", ".") : /^\d+([.,]\d+)?$/.test(s) ? +s.replace(",", ".") : NaN;
}
// Đọc các dòng thành { n: số dòng trong file, <khóa>: chữ, raw: { khóa: giá trị gốc } }. Có tiêu đề thì theo tên cột, không thì theo thứ tự file mẫu.
function xlRows(aoa, H) {
  let at = Object.fromEntries(H.map(([k], i) => [k, i])), from = 0;
  for (let i = 0; i < Math.min(aoa.length, 15); i++) {
    const o = {}; (aoa[i] || []).forEach((c, x) => { const t = xlBare(c); for (const [k, ten, re] of H) if (o[k] === undefined && (t === xlBare(ten) || re.test(t))) o[k] = x; });
    if (o.code !== undefined && Object.keys(o).length > 1) { at = o; from = i + 1; break; }
  }
  return aoa.slice(from).map((L, i) => { const raw = Object.fromEntries(H.map(([k]) => [k, at[k] === undefined ? "" : (L || [])[at[k]] ?? ""])); return { n: from + i + 1, raw, ...Object.fromEntries(H.map(([k]) => [k, String(raw[k]).trim()])) }; }).filter((r) => H.some(([k]) => r[k] !== ""));
}
const xlR3 = (v) => Math.round(v * 1000) / 1000, xlSplit = (v) => v.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
// Tạo mã mới. has(code) → true nếu mã đã có; codeBad(code) → câu báo hoặc "". Trả { rows, ok, bad, codes, body } (body gửi POST /api/openstock).
export function xlNew(aoa, kind, { has, codeBad }) {
  const rows = xlRows(aoa, xlHead(kind)), G = new Map(), seen = new Map();
  for (const r of rows) {
    r.code = r.code.toUpperCase(); if (kind === "p") r.code = r.code.replace(/\s+/g, "-");
    const fail = (m) => { r.err ||= m; }, num = (k, what, max) => { const v = xlNum(r.raw[k]); if (v !== null && !(v >= 0 && v <= max)) fail(`${what} phải là số từ 0 trở lên`); return v; };
    if (!r.code) { fail("Thiếu mã"); continue; }
    let g = G.get(r.code); if (!g) G.set(r.code, (g = { code: r.code, rows: [], name: "", colors: [], sizes: [], lines: [] })); g.rows.push(r);
    if (kind === "p" ? !/^[A-Z0-9][A-Z0-9_.\-]{0,39}$/.test(r.code) : codeBad(r.code) || r.code.length > 40) fail("Mã chỉ gồm chữ không dấu, số, dấu - hoặc _");
    else if (has(r.code)) fail(`Mã ${r.code} đã có`);
    g.name ||= r.name.slice(0, 200);
    const list = (k, what) => xlSplit(r[k]).map((x) => { if (x.includes("__") || x.includes("|") || x.length > 60) fail(`Tên ${what} có ký tự lạ hoặc quá dài`); const L = g[k + "s"], y = L.find((z) => xlFold(z) === xlFold(x)); if (y === undefined) L.push(x); return y ?? x; });
    const C = kind === "m" ? [] : list("color", "màu"), Z = kind === "p" ? list("size", "size") : [];
    if (kind !== "m" && !C.length) fail("Thiếu màu");
    for (const [k, what] of [["price", "Giá"], ...(kind === "p" ? [["cost", "Giá vốn"]] : [])]) { const v = num(k, what, 1e12); if (v === null || r.err) continue; if (g[k] !== undefined && g[k] !== v) fail(`${what} khác dòng ở trên của mã này`); else g[k] = v; }
    if (kind === "m") {
      if (g.rows.length > 1) fail(`Trùng mã với dòng ${g.rows[0].n}`);
      g.unit = r.unit.slice(0, 30) || "cái"; const tick = (v) => v !== "" && !/^(0|khong|ko|k|no)$/.test(xlBare(v)); g.nvMay = tick(r.may); g.nvHt = tick(r.ht);
      if (!g.nvMay && !g.nvHt) fail("Đánh x vào cột Giao may hoặc Giao hoàn thiện");
    }
    const q = num("qty", kind === "f" ? "Số mét" : "Số lượng", 1e7); r.q = 0; if (!q || r.err) continue;
    if (kind === "p" && !Number.isInteger(q)) { fail("Số lượng phải là số nguyên"); continue; }
    if (C.length > 1 || Z.length > 1) { fail(kind === "p" ? "Dòng có số lượng thì chỉ ghi một màu, một size" : "Dòng có số mét thì chỉ ghi một màu"); continue; }
    const n = kind === "f" ? num("n", "Số cây", 1000) : null; if (n && !Number.isInteger(n)) fail("Số cây phải là số nguyên"); if (r.err) continue;
    r.q = xlR3(q); const k = [r.code, C[0], Z[0]].join("|"); if (seen.has(k)) r.dup = seen.get(k); else seen.set(k, r.n);
    g.lines.push(kind === "p" ? { color: C[0], size: Z[0] || "", qty: q } : kind === "f" ? { color: C[0], m: r.q, n: n || 1 } : { qty: r.q });
  }
  for (const g of G.values()) {
    if (kind === "p" && !g.sizes.length) g.rows[0].err ||= "Thiếu size";
    if (g.rows.some((r) => r.err)) for (const r of g.rows) r.err ||= "Mã này có dòng khác bị sai, sửa rồi nhập cả mã"; // nhập một nửa thì lần sau báo trùng mã
  }
  const L = [...G.values()].filter((g) => !g.rows.some((r) => r.err)), pr = (v) => v || 0;
  const body = kind === "p"
    ? { products: L.map((g) => ({ code: g.code, name: g.name, price: Math.round(pr(g.price)), cost: Math.round(pr(g.cost)), colors: g.colors, sizes: g.sizes })), rows: L.filter((g) => g.lines.length).map((g) => ({ k: "p", code: g.code, lines: xlSum(g.lines) })) }
    : { mats: L.map((g) => ({ code: g.code, name: g.name || g.code, price: pr(g.price), ...(kind === "f" ? { fab: true, colors: g.colors } : { unit: g.unit, nvMay: g.nvMay, nvHt: g.nvHt }) })), rows: L.filter((g) => g.lines.length).map((g) => (kind === "f" ? { k: "f", mat: g.code, cols: g.lines } : { k: "m", mat: g.code, qty: g.lines[0].qty })) };
  const ok = rows.filter((r) => !r.err); return { rows, ok: ok.length, bad: rows.length - ok.length, codes: L.length, sum: xlR3(ok.reduce((a, r) => a + r.q, 0)), body };
}
const xlSum = (L) => { const o = {}; for (const l of L) { const k = l.color + "|" + l.size; if (o[k]) o[k].qty += l.qty; else o[k] = { ...l }; } return Object.values(o); };
// Điền tồn đầu kỳ cho vải, NVL đã có. mats: { id: { code, colors, fab } }. Trả { rows, ok, bad, sum, cells }: vải { id: { màu: { m, n } } }, NVL { id: số }.
export function xlFill(aoa, kind, mats) {
  const by = new Map(Object.entries(mats || {}).filter(([, m]) => !!m.fab === (kind === "f")).map(([id, m]) => [xlFold(m.code), { id, m }])), cells = {}, seen = new Map();
  const rows = xlRows(aoa, xlHead(kind, XL_FILL[kind])).filter((r) => r.qty !== "" && xlNum(r.raw.qty) !== 0);
  for (const r of rows) {
    const x = by.get(xlFold(r.code)), q = xlNum(r.raw.qty), n = kind === "f" ? xlNum(r.raw.n) : null; let c = "";
    if (!r.code) r.err = "Thiếu mã"; else if (!x) r.err = `Không có mã ${kind === "f" ? "vải" : "NVL"} ${r.code}`;
    else {
      r.code = x.m.code; const C = x.m.colors || [];
      if (kind === "f" && C.length) { c = C.find((y) => xlFold(y) === xlFold(r.color)); if (c === undefined) r.err = `${r.color ? `Không có màu ${r.color}` : "Thiếu màu"}. Mã này có: ${C.join(", ")}`; else r.color = c; }
      if (!(q > 0 && q <= 1e7)) r.err ||= `${kind === "f" ? "Số mét" : "Số lượng"} phải là số lớn hơn 0`;
      if (n !== null && !(Number.isInteger(n) && n >= 0 && n <= 1000)) r.err ||= "Số cây phải là số nguyên";
    }
    if (r.err) continue;
    r.q = xlR3(q); const k = x.id + "|" + c; if (seen.has(k)) r.dup = seen.get(k); else seen.set(k, r.n);
    if (kind === "m") cells[x.id] = xlR3((cells[x.id] || 0) + r.q); else { const o = ((cells[x.id] ||= {})[c] ||= { m: 0, n: 0 }); o.m = xlR3(o.m + r.q); o.n += n || 1; }
  }
  const ok = rows.filter((r) => !r.err); return { rows, ok: ok.length, bad: rows.length - ok.length, sum: xlR3(ok.reduce((a, r) => a + r.q, 0)), cells };
}
export function xlFillTpl(kind, mats) {
  const L = Object.values(mats || {}).filter((m) => !!m.fab === (kind === "f")).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true }));
  return [xlHead(kind, XL_FILL[kind]).map((h) => h[1]), ...L.flatMap((m) => (kind === "m" ? [[m.code, m.name || "", m.unit || "", ""]] : (m.colors?.length ? m.colors : [""]).map((c) => [m.code, m.name || "", c, "", ""])))];
}
export const xlNewTpl = (kind) => [XL_NEW[kind].map((h) => h[1])];
// Tờ hướng dẫn trong file mẫu, không được đọc khi nhập.
export const XL_HELP = {
  p: [["Cách điền"], ["Mỗi dòng một màu, một size. Cùng một mã thì lặp lại mã ở nhiều dòng."], ["Chưa có số lượng thì để trống, một dòng ghi được nhiều màu, nhiều size cách nhau bằng dấu phẩy."], ["Số lượng tính là tồn đầu kỳ: không tạo phiếu mua, không ghi nợ."], [], ["Ví dụ"], XL_NEW.p.map((h) => h[1]), ["AO-01", "Áo sơ mi", "Đen", "S", 20, 90000, 180000], ["AO-01", "", "Đen", "M", 15, "", ""], ["QU-05", "Quần kaki", "Be, Nâu", "28, 29, 30", "", 120000, 250000]],
  f: [["Cách điền"], ["Mỗi dòng một màu. Cùng một mã thì lặp lại mã ở nhiều dòng."], ["Số mét để trống thì chỉ tạo mã. Số cây để trống tính là 1 cây, mét chia đều cho các cây."], ["Số mét tính là tồn đầu kỳ: không tạo phiếu mua, không ghi nợ."], [], ["Ví dụ"], XL_NEW.f.map((h) => h[1]), ["KAKI-01", "Kaki dày", "Đen", 250, 3, 45000], ["KAKI-01", "", "Be", 90.5, 1, ""], ["DENIM-02", "Bò giặt", "Xanh, Đen", "", "", 60000]],
  m: [["Cách điền"], ["Mỗi dòng một mã. Đánh x vào cột Giao may, Giao hoàn thiện hoặc cả hai."], ["Số lượng để trống thì chỉ tạo mã. Số lượng tính là tồn đầu kỳ: không tạo phiếu mua, không ghi nợ."], [], ["Ví dụ"], XL_NEW.m.map((h) => h[1]), ["CUC-01", "Cúc áo 12 ly", "cái", 5000, 300, "x", ""], ["TEM-01", "Tem giá", "cái", "", 150, "", "x"]],
};
