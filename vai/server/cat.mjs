// Luật việc cắt (CR-004 đợt 2): bảng cutjobs, id = id đơn bàn giao hoặc id phiếu lập thẳng. Hàm thuần: server.mjs gọi rồi ghi
// cùng gói với đơn, phiếu. Trạng thái: wait Chờ cắt, doing Đang cắt, done Đã cắt, cancel Đã bỏ (was: bước trước khi bỏ).
// Việc cắt chỉ là trạng thái: không có giá, không đụng tới tồn kho. Số cắt thật (`real`, CR-035) chỉ để điền sẵn và đối chiếu, số chốt là số trên phiếu.
import { rollName, placeName, vnDay } from "./giao.mjs";

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const fail = (error) => ({ error });
const hist = (j, who, now, act, txt = "") => [...(j?.hist || []), { at: now, by: who.name, act, txt }];
const without = (j, ...keys) => { const n = { ...j }; for (const k of keys) delete n[k]; return n; };
const nameOf = (c, uid) => (uid && Object.hasOwn(c.crew, uid) ? c.crew[uid] : "");

/** Việc còn phải làm. */
export const cutOpen = (j) => ["wait", "doing"].includes(j?.st);
/** Phần phải cắt của các dòng hàng: mọi phần không lấy cả cây. */
export const cutLines = (lines) => (lines || []).map((l) => ({ fab: l.fab, color: l.color || "", cuts: (l.cuts || []).filter((x) => !x.whole).map((x) => ({ roll: x.roll, qty: x.qty })) })).filter((l) => l.cuts.length);
/** Từng phần phải cắt, không kể cách chia và thứ tự dòng: mở lại đơn để sửa thì mỗi cây thành một dòng. */
const pieces = (lines) => cutLines(lines).flatMap((l) => l.cuts.map((x) => JSON.stringify([l.fab, l.color, x.roll, x.qty]))).sort().join();
export const sameCut = (a, b) => pieces(a) === pieces(b);
/** Phiếu mới lấy đúng số phải cắt hoặc số đã cắt thật của từng phần (CR-035): trả dòng cắt cũ theo số mới, giữ `real`; phần nào khác hẳn thì null. */
function asCut(old, lines) {
  const want = cutLines(lines).flatMap((l) => l.cuts.map((x) => ({ fab: l.fab, color: l.color, ...x })));
  const take = (l, x, q) => { const i = q === undefined ? -1 : want.findIndex((y) => y.fab === l.fab && y.color === l.color && y.roll === x.roll && y.qty === q); return i >= 0 && !!want.splice(i, 1); };
  let ok = true;
  const out = old.map((l) => ({ ...l, cuts: l.cuts.map((x) => { if (take(l, x, x.qty)) return x; if (take(l, x, x.real)) return { ...x, qty: x.real }; ok = false; return x; }) }));
  return ok && !want.length ? out : null;
}

/**
 * Việc cắt của một đơn hoặc phiếu vừa lập hay vừa sửa. Trả {} khi không phải ghi gì.
 * @param s { src: "deliv"|"move", no, br, lines } @param prev việc đang có (hoặc việc của phiếu bị thay)
 * @param pick { to?, note? } do người lập chọn @param who { uid, name, owner } @param c { now, crew: {uid: tên} }
 */
export function planCut(s, prev, pick, who, c) {
  if (pick?.to !== undefined && !who.owner) return fail("permission-denied");
  if (pick?.to && pick.to === prev?.who && !nameOf(c, pick.to)) pick = { note: pick.note }; // người cắt cũ đã nghỉ: không phải là chọn mới
  if (pick?.to && !nameOf(c, pick.to)) return fail("cat-who");
  const lines = cutLines(s.lines), was = prev && (prev.st === "cancel" ? prev.was : prev.st);
  if (!lines.length) return prev && prev.st !== "cancel" ? { cut: cancelCut(prev, who, c.now) } : {};
  if (!prev && !Object.keys(c.crew).length) return {}; // cửa hàng chưa có tài khoản cắt: làm như trước giờ
  const y = !!prev && sameCut(prev.lines, lines), kept = y ? prev.lines : prev && was === "done" ? asCut(prev.lines, s.lines) : null, same = !!kept, done = same && was === "done";
  const old = prev?.who || "", to = done ? old : pick?.to ?? (nameOf(c, old) ? old : "");
  const st = done || (same && to === old) ? was : "wait", note = pick?.note !== undefined ? text(pick.note, 200) : prev?.note || "";
  if (y && st === prev.st && to === old && note === prev.note && s.no === prev.no) return {};
  return { cut: { ...(st === "wait" ? without(prev, "was", "startAt", "endAt", "say") : without(prev, "was")), src: s.src, no: s.no, br: s.br || "", lines: done ? kept : lines, note, st,
    who: to, whoName: done ? prev.whoName : nameOf(c, to), at: prev?.at ?? c.now, hist: hist(prev, who, c.now, prev ? "edit" : "new") } };
}
export const cancelCut = (j, who, now) => ({ ...j, st: "cancel", was: j.st, hist: hist(j, who, now, "cancel") });
/** Đơn được chốt, hàng đã nhận: việc cắt coi như xong. */
export const finishCut = (j, who, now) => ({ ...j, st: "done", endAt: now, hist: hist(j, who, now, "done", "chốt đơn") });
/** Khôi phục phiếu đã hủy: việc về đúng bước cũ. */
export function reviveCut(j, who, c) {
  const off = j.was !== "done" && j.who && !nameOf(c, j.who);
  return { ...without(j, "was", ...(off ? ["startAt"] : [])), st: off ? "wait" : j.was || "wait", ...(off ? { who: "", whoName: "" } : {}), hist: hist(j, who, c.now, "back") };
}

/** Ghi số cắt thật vào từng phần (real: mảng số theo dòng, theo phần). avail: { cây: số mét lấy được }. */
function withReal(lines, real, avail) {
  const good = Array.isArray(real) && real.length === lines.length && real.every((a, i) => Array.isArray(a) && a.length === lines[i].cuts.length && a.every((q) => typeof q === "number" && Number.isFinite(q) && r2(q) > 0));
  if (!good) return fail("cat-real");
  const out = lines.map((l, i) => ({ ...l, cuts: l.cuts.map((x, k) => ({ ...x, real: r2(real[i][k]) })) })), sum = {};
  for (const l of out) for (const x of l.cuts) sum[x.roll] = r2((sum[x.roll] || 0) + x.real);
  return Object.entries(sum).some(([id, q]) => q > (+avail?.[id] || 0) + 0.005) ? fail("cat-stock") : { lines: out };
}
const noReal = (lines) => lines.map((l) => ({ ...l, cuts: l.cuts.map(({ real, ...x }) => x) }));

const FROM = { assign: ["wait", "doing"], start: ["wait"], done: ["doing"], reopen: ["done"] };
/** Một bước của việc cắt. `who.cutter`: người gọi là nhân viên cắt. `c.gone`: hàng của đơn đã giao hoặc đơn đã đóng. `c.avail`: số mét lấy được ở từng cây, để kiểm số cắt thật. */
export function stepCut(j, act, args, who, c) {
  if (!Object.hasOwn(FROM, act)) return fail("invalid-argument");
  if (!j) return fail("conflict");
  const mine = !!who.cutter && j.who === who.uid;
  if (who.cutter && !mine && args?.from !== undefined && args.from !== (j.hist || []).length) return fail("conflict"); // việc vừa chuyển cho người khác
  if (!(who.owner ? act !== "start" : mine && (act === "start" || act === "done"))) return fail("permission-denied");
  if (!(who.owner && act === "done" ? cutOpen(j) : FROM[act].includes(j.st)) || (act === "reopen" && c.gone)) return fail("conflict");
  // from: số dòng lịch sử máy đó đang thấy; việc vừa được sửa thì không nhận, kẻo cắt theo số cũ.
  if (args?.from !== undefined && args.from !== (j.hist || []).length) return fail("conflict");
  if (act === "start") return { cut: { ...j, st: "doing", startAt: c.now, hist: hist(j, who, c.now, act) } };
  let lines = j.lines;
  if (act === "done" && mine && args?.real !== undefined) { const r = withReal(j.lines, args.real, c.avail); if (r.error) return r; lines = r.lines; }
  if (act === "done") return { cut: { ...j, lines, st: "done", endAt: c.now, say: text(args?.say, 200), hist: hist(j, who, c.now, act) } };
  if (act === "reopen") return { cut: { ...without(j, "startAt", "endAt", "say"), lines: noReal(j.lines), st: "wait", ...(nameOf(c, j.who) ? {} : { who: "", whoName: "" }), hist: hist(j, who, c.now, act) } };
  const to = text(args?.to, 200);
  if (to && !nameOf(c, to)) return fail("cat-who");
  return { cut: { ...without(j, "startAt"), st: "wait", who: to, whoName: nameOf(c, to), hist: hist(j, who, c.now, act, nameOf(c, to) || "chưa giao cho ai") } };
}

/** Tài khoản người cắt bị khóa hoặc xóa: việc chưa xong về "Chưa giao cho ai". Trả [{ id, cut }]. */
export function freeCutter(jobs, uid, by, now) {
  return Object.entries(jobs || {}).filter(([, j]) => j.who === uid && cutOpen(j))
    .map(([id, j]) => ({ id, cut: { ...without(j, "startAt"), st: "wait", who: "", whoName: "", hist: hist(j, { name: by }, now, "free", `tài khoản ${j.whoName} ngừng dùng`) } }));
}

/** Phần dữ liệu duy nhất gửi xuống máy của người cắt `uid`: việc chưa xong của mình, và việc xong trong hôm nay (giờ Việt Nam). Liệt kê từng trường. */
export function cutView(uid, db, now) {
  const out = {};
  for (const [id, j] of Object.entries(db.cutjobs || {})) {
    if (j.who !== uid || !(cutOpen(j) || (j.st === "done" && vnDay(j.endAt) === vnDay(now)))) continue;
    out[id] = { no: j.no, st: j.st, from: placeName(db, j.br || ""), note: j.note || "", say: j.say || "", n: (j.hist || []).length, at: j.at, ...(j.st === "done" ? { end: j.endAt } : {}),
      lines: j.lines.map((l) => { const f = db.fabrics?.[l.fab]; return { name: [f?.code, f?.name].filter(Boolean).join(" "), color: l.color, unit: f?.unit || "m", cuts: l.cuts.map((x) => ({ roll: rollName(db.rolls?.[x.roll]), qty: x.qty, ...(x.real !== undefined ? { real: x.real } : {}) })) }; }) };
  }
  return out;
}
