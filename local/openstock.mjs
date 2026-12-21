/*
 * Tồn đầu kỳ ghi một lần (CR-006 phần B, docs/spec/05 mục 5.4). Hàm thuần trên dữ liệu bộ nhớ: trả các bản cần ghi,
 * server.mjs ghi tất cả trong một giao dịch, hoặc không bản nào. Màn hình gọi qua POST /api/openstock (kamy-dauky.js).
 * Dòng ở settings/openstock.rows: k = p (kho chính) | b (chi nhánh) | m (NVL) | f (vải) | sx (đang ở xưởng).
 * Hàng ở xưởng là phiếu mprod op "ot": không phải giao hàng, không tiền công; mỗi dòng mang giá trị ov để giá vốn đi theo hàng.
 * np = 1: lúc lưu chưa có giá, chờ áp giá một lần.
 */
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

export const isOt = (d) => d?.op === "ot";
export const otRows = (db) => arr(own(db.settings, "openstock")?.rows);
// Giá vốn một cái theo màu, như pcost trong app.
const pcost = (p, color) => Math.max(0, Math.round((+p?.cost || 0) + (+own(p?.cdel, color) || 0)));
// Số xưởng đang giữ của một mã, một màu, như mHoldOf trong app.
export function holdAt(db, unit, code, color) {
  let q = 0;
  for (const d of Object.values(db.mprod || {})) {
    for (const l of d.lines || []) if (l.code === code && l.color === color) { if (d.from === unit) q -= +l.qty || 0; if (d.op !== "done" && l.to === unit) q += +l.qty || 0; }
    if (d.from === unit) for (const l of d.extra || []) if (l.code === code && l.color === color) q += +l.qty || 0;
  }
  return q;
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
  const code = str(x?.code, 40).toUpperCase(); if (!code || /[\/#?]/.test(code)) bad("Mã nguyên liệu không đúng");
  const fab = !!x.fab, unit = fab ? "m" : str(x.unit, 30) || "cái", p = num(x.price ?? 0); if (!(p >= 0) || p > 1e12) bad("Giá không đúng");
  const o = { code, name: str(x.name) || code, unit, buyUnit: unit, per: 1, price: Math.round(p * 100) / 100, stock: 0, minStock: 0, note: "", at: now, by: who.uid };
  return [code, fab ? { ...o, fab: true, imgs: [], colors: names(x.colors, "màu"), norm: 0, normAuto: false } : { ...o, norm: 1, normAuto: true }];
}
function newUnit(x, who, now) {
  const id = str(x?.id, 40), name = str(x?.name, 80), stage = str(x?.stage, 40); if (!/^[A-Za-z0-9]{10,40}$/.test(id) || !name || !stage) bad("Xưởng chưa đủ thông tin");
  return [id, { stage, name, phone: str(x.phone, 30), note: "", by: who.uid, at: now }];
}

// who: { uid, name, edit (i_edit), sell (s_in), make (m_edit), add (p_add) }. Trả { ops, done } hoặc { error, status }.
export function save(db, b, who, now = Date.now()) {
  try { return doSave(db, b, who, now); } catch (e) { if (e instanceof Bad) return { error: e.message, status: e.status }; throw e; }
}
function doSave(db, b, who, now) {
  const no = () => bad("Bạn chưa được cấp quyền nhập tồn đầu kỳ", 403);
  if (!who.edit) no();
  const key = str(b.key, 40); if (!/^[A-Za-z0-9]{8,40}$/.test(key)) bad("invalid-argument");
  const old = otRows(db), pre = "ot" + key + "_";
  if (old.some((r) => String(r?.id).startsWith(pre))) return { ops: [], done: true }; // bấm lại sau khi mất mạng: đã lưu rồi
  const at = num(b.at); if (!(at > 0) || at > now + 86400000) bad("Ngày tồn đầu kỳ không đúng");
  const L = arr(b.rows); if (!L.length) bad("Chưa điền số lượng nào"); if (L.length > 2000) bad("Nhiều dòng quá, chia ra lưu làm nhiều lần");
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
    if (r?.k === "p") {
      if (!who.sell) no();
      const code = String(r.code), lines = goods(r, code, r.lines).map((l) => { const c = pcost(V.products[code], l.color); return { ...l, unit: c, cost: c }; }), stock = { ...V.products[code].stock };
      for (const l of lines) { const k = l.color + "__" + l.size; stock[k] = (+stock[k] || 0) + l.qty; }
      put("products", code, { ...V.products[code], stock, updatedAt: now });
      const mv = slip("moves", n, { type: "in", reason: "init", partner: "", note: "Tồn đầu kỳ", lines, ...by, at });
      return add(n, "p", { code, lines, mv }, sum(lines, (l) => l.qty * l.cost), lines.some((l) => !(l.cost > 0)));
    }
    if (r?.k === "b") {
      if (!who.sell) no();
      const br = own(db.branches, r.br); if (!br || br.status === "deleted") bad("Chi nhánh không còn");
      if (who.branch && who.branch !== r.br) no();
      const lines = arr(r.lines).flatMap((l) => goods(r, String(l?.code), [l])).map((l) => ({ ...l, cost: pcost(V.products[l.code], l.color), unit: 0 })); if (!lines.length) bad("Chưa điền số lượng nào");
      const bm = slip("bmoves", n, { br: r.br, type: "xin", partner: "", lines, restock: null, dest: "", unit: "", note: "Tồn đầu kỳ", ...by, at, hist: [{ at: now, ...by, act: "Tạo phiếu", txt: "Tồn đầu kỳ" }] });
      return add(n, "b", { br: r.br, lines, bm }, sum(lines, (l) => l.qty * l.cost), lines.some((l) => !(l.cost > 0)));
    }
    if (r?.k === "m" || r?.k === "f") {
      const m = own(V.mats, r.mat); if (!m || !!m.fab !== (r.k === "f")) bad("Mã nguyên liệu không còn");
      let q, o, neg;
      if (r.k === "m") { q = r3(num(r.qty)); if (!q || Math.abs(q) > 1e9) bad(`${m.code}: số lượng không đúng`); neg = q < 0; o = { qty: q }; }
      else {
        const cols = arr(r.cols).map((c) => ({ color: str(c?.color, 60), m: r3(num(c?.m)), n: Math.max(1, Math.round(+c?.n || 1)), fr: c?.fr })); neg = cols.some((c) => c.m < 0);
        if (!cols.length || cols.some((c) => !c.m || Math.abs(c.m) > 1e7 || c.m < 0 !== neg)) bad(`${m.code}: số mét không đúng`);
        // Bớt mét: màn hình chọn sẵn trừ ở cây nào (fr), số phải khớp nhau.
        if (neg && cols.some((c) => !isObj(c.fr) || Object.values(c.fr).some((v) => !(v > 0)) || Math.abs(sum(Object.values(c.fr), Number) + c.m) > 0.01)) bad(`${m.code}: số mét bớt không khớp các cây vải`);
        o = { cols: cols.map((c) => (neg ? { color: c.color, m: c.m, fr: c.fr } : { color: c.color, m: c.m, n: c.n })) }; q = r3(sum(cols, (c) => c.m));
      }
      if (neg && -q > (+m.stock || 0) + 1e-6) bad(`${m.code} (trừ quá số đang có)`, 409);
      const pr = neg ? lockPrice(old, m, r.mat) : +m.price || 0;
      put("mats", r.mat, { ...m, stock: r3((+m.stock || 0) + q) });
      return add(n, r.k, { mat: r.mat, ...o, price: pr, ...(neg ? { adj: true } : {}) }, q * pr, !neg && !(pr > 0));
    }
    if (r?.k === "sx") {
      if (!who.make) no();
      const u = own(V.munits, r.unit); if (!u || u.status === "deleted") bad("Xưởng không còn");
      const per = num(r.per ?? 0); if (!Number.isInteger(per) || per < 0 || per > 1e10) bad("Giá trị một cái không đúng");
      const v = r.np ? 0 : per, code = String(r.code), G = goods(r, code, r.lines, false); if (new Set(G.map((l) => l.color)).size < G.length) bad(`${code}: màu bị lặp`);
      const mp = slip("mprod", n, { op: "ot", stage: u.stage, from: "", lines: G.map((l) => ({ ...l, to: r.unit, ov: l.qty * v })), wage: 0, ot: pre + n, note: "Tồn đầu kỳ", ...by, at });
      return add(n, "sx", { unit: r.unit, code, lines: G.map((l) => ({ ...l, cost: v })), mp }, sum(G, (l) => l.qty * v), !(v > 0));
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
  if (!who.edit) return { error: "Bạn chưa được cấp quyền nhập tồn đầu kỳ", status: 403 };
  const rows = otRows(db), r = rows.find((x) => x?.id === b.id); if (!r) return { ops: [], done: true };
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
// items: [{ id, per? }]; per chỉ dùng cho hàng ở xưởng, giá của các loại khác server tự lấy.
// force: người dùng bấm "Cập nhật theo giá hiện nay" cho dòng 0 đ lưu từ trước. Dòng đã có giá trị thì không bao giờ đổi.
export function reprice(db, b, who, now = Date.now()) {
  if (!who.edit) return { error: "Bạn chưa được cấp quyền nhập tồn đầu kỳ", status: 403 };
  const ops = new Map(), put = (c, id, data) => ops.set(c + "/" + id, { kind: "set", c, id, data, auto: true });
  const rows = otRows(db), want = new Map(arr(b.items).map((x) => [x?.id, x]));
  let n = 0;
  const out = rows.map((r) => {
    const w = want.get(r?.id); if (!w || r.adj || !(r.np || (b.force === true && !(+r.val > 0)))) return r;
    let x, np;
    if (r.k === "m" || r.k === "f") { const p = +own(db.mats, r.mat)?.price || 0; if (!(p > 0)) return r; x = { ...r, price: p, val: Math.round(p * (r.k === "m" ? +r.qty || 0 : sum(arr(r.cols), (c) => +c.m || 0))) }; }
    else {
      const per = r.k === "sx" ? num(w.per) : 0; if (r.k === "sx" && !(Number.isInteger(per) && per > 0 && per <= 1e10)) return r;
      const lines = arr(r.lines).map((l) => (+l.cost > 0 ? l : { ...l, cost: r.k === "sx" ? per : pcost(own(db.products, l.code), l.color) })); if (!lines.some((l, i) => l.cost !== r.lines[i].cost)) return r;
      np = lines.some((l) => !(l.cost > 0));
      x = { ...r, lines: r.k === "p" ? lines.map((l) => ({ ...l, unit: l.cost })) : lines, val: Math.round(sum(lines, (l) => (+l.qty || 0) * l.cost)) };
      const c = { p: "moves", b: "bmoves", sx: "mprod" }[r.k], id = r.mv || r.bm || r.mp, d = own(db[c], id), of = (l) => lines.find((y) => y.code === l.code && y.color === l.color)?.cost || 0;
      // Phiếu gốc nhận cùng giá để giá vốn hàng đã bán, đã chuyển đi cũng đúng.
      if (d) put(c, id, { ...d, lines: arr(d.lines).map((l) => (r.k === "sx" ? (+l.ov > 0 ? l : { ...l, ov: (+l.qty || 0) * of(l) }) : +l.cost > 0 ? l : { ...l, cost: of(l), ...(r.k === "p" ? { unit: of(l) } : {}) })) });
    }
    n++; const { np: _, ...y } = x; return np ? { ...y, np: 1 } : y;
  });
  return n ? { ops: [...ops.values(), { ...setRows(db, out, who, now), auto: true }], n } : { ops: [], done: true };
}
// Các mã hàng bị đổi tồn: server khóa trước khi tính.
export const lockCodes = (db, b) => (b.a === "del" ? otRows(db).filter((r) => r?.id === b.id && r.k === "p").map((r) => r.code) : b.a === "save" ? arr(b.rows).filter((r) => r?.k === "p").map((r) => r.code) : []);
