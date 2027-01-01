/*
 * Đơn giao từ phiếu sắp hàng (CR-012, docs/spec/03 mục 3.8). Hàm thuần trên dữ liệu bộ nhớ; server.mjs kiểm đăng nhập, chạy lần lượt, ghi các bản trong ops cùng một lúc.
 * delis/{id phiếu sắp hàng}: { to, toName, st, lines?, hold?, no?, partner?, br?, x?, moveId?, bmove?, by, byName, at, hist }
 * st: todo (chờ giao) → wait (người giao đã hoàn thành, kho đã trừ, chờ xác nhận cuối) → done; x (người giao xin hủy) → cancel hoặc về todo.
 * Lúc todo dòng hàng đọc từ phiếu sắp hàng; từ wait, x phiếu sắp hàng bị khóa. lines: [{code,color,size,need,qty}] số cần giao, số thực tế.
 * hold: hàng đã rời kho, chưa thành đơn bán ("Đang giao khách"), chỉ có khi st = wait. Không ghi giá, tiền vào đây: cả app đọc được nhóm này.
 */
import { mainGet, md, plan } from "./sltong.mjs";
import { step as xfStep, stockOps } from "./transfer.mjs";
import { exOf, exNote, feeBad, feeOps } from "./vanchuyen.mjs";
import { slipMiss, missText, walkInText } from "./slipcheck.mjs";
import { vnDay } from "./jobs.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const bad = (status, error) => ({ status, error });
const set = (c, id, data) => ({ kind: "set", c, id, data });
const cell = (l) => [l.code, l.color, l.size || ""].join("|");
const num = (v) => Math.max(0, Math.round(+v || 0));
const sum = (L, f = "qty") => (L || []).reduce((a, l) => a + num(l[f]), 0);
const text = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 300) : "");
const H = (d, who, act, txt = "", now = Date.now()) => [...(d?.hist || []), { at: now, by: who.uid, byName: who.name, act, txt }];
const BUSY = "Đơn này vừa được xử lý ở máy khác, xem lại đơn";
// Số phiếu giống app (onoN): thứ tự theo thời gian trong cả nhóm.
function numbers(docs) {
  const m = new Map();
  Object.entries(docs || {}).filter(([, d]) => !d.pbr).sort((a, b) => (+a[1].at || 0) - (+b[1].at || 0) || a[0].localeCompare(b[0])).forEach(([id], i) => m.set(id, "#" + (i + 1)));
  return m;
}
// Đơn đang có hiệu lực. Phiếu sắp hàng đã bán theo cách cũ, đã xóa thì đơn chờ giao không còn tác dụng.
export function liveDeli(db, id) {
  const d = own(db.delis, id); if (!d) return null;
  if (d.st === "wait" || d.st === "x") return d;
  const k = own(db.picks, id);
  return d.st === "todo" && k && k.status !== "done" ? d : null;
}
export const deliJobs = (db) => { const o = {}; for (const id of Object.keys(db.delis || {})) { const d = liveDeli(db, id); if (d?.st === "todo") o[d.to] = (o[d.to] || 0) + 1; } return o; };
// Hàng đã rời kho, chưa thành đơn bán.
export const heldLines = (db) => Object.values(db.delis || {}).filter((d) => d?.st === "wait").flatMap((d) => d.hold || []);
// Phiếu sắp hàng đang chờ xác nhận thì không sửa, xóa, bán được ở chỗ khác: hàng sẽ bị trừ hai lần.
export function pickLock(db, id) {
  const st = own(db.delis, id)?.st;
  return st === "wait" ? "Phiếu này người giao đã giao xong, đang chờ xác nhận cuối. Mở đơn giao để xác nhận, trả lại hoặc hủy" : st === "x" ? "Phiếu này người giao đang xin hủy. Mở đơn giao để trả lời trước" : "";
}
const driver = (db, uid) => { const a = own(db.accounts, uid); return a && a.role === "ship" && !a.locked ? a : null; };
// Gộp dòng trùng mã, màu, size.
function group(L) {
  const m = new Map();
  for (const l of L || []) { const q = num(l.qty); if (!q) continue; const o = m.get(cell(l)); if (o) o.qty += q; else m.set(cell(l), { code: String(l.code || ""), color: String(l.color || ""), size: String(l.size || ""), qty: q }); }
  return [...m.values()];
}

/* ---------- giao việc ---------- */
// Giao, đổi, bỏ người giao của một phiếu sắp hàng (uid rỗng là bỏ). pick: bản sắp ghi, khi phiếu và người giao vào cùng một lần.
export function deliAssign(db, { id, uid, pick }, who, now = Date.now()) {
  const k = pick || own(db.picks, id), cur = own(db.delis, id), live = liveDeli(db, id);
  if (!k) return bad(404, "Phiếu sắp hàng này không còn nữa");
  if (k.pbr) return bad(400, "Phiếu sắp hàng của chi nhánh không giao cho Nhân viên giao"); // CR-009
  if (k.status === "done") return bad(409, "Phiếu sắp hàng này đã xong, không giao được nữa");
  if (live && live.st !== "todo") return bad(409, pickLock(db, id));
  if (!uid) return { ops: cur?.st === "todo" ? [{ kind: "del", c: "delis", id }] : [] };
  const a = driver(db, uid);
  if (!a) return bad(400, "Chọn một nhân viên giao đang hoạt động");
  if (live?.to === uid) return { ops: [] };
  const by = { by: who.uid, byName: who.name, at: now };
  return { ops: [set("delis", id, { to: uid, toName: a.name, st: "todo", ...by, hist: H(cur, who, live ? "Đổi người giao" : "Giao việc", a.name, now) })] };
}
// Phiếu trở hàng đã có nơi nhận: tạo luôn phiếu sắp hàng cho phần chưa chia và việc giao (điều A2). ship: bản sắp ghi.
export function shipSplit(db, id, ship, uid, who, pickId, now = Date.now()) {
  const dist = { ...(ship.dist || {}) }, lines = [];
  if (!(ship.partner || ship.br) || !["open", "part"].includes(ship.status)) return { ship, ops: [] };
  (ship.lines || []).forEach((l, i) => {
    const q = num(l.qty) - num(dist[i]); if (q <= 0) return;
    dist[i] = num(dist[i]) + q;
    lines.push({ code: l.code, color: l.color, size: l.size, qty: q, ...(!ship.br && l.unit != null && l.unit !== "" ? { unit: +l.unit } : {}) });
  });
  if (!lines.length) return { ship, ops: [] };
  const no = numbers({ ...db.ships, [id]: ship }).get(id), to = ship.br ? "🏬 " + (own(db.branches, ship.br)?.name || "chi nhánh") : own(db.partners, ship.partner)?.name || "Khách", fee = +ship.fee || 0;
  const pick = {
    partner: ship.br ? "" : ship.partner, br: ship.br || "", fee, car: ship.car || "", feePd: ship.feePd === undefined ? fee : +ship.feePd || 0, feeM: ship.feeM || "cash", reason: "store", lines,
    note: `Từ phiếu trở hàng ${no}${ship.note ? " · " + ship.note : ""}`.slice(0, 300), status: "open", ship: id, by: who.uid, byName: who.name, at: now,
  };
  const r = deliAssign(db, { id: pickId, uid, pick }, who, now);
  if (r.error) return r;
  return {
    ship: { ...ship, dist, pkn: { ...(ship.pkn || {}), [pickId]: to }, picks: [...(ship.picks || []), pickId], status: "done", hist: H(ship, who, uid ? "Tạo phiếu sắp hàng, giao cho " + own(db.accounts, uid).name : "Chuyển thẳng cho chi nhánh", `${to} ${sum(lines)}`, now) },
    ops: [set("picks", pickId, pick), ...r.ops],
  };
}

/* ---------- trang việc của người giao: không giá, không tiền ---------- */
const haveOf = (p, l) => { const g = (k) => p?.stock?.[k], t = l.size && md(g, p?.sizes, l.color) === "t"; return +g(l.color + "__" + (t ? "" : l.size)) || 0; }; // màu ở SL tổng: số còn là SL tổng
export function deliList(db, uid, day = vnDay()) {
  const no = numbers(db.picks), out = [];
  for (const [id, d] of Object.entries(db.delis || {})) {
    if (d?.to !== uid) continue;
    const end = d.st === "done" || d.st === "cancel", at = +d.endAt || 0;
    if (end ? vnDay(at) !== day : !liveDeli(db, id)) continue;
    const k = own(db.picks, id) || d, b = k.br ? own(db.branches, k.br) || {} : null, p = own(db.partners, k.partner) || {};
    const L = d.lines && d.st !== "todo" ? d.lines : group(k.lines).map((l) => ({ ...l, need: l.qty }));
    out.push({
      id, no: d.no || no.get(id) || "", v: +k.editedAt || +k.at || 0, at: +d.at || 0, st: d.st, br: b ? 1 : 0, note: String(k.note || ""),
      name: b ? String(b.name || "Chi nhánh") : String(p.name || "Khách lẻ"), phone: String((b || p).phone || ""), address: String((b ? b.addr : p.address) || ""),
      lines: L.map((l) => { const pr = own(db.products, l.code); return { code: l.code, name: String(pr?.name || ""), color: l.color, size: l.size, need: num(l.need), qty: num(l.qty), ...(d.st === "todo" ? { have: haveOf(pr, l) } : {}) }; }),
      ...(d.x?.reason ? { why: d.x.reason } : {}), ...(d.st === "todo" && d.back ? { back: d.back } : {}), ...(end ? { endAt: at } : {}),
    });
  }
  const rank = { todo: 0, x: 1, wait: 1, done: 2, cancel: 2 };
  return out.sort((a, b) => rank[a.st] - rank[b.st] || a.at - b.at);
}
// b: { a: done|cancel, id, v, lines: [{code,color,size,qty}], reason }. newId: mã phiếu chuyển khi đi chi nhánh.
export function deliWork(db, u, b, newId, now = Date.now()) {
  if (!["done", "cancel"].includes(b?.a)) return bad(400, "invalid-argument");
  const id = String(b.id || ""), d = own(db.delis, id), who = { uid: u.uid, name: u.name };
  if (!d || d.to !== u.uid) return bad(403, "Đơn này không còn giao cho bạn");
  if (liveDeli(db, id)?.st !== "todo") return bad(409, "Đơn này vừa được cập nhật ở máy khác, xem lại danh sách");
  const k = db.picks[id];
  if (+b.v !== (+k.editedAt || +k.at || 0)) return bad(409, "Shop vừa sửa phiếu này, xem lại hàng rồi làm lại");
  const need = group(k.lines), { back, ...rest } = d;
  const base = { ...rest, no: numbers(db.picks).get(id), partner: k.partner || "", br: k.br || "" };
  if (b.a === "cancel") {
    const reason = text(b.reason);
    if (!reason) return bad(400, "Chọn hoặc ghi lý do hủy đơn");
    const doc = { ...base, st: "x", lines: need.map((l) => ({ ...l, need: l.qty, qty: 0 })), hold: [], x: { by: u.uid, byName: u.name, at: now, reason }, hist: H(d, who, "Người giao xin hủy", reason, now) };
    return { ops: [set("delis", id, doc)], doc };
  }
  const Q = new Map();
  if (!Array.isArray(b.lines)) return bad(400, "Nhập số thực tế của từng dòng");
  for (const l of b.lines) {
    const c = l && cell(l);
    if (!c || Q.has(c) || !need.some((n) => cell(n) === c) || !Number.isInteger(l.qty) || l.qty < 0 || l.qty > 1e6) return bad(400, "Số thực tế không hợp lệ, tải lại đơn rồi nhập lại");
    Q.set(c, l.qty);
  }
  if (Q.size !== need.length) return bad(400, "Nhập đủ số thực tế của từng dòng, dòng không có hàng thì ghi 0");
  const lines = need.map((l) => ({ code: l.code, color: l.color, size: l.size, need: l.qty, qty: Q.get(cell(l)) })), real = lines.filter((l) => l.qty).map(({ need: _, ...l }) => l);
  if (!real.length) return bad(400, "Không giao được cái nào thì bấm Hủy đơn");
  for (const l of real) { const p = own(db.products, l.code); if (!p || !(p.colors || []).includes(l.color) || (l.size && !(p.sizes || []).includes(l.size))) return bad(409, `Không còn ${l.code} ${l.color} ${l.size} trong kho, báo shop sửa phiếu`); }
  const txt = sum(real) === sum(need) ? `${sum(real)} cái` : `${sum(need)} → ${sum(real)} cái`, hist = H(d, who, "Người giao hoàn thành", txt, now);
  if (!k.br) {
    const real0 = plan(db.products, real, "z0", mainGet(db)); // CR-047
    const r = stockOps(db, real0.map((l) => [l, -l.qty]), now);
    if (r.error) return r;
    const doc = { ...base, st: "wait", lines, hold: real0, x: null, doneAt: now, hist };
    return { ops: [...r.ops, set("delis", id, doc)], doc };
  }
  // Đi chi nhánh: thành phiếu chuyển hàng theo số thực tế, chi nhánh duyệt rồi kho tổng xác nhận như CR-004. Không cần xác nhận thêm lần nữa.
  const t = sendBr(db, id, k, real, who, newId, now);
  if (t.error) return t;
  const doc = { ...base, st: "done", lines, hold: [], x: null, doneAt: now, endAt: now, bmove: newId, hist };
  return { ops: [...t.ops, set("delis", id, doc), set("picks", id, t.pick)], doc };
}
// Phiếu sắp hàng đi chi nhánh thành phiếu chuyển hàng (chi nhánh duyệt rồi kho tổng xác nhận, CR-004). Trả { ops, pick: bản phiếu sắp hàng đã xong } hoặc lỗi.
export function sendBr(db, id, k, lines, who, newId, now = Date.now()) {
  const fee = +k.fee || 0;
  const t = xfStep(db, { a: "create", id: newId, type: "in", br: k.br, lines: lines.map((l) => ({ code: l.code, color: l.color, size: l.size || "", qty: l.qty, cost: costOf(db, l) })), note: String(k.note || ""), fee, feeM: k.feeM, ...(fee ? { car: k.car || "", feePd: k.feePd === undefined ? fee : +k.feePd || 0 } : {}) }, { ...who, boss: true }, now);
  return t.error ? t : { ops: t.ops, pick: { ...k, status: "done", bmove: newId, doneAt: now, doneBy: who.uid, doneByName: who.name } };
}
// Giá vốn chụp trên dòng phiếu, như pcost trong app: giá vốn của mã cộng chênh lệch theo màu.
const costOf = (db, l) => { const p = own(db.products, l.code) || {}; return Math.max(0, Math.round((+p.cost || 0) + (+own(p.cdel, l.color) || 0))); };

/* ---------- cửa hàng: xác nhận cuối, trả lại, hủy, trả lời xin hủy ---------- */
const FROM = { confirm: ["wait"], back: ["wait"], cancel: ["wait"], agree: ["x"], refuse: ["x"] };
/* b: { a, id, st (trạng thái máy khách đang thấy), units: {"mã|màu|size": giá}, paid, method, reason, uid }. ids: { move, pay, log } mã mới. who: { uid, name, ok } */
export function deliStep(db, b, who, ids, now = Date.now()) {
  const from = own(FROM, b.a), id = String(b.id || ""), d = own(db.delis, id), k = own(db.picks, id);
  if (!from) return bad(400, "invalid-argument");
  if (!who.ok) return bad(403, "Bạn chưa được cấp quyền Xác nhận chuyển hàng, đơn giao");
  if (!d) return bad(404, "Không tìm thấy đơn giao này");
  if (b.st !== d.st || !from.includes(d.st) || !k) return bad(409, BUSY);
  const reason = text(b.reason);
  if (b.a === "confirm") return confirm(db, b, d, k, who, ids, now);
  if (b.a === "back" && !reason) return bad(400, "Ghi lý do để người giao biết cần xem lại gì");
  if (b.a === "cancel" && !reason) return bad(400, "Ghi lý do hủy đơn");
  const st = stockOps(db, (d.hold || []).map((l) => [l, l.qty]), now);
  if (st.error) return st;
  if (b.a === "back" || b.a === "refuse") {
    let to = d.to, toName = d.toName;
    if (b.a === "refuse" && b.uid && b.uid !== d.to) { const a = driver(db, b.uid); if (!a) return bad(400, "Chọn một nhân viên giao đang hoạt động"); to = b.uid; toName = a.name; }
    const { lines, hold, x, doneAt, ...rest } = d;
    const doc = { ...rest, to, toName, st: "todo", back: reason || "Shop không đồng ý hủy, giao tiếp", hist: H(d, who, b.a === "back" ? "Trả lại cho người giao" : "Không đồng ý hủy", [to !== d.to ? "đổi sang " + toName : "", reason].filter(Boolean).join(" · "), now) };
    return { ops: [...st.ops, set("delis", id, doc)], doc };
  }
  // Hủy hẳn: phiếu sắp hàng bỏ đi, để lại nhật ký; số đã chia trả về phiếu trở hàng, như khi xóa phiếu sắp hàng trong app.
  const why = b.a === "agree" ? d.x?.reason || "" : reason, name = k.br ? own(db.branches, k.br)?.name || "Chi nhánh" : own(db.partners, k.partner)?.name || "Khách lẻ";
  const doc = { ...d, st: "cancel", hold: [], endAt: now, x: d.x || { by: who.uid, byName: who.name, at: now, reason }, hist: H(d, who, b.a === "agree" ? "Đồng ý hủy" : "Hủy đơn", why, now) };
  const ops = [...st.ops, set("delis", id, doc), { kind: "del", c: "picks", id }, set("logs", ids.log, { kind: "pick", title: "Phiếu sắp hàng " + (d.no || ""), detail: `${name} · ${sum(k.lines)} sản phẩm · hủy đơn giao: ${why}`, why, data: JSON.parse(JSON.stringify({ ...k, id })), by: who.uid, byName: who.name, at: now })];
  const s = own(db.ships, k.ship);
  if (s) {
    const dist = { ...(s.dist || {}) };
    for (const l of k.lines || []) { const i = (s.lines || []).findIndex((x) => cell(x) === cell(l)); if (i >= 0) dist[i] = Math.max(0, num(dist[i]) - num(l.qty)); }
    ops.push(set("ships", k.ship, { ...s, dist, picks: (s.picks || []).filter((x) => x !== id), ...(s.status === "deleted" ? {} : { status: Object.values(dist).some((v) => +v > 0) ? "part" : "open" }), hist: H(s, who, "Đơn giao đã hủy, trả lại số đã chia", why, now) }));
  }
  return { ops, doc };
}
function confirm(db, b, d, k, who, ids, now) {
  const U = b.units && typeof b.units === "object" ? b.units : {}, lines = (d.hold || []).map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.qty, ...(l.z0 > 0 ? { z0: l.z0 } : {}), unit: Math.round(+own(U, cell(l)) || 0), cost: costOf(db, l) }));
  if (lines.some((l) => !(l.unit >= 0 && l.unit <= 1e10))) return bad(400, "Giá bán không hợp lệ");
  const total = lines.reduce((a, l) => a + l.qty * l.unit, 0), paid = Math.round(+b.paid || 0), partner = k.partner || "";
  if (!(paid >= 0 && paid <= 1e13)) return bad(400, "Số khách trả không hợp lệ");
  const m = { type: "out", reason: k.reason === "online" ? "online" : "store", partner, restock: null, note: String(k.note || ""), lines, by: who.uid, byName: who.name, at: now, ...(partner ? {} : { paidNow: paid }), giao: { by: d.to, name: d.toName, at: d.doneAt || now } };
  const miss = slipMiss("moves", m, db.products)[0];
  if (miss) return bad(422, "Đơn chưa đủ thông tin. " + missText(miss));
  if (!partner && paid !== total) return bad(422, walkInText(total));
  const ops = [set("moves", ids.move, m)];
  if (paid > 0) ops.push(set("payments", ids.pay, { partner, amount: paid, method: b.method === "transfer" ? "transfer" : "cash", dir: "in", move: ids.move, note: "", by: who.uid, byName: who.name, at: now }));
  ops.push(set("picks", b.id, { ...k, status: "done", moveId: ids.move, doneAt: now, doneBy: who.uid, doneByName: who.name }));
  const x = exOf(k, b.ex), trip = "mv-" + ids.move, xb = x.fee ? feeBad(db, x) : ""; // phí trở hàng của chuyến, như /api/vanchuyen a: fee
  if (xb) return bad(400, xb);
  if (x.fee) ops.push(...feeOps(trip, trip.slice(0, 190), { ...x, at: now, cat: "Vận chuyển trở hàng", note: exNote(x, own(db.partners, partner)?.name), ref: { move: ids.move, pick: b.id }, who }));
  const doc = { ...d, st: "done", hold: [], endAt: now, moveId: ids.move, hist: H(d, who, "Xác nhận cuối, thành đơn bán", `${sum(lines)} cái`, now) };
  return { ops: [...ops, set("delis", b.id, doc)], doc };
}
