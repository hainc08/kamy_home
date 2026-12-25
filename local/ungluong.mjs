/*
 * Ứng lương (CR-061, docs/spec/04 mục 4.3). Hàm thuần, dùng chung cho server và màn hình
 * (server ghép file này vào đầu /kamy-ungluong.js, nên trong đây không import).
 * Khoản ứng: capital { kind: "exp", cat: "Lương nhân viên", emp, adv: 1, paid: true }.
 * Khoản lương trừ ứng: capital có advs { <id khoản ứng>: số đã trừ }. Không ghi gì lên khoản ứng, nên xóa khoản lương là khoản ứng tự trở lại chưa trừ.
 */
const UL_CAT = "Lương nhân viên";
const ulLive = (x) => !!x && typeof x === "object" && x.status !== "deleted";
const ulNm = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const ulBr = (x) => (typeof x?.br === "string" ? x.br : "");
const ulUsed = (list, id, skip) => list.reduce((a, x) => a + (ulLive(x) && x.id !== skip && x.advs ? +x.advs[id] || 0 : 0), 0);
// Các khoản ứng chưa trừ hết của một người ở một nơi, cũ trước: [{ id, at, amount, left }]
export function advOf(list, name, br) {
  const n = ulNm(name); if (!n) return [];
  return list.filter((x) => ulLive(x) && x.adv && ulNm(x.emp) === n && ulBr(x) === (br || "")).map((x) => ({ id: x.id, at: +x.at || 0, amount: +x.amount || 0, left: (+x.amount || 0) - ulUsed(list, x.id) })).filter((x) => x.left > 0).sort((a, b) => a.at - b.at);
}
// Trừ vào lương gross: advs là số trừ từng khoản, net âm là phần ứng quá, để lại kỳ sau
export function advTake(A, gross) {
  const advs = {}; let r = Math.max(0, gross), t = 0;
  for (const a of A) { t += a.left; const v = Math.min(r, a.left); if (v > 0) { advs[a.id] = v; r -= v; } }
  return { advs, sum: Math.max(0, gross) - r, net: Math.max(0, gross) - t };
}
// Người còn khoản ứng chưa trừ mà không có trong bảng lương đang mở
export function advOrphans(list, names, br) {
  const has = new Set(names.map(ulNm)), O = {};
  for (const x of list) if (ulLive(x) && x.adv && ulBr(x) === (br || "") && !has.has(ulNm(x.emp))) { const l = (+x.amount || 0) - ulUsed(list, x.id); if (l > 0) (O[ulNm(x.emp)] ||= { name: String(x.emp).trim(), sum: 0 }).sum += l; }
  return Object.values(O);
}
// Lần ghi một khoản capital có hợp lệ không: "" là được
export function advBad(db, id, prev, next) {
  const list = Object.entries(db.capital || {}).map(([k, x]) => ({ ...x, id: k })), nx = ulLive(next) ? next : null;
  if (ulLive(prev) && prev.adv) {
    const u = ulUsed(list, id);
    if (u > 0 && (!nx || !nx.adv || (+nx.amount || 0) < u || ulNm(nx.emp) !== ulNm(prev.emp) || ulBr(nx) !== ulBr(prev))) return "Khoản ứng này đã trừ vào lương. Muốn sửa hoặc xóa thì xóa khoản lương đã trừ nó trước";
  }
  if (nx?.adv && (nx.kind !== "exp" || nx.cat !== UL_CAT || !ulNm(nx.emp) || !(+nx.amount > 0) || nx.paid === false)) return "Khoản ứng lương phải có tên nhân viên, số tiền và là khoản đã trả";
  if (nx?.advs) {
    if (typeof nx.advs !== "object" || Array.isArray(nx.advs)) return "Khoản ứng trừ vào lương không hợp lệ";
    for (const [k, v] of Object.entries(nx.advs)) {
      const a = Object.hasOwn(db.capital || {}, k) ? db.capital[k] : null;
      if (!ulLive(a) || !a.adv || !(+v > 0)) return "Khoản ứng trừ vào lương không còn, mở lại bảng lương rồi lưu lại";
      if (ulNm(a.emp) !== ulNm(nx.emp) || ulBr(a) !== ulBr(nx)) return "Khoản ứng trừ vào lương không đúng người hoặc không đúng nơi";
      if (ulUsed(list, k, id) + +v > (+a.amount || 0) + 0.5) return "Khoản ứng của " + String(a.emp).trim() + " đã được trừ ở khoản lương khác, mở lại bảng lương rồi lưu lại";
    }
  }
  return "";
}
