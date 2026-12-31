/*
 * Sửa phiếu báo cắt đã lưu (CR-101). Hàm thuần.
 * Dựng một bản dữ liệu như thể phiếu chưa có (vải, NVL của phiếu đã trả lại kho), chạy đúng màn báo cắt trên bản đó (cutSnap),
 * rồi để cutDone kiểm và tính giá như một phiếu mới. Phiếu giữ nguyên mã, ngày, người lập; mọi thay đổi ghi một lần.
 */
import { cutSnap, cutDone } from "./catvai.mjs";

const r3 = (v) => Math.round(v * 1000) / 1000, chu = (v) => String(v ?? "").replace(".", ","), clone = (v) => JSON.parse(JSON.stringify(v));
const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
export const scOk = (d) => !!d && d.op === "in" && d.stage === "cat" && !d.from && !d.dc && !d.ot && (d.lines || []).length > 0 && d.lines.every((l) => l.to === "CUT");
export const scId = (pid) => "sua-" + pid;
const nguon = (x, pid) => x?.type === "use" && (x.prod === pid || x.fle?.prod === pid); // phiếu trừ vải tự động, phiếu vải thừa của phiếu cắt này

// Hàng cắt nháp đang còn của từng mã, màu (như mHoldOf của app, chỉ kho CUT)
export function scCut(mprod) {
  const H = {}, cong = (c, co, v) => { const k = c + "|" + co; H[k] = (H[k] || 0) + v; };
  for (const d of Object.values(mprod || {})) {
    for (const l of d.lines || []) { const q = +l.qty || 0; if (d.from === "CUT") cong(l.code, l.c0 || l.color, -q); if (d.op !== "done" && l.to === "CUT") cong(l.code, l.color, q); }
    if (d.from === "CUT") for (const l of d.extra || []) cong(l.code, l.color, +l.qty || 0);
  }
  return H;
}

// Phiếu cắt giả lập từ phiếu đã lưu: màn cắt mở ra với đúng cây vải, định mức, số còn lại, chia size của lần lưu trước
function phieu(d, auto) {
  const fper = {}, froll = {}, frrem = {}, flost = {};
  for (const [f, x] of Object.entries(d.fbal || {})) {
    fper[f] = Object.fromEntries(Object.entries(x.per || {}).map(([c, v]) => [c, chu(v)]));
    froll[f] = (x.rolls || []).map((r) => r.key);
    for (const r of x.rolls || []) {
      const l = own(auto?.flost?.[f], r.key); if (l) (flost[f] ||= {})[r.key] = { L: l.L, est: !!l.est };
      if (l?.rem != null) (frrem[f] ||= {})[r.key] = chu(l.rem);
      else if (x.over > 0.0005) (frrem[f] ||= {})[r.key] = chu(r3(Math.max(0, r.start - r.used))); // lần trước tự ghi số còn lại
    }
  }
  for (const [f, L] of Object.entries(d.frsel || {})) if (!froll[f]?.length) froll[f] = L;
  const cc = Object.fromEntries(Object.entries(d.fbal || {}).filter(([, x]) => x.cc).map(([f, x]) => [f, x.cc]));
  return { status: "open", at: d.at, by: d.by, byName: d.byName || "", note: d.note || "", lines: d.lines.map(({ code, color, qty }) => ({ code, color, qty })), fabs: d.fabs || Object.keys(d.fbal || {}), fper, froll, frrem, flost,
    ...(d.csz ? { csz: d.csz } : {}), ...(d.cfab ? { cfab: d.cfab } : {}), ...(Object.keys(cc).length ? { fccol: cc } : {}), hist: [] };
}

// { V: dữ liệu như chưa có phiếu, d, bo: phiếu trừ vải cũ, auto } hoặc { status, error }
export function scMo(db, pid, u) {
  const d = own(db.mprod, pid);
  if (!d) return { status: 404, error: "Phiếu này không còn" };
  if (!scOk(d)) return { status: 409, error: "Chỉ sửa được phiếu báo cắt" };
  const bo = Object.entries(db.matmv || {}).filter(([, x]) => nguon(x, pid)), auto = bo.find(([, x]) => x.auto)?.[1], mats = { ...db.mats }, matmv = { ...db.matmv }, mprod = { ...db.mprod }, id = scId(pid);
  for (const [k, x] of bo) { delete matmv[k]; for (const l of x.lines || []) if (own(mats, l.mat)) mats[l.mat] = { ...mats[l.mat], stock: r3((+mats[l.mat].stock || 0) + (+l.qty || 0)) }; }
  delete mprod[pid];
  return { id, d, bo, auto, V: { ...db, mats, matmv, mprod, cutords: { ...db.cutords, [id]: phieu(d, auto) }, cutjobs: { ...db.cutjobs, [id]: { to: u.uid, st: "doing", title: "" } } } };
}
export function scSnap(db, u, pid) { const m = scMo(db, pid, u); return m.error ? m : cutSnap(m.V, u, m.id); }

// Lưu bản sửa. b: { id: mã phiếu, rev, doc, use, bom, key }. Trả { ops, n } | { done } | { status, error }
export function scLuu(db, u, b, newId, now = Date.now()) {
  const pid = b.id, cu = own(db.mprod, pid);
  if (cu?.ek && cu.ek === b.key) return { done: true }; // gửi lại đúng gói vừa lưu
  const m = scMo(db, pid, u); if (m.error) return m;
  const r = cutDone(m.V, u, { ...b, id: m.id, pid }, newId, m.d.at || now, { khongVai: !Object.keys(m.d.fbal || {}).length }); if (r.error) return r;
  // Hàng đã giao đi từ kho cắt nháp: số cắt mới không được ít hơn
  const mp = r.ops.find((o) => o.c === "mprod").data, H = scCut({ ...m.V.mprod, [pid]: mp }), H0 = scCut(db.mprod), am = Object.entries(H).find(([k, v]) => v < 0 && v < (H0[k] || 0));
  if (am) { const [c, co] = am[0].split("|"), q = mp.lines.filter((l) => l.code === c && l.color === co).reduce((a, l) => a + l.qty, 0); return { status: 409, error: `${c} màu ${co}: hàng cắt đã giao đi, số cắt phải từ ${q - am[1]} cái trở lên. Muốn ít hơn thì xóa phiếu giao trước` }; }
  const ton = {}, ops = []; let auto = null;
  for (const o of r.ops) {
    if (o.c === "cutords" || o.c === "cutjobs" || o.c === "mprod") continue;
    if (o.c === "mats") { ton[o.id] = o.data.stock; continue; }
    if (o.c === "bom") { ops.push({ ...o, data: { ...o.data, at: now } }); continue; }
    if (o.c === "matmv") { const x = { ...o.data, by: m.d.by || u.uid, byName: m.d.byName || u.name }; if (x.auto) { auto = { ...o, id: m.bo.find(([, y]) => y.auto)?.[0] || o.id, data: x }; ops.push(auto); } else ops.push({ ...o, data: x }); continue; }
    ops.push(o);
  }
  // Phiếu trước CR-068 trừ cả NVL lúc báo cắt: giữ cách cũ, NVL tính lại theo số cái mới
  const nvl = (m.auto?.lines || []).filter((l) => !m.V.mats[l.mat]?.fab), n = {}, n0 = {};
  if (!m.d.nv) {
    delete mp.nv;
    if (nvl.length) {
      for (const l of mp.lines) n[l.code] = (n[l.code] || 0) + l.qty; for (const l of m.d.lines) n0[l.code] = (n0[l.code] || 0) + l.qty;
      const la = Object.keys(n).find((c) => !n0[c]); if (la) return { status: 422, error: `Phiếu này trừ nguyên vật liệu theo cách cũ, không thêm được mã ${la}. Lập phiếu cắt riêng cho mã đó` };
      const S0 = Object.values(n0).reduce((a, v) => a + v, 0), S = Object.values(n).reduce((a, v) => a + v, 0), byc = m.auto.bycode || {};
      if (!auto) { auto = { kind: "set", c: "matmv", id: m.bo.find(([, y]) => y.auto)[0], data: { ...clone(m.auto), lines: [], bycode: {} } }; for (const k of ["froll", "fcol", "flost", "fam"]) delete auto.data[k]; ops.push(auto); }
      for (const l of nvl) {
        const co = Object.keys(byc).some((c) => byc[c].m?.[l.mat] > 0), q = r3(co ? Object.keys(n).reduce((a, c) => a + ((+byc[c]?.m?.[l.mat] || 0) / (byc[c]?.n || n0[c] || 1)) * n[c], 0) : (l.qty / (S0 || 1)) * S);
        if (q > 0) auto.data.lines.push({ ...l, qty: q }); ton[l.mat] = r3((ton[l.mat] ?? (+m.V.mats[l.mat]?.stock || 0)) - q);
        for (const c of Object.keys(n)) if (+byc[c]?.m?.[l.mat] > 0) { const o = (auto.data.bycode[c] ||= { n: n[c], m: {} }); o.m[l.mat] = r3((byc[c].m[l.mat] / (byc[c].n || n0[c])) * n[c]); }
      }
    }
  }
  for (const [k] of m.bo) if (!ops.some((o) => o.c === "matmv" && o.id === k)) ops.push({ kind: "del", c: "matmv", id: k });
  const dung = new Set([...Object.keys(ton), ...m.bo.flatMap(([, x]) => (x.lines || []).map((l) => l.mat))]);
  for (const k of dung) { if (!own(db.mats, k)) continue; const s = ton[k] ?? m.V.mats[k].stock; if (s !== (+db.mats[k].stock || 0)) ops.push({ kind: "set", c: "mats", id: k, data: { ...db.mats[k], stock: s }, auto: true }); }
  const data = { ...mp, by: m.d.by || u.uid, byName: m.d.byName || "", at: m.d.at || now, note: mp.note || m.d.note || "", ...(b.key ? { ek: String(b.key).slice(0, 40) } : {}), editedAt: now, editedBy: u.uid, editedByName: u.name };
  const so = (L) => L.reduce((a, l) => a + (+l.qty || 0), 0), tu = so(m.d.lines), den = so(data.lines);
  ops.unshift({ kind: "set", c: "mprod", id: pid, data });
  for (const [k, c] of Object.entries(db.cutords || {})) if (c.mdoc === pid && c.status === "done") ops.push({ kind: "set", c: "cutords", id: k, data: { ...c, cut: data.lines.map(({ code, color, qty }) => ({ code, color, qty })), hist: [...(c.hist || []), { at: now, by: u.uid, byName: u.name, act: "Sửa phiếu báo cắt", txt: `${tu} → ${den} cái` }] }, auto: true });
  return { ops, tu, n: den };
}
