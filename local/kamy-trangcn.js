/*
 * Trang chủ của cửa hàng chi nhánh, giống Trang chủ cửa hàng chính (CR-116, mục 81). Nạp sau kamy-danhba.js, chỉ khi giao diện mới bật.
 * Dưới 1024px là danh sách #cnds, từ 1024px là lưới #cnluoi kèm bốn số #cnso; dưới cùng là Danh bạ #cndb của chi nhánh. Hàng hóa tách sang mục Kho (BRT "kho").
 * Nút gốc của app ([data-cnact] trong #brw) giữ trong trang nhưng không hiện: quyền, việc bấm vẫn do app lo, dòng chỉ bấm hộ. Loại phiếu chi nhánh mới thì thêm vào PH.
 * kamy-chinhanh.js gọi window.kpTcn: tach() có tách màn không, ve() vẽ Trang chủ. Tài khoản chi nhánh trên máy tính có menu trái #cnmenu.
 * Không ghi dữ liệu. Bỏ data-gd của #v-kho (bộ test cũ) thì chi nhánh về màn gộp như trước.
 */
(function () {
  "use strict";
  const G = window.kpGd, kho = document.getElementById("v-kho"); if (!G || !kho || window.KPCUT) return;
  const $ = (s, r = document) => r.querySelector(s), g = (f, d) => { try { return f(); } catch { return d; } };
  const A = () => window.KPAPP, C = () => window.KPCNA, D = () => window.KPGD.db, R = (k) => !!g(() => A().R(k), false), h = G.esc, vn = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const rong = matchMedia("(min-width:1024px)"), tach = () => !!kho.dataset.gd, nv = () => g(() => A().myBr(), "") || "";
  const hai = (n) => String(n).padStart(2, "0"), cai = (m) => (m.lines || []).reduce((a, l) => a + (+l.qty || 0), 0), moi = (L) => L.reduce((a, x) => ((x.at || 0) > (a?.at || 0) ? x : a), null);
  function gio(at) { const x = Date.now() - at, d = new Date(at); if (!at) return ""; if (x < 6048e5) return x < 6e4 ? "Vừa xong" : x < 36e5 ? Math.floor(x / 6e4) + " phút" : x < 864e5 ? Math.floor(x / 36e5) + " giờ" : Math.floor(x / 864e5) + " ngày"; return hai(d.getDate()) + "/" + hai(d.getMonth() + 1); }

  /* ---------- từng dòng ---------- */
  // Loại phiếu: [icon, tên, chữ khi chưa có phiếu]
  const PH = { out: ["shopping-cart", "Bán hàng", "Hôm nay chưa có đơn bán"], pick: ["clipboard-list", "Phiếu sắp hàng chờ bán", "Không có phiếu chờ bán"], in: ["inbox", "Nhận từ kho tổng", "Chưa nhận hàng lần nào"], buy: ["package-plus", "Nhập hàng NCC", "Chưa nhập hàng lần nào"], ret: ["undo-2", "Khách trả hàng", "Chưa có khách trả hàng"],
    back: ["corner-up-left", "Trả về kho", "Chưa trả hàng về kho"], wsh: ["factory", "Gửi lại xưởng", "Chưa gửi xưởng lần nào"], xin: ["plus", "Nhập khác", "Chưa có phiếu nhập khác"], xout: ["minus", "Xuất khác", "Chưa có phiếu xuất khác"] };
  const goc = (s) => $(`#brw [data-cnact] ${s}`), sang = (t) => () => { C().BRT = t; C().brView(C().BRC); }, tap = (s) => () => $(s)?.click();
  // [khóa, icon, tên, dòng phụ, lúc, số đỏ, bấm]
  function muc(id) {
    const M = new Map(), them = (co, ...x) => { if (co) M.set(x[0], x); }, t0 = new Date().setHours(0, 0, 0, 0);
    const B = D().BM.filter((m) => m.br === id && m.status !== "deleted"), ten = (m) => (m.partner && D().PA[m.partner]?.name) || (m.buy && m.supName) || "";
    for (const t in PH) {
      const [i, n, k] = PH[t], b = goc(`[data-bnew="${t}"]`), L = B.filter((m) => (t === "buy" ? m.buy : m.type === t && !m.buy)), m = moi(L), bam = () => goc(`[data-bnew="${t}"]`)?.click();
      if (t === "out") { const Y = L.filter((m) => m.at >= t0); them(b, t, i, n, Y.length ? `Hôm nay ${vn(Y.length)} đơn bán · ${vn(Y.reduce((a, x) => a + cai(x), 0))} cái` : k, m?.at, 0, bam); }
      else if (t === "pick") { const P = (window.kpCnPk || []).filter((x) => x.pbr === id && x.status !== "done"); them(b || R("s_out"), t, i, n, P.length ? vn(P.length) + " phiếu chờ bán" : k, moi(P)?.at, P.length, P.length || !b ? sang("pick") : bam); }
      else them(b, t, i, n, m ? "Lần gần nhất: " + [ten(m), vn(cai(m)) + " cái"].filter(Boolean).join(" · ") : k, m?.at, 0, bam);
    }
    const V = g(() => window.kpXf.viec(id), []);
    them(window.kpXf, "xf", "truck", "Phiếu chuyển hàng", V.length ? vn(V.length) + " phiếu cần chi nhánh xác nhận" : "Không có phiếu chờ chi nhánh", moi(V)?.at, V.length, () => window.kpXf.list({ br: id }));
    them(goc("[data-cnot]"), "ot", "package", "Nhập tồn đầu kỳ", "", 0, 0, () => goc("[data-cnot]")?.click());
    const T = new Map(window.kpCn.tabs()), st = R("k_view") || R("o_view") ? C().brStat(id, t0, Infinity) : null;
    them(T.has("kho"), "kho", "warehouse", "Kho, mã hàng", (() => { const S = A().brStock(id), X = Object.entries(S).filter(([c, o]) => A().P[c] && Object.values(o).some((v) => v)); return `${vn(X.length)} mã · ${vn(X.reduce((a, [, o]) => a + C().brSum(o), 0))} cái`; })(), 0, 0, sang("kho"));
    them(T.has("slips"), "don", "receipt", "Đơn hàng", (() => { const n = B.filter((m) => m.at >= t0).length; return n ? vn(n) + " phiếu hôm nay" : ""; })(), 0, 0, sang("slips"));
    them(T.has("cust"), "khach", "users", "Khách", (() => { const n = nguoi(id).filter((x) => x.no > 0).length; return n ? vn(n) + " khách còn nợ" : ""; })(), 0, 0, sang("cust"));
    them(T.has("pay"), "pay", "banknote", "Thanh toán", "", 0, 0, sang("pay")); them(T.has("cost"), "cost", "wallet", "Chi phí", "", 0, 0, sang("cost")); them(T.has("rep"), "rep", "chart-column", "Báo cáo", "", 0, 0, sang("rep"));
    const u = window.kpCn.unread(id); them(T.has("chat"), "chat", "message-square", "Bàn giao", u ? vn(u) + " tin mới" : "", 0, u, sang("chat"));
    if (g(() => window.kpLg.duoc(), false)) { const [t, at] = nv() ? window.kpLg.tom() : ["", 0]; them(1, "cong", "calendar", "Chấm công", nv() ? (t ? "Hôm nay " + t : "Hôm nay chưa có ai nghỉ, tăng ca") : "", at, nv() ? window.kpLg.moi() : 0, () => (nv() ? window.kpLg.homNay() : window.kpLg.mo(id, "cong"))); }
    if (nv() && R("k_view") && window.kpVc?.no) for (const [k, kd, i, t, d] of [["vc", "", "truck", "Nợ vận chuyển", "đơn vị"], ["sale", "sale", "users", "Nợ nhân viên sale", "nhân viên sale"]]) { const x = window.kpVc.no(kd); them(x.n > 0, k, i, t, `${vn(x.n)} ${d} chưa trả hết`, x.at, x.n, () => window.kpVc.open(kd)); } // Chủ shop xem nợ cả shop ở Trang chủ chính
    for (const [k, i, t, s] of [["help", "book-help", "Hướng dẫn sử dụng", "#ghelp"], ["tq", "map-pin", "Chỉ đường từng bước", "#tqbtn"], ["mus", "grid-2x2", "Ứng dụng hay dùng, nghe nhạc", "#mus"], ["gear", "settings", "Cài đặt", "#gear"]]) them($(s) && !$(s).hidden, k, i, t, "", 0, 0, tap(s));
    return { M, st };
  }
  const DS = ["out", "xf", "pick", "in", "buy", "ret", "back", "wsh", "xin", "xout", "ot", "cong", "vc", "sale"]; // điện thoại: mục có ở thanh dưới thì không lặp lại, như Trang chủ chính
  const LUOI = [["Bán hàng", ["out", "pick", "don", "khach", "ret", "vc", "sale"]], ["Kho", ["kho", "xf", "in", "buy", "back", "wsh", "xin", "xout", "ot"]], ["Tiền, sổ sách", ["pay", "cost", "rep"]], ["Chi nhánh, nhân viên", ["chat", "cong"]], ["Trợ giúp, cài đặt", ["help", "tq", "mus", "gear"]]];

  /* ---------- danh bạ: khách và nhà cung cấp có phát sinh ở chi nhánh ---------- */
  const NH = [["", "Tất cả"], ["kh", "Khách"], ["ncc", "Nhà cung cấp"]], VIEC = { out: "Bán hàng", ret: "Khách trả hàng", buy: "Nhập hàng", "tien-in": "Thu tiền", "tien-out": "Trả tiền" };
  let nh = "", max = 40, nho = {};
  function nguoi(id) {
    const d = D(), X = [id, d.PA, d.BM, d.BPY]; if (nho.X && X.every((x, i) => x === nho.X[i])) return nho.L;
    const M = new Map(), co = (L) => L.filter((x) => x.br === id && x.status !== "deleted"), B = co(d.BM), P = co(d.BPY), phieu = new Set(B.map((m) => m.id));
    const lay = (k, ten, ncc) => { let o = M.get(k); if (!o) M.set(k, (o = { k, ten, ncc, at: 0, t: "", q: 0 })); return o; }, ghi = (o, at, t, q, x) => { if (at > o.at) Object.assign(o, { at, t, q, x }); };
    for (const pid of window.kpCn.cust(id)) if (d.PA[pid] && d.PA[pid].status !== "deleted") lay("k:" + pid, d.PA[pid].name || "", d.PA[pid].kind === "supplier");
    for (const m of B) if (m.buy) { if (m.sup || m.supName) ghi(lay("s:" + (m.sup || m.supName), d.PA[m.sup]?.name || m.supName || "Nhà cung cấp", true), m.at, "buy", cai(m), m.id); } else if (M.has("k:" + m.partner)) ghi(M.get("k:" + m.partner), m.at, m.type, cai(m));
    for (const y of P) if (M.has("k:" + y.partner) && !phieu.has(y.bmove)) ghi(M.get("k:" + y.partner), y.at, "tien-" + y.dir, 0);
    for (const o of M.values()) o.no = o.k[0] === "k" && !o.ncc ? d.brBal(id, o.k.slice(2)) : 0;
    nho = { X, L: [...M.values()].sort((a, b) => b.at - a.at || a.ten.localeCompare(b.ten, "vi")) }; return nho.L;
  }
  function danhBa(id) {
    if (!R("k_view")) return ""; const T = nguoi(id), co = (k) => !k || T.some((x) => x.ncc === (k === "ncc")); if (!T.length) return ""; if (!co(nh)) nh = "";
    const L = nh ? T.filter((x) => x.ncc === (nh === "ncc")) : T;
    return `<div id="cndb" class="nopdf"><h2>Danh bạ</h2><div class="gddbn" role="group" aria-label="Lọc danh bạ">${NH.filter(([k]) => co(k)).map(([k, t]) => `<button type="button" data-cndbn="${k}" data-nopin aria-pressed="${nh === k}">${t}</button>`).join("")}</div><div class="gddbl">${L.slice(0, max).map((x) => `<button type="button" data-cndb="${h(x.k)}" data-nopin><i class="gdtron ${x.ncc ? "ncc" : "kh"}">${G.ic(x.ncc ? "truck" : "users")}</i><b>${h(x.ten || "(chưa có tên)")}</b><small>${h(x.at ? [VIEC[x.t] || "", x.q ? vn(x.q) + " cái" : ""].filter(Boolean).join(" ") : "Chưa có giao dịch")}</small>${Math.round(x.no) ? `<small class="dbno">${x.no > 0 ? "Còn nợ" : "Shop nợ"}</small>` : ""}<time>${gio(x.at)}</time></button>`).join("")}</div>${L.length > max ? `<button type="button" class="btn g" data-cndbm data-nopin style="width:100%;margin-top:12px">Xem thêm ${vn(L.length - max)} người</button>` : ""}</div>`;
  }

  /* ---------- vẽ ---------- */
  let BAM = {};
  function ve(id, w) {
    const { M, st } = muc(id), to = rong.matches, em = (n) => (n > 0 ? `<em>${n > 999 ? "999+" : n}</em>` : ""); BAM = {}; for (const [k, x] of M) BAM[k] = x[6];
    let t;
    if (to) {
      const so = [[R("k_view") && st && ["Doanh thu hôm nay", C().money(st.rev), "slips"]], [R("k_view") && st && ["Khách đang nợ", C().money(st.debt), "cust"]], [M.has("kho") && ["Hàng ở chi nhánh", M.get("kho")[3], "kho"]], [st && ["Bán hôm nay", vn(st.n) + " cái", "slips"]]].map((x) => x[0]).filter(Boolean);
      t = `<div id="cnso">${so.map(([a, b, s]) => `<button type="button" data-cnh="@${s}" data-nopin><span>${a}</span><b class="money">${h(b)}</b></button>`).join("")}</div><div id="cnluoi">${LUOI.map(([ten, K]) => [ten, K.map((k) => M.get(k)).filter(Boolean)]).filter((x) => x[1].length).map(([ten, L]) => `<div class="cnsec"><h2>${ten}</h2><div>${L.map(([k, i, n, phu, , sl]) => `<button type="button" data-cnh="${k}" data-r="${k}" data-nopin${sl > 0 ? ' class="viec"' : ""}><i>${G.ic(i)}</i><b>${h(n)}</b><small${phu ? "" : " hidden"}>${h(phu)}</small>${em(sl)}</button>`).join("")}</div></div>`).join("")}</div>`;
    } else t = `<div id="cnds" role="group" aria-label="Việc ở chi nhánh">${DS.map((k) => M.get(k)).filter(Boolean).map(([k, i, n, phu, at, sl]) => `<button type="button" data-cnh="${k}" data-r="${k}" data-nopin${sl > 0 ? ' class="viec"' : ""}><i class="gdtron">${G.ic(i)}</i><b>${h(n)}</b><small>${h(phu)}</small><time>${gio(at)}</time>${em(sl)}</button>`).join("")}</div>`;
    t += danhBa(id); if (w.kpT !== t || !w.firstElementChild?.matches("#cnds,#cnso")) { w.innerHTML = t; w.kpT = t; }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#brtv [data-cnh],#brtv [data-cndb],#brtv [data-cndbn],#brtv [data-cndbm]"); if (!b) return; e.stopPropagation(); e.preventDefault(); const d = b.dataset, id = C().BRC;
    if (d.cnh) return d.cnh[0] === "@" ? sang(d.cnh.slice(1))() : BAM[d.cnh]?.();
    if (d.cndbn != null) { nh = d.cndbn; max = 40; return C().brTab(); } if ("cndbm" in d) { max += 80; return C().brTab(); }
    const k = d.cndb.slice(2), x = nguoi(id).find((y) => y.k === d.cndb); if (d.cndb[0] === "k") return D().moKhachCn(id, k);
    if (!nv() && D().PA[k]) D().moKhach(k); else A().brDoc(x.x); // nhân viên chi nhánh không được gửi danh bạ NCC: mở phiếu nhập gần nhất
  }, true);

  /* ---------- menu trái trên máy tính, thanh đầu ---------- */
  let menu = null, dauMenu = "";
  function veMenu() {
    const id = nv(), b = $("#ov.on #brw[data-brv=view]"), home = !!b && b.dataset.tach === "home";
    if (document.body.classList.contains("cnhome") !== home) { document.body.classList.toggle("cnhome", home); G.sync(); }
    const co = !!id && tach() && !!g(() => A().loaded, false) && !!A().BRS[id]; if (document.body.classList.contains("cnmn") !== co) document.body.classList.toggle("cnmn", co);
    if (!co) { menu?.remove(); menu = null; dauMenu = ""; return; }
    const on = $("#ov.on #bsw") ? "a:" + A().BS?.type : b ? "t:" + (C().BRT === "pick" ? "slips" : C().BRT) : "", nut = (k, i, t, c = "") => `<button type="button" data-cnm="${k}" data-nopin class="${c}"${k === on ? ' aria-current="page"' : ""}>${i ? G.ic(i) : ""}<span>${h(t)}</span></button>`, IC = { stock: "house", kho: "warehouse", cust: "users", slips: "receipt", pay: "banknote", cost: "wallet", rep: "chart-column", chat: "message-square" }, u = window.kpCn.unread(id);
    const act = C().brAct(id).filter(([t]) => PH[t]).map(([t]) => nut("a:" + t, "", t === "pick" ? "Phiếu sắp hàng" : PH[t][1], "con")).join("");
    const x = `<div class="gdlogo">${$("header h1")?.innerHTML || ""}</div>${window.kpCn.tabs().map(([k, t]) => nut("t:" + k, IC[k], k === "chat" && u ? `${t} (${u})` : t) + (k === "kho" && act ? `<div class="nhom">${G.ic("shopping-cart")}<span>Bán, nhập hàng</span></div>${act}` : "")).join("")}`;
    if (x === dauMenu && menu?.isConnected) return; dauMenu = x;
    if (!menu?.isConnected) { menu = document.createElement("div"); menu.id = "cnmenu"; menu.className = "nopdf"; menu.setAttribute("role", "navigation"); menu.setAttribute("aria-label", "Menu chi nhánh"); menu.onclick = bamMenu; document.body.append(menu); }
    menu.innerHTML = x;
  }
  async function bamMenu(e) {
    const b = e.target.closest("[data-cnm]"); if (!b) return; e.stopPropagation(); const id = nv(), k = b.dataset.cnm.slice(2); if (!(await A().leaveOk("Chuyển trang"))) return;
    if (b.dataset.cnm[0] === "a") A().brNew(k, id); else { C().BRT = k; C().brView(id); } veMenu();
  }
  new MutationObserver(() => g(veMenu)).observe($("#sh"), { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tach"] }); new MutationObserver(() => g(veMenu)).observe($("#ov"), { attributes: true, attributeFilter: ["class"] });
  const lai = () => { g(veMenu); if ($('#ov.on #brw[data-tach="home"]')) g(() => C().brTab()); };
  rong.addEventListener("change", lai); setInterval(() => { if (!document.hidden) lai(); }, 2000); // giờ, số phiếu chờ trên từng dòng
  window.kpTcn = { tach, ve };
})();
