/*
 * Xóa được khi chưa phát sinh (CR-029, docs/spec/05). Hàm thuần, dùng chung cho server (409) và màn hình: server ghép file này
 * vào đầu /kamy-xoa.js, nên ở đây không import. Còn tồn, hoặc còn phiếu chưa hủy, chưa xóa dùng tới thì không xóa.
 * Phiếu đã hủy, đã xóa không tính. Nhóm dữ liệu mới có trỏ tới mã NVL, NCC, xưởng, khách, chi nhánh, mã hàng thì thêm vào SCAN.
 */
const NAME = {
  moves: "phiếu kho", bmoves: "phiếu chi nhánh", mprod: "phiếu sản xuất", matmv: "phiếu NVL, vải", mpay: "lần trả tiền công",
  msupay: "lần trả NCC", payments: "lần thu, chi tiền", bpays: "lần thu, chi ở chi nhánh", picks: "phiếu sắp hàng", ships: "phiếu giao",
  cutords: "phiếu cắt", transfers: "phiếu chuyển hàng", cutjobs: "việc cắt", shipjobs: "việc giao", partners: "khách của chi nhánh",
  delis: "đơn giao", capital: "khoản chi, khoản phí vận chuyển", carpay: "lần trả đơn vị vận chuyển", recons: "lần đối chiếu thừa, thiếu", emps: "nhân viên trong bảng lương", attend: "ngày chấm công",
};
// Nhóm dữ liệu → [trường trỏ tới mã, các nhóm phiếu cần soi]
const SCAN = {
  products: [["code"], ["moves", "bmoves", "mprod", "transfers", "picks", "ships", "cutords", "cutjobs", "shipjobs", "delis"]],
  mats: [["mat"], ["matmv", "mprod", "cutords", "cutjobs"]],
  msup: [["sup", "supId"], ["matmv", "msupay"]],
  munits: [["unit", "from", "to"], ["mprod", "mpay", "cutords", "cutjobs", "recons"]],
  partners: [["partner"], ["moves", "matmv", "payments", "bmoves", "bpays", "picks", "ships", "transfers", "delis"]],
  branches: [["br", "branch", "pbr"], ["bmoves", "bpays", "transfers", "partners", "delis", "picks", "capital", "emps", "attend"]],
  carriers: [["car"], ["capital", "carpay", "ships", "picks", "transfers", "matmv"]], // đơn vị vận chuyển (CR-014 B)
};
const live = (d) => !!d && typeof d === "object" && d.status !== "deleted" && d.st !== "cancel"; // st: phiếu chuyển hàng đã hủy (transfer.mjs)
function refers(v, keys, id, depth = 0) {
  if (!v || typeof v !== "object" || depth > 4) return false;
  if (Array.isArray(v)) return v.some((x) => refers(x, keys, id, depth + 1));
  for (const [k, x] of Object.entries(v)) if ((keys.includes(k) && x === id) || (x && typeof x === "object" && refers(x, keys, id, depth + 1))) return true;
  return false;
}
const qty = (s) => (typeof s === "number" ? s : s && typeof s === "object" ? Object.values(s).reduce((a, x) => a + (typeof x === "number" ? x : 0), 0) : 0);
const fmt = (n) => String(Math.round(n * 1000) / 1000).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Lý do không xóa được (rỗng: xóa được).
export function usedBy(db, coll, id) {
  const rule = SCAN[coll]; if (!rule) return [];
  const [keys, colls] = rule, d = db?.[coll]?.[id], out = [];
  const q = coll === "products" || coll === "mats" ? qty(d?.stock) : 0;
  if (q) out.push(`Còn tồn ${fmt(q)}${coll === "mats" && d?.unit ? " " + d.unit : ""}`);
  const nd = coll === "partners" || coll === "msup" || coll === "munits" ? Math.round(+d?.nd || 0) : 0; // nợ đầu kỳ ghi trên chính bản ghi (ndOf trong app)
  if (nd) out.push(`Còn nợ đầu kỳ ${fmt(Math.abs(nd))} đ`);
  for (const c of colls) {
    let n = 0;
    for (const x of Object.values(db?.[c] || {})) if (live(x) && refers(x, keys, id)) n++;
    if (n) out.push(`Có ${n} ${NAME[c]} đang dùng tới`);
  }
  return out;
}
export const useText = (L) => `Chưa xóa được: ${L.join("; ")}. Hủy hoặc xóa các phiếu đó, đưa tồn về 0 rồi mới xóa.`;
