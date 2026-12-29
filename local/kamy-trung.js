/*
 * Báo mã trùng, tên trùng ngay khi gõ và khóa nút lưu (CR-006 phần A, CR-014 phần C). Nạp sau kamy-ban.js; dữ liệu app qua
 * window.KPAPP. Luật so trùng (window.kpDup) là dupcheck.mjs của server, server ghép vào đầu file này. Đây chỉ là lớp báo sớm:
 * server vẫn từ chối (409) khi hai máy cùng tạo.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, D = window.kpDup, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const db = () => ({ products: g(() => A().P, {}), mats: g(() => A().MATS, {}), partners: g(() => A().PA, {}), msup: g(() => A().MSUP, {}), munits: g(() => A().MU, {}), carriers: g(() => (window.kpRaw && window.kpRaw("carriers")) || {}, {}) });
  const MSG = "Tên này đã có, thêm ký tự để phân biệt.", brN = (b) => (b ? g(() => A().BRS[b].name, "") : "");
  const codeMsg = (code, x) => `Mã ${code} đã có${x.name ? ` (${x.name})` : ""}. Đổi mã khác để lưu.`;

  // Người trùng tên ở đúng nơi đang làm: được phép dùng lại. Ở nơi khác thì chỉ báo câu chung, không lộ là ai, ở đâu.
  const here = (list, d) => list.filter((x) => (d.c === "partners" ? x.c === "partners" && g(() => A().paInG(d.doc.kind, d.doc.kind === "customer" ? d.doc.branch || "" : "")(x.id, db().partners[x.id]), false) : x.c === d.c));

  /* Ô nào cũng theo một mẫu: nhìn giá trị đang gõ, vẽ dòng báo ngay dưới ô, khóa nút. of(input) trả nơi đang ghi và cách dùng lại người cũ. */
  const FORMS = [
    { id: "fcode", btn: "#fsave", code: "products", except: () => g(() => A().editing, null), key: (v) => v.trim().toUpperCase().replace(/\s+/g, "-") },
    { id: "imc", btn: "#sh [data-imok]", code: "mats", key: (v) => v.trim().toUpperCase() },
    { id: "fbc", btn: "#sh [data-fbok]", code: "mats", off: () => !$("#kpmv"), key: (v) => v.trim().toUpperCase() }, // chỉ form Tạo mã vải: form Nhập vải được gõ mã đang có để nhập thêm
    { id: "np-n", btn: "#sh2 [data-y]", tel: "#np-p", use: "sheet", of: (i) => ({ c: "partners", doc: { kind: i.dataset.dk || "customer", branch: i.dataset.db || "" } }) },
    { id: "ep-n", btn: "#sh [data-sv]", tel: "#ep-p", use: "open", of: (i) => ({ c: "partners", except: i.dataset.dx, doc: { kind: i.dataset.dx ? db().partners[i.dataset.dx]?.kind : $("#ep-k .on")?.dataset.k || "customer", branch: i.dataset.db || "" } }) },
    { id: "isn", btn: "#sh [data-isok]", tel: "#isp", of: (i) => ({ c: "msup", except: i.dataset.dx, doc: {} }) },
    ...[["mmsn", "mmsok", "#mmsp"], ["fsn", "fsok", "#fsp"], ["fbsnn", "fbsok", "#fbsnp"]].map(([id, b, tel]) => ({ id, btn: `#sh [data-${b}]`, tel, use: "again", of: () => ({ c: "msup", doc: {} }) })),
    { id: "mu-n", btn: "#sh2 [data-y]", tel: "#mu-p", of: (i) => ({ c: "munits", except: i.dataset.dx, doc: { stage: i.dataset.ds } }) },
    { id: "vc-n", btn: "[data-kpvcsave]", tel: "#vc-p", of: (i) => ({ c: "carriers", except: i.dataset.dx, doc: i.dataset.kd ? { kind: i.dataset.kd } : {} }) }, // đơn vị vận chuyển, nhân viên sale (kamy-vanchuyen.js)
  ];
  function look(F, i) { // null: không trùng
    const v = i.value;
    if (F.code) {
      const code = F.key(v), bad = code === F.except?.() ? "" : D.codeBad(code); if (bad) { const s = D.codeFix(code); return { msg: bad, view: "", sug: s ? [s] : [], use: [] }; }
      if (F.off?.()) return null;
      const x = D.codeTaken(db(), F.code, code, F.except?.()); if (!x) return null;
      return { msg: codeMsg(db()[F.code][x.id]?.code || x.id, x), view: F.code === "products" ? x.id : "", sug: [], use: [] };
    }
    const d = F.of(i); d.doc.name = v; const all = D.namesLike(db(), d.c, d.doc, d.except || undefined); if (!all.length) return null;
    const old = d.except && db()[d.c][d.except]; if (old && D.nameKey(old.name) === D.nameKey(v)) return null; // trùng từ trước, đang sửa phần khác
    return { msg: MSG, view: "", sug: D.suggestNames(db(), d.c, d.doc, { phone: $(F.tel)?.value || "", place: brN(d.doc.branch) }), use: F.use ? here(all, d) : [], how: F.use };
  }
  const who = (x) => { const d = db()[x.c][x.id] || {}; return `${d.name}${d.phone ? " · " + d.phone : d.address || d.addr ? " · " + (d.address || d.addr) : ""}`; };
  function check(F) {
    const i = document.getElementById(F.id); if (!i) return; const b = $(F.btn); if (!b) return;
    if (+i.dataset.kpgo > Date.now()) return; // đang lưu: bản vừa tạo đã vào bộ nhớ, đừng báo trùng với chính nó
    const r = i.disabled || i.hidden || (!F.code && F.off?.()) || !i.value.trim() ? null : look(F, i), at = i.parentElement.classList.contains("row") ? i.parentElement : i;
    let e = at.nextElementSibling?.classList.contains("kpdup") ? at.nextElementSibling : null;
    if (!r) { e?.remove(); if (b.dataset.kpdup) { delete b.dataset.kpdup; b.disabled = false; } return; }
    const html = `<b>${h(r.msg)}</b>${r.view ? `<button type="button" data-kpview="${h(r.view)}" data-nopin>Xem mã ${h(r.view)}</button>` : ""}${r.sug.map((s) => `<button type="button" data-kpsug="${h(s)}" data-nopin>${h(s)}</button>`).join("")}${r.use.slice(0, 3).map((x) => `<button type="button" data-kpuse="${h(x.id)}" data-nopin>Dùng người này: ${h(who(x))}</button>`).join("")}`;
    if (!e) { e = document.createElement("div"); e.className = "kpdup nopdf"; e.setAttribute("role", "alert"); at.after(e); }
    if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; e.dataset.f = F.id; }
    if (!b.disabled) { b.disabled = true; b.dataset.kpdup = "1"; }
  }
  const all = () => { for (const F of FORMS) g(() => check(F)); };
  document.addEventListener("input", (e) => { if (e.target.id || e.target.closest?.("#sh,#sh2")) setTimeout(all, 0); }, true);
  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("button,.btn"), box = t?.closest(".kpdup");
    if (!box) { for (const F of FORMS) if (t && t.matches(F.btn) && !t.disabled) { const i = document.getElementById(F.id); if (i) i.dataset.kpgo = Date.now() + 2500; } setTimeout(all, 0); return; }
    const F = FORMS.find((x) => x.id === box.dataset.f), i = F && document.getElementById(F.id), d = t.dataset; if (!i) return;
    if (d.kpsug) { e.stopPropagation(); e.preventDefault(); i.value = d.kpsug; i.dispatchEvent(new Event("input", { bubbles: true })); return i.focus(); }
    if (d.kpview) { e.stopPropagation(); e.preventDefault(); return g(() => A().openProduct(d.kpview)); }
    if (!d.kpuse || F.use === "sheet") return; // "sheet": form của app trả luôn người này (HTML_FIXES.chan_trung)
    e.stopPropagation(); e.preventDefault();
    if (F.use === "open") return A().openPartner(d.kpuse);
    // "again": để đúng tên cũ rồi bấm nút của app, app tự chọn nhà cung cấp đang có.
    const b = $(F.btn); i.value = db().msup[d.kpuse]?.name || i.value; box.remove(); delete b.dataset.kpdup; b.disabled = false; i.dataset.kpgo = Date.now() + 2500; b.click();
  }, true);

  /* ---------- bảng nhiều dòng ---------- */
  const pDup = (x, L) => !!D.nameKey(x.name) && (!!D.nameTaken(db(), "partners", { kind: x.kind, name: x.name }) || L.some((y) => y !== x && y.kind === x.kind && D.nameKey(y.name) === D.nameKey(x.name)));
  function pMark(L) { // Thêm nhiều người: tô dòng trùng, khóa nút
    let bad = 0;
    $$("#sh [data-bi]").forEach((c) => { const on = pDup(L[+c.dataset.bi], L); bad += on; c.style.borderColor = on ? "var(--bad)" : ""; const e = $("[data-kpd]", c); if (e) e.hidden = !on; });
    const b = $("#sh [data-bok]"); if (b) b.disabled = !!bad;
  }
  const codeDup = (code) => { const x = D.codeTaken(db(), "products", code); return x ? codeMsg(db().products[x.id]?.code || x.id, x) : ""; };

  // Nợ đầu kỳ hàng loạt. t: "c", "b:<chi nhánh>", "s", "fab", "npl", "u:<công đoạn>".
  const ndDoc = (r) => { const t = r.t, name = r.name; return t === "fab" || t === "npl" ? ["msup", { name }] : t.startsWith("u:") ? ["munits", { name, stage: t.slice(2) }] : ["partners", { name, kind: t === "s" ? "supplier" : "customer", branch: t.startsWith("b:") ? t.slice(2) : "" }]; };
  const ndHere = (r) => { const [c, doc] = ndDoc(r); return here(D.namesLike(db(), c, doc), { c, doc }); };
  const ndTaken = (r) => { const [c, doc] = ndDoc(r); return D.nameTaken(db(), c, doc) && !ndHere(r).length ? MSG : ""; }; // người ở nơi khác đang mang tên này
  function pickOne(list, name) {
    return new Promise((res) => {
      const s = $("#sh2"), ov = $("#ov2"), done = (v) => { ov.classList.remove("on"); s.onclick = null; res(v); };
      s.innerHTML = `<h2 style="font-size:20px;margin:0 0 8px">Có ${list.length} người tên ${h(name)}</h2><div class="hint" style="margin:0 0 8px">Chọn đúng người cần ghi nợ.</div>${list.map((x) => { const b = x.c === "partners" ? g(() => A().balance(x.id), 0) : 0; return `<div class="pr" role="button" tabindex="0" data-kppick="${h(x.id)}"><div><div class="nm">${h(who(x))}</div><div class="sb">${b ? "Công nợ " + Math.abs(b).toLocaleString("vi-VN") + " đ" : "Chưa có công nợ"}</div></div></div>`; }).join("")}<div class="row" style="margin-top:12px"><button class="btn g" data-n>Hủy</button></div>`;
      ov.classList.add("on");
      s.onclick = (e) => { const p = e.target.closest("[data-kppick]"); if (p) done(p.dataset.kppick); else if (e.target.closest("[data-n]")) done(null); };
    });
  }
  const KD = { partners: "pa", msup: "sup", munits: "mu" };
  // Trước khi lưu: tên có ở nơi khác thì dừng; tên có nhiều người thì hỏi. Trả danh sách { r, f } như app dùng, false nếu dừng.
  async function ndResolve(L, find) {
    const bad = L.find((r) => ndTaken(r)); if (bad) { A().toast(`${bad.name}: ${MSG}`, 6000); return false; }
    const out = [];
    for (const r of L) {
      const H = ndHere(r); if (H.length < 2) { out.push({ r, f: find(r.t, r.name) }); continue; }
      const id = await pickOne(H, r.name.trim()); if (!id) return false;
      out.push({ r, f: { k: KD[H[0].c], id, d: db()[H[0].c][id] } });
    }
    return out;
  }
  const ndMany = (r) => { const n = ndHere(r).length; return n > 1 ? `Có ${n} người tên này, lúc lưu sẽ hỏi chọn ai. ` : ""; };

  /* ---------- danh bạ: tên đang trùng ---------- */
  function groups() {
    const M = new Map(), S = db();
    for (const c of ["partners", "msup", "munits"]) for (const [id, d] of Object.entries(S[c])) {
      const k = D.nameKey(d.name); if (!k || d.status === "deleted") continue;
      const t = (c === "msup" || d.kind === "supplier" ? "ncc" : c === "munits" ? "u:" + d.stage : "khach") + "|" + k; M.has(t) ? M.get(t).push({ c, id }) : M.set(t, [{ c, id }]);
    }
    return [...M.values()].filter((L) => L.length > 1);
  }
  const place = (x) => { const d = db()[x.c][x.id]; return x.c === "msup" ? (d.fab ? "NCC vải" : "NCC nguyên phụ liệu") : x.c === "munits" ? "Nhà gia công" : d.kind === "supplier" ? "NCC hàng" : d.branch ? "Khách chi nhánh " + brN(d.branch) : "Khách xưởng"; };
  function openDup() {
    const G = groups();
    A().sheet(`<div id="kpdupl" data-nodirty><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Tên đang trùng</h2><button class="btn g" data-x data-nopin>Đóng</button></div><div class="hint">Bấm vào từng người rồi sửa tên cho khác nhau, thêm số điện thoại hoặc địa chỉ vào tên. Sổ và công nợ của mỗi người vẫn riêng.</div>${G.map((L) => `<div class="card" style="padding:8px 10px;margin:8px 0">${L.map((x) => `<div class="pr" role="button" tabindex="0" data-kpdo="${x.c}:${h(x.id)}"><div><div class="nm">${h(who(x))}</div><div class="sb">${h(place(x))}</div></div></div>`).join("")}</div>`).join("") || '<div class="empty">Không còn tên nào trùng.</div>'}</div>`);
    $("#sh").onclick = (e) => {
      if (e.target.closest("[data-x]")) return A().close();
      const r = e.target.closest("[data-kpdo]"); if (!r) return; const [c, id] = r.dataset.kpdo.split(/:(.*)/s);
      c === "partners" ? A().openPartner(id) : c === "msup" ? A().supForm(id) : A().mUnitForm(id);
    };
  }
  let memo = [], N = 0;
  function bar() {
    const S = db(), key = [S.partners, S.msup, S.munits, ...[S.partners, S.msup, S.munits].map((x) => Object.keys(x).length)], see = g(() => window.kpBoss(), false), at = $("#klist"); let b = $("#kpdupbar");
    if (see && key.some((v, i) => v !== memo[i])) { memo = key; N = groups().reduce((a, L) => a + L.length, 0); }
    if (!see || !N || !at) return b?.remove();
    if (!b) { b = document.createElement("button"); b.id = "kpdupbar"; b.className = "btn g nopdf"; b.type = "button"; b.dataset.nopin = ""; b.style.cssText = "width:100%;margin:0 0 8px;color:var(--bad)"; b.onclick = openDup; at.before(b); }
    const s = `Tên đang trùng (${N})`; if (b.textContent !== s) b.textContent = s;
  }

  const st = document.createElement("style");
  st.textContent = ".kpdup{margin:6px 0 0;padding:8px 10px;border:1px solid var(--bad,#b91c1c);border-radius:10px;font-size:13.5px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.kpdup b{flex:1 1 100%;color:var(--bad,#b91c1c);font-weight:600}.kpdup button{min-height:40px;padding:6px 12px;border:1px solid var(--line,#e5e7eb);border-radius:10px;background:var(--bg,#fff);color:inherit;font:inherit;text-align:left;max-width:100%;overflow-wrap:anywhere}";
  document.head.appendChild(st);
  window.kpTrung = { pDup, pMark, codeDup, ndTaken, ndMany, ndResolve, pickOne, openDup, check: all };
  setInterval(() => { all(); g(bar); }, 700); // giá trị do AI điền, "Tự tạo mã", hoặc máy khác vừa thêm người
})();
