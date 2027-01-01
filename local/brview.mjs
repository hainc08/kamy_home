/*
 * Nhân viên chi nhánh chỉ nhận và chỉ ghi dữ liệu của chi nhánh mình (CR-009 đợt 1, docs/spec/07 mục 7.4). Hàm thuần.
 * Danh sách cho phép: nhóm không có ở see() thì không gửi, nên nhóm dữ liệu mới mặc định bị ẩn.
 * rep: người này được xem báo cáo, lãi của chi nhánh (r_profit) nên được nhận giá vốn.
 */
import { usableAt } from "./share.mjs";
import { capBr, SAL } from "./chiphi.mjs";

export const COST_F = ["cost", "costPrev", "costLock", "cfab", "cdel"];
const HIDE_T = ["fee", "feeM", "feePd", "car"], ND = ["nd", "ndAt", "ndNote", "ndBy", "ndByName", "ndUp", "ndH", "ndBr"], NO_COST = ["p_cost", "r_view", "r_profit"];
const isO = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const omit = (d, keys) => { const x = { ...d }; for (const k of keys) delete x[k]; return x; };
const bare = (L) => (Array.isArray(L) ? L.map((l) => (isO(l) ? omit(l, ["cost"]) : l)) : L);
const slips = (db, br) => [...Object.values(db.bmoves || {}), ...Object.values(db.bpays || {})].filter((x) => x?.br === br);
const inBr = (db, br, uid) => (db.branches?.[br]?.staff || []).includes(uid);

// used: khách, xưởng đã có trên phiếu của chi nhánh; truyền vào khi lọc nhiều bản để khỏi dò lại.
export function usedAt(db, br) {
  const s = new Set();
  for (const x of slips(db, br)) { if (x.partner) s.add("p:" + x.partner); if (x.unit) s.add("u:" + x.unit); }
  return s;
}
export function see(db, br, uid, c, id, d, rep, used = null) {
  if (!isO(d)) return undefined;
  const U = () => (used ||= usedAt(db, br));
  switch (c) {
    case "products": return rep ? d : omit(d, COST_F);
    case "bmoves": {
      if (d.br !== br) return undefined;
      const x = { ...omit(d, ["mdata"]), ...(rep || !d.lines ? {} : { lines: bare(d.lines) }) };
      if (!d.buy || rep || db.staff?.[uid]?.rights?.b_in === true) return x;
      return { ...omit(x, ["sup", "supName", "sPaid", "payM"]), lines: (x.lines || []).map((l) => omit(l, ["unit"])) }; // phiếu nhập NCC: chỉ người được nhập, người xem lãi thấy giá, nhà cung cấp
    }
    case "transfers": {
      if (d.br !== br) return undefined;
      const x = omit(d, HIDE_T);
      if (!rep) for (const k of ["lines", "recv", "hold"]) if (x[k]) x[k] = bare(x[k]);
      return x;
    }
    case "bpays": case "chat": return d.br === br ? d : undefined;
    case "picks": return d.pbr === br ? d : undefined; // pbr: phiếu sắp hàng của chi nhánh. picks.br là phiếu cửa hàng chính sắp để chuyển sang chi nhánh
    case "capital": { // chi phí của chi nhánh, chỉ người được xem lãi; không gửi tên, lương tháng của từng người
      if (!rep || d.kind !== "exp" || capBr(db, d) !== br) return undefined;
      const x = omit(d, ["emp", "salBase", "offDays", "workDays", "adv", "advs", "eid", "salm", "lamDays", "otN", "otM", "trud", "car", "trip", "carpay", "splitOf"]);
      return { ...x, br, ...(d.cat === SAL ? { note: "" } : {}) };
    }
    case "emps": return d.br === br && db.staff?.[uid]?.rights?.l_cong === true ? omit(d, ["base", "ot", "tru"]) : undefined; // chấm công của chi nhánh, không có lương (CR-077)
    case "attend": return d.br === br && db.staff?.[uid]?.rights?.l_cong === true ? d : undefined;
    case "partners":
      if (d.kind !== "customer" || !(usableAt(d, br, c) || d.branch === br || U().has("p:" + id))) return undefined;
      { const x = d.ndBr === br ? d : omit(d, ND); return Array.isArray(d.xn) ? { ...x, xn: d.xn.filter((y) => y.br === br) } : x; } // xn: lần xóa công nợ của chi nhánh này (CR-114)
    case "carriers": return usableAt(d, br, c) ? d : undefined;
    case "bprice": return id.startsWith(br + "__") ? d : undefined;
    case "munits": return U().has("u:" + id) ? { name: d.name || "", stage: d.stage || "" } : undefined;
    case "branches": return id === br ? d : undefined;
    case "staff": return id !== uid ? undefined : rep || !isO(d.rights) ? d : { ...d, rights: { ...d.rights, ...Object.fromEntries(NO_COST.map((k) => [k, false])) } };
    case "members": return id === uid ? d : inBr(db, br, id) ? { name: d.name || "" } : undefined;
    case "reads": case "nreads": return id === uid ? d : undefined;
    case "notifs": return d.by === uid || (Array.isArray(d.to) && d.to.includes(uid)) ? d : undefined;
    case "settings":
      if (id === "openstock" && db.staff?.[uid]?.rights?.f_edit === true) return { at: d.at || 0, rows: (Array.isArray(d.rows) ? d.rows : []).filter((r) => r?.k === "b" && r.br === br).map((r) => (rep ? r : { ...omit(r, ["val", "np"]), lines: bare(r.lines) })) }; // tồn đầu kỳ của chi nhánh (CR-051)
      return id === "app" || id === "stages" ? d : undefined;
    case "meta": case "pin": return d;
    default: return undefined;
  }
}

// Ghi vào dữ liệu của nơi khác: true là chặn (403). Quyền chi tiết vẫn kiểm riêng ở rightcheck.mjs.
export function brBlock(db, br, uid, c, id, prev, next) {
  const all = (f) => [prev, next].every((x) => !x || f(x));
  switch (c) {
    case "bmoves": case "bpays": case "chat": return !all((x) => x.br === br);
    case "picks": return !all((x) => x.pbr === br && !x.br);
    case "partners": return !all((x) => x.kind === "customer" && x.branch === br);
    case "carriers": return !all((x) => x.br === br); // đơn vị vận chuyển, nhân viên sale của chi nhánh (CR-083)
    case "products": return !prev || !next || [...new Set([...Object.keys(prev), ...Object.keys(next)])].some((k) => k !== "loc_" + br && k !== "specs" && k !== "updatedAt" && JSON.stringify(prev[k]) !== JSON.stringify(next[k]));
    case "bprice": return !id.startsWith(br + "__");
    case "members": case "reads": case "nreads": return id !== uid;
    case "notifs": case "logs": return false;
    default: return true;
  }
}

// Giá vốn hiện tại của một mã, màu: như pcost trong app.
export const pcost = (db, code, color) => { const p = db.products?.[code]; return Math.max(0, Math.round((+p?.cost || 0) + (+p?.cdel?.[color] || 0))); };
const k3 = (l) => [l?.code, l?.color, l?.size].join("|");
export const costLines = (db, L, old) => (Array.isArray(L) ? L.map((l) => { if (!isO(l)) return l; const o = (old || []).find((x) => k3(x) === k3(l)); return { ...l, cost: o ? +o.cost || 0 : pcost(db, l.code, l.color) }; }) : L);
/* Bổ sung những gì máy chi nhánh không biết trước khi ghi. kind: set | merge | update. Trả data đã bổ sung. */
export function fill(db, br, kind, c, prev, data) {
  let d = data;
  const put = (o) => { d = { ...d, ...o }; };
  if (!prev && c === "chat") put({ br });
  if (!prev && c === "picks") put({ pbr: br });
  if (!prev && c === "carriers" && !d.br) put({ br });
  if (!prev && c === "partners" && !d.branch) put({ branch: br });
  if (c === "bmoves" && Array.isArray(d.lines)) put({ lines: costLines(db, d.lines, prev?.lines) });
  if (kind === "set" && prev) {
    const hid = c === "products" ? COST_F : c === "bmoves" ? ["mdata"] : c === "partners" ? [...(prev.ndBr !== br ? ND : []), "xn"] : [];
    for (const k of hid) { if (Object.hasOwn(prev, k)) put({ [k]: prev[k] }); else d = omit(d, [k]); }
  }
  if (c === "partners" && kind !== "set" && "xn" in d) d = omit(d, ["xn"]);
  if (c === "partners" && kind !== "set" && prev && prev.ndBr !== br) d = omit(d, prev.nd ? ND : []);
  return d;
}
