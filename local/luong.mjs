/*
 * Chấm công, lương nhân viên (CR-077, docs/spec/04 mục 4.3a). Hàm thuần, dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-luong.js, nên trong đây không import). Chỉ ghi qua POST /api/luong.
 * emps/<id>: { name, br, from: "YYYY-MM" tháng bắt đầu theo dõi, per: [{s, e}] các lần làm việc (ngày, trống là không giới hạn),
 *   base: [{f: "YYYY-MM", v}] lương tháng theo mốc, ot: [{f: "YYYY-MM-DD", v}] giá tăng ca riêng (v null: theo giá chung), tru: {"YYYY-MM": số} phần Trừ lần sau bấm tay trước CR-087, chỉ còn đọc }
 * settings/luong: { wd: [{f, v}] ngày công, ot: [{f, v}] giá tăng ca chung }
 * attend/<br|main>__<ngày>: { br, day, s: {id: 1} nghỉ sáng, c: {id: 1} nghỉ chiều, t: {id: số lần tăng ca} }
 * Lần trả lương là capital có eid, salm (lương của tháng nào), advs (ứng đã trừ, CR-061), trud (dư kỳ trước đã trừ; số âm là thiếu kỳ trước đã cộng). Khoản lương trước CR-077 không có eid.
 */
export const LG_CAT = "Lương nhân viên", LG_WD = 30; // ngày công mặc định (CR-087)
const VN7 = 7 * 36e5, two = (n) => String(n).padStart(2, "0"), rn = Math.round;
export const lgDay = (t) => new Date((+t || 0) + VN7).toISOString().slice(0, 10); // server chạy giờ UTC, shop ở giờ Việt Nam
export const lgAt = (day) => Date.parse(day + "T12:00:00Z") - VN7;
export const lgDim = (ym) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate();
export const lgYm = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1)); return d.getUTCFullYear() + "-" + two(d.getUTCMonth() + 1); };
export const lgDays = (ym) => Array.from({ length: lgDim(ym) }, (_, i) => ym + "-" + two(i + 1));
export const lgKey = (br, day) => (br || "main") + "__" + day;
const live = (x) => !!x && typeof x === "object" && x.status !== "deleted";
export const lgNm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && +d.slice(8) <= lgDim(d.slice(0, 7)) && d > "2015";
const isYm = (m) => typeof m === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(m);

// Giá trị theo mốc: mốc gần nhất không sau d. Trước mốc đầu thì lấy mốc đầu.
export function lgVal(L, d) { L = Array.isArray(L) ? L : []; let r = L[0]; for (const x of L) if (x.f <= d) r = x; return r ? r.v : undefined; }
// Đặt v từ mốc f tới trước mốc end (null: từ f về sau). Mốc cũ trước f giữ nguyên.
export function lgSet(L, f, end, v) {
  L = Array.isArray(L) ? L : []; if (!L.length) return [{ f: "", v }];
  const sau = end ? [{ f: end, v: lgVal(L, end) }, ...L.filter((x) => x.f > end)] : [];
  const A = [...L.filter((x) => x.f < f), { f, v }, ...sau]; return A.filter((x, i) => !i || x.v !== A[i - 1].v);
}
export const lgOn = (e, day) => (e.per || []).some((p) => (!p.s || p.s <= day) && (!p.e || p.e >= day)); // có làm việc ngày đó không
export const lgOff = (e, now) => { const p = (e.per || []).at(-1); return !!p?.e && p.e < lgDay(now) ? p.e : ""; }; // đã nghỉ làm từ ngày nào
export const lgWd = (db, ym) => +lgVal(db.settings?.luong?.wd, ym) || LG_WD;
export const lgOtv = (db, e, day) => +(lgVal(e.ot, day) ?? lgVal(db.settings?.luong?.ot, day)) || 0;
export const lgEmps = (db, br) => Object.entries(db.emps || {}).filter(([, e]) => live(e) && (e.br || "") === (br || "")).map(([id, e]) => ({ ...e, id })).sort((a, b) => a.name.localeCompare(b.name, "vi"));

const caps = (db) => Object.entries(db.capital || {}).filter(([, x]) => live(x) && x.kind === "exp" && x.cat === LG_CAT);
const mine = (e, id, x) => (x.eid ? x.eid === id : lgNm(x.emp) === lgNm(e.name) && (x.br || "") === (e.br || ""));
const sum = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
// Khoản ứng chưa trừ hết, ghi tới hết ngày to, cũ trước
export function lgAdv(db, id, to) {
  const e = db.emps[id], C = caps(db), L = [];
  for (const [k, x] of C) if (x.adv && mine(e, id, x) && lgDay(x.at) <= to) { const left = (+x.amount || 0) - C.reduce((a, [, y]) => a + (+y.advs?.[k] || 0), 0); if (left > 0) L.push({ id: k, at: +x.at || 0, amount: +x.amount || 0, left }); }
  return L.sort((a, b) => a.at - b.at);
}
// Riêng tháng ym, chưa kể dư thiếu kỳ khác và khoản ứng. C: các khoản lương của người này.
function lgGoc(db, id, ym, e, C) {
  const D = lgDays(ym), wd = lgWd(db, ym), base = +lgVal(e.base, ym) || 0, r = { ym, base, wd, dim: D.length, lam: 0, s: 0, c: 0, ot: 0, otm: 0 };
  for (const d of D) {
    if (!lgOn(e, d)) continue; r.lam++;
    const a = db.attend?.[lgKey(e.br, d)]; if (!a) continue;
    if (a.s?.[id]) r.s++; if (a.c?.[id]) r.c++;
    const n = +a.t?.[id] || 0; if (n) { r.ot += n; r.otm += n * lgOtv(db, e, d); }
  }
  r.off = (r.s + r.c) / 2; r.otm = rn(r.otm); r.truNghi = rn((r.off * base) / wd); r.theoNgay = rn((base * r.lam) / r.dim);
  r.luong = Math.max(0, r.theoNgay - r.truNghi); r.tong = r.luong + r.otm;
  const P = C.filter(([, x]) => !x.adv && lgSalm(x) === ym).map(([k, x]) => ({ id: k, at: x.at, paidAt: x.paidAt || x.at, amount: +x.amount || 0, ung: sum(x.advs), trud: +x.trud || 0, method: x.method, by: x.paidByName || x.byName || "", cu: !x.eid, no: x.paid === false }));
  r.pays = P.sort((a, b) => a.paidAt - b.paidAt); r.cu = P.some((x) => x.cu); // tháng đã ghi lương theo cách cũ: coi là xong, không so lại
  r.da = P.reduce((a, x) => a + x.amount + x.ung + x.trud, 0) - (+e.tru?.[ym] || 0);
  r.con = r.cu ? 0 : r.tong - r.da; return r;
}
const lgSalm = (x) => x.salm || lgDay(x.at).slice(0, 7), cua = (db, id, e) => caps(db).filter(([, x]) => mine(e, id, x));
/* Số dư (dương) hay thiếu (âm) còn mang sang của các tháng đã trả lương, trừ tháng bo (CR-087). Luôn tính lại từ các khoản đã trả và lương đúng
 * của từng tháng, không lưu số riêng: chấm công sửa lúc nào, hủy lần trả nào thì tổng tiền đưa cho một người vẫn bằng tổng lương của họ. */
function lgMang(db, id, e, C, bo) {
  let v = sum(e.tru); const M = new Set(); for (const [, x] of C) if (x.eid) { v -= +x.trud || 0; if (!x.adv) M.add(lgSalm(x)); }
  M.delete(bo); for (const m of M) v -= lgGoc(db, id, m, e, C).con; return v || 0;
}
/* Lương một người một tháng. end: tính thử như nghỉ việc ngày đó.
 * tong = lương theo ngày làm − ngày nghỉ + tăng ca. con = tong − đã trả của tháng. du = dư (+), thiếu (−) các tháng khác mang sang. tra = tiền phải đưa sau khi bù du và trừ khoản ứng.
 * Tháng đã trả mà con khác 0: sai = phần chưa bù (dương: thiếu, âm: dư), tự vào lần trả sau; sang = phần đã bù ở lần trả khác. */
export function lgMonth(db, id, ym, end) {
  let e = db.emps[id]; if (end) e = { ...e, per: e.per.map((p, i) => (i === e.per.length - 1 ? { ...p, e: end } : p)) };
  const C = cua(db, id, e), r = lgGoc(db, id, ym, e, C), cuoi = ym + "-" + r.dim, tra = r.pays.length > 0;
  r.adv = lgAdv(db, id, end && end < cuoi ? end : cuoi); r.ung = r.adv.reduce((a, x) => a + x.left, 0); r.du = lgMang(db, id, e, C, ym);
  r.sai = !tra || r.cu ? 0 : r.con > 0 ? Math.min(r.con, Math.max(0, r.con - r.du)) : Math.max(r.con, Math.min(0, r.con - r.du)); r.sang = tra && !r.cu ? r.con - r.sai : 0;
  let m = Math.max(0, r.con); r.trud = r.du > 0 ? Math.min(m, r.du) : m && !tra ? r.du : 0; m -= r.trud; r.advs = {}; // thiếu kỳ trước chỉ cộng vào lần trả đầu của một tháng
  for (const a of r.adv) { const v = Math.min(m, a.left); if (v > 0) { r.advs[a.id] = v; m -= v; } }
  r.trUng = sum(r.advs); r.tra = m; r.hien = r.con - r.du - r.ung; // hien âm: ứng, trả dư nhiều hơn lương, để lại kỳ sau
  r.lech = r.sai !== 0; r.phai = tra ? r.sai > 0 : r.con > 0; // phai: còn trả được ở tháng này
  r.st = !r.lam && !tra ? "none" : r.cu ? "cu" : r.lech ? "lech" : tra ? "xong" : r.tong > 0 ? "cho" : "none";
  return r;
}
const lgThang = (e, now) => { const cur = lgDay(now).slice(0, 7), L = []; for (let m = e.from || cur; m <= cur && L.length < 120; m = lgYm(m, 1)) L.push(m); return L; }; // từ tháng bắt đầu theo dõi tới tháng này
// Các tháng trước tháng này còn chưa trả lương. Tháng đã trả mà lệch thì tự mang sang, không nằm ở đây.
export function lgNo(db, id, now) {
  const e = db.emps[id], C = cua(db, id, e), cur = lgDay(now).slice(0, 7);
  return lgThang(e, now).filter((m) => m < cur).map((m) => lgGoc(db, id, m, e, C)).filter((r) => !r.pays.length && r.con > 0);
}
/* Các tháng trong kỳ báo cáo f..t chưa trả đủ lương cho mọi người trong bảng (CR-087): lãi của tháng đó còn là tạm tính. Tính tháng có ngày mồng 1 nằm trong kỳ.
 * brs: danh sách nơi, trống là mọi nơi. Trả [{ ym, n: số người, br: các nơi }]. */
export function lgChua(db, brs, f, t, now) {
  const M = {};
  for (const [id, e] of Object.entries(db.emps || {})) {
    const br = e?.br || ""; if (!live(e) || (br && !live(db.branches?.[br])) || (brs && !brs.includes(br))) continue; const C = cua(db, id, e);
    for (const m of lgThang(e, now)) { const d = Date.parse(m + "-01T00:00:00Z") - VN7; if (d < f || d > t) continue; const r = lgGoc(db, id, m, e, C); if (r.pays.length || !(r.con > 0)) continue; const o = (M[m] ||= { ym: m, n: 0, br: [] }); o.n++; if (!o.br.includes(br)) o.br.push(br); }
  }
  return Object.values(M).sort((a, b) => (a.ym < b.ym ? -1 : 1)).map((o) => ({ ...o, br: o.br.sort() }));
}
/* Nghỉ việc sau ngày d: các lần phải trả để hết lương, kể cả phần thiếu của tháng đã chốt. t: tổng tiền, hien: số âm là còn ứng, trả dư chưa trừ hết. */
export function lgOffL(db, id, d, now) {
  const e = db.emps[id], W = { ...db, capital: { ...db.capital }, emps: { ...db.emps, [id]: { ...e, per: e.per.map((p, i, A) => (i === A.length - 1 ? { ...p, e: d } : p)) } } }, cur = lgDay(now).slice(0, 7), L = []; let t = 0;
  const ghi = (r) => { L.push(r); t += r.tra; W.capital["_" + L.length] = { kind: "exp", cat: LG_CAT, eid: id, emp: e.name, salm: r.ym, amount: r.tra, advs: r.advs, trud: r.trud, at: now }; };
  for (const m of [...lgNo(W, id, now).map((r) => r.ym), cur]) { const r = lgMonth(W, id, m); if (!r.pays.length && r.con > 0) ghi(r); }
  let r = lgMonth(W, id, cur); const thieu = r.con - r.du;
  if (thieu > 0) { let m = thieu; const advs = {}; for (const a of r.adv) { const v = Math.min(m, a.left); if (v > 0) { advs[a.id] = v; m -= v; } } ghi({ ...lgMonth(W, id, d.slice(0, 7)), tra: m, trud: -thieu, advs, trUng: sum(advs) }); r = lgMonth(W, id, cur); }
  return { L, t, hien: Math.min(0, r.con - r.du) - r.ung };
}
// Ai nghỉ, ai tăng ca trong một ngày ở một nơi
export function lgToday(db, br, day) {
  const a = db.attend?.[lgKey(br, day)] || {}, ten = (i) => db.emps?.[i]?.name, ids = [...new Set([...Object.keys(a.s || {}), ...Object.keys(a.c || {})])].filter(ten), ab = (x, y) => x.name.localeCompare(y.name, "vi");
  return { at: +a.at || 0, nghi: ids.map((i) => ({ id: i, name: ten(i), k: a.s?.[i] && a.c?.[i] ? "d" : a.s?.[i] ? "s" : "c" })).sort(ab), tang: Object.entries(a.t || {}).filter(([i, n]) => +n > 0 && ten(i)).map(([i, n]) => ({ id: i, name: ten(i), n: +n })).sort(ab) };
}

/* ---------- ghi (server) ---------- */
const bad = (error, status = 422) => ({ status, error }), num = (v) => typeof v === "number" && Number.isFinite(v);
const money = (v) => num(v) && Number.isInteger(v) && v >= 0 && v <= 1e10, vnd = (n) => rn(n).toLocaleString("vi-VN") + " đ", thg = (m) => m.slice(5) + "/" + m.slice(0, 4);
export const LG_GOC = "Lương, khoản trả lương chỉ ghi và hủy ở màn Lương nhân viên";
export const lgBlock = (c, a, b) => (c === "capital" && [a, b].some((x) => x?.eid && !x.adv && x.cat === LG_CAT) ? LG_GOC : ""); // khoản trả lương không sửa, xóa, khôi phục thẳng
/* b: { a: việc, ... }. who: { uid, name, cong: được chấm công, luong: được ghi lương, place: nơi được chấm ("*" là mọi nơi) }.
 * Trả { ops, need: cần mật mã và lý do } hoặc { status, error }. */
export function lgStep(db, b, who, now, nid) {
  const today = lgDay(now), cur = today.slice(0, 7), by = { by: who.uid, byName: who.name }, br = typeof b.br === "string" ? b.br : "";
  const set = (c, id, data) => ({ kind: "set", c, id, data }), okBr = (x) => !x || live(db.branches?.[x]);
  if (b.a === "mark") {
    if (!who.cong) return bad("Bạn chưa được cấp quyền Chấm công", 403);
    if (who.place !== "*" && who.place !== br) return bad("Chỉ chấm công được cho nơi mình", 403);
    if (!isDay(b.day) || !okBr(br) || !Array.isArray(b.ch) || !b.ch.length || b.ch.length > 1500) return bad("invalid-argument", 400);
    if (b.day > lgYm(cur, 1) + "-31") return bad("Chỉ chấm trước được tới hết tháng sau");
    const id = lgKey(br, b.day), old = db.attend?.[id] || {}, d = { br, day: b.day, s: { ...old.s }, c: { ...old.c }, t: { ...old.t } }; let need = false, doi = 0;
    for (const x of b.ch) {
      const e = db.emps?.[x?.e]; if (!live(e) || (e.br || "") !== br || !["s", "c", "t"].includes(x.k)) return bad("Nhân viên này không còn trong danh sách, tải lại trang", 409);
      const v = +x.v || 0; if (!Number.isInteger(v) || v < 0 || v > (x.k === "t" ? 9 : 1)) return bad(x.k === "t" ? "Số lần tăng ca từ 0 tới 9" : "invalid-argument");
      if (v && !lgOn(e, b.day)) return bad(`${e.name} không làm việc ngày ${b.day.split("-").reverse().join("/")}`);
      const cu = +d[x.k][x.e] || 0; if (cu === v) continue; doi++; if (cu && b.day < today) need = true; // sửa cái đã chấm của ngày cũ
      if (v) d[x.k][x.e] = v; else delete d[x.k][x.e];
    }
    return doi ? { ops: [set("attend", id, { ...d, at: now, ...by })], need } : { ops: [] };
  }
  if (!who.luong) return bad("Bạn chưa được cấp quyền ghi chi phí, lương", 403);
  const cfg = db.settings?.luong || {}, putCfg = (o) => [set("settings", "luong", { ...cfg, ...o, at: now, ...by })];
  if (b.a === "wd") {
    if (!isYm(b.ym) || !Number.isInteger(b.v) || b.v < 1 || b.v > 31) return bad("Ngày công từ 1 tới 31");
    return { ops: putCfg({ wd: lgSet(cfg.wd?.length ? cfg.wd : [{ f: "", v: LG_WD }], b.ym, null, b.v) }), need: true };
  }
  if (b.a === "ot") { // mode: now từ hôm nay | month cả tháng đang xem | next từ tháng sau
    const rieng = b.emp !== undefined, e = rieng ? db.emps?.[b.emp] : null; if (rieng && !live(e)) return bad("Không tìm thấy nhân viên", 404);
    if (!(money(b.v) || (rieng && b.v === null)) || !["now", "month", "next"].includes(b.mode) || !isYm(b.ym)) return bad("Nhập giá tăng ca");
    let L = rieng ? e.ot : cfg.ot; const need = !!L?.length; if (rieng && !need) L = [{ f: "", v: null }];
    const [f, end] = b.mode === "now" ? [today, null] : b.mode === "next" ? [lgYm(cur, 1) + "-01", null] : [b.ym + "-01", b.ym < cur ? lgYm(b.ym, 1) + "-01" : null], M = lgSet(L, f, end, b.v);
    return { ops: rieng ? [set("emps", b.emp, { ...e, ot: M, at: now, ...by })] : putCfg({ ot: M }), need };
  }
  if (b.a === "add") {
    const name = String(b.name || "").normalize("NFC").replace(/\s+/g, " ").trim(); if (!name || name.length > 60) return bad("Ghi tên nhân viên, tối đa 60 ký tự");
    if (!money(b.base) || !(b.base > 0)) return bad("Nhập lương tháng"); if (b.start && !isDay(b.start)) return bad("Ngày vào làm chưa đúng"); if (!okBr(br)) return bad("Chi nhánh này không còn", 409);
    if (lgEmps(db, br).some((e) => lgNm(e.name) === lgNm(name))) return bad(`Đã có nhân viên tên ${name} ở nơi này. Người đã nghỉ thì bấm Đi làm lại; trùng tên thì thêm chữ để phân biệt`, 409);
    return { ops: [set("emps", nid, { name, br, base: [{ f: "", v: b.base }], per: [{ s: b.start || "", e: "" }], from: b.start && b.start.slice(0, 7) < cur ? b.start.slice(0, 7) : cur, createdAt: now, at: now, ...by })], id: nid };
  }
  if (b.a === "unpay" || b.a === "cu") {
    const x = db.capital?.[b.cap]; if (!live(x) || x.cat !== LG_CAT || x.adv) return bad("Lần trả này không còn, tải lại trang", 404);
    if (b.a === "cu") { if (x.eid) return bad("invalid-argument", 400); const m = x.salm || lgDay(x.at).slice(0, 7); return { ops: [set("capital", b.cap, { ...x, salm: lgYm(m, -1) })], need: true }; }
    if (!x.eid) return bad("Khoản lương ghi theo cách cũ: hủy hoặc xóa ở Vốn, khoản chi");
    return { ops: [{ kind: "del", c: "capital", id: b.cap }, set("logs", nid, { kind: "capital", title: `Hủy trả lương ${x.emp} tháng ${thg(x.salm)}`, detail: vnd(x.amount), data: { ...x, id: b.cap }, at: now, ...by })], need: true };
  }
  const e = db.emps?.[b.emp]; if (!live(e)) return bad("Không tìm thấy nhân viên, tải lại trang", 404);
  const put = (o) => set("emps", b.emp, { ...e, ...o, at: now, ...by });
  const M = b.method === "transfer" ? "transfer" : "cash", payDay = b.day2 || (["pay", "adv"].includes(b.a) ? b.day : "") || today, when = payDay === today ? now : isDay(payDay) ? lgAt(payDay) : 0;
  const tra = (r, id, note) => { // một lần trả lương
    const end = lgDays(r.ym).at(-1), at = r.ym === cur || lgDay(when).slice(0, 7) <= r.ym ? when : lgAt(end), them = r.pays.length > 0;
    const chu = `${them ? "Trả thêm lương" : "Lương"} ${e.name} tháng ${thg(r.ym)}` + (them ? "" : ` (lương tháng ${vnd(r.base)}${r.lam < r.dim ? `, làm ${r.lam}/${r.dim} ngày` : ""}${r.off ? `, nghỉ ${String(r.off).replace(".", ",")} ngày` : ""}${r.ot ? `, tăng ca ${r.ot} lần ${vnd(r.otm)}` : ""})`) + (r.trUng ? `, đã ứng ${vnd(r.trUng)}` : "") + (r.trud > 0 ? `, trừ trả dư kỳ trước ${vnd(r.trud)}` : r.trud ? `, cộng trả thiếu kỳ trước ${vnd(-r.trud)}` : "") + (note ? " · " + note : "");
    return set("capital", id, { kind: "exp", ...(e.br ? { br: e.br } : {}), cat: LG_CAT, amount: r.tra, method: M, note: chu.slice(0, 300), at, paid: true, paidAt: when, paidBy: who.uid, paidByName: who.name, emp: e.name, eid: b.emp, salm: r.ym, salBase: r.base, offDays: r.off, workDays: r.wd, lamDays: r.lam, otN: r.ot, otM: r.otm, ...(r.trUng ? { advs: r.advs } : {}), ...(r.trud ? { trud: r.trud } : {}), ...by });
  };
  if (["pay", "off", "adv"].includes(b.a) && (!when || payDay > today)) return bad("Ngày trả chưa đúng, không chọn ngày sau hôm nay");
  const note = String(b.note || "").trim().slice(0, 120);
  switch (b.a) {
    case "edit": {
      const o = {}; let need = false;
      if (b.name !== undefined) {
        const n = String(b.name).normalize("NFC").replace(/\s+/g, " ").trim(); if (!n || n.length > 60) return bad("Ghi tên nhân viên, tối đa 60 ký tự");
        if (n !== e.name) { if (lgEmps(db, e.br).some((x) => x.id !== b.emp && lgNm(x.name) === lgNm(n))) return bad(`Đã có nhân viên tên ${n} ở nơi này`, 409); o.name = n; need = true; }
      }
      if (b.base !== undefined) { if (!money(b.base) || !isYm(b.ym)) return bad("Nhập lương tháng"); const cu = +lgVal(e.base, b.ym) || 0; if (cu !== b.base) { o.base = lgSet(e.base, b.ym, null, b.base); if (cu) need = true; } }
      if (b.start !== undefined && (b.start || "") !== (e.per.at(-1).s || "")) {
        if (b.start && !isDay(b.start)) return bad("Ngày vào làm chưa đúng"); const p = e.per.at(-1), tr = e.per.at(-2); if (b.start && p.e && b.start > p.e) return bad("Ngày vào làm sau ngày nghỉ việc"); if (tr && (!b.start || b.start <= tr.e)) return bad("Ngày vào làm lại phải sau lần nghỉ trước");
        o.per = [...e.per.slice(0, -1), { ...p, s: b.start || "" }]; need = true; if (b.start && b.start.slice(0, 7) < (e.from || cur)) o.from = b.start.slice(0, 7);
      }
      if (!Object.keys(o).length) return { ops: [] };
      return { need, ops: [put(o), ...(o.name ? caps(db).filter(([, x]) => mine(e, b.emp, x)).map(([k, x]) => ({ ...set("capital", k, { ...x, emp: o.name }), auto: true })) : [])] };
    }
    case "pay": {
      if (!isYm(b.ym) || b.ym > cur) return bad("Chưa tới tháng này, chưa trả lương được");
      if (typeof b.id !== "string" || !/^[\w-]{6,60}$/.test(b.id)) return bad("invalid-argument", 400);
      const cu = db.capital?.[b.id]; if (cu) return cu.eid === b.emp && cu.salm === b.ym ? { ops: [], done: true } : bad("Lần trả này đã có, tải lại trang", 409);
      const r = lgMonth(db, b.emp, b.ym); if (r.cu) return bad("Tháng này đã ghi lương theo cách cũ", 409); if (!r.phai) return bad(r.pays.length ? "Tháng này đã trả đủ lương" : "Tháng này chưa có lương để trả", 409);
      if (b.want !== r.tra) return bad(`Số phải trả vừa đổi, nay là ${vnd(r.tra)}. Xem lại rồi bấm trả`, 409);
      return { ops: [tra(r, b.id, note)] };
    }
    case "adv": {
      if (!money(b.amount) || !(b.amount > 0)) return bad("Nhập số tiền ứng"); if (typeof b.id !== "string" || !/^[\w-]{6,60}$/.test(b.id)) return bad("invalid-argument", 400);
      const cu = db.capital?.[b.id]; if (cu) return cu.eid === b.emp && cu.adv ? { ops: [], done: true } : bad("Khoản này đã có, tải lại trang", 409);
      return { ops: [set("capital", b.id, { kind: "exp", ...(e.br ? { br: e.br } : {}), cat: LG_CAT, amount: b.amount, method: M, note: ("Ứng lương " + e.name + (note ? " · " + note : "")).slice(0, 300), at: when, paid: true, paidAt: when, paidBy: who.uid, paidByName: who.name, emp: e.name, eid: b.emp, adv: 1, ...by })] };
    }
    case "off": { // cho nghỉ làm: phải trả hết lương tới ngày nghỉ
      if (!isDay(b.day) || b.day > today) return bad("Chọn ngày nghỉ việc, không sau hôm nay"); const p = e.per.at(-1); if (p.e) return bad(`${e.name} đã nghỉ làm`, 409); if (p.s && b.day < p.s) return bad("Ngày nghỉ việc trước ngày vào làm");
      const { L, t: tong } = lgOffL(db, b.emp, b.day, now), ops = [put({ per: [...e.per.slice(0, -1), { ...p, e: b.day }] }), ...L.map((r, i) => tra(r, nid + "-" + i, note))];
      if (L.length && !b.pay) return bad(`Còn lương chưa trả: ${[...new Set(L.map((r) => "tháng " + thg(r.ym)))].join(", ")}, tổng ${vnd(tong)}. Trả xong mới cho nghỉ làm được`, 409);
      if (L.length && b.want !== tong) return bad(`Số phải trả là ${vnd(tong)}. Xem lại rồi bấm`, 409);
      return { ops, need: false };
    }
    case "back": {
      const p = e.per.at(-1); if (!p.e) return { ops: [] }; if (!isDay(b.day) || b.day <= p.e) return bad("Ngày đi làm lại phải sau ngày nghỉ việc");
      return { ops: [put({ per: Date.parse(b.day) - Date.parse(p.e) === 864e5 ? [...e.per.slice(0, -1), { ...p, e: "" }] : [...e.per, { s: b.day, e: "" }] })] };
    }
    case "del": {
      if (caps(db).some(([, x]) => mine(e, b.emp, x)) || Object.values(db.attend || {}).some((a) => a?.s?.[b.emp] || a?.c?.[b.emp] || a?.t?.[b.emp])) return bad(`${e.name} đã có chấm công hoặc lương nên không xóa được, để giữ sổ cũ. Bấm Nghỉ làm để ẩn khỏi danh sách`, 409);
      return { ops: [{ kind: "del", c: "emps", id: b.emp }], need: true };
    }
    default: return bad("invalid-argument", 400);
  }
}
// Lúc khởi động: danh sách lương cũ (settings/expmulti) thành hồ sơ nhân viên, chạy một lần cho mỗi bản dữ liệu; rồi đổi ngày công mặc định cũ
export function lgMigrate(db, now, nid) {
  const x = db.settings?.expmulti, cu = db.settings?.luong; if (!x || x.mv) return lgWd30(db, now, cu);
  const ops = [], ym = lgDay(now).slice(0, 7), wd = Math.round(+x.wd) || 0;
  for (const m of Array.isArray(x.emps) ? x.emps : []) {
    const name = String(m?.name || "").replace(/\s+/g, " ").trim().slice(0, 60), br = m?.br || "", v = Math.round(+m?.base || +m?.amt || 0);
    if (!name || [...Object.values(db.emps || {}), ...ops.map((o) => o.data)].some((e) => (e.br || "") === br && lgNm(e.name) === lgNm(name))) continue;
    ops.push({ kind: "set", c: "emps", id: nid(), data: { name, br, base: [{ f: "", v }], per: [{ s: "", e: "" }], from: ym, createdAt: now, at: now } });
  }
  ops.push(...(cu ? lgWd30(db, now, cu) : [{ kind: "set", c: "settings", id: "luong", data: { wd: [{ f: "", v: !wd || wd === 26 ? LG_WD : Math.min(31, Math.max(1, wd)) }], ot: [], at: now } }]));
  ops.push({ kind: "set", c: "settings", id: "expmulti", data: { ...x, mv: 1 } }); return ops;
}
// CR-087: ngày công mặc định đổi từ 26 sang 30. Shop đang để nguyên 26 thì đổi từ sau tháng gần nhất đã trả lương, để tháng đã trả không bị lệch. Đã đổi rồi thì không khớp điều kiện nữa.
function lgWd30(db, now, cu) {
  const T = caps(db).filter(([, x]) => x.eid && !x.adv && x.salm).map(([, x]) => x), co = cu?.wd?.length; if (co ? cu.wd.length > 1 || cu.wd[0].v !== 26 : !T.some((x) => x.workDays === 26)) return [];
  const m = T.map((x) => x.salm).sort().at(-1); return [{ kind: "set", c: "settings", id: "luong", data: { ...cu, wd: m ? [{ f: "", v: 26 }, { f: lgYm(m, 1), v: LG_WD }] : [{ f: "", v: LG_WD }], at: now } }];
}
