/*
 * Xóa tồn kho theo từng nơi, xóa dữ liệu báo cáo (CR-050): chỉ dùng lúc thử app, Admin bấm ở Cài đặt, cạnh "Xóa toàn bộ dữ liệu".
 * Bật, tắt bằng xtOn (server.mjs): tắt thì không có nút và API trả 404.
 * Hàm thuần: trả các bản cần ghi, server ghi tất cả trong một giao dịch. Phiếu do đây sinh ra có xt: 1:
 * rcBuild trong app (HTML_FIXES.xoa_thu) dọn sạch giá vốn của mã ở nơi đó với giá trị 0 đ, nên không thành lỗ.
 */
import { randomBytes } from "node:crypto";
import { branchStock } from "./transfer.mjs";

const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
const r3 = (v) => Math.round(v * 1000) / 1000;
const sum = (L, f) => L.reduce((a, x) => a + f(x), 0);
const ent = (t) => Object.entries(t || {});
const NOTE = "Xóa tồn kho (dùng thử)";

// Bản chạy thật (KAMY_ENV=production, không đặt KAMY_NOINDEX) mặc định ẩn; trang dev và máy cá nhân mặc định hiện. KAMY_XOA_THU=1 hoặc 0 để ép.
export const xtOn = (env) => { const v = String(env.KAMY_XOA_THU ?? "").trim(); return v ? v === "1" : env.KAMY_ENV !== "production" || env.KAMY_NOINDEX === "1"; };

/* ---------- đang có gì ở đâu ---------- */
// Hàng ở xưởng và kho cắt nháp CUT, như mHoldOf trong app: { nơi: { mã: { màu: số } } }
export function holds(db) {
  const H = {}, add = (u, l, v) => { if (!u || u === "KHO" || u === "LOSS" || !v) return; const a = ((H[u] ||= {})[l.code] ||= {}); a[l.color] = (a[l.color] || 0) + v; };
  for (const d of Object.values(db.mprod || {})) {
    for (const l of d.lines || []) { const q = +l.qty || 0; if (d.from) add(d.from, l.c0 ? { ...l, color: l.c0 } : l, -q); if (d.op !== "done") add(l.to, l, q); }
    if (d.from) for (const l of d.extra || []) add(d.from, l, +l.qty || 0);
  }
  return H;
}
// Hàng hỏng chờ thanh lý, như dmgPool trong app: { "mã|màu": số }
export function broken(db) {
  const o = {}, add = (l, v) => { const k = l.code + "|" + l.color; o[k] = (o[k] || 0) + v; };
  for (const d of Object.values(db.mprod || {})) {
    if (d.op === "dmg") { for (const l of d.lines || []) add(l, -(+l.qty || 0)); continue; }
    if (own(db.munits, d.from)?.stage !== "ht") continue;
    for (const l of d.lines || []) if (l.to === "LOSS") add(l, +l.qty || 0);
    for (const l of d.lost || []) add(l, -(+l.qty || 0)); // mất, không phải hỏng (CR-018)
  }
  for (const m of Object.values(db.bmoves || {})) if (m.status !== "deleted" && m.type === "back" && m.dest === "dmg") for (const l of m.lines || []) add(l, +l.qty || 0);
  return o;
}
const unkey = (k) => { const a = k.indexOf("|"), z = k.lastIndexOf("__"); return { code: k.slice(0, a), color: k.slice(a + 1, z), size: k.slice(z + 2) }; }; // khóa của branchStock: mã|màu__size
const stageOf = (db, u) => (u === "CUT" ? "cat" : own(db.munits, u)?.stage || "");
const liveBr = (db) => ent(db.branches).filter(([, b]) => b.status !== "deleted").map(([id]) => id);
const abs = (o) => sum(Object.values(o || {}), (v) => (typeof v === "object" ? abs(v) : Math.max(0, +v || 0)));

// Số đang có để hiện ở hộp chọn
export function view(db) {
  const st = {}; for (const [u, C] of ent(holds(db))) { const k = stageOf(db, u); if (k) st[k] = (st[k] || 0) + abs(C); }
  const M = Object.values(db.mats || {}).filter((m) => +m.stock);
  return {
    kho: sum(Object.values(db.products || {}), (p) => abs(p.stock)), cn: sum(liveBr(db), (b) => sum([...branchStock(db, b).values()], (q) => Math.max(0, q))), hong: abs(broken(db)), st,
    nvl: M.filter((m) => !m.fab).length, vai: r3(sum(M.filter((m) => m.fab), (m) => +m.stock)), wait: waiting(db),
  };
}
const waiting = (db) => Object.values(db.transfers || {}).filter((t) => ["wait_br", "wait_main", "x_br", "x_main"].includes(t.st)).length + Object.values(db.delis || {}).filter((d) => d.st === "wait" || d.st === "x").length;
const busyMsg = (n) => `Còn ${n} phiếu đang chuyển hoặc đang giao khách. Xác nhận hoặc hủy các phiếu đó trước rồi mới xóa được`;

// Phiếu sinh ra phải xếp sau mọi phiếu đang có (phiếu ghi theo ngày có thể mang giờ muộn hơn lúc bấm).
const after = (db, now) => { let m = now; for (const c of ["moves", "bmoves", "mprod", "matmv"]) for (const d of Object.values(db[c] || {})) if (+d.at >= m && +d.at < now + 2 * 864e5) m = +d.at + 1; return m; };
const maker = () => { const ops = [], key = randomBytes(8).toString("hex"); let n = 0; return { ops, put: (c, id, data) => ops.push({ kind: "set", c, id, data }), del: (c, id) => ops.push({ kind: "del", c, id }), id: () => `xt${key}${n++}` }; };

/* ---------- xóa số tồn ---------- */
// pick: { all } hoặc { nvl, vai, kho, cn, hong, st: [công đoạn] }. fab: kết quả fabAll (giavon.mjs). Trả { ops, what } hoặc { status, error }.
export function clear(db, pick, who, fab, now = Date.now()) {
  const all = pick?.all === true, on = (k) => all || pick?.[k] === true, st = new Set(Array.isArray(pick?.st) ? pick.st : []), W = maker(), what = [];
  if (!all && !st.size && !["nvl", "vai", "kho", "cn", "hong"].some(on)) return { status: 400, error: "Chưa chọn nơi nào" };
  const n = on("kho") || on("cn") ? waiting(db) : 0; if (n) return { status: 409, error: busyMsg(n) };
  const at = after(db, now), by = { by: who.uid, byName: who.name, at, xt: 1 };
  const mark = (k, had) => { if (had) what.push(k); };
  const mats = (isFab) => { let c = 0; for (const [id, m] of ent(db.mats)) { const q = r3(+m.stock || 0); if (!!m.fab !== isFab) continue; const R = isFab ? (fab?.[id]?.rolls || []).filter((x) => x.left > 0.0005) : [], C = isFab ? (fab?.[id]?.cols || []).filter((x) => Math.abs(x.left) > 0.0005) : []; if (!q && !R.length && !C.length) continue;
    c++; W.put("mats", id, { ...m, stock: 0 });
    W.put("matmv", W.id(), { type: "use", lines: [{ mat: id, qty: q, price: 0 }], note: NOTE, ...(isFab ? { fcol: { [id]: Object.fromEntries(C.map((x) => [x.color, x.left])) }, froll: { [id]: Object.fromEntries(R.map((x) => [x.key, x.left])) } } : {}), ...by }); } return c; };
  if (on("nvl")) mark("NVL", mats(false));
  if (on("vai")) mark("vải", mats(true));
  if (on("kho")) { let c = 0; for (const [code, p] of ent(db.products)) {
    const L = ent(p.stock).filter(([, q]) => +q).map(([k, q]) => { const i = k.lastIndexOf("__"); return { code, color: k.slice(0, i), size: k.slice(i + 2), qty: -q, unit: 0, cost: 0 }; }); if (!L.length) continue;
    c++; W.put("products", code, { ...p, stock: Object.fromEntries(Object.keys(p.stock).map((k) => [k, 0])), updatedAt: now }); W.put("moves", W.id(), { type: "adj", reason: "", partner: "", note: NOTE, lines: L, ...by }); }
    mark("hàng cửa hàng chính", c); }
  if (on("cn")) { let c = 0; for (const br of liveBr(db)) {
    const L = [...branchStock(db, br)].filter(([, q]) => q).map(([k, q]) => ({ ...unkey(k), qty: -q, unit: 0, cost: 0 })); if (!L.length) continue;
    c++; W.put("bmoves", W.id(), { br, type: "badj", partner: "", lines: L, restock: null, dest: "", unit: "", note: NOTE, hist: [{ at: now, by: who.uid, byName: who.name, act: "Tạo phiếu", txt: NOTE }], ...by }); }
    mark("hàng chi nhánh", c); }
  let sx = 0;
  for (const [u, C] of ent(holds(db))) {
    const k = stageOf(db, u); if (!all && !st.has(k)) continue;
    const L = ent(C).flatMap(([code, o]) => ent(o).filter(([, q]) => q).map(([color, q]) => ({ code, color, qty: -q, to: u, ov: 0 }))); if (!L.length) continue;
    sx++; W.put("mprod", W.id(), { op: "ot", stage: k || "cat", from: "", lines: L, wage: 0, note: NOTE, ...by });
  }
  mark(all ? "hàng ở các công đoạn" : "hàng ở công đoạn đã chọn", sx);
  if (on("hong")) { const L = ent(broken(db)).filter(([, q]) => q).map(([k, qty]) => { const i = k.indexOf("|"); return { code: k.slice(0, i), color: k.slice(i + 1), qty }; }); if (L.length) W.put("mprod", W.id(), { op: "dmg", kind: "gift", lines: L, total: 0, partner: "", note: NOTE, ...by }); mark("hàng hỏng", L.length); }
  return { ops: W.ops, what };
}

/* ---------- xóa dữ liệu báo cáo ---------- */
// Mọi phiếu, thu chi, công nợ, đơn chờ. Danh mục (mã hàng, vải, NVL, khách, NCC, xưởng, chi nhánh, đơn vị vận chuyển), nhân viên, cài đặt, giá, định mức giữ nguyên.
export const SLIPS = ["moves", "payments", "picks", "mprod", "mpay", "cutords", "ships", "matmv", "msupay", "capital", "attend", "bmoves", "transfers", "bpays", "carpay", "delis", "recons", "cutjobs", "shipjobs", "ksclose", "proofs", "logs", "notifs", "nreads"];
// Số đang có thành tồn đầu kỳ mới, giá vốn đang mang theo giữ nguyên. cost: kết quả costAll. Số âm về 0.
export function reset(db, who, fab, cost, now = Date.now()) {
  const n = waiting(db); if (n) return { status: 409, error: busyMsg(n) };
  const W = maker(), rows = [], by = { by: who.uid, byName: who.name }, at = now;
  for (const c of SLIPS) for (const id of Object.keys(db[c] || {})) W.del(c, id);
  for (const c of ["partners", "munits", "msup"]) for (const [id, d] of ent(db[c])) if (+d.nd || d.xn?.length) W.put(c, id, { ...d, nd: 0, ...(d.xn ? { xn: [] } : {}) });
  for (const [id, d] of ent(db.emps)) W.put("emps", id, { ...d, tru: {}, from: new Date(now + 7 * 36e5).toISOString().slice(0, 7) }); // nợ lương tính lại từ tháng này (CR-077)
  if (own(db.settings, "fundopen")) W.del("settings", "fundopen");
  const avg = (L) => { const q = sum(L || [], (x) => +x.q || 0); return q > 0 ? Math.max(0, Math.round(sum(L, (x) => x.q * x.c) / q)) : null; };
  const pc = (p, color) => Math.max(0, Math.round((+p.cost || 0) + (+own(p.cdel, color) || 0)));
  const valid = (code, color, size) => { const p = own(db.products, code); return !!p && (p.colors || []).includes(color) && (size === undefined || size === "" || (p.sizes || []).includes(size)); };
  const at_ = (w, code, color) => avg(cost?.S?.[w]?.[code + "|" + color]) ?? pc(db.products[code], color);
  const add = (k, o, val, zero) => rows.push({ id: W.id(), k, ...o, at, val: Math.round(val), ...(zero ? { np: 1 } : {}), ...by, ed: now });
  const worth = (L) => sum(L, (l) => l.qty * l.cost), free = (L) => L.some((l) => !(l.cost > 0));
  for (const [code, p] of ent(db.products)) {
    const L = ent(p.stock).filter(([, q]) => +q > 0).map(([k, q]) => { const i = k.lastIndexOf("__"); return { code, color: k.slice(0, i), size: k.slice(i + 2), qty: +q }; }).filter((l) => valid(code, l.color, l.size)).map((l) => { const c = at_("M", code, l.color); return { ...l, unit: c, cost: c }; });
    if (ent(p.stock).some(([, q]) => +q < 0)) W.put("products", code, { ...p, stock: Object.fromEntries(ent(p.stock).map(([k, q]) => [k, Math.max(0, +q || 0)])), updatedAt: now });
    if (!L.length) continue;
    const mv = W.id(); W.put("moves", mv, { type: "in", reason: "init", partner: "", note: "Tồn đầu kỳ", lines: L, ...by, at }); add("p", { code, lines: L, mv }, worth(L), free(L));
  }
  for (const br of liveBr(db)) {
    const L = [...branchStock(db, br)].map(([k, qty]) => ({ ...unkey(k), qty })).filter((l) => l.qty > 0 && valid(l.code, l.color, l.size)).map((l) => ({ ...l, cost: at_("B" + br, l.code, l.color), unit: 0 })); if (!L.length) continue;
    const bm = W.id(); W.put("bmoves", bm, { br, type: "xin", partner: "", lines: L, restock: null, dest: "", unit: "", note: "Tồn đầu kỳ", ...by, at, hist: [{ at: now, ...by, act: "Tạo phiếu", txt: "Tồn đầu kỳ" }] }); add("b", { br, lines: L, bm }, worth(L), free(L));
  }
  for (const [u, C] of ent(holds(db))) {
    const stage = stageOf(db, u); if (!stage) continue;
    for (const [code, o] of ent(C)) {
      const L = ent(o).filter(([c, q]) => q > 0 && valid(code, c)).map(([color, qty]) => ({ code, color, qty, cost: avg(cost?.P?.[u]?.[code + "|" + color]) ?? 0 })); if (!L.length) continue;
      const mp = W.id(), id = rows.length; add("sx", { unit: u, code, lines: L, mp }, worth(L), free(L));
      W.put("mprod", mp, { op: "ot", stage, from: "", lines: L.map(({ cost: c, ...l }) => ({ ...l, to: u, ov: l.qty * c })), wage: 0, ot: rows[id].id, note: "Tồn đầu kỳ", ...by, at });
    }
  }
  for (const [id, m] of ent(db.mats)) {
    const q = r3(+m.stock || 0), price = +m.price || 0; if (q < 0) W.put("mats", id, { ...m, stock: 0 }); if (!(q > 0)) continue;
    if (!m.fab) { add("m", { mat: id, qty: q, price }, q * price, !(price > 0)); continue; }
    const F = own(fab, id), cols = [], neg = (F?.cols || []).some((x) => x.left < -0.0005);
    if (!neg) for (const x of F?.cols || []) {
      if (!(x.left > 0.0005)) continue;
      const rl = (F.rolls || []).filter((r) => r.color === x.color && r.left > 0.0005).map((r) => r3(r.left)), rest = r3(x.left - sum(rl, (v) => v));
      if (rest < -0.01) { rl.length = 0; rl.push(r3(x.left)); } else if (rest > 0.01) rl.push(rest);
      cols.push({ color: x.color, m: r3(sum(rl, (v) => v)), n: rl.length, rl });
    }
    const L = cols.length && Math.abs(sum(cols, (c) => c.m) - q) <= 0.05 ? cols : [{ color: "", m: q, n: 1, rl: [q] }];
    add("f", { mat: id, cols: L, price }, q * price, !(price > 0));
  }
  if (rows.length || own(db.settings, "openstock")) W.put("settings", "openstock", { rows, at: now, ...by });
  return { ops: W.ops, n: sum(SLIPS, (c) => Object.keys(db[c] || {}).length) };
}
