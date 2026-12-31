/*
 * Mỗi lần ghi dữ liệu cần quyền chi tiết nào (CR-023, docs/spec/07 mục 7.4). Hàm thuần, server.mjs gọi vào, hiện áp cho Chủ shop.
 * Bám theo chỗ app kiểm quyền ở từng nút. App ghi từng bản một: phần tự ghi kèm (bán thì trừ tồn, thu tiền trên phiếu) đi theo quyền
 * của việc chính. App thêm nhóm dữ liệu hoặc trường tự cập nhật mới thì thêm vào đây kèm ca ở test/rightcheck.test.mjs.
 */
import { isLoc } from "./vitri.mjs";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SELL = ["s_in", "s_ret", "s_out", "s_rets"];
const MOVE = { in: ["s_in"], ret: ["s_ret"], out: ["s_out"], rets: ["s_rets"], adj: ["s_count"] };
const BRANCH = { out: ["s_out"], ret: ["s_ret"], xout: ["s_out"], wsh: ["s_out"], xin: ["s_in"], badj: ["s_count"] }; // phiếu của chi nhánh
const BR_FEE = new Set(["fee", "feeM", "feeCap", "updatedAt"]); // phí chuyển hàng app ghi thêm ngay sau khi lưu phiếu
const STOCK = [...SELL, "p_add", "p_edit", "o_edit", "o_cancel", "m_edit", "m_done", "m_pay", "i_edit", "f_edit", "s_count"]; // việc có làm đổi tồn, giá vốn
const PROD_AUTO = new Set(["stock", "cost", "costPrev", "costLock", "mrates", "cfab", "cdel", "stages", "updatedAt"]); // stages: công đoạn của mã (CR-020)
const COST = new Set(["cost", "costPrev", "costLock", "cfab", "cdel"]); // giá vốn: chỉ đổi khi nhập hàng, sửa mã, sản xuất, giá thành, hủy phiếu (CR-024 mục 7)
const COSTW = ["s_in", "p_edit", "p_add", "m_done", "m_edit", "i_edit", "f_edit", "o_cancel"];
const ND = new Set(["nd", "ndAt", "ndNote", "ndBy", "ndByName", "ndUp", "ndH", "ndBr"]);
const MAT_AUTO = new Set(["stock", "price", "lastPrice", "pricePrev", "imgs", "colors", "allQty", "updatedAt"]);

// Trả danh sách nhóm quyền: mỗi nhóm cần có ít nhất một quyền trong nhóm. Rỗng: không cần quyền chi tiết.
export function needRights(kind, c, id, prev, next, db = {}) {
  const add = prev === undefined, del = kind === "del", d = next || prev || {}, a = prev || {};
  const ch = new Set([...Object.keys(a), ...Object.keys(next || {})].filter((k) => !same(a[k], next?.[k]))), in_ = (S) => [...ch].every((k) => S.has(k));
  const cut = del || (a.status === "deleted") !== (next?.status === "deleted"); // hủy, xóa, khôi phục
  if (del && add) return []; // xóa cái không còn (đổi mã xong app xóa lại mã cũ)
  switch (c) {
    case "products": {
      if (add) return [["p_add"]];
      if (del) return [["p_del"]];
      const stop = ch.delete("stop"), loc = [...ch].filter((k) => isLoc(k) || k === "specs"); // vị trí để hàng (CR-019), thông số (CR-089): ai mở được mã ở nơi đó thì ghi được
      loc.forEach((k) => ch.delete(k));
      if (loc.length && !stop && [...ch].every((k) => k === "updatedAt")) return [];
      return [...(stop ? [["p_del"]] : []), ...(!in_(PROD_AUTO) ? [["p_edit"]] : stop && [...ch].every((k) => k === "updatedAt") ? [] : [STOCK]), ...([...ch].some((k) => COST.has(k)) ? [COSTW] : [])];
    }
    case "moves": {
      if (add) return [d.type === "in" && d.reason === "prod" ? ["m_done"] : d.type === "in" && d.reason === "init" ? ["s_in", "p_add", "p_edit"] : MOVE[d.type] || ["p_edit"]];
      if (!cut) return [["o_edit"]];
      return [["o_cancel", ...(Object.values(db.mprod || {}).some((x) => x.moveId === id) ? ["m_edit"] : [])]]; // xóa phiếu hoàn thiện kéo theo phiếu nhập của nó
    }
    case "payments": {
      const slip = !!d.move && Object.hasOwn(db.moves || {}, d.move);
      if (add) return [["k_pay", ...(slip ? [...SELL, "o_edit"] : [])]];
      return [del ? ["y_del", ...(slip ? ["o_edit", "o_cancel"] : [])] : ["k_pay"]];
    }
    case "partners":
      if (del) return [["k_del"]];
      if (add) return [["k_edit", ...SELL, "s_pick"]]; // thêm nhanh khách ngay lúc lập phiếu
      if ([...ch].every((k) => ND.has(k))) return [["k_edit", "k_pay"]]; // nợ đầu kỳ
      return [[...ch].every((k) => k === "branch" || k === "updatedAt") ? ["k_edit", ...SELL, "s_pick"] : ["k_edit"]];
    case "carriers": return [del ? ["k_del"] : add ? ["k_edit", ...SELL, "s_pick"] : ["k_edit"]]; // đơn vị vận chuyển (CR-014 B): thêm nhanh ngay lúc lập phiếu
    case "picks": return [cut ? ["s_pick", "o_cancel"] : !add && next.status === "done" && a.status !== "done" ? ["s_pickok"] : ["s_pick"]];
    case "ships": return [add || cut ? ["s_pick"] : ["s_pick", "s_out"]];
    case "cutords": return [["m_edit"]];
    case "mprod": {
      if (cut) return [["m_edit", ...(Object.values(db.bmoves || {}).some((x) => x.mdoc === id) ? ["o_cancel"] : [])]];
      if (add) return [["m_edit", ...(d.br ? ["s_out"] : []), ...(d.moveId ? ["m_done"] : [])]]; // br: chi nhánh gửi lại xưởng
      return [in_(new Set(["lines", "wage", "xwage", "wlog"])) ? ["m_pay", "m_edit"] : ["m_edit"]];
    }
    case "munits": return [["m_edit"], ...(cut ? [["d_del"]] : [])]; // d_del: xóa danh mục chưa phát sinh (CR-029, CR-031)
    case "mpay": return [d.kind === "pen" ? ["m_pay", "m_edit"] : ["m_pay"]]; // pen: tiền đền ghi cùng phiếu may
    case "capital": return [d.kind === "draw" ? ["y_draw"] : ["i_edit", ...(d.bmove && Object.hasOwn(db.bmoves || {}, d.bmove) ? ["s_out"] : [])]]; // bmove: phí chuyển hàng chi nhánh
    case "mats": return [!add && !del && in_(MAT_AUTO) ? ["f_edit", "m_edit", "m_done"] : ["f_edit"], ...(del ? [["d_del"]] : [])];
    case "matmv": return [d.type !== "buy" && (d.auto || d.prod || d.fle) ? ["f_edit", "m_edit", "m_done"] : ["f_edit"]];
    case "bom": return [!add && !del && in_(new Set(["mats", "cmats", "vkh", "at", "by"])) ? ["f_edit", "m_edit"] : ["f_edit"]];
    case "matgroups": return [["f_edit"]]; // nhóm phụ kiện (CR-032)
    case "msup": return [["f_edit"], ...(del ? [["d_del"]] : [])];
    case "msupay": return [["i_edit"]];
    case "settings": return id === "app" ? [] : id === "fundopen" ? [["i_view"], ["r_profit"]] : [[id === "stages" ? "m_edit" : id === "openstock" ? "f_edit" : "i_edit"]];
    // Chi nhánh như cửa hàng chính (CR-043): lập theo loại phiếu, sửa cần o_edit, hủy và khôi phục cần o_cancel
    case "bmoves": return [add || (!cut && in_(BR_FEE)) ? BRANCH[d.type] || ["s_out", "s_in"] : [cut ? "o_cancel" : "o_edit"]];
    case "bpays": { // như payments: khoản đi kèm phiếu theo quyền của phiếu
      const slip = !!d.bmove && Object.hasOwn(db.bmoves || {}, d.bmove);
      if (add) return [["k_pay", ...(slip ? ["s_out", "s_ret", "o_edit"] : [])]];
      return [cut ? ["y_del", ...(slip ? ["o_edit", "o_cancel"] : [])] : ["k_pay"]];
    }
    case "bprice": return [["b_price", "p_edit"]]; // giá bán riêng của chi nhánh (CR-008); nơi nào, ai được: giaban.mjs
    case "ksclose": return [["k_pay"]]; // bản chốt sổ ngày, đếm tiền mặt (CR-034)
    case "chat": return [["c_send", ...(/^✂️/.test(d.text) ? ["m_edit"] : /^(📦|🚚)/u.test(d.text) ? ["s_pick"] : [])]]; // app tự báo khi có phiếu mới
    default: return []; // dữ liệu cá nhân, nhật ký, chứng từ, chi nhánh (theo vai trò)
  }
}
// has: (khóa quyền) => bool. true: thiếu quyền, không được ghi.
export const lacks = (has, kind, c, id, prev, next, db) => needRights(kind, c, id, prev, next, db).some((g) => !g.some(has));
