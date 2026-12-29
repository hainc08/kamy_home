/*
 * Không cho trùng mã, trùng tên (CR-006 phần A, CR-014 phần C). Server dùng trực tiếp; server cũng chèn nguyên file này vào
 * đầu kamy-trung.js cho màn hình, nên ở đây chỉ dùng JavaScript thuần, không import.
 * db: { products, mats, partners, msup, munits, carriers }, mỗi nhóm là { id: bản ghi }.
 */
export const codeKey = (s) => String(s ?? "").trim().toLowerCase();
// Bỏ dấu, hoa thường, khoảng trắng thừa: "Chị Hoa", "chị hoà", "CHI  HOA" là một. App cũng tìm người theo tên như vậy.
export const nameKey = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/\s+/g, " ").trim();

/* Mã hàng, mã vải, mã NVL là khóa của bản ghi: server chỉ nhận các ký tự này (okName ở store.mjs). CR-046.
   Trả câu báo chỉ rõ ký tự sai, "" nếu dùng được. codeFix: mã gần nhất dùng được. */
export function codeBad(code) {
  const s = String(code ?? ""); if (!s) return "";
  const x = [...new Set([...s.normalize("NFC")].filter((c) => !/[A-Za-z0-9_\-@.+]/.test(c)))].map((c) => (/\s/.test(c) ? "khoảng trắng" : c));
  if (x.length) return `Mã “${s}” có ký tự không dùng được: ${[...new Set(x)].slice(0, 8).join("  ")}. Mã chỉ gồm chữ không dấu, số và các dấu - _ . +`;
  return s.length > 40 ? "Mã dài quá 40 ký tự" : s === "." || s === ".." || s in {} ? `Mã “${s}” không dùng được, đặt mã khác` : "";
}
export const codeFix = (code) => String(code ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").trim().replace(/[^A-Za-z0-9_\-@.+]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export function codeTaken(db, c, code, except) {
  const k = codeKey(code); if (!k) return null;
  for (const [id, d] of Object.entries(db[c] || {})) if (id !== except && codeKey(d?.code || id) === k) return { id, name: d?.name || "" };
  return null;
}
// Năm loại: nhân viên sale (carriers kind sale, CR-083); khách; nhà cung cấp (hàng ở partners, vải và NPL ở msup); đơn vị vận chuyển (carriers); đơn vị gia công trong cùng công đoạn.
const kindOf = (c, d) => (c === "carriers" ? (d?.kind === "sale" ? "sale" : "vc") : c === "msup" ? "ncc" : c === "munits" ? "u:" + (d?.stage || "") : c === "partners" ? (d?.kind === "supplier" ? "ncc" : "khach") : "");
export function namesLike(db, c, doc, except) {
  const k = nameKey(doc?.name), kind = kindOf(c, doc), out = []; if (!k || !kind) return out;
  for (const t of kind === "ncc" ? ["partners", "msup"] : [c])
    for (const [id, d] of Object.entries(db[t] || {})) if (!(t === c && id === except) && d?.status !== "deleted" && kindOf(t, d) === kind && nameKey(d.name) === k) out.push({ c: t, id });
  return out;
}
export const nameTaken = (db, c, doc, except) => namesLike(db, c, doc, except)[0] || null;
// Gợi ý tên khác: thêm số điện thoại, rồi nơi. Tên gợi ý phải chưa ai dùng.
export function suggestNames(db, c, doc, { phone = "", place = "" } = {}) {
  const n = String(doc?.name ?? "").replace(/\s+/g, " ").trim(), p = String(phone).replace(/\D/g, "");
  return [p.length >= 4 ? `${n} ${p.slice(-4)}` : "", place ? `${n} ${place}` : "", ...[2, 3, 4, 5].map((i) => `${n} ${i}`)]
    .filter((x) => x && x.length <= 80 && !nameTaken(db, c, { ...doc, name: x })).slice(0, 2);
}
// Lần ghi này có tạo trùng không: tạo mới, đổi mã, đổi tên, khôi phục. Sửa phần khác của người đang trùng tên từ trước thì cho qua.
// Trả câu báo, "" nếu được.
export function dupBlock(db, kind, c, id, prev, next, renFrom) {
  if (kind === "del" || !next) return "";
  if (c === "products" || c === "mats") {
    const mark = c === "products" ? "createdAt" : "at", say = (x) => `Mã ${x.code || x.id} đã có${x.name ? ` (${x.name})` : ""}. Đổi mã khác để lưu`;
    if (kind === "set" && prev && !renFrom && prev[mark] !== next[mark]) return say({ id: prev.code || id, name: prev.name });
    if (prev && codeKey(prev.code || id) === codeKey(next.code || id)) return "";
    const x = codeTaken(db, c, next.code || id, id); return x && x.id !== renFrom ? say({ ...x, id: db[c][x.id].code || x.id }) : "";
  }
  if (c === "partners" || c === "msup" || c === "munits" || c === "carriers") {
    if (prev && prev.status !== "deleted" && kindOf(c, prev) === kindOf(c, next) && nameKey(prev.name) === nameKey(next.name)) return "";
    if (next.status === "deleted") return "";
    return nameTaken(db, c, next, id) ? `Tên "${String(next.name).trim()}" đã có, thêm ký tự để phân biệt` : "";
  }
  return "";
}
