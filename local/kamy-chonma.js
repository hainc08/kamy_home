/*
 * Chọn nhanh mã vải, NVL đã có khi nhập (CR-118). Server ghép chonma.mjs vào đầu. Nối app qua nhóm chon_ma trong HTML_FIXES (window.KPCM).
 * - Ô chọn NVL (thẻ select của app) thành ô gõ tìm: select vẫn ở trong trang, ẩn đi; chọn xong thì đặt giá trị cho select và phát sự kiện change, app tính như cũ.
 * - Form Nhập vải: gõ mã, tên ra mã vải đã có; nhận mã nào thì điền tên, ảnh, khổ, gam/m² của mã đó.
 * - Form Tạo mã vải, Tạo mã NVL: hiện mã giống đã có, bấm là sang nhập thêm mã đó.
 */
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, M = () => g(() => A().MATS, {}) || {}, $ = (s, r = document) => r.querySelector(s);
  const ten = (m) => (m ? `${m.code}${m.name && m.name !== m.code ? " " + m.name : ""}` : ""), vn = (v) => (+v || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  const dong = (m) => `<button type="button" data-kpcm="${h(m.id)}" data-nopin><span><b>${h(m.code)}</b> ${h(m.name && m.name !== m.code ? m.name : "")}</span><small>còn ${h(vn(m.stock))} ${h(m.unit || "")}</small></button>`;
  const st = document.createElement("style");
  st.textContent = `select[data-kpcms]{display:none!important}
.kpcml{border:1px solid var(--line);border-radius:8px;background:var(--bg);margin:4px 0 8px;max-height:264px;overflow-y:auto;overflow-x:hidden}
.kpcml:empty{display:none}
.kpcml>button{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.kpcml>button:last-child{border-bottom:0}.kpcml>button>span{min-width:0;overflow-wrap:anywhere}.kpcml>button>small{flex:none;color:var(--mut)}
.kpcml>button:hover,.kpcml>button:focus-visible{background:var(--soft)}
.kpcml>p{margin:0;padding:8px 12px;color:var(--mut);font-size:13px}
#sh .kpb>.kpcmi{grid-column:1/-2}`;
  document.head.append(st);
  // Khung danh sách: bấm không làm mất ô đang gõ, không để app tưởng là nút của nó.
  function khung(chon) {
    const b = document.createElement("div"); b.className = "kpcml nopdf"; b.onmousedown = (e) => e.preventDefault();
    b.onclick = (e) => { e.stopPropagation(); const x = e.target.closest("[data-kpcm]"); if (x) chon(x.dataset.kpcm); }; return b;
  }

  /* ---------- ô chọn NVL ---------- */
  const SEL = ['#mml select[data-f="mat"]', '#bml select[data-f="mat"]', "select#iam", "select[data-mtsel]", "select[data-mlsel]", "select[data-mcsel2]"].map((s) => s + ":not([data-kpcms])").join(",");
  function doi(s) {
    s.dataset.kpcms = "1"; const i = document.createElement("input"), nay = () => { const o = s.selectedOptions[0]; return !s.value ? "" : ten(M()[s.value]) || (o ? o.textContent : s.value); };
    i.className = "in kpcmi"; i.autocomplete = "off"; i.spellcheck = false; i.disabled = s.disabled; i.style.cssText = s.style.cssText; i.setAttribute("aria-label", s.getAttribute("aria-label") || "Nguyên vật liệu");
    i.placeholder = s.options[0] && !s.options[0].value && /^\+/.test(s.options[0].textContent) ? s.options[0].textContent : "Gõ mã, tên NVL"; i.value = nay(); s.before(i);
    const ds = () => { const m = M(); return [...s.options].filter((o) => o.value && m[o.value]).map((o) => ({ ...m[o.value], id: o.value })); };
    let b = null; const dongLai = () => { b?.remove(); b = null; };
    const lay = (v) => {
      dongLai(); const doiMa = s.value !== v, li = s.dataset.li; s.value = v; i.value = nay(); if (!doiMa) return;
      s.dispatchEvent(new Event("change", { bubbles: true }));
      if (v && li != null) setTimeout(() => { const q = $(`#mml [data-li="${li}"][data-f="qty"]`); if (q && !q.value) q.focus(); }, 0);
    };
    const ve = (q) => {
      if (!b) { b = khung((id) => lay(id)); (s.closest(".bl,.row") || s).after(b); }
      const L = cmTim(ds(), q); b.innerHTML = L.map(dong).join("") || "<p>Không có mã nào giống chữ đang gõ.</p>"; b.scrollTop = 0; return L;
    };
    const im = (e) => e.stopPropagation(); // app chỉ nghe ô select
    i.addEventListener("focus", () => { i.select(); ve(""); });
    i.addEventListener("input", (e) => { im(e); ve(i.value); }); i.addEventListener("change", im);
    i.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); im(e); const x = b && i.value.trim() && i.value !== nay() && cmTim(ds(), i.value)[0]; if (x) lay(x.id); } else if (e.key === "Escape" && b) { im(e); i.value = nay(); dongLai(); } });
    i.addEventListener("blur", () => {
      if (!i.isConnected || !b) return; const q = i.value.trim(), x = q && cmTim(ds(), q)[0];
      if (!q && s.value && [...s.options].some((o) => !o.value)) return lay("");
      if (x && q !== nay() && A().norm(x.code) === A().norm(q)) return lay(x.id); // gõ đủ mã rồi bấm nơi khác: nhận luôn, kịp cho nút vừa bấm
      setTimeout(() => { if (document.activeElement === i || !i.isConnected) return; i.value = nay(); dongLai(); }, 250); // đóng chậm một nhịp để nút bên dưới không nhảy chỗ lúc đang bấm
    });
    s.addEventListener("change", () => { i.value = nay(); });
  }

  /* ---------- ô mã, ô tên ---------- */
  const cung = (c, vai) => { const N = A().norm, k = N(String(c || "").trim()); return k ? Object.values(M()).find((m) => N(m.code) === k && (!vai || m.fab)) : null; };
  // moc: nhãn đứng ngay sau ô; danh sách đặt trước nhãn đó, sau dòng báo trùng mã của kamy-trung.js.
  function goi(i, moc, loc, chon) {
    if (!i || !moc) return () => {}; const b = khung((id) => { b.innerHTML = ""; chon(M()[id] || { id }); }); moc.before(b);
    i.autocomplete = "off"; i.addEventListener("input", () => { const q = i.value.trim(), L = q ? cmTim(Object.values(M()).filter(loc), q, 20) : []; b.innerHTML = L.map(dong).join(""); });
    i.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== i) b.innerHTML = ""; }, 250)); return () => { b.innerHTML = ""; };
  }
  // Ảnh của mã khi lưu từ form chưa nhận mã (AI điền, dán chữ): gộp với ảnh đang có, không ghi đè mất ảnh cũ.
  const anh = (m, F) => (!m || F.cm === m.id ? F.imgs : [...new Set([...(m.imgs || []), ...F.imgs])]);
  function vai(o) { // gọi khi fabForm vừa vẽ xong, không có mã sẵn
    const n = $("#fabfw"), q = (s) => $(s, n), c = q("#fbc"), t = q("#fbn"); if (!c || c.disabled) return; const F = o.F, auto = c.value;
    c.addEventListener("focus", () => { if (c.value === auto) c.select(); });
    if (o.NEW) { // tạo mã mới: mã đã có thì sang nhập thêm
      const sang = async (m) => { if (F.cols.some((r) => r.rl.some((v) => String(v).trim())) && !(await A().ask(`Mã <b>${h(m.code)}</b> đã có. Sang nhập thêm vải cho mã này? Số đang gõ ở đây sẽ bỏ.`, "Sang nhập thêm"))) return; window.KPCM.vai(m.id); };
      const con = (m) => m.fab && !!q("#kpmv"); goi(c, q("label[for=fbn]"), con, sang); goi(t, t.nextElementSibling, con, sang); return;
    }
    let cu = null; // mã đã nhận: { m, imgs, w, g }
    const bo = () => { if (!cu) return; F.imgs = F.imgs.filter((x) => !cu.imgs.includes(x)); if (t.value === cu.ten) t.value = ""; for (const [s, v] of cu.o) if (q(s)?.value === v) q(s).value = ""; cu = null; delete F.cm; };
    const nhan = (m, dien) => {
      if (cu?.m === m.id) return; bo(); cu = { m: m.id, ten: m.name || "", imgs: (m.imgs || []).filter((x) => !F.imgs.includes(x)), o: [] }; F.cm = m.id; F.imgs = [...cu.imgs, ...F.imgs];
      if (dien || !t.value.trim()) t.value = cu.ten;
      for (const [s, v] of [["#kpnvw", m.fw], ["#kpnvg", m.gsm]]) if (v && q(s) && !q(s).value) { q(s).value = String(v).replace(".", ","); cu.o.push([s, q(s).value]); }
      const ch = q("[data-fbcs]")?.parentElement; for (const x of [...(m.colors || [])].reverse()) if (ch && x) { [...ch.children].find((y) => y.dataset.fbcs === x)?.remove(); ch.insertAdjacentHTML("afterbegin", `<button class="chip" data-fbcs="${h(x)}">${h(x)}</button>`); } // màu của mã lên đầu
    };
    const xong = () => { o.img(); o.owe(); };
    const chon = (m) => { c.value = m.code; nhan(m, true); A().dirty = true; c.dispatchEvent(new Event("input", { bubbles: true })); xoaT(); xoaC(); xong(); };
    const xoaC = goi(c, q("label[for=fbn]"), (m) => m.fab, chon), xoaT = goi(t, t.nextElementSibling, (m) => m.fab && cu?.m !== m.id, chon);
    c.addEventListener("input", () => { const m = cung(c.value, true); if (m ? cu?.m === m.id : !cu) return; if (m) nhan(m); else bo(); xong(); });
  }
  function nvl(c) { // form Tạo mã NVL
    c.dataset.kpcmn = "1"; const t = $("#imn"); if (c.disabled || !t) return; const auto = c.value;
    c.addEventListener("focus", () => { if (c.value === auto) c.select(); });
    const sang = async (m) => { if (["#imp", "#imst"].some((s) => $(s)?.value.trim()) && !(await A().ask(`Mã <b>${h(m.code)}</b> đã có. Sang nhập thêm mã này? Số đang gõ ở đây sẽ bỏ.`, "Sang nhập thêm"))) return; m.fab ? window.KPCM.vai(m.id) : window.KPCM.mua(m.id); };
    goi(c, $("label[for=imn]"), () => true, sang); goi(t, $("label[for=imu]"), () => true, sang);
  }
  const quet = () => { document.querySelectorAll(SEL).forEach((s) => g(() => doi(s))); const c = $("#imc:not([data-kpcmn])"); if (c) g(() => nvl(c)); };
  new MutationObserver(quet).observe(document.body, { childList: true, subtree: true }); quet();
  window.kpCm = { vai: (o) => g(() => vai(o)), anh, anhMa: (c, F) => anh(cung(c, true), F) };
