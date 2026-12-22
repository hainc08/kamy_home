/*
 * Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B, docs/spec/05 mục 5.5). Hàm thuần, server.mjs gọi vào.
 * Phí một chuyến là một hay vài khoản chi capital {kind:'exp', trip, car}: phần đã trả paid:true, phần còn nợ paid:false.
 * Dùng đúng quy tắc khoản chi "Chưa thanh toán" app đang có: chi phí tính đủ theo ngày ghi (at); Tồn quỹ chỉ trừ phần đã trả, theo paidAt.
 * Trả nợ trừ vào chuyến cũ nhất trước; trả một phần thì tách khoản đó làm hai (tổng chi phí không đổi). Một lần trả ghi ở carpay.
 * trip: mã phiếu chuyển hàng chi nhánh, hoặc "mv-<mã phiếu bán>" với phí trở hàng cho khách.
 */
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

// Công nợ một đơn vị: tổng phí, đã trả, còn nợ, từng chuyến (cũ trước).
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
  return { fee, paid, owe: fee - paid, trips: [...T.values()].sort((a, b) => a.at - b.at) };
}

// Trả nợ một đơn vị. o: { car, amount, method, note, now, who, id (mã lần trả) }.
export function payOps(db, { car, amount, method, note = "", now, who, id }) {
  const c = db.carriers?.[car];
  if (!live(c)) return { status: 404, error: "Không tìm thấy đơn vị vận chuyển này" };
  amount = rnd(amount);
  if (!(amount > 0)) return { status: 400, error: "Nhập số tiền trả" };
  const due = caps(db).filter(([, x]) => x.car === car && x.paid === false).sort((a, b) => (a[1].at || 0) - (b[1].at || 0) || (a[0] < b[0] ? -1 : 1));
  const owe = due.reduce((s, [, x]) => s + rnd(x.amount), 0);
  if (amount > owe) return { status: 409, error: `Đang nợ ${owe.toLocaleString("vi-VN")} đ, không trả quá số đó` };
  const m = method === "transfer" ? "transfer" : "cash", pay = { paid: true, paidAt: now, method: m, paidBy: who.uid, paidByName: who.name, carpay: id };
  const ops = [], parts = [];
  let left = amount;
  for (const [cid, x] of due) {
    if (!left) break;
    const a = rnd(x.amount), take = Math.min(left, a);
    if (take === a) { ops.push({ kind: "set", c: "capital", id: cid, data: { ...x, ...pay } }); parts.push({ id: cid, amt: take }); }
    else {
      const nid = (cid + "-" + id).slice(0, 190);
      ops.push({ kind: "set", c: "capital", id: cid, data: { ...x, amount: a - take } });
      ops.push({ kind: "set", c: "capital", id: nid, data: { ...x, amount: take, ...pay, splitOf: cid } });
      parts.push({ id: nid, amt: take });
    }
    left -= take;
  }
  ops.push({ kind: "set", c: "carpay", id, data: { car, amount, method: m, note: String(note).slice(0, 300), at: now, by: who.uid, byName: who.name, parts, ...(c.br ? { br: c.br } : {}) } });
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
    const d = { ...x, paid: false }; for (const k of PAYF) delete d[k];
    ops.push({ kind: "set", c: "capital", id: cid, data: d });
  }
  ops.push({ kind: "set", c: "carpay", id, data: { ...p, status: "deleted", delAt: now, delBy: who.uid, delByName: who.name } });
  return { ops };
}
