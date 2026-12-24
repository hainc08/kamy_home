/*
 * CR-027: Nhân viên giao tìm mã, xem tồn và vị trí (không giá), lập phiếu sắp hàng của chính mình (docs/spec/06 mục 6.2).
 * Hàm thuần trên dữ liệu bộ nhớ; server.mjs ghi. Phiếu ghi đúng dạng app ghi (picks: partner, reason, lines, note, status, by, byName, at),
 * không có giá: người có quyền chuyển thành phiếu bán thì điền giá, lúc đó mới trừ kho, ghi công nợ.
 * Phiếu bị hủy, xóa không còn ở picks; trạng thái Đã hủy đọc từ nhật ký hủy, xóa (logs kind "pick"), như app ghi khi xóa.
 */
import { branchStock, inTransit } from "./transfer.mjs";
import { heldLines, liveDeli } from "./giaohang.mjs";
import { usableAt, MAIN } from "./share.mjs";
import { isLoc } from "./vitri.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const arr = (v) => (Array.isArray(v) ? v.map(String) : []);
const nz = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => +v).map(([k, v]) => [k, +v]));
const imgs = (p) => (Array.isArray(p?.images) && p.images.length ? p.images : p?.imageId ? [p.imageId] : []);
const live = (b) => b && b.status !== "deleted";
const bad = (status, error) => ({ status, error });
const sumQ = (L) => L.reduce((a, l) => a + (+l.qty || 0), 0);
export const REASONS = ["store", "online"];
export const KEEP_DAYS = 30; // phiếu đã hủy còn hiện ở trang việc trong 30 ngày

// Quyền "Lập phiếu sắp hàng" của Nhân viên giao: mặc định bật, Admin, Chủ shop tắt ở màn Nhân viên (accounts.pick = false).
export const canPick = (db, u) => u?.role === "ship" && own(db.accounts, u.uid)?.pick !== false;
// Ảnh Nhân viên giao được xem: chỉ ảnh đang gắn với một mã hàng.
export const imgOk = (db, id) => Object.values(db.products || {}).some((p) => imgs(p).includes(id));

const branchesOf = (db) => Object.entries(db.branches || {}).filter(([, b]) => live(b)).sort((a, b) => (+a[1].at || 0) - (+b[1].at || 0)).map(([id, b]) => ({ id, name: String(b.name || "") }));

// Mã hàng rút gọn: tên, màu, size, ảnh đầu, số còn theo "Màu__Size" ở kho tổng (main), từng chi nhánh (br), đang chuyển (go), vị trí (loc).
export function khoList(db, u) {
  const B = branchesOf(db), go = inTransit(db), BC = {}; // BC[mã][chi nhánh]["Màu__Size"]: gom một lần, không quét lại theo từng mã
  for (const b of B) for (const [k, v] of branchStock(db, b.id)) { if (!v) continue; const i = k.indexOf("|"), c = k.slice(0, i); ((BC[c] ||= {})[b.id] ||= {})[k.slice(i + 1)] = v; }
  for (const l of heldLines(db)) { const o = (go[l.code] ||= {}), k = l.color + "__" + l.size; o[k] = (o[k] || 0) + l.qty; } // đang giao khách (CR-012)
  const items = Object.entries(db.products || {}).map(([code, p]) => {
    const br = own(BC, code) || {};
    const loc = {};
    for (const [k, v] of Object.entries(p || {})) if (isLoc(k) && typeof v === "string" && v.trim()) loc[k.slice(4)] = v;
    return { code, name: String(p?.name || ""), colors: arr(p?.colors), sizes: arr(p?.sizes), img: imgs(p)[0] || "", main: nz(p?.stock), br, go: nz(go[code]), loc, ...(p?.stop ? { stop: 1 } : {}) };
  }).sort((a, b) => a.code.localeCompare(b.code, "vi"));
  return { pick: canPick(db, u), branches: B, items };
}

// Khách chọn được trên phiếu sắp hàng: khách dùng được ở cửa hàng chính (CR-014 A). Chỉ tên, số điện thoại.
export const customers = (db) => Object.entries(db.partners || {}).filter(([, p]) => p?.kind === "customer" && usableAt(p, MAIN, "partners"))
  .map(([id, p]) => ({ id, name: String(p.name || ""), phone: String(p.phone || "") })).sort((a, b) => a.name.localeCompare(b.name, "vi"));

// Chi nhánh nhận hàng chọn được trên phiếu (CR-042): Nhân viên giao chở cho khách của cửa hàng chính hoặc chở sang chi nhánh, không thấy khách riêng của chi nhánh.
export const places = (db) => branchesOf(db);

// Số phiếu giống app (onoN): thứ tự theo thời gian trong cả nhóm.
function numbers(docs) {
  const m = new Map();
  Object.entries(docs || {}).filter(([, d]) => !d.pbr).sort((a, b) => (+a[1].at || 0) - (+b[1].at || 0) || a[0].localeCompare(b[0])).forEach(([id], i) => m.set(id, "#" + (i + 1)));
  return m;
}
const toName = (db, d) => (d.br ? "🏬 " + (own(db.branches, d.br)?.name || "Chi nhánh") : String(own(db.partners, d.partner)?.name || ""));
const nameOf = (db, code) => String(own(db.products, String(code))?.name || "");
const lineView = (db, L) => (L || []).map((l) => ({ code: String(l.code || ""), name: nameOf(db, l.code), color: String(l.color || ""), size: String(l.size || ""), qty: Math.max(0, Math.round(+l.qty || 0)) }));

// Phiếu sắp hàng của người này: open (chờ duyệt), done (đã thành phiếu bán), cancel (đã hủy, trong KEEP_DAYS ngày). Không gửi giá.
export function myPicks(db, uid, now = Date.now()) {
  const no = numbers(db.picks), out = [];
  const view = (id, d) => ({ id, v: +d.editedAt || +d.at || 0, reason: d.reason === "online" ? "online" : "store", partner: String(d.partner || ""), partnerName: toName(db, d), ...(d.br ? { br: String(d.br) } : {}), note: String(d.note || ""), at: +d.at || 0, lines: lineView(db, d.lines) });
  for (const [id, d] of Object.entries(db.picks || {})) if (d?.by === uid) out.push({ ...view(id, d), no: no.get(id), st: d.status === "done" ? "done" : "open", ...(liveDeli(db, id) ? { giao: liveDeli(db, id).toName } : {}), ...(d.status === "done" ? { doneAt: +d.doneAt || 0, doneByName: String(d.doneByName || "") } : {}) });
  const seen = new Set();
  for (const g of Object.values(db.logs || {}).sort((a, b) => (+b.at || 0) - (+a.at || 0))) {
    const d = g?.kind === "pick" && g.data;
    if (!d || d.by !== uid || !d.id || own(db.picks, d.id) || seen.has(d.id) || now - (+g.at || 0) > KEEP_DAYS * 864e5) continue;
    seen.add(d.id);
    out.push({ ...view(d.id, d), no: String(g.title || "").match(/#\d+/)?.[0] || "", st: "cancel", cancelAt: +g.at || 0, byName: String(g.byName || "") });
  }
  const rank = { open: 0, cancel: 1, done: 1 }, t = (x) => x.cancelAt || x.doneAt || x.at;
  return out.sort((a, b) => rank[a.st] - rank[b.st] || t(b) - t(a));
}

// Kênh, khách, dòng hàng, ghi chú của phiếu gửi lên. Dòng trùng mã, màu, size thì cộng lại.
function clean(db, b) {
  const br = typeof b.br === "string" ? b.br : "", partner = !br && typeof b.partner === "string" ? b.partner : "", reason = br ? "store" : b.reason;
  if (!REASONS.includes(reason)) return bad(400, "Chọn kênh bán: cửa hàng hoặc online");
  if (br) { if (!live(own(db.branches, br))) return bad(400, "Chi nhánh này không còn, chọn lại nơi nhận"); }
  else if (!partner) return bad(400, "Chọn khách nhận hàng, hoặc chi nhánh nhận hàng"); // CR-042
  else {
    const p = own(db.partners, partner);
    if (!p || p.kind !== "customer" || p.status === "deleted") return bad(400, "Khách này không còn trong danh bạ, chọn lại");
    if (!usableAt(p, MAIN, "partners")) return bad(400, `${p.name || "Khách này"} không dùng ở cửa hàng chính`);
  }
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 300) return bad(400, "Phiếu cần ít nhất một dòng hàng");
  const M = new Map();
  for (const l of b.lines) {
    const code = String(l?.code ?? ""), p = own(db.products, code), color = String(l?.color ?? ""), size = String(l?.size ?? "");
    if (!p) return bad(400, `Mã ${code} không còn, tải lại rồi chọn lại`);
    if (p.stop) return bad(400, `Mã ${code} đã dừng kinh doanh`);
    const C = arr(p.colors), Z = arr(p.sizes);
    if (C.length ? !C.includes(color) : color) return bad(400, `Mã ${code} không có màu ${color}`);
    if (Z.length ? !Z.includes(size) : size) return bad(400, `Mã ${code} không có size ${size}`);
    if (!Number.isInteger(l.qty) || l.qty < 1 || l.qty > 1e5) return bad(400, "Số lượng phải là số nguyên lớn hơn 0");
    const k = JSON.stringify([code, color, size]), x = M.get(k);
    if (x) x.qty += l.qty; else M.set(k, { code, color, size, qty: l.qty });
  }
  return { partner, br, reason, lines: [...M.values()], note: String(b.note ?? "").replace(/\s+/g, " ").trim().slice(0, 300) };
}

// a: new | edit | cancel. Trả { ops } để ghi một lần (writeMany), hoặc { status, error }.
export function pickAct(db, u, b, now = Date.now(), newId = "") {
  if (!["new", "edit", "cancel"].includes(b?.a)) return bad(400, "invalid-argument");
  if (!canPick(db, u)) return bad(403, "Bạn chưa được cấp quyền lập phiếu sắp hàng");
  const id = b.a === "new" ? newId : String(b.id || ""), cur = b.a === "new" ? null : own(db.picks, id);
  if (b.a !== "new") {
    if (!cur) return bad(404, "Phiếu này không còn nữa, tải lại danh sách");
    if (cur.by !== u.uid) return bad(403, "Chỉ sửa, hủy được phiếu của chính bạn");
    if (liveDeli(db, id)) return bad(409, "Phiếu này đã giao cho người đi giao, xem ở mục Đơn giao");
    if (cur.status === "done") return bad(409, "Phiếu đã chuyển thành phiếu bán, không sửa, hủy được nữa");
    if (b.v !== undefined && +b.v !== (+cur.editedAt || +cur.at || 0)) return bad(409, "Phiếu vừa được sửa ở máy khác. Xem lại phiếu rồi làm lại");
  }
  const no = (d) => numbers({ ...db.picks, [id]: d }).get(id);
  if (b.a === "cancel") {
    const name = toName(db, cur) || "Khách lẻ";
    return { ops: [{ kind: "del", c: "picks", id }, { kind: "set", c: "logs", id: newId, data: { kind: "pick", title: "Phiếu sắp hàng " + no(cur), detail: `${name} · ${sumQ(cur.lines || [])} sản phẩm · người lập tự hủy`, data: JSON.parse(JSON.stringify({ ...cur, id })), by: u.uid, byName: u.name, at: now } }] };
  }
  const v = clean(db, b);
  if (v.error) return v;
  if (b.a === "edit") return { ops: [{ kind: "set", c: "picks", id, data: { ...cur, ...v, editedAt: now, editedBy: u.uid, editedByName: u.name } }] };
  const data = { ...v, status: "open", by: u.uid, byName: u.name, at: now };
  const nC = new Set(v.lines.map((l) => l.code)).size, name = toName(db, v);
  const text = `📦 Phiếu sắp hàng mới ${no(data)}: ${name} · ${sumQ(v.lines)} sản phẩm (${nC} mã).${v.note ? " Ghi chú: " + v.note + "." : ""} Người xuất kho mở Nhập / Xuất › Phiếu sắp hàng để ${v.br ? "chuyển hàng sang chi nhánh" : "chuyển thành phiếu bán"}.`;
  return { id, ops: [{ kind: "set", c: "picks", id, data }, { kind: "set", c: "chat", id: newId + "c", data: { text: text.slice(0, 2000), by: u.uid, name: u.name, role: "staff", pick: id, at: now } }] };
}
