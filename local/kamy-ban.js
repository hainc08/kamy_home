/*
 * Màn bán, nhập trên điện thoại và phiếu thiếu thông tin (CR-017, docs/spec/01). Nạp sau kamy-phieu.js; dữ liệu app qua
 * window.KPAPP. Bảng màu × size vẫn là bảng của app, chỉ xếp lại bằng CSS nên ô nhập, khóa ô, số liệu lưu ra không đổi.
 * Luật "phiếu đủ thông tin" (window.kpCheck) là slipcheck.mjs của server, server ghép vào đầu file này.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, toast = (s, ms = 5000) => g(() => A().toast(s, ms)), { slipMiss, missText, sameSlip, noSup } = window.kpCheck;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const boss = () => !!g(() => window.kpBoss(), false), numOf = (v) => +String(v).replace(/\D/g, "") || 0;
  const vnd = (n) => (+n || 0).toLocaleString("vi-VN"), P2 = (n) => String(n).padStart(2, "0"), day = (at) => { const d = new Date(at); return `${P2(d.getDate())}/${P2(d.getMonth() + 1)}/${d.getFullYear()}`; };

  /* ---------- bảng màu × size ---------- */
  const M = ":is(#plines,#bsl) table.mx";
  const css = document.createElement("style");
  css.textContent = `.kbt{display:none}.stp>button,.mxa{touch-action:manipulation;user-select:none;-webkit-user-select:none}
@media (max-width:640px){
:is(#plines,#bsl) .wrapx{overflow:visible!important}
${M},${M} thead,${M} tbody{display:block;width:100%!important}
${M} tr{display:grid;grid-template-columns:62px repeat(var(--kbn,3),minmax(0,1fr));gap:4px;padding:6px 0 8px;border-top:1px solid var(--line)}
${M} tr>*{display:block;border:0!important;padding:0!important;min-width:0!important;width:auto!important;max-width:none!important;white-space:normal;text-align:center}
${M} tr>:first-child{grid-column:1;grid-row:1/span var(--kbr,1);position:static!important;box-shadow:none!important;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;font-size:14px;border-right:2px solid var(--line)!important;padding-right:4px!important}
${M}:not(.kb1) thead th:not(:first-child),${M}.zout .zhid{display:none!important}${M}.kb1 thead th:not(:first-child){display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:14px}${M}:not(.kb1) thead tr{display:block}${M}:not(.kb1) thead tr>:first-child{flex-direction:row;justify-content:flex-start;border-right:0!important}${M}:not(.kb1) thead .kbt{margin-left:auto;padding-right:8px}
${M} .mxr{display:flex;flex-direction:column;gap:4px;align-items:center;width:100%}${M} .mxr>span{max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere;font-size:14px;line-height:17px;text-align:center}
${M} .mxa{width:100%;min-width:40px!important;min-height:28px!important}${M}:not(.kb1) thead .mxa{width:48px;flex:none}${M}:not(.kb1) thead .mxr{flex-direction:row;width:auto}${M}:not(.kb1) thead .mxr>span{white-space:nowrap!important}
${M} tr>td[data-sz]{display:flex;flex-direction:column;gap:3px}${M}.kb1 td[data-sz]::before{display:none!important}
${M} td[data-sz]::before{content:attr(data-sz);font-size:13px;font-weight:700;line-height:16px;white-space:nowrap}
${M} td[data-sz]>small{overflow-wrap:anywhere}
${M} tr>td.zoff{display:none!important}${M}.kb1 tr>td.zoff:not(.zhid){display:flex!important;visibility:hidden}${M} .stp{display:flex!important;flex-direction:column;width:100%;gap:3px}${M} .stp>button{flex:0 0 36px;width:100%!important;min-width:0!important;height:36px!important;min-height:0!important;padding:0!important;font-size:20px!important;border-radius:8px!important}
${M}:not(.kb1) .stp>button{flex-basis:28px;height:28px!important}${M} .stp>button[data-stp="1"]{order:-1}${M} input{width:100%!important;flex:0 0 38px;min-width:0!important;height:38px!important;padding:0 2px!important;box-sizing:border-box;font-size:16px!important}
${M} td small{font-size:10.5px!important;line-height:12px}
${M} input.kbf{background:var(--acs);font-weight:700}
.kbt{display:inline;font-size:13px;font-weight:700;color:var(--ac)}
#plines .card .row .ph{width:44px!important;height:44px!important;font-size:11px!important}}
#kpbmiss{border:2px solid #dc2626;background:#fef2f2;color:#7f1d1d;border-radius:12px;padding:10px 12px;margin:10px 0;line-height:1.4}
#kpbmiss button[data-kbgo]{display:block;width:100%;min-height:36px;padding:4px 0;border:0;background:none;color:inherit;font:inherit;text-align:left;text-decoration:underline;cursor:pointer}
#kpbmiss .kbp{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;font-weight:700}#kpbmiss .kbp label{flex:1 1 100%}#kpbmiss .kbp input{flex:1 1 110px;max-width:220px;margin:0}
#kpbl .pr{width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr)}#kpbl .nm,#kpbl .sb{white-space:normal;overflow-wrap:anywhere}#kpbl .kbd{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px}#kpbl .kbd .in{min-width:0;margin:0;width:100%}
#kpbbar{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0 0 10px;padding:10px 14px;border:0;border-radius:14px;background:#b45309;color:#fff;font:inherit;font-size:16px;font-weight:700;text-align:left;cursor:pointer}#kpbbar span{flex:1;min-width:0}`;
  document.head.appendChild(css);
  const put = (box, attr) => { let e = $(`[${attr}]`, box); if (!e) { e = document.createElement("span"); e.className = "kbt nopdf"; e.setAttribute(attr, ""); box.appendChild(e); } return e; };
  const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function table(t) {
    const head = $("thead tr", t); if (!head) return;
    const names = [...head.children].map((th) => (th.classList.contains("tzh") ? "SL tổng" : th.textContent.trim())); let all = 0;
    for (const tr of $$("tbody tr", t)) {
      let n = 0;
      [...tr.children].forEach((td, j) => {
        if (!j) return;
        if (td.dataset.sz !== names[j]) td.dataset.sz = names[j];
        const i = $("input", td), v = Math.max(0, +i?.value || 0); n += v; i?.classList.toggle("kbf", v > 0);
      });
      text(put(tr.children[0], "data-kbtc"), n ? vnd(n) + " cái" : ""); all += n;
    }
    text(put(head.children[0], "data-kbtm"), all ? vnd(all) + " cái" : "");
    // CR-052: tới 5 cột thì một hàng ngang có tên size ở đầu bảng; nhiều hơn thì chia đều xuống dòng, tên size nằm trên từng ô.
    const n = [...head.children].filter((th, j) => j && !(t.classList.contains("zout") && th.classList.contains("zhid"))).length || 1, col = n <= 5 ? n : Math.ceil(n / Math.ceil(n / 5));
    t.classList.toggle("kb1", n <= 5); for (const [k, v] of [["--kbn", col], ["--kbr", Math.ceil(n / col)]]) if (t.style.getPropertyValue(k) !== String(v)) t.style.setProperty(k, v);
  }
  const tables = () => $$(M).forEach((t) => g(() => table(t)));

  /* ---------- màn kiểm tra phiếu: khóa khi còn thiếu ---------- */
  let CUR = null;
  // Server gọi qua HTML_FIXES.phieu_thieu: thêm lỗi thiếu vào danh sách lỗi từng dòng của app (chuỗi rỗng là đúng, "⚠" là cảnh báo).
  window.kpErrs = (C, R, errs) => {
    const d = { type: C.type, reason: C.type === "out" ? C.reason : C.edit?.reason || "", note: C.note, lines: R }; // phiếu nhập ban đầu đang sửa vẫn là nhập ban đầu
    const out = errs.slice(), miss = sameSlip(C.edit, d) ? [] : g(() => slipMiss("moves", d, A().P), []);
    const isE = (e) => e && e[0] !== "⚠";
    for (const x of miss) if (x.i >= 0 && !isE(out[x.i])) out[x.i] = missText(x).replace(/^.*: c/, "C");
    // Ghi chú chỉ hỏi khi bấm sang bước sau, không khóa nút lúc đang soạn.
    const note = miss.some((x) => x.miss === "note"), go = C.step === "rc";
    if (note && go && R.length && !out.some(isE)) { out[0] = missText({ miss: "note" }); toast(out[0]); setTimeout(() => $("#ct-n")?.focus(), 0); C.kpNote = 1; } else if (go) C.kpNote = 0;
    CUR = { C, R, miss: miss.filter((x) => x.i >= 0), names: out };
    return out;
  };
  function missBox() {
    const at = $("#sh #ct-lines"); if (!at || !CUR) return;
    const L = CUR.miss.filter((x) => CUR.R[x.i]); let b = $("#kpbmiss");
    if (!L.length) return b?.remove();
    const codes = [...new Set(L.filter((x) => x.miss === "price").map((x) => x.code))], show = L.slice(0, 8);
    const html = `<b>Phiếu chưa đủ thông tin, chưa lưu được</b>${show.map((x) => `<button type="button" data-kbgo="${x.i}" data-kbf="${x.miss === "price" ? "unit" : x.miss}">${h(missText(x))}</button>`).join("")}${L.length > 8 ? `<div>… và ${L.length - 8} dòng nữa</div>` : ""}${codes.length && CUR.C.type === "in" && !g(() => A().R("p_cost"), true) ? "<div>Tài khoản này không xem được giá vốn. Nhờ người có quyền điền giá nhập.</div>" : ""}${codes.map((c) => `<div class="kbp"><label for="kbp-${h(c)}">Giá cho cả mã ${h(c)}</label><input class="in" id="kbp-${h(c)}" inputmode="numeric" data-kbpr="${h(c)}"><button type="button" class="btn s" data-kbset="${h(c)}">Điền</button></div>`).join("")}`;
    if (b && b.previousElementSibling && b.dataset.h === html) return;
    if (!b) { b = document.createElement("div"); b.id = "kpbmiss"; b.className = "nopdf"; at.before(b); }
    b.dataset.h = html; b.innerHTML = html;
  }
  const field = (i, f) => $(`#ct-lines [data-i="${i}"][data-f="${f}"]`);
  function setAll(code) {
    const v = numOf($(`[data-kbpr="${CSS.escape(code)}"]`)?.value || ""); if (!(v > 0)) return toast("Nhập giá trước");
    const L = CUR.miss.filter((x) => x.miss === "price" && x.code === code); if (!L.length) return;
    for (const x of L) { const r = CUR.R[x.i]; r.unit = v; r.uTouched = true; }
    const e = field(L[0].i, "unit"); if (e) { e.value = vnd(v); e.dispatchEvent(new Event("change", { bubbles: true })); } // để app vẽ lại và tính tiền
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#kpbmiss button"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.kbset) return setAll(b.dataset.kbset);
    const f = field(b.dataset.kbgo, b.dataset.kbf); if (f) { f.scrollIntoView({ block: "center" }); f.focus(); f.select?.(); }
  }, true);
  document.addEventListener("input", (e) => {
    if (e.target.matches?.("[data-kbpr]")) { const v = numOf(e.target.value); e.target.value = v ? vnd(v) : ""; }
    // Đang chờ ghi lý do xuất: gõ xong là mở nút ngay, không vẽ lại màn để khỏi mất con trỏ.
    if (e.target.id === "ct-n" && CUR?.C.kpNote && e.target.value.trim()) { CUR.C.note = e.target.value; CUR.C.kpNote = 0; const ok = $("#sh [data-ok]"); if (ok) ok.disabled = !!(CUR.C.pname && !CUR.C.partner); }
    if (e.target.closest?.("#plines,#bsl")) setTimeout(tables, 0);
  }, true);
  // Phiếu bán, khách trả ở chi nhánh: gọi ở đầu bước xác nhận.
  window.kpBsStop = (type, lines) => {
    const id = g(() => A().BS.edit), old = id && g(() => A().BM.find((m) => m.id === id));
    const x = sameSlip(old, { type, reason: old?.reason, lines }) ? null : g(() => slipMiss("bmoves", { type, lines }, A().P), [])[0]; if (!x) return false;
    toast(x.miss === "price" ? `${x.code}: chưa có giá` : missText(x));
    const e = $(`#bsl [data-bsp="${CSS.escape(x.code)}"]`); if (e) { e.scrollIntoView({ block: "center" }); e.focus(); }
    return true;
  };

  /* ---------- phiếu cũ còn thiếu thông tin ---------- */
  const S = { from: "", to: "", n: 50 };
  const dayMs = (s, add = 0) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d + add).getTime(); };
  function lacking() {
    const X = A(), out = [], P = g(() => X.P, {});
    for (const [c, L] of [["moves", g(() => X.MV, [])], ["bmoves", g(() => X.BM, [])]]) for (const d of L || []) {
      if (d.status === "deleted") continue;
      const miss = slipMiss(c, d, P).filter((x) => x.miss !== "note"); if (c === "moves" && noSup(c, d)) miss.unshift({ i: -1, miss: "sup" }); if (miss.length) out.push({ c, d, miss });
    }
    // Mua vải, NVL chưa chọn nhà cung cấp (CR-021)
    for (const d of g(() => X.MMV, []) || []) if (d.status !== "deleted") { const miss = slipMiss("matmv", d).map((x) => ({ ...x, code: g(() => X.MATS[x.code].code, "") || x.code })); if (noSup("matmv", d)) miss.unshift({ i: -1, miss: "sup" }); if (miss.length) out.push({ c: "matmv", d, miss }); }
    // Phiếu xưởng chưa có giá (CR-064). Phiếu giao cũ chỉ kể khi xưởng còn cầm hàng của mã đó: trả hết rồi thì tiền công nằm ở phiếu trả.
    const hold = g(() => X.MH, {}) || {};
    for (const d of g(() => X.MP, []) || []) { const miss = slipMiss("mprod", d).filter((x) => x.miss !== "rate" || Object.values(hold[d.lines[x.i].to]?.[x.code] || {}).some((q) => q > 0)); if (miss.length) out.push({ c: "mprod", d, miss }); }
    return out.sort((a, b) => (b.d.at || 0) - (a.d.at || 0));
  }
  function rows() {
    const w = $("#kpbl [data-kbl]"); if (!w) return; const X = A(), a = S.from && dayMs(S.from), b = S.to && dayMs(S.to, 1);
    const L = lacking().filter(({ d }) => (!a || d.at >= a) && (!b || d.at < b));
    const name = ({ c, d }) => c === "mprod" ? (d.op === "in" ? "Giao xưởng" : "Xưởng trả hàng") : c === "matmv" ? (d.fab ? "Nhập vải" : "Mua NVL") : g(() => (c === "moves" ? X.TYPES : X.BRTY)[d.type], "") || "Phiếu", who = (d) => (d.op ? [...new Set(d.op === "in" ? d.lines.map((l) => l.to) : [d.from])].map((k) => g(() => X.MU[k].name, "") || "(đã xóa)").join(", ") : d.partner ? g(() => X.PA[d.partner].name, "") || "(đã xóa)" : d.supplier ? d.supplier : "Không ghi tên");
    text($("#kpbl [data-kbc]"), `${L.length} phiếu`);
    w.innerHTML = (L.slice(0, S.n).map((r) => `<div class="pr" role="button" tabindex="0" data-kbo="${h(r.c + ":" + r.d.id)}"><div><div class="nm">${h(name(r))} ${h(g(() => X.ono(r.d.id), ""))} · ${h(who(r.d))}</div><div class="sb">Ngày phiếu ${day(r.d.at || 0)}${r.d.br ? " · 📍 " + h(g(() => X.BRS[r.d.br].name, "")) : ""} · 👤 ${h(r.d.byName || "")}</div><div class="sb" style="color:var(--bad,#b91c1c)">${h(r.miss.slice(0, 3).map(missText).join("; "))}${r.miss.length > 3 ? ` và ${r.miss.length - 3} dòng nữa` : ""}</div></div></div>`).join("") || '<p class="hint">Không có phiếu nào thiếu thông tin.</p>') + (L.length > S.n ? '<button class="btn g" data-kbmore data-nopin style="width:100%;margin-top:10px">Xem thêm</button>' : "");
  }
  function open(keep) {
    if (!boss()) return toast("Chỉ Admin, Chủ shop xem được mục này.");
    if (window.navMark) window.navMark(open, [true]);
    if (!keep) Object.assign(S, { from: "", to: "", n: 50 });
    A().sheet(`<div id="kpbl" data-nodirty><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Phiếu còn thiếu thông tin</h2><button class="btn g" data-kbx data-nopin>Đóng</button></div>
<div class="hint">Phiếu đã lưu mà chưa có giá, màu, số lượng tiền công hoặc nhà cung cấp nên tiền và công nợ chưa tính đủ. Bấm vào phiếu rồi bấm Sửa để điền.</div><div class="kbd"><input type="date" class="in" data-kbfrom aria-label="Từ ngày" value="${h(S.from)}"><input type="date" class="in" data-kbto aria-label="Đến ngày" value="${h(S.to)}"></div><div class="hint" data-kbc style="margin:6px 0"></div><div data-kbl></div></div>`);
    const sh = $("#sh");
    sh.onclick = (e) => {
      const b = e.target.closest("button,[data-kbo]"); if (!b) return; const d = b.dataset;
      if ("kbx" in d) return A().close();
      if ("kbmore" in d) { S.n += 50; return rows(); }
      if (d.kbo) { const [c, id] = d.kbo.split(/:(.*)/s); if (c === "matmv") { const x = g(() => A().MMV.find((m) => m.id === id)); return x && A().matEdit(x); } if (c === "mprod") { const x = g(() => A().MP.find((m) => m.id === id)); return x && A().viewMDoc(x); } return c === "moves" ? A().viewOrder(id) : A().brDoc(id); }
    };
    $("#kpbl").onchange = (e) => { const d = e.target.dataset; if ("kbfrom" in d) S.from = e.target.value; else if ("kbto" in d) S.to = e.target.value; else return; S.n = 50; rows(); };
    rows();
  }
  let memo = [], N = 0;
  function places() {
    const X = A(), see = boss(), key = [X.MV, X.BM, X.MV?.length, X.BM?.length, X.P, X.MMV, X.MMV?.length, X.MP, X.MP?.length, X.MH];
    if (see && key.some((v, i) => v !== memo[i])) { memo = key; N = lacking().length; }
    const at = $("#hgo")?.closest(".row"); let b = $("#kpbbar");
    if (!see || !N || !at) b?.remove();
    else {
      if (!b) { b = document.createElement("button"); b.id = "kpbbar"; b.className = "nopdf"; b.dataset.nopin = ""; b.onclick = (e) => { e.stopPropagation(); open(); }; b.appendChild(document.createElement("span")); b.append("›"); }
      if (b.nextElementSibling !== at && !(b.nextElementSibling?.classList.contains("kpxbar") && b.parentElement === at.parentElement)) at.before(b);
      text(b.firstChild, `${vnd(N)} phiếu còn thiếu giá hoặc thông tin`);
    }
    const set = $("#setw"); if (see && set && !$("#kpbset")) {
      const s = document.createElement("div"); s.className = "sec"; s.innerHTML = '<button class="btn g" id="kpbset" data-nopin style="width:100%">Phiếu còn thiếu thông tin</button>';
      s.firstChild.onclick = async (e) => { e.stopPropagation(); if (await A().leaveOk("Mở mục này")) open(); }; ($("#kpsb1")?.closest(".sec") || $("h2", set)).after(s);
    }
  }
  window.kpBan = { open: () => open() };
  (function start() {
    if (!g(() => A().db, null) || !$("#sh")) return setTimeout(start, 200);
    let t = 0; const soon = () => { if (!t) t = setTimeout(() => { t = 0; tables(); }, 30); };
    for (const s of ["#plines", "#sh"]) { const e = $(s); if (e) new MutationObserver(() => { g(missBox); soon(); }).observe(e, { childList: true, subtree: s === "#plines" }); }
    new MutationObserver((L) => { if (L.some((m) => m.target.id === "bsl")) soon(); }).observe($("#sh"), { childList: true, subtree: true });
    document.addEventListener("click", (e) => { if (e.target.closest("[data-mxa],.stp")) soon(); });
    setInterval(() => g(places), 1000); g(places);
  })();
})();
