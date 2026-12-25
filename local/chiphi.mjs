/*
 * Chi phí, lương thuộc nơi nào (CR-009 đợt 3, docs/spec/04 mục 4.2a). Hàm thuần, dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-chinhanh.js, nên trong đây không import).
 * capital.br: chi nhánh chịu khoản chi; không có hoặc "" là cửa hàng chính. Chỉ khoản kind "exp".
 */
export const SAL = "Lương nhân viên";
const liveC = (x) => !!x && typeof x === "object" && x.status !== "deleted";
// Phí chuyển hàng không ghi br: tính cho chi nhánh nhận (theo phiếu chi nhánh, phiếu chuyển).
export function capBr(db, x) {
  if (!x || x.kind !== "exp") return "";
  if (typeof x.br === "string") return x.br;
  return db.bmoves?.[x.bmove || x.trip]?.br || db.transfers?.[x.bmove || x.trip]?.br || "";
}
export function capBad(db, prev, next) {
  if (!next || next.br === undefined || next.br === "") return "";
  if (typeof next.br !== "string") return "Nơi chịu chi phí không hợp lệ";
  if (next.kind !== "exp") return "Góp vốn, đầu tư, rút tiền chỉ ghi ở cửa hàng chính";
  if (next.br !== prev?.br && !liveC(db.branches?.[next.br])) return "Chi nhánh này không còn, chọn lại nơi chịu chi phí";
  return "";
}
// Tổng chi phí của một nơi trong kỳ: { exp: chi phí khác, sal: lương, due: chưa trả, L: các khoản }
export function costSum(db, list, br, f, t) {
  const L = list.filter((x) => liveC(x) && x.kind === "exp" && (x.at || 0) >= f && (x.at || 0) <= t && capBr(db, x) === br), s = (fn) => L.filter(fn).reduce((a, x) => a + (+x.amount || 0), 0);
  return { exp: s((x) => x.cat !== SAL), sal: s((x) => x.cat === SAL), due: s((x) => x.paid === false), L };
}
const nm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
const ym = (t) => { const d = new Date(+t || 0); return d.getFullYear() * 12 + d.getMonth(); };
// Người đã có khoản lương trong cùng tháng, ở bất kỳ nơi nào; khoản ứng (CR-061) không phải khoản lương
export const salDups = (list, names, at) => list.filter((x) => liveC(x) && x.kind === "exp" && x.cat === SAL && x.emp && !x.adv && ym(x.at) === ym(at) && names.some((n) => nm(n) === nm(x.emp)));
