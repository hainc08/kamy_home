/*
 * Tồn đầu kỳ ghi một lần (CR-006 phần B, docs/spec/05 mục 5.4). Hàm thuần trên dữ liệu bộ nhớ: trả các bản cần ghi,
 * server.mjs ghi tất cả trong một giao dịch, hoặc không bản nào. Màn hình gọi qua POST /api/openstock (kamy-dauky.js).
 * Dòng ở settings/openstock.rows: k = p (kho chính) | b (chi nhánh) | m (NVL) | f (vải) | sx (đang ở xưởng).
 * Hàng ở xưởng là phiếu mprod op "ot": không phải giao hàng, không tiền công; mỗi dòng mang giá trị ov để giá vốn đi theo hàng.
 * np = 1: lúc lưu chưa có giá, chờ áp giá một lần.
 */
import { codeBad } from "./dupcheck.mjs";
import { dupBlock } from "./dupcheck.mjs";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (o, k) => (isObj(o) && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v, n = 200) => String(v ?? "").trim().slice(0, n);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
const r3 = (v) => Math.round(v * 1000) / 1000;
const sum = (L, f) => L.reduce((a, x) => a + f(x), 0);
class Bad extends Error { constructor(error, status = 400) { super(error); this.status = status; } }
const bad = (m, s) => { throw new Bad(m, s); };

const NO = "Bạn chưa được cấp quyền nhập tồn đầu kỳ";
// Quyền trên một dòng: hàng cần quyền nhập hàng, hàng ở xưởng cần quyền sản xuất; người của một chi nhánh chỉ đụng được chi nhánh đó.
const mayRow = (who, r) => (!who.branch || (r?.k === "b" && r.br === who.branch)) && (r?.k === "p" || r?.k === "b" ? !!who.sell : r?.k === "sx" ? !!who.make : true);
export const isOt = (d) => d?.op === "ot";
export const otRows = (db) => arr(own(db.settings, "openstock")?.rows);
// Giá vốn một cái theo màu, như pcost trong app.
const pcost = (p, color) => Math.max(0, Math.round((+p?.cost || 0) + (+own(p?.cdel, color) || 0)));
// Số xưởng đang giữ của một mã, một màu, như mHoldOf trong app.
export function holdAt(db, unit, code, color) {
  let q = 0;
  for (const d of Object.values(db.mprod || {})) {
    for (const l of d.lines || []) if (l.code === code) { if (d.from === unit && (l.c0 || l.color) === color) q -= +l.qty || 0; if (d.op !== "done" && l.to === unit && l.color === color) q += +l.qty || 0; }
    if (d.from === unit) for (const l of d.extra || []) if (l.code === code && l.color === color) q += +l.qty || 0;
  }
  return q;
}
// Hàng cắt đầu kỳ nhập trước CR-092 nằm ở tổ cắt, trong khi giao hàng cắt luôn trừ ở CUT: hàng giao rồi vẫn còn, phiếu giao tự ghi "thừa".
// Chuyển phần đó về CUT và bỏ đúng số thừa ghi nhầm (số cũ giữ ở u0, extra0). Chạy lúc khởi động, xong rồi thì trả mảng rỗng.
export function catFix(db) {
  const docs = Object.entries(db.mprod || {}), out = new Set(docs.map(([, d]) => d?.from)), cat = (u) => own(db.munits, u)?.stage === "cat" && !out.has(u), ops = [], moved = {}, D = {}, rows = otRows(db), ed = new Map(rows.map((r) => [r?.mp, +r?.ed || Infinity]));
  const k = (l) => l.code + "|" + l.color, put = (id, d) => { D[id] = d; };
  for (const [id, d] of docs) {
    if (!isOt(d) || !arr(d.lines).some((l) => cat(l.to))) continue;
    for (const l of d.lines) if (cat(l.to)) moved[k(l)] = (moved[k(l)] || 0) + (+l.qty || 0);
    put(id, { ...d, lines: d.lines.map((l) => (cat(l.to) ? { ...l, to: "CUT", u0: l.to } : l)) });
  }
  const has = {}, ev = docs.map(([id]) => [id, D[id] || db.mprod[id]]).map(([id, d]) => ({ id, d, at: Math.min(+d?.at || 0, ed.get(id) ?? Infinity), o: d?.from === "CUT" ? 1 : 0 })).sort((a, b) => a.at - b.at || a.o - b.o);
  for (const { id, d } of ev) {
    if (d?.from === "CUT") {
      const use = {}; for (const l of arr(d.lines)) { const i = k({ code: l.code, color: l.c0 || l.color }); use[i] = (use[i] || 0) + (+l.qty || 0); }
      let doi = false; const ex = arr(d.extra).map((l) => {
        const i = k(l), q = +l.qty || 0, thua = Math.min(Math.max(0, q - Math.max(0, (use[i] || 0) - Math.max(0, has[i] || 0))), Math.max(0, moved[i] || 0));
        if (thua > 0) { doi = true; moved[i] -= thua; } has[i] = (has[i] || 0) + q - thua; return { ...l, qty: q - thua };
      }).filter((l) => l.qty > 0);
      for (const i in use) has[i] = (has[i] || 0) - use[i];
      if (doi) { const { extra, ...y } = d; put(id, { ...y, ...(ex.length ? { extra: ex } : {}), extra0: extra }); }
    }
    if (d?.op !== "done" && d?.op !== "dmg") for (const l of arr(d?.lines)) if (l.to === "CUT") has[k(l)] = (has[k(l)] || 0) + (+l.qty || 0);
  }
  for (const id in D) ops.push({ kind: "set", c: "mprod", id, data: D[id] });
  if (rows.some((r) => r?.k === "sx" && cat(r.unit))) ops.push({ kind: "set", c: "settings", id: "openstock", data: { ...own(db.settings, "openstock"), rows: rows.map((r) => (r?.k === "sx" && cat(r.unit) ? { ...r, unit: "CUT", u0: r.unit } : r)) } });
  return ops;
}
// Ghi thẳng (không qua /api/openstock) mà đụng tới hàng đầu kỳ ở xưởng: phiếu và dòng phải đi cùng nhau. Trả câu báo, "" nếu được.
export function otBlock(c, prev, next) {
  if (c === "mprod" && (isOt(prev) || isOt(next))) return "Sửa, xóa tồn đầu kỳ ở màn Nhập tồn đầu kỳ";
  if (c === "settings") { const f = (d) => JSON.stringify(arr(d?.rows).filter((r) => r?.k === "sx")); if (f(prev) !== f(next)) return "Sửa, xóa tồn đầu kỳ ở màn Nhập tồn đầu kỳ"; }
  return "";
}

/* ---------- lưu ---------- */
const names = (L, what) => { // màu, size: ít nhất một, không trùng, không có dấu tách của app
  const a = arr(L).map((x) => str(x, 60)).filter(Boolean); if (!a.length) bad(`Cần ít nhất 1 ${what}`);
  if (a.some((x) => x.includes("__") || x.includes("|")) || new Set(a.map((x) => x.toLowerCase())).size < a.length) bad(`${what} bị trùng hoặc có ký tự lạ`);
  return a;
};
const price = (v) => { const n = Math.round(num(v ?? 0)); if (!(n >= 0) || n > 1e12) bad("Giá không đúng"); return n; };
function newProduct(x, who, now) {
  const code = str(x?.code, 40); if (!/^[A-Z0-9][A-Z0-9_.\-]{0,39}$/.test(code)) bad("Mã chỉ gồm chữ không dấu, số, dấu - hoặc _");
  return [code, { code, name: str(x.name), price: price(x.price), cost: price(x.cost), minStock: 0, colors: names(x.colors, "màu"), sizes: names(x.sizes, "size"), imageId: null, images: [], updatedAt: now, stock: {}, createdAt: now, by: who.uid }];
}
function newMat(x, who, now) {
  const code = str(x?.code, 40).toUpperCase(); if (!code) bad("Mã nguyên liệu không đúng"); if (codeBad(code)) bad(codeBad(code));
  const fab = !!x.fab, unit = fab ? "m" : str(x.unit, 30) || "cái", p = num(x.price ?? 0); if (!(p >= 0) || p > 1e12) bad("Giá không đúng");
  // Form tạo mã (CR-030) gửi thêm quy đổi, mức báo, định mức chung, ghi chú, ảnh; màn Nhập tồn đầu kỳ không gửi thì lấy mặc định.
  const opt = (k, d, what, ok = (n) => n >= 0) => { if (x[k] === undefined) return d; const n = num(x[k]); if (!ok(n) || n > 1e9) bad(`${what} không đúng`); return n; };
  const o = { code, name: str(x.name) || code, unit, buyUnit: fab ? unit : str(x.buyUnit, 30) || unit, per: fab ? 1 : opt("per", 1, "Số quy đổi", (n) => n > 0), price: Math.round(p * 100) / 100, stock: 0, minStock: opt("minStock", 0, "Mức báo sắp hết"), note: str(x.note, 500), at: now, by: who.uid };
  return [code, fab ? { ...o, fab: true, imgs: arr(x.imgs).filter((i) => typeof i === "string" && /^[\w./-]{1,120}$/.test(i) && !i.includes("..")).slice(0, 20), colors: names(x.colors, "màu"), norm: 0, normAuto: false, ...(num(x.fw) > 0 && num(x.fw) <= 10 ? { fw: num(x.fw) } : {}), ...(num(x.gsm) > 0 && num(x.gsm) <= 5000 ? { gsm: num(x.gsm) } : {}) } : { ...o, norm: opt("norm", 1, "Định mức"), normAuto: x.normAuto === undefined ? true : x.normAuto === true, ...(x.nvMay === undefined && x.nvHt === undefined ? {} : { nvMay: x.nvMay === true, nvHt: x.nvHt === true }) }];
}
function newUnit(x, who, now) {
  const id = str(x?.id, 40), name = str(x?.name, 80), stage = str(x?.stage, 40); if (!/^[A-Za-z0-9]{10,40}$/.test(id) || !name || !stage) bad("Xưởng chưa đủ thông tin");
  return [id, { stage, name, phone: str(x.phone, 30), note: str(x.note, 500), by: who.uid, at: now }];
}

// who: { uid, name, edit (i_edit), sell (s_in), make (m_edit), add (p_add) }. Trả { ops, done } hoặc { error, status }.
export function save(db, b, who, now = Date.now()) {
  try { return doSave(db, b, who, now); } catch (e) { if (e instanceof Bad) return { error: e.message, status: e.status }; throw e; }
}
function doSave(db, b, who, now) {
  const no = () => bad(NO, 403);
  if (!who.edit) no();
  const key = str(b.key, 40); if (!/^[A-Za-z0-9]{8,40}$/.test(key)) bad("invalid-argument");
  const old = otRows(db), pre = "ot" + key + "_";
  if (old.some((r) => String(r?.id).startsWith(pre))) return { ops: [], done: true }; // bấm lại sau khi mất mạng: đã lưu rồi
  const at = num(b.at); if (!(at > 0) || at > now + 86400000) bad("Ngày tồn đầu kỳ không đúng");
  const L = arr(b.rows); if (!L.length && !arr(b.products).length && !arr(b.mats).length) bad("Chưa điền số lượng nào"); if (L.length > 2000) bad("Nhiều dòng quá, chia ra lưu làm nhiều lần");
  // Dữ liệu sau khi ghi, dùng để kiểm và tính: bản mới tạo cũng nằm ở đây.
  const V = { products: { ...db.products }, mats: { ...db.mats }, munits: { ...db.munits }, partners: db.partners, msup: db.msup }, touched = new Map();
  const put = (c, id, data) => { V[c][id] = data; touched.set(c + "/" + id, { kind: "set", c, id, data, auto: Object.hasOwn(db[c] || {}, id) }); };
  for (const [c, list, make, ok] of [["products", b.products, newProduct, who.add], ["mats", b.mats, newMat, who.edit], ["munits", b.units, newUnit, who.make]]) for (const x of arr(list)) {
    if (!ok) no();
    const [id, d] = make(x, who, now), dup = own(V[c], id) ? `Mã ${id} đã có` : dupBlock(V, "set", c, id, undefined, d); if (dup) bad(dup, 409);
    put(c, id, d);
  }
  const by = { by: who.uid, byName: who.name }, rows = [], slips = [], slip = (c, n, data) => { const id = pre + n; slips.push({ kind: "set", c, id, data, auto: false }); return id; };
  const goods = (r, code, lines, size = true) => { // kiểm dòng hàng theo mã
    const p = own(V.products, code); if (!p) bad(`Mã ${code} không có trong kho`);
    const out = arr(lines).map((l) => {
      const color = String(l?.color ?? ""), z = String(l?.size ?? ""), qty = num(l?.qty);
      if (!(p.colors || []).includes(color)) bad(`${code} không có màu ${color || "trống"}`);
      if (size && z !== "" && !(p.sizes || []).includes(z)) bad(`${code} không có size ${z}`);
      if (!Number.isInteger(qty) || qty <= 0 || qty > 1e7) bad(`${code} ${color}: số lượng không đúng`);
      return { code, color, ...(size ? { size: z } : {}), qty };
    });
    if (!out.length) bad(`${code} chưa điền số lượng`);
    return out;
  };
  const add = (n, k, o, val, np) => rows.push({ id: pre + n, k, ...o, at, val: Math.round(val), ...(np ? { np: 1 } : {}), ...by, ed: now });
  L.forEach((r, n) => {
    if (!mayRow(who, r)) no();
    if (r?.k === "p") {
      const code = String(r.code), lines = goods(r, code, r.lines).map((l) => { const c = pcost(V.products[code], l.color); return { ...l, unit: c, cost: c }; }), stock = { ...V.products[code].stock };
      for (const l of lines) { const k = l.color + "__" + l.size; stock[k] = (+stock[k] || 0) + l.qty; }
      put("products", code, { ...V.products[code], stock, updatedAt: now });
      const mv = slip("moves", n, { type: "in", reason: "init", partner: "", note: "Tồn đầu kỳ", lines, ...by, at });
      return add(n, "p", { code, lines, mv }, sum(lines, (l) => l.qty * l.cost), lines.some((l) => !(l.cost > 0)));
    }
    if (r?.k === "b") {
      const br = own(db.branches, r.br); if (!br || br.status === "deleted") bad("Chi nhánh không còn");
      const lines = arr(r.lines).flatMap((l) => goods(r, String(l?.code), [l])).map((l) => ({ ...l, cost: pcost(V.products[l.code], l.color), unit: 0 })); if (!lines.length) bad("Chưa điền số lượng nào");
      const bm = slip("bmoves", n, { br: r.br, type: "xin", partner: "", lines, restock: null, dest: "", unit: "", note: "Tồn đầu kỳ", ...by, at, hist: [{ at: now, ...by, act: "Tạo phiếu", txt: "Tồn đầu kỳ" }] });
      return add(n, "b", { br: r.br, lines, bm }, sum(lines, (l) => l.qty * l.cost), lines.some((l) => !(l.cost > 0)));
    }
    if (r?.k === "m" || r?.k === "f") {
      const m = own(V.mats, r.mat); if (!m || !!m.fab !== (r.k === "f")) bad("Mã nguyên liệu không còn");
      let q, o, neg;
      if (r.k === "m") { q = r3(num(r.qty)); if (!q || Math.abs(q) > 1e9) bad(`${m.code}: số lượng không đúng`); neg = q < 0; o = { qty: q }; }
      else {
        // yk: nhập theo yard (CR-040), yd là số yard từng cây như trên tem, một yard bằng yk mét. Mét và số cây server tự tính.
        const yk = r.yk === undefined ? 0 : num(r.yk);
        if (r.yk !== undefined && !(yk > 0 && yk <= 10)) bad(`${m.code}: số quy đổi yard ra mét không đúng`);
        if (yk) for (const c of arr(r.cols)) {
          const L = arr(c?.yd).map((v) => r3(num(v)));
          if (!L.length || L.length > 1000 || L.some((v) => !(v > 0 && v <= 1e5)) || Math.abs(sum(L, (v) => r3(v * yk)) - num(c?.m)) > 0.01 * L.length) bad(`${m.code}: số yard các cây vải không khớp số mét`);
        }
        const cols = yk ? arr(r.cols).map((c) => { const yd = arr(c.yd).map((v) => r3(num(v))); return { color: str(c.color, 60), m: r3(sum(yd, (v) => r3(v * yk))), n: yd.length, yd }; }) : arr(r.cols).map((c) => ({ color: str(c?.color, 60), m: r3(num(c?.m)), n: Math.max(1, Math.round(+c?.n || 1)), fr: c?.fr, ...(c?.rl !== undefined ? { rl: arr(c.rl).map((v) => r3(num(v))), n: Math.max(1, arr(c.rl).length) } : {}) })); neg = cols.some((c) => c.m < 0);
        if (!cols.length || cols.some((c) => !c.m || Math.abs(c.m) > 1e7 || c.m < 0 !== neg)) bad(`${m.code}: số mét không đúng`);
        // rl: độ dài từng cây (form Tạo mã vải); không có thì app chia đều cho n cây.
        if (cols.some((c) => c.rl && (neg || !c.rl.length || c.rl.length > 1000 || c.rl.some((v) => !(v > 0)) || Math.abs(sum(c.rl, Number) - c.m) > 0.01 * c.rl.length))) bad(`${m.code}: độ dài các cây vải không khớp số mét`);
        // Bớt mét: màn hình chọn sẵn trừ ở cây nào (fr), số phải khớp nhau.
        if (neg && cols.some((c) => !isObj(c.fr) || Object.values(c.fr).some((v) => !(v > 0)) || Math.abs(sum(Object.values(c.fr), Number) + c.m) > 0.01)) bad(`${m.code}: số mét bớt không khớp các cây vải`);
        o = { cols: cols.map((c) => (neg ? { color: c.color, m: c.m, fr: c.fr } : { color: c.color, m: c.m, n: c.n, ...(c.rl ? { rl: c.rl } : {}), ...(c.yd ? { yd: c.yd } : {}) })), ...(yk ? { yk } : {}) }; q = r3(sum(cols, (c) => c.m));
      }
      if (neg && -q > (+m.stock || 0) + 1e-6) bad(`${m.code} (trừ quá số đang có)`, 409);
      const pr = neg ? lockPrice(old, m, r.mat) : +m.price || 0;
      put("mats", r.mat, { ...m, stock: r3((+m.stock || 0) + q) });
      return add(n, r.k, { mat: r.mat, ...o, price: pr, ...(neg ? { adj: true } : {}) }, q * pr, !neg && !(pr > 0));
    }
    if (r?.k === "sx") {
      const u = r.unit === "CUT" ? { stage: "cat" } : own(V.munits, r.unit); if (!u || u.status === "deleted") bad("Xưởng không còn");
      const to = u.stage === "cat" ? "CUT" : r.unit; // hàng đã cắt luôn nằm ở kho cắt nháp, phiếu giao đi trừ ở đó (CR-092)
      const per = num(r.per ?? 0); if (!Number.isInteger(per) || per < 0 || per > 1e10) bad("Giá trị một cái không đúng");
      const v = r.np ? 0 : per, code = String(r.code), G = goods(r, code, r.lines, false); if (new Set(G.map((l) => l.color)).size < G.length) bad(`${code}: màu bị lặp`);
      const mp = slip("mprod", n, { op: "ot", stage: u.stage, from: "", lines: G.map((l) => ({ ...l, to, ov: l.qty * v })), wage: 0, ot: pre + n, note: "Tồn đầu kỳ", ...by, at });
      return add(n, "sx", { unit: to, code, lines: G.map((l) => ({ ...l, cost: v })), mp }, sum(G, (l) => l.qty * v), !(v > 0));
    }
    bad("invalid-argument");
  });
  return { ops: [...touched.values(), ...slips, setRows(db, [...old, ...rows], who, now)] };
}
const setRows = (db, rows, who, now) => ({ kind: "set", c: "settings", id: "openstock", data: { ...own(db.settings, "openstock"), rows, at: now, by: who.uid, byName: who.name }, auto: false });
// Bớt tồn đầu kỳ thì trừ theo giá lúc nhập lần đầu, như otLockP trong app.
function lockPrice(rows, m, id) {
  const L = rows.filter((r) => r?.mat === id && !r.adj && (r.k === "m" ? +r.qty > 0 : arr(r.cols).some((c) => +c.m > 0))).sort((a, b) => (a.ed || 0) - (b.ed || 0));
  return L.length ? +L[0].price || 0 : +m.price || 0;
}

/* ---------- xóa một dòng ---------- */
export function remove(db, b, who, now = Date.now()) {
  if (!who.edit) return { error: NO, status: 403 };
  const rows = otRows(db), r = rows.find((x) => x?.id === b.id); if (!r) return { ops: [], done: true };
  if (!mayRow(who, r)) return { error: NO, status: 403 };
  const ops = [];
  if (r.k === "p") {
    const p = own(db.products, r.code);
    if (p) {
      const stock = { ...p.stock };
      for (const l of arr(r.lines)) { const k = l.color + "__" + l.size; if (!(k in stock) && !(p.colors || []).includes(l.color)) continue; stock[k] = (+stock[k] || 0) - (+l.qty || 0); if (stock[k] < 0) return { status: 409, error: `Không xóa được vì kho không đủ: ${r.code} ${l.color} ${l.size ? "size " + l.size : "SL tổng"} (còn ${+p.stock?.[k] || 0})` }; }
      ops.push({ kind: "set", c: "products", id: r.code, data: { ...p, stock, updatedAt: now }, auto: true });
    }
    if (own(db.moves, r.mv)) ops.push({ kind: "del", c: "moves", id: r.mv, auto: false });
  } else if (r.k === "b") { const m = own(db.bmoves, r.bm); if (m && m.status !== "deleted") ops.push({ kind: "set", c: "bmoves", id: r.bm, data: { ...m, status: "deleted", delAt: now, delBy: who.uid }, auto: false }); }
  else if (r.k === "m" || r.k === "f") { const m = own(db.mats, r.mat), q = r.k === "m" ? +r.qty || 0 : sum(arr(r.cols), (c) => +c.m || 0); if (m) ops.push({ kind: "set", c: "mats", id: r.mat, data: { ...m, stock: r3((+m.stock || 0) - q) }, auto: true }); }
  else if (r.k === "sx") {
    const gone = sum(arr(r.lines), (l) => { const q = +l.qty || 0; return Math.min(q, Math.max(0, q - holdAt(db, r.unit, l.code, l.color))); });
    if (own(db.mprod, r.mp)) { if (gone > 0) return { status: 409, error: `Hàng đã chuyển đi ${gone} cái, không xóa được` }; ops.push({ kind: "del", c: "mprod", id: r.mp, auto: false }); }
  }
  return { ops: [...ops, setRows(db, rows.filter((x) => x !== r), who, now)] };
}

/* ---------- có giá lần đầu ---------- */
// Lần mua đầu tiên của một NVL, vải (matmv) hoặc một mã hàng (moves): { id, price }. Dòng đầu kỳ chờ giá lấy giá này, không lấy giá bình quân.
export function firstBuy(db, kind, key) {
  let best = null;
  for (const [id, d] of Object.entries((kind === "mat" ? db.matmv : db.moves) || {})) {
    if (d?.status === "deleted" || (kind === "mat" ? d?.type !== "buy" : d?.type !== "in" || d.reason === "init" || d.reason === "prod")) continue;
    const L = arr(d.lines).filter((l) => (kind === "mat" ? l.mat === key && +l.price > 0 : l.code === key && +l.unit > 0) && +l.qty > 0); if (!L.length) continue;
    if (!best || (d.at || 0) < best.at) best = { id, at: d.at || 0, price: sum(L, (l) => l.qty * (kind === "mat" ? l.price : l.unit)) / sum(L, (l) => +l.qty) };
  }
  if (best) best.price = kind === "mat" && cv(own(db.mats, key)) !== 1 ? Math.round(best.price * 100) / 100 : Math.round(best.price);
  return best;
}
// Số đơn vị dùng trong một đơn vị mua, như cvOf trong app.
const cv = (m) => { const n = (x) => String(x || "").trim().toLowerCase(); return +m?.per > 0 && m.buyUnit && n(m.buyUnit) !== n(m.unit) ? +m.per : 1; };
const qtyOf = (r) => (r.k === "m" ? +r.qty || 0 : sum(arr(r.cols), (c) => +c.m || 0));
const isMat = (r) => r?.k === "m" || r?.k === "f";
const matRow = (r, price, ap) => { const { np: _, ap: _a, ...y } = r; return { ...y, price, val: Math.round(price * qtyOf(r)), ...(price > 0 ? { ap } : { np: 1 }) }; };
// Phần bớt nhập lúc chưa có giá thì tính theo cùng giá với phần đã nhập.
const fixAdj = (rows, mats) => rows.map((r) => { if (!isMat(r) || !r.adj || !mats.has(r.mat)) return r; const p = lockPrice(rows, {}, r.mat); return { ...r, price: p, val: Math.round(p * qtyOf(r)) }; });
// Đặt lại giá vốn các dòng của một dòng đầu kỳ (và phiếu gốc, để giá vốn hàng đã bán, đã chuyển đi cũng đúng). to(l) trả { cost, ap } hoặc null nếu giữ.
function costRow(db, r, to, put) {
  const lines = arr(r.lines).map((l) => { const x = to(l); if (!x) return l; const { ap: _, ...y } = l; return { ...y, cost: x.cost, ...(r.k === "p" ? { unit: x.cost } : {}), ...(x.cost > 0 && x.ap ? { ap: x.ap } : {}) }; });
  if (!lines.some((l, i) => l.cost !== r.lines[i].cost)) return null;
  const c = { p: "moves", b: "bmoves", sx: "mprod" }[r.k], id = r.mv || r.bm || r.mp, d = own(db[c], id), of = (l) => (to(l) ? lines.find((y) => y.code === l.code && y.color === l.color) : null);
  if (d) put(c, id, { ...d, lines: arr(d.lines).map((l) => { const x = of(l); return !x ? l : r.k === "sx" ? { ...l, ov: (+l.qty || 0) * x.cost } : { ...l, cost: x.cost, ...(r.k === "p" ? { unit: x.cost } : {}) }; }) });
  const { np: _, ...y } = r; return { ...y, lines, val: Math.round(sum(lines, (l) => (+l.qty || 0) * l.cost)), ...(lines.some((l) => !(l.cost > 0)) ? { np: 1 } : {}) };
}
// items: [{ id, per? }]; per chỉ dùng cho hàng ở xưởng, giá của các loại khác server tự lấy.
// force: người dùng bấm "Cập nhật theo giá hiện nay" cho dòng 0 đ lưu từ trước. Dòng đã có giá trị thì không bao giờ đổi ở đây.
// ap ghi phiếu mua đã cho giá (hoặc 1): sửa, hủy đúng phiếu đó thì giá trị đổi theo (follow).
export function reprice(db, b, who, now = Date.now()) {
  if (!who.edit) return { error: NO, status: 403 };
  const ops = new Map(), put = (c, id, data) => ops.set(c + "/" + id, { kind: "set", c, id, data, auto: true });
  const rows = otRows(db), want = new Map(arr(b.items).map((x) => [x?.id, x])), mats = new Set();
  let n = 0;
  const out = rows.map((r) => {
    const w = want.get(r?.id); if (!w || r.adj || !mayRow(who, r) || !(r.np || (b.force === true && !(+r.val > 0)))) return r;
    if (isMat(r)) { const m = own(db.mats, r.mat), p = +m?.price || 0; if (!(p > 0)) return r; const f = r.np ? firstBuy(db, "mat", r.mat) : null; n++; mats.add(r.mat); return matRow(r, f ? f.price : p, f ? f.id : 1); }
    const per = r.k === "sx" ? num(w.per) : 0; if (r.k === "sx" && !(Number.isInteger(per) && per > 0 && per <= 1e10)) return r;
    const x = costRow(db, r, (l) => {
      if (r.k === "sx") { const y = arr(r.lines).find((z) => z.color === l.color); return +y?.cost > 0 ? null : { cost: per, ap: 1 }; }
      if (+l.cost > 0) return null;
      const p = own(db.products, l.code); if (!(+p?.cost > 0)) return { cost: pcost(p, l.color), ap: 1 };
      const f = r.np && !p.costLock ? firstBuy(db, "p", l.code) : null; return { cost: pcost(f ? { ...p, cost: f.price } : p, l.color), ap: f ? f.id : 1 };
    }, put);
    if (!x) return r; n++; return x;
  });
  return n ? { ops: [...ops.values(), { ...setRows(db, fixAdj(out, mats), who, now), auto: true }], n } : { ops: [], done: true };
}
// Phiếu mua id (matmv, moves) vừa được sửa hoặc hủy; db đã là dữ liệu sau khi ghi. Nếu chính phiếu đó cho giá lần đầu thì giá trị đầu kỳ đổi theo:
// lấy lần mua đầu tiên còn lại, không còn thì về 0 đ chờ giá. Hàng tính theo định mức có NVL đó thì chờ máy đang mở tính lại.
export function follow(db, c, id, prev, who, now = Date.now()) {
  const rows = otRows(db); if (!rows.length || !prev || (c !== "matmv" && c !== "moves")) return [];
  const ops = new Map(), put = (k, x, data) => ops.set(k + "/" + x, { kind: "set", c: k, id: x, data, auto: true }), mats = new Set(); let out = rows;
  if (c === "matmv") {
    const old = { ...db, matmv: { ...db.matmv, [id]: prev } }, was = {};
    for (const mat of new Set(arr(prev.lines).map((l) => l.mat))) { const a = firstBuy(old, "mat", mat), z = firstBuy(db, "mat", mat); if (a?.id === id && (z?.price || 0) !== a.price) was[mat] = z || { price: 0 }; }
    if (!Object.keys(was).length) return [];
    const uses = (code) => arr(own(db.bom, code)?.mats).some((x) => Object.hasOwn(was, x?.mat));
    out = rows.map((r) => {
      if (isMat(r)) { if (r.adj || r.ap !== id || !Object.hasOwn(was, r.mat)) return r; mats.add(r.mat); return matRow(r, was[r.mat].price, was[r.mat].id); }
      return costRow(db, r, (l) => { const y = arr(r.lines).find((z) => z.code === l.code && z.color === l.color); return y?.ap === 1 && (r.k === "sx" || own(db.products, l.code)?.costLock) && uses(l.code) ? { cost: 0 } : null; }, put) || r;
    });
  } else out = rows.map((r) => (r.k !== "p" && r.k !== "b" ? r : costRow(db, r, (l) => {
    const y = arr(r.lines).find((z) => z.code === l.code && z.color === l.color); if (y?.ap !== id) return null;
    const f = firstBuy(db, "p", l.code); return { cost: pcost({ ...own(db.products, l.code), cost: f?.price || 0 }, l.color), ap: f?.id };
  }, put) || r));
  return out.some((r, i) => r !== rows[i]) ? [...ops.values(), { ...setRows(db, fixAdj(out, mats), who, now), auto: true }] : [];
}
// Đổi quy đổi đơn vị của NVL (1 cuộn = 5000 m): app đã đổi tồn, định mức, phiếu cũ; dòng đầu kỳ cũng phải đổi, giá trị giữ nguyên.
export function rescale(db, id, prev, next, who, now = Date.now()) {
  const f = prev && next ? cv(next) / cv(prev) : 1, rows = otRows(db); if (Math.abs(f - 1) < 1e-9 || !rows.some((r) => r?.k === "m" && r.mat === id)) return [];
  return [{ ...setRows(db, rows.map((r) => (r?.k === "m" && r.mat === id ? { ...r, qty: Math.round((+r.qty || 0) * f * 1e6) / 1e6, price: Math.round(((+r.price || 0) / f) * 1e6) / 1e6 } : r)), who, now), auto: true }];
}
// Các mã hàng bị đổi tồn: server khóa trước khi tính.
export const lockCodes = (db, b) => (b.a === "del" ? otRows(db).filter((r) => r?.id === b.id && r.k === "p").map((r) => r.code) : b.a === "save" ? arr(b.rows).filter((r) => r?.k === "p").map((r) => r.code) : []);
