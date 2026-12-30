/*
 * Đối chiếu thừa, thiếu lúc hoàn thiện nhập kho (CR-018, docs/spec/03 mục 3.3). Hàm thuần, dùng chung cho server và màn hình:
 * server ghép file này vào đầu /kamy-doichieu.js nên ở đây không import. Chỉ ghi qua POST /api/doichieu.
 * - Phiếu hoàn thiện (mprod op "done") có dòng thiếu, hỏng (to LOSS) hoặc thừa (extra) mang dấu dcw: 1. Phiếu cũ không có dấu thì không đối chiếu.
 * - Kết quả ở recons/<mã phiếu>: rows [{code, color, kind: thieu|thua, qty, shares: [{to, qty, ...}]}]. Dòng chưa có trong rows là "Chưa xác định".
 * - Thiếu: mỗi nơi chịu một khoản đền mpay {method: pen, kind: pen, prod: <phiếu>, dc: <phiếu>, code, color, mat?}. to "shop": shop chịu, không có khoản đền.
 *   t "mat" (mất): cộng vào mprod.lost, không vào kho chờ thanh lý. t "hong": như trước nay.
 * - Thừa: phiếu bù {op: move, dc, from: <nơi được bù>, lines tới hoàn thiện}; extra của phiếu hoàn thiện giảm đúng số đó (ghi lại ở bu) để số hoàn thiện đang giữ không đổi.
 *   Phần nơi đó không còn giữ (đã báo thiếu, đã bị trừ đền) thì có extra ở chính phiếu bù, dòng mang vc (giá vốn mỗi cái = tiền hoàn), và một khoản mpay âm hoàn tiền đền.
 * - Hàng sửa (CR-082): share t "sua" trả hàng lỗi về nhà gia công. Dòng LOSS của phiếu nhập kho giảm đúng số đó (ghi lại ở sua), thêm phiếu gửi sửa {op: move, s0: 1, from: hoàn thiện, lines tới nhà gia công, mang sua: 1}.
 *   Sửa xong: phiếu nhập kho op done có sx = phiếu gửi sửa; server ghi kèm phiếu "sx-<id>" đưa hàng từ nhà gia công về hoàn thiện, nên công, tồn, giá vốn đi đúng đường cũ.
 *   Không sửa được: phiếu {op: move, sx, lines tới LOSS} của nhà gia công, có khoản đền thì trừ tiền, không có thì shop chịu.
 */
const dcLive = (x) => !!x && typeof x === "object" && x.status !== "deleted";
const dcN = (v) => Math.round(+v || 0);
const dcSame = (a, b) => a.code === b.code && (a.color || "") === (b.color || "");
const dcSum = (L, f) => L.reduce((a, x) => a + (+f(x) || 0), 0);
const dcRows = (o) => Object.entries(o || {}).map(([id, d]) => ({ ...d, id })).filter(dcLive);
export const dcKey = (r) => [r.kind, r.code, r.color || ""].join("|");
export const dcNeeds = (d) => dcLive(d) && d.op === "done" && !!d.dcw;

// Các dòng thiếu, thừa của một phiếu nhập kho, gộp theo mã và màu.
export function dcList(d) {
  const out = [], add = (kind, l) => { const q = dcN(l.qty); if (!(q > 0)) return; const r = out.find((x) => x.kind === kind && dcSame(x, l)); if (r) r.qty += q; else out.push({ kind, code: l.code, color: l.color || "", qty: q }); };
  for (const l of [...(d?.lines || []).filter((l) => l.to === "LOSS"), ...(d?.sua || [])]) add("thieu", l);
  for (const l of [...(d?.extra || []), ...(d?.bu || [])]) add("thua", l);
  return out;
}
export const dcOpen = (d, rec) => (dcNeeds(d) ? dcList(d).filter((r) => !(rec?.rows || []).some((x) => dcKey(x) === dcKey(r))) : []);

// Từng nơi đã nhận, trả, báo hỏng thiếu, báo thừa, đang giữ một mã và màu.
export function dcFlow(db, code, color) {
  const U = {}, k = { code, color: color || "" }, cut = { qty: 0, by: {} }; let kho = 0;
  const at = (u) => (U[u] ||= { unit: u, got: 0, gave: 0, loss: 0, extra: 0, hold: 0, wq: 0, wv: 0 });
  for (const d of Object.values(db.mprod || {})) {
    if (!dcLive(d) || d.op === "dmg") continue;
    for (const l of d.lines || []) {
      const q = +l.qty || 0;
      if (l.c0 && l.code === code && l.c0 === k.color) { const x = at(d.from); x.hold -= q; x.gave += q; if (+l.wage > 0) { x.wq += q; x.wv += q * +l.wage; } continue; } // chia sang màu khác (CR-090): nơi giao trả bằng màu gốc
      if (l.c0 && dcSame(l, k)) { const x = at(d.from); x.got += q; x.hold += q; } // màu mới: coi như nơi giao nhận màu này rồi trả đi
      if (!dcSame(l, k)) continue;
      if (d.stage === "cat" && d.op === "in" && d.from !== "CUT") { cut.qty += q; if (d.by) cut.by[d.by] = (cut.by[d.by] || 0) + q; }
      if (d.op === "ot" && l.to === "CUT") cut.qty += q; // hàng cắt đầu kỳ (CR-092)
      if (d.from && d.from !== "CUT") { const x = at(d.from); x.hold -= q; if (l.to === "LOSS") x.loss += q; else { x.gave += q; if (+l.wage > 0) { x.wq += q; x.wv += q * +l.wage; } } }
      if (l.to === "KHO") kho += q;
      if (d.op !== "done" && l.to && l.to !== "KHO" && l.to !== "LOSS" && l.to !== "CUT") { const x = at(l.to); x.got += q; x.hold += q; }
    }
    if (d.from && d.from !== "CUT") for (const l of d.extra || []) if (dcSame(l, k)) { const x = at(d.from); x.extra += +l.qty || 0; x.hold += +l.qty || 0; }
  }
  for (const x of Object.values(U)) x.wage = x.wq ? Math.round(x.wv / x.wq) : 0; // công thật đã tính cho mỗi cái
  return { cut, kho, units: U };
}

// Tiền đền đã trừ một nơi với mã và màu này: từng nấc {qty, per}, bớt phần đã hoàn. lost: số nơi đó đã báo thiếu hoặc bị ghi mất, chưa bù lại.
export function dcCharged(db, unit, code, color) {
  const k = { code, color: color || "" }, L = []; let back = 0, lost = 0;
  for (const y of dcRows(db.mpay).filter((y) => y.unit === unit && y.kind === "pen").sort((a, b) => (a.at || 0) - (b.at || 0))) {
    for (const l of y.lines || []) {
      if (l.code !== code) continue;
      // Khoản ghi từ bảng đối chiếu có màu riêng; khoản app ghi lúc trả hàng gộp theo mã, màu nằm ở cols ("Đen 5")
      const q = y.dc ? ((y.color || "") === k.color ? +l.qty || 0 : 0) : dcSum((l.cols || []).filter((c) => String(c).replace(/ \d+$/, "") === k.color), (c) => +String(c).match(/\d+$/)?.[0]);
      if (!(q > 0) || (y.dc && !y.rf && !y.mat)) continue; // hàng hỏng còn ở kho chờ thanh lý, không phải hàng thất lạc
      if (y.rf) back += q; else L.push({ qty: q, per: +l.per || 0 });
    }
  }
  const total = dcSum(L, (x) => x.qty), steps = []; let skip = back;
  for (const x of L) { const s = Math.min(skip, x.qty); skip -= s; if (x.qty > s) steps.push({ qty: x.qty - s, per: x.per }); }
  for (const d of dcRows(db.mprod)) {
    if (d.from === unit && d.op !== "done") lost += dcSum((d.lines || []).filter((l) => l.to === "LOSS" && dcSame(l, k)), (l) => l.qty);
    if (d.from === unit && d.dc) lost -= dcSum((d.extra || []).filter((l) => dcSame(l, k)), (l) => l.qty);
  }
  for (const r of dcRows(db.recons)) for (const x of r.rows || []) if (x.kind === "thieu" && dcSame(x, k)) lost += dcSum((x.shares || []).filter((s) => s.to === unit && s.t === "mat"), (s) => s.qty);
  return { steps, over: Math.max(0, back - total), lost };
}
// Các phiếu gửi sửa: {id, dc, unit, ht, code, color, qty, left: còn nằm ở nhà gia công, at}
export function dcSua(db) {
  const out = [], done = {};
  for (const d of Object.values(db.mprod || {})) if (dcLive(d) && d.sx && d.op !== "done") done[d.sx] = (done[d.sx] || 0) + dcSum(d.lines, (l) => l.qty);
  for (const [id, d] of Object.entries(db.mprod || {})) if (dcLive(d) && d.s0) { const l = d.lines[0], qty = dcN(l.qty); out.push({ id, dc: d.dc, unit: l.to, ht: d.from, code: l.code, color: l.color || "", qty, left: Math.max(0, qty - dcN(done[id])), at: +d.at || 0 }); }
  return out.sort((a, b) => b.at - a.at);
}
export const dcSuaHold = (db, unit, code, color) => dcSum(dcSua(db).filter((x) => x.unit === unit && dcSame(x, { code, color: color || "" })), (x) => x.left);
// Công hoàn thiện của hàng sửa: giá đã ghi trên phiếu nhập kho của lô đó, không có thì lần gần nhất của nơi hoàn thiện với mã này. nw: lô đó không tính công. null: chưa có giá.
export function dcSuaWage(db, s) {
  const d = db.mprod?.[s.dc], w = (d, f) => { const L = (d?.lines || []).filter((l) => l.to === "KHO" && l.code === s.code && f(l) && +l.wage > 0), q = dcSum(L, (l) => l.qty); return q ? Math.round(dcSum(L, (l) => l.qty * l.wage) / q) : 0; };
  const a = w(d, (l) => (l.color || "") === s.color) || w(d, () => true); if (a) return { wage: a };
  if (d?.nw && (d.lines || []).some((l) => l.to === "KHO" && l.code === s.code)) return { wage: 0, nw: 1 };
  for (const x of Object.values(db.mprod || {}).filter((x) => dcLive(x) && x.op === "done" && x.from === s.ht).sort((a, b) => (b.at || 0) - (a.at || 0))) { const v = w(x, () => true); if (v) return { wage: v }; }
  return { wage: null };
}
// Phiếu nhập kho hàng sửa vừa ghi (id, d): phiếu kèm đưa hàng từ nhà gia công về hoàn thiện, ngay trước đó. Trả {ops} | {status, error}.
export function dcSuaDone(db, id, d, who) {
  const s = dcSua(db).find((x) => x.id === d.sx); if (!s) return dcBad(409, "Phiếu gửi sửa này không còn, tải lại trang");
  const L = d.lines || [], n = dcSum(L, (l) => l.qty);
  if (d.from !== s.ht || !L.length || L.some((l) => l.to !== "KHO" || !dcSame(l, s) || !(dcN(l.qty) > 0))) return dcBad(400, "Phiếu nhập kho hàng sửa không đúng mã, màu");
  if (n > s.left) return dcBad(409, `Chỉ còn ${s.left} cái hàng sửa, không nhập ${n} cái được`);
  return { ops: [{ kind: "set", c: "mprod", id: "sx-" + id, data: { op: "move", stage: db.munits?.[s.unit]?.stage || "may", from: s.unit, lines: [{ code: s.code, color: s.color, qty: n, to: s.ht, sua: 1 }], note: `Hàng sửa xong ${n} cái, nhập kho luôn`, dc: s.dc, sx: s.id, by: who.uid, byName: who.name, at: (+d.at || Date.now()) - 1 }, auto: true }] };
}
/* Hàng sửa hỏng, hoặc bỏ lần báo hỏng. b: {a: "hong", id: <phiếu gửi sửa>, qty, amount: 0 là không trừ tiền} | {a: "bo", id: <phiếu báo hỏng>}. Trả {ops, change} | {status, error}. */
export function dcSuaStep(db, b, who, now, nid) {
  const by = { by: who.uid, byName: who.name, at: now };
  if (b.a === "bo") {
    const d = Object.hasOwn(db.mprod || {}, b.id) ? db.mprod[b.id] : null; if (!dcLive(d) || !d.sx || !(d.lines || []).some((l) => l.to === "LOSS")) return dcBad(404, "Lần báo hỏng này không còn, tải lại trang");
    const W = dcAll(db, [{ kind: "del", c: "mprod", id: b.id }, ...(d.pay ? [{ kind: "del", c: "mpay", id: d.pay }] : [])]), sh = dcShort(db, W, d.lines); if (sh) return dcBad(409, `${sh} đã được bù hoặc hoàn tiền đền của mã này ở phiếu sau. Sửa phiếu sau trước`);
    return { ops: [{ kind: "del", c: "mprod", id: b.id }, ...(d.pay && db.mpay?.[d.pay] ? [{ kind: "del", c: "mpay", id: d.pay, auto: true }] : [])], change: true };
  }
  const s = dcSua(db).find((x) => x.id === b.id); if (b.a !== "hong" || !s) return dcBad(404, "Phiếu gửi sửa này không còn, tải lại trang");
  const qty = +b.qty, amount = +b.amount || 0, nm = `${s.code} ${s.color}`.trim();
  if (!Number.isInteger(qty) || qty <= 0) return dcBad(400, "Điền số cái hỏng"); if (qty > s.left) return dcBad(409, `${nm}: chỉ còn ${s.left} cái hàng sửa`);
  if (!Number.isInteger(amount) || amount < 0 || amount > 1e12) return dcBad(400, "Số tiền trừ không hợp lệ");
  const id = "sh-" + nid, pay = amount ? "shp-" + nid : "";
  const ops = [{ kind: "set", c: "mprod", id, data: { op: "move", stage: db.munits?.[s.unit]?.stage || "may", from: s.unit, lines: [{ code: s.code, color: s.color, qty, to: "LOSS", sua: 1 }], note: `Hàng sửa hỏng ${qty} cái, ${amount ? "trừ tiền" : "không trừ tiền"}`, dc: s.dc, sx: s.id, ...(pay ? { pay } : {}), ...by } }];
  if (pay) ops.push({ kind: "set", c: "mpay", id: pay, data: { unit: s.unit, amount, method: "pen", kind: "pen", prod: id, dc: s.dc, code: s.code, color: s.color, mat: 1, lines: [{ code: s.code, qty, per: amount / qty, cols: [`${s.color} ${qty}`] }], note: `Đền ${qty} cái ${nm} gửi sửa bị hỏng`, ...by } });
  return { ops, change: false };
}
// Bù qty cái thừa cho một nơi: giảm số đang giữ trước, phần còn lại bù vào số đã báo thiếu và hoàn tiền đền đúng giá đã trừ.
export function dcBack(db, unit, code, color, qty) {
  const hold = Math.max(0, dcN(dcFlow(db, code, color).units[unit]?.hold) - dcSuaHold(db, unit, code, color)), c = dcCharged(db, unit, code, color), lost = Math.max(0, dcN(c.lost));
  const held = Math.min(qty, hold), rest = qty - held; let n = rest, sum = 0, rq = 0;
  for (const s of c.steps) { const q = Math.min(n, s.qty); if (!(q > 0)) break; n -= q; rq += q; sum += q * s.per; }
  return { held, rest, refund: Math.round(sum), rq, max: hold + lost, hold, lost };
}
// Hàng hỏng chờ thanh lý của một mã và màu (dmgPool của app).
export function dcPool(db, code, color) {
  const k = { code, color: color || "" }, q = (L) => dcSum((L || []).filter((l) => dcSame(l, k)), (l) => l.qty); let n = 0;
  for (const d of Object.values(db.mprod || {})) {
    if (!dcLive(d)) continue;
    if (d.op === "dmg") n -= q(d.lines);
    else if (db.munits?.[d.from]?.stage === "ht") n += q((d.lines || []).filter((l) => l.to === "LOSS")) - q(d.lost);
  }
  for (const m of Object.values(db.bmoves || {})) if (dcLive(m) && m.type === "back" && m.dest === "dmg") n += q(m.lines);
  return n;
}
const dcNorm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
// Dòng trong danh sách tổ cắt của một tài khoản Nhân viên cắt: đã gắn, hoặc trùng tên mà chưa gắn ai.
export function dcCutter(db, uid, name) {
  const L = Object.entries(db.munits || {}).filter(([, x]) => dcLive(x) && x.stage === "cat");
  return (L.find(([, x]) => x.uid === uid) || L.find(([, x]) => !x.uid && dcNorm(x.name) === dcNorm(name)))?.[0] || "";
}

const dcBad = (status, error) => ({ status, error });
const dcPut = (db, o) => { const t = { ...(db[o.c] || {}) }; if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; return { ...db, [o.c]: t }; };
const dcAll = (db, ops) => ops.reduce(dcPut, db);

// Bỏ các khoản đền, hoàn, phiếu bù của những dòng (keys), hoặc của cả phiếu (không có keys).
export function dcUndo(db, id, keys) {
  const rec = db.recons?.[id]; if (!rec) return [];
  const gone = (rec.rows || []).filter((r) => !keys || keys.has(dcKey(r))), ops = [];
  for (const r of gone) for (const s of r.shares || []) for (const [c, x] of [["mpay", s.pay], ["mpay", s.rf], ["mprod", s.bu], ["mprod", s.gs]]) if (x && db[c]?.[x]) ops.push({ kind: "del", c, id: x, auto: true });
  const d = db.mprod?.[id];
  if (d) {
    const n = { ...d, lines: (d.lines || []).map((l) => ({ ...l })), extra: (d.extra || []).map((l) => ({ ...l })) };
    for (const r of gone) {
      if (r.kind === "thieu") {
        n.lost = (n.lost || []).filter((l) => !dcSame(l, r));
        for (const l of (n.sua || []).filter((l) => dcSame(l, r))) { const e = n.lines.find((x) => x.to === "LOSS" && dcSame(x, l)); if (e) e.qty = (+e.qty || 0) + (+l.qty || 0); else n.lines.push({ code: l.code, color: l.color, qty: +l.qty || 0, to: "LOSS" }); }
        n.sua = (n.sua || []).filter((l) => !dcSame(l, r));
      }
      else for (const l of (n.bu || []).filter((l) => dcSame(l, r))) { const e = n.extra.find((x) => dcSame(x, l)); if (e) e.qty = (+e.qty || 0) + (+l.qty || 0); else n.extra.push({ code: l.code, color: l.color, qty: +l.qty || 0 }); }
      if (r.kind === "thua") n.bu = (n.bu || []).filter((l) => !dcSame(l, r));
    }
    for (const k of ["lost", "bu", "extra", "sua"]) if (!n[k]?.length) delete n[k];
    if (JSON.stringify(n) !== JSON.stringify(d)) ops.push({ kind: "set", c: "mprod", id, data: n, auto: true });
  }
  const rows = (rec.rows || []).filter((r) => !gone.includes(r));
  ops.push(rows.length ? { kind: "set", c: "recons", id, data: { ...rec, rows }, auto: true } : { kind: "del", c: "recons", id, auto: true });
  return ops;
}
// Hàng gửi sửa của các dòng này đã nhập kho hoặc đã báo hỏng: không bỏ, không đổi được. "" nếu ổn.
function dcStuck(db, id, keys) {
  const S = dcSua(db).filter((x) => x.dc === id && x.left < x.qty && (!keys || keys.has(dcKey({ kind: "thieu", ...x })))); return S.length ? `${S[0].code} ${S[0].color}: hàng gửi sửa đã nhập kho hoặc đã báo hỏng. Xóa phiếu nhập hàng sửa, bỏ báo hỏng trước` : "";
}
export const dcKeep = (db, id) => dcStuck(db, id);
// Sau khi bỏ hoặc đổi: có nơi nào đã được hoàn, bù ở phiếu sau nhiều hơn số đã trừ, đã báo thiếu không. Trả tên nơi, "" nếu ổn.
export function dcShort(db, next, rows) {
  for (const u of new Set([...Object.values(db.mpay || {}), ...Object.values(next.mpay || {})].filter((y) => y?.kind === "pen").map((y) => y.unit))) for (const r of rows) {
    const b = dcCharged(next, u, r.code, r.color), a = dcCharged(db, u, r.code, r.color);
    if ((b.over > a.over) || (b.lost < 0 && b.lost < a.lost)) return next.munits?.[u]?.name || "Nơi gia công";
  }
  return "";
}

/* Lưu một lần đối chiếu. b: {id, rows: [{kind, code, color, shares}]}; chỉ gửi các dòng đã chọn xong, dòng còn lại là "Để sau".
   shares thiếu: {to: <xưởng>|"u:<uid>"|"shop", qty, t: "hong"|"mat", amount: số|null (chưa có giá thành), auto: số tự điền, why}; thừa: {to: <xưởng>, qty, wage}.
   workers: { uid: tên } các tài khoản Nhân viên cắt. Trả {ops, change} (change: sửa dòng đã lưu, cần vé) | {done} | {status, error}. */
export function dcSave(db, b, who, now, workers = {}) {
  const id = typeof b.id === "string" ? b.id : "", d = Object.hasOwn(db.mprod || {}, id) ? db.mprod[id] : null;
  if (!dcNeeds(d)) return dcBad(404, "Phiếu nhập kho này không còn, tải lại trang");
  if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 200) return dcBad(400, "Chưa chọn nơi chịu cho dòng nào");
  const all = dcList(d), rec = db.recons?.[id], old = rec?.rows || [], R = [];
  for (const x of b.rows) {
    const r = all.find((y) => dcKey(y) === dcKey(x || {})); if (!r) return dcBad(400, "Dòng này không còn trên phiếu, tải lại trang");
    if (R.some((y) => dcKey(y) === dcKey(r))) return dcBad(400, "invalid-argument");
    const nm = `${r.code} ${r.color}`.trim(), S = [];
    for (const s of Array.isArray(x.shares) ? x.shares.slice(0, 50) : []) {
      const qty = +s?.qty; if (!s || !Number.isInteger(qty) || qty < 0) return dcBad(400, `${nm}: số lượng không hợp lệ`);
      if (!qty) continue;
      const to = String(s.to || "");
      if (r.kind === "thieu") {
        const t = s.t === "mat" ? "mat" : s.t === "hong" ? "hong" : s.t === "sua" ? "sua" : ""; if (!t) return dcBad(400, `${nm}: chọn Hỏng hay Mất`);
        const amt = to === "shop" ? 0 : s.amount === null || s.amount === undefined ? null : +s.amount, auto = s.auto === null || s.auto === undefined ? null : +s.auto, why = String(s.why || "").trim().slice(0, 300);
        if (t === "sua") {
          if (to === "shop" || to.startsWith("u:") || to === d.from || ["cat", "ht"].includes(db.munits?.[to]?.stage)) return dcBad(400, `${nm}: hàng sửa chỉ gửi về nhà gia công trước hoàn thiện`);
          if (S.some((y) => y.to === to && y.t === t)) return dcBad(400, `${nm}: một nơi chọn hai lần`); S.push({ to, qty, t, amount: 0 }); continue;
        }
        if (amt !== null && !(Number.isInteger(amt) && amt >= 0 && amt <= 1e12)) return dcBad(400, `${nm}: số tiền đền không hợp lệ`);
        if (to !== "shop" && auto !== null && amt !== auto && !why) return dcBad(400, `${nm}: sửa tiền đền thì ghi lý do`);
        if (S.some((y) => y.to === to && y.t === t)) return dcBad(400, `${nm}: một nơi chọn hai lần`);
        S.push({ to, qty, t, ...(to === "shop" ? {} : { amount: amt, auto, ...(why ? { why } : {}) }) });
      } else {
        const wage = +s.wage || 0; if (!(Number.isInteger(wage) && wage >= 0 && wage <= 1e9)) return dcBad(400, `${nm}: tiền công không hợp lệ`);
        if (S.some((y) => y.to === to)) return dcBad(400, `${nm}: một nơi chọn hai lần`);
        S.push({ to, qty, ...(to !== "none" && wage ? { wage } : {}) });
      }
    }
    const n = dcSum(S, (s) => s.qty);
    if (n !== r.qty) return dcBad(400, n < r.qty ? `${nm}: còn ${r.qty - n} cái chưa chọn` : `${nm}: chọn nhiều hơn ${n - r.qty} cái`);
    R.push({ ...r, shares: S });
  }
  // Nhân viên cắt chưa có dòng trong danh sách tổ cắt thì tạo, hoặc gắn vào dòng trùng tên
  const pre = [], made = {};
  for (const r of R) for (const s of r.shares) {
    if (!s.to.startsWith("u:")) continue;
    const uid = s.to.slice(2), name = Object.hasOwn(workers, uid) ? workers[uid] : ""; if (!name || r.kind !== "thieu") return dcBad(400, "Thợ cắt này không còn tài khoản, chọn lại");
    if (!made[uid]) {
      const has = dcCutter(db, uid, name), u = (made[uid] = has || "cat-" + uid), x = db.munits?.[u];
      if (!has) pre.push({ kind: "set", c: "munits", id: u, data: { stage: "cat", name: String(name).slice(0, 80), phone: "", note: "", uid, by: who.uid, at: now } });
      else if (!x.uid) pre.push({ kind: "set", c: "munits", id: u, data: { ...x, uid }, auto: true });
    }
    s.to = made[uid];
  }
  for (const r of R) { const seen = new Set(); for (const s of r.shares) { const k = s.to + "|" + (s.t || ""); if (seen.has(k)) return dcBad(400, `${r.code} ${r.color}: một nơi chọn hai lần`); seen.add(k); } }
  // Gửi lại đúng nội dung đã lưu (bấm hai lần, mất mạng): không ghi gì. Chỉ điền tiền cho khoản chưa có giá thành: không cần vé.
  const bare = (r, blank) => JSON.stringify((r.shares || []).map((s) => [s.to, s.qty, s.t || "", s.wage || 0, blank && blank(s) ? "" : s.amount ?? null, blank && blank(s) ? "" : s.why || ""]));
  const todo = R.filter((r) => { const o = old.find((x) => dcKey(x) === dcKey(r)); return !o || bare(o) !== bare(r); }); if (!todo.length) return { done: true };
  const change = todo.some((r) => { const o = old.find((x) => dcKey(x) === dcKey(r)); if (!o) return false; const open = new Set(o.shares.filter((s) => s.amount === null).map((s) => s.to + "|" + s.t)), f = (s) => open.has(s.to + "|" + s.t); return bare(o, f) !== bare(r, f); });

  const keys = new Set(todo.map(dcKey)), stuck = change ? dcStuck(db, id, keys) : ""; if (stuck) return dcBad(409, stuck);
  const undo = dcUndo(db, id, keys); let W = dcAll(db, [...undo, ...pre]);
  const doc = { ...W.mprod[id] }, ht = d.from, rows = [...(W.recons?.[id]?.rows || [])], ops = []; let n = +rec?.n || 0;
  const by = { by: who.uid, byName: who.name, at: now }, put = (o) => { ops.push(o); W = dcPut(W, o); };
  const nid = () => `dc-${id}-${++n}`;
  for (const r of todo) {
    const nm = `${r.code} ${r.color}`.trim(), base = { code: r.code, color: r.color };
    if (r.kind === "thieu") {
      const F = dcFlow(W, r.code, r.color).units, lost = dcSum(r.shares.filter((s) => s.t === "mat"), (s) => s.qty);
      for (const s of r.shares) if (s.to !== "shop" && !(W.munits?.[s.to] && (W.munits[s.to].stage === "cat" || F[s.to]))) return dcBad(400, `${nm}: nơi được chọn chưa từng giữ mã này`);
      const fix = r.shares.filter((s) => s.t === "sua"), fq = dcSum(fix, (s) => s.qty);
      if (fq) {
        let q = fq; doc.lines = (doc.lines || []).map((l) => { if (l.to !== "LOSS" || !dcSame(l, r)) return l; const m = Math.min(q, dcN(l.qty)); q -= m; return { ...l, qty: l.qty - m }; }).filter((l) => l.to !== "LOSS" || +l.qty > 0);
        doc.sua = [...(doc.sua || []), { ...base, qty: fq }]; put({ kind: "set", c: "mprod", id, data: { ...doc }, auto: true });
        if (dcPool(W, r.code, r.color) < 0) return dcBad(409, `${nm}: hàng hỏng này đã bán thanh lý, không gửi sửa được. Hủy phiếu thanh lý trước`);
        for (const s of fix) { s.gs = nid(); put({ kind: "set", c: "mprod", id: s.gs, data: { op: "move", stage: "ht", from: ht, s0: 1, lines: [{ ...base, qty: s.qty, to: s.to, sua: 1 }], note: `Gửi sửa ${s.qty} cái, đối chiếu lúc nhập kho`, dc: id, by: who.uid, byName: who.name, at: (+d.at || now) + 1 } }); }
      }
      if (lost) { doc.lost = [...(doc.lost || []), { ...base, qty: lost }]; put({ kind: "set", c: "mprod", id, data: { ...doc }, auto: true }); }
      if (lost && dcPool(W, r.code, r.color) < 0) return dcBad(409, `${nm}: hàng hỏng này đã bán thanh lý, không ghi Mất được. Chọn Hỏng, hoặc hủy phiếu thanh lý trước`);
      for (const s of r.shares) {
        delete s.pay; if (!(s.amount > 0)) continue; s.pay = nid();
        put({ kind: "set", c: "mpay", id: s.pay, data: { unit: s.to, amount: s.amount, method: "pen", kind: "pen", prod: id, dc: id, ...base, ...(s.t === "mat" ? { mat: 1 } : {}), lines: [{ code: r.code, qty: s.qty, per: s.amount / s.qty, cols: [`${r.color} ${s.qty}`] }], note: `Đền ${s.qty} cái ${nm} ${s.t === "mat" ? "mất" : "hỏng"}, đối chiếu lúc nhập kho${s.why ? " · " + s.why : ""}`, ...by } });
      }
    } else {
      for (const s of r.shares) {
        delete s.bu; delete s.rf; if (s.to === "none") continue;
        const F = dcFlow(W, r.code, r.color).units; if (s.to === ht || !F[s.to] || !W.munits?.[s.to]) return dcBad(400, `${nm}: nơi được chọn chưa từng giữ mã này`);
        const k = dcBack(W, s.to, r.code, r.color, s.qty), name = W.munits[s.to].name;
        if (s.qty > k.max) return dcBad(409, `${nm}: ${name} chỉ còn giữ hoặc đã báo thiếu ${k.max} cái, không bù ${s.qty} cái được`);
        s.bu = nid(); const w = s.wage ? { wage: s.wage } : {}, L = [];
        if (k.held) L.push({ ...base, qty: k.held, to: ht, ...w });
        if (k.rest) L.push({ ...base, qty: k.rest, to: ht, ...w, vc: k.refund / k.rest });
        const ex = (doc.extra || []).map((l) => ({ ...l })); let q = s.qty;
        for (const l of ex) if (dcSame(l, r)) { const m = Math.min(q, +l.qty || 0); l.qty -= m; q -= m; }
        doc.extra = ex.filter((l) => +l.qty > 0); if (!doc.extra.length) delete doc.extra;
        const bu = (doc.bu || []).map((l) => ({ ...l })), o = bu.find((l) => dcSame(l, r)); if (o) o.qty += s.qty; else bu.push({ ...base, qty: s.qty }); doc.bu = bu;
        put({ kind: "set", c: "mprod", id, data: { ...doc }, auto: true });
        put({ kind: "set", c: "mprod", id: s.bu, data: { op: "move", stage: W.munits[s.to].stage, from: s.to, lines: L, ...(k.rest ? { extra: [{ ...base, qty: k.rest }] } : {}), ...(s.wage ? { wage: s.wage * s.qty } : {}), note: `Bù ${s.qty} cái thừa, đối chiếu lúc nhập kho`, dc: id, by: who.uid, byName: who.name, at: (+d.at || now) - 1 } });
        if (k.refund > 0) { s.rf = nid(); s.back = k.refund; put({ kind: "set", c: "mpay", id: s.rf, data: { unit: s.to, amount: -k.refund, method: "pen", kind: "pen", rf: 1, prod: s.bu, dc: id, ...base, lines: [{ code: r.code, qty: k.rq, per: k.refund / k.rq, cols: [`${r.color} ${k.rq}`] }], note: `Hoàn tiền đền ${k.rq} cái ${nm} đã tìm thấy`, ...by } }); } else delete s.back;
        s.held = k.held;
      }
    }
    rows.push(r);
  }
  put({ kind: "set", c: "recons", id, data: { ...(rec || {}), rows, n, unit: ht, doneAt: +d.at || now, ...by } });
  const sh = change ? dcShort(db, W, todo) : ""; if (sh) return dcBad(409, `${sh} đã được bù hoặc hoàn tiền đền của mã này ở phiếu sau. Sửa phiếu sau trước`);
  // Một bản chỉ ghi một lần: lần sau đè lần trước, giữ thứ tự bản cuối
  const last = new Map(); for (const o of [...undo, ...pre, ...ops]) { const k = o.c + "/" + o.id; last.delete(k); last.set(k, o); }
  return { ops: [...last.values()], change };
}

// Xóa phiếu nhập kho: bỏ hết khoản đền, hoàn, phiếu bù của phiếu. Trả {ops} | {status, error}.
export function dcDrop(db, id) {
  if (db.mprod?.[id]?.op === "done" && db.mprod[id].sx) return { ops: db.mprod["sx-" + id] ? [{ kind: "del", c: "mprod", id: "sx-" + id, auto: true }] : [] }; // phiếu nhập hàng sửa: hàng về lại nhà gia công
  const stuck = dcStuck(db, id); if (stuck) return dcBad(409, stuck);
  const rec = db.recons?.[id]; if (!rec) return { ops: [] };
  const ops = dcUndo(db, id).filter((o) => !(o.c === "mprod" && o.id === id)), W = dcAll(db, [{ kind: "del", c: "mprod", id }, ...ops]);
  const sh = dcShort(db, W, rec.rows || []); return sh ? dcBad(409, `${sh} đã được bù hoặc hoàn tiền đền của mã này ở phiếu sau. Xóa phiếu sau trước`) : { ops };
}
// Ghi thẳng vào phiếu bù, khoản đền, khoản hoàn của bảng đối chiếu, hoặc các trường server ghi trên phiếu nhập kho: câu báo lỗi, "" nếu được.
export function dcBlock(c, prev, next) {
  if (c !== "mprod" && c !== "mpay") return "";
  if (!prev && next?.sx && next.op === "done" && !next.dc) return ""; // phiếu nhập hàng sửa, dcSuaDone kiểm
  const f = (x) => JSON.stringify([x?.dc, x?.lost, x?.bu, x?.sua, x?.sx]);
  if (prev?.dc) return "Phiếu này ghi từ bảng đối chiếu thừa, thiếu: sửa ở bảng đó";
  if (next && f(prev) !== f(next)) return "Đối chiếu thừa, thiếu: sửa ở bảng đối chiếu của phiếu nhập kho";
  return next && c === "mprod" && prev?.bu && JSON.stringify(prev.extra) !== JSON.stringify(next.extra) ? "Đối chiếu thừa, thiếu: sửa ở bảng đối chiếu của phiếu nhập kho" : "";
}
// Danh sách thừa, thiếu, đền: mỗi khoản một dòng, mới nhất trước. st: wait (chưa xác định) | noprice (chưa có giá thành) | pen (đã trừ) | back (đã hoàn) | shop (shop chịu) | fix (đang sửa) | fixed (đã xử lý xong) | plus (đã bù số lượng, hoặc thừa ghi ở nơi trả).
export function dcItems(db) {
  const out = [], add = (o) => out.push({ unit: "", amount: 0, ...o });
  const SU = dcSua(db);
  for (const [id, d] of Object.entries(db.mprod || {})) {
    if (dcLive(d) && d.dc && d.sx && d.lines?.[0]?.to === "LOSS") { const l = d.lines[0], p = +db.mpay?.[d.pay]?.amount || 0; add({ id: d.sx, at: +d.at || 0, code: l.code, color: l.color || "", kind: "Sửa hỏng", qty: +l.qty, unit: d.from, st: p ? "pen" : "shop", amount: p }); continue; }
    if (!dcLive(d) || d.dc || d.op === "dmg" || !d.from || d.from === "CUT") continue;
    const at = +d.at || 0;
    if (dcNeeds(d)) {
      const rec = db.recons?.[id];
      for (const r of dcOpen(d, rec)) add({ id, at, code: r.code, color: r.color, kind: r.kind === "thieu" ? "Thiếu, hỏng" : "Thừa", qty: r.qty, st: "wait" });
      for (const r of rec?.rows || []) for (const s of r.shares || []) {
        const o = { id, at, code: r.code, color: r.color, qty: s.qty, unit: s.to === "none" ? d.from : s.to };
        if (r.kind === "thua") add({ ...o, kind: "Thừa", st: s.back ? "back" : "plus", amount: s.back ? -s.back : 0, wage: (+s.wage || 0) * s.qty });
        else if (s.t === "sua") { const x = SU.find((y) => y.id === s.gs); add({ ...o, id: s.gs, kind: "Gửi sửa", st: x?.left ? "fix" : "fixed", left: x?.left || 0 }); }
        else add({ ...o, kind: s.t === "mat" ? "Mất" : "Hỏng", st: s.to === "shop" ? "shop" : s.amount === null ? "noprice" : s.amount > 0 ? "pen" : "shop", amount: s.amount || 0 });
      }
      continue;
    }
    const P = Object.values(db.mpay || {}).filter((y) => dcLive(y) && y.kind === "pen" && y.prod === id);
    for (const r of dcList(d)) {
      const per = r.kind === "thieu" ? P.flatMap((y) => y.lines || []).find((l) => l.code === r.code)?.per : 0;
      add({ id, at, code: r.code, color: r.color, kind: r.kind === "thieu" ? "Thiếu, hỏng" : "Thừa", qty: r.qty, unit: d.from, st: r.kind === "thua" ? "plus" : +per > 0 ? "pen" : "shop", amount: Math.round((+per || 0) * r.qty) });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}
