// Bán lại vải, NVL cho khách, công nợ chung với hàng thành phẩm (CR-102). Hàm thuần: server.mjs dùng, và chép vào đầu /kamy-banvl.js nên không import.
// Trên phiếu matmv: xr {kind:"sell", to, partner, amount, paid, method}. Có partner thì tiền thu là phiếu thu "ms-<phiếu>" ở payments, không tính từ xr nữa.
// Bản tóm tắt msell/<phiếu> (không giá vốn; sq, su, sp là số lượng, đơn vị, đơn giá lúc bán) gửi cho mọi người xem được công nợ khách, kể cả người không có quyền xem vải, NVL.
const bvS = (x) => (x && x.type === "use" && x.status !== "deleted" && x.xr?.kind === "sell" ? x.xr : null), bvJ = (x) => JSON.stringify(x ?? 0), bvR = (v) => Math.round(+v || 0);

// Câu báo lỗi, "" nếu được. Chỉ xét phần vừa đổi. dung(khách): khách dùng được ở cửa hàng chính.
export function bvBad(db, prev, next, dung = () => true) {
  const x = bvS(next); if (!x || bvJ(prev?.xr) === bvJ(next.xr)) return "";
  const a = +x.amount, co = x.paid !== undefined, p = co ? +x.paid : a;
  if (co && !(typeof x.paid === "number" && p >= 0 && p <= a)) return "Số tiền khách trả ngay phải từ 0 đến tiền bán";
  if (!x.partner) return co && p < a ? "Bán nợ thì phải chọn khách" : "";
  const k = typeof x.partner === "string" && Object.hasOwn(db.partners || {}, x.partner) ? db.partners[x.partner] : null;
  if (!k || k.status === "deleted" || k.kind !== "customer") return "Khách này không còn, chọn lại";
  return prev?.xr?.partner === x.partner || dung(k) ? "" : `${k.name} không dùng ở cửa hàng chính. Admin, Chủ shop bật "Dùng chung" trước`;
}

export function bvDoc(db, x) {
  const s = bvS(x); if (!s?.partner) return null;
  return { partner: s.partner, amount: bvR(s.amount), at: x.at || 0, by: x.by || "", byName: x.byName || "", note: x.note || "", lines: (x.lines || []).map((l) => { const m = db.mats?.[l.mat] || {}; return { code: m.code || "?", name: m.name || "", unit: m.unit || "", qty: +l.qty || 0, fab: !!m.fab, ...(l.color ? { color: l.color } : {}), ...(l.sq > 0 && l.su ? { sq: +l.sq, su: String(l.su), ...(l.sp > 0 ? { sp: +l.sp } : {}) } : {}) }; }) };
}

// Ghi kèm khi phiếu matmv đổi. bulk (nạp sao lưu): phiếu thu đã nằm trong bản sao lưu nên không sinh lại.
export function bvSync(db, id, prev, next, bulk) {
  const ops = [], c = db.msell?.[id], d = bvDoc(db, next), y = "ms-" + id, cu = db.payments?.[y];
  if (bvJ(c) !== bvJ(d)) { if (d) ops.push({ kind: "set", c: "msell", id, data: d, auto: true }); else if (c) ops.push({ kind: "del", c: "msell", id }); }
  if (bulk) return ops;
  const t = (x) => { const s = bvS(x); return s?.partner ? [s.partner, bvR(s.paid ?? s.amount), s.method || "cash", x.at || 0] : null; }, a = t(prev), b = t(next);
  if (bvJ(a) === bvJ(b)) return ops;
  if (b && b[1] > 0) ops.push({ kind: "set", c: "payments", id: y, data: { ...(cu || {}), partner: b[0], amount: b[1], method: b[2], dir: "in", move: "", mat: id, note: "Bán vải, NVL", by: next.by || "", byName: next.byName || "", at: b[3] }, auto: true });
  else if (cu) ops.push({ kind: "del", c: "payments", id: y });
  return ops;
}

// Lúc khởi động: dựng lại bản tóm tắt cho khớp phiếu (dữ liệu vừa nạp từ file)
export function bvBoot(db) {
  const ops = []; for (const [id, x] of Object.entries(db.matmv || {})) ops.push(...bvSync(db, id, x, x, true));
  for (const id of Object.keys(db.msell || {})) if (!db.matmv?.[id]) ops.push({ kind: "del", c: "msell", id });
  return ops;
}

/* Báo cáo mua bán vải, NVL trong kỳ [f, t], không tính phần dùng cho sản xuất. loai: "" | "vai" | "nvl".
 * d: { MMV, MATS, amt (tiền phiếu mua), no: { phiếu: còn nợ }, khach (id → tên), ncc (phiếu → [id, tên]) }.
 * Trả { mua, tra, ban, von, lai, thu, no, nBan, KH: [{ id, ten, n, tien, no, P }], NCC: [{ id, ten, n, mua, tra, P }] }. */
export function bvBaoCao(d, f, t, loai = "") {
  const o = { mua: 0, tra: 0, ban: 0, von: 0, lai: 0, thu: 0, no: 0, nBan: 0 }, K = new Map(), N = new Map();
  const them = (M, id, ten, x) => { const k = id || "~" + ten.trim().toLowerCase(); if (!M.has(k)) M.set(k, { id, ten, n: 0, tien: 0, no: 0, mua: 0, tra: 0, P: [] }); const r = M.get(k); r.n++; r.P.push(x); return r; };
  for (const x of d.MMV || []) {
    if (!x || x.status === "deleted" || x.ot || (x.at || 0) < f || (x.at || 0) > t) continue;
    const vai = (x.lines || []).some((l) => d.MATS?.[l.mat]?.fab); if (loai && (loai === "vai") !== vai) continue;
    const s = bvS(x);
    if (x.type === "buy") { const [id, ten] = d.ncc(x), a = bvR(d.amt(x)); o.mua += a; them(N, id, ten || "Không ghi nhà cung cấp", x).mua += a; }
    else if (x.xr?.kind === "ret") { const a = bvR(x.xr.amount); o.tra += a; them(N, x.xr.sup || "", x.xr.supName || "Không ghi nhà cung cấp", x).tra += a; }
    else if (s) { const a = bvR(s.amount), n = s.partner ? bvR(d.no?.[x.id]) : 0, r = them(K, s.partner || "", (s.partner && d.khach(s.partner)) || s.to || "Khách lẻ", x); r.tien += a; r.no += n; o.ban += a; o.no += n; o.nBan++; o.von += (x.lines || []).reduce((v, l) => v + (+l.qty || 0) * (+l.price || 0), 0); }
  }
  o.von = bvR(o.von); o.lai = o.ban - o.von; o.thu = o.ban - o.no;
  return { ...o, KH: [...K.values()].sort((a, b) => b.no - a.no || b.tien - a.tien), NCC: [...N.values()].sort((a, b) => b.mua - a.mua) };
}
