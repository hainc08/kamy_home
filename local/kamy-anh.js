/*
 * Ảnh hàng chỉ tải khi bấm (CR-112): danh mục ở Kho, danh sách mã của chi nhánh, Hàng bán nhiều, bán ít trong Báo cáo.
 * kpAnh.o(p, img): ô "Ảnh" thay cho ảnh; bấm ô thì ảnh hiện tại chỗ và giữ tới khi tải lại trang, bấm vào mã thì mở chi tiết có ảnh như cũ.
 * Nạp trước script của app: nạp sau thì lần vẽ đầu tiên vẫn tải ảnh.
 * Hàng bán nhiều, bán ít: nút #rmo đóng mở, đóng thì không vẽ danh sách. Nối app qua nhóm anh_khi_bam. Xuất PDF thì hiện đủ ảnh, đủ danh sách như trước.
 */
(function () {
  "use strict";
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), $$ = (s) => [...document.querySelectorAll(s)];
  const ve = new Map(), mo = new Set(); let bao = false, hamBao = null;
  const IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>';
  function o(p, img, cls, st) {
    const f = () => img(p, cls, st); if (mo.has(p.code) || !(p.images?.length || p.imageId)) return f();
    ve.set(p.code, f); return `<button type="button" class="${h(cls || "ph")} kpanh" style="${h(st || "")}" data-kpanh="${h(p.code)}" data-nopin aria-label="Xem ảnh ${h(p.code)}">${IC}<span>Ảnh</span></button>`;
  }
  const hien = (b) => { const c = b.dataset.kpanh, f = ve.get(c); if (!f) return; mo.add(c); b.outerHTML = f(); };
  function baoMo(v) { bao = v; const b = document.querySelector("#rmo"), w = document.querySelector("#rmow"); if (b) { b.setAttribute("aria-expanded", v); b.querySelector("span").textContent = v ? "Thu gọn" : "Bấm để xem"; } if (w) w.hidden = !v; hamBao?.(); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("[data-kpanh],#rmo,[data-pdf],[data-kpdf]"); if (!t) return;
    if (t.dataset.kpanh != null) { e.preventDefault(); e.stopPropagation(); return hien(t); }
    if (t.id === "rmo") { e.preventDefault(); return baoMo(!bao); }
    window.kmoreAll?.(); if (!bao && t.closest("#v-baocao")) baoMo(true); $$("section.on [data-kpanh],#sh [data-kpanh]").forEach(hien);
  }, true);
  document.head.insertAdjacentHTML("beforeend", "<style>.phw:has(>.kpanh)>.nb{display:none}.kpanh{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;cursor:pointer;color:var(--mut);font:inherit;font-size:12px!important;border:1px solid var(--line)}#rmo{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:52px;margin:20px 0 8px;font-size:18px;font-weight:700;text-align:left}#rmo span{font-size:14px;font-weight:500;color:var(--mut);white-space:nowrap}</style>");
  window.kpAnh = { o, get bao() { return bao; }, noi: (f) => { hamBao = f; } };
})();
