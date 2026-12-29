/*
 * Chuyển hàng giữa kho tổng và chi nhánh, hai bên xác nhận (CR-004, docs/spec/04 mục 4.1). Hàm thuần trên dữ liệu bộ nhớ;
 * server.mjs kiểm đăng nhập, chạy lần lượt và ghi các bản trong ops cùng một lúc.
 * transfers/{id}: { br, type: in|back, dest, st, lines (gửi), recv (nhận), hold (đang giữ ngoài kho tổng), note, fee, feeM, feePd, car, by, byName, at, x, hist }
 * fee: phí vận chuyển; feePd: phần đã trả lúc ghi; car: đơn vị vận chuyển (CR-014 B, vanchuyen.mjs). Phí ghi lúc hoàn tất.
 * st: wait_br → wait_main → done; x_br, x_main (một bên xin hủy, chờ bên kia) → cancel. Phiếu back bắt đầu ở wait_main.
 * Xong thì bmoves dùng cùng mã. Phiếu back ghi bmoves ngay (chi nhánh trừ liền), có xf: 1 tới khi kho tổng xác nhận.
 */
import { feeBad, feeOps, tripDelIds } from "./vanchuyen.mjs";
import { MAIN, usableAt } from "./share.mjs";
import { cellName, cells, mainGet, mapGet, plan, requant } from "./sltong.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);
const bad = (status, error) => ({ status, error });
const key = (l) => l.color + "__" + l.size, full = (l) => l.code + "|" + key(l);
const OPEN = new Set(["wait_br", "wait_main", "x_br", "x_main"]);
export const isOpen = (t) => OPEN.has(t?.st);
const moving = (t) => isOpen(t) && t.x?.prev !== "done"; // x.prev = done: hàng đã tới nơi, chỉ đang xin hủy

// Số hàng tốt đang trên đường, theo mã rồi theo "Màu__Size".
export function inTransit(db) {
  const o = {};
  for (const t of Object.values(db.transfers || {})) {
    if (!moving(t) || (t.type === "back" && t.dest !== "good")) continue;
    for (const l of t.type === "in" ? t.hold : t.lines) if (l.qty) { const c = (o[l.code] ||= {}); c[key(l)] = (c[key(l)] || 0) + l.qty; }
  }
  return o;
}
// Các ô màu, size của một mã đang nằm trong phiếu chưa xong: không được đổi tên, xóa.
export function busy(db, code) {
  const s = new Set();
  for (const t of Object.values(db.transfers || {})) if (isOpen(t)) for (const l of t.lines) if (l.code === code) s.add(key(l));
  return s;
}
// Sửa mã đang chuyển: đổi mã, tên màu, tên size trong các phiếu chưa xong theo mã đã sửa (p). ren: { from, colors: {cũ: mới}, sizes: {cũ: mới} }.
// Trả { ops } hoặc lỗi khi mã đã sửa không còn màu, size mà phiếu đang dùng.
export function rename(db, code, p, ren, who, now = Date.now()) {
  const to = (m, v) => own(m, v) ?? v, ops = [];
  for (const [id, t] of Object.entries(db.transfers || {})) {
    if (!isOpen(t) || !t.lines.some((l) => l.code === ren.from)) continue;
    const map = (L) => L && L.map((l) => (l.code !== ren.from ? l : { ...l, code, color: to(ren.colors, l.color), size: l.size && to(ren.sizes, l.size) }));
    const lines = map(t.lines), lost = lines.find((l) => l.code === code && (!(p.colors || []).includes(l.color) || (l.size && !(p.sizes || []).includes(l.size))));
    if (lost) return bad(409, `${ren.from} ${lost.color} ${lost.size} đang nằm trong phiếu chuyển hàng chưa xong, đổi tên được nhưng chưa xóa được`);
    if (lines.every((l, i) => full(l) === full(t.lines[i]))) continue;
    const txt = [...new Set(lines.flatMap((l, i) => (full(l) === full(t.lines[i]) ? [] : [`${name3(t.lines[i])} → ${name3(l)}`])))].join(", ").slice(0, 300);
    ops.push({ kind: "set", c: "transfers", id, data: { ...t, lines, recv: map(t.recv), hold: map(t.hold), hist: [...(t.hist || []), { at: now, by: who.uid, byName: who.name, act: "Đổi thông tin mã", txt }] } });
  }
  return { ops };
}
const name3 = (l) => [l.code, l.color, l.size].filter(Boolean).join(" ");
export const pending = (db, br) => Object.values(db.transfers || {}).filter((t) => isOpen(t) && t.br === br).length;

// Gộp dòng trùng, bỏ trường lạ. null nếu có dòng sai. zero: cho phép số 0 (số nhận).
function clean(L, zero) {
  if (!Array.isArray(L) || L.length > 2000) return null;
  const m = new Map();
  for (const l of L) {
    if (!l || [l.code, l.color, l.size].some((v) => typeof v !== "string") || !Number.isInteger(l.qty) || l.qty < 0 || l.qty > 1e6 || (!zero && !l.qty)) return null;
    const k = full(l), o = m.get(k);
    if (o) o.qty += l.qty; else m.set(k, { code: l.code, color: l.color, size: l.size, qty: l.qty, unit: 0, cost: Math.max(0, +l.cost || 0) });
  }
  return [...m.values()];
}
// Tồn của một chi nhánh, như brStock trong app.
export function branchStock(db, br) {
  const o = new Map(), add = (k, v) => o.set(k, (o.get(k) || 0) + v);
  for (const m of Object.values(db.bmoves || {})) {
    if (m.status === "deleted" || m.br !== br) continue;
    const s = ["in", "xin", "badj"].includes(m.type) || (m.type === "ret" && m.restock !== false) ? 1 : ["out", "back", "wsh", "xout"].includes(m.type) ? -1 : 0;
    if (s) for (const l of m.lines || []) { const q = +l.qty || 0, z = Math.min(Math.max(q, 0), Math.max(0, +(s < 0 ? l.z0 : l.z1) || 0)); add(full(l), s * (q - z)); if (z) add(full({ ...l, size: "" }), s * z); }
  }
  return o;
}
const name = (l, left) => `${l.code} ${l.color} ${l.size ? "size " + l.size : "SL tổng"} (còn ${left})`;

// Cộng trừ kho tổng. list: [dòng, số cộng (âm là trừ)]. Trả { ops } hoặc lỗi thiếu hàng. Mã, màu, size không còn thì bỏ qua, như app.
export function stockOps(db, list, now, neg = false) { // neg: cho tồn âm (CR-085)
  const D = new Map();
  const add = (l, size, v) => { if (v) { const k = full({ ...l, size }); const o = D.get(k) || { l: { ...l, size }, v: 0 }; o.v += v; D.set(k, o); } };
  for (const [l, v] of list) {
    const q = Math.abs(v), z = Math.min(q, Math.max(0, +l.z0 || 0)); // z0: phần tính vào ô SL tổng (sltong.mjs)
    add(l, l.size, Math.sign(v) * (q - z)); add(l, "", Math.sign(v) * z);
  }
  const next = {}, short = [];
  for (const { l, v } of D.values()) {
    const p = own(db.products, l.code);
    if (!v || !p || !(p.colors || []).includes(l.color) || (l.size !== "" && !(p.sizes || []).includes(l.size))) continue;
    const st = (next[l.code] ||= { ...p.stock }), have = +st[key(l)] || 0;
    st[key(l)] = have + v;
    if (v < 0 && have + v < 0) short.push(name(l, have));
  }
  if (short.length && !neg) return bad(409, "Kho tổng không đủ: " + short.join(", "));
  return { ops: Object.entries(next).map(([id, st]) => ({ kind: "set", c: "products", id, data: { ...db.products[id], stock: st, updatedAt: now } })), short: short.length };
}

const FROM = { accept: ["wait_br"], confirm: ["wait_main"], recheck: ["wait_main"], refuse_back: ["wait_main"], cancel: ["wait_br", "wait_main", "done"], agree: ["x_br", "x_main"], refuse: ["x_br", "x_main"] };
/* b: { a, id, st (trạng thái máy khách đang thấy), ... }. who: { uid, name, boss (Admin, Chủ shop), tOk, sell, branch }.
   Trả { ops, doc } hoặc { status, error }. */
export function step(db, b, who, now = Date.now()) {
  const id = b.id, mainSide = who.boss || (!!who.tOk && !who.branch), brSide = (br) => who.boss || (!!who.sell && who.branch === br);
  const H = (t, act, txt = "", thay = false) => [...(t?.hist || []), { at: now, by: who.uid, byName: who.name, act, txt, ...(thay ? { thay: true } : {}) }];
  const set = (c, i, data) => ({ kind: "set", c, id: i, data });
  const reason = typeof b.reason === "string" ? b.reason.replace(/\s+/g, " ").trim().slice(0, 300) : "";
  const sum = (L) => L.reduce((a, l) => a + l.qty, 0);

  if (b.a === "create") {
    const old = own(db.transfers, id);
    if (old?.by === who.uid) return { ops: [], doc: old }; // gửi lại do mất mạng
    if (old || own(db.bmoves, id)) return bad(409, "Phiếu này đã có, tải lại trang");
    // was: các mã phiếu máy này gửi trước đó mà không nhận được trả lời. Có mã đã tới nơi thì hỏi lại, không lập thêm phiếu.
    const sent = (Array.isArray(b.was) ? b.was.slice(0, 20) : []).find((i) => { const t = own(db.transfers, i); return t?.by === who.uid && t.st !== "cancel"; });
    if (sent) return { sent, qty: sum(db.transfers[sent].lines) };
    if (b.type !== "in" && b.type !== "back") return bad(400, "invalid-argument");
    const br = own(db.branches, b.br), lines = clean(b.lines), fee = b.type === "in" ? +b.fee || 0 : 0;
    if (!br || br.status === "deleted") return bad(400, "Chọn chi nhánh đang hoạt động");
    if (b.type === "back" && !brSide(b.br)) return bad(403, "Chỉ nhân viên chi nhánh này, Chủ shop hoặc Admin lập được phiếu trả hàng về kho tổng");
    if (b.type === "in" && !(who.boss || (who.sell && !who.branch))) return bad(403, "Không có quyền lập phiếu này");
    if (!lines?.length) return bad(400, "Chưa có dòng hàng hợp lệ");
    for (const l of lines) { const p = own(db.products, l.code); if (!p || !(p.colors || []).includes(l.color) || (l.size !== "" && !(p.sizes || []).includes(l.size))) return bad(400, `Không còn ${l.code} ${l.color} ${l.size}, tải lại trang`); }
    if (!(fee >= 0 && fee <= 1e12)) return bad(400, "Phí chuyển hàng không hợp lệ");
    // CR-014 B: feePd là số đã trả lúc ghi phiếu; trang mở từ trước không gửi thì coi như trả đủ (như trước đây). Còn nợ phải có đơn vị vận chuyển.
    const car = fee && typeof b.car === "string" ? b.car : "", feePd = fee ? (b.feePd === undefined ? fee : Math.round(+b.feePd || 0)) : 0;
    const fb = fee ? feeBad(db, { fee, paid: feePd, car }) : "";
    if (fb) return bad(400, fb);
    if (car && !usableAt(db.carriers?.[car], b.type === "in" ? MAIN : b.br, "carriers")) return bad(400, `${db.carriers[car].name || car} không dùng ở nơi lập phiếu này. Admin, Chủ shop bật "Dùng chung" trước`); // CR-014 A
    const S = branchStock(db, b.br), sent0 = plan(db.products, lines, "z0", b.type === "in" ? mainGet(db) : mapGet(S)); // CR-047
    const t = {
      br: b.br, type: b.type, dest: b.type === "back" ? (b.dest === "good" ? "good" : "dmg") : "", st: b.type === "in" ? "wait_br" : "wait_main", lines: sent0, recv: null, hold: b.type === "in" ? sent0 : [],
      note: String(b.note || "").slice(0, 300), fee: Math.round(fee), feeM: b.feeM === "transfer" ? "transfer" : "cash", ...(fee ? { feePd, ...(car ? { car } : {}) } : {}), by: who.uid, byName: who.name, at: now, x: null, hist: H(null, "Lập phiếu", sum(lines) + " cái", b.type === "back" && who.branch !== b.br),
    };
    if (b.type === "in") { // CR-085: kho tổng thiếu thì chỉ Admin, Chủ shop đã bấm "Vẫn chuyển" (force) mới chuyển được, tồn âm như bán âm
      const r = stockOps(db, sent0.map((l) => [l, -l.qty]), now, b.force === true && !!who.boss); if (r.error) return r;
      if (r.short) t.hist = H(null, "Lập phiếu", sum(lines) + " cái, kho tổng âm");
      return { ops: [...r.ops, set("transfers", id, t)], doc: t };
    }
    const short = [...cells(sent0, "z0")].filter(([k, q]) => (S.get(k) || 0) < q);
    if (short.length) return bad(409, "Chi nhánh không đủ: " + short.map(([k]) => `${cellName(k)} (còn ${S.get(k) || 0})`).join(", "));
    const m = { br: b.br, type: "back", partner: "", lines: sent0, restock: null, dest: t.dest, unit: "", note: t.note, by: t.by, byName: t.byName, at: now, hist: t.hist, xf: 1 };
    return { ops: [set("bmoves", id, m), set("transfers", id, t)], doc: t };
  }

  const from = own(FROM, b.a), m = own(db.bmoves, id);
  if (!from) return bad(400, "invalid-argument");
  if (m?.buy) return bad(409, "Phiếu này là phiếu nhập hàng nhà cung cấp, sửa hoặc hủy ở màn chi nhánh"); // nhapcn.mjs
  let t = own(db.transfers, id);
  if (!t && m && ["in", "back"].includes(m.type)) t = { // phiếu có từ trước CR-004: đã hoàn tất
    br: m.br, type: m.type, dest: m.dest || "", st: m.status === "deleted" ? "cancel" : "done", lines: m.lines || [], recv: null, hold: [], note: m.note || "", fee: +m.fee || 0, feeM: m.feeM || "cash", by: m.by || "", byName: m.byName || "", at: m.at || now, x: null, hist: m.hist || [],
  };
  if (!t) return bad(404, "Không tìm thấy phiếu này");
  const isBr = brSide(t.br), creator = !who.branch && !!who.uid && t.by === who.uid;
  if (!isBr && !mainSide && !creator) return bad(403, "Phiếu này không thuộc phần việc của bạn");
  if (b.st !== t.st || !from.includes(t.st)) return bad(409, "Phiếu này vừa được xử lý ở máy khác, xem lại phiếu");
  const no = bad(403, "Bạn không có quyền làm bước này");
  const done = (o, ops = []) => { const doc = { ...t, ...o }; return { ops: [...ops, set("transfers", id, doc)], doc }; };

  if (b.a === "accept") {
    if (!isBr) return no;
    const got = clean(b.recv, true), sent = new Map(t.lines.map((l) => [full(l), l]));
    if (!got || got.some((l) => !sent.has(full(l)))) return bad(400, "Số nhận không hợp lệ, tải lại phiếu rồi nhập lại");
    if (!sum(got)) return bad(400, "Không nhận cái nào thì bấm Hủy phiếu");
    const Q = new Map(got.map((l) => [full(l), l.qty])), held = new Map(t.hold.map((l) => [full(l), l.qty]));
    const recv = t.lines.map((l) => requant(l, Q.get(full(l)) || 0)), hold = t.lines.map((l) => requant(l, Math.max(l.qty, Q.get(full(l)) || 0)));
    const r = stockOps(db, hold.map((l) => [l, (held.get(full(l)) || 0) - l.qty]), now);
    if (r.error) return r;
    const same = recv.every((l, i) => l.qty === t.lines[i].qty);
    return done({ st: "wait_main", recv, hold, hist: H(t, same ? "Chi nhánh xác nhận đủ" : "Chi nhánh sửa số nhận", same ? sum(recv) + " cái" : `${sum(t.lines)} → ${sum(recv)} cái`, who.branch !== t.br) }, r.ops);
  }
  if (b.a === "confirm") {
    if (!mainSide) return no;
    const hist = H(t, "Kho tổng xác nhận");
    if (t.type === "back") {
      if (!m) return bad(404, "Không tìm thấy phiếu trả hàng");
      const good = t.dest === "good", put1 = (L) => (good ? plan(db.products, L, "z1", mainGet(db)) : L), lines = put1(t.lines);
      const r = stockOps(db, good ? lines.map((l) => [{ ...l, z0: l.z1 }, l.qty]) : [], now), { xf, ...rest } = m;
      return r.error ? r : done({ st: "done", lines, hist }, [...r.ops, set("bmoves", id, { ...rest, lines: put1(m.lines), hist })]);
    }
    const lines = plan(db.products, t.recv.filter((l) => l.qty), "z1", mapGet(branchStock(db, t.br))), got = new Map(lines.map((l) => [full(l), l.qty]));
    const r = stockOps(db, t.hold.map((l) => [l, l.qty - (got.get(full(l)) || 0)]), now);
    if (r.error) return r;
    const cap = t.fee > 0 ? id.slice(0, 190) + "-phi" : "", car = t.car || "", feePd = t.feePd ?? t.fee;
    const bm = { br: t.br, type: "in", partner: "", lines, restock: null, dest: "", unit: "", note: t.note, by: t.by, byName: t.byName, at: t.at, hist, ...(cap ? { fee: t.fee, feeM: t.feeM, feeCap: cap, feePd, ...(car ? { car } : {}) } : {}) };
    const fo = cap ? feeOps(id, id.slice(0, 190), { fee: t.fee, paid: feePd, method: t.feeM, car, at: t.at, cat: "Chuyển hàng chi nhánh", note: "Phiếu chuyển hàng sang " + (own(db.branches, t.br)?.name || "chi nhánh"), ref: { bmove: id }, who }) : [];
    return done({ st: "done", hold: [], hist }, [...r.ops, set("bmoves", id, bm), ...fo]);
  }
  if (b.a === "recheck") {
    if (!mainSide) return no;
    if (t.type !== "in") return bad(409, "Phiếu trả hàng chỉ có nhận hoặc không nhận");
    if (!reason) return bad(400, "Ghi lý do để chi nhánh biết cần kiểm gì");
    return done({ st: "wait_br", hist: H(t, "Trả lại để chi nhánh kiểm", reason) });
  }
  const x = { by: who.uid, byName: who.name, at: now, reason };
  if (b.a === "refuse_back") {
    if (!mainSide) return no;
    if (t.type !== "back" || !m) return bad(409, "Phiếu này không phải phiếu trả hàng");
    if (!reason) return bad(400, "Ghi lý do không nhận hàng");
    const hist = H(t, "Kho tổng không nhận", reason), { xf, ...rest } = m;
    return done({ st: "cancel", x: { ...x, side: "main", prev: t.st }, hist }, [set("bmoves", id, { ...rest, status: "deleted", delAt: now, delBy: who.uid, hist })]);
  }
  if (b.a === "cancel") {
    const asBr = who.boss ? b.side === "br" : who.branch === t.br;
    if (!reason) return bad(400, "Ghi lý do hủy phiếu");
    return done({ st: asBr ? "x_br" : "x_main", x: { ...x, side: asBr ? "br" : "main", prev: t.st }, hist: H(t, (asBr ? "Chi nhánh" : "Kho tổng") + " xin hủy", reason, asBr && who.branch !== t.br) });
  }
  // agree, refuse: bên kia trả lời
  const byBr = t.st === "x_main", thay = byBr && who.branch !== t.br, side = byBr ? "Chi nhánh" : "Kho tổng";
  if (!(byBr ? isBr : mainSide)) return no;
  if (b.a === "refuse") return done({ st: t.x.prev, x: null, hist: H(t, side + " không đồng ý hủy", reason, thay) });
  const hist = H(t, side + " đồng ý hủy", "", thay), wasDone = t.x.prev === "done";
  const back = t.type === "in" ? (wasDone ? m?.lines || [] : t.hold).map((l) => [l, +l.qty || 0]) : wasDone && t.dest === "good" ? t.lines.map((l) => [{ ...l, z0: l.z1 || 0 }, -(+l.qty || 0)]) : []; // kho chính nhận vào đâu (z1) thì trừ lại ở đó; phiếu cũ không có z1 là đúng ô size
  const r = stockOps(db, back, now);
  if (r.error) return r;
  const ops = [...r.ops];
  if (m) { const { xf, ...rest } = m; ops.push(set("bmoves", id, { ...rest, status: "deleted", delAt: now, delBy: who.uid, hist })); }
  const fc = m?.feeCap && own(db.capital, m.feeCap) ? db.capital[m.feeCap] : null, fcKeep = fc && fc.carpay && db.carpay?.[fc.carpay] && db.carpay[fc.carpay].status !== "deleted";
  for (const c of new Set([...tripDelIds(db, id), ...(fc && !fcKeep ? [m.feeCap] : [])])) ops.push({ kind: "del", c: "capital", id: c }); // phí của chuyến; phần đã trả qua màn Công nợ vận chuyển thì giữ
  return done({ st: "cancel", hold: [], hist }, ops);
}
