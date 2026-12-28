/*
 * Trang chủ và màn Kho của giao diện mới (CR-062), nạp sau kamy-khung.js, chỉ khi KAMY_GD=moi.
 * Trang chủ là danh sách dọc (CR-067): mỗi dòng một việc, dòng phụ, lần gần nhất, số đỏ là số phiếu đang chờ. Dòng mới thì thêm vào dong().
 * Nút gốc của app (#hgo) giữ trong trang nhưng không hiện: quyền, tên, việc bấm vẫn do app lo, dòng chỉ bấm hộ (G.tap). Mục không có dòng thì khai ở KHAC, hiện trong Kho.
 * Số liệu đọc từ dữ liệu của app qua window.KPGD, không có số tiền; lô hàng ở từng nơi do loOf (local/lohang.mjs) chia từ phiếu sản xuất.
 * server.mjs ghép hàm revOf (local/giaodien.mjs), loOf vào đầu file.
 */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.kpGd, kho = $("#v-kho"); if (!G || !kho || !$("#hgo")) return;
  const D = () => window.KPGD, thu = (f, d = null) => { try { return f(); } catch { return d; } };
  const dat = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const oKp = (s) => { const b = $(`#kp ${s} b`); return b ? b.textContent.trim() : ""; }; // số app đã tính ở dải số của Kho
  const vn = (n) => (+n || 0).toLocaleString("vi-VN");

  /* ---------- danh sách Trang chủ ---------- */
  const tat = (s) => G.tat($(s)), NGAY = 864e5, hai = (n) => String(n).padStart(2, "0");
  function gio(at) { // như danh sách tin nhắn: dưới 7 ngày thì đếm, lâu hơn thì ghi ngày
    const x = Date.now() - at, d = new Date(at); if (!at) return "";
    if (x >= -6e4 && x < 7 * NGAY) return x < 6e4 ? "Vừa xong" : x < 36e5 ? Math.floor(x / 6e4) + " phút" : x < NGAY ? Math.floor(x / 36e5) + " giờ" : Math.floor(x / NGAY) + " ngày";
    return hai(d.getDate()) + "/" + hai(d.getMonth() + 1) + (d.getFullYear() === new Date().getFullYear() ? "" : "/" + String(d.getFullYear()).slice(2));
  }
  // Tên theo ảnh khách duyệt; đã đổi tên trong Cài đặt thì theo tên đó
  const GOC = { out: "Bán / Xuất", in: "Nhập hàng", pick: "Phiếu sắp hàng", ret: "Khách trả hàng", rets: "Trả hàng NCC" };
  const tenHt = (t, moi) => { const x = G.ten($(`#hgo>[data-ht=${t}]`)); return x && x !== GOC[t] ? x : moi; };
  const cai = (m) => (m.lines || []).reduce((a, l) => a + (+l.qty || 0), 0), moi = (L) => L.reduce((a, x) => (x && (x.at || 0) > (a?.at || 0) ? x : a), null), lon = (L) => Math.max(0, ...L.map((x) => x.at || 0));
  const NOI = { theu: "nơi in, thêu", may: "nhà may", giat: "nơi giặt", ht: "nơi hoàn thiện" }, IC = { theu: "pencil-line", may: "shirt", giat: "droplet", ht: "circle-check" };
  let nho = {}; // phiếu sản xuất không đổi thì không chia lại lô
  function lo() { const K = D(); if (nho.a !== K.MP || nho.b !== K.MU) nho = { a: K.MP, b: K.MU, L: loOf(K.MP, (u) => u === "CUT" || !!K.MU[u]) }; return nho.L; }
  // [khóa, icon, tên, dòng phụ, lúc, số đỏ, bấm]
  function dong() {
    const K = D(), L = [], them = (co, ...x) => { if (co) L.push(x); }, ht = (t) => !tat(`#hgo>[data-ht=${t}]`), bam = (s) => () => G.tap(s), t0 = new Date().setHours(0, 0, 0, 0);
    const ten = (id) => (K.pv.partners && K.PA[id]?.name) || "", gan = (m) => (m ? "Lần gần nhất: " + [ten(m.partner), vn(cai(m)) + " cái"].filter(Boolean).join(" · ") : "");
    const ban = K.MV.filter((m) => m.type === "out"), nay = ban.filter((m) => (m.at || 0) >= t0);
    them(ht("out"), "out", "shopping-bag", tenHt("out", "Bán hàng"), nay.length ? `Hôm nay ${vn(nay.length)} đơn bán · ${vn(nay.reduce((a, m) => a + cai(m), 0))} cái` : "Hôm nay chưa có đơn bán", moi(ban)?.at, 0, bam("#hgo>[data-ht=out]"));
    if (!tat("#gprod")) {
      const A = lo(), o = (st) => A.filter((x) => K.MU[x.u]?.stage === st), sl = (X) => vn(X.reduce((a, x) => a + x.q, 0)), F = K.flow();
      const cho = K.CO.filter((k) => k.status === "open"), cat = A.filter((x) => x.u === "CUT"), xong = o("ht"), sau = F.includes("may") ? "may" : F[1];
      them(1, "tp", "circle-check", "Nhập hàng thành phẩm", xong.length ? `${vn(xong.length)} phiếu hoàn thiện xong chờ nhập kho (${sl(xong)} cái)` : "Chưa có hàng hoàn thiện chờ nhập kho", lon(xong), xong.length, () => K.nhapTP());
      them(1, "cat", "scissors", K.cdTen("cat"), [cho.length && vn(cho.length) + " phiếu chờ cắt", cat.length && sl(cat) + " cái cắt xong chờ giao"].filter(Boolean).join(" · ") || "Chưa có phiếu chờ cắt", lon([...cho, ...cat]), cho.length, () => (cat.length ? window.kpLo.noi("CUT") : K.coList()));
      for (const st of F) {
        if (st === "cat") continue;
        const X = o(st), c = st === sau ? cat : [], n = new Set(X.map((x) => x.u)).size, noi = NOI[st] || "nơi " + K.cdTen(st).toLowerCase();
        them(1, st, IC[st] || "sparkles", K.cdTen(st), [c.length && `${vn(c.length)} phiếu cắt xong chờ giao (${sl(c)} cái)`, X.length && `${vn(X.length)} phiếu đang ở ${n} ${noi} (${sl(X)} cái)`].filter(Boolean).join(" · ") || "Chưa có hàng ở " + noi, lon([...c, ...X]), c.length + X.length, () => window.kpLo.cd(st));
      }
      them(1, "sx", "factory", "Tổng quan hàng đang sản xuất", [cho.length && vn(cho.length) + " phiếu chờ cắt", A.length && `${vn(A.length)} lô, ${sl(A)} cái đang sản xuất`].filter(Boolean).join(" · ") || "Không có hàng đang sản xuất", lon([...cho, ...A]), cho.length + A.length, bam("#gprod"));
    }
    const mua = (vai) => { const m = moi(K.MMV.filter((x) => x.type === "buy" && !x.ot && x.status !== "deleted" && !!x.fab === vai)); if (!m) return ["", 0]; const l = (m.lines || [])[0] || {}, t = K.MATS[l.mat], n = (m.lines || []).length - 1; return [`Lần gần nhất: ${t?.name || "đã xóa"} · ${(+l.qty || 0).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} ${t?.unit || ""}`.trim() + (n > 0 ? ` và ${n} loại khác` : ""), m.at]; };
    { const [t, a] = mua(false); them(!tat("#gnvl"), "nvl", "cuc-ao", "Nhập NVL", t || "Chưa nhập nguyên vật liệu lần nào", a, 0, bam("#gnvl")); }
    { const [t, a] = mua(true); them(!tat("#gfab"), "vai", "ruler", "Nhập vải", t || "Chưa nhập vải lần nào", a, 0, bam("#gfab")); }
    const nhap = moi(K.MV.filter((m) => m.type === "in" && m.reason !== "prod" && !m.toBr)); // hàng xưởng may về đã có dòng Nhập hàng thành phẩm
    them(ht("in"), "in", "package-plus", tenHt("in", "Nhập hàng"), gan(nhap) || "Chưa nhập hàng lần nào", nhap?.at, 0, bam("#hgo>[data-ht=in]"));
    const sap = K.PK.filter((k) => k.status !== "done"); them(ht("pick"), "pick", "clipboard-list", tenHt("pick", "Phiếu sắp hàng chờ bán"), sap.length ? vn(sap.length) + " phiếu chờ duyệt" : "Không có phiếu chờ bán", lon(sap), sap.length, bam("#hgo>[data-ht=pick]"));
    for (const [t, i, n, k] of [["ret", "undo-2", "Khách trả hàng", "Chưa có khách trả hàng"], ["rets", "corner-up-left", "Trả hàng NCC", "Chưa trả hàng nhà cung cấp"]]) { const m = moi(K.MV.filter((x) => x.type === t)); them(ht(t), t, i, tenHt(t, n), gan(m) || k, m?.at, 0, bam(`#hgo>[data-ht=${t}]`)); }
    { const m = $("#kp [data-brv] span")?.textContent.match(/(\d+) chi nhánh/); them(!tat("#gbr"), "cn", "store", "Chi nhánh cửa hàng", m && +m[1] ? `${m[1]} chi nhánh · ${$("#kp [data-brv] b").textContent.trim()} cái` : "Xem chi nhánh, chuyển hàng", 0, 0, bam("#gbr")); }
    { const C = window.kpLg; if (C?.duoc()) { const [t, a] = C.tom(); them(1, "cong", "calendar", "Chấm công", t ? "Hôm nay " + t : "Hôm nay chưa có ai nghỉ, tăng ca", a, C.moi(), () => C.homNay()); } }
    return L;
  }
  const ds0 = document.createElement("div"); ds0.id = "gdds"; ds0.className = "nopdf"; ds0.setAttribute("role", "group"); ds0.setAttribute("aria-label", "Việc ở cửa hàng, xưởng"); $(".krow3", kho).prepend(ds0);
  let BAM = {};
  ds0.onclick = (e) => { const b = e.target.closest("button"); if (b) { e.stopPropagation(); BAM[b.dataset.r]?.(); } };
  // Nhớ chữ đã đặt ở _t: màn tiếng Anh dịch lại chữ trong trang, so với chữ đang hiện thì hai bên sửa qua lại mãi
  const ghi = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
  function veDong() {
    if (!D()?.loaded || G.mode() !== "home" || !kho.classList.contains("on")) return;
    const L = dong(), k = L.map((x) => x[0]).join(); BAM = {};
    if (ds0._k !== k) { ds0._k = k; ds0.innerHTML = L.map(([r, i]) => `<button type="button" data-r="${r}"><i class="gdtron">${G.ic(i)}</i><b></b><small></small><time></time></button>`).join(""); }
    L.forEach(([r, , ten, phu, at, n, f], i) => {
      const b = ds0.children[i]; BAM[r] = f; ghi($("b", b), ten); ghi($("small", b), phu); ghi($("time", b), gio(at)); b.classList.toggle("viec", n > 0);
      let e = $("em", b); if (n > 0) { if (!e) { e = document.createElement("em"); b.append(e); } ghi(e, n > 999 ? "999+" : String(n)); } else e?.remove();
    });
  }

  /* ---------- mục khác: ở Kho, màn nhỏ (máy tính đã có menu trái) ---------- */
  const KHAC = [["#gtl", "tag"], ["#tjump", "package"], ["#kp [data-cutv]", "scissors", "Hàng cắt giao đi"], ["#ginv", "wallet"], ["#tov", "landmark"], ["#gks", "book-open"], ["#gopen", "inbox"], ["#gkph", "history"]];
  const khac = document.createElement("div"); khac.id = "gdkhac"; khac.className = "nopdf";
  khac.innerHTML = KHAC.map(([s, i, t = ""]) => `<button type="button" data-gdtap="${s}">${G.ic(i)}<span>${t}</span></button>`).join("");
  khac.onclick = (e) => { const b = e.target.closest("[data-gdtap]"); if (b) { e.stopPropagation(); G.tap(b.dataset.gdtap); } };
  $(".krow3", kho).before(khac);
  const veKhac = () => KHAC.forEach(([s, , t], i) => { const b = khac.children[i], x = tat(s); if (b.hidden !== x) b.hidden = x; ghi($("span", b), t || G.ten($(s))); });

  /* ---------- đầu trang, nút nhanh ---------- */
  const dau = document.createElement("div"); dau.id = "gdhd"; dau.className = "nopdf"; dau.innerHTML = "<h1></h1>"; $(".bar", kho).before(dau);
  const nhanh = document.createElement("div"); nhanh.id = "gdnh"; nhanh.className = "nopdf";
  const NUT = [["#v-kho .krow3>[data-pdf]", "file-down", "Xuất PDF", "gdpdf"], ["#v-kho .krow3>[data-xl]", "download", "Xuất Excel", "gdpdf"], ["#knew", "plus", "Tạo mã"], ["#hgo>[data-ht=in]", "package-plus", "", "gdin"], ["#hgo>[data-ht=out]", "shopping-cart", "", "gdchinh"]];
  nhanh.innerHTML = NUT.map(([s, i, t, c = ""]) => `<button type="button" class="btn ${c === "gdchinh" ? "" : "g"} ${c}" data-gdtap="${s}">${G.ic(i)}<span>${t}</span></button>`).join("");
  nhanh.onclick = (e) => { const b = e.target.closest("[data-gdtap]"); if (b) { e.stopPropagation(); G.tap(b.dataset.gdtap); } };
  const rong = matchMedia("(min-width:1024px)");
  function veDau() {
    dat($("h1", dau), G.mode() === "home" ? "Trang chủ" : "Kho");
    if (rong.matches) { if (nhanh.parentElement !== dau) dau.append(nhanh); } else if (nhanh.parentElement !== kho) $("#qhint").after(nhanh);
    [...nhanh.children].forEach((b, i) => { const [s, , t] = NUT[i], x = tat(s); if (b.hidden !== x) b.hidden = x; const n = t || G.ten($(s)); if (b._t !== n) { b._t = n; $("span", b).textContent = n; } });
  }

  /* ---------- bốn số chính ---------- */
  const so = document.createElement("div"); so.id = "gdso"; so.className = "nopdf"; so.hidden = true; $("#v-baocao>.row")?.after(so); // đầu màn Báo cáo (CR-067), Trang chủ không có số tiền
  const SO = [
    ["Doanh thu hôm nay", (K) => (K.pv.reports && K.pv.partners && !tat("#nav [data-v=baocao]") ? revOf(K.MV, new Date().setHours(0, 0, 0, 0), Infinity, K.MP) : null), async () => { if (!await G.tap("#nav [data-v=baocao]")) return; $("#v-baocao [data-rg=rp][data-d='1']")?.click(); }],
    ["Tồn quỹ, tiền đang có", (K) => K.quy(), () => D().moQuy()],
    ["Khách đang nợ", (K) => K.khachNo(), () => D().moKhachNo()],
    ["Shop đang nợ", (K) => K.shopNo(), () => D().moShopNo()],
  ];
  so.onclick = (e) => { const b = e.target.closest("button"); if (b) { e.stopPropagation(); SO[+b.dataset.i][2](); } };
  let ton = 0; // thời gian tính lần trước, để shop nhiều dữ liệu không tính dày
  function veSo() {
    const K = D(); if (!K?.loaded || !$("#v-baocao").classList.contains("on")) return;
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
  // Mỗi mã chỉ còn Bán / Xuất, Nhập hàng, Sửa (CR-066): Sửa chuyển xuống cùng hàng, các nút khác của app ẩn bằng CSS (kho.css)
  function gomMa(a) {
    a.dataset.gd = 1; const sua = $(".kgm [data-ed]", a); let q = $(":scope>.kq", a);
    if (sua) { if (!q) { q = document.createElement("div"); q.className = "kq nopdf"; $(".hd", a).after(q); } q.append(sua); }
    gon(a);
  }
  const veDs = () => { $$("article.tag:not([data-gd])", ds).forEach(gomMa); $$(":scope>.note", ds).forEach(gon); };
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
  function ve() { thu(veDau); thu(veDong); thu(veKhac); thu(veThanh); thu(veKp); thu(veDs); thu(veSx); thu(veVai); thu(veSo); window.dispatchEvent(new Event("gdve")); }
  const _t = window.hgoTidy; window.hgoTidy = function () { const r = _t?.apply(this, arguments); hen(); return r; };
  addEventListener("gdmode", () => { thu(veDau); hen(); }); rong.addEventListener("change", () => thu(veDau));
  const mo = new MutationObserver(hen); mo.observe(kho, { childList: true }); mo.observe($("#hgo"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); /* đổi quyền thì nút gốc hiện, ẩn */ mo.observe($("#cbadge"), { childList: true, characterData: true, subtree: true, attributes: true }); if ($("#qpin")) mo.observe($("#qpin"), { childList: true, subtree: true });
  if ($("#v-baocao")) new MutationObserver(() => thu(veSo)).observe($("#v-baocao"), { attributes: true, attributeFilter: ["class"] });
  // Phiếu sản xuất, vải, thu chi đổi mà app không vẽ lại kho; giờ, ngày trên từng dòng: xem lại định kỳ phần đang mở
  (function lap() { setTimeout(() => { if (!document.hidden) { thu(veSo); thu(veDong); } lap(); }, Math.max(2000, ton * 50)); })();
  window.kpTc = { hen, ve, gon, gan, EMO };
  ve();
})();
