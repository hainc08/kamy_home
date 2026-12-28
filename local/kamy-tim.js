/*
 * Tìm kiếm ngay trên thanh đầu (CR-073), chỉ khi KAMY_GD=moi: bấm #gdtim thì thanh thành ô gõ, kết quả hiện ngay bên dưới.
 * Luật khớp, quyền, cách mở từng mục là của kamy-timnhanh.js (ô #gdti khai trong INP); file này chỉ dựng khung. Màn mới thì thêm vào screens() ở đó.
 * Hỏi AI, gửi ảnh, nói: dòng cuối danh sách mở khung trò chuyện như trước (kpGd.hoiAI).
 */
(function () {
  "use strict";
  const G = window.kpGd, nut = document.getElementById("gdtim"); if (!G || !nut) return;
  let o = null, xong = null, day = false;
  const mo = () => !!o, i = () => o.querySelector("#gdti");
  // Phím Quay lại của điện thoại chỉ đóng khung tìm. Trả promise xong khi trình duyệt đã lùi, để màn mở sau không bị lùi theo
  function dong(tuPop) {
    if (!o) return Promise.resolve();
    o.remove(); o = null; document.removeEventListener("keydown", phim, true); nut.focus({ preventScroll: true });
    if (tuPop === true || !day || !history.state?.gdtk) { day = false; return Promise.resolve(); }
    day = false; return new Promise((r) => { xong = r; history.back(); setTimeout(() => { if (xong === r) { xong = null; r(); } }, 600); });
  }
  addEventListener("popstate", (e) => {
    if (xong) { const r = xong; xong = null; e.stopImmediatePropagation(); return r(); }
    if (o) { e.stopImmediatePropagation(); dong(true); }
  }, true);
  const thay = () => [...o.querySelectorAll("button,input")].filter((b) => b.offsetParent);
  function phim(e) {
    if (document.querySelector("#ov2.on")) return; // app đang hỏi có bỏ việc dở không
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return void dong(); }
    if (e.key === "Tab") { const L = thay(), n = L.indexOf(document.activeElement); e.preventDefault(); return L[(n + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { const L = [i(), ...o.querySelectorAll("#gdtkq button")].filter((b) => b.offsetParent), n = L.indexOf(document.activeElement); e.preventDefault(); return L[Math.max(0, Math.min(L.length - 1, n + (e.key === "ArrowUp" ? -1 : 1)))].focus(); }
    if (e.key === "Enter" && e.target === i() && !e.isComposing) { e.preventDefault(); if (!i().value.trim()) return; const b = o.querySelector("[data-kptn]"); if (!b) hoi(); else i().blur(); } // có kết quả thì cất bàn phím để xem, không có thì hỏi AI
  }
  async function hoi() { const t = i().value.trim(); await dong(); G.hoiAI(t); }
  function ve() {
    const t = i().value.trim(), b = o.querySelector(".tkai span"); o.querySelector(".tkxoa").hidden = !i().value; o.classList.toggle("trong", !t);
    o.querySelector(".tkten").textContent = t ? "Kết quả" : "Mở nhanh"; b.textContent = t ? `Hỏi AI: “${t.slice(0, 80)}”` : "Trò chuyện AI: hỏi cách dùng, gửi ảnh, nói";
  }
  nut.onclick = () => {
    if (o) return i().focus();
    o = document.createElement("div"); o.id = "gdtk"; o.className = "nopdf"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Tìm kiếm");
    o.innerHTML = `<div class="tkhop"><div class="tkdau"><button type="button" class="ib" data-tkdong aria-label="Đóng tìm kiếm">${G.ic("arrow-left")}</button><input id="gdti" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" data-nodirty="1" aria-label="Tìm kiếm" placeholder="Tên khách, mã hàng, việc cần làm"><button type="button" class="ib tkxoa" data-tkxoa aria-label="Xóa chữ đã gõ" hidden>${G.ic("x")}</button></div>
      <div class="tkthan"><h2 class="tkten"></h2><div id="gdtkq"><p class="tkkhong">Không thấy mục nào khớp trong phần bạn được xem.</p></div><button type="button" class="tkai" data-tkai>${G.ic("message-square")}<span></span></button></div></div>`;
    o.addEventListener("click", (e) => {
      if (e.target === o || e.target.closest("[data-tkdong]")) return void dong();
      if (e.target.closest("[data-tkxoa]")) { i().value = ""; i().dispatchEvent(new Event("input", { bubbles: true })); return i().focus(); }
      if (e.target.closest("[data-tkai]")) hoi();
    });
    o.addEventListener("input", ve); document.body.append(o); document.addEventListener("keydown", phim, true);
    try { if (!history.state) history.replaceState({ g: 1 }, "", location.href); history.pushState({ gdtk: 1 }, "", location.href); day = true; } catch { day = false; }
    ve(); i().focus(); i().dispatchEvent(new Event("input", { bubbles: true }));
  };
  window.kpTim = { mo, dong };
})();
