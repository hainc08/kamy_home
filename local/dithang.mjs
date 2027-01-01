/*
 * Phiếu đi chi nhánh chuyển thẳng, không chờ cửa hàng chính duyệt lần đầu (CR-123, docs/spec/01 mục 1.6, 03 mục 3.5). Hàm thuần; server.mjs khóa kho rồi ghi một lần.
 * Công tắc ở Cài đặt: settings/app.goShip (phiếu trở hàng và phần chia từ phiếu trở hàng), goPick (phiếu sắp hàng lập riêng). Tắt là như cũ.
 * Chỉ bỏ bước bấm "Chuyển hàng sang chi nhánh": phiếu chuyển lập ra vẫn đi đủ các bước của CR-004 (chi nhánh duyệt, kho tổng xác nhận).
 */
import { liveDeli, sendBr, shipSplit } from "./giaohang.mjs";

const own = (o, k) => (o && typeof k === "string" && Object.hasOwn(o, k) ? o[k] : undefined);

// Lần ghi này có được chuyển thẳng không: phiếu đang chờ, có chi nhánh nhận, vừa lập hoặc vừa sửa. Phiếu chờ từ trước khi bật thì không tự đi.
export function thangNen(db, c, id, prev, next) {
  const a = db.settings?.app || {};
  if ((c !== "picks" && c !== "ships") || !next?.br || next.pbr) return false;
  if (!(c === "ships" || next.ship ? a.goShip : a.goPick)) return false;
  if (!(next.status === "open" || (c === "ships" && next.status === "part")) || (prev && (!next.editedAt || next.editedAt === prev.editedAt))) return false;
  return c === "ships" || !liveDeli(db, id); // đã giao cho Nhân viên giao thì đi theo đơn giao
}
// Trả { ops, br, qty } hoặc { status, error } (kho tổng thiếu, chi nhánh đã xóa…): khi đó phiếu nằm chờ như cũ. ids: { pick, xf } mã mới.
export function thangOps(db, c, id, next, who, ids, now = Date.now()) {
  let ops = [], pick = next, pid = id;
  if (c === "ships") {
    const s = shipSplit(db, id, next, "", who, ids.pick, now);
    if (s.error) return s;
    const i = s.ops.findIndex((o) => o.c === "picks");
    if (i < 0) return { status: 409, error: "Phiếu này đã chia hết" };
    pick = s.ops[i].data; pid = ids.pick;
    ops = [{ kind: "set", c: "ships", id, data: s.ship }, ...s.ops.filter((_, j) => j !== i)];
  }
  const t = sendBr(db, pid, pick, pick.lines || [], who, ids.xf, now);
  if (t.error) return t;
  return { ops: [...ops, ...t.ops, { kind: "set", c: "picks", id: pid, data: { ...t.pick, thang: 1 } }], br: own(db.branches, pick.br)?.name || "chi nhánh", qty: (pick.lines || []).reduce((a, l) => a + (+l.qty || 0), 0) };
}
