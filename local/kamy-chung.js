/*
 * Khách, đơn vị vận chuyển dùng chung nhiều nơi (CR-014 phần A). Server ghép local/share.mjs vào trước file này (MAIN, homeOf, usableAt).
 * - Thẻ khách (cửa hàng chính), thẻ khách chi nhánh, thẻ đơn vị vận chuyển: dòng "Dùng ở" và nút "Dùng chung" (chỉ Admin, Chủ shop).
 * - Nơi tạo luôn được dùng. Không bỏ tích nơi mà khách còn nợ hoặc shop còn nợ khách ở nơi đó, để còn chỗ thu, trả nợ.
 * - Server kiểm lại (share.mjs: shareBad, placeBlock).
 */
(function () {
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { return f(); } catch { return d; } };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toast = (m, t) => g(() => A().toast(m, t));
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {};
  const boss = () => !!(window.kpBoss ? window.kpBoss() : g(() => A().isOwn, false));
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const brs = () => Object.entries(g(() => A().BRS, {}) || {}).filter(([, b]) => b && b.status !== "deleted").map(([id, b]) => ({ id, name: b.name || id }));
  const placeName = (pl) => (pl === MAIN ? "Cửa hàng chính" : "Chi nhánh " + (g(() => A().BRS[pl]?.name, "") || pl));
  const docOf = (c, id) => (c === "partners" ? g(() => A().PA[id]) : raw("carriers")[id]);

  // Nợ của người đó ở một nơi (khách: app tính; đơn vị vận chuyển: nợ vẫn ở cửa hàng chính tới CR-009, không chặn).
  const oweAt = (c, id, pl) => (c !== "partners" ? 0 : pl === MAIN ? g(() => A().balance(id), 0) : g(() => A().brBal(pl, id), 0));
  const places = (c, x) => [homeOf(x, c), ...(Array.isArray(x.share) ? x.share : [])];
  const line = (c, id) => {
    const x = docOf(c, id); if (!x) return "";
    const L = places(c, x);
    const txt = L.map((pl, i) => esc(placeName(pl)) + (i === 0 ? " <span class=\"hint\">(nơi tạo)</span>" : "")).join(", ");
    return `<div id="kpchung" class="hint" style="margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>📍 Dùng ở: ${txt}</span>${boss() && brs().length ? `<button class="btn g s" data-kpchung="${esc(c)}|${esc(id)}">Dùng chung</button>` : ""}</div>`;
  };

  function edit(c, id) {
    const x = docOf(c, id); if (!x) return;
    const home = homeOf(x, c), L = [MAIN, ...brs().map((b) => b.id)], on = new Set(places(c, x));
    const ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpchungov";
    ov.innerHTML = `<div class="kpbox" style="max-width:440px;width:100%;max-height:85vh;overflow:auto"><h2 style="margin:0 0 4px">Dùng chung: ${esc(x.name)}</h2>
<div class="hint" style="margin:0 0 10px">Tích những nơi được chọn ${c === "partners" ? "khách" : "đơn vị"} này khi lập phiếu. Vẫn là một người, một tên; công nợ${c === "partners" ? ", lịch sử mua" : ""} tính riêng từng nơi.</div>
${L.map((pl) => `<label style="display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#e5e7eb)"><input type="checkbox" data-pl="${esc(pl)}" ${on.has(pl) ? "checked" : ""} ${pl === home ? "disabled" : ""}><span>${esc(placeName(pl))}${pl === home ? ' <span class="hint">(nơi tạo, luôn dùng)</span>' : ""}</span></label>`).join("")}
<div class="row" style="gap:6px;margin-top:12px"><button class="btn" data-kpcsave>Lưu</button><button class="btn g" data-kpcx>Hủy</button></div></div>`;
    ov.onclick = async (e) => {
      if (e.target === ov || e.target.closest("[data-kpcx]")) return ov.remove();
      const b = e.target.closest("[data-kpcsave]"); if (!b || b.disabled) return;
      const share = [...ov.querySelectorAll("input[data-pl]")].filter((i) => i.checked && i.dataset.pl !== home).map((i) => i.dataset.pl);
      const off = [...on].filter((pl) => pl !== home && !share.includes(pl)), debt = off.find((pl) => Math.round(oweAt(c, id, pl)));
      if (debt) return toast(`${placeName(debt)} còn công nợ ${vnd(Math.abs(oweAt(c, id, debt)))} đ với ${x.name}. Thu, trả hết nợ ở nơi đó rồi mới bỏ dùng chung.`, 7000);
      if (JSON.stringify(share) === JSON.stringify(x.share || [])) return ov.remove();
      if (window.kpPinGate && !(await window.kpPinGate("đổi nơi dùng chung của " + x.name))) return; // sửa cần mật mã và lý do (CR-005)
      b.disabled = true;
      try {
        await A().db.doc(c + "/" + id).update({ share, updatedAt: Date.now() });
        toast(share.length ? "Đã lưu: dùng ở " + [home, ...share].map(placeName).join(", ") : "Đã bỏ dùng chung");
        ov.remove(); setTimeout(() => redraw(c, id), 250);
      } catch (er) { b.disabled = false; toast("Chưa lưu được: " + (er?.message || "thử lại"), 6000); }
    };
    document.body.appendChild(ov);
  }
  function redraw(c, id) {
    if (c === "carriers") return window.kpVc?.view?.(id);
    const w = $("#brw[data-brv=cust]");
    if (w) return g(() => A().brPartner(g(() => A().BRC, ""), id));
    if (g(() => A().PTX?.id) === id) g(() => A().openPartner(id));
    g(() => A().renderPartners());
  }

  // Chèn dòng "Dùng ở" vào thẻ đang mở
  function put() {
    const sh = $("#sh"); if (!sh || $("#kpchung", sh)) return;
    const w = $("#brw[data-brv=cust]", sh);
    if (w) { // thẻ khách ở chi nhánh (cửa hàng chính mở từ danh sách khách chi nhánh)
      const id = w.dataset.pid, p = g(() => A().PA[id]); if (!p || p.kind !== "customer") return;
      const h = $("h2", w); if (h) h.insertAdjacentHTML("afterend", line("partners", id));
      return;
    }
    if (sh.dataset.kpvc && $("[data-kpvchome]", sh)) { const h = $("h2", sh); if (h) h.insertAdjacentHTML("afterend", line("carriers", sh.dataset.kpvc)); return; }
    const id = g(() => A().PTX?.id), p = id && g(() => A().PA[id]);
    if (!p || p.kind !== "customer" || !$("[data-pay], .kp", sh)) return;
    const h = $("h2", sh); if (!h || h.textContent.trim() !== String(p.name || "").trim()) return;
    const hint = h.closest(".row")?.nextElementSibling;
    (hint || h).insertAdjacentHTML("afterend", line("partners", id));
  }
  new MutationObserver(put).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpchung]"); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const [c, id] = b.dataset.kpchung.split("|"); edit(c, id);
  }, true);

  window.kpChung = { edit, line, placeName, places: (c, id) => { const x = docOf(c, id); return x ? places(c, x) : []; } };
})();
