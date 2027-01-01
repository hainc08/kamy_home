/*
 * Bàn phím điện thoại không tự nhảy về chữ cái khi đang gõ số (CR-109).
 * - kpGiu(f): f vẽ lại khung chứa ô đang gõ. Ô đó được giữ nguyên trong trang, chỉ thay phần xung quanh. Thay cả ô rồi focus lại
 *   thì iPhone coi là ô mới và mở lại bàn phím chữ cái. Ô nhận ra nhau bằng id hoặc thuộc tính data-.
 * - Nút [data-kpcach] ("+ Cây"): chèn dấu cách vào ô ngay trước nó. Bàn phím số không có phím cách, bàn phím chữ thì bấm cách là nhảy về chữ cái.
 * Dùng chung cho Quần áo (/kamy-banphim.js) và Bán vải (/vai/kamy-banphim.js).
 */
(function () {
"use strict";
const ruot = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
function timO(w, a) {
  if (a.id) return w.querySelector("#" + CSS.escape(a.id));
  const D = [...a.attributes].filter((x) => x.name.startsWith("data-")); if (!D.length) return null;
  const L = w.querySelectorAll(a.tagName.toLowerCase() + D.map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join("")); return L.length === 1 ? L[0] : null;
}
const thuocTinh = (a, b) => { for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); };
const sau = (w, a) => { let n = 0; for (let x = a; x !== w; x = x.parentElement) n++; return n; };
// Đổi ruột w thành html nhưng không rời ô a khỏi trang. Khung mới khác tầng thì thôi, trả false.
function thay(w, html, a) {
  const m = w.cloneNode(false); ruot.set.call(m, html); const b = timO(m, a); if (!b || sau(m, b) !== sau(w, a)) return false;
  for (let x = a, y = b; x !== w; x = x.parentElement, y = y.parentElement) {
    thuocTinh(x, y); const cha = x.parentElement, moi = [...y.parentElement.childNodes], i = moi.indexOf(y);
    for (const n of [...cha.childNodes]) if (n !== x) n.remove();
    x.before(...moi.slice(0, i)); x.after(...moi.slice(i + 1));
  }
  return true;
}
window.kpGiu = (f) => {
  const a = document.activeElement, L = []; if (!a || !a.matches("input,textarea")) return f();
  for (let w = a.parentElement; w && w !== document.body; w = w.parentElement) { L.push(w); Object.defineProperty(w, "innerHTML", { configurable: true, get() { return ruot.get.call(this); }, set(h) { if (!this.contains(a) || !thay(this, String(h), a)) ruot.set.call(this, h); } }); }
  try { return f(); } finally { for (const w of L) delete w.innerHTML; }
};
const nut = (e) => e.target.closest?.("[data-kpcach]");
for (const t of ["pointerdown", "mousedown"]) document.addEventListener(t, (e) => { if (nut(e)) e.preventDefault(); }, true); // không rời ô đang gõ
document.addEventListener("click", (e) => {
  const b = nut(e); if (!b) return; e.preventDefault(); e.stopPropagation();
  const i = b.parentElement.querySelector("input"), v = i.value.trimEnd(), c = b.dataset.kpcach || " "; i.focus(); if (!v) return;
  i.value = v + c; try { i.setSelectionRange(i.value.length, i.value.length); } catch {} i.dispatchEvent(new Event("input", { bubbles: true }));
}, true);
document.head.insertAdjacentHTML("beforeend", "<style>.kpcach{display:flex;gap:6px;align-items:stretch}.kpcach>input{flex:1;min-width:0}.kpcach>button{flex:none;min-width:44px;min-height:44px;white-space:nowrap}</style>");
})();
