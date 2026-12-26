/*
 * Việc được giao (docs/spec/03 mục 3.8). Hàm thuần trên dữ liệu bộ nhớ; server.mjs ghi xuống nơi lưu.
 * cutjobs/{id phiếu cắt}: { title, to, toName, st: todo|doing, startedAt?, doneAt?, by, at }; bản cũ có st reported, cut (số đã báo, dùng điền sẵn)
 * shipjobs/{id đơn bán}:  { title, to, toName, st: todo|done, doneAt?, by, at }
 * Tách khỏi cutords, moves: app ghi đè phiếu cũng không mất người được giao, và việc giao không thể làm lệch số liệu.
 */
const KIND = {
  cut: { jobs: "cutjobs", src: "cutords", label: "Phiếu cắt", role: "cut", open: (d) => d?.status === "open" },
  ship: { jobs: "shipjobs", src: "moves", label: "Đơn giao", role: "ship", open: (d) => d?.type === "out" && d.reason !== "other" },
};
export const JOB_COLLS = ["cutjobs", "shipjobs"];
const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);

// Số phiếu giống app (onoN): thứ tự theo thời gian trong cả nhóm, ví dụ #12.
function numbers(docs) {
  const m = new Map();
  Object.entries(docs || {}).sort((a, b) => (+a[1].at || 0) - (+b[1].at || 0) || a[0].localeCompare(b[0])).forEach(([id], i) => m.set(id, "#" + (i + 1)));
  return m;
}
export const vnDay = (t = Date.now()) => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const mine = (db, K, uid) => Object.entries(db[K.jobs] || {}).filter(([id, j]) => j.to === uid && K.open(own(db[K.src], id)));
const nameOf = (db, code) => String(own(db.products, String(code))?.name || "");
const numOf = (v) => Math.max(0, Math.round(+v || 0));

// Chỉ các trường người cắt cần: không giá, không khách, không định mức vải.
export function cutList(db, uid) {
  const no = numbers(db.cutords);
  const items = mine(db, KIND.cut, uid).map(([id, j]) => {
    const d = db.cutords[id], rows = new Map();
    for (const l of d.lines || []) {
      const k = l.code + "|" + l.color;
      const r = rows.get(k) || { code: String(l.code || ""), name: nameOf(db, l.code), color: String(l.color || ""), qty: 0 };
      r.qty += numOf(l.qty);
      const z = d.csz?.[k], S = own(db.products, String(l.code))?.sizes || []; // số từng size đã chốt trên phiếu (CR-065)
      if (z && typeof z === "object") { const L = [...S, ...Object.keys(z).filter((x) => !S.includes(x))].filter((x) => +z[x] > 0).map((x) => [String(x), numOf(z[x])]); if (L.length) r.sz = L; }
      rows.set(k, r);
    }
    return { id, no: no.get(id), at: +d.at || 0, note: String(d.note || ""), ...(d.self && d.by === uid ? { self: 1 } : {}), st: j.st === "todo" ? "todo" : "doing", lines: [...rows.values()] };
  }).sort((a, b) => (b.st === "doing") - (a.st === "doing") || a.at - b.at);
  const doing = items.filter((x) => x.st === "doing").length;
  // Phiếu mình đã cắt xong (CR-011), mới nhất trước
  const done = Object.entries(db.cutords || {}).filter(([, d]) => d?.status === "done" && d.doneBy === uid).sort((a, b) => (+b[1].doneAt || 0) - (+a[1].doneAt || 0)).slice(0, 30)
    .map(([id, d]) => ({ id, no: no.get(id), doneAt: +d.doneAt || 0, lines: (d.cut || []).map((l) => ({ code: String(l.code || ""), name: nameOf(db, l.code), color: String(l.color || ""), qty: numOf(l.qty) })) }));
  return { counts: { total: items.length, doing, todo: items.length - doing }, items, done };
}

// Đơn chưa giao (mọi ngày) và đơn đã giao trong ngày day (giờ Việt Nam). Không gửi tiền, giá vốn, công nợ.
export function shipList(db, uid, day = vnDay()) {
  const no = numbers(db.moves);
  const items = mine(db, KIND.ship, uid).filter(([, j]) => j.st !== "done" || vnDay(+j.doneAt || 0) === day).map(([id, j]) => {
    const d = db.moves[id], p = own(db.partners, d.partner) || {};
    return {
      id, no: no.get(id), at: +d.at || 0, st: j.st, ...(j.st === "done" ? { doneAt: j.doneAt } : {}),
      name: String(p.name || "Khách lẻ"), phone: String(p.phone || ""), address: String(p.address || ""),
      lines: (d.lines || []).map((l) => ({ code: String(l.code || ""), name: nameOf(db, l.code), color: String(l.color || ""), size: String(l.size || ""), qty: numOf(l.qty) })),
    };
  }).sort((a, b) => (a.st === "done") - (b.st === "done") || a.at - b.at);
  const done = items.filter((x) => x.st === "done").length;
  return { day, counts: { total: items.length, todo: items.length - done, done }, items };
}

const bad = (status, error) => ({ status, error });
// Giao, đổi hoặc bỏ người (uid rỗng). Trả { c, id, data } để ghi, { c, id, del } để bỏ, {} nếu không đổi gì.
export function assign(db, { k, id, uid }, by, now = Date.now()) {
  const K = own(KIND, k);
  if (!K) return bad(400, "invalid-argument");
  const d = own(db[K.src], id), cur = own(db[K.jobs], id);
  if (!K.open(d)) return bad(409, k === "cut" ? "Phiếu cắt này không còn chờ cắt" : "Đơn này không giao được (đã hủy hoặc không phải đơn bán)");
  if (cur?.st === "done") return bad(409, "Đơn đã giao xong, không đổi người được nữa");
  if (!uid) return cur ? { c: K.jobs, id, del: true } : {};
  const a = own(db.accounts, uid);
  if (!a || a.role !== K.role || a.locked) return bad(400, k === "cut" ? "Chọn một nhân viên cắt đang hoạt động" : "Chọn một nhân viên giao đang hoạt động");
  if (cur?.to === uid) return {};
  return { c: K.jobs, id, data: { title: `${K.label} ${numbers(db[K.src]).get(id)}`, to: uid, toName: a.name, st: "todo", by, at: now } };
}

// Người cắt, người giao bấm trên việc của mình: [trạng thái được phép, trạng thái mới].
const STEP = {
  cut: { start: [["todo"], "doing"] },
  ship: { done: [["todo"], "done"], undo: [["done"], "todo"] },
};
export function workerAct(db, u, { id, a }, now = Date.now()) {
  const K = KIND[u.role], step = own(STEP[u.role], a), j = own(db[K.jobs], id);
  if (!step) return bad(400, "invalid-argument");
  if (!j || j.to !== u.uid) return bad(403, "Việc này không còn giao cho bạn");
  const d = own(db[K.src], id);
  if (!K.open(d)) return bad(409, u.role === "cut" ? "Phiếu này đã được xác nhận hoặc đã xóa" : "Đơn này đã bị hủy");
  if (!step[0].includes(j.st)) return bad(409, "Việc này vừa được cập nhật ở máy khác, xem lại danh sách");
  const data = { ...j, st: step[1] };
  if (a === "start") data.startedAt = now;
  if (a === "done") data.doneAt = now;
  if (a === "undo") delete data.doneAt;
  return { c: K.jobs, id, data };
}
