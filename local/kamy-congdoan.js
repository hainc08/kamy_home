/*
 * Công đoạn riêng của từng mã (CR-020). Luật ở congdoan.mjs (server ghép vào đầu file này).
 * - Form mã hàng, khung giá gia công: hàng ô "Công đoạn của mã này"; bỏ tích thì ẩn ô giá của công đoạn đó (còn giá thì vẫn hiện).
 * - Phiếu sản xuất, bước "Chuyển đến": app gọi kpCd.dst thay cho danh sách cũ; cuối có nút "+ Công đoạn đã ẩn (N)".
 * - Lưu phiếu xong: mã đã khai mà vừa dùng công đoạn chưa tích thì thêm vào danh sách của mã.
 * Nối vào app ở HTML_FIXES nhóm cong_doan. Tắt công đoạn cho cả shop (Cài đặt) vẫn được ưu tiên.
 */
(function () {
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP;
  const MID = (st) => st !== "cat" && st !== "ht";
  const mpList = () => Object.values(g(() => window.kpRaw("mprod"), {}) || {});
  const flow = () => g(() => A().SFLOW(), []) || [];
  const SORD = () => Object.keys(g(() => A().STG, {}) || {});

  /* ---------- phiếu sản xuất ---------- */
  const last = {};
  function codesNow() {
    const P = g(() => A().PRD, null);
    if (!P) return [];
    if (P.codes?.length) return P.codes;
    const src = P.src || (P.tab === "cat" && P.op === "out" ? "CUT" : ""); // chưa chọn mã: các mã nơi giao đang cầm
    const H = src ? g(() => A().MH[src], {}) || {} : {};
    return Object.keys(H).filter((c) => Object.values(H[c] || {}).some((q) => +q));
  }
  function dst(st, orig) {
    const a = A(), PRD = g(() => a.PRD, {}) || {};
    const vis = g(() => visibleSet({ codes: codesNow(), P: a.P, MP: mpList(), MU: a.MU, MH: a.MH }), null);
    if (vis) for (const u of PRD.dst || []) { const s = a.MU?.[u]?.stage; if (s) vis.add(s); } // nơi đã tích thì không giấu
    const on = new Set(flow());
    const r = filterDst(orig, st, SORD(), (x) => !on.has(x), vis, !!PRD.kpCdAll);
    last[st] = r.hidden.length && !PRD.kpCdAll ? r.hidden : [];
    return r.list;
  }
  function more(st) {
    const H = last[st] || [];
    if (!H.length) return "";
    const n = H.map((x) => g(() => A().STG[x], x)).join(", ");
    return `<button class="btn g s" data-kpcdall title="${h(n)}" style="margin-top:8px">+ Công đoạn đã ẩn (${H.length})</button>`;
  }
  function codes() { // vừa thêm mã vào phiếu: vẽ lại danh sách nơi nhận
    const P = g(() => A().PRD, null);
    if (P && P.op === "out" && P.tab !== "ht") g(() => A().renderProd());
  }
  async function used(d) {
    const a = A(), ch = g(() => addUsed(d, a.P, a.MU), {}) || {};
    for (const [code, stages] of Object.entries(ch)) {
      try { await a.db.doc("products/" + code).update({ stages }); } catch (e) { console.warn("Chưa thêm được công đoạn cho mã " + code, e); }
    }
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("[data-kpcdall]")) return;
    const P = g(() => A().PRD, null); if (!P) return;
    P.kpCdAll = true; g(() => A().renderProd());
  });

  /* ---------- form mã hàng ---------- */
  let FORM = { code: null, touched: false, declared: false };
  function form(code) {
    const w = document.getElementById("fratew");
    if (!w) return;
    let box = document.getElementById("kpcdw");
    if (!box) {
      box = document.createElement("div"); box.id = "kpcdw"; box.style.margin = "0 0 8px";
      const hint = w.querySelector(".hint"); (hint || w.firstChild)?.after(box);
    }
    const a = A(), p = code ? g(() => a.P[code], null) : null;
    const declared = Array.isArray(p?.stages);
    const pre = declared ? p.stages : (p && g(() => suggest({ code, p, MP: mpList(), MU: a.MU }), null)) || null;
    const L = flow().filter(MID);
    FORM = { code, touched: false, declared };
    box.innerHTML = L.length ? `<div class="hint" style="margin:0 0 4px;font-weight:700;color:var(--ink)">Công đoạn của mã này</div><div class="row" style="gap:6px">`
      + `<span class="chip on" style="opacity:.7">☑ ${h(g(() => a.STG.cat, "Cắt"))}</span>`
      + L.map((st) => `<label class="chip"><input type="checkbox" data-kpcd="${h(st)}"${!pre || pre.includes(st) ? " checked" : ""}> ${h(g(() => a.STG[st], st))}</label>`).join("")
      + `<span class="chip on" style="opacity:.7">☑ ${h(g(() => a.STG.ht, "Hoàn thiện"))}</span></div>`
      + `<div class="hint" style="margin:4px 0 0">Bỏ tích công đoạn mã này không qua: lúc giao hàng sẽ không hiện công đoạn đó (vẫn mở được bằng nút "+ Công đoạn đã ẩn").</div>` : "";
    hide();
  }
  function hide() {
    const S = SORD(), off = [...document.querySelectorAll("#kpcdw [data-kpcd]")].filter((i) => !i.checked).map((i) => i.dataset.kpcd)
      .filter((st) => !(+String(document.querySelector(`#fratew [data-frt="${st}"]`)?.value || "").replace(/\D/g, "") > 0)); // còn giá thì vẫn hiện
    let st = document.getElementById("kpcdst");
    if (!st) { st = document.createElement("style"); st.id = "kpcdst"; document.head.appendChild(st); }
    st.textContent = off.map((x) => `#fratew .frg:has(> [data-frt="${x}"]){display:none}#frgl .frgt tr>:nth-child(${S.indexOf(x) + 2}){display:none}`).join("");
  }
  document.addEventListener("change", (e) => { if (e.target.closest?.("#kpcdw [data-kpcd]")) { FORM.touched = true; hide(); } });
  function val() {
    const w = document.getElementById("fratew");
    if (!w || w.hidden || !document.querySelector("#kpcdw [data-kpcd]")) return {};
    if (!FORM.touched && !FORM.declared) return {}; // chưa khai và không đổi gì: giữ là chưa khai
    return { stages: [...document.querySelectorAll("#kpcdw [data-kpcd]")].filter((i) => i.checked).map((i) => i.dataset.kpcd) };
  }

  window.kpCd = { dst, more, codes, used, form, val };
})();
