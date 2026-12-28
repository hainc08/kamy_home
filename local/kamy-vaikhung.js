/*
 * Khung giao diện mới của phần Bán vải (CR-062): menu trái, thanh dưới, tấm Lập phiếu và Thêm, giống kamy-khung.js của app chính.
 * Mục mới chỉ bấm hộ nút gốc của app (hiện, ẩn theo quyền của nút gốc). server ghép `const ICON = {…}` vào đầu file. Chỉ nạp khi KAMY_GD=moi.
 */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nav = $("#nav"), dau = $("header"); if (!nav || !dau) return;
  const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const cur = () => ($("main>section.on")?.id || "v-kho").slice(2), rong = matchMedia("(min-width:1024px)");
  window.kpGd = { ic, esc };

  const CHINH = { kho: ["house", "Kho vải"], don: ["receipt", "Phiếu"], khach: ["users", 'Khách<span class="gdd">, công nợ</span>'], thuchi: ["banknote", "Thu chi"], baocao: ["chart-column", "Báo cáo"], bangiao: ["message-square", "Bàn giao"], nhanvien: ["user-cog", "Tài khoản"] };
  // [nút gốc, icon, tên, nút quyết định hiện ẩn (khi khác nút gốc), việc làm thay cho bấm nút gốc]. Đổi loại phiếu nhập đi qua doiNhap của app: đang soạn dở thì hỏi
  const NHOM = {
    phieu: ["Nhập, bán vải", "shopping-cart", [["[data-go=ban]", "scissors", "Bán vải"], ["[data-go=nhap]", "package-plus", "Nhập vải", "", () => vaoNhap(() => $("#nmode [data-m=in]").hidden || KVGD.nhap("in"))], ["#hq [data-q=ret]", "undo-2", "Khách trả lại", "", () => vaoNhap(() => KVGD.nhap("ret"))], ["#hq [data-q=rs]", "corner-up-left", "Trả vải lỗi NCC"], ["#npob", "clipboard-list", "Đơn đặt hàng NCC", "#nmode [data-m=in]", () => vaoNhap(() => KVGD.po())]]],
    so: ["Chi nhánh, sổ sách", "store", [["#hbr", "store", "Chi nhánh cửa hàng"], ["#glg", "calendar", "Chấm công, lương"], ["#hq [data-q=close]", "lock", "Chốt sổ"], ["#fob", "inbox", "Số dư kỳ trước"], ["#fkk", "clipboard-list", "Kiểm kê"]]],
  };
  const vaoNhap = (f) => { $("[data-go=nhap]").click(); f(); };
  const THU_TU = ["kho", "phieu", "don", "khach", "thuchi", "baocao", "so", "bangiao", "nhanvien"];
  const TIEN_ICH = [["#help", "circle-help", "Hướng dẫn sử dụng"], ["#apps", "grid-2x2", "Ứng dụng nhanh"], ["#mus", "music", "Nghe nhạc, trò chuyện AI"]];
  const nut = (o, i, t, cls = "") => `<button type="button" class="gdnav ${cls}" ${o}>${i ? ic(i) : ""}<span class="gdt">${t}</span></button>`;

  nav.setAttribute("aria-label", "Menu chính");
  const manh = document.createDocumentFragment(), them = (h) => { const t = document.createElement("template"); t.innerHTML = h; manh.append(t.content); };
  them('<div class="gdlogo">Kamy vải</div>');
  for (const k of THU_TU) {
    if (k === "khach") them(nut('data-gdm="lap" aria-haspopup="dialog"', "plus", "Lập phiếu", "gdmb"));
    if (CHINH[k]) {
      const b = $(`[data-v="${k}"]`, nav), so = $(".nbd", b); b.innerHTML = `${ic(CHINH[k][0])}<span class="gdt">${CHINH[k][1]}</span>`; if (so) b.append(so); b.classList.add("gdnav"); manh.append(b);
    } else {
      const [t, i, L] = NHOM[k];
      them(`<button type="button" class="gdnav gdgrp" data-gdg="${k}" aria-expanded="${k === "phieu"}">${ic(i)}<span class="gdt">${t}</span>${ic("chevron-down", "gdxoay")}</button><div class="gdsub" id="gdsub-${k}">${L.map((x, j) => nut(`data-gdtap="${k}.${j}"`, "", x[2], "gdcon")).join("")}</div>`);
    }
  }
  them(nut('data-gdm="them" aria-haspopup="dialog"', "menu", "Thêm", "gdmb"));
  nav.append(manh);

  /* ---------- thanh đầu ---------- */
  const tenMan = document.createElement("div"); tenMan.id = "gdten"; $("h1", dau).after(tenMan);
  for (const [s, i] of [["#gear", "settings"], ["#help", "circle-help"], ["#apps", "grid-2x2"], ["#mus", "music"]]) { const b = $(s); if (b) b.innerHTML = ic(i); }
  const thanh = $("#brbar"), noi = () => { const o = rong.matches ? dau : document.body; if (thanh && thanh.parentElement !== o) rong.matches ? tenMan.after(thanh) : dau.after(thanh); };

  /* ---------- bấm ---------- */
  const goc = (k) => { const [g, j] = k.split("."); return NHOM[g][2][+j]; };
  function tap(k) {
    const [s, , , q, lam] = goc(k), b = $(s); if (!b || $(q || s)?.hidden) return;
    $('[data-v="kho"]', nav).click(); // app đóng bảng đang mở như khi bấm menu
    lam ? lam() : b.click();
  }
  // Bảng đang nhập dở mà bấm menu: hỏi như khi bấm ra ngoài bảng
  addEventListener("click", (e) => {
    const b = e.target.closest?.("#nav button:not([data-gdg],[data-gdm])"), K = window.KVGD; if (!b || !K?.dirty()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    K.ask("Bạn đang nhập dở, chuyển màn thì những gì chưa lưu sẽ mất. Chuyển không?", "Chuyển").then((ok) => { if (ok) { K.bo(); b.click(); } });
  }, true);
  addEventListener("click", (e) => {
    const b = e.target.closest?.("#nav :is([data-gdg],[data-gdm],[data-gdtap])"); if (!b) return;
    e.stopImmediatePropagation(); const d = b.dataset;
    if (d.gdm) return moTam(d.gdm, b);
    if (d.gdtap) return tap(d.gdtap);
    b.dataset.tay = 1; b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true");
  }, true);

  /* ---------- tấm Lập phiếu, Thêm ---------- */
  let dongTam = null;
  function moTam(k, tu) {
    dongTam?.();
    const B = $$("button", nav), muc = (b) => (b.hidden ? "" : `<button type="button" class="gdmuc" data-gdn="${B.indexOf(b)}">${ic(b._ic || "menu")}<span class="gdt">${esc($(".gdt", b).textContent)}</span></button>`);
    const nhom = (g) => $$(`#gdsub-${g} button`).map(muc).join("");
    const h = k === "lap" ? nhom("phieu") : ["thuchi", "baocao", "bangiao", "nhanvien"].map((v) => muc($(`[data-v="${v}"]`, nav))).join("") + (nhom("so") && `<div class="gdnhom">${NHOM.so[0]}</div>${nhom("so")}`)
      + `<div class="gdnhom">Trợ giúp, tiện ích</div>` + TIEN_ICH.filter(([s]) => $(s) && !$(s).hidden).map(([s, i, t]) => `<button type="button" class="gdmuc" data-gdn data-gdtien="${s}">${ic(i)}<span class="gdt">${t}</span></button>`).join("");
    const ten = k === "lap" ? "Lập phiếu" : "Thêm", t = document.createElement("div"); t.id = "gdtam";
    t.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${ten}"><div class="gdtieu"><b>${ten}</b><button type="button" class="gdnut" data-gdx aria-label="Đóng">${ic("x")}</button></div>${h}</div>`;
    const phim = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); return dongTam(); }
      if (e.key !== "Tab") return;
      const L = $$("button", t), i = L.indexOf(document.activeElement), j = e.shiftKey ? i - 1 : i + 1;
      if (j < 0 || j >= L.length) { e.preventDefault(); L[j < 0 ? L.length - 1 : 0].focus(); }
    };
    dongTam = (tra = true) => { t.remove(); document.removeEventListener("keydown", phim, true); dongTam = null; if (tra) tu.focus(); };
    t.addEventListener("click", (e) => {
      if (e.target === t || e.target.closest("[data-gdx]")) return dongTam();
      const b = e.target.closest("[data-gdn]"); if (!b) return; const s = b.dataset.gdtien, g = s ? $(s) : B[+b.dataset.gdn];
      e.stopPropagation(); dongTam(false); g?.click();
    });
    document.addEventListener("keydown", phim, true); document.body.append(t); $("button", t).focus();
  }

  /* ---------- theo app: hiện, ẩn, mục đang mở ---------- */
  function dangMo() {
    const v = cur();
    if (v === "ban") return $('[data-gdtap="phieu.0"]', nav);
    if (v === "nhap") return $(`[data-gdtap="phieu.${$("#v-nhap").dataset.m === "ret" ? 2 : 1}"]`, nav);
    return $(`[data-v="${v}"]`, nav);
  }
  let cho = 0; const hen = () => { cho ||= setTimeout(() => { cho = 0; sync(); }, 30); };
  function sync() {
    noi();
    for (const [g, [, i, L]] of Object.entries(NHOM)) {
      let co = 0;
      L.forEach(([s, bt, , q], j) => { const b = $(`#gdsub-${g}`).children[j], x = !$(s) || !!$(q || s)?.hidden; b._ic = bt; if (b.hidden !== x) b.hidden = x; if (!x) co++; });
      const n = $(`[data-gdg="${g}"]`, nav); if (n.hidden !== !co) n.hidden = !co; n._ic = i;
    }
    for (const k in CHINH) $(`[data-v="${k}"]`, nav)._ic = CHINH[k][0];
    const m = dangMo(), lap = $('[data-gdm="lap"]', nav); lap.hidden = $('[data-gdg="phieu"]', nav).hidden;
    $$("button", nav).forEach((b) => (b === m ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
    const nh = m?.closest(".gdsub"); if (nh) { const n = nh.previousElementSibling; if (!n.dataset.tay || n._m !== m) n.setAttribute("aria-expanded", "true"); n._m = m; }
    $$("button", nav).forEach((b) => b.classList.toggle("gdday", b === lap || /^(kho|don|khach)$/.test(b.dataset.v || "") || b.dataset.gdm === "them"));
    lap.classList.toggle("gdcur", !!nh);
    $('[data-gdm="them"]', nav).classList.toggle("gdtin", $$('[data-v="bangiao"] .nbd *', nav).some((x) => !x.hidden && x.textContent.trim()));
    const t = m ? $(".gdt", m).textContent : ""; if (tenMan.textContent !== t) tenMan.textContent = t;
  }
  const theo = new MutationObserver(hen), an = { attributes: true, attributeFilter: ["hidden", "class", "data-m"] };
  $$("main>section").forEach((s) => theo.observe(s, an));
  for (const s of [...Object.values(NHOM).flatMap(([, , L]) => L.flatMap((x) => [x[0], x[3] || x[0]])), ...Object.keys(CHINH).map((k) => `#nav [data-v="${k}"]`)]) { const b = $(s); if (b) theo.observe(b, { attributes: true, attributeFilter: ["hidden"] }); }
  const nb = $('[data-v="bangiao"]', nav); if (nb) theo.observe(nb, { childList: true, subtree: true, characterData: true });
  rong.addEventListener("change", () => { dongTam?.(false); sync(); });
  sync();
})();
