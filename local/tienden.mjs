/*
 * Khoản đền hàng hỏng đi theo phiếu trả hàng của xưởng (CR-063). App chỉ dọn khoản đền sau 2 phút và không giữ lại khi xóa phiếu,
 * nên công nợ xưởng sai trong lúc chờ và khôi phục phiếu thì mất hẳn khoản đền. Ở đây xóa cùng lúc với phiếu, bản sao nằm trong
 * dòng nhật ký hủy, xóa của phiếu (data.kpen). Khoản đền do bảng đối chiếu ghi (dc) thuộc dcDrop.
 */
const mine = (y, id) => y && y.kind === "pen" && y.prod === id && !y.dc && y.status !== "deleted";
export const pensOf = (db, id) => Object.entries(db.mpay || {}).filter(([, y]) => mine(y, id)).map(([k, y]) => ({ ...y, id: k }));
export const penDrop = (db, id) => pensOf(db, id).map((y) => ({ kind: "del", c: "mpay", id: y.id, auto: true }));
export function penBack(db, id) {
  const L = Object.values(db.logs || {}).filter((x) => x?.kind === "prod" && x.data?.id === id && Array.isArray(x.data.kpen)).sort((a, b) => (+b.at || 0) - (+a.at || 0))[0];
  return (L?.data.kpen || []).filter((y) => y?.id && mine(y, id) && !Object.hasOwn(db.mpay || {}, y.id)).map(({ id: k, ...data }) => ({ kind: "set", c: "mpay", id: k, data, auto: true }));
}
// App xóa phiếu xong mới ghi dòng nhật ký: giữ khoản đền vừa xóa tới lúc đó để server tự ghép vào (người xóa có thể không được xem tiền).
const held = new Map();
export function keepPens(id, pens) { if (!pens.length) return; held.set(id, pens); const t = setTimeout(() => held.delete(id), 600e3); t.unref?.(); }
export function takePens(id) { const p = held.get(id) || []; held.delete(id); return p; }
