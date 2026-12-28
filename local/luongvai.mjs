/*
 * Chấm công, lương ở phần Bán vải (CR-079): dùng nguyên luật của luong.mjs, file này chỉ đổi dữ liệu qua lại. Hàm thuần, dùng chung cho server
 * và màn hình (server ghép luong.mjs, file này rồi kamy-luong.js thành /vai/kamy-luong.js, dòng import bỏ lúc ghép; ba file chung phạm vi nên đừng đặt trùng tên).
 * Bên vải khoản chi nằm ở expenses: khoản ứng { cat:"salary", adv: tên }, khoản lương cũ gộp nhiều người { staff: { days, list } },
 * lần trả từ CR-079 { cat:"salary", eid, salm, advs: {id khoản ứng: số}, trud }. emps, attend, settings/luong giống Kamyhome; ngày công mặc định 30.
 * Khoản cũ được xem như nhiều lần trả riêng: "<id>#<thứ tự>" là phần của một người, thêm "-" ở cuối là phần âm của người đó chuyển sang lần sau.
 */
import { lgStep, lgVal, lgDay, lgNm, LG_CAT } from "./luong.mjs";
const LV_WD = 30, lvSo = (x) => +String(x ?? "").replace(",", ".") || 0, lvK = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/[\s.\-_–—]+/g, ""); // như nameKey của app vải
const lvPhan = (x, days) => (x.net != null ? +x.net || 0 : Math.max(0, Math.round((+x.sal || 0) - lvSo(x.off) * (days > 0 ? (+x.sal || 0) / days : 0))));
const lvLuong = (e) => e?.cat === "salary";

/** Dữ liệu bên vải theo dạng luong.mjs đọc. */
export function lvDB(v) {
  const S = v.settings || {}, L = S.luong || {}, X = v.expenses || {}, capital = {}, ten = new Map(Object.values(v.emps || {}).map((e) => [(e?.br || "") + "|" + lvK(e?.name), e?.name]));
  for (const [id, e] of Object.entries(X)) {
    if (!e) continue;
    const goi = (n) => ten.get((e.br || "") + "|" + lvK(n)) || n, o = { kind: e.cat === "inv" ? "inv" : e.cat === "inc" ? "inc" : "exp", ...(e.br ? { br: e.br } : {}), cat: lvLuong(e) ? LG_CAT : e.cat, amount: +e.amount || 0, method: e.method, note: e.note, at: e.at, paid: e.paid !== false, paidAt: e.paidAt || e.at, byName: e.by, paidByName: e.paidBy || e.by, ...(e.salm ? { salm: e.salm } : {}) };
    if (!lvLuong(e)) capital[id] = o;
    else if (e.adv) capital[id] = { ...o, adv: 1, emp: goi(e.adv), ...(e.eid ? { eid: e.eid } : {}) };
    else if (e.eid) capital[id] = { ...o, emp: e.emp, eid: e.eid, ...(e.advs ? { advs: e.advs } : {}), ...(e.trud ? { trud: e.trud } : {}) };
    else if (Array.isArray(e.staff?.list)) e.staff.list.forEach((x, i) => {
      if (!String(x?.name || "").trim()) return;
      const net = lvPhan(x, +e.staff.days || LV_WD), advs = {};
      for (const a of x.advs || []) advs[a] = +X[a]?.amount || 0;
      for (const a of x.oweOf || []) (X[a]?.staff?.list || []).forEach((y, j) => { if (lvK(y.name) === lvK(x.name) && +y.net < 0) advs[`${a}#${j}-`] = -y.net; });
      capital[`${id}#${i}`] = { ...o, emp: goi(x.name), amount: Math.max(0, net), advs };
      if (net < 0) capital[`${id}#${i}-`] = { ...o, emp: goi(x.name), amount: -net, adv: 1, am: 1 };
    });
    else capital[id] = { ...o, emp: "" }; // lương ghi ở chi phí cố định, ghi nhiều khoản: không biết của ai
  }
  return { emps: v.emps || {}, attend: v.attend || {}, capital, branches: Object.fromEntries((S.branches?.list || []).filter((b) => b?.id).map((b) => [b.id, { name: b.name }])), settings: { luong: { ...L, wd: L.wd?.length ? L.wd : [{ f: "", v: LV_WD }], ot: L.ot || [] } } };
}
const lvThg = (m) => (m ? m.slice(5) + "/" + m.slice(0, 4) : ""), lvTien = (n) => (+n || 0).toLocaleString("vi-VN") + " đ", lvNgay = (d) => String(d || "").split("-").reverse().join("/");
function lvViec(v, b, id) { // dòng nhật ký
  const e = v.emps?.[b.emp || id], ten = e?.name || b.name || "";
  switch (b.a) {
    case "mark": return `Sửa chấm công ngày ${lvNgay(b.day)}`;
    case "wd": return `Đổi ngày công từ tháng ${lvThg(b.ym)}: ${b.v}`;
    case "ot": return `Đổi giá tăng ca ${ten ? "riêng của " + ten : "chung"}: ${b.v === null ? "theo giá chung" : lvTien(b.v)}`;
    case "add": return `Thêm nhân viên ${b.name}, lương ${lvTien(b.base)}`;
    case "edit": return `Sửa thông tin ${ten}${b.name && b.name !== ten ? ", tên mới " + b.name : ""}${b.base !== undefined ? ", lương " + lvTien(lgVal(e?.base, b.ym)) + " → " + lvTien(b.base) : ""}`;
    case "pay": return `Trả lương ${ten} tháng ${lvThg(b.ym)}: ${lvTien(b.want)}`;
    case "adv": return `Ứng lương ${ten}: ${lvTien(b.amount)}`;
    case "tru": return `${b.on ? "Chuyển" : "Bỏ chuyển"} phần trả dư tháng ${lvThg(b.ym)} của ${ten} sang trừ lần sau`;
    case "off": return `${ten} nghỉ làm, ngày cuối ${lvNgay(b.day)}`;
    case "back": return `${ten} đi làm lại từ ${lvNgay(b.day)}`;
    case "del": return `Xóa nhân viên ${ten}`;
    default: return `Chuyển khoản lương cũ sang tháng trước`;
  }
}
/** Một thao tác ở màn lương. Trả { ops, need } theo dạng lệnh ghi của app vải, hoặc { status, error }. */
export function lvStep(v, b, who, now, nid) {
  const r = lgStep(lvDB(v), b, who, now, nid); if (!r.ops) return r;
  const M = new Map(), ops = [], giu = (id) => { if (!M.has(id)) M.set(id, structuredClone(v.expenses[id])); return M.get(id); };
  for (const o of r.ops) {
    if (o.kind === "del") { ops.push({ type: "del", c: o.c === "capital" ? "expenses" : o.c, id: o.id }); continue; }
    const d = o.data;
    if (o.c === "logs") { ops.push({ type: "set", c: "logs", id: o.id, data: { act: "luong", what: `${d.title}: ${d.detail}`, ref: d.data?.id || "", at: now, by: who.name } }); continue; }
    if (o.c !== "capital") { ops.push({ type: "set", c: o.c, id: o.id, data: d }); continue; }
    const [id, k] = o.id.split("#");
    if (v.expenses?.[id]) { // khoản đã có: chỉ đổi tên người hoặc tháng lương
      const e = giu(id); if (d.salm) e.salm = d.salm;
      if (k !== undefined) e.staff.list[parseInt(k, 10)].name = d.emp; else if (e.adv) { e.adv = d.emp; if (e.eid) e.emp = d.emp; } else e.emp = d.emp;
      continue;
    }
    const { kind, byName, by, paidBy, paidByName, adv, ...x } = d;
    ops.push({ type: "set", c: "expenses", id, data: { ...x, cat: "salary", partner: "", by: who.name, paidBy: who.name, ...(adv ? { adv: d.emp } : {}) } });
  }
  for (const [id, data] of M) ops.push({ type: "set", c: "expenses", id, data });
  if (ops.length && !ops.some((o) => o.c === "logs") && (b.a !== "mark" || r.need)) ops.push({ type: "set", c: "logs", id: nid + "-l", data: { act: "luong", what: lvViec(v, b), ref: b.emp || r.id || "", at: now, by: who.name } });
  return { ...r, ops };
}
const lvEq = (a, b, bo) => { const f = (x) => JSON.stringify(Object.keys(x || {}).filter((k) => !bo.includes(k) && x[k] !== undefined).sort().map((k) => [k, x[k]])); return f(a) === f(b); };
/** Khoản lương ghi thẳng vào expenses (ngoài màn lương): "luong-lock" lần trả lương chỉ ghi, hủy ở màn lương; "luong-used" khoản đã trừ vào lương; "" là được. */
export function lvLock(v, o) {
  const cu = v.expenses?.[o.id], moi = o.type === "del" ? undefined : o.data;
  if (![cu, moi].some(lvLuong) && ![cu, moi].some((x) => x?.eid)) return "";
  if (cu && moi && lvEq(cu, moi, ["imgs"])) return "";
  if ([cu, moi].some((x) => x?.eid && !x.adv) || (!cu && moi?.eid)) return "luong-lock";
  if (cu && !(moi && lvEq(cu, moi, ["imgs", "note"])) && Object.values(v.expenses).some((x) => x?.eid && Object.keys(x.advs || {}).some((k) => k === o.id || k.startsWith(o.id + "#")))) return "luong-used";
  return "";
}
/** Người không ghi chi phí, không xem báo cáo: bỏ số lương của từng người, giữ số tiền của khoản chi để tồn quỹ vẫn đúng. */
export function lvHide(w, c, id, d) {
  if (!d || w.rights.e_edit || w.rights.r_view) return d;
  if (c === "emps") return { name: d.name, br: d.br, per: d.per, from: d.from, at: d.at };
  if (c === "settings" && id === "luong") return { at: d.at };
  if (c === "settings" && id === "costs") { const { staff, ...x } = d; return x; }
  if (c !== "expenses" || !lvLuong(d)) return d;
  const o = { note: "Lương nhân viên" }; for (const k of ["cat", "amount", "method", "at", "br", "by", "partner", "paid", "paidAt", "paidBy", "imgs"]) if (d[k] !== undefined) o[k] = d[k];
  return o;
}
/** Danh sách lương cũ (settings/costs.staff) thành hồ sơ nhân viên, một lần cho mỗi bản dữ liệu. */
export function lvMigrate(v, now, nid) {
  const S = v.settings || {}, c = S.costs, X = Object.entries(v.expenses || {}), no = c?.staffMv ? [] : X.filter(([, e]) => lvLuong(e) && (e.adv || e.staff)); if ((!c && !no.length) || c?.staffMv) return [];
  const ops = [], co = new Set(Object.values(v.emps || {}).map((e) => (e.br || "") + "|" + lvK(e.name))), from = lgDay(now).slice(0, 7), D = lvDB(v).capital;
  const them = (n, br, sal) => { const name = String(n || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 60), k = br + "|" + lvK(name); if (!name || co.has(k)) return; co.add(k); ops.push({ type: "set", c: "emps", id: nid(), data: { name, br, base: [{ f: "", v: Math.max(0, Math.round(+sal || 0)) }], per: [{ s: "", e: "" }], from, createdAt: now, at: now } }); };
  const staff = c?.staff || {}; for (const k of ["_", ...Object.keys(staff).filter((x) => x !== "_")]) for (const x of staff[k]?.list || []) them(x?.name, k === "_" ? "" : k, x?.sal);
  // Người không còn trong danh sách mà còn tiền ứng, phần âm chưa trừ: giữ lại với lương 0 để không mất khoản đó
  for (const [k, x] of Object.entries(D)) if (x.adv && x.amount > Object.values(D).reduce((a, y) => a + (+y.advs?.[k] || 0), 0)) them(x.emp, x.br || "", 0);
  if (!S.luong) ops.push({ type: "set", c: "settings", id: "luong", data: { wd: [{ f: "", v: Math.min(31, Math.max(1, Math.round(+(staff._ || Object.values(staff)[0])?.days || LV_WD))) }], ot: [], at: now } });
  ops.push({ type: "set", c: "settings", id: "costs", data: { items: [], ...c, staffMv: 1 } }); return ops;
}
