/*
 * Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B). Server ghép vanchuyen.mjs (bỏ export) vào đầu file này: carStat, feeBad.
 * - Phiếu chuyển hàng sang chi nhánh (#bs-fee) và phiếu trở hàng (#sh-fee): ô chọn đơn vị vận chuyển, ô Đã trả, nút Trả đủ.
 *   Phí mặc định Chưa thanh toán; còn nợ thì phải chọn đơn vị. Trạng thái ghi vào BS, SHIP của app (car, feePd, feeM).
 * - Danh bạ: nút "🚚 Đơn vị vận chuyển" ở màn Khách / nhà cung cấp; chi tiết có công nợ, từng chuyến, các lần trả, nút Thanh toán.
 * - Ghi phí phiếu bán, trả nợ, hủy lần trả: qua /api/vanchuyen. Phí phiếu chuyển hàng chi nhánh ghi ở /api/transfer (transfer.mjs).
 * HTML_FIXES.van_chuyen nối app vào window.kpVc.
 */
(() => {
  const A = () => window.KPAPP || {};
  const $ = (s, r = document) => r.querySelector(s);
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (s) => { const v = String(s ?? "").replace(/[^\d]/g, ""); return v === "" ? 0 : +v; };
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {};
  const live = (x) => !!x && x.status !== "deleted";
  const toast = (t, ms = 3500) => { try { A().toast(t, ms); } catch {} };
  const R = (k) => { try { return A().R(k) !== false; } catch { return true; } };
  const here = () => { try { return A().myBr() || ""; } catch { return ""; } };
  const day = (t) => (t ? new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
  const DB = () => ({ carriers: raw("carriers"), capital: raw("capital"), carpay: raw("carpay") });
  // Ở chi nhánh chỉ thấy đơn vị của nơi mình; cửa hàng chính thấy mọi đơn vị, có nhãn nơi (CR-014 A, quy tắc chung).
  // Ô chọn: đơn vị của nơi mình và đơn vị dùng chung nơi mình (CR-014 A). all: danh bạ ở cửa hàng chính thấy mọi nơi.
  const useAt = (x, pl) => (window.kpShare ? window.kpShare.usableAt(x, pl || window.kpShare.MAIN, "carriers") : (x.br || "") === (pl || ""));
  const cars = (all) => Object.entries(raw("carriers")).filter(([, x]) => live(x) && ((all && !here()) || useAt(x, here()))).map(([id, x]) => ({ id, ...x })).sort((a, b) => String(a.name).localeCompare(String(b.name), "vi"));
  let KF = "all"; // bộ lọc theo nơi ở danh bạ cửa hàng chính: all, main, mã chi nhánh
  const carName = (id) => (id && raw("carriers")[id]?.name) || "";
  const brName = (b) => { try { return b ? A().BRS[b]?.name || "chi nhánh" : "Cửa hàng chính"; } catch { return ""; } };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  async function api(b, what) {
    const go = async () => { try { const r = await fetch("/api/vanchuyen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; } catch { return { status: 0 }; } };
    let r = await go();
    if (r.status === 428 && window.kpPinGate) { if (window.kpTicket) window.kpTicket.dead = true; if (!(await window.kpPinGate(what || "thao tác"))) return false; r = await go(); }
    if (r.status === 200) { if (b.a === "unpay" && window.kpTicket) window.kpTicket.used = Date.now(); return true; }
    toast(r.error || (r.status ? "Chưa lưu được, thử lại" : "Mất mạng, chưa lưu được"), 5000);
    return false;
  }

  /* ---------- ô trên phiếu ---------- */
  const target = () => ($("#bs-fee") ? A().BS : $("#sh-fee") ? A().SHIP : null);
  function status() {
    const T = target(), st = $("#kpvc-st"); if (!T || !st) return;
    const fee = +T.fee || 0, pd = Math.min(+T.feePd || 0, fee), b = $("[data-kpvcpick]");
    const put = (el, h) => { if (el && el.kpH !== h) { el.kpH = h; el.innerHTML = h; } }; // chỉ ghi khi đổi: MutationObserver gọi lại mount()
    put(b, T.car && carName(T.car) ? `🚚 <b>${esc(carName(T.car))}</b> <span class="hint">· đổi</span>` : '🚚 Chưa chọn <span class="hint">· bấm để chọn</span>');
    put(st, !fee ? "Không có phí thì để trống." : pd >= fee ? `Đã trả đủ <b>${vnd(fee)} đ</b>: trừ Tồn quỹ ngay.` : `Còn nợ <b class="pos">${vnd(fee - pd)} đ</b>${T.car ? ` với ${esc(carName(T.car))}` : ' · <b style="color:var(--bad)">chọn đơn vị vận chuyển để biết shop nợ ai</b>'}. Tính vào chi phí ngay; Tồn quỹ chỉ trừ khi trả.`);
    const m = $("#kpvc-m"); if (m) for (const x of m.querySelectorAll("button")) { const on = x.dataset.m === (T.feeM || "cash"); if (x.classList.contains("on") !== on) x.classList.toggle("on", on); }
  }
  function mount() {
    const S = A().SHIP;
    // Phiếu trở cho khách: app chỉ có ô phí cho chi nhánh, thêm ô phí shop trả ngay dưới thẻ khách.
    if (S && S.tp && !S.tb && $("#sh #shtoc") && !$("#sh-fee")) $("#sh #shtoc").insertAdjacentHTML("afterend", `<label class="f" for="sh-fee">Phí vận chuyển shop trả (nếu có)</label><input id="sh-fee" class="in" inputmode="numeric" style="max-width:220px" value="${+S.fee ? vnd(S.fee) : ""}" placeholder="VD: 30.000 tiền xe"><div class="hint" style="margin:4px 2px">Phí shop trả cho bên vận chuyển, không cộng vào tiền khách nợ. Khách tự trả cước thì để trống.</div>`);
    const fee = $("#bs-fee") || $("#sh-fee"); if (!fee || $("#kpvc")) return status();
    const T = target(); if (!T) return;
    const at = fee.id === "bs-fee" ? $("#bs-fm") || fee : fee.nextElementSibling?.classList.contains("hint") ? fee.nextElementSibling : fee;
    at.insertAdjacentHTML("afterend", `<div id="kpvc" style="margin:8px 0 4px"><label class="f">Đơn vị vận chuyển</label><button class="btn g" data-kpvcpick style="width:100%;text-align:left;justify-content:flex-start"></button>
<label class="f" for="kpvc-pd">Đã trả</label><div class="row" style="gap:6px;align-items:center"><input id="kpvc-pd" class="in" inputmode="numeric" style="max-width:180px" value="${+T.feePd ? vnd(T.feePd) : ""}" placeholder="Để trống: chưa trả"><button class="btn g s" data-kpvcfull>Trả đủ</button></div>
${fee.id === "sh-fee" ? '<div class="seg" id="kpvc-m" style="margin-top:8px"><button data-m="cash">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button></div>' : ""}<div id="kpvc-st" class="hint" style="margin:4px 2px"></div></div>`);
    status();
  }
  new MutationObserver(() => { try { mount(); } catch {} }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("input", (e) => {
    const T = target(); if (!T) return;
    if (e.target.id === "kpvc-pd") { const n = num(e.target.value); e.target.value = n ? vnd(n) : ""; T.feePd = n; }
    if (["kpvc-pd", "bs-fee", "sh-fee"].includes(e.target.id)) setTimeout(status, 0);
  });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest?.("[data-kpvcpick],[data-kpvcfull],#kpvc-m button,#sh [data-bsok],#sh [data-shok]"); if (!t) return;
    if (t.matches("[data-bsok],[data-shok]")) { // chặn sớm như server: còn nợ phải có đơn vị vận chuyển
      const K = t.matches("[data-shok]") ? A().SHIP : A().BS, on = K && (t.matches("[data-shok]") ? K.tb || K.tp : K.type === "in");
      const msg = on && +K.fee > 0 ? feeBad(DB(), { fee: +K.fee, paid: +K.feePd || 0, car: K.car || "" }) : "";
      if (msg) { e.stopPropagation(); e.preventDefault(); toast(msg, 5000); }
      return;
    }
    const T = target(); if (!T) return;
    e.stopPropagation(); e.preventDefault();
    if (t.matches("[data-kpvcfull]")) { T.feePd = +T.fee || 0; const i = $("#kpvc-pd"); if (i) i.value = T.feePd ? vnd(T.feePd) : ""; return status(); }
    if (t.closest("#kpvc-m")) { T.feeM = t.dataset.m; return status(); }
    const id = await pick(T.car || ""); if (id == null) return;
    const T2 = target(); if (T2) { T2.car = id; status(); }
  }, true);

  /* ---------- chọn đơn vị (lớp phủ riêng, không đụng bảng của app) ---------- */
  function pick(cur) {
    return new Promise((res) => {
      const ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpvcov";
      const done = (v) => { ov.remove(); res(v); };
      const draw = (q = "", add = false) => {
        const k = q.trim().toLowerCase(), L = cars().filter((x) => !k || String(x.name).toLowerCase().includes(k) || String(x.phone || "").includes(k));
        ov.innerHTML = `<div class="kpbox" style="max-width:460px;width:100%;max-height:85vh;overflow:auto"><h2 style="margin:0 0 8px">Chọn đơn vị vận chuyển</h2>
${add ? form({}, true) : `<input id="kpvcq" class="in" placeholder="Tìm tên, số điện thoại" value="${esc(q)}" style="width:100%;margin:0 0 8px">
${L.map((x) => `<button class="btn g" data-kpvcto="${esc(x.id)}" style="display:block;width:100%;text-align:left;margin:0 0 6px${x.id === cur ? ";border-color:var(--ac)" : ""}"><b>${esc(x.name)}</b>${x.phone ? ` <span class="hint">· ${esc(x.phone)}</span>` : ""}</button>`).join("") || '<div class="hint" style="margin:0 0 8px">Chưa có đơn vị nào.</div>'}
<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn" data-kpvcnew>+ Thêm mới</button>${cur ? '<button class="btn g" data-kpvcto="">Bỏ chọn</button>' : ""}<button class="btn g" data-kpvcx>Đóng</button></div>`}</div>`;
        const q2 = $("#kpvcq", ov); if (q2) { q2.oninput = () => { const p = q2.selectionStart; draw(q2.value); const n = $("#kpvcq", ov); n.focus(); try { n.setSelectionRange(p, p); } catch {} }; }
        else $("#vc-n", ov)?.focus();
      };
      ov.onclick = async (e) => {
        if (e.target === ov) return done(null);
        const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
        if ("kpvcx" in d) return done(null);
        if ("kpvcto" in d) return done(d.kpvcto);
        if ("kpvcnew" in d) return draw("", true);
        if ("kpvcback" in d) return draw("");
        if ("kpvcsave" in d && !b.disabled) { const id = await save(ov, null); if (id) done(id); }
      };
      document.body.appendChild(ov); draw();
    });
  }
  const form = (x, inPick) => `<label class="f" for="vc-n">Tên đơn vị vận chuyển</label><input id="vc-n" class="in" style="width:100%" value="${esc(x.name || "")}" ${x.id ? `data-dx="${esc(x.id)}"` : ""} placeholder="VD: Xe Tùng, Viettel Post">
<label class="f" for="vc-p">Số điện thoại</label><input id="vc-p" class="in" inputmode="tel" style="width:100%" value="${esc(x.phone || "")}">
<label class="f" for="vc-a">Địa chỉ</label><input id="vc-a" class="in" style="width:100%" value="${esc(x.addr || "")}">
<label class="f" for="vc-t">Ghi chú</label><input id="vc-t" class="in" style="width:100%" value="${esc(x.note || "")}">
<div class="row" style="gap:6px;margin-top:10px"><button class="btn" data-kpvcsave>Lưu</button><button class="btn g" ${inPick ? "data-kpvcback" : x.id ? `data-kpvcv="${esc(x.id)}"` : "data-kpvchome"}>Quay lại</button></div>`;
  async function save(box, id) {
    const v = (s) => ($(s, box)?.value || "").replace(/\s+/g, " ").trim();
    const name = v("#vc-n"); if (!name) { toast("Nhập tên đơn vị vận chuyển"); return null; }
    const old = id ? raw("carriers")[id] : null, d = { ...(old || {}), name: name.slice(0, 80), phone: v("#vc-p").slice(0, 30), addr: v("#vc-a").slice(0, 200), note: v("#vc-t").slice(0, 300), updatedAt: Date.now() };
    if (!old) Object.assign(d, { br: here(), at: Date.now(), by: A().me || "", byName: (A().myNm && A().myNm()) || "" });
    try {
      const ref = id ? A().db.doc("carriers/" + id) : A().db.collection("carriers").doc();
      if (old) { const { share, br, ...up } = d; await ref.update(up); } else await ref.set(d); // sửa: không ghi đè nơi, dùng chung máy khác vừa đổi (CR-014 A)
      toast(old ? "Đã lưu" : "Đã thêm " + name); return id || ref.id;
    } catch (er) { toast("Chưa lưu được: " + (er?.message || "thử lại"), 5000); return null; }
  }

  /* ---------- danh bạ, công nợ ---------- */
  const sh = (h) => { A().sheet(h); const s = $("#sh"); if (s) { s.onclick = onSheet; delete s.dataset.kpvc; } };
  function home() {
    const B = Object.entries(A().BRS || {}).filter(([, b]) => b && b.status !== "deleted"), main = !here() && B.length;
    if (KF !== "all" && KF !== "main" && !B.some(([id]) => id === KF)) KF = "all";
    const L = cars(true).filter((x) => !main || KF === "all" || (x.br || "main") === KF).map((x) => ({ ...x, s: carStat(DB(), x.id) })), T = L.reduce((a, x) => a + x.s.owe, 0);
    const seg = main ? `<div class="seg" id="kpvcf" style="margin:0 0 8px;flex-wrap:wrap">${[["all", "Tất cả"], ["main", "Cửa hàng chính"], ...B.map(([id, b]) => [id, b.name || id])].map(([k, l]) => `<button data-kpvcf="${esc(k)}" class="${KF === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>` : "";
    const tag = (x) => (main ? ` <span class="hint">· ${esc(x.br ? brName(x.br) : "Cửa hàng chính")}${Array.isArray(x.share) && x.share.length ? " · dùng chung" : ""}</span>` : "");
    sh(`<h2 style="margin:0 0 4px">🚚 Đơn vị vận chuyển</h2><div class="hint" style="margin:0 0 8px">Phí shop trả cho bên chở hàng. Ghi ở phiếu chuyển hàng sang chi nhánh và phiếu trở hàng cho khách. Chưa trả thì là nợ của đơn vị đó.</div>
${seg}<div class="tot" style="margin:0 0 8px"><span><b>Tổng đang nợ</b></span><b class="money ibig ${T ? "pos" : ""}" id="kpvctot">${vnd(T)} đ</b></div>
${L.map((x) => `<button class="btn g" data-kpvcv="${esc(x.id)}" style="display:flex;width:100%;justify-content:space-between;text-align:left;margin:0 0 6px;gap:8px"><span><b>${esc(x.name)}</b>${x.phone ? ` <span class="hint">· ${esc(x.phone)}</span>` : ""}${tag(x)}</span><span class="${x.s.owe ? "pos" : "hint"}">${x.s.owe ? "Nợ " + vnd(x.s.owe) + " đ" : "Hết nợ"}</span></button>`).join("") || '<div class="hint">Chưa có đơn vị nào.</div>'}
<div class="row" style="gap:6px;margin-top:8px"><button class="btn" data-kpvcadd>+ Thêm đơn vị</button><button class="btn g" data-kpvcclose>Đóng</button></div>`);
  }
  function view(id) {
    const x = raw("carriers")[id]; if (!live(x)) return home();
    const s = carStat(DB(), id), pays = Object.entries(raw("carpay")).filter(([, p]) => p.car === id).map(([pid, p]) => ({ id: pid, ...p })).sort((a, b) => b.at - a.at);
    const pay = R("i_edit") && !here();
    sh(`<button class="btn g s" data-kpvchome style="margin-bottom:8px">‹ Đơn vị vận chuyển</button><h2 style="margin:0">🚚 ${esc(x.name)}</h2>
<div class="hint" style="margin:2px 0 8px">${[x.phone, x.addr, x.note].filter(Boolean).map(esc).join(" · ")}</div>
<div class="tot"><span>Tổng phí</span><b class="money">${vnd(s.fee)} đ</b><span>Đã trả</span><b class="money">${vnd(s.paid)} đ</b><span><b>Còn nợ</b></span><b class="money ibig ${s.owe ? "pos" : ""}">${vnd(s.owe)} đ</b></div>
<div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${s.owe && pay ? `<button class="btn" data-kpvcpay="${esc(id)}">💵 Thanh toán</button>` : ""}${R("k_edit") ? `<button class="btn g" data-kpvced="${esc(id)}">Sửa</button>` : ""}${R("k_del") && !s.trips.length && !pays.length ? `<button class="btn g" data-kpvcdel="${esc(id)}">Xóa</button>` : ""}</div>
${s.owe && !pay ? `<div class="hint">${here() ? "Nhân viên chi nhánh xem được nợ, cửa hàng chính trả." : "Cần quyền ghi chi phí để trả nợ."}</div>` : ""}
<h3 style="margin:14px 0 6px">Các chuyến</h3>${s.trips.length ? `<div class="wrapx"><table class="inv-tb"><thead><tr><th>Ngày · nội dung</th><th class="r">Phí</th><th class="r">Đã trả</th><th class="r">Còn nợ</th></tr></thead><tbody>${s.trips.slice().reverse().map((t) => `<tr><td>${day(t.at)} · ${esc(t.note || t.cat)}</td><td class="r">${vnd(t.fee)}</td><td class="r">${vnd(t.paid)}</td><td class="r ${t.owe ? "pos" : ""}">${vnd(t.owe)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="hint">Chưa có chuyến nào.</div>'}
<h3 style="margin:14px 0 6px">Các lần trả</h3>${pays.length ? pays.map((p) => `<div class="sb" style="padding:6px 0;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${day(p.at)} · <b>${vnd(p.amount)} đ</b> · ${p.method === "transfer" ? "chuyển khoản" : "tiền mặt"}${p.byName ? " · 👤 " + esc(p.byName) : ""}${p.note ? " · " + esc(p.note) : ""}${p.status === "deleted" ? " · <b>đã hủy</b>" : ""}</span>${p.status !== "deleted" && pay ? `<button class="btn g s" data-kpvcun="${esc(p.id)}">Hủy</button>` : ""}</div>`).join("") : '<div class="hint">Chưa trả lần nào.</div>'}`);
    $("#sh").dataset.kpvc = id;
  }
  function payForm(id) {
    const s = carStat(DB(), id), x = raw("carriers")[id];
    sh(`<h2 style="margin:0 0 4px">💵 Trả ${esc(x?.name || "")}</h2><div class="hint" style="margin:0 0 8px">Đang nợ <b>${vnd(s.owe)} đ</b>. Tiền trừ vào chuyến cũ nhất trước, trả một phần được.</div>
<label class="f" for="kpvc-amt">Số tiền trả</label><div class="row" style="gap:6px"><input id="kpvc-amt" class="in" inputmode="numeric" style="max-width:200px" value="${vnd(s.owe)}"><button class="btn g s" data-kpvcall="${s.owe}">Trả hết</button></div>
<div class="seg" id="kpvc-pm" style="margin-top:8px"><button data-m="cash" class="on">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button></div>
<label class="f" for="kpvc-note">Ghi chú</label><input id="kpvc-note" class="in" style="width:100%">
<div class="row" style="gap:6px;margin-top:10px"><button class="btn" data-kpvcpaid="${esc(id)}">Lưu lần trả</button><button class="btn g" data-kpvcv="${esc(id)}">Quay lại</button></div>`);
    const i = $("#kpvc-amt"); if (i) i.oninput = () => { const n = num(i.value); i.value = n ? vnd(n) : ""; };
  }
  async function onSheet(e) {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if ("kpvcclose" in d) return A().close();
    if ("kpvchome" in d) return home();
    if (d.kpvcf) { KF = d.kpvcf; return home(); }
    if (d.kpvcv) return view(d.kpvcv);
    if ("kpvcadd" in d) return sh(`<h2 style="margin:0 0 8px">Thêm đơn vị vận chuyển</h2>${form({})}`);
    if (d.kpvced) return sh(`<h2 style="margin:0 0 8px">Sửa đơn vị vận chuyển</h2>${form({ id: d.kpvced, ...raw("carriers")[d.kpvced] })}`);
    if ("kpvcsave" in d && !b.disabled) { const ed = $("#vc-n")?.dataset.dx || null, id = await save($("#sh"), ed); if (id) setTimeout(() => view(id), 200); return; }
    if (d.kpvcdel) {
      if (!(await A().ask("Xóa đơn vị vận chuyển này? Đơn vị chưa có chuyến nào nên xóa không ảnh hưởng số liệu."))) return view(d.kpvcdel);
      try { await A().db.doc("carriers/" + d.kpvcdel).delete(); toast("Đã xóa"); } catch (er) { toast("Chưa xóa được: " + (er?.message || ""), 5000); }
      return setTimeout(home, 200);
    }
    if (d.kpvcpay) return payForm(d.kpvcpay);
    if (d.kpvcall) { const i = $("#kpvc-amt"); if (i) i.value = vnd(d.kpvcall); return; }
    if (b.closest("#kpvc-pm")) { for (const x of b.parentElement.children) x.classList.toggle("on", x === b); return; }
    if (d.kpvcpaid) {
      const amount = num($("#kpvc-amt")?.value), method = $("#kpvc-pm .on")?.dataset.m || "cash";
      if (!amount) return toast("Nhập số tiền trả");
      b.disabled = true;
      const ok = await api({ a: "pay", id: newId(), car: d.kpvcpaid, amount, method, note: $("#kpvc-note")?.value || "" });
      b.disabled = false;
      if (ok) { toast(`Đã trả ${vnd(amount)} đ`); setTimeout(() => view(d.kpvcpaid), 250); }
      return;
    }
    if (d.kpvcun) {
      const p = raw("carpay")[d.kpvcun], id = $("#sh").dataset.kpvc;
      if (!p || !(await A().ask(`Hủy lần trả ${vnd(p.amount)} đ ngày ${day(p.at)}? Số này cộng lại vào nợ của đơn vị và vào Tồn quỹ.`, "Hủy lần trả"))) return view(id);
      if (await api({ a: "unpay", id: d.kpvcun }, "hủy lần trả " + vnd(p.amount) + " đ")) toast("Đã hủy lần trả");
      return setTimeout(() => view(id), 250);
    }
  }
  // Nút mở danh bạ ở màn Khách / nhà cung cấp
  const btn = () => { const add = $("#v-khach #kadd"); if (add && !$("#kpvcbtn")) add.insertAdjacentHTML("beforebegin", '<button class="btn g" id="kpvcbtn">🚚 Đơn vị vận chuyển</button>'); };
  new MutationObserver(btn).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", (e) => { if (e.target.closest?.("#kpvcbtn")) { e.stopPropagation(); home(); } }, true);

  /* ---------- app gọi vào ---------- */
  window.kpVc = {
    open: home,
    view, // kamy-chung.js vẽ lại thẻ sau khi đổi dùng chung
    stat: (id) => carStat(DB(), id), // công nợ một đơn vị: { fee, paid, owe, trips }
    // Trường lưu kèm phiếu trở hàng (HTML_FIXES.van_chuyen)
    fields: (S) => (+S?.fee > 0 ? { car: S.car || "", feePd: +S.feePd || 0, feeM: S.feeM || "cash" } : { car: "", feePd: 0 }),
    // Phiếu bán vừa làm từ phiếu sắp hàng có phí: ghi phí
    fee: async (pick, move) => { const k = (A().PK || []).find((x) => x.id === pick) || raw("picks")[pick]; if (!k || !(+k.fee > 0) || k.br) return; await api({ a: "fee", pick, move }); },
    unfee: async (move) => { if (Object.values(raw("capital")).some((x) => x?.trip === "mv-" + move)) await api({ a: "unfee", move }); },
    // Câu báo trước khi hủy phiếu có phí: phần đã trả cộng lại vào Tồn quỹ
    backMsg: (trip) => {
      const cp = raw("carpay"), T = Object.values(raw("capital")).filter((x) => live(x) && x.kind === "exp" && x.trip === trip); if (!T.length) return "";
      const keep = (x) => x.carpay && live(cp[x.carpay]), L = T.filter((x) => !keep(x)), K = T.filter(keep), sum = (a) => a.reduce((s, x) => s + (+x.amount || 0), 0); // giống tripDelIds ở server
      const fee = sum(L), paid = sum(L.filter((x) => x.paid !== false)), kept = sum(K), car = carName(T[0].car);
      return `<br><br>${fee ? `Phí vận chuyển <b>${vnd(fee)} đ</b> của phiếu cũng bị xóa khỏi chi phí.` : ""}${paid ? ` Phần đã trả lúc ghi phiếu <b>${vnd(paid)} đ</b> sẽ cộng lại vào Tồn quỹ.` : ""}${fee > paid ? ` Hết khoản nợ ${vnd(fee - paid)} đ${car ? " với " + esc(car) : ""}.` : ""}${kept ? ` Phần <b>${vnd(kept)} đ</b> đã trả cho ${car ? esc(car) : "đơn vị vận chuyển"} ở màn Công nợ vận chuyển vẫn giữ là chi phí; muốn bỏ thì hủy lần trả đó trước.` : ""}`;
    },
    // Dòng phí trên phiếu: đơn vị, đã trả, còn nợ
    feeTxt: (k) => {
      if (!(+k?.fee > 0)) return "";
      const pd = k.feePd === undefined ? +k.fee : Math.min(+k.feePd || 0, +k.fee);
      return `${k.car && carName(k.car) ? ` · ${esc(carName(k.car))}` : ""}${pd >= +k.fee ? " · đã trả" : ` · <b class="pos">còn nợ ${vnd(+k.fee - pd)} đ</b>`}`;
    },
  };
})();
