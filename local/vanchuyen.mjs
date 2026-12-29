/*
 * Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B, docs/spec/05 mục 5.5). Hàm thuần, server.mjs gọi vào.
 * Phí một chuyến là một hay vài khoản chi capital {kind:'exp', trip, car}: phần đã trả paid:true, phần còn nợ paid:false.
 * Dùng đúng quy tắc khoản chi "Chưa thanh toán" app đang có: chi phí tính đủ theo ngày ghi (at); Tồn quỹ chỉ trừ phần đã trả, theo paidAt.
 * Trả nợ trừ vào chuyến cũ nhất trước; trả một phần thì tách khoản đó làm hai (tổng chi phí không đổi). Một lần trả ghi ở carpay.
 * Cước nhập vải (CR-041): tiền nợ tính từ phiếu matmv có frt (tygia.mjs); tiền đã trả là khoản capital {kind:'frt', car}, chỉ trừ Tồn quỹ,
 * không vào chi phí vì cước đã nằm trong giá vốn vải. Trả ngay lúc ghi phiếu: khoản fr-<mã phiếu> có mm, đi cùng một lần trả ở carpay.
 * Nhân viên sale (carriers.kind "sale", CR-083) dùng chung các hàm này; khoản ghi theo phiếu bán ở phidon.mjs.
 * trip: mã phiếu chuyển hàng chi nhánh, hoặc "mv-<mã phiếu bán>" với phí trở hàng cho khách.
 */
import { frtOf, carLedger, oweOf, r2 } from "./tygia.mjs"; // server.mjs bỏ dòng này khi ghép cho màn hình
const live = (x) => !!x && typeof x === "object" && x.status !== "deleted";
const rnd = (n) => Math.round(+n || 0);
const PAYF = ["paidAt", "paidBy", "paidByName", "carpay"];
const caps = (db) => Object.entries(db.capital || {}).filter(([, x]) => live(x) && x.kind === "exp");

// Câu báo lỗi của phí trên phiếu, "" nếu được. paid: số đã trả ngay lúc ghi phiếu.
export function feeBad(db, { fee, paid, car }) {
  fee = +fee || 0; paid = +paid || 0;
  if (!(fee >= 0 && fee <= 1e12) || !(paid >= 0)) return "Phí vận chuyển không hợp lệ";
  if (paid > fee) return "Số đã trả không được lớn hơn phí vận chuyển";
  if (car && !live(db.carriers?.[car])) return "Đơn vị vận chuyển này không còn, chọn lại";
  if (fee > paid && !car) return "Phí còn nợ thì chọn đơn vị vận chuyển, để biết shop nợ ai";
  return "";
}

// Phí của phiếu bán làm từ phiếu sắp hàng: ghi sẵn trên phiếu (k), hoặc chi phí phát sinh người duyệt ghi lúc xác nhận (ex, CR-042).
export function exOf(k, ex) {
  const e = ex && typeof ex === "object" ? ex : null, fee = rnd(e ? e.fee : k?.fee);
  return { fee, paid: rnd(e ? e.paid : k?.feePd === undefined ? fee : k.feePd), car: String((e ? e.car : k?.car) || ""), method: (e ? e.method : k?.feeM) === "transfer" ? "transfer" : "cash", what: e ? String(e.what || "").replace(/\s+/g, " ").trim().slice(0, 200) : "" };
}
export const exNote = (x, name) => (x.what ? `${x.what} · giao hàng cho ` : "Phí vận chuyển trở hàng cho ") + (name || "khách");

// Ghi phí của một chuyến. id: phần đầu mã khoản chi (phiếu cũ dùng <id>-phi, giữ nguyên).
export function feeOps(trip, id, { fee, paid, method, car, at, cat, note = "", ref = {}, who }) {
  fee = rnd(fee); const pd = Math.min(fee, rnd(paid)), ops = [];
  const d = { kind: "exp", cat, method: method === "transfer" ? "transfer" : "cash", note: String(note).slice(0, 300), at, trip, ...(car ? { car } : {}), ...ref, by: who.uid, byName: who.name };
  if (pd > 0) ops.push({ kind: "set", c: "capital", id: id + "-phi", data: { ...d, amount: pd, paid: true, paidAt: at, paidBy: who.uid, paidByName: who.name } });
  if (fee > pd) ops.push({ kind: "set", c: "capital", id: id + (pd > 0 ? "-phi-n" : "-phi"), data: { ...d, amount: fee - pd, paid: false } });
  return ops;
}
export const tripIds = (db, trip) => caps(db).filter(([, x]) => x.trip === trip).map(([id]) => id);
// Khoản cần xóa khi hủy chuyến: phần chưa trả và phần trả ngay lúc ghi phiếu. Phần đã trả qua một lần trả (carpay) còn hiệu lực thì giữ:
// tiền đã ra khỏi quỹ ở ngày đó, xóa đi thì Tồn quỹ ngày cũ (có thể đã kết sổ) tự đổi. Muốn bỏ hẳn thì hủy lần trả trước.
export const tripDelIds = (db, trip) => caps(db).filter(([, x]) => x.trip === trip && !(x.carpay && live(db.carpay?.[x.carpay]))).map(([id]) => id);

const rows = (o) => Object.entries(o || {}).map(([id, d]) => ({ ...d, id }));
export const frtLedger = (db, car) => carLedger(car, rows(db.matmv), rows(db.capital));

// Công nợ một đơn vị: tổng phí, đã trả, còn nợ (âm là trả trước), còn nợ bằng tệ, từng chuyến (cũ trước).
export function carStat(db, car) {
  const T = new Map(); let fee = 0, paid = 0;
  for (const [, x] of caps(db)) {
    if (x.car !== car) continue;
    const a = rnd(x.amount), p = x.paid !== false;
    fee += a; if (p) paid += a;
    const k = x.trip || x.id, t = T.get(k) || { trip: k, at: x.at || 0, fee: 0, paid: 0, owe: 0, note: x.note || "", cat: x.cat || "", bmove: x.bmove || "", move: x.move || "" };
    t.fee += a; if (p) t.paid += a; else t.owe += a; t.at = Math.min(t.at, x.at || 0);
    T.set(k, t);
  }
  const L = frtLedger(db, car); let ff = 0;
  for (const [id, s] of Object.entries(L.slips)) {
    const d = db.matmv[id], f = s.C * s.eff + s.V, o = rnd(s.cLeft * s.rate + s.vLeft); ff += f;
    T.set("mm-" + id, { trip: "mm-" + id, mm: id, at: d.at || 0, fee: rnd(f), paid: rnd(f) - o, owe: o, cny: r2(s.C), cnyOwe: r2(s.cLeft), note: "Nhập vải " + (d.lines || []).map((l) => db.mats?.[l.mat]?.code || l.mat).join(", "), cat: "Cước nhập vải", bmove: "", move: "" });
  }
  for (const x of Object.values(db.capital || {})) if (live(x) && x.kind === "frt" && x.car === car) paid += rnd(x.amount);
  fee = rnd(fee + ff);
  return { fee, paid, owe: fee - paid, cny: oweOf(L).cny, trips: [...T.values()].sort((a, b) => a.at - b.at) };
}

// Câu báo lỗi của phần cước trên phiếu nhập vải, "" nếu được.
export function frtBad(db, d) {
  const z = frtOf(d); if (!z) return "";
  return feeBad(db, { fee: rnd(z.C * z.rate + z.V), paid: z.paid, car: z.car });
}
// Khoản đã trả ngay lúc ghi phiếu nhập vải đi theo phiếu: thêm, sửa, bỏ. Xóa phiếu thì tiền đã trả cho một đơn vị giữ lại là trả trước
// (muốn lấy lại thì hủy lần trả đó); không ghi đơn vị thì không biết trả trước cho ai, nên bỏ luôn. Chạy lại không đổi gì.
export function frtSync(db, id, next, who) {
  const pid = "fr-" + id, old = db.capital?.[pid], cp = db.carpay?.[pid], z = live(next) ? frtOf(next) : null, ops = [];
  if (!z && !old && !cp) return ops;
  if (!live(next) && live(cp)) return ops;
  if (!z || !z.paid) {
    if (old) ops.push({ kind: "del", c: "capital", id: pid });
    if (live(cp)) ops.push({ kind: "del", c: "carpay", id: pid });
    return ops;
  }
  const at = next.at || 0, w = { by: old?.by ?? who.uid, byName: old?.byName ?? who.name }, note = "Trả lúc nhập vải " + (next.lines || []).map((l) => db.mats?.[l.mat]?.code || l.mat).join(", ");
  const same = (a, b) => !!a && Object.keys(b).every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
  const c = { kind: "frt", cat: "Cước nhập vải", mm: id, car: z.car, amount: z.paid, method: z.method, note, at, paid: true, paidAt: at, paidBy: w.by, paidByName: w.byName, carpay: z.car ? pid : "", ...w };
  if (!same(old, c)) ops.push({ kind: "set", c: "capital", id: pid, data: c });
  const br = db.carriers?.[z.car]?.br, p = { car: z.car, amount: z.paid, method: z.method, note, at, mm: id, parts: [{ id: pid, amt: z.paid }], ...(br ? { br } : {}), ...w };
  if (z.car ? !live(cp) || !same(cp, p) : cp) ops.push(z.car ? { kind: "set", c: "carpay", id: pid, data: p } : { kind: "del", c: "carpay", id: pid });
  return ops;
}

// Trả nợ một đơn vị. o: { car, amount, method, note, now, who, id (mã lần trả) } hoặc { cny, rate } trả cước ghi bằng tệ theo tỷ giá hôm trả.
export function payOps(db, { car, amount, cny, rate, method, note = "", now, who, id }) {
  const c = db.carriers?.[car];
  if (!live(c)) return { status: 404, error: "Không tìm thấy đơn vị vận chuyển này" };
  const vn = (n) => n.toLocaleString("vi-VN"), st = carStat(db, car), fx = cny !== undefined;
  if (fx) {
    cny = r2(cny); rate = +rate;
    if (!(cny > 0)) return { status: 400, error: "Nhập số tệ trả" };
    if (!(rate >= 100 && rate <= 1e6)) return { status: 400, error: "Nhập tỷ giá (đồng cho 1 tệ)" };
    if (cny > Math.max(0, st.cny) + 0.011) return { status: 409, error: `Đang nợ ${vn(Math.max(0, st.cny))} tệ, không trả quá số đó` };
    amount = cny * rate;
  }
  amount = rnd(amount);
  if (!(amount > 0)) return { status: 400, error: "Nhập số tiền trả" };
  if (!fx && amount > st.owe) return { status: 409, error: `Đang nợ ${vn(Math.max(0, st.owe))} đ, không trả quá số đó` };
  const m = method === "transfer" ? "transfer" : "cash", pay = { paid: true, paidAt: now, method: m, paidBy: who.uid, paidByName: who.name, carpay: id };
  const due = fx ? [] : [...caps(db).filter(([, x]) => x.car === car && x.paid === false).map(([cid, x]) => ({ cid, x, at: x.at || 0, a: rnd(x.amount) })), ...st.trips.filter((t) => t.mm && t.owe > 0).map((t) => ({ cid: t.trip, at: t.at, a: t.owe }))].sort((a, b) => (a.a < 0 ? 0 : 1) - (b.a < 0 ? 0 : 1) || a.at - b.at || (a.cid < b.cid ? -1 : 1)); // số âm (hoa hồng trừ lại, CR-083) bù trước
  const ops = [], parts = [];
  let left = fx ? 0 : amount, frt = fx ? amount : 0;
  for (const { cid, x, a } of due) {
    if (!left) break;
    const take = Math.min(left, a);
    if (!x) frt += take;
    else if (take === a) { ops.push({ kind: "set", c: "capital", id: cid, data: { ...x, ...pay } }); parts.push({ id: cid, amt: take }); }
    else {
      const nid = (cid + "-" + id).slice(0, 190);
      ops.push({ kind: "set", c: "capital", id: cid, data: { ...x, amount: a - take } });
      ops.push({ kind: "set", c: "capital", id: nid, data: { ...x, amount: take, ...pay, splitOf: cid } });
      parts.push({ id: nid, amt: take });
    }
    left -= take;
  }
  frt += left; // lẻ vài đồng do làm tròn
  const cur = fx ? { cny, rate } : {}, nt = String(note).slice(0, 300);
  if (frt > 0) { const fid = (id + "-fr").slice(0, 190); ops.push({ kind: "set", c: "capital", id: fid, data: { kind: "frt", cat: "Cước nhập vải", car, amount: frt, ...cur, note: nt, at: now, ...pay, by: who.uid, byName: who.name } }); parts.push({ id: fid, amt: frt }); }
  ops.push({ kind: "set", c: "carpay", id, data: { car, amount, ...cur, method: m, note: nt, at: now, by: who.uid, byName: who.name, parts, ...(c.br ? { br: c.br } : {}) } });
  return { ops };
}

// Hủy một lần trả: các khoản đã trả lần đó về Chưa thanh toán. Khoản đã mất (chuyến bị hủy) thì bỏ qua.
export function unpayOps(db, id, who, now) {
  const p = db.carpay?.[id];
  if (!p) return { status: 404, error: "Không tìm thấy lần trả này" };
  if (p.status === "deleted") return { status: 409, error: "Lần trả này đã hủy" };
  const ops = [];
  for (const { id: cid } of p.parts || []) {
    const x = db.capital?.[cid];
    if (!live(x) || x.carpay !== id) continue;
    if (x.kind === "frt") { ops.push({ kind: "del", c: "capital", id: cid }); continue; }
    const d = { ...x, paid: false }; for (const k of PAYF) delete d[k];
    ops.push({ kind: "set", c: "capital", id: cid, data: d });
  }
  const s = p.mm ? db.matmv?.[p.mm] : null; // trả lúc ghi phiếu nhập vải: ô Đã trả trên phiếu cũng về 0
  if (live(s) && s.frt) ops.push({ kind: "set", c: "matmv", id: p.mm, data: { ...s, frt: { ...s.frt, paid: 0 } }, auto: true });
  ops.push({ kind: "set", c: "carpay", id, data: { ...p, status: "deleted", delAt: now, delBy: who.uid, delByName: who.name } });
  return { ops };
}

// Sửa ngay trên bảng của một đơn vị (CR-082). b: { car, rows: [{ trip, was, fee }], pays: [{ id, was, amount }] }; was: số đang hiện lúc mở bảng.
// Phí tăng: phần tăng là nợ. Phí giảm: bớt phần chưa trả trước, rồi phần trả ngay lúc ghi phiếu; phần đã trả ở một lần trả riêng thì không tự bớt.
// Sửa lần trả: hủy lần cũ, ghi lần mới cùng ngày, cùng cách trả, nên tiền vẫn trừ chuyến cũ nhất trước. nid: đầu mã các bản mới.
export function carFix(db, b, who, now, nid) {
  const bad = (status, error) => ({ status, error }), R = Array.isArray(b.rows) ? b.rows : [], Y = Array.isArray(b.pays) ? b.pays : [], ops = [];
  if (!R.length && !Y.length) return bad(400, "Chưa đổi số nào");
  if (R.length + Y.length > 500) return bad(400, "Sửa nhiều dòng quá, chia làm nhiều lần");
  const D = { ...db, capital: { ...db.capital }, carpay: { ...db.carpay } }, ok = (v) => Number.isInteger(v) && v > 0 && v <= 1e12, vn = (n) => n.toLocaleString("vi-VN");
  const put = (L) => { for (const o of L) { ops.push(o); if (o.c === "capital" || o.c === "carpay") { if (o.kind === "del") delete D[o.c][o.id]; else D[o.c][o.id] = o.data; } } };
  for (const r of R) {
    const L = caps(D).filter(([, x]) => x.car === b.car && x.trip && x.trip === r?.trip), sum = L.reduce((a, [, x]) => a + rnd(x.amount), 0);
    if (!L.length) return bad(409, "Chuyến này không sửa được ở đây, mở phiếu để sửa");
    if (sum < 0) return bad(409, "Hoa hồng trừ lại thì sửa ở phiếu khách trả hàng");
    if (sum !== r.was) return bad(409, "Phí chuyến này vừa đổi ở máy khác, mở lại bảng rồi sửa");
    if (!ok(r.fee)) return bad(400, "Phí phải lớn hơn 0. Muốn bỏ phí thì sửa ở phiếu");
    let d = r.fee - sum; const no = L.filter(([, x]) => x.paid === false), ngay = L.filter(([, x]) => x.paid !== false && !x.carpay);
    if (d > 0 && no.length) put([{ kind: "set", c: "capital", id: no[0][0], data: { ...no[0][1], amount: rnd(no[0][1].amount) + d } }]);
    else if (d > 0) { const x = { ...L[0][1], amount: d, paid: false }; for (const k of [...PAYF, "splitOf"]) delete x[k]; put([{ kind: "set", c: "capital", id: `${L[0][0].slice(0, 120)}-${nid}`, data: x }]); }
    else for (const [id, x] of [...no, ...ngay]) { if (!d) break; const a = rnd(x.amount), t = Math.min(a, -d); d += t; put([t === a ? { kind: "del", c: "capital", id } : { kind: "set", c: "capital", id, data: { ...x, amount: a - t } }]); }
    if (d < 0) return bad(409, `Chuyến này đã trả ${vn(r.fee - d)} đ ở mục Các lần trả, phí không thấp hơn số đó được. Sửa lần trả trước`);
    const pm = /^(mv|bm|sl)-(.+)$/.exec(r.trip), mk = pm?.[1] === "sl" ? "slf" : "vcf"; // phí, hoa hồng ghi trên phiếu bán: số trên phiếu theo bảng (CR-083)
    if (pm) for (const c of ["moves", "bmoves"]) { const m = Object.hasOwn(db[c] || {}, pm[2]) ? db[c][pm[2]] : null; if (m?.[mk] && +m[mk].fee > 0) put([{ kind: "set", c, id: pm[2], data: { ...m, [mk]: { ...m[mk], fee: r.fee, paid: Math.min(+m[mk].paid || 0, r.fee) } } }]); }
    for (const c of ["bmoves", "transfers"]) { const m = Object.hasOwn(db[c] || {}, r.trip) ? db[c][r.trip] : null; if (m && +m.fee > 0) put([{ kind: "set", c, id: r.trip, data: { ...m, fee: r.fee } }]); }
  }
  const P = Y.map((y) => ({ y, p: typeof y?.id === "string" && Object.hasOwn(D.carpay, y.id) ? D.carpay[y.id] : null }));
  for (const { y, p } of P) {
    if (!live(p) || p.car !== b.car || p.mm || p.cny) return bad(409, "Lần trả này không sửa được ở đây");
    if (rnd(p.amount) !== y.was) return bad(409, "Lần trả này vừa đổi ở máy khác, mở lại bảng rồi sửa");
    if (!ok(y.amount)) return bad(400, "Số tiền trả phải lớn hơn 0. Muốn bỏ thì bấm Hủy lần trả");
    const r = unpayOps(D, y.id, who, now); if (r.error) return r; put(r.ops);
  }
  P.sort((a, c) => (a.p.at || 0) - (c.p.at || 0));
  for (const [i, { y, p }] of P.entries()) {
    const r = payOps(D, { car: b.car, amount: y.amount, method: p.method, note: p.note, now: p.at, who: { uid: p.by, name: p.byName }, id: `${nid}-${i}` });
    if (r.error) return r; put(r.ops);
  }
  const last = new Map(ops.map((o) => [o.c + "/" + o.id, o])); // một bản đổi nhiều lần trong lượt này thì chỉ ghi lần cuối
  return { ops: [...last.values()].filter((o) => o.kind !== "del" || Object.hasOwn(db[o.c] || {}, o.id)) };
}
