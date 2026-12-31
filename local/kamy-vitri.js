/*
 * Ô vị trí để hàng (CR-019) và ô thông số (CR-089) trên thẻ mã hàng.
 * - Vị trí: mỗi nơi một ô, trường loc_<nơi> của mã hàng (loc_main là cửa hàng chính). Đang ở nơi nào thì thấy và sửa ô của nơi đó.
 * - Thông số: một ô chung, trường specs; hiện ở góc trên bên trái ảnh lớn, mã chưa có ảnh thì vẽ một khung bìa mang mã hàng.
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
  const key = () => "loc_" + (g(() => A().myBr(), "") || "main");
  const F = {
    kplocin: { box: "kploc", name: "vị trí", max: 200, key, lab: "📍 Vị trí", ph: "Ghi vị trí (kệ, tầng, thùng…)" },
    kptsin: { box: "kpts", name: "thông số", max: 300, key: () => "specs", lab: "📝 Thông số", ph: "Mỗi dòng một ý, bot Zalo đọc cho khách. VD: Dài 95 cm" },
  };
  const server = (code, k = key()) => String(raw("products")[code]?.[k] ?? "");
  const draft = {}; // ô → {code, key, v}: chữ chưa lưu được, giữ lại khi thẻ vẽ lại

  const css = document.createElement("style");
  css.textContent = `.kplg{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:8px 0 0}.kplg>div{display:flex;gap:6px;align-items:flex-start;min-width:0}.kplg label{white-space:nowrap;padding-top:8px;font-weight:600;min-width:104px}
.kplg textarea{flex:1;min-width:0;box-sizing:border-box;resize:none;overflow:auto;padding:7px 10px;border:1px dashed var(--line,#d1d5db);border-radius:10px;font:inherit;background:var(--soft,#f8fafc)}
@media(min-width:640px){.kplg{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.kplg label{min-width:0}}
#kptsa{position:relative;height:0;z-index:1;pointer-events:none}#kptsa .kptsl{position:absolute}
.kptsl{box-sizing:border-box;overflow:hidden;padding:7px 10px;border-radius:8px;background:rgba(15,23,42,.72);color:#fff;font-size:12.5px;line-height:1.45;text-align:left;overflow-wrap:anywhere;border-left:3px solid #fff}
.kptsl div+div{margin-top:1px}.kptsl span{color:#cbd5e1}.kptsl b{font-weight:600}
#kptsc{position:relative;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:20px;min-height:200px;box-sizing:border-box;padding:10px;border-radius:14px;background:linear-gradient(135deg,#e2e8f0,#94a3b8)}
.gd #kptsc{border-radius:8px}#kptsc .kptsl{max-width:75%}#kptsc .kptsm{align-self:flex-end;max-width:100%;text-align:right;color:#0f172a;overflow-wrap:anywhere}#kptsc .kptsm b{display:block;font-size:34px;line-height:1.1;font-weight:800}`;
  document.head.appendChild(css);

  const grow = (i) => { i.style.height = "auto"; i.style.height = Math.min(i.scrollHeight + 2, 160) + "px"; };
  const html = (code, val) => `<div class="kplg">${Object.entries(F).map(([id, f]) => `<div id="${f.box}"><label for="${id}">${f.lab}</label><textarea id="${id}" rows="1" maxlength="${f.max}" data-code="${esc(code)}" placeholder="${esc(f.ph)}">${esc(val[id])}</textarea></div>`).join("")}</div>
<div id="kplocst" class="hint" style="min-height:0;margin:2px 0 0"></div>`;

  /* ---------- thông số trên ảnh ---------- */
  // "Vải: cotton" → tên mờ, giá trị đậm; dòng không có dấu hai chấm để nguyên
  const lines = (v) => v.split("\n").map((s) => s.trim()).filter(Boolean).map((s) => { const m = /^([^:]{1,30}):\s*(.+)$/.exec(s); return `<div>${m ? `<span>${esc(m[1])}:</span> <b>${esc(m[2])}</b>` : `<b>${esc(s)}</b>`}</div>`; }).join("");
  // Đặt đúng góc ảnh thật: ảnh dọc nằm giữa khung (object-fit: contain) thì lùi vào theo mép ảnh
  function fit() {
    const l = $("#kptsa .kptsl"), im = $("#sh > img.big"); if (!l || !im || !im.offsetWidth) return;
    const W = im.offsetWidth, H = im.offsetHeight, r = im.naturalWidth ? Math.min(W / im.naturalWidth, H / im.naturalHeight) : 0, w = r ? im.naturalWidth * r : W, h = r ? im.naturalHeight * r : H;
    const a = im.getBoundingClientRect(), b = l.parentElement.getBoundingClientRect();
    l.style.left = a.left - b.left + (W - w) / 2 + 8 + "px"; l.style.top = a.top - b.top + (H - h) / 2 + 8 + "px";
    l.style.maxWidth = Math.max(120, Math.min(w * 0.65, 340)) + "px"; l.style.maxHeight = Math.max(32, h - 16) + "px";
  }
  function pic(code, v) {
    const im = $("#sh > img.big"), old = $("#kptsa") || $("#kptsc"); v = v.trim();
    if (old && old.dataset.v === v && old.dataset.code === code) return;
    old?.remove(); if (!v) return;
    const d = document.createElement("div"); d.dataset.v = v; d.dataset.code = code;
    if (im) {
      d.id = "kptsa"; d.innerHTML = `<div class="kptsl">${lines(v)}</div>`; im.before(d); fit();
      if (!im.dataset.kpts) { im.dataset.kpts = 1; im.addEventListener("load", fit); new ResizeObserver(fit).observe(im); }
    } else {
      const at = $("#sh .kplg"); if (!at) return;
      d.id = "kptsc"; d.innerHTML = `<div class="kptsl">${lines(v)}</div><div class="kptsm"><b>${esc(code)}</b>${esc(g(() => A().P[code].name, "") || "")}</div>`; at.before(d);
    }
  }

  /* ---------- ô nhập ---------- */
  // Thẻ đóng lúc đang gõ dở (không có focusout): lưu chữ còn lại
  async function flush(id) {
    const d = draft[id], f = F[id]; if (!d || d.busy || d.fail || $("#" + id)) return;
    const v = tidy(d.v, f.max); if (v === server(d.code, d.key) || d.key !== f.key()) { delete draft[id]; return; }
    d.busy = 1;
    try { await A().db.doc("products/" + d.code).update({ [d.key]: v, updatedAt: Date.now() }); if (draft[id] === d) delete draft[id]; }
    catch (er) { d.busy = 0; d.fail = 1; toast(`Chưa lưu được ${f.name} ${d.code}: ${er?.message || "mất mạng"}. Mở lại mã để lưu.`, 6000); }
  }
  // Thẻ mã hàng đang mở: tiêu đề là mã, có bảng màu × size ngay dưới
  function put() {
    for (const id in F) flush(id);
    const sh = $("#sh"); if (!sh || $("#kploc", sh)) return;
    const h = $("h2", sh), mx = $('#sh > div[style="margin-top:10px"]'); if (!h || !mx) return;
    const code = String(h.firstChild?.textContent || "").trim(), p = g(() => A().P[code]); if (!p) return;
    const keep = {}, val = {};
    for (const [id, f] of Object.entries(F)) { const d = draft[id]; if (d && d.code === code && d.key === f.key()) keep[id] = d.v; val[id] = keep[id] ?? server(code, f.key()); }
    const at = $("#sh > img.big") || h.closest(".row")?.nextElementSibling || h;
    at.insertAdjacentHTML("afterend", html(code, val));
    for (const [id, f] of Object.entries(F)) {
      const i = $("#" + id, sh); i.dataset.saved = server(code, f.key()); grow(i);
      if (keep[id] != null) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    }
    pic(code, val.kptsin);
  }

  const tidy = (s, max) => String(s).replace(/\s+$/, "").slice(0, max);
  async function save(i) {
    const id = i.id, f = F[id], code = i.dataset.code, k = f.key(), v = tidy(i.value, f.max);
    if (document.activeElement !== i) i.value = v; // bỏ dấu cách cuối để ô còn nhận cập nhật từ máy khác
    if (v === server(code, k)) { i.dataset.saved = v; i.removeAttribute("data-fail"); delete draft[id]; return; }
    const st = $("#kplocst");
    try {
      await A().db.doc("products/" + code).update({ [k]: v, updatedAt: Date.now() });
      i.dataset.saved = v; delete draft[id]; i.removeAttribute("data-fail");
      if (st) { const t = "Đã lưu " + f.name; st.textContent = t; setTimeout(() => { if (st.textContent === t) st.textContent = ""; }, 2000); }
    } catch (er) {
      draft[id] = { code, key: k, v: i.value, fail: 1 }; i.dataset.fail = "1";
      if (st) st.textContent = "Chưa lưu được, bấm vào ô rồi bấm ra ngoài để lưu lại";
      toast(`Chưa lưu được ${f.name}: ${er?.message || "mất mạng"}. Chữ vừa gõ vẫn còn.`, 6000);
    }
  }

  // Máy khác sửa: cập nhật ô khi máy này không gõ dở
  setInterval(() => {
    for (const [id, f] of Object.entries(F)) {
      const i = $("#" + id); if (!i || document.activeElement === i || i.dataset.fail) continue;
      const v = server(i.dataset.code, f.key());
      if (i.value === i.dataset.saved && v !== i.value) { i.value = v; i.dataset.saved = v; grow(i); if (id === "kptsin") pic(i.dataset.code, v); }
    }
  }, 800);

  document.addEventListener("input", (e) => { const i = e.target, f = F[i?.id]; if (!f) return; grow(i); draft[i.id] = { code: i.dataset.code, key: f.key(), v: i.value }; if (i.id === "kptsin") pic(i.dataset.code, i.value); });
  document.addEventListener("focusout", (e) => { if (F[e.target?.id]) save(e.target); });
  new MutationObserver(put).observe(document.documentElement, { childList: true, subtree: true });

  window.kpViTri = { key, server };
})();
