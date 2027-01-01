/*
 * kamy-chinhanh.js – màn một chi nhánh như một cửa hàng riêng (CR-009 đợt 2, docs/spec/04 mục 4.1).
 * App vẽ khung brView, brTab (index.html); HTML_FIXES chi_nhanh_man_hinh gọi vào kpCn ở đây để đổi: ô chọn nơi làm việc, menu, trang chủ,
 * mục Thanh toán, Bàn giao, phiếu sắp hàng của chi nhánh. Hàm của app đọc qua KPCNA (mở trong cùng nhóm sửa).
 * Chi phí, lương của từng nơi (đợt 3): luật ở chiphi.mjs, server ghép vào đầu file này.
 * Phiếu sắp hàng của chi nhánh: picks có pbr = mã chi nhánh (picks.br là phiếu cửa hàng chính sắp để chuyển sang chi nhánh).
 */
(function () {
  "use strict";
  const C = () => window.KPCNA || {}, A = () => window.KPAPP || {};
  const $ = (q, el = document) => el.querySelector(q);
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const R = (k) => !!g(() => A().R(k), false), vn = (n) => (+n || 0).toLocaleString("vi-VN"), money = (n) => C().money(n);
  const boss = () => !!g(() => A().isOwn || A().admin, false), mine = () => g(() => A().myBr(), "") || "";
  const live = () => Object.entries(g(() => A().BRS, {}) || {}).map(([id, b]) => ({ ...b, id })).filter((b) => b.status !== "deleted").sort((a, b) => (a.at || 0) - (b.at || 0));
  const toast = (...a) => A().toast(...a);

  const css = document.createElement("style");
  css.textContent = `#ov:has(#brw[data-brv=view],#bsw){top:var(--cnh,57px);background:var(--bg);align-items:stretch;justify-content:center}
#ov:has(#brw[data-brv=view],#bsw) .shx{max-width:1180px;max-height:none;height:100%;border-radius:0;padding:14px max(4vw,14px) calc(84px + env(safe-area-inset-bottom))}
#brw[data-brv=view]{display:flex;flex-direction:column}#brw[data-brv=view]>*{order:1;flex:none}#brw[data-brv=view]>[data-cnact]~*{order:5}#brw[data-brv=view]>[data-brhm]{order:6;margin-top:10px}#brw[data-brv=view] h2{margin:0;font-size:20px}
body.bronly:has(#ov.on #brw[data-brv=view]):not(:has(#ov2.on)) #back{display:none!important}body.bronly:has(#ov.on #brw[data-brv=view]):not(:has(#ov2.on)) #back+h1{display:block}
#brw[data-brv=view]>.sbar{order:2;margin-top:8px}#brw[data-brv=view]>.attl{order:2}#brw[data-brv=view]>[data-cnact]{order:3}#brw[data-brv=view]>#brtv{order:4}
#brw:not([data-cnt=stock])>[data-cnact],#brw[data-cnt=pay]>.sbar .satt,#brw[data-cnt=chat]>.sbar,#brw[data-cnt=rep]>.sbar{display:none!important}
#brw[data-cnt=chat]>.row:last-of-type [data-pdfsh]{display:none}
.cnhd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:4px}.cnhd label{display:flex;gap:8px;align-items:center;font-weight:700;min-width:0}.cnhd select{min-height:44px;width:auto;max-width:62vw;font-weight:700}
#cnwork{display:flex;gap:8px;align-items:center;margin:0 0 12px;font-weight:700;flex-wrap:wrap}#cnwork select{width:auto;min-width:180px;flex:0 1 320px;min-height:44px}
.cnnav{position:fixed;left:0;right:0;bottom:0;z-index:6;display:flex;margin:0;background:var(--bg);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.cnnav button{flex:1;min-width:0;border:0;background:none;min-height:62px;font:inherit;font-size:11.5px;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:var(--mut);padding:0 2px;position:relative;cursor:pointer}.cnnav svg{width:22px;height:22px;flex:none}.cnnav button.on{color:var(--sc,var(--ac));font-weight:700}
#brw[data-brv=view],#bsw{--sc:#2563eb;background:color-mix(in srgb,var(--sc) 6%,var(--bg));border-top:6px solid var(--sc);border-radius:16px;padding:12px 10px 16px;margin:0 -4px}#brw[data-cnt=cust]{--sc:#0d9488}#brw:is([data-cnt=slips],[data-cnt=pick]){--sc:#ea580c}#brw[data-cnt=pay]{--sc:#a16207}#brw[data-cnt=cost]{--sc:#4f46e5}#brw[data-cnt=rep]{--sc:#7c3aed}#brw[data-cnt=chat]{--sc:#0284c7}
#bsw{--sc:#059669}#bsw[data-t=out]{--sc:#e11d48}#bsw[data-t=pick]{--sc:#0891b2}#bsw[data-t=ret]{--sc:#d97706}#bsw[data-t=back]{--sc:#9333ea}#bsw:is([data-t=xout],[data-t=wsh]){--sc:#475569}body:has(#ov.on #bsw) #toast:not(.tbad){bottom:auto;top:calc(var(--cnh,57px) + 8px);pointer-events:none}#bsw>h2{color:var(--sc);font-size:22px}
#bsw .cntp{display:flex;flex-wrap:wrap!important;overflow:visible;margin:8px 0 4px}#bsw .cntp button{flex:1 0 auto;min-width:30%;white-space:nowrap}@media(min-width:761px){#bsw .cntp button{min-width:0}}#brw [data-cnact] .cnl::after{content:none!important}#bsw .cntp button.on{background:var(--sc);color:#fff}#bsw #bsl>.hint:only-child{border:2px dashed var(--line);border-radius:14px;padding:26px 16px;text-align:center;font-size:15px}
#brw [data-cnact]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#brw [data-cnact]:not(:has(button)){display:none}#brw [data-cnact]>.cnh3{background:none;border:0;padding:0;min-height:0;box-shadow:none;grid-column:1/-1;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#64748b;margin:4px 2px -2px}
#brw [data-cnact] button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;gap:6px;min-height:80px;padding:9px 4px 8px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#1e293b;font-weight:700;font-size:13px;line-height:1.25;white-space:normal;box-shadow:0 1px 2px rgba(15,23,42,.06)}
#brw .cni{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;font-size:19px;font-style:normal;flex:none;background:color-mix(in srgb,var(--hc,#64748b) 14%,#fff)}#brw [data-cnact] button .cnl{font-size:inherit;font-weight:inherit;color:inherit}
#brw [data-cnact] :is(.w2,.w3){flex-direction:row;justify-content:center;min-height:56px;gap:10px}#brw [data-cnact] .w2{grid-column:span 2}#brw [data-cnact] .w3{grid-column:1/-1}
#brw [data-cnact] [data-bnew=out]{grid-column:1/-1;flex-direction:row;justify-content:center;min-height:56px;background:#e11d48;border-color:#e11d48;color:#fff;font-size:17px;font-weight:800;gap:10px}#brw [data-bnew=out] .cni{background:rgba(255,255,255,.22)}
#brw [data-bnew=pick]{--hc:#0891b2}#brw [data-bnew=ret]{--hc:#d97706}#brw :is([data-bnew=in],[data-bnew=xin],[data-bnew=buy],[data-xlist]){--hc:#059669}#brw [data-bnew=back]{--hc:#9333ea}
.cnq{font-size:15px;margin-top:3px}.cnq b{font-size:18px}.cnq .z{color:var(--mut)}.cnc b{color:var(--ink)}.cnc .negc b{color:inherit}.cnc>div+div{margin-top:3px}.cnc{padding:0 12px 10px;font-size:14px;color:var(--mut);flex:1}
.cnb{display:flex;gap:8px;padding:0 12px 12px}.cnb .btn{flex:1;min-height:44px}
#cnchat{display:flex;flex-direction:column;gap:6px}#cnbox{display:flex;gap:8px;align-items:flex-end;margin-top:10px}#cnbox textarea{flex:1;min-width:0}
@media(min-width:900px){#ov:has(#brw[data-brv=view],#bsw) .shx{padding-bottom:24px;padding-top:0}.cnnav{position:sticky;top:0;bottom:auto;order:0!important;justify-content:center;border-top:0;border-bottom:1px solid var(--line);margin:0 0 12px}.cnnav button{flex:none;flex-direction:row;min-height:50px;padding:0 18px;font-size:15px;gap:6px}}`;
  document.head.appendChild(css);

  /* ---------- phiếu sắp hàng, tin nhắn của chi nhánh: app chỉ giữ của cửa hàng chính, phần có pbr, br để ở đây ---------- */
  let PK = [], CH = [], inited = false;
  const picks = (br) => PK.filter((k) => k.pbr === br);
  const seenK = (br) => "kamy_cnseen_" + br, seen = (br) => +g(() => localStorage.getItem(seenK(br)), 0) || 0;
  const see = (br) => { const t = CH.filter((m) => m.br === br).reduce((a, m) => Math.max(a, +m.at || 0), 0); if (t > seen(br)) g(() => localStorage.setItem(seenK(br), t)); };
  const unread = (br) => (R("c_view") ? CH.filter((m) => m.br === br && m.by !== A().me && (+m.at || 0) > seen(br)).length : 0);
  function setPicks(L) { PK = L.filter((k) => k.pbr); window.kpCnPk = PK; re(); return L.filter((k) => !k.pbr); }
  function setChat(L) {
    const old = new Set(CH.map((m) => m.id)), b = mine();
    CH = L.filter((m) => m.br).sort((a, z) => (a.at || 0) - (z.at || 0));
    if (!inited) { inited = true; for (const x of new Set(CH.map((m) => m.br))) if (!seen(x)) see(x); }
    else {
      const f = CH.filter((m) => !old.has(m.id) && m.by !== A().me && m.br === b);
      if (f.length && R("c_view")) { g(() => C().ding()); if (tab() !== "chat" || !open()) toast(`💬 ${f.at(-1).name || "Nhân viên"}: ${String(f.at(-1).text || "").slice(0, 80)}`, 5000); }
    }
    re(); return L.filter((m) => !m.br);
  }
  const open = () => !!$('#ov.on #brw[data-brv="view"]'), tab = () => C().BRT;
  function re() { work(); if (open()) { g(() => C().brTab()); badge(); } }

  /* ---------- khung ---------- */
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h15a3 3 0 013 3v7a3 3 0 01-3 3H6a3 3 0 01-3-3V7zm0 0a3 3 0 013-3h11v3M16 13.5h2"/></svg>';
  const tach = () => !!window.kpTcn?.tach(); // giao diện mới: Trang chủ và Kho là hai mục như cửa hàng chính (CR-116)
  const TABS = [["stock", "kho", "Trang chủ", () => true], ["kho", "kho", "Kho", tach], ["cust", "khach", "Khách", () => R("k_view")], ["slips", "don", "Đơn hàng", () => R("o_view") || R("s_out") || R("s_pick")], ["pay", "tien", "Thanh toán", () => R("k_view")], ["cost", "", "Chi phí", () => (mine() ? R("r_view") && R("r_profit") : R("i_view"))], ["rep", "baocao", "Báo cáo", () => R("r_view")], ["chat", "chat", "Bàn giao", () => R("c_view")]];
  function nav(t, id) {
    const L = TABS.filter(([, , , ok]) => ok()), on = t === "pick" ? "slips" : t;
    return `<div class="cnnav nopdf" role="navigation" aria-label="Menu chi nhánh">${L.map(([k, v, l]) => `<button data-brt="${k}" class="${k === on ? "on" : ""}">${k === "stock" && tach() ? window.kpGd.ic("house") : v ? g(() => $(`#nav [data-v="${v}"] svg`).outerHTML, "") : ICON}<span>${l}</span>${k === "chat" ? '<i class="nb" data-cnbadge hidden></i>' : ""}</button>`).join("")}</div>`;
  }
  // Quyền vừa bị tắt mà đang đứng ở mục đó thì về trang chủ
  function fix() { const t = tab() === "pick" ? "slips" : tab(); if (!TABS.some(([k, , , ok]) => k === t && ok())) C().BRT = "stock"; return C().BRT; }
  function badge() { const e = $("#brw [data-cnbadge]"), n = unread(C().BRC); if (e) { e.hidden = !n; e.textContent = n > 99 ? "99+" : n; } }
  const opts = (cur) => `<option value=""${cur ? "" : " selected"}>Cửa hàng chính</option>${live().map((b) => { const n = unread(b.id); return `<option value="${h(b.id)}"${b.id === cur ? " selected" : ""}>${h(b.name)}${n ? ` (${n} tin mới)` : ""}</option>`; }).join("")}`;
  const head = (id) => (boss() ? `<div class="cnhd nopdf"><label>Nơi làm việc <select class="in" data-cnsw data-nodirty aria-label="Nơi làm việc">${opts(id)}</select></label></div>` : "");
  // Nút việc ở trang chủ chi nhánh: ô trắng có biểu tượng, chia hàng như trang chủ cửa hàng chính (CR-043)
  const LAB = { out: "Bán hàng", pick: "Phiếu sắp hàng", ret: "Khách trả hàng", in: "Nhận từ kho tổng", back: "Trả về kho", wsh: "Gửi lại xưởng", xin: "Nhập khác", xout: "Xuất khác", buy: "Nhập hàng NCC" };
  const ICO = { out: "🛒", pick: "📋", ret: "↩️", in: "📥", back: "📤", wsh: "🏭", xin: "➕", xout: "➖", buy: "🧾" };
  function tiles() {
    const w = $("#brw [data-cnact]"); if (w && !$("[data-cnot]", w) && R("f_edit") && (mine() || R("s_in"))) w.insertAdjacentHTML("beforeend", '<button data-cnot data-nopin>Nhập tồn đầu kỳ</button>'); // CR-051
    const B = w ? [...w.querySelectorAll("button")] : []; if (!B.length || B.every((b) => $(".cni", b))) return;
    if (!$(".cnh3", w)) w.insertAdjacentHTML("afterbegin", '<div class="cnh3">Bán hàng, nhập xuất, tồn kho</div>');
    for (const b of B) { const t = b.dataset.bnew; b.className = ""; b.innerHTML = `<i class="cni" aria-hidden="true">${t ? ICO[t] || "•" : "cnot" in b.dataset ? "📦" : "🚚"}</i><span class="cnl">${t ? LAB[t] || h(b.textContent) : "cnot" in b.dataset ? "Nhập tồn đầu kỳ" : "Phiếu chuyển hàng"}</span>`; }
    const L = B.filter((b) => b.dataset.bnew !== "out"), r = L.length % 3; if (r) L.at(-1).classList.add(r === 1 ? "w3" : "w2");
  }
  // Tạo tài khoản ngay ở chi nhánh (CR-043): chỉ Admin, Chủ shop, bản có đăng nhập
  function accBtn() {
    const e = $("#brw [data-bred]"); if (!e || !boss() || !window.kpNewAcc || $("#brw [data-cnacc]")) return;
    e.insertAdjacentHTML("beforebegin", '<button class="btn s" data-cnacc data-nopin style="margin-left:auto">+ Tạo tài khoản</button>');
    e.parentElement.style.cssText += ";gap:8px;flex-wrap:wrap";
  }
  // Form phiếu chi nhánh: cả trang, có thanh loại phiếu và menu dưới như màn Phiếu của cửa hàng chính (CR-043)
  function form(BS) {
    const w = $("#bsw"); if (!w || !BS) return; top(); w.dataset.t = BS.type;
    if (mine()) { const s = $("[data-bsbr]", w)?.parentElement; if (s) { s.previousElementSibling?.remove(); s.remove(); } } // nhân viên chi nhánh chỉ có một nơi
    if (!BS.br || BS.from) return;
    if (!BS.edit) {
      const T = C().brAct(BS.br).map(([t]) => t);
      if (T.length > 1 && T.includes(BS.type)) $("h2", w).insertAdjacentHTML("afterend", `<div class="seg cntp nopdf">${T.map((t) => `<button type="button" data-cntp="${t}" data-nopin class="${t === BS.type ? "on" : ""}">${LAB[t] || t}</button>`).join("")}</div>`);
    }
    w.insertAdjacentHTML("afterbegin", nav(BS.type === "pick" ? "pick" : "stock"));
    const e = $("[data-cnbadge]", w), n = unread(BS.br); if (e) { e.hidden = !n; e.textContent = n > 99 ? "99+" : n; }
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest?.("#bsw [data-cntp],#bsw .cnnav button"), BS = b && A().BS; if (!BS) return;
    e.stopPropagation(); e.preventDefault();
    const br = BS.br, d = b.dataset; if (d.cntp === BS.type) return;
    if (!(await A().leaveOk(d.cntp ? "Đổi loại phiếu" : "Chuyển trang"))) return;
    if (d.cntp) return A().brNew(d.cntp, br);
    C().BRT = d.brt; C().brView(br);
  }, true);
  // Ô chọn nơi làm việc ở trang chủ cửa hàng chính: chỉ Admin, Chủ shop
  function work() {
    const v = $("#v-kho"); let w = $("#cnwork");
    if (!v || !boss() || !live().length) return w?.remove();
    if (!w) { w = document.createElement("div"); w.id = "cnwork"; w.className = "nopdf"; w.innerHTML = '<label for="cnwsel">🏬 Nơi làm việc</label><select id="cnwsel" class="in" data-cnsw></select>'; v.prepend(w); }
    const s = $("select", w), o = opts(""); if (s.kpH !== o && document.activeElement !== s) s.innerHTML = s.kpH = o;
  }
  document.addEventListener("change", async (e) => {
    const s = e.target.closest?.("[data-cnsw]"); if (!s) return;
    e.stopPropagation();
    const id = s.value; if (s.id === "cnwsel") { s.value = ""; s.blur(); }
    if (!id) return A().close();
    if (s.id === "cnwsel" && !(await A().leaveOk("Mở chi nhánh"))) return;
    C().BRT = "stock"; C().brView(id);
  }, true);

  /* ---------- trang chủ ---------- */
  let more = 60, moreAt = "";
  const price = (br, p) => g(() => window.kpGia.unit({ code: p.code, br, partner: "" }), null) ?? (+p.price || 0);
  function home(id, q) {
    const P = A().P || {}, S = A().brStock(id), sum = (o) => C().brSum(o), toks = q.split(/\s+/).filter(Boolean);
    const at = id + "|" + q; if (at !== moreAt) { moreAt = at; more = 60; }
    const hay = (p) => C().norm([p.code, p.name, ...(p.colors || []), ...(p.sizes || [])].join(" ")), has = (c) => Object.values(S[c] || {}).some((v) => v);
    const L = Object.values(P).filter((p) => (has(p.code) || (!p.stop && C().total(p) > 0) || (q && !p.stop)) && (!q || toks.every((k) => hay(p).includes(k))))
      .map((p) => ({ p, n: sum(S[p.code]), has: has(p.code) })).sort((a, b) => b.has - a.has || b.n - a.n || C().total(b.p) - C().total(a.p));
    const here = L.filter((x) => x.has), T = here.reduce((a, x) => a + x.n, 0), d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const st = C().brStat(id, +d0, Infinity), sell = C().canType("out"), adj = boss() || R("s_count") || R("p_edit");
    const tiles = `<div class="kp nopdf"><div><b>${vn(here.length)}</b><span>mã đang có ở chi nhánh</span></div><div><b>${vn(T)}</b><span>sản phẩm ở chi nhánh</span></div>${R("o_view") ? `<button data-brt="slips"><b>${vn(st.n)}</b><span>bán hôm nay${R("k_view") ? " · " + money(st.rev) : ""}</span></button>` : ""}${R("k_view") ? `<button data-brt="cust"><b class="money pos">${money(st.debt)}</b><span>khách đang nợ</span></button>` : ""}</div>`;
    const card = ({ p, n }) => {
      const mau = (o) => { const by = {}; for (const [k, v] of Object.entries(o || {})) { const c = k.split("__")[0]; by[c] = (by[c] || 0) + (+v || 0); } return Object.entries(by).filter(([, v]) => v); };
      const chu = (X) => X.map(([c, v]) => `<span class="${v < 0 ? "negc" : ""}">${h(c)} <b>${vn(v)}</b></span>`).join(" · "), chinh = mau(p.stock); // màu ở cửa hàng chính (CR-093)
      const pr = price(id, p), col = mau(S[p.code]);
      return `<article class="tag"><div class="hd" data-brcode="${h(p.code)}"><div class="phw">${window.kpAnh ? kpAnh.o(p, C().img) : C().img(p)}</div><div style="min-width:0"><div class="cd">${h(p.code)}</div><div class="nm">${h(p.name || "")}${pr ? ` · <span style="white-space:nowrap">${money(pr)}</span>` : ""}</div><div class="cnq"><span class="${n < 0 ? "negc" : n ? "" : "z"}">Chi nhánh <b>${vn(n)}</b></span> · Cửa hàng chính <b>${vn(C().total(p))}</b></div></div></div>
<div class="cnc"><div>${col.length ? `Chi nhánh: ${chu(col)}` : "Chi nhánh chưa có mã này."}</div>${chinh.length ? `<div data-cnch>Cửa hàng chính: ${chu(chinh)}</div>` : ""}</div><div class="cnb nopdf">${sell && n > 0 ? `<button class="btn" data-cnsell="${h(p.code)}">🛒 Bán</button>` : ""}${sell && !mine() && C().total(p) > 0 && n <= 0 ? `<button class="btn g" data-cnget="${h(p.code)}">📥 Lấy từ kho tổng</button>` : ""}${adj ? `<button class="btn g brsua" data-bsadj="${h(p.code)}" style="flex:0 1 auto;background:none;color:inherit;border:1px solid var(--line)" aria-label="Sửa số tồn ${h(p.code)}">Sửa tồn</button>` : ""}</div></article>`;
    };
    const cong = !q && window.kpLg?.duoc() ? '<button class="btn g nopdf" data-cnlg style="width:100%;margin:0 0 12px">🕘 <span>Chấm công</span></button>' : "";
    return `${q ? "" : tiles}${cong}<div class="grid">${L.slice(0, more).map(card).join("") || `<div class="empty" style="grid-column:1/-1">${q ? `Không có mã nào khớp “${h(q)}”.` : "Chi nhánh và cửa hàng chính chưa có hàng."}</div>`}</div>${L.length > more ? `<button class="btn g nopdf" data-cnmore style="width:100%;margin-top:12px">Xem thêm ${vn(L.length - more)} mã</button>` : ""}`;
  }

  /* ---------- đơn hàng: phiếu | phiếu sắp hàng ---------- */
  function sub(on, id) {
    const n = picks(id || C().BRC).filter((k) => k.status !== "done").length;
    return R("s_pick") || R("s_out") ? `<div class="seg nopdf" style="margin:0 0 10px"><button data-brt="slips" class="${on === "slips" ? "on" : ""}">Phiếu</button><button data-brt="pick" class="${on === "pick" ? "on" : ""}">Phiếu sắp hàng (${n})</button></div>` : "";
  }
  const who = (k) => (k.partner ? A().PA[k.partner]?.name || "(đã xóa)" : "Khách lẻ"), qty = (k) => (k.lines || []).reduce((a, l) => a + (+l.qty || 0), 0);
  function pickTab(id, q) {
    const [f, t] = C().rng("br");
    const L = picks(id).filter((k) => (k.status !== "done" || ((k.at || 0) >= f && (k.at || 0) <= t)) && (!q || C().norm([who(k), k.note, ...(k.lines || []).map((l) => l.code)].join(" ")).includes(q))).sort((a, b) => (a.status === "done") - (b.status === "done") || (b.at || 0) - (a.at || 0)).slice(0, 200);
    return `${sub("pick", id)}${C().canType("pick") ? '<button class="btn" data-bnew="pick" style="margin:0 0 10px">+ Lập phiếu sắp hàng</button>' : ""}<div class="hint" style="margin:0 0 6px">Phiếu sắp hàng không trừ kho. Đang chờ hiện trước, phiếu đã bán theo thời gian chọn ở dưới.</div>${C().dateCtl("br")}
${L.map((k) => `<div class="pr" data-cnpk="${h(k.id)}" role="button" tabindex="0" style="width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${h(who(k))} · ${qty(k)} cái</div><div class="sb">${C().when(k.at)} · 👤 ${h(k.byName || "")}${k.note ? " · " + h(k.note) : ""}</div></div><span class="chip${k.status === "done" ? "" : " on"}" style="min-height:26px;font-size:13px">${k.status === "done" ? "Đã bán" : "Chờ bán"}</span></div>`).join("") || '<div class="hint">Chưa có phiếu sắp hàng nào.</div>'}`;
  }
  const pickDoc = (k) => C().pickHTML(k).replace('<div class="inv-s">Người soạn:', () => `<div class="inv-s">Chi nhánh: <b>${h(A().BRS[k.pbr]?.name || "")}</b></div><div class="inv-s">Người soạn:`);
  // Xem phiếu sắp hàng của chi nhánh. Trả false nếu id không phải phiếu loại này (brDoc của app xử lý tiếp).
  function pick(id) {
    const k = PK.find((x) => x.id === id); if (!k) return false;
    if (window.navMark) window.navMark(C().brDoc, [id]);
    const op = k.status !== "done", own = boss() || k.by === A().me, sell = C().canType("out") && R("s_pickok");
    A().sheet(`<button class="btn g s" data-brbk style="margin-bottom:8px">‹ ${h(A().BRS[k.pbr]?.name || "Chi nhánh")}</button><div id="cnpk">${pickDoc(k)}</div><div class="row" style="gap:6px;margin-top:14px;flex-wrap:wrap">${op && sell ? '<button class="btn" data-cnconv>🛒 Chuyển thành phiếu bán</button>' : ""}${op && C().canType("pick") && (own || R("s_out")) ? '<button class="btn g" data-cned>Sửa</button>' : ""}${!op && k.bmove && A().BM.some((m) => m.id === k.bmove) ? '<button class="btn g" data-cnbm>Xem phiếu bán</button>' : ""}${op && (own || R("o_cancel")) ? '<button class="btn r" data-cndel>Xóa</button>' : ""}<button class="btn g" data-x>Đóng</button></div>`);
    g(() => C().pdfBtn("Phieu sap hang chi nhanh", () => pickDoc(k), ""));
    $("#sh").onclick = async (e) => {
      const d = e.target.closest("button")?.dataset; if (!d) return;
      if ("x" in d) return A().close();
      if ("brbk" in d) { C().BRT = "pick"; return C().brView(k.pbr); }
      const pre = { partner: k.partner || "", lines: k.lines, note: k.note || "" };
      if ("cnconv" in d) { await A().brNew("out", k.pbr, pre); if (A().BS?.type === "out") A().BS.pick = k.id; return; }
      if ("cned" in d) return A().brNew("pick", k.pbr, { ...pre, edit: k.id });
      if ("cnbm" in d) return A().brDoc(k.bmove);
      if ("cndel" in d) {
        if (!(await A().ask(`Xóa <b>phiếu sắp hàng</b> của ${h(who(k))} (${qty(k)} cái)? Kho không thay đổi.`, "Xóa", "Xóa phiếu sắp hàng?"))) return;
        try { await A().db.doc("picks/" + k.id).delete(); C().logDel("pick", "Phiếu sắp hàng " + (A().BRS[k.pbr]?.name || ""), who(k) + " · " + qty(k) + " sản phẩm", k); toast("Đã xóa phiếu sắp hàng"); C().BRT = "pick"; C().brView(k.pbr); } catch (er) { toast(C().writeErr(er)); }
      }
    };
    return true;
  }
  // Gọi từ brCommit khi đang soạn phiếu sắp hàng. Trả mã phiếu, null nếu chưa lưu được.
  async function savePick(BS, L) {
    const db = A().db, now = Date.now(), me = A().me || "", d = { partner: BS.partner || "", reason: "store", lines: L.map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.qty })), note: String(BS.note || "").slice(0, 300) };
    try {
      if (BS.edit) {
        const up = { ...d, editedAt: now, editedBy: me, editedByName: A().myNm() };
        await db.doc("picks/" + BS.edit).update(up); PK = PK.map((k) => (k.id === BS.edit ? { ...k, ...up } : k)); toast("Đã sửa phiếu sắp hàng"); return BS.edit;
      }
      const ref = db.collection("picks").doc(), k = { ...d, pbr: BS.br, status: "open", by: me, byName: A().myNm(), at: now };
      await ref.set(k); if (!PK.some((x) => x.id === ref.id)) PK = [{ ...k, id: ref.id }, ...PK];
      window.kpCnPk = PK; toast("Đã lưu phiếu sắp hàng. Kho không thay đổi."); return ref.id;
    } catch (er) { toast(C().writeErr(er)); return null; }
  }
  /* ---------- nhập hàng nhà cung cấp (đợt 4; server: nhapcn.mjs) ---------- */
  const total = (L) => (L || []).reduce((a, l) => a + (+l.qty || 0) * (+l.unit || 0), 0);
  // Giá gợi ý: lần nhập gần nhất của chính chi nhánh, chưa có thì để 0 cho người nhập tự điền
  const buyPrice = (br, code) => { const m = A().BM.filter((x) => x.buy && x.br === br && x.status !== "deleted").sort((a, b) => (b.at || 0) - (a.at || 0)).find((x) => x.lines.some((l) => l.code === code)); return +m?.lines.find((l) => l.code === code)?.unit || 0; };
  const buyHead = (BS) => `<label class="f" for="cnsup">Nhà cung cấp</label><button class="btn g" id="cnsup" data-cnsup style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;text-align:left"><span>${h(BS.supName || "Chọn nhà cung cấp")}</span><span>▾</span></button><div class="hint" style="margin:4px 2px 0">Chỉ nhập mã đã có. Hàng vào thẳng tồn chi nhánh, phần chưa trả là nợ nhà cung cấp của shop.</div>`;
  async function api(b, need) {
    const go = async () => {
      try {
        const r = await fetch("/api/nhapcn", b ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) } : { cache: "no-store" });
        return { status: r.status, ...(await r.json().catch(() => ({}))) };
      } catch { return { status: 0 }; }
    };
    let r = await go();
    if (r.status === 428 && need && window.kpPinGate) {
      if (window.kpTicket) window.kpTicket.dead = true;
      if (!(await window.kpPinGate(need))) return null;
      r = await go();
    }
    if (r.status === 200) { if (need && window.kpTicket) window.kpTicket.used = Date.now(); return r; }
    if (r.status === 409 && r.short) return r; // CR-088: Chủ shop được hỏi "Vẫn hủy"
    toast(r.status === 0 ? "Chưa kết nối được server, thử lại sau." : r.status === 401 ? "Phiên đăng nhập đã hết, tải lại trang rồi đăng nhập lại." : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Chưa lưu được, thử lại sau.", 7000);
    return null;
  }
  async function pickSup(cur) {
    const r = await api(); if (!r) return null;
    return new Promise((ok) => {
      const s2 = $("#sh2"), ov = $("#ov2"), row = (s) => `<button class="pr" data-s="${h(s.id)}" style="width:100%;min-height:48px;text-align:left${s.id === cur ? ";background:var(--acs)" : ""}"><span class="nm">${h(s.name)}</span></button>`;
      const list = (q) => { const L = r.items.filter((s) => !q || C().norm(s.name).includes(C().norm(q))); return L.slice(0, 80).map(row).join("") || `<div class="hint">${r.items.length ? "Không có nhà cung cấp nào khớp." : "Chưa có nhà cung cấp nào."} Nhờ cửa hàng chính thêm vào danh bạ.</div>`; };
      s2.innerHTML = `<h2 style="font-size:20px;margin:0 0 8px">Chọn nhà cung cấp</h2><input id="cnsq" class="in" placeholder="Gõ tên nhà cung cấp" autocomplete="off"><div id="cnsl" style="margin:10px 0;max-height:50vh;overflow:auto">${list("")}</div><button class="btn g" data-n>Đóng</button>`;
      ov.classList.add("on");
      const fin = (v) => { ov.classList.remove("on"); s2.onclick = null; ok(v); };
      $("#cnsq").oninput = (e) => { $("#cnsl").innerHTML = list(e.target.value.trim()); };
      ov.onclick = (e) => { if (e.target === ov) fin(null); };
      s2.onclick = (e) => { const b = e.target.closest("[data-s],[data-n]"); if (b) fin("n" in b.dataset ? null : r.items.find((s) => s.id === b.dataset.s) || null); };
    });
  }
  const put = (id, d) => { const L = A().BM, i = L.findIndex((m) => m.id === id); if (!d) return; if (i < 0) L.unshift({ ...d, id }); else L[i] = { ...d, id }; };
  // Gọi từ brCommit. Gửi lại đúng phiếu đó do mất mạng thì giữ mã cũ, server không ghi lần hai.
  async function saveBuy(BS, L, paid) {
    const b = { a: BS.edit ? "edit" : "save", br: BS.br, sup: BS.sup, lines: L.map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.qty, unit: l.unit })), paid, method: BS.method, note: BS.note || "" }, k = JSON.stringify(b);
    if (BS.kpKey !== k) { BS.kpKey = k; BS.kpId = BS.edit || A().db.collection("bmoves").doc().id; }
    const r = await api({ ...b, id: BS.kpId }, BS.edit ? "sửa phiếu nhập hàng" : ""); if (!r) return null;
    put(BS.kpId, r.doc); toast(BS.edit ? "Đã sửa phiếu nhập hàng" : `Đã nhập ${qty({ lines: L })} cái vào ${A().BRS[BS.br]?.name || "chi nhánh"}`); return BS.kpId;
  }
  function buyDoc(id) {
    const m = A().BM.find((x) => x.id === id && x.buy); if (!m) return false;
    if (window.navMark) window.navMark(C().brDoc, [id]);
    const del = m.status === "deleted", see = !!m.supName, T = total(m.lines), can = !del && see && R("b_in"), bn = h(A().BRS[m.br]?.name || "Chi nhánh");
    const doc = () => `<div class="inv"><div class="inv-h"><div><div class="inv-t">NHẬP HÀNG NHÀ CUNG CẤP</div><div class="inv-s">${C().when(m.at)}</div><div class="inv-s">Chi nhánh: <b>${bn}</b></div><div class="inv-s">Người lập: <b>${h(m.byName || "")}</b></div></div></div>${see ? `<div class="inv-p"><div><span>Nhà cung cấp</span><b>${h(m.supName)}</b></div>${del ? '<div><span>Trạng thái</span><b style="color:#dc2626">Đã hủy</b></div>' : ""}</div>` : ""}
<table class="inv-tb"><thead><tr><th>Mã · màu · size</th><th class="r">SL</th>${see ? '<th class="r">Giá nhập</th><th class="r">Thành tiền</th>' : ""}</tr></thead><tbody>${m.lines.map((l) => `<tr><td><b>${h(l.code)}</b> ${h(l.color)} · ${h(l.size || "SL tổng")}</td><td class="r">${vn(l.qty)}</td>${see ? `<td class="r">${vn(l.unit)}</td><td class="r"><b>${money(l.qty * l.unit)}</b></td>` : ""}</tr>`).join("")}</tbody></table>
<div class="tot" style="background:transparent;border-top:1px dashed var(--line);border-radius:0;padding:10px 0 0"><span>Tổng ${vn(qty(m))} sản phẩm</span><b class="money">${see ? money(T) : ""}</b>${see ? `<span>Trả lúc nhập (${m.payM === "transfer" ? "chuyển khoản" : "tiền mặt"})</span><b class="money">${money(m.sPaid)}</b><span>Ghi nợ lúc nhập</span><b class="money">${money(T - (+m.sPaid || 0))}</b>` : ""}</div>${m.note ? `<div class="hint">Ghi chú: ${h(m.note)}</div>` : ""}</div>`;
    A().sheet(`<button class="btn g s" data-brbk style="margin-bottom:8px">‹ ${bn}</button><div id="cnbuy">${doc()}</div><h3 style="margin:12px 0 6px">Lịch sử phiếu</h3>${(m.hist || []).slice().reverse().map((x) => `<div class="sb" style="padding:4px 0;border-top:1px solid var(--line)">${C().when(x.at)} · 👤 ${h(x.byName || "")} · <b>${h(x.act)}</b>${x.txt ? " · " + h(x.txt) : ""}</div>`).join("")}
<div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">${can && R("o_edit") ? '<button class="btn g" data-cnbed>Sửa</button>' : ""}${can && R("o_cancel") ? '<button class="btn g" data-cnbx style="color:var(--bad)">Hủy phiếu</button>' : ""}<button class="btn g" data-x>Đóng</button></div>`);
    g(() => C().pdfBtn("Phieu nhap hang chi nhanh", doc, ""));
    $("#sh").onclick = async (e) => {
      const d = e.target.closest("button")?.dataset; if (!d) return;
      if ("x" in d) return A().close();
      if ("brbk" in d) { C().BRT = "slips"; return C().brView(m.br); }
      if ("cnbed" in d) return A().brNew("buy", m.br, { edit: m.id, sup: m.sup, supName: m.supName, lines: m.lines, note: m.note, paid: +m.sPaid || 0, method: m.payM });
      if ("cnbx" in d) {
        if (!(await A().ask(`Hủy phiếu nhập ${vn(qty(m))} cái của <b>${h(m.supName)}</b>? Hàng trừ khỏi tồn chi nhánh, khoản đã trả và nợ của phiếu được bỏ đi. Không khôi phục được.`, "Hủy phiếu"))) return;
        let r = await api({ a: "cancel", id: m.id }, "hủy phiếu nhập hàng"); if (!r) return;
        if (r.short) {
          if (!(await A().ask(`Hàng của phiếu đã bán hoặc xuất đi: <b>${h(r.short)}</b>. Vẫn hủy thì tồn chi nhánh âm, hiện màu đỏ, tới khi nhập bù. Hàng đã bán giữ nguyên giá vốn lúc bán. Không khôi phục được.`, "Vẫn hủy"))) return buyDoc(m.id);
          r = await api({ a: "cancel", id: m.id, force: true }, "hủy phiếu nhập hàng"); if (!r) return;
        }
        put(m.id, r.doc); toast("Đã hủy phiếu nhập hàng"); buyDoc(m.id);
      }
    };
    return true;
  }
  async function pickDone(pk, id) {
    try { await A().db.doc("picks/" + pk).update({ status: "done", bmove: id, doneAt: Date.now(), doneBy: A().me || "", doneByName: A().myNm() }); }
    catch (er) { toast("Đã bán xong, nhưng chưa đánh dấu được phiếu sắp hàng: " + C().writeErr(er), 5000); }
  }

  /* ---------- thanh toán ---------- */
  let PF = { dir: "", m: "" };
  function payTab(id, q) {
    const [f, t] = C().rng("br"), PA = A().PA, M = C().METHOD;
    const base = A().BPY.filter((y) => y.br === id && y.status !== "deleted" && (y.at || 0) >= f && (y.at || 0) <= t && (!q || C().norm([PA[y.partner]?.name, PA[y.partner]?.phone, y.note].join(" ")).includes(q)));
    const L = base.filter((y) => (!PF.dir || y.dir === PF.dir) && (!PF.m || y.method === PF.m)).sort((a, b) => (b.at || 0) - (a.at || 0)), s = (fn) => money(base.filter(fn).reduce((a, y) => a + (+y.amount || 0), 0));
    const chip = (k, v, l) => `<button data-cnpf="${k}|${v}" class="${PF[k] === v ? "on" : ""}">${l}</button>`;
    return `${C().dateCtl("br")}<div class="kp"><div><b class="money neg">${s((y) => y.dir === "in")}</b><span>khách trả</span></div><div><b class="money">${s((y) => y.dir !== "in")}</b><span>hoàn tiền cho khách</span></div><div><b class="money">${s((y) => y.dir === "in" && y.method === "cash")}</b><span>thu tiền mặt</span></div><div><b class="money">${s((y) => y.dir === "in" && y.method === "transfer")}</b><span>thu chuyển khoản</span></div></div>
<div class="row nopdf" style="gap:8px;flex-wrap:wrap;margin:0 0 10px">${R("k_pay") ? '<button class="btn" data-cncol>💵 Thu nợ khách</button>' : ""}<div class="seg">${chip("dir", "", "Tất cả")}${chip("dir", "in", "Tiền vào")}${chip("dir", "out", "Tiền ra")}</div><div class="seg">${chip("m", "", "Mọi hình thức")}${chip("m", "cash", "Tiền mặt")}${chip("m", "transfer", "Chuyển khoản")}</div></div>
<div class="hint" style="margin:0 0 6px">${vn(L.length)} lần thanh toán, mới nhất ở trên.</div>${L.slice(0, 300).map((y) => `<div class="pr" ${y.bmove ? `data-bdoc="${h(y.bmove)}"` : y.partner ? `data-bpid="${h(y.partner)}"` : ""} style="width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${y.dir === "in" ? "Khách trả tiền" : "Hoàn tiền cho khách"} · ${h(y.partner ? PA[y.partner]?.name || "(đã xóa)" : "khách lẻ")}</div><div class="sb">${C().when(y.at)} · ${h(M[y.method] || "")}${y.note ? " · " + h(y.note) : ""}</div></div><b class="money ${y.dir === "in" ? "neg" : ""}">${y.dir === "in" ? "+" : "−"}${money(y.amount)}</b></div>`).join("") || '<div class="hint">Không có lần thanh toán nào trong thời gian này.</div>'}`;
  }

  /* ---------- bàn giao của chi nhánh ---------- */
  function chatList(id) {
    let last = ""; const day = (t) => new Date(t).toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" });
    const T = CH.filter((m) => m.br === id).slice(-300); return (window.kpTin ? window.kpTin.cn(T, id) : T).map((m) => {
      const d = day(m.at), me = m.by === A().me, x = d !== last ? `<div class="cday">${h(d)}</div>` : ""; last = d; if (m.viec) return x + window.kpTin.dong(m);
      return `${x}<div class="cm${me ? " mine" : ""}"><div class="cn">${me ? "Bạn" : h(m.name || "Nhân viên")}${m.role === "owner" ? "<i>Chủ shop</i>" : ""}</div><div class="ct">${h(m.text || "")}</div>${window.kpTn ? window.kpTn.msg(m.text) : ""}<div class="cf"><span>${new Date(m.at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>${me || boss() ? `<button data-cncdel="${h(m.id)}">Xóa</button>` : ""}</div></div>`;
    }).join("") || '<p class="hint">Chưa có tin nhắn. Viết việc cần bàn giao ở ô dưới, người của chi nhánh và Chủ shop đều đọc được.</p>';
  }
  function chatTab(id, w) {
    if (w.dataset.cn !== "chat" + id || !$("#cnchat", w)) {
      w.innerHTML = `<div id="cnchat"></div>${R("c_send") ? '<div id="cnbox" class="nopdf"><textarea id="cnin" class="in" rows="2" maxlength="2000" data-nodirty placeholder="Viết tin bàn giao" aria-label="Tin bàn giao"></textarea><button class="btn" data-cnsend>Gửi</button></div>' : ""}`;
      w.dataset.cn = "chat" + id; setTimeout(() => { const s = $("#sh"); if (tab() === "chat" && s) s.scrollTop = s.scrollHeight; }, 0);
    }
    const c = $("#cnchat", w), x = chatList(id); if (c.kpH !== x) { const grow = c.kpH !== undefined; c.innerHTML = c.kpH = x; if (grow) { const s = $("#sh"); s.scrollTop = s.scrollHeight; } }
    see(id); badge(); work();
  }

  /* ---------- chi phí, lương của từng nơi ---------- */
  let backTo = "", backTab = "", CT = "", CF = "all";
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {}, DB = () => ({ bmoves: raw("bmoves"), transfers: raw("transfers") });
  const caps = () => C().CAPS || [], bn = (br) => (br ? A().BRS[br]?.name || "Chi nhánh đã xóa" : "Cửa hàng chính");
  const costOk = () => R("r_profit") && (mine() ? R("r_view") : R("i_view"));
  // Đóng form chi phí mở từ màn chi nhánh thì về lại mục Chi phí
  function closed() { const b = backTo, t = backTab || "cost"; if (!b) return; backTo = backTab = ""; setTimeout(() => { if (!$("#ov.on") && A().BRS[b]) { C().BRT = t; C().brView(b); } }, 0); }
  function costTab(id, q) {
    const [f, t] = C().rng("br"), S = costSum(DB(), caps(), id, f, t), can = !mine() && R("i_edit");
    const TT = window.kpTt, D0 = DB(), src = TT?.kt ? TT.list(caps().filter((x) => x.kind === "exp" && x.status !== "deleted" && capBr(D0, x) === id), f, t) : S.L;
    const L = src.filter((x) => (!CT || (CT === "sal") === (x.cat === SAL)) && (!q || C().norm([x.cat, x.note, x.emp].join(" ")).includes(q))); if (TT?.kt !== "paid") L.sort((a, b) => (b.at || 0) - (a.at || 0));
    const chip = (v, l) => `<button data-cncf="${v}" class="${CT === v ? "on" : ""}">${l}</button>`;
    return `${C().dateCtl("br")}<div class="kp"><div><b class="money">${money(S.exp)}</b><span>chi phí</span></div><div><b class="money">${money(S.sal)}</b><span>lương nhân viên</span></div><div><b class="money">${money(S.exp + S.sal)}</b><span>tổng chi của chi nhánh</span></div>${S.due ? `<div><b class="money pos">${money(S.due)}</b><span>chưa thanh toán</span></div>` : ""}</div>
<div class="row nopdf" style="gap:8px;flex-wrap:wrap;margin:0 0 10px">${can ? '<button class="btn" data-cncapnew="exp">+ Ghi chi phí</button><button class="btn g" data-cncapnew="sal">👥 Lương, chấm công</button>' : ""}<div class="seg">${chip("", "Tất cả")}${chip("exp", "Chi phí")}${chip("sal", "Lương")}</div></div>${TT ? TT.loc() : ""}
<div class="hint" style="margin:0 0 6px">${vn(L.length)} khoản. Phí chuyển hàng từ kho tổng sang tính cho chi nhánh này.</div>${L.slice(0, 300).map((x) => `<div class="pr" ${mine() ? "" : `data-cncap="${h(x.id)}" role="button" tabindex="0"`} style="width:100%;grid-template-columns:minmax(0,1fr) auto${mine() ? "" : ";cursor:pointer"}"><div><div class="nm">${h(x.cat || "Chi phí")}${x.emp ? " · " + h(x.emp) : ""}</div><div class="sb">${TT ? TT.chu(x) : C().capPaid(x) ? "" : '<b class="pos">Chưa thanh toán</b> · '}${C().when(x.at)}${x.note && !x.emp ? " · " + h(x.note) : ""}</div></div>${((b) => (TT ? TT.tien(x, b) : b))(`<b class="money">${money(x.amount)}</b>`)}</div>`).join("") || '<div class="hint">Chưa có khoản nào trong thời gian này.</div>'}`;
  }
  // Ô "Của nơi nào" ở form ghi khoản chi
  function capPlace(E, pre, K) {
    if (!live().length) return "";
    const cur = E ? capBr(DB(), E) : pre?.br || "", L = live(); if (cur && !L.some((b) => b.id === cur)) L.push({ id: cur, name: bn(cur) });
    return `<div id="cnbrw"${K === "exp" ? "" : " hidden"}><label class="f" for="icbr">Của nơi nào</label><select class="in" id="icbr" data-was="${h(cur)}"><option value="">Cửa hàng chính</option>${L.map((b) => `<option value="${h(b.id)}"${b.id === cur ? " selected" : ""}>${h(b.name)}</option>`).join("")}</select><div class="hint" style="margin:4px 0 0">Khoản này tính vào lãi lỗ của nơi được chọn, báo cáo tổng vẫn cộng đủ.</div></div>`;
  }
  const exBr = () => $("#icbr")?.value || "";
  function capBrOf(K, E) {
    const s = $("#icbr"); if (!s) return {};
    if (K !== "exp") return E?.br ? { br: "" } : {};
    return E ? (s.value !== s.dataset.was ? { br: s.value } : {}) : s.value ? { br: s.value } : {};
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.("#sh #ick [data-k]"), w = $("#cnbrw"); if (b && w) w.hidden = b.dataset.k !== "exp"; }, true);
  document.addEventListener("click", (e) => { if (!e.target.closest?.("#brw [data-cnot]")) return; e.stopPropagation(); window.kpOt.openBr(C().BRC); }, true);
  document.addEventListener("change", (e) => { if (e.target.id === "icbr") C().exPlace(e.target.value); else if (e.target.id === "cncapf") { CF = e.target.value; C().renderInv(); } }, true);
  // Trùng người trong cùng tháng: hỏi lại trước khi ghi, để không trả lương hai lần
  async function salDup(L, at) {
    const D = salDups(caps(), L.filter((x) => x.emp).map((x) => x.emp), at); if (!D.length) return true;
    return !!(await A().ask(`Tháng ${new Date(at).getMonth() + 1} đã có khoản lương của: ${D.map((x) => `<b>${h(x.emp)}</b> ${money(x.amount)} (${h(bn(capBr(DB(), x)))})`).join(", ")}. Ghi thêm nữa thì người này có hai khoản lương trong tháng.`, "Vẫn ghi", "Trùng lương trong tháng"));
  }
  const placeName = (x) => (x.kind === "exp" ? bn(capBr(DB(), x)) : "Cửa hàng chính");
  const tag = (x) => { const b = x.kind === "exp" ? capBr(DB(), x) : ""; return b ? `🏬 ${h(bn(b))} · ` : ""; };
  const docPlace = (x) => (live().length || capBr(DB(), x) ? `<span>Của nơi</span><b>${h(placeName(x))}</b>` : "");
  const capFilter = (L) => { if (CF === "all" || !live().length) return L; const D = DB(); return L.filter((x) => capBr(D, x) === CF); };
  const capSel = () => (live().length ? `<label class="nopdf" style="display:flex;gap:8px;align-items:center;margin:0 0 8px;font-weight:700">Của nơi <select id="cncapf" class="in" style="width:auto;flex:0 1 280px">${[["all", "Tất cả các nơi"], ["", "Cửa hàng chính"], ...live().map((b) => [b.id, b.name])].map(([v, l]) => `<option value="${h(v)}"${v === CF ? " selected" : ""}>${h(l)}</option>`).join("")}</select></label>` : "");

  /* ---------- lãi ròng từng nơi = lãi gộp − chi phí, lương − giá vốn hàng hỏng, tặng ---------- */
  const rnd = Math.round;
  function netOf(ids, f, t, x) {
    const D = DB(), S = ids.map((i) => costSum(D, caps(), i, f, t)), sum = (k) => S.reduce((a, s) => a + s[k], 0), loss = C().brLoss(ids, f, t);
    x ||= C().brRepData(ids, f, t);
    return { gross: x.rev - x.cogs, exp: sum("exp"), sal: sum("sal"), loss, net: x.rev - x.cogs - sum("exp") - sum("sal") - loss };
  }
  function repTiles(ids, f, t, x) {
    if (!costOk()) return "";
    const n = netOf(ids, f, t, x), box = (v, l, c = "") => `<div><b class="money ${c}">${money(rnd(v))}</b><span>${l}</span></div>`;
    return `${box(n.exp, "chi phí")}${box(n.sal, "lương nhân viên")}${n.loss ? box(n.loss, "hàng hỏng, tặng theo giá vốn") : ""}${box(n.net, "lãi ròng (lãi gộp − chi phí − lương" + (n.loss ? " − hàng hỏng, tặng)" : ")"), n.net >= 0 ? "neg" : "pos")}`;
  }
  // Báo cáo chính: tổng bằng đúng lợi nhuận ròng của app, cửa hàng chính là phần còn lại sau khi trừ các chi nhánh
  function places(f, t) {
    if (!costOk() || mine()) return "";
    const p = C().invProfit(f, t), exp = caps().filter((x) => x.kind === "exp" && (x.at || 0) >= f && (x.at || 0) <= t).reduce((a, x) => a + (+x.amount || 0), 0), T = { gross: p.rev - p.cogs, cost: exp, loss: p.loss + (p.rs || 0), rs: p.rs || 0 };
    const B = Object.entries(A().BRS).map(([id, b]) => { const n = netOf([id], f, t); return { id, dead: b.status === "deleted", name: bn(id), gross: n.gross, cost: n.exp + n.sal, loss: n.loss }; }).filter((r) => !r.dead || r.gross || r.cost || r.loss);
    const M = { name: "Cửa hàng chính", rs: T.rs }; // chênh lệch trả hàng NCC (CR-063) chỉ có ở cửa hàng chính
    for (const k of ["gross", "cost", "loss"]) M[k] = T[k] - B.reduce((a, r) => a + r[k], 0);
    const row = (r, b) => { const n = r.gross - r.cost - r.loss + (r.rs || 0); return `<tr${r.id && !r.dead ? ` data-bro2="${h(r.id)}" style="cursor:pointer"` : ""}><td>${b ? "<b>" : ""}${h(r.name)}${r.dead ? " (đã xóa)" : r.id ? " ›" : ""}${b ? "</b>" : ""}<div class="hint" style="margin:0">lãi gộp ${money(rnd(r.gross))} · chi phí, lương ${money(rnd(r.cost))}${rnd(r.loss) ? " · hao hụt " + money(rnd(r.loss)) : ""}${r.rs ? " · trả hàng NCC " + money(r.rs) : ""}</div></td><td class="r"><b class="money ${n >= 0 ? "neg" : "pos"}">${money(rnd(n))}</b></td></tr>`; };
    return `<div id="cnplaces"><h3 style="margin:14px 0 6px">Lãi ròng từng nơi · cùng kỳ</h3><table class="inv-tb"><thead><tr><th>Nơi</th><th class="r">Lãi ròng</th></tr></thead><tbody>${row(M)}${B.map((r) => row(r)).join("")}${row({ name: "Tổng tất cả", ...T }, true)}</tbody></table></div>`;
  }

  /* ---------- nối vào app ---------- */
  const top = () => { const e = $("header"); if (e) document.documentElement.style.setProperty("--cnh", e.offsetHeight + "px"); };
  addEventListener("resize", top);
  function draw(id, t, q, w) {
    top(); backTo = "";
    const b = $("#brw"); if (b) b.dataset.cnt = t;
    if (t !== "chat") delete w.dataset.cn;
    badge(); tiles(); accBtn();
    const nha = t === "stock" && tach() && !q; if (b && b.dataset.tach !== (nha ? "home" : "")) b.dataset.tach = nha ? "home" : "";
    if (nha) return window.kpTcn.ve(id, w), true;
    if (t === "stock" || t === "kho") w.innerHTML = home(id, q);
    else if (t === "pay") w.innerHTML = payTab(id, q);
    else if (t === "cost") w.innerHTML = costTab(id, q);
    else if (t === "pick") w.innerHTML = pickTab(id, q);
    else if (t === "chat") chatTab(id, w);
    else return false;
    return true;
  }
  function click(t, id) {
    const d = t.dataset, go = (p) => { p; return true; };
    if ("cnacc" in d) return go(window.kpNewAcc({ role: "branch", br: id, done: () => { if (open() && C().BRC === id) C().brView(id, true); } }));
    if (d.cnpk) return go(A().brDoc(d.cnpk));
    if (d.cnsell) return go(A().brNew("out", id, { codes: [d.cnsell] }));
    if (d.cnget) return go(A().brNew("in", id, { codes: [d.cnget] }));
    if ("cnmore" in d) { more += 120; return go(C().brTab()); }
    if (d.cnpf !== undefined) { const [k, v] = d.cnpf.split("|"); PF[k] = v; return go(C().brTab()); }
    if (d.cncapnew === "sal" && window.kpLg) { window.kpLg.mo(id); return true; }
    if ("cnlg" in d) { mine() ? window.kpLg.homNay() : window.kpLg.mo(id, "cong"); return true; }
    if (d.cncapnew) { backTo = id; C().capForm("exp", { br: id }); if (d.cncapnew === "sal") C().exOpen(); return true; }
    if (d.cncap) { backTo = id; C().invDoc("c", d.cncap); return true; }
    if (d.cncf !== undefined) { CT = d.cncf; return go(C().brTab()); }
    if ("cncol" in d) return go((async () => { const p = await C().pickPartner("customer", "", { br: id }); if (p) C().brCollect(id, p); else if (p === "") toast("Chọn tên khách để thu nợ"); })());
    if ("cnsend" in d) return go((async () => {
      const i = $("#cnin"), v = i.value.trim(); if (!v) return; t.disabled = true;
      try { await A().db.collection("chat").add({ text: v.slice(0, 2000), by: A().me || "", name: A().myNm() || "Nhân viên", role: boss() ? "owner" : "staff", br: id, at: Date.now() }); i.value = ""; } catch (er) { toast(C().writeErr(er)); }
      t.disabled = false;
    })());
    if (d.cncdel) return go((async () => {
      const m = CH.find((x) => x.id === d.cncdel); if (!m || !(await A().ask(`Xóa tin nhắn “${h(String(m.text || "").slice(0, 80))}”?`, "Xóa"))) return;
      try { await A().db.doc("chat/" + m.id).delete(); C().logDel("chat", `Tin nhắn của ${m.name || "Nhân viên"}`, m.text || "", m); toast("Đã xóa tin nhắn"); } catch (er) { toast(C().writeErr(er)); }
    })());
    return false;
  }
  window.kpCn = { tabs: () => TABS.filter((x) => x[3]()).map((x) => [x[0], x[2]]), unread, cust: (id) => C().brCust(id), veLai: (t) => { backTo = C().BRC; backTab = t || ""; }, capBr: (x) => capBr(DB(), x), ve: () => C().brTab(), form, nav, fix, head, draw, click, sub, pick, savePick, pickDone, buyPrice, buyHead, pickSup, saveBuy, buyDoc, setPicks, setChat, work, closed, capPlace, capBrOf, exBr, salDup, tag, placeName, docPlace, capFilter, capSel, repTiles, places };
  // Dữ liệu tới trước khi file này chạy: app giữ tạm ở kpCnQ
  for (const [k, L] of Object.entries(window.kpCnQ || {})) k === "picks" ? C().setPK(setPicks(L)) : C().setCM(setChat(L));
  setInterval(() => { g(work); g(tiles); lost(); }, 1500);
  // Tài khoản Cửa hàng chi nhánh mà chi nhánh đã bị xóa: server không gửi gì, báo rõ thay vì hiện kho trống.
  function lost() {
    const on = window.KPME?.role === "branch" && !!g(() => A().loaded, false) && !mine(); let e = $("#cnlost");
    if (!on) return e?.remove();
    if (!e) { e = document.createElement("div"); e.id = "cnlost"; e.className = "kpov"; e.innerHTML = '<div class="kpbox"><h2>Chưa có chi nhánh</h2><p>Chi nhánh của tài khoản này không còn hoạt động. Nhờ Admin hoặc Chủ shop chọn lại chi nhánh ở mục Nhân viên.</p><button class="btn" onclick="location.reload()">Tải lại</button></div>'; document.body.appendChild(e); }
  }
})();
