/*
 * Nhân viên cắt hoàn thành phiếu cắt (CR-011, docs/superpowers/specs/2026-12-24-nguoi-cat-hoan-thanh-phieu-design.md). Hàm thuần.
 * Máy người cắt chạy đúng màn cắt của app trên dữ liệu không giá (cutSnap), rồi gửi cả gói một lần (cutDone).
 * Giá, tồn mới, người làm, giờ, trạng thái do server điền; công thức giá theo fabColOf, fabBalSnap, fabWriteOff của app.
 */
import crypto from "node:crypto";
import { cutMiss } from "./slipcheck.mjs";

const isO = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
const map = (o, f) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, f(v, k)]).filter(([, v]) => v !== undefined));
const r3 = (v) => Math.round(v * 1000) / 1000, r2 = (v) => Math.round(v * 100) / 100;
const qty = (v) => (typeof v === "string" ? +v.replace(",", ".") : +v) || 0;
const MONEY = /price|cost|amt|amount|val|cny|sup|rate|paid|debt/i; // trường của mã vải, NVL không gửi cho người cắt
const COL = ["color", "rolls", "m", "rl", "ma", "n", "yd"];

// Cắt âm (CR-091): settings/app.cutNeg đang bật thì phiếu cắt được ghi fbal[vải].am là số mét thiếu.
export const AM_NO = "Vải không đủ mét để cắt. Lấy thêm cây hoặc giảm số cái";
export const amOn = (db) => !!db.settings?.app?.cutNeg;
export const amBad = (d, db) => !amOn(db) && Object.values(isO(d?.fbal) ? d.fbal : {}).some((x) => +x?.am > 0);
export const job = (db, uid, id) => { const j = own(db.cutjobs, id), k = own(db.cutords, id); return j && j.to === uid && k?.status === "open" ? { j, k } : null; };

// Dữ liệu đủ để chạy màn cắt: không giá, tiền, nhà cung cấp, khách.
export function cutSnap(db, u, id) {
  const w = job(db, u.uid, id);
  if (!w) return null;
  const fab = (m) => !!db.mats?.[m]?.fab, k = w.k;
  const lines = (Array.isArray(w.j.cut) ? w.j.cut : k.lines || []).map((l) => pick(l, ["code", "color", "size", "qty"])); // j.cut: phiếu đã báo xong theo cách cũ
  const docs = {
    products: map(db.products, (p) => pick(p, ["code", "name", "colors", "sizes", "imgs", "img", "cfab", "stages", "stop", "createdAt"])),
    mats: map(db.mats, (m) => Object.fromEntries(Object.entries(m).filter(([x]) => !MONEY.test(x)))),
    matmv: map(db.matmv, (x) => (x?.lines || []).some((l) => fab(l.mat)) ? {
      ...pick(x, ["type", "auto", "prod", "loss", "froll", "flost", "fcol", "fscrap", "at"]), lines: x.lines.map((l) => pick(l, ["mat", "qty"])),
      ...(x.fab ? { fab: { ...pick(x.fab, ["factor", "unit"]), cols: (x.fab.cols || []).map((c) => pick(c, COL)) } } : {}),
    } : undefined),
    // lp -1: app luôn thấy khác nên luôn ghi định mức, server điền giá rồi mới xét có đổi không
    bom: map(db.bom, (b) => ({ lock: b.lock !== false, ...(b.vkh ? { vkh: b.vkh } : {}), ...(isO(b.cmats) ? { cmats: map(b.cmats, (L) => (Array.isArray(L) ? L.map((x) => pick(x, ["mat", "qty", "def"])) : undefined)) } : {}), mats: (b.mats || []).map((x) => ({ ...pick(x, ["mat", "qty", "def"]), ...(fab(x.mat) ? { lp: -1 } : {}) })) })),
    matskip: map(db.matskip, () => ({})),
    matgroups: map(db.matgroups, (g) => pick(g, ["name", "mats", "at"])),
    cutords: { [id]: { ...pick(k, ["note", "status", "at", "by", "byName", "fabs", "fper", "fcol", "froll", "frrem", "flost", "fccol", "cfab", "editedAt"]), ...(w.j.cut ? {} : pick(k, ["csz"])), lines, hist: [] } },
    settings: {
      ...(db.settings?.app ? { app: pick(db.settings.app, ["names", "shop", "theme", "cutNeg"]) } : {}), ...(db.settings?.stages ? { stages: db.settings.stages } : {}),
      openstock: { rows: (db.settings?.openstock?.rows || []).filter((r) => r.k === "f").map((r) => ({ ...pick(r, ["id", "k", "mat", "adj", "at", "yk"]), cols: (r.cols || []).map((c) => pick(c, [...COL, "fr"])) })) },
    },
  };
  const rev = crypto.createHash("sha1").update(JSON.stringify([docs.products, docs.mats, docs.matmv, docs.bom, docs.cutords, docs.settings.openstock])).digest("hex");
  docs.staff = { [u.uid]: { name: u.name, rv: 9, rights: { m_view: true, m_edit: true, s_pick: false, m_pay: false, m_done: false } } };
  docs.members = { [u.uid]: { name: u.name, joinedAt: 1, seenAt: Date.now() } };
  return { docs, rev, st: w.j.st };
}
export const CAT_COLLS = new Set(["products", "mats", "matmv", "bom", "matgroups", "settings"]);

/* Từng cây vải của một mã: giá và số còn, như fabRolls của app (kể cả vải tồn đầu kỳ). */
export function rolls(db, mat) {
  const R = {}, use = [];
  const buy = (id, x, cols, k, price) => cols.forEach((c, i) => (c.rl || []).forEach((q, j) => { const ma = c.ma && c.ma[j] != null ? +c.ma[j] : +q || 0; R[`${id}:${i}:${j}`] = { color: c.color || "", m0: r3(ma * k), used: 0, price: +price || 0 }; }));
  for (const [id, x] of Object.entries(db.matmv || {})) {
    const l = (x.lines || []).find((y) => y.mat === mat);
    if (x.type === "buy" && x.fab && l) buy(id, x, x.fab.cols || [], +x.fab.factor || 1, l.price);
    if (x.type === "use" && x.froll?.[mat]) use.push(x.froll[mat]);
  }
  for (const r of db.settings?.openstock?.rows || []) {
    if (r.k !== "f" || r.mat !== mat) continue;
    if (r.adj) { for (const c of r.cols || []) if (-(+c.m || 0) > 0) use.push(c.fr || {}); continue; }
    const cols = (r.cols || []).filter((c) => +c.m > 0).map((c) => { const n = Math.max(1, Math.round(+c.n || 1)), each = r3(+c.m / n); return { color: c.color, rl: Array.from({ length: n }, (_, j) => (j < n - 1 ? each : r3(+c.m - each * (n - 1)))) }; });
    buy("ot_" + r.id, r, cols, 1, r.price);
  }
  for (const u of use) for (const [k, m] of Object.entries(u)) if (own(R, k)) R[k].used += +m || 0;
  for (const o of Object.values(R)) o.left = r3(o.m0 - o.used);
  return R;
}

const bad = (status, error) => ({ status, error });
const num = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e6;
const str = (v, n = 300) => String(v ?? "").slice(0, n);
const nums = (o, okKey) => isO(o) && Object.entries(o).every(([k, v]) => okKey(k) && num(v));

// who: { uid, name }. ids: hàm sinh id. Trả { ops, text } để ghi một lần, { done: true } nếu gói này đã ghi rồi.
// khongVai: sửa phiếu cũ vốn không ghi vải thì không bắt chọn vải (CR-101).
export function cutDone(db, who, b, newId, now = Date.now(), { khongVai = false } = {}) {
  const { id, doc, pid } = b;
  const prev = own(db.cutords, id);
  if (typeof pid === "string" && pid && prev?.status === "done" && prev.mdoc === pid && prev.doneBy === who.uid) return { done: true };
  const w = job(db, who.uid, id);
  if (!w) return bad(own(db.cutjobs, id)?.to === who.uid ? 409 : 403, own(db.cutjobs, id)?.to === who.uid ? "Phiếu này đã được cắt xong hoặc đã xóa" : "Phiếu này không còn giao cho bạn");
  if (typeof pid !== "string" || !/^[\w-]{8,40}$/.test(pid) || own(db.mprod, pid) || !isO(doc) || !Array.isArray(doc.lines) || !Array.isArray(b.use) || b.use.length > 60 || !isO(b.bom || {})) return bad(400, "invalid-argument");
  if (b.rev !== cutSnap(db, who, id).rev) return bad(409, "Số vải hoặc phiếu vừa đổi ở máy khác. Xem lại số trên màn hình rồi bấm lại");
  // Số đã cắt
  const seen = new Set(), lines = [];
  for (const l of doc.lines) {
    const k = l?.code + "|" + l?.color;
    if (!own(db.products, l?.code) || typeof l.color !== "string" || !Number.isInteger(l.qty) || l.qty <= 0 || l.qty > 1e6 || l.to !== "CUT" || seen.has(k)) return bad(400, "Số đã cắt không hợp lệ, xem lại từng màu");
    seen.add(k); lines.push({ code: l.code, color: l.color, qty: l.qty, to: "CUT" });
  }
  if (!lines.length) return bad(422, "Chưa điền số lượng đã cắt");
  const csz = {};
  for (const [k, o] of Object.entries(isO(doc.csz) ? doc.csz : {})) {
    const l = lines.find((x) => x.code + "|" + x.color === k);
    if (!l || !nums(o, () => true)) return bad(400, "invalid-argument");
    if (Object.values(o).reduce((a, v) => a + v, 0) !== l.qty) return bad(422, `${l.code} màu ${l.color}: tổng các size khác số đã cắt`);
    csz[k] = o;
  }
  // Vải: mỗi mã có định mức, vải theo cây thì phải chọn cây
  const isFab = (m) => !!own(db.mats, m)?.fab, RS = {}, roll = (f) => (RS[f] ||= rolls(db, f)), codes = [...new Set(lines.map((l) => l.code))];
  const fbal = {};
  for (const [f, x] of Object.entries(isO(doc.fbal) ? doc.fbal : {})) {
    if (!isFab(f) || !nums(x?.per, (c) => !!own(db.products, c)) || !Array.isArray(x.rolls) || !["need", "pulled", "t", "left", "short", "over"].every((k) => num(x[k]))) return bad(400, "invalid-argument");
    const R = roll(f), L = [];
    for (const r of x.rolls) {
      const o = own(R, r?.key);
      if (!o || o.color !== r.color || !num(r.used) || !num(r.start) || !num(r.lost ?? 0)) return bad(400, "Cây vải không hợp lệ, chọn lại cây");
      L.push({ ...pick(r, ["key", "no", "color", "yard", "unit", "start", "used", "lost", "le", "k"]), price: o.price });
    }
    if (x.am !== undefined && !num(x.am)) return bad(400, "invalid-argument");
    if (x.am > 0 && !amOn(db)) return bad(422, AM_NO);
    const am = +x.am || 0;
    if (!L.length && !am && codes.some((c) => x.per[c] > 0) && Object.values(R).some((o) => o.left > 0.05)) return bad(422, `Chưa chọn cây vải ${db.mats[f].code} để cắt`);
    const used = L.reduce((a, r) => a + r.used, 0), mp = +db.mats[f].price || 0, at = L.length ? am : 0, pv = used + at > 0 ? (L.reduce((a, r) => a + r.used * (r.price || 0), 0) + at * mp) / (used + at) : mp;
    if (L.length || !am ? Math.abs(used + am - x.t) > 0.05 : am > x.t + 0.05) return bad(400, "Số vải đã dùng không khớp từng cây");
    const cc = map(isO(x.cc) ? x.cc : {}, (v, c) => (own(db.products, c) && Array.isArray(v) ? v.map((y) => str(y, 80)).slice(0, 60) : undefined)); // vải chỉ dùng cho vài màu của mã: giá thành tính theo đây
    fbal[f] = { code: db.mats[f].code, name: db.mats[f].name || "", per: x.per, ...pick(x, ["need", "pulled", "t", "left", "short", "over"]), ...(am ? { am } : {}), price: r2(pv || mp || 0), rolls: L, ...(Object.keys(cc).length ? { cc } : {}) };
  }
  if (!(khongVai && !Object.keys(fbal).length) && Object.values(db.mats || {}).some((m) => m.fab)) for (const c of codes) if (!Object.values(fbal).some((x) => x.per[c] > 0)) return bad(422, `Mã ${c} chưa chọn vải hoặc chưa điền định mức vải`);
  // Phiếu trừ vải, NVL
  const base = { by: who.uid, byName: who.name }, stock = {}, lp = {}, uses = [];
  let auto = null;
  for (const x of b.use) {
    if (!isO(x) || !Array.isArray(x.lines) || !x.lines.length || new Set(x.lines.map((l) => l?.mat)).size !== x.lines.length || !x.lines.every((l) => own(db.mats, l?.mat) && num(l.qty))) return bad(400, "invalid-argument");
    for (const [k, inner] of [["froll", true], ["fcol", false]]) if (x[k] !== undefined && !(isO(x[k]) && Object.entries(x[k]).every(([f, o]) => isFab(f) && x.lines.some((l) => l.mat === f) && nums(o, (key) => !inner || !!own(roll(f), key))))) return bad(400, "Cây vải không hợp lệ, chọn lại cây");
    if (x.fle) { // vải thừa: đưa đổi, bán hoặc ghi hao hụt
      const [l] = x.lines, key = x.fle.key, o = isFab(l.mat) ? own(roll(l.mat), key) : null, short = x.fle.reason === "Hao hụt khi cắt";
      if (x.lines.length !== 1 || !o || !(l.qty > 0) || (!short && x.fle.reason !== "Đưa vải đổi/bán") || !fbal[l.mat]?.rolls.some((r) => r.key === key)) return bad(400, "invalid-argument");
      const why = str(x.fle.why).trim(), cs = codes.join(", ");
      uses.push({ type: "use", lines: [{ mat: l.mat, qty: l.qty, price: o.price }], froll: { [l.mat]: { [key]: l.qty } }, fcol: { [l.mat]: { [o.color]: l.qty } }, fle: { reason: x.fle.reason, key, ...pick(x.fle, ["no"]), codes: cs, prod: pid, ...(short ? { short: true } : {}), ...(why ? { why } : {}) }, note: `Vải thừa sau cắt: ${x.fle.reason} · ${cs}`, at: now + uses.length + 1, ...base });
    } else {
      if (auto) return bad(400, "invalid-argument");
      const L = x.lines.map((l) => {
        const p = +db.mats[l.mat].price || 0;
        if (!isFab(l.mat)) return { mat: l.mat, qty: l.qty, price: p };
        let am = 0, av = 0;
        for (const [k, m] of Object.entries(x.froll?.[l.mat] || {})) { const o = roll(l.mat)[k]; if (o.price > 0) { am += m; av += m * o.price; } }
        const v = l.qty > 0 ? (av + Math.max(0, l.qty - am) * p) / l.qty : 0;
        if (v > 0) lp[l.mat] = r2(v);
        return { mat: l.mat, qty: l.qty, price: lp[l.mat] || p };
      });
      const byc = {};
      for (const [c, o] of Object.entries(isO(x.bycode) ? x.bycode : {})) { if (!own(db.products, c) || !num(o?.n) || !nums(o.m, (m) => !!own(db.mats, m))) return bad(400, "invalid-argument"); byc[c] = { n: o.n, m: o.m }; }
      const flost = {};
      for (const [f, o] of Object.entries(isO(x.flost) ? x.flost : {})) for (const [k, v] of Object.entries(isO(o) ? o : {})) if (isFab(f) && own(roll(f), k) && num(v?.L)) (flost[f] ||= {})[k] = { L: v.L, est: !!v.est, rem: num(v.rem) ? v.rem : null, at: now, by: who.uid };
      const fam = {};
      for (const [f, o] of Object.entries(isO(x.fam) ? x.fam : {})) { if (!fbal[f]?.am || !nums(o, () => true)) return bad(400, "invalid-argument"); fam[f] = o; }
      auto = { ...pick(x, ["fcol", "froll"]), ...(Object.keys(fam).length ? { fam } : {}), type: "use", auto: true, prod: pid, lines: L, bycode: byc, note: "Báo cắt hàng: " + codes.join(", "), at: now, ...base, ...(Object.keys(flost).length ? { flost } : {}) };
    }
    for (const l of x.lines) stock[l.mat] = r3((stock[l.mat] ?? (+db.mats[l.mat].stock || 0)) - l.qty);
  }
  for (const [f, x] of Object.entries(fbal)) if (x.t > 0 && !((auto?.lines.find((l) => l.mat === f)?.qty || 0) >= x.t - 0.05)) return bad(400, "Số vải trừ không khớp số đã cắt");
  // Một cây không trừ quá số còn (cây ghi "mất số" thì số thật do người cắt đo lại, có thể khác sổ)
  const took = {}, lost = (f, key) => !!auto?.flost?.[f]?.[key] || fbal[f]?.rolls.some((r) => r.key === key && r.lost > 0);
  for (const x of [auto, ...uses]) for (const [f, o] of Object.entries(x?.froll || {})) for (const [key, m] of Object.entries(o)) {
    const z = f + "|" + key; took[z] = (took[z] || 0) + m;
    if (!lost(f, key) && took[z] > roll(f)[key].left + 0.05) return bad(400, `Vải ${db.mats[f].code}: trừ quá số còn của cây, xem lại số mét`);
  }
  // Phiếu báo cắt
  const fabs = (Array.isArray(doc.fabs) ? doc.fabs : []).filter(isFab), cfab = {};
  for (const [k, a] of Object.entries(isO(doc.cfab) ? doc.cfab : {})) if (codes.includes(k.split("|")[0]) && Array.isArray(a)) { const L = a.filter((x) => isFab(x?.f)).map((x) => ({ f: x.f, fc: str(x.fc, 80) })); if (L.length) cfab[k] = L; }
  const thieu = cutMiss("mprod", { op: "in", stage: "cat", lines, cfab, fbal }, db.mats);
  if (thieu) return bad(422, `Mã ${thieu} chưa điền định mức vải (số mét cho 1 cái). Điền rồi bấm lại`);
  const fact = map(isO(doc.fact) ? doc.fact : {}, (v, f) => (isFab(f) && num(v?.plan) && num(v?.act) ? { plan: v.plan, act: v.act } : undefined));
  const fper = map(isO(doc.fper) ? doc.fper : {}, (v, f) => (isFab(f) && nums(v, (c) => !!own(db.products, c)) ? v : undefined));
  const frsel = map(isO(doc.frsel) ? doc.frsel : {}, (v, f) => (isFab(f) && Array.isArray(v) ? v.filter((k) => own(roll(f), k)) : undefined));
  const some = (k, o) => (Object.keys(o).length ? { [k]: o } : {});
  const nvl = auto?.lines.some((l) => !isFab(l.mat)); // gói chỉ có vải: NVL trừ khi giao may, giao hoàn thiện (CR-068)
  const mp = { op: "in", stage: "cat", from: "", lines, ...(nvl ? {} : { nv: {} }), note: str(doc.note, 500), ...some("csz", csz), ...some("cfab", cfab), ...some("fbal", fbal), ...(fabs.length ? { fabs, fper } : {}), ...some("frsel", frsel), ...some("fact", fact), ...base, at: now };
  const n = lines.reduce((a, l) => a + l.qty, 0), ops = [{ kind: "set", c: "mprod", id: pid, data: mp }];
  if (auto) ops.push({ kind: "set", c: "matmv", id: newId(), data: auto });
  for (const x of uses) ops.push({ kind: "set", c: "matmv", id: newId(), data: x });
  for (const [m, s] of Object.entries(stock)) ops.push({ kind: "set", c: "mats", id: m, data: { ...db.mats[m], stock: s }, auto: true });
  // Định mức vải nhớ cho mã hàng (fabBomSave): chỉ nhận mã vải và số mét, phần còn lại giữ bản đang có
  for (const [c, L] of Object.entries(b.bom || {})) {
    if (!codes.includes(c) || !Array.isArray(L)) continue;
    const F = L.filter((x) => isFab(x?.mat) && num(x.qty) && x.qty > 0).map((x) => ({ mat: x.mat, qty: x.qty, ...(lp[x.mat] ? { lp: lp[x.mat] } : {}) }));
    if (!F.length) continue;
    const b0 = own(db.bom, c) || { wage: {}, other: 0, lock: true }, old = (b0.mats || []).filter((x) => isFab(x.mat));
    if (old.length === F.length && F.every((l) => old.some((x) => x.mat === l.mat && !x.def && Math.abs(qty(x.qty) - l.qty) < 1e-6 && (+x.lp || 0) === (+l.lp || 0)))) continue;
    ops.push({ kind: "set", c: "bom", id: c, data: { ...b0, wage: b0.wage || {}, other: b0.other || 0, lock: b0.lock !== false, mats: [...F, ...(b0.mats || []).filter((x) => !isFab(x.mat))], at: now, by: who.uid } });
  }
  // Màu nào cắt từ vải nào, nhớ cho mã hàng (cfRemember)
  for (const c of codes) {
    const p = db.products[c], o = { ...(p.cfab || {}) };
    for (const [k, L] of Object.entries(cfab)) if (k.startsWith(c + "|")) o[k.slice(c.length + 1)] = L;
    if (JSON.stringify(o) !== JSON.stringify(p.cfab || {})) ops.push({ kind: "set", c: "products", id: c, data: { ...p, cfab: o }, auto: true });
  }
  const { cut: _, reportedAt: _r, ...j } = w.j;
  ops.push({ kind: "set", c: "cutords", id, data: { ...w.k, status: "done", doneAt: now, doneBy: who.uid, doneByName: who.name, cut: lines.map(({ code, color, qty }) => ({ code, color, qty })), mdoc: pid, hist: [...(w.k.hist || []), { at: now, by: who.uid, byName: who.name, act: "Báo đã cắt", txt: n + " cái" }] } });
  ops.push({ kind: "set", c: "cutjobs", id, data: { ...j, st: "doing", startedAt: j.startedAt || now, doneAt: now }, auto: true }); // phiếu báo cắt bị xóa thì phiếu mở lại, việc vẫn của người này
  return { ops, n, title: j.title };
}

// Lưu phiếu cắt mới kèm người cắt (catTo): "me" là tự cắt, không giao cho ai.
export function cutTo(to) { return typeof to === "string" && to && to !== "me" ? to : ""; }
