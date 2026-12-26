/*
 * Trang chủ và màn Kho của giao diện mới (CR-062), nạp sau kamy-khung.js, chỉ khi KAMY_GD=moi.
 * Lưới mục là chính #hgo của app: nút gốc giữ nguyên chỗ trong trang (quyền, tên, bấm do app lo), ở đây chỉ xếp thứ tự, thêm icon, dòng phụ,
 * và thêm ô bấm hộ (data-gdtap) cho mục trước đây chỉ có ở menu. Mục mới ở trang chủ thì thêm một dòng vào NHOM.
 * Số liệu đọc từ ô app đã tính (#kp, #cbadge, #kpxpick) hoặc gọi hàm của app qua window.KPGD; không có quyền, không có số thì bỏ dòng.
 * server.mjs ghép hàm revOf (local/giaodien.mjs) vào đầu file.
 */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.kpGd, kho = $("#v-kho"), luoi = $("#hgo"); if (!G || !kho || !luoi) return;
  const D = () => window.KPGD, thu = (f, d = null) => { try { return f(); } catch { return d; } };
  const dat = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const vn = (n) => (+n || 0).toLocaleString("vi-VN");

  /* ---------- lưới sáu nhóm ---------- */
  // [chọn nút gốc, icon, tên khi nút gốc không nằm trong #hgo]
  const NHOM = [
    ["Bán hàng", [["#hgo>[data-ht=out]", "shopping-cart"], ["#hgo>[data-ht=pick]", "clipboard-list"], ["#nav [data-v=don]", "receipt", "Đơn hàng"], ["#nav [data-v=khach]", "users", "Khách, nhà cung cấp"], ["#hgo>[data-ht=ret]", "undo-2"], ["#gtl", "tag"]]],
    ["Kho", [["#nav [data-v=kho]", "warehouse", "Kho, mã hàng"], ["#tjump", "package"], ["#hgo>[data-ht=in]", "package-plus"], ["#hgo>[data-ht=rets]", "corner-up-left"], ["#gopen", "inbox"]]],
    ["Sản xuất, vải, nguyên vật liệu", [["#gprod", "factory"], ["#kp [data-cutv]", "scissors", "Hàng cắt giao đi"], ["#gfab", "ruler"], ["#gnvl", "layers"], ["#ginv", "wallet"]]],
    ["Tiền, sổ sách", [["#nav [data-v=tien]", "banknote", "Thu chi"], ["#nav [data-v=baocao]", "chart-column", "Báo cáo"], ["#tov", "landmark"], ["#gks", "book-open"]]],
    ["Chi nhánh, nhân viên", [["#gbr", "store"], ["#nav [data-v=chat]", "message-square", "Bàn giao"], ["#nav [data-v=nhanvien]", "user-cog", "Nhân viên"], ["#gkph", "history"]]],
    ["Trợ giúp, cài đặt", [["#ghelp", "circle-help", "Hướng dẫn sử dụng"], ["#tqbtn", "map-pin", "Chỉ đường từng bước"], ["#mus", "music", "Tiện ích, nghe nhạc"], ["#gear", "settings", "Cài đặt"]]],
  ];
  const O = []; // [chọn, icon, ô thêm hay null, số nhóm]
  let xep = "";
  NHOM.forEach(([t, L], i) => {
    const d = document.createElement("div"); d.className = "gdh nopdf"; d.style.order = (i + 1) * 100; d.innerHTML = `<h2>${t}</h2>`; luoi.append(d); NHOM[i].h = d;
    L.forEach(([s, ic, ten], j) => {
      let b = null; const n = (i + 1) * 100 + j + 1;
      if (ten) { b = document.createElement("button"); b.type = "button"; b.className = "btn g gdo"; b.dataset.gdtap = s; b.style.order = n; b.innerHTML = `<i class="gdi">${G.ic(ic)}</i><span class="hgt">${ten}</span>`; luoi.append(b); }
      else xep += `.gd ${s}{order:${n}!important}`; // hgoTidy của app đặt lại style.order mỗi lần chạy
      O.push([s, ic, b, i]);
    });
  });
  document.head.insertAdjacentHTML("beforeend", `<style id="gdxep">${xep}</style>`);
  luoi.addEventListener("click", (e) => { const b = e.target.closest("[data-gdtap]"); if (!b) return; e.stopPropagation(); G.tap(b.dataset.gdtap); });

  const oKp = (s) => { const b = $(`#kp ${s} b`); return b ? b.textContent.trim() : ""; }, duong = (t) => t && !/^0$/.test(t);
  // Dòng phụ từng ô: [chữ, cần xử lý]
  function phu() {
    const K = D(), t0 = new Date().setHours(0, 0, 0, 0), dem = (f) => K.MV.reduce((n, m) => n + ((m.at || 0) >= t0 && f(m) ? 1 : 0), 0), nay = (n) => (n ? [vn(n) + " phiếu hôm nay"] : null), o = {};
    const dat = (s, f) => { o[s] = thu(f); };
    dat("#hgo>[data-ht=out]", () => nay(dem((m) => m.type === "out")));
    dat("#hgo>[data-ht=in]", () => nay(dem((m) => m.type === "in")));
    dat("#nav [data-v=don]", () => nay(dem((m) => ["out", "in", "ret", "rets"].includes(m.type))));
    dat("#hgo>[data-ht=pick]", () => { const n = K.PK.filter((k) => k.status !== "done").length; return n ? [vn(n) + " chờ duyệt", 1] : null; });
    dat("#nav [data-v=khach]", () => { const n = K.soKhachNo(); return n ? [vn(n) + " khách còn nợ"] : null; });
    dat("#gtl", () => { const n = K.hong(); return n ? [vn(n) + " cái hỏng còn lại"] : null; });
    dat("#nav [data-v=kho]", () => (oKp("[data-kall]") ? [`${oKp("[data-kall]")} mã · ${oKp("[data-kton]")} cái`] : null));
    dat("#tjump", () => { const a = oKp('[data-kf="0"]'), b = oKp("[data-kf=low]"), L = []; if (duong(a)) L.push(a + " mã hết"); if (duong(b)) L.push(b + " sắp hết"); return L.length ? [L.join(", "), 1] : null; });
    dat("#gprod", () => (duong(oKp("[data-mgo]")) ? [oKp("[data-mgo]") + " cái đang làm"] : null));
    dat("#kp [data-cutv]", () => (duong(oKp("[data-cutv]")) ? [oKp("[data-cutv]") + " cái chờ giao", 1] : null));
    dat("#gfab", () => { const n = K.fabL().length, x = K.fabLow().length; return x ? [vn(x) + " màu sắp hết", 1] : n ? [vn(n) + " mã vải"] : null; });
    dat("#gks", () => { const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, c = window.kpRaw("ksclose"); return c && c[k] && c[k].status !== "deleted" ? ["Hôm nay đã chốt"] : ["Hôm nay chưa chốt", 1]; });
    dat("#gbr", () => { const m = $("#kp [data-brv] span").textContent.match(/(\d+) chi nhánh/); return m && +m[1] ? [`${m[1]} chi nhánh · ${oKp("[data-brv]")} cái`] : null; });
    dat("#nav [data-v=chat]", () => { const c = $("#cbadge"); return c && !c.hidden && c.textContent.trim() ? [c.textContent.trim() + " tin mới", 1] : null; });
    return o;
  }
  const tat = (s) => G.tat($(s));
  function veLuoi() {
    const P = D()?.loaded ? phu() : {}, co = {};
    for (const [s, ic, them, i] of O) {
      const goc = $(s), b = them || goc; if (!b) continue;
      if (them) { const x = tat(s); if (b.hidden !== x) b.hidden = x; }
      else if (!$(".gdi", b)) { const e = document.createElement("i"); e.className = "gdi"; e.innerHTML = G.ic(ic); b.prepend(e); }
      if (!G.tat(b)) co[i] = 1;
      if (s === "#gopen") { const h = $(".hgt", b), m = h && h.textContent.match(/^(.*?)\s*\((.*)\)\s*$/); if (m) { h.textContent = m[1]; b.title = m[2]; } } // phần giải thích trong ngoặc đưa vào chú thích
      const p = P[s]; let e = $(".gdp", b);
      if (p) { if (!e) { e = document.createElement("small"); b.append(e); } dat(e, p[0]); const c = "gdp" + (p[1] ? " c" : ""); if (e.className !== c) e.className = c; } else e?.remove();
    }
    NHOM.forEach((n, i) => { if (n.h.hidden === !!co[i]) n.h.hidden = !co[i]; });
  }

  /* ---------- đầu trang, nút nhanh ---------- */
  const dau = document.createElement("div"); dau.id = "gdhd"; dau.className = "nopdf"; dau.innerHTML = "<h1></h1>"; $(".bar", kho).before(dau);
  const nhanh = document.createElement("div"); nhanh.id = "gdnh"; nhanh.className = "nopdf";
  const NUT = [["#v-kho .krow3>[data-pdf]", "file-down", "Xuất PDF", "gdpdf"], ["#knew", "plus", "Tạo mã"], ["#hgo>[data-ht=in]", "package-plus", "", "gdin"], ["#hgo>[data-ht=out]", "shopping-cart", "", "gdchinh"]];
  nhanh.innerHTML = NUT.map(([s, i, t, c = ""]) => `<button type="button" class="btn ${c === "gdchinh" ? "" : "g"} ${c}" data-gdtap="${s}">${G.ic(i)}<span>${t}</span></button>`).join("");
  nhanh.onclick = (e) => { const b = e.target.closest("[data-gdtap]"); if (b) { e.stopPropagation(); G.tap(b.dataset.gdtap); } };
  const rong = matchMedia("(min-width:1024px)");
  function veDau() {
    dat($("h1", dau), G.mode() === "home" ? "Trang chủ" : "Kho");
    if (rong.matches) { if (nhanh.parentElement !== dau) dau.append(nhanh); } else if (nhanh.parentElement !== kho) $("#qhint").after(nhanh);
    [...nhanh.children].forEach((b, i) => { const [s, , t] = NUT[i], x = tat(s); if (b.hidden !== x) b.hidden = x; const n = t || G.ten($(s)); if (b._t !== n) { b._t = n; $("span", b).textContent = n; } });
  }

  /* ---------- bốn số chính ---------- */
  const so = document.createElement("div"); so.id = "gdso"; so.className = "nopdf"; so.hidden = true; $(".krow3", kho)?.prepend(so);
  const SO = [
    ["Doanh thu hôm nay", (K) => (K.pv.reports && K.pv.partners && !tat("#nav [data-v=baocao]") ? revOf(K.MV, new Date().setHours(0, 0, 0, 0), Infinity, K.MP) : null), async () => { if (!await G.tap("#nav [data-v=baocao]")) return; $("#v-baocao [data-rg=rp][data-d='1']")?.click(); }],
    ["Tồn quỹ, tiền đang có", (K) => K.quy(), () => D().moQuy()],
    ["Khách đang nợ", (K) => K.khachNo(), () => D().moKhachNo()],
    ["Shop đang nợ", (K) => K.shopNo(), () => D().moShopNo()],
  ];
  so.onclick = (e) => { const b = e.target.closest("button"); if (b) { e.stopPropagation(); SO[+b.dataset.i][2](); } };
  let ton = 0; // thời gian tính lần trước, để shop nhiều dữ liệu không tính dày
  function veSo() {
    const K = D(); if (!K?.loaded || G.mode() !== "home" || !kho.classList.contains("on")) return;
    const t0 = performance.now(), L = SO.map(([t, f], i) => { const v = thu(() => f(K)); return v == null ? null : [t, K.money(v), i]; }).filter(Boolean); ton = performance.now() - t0;
    const k = L.map((x) => x[2]).join(); if (so._k !== k) { so._k = k; so.innerHTML = L.map(([t, , i]) => `<button type="button" data-i="${i}"><span>${t}</span><b class="money"></b></button>`).join(""); }
    L.forEach(([, v], i) => dat($("b", so.children[i]), v)); if (so.hidden !== !L.length) so.hidden = !L.length;
  }

  /* ---------- thanh việc cần xử lý, lệnh ghim: bỏ emoji, thêm icon ---------- */
  const THANH = { kpbbar: "triangle-alert", kpxpick: "clipboard-list", kpxmain: "store", kpxgiao: "truck", kpxdc: "triangle-alert" };
  const EMO = /^\s*\p{Extended_Pictographic}\uFE0F?\s*/u;
  const gon = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (EMO.test(n.data)) n.data = n.data.replace(EMO, ""); };
  const gan = (e, i) => { if (e && !$(":scope>svg.ic", e)) e.insertAdjacentHTML("beforeend", G.ic(i)); }; // thêm ở cuối: app đọc firstChild; vị trí nhìn thấy do CSS
  const thanh = new MutationObserver(() => thu(veThanh)); // kamy-chuyen.js viết lại cả nút mỗi lần có thay đổi
  function veThanh() {
    for (const id in THANH) { const b = $("#" + id); if (b) { gan(b, THANH[id]); gon(b); if (!b._gd) { b._gd = 1; thanh.observe(b, { childList: true }); } } }
    const p = $("#qpin"); if (p) { $$(".qpl>button", p).forEach((b) => gan(b, "pin")); gon(p); }
    const h = $("#qhint .qhm"); if (h) gon(h);
  }

  /* ---------- màn Kho ---------- */
  const kp = $("#kp"), ds = $("#list");
  kp.insertAdjacentHTML("beforebegin", '<div class="gdkh gdk1 nopdf"><h2>Hàng đang có</h2></div>');
  ds.insertAdjacentHTML("beforebegin", '<div class="gdkh gdk2 nopdf"><h2>Mã hàng</h2><button type="button" class="gdlk" data-gdtap="#kp [data-khot]"></button><button type="button" class="gdlk" data-gdtap="#kp [data-kmat]"></button></div><div id="gdloc" class="nopdf"></div>');
  const dauMa = $(".gdk2", kho), loc = $("#gdloc"), LOC = [["", "Tất cả"], ["0", "Hết hàng"], ["low", "Sắp hết"], ["50", "Dưới 50 cái"], ["100", "Dưới 100 cái"]];
  dauMa.onclick = (e) => { const b = e.target.closest("[data-gdtap]"); if (b) { e.stopPropagation(); G.tap(b.dataset.gdtap); } };
  loc.innerHTML = `<div role="group" aria-label="Lọc mã hàng">${LOC.map(([k, t]) => `<button type="button" data-gdk="${k}">${t} <b></b></button>`).join("")}</div><select class="in" aria-label="Lọc mã hàng">${LOC.map(([k]) => `<option value="${k}"></option>`).join("")}</select>`;
  const chonLoc = (k) => { const n = D().kf(); if (k === n) return; k ? $(`#kp [data-kf="${k}"]`)?.click() : D().boLoc(); };
  loc.onclick = (e) => { const b = e.target.closest("[data-gdk]"); if (b) chonLoc(b.dataset.gdk); }; $("select", loc).onchange = (e) => chonLoc(e.target.value);
  // Bốn số còn lại ở #kp; các ô khác ẩn bằng CSS, bấm hộ từ chỗ mới (Trang chủ, bộ lọc, đầu danh sách, Khu vực sản xuất)
  function veKp() {
    gon(kp); const nay = D()?.kf() ?? "", dem = (k) => (k ? oKp(`[data-kf="${k}"]`) : oKp("[data-kall]"));
    LOC.forEach(([k, t], i) => { const b = $$("button", loc)[i], n = dem(k); dat($("b", b), n); b.setAttribute("aria-pressed", k === nay); dat($$("option", loc)[i], `${t} (${n || 0})`); }); $("select", loc).value = nay;
    [["[data-khot]", "mã bán chạy sắp hết"], ["[data-kmat]", "nguyên vật liệu sắp hết"]].forEach(([s, t], i) => { const b = $$(".gdlk", dauMa)[i], n = oKp(s); b.hidden = !n; dat(b, n ? `Xem ${n} ${t}` : ""); });
  }
  // Mỗi mã: nút sản xuất chuyển (không chép) vào một nút mở ra; app nghe bấm ở #list theo data-* nên vẫn chạy
  const SX = "[data-kq=cret],[data-kq=tret],[data-kq=mret],[data-kq=gret],[data-kq=hret]";
  let moSx = ""; // mã đang mở menu Sản xuất: danh sách vẽ lại (máy khác vừa ghi) thì mở lại
  const maCua = (d) => $("[data-open]", d.closest("article"))?.dataset.open || "";
  function gomMa(a) {
    a.dataset.gd = 1; let q = $(":scope>.kq", a); const kg = $(".kgm", a), di = kg ? $$(".kgmb", kg) : [], ve = q ? $$(SX, q) : [], sua = kg && $("[data-ed]", kg);
    if (!q && (di.length || sua)) { q = document.createElement("div"); q.className = "kq nopdf"; $(".hd", a).after(q); }
    if (di.length || ve.length) {
      const d = document.createElement("details"); d.className = "gdsx"; d.innerHTML = `<summary>Sản xuất${G.ic("chevron-down")}</summary><div></div>`; const o = d.lastChild;
      for (const [t, L] of [["Giao hàng đi", di], ["Nhận hàng về", ve]]) if (L.length) { o.insertAdjacentHTML("beforeend", `<div class="gdnhom">${t}</div>`); L.forEach((b) => { $$("br", b).forEach((x) => x.replaceWith(" ")); o.append(b); }); }
      q.append(d); if (moSx && maCua(d) === moSx) d.open = true;
    }
    if (sua) q.append(sua); if (kg && !kg.children.length) kg.remove(); gon(a);
  }
  function veDs() { const an = /\.kgmb/.test($("#setcss")?.textContent || ""); $$("article.tag", ds).forEach((a) => { if (!a.dataset.gd) gomMa(a); const d = $(".gdsx", a); if (d && d.hidden !== an) d.hidden = an; }); $$(":scope>.note", ds).forEach(gon); } // Cài đặt ẩn Khu vực sản xuất thì ẩn cả nút
  const dong = (tru) => { if (!tru) moSx = ""; $$("details.gdsx[open]", ds).forEach((d) => { if (d !== tru) d.open = false; }); };
  ds.addEventListener("toggle", (e) => { const d = e.target; if (!d.isConnected || !d.matches(".gdsx")) return; const m = maCua(d); if (d.open) moSx = m; else if (moSx === m) moSx = ""; }, true);
  document.addEventListener("click", (e) => dong(e.target.closest?.("details.gdsx")), true);
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const d = $("details.gdsx[open]", ds); if (d) { moSx = ""; d.open = false; $("summary", d).focus(); } });
  new MutationObserver(() => thu(veDs)).observe(ds, { childList: true }); new MutationObserver(() => thu(veKp)).observe(kp, { childList: true });

  /* ---------- Khu vực sản xuất, Tổng quan: các nút trước đây nằm ở màn Kho ---------- */
  const sx = document.createElement("div"); sx.id = "gdsx"; sx.className = "nopdf"; $("#mtop")?.before(sx);
  sx.onclick = (e) => { const b = e.target.closest("[data-gdtap]"); if (b) { e.stopPropagation(); G.tap(b.dataset.gdtap); } };
  const chu = (b, s) => (s ? $(s, b) : b).textContent.replace(/\s*·.*$/, "").replace(/^[\s+＋]+/, "").replace(EMO, "").trim();
  function veSx() {
    const L = [...$$("#kp [data-trk]").map((b) => [`#kp [data-trk=${b.dataset.trk}]`, chu(b, "span"), "eye"]), ...$$("#kp [data-cutv]").map((b) => ["#kp [data-cutv]", chu(b, "span"), "scissors"])];
    const c = $("#kcst"); if (c && !c.hidden) L.push(["#kcst", chu(c), "plus"]);
    const h = L.map(([s, t, i]) => `<button type="button" class="btn g s" data-gdtap="${s}">${G.ic(i)}${G.esc(t)}</button>`).join(""); if (sx._h !== h) { sx._h = h; sx.innerHTML = h; }
  }

  // Theo dõi vải: mã chưa có ảnh dùng icon thay emoji
  function veVai() {
    const w = $("#kptv"); if (!w) return; if (!w._gd) { w._gd = 1; new MutationObserver(() => thu(veVai)).observe(w, { childList: true, subtree: true }); }
    const t = $(".tvh", w); if (t) gon(t); $$(".tvc>div:first-child:not(.gdanh)", w).forEach((d) => { d.className = "gdanh"; d.innerHTML = G.ic("ruler"); });
  }

  /* ---------- vẽ ---------- */
  let cho = 0;
  function hen() { if (!cho) cho = setTimeout(() => { cho = 0; ve(); }, 150); }
  function ve() { thu(veDau); thu(veLuoi); thu(veThanh); thu(veKp); thu(veDs); thu(veSx); thu(veVai); thu(veSo); window.dispatchEvent(new Event("gdve")); }
  const _t = window.hgoTidy; window.hgoTidy = function () { const r = _t?.apply(this, arguments); thu(veLuoi); hen(); return r; };
  addEventListener("gdmode", () => { thu(veDau); hen(); }); rong.addEventListener("change", () => thu(veDau));
  const mo = new MutationObserver(hen); mo.observe(kho, { childList: true }); mo.observe($("#cbadge"), { childList: true, characterData: true, subtree: true, attributes: true }); if ($("#qpin")) mo.observe($("#qpin"), { childList: true, subtree: true });
  // Tiền thu, chi, công nợ đổi mà app không vẽ lại kho: xem lại định kỳ khi đang ở Trang chủ
  (function lap() { setTimeout(() => { if (!document.hidden) thu(veSo); lap(); }, Math.max(2000, ton * 50)); })();
  window.kpTc = { hen, ve, gon, gan, EMO };
  ve();
})();
