/*
 * Phí vận chuyển, hoa hồng nhân viên sale ghi trên phiếu bán (CR-083, docs/spec/05 mục 5.5b). Hàm thuần, server.mjs gọi trong /api/set.
 * Trên phiếu: vcf {car, fee, paid, method} phí vận chuyển, slf (cùng dạng) hoa hồng, slr {car, amount, mv} trên phiếu khách trả hàng là
 * hoa hồng trừ lại. Khoản chi capital, tức công nợ, đi theo phiếu trong cùng một lần ghi: thêm, sửa, hủy, khôi phục không cần gọi gì thêm.
 * Nhân viên sale nằm chung danh bạ carriers với kind "sale", nên trả nợ, hủy lần trả, sửa trên bảng dùng lại vanchuyen.mjs.
 * trip: "mv-<phiếu>" hoặc "bm-<phiếu chi nhánh>" là phí, "sl-<phiếu>" là hoa hồng, "sr-<phiếu>" là hoa hồng trừ lại (số âm).
 */
import { feeBad, feeOps, tripIds, tripDelIds } from "./vanchuyen.mjs";
import { usableAt, MAIN } from "./share.mjs";
import { discBad, hhBad } from "./kenhban.mjs";

const live = (x) => !!x && typeof x === "object" && x.status !== "deleted";
const S = (c) => c === "moves" || c === "bmoves", vn = (n) => Math.round(n).toLocaleString("vi-VN"), rnd = (n) => Math.round(+n || 0);
const J = (x) => JSON.stringify(x || 0);

// Câu báo lỗi của phần kênh bán, giảm giá, phí, hoa hồng; "" nếu được. Chỉ xét phần vừa đổi.
export function phiBad(db, c, prev, next) {
  if (c === "carriers" && live(next)) return J(prev?.hh) === J(next.hh) && prev?.kind === next.kind && prev ? "" : hhBad(next); // CR-086
  if (!S(c) || !live(next)) return "";
  const doi = (k) => J(prev?.[k]) !== J(next[k]), ban = next.type === "out" && next.reason !== "other", noi = c === "bmoves" ? next.br || "" : MAIN;
  if (doi("disc") || doi("lines")) { const m = discBad(next); if (m) return m; }
  if (doi("kenh") && next.kenh && (typeof next.kenh !== "string" || next.kenh.length > 40)) return "Tên kênh bán tối đa 40 ký tự";
  const o = (id) => { const x = db.carriers?.[id]; return live(x) && !usableAt(x, noi, "carriers") ? `${x.name} không dùng ở nơi bán này. Admin, Chủ shop bật "Dùng chung" trước` : ""; };
  for (const k of ["vcf", "slf"]) {
    const z = next[k]; if (!z || !doi(k)) continue;
    if (!ban) return "Phí vận chuyển, hoa hồng chỉ ghi ở phiếu bán";
    const x = db.carriers?.[z.car], sale = k === "slf";
    if (sale && +z.fee > 0 && !(live(x) && x.kind === "sale")) return z.car ? "Người này không phải nhân viên sale, chọn lại" : "Chọn nhân viên sale nhận hoa hồng";
    if (!sale && x?.kind === "sale") return "Đây là nhân viên sale, chọn đơn vị vận chuyển";
    const m = feeBad(db, { fee: z.fee, paid: z.paid, car: z.car || "" }); if (m) return sale ? m.replace(/phí vận chuyển/i, "hoa hồng") : m;
    const p = o(z.car); if (p) return p;
  }
  if (next.slr && doi("slr")) {
    if (next.type !== "ret") return "Trừ hoa hồng chỉ ghi ở phiếu khách trả hàng";
    const x = db.carriers?.[next.slr.car], a = +next.slr.amount;
    if (!(a > 0 && a <= 1e12)) return "Số hoa hồng trừ lại không hợp lệ";
    if (!live(x) || x.kind !== "sale") return "Nhân viên sale này không còn, chọn lại";
  }
  return "";
}

// db: dữ liệu sau khi phiếu đã đổi. Trả { ops } hoặc { status, error }.
export function phiSync(db, c, id, prev, next, who) {
  if (!S(c)) return { ops: [] };
  const on = live(next), was = live(prev), ops = [], br = next?.br || prev?.br || "", kh = db.partners?.[next?.partner]?.name || "khách lẻ", ten = (x) => db.carriers?.[x]?.name || "";
  const ref = c === "bmoves" ? { br } : { move: id }, amt = (i) => rnd(db.capital[i].amount);
  for (const [k, trip, cat, note] of [["vcf", (c === "bmoves" ? "bm-" : "mv-") + id, "Vận chuyển bán hàng", (z) => `Phí vận chuyển${z.car ? " " + ten(z.car) : ""} · đơn của ${kh}`], ["slf", "sl-" + id, "Hoa hồng bán hàng", (z) => `Hoa hồng ${ten(z.car)} · đơn của ${kh}`]]) {
    if (on === was && J(prev?.[k]) === J(next?.[k])) continue;
    const del = new Set(tripDelIds(db, trip)), giu = tripIds(db, trip).filter((i) => !del.has(i)), K = giu.reduce((a, i) => a + amt(i), 0), z = on && +next[k]?.fee > 0 ? next[k] : null;
    if (on && was && K) { // đang sửa đơn mà đã có lần trả ở màn công nợ
      const cu = db.capital[giu[0]].car || "", t = `Đơn này đã trả ${vn(K)} đ ${k === "slf" ? "hoa hồng" : "phí vận chuyển"} cho ${ten(cu)} ở màn công nợ.`;
      if (!z || z.car !== cu) return { status: 409, error: t + " Hủy lần trả đó trước khi bỏ hoặc đổi người nhận" };
      if (rnd(z.fee) < K) return { status: 409, error: t + " Số tiền không thấp hơn số đó được" };
    }
    for (const i of del) ops.push({ kind: "del", c: "capital", id: i });
    if (!z || rnd(z.fee) <= K) continue;
    let ma = trip.slice(0, 170); while ([ma + "-phi", ma + "-phi-n"].some((i) => giu.includes(i))) ma += "x"; // khoản đã trả đang giữ mã cũ
    ops.push(...feeOps(trip, ma, { fee: rnd(z.fee) - K, paid: z.paid, method: z.method, car: z.car || "", at: next.at || Date.now(), cat, note: note(z), ref, who }));
  }
  // Hoa hồng trừ lại: tổng các khoản của phiếu trả luôn bằng −amount; phần đã tính vào một lần trả thì ghi bù, không sửa lần trả cũ
  if (on !== was || J(prev?.slr) !== J(next?.slr)) {
    const trip = "sr-" + id, del = new Set(tripDelIds(db, trip)), giu = tripIds(db, trip).filter((i) => !del.has(i)), nguoi = [...new Set([...giu.map((i) => db.capital[i].car), ...(on && next.slr ? [next.slr.car] : [])])];
    for (const i of del) ops.push({ kind: "del", c: "capital", id: i });
    nguoi.forEach((car, n) => {
      const d = (on && next.slr?.car === car ? -rnd(next.slr.amount) : 0) - giu.filter((i) => db.capital[i].car === car).reduce((a, i) => a + amt(i), 0); if (!d) return;
      let ma = `${trip.slice(0, 170)}-${n}`; while (giu.includes(ma)) ma += "x";
      ops.push({ kind: "set", c: "capital", id: ma, data: { kind: "exp", cat: "Hoa hồng bán hàng", method: "cash", note: d < 0 ? `Trừ hoa hồng ${ten(car)} · ${kh} trả hàng` : `Bỏ trừ hoa hồng ${ten(car)} · phiếu trả hàng đã đổi`, at: (on ? next : prev)?.at || Date.now(), trip, car, ...ref, by: who.uid, byName: who.name, amount: d, paid: false } });
    });
  }
  const M = new Map(ops.map((o) => [o.id, o])); return { ops: [...M.values()] }; // cùng một mã vừa bỏ vừa ghi lại: chỉ ghi
}
