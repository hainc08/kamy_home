/*
 * Chi nhánh nhập hàng nhà cung cấp (CR-009 đợt 4, docs/spec/04 mục 4.1c). Hàm thuần, server gọi ở POST /api/nhapcn.
 * Một phiếu ghi cùng lúc: moves/<id> (nhập mua, có NCC, toBr là chi nhánh nhận) để nợ NCC, tồn quỹ, báo cáo tổng đúng theo công thức sẵn có;
 * payments nếu có trả; bmoves/<id> (type in, buy 1) để tồn chi nhánh tăng. Tồn, giá vốn bình quân của kho tổng không đổi.
 * Lô hàng đi thẳng vào chi nhánh: rcBuild1 được vá ở HTML_FIXES nhap_chi_nhanh.
 */
import { branchStock } from "./transfer.mjs";
import { cellName, cells, plan } from "./sltong.mjs";

const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined), bad = (status, error) => ({ status, error });
const full = (l) => l.code + "|" + l.color + "__" + l.size, nm = (l) => [l.code, l.color, l.size && "size " + l.size].filter(Boolean).join(" ");
export const isBuy = (d) => !!(d && (d.toBr || (d.buy && d.type === "in")));

function clean(L) {
  if (!Array.isArray(L) || !L.length || L.length > 2000) return "Chưa có dòng hàng hợp lệ";
  const m = new Map();
  for (const l of L) {
    if (!l || [l.code, l.color, l.size].some((v) => typeof v !== "string") || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 1e6) return "Chưa có dòng hàng hợp lệ";
    const unit = Math.round(+l.unit);
    if (!(unit > 0 && unit <= 1e9)) return `${l.code}: chưa có giá nhập`;
    const k = full(l), o = m.get(k);
    if (o && o.unit !== unit) return `${nm(l)}: một phiếu chỉ ghi một giá nhập`;
    if (o) o.qty += l.qty; else m.set(k, { code: l.code, color: l.color, size: l.size, qty: l.qty, unit, cost: unit });
  }
  return [...m.values()];
}
// Bớt hàng khỏi chi nhánh: chuỗi các dòng không đủ, rỗng là đủ.
function lack(db, br, before, after) {
  const S = branchStock(db, br), N = cells(after, "z1"), out = [];
  for (const [k, q] of cells(before, "z1")) { const cut = q - (N.get(k) || 0), have = S.get(k) || 0; if (cut > 0 && have < cut) out.push(`${cellName(k)} (còn ${have})`); }
  return out.join(", ");
}

/* b: { a: save | edit | cancel, id, br, sup, lines, paid, method, note }. who: { uid, name, boss, branch, ok (b_in), edit (o_edit), cancel (o_cancel) }. */
export function step(db, b, who, now = Date.now()) {
  const id = b.id, old = own(db.bmoves, id), mv = own(db.moves, id), br = old ? old.br : b.br;
  if (!["save", "edit", "cancel"].includes(b.a)) return bad(400, "invalid-argument");
  if (!who.ok || !(who.boss || (who.branch && who.branch === br))) return bad(403, "Bạn chưa được cấp quyền nhập hàng nhà cung cấp cho chi nhánh này");
  const H = (act, txt = "") => [...(old?.hist || []), { at: now, by: who.uid, byName: who.name, act, txt }], set = (c, i, data) => ({ kind: "set", c, id: i, data });
  const pays = Object.entries(db.payments || {}).filter(([, y]) => y?.move === id), sum = (L) => L.reduce((a, l) => a + l.qty, 0);

  if (b.a === "save") {
    if (old && mv && old.buy && old.by === who.uid) return { ops: [], doc: old }; // gửi lại do mất mạng
    if (old || mv) return bad(409, "Phiếu này đã có, tải lại trang");
  } else {
    if (!old?.buy) return bad(404, "Không tìm thấy phiếu nhập này");
    if (old.status === "deleted") return bad(409, "Phiếu này đã hủy ở máy khác");
    if (!(b.a === "edit" ? who.edit : who.cancel)) return bad(403, "Bạn chưa được cấp quyền làm việc này");
  }
  if (b.a === "cancel") {
    const s = lack(db, br, old.lines, []);
    // CR-088: Admin, Chủ shop bấm "Vẫn hủy" (force) thì hủy được, tồn chi nhánh âm. short: màn hình dùng để hỏi.
    if (s && !(b.force === true && who.boss)) return { ...bad(409, "Không hủy được: hàng của phiếu đã bán hoặc xuất đi. " + s + ". Hãy sửa phiếu cho đúng số."), ...(who.boss ? { short: s } : {}) };
    const doc = { ...old, status: "deleted", delAt: now, delBy: who.uid, hist: H("Hủy phiếu", sum(old.lines) + " cái" + (s ? ", tồn chi nhánh âm" : "")) };
    return { doc, ops: [set("bmoves", id, doc), ...(mv ? [{ kind: "del", c: "moves", id }] : []), ...pays.map(([i]) => ({ kind: "del", c: "payments", id: i })), ...(mv && b.log ? [set("logs", b.log, {
      kind: "move", title: `Nhập hàng nhà cung cấp ở ${own(db.branches, br)?.name || "chi nhánh"} · ${own(db.partners, mv.partner)?.name || old.supName || ""}`, detail: old.lines.map((l) => `${nm(l)} × ${l.qty}`).join(", ").slice(0, 1000),
      data: { move: { ...mv, id }, pays: pays.map(([i, y]) => ({ ...y, id: i })) }, by: who.uid, byName: who.name, at: now, ...(b.reason ? { why: b.reason } : {}) })] : [])] };
  }
  const B = own(db.branches, br), S = own(db.partners, b.sup); let lines = clean(b.lines);
  if (!B || B.status === "deleted") return bad(400, "Chọn chi nhánh đang hoạt động");
  if (typeof lines === "string") return bad(400, lines);
  if (!S || S.kind === "customer") return bad(422, "Chọn nhà cung cấp");
  for (const l of lines) { const p = own(db.products, l.code), was = old?.lines.some((o) => full(o) === full(l)); if (!was && (!p || !(p.colors || []).includes(l.color) || (l.size !== "" && !(p.sizes || []).includes(l.size)))) return bad(400, `Không còn ${nm(l)}, tải lại trang`); }
  // CR-047: màu của chi nhánh đang ở SL tổng thì cộng vào SL tổng. Xét tồn khi chưa có phiếu này.
  const have = branchStock(db, br), mine = cells(old?.lines, "z1");
  lines = plan(db.products, lines, "z1", (code, k) => (have.get(code + "|" + k) || 0) - (mine.get(code + "|" + k) || 0), old?.lines);
  const total = lines.reduce((a, l) => a + l.qty * l.unit, 0), paid = Math.round(+b.paid || 0);
  if (!(paid >= 0 && paid <= total)) return bad(400, "Số tiền trả phải từ 0 đến tổng tiền hàng");
  if (old) { const s = lack(db, br, old.lines, lines); if (s) return bad(409, "Không sửa được: hàng của phiếu đã bán hoặc xuất đi. " + s); }
  const method = b.method === "transfer" ? "transfer" : "cash", note = String(b.note || "").trim().slice(0, 300), at = old?.at || now, by = old ? { by: old.by, byName: old.byName } : { by: who.uid, byName: who.name };
  const ed = old ? { editedAt: now, editedBy: who.uid, editedByName: who.name } : {};
  const doc = { br, type: "in", buy: 1, partner: "", sup: b.sup, supName: S.name || "", lines, sPaid: paid, payM: method, restock: null, dest: "", unit: "", note, ...by, at, ...ed, hist: H(old ? "Sửa phiếu" : "Tạo phiếu", old ? `${sum(old.lines)} → ${sum(lines)} cái` : sum(lines) + " cái") };
  const move = { ...(mv || {}), type: "in", reason: "", partner: b.sup, restock: null, toBr: br, note: ("Nhập thẳng vào " + (B.name || "chi nhánh") + (note ? ". " + note : "")).slice(0, 300), lines, ...by, at, ...ed };
  const pid = pays[0]?.[0] || id + "-tra", ops = [set("moves", id, move)];
  for (const [i] of pays) if (!paid || i !== pid) ops.push({ kind: "del", c: "payments", id: i });
  if (paid) ops.push(set("payments", pid, { ...(pays[0]?.[1] || { note: "", ...by, at }), partner: b.sup, amount: paid, method, dir: "out", move: id }));
  return { doc, ops: [...ops, set("bmoves", id, doc)] };
}
// Tên nhà cung cấp cho ô chọn ở máy chi nhánh: chỉ mã và tên, không số nợ, không điện thoại.
export const suppliers = (db) => Object.entries(db.partners || {}).filter(([, p]) => p && p.kind !== "customer").map(([id, p]) => ({ id, name: p.name || "" })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
