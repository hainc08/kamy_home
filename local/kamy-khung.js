/*
 * Khung giao diện mới (CR-062): menu trái (từ 1024px), thanh dưới tám mục (nhỏ hơn, CR-067), hai chế độ Trang chủ và Kho của màn v-kho.
 * Không thay nút nào của app: mục mới chỉ bấm hộ nút gốc (#nav [data-v], #hgo > .btn), hiện, ẩn và tên theo nút gốc,
 * nên phân quyền, đổi tên mục, ẩn mục trong Cài đặt, hỏi trước khi bỏ phiếu dở vẫn do app quyết.
 * server.mjs ghép `const ICON = {…}` vào đầu file. Chỉ nạp khi KAMY_GD=moi.
 */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nav = $("#nav"), kho = $("#v-kho"), dau = $("header"); if (!nav || !kho || !dau) return;
  const A = () => window.KPAPP, N = () => window.KPTN;
  const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
  if (window.KPCUT) { window.kpGd = { ic }; return; } // màn cắt của Nhân viên cắt: chỉ dùng icon, không có menu
  const on = (id) => !!$(id)?.classList.contains("on");
  const cur = () => ($("main>section.on")?.id || "v-kho").slice(2);
  const rong = matchMedia("(min-width:1024px)");
  const an = (b) => !b || b.hidden || getComputedStyle(b).display === "none";
  const dat = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };

  /* ---------- mục menu ---------- */
  // Nút của app: [data-v, icon, chữ]. Chữ khác bản cũ thì theo mockup đã duyệt.
  const CHINH = { kho: ["warehouse", "Kho"], don: ["receipt", "Đơn hàng"], khach: ["users", "Khách, nhà cung cấp"], tien: ["banknote", "Thu chi"], baocao: ["chart-column", "Báo cáo"], chat: ["message-square", "Bàn giao"], nhanvien: ["user-cog", "Nhân viên"] };
  // Mục bấm hộ nút ở trang chủ: [nút gốc, icon]
  const NHOM = {
    phieu: ["Bán, nhập hàng", "shopping-cart", [["#hgo [data-ht=out]", "shopping-cart"], ["#hgo [data-ht=in]", "package-plus"], ["#hgo [data-ht=pick]", "clipboard-list"], ["#hgo [data-ht=ret]", "undo-2"], ["#hgo [data-ht=rets]", "corner-up-left"], ["#gtl", "tag"], ["#tjump", "package"]]],
    sx: ["Sản xuất, vải, NVL", "factory", [["#gprod", "factory"], ["#gnvl", "layers"], ["#gfab", "ruler"], ["#ginv", "wallet"]]],
    so: ["Chi nhánh, sổ sách", "store", [["#tov", "landmark"], ["#gks", "book-open"], ["#gbr", "store"], ["#glg", "calendar"], ["#gopen", "inbox"], ["#gkph", "history"]]],
  };
  const THU_TU = ["home", "kho", "phieu", "sx", "don", "khach", "tien", "baocao", "so", "chat", "nhanvien"];
  const NGAN = { khach: "Khách" }; // tên ngắn ở thanh dưới; thứ tự ở thanh dưới đặt trong khung.css
  // Tên mục lấy từ nút gốc (Cài đặt đổi được), bỏ phần giải thích trong ngoặc và mũi tên
  const ten = (b) => (b ? ($(".hgt", b) || $("span", b) || b).textContent.replace(/\s*\(.*\)\s*$/, "").replace(/\s*[↓›]\s*$/, "").trim() : "");
  const nut = (o, i, t, cls = "") => `<button type="button" class="gdnav ${cls}" ${o}>${i ? ic(i) : ""}<span class="gdt">${t}</span></button>`;

  nav.setAttribute("aria-label", "Menu chính");
  const manh = document.createDocumentFragment(), them = (h) => { const t = document.createElement("template"); t.innerHTML = h; manh.append(t.content); };
  them('<div class="gdlogo"></div>');
  for (const k of THU_TU) {
    if (k === "home") them(nut('data-gdm="home"', "house", "Trang chủ"));
    else if (CHINH[k]) {
      const b = $(`[data-v="${k}"]`, nav), so = $("#cbadge", b); b.innerHTML = `${ic(CHINH[k][0])}<span class="gdt">${CHINH[k][1]}</span>`; b.classList.add("gdnav"); if (so) b.append(so); manh.append(b);
    } else {
      const [t, i, L] = NHOM[k];
      them(`<button type="button" class="gdnav gdgrp" data-gdg="${k}" aria-expanded="${k === "phieu"}">${ic(i)}<span class="gdt">${t}</span>${ic("chevron-down", "gdxoay")}</button><div class="gdsub" id="gdsub-${k}">${L.map(([s]) => nut(`data-gdtap="${s}"`, "", "", "gdcon")).join("")}</div>`);
    }
  }
  nav.append(manh);
  $('[data-v="phieu"]', nav)?.classList.add("gdan"); // Trang chủ và menu trái thay nút này; giữ lại vì app còn dùng

  /* ---------- thanh đầu ---------- */
  const tenMan = document.createElement("div"); tenMan.id = "gdten"; $("#back").after(tenMan);
  // Tìm kiếm (gõ ngay trên thanh, kamy-tim.js) và dấu + (tạo mã hàng): điện thoại chỉ hiện ở thanh xanh của Trang chủ, máy tính hiện ở mọi màn (CR-066)
  tenMan.insertAdjacentHTML("afterend", `<button type="button" id="gdtim" class="ib" aria-label="Tìm kiếm" title="Tìm kiếm">${ic("search")}<span>Tìm kiếm</span></button><button type="button" id="gdqr" class="ib" aria-label="Quét mã QR" title="Quét mã QR">${ic("scan-qr-code")}</button><button type="button" id="gdma" class="ib" aria-label="Tạo mã hàng mới" title="Tạo mã hàng mới">${ic("plus")}</button>`);
  const ma = $("#gdma");
  // Mở trò chuyện AI từ Tìm kiếm thì chỉ còn khung hỏi; đóng lại thì màn Tiện ích trở về như cũ
  const tien = $("#v-nhac"), tieu = () => $(".mushd h2", tien);
  const hoiAI = (t) => { if (!window.musOpen) return; window.musOpen("chat"); tien.classList.add("gdtk"); if (tieu()) tieu().textContent = "Trò chuyện AI"; $("#mci").value = t || ""; if (t) window.mcSend(); else $("#mci").focus(); };
  if (tien) new MutationObserver(() => { if (tien.matches(".gdtk:not(.musov)")) { tien.classList.remove("gdtk"); if (tieu()) tieu().textContent = "Tiện ích"; } }).observe(tien, { attributes: true, attributeFilter: ["class"] });
  ma.onclick = () => void tap("#knew");
  const ve = (id, i) => { const b = $(id); if (b && !b.dataset.gd) { b.dataset.gd = 1; const s = $("span", b); if (id === "#back") $("svg", b).outerHTML = ic(i); else b.innerHTML = ic(i); if (id === "#mus") { b.title = "Ứng dụng hay dùng, nghe nhạc"; b.setAttribute("aria-label", b.title); } if (s && id === "#back") b.append(s); } };
  const dauNut = () => [["#back", "arrow-left"], ["#gear", "settings"], ["#ghelp", "book-help"], ["#mus", "grid-2x2"], ["#tqbtn", "circle-help"]].forEach(([a, b]) => ve(a, b));
  // Nơi làm việc: máy tính ở thanh đầu, điện thoại ở đầu trang
  const noi = () => { const w = $("#cnwork"); if (!w) return; const o = rong.matches ? dau : kho; if (w.parentElement !== o) o === dau ? tenMan.after(w) : o.prepend(w); };

  /* ---------- bấm ---------- */
  // Rời màn đang mở như menu của app: đang làm dở thì hỏi một lần, ở lại thì trả false
  async function roi() {
    if (!A()) return false;
    if (!await A().leaveOk("Chuyển trang")) return false;
    if (on("#ov")) A().close();
    return true;
  }
  async function tap(sel) {
    const b = $(sel); if (tat(b) || !await roi()) return false;
    if (sel === "#tjump" && cur() !== "kho") N().show("kho");
    b.click(); return true;
  }
  async function di(m) { // Trang chủ, Kho
    if (cur() !== "kho" || on("#ov")) { if (!await roi()) return; N().show("kho"); }
    if (m === "home" && mode() === "kho") window.KPGD?.xoaTim(); // về Trang chủ thì bỏ chữ tìm và bộ lọc của Kho, không thì lần vẽ sau lại nhảy sang Kho
    mode(m); scrollTo(0, 0);
  }
  // Mở nhóm chưa rời màn nào: bắt ở window để màn Nhân viên (nghe mọi nút của #nav) không hỏi bỏ phần đang sửa
  addEventListener("click", (e) => {
    const b = e.target.closest?.("#nav [data-gdg]"); if (!b) return;
    e.stopImmediatePropagation();
    b.dataset.tay = 1; b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true");
  }, true);
  nav.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (!d.gdm && !d.gdg && !d.gdtap && d.v !== "kho") return; // nút của app: để app xử lý
    e.stopImmediatePropagation();
    if (d.gdtap) return void tap(d.gdtap);
    di(d.gdm === "home" ? "home" : "kho");
  }, true);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // Số đếm cạnh mục: tin bàn giao chưa đọc, phiếu sắp hàng chờ duyệt (đọc từ chỗ app và kamy-chuyen.js đã đếm)
  function so(b) {
    if (b.dataset.v === "chat") { const x = $("#cbadge"); return x && !x.hidden ? x.textContent.trim() : ""; }
    if (b.dataset.gdtap === "#hgo [data-ht=pick]") return ($("#kpxpick")?.textContent.match(/\d+/) || [""])[0];
    return "";
  }

  /* ---------- hai chế độ của màn kho ---------- */
  // home: việc cần xử lý, danh sách việc. kho: ô gõ mã và lệnh, mục khác, số tồn, danh sách mã, chi tiết tồn. Bỏ thuộc tính data-gd thì hiện cả hai (bộ test cũ dùng).
  function mode(m) {
    if (m && kho.dataset.gd && kho.dataset.gd !== m) { kho.dataset.gd = m; sync(); dispatchEvent(new Event("gdmode")); }
    return kho.dataset.gd || "home";
  }
  // Gọi đầu mỗi lần app vẽ kho: đang tìm, đang lọc, hay máy vừa đưa chữ vào ô gõ thì phải thấy ô đó và danh sách
  function veKho() {
    window.kpTc?.hen(); if (!kho.dataset.gd || mode() === "kho") return;
    if (window.KPGD?.kf() || $("#q").value.trim()) mode("kho");
  }
  const O_HOME = "#gdds,#gdluoi,#gdso2,#gddb,#kpxpick,#kpbbar", O_KHO = "#kp,#list,#tonw,#kptv,#gdbao,.bar,#qpin,#qhint,#gdkhac";
  // Chuyển sang chế độ có phần tử đó. Trả phần tử nếu nó là nút ẩn vẫn bấm hộ được, không thì null (người gọi tự đợi nó hiện)
  function reveal(sel) {
    let e = null; try { e = $$(sel).find((x) => !x.hidden) || null; } catch {} if (!e) return null;
    if (e.closest("#kstg,#kcst,#knew,#nav") || (e.closest("#hgo") && !tat(e))) return e; // nút trong #hgo giữ trong trang, không hiện ra
    const m = e.closest(O_HOME) ? "home" : e.closest(O_KHO) ? "kho" : ""; if (m) mode(m);
    return null;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("#tjump")) mode("kho");
    // Hết màn đã đi qua thì nút Quay lại về trang chủ
    if (e.target.closest?.("#back") && !on("#ov") && !on("#ov2") && !on("#iv") && !window.KPGD?.navs()) mode("home");
  }, true);

  /* ---------- theo app: hiện, ẩn, tên, mục đang mở ---------- */
  function dangMo() {
    const v = cur();
    if (v === "kho") return $(`[data-gdm="home"]`, nav) && mode() === "home" ? $('[data-gdm="home"]', nav) : $('[data-v="kho"]', nav);
    if (v === "them") return $('[data-v="kho"]', nav);
    if (v !== "phieu") return $(`[data-v="${v}"]`, nav);
    const pt = $("#v-phieu").dataset.pt, s = pt === "prod" ? "#gprod" : pt === "inv" ? "#ginv" : `#hgo [data-ht=${pt}]`;
    return $$("[data-gdtap]", nav).find((b) => b.dataset.gdtap === s);
  }
  let cho = 0;
  const hen = () => { if (!cho) cho = setTimeout(() => { cho = 0; sync(); }, 30); };
  function sync() {
    dauNut(); noi();
    const cnb = document.body.classList; dau.classList.toggle("gdhome", cnb.contains("bronly") ? cnb.contains("cnhome") : cur() === "kho" && mode() === "home" && !on("#ov"));
    const kma = tat($("#knew")); if (ma.hidden !== kma) ma.hidden = kma;
    const logo = $(".gdlogo", nav), h1 = $("h1", dau); if (logo.innerHTML !== h1.innerHTML) logo.innerHTML = h1.innerHTML;
    for (const [g, [, , L]] of Object.entries(NHOM)) {
      let co = 0;
      L.forEach(([s, i], j) => {
        const b = $(`#gdsub-${g}`).children[j], goc = $(s), x = an(goc); b._ic = i;
        if (b.hidden !== x) b.hidden = x; if (!x) co++;
        const t = ten(goc); if (t && b._ten !== t) { b._ten = t; dat($(".gdt", b), t); }
        const n = so(b); let d = $(".gddem", b); if (n && !d) { d = document.createElement("b"); d.className = "gddem"; b.append(d); } if (d) { dat(d, n); d.hidden = !n; }
      });
      const n = $(`[data-gdg="${g}"]`, nav); n.hidden = !co; n._ic = NHOM[g][1];
    }
    for (const k in CHINH) $(`[data-v="${k}"]`, nav)._ic = CHINH[k][0];
    const m = dangMo();
    $$("button", nav).forEach((b) => (b === m ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
    const nh = m?.closest(".gdsub"); if (nh) { const n = nh.previousElementSibling; if (!n.dataset.tay || n._m !== m) n.setAttribute("aria-expanded", "true"); n._m = m; }
    // thanh dưới
    const D = [$('[data-gdm="home"]', nav), ...Object.keys(CHINH).map((v) => $(`[data-v="${v}"]`, nav)).filter((b) => !b.hidden && !biAn(b))];
    $$(":scope>button", nav).forEach((b) => b.classList.toggle("gdday", D.includes(b)));
    for (const v in NGAN) { const b = $(`[data-v="${v}"]`, nav), t = rong.matches ? CHINH[v][1] : NGAN[v]; if (b._t !== t) { b._t = t; dat($(".gdt", b), t); } }
    const t = m ? $(".gdt", m).textContent : ($("main>section.on h2")?.textContent || "").trim(); dat(tenMan, cur() === "them" ? "Mã hàng" : t);
  }
  // Cài đặt ẩn mục bằng CSS (#setcss) nên phải đọc luật, không đọc display (thanh dưới cũng ẩn bằng display)
  const biAn = (b) => !!b.dataset.v && ($("#setcss")?.textContent || "").includes(`#nav button[data-v="${b.dataset.v}"]`);

  // Nút gốc không dùng được với người này: không có, bị ẩn theo quyền, bị ẩn trong Cài đặt. Nút ẩn chỉ vì giao diện mới đổi chỗ thì vẫn bấm hộ được
  const tat = (b) => !b || b.hidden || biAn(b) || (!!b.closest("#hgo") && getComputedStyle(b).display === "none");

  const theo = new MutationObserver(hen);
  $$("main>section").forEach((s) => theo.observe(s, { attributes: true, attributeFilter: ["class", "data-pt"] }));
  theo.observe($("#hgo"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
  $$("[data-v]", nav).forEach((b) => theo.observe(b, { attributes: true, attributeFilter: ["hidden"] }));
  theo.observe($("#ov"), { attributes: true, attributeFilter: ["class"] }); if ($("#knew")) theo.observe($("#knew"), { attributes: true, attributeFilter: ["hidden"] });
  theo.observe($("#cbadge"), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  theo.observe(document.head, { childList: true }); theo.observe(kho, { childList: true }); theo.observe(dau, { childList: true });
  new MutationObserver(() => { const s = $("#setcss"); if (s && !s._gd) { s._gd = 1; theo.observe(s, { childList: true, characterData: true, subtree: true }); } }).observe(document.head, { childList: true });
  rong.addEventListener("change", hen);

  window.kpGd = { ic, hoiAI, tap, mode, reveal, veKho, sync, esc, tat, ten };
  kho.dataset.gd = "home"; sync(); setTimeout(sync, 1600);
})();
