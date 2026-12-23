/*
 * Ô vị trí để hàng trên thẻ mã hàng (CR-019). Mỗi nơi một ô: trường loc_<nơi> của mã hàng (loc_main là cửa hàng chính).
 * - Đang ở nơi nào thì thấy và sửa ô của nơi đó (nhân viên chi nhánh: chi nhánh mình; còn lại: cửa hàng chính).
 * - Bấm vào là gõ, bấm ra ngoài là lưu; không hỏi mật mã, lý do (luật ở local/guard.mjs, local/rightcheck.mjs, local/vitri.mjs).
 * - Máy khác sửa thì ô tự cập nhật; đang gõ dở hoặc lưu chưa được thì giữ chữ của máy này.
 */
(function () {
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { return f(); } catch { return d; } };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toast = (m, t) => g(() => A().toast(m, t));
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {};
  const MAX = 200;
  const key = () => "loc_" + (g(() => A().myBr(), "") || "main");
  const server = (code) => String(raw("products")[code]?.[key()] ?? "");
  let draft = null; // {code, key, v}: chữ chưa lưu được, giữ lại khi thẻ vẽ lại

  const grow = (i) => { i.style.height = "auto"; i.style.height = Math.min(i.scrollHeight + 2, 160) + "px"; };
  const html = (code, v) => `<div id="kploc" style="margin:8px 0 0;display:flex;gap:6px;align-items:flex-start;min-width:0">
<label for="kplocin" style="white-space:nowrap;padding-top:8px;font-weight:600">📍 Vị trí</label>
<textarea id="kplocin" rows="1" maxlength="${MAX}" data-code="${esc(code)}" placeholder="Ghi vị trí (kệ, tầng, thùng…)" style="flex:1;min-width:0;box-sizing:border-box;resize:none;overflow:auto;padding:7px 10px;border:1px dashed var(--line,#d1d5db);border-radius:10px;font:inherit;background:var(--soft,#f8fafc)">${esc(v)}</textarea></div>
<div id="kplocst" class="hint" style="min-height:0;margin:2px 0 0"></div>`;

  // Thẻ đóng lúc đang gõ dở (không có focusout): lưu chữ còn lại
  async function flush() {
    const d = draft; if (!d || d.busy || $("#kplocin")) return;
    const v = tidy(d.v); if (v === server(d.code) || d.key !== key()) { draft = null; return; }
    d.busy = 1;
    try { await A().db.doc("products/" + d.code).update({ [d.key]: v, updatedAt: Date.now() }); if (draft === d) draft = null; }
    catch (er) { d.busy = 0; toast("Chưa lưu được vị trí " + d.code + ": " + (er?.message || "mất mạng") + ". Mở lại mã để lưu.", 6000); }
  }
  // Thẻ mã hàng đang mở: tiêu đề là mã, có bảng màu × size ngay dưới
  function put() {
    if (draft && !draft.fail && !$("#kplocin")) flush();
    const sh = $("#sh"); if (!sh || $("#kploc", sh)) return;
    const h = $("h2", sh), mx = $('#sh > div[style="margin-top:10px"]'); if (!h || !mx) return;
    const code = String(h.firstChild?.textContent || "").trim(), p = g(() => A().P[code]); if (!p) return;
    const k = key(), keep = draft && draft.code === code && draft.key === k ? draft.v : null;
    const at = $("#sh > img.big") || h.closest(".row")?.nextElementSibling || h;
    at.insertAdjacentHTML("afterend", html(code, keep ?? server(code)));
    const i = $("#kplocin", sh); i.dataset.saved = server(code); grow(i);
    if (keep != null) { i.focus(); i.setSelectionRange(keep.length, keep.length); }
  }

  const tidy = (s) => String(s).replace(/\s+$/, "").slice(0, MAX);
  async function save(i) {
    const code = i.dataset.code, k = key(), v = tidy(i.value);
    if (document.activeElement !== i) i.value = v; // bỏ dấu cách cuối để ô còn nhận cập nhật từ máy khác
    if (v === server(code)) { i.dataset.saved = v; draft = null; return; }
    const st = $("#kplocst");
    try {
      await A().db.doc("products/" + code).update({ [k]: v, updatedAt: Date.now() });
      i.dataset.saved = v; draft = null; i.removeAttribute("data-fail");
      if (st) { st.textContent = "Đã lưu vị trí"; setTimeout(() => { if (st.textContent === "Đã lưu vị trí") st.textContent = ""; }, 2000); }
    } catch (er) {
      draft = { code, key: k, v: i.value, fail: 1 }; i.dataset.fail = "1";
      if (st) st.textContent = "Chưa lưu được, bấm vào ô rồi bấm ra ngoài để lưu lại";
      toast("Chưa lưu được vị trí: " + (er?.message || "mất mạng") + ". Chữ vừa gõ vẫn còn.", 6000);
    }
  }

  // Máy khác sửa: cập nhật ô khi máy này không gõ dở
  setInterval(() => {
    const i = $("#kplocin"); if (!i || document.activeElement === i || i.dataset.fail) return;
    const v = server(i.dataset.code);
    if (i.value === i.dataset.saved && v !== i.value) { i.value = v; i.dataset.saved = v; grow(i); }
  }, 800);

  document.addEventListener("input", (e) => { const i = e.target; if (i?.id !== "kplocin") return; grow(i); draft = { code: i.dataset.code, key: key(), v: i.value }; });
  document.addEventListener("focusout", (e) => { if (e.target?.id === "kplocin") save(e.target); });
  new MutationObserver(put).observe(document.documentElement, { childList: true, subtree: true });

  window.kpViTri = { key, server };
})();
