/*
 * Phiếu ứng lương, phiếu lương có trừ ứng (CR-061). server.mjs ghép ungluong.mjs vào đầu file này. Ghi ứng, trả lương nay ở kamy-luong.js (CR-077);
 * file này chỉ còn dòng "Trừ lương" trên phiếu chi, nối qua nhóm HTML_FIXES.ung_luong: window.kpUl.doc, window.KPULA (biến, hàm của app).
 */
const A = () => window.KPULA;
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = (n) => A().money(n), isAdv = (x) => !!x?.adv;
function doc(x) {
  if (isAdv(x)) { const l = (+x.amount || 0) - ulUsed(A().CAPS, x.id); return `<span>Ứng lương của</span><b>${h(x.emp)}</b><span>Trừ lương</span><b>${l <= 0 ? "Đã trừ vào lương" : l < +x.amount ? `Đã trừ ${money(x.amount - l)}, còn ${money(l)}` : "Chưa trừ"}</b>`; }
  if (!x?.advs) return ""; const t = Object.values(x.advs).reduce((a, v) => a + (+v || 0), 0); return `<span>Đã trừ tiền ứng</span><b>${money(t)}</b>`;
}
window.kpUl = { doc };
