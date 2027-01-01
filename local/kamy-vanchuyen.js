/*
 * Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B). Server ghép vanchuyen.mjs (bỏ export) vào đầu file này: carStat, feeBad.
 * - Phiếu chuyển hàng sang chi nhánh (#bs-fee) và phiếu trở hàng (#sh-fee): ô chọn đơn vị vận chuyển, ô Đã trả, nút Trả đủ.
 *   Phí mặc định Chưa thanh toán; còn nợ thì phải chọn đơn vị. Trạng thái ghi vào BS, SHIP của app (car, feePd, feeM).
 * - Danh bạ: nút "🚚 Đơn vị vận chuyển" ở màn Khách / nhà cung cấp; chi tiết có công nợ, từng chuyến, các lần trả, nút Thanh toán.
 * - Ghi phí phiếu bán, trả nợ, hủy lần trả: qua /api/vanchuyen. Phí phiếu chuyển hàng chi nhánh ghi ở /api/transfer (transfer.mjs).
 * - Nhân viên sale (CR-083) là bản ghi carriers có kind "sale": dùng chung màn này, chữ theo loại khai ở W.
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
  const DB = () => ({ carriers: raw("carriers"), capital: raw("capital"), carpay: raw("carpay"), matmv: raw("matmv"), mats: raw("mats") });
  // Ở chi nhánh chỉ thấy đơn vị của nơi mình; cửa hàng chính thấy mọi đơn vị, có nhãn nơi (CR-014 A, quy tắc chung).
  // Ô chọn: đơn vị của nơi mình và đơn vị dùng chung nơi mình (CR-014 A). all: danh bạ ở cửa hàng chính thấy mọi nơi.
  const useAt = (x, pl) => (window.kpShare ? window.kpShare.usableAt(x, pl || window.kpShare.MAIN, "carriers") : (x.br || "") === (pl || ""));
  const W = {
    "": { ic: "🚚", ten: "Đơn vị vận chuyển", mot: "đơn vị vận chuyển", vd: "VD: Xe Tùng, Viettel Post", gt: "Phí shop trả cho bên chở hàng. Ghi ở phiếu bán, phiếu chuyển hàng sang chi nhánh, phiếu trở hàng cho khách và phiếu nhập vải. Chưa trả thì là nợ của đơn vị đó.", tong: "Tổng phí", phi: "Phí", bang: "Các chuyến", rong: "Chưa có chuyến nào.", sua: "Sửa phí, tiền đã trả", them: "+ Thêm đơn vị" },
    sale: { ic: "🧑‍💼", ten: "Nhân viên sale", mot: "nhân viên sale", vd: "VD: Mai, Nam", gt: "Hoa hồng ghi ở phiếu bán, tính vào chi phí ngày bán. Chưa trả thì là nợ của người đó.", tong: "Tổng hoa hồng", phi: "Hoa hồng", bang: "Các đơn", rong: "Chưa có đơn nào.", sua: "Sửa hoa hồng, tiền đã trả", them: "+ Thêm nhân viên sale" },
  };
  const kdOf = (x) => (x?.kind === "sale" ? "sale" : "");
  let HK = ""; // danh bạ đang mở: "" vận chuyển, "sale" nhân viên sale
  const cars = (all, kd = "") => Object.entries(raw("carriers")).filter(([, x]) => live(x) && kdOf(x) === kd && ((all && !here()) || useAt(x, here()))).map(([id, x]) => ({ id, ...x })).sort((a, b) => String(a.name).localeCompare(String(b.name), "vi"));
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

  /* ---------- chi phí phát sinh lúc duyệt phiếu sắp hàng (CR-042): shop chịu, ghi vào chi phí như phí vận chuyển ---------- */
  let EX = null; // { pick, o }: o.ex = { fee, paid, car, method, what } của phiếu đang duyệt
  const exBad = () => (EX && $("#kpex") && EX.o.ex.fee > 0 ? feeBad(DB(), EX.o.ex) : "");
  function exSt() {
    const x = EX?.o.ex, st = $("#kpex-st"); if (!x || !st) return;
    $("#kpex-b").innerHTML = x.car && carName(x.car) ? `🚚 <b>${esc(carName(x.car))}</b> <span class="hint">· đổi</span>` : '🚚 Chưa chọn đơn vị nhận tiền <span class="hint">· bấm để chọn</span>';
    $("#kpex-w").hidden = !x.fee;
    for (const b of document.querySelectorAll("#kpex-m button")) b.classList.toggle("on", b.dataset.kpexm === x.method);
    st.innerHTML = !x.fee ? "Không có thì để trống. Shop chịu, không cộng vào tiền khách nợ." : `Ghi <b>${vnd(x.fee)} đ</b> vào chi phí của shop, không cộng vào tiền khách nợ. ` + (x.paid > x.fee ? '<b style="color:var(--bad)">Số đã trả lớn hơn chi phí.</b>' : x.paid === x.fee ? "Đã trả đủ: trừ Tồn quỹ ngay." : `Còn nợ <b class="pos">${vnd(x.fee - x.paid)} đ</b>${x.car ? ` với ${esc(carName(x.car))}` : ' · <b style="color:var(--bad)">chọn đơn vị để biết shop nợ ai</b>'}.`);
  }
  // o: nơi giữ số đang nhập (phiếu bán đang soạn, đơn giao đang mở); k: phiếu sắp hàng
  function exBox(o, k, pick) {
    if (!o.ex) { const { what, ...x } = exOf(k, null); o.ex = { ...x, what: "", all: x.paid === x.fee }; }
    EX = { pick, o }; const x = o.ex; setTimeout(exSt, 0);
    return `<div id="kpex"><label class="f" for="kpex-f">Chi phí phát sinh, vận chuyển (nếu có)</label><div class="row" style="gap:8px;flex-wrap:wrap"><input id="kpex-f" class="in" inputmode="numeric" style="flex:1 1 120px;min-width:0" value="${x.fee ? vnd(x.fee) : ""}" placeholder="Số tiền"><input id="kpex-n" class="in" maxlength="200" style="flex:2 1 170px;min-width:0" value="${esc(x.what)}" placeholder="Nội dung, VD: bốc xếp"></div>
<div id="kpex-w"${x.fee ? "" : " hidden"}><label class="f" for="kpex-pd">Đã trả</label><div class="row" style="gap:6px"><input id="kpex-pd" class="in" inputmode="numeric" style="max-width:160px" value="${x.paid ? vnd(x.paid) : ""}" placeholder="0"><button type="button" class="btn g s" data-kpex0 data-nopin>Chưa trả</button><button type="button" class="btn g s" data-kpexf data-nopin>Trả đủ</button></div>
<div class="seg" id="kpex-m" style="margin-top:8px"><button type="button" data-kpexm="cash" data-nopin>Tiền mặt</button><button type="button" data-kpexm="transfer" data-nopin>Chuyển khoản</button></div>
<button type="button" class="btn g" id="kpex-b" data-kpexp data-nopin style="width:100%;text-align:left;justify-content:flex-start;margin-top:8px"></button></div><div class="hint" id="kpex-st" style="margin:4px 2px"></div></div>`;
  }
  document.addEventListener("input", (e) => {
    const t = e.target, x = EX?.o.ex; if (!x || !t.closest?.("#kpex")) return;
    if (t.id === "kpex-n") { x.what = t.value; return; }
    const n = num(t.value); t.value = n ? vnd(n) : "";
    if (t.id === "kpex-f") { x.fee = n; if (x.all) { x.paid = n; $("#kpex-pd").value = t.value; } } // mặc định đã trả đủ, như khoản chi thường
    if (t.id === "kpex-pd") { x.paid = n; x.all = false; }
    exSt();
  });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest?.('#kpex button,#sh [data-ok],#sh [data-gha="confirm"]'); if (!t || !EX) return;
    const stop = () => { e.stopPropagation(); e.preventDefault(); };
    if (!t.closest("#kpex")) { const m = exBad(); if (m) { stop(); toast(m, 5000); } return; }
    stop(); const x = EX.o.ex, d = t.dataset;
    if ("kpex0" in d) { x.paid = 0; x.all = false; } else if ("kpexf" in d) { x.paid = x.fee; x.all = true; } else if (d.kpexm) x.method = d.kpexm;
    else if ("kpexp" in d) { const id = await pick(x.car); if (id != null) x.car = id; }
    const i = $("#kpex-pd"); if (i) i.value = x.paid ? vnd(x.paid) : ""; exSt();
  }, true);

  /* ---------- chọn đơn vị (lớp phủ riêng, không đụng bảng của app) ---------- */
  function pick(cur, kd = "") {
    return new Promise((res) => {
      const ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpvcov";
      const done = (v) => { ov.remove(); res(v); };
      const draw = (q = "", add = false) => {
        const k = q.trim().toLowerCase(), L = cars(false, kd).filter((x) => !k || String(x.name).toLowerCase().includes(k) || String(x.phone || "").includes(k));
        ov.innerHTML = `<div class="kpbox" style="max-width:460px;width:100%;max-height:85vh;overflow:auto"><h2 style="margin:0 0 8px">Chọn ${W[kd].mot}</h2>
${add ? form({ kind: kd }, true) : `<input id="kpvcq" class="in" placeholder="Tìm tên, số điện thoại" value="${esc(q)}" style="width:100%;margin:0 0 8px">
${L.map((x) => `<button class="btn g" data-kpvcto="${esc(x.id)}" style="display:block;width:100%;text-align:left;margin:0 0 6px${x.id === cur ? ";border-color:var(--ac)" : ""}"><b>${esc(x.name)}</b>${x.phone ? ` <span class="hint">· ${esc(x.phone)}</span>` : ""}${+x.hh > 0 ? ` <span class="hint">· ${hhT(x.hh)}</span>` : ""}</button>`).join("") || `<div class="hint" style="margin:0 0 8px">Chưa có ${W[kd].mot} nào.</div>`}
<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn" data-kpvcnew>+ Thêm mới</button>${cur ? '<button class="btn g" data-kpvcto="">Bỏ chọn</button>' : ""}<button class="btn g" data-kpvcx>Đóng</button></div>`}</div>`;
        const q2 = $("#kpvcq", ov); if (q2) { q2.oninput = () => { const p = q2.selectionStart; window.kpGiu(() => draw(q2.value)); const n = $("#kpvcq", ov); n.focus(); try { n.setSelectionRange(p, p); } catch {} }; }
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
  const hhT = (v) => String(+v).replace(".", ",") + "%"; // % hoa hồng đặt sẵn (CR-086)
  const form = (x, inPick) => `<label class="f" for="vc-n">Tên ${W[kdOf(x)].mot}</label><input id="vc-n" class="in" style="width:100%" data-kd="${kdOf(x)}" value="${esc(x.name || "")}" ${x.id ? `data-dx="${esc(x.id)}"` : ""} placeholder="${W[kdOf(x)].vd}">
<label class="f" for="vc-p">Số điện thoại</label><input id="vc-p" class="in" inputmode="tel" style="width:100%" value="${esc(x.phone || "")}">
${kdOf(x) ? `<label class="f" for="vc-hh">Hoa hồng đặt sẵn (% tiền hàng)</label><input id="vc-hh" class="in" inputmode="decimal" style="max-width:160px" value="${+x.hh > 0 ? String(x.hh).replace(".", ",") : ""}" placeholder="VD: 5"><div class="hint" style="margin:4px 2px">Chọn người này trên phiếu bán thì app tự điền tiền hoa hồng, vẫn sửa được từng đơn. Để trống thì điền tay.</div>` : ""}
<label class="f" for="vc-a">Địa chỉ</label><input id="vc-a" class="in" style="width:100%" value="${esc(x.addr || "")}">
<label class="f" for="vc-t">Ghi chú</label><input id="vc-t" class="in" style="width:100%" value="${esc(x.note || "")}">
<div class="row" style="gap:6px;margin-top:10px"><button class="btn" data-kpvcsave>Lưu</button><button class="btn g" ${inPick ? "data-kpvcback" : x.id ? `data-kpvcv="${esc(x.id)}"` : "data-kpvchome"}>Quay lại</button></div>`;
  async function save(box, id) {
    const v = (s) => ($(s, box)?.value || "").replace(/\s+/g, " ").trim();
    const name = v("#vc-n"), kd = $("#vc-n", box)?.dataset.kd || ""; if (!name) { toast("Nhập tên " + W[kd].mot); return null; }
    const old = id ? raw("carriers")[id] : null, d = { ...(old || {}), name: name.slice(0, 80), phone: v("#vc-p").slice(0, 30), addr: v("#vc-a").slice(0, 200), note: v("#vc-t").slice(0, 300), updatedAt: Date.now() };
    if (kd) {
      const t = v("#vc-hh").replace("%", "").trim().replace(",", "."), n = Math.round(+t * 100) / 100;
      if (t && !(/^\d+(\.\d+)?$/.test(t) && n <= 100)) { toast("Hoa hồng đặt sẵn là số từ 0 đến 100, VD: 5 hoặc 2,5"); $("#vc-hh", box)?.focus(); return null; }
      if (n > 0 || +old?.hh > 0) d.hh = n; // để trống: 0, người chưa từng đặt thì không thêm trường
    }
    if (!old) Object.assign(d, { ...(kd ? { kind: kd } : {}), br: here(), at: Date.now(), by: A().me || "", byName: (A().myNm && A().myNm()) || "" });
    try {
      const ref = id ? A().db.doc("carriers/" + id) : A().db.collection("carriers").doc();
      if (old) { const { share, br, ...up } = d; await ref.update(up); } else await ref.set(d); // sửa: không ghi đè nơi, dùng chung máy khác vừa đổi (CR-014 A)
      toast(old ? "Đã lưu" : "Đã thêm " + name); return id || ref.id;
    } catch (er) { toast("Chưa lưu được: " + (er?.message || "thử lại"), 5000); return null; }
  }

  /* ---------- danh bạ, công nợ ---------- */
  const sh = (h) => { A().sheet(h); const s = $("#sh"); if (s) { s.onclick = onSheet; delete s.dataset.kpvc; } };
  function home(kd = HK) {
    HK = kd = kd === "sale" ? kd : ""; const w = W[kd];
    const B = Object.entries(A().BRS || {}).filter(([, b]) => b && b.status !== "deleted"), main = !here() && B.length;
    if (KF !== "all" && KF !== "main" && !B.some(([id]) => id === KF)) KF = "all";
    const L = cars(true, kd).filter((x) => !main || KF === "all" || (x.br || "main") === KF).map((x) => ({ ...x, s: carStat(DB(), x.id) })), T = L.reduce((a, x) => a + Math.max(0, x.s.owe), 0);
    const seg = main ? `<div class="seg" id="kpvcf" style="margin:0 0 8px;flex-wrap:wrap">${[["all", "Tất cả"], ["main", "Cửa hàng chính"], ...B.map(([id, b]) => [id, b.name || id])].map(([k, l]) => `<button data-kpvcf="${esc(k)}" class="${KF === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>` : "";
    const tag = (x) => (main ? ` <span class="hint">· ${esc(x.br ? brName(x.br) : "Cửa hàng chính")}${Array.isArray(x.share) && x.share.length ? " · dùng chung" : ""}</span>` : "");
    sh(`<h2 style="margin:0 0 4px">${w.ic} ${w.ten}</h2><div class="hint" style="margin:0 0 8px" data-kpvcl>${w.gt}</div>
${seg}<div class="tot" style="margin:0 0 8px"><span><b>Tổng đang nợ</b></span><b class="money ibig ${T ? "pos" : ""}" id="kpvctot">${vnd(T)} đ</b></div>
${L.map((x) => `<button class="btn g" data-kpvcv="${esc(x.id)}" style="display:flex;width:100%;justify-content:space-between;text-align:left;margin:0 0 6px;gap:8px"><span><b>${esc(x.name)}</b>${x.phone ? ` <span class="hint">· ${esc(x.phone)}</span>` : ""}${tag(x)}</span><span class="${x.s.owe > 0 ? "pos" : "hint"}" style="text-align:right">${x.s.owe > 0 ? "Nợ " + vnd(x.s.owe) + " đ" : x.s.owe < 0 ? "Trả trước " + vnd(-x.s.owe) + " đ" : "Hết nợ"}${cyT(x.s)}</span></button>`).join("") || `<div class="hint">Chưa có ${w.mot} nào.</div>`}
<div class="row" style="gap:6px;margin-top:8px"><button class="btn" data-kpvcadd>${w.them}</button><button class="btn g" data-kpvcclose>Đóng</button></div>`);
  }
  let SUA = ""; // đơn vị đang sửa ngay trên bảng (CR-082)
  const suaR = (t) => !!t.trip && t.fee > 0 && !t.mm && !t.cny && Object.values(raw("capital")).some((x) => live(x) && x.trip === t.trip), suaP = (p) => p.status !== "deleted" && !p.mm && !p.cny;
  const oSua = (k, id, v, l) => `<input class="in" inputmode="numeric" data-${k}="${esc(id)}" data-was="${Math.round(+v || 0)}" value="${vnd(v)}" aria-label="${l}" style="width:112px;max-width:100%;min-height:44px;text-align:right;padding:4px 8px">`;
  const docSua = () => { const L = (k) => [...document.querySelectorAll(`#sh [data-${k}]`)].map((i) => ({ id: i.dataset[k], was: +i.dataset.was, v: num(i.value) })).filter((r) => r.v !== r.was); return { rows: L("kpvf"), pays: L("kpvp") }; };
  function xemSua(owe) {
    const k = docSua(), n = k.rows.length + k.pays.length, d = k.rows.reduce((a, r) => a + r.v - r.was, 0) - k.pays.reduce((a, r) => a + r.v - r.was, 0);
    const e = $("#kpvsx"); if (e) e.innerHTML = n ? `Đổi ${n} dòng. Còn nợ ${vnd(owe)} → <b>${vnd(owe + d)} đ</b>` : `Còn nợ <b>${vnd(owe)} đ</b>`; try { A().dirty = n > 0; } catch { /* bỏ qua */ }
  }
  function view(id) {
    if (SUA !== id) SUA = "";
    const x = raw("carriers")[id]; if (!live(x)) return home(); HK = kdOf(x); const w = W[HK];
    const s = carStat(DB(), id), pays = Object.entries(raw("carpay")).filter(([, p]) => p.car === id).map(([pid, p]) => ({ id: pid, ...p })).sort((a, b) => b.at - a.at);
    const pay = R("i_edit") && !here();
    sh(`<button class="btn g s" data-kpvchome style="margin-bottom:8px">‹ ${w.ten}</button><h2 style="margin:0">${w.ic} ${esc(x.name)}</h2>
<div class="hint" style="margin:2px 0 8px">${[+x.hh > 0 && "Hoa hồng " + hhT(x.hh), x.phone, x.addr, x.note].filter(Boolean).map(esc).join(" · ")}</div>
<div class="tot"><span>${w.tong}</span><b class="money">${vnd(s.fee)} đ</b><span>Đã trả</span><b class="money">${vnd(s.paid)} đ</b><span><b>${s.owe < 0 ? "Đang trả trước" : "Còn nợ"}</b></span><b class="money ibig ${s.owe > 0 ? "pos" : ""}">${vnd(Math.abs(s.owe))} đ</b></div>${s.cny > 0 ? `<div class="hint" style="margin:4px 0">Trong đó còn nợ <b>${tn(s.cny)} tệ</b>, tạm tính theo tỷ giá trên phiếu.</div>` : ""}
<div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${s.owe > 0 && pay ? `<button class="btn" data-kpvcpay="${esc(id)}">💵 Thanh toán</button>` : ""}${R("k_edit") ? `<button class="btn g" data-kpvced="${esc(id)}">Sửa</button>` : ""}${R("k_del") && !s.trips.length && !pays.length ? `<button class="btn g" data-kpvcdel="${esc(id)}">Xóa</button>` : ""}${pay && !SUA && (s.trips.some(suaR) || pays.some(suaP)) ? `<button class="btn g" data-kpvsua data-nopin>${w.sua}</button>` : ""}</div>${SUA ? HK ? '<div class="note">Sửa hoa hồng từng đơn, số tiền từng lần trả. Chi phí, Tồn quỹ và nợ tự tính lại. Hoa hồng trừ lại thì sửa ở phiếu khách trả hàng.</div>' : '<div class="note">Sửa phí từng chuyến, số tiền từng lần trả. Chi phí, Tồn quỹ và nợ của đơn vị tự tính lại. Cước nhập vải và khoản trả bằng tệ thì sửa ở phiếu.</div>' : ""}
${s.owe > 0 && !pay ? `<div class="hint">${here() ? "Nhân viên chi nhánh xem được nợ, cửa hàng chính trả." : "Cần quyền ghi chi phí để trả nợ."}</div>` : ""}
<h3 style="margin:14px 0 6px">${w.bang}</h3>${s.trips.length ? `<div class="wrapx"><table class="inv-tb"><thead><tr><th>Ngày · nội dung</th><th class="r">${w.phi}</th><th class="r">Đã trả</th><th class="r">Còn nợ</th></tr></thead><tbody>${s.trips.slice().reverse().map((t) => `<tr><td>${day(t.at)} · ${esc(t.note || t.cat)}${t.cny ? ` <span class="hint">· ${tn(t.cny)} tệ${t.cnyOwe ? `, còn ${tn(t.cnyOwe)} tệ` : ""}</span>` : ""}</td><td class="r">${SUA && suaR(t) ? oSua("kpvf", t.trip, t.fee, "Phí chuyến " + day(t.at)) : vnd(t.fee)}</td><td class="r">${vnd(t.paid)}</td><td class="r ${t.owe ? "pos" : ""}">${vnd(t.owe)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="hint">${w.rong}</div>`}
<h3 style="margin:14px 0 6px">Các lần trả</h3>${pays.length ? pays.map((p) => `<div class="sb" style="padding:6px 0;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${day(p.at)} · ${SUA && suaP(p) ? oSua("kpvp", p.id, p.amount, "Số tiền trả ngày " + day(p.at)) : `<b>${vnd(p.amount)} đ</b>`}${p.cny ? ` (${tn(p.cny)} tệ × ${tn(p.rate)})` : ""} · ${p.method === "transfer" ? "chuyển khoản" : "tiền mặt"}${p.byName ? " · 👤 " + esc(p.byName) : ""}${p.note ? " · " + esc(p.note) : ""}${p.status === "deleted" ? " · <b>đã hủy</b>" : ""}</span>${p.status !== "deleted" && pay && !SUA ? `<button class="btn g s" data-kpvcun="${esc(p.id)}">Hủy</button>` : ""}</div>`).join("") : '<div class="hint">Chưa trả lần nào.</div>'}${SUA ? '<div style="position:sticky;bottom:0;background:var(--card,#fff);border-top:1px solid var(--line);padding:8px 0;margin-top:12px;box-shadow:0 48px 0 var(--card,#fff)"><div id="kpvsx"></div><div class="row" style="margin-top:8px"><button class="btn" data-kpvsok data-nopin>Lưu</button><button class="btn g" data-kpvshuy data-nopin>Hủy</button></div></div>' : ""}`);
    $("#sh").dataset.kpvc = id;
    if (SUA) { xemSua(s.owe); for (const i of document.querySelectorAll("#sh [data-kpvf],#sh [data-kpvp]")) i.oninput = () => { const n = num(i.value); i.value = n ? vnd(n) : ""; xemSua(s.owe); }; }
  }
  const tn = (v) => (Math.round((+v || 0) * 100) / 100).toLocaleString("vi-VN"), dec = (s) => { const v = parseFloat(String(s ?? "").replace(/\s/g, "").replace(",", ".")); return v > 0 ? v : 0; };
  const cyT = (s) => (s.cny > 0 ? `<small style="display:block" class="hint">trong đó ${tn(s.cny)} tệ</small>` : "");
  function payForm(id, vn1) { // đang nợ tệ thì mở sẵn ở tệ (CR-041)
    const s = carStat(DB(), id), x = raw("carriers")[id], fx = s.cny > 0 && !vn1, rate = fx && window.kpTg ? window.kpTg.lastRate() : 0;
    const sw = s.cny > 0 ? `<div class="row" style="gap:8px;align-items:center;margin:0 0 6px"><span>Trả bằng</span><div class="seg" style="margin:0"><button data-kpvccur="vnd" class="${fx ? "" : "on"}">Đồng</button><button data-kpvccur="cny" class="${fx ? "on" : ""}">Tệ</button></div></div>` : "";
    sh(`<h2 style="margin:0 0 4px">💵 Trả ${esc(x?.name || "")}</h2><div class="hint" style="margin:0 0 8px">Đang nợ <b>${vnd(s.owe)} đ</b>. ${s.cny > 0 ? ` Trong đó <b>${tn(s.cny)} tệ</b>.` : ""} Tiền trừ vào chuyến cũ nhất trước, trả một phần được.</div>${sw}
${fx ? `<div class="row" style="gap:6px;flex-wrap:nowrap"><div style="flex:1;min-width:0"><label class="f" for="kpvc-cny">Số tệ trả</label><input id="kpvc-cny" class="in" inputmode="decimal" style="width:100%" value="${String(s.cny).replace(".", ",")}"></div><div style="flex:1;min-width:0"><label class="f" for="kpvc-rate">Tỷ giá hôm trả (đ/tệ)</label><input id="kpvc-rate" class="in" inputmode="numeric" style="width:100%" value="${rate ? vnd(rate) : ""}"></div></div><div class="hint" style="margin:6px 0">Trừ Tồn quỹ <b id="kpvc-ra"></b></div>` : `<label class="f" for="kpvc-amt">Số tiền trả</label><div class="row" style="gap:6px"><input id="kpvc-amt" class="in" inputmode="numeric" style="max-width:200px" value="${vnd(s.owe)}"><button class="btn g s" data-kpvcall="${s.owe}">Trả hết</button></div>`}
<div class="seg" id="kpvc-pm" style="margin-top:8px"><button data-m="cash" class="on">Tiền mặt</button><button data-m="transfer">Chuyển khoản</button></div>
<label class="f" for="kpvc-note">Ghi chú</label><input id="kpvc-note" class="in" style="width:100%">
<div class="row" style="gap:6px;margin-top:10px"><button class="btn" data-kpvcpaid="${esc(id)}">Lưu lần trả</button><button class="btn g" data-kpvcv="${esc(id)}">Quay lại</button></div>`);
    const cy = $("#kpvc-cny"), rt = $("#kpvc-rate"), sum = () => { $("#kpvc-ra").textContent = vnd(dec(cy.value) * num(rt.value)) + " đ"; };
    if (cy) { cy.oninput = sum; rt.oninput = () => { const n = num(rt.value); rt.value = n ? vnd(n) : ""; sum(); }; sum(); }
    $("#sh").dataset.kpvc = id;
    const i = $("#kpvc-amt"); if (i) i.oninput = () => { const n = num(i.value); i.value = n ? vnd(n) : ""; };
  }
  async function onSheet(e) {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if ("kpvcclose" in d) return A().close();
    if ("kpvchome" in d) return home();
    if (d.kpvcf) { KF = d.kpvcf; return home(); }
    if (d.kpvcv) return view(d.kpvcv);
    if ("kpvcadd" in d) return sh(`<h2 style="margin:0 0 8px">Thêm ${W[HK].mot}</h2>${form({ kind: HK })}`);
    if (d.kpvced) return sh(`<h2 style="margin:0 0 8px">Sửa ${W[HK].mot}</h2>${form({ id: d.kpvced, ...raw("carriers")[d.kpvced] })}`);
    if ("kpvcsave" in d && !b.disabled) { const ed = $("#vc-n")?.dataset.dx || null, id = await save($("#sh"), ed); if (id) setTimeout(() => view(id), 200); return; }
    if (d.kpvcdel) {
      if (!(await A().ask(`Xóa ${W[HK].mot} này? Chưa có khoản nào nên xóa không ảnh hưởng số liệu.`))) return view(d.kpvcdel);
      try { await A().db.doc("carriers/" + d.kpvcdel).delete(); toast("Đã xóa"); } catch (er) { toast("Chưa xóa được: " + (er?.message || ""), 5000); }
      return setTimeout(home, 200);
    }
    if ("kpvsua" in d) { const id = $("#sh").dataset.kpvc; if (window.kpPinGate && !(await window.kpPinGate("sửa bảng công nợ"))) return; if ($("#sh").dataset.kpvc === id) { SUA = id; view(id); } return; }
    if ("kpvshuy" in d) { try { A().dirty = false; } catch { /* bỏ qua */ } SUA = ""; return view($("#sh").dataset.kpvc); }
    if ("kpvsok" in d) {
      const id = $("#sh").dataset.kpvc, k = docSua(), n = k.rows.length + k.pays.length, xong = () => { try { A().dirty = false; } catch { /* bỏ qua */ } SUA = ""; };
      if (!n) { xong(); return view(id); }
      if ([...k.rows, ...k.pays].some((r) => !r.v)) return toast("Số tiền phải lớn hơn 0. Muốn bỏ thì mở phiếu, hoặc bấm Hủy lần trả", 5000);
      b.disabled = true;
      const ok = await api({ a: "fix", id: newId(), car: id, rows: k.rows.map((r) => ({ trip: r.id, was: r.was, fee: r.v })), pays: k.pays.map((r) => ({ id: r.id, was: r.was, amount: r.v })) }, "sửa bảng công nợ");
      b.disabled = false; if (!ok) return;
      if (window.kpTicket) window.kpTicket.used = Date.now(); xong(); toast(`Đã sửa ${n} dòng, công nợ đã tính lại`); return setTimeout(() => view(id), 250);
    }
    if (d.kpvcpay) return payForm(d.kpvcpay);
    if (d.kpvccur) return payForm($("#sh").dataset.kpvc, d.kpvccur === "vnd");
    if (d.kpvcall) { const i = $("#kpvc-amt"); if (i) i.value = vnd(d.kpvcall); return; }
    if (b.closest("#kpvc-pm")) { for (const x of b.parentElement.children) x.classList.toggle("on", x === b); return; }
    if (d.kpvcpaid) {
      const cy = $("#kpvc-cny"), cny = cy ? Math.round(dec(cy.value) * 100) / 100 : 0, rate = num($("#kpvc-rate")?.value), amount = cy ? Math.round(cny * rate) : num($("#kpvc-amt")?.value), method = $("#kpvc-pm .on")?.dataset.m || "cash";
      if (cy && !cny) return toast("Nhập số tệ trả"); if (cy && !(rate >= 100)) return toast("Nhập tỷ giá (đồng cho 1 tệ)");
      if (!amount) return toast("Nhập số tiền trả");
      b.disabled = true;
      const ok = await api({ a: "pay", id: newId(), car: d.kpvcpaid, amount, ...(cy ? { cny, rate } : {}), method, note: $("#kpvc-note")?.value || "" });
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
  const btn = () => { const add = $("#v-khach #kadd"); if (add && !$("#kpvcbtn")) add.insertAdjacentHTML("beforebegin", '<button class="btn g" id="kpvcbtn">🚚 Đơn vị vận chuyển</button><button class="btn g" id="kpslbtn">🧑‍💼 Nhân viên sale</button>'); };
  new MutationObserver(btn).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("click", (e) => { const b = e.target.closest?.("#kpvcbtn,#kpslbtn"); if (b) { e.stopPropagation(); home(b.id === "kpslbtn" ? "sale" : ""); } }, true);

  /* ---------- cước nhập vải nợ bên vận chuyển riêng (CR-041) ---------- */
  let memo = {};
  const led = (car) => { if (!Object.keys(memo).length) setTimeout(() => { memo = {}; }, 0); return (memo["c" + car] ||= frtLedger(DB(), car)); };
  const eff = (x, z) => led(z.car).slips[x.id]?.eff ?? z.rate;
  const famt = (x) => { const z = frtOf(x); return z ? (z.C ? z.C * eff(x, z) : 0) + z.V : 0; };
  const owed = (x, z) => { const s = led(z.car).slips[x.id]; return s ? Math.round(s.cLeft * s.rate + s.vLeft) : 0; };
  const list = () => { const S = new Set(); for (const d of Object.values(raw("matmv"))) if (live(d) && frtOf(d)?.car) S.add(frtOf(d).car); for (const y of Object.values(raw("capital"))) if (live(y) && y.kind === "frt" && y.car) S.add(y.car); return [...S].map((id) => { const s = carStat(DB(), id); return { id, name: carName(id) || "(đã xóa)", owe: s.owe, cy: cyT(s) }; }).sort((a, b) => b.owe - a.owe); };
  function frForm(EX, TF, redo) {
    const f = EX?.frt, z0 = EX ? frtOf(EX) : null, x0 = EX ? { ...EX, frt: { car: "" } } : null, old = !!EX && !f && !!frtOf(x0); // phiếu cũ: cước đang nằm trong nợ NCC
    const V = { car: f?.car || "", paid: z0 ? z0.paid : 0, m: f?.method || "cash", full: false }, box = () => $("#kpfr");
    const s0 = z0?.C && z0.car ? led(z0.car).slips[EX.id] : null, on = () => !old || !!V.car;
    if (TF) TF.se = (rate, e) => (!on() ? e : s0 && s0.C > 0 ? s0.eff + (s0.cLeft / s0.C) * (rate - s0.rate) : rate);
    const fee = (c) => (TF?.sc === "cny" ? Math.round(TF.ship() * c.rate) : Math.round(c.ship)), paid = (c) => (V.full ? fee(c) : V.paid);
    V.part = (c) => (c.ship > 0 && on() ? c.ship : 0);
    V.upd = (c) => {
      const b = box(); if (!b) return; if (!(c.ship > 0)) { b.innerHTML = ""; return; }
      if (!$("#kpfr-b")) b.innerHTML = `<div class="fbsec">Bên vận chuyển</div>${old ? '<div class="hint" style="margin:0 0 6px">Cước của phiếu này đang tính chung trong nợ nhà cung cấp. Chọn bên vận chuyển thì tách ra nợ riêng.</div>' : ""}<button type="button" class="btn g" id="kpfr-b" data-kpfrp style="width:100%;text-align:left;justify-content:flex-start"></button><div id="kpfr-w"><label class="f" for="kpfr-pd">Đã trả cước</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input id="kpfr-pd" class="in" inputmode="numeric" placeholder="0" style="flex:1;min-width:0"><button type="button" class="btn g s" data-kpfr0 style="flex:none">Chưa trả</button><button type="button" class="btn g s" data-kpfrf style="flex:none">Trả đủ</button></div><div class="seg" id="kpfr-m" style="margin-top:8px"><button type="button" data-kpfrm="cash">Tiền mặt</button><button type="button" data-kpfrm="transfer">Chuyển khoản</button></div></div><div class="hint" id="kpfr-st" style="margin:6px 0 0"></div>`;
      $("#kpfr-b").innerHTML = V.car && carName(V.car) ? `🚚 <b>${esc(carName(V.car))}</b> <span class="hint">· đổi</span>` : '🚚 Chưa chọn <span class="hint">· bấm để chọn, thêm mới</span>';
      $("#kpfr-w").hidden = !on(); for (const x of document.querySelectorAll("#kpfr-m button")) x.classList.toggle("on", x.dataset.kpfrm === V.m);
      const i = $("#kpfr-pd"), p = paid(c), F = fee(c), v = p ? vnd(p) : ""; if (i.value !== v && document.activeElement !== i) i.value = v; if (V.full) i.value = v;
      const cy = TF?.sc === "cny" ? ` (${tn(TF.ship())} tệ × ${tn(c.rate)})` : "";
      $("#kpfr-st").innerHTML = !on() ? "" : p > F ? '<b style="color:var(--bad)">Số đã trả lớn hơn tiền cước</b>' : `Cước <b>${vnd(F)} đ</b>${cy}: ` + (p >= F ? "đã trả đủ, trừ Tồn quỹ ngay." : `còn nợ <b class="pos">${vnd(F - p)} đ</b>${V.car ? ` với ${esc(carName(V.car))}` : ' · <b style="color:var(--bad)">chọn bên vận chuyển để biết shop nợ ai</b>'}.`) + " Cước vẫn nằm trong giá vốn vải, không ghi thêm vào chi phí.";
    };
    V.input = (t) => { if (t.id !== "kpfr-pd") return false; V.full = false; V.paid = num(t.value); t.value = V.paid ? vnd(V.paid) : ""; return true; };
    V.click = (b) => {
      const d = b.dataset; if ("kpfrp" in d) { pick(V.car).then((id) => { if (id != null && $("#kpfr")) { V.car = id; redo(); } }); return true; }
      if ("kpfr0" in d) { V.full = false; V.paid = 0; $("#kpfr-pd").value = ""; } else if ("kpfrf" in d) V.full = true; else if (d.kpfrm) V.m = d.kpfrm; else return false;
      redo(); return true;
    };
    V.bad = (c) => (V.part(c) ? feeBad(DB(), { fee: fee(c), paid: paid(c), car: V.car }) : "");
    V.put = (c) => (V.part(c) ? { frt: { car: V.car, paid: paid(c), method: V.m } } : f ? { frt: undefined } : {});
    return V;
  }
  window.kpFr = {
    on: (x) => !!frtOf(x), amt: famt, form: frForm, list, pick, name: (id) => carName(id),
    lines: (x) => { const a = famt(x), t = a ? (x.lines || []).reduce((s, l) => s + (+l.qty || 0) * (+l.price || 0), 0) : 0; return t > 0 ? x.lines.map((l) => ({ ...l, price: l.price * (1 - a / t) })) : x.lines; },
    // Phần cước của Vốn thực tế; đơn vị có cả phí khác còn nợ thì bù trừ trong cùng đơn vị
    net: () => { let owe = 0, pre = 0; const E = {}; for (const x of Object.values(raw("capital"))) if (live(x) && x.kind === "exp" && x.car && x.paid === false) E[x.car] = (E[x.car] || 0) + (+x.amount || 0); for (const o of list()) { owe += Math.max(0, o.owe) - (E[o.id] || 0); pre += Math.max(0, -o.owe); } return { owe, pre }; },
    tag: (x) => { const z = frtOf(x); if (!z) return ""; const o = owed(x, z); return ` · ${esc(carName(z.car) || "không ghi bên vận chuyển")}${o ? `, <span class="pos">còn nợ ${vnd(o)} đ</span>` : ", đã trả"}`; },
    doc: (x) => { const z = frtOf(x); if (!z) return ""; const a = Math.round(famt(x)), o = owed(x, z), s = led(z.car).slips[x.id]; return `<div class="inv-n"><b>Trong tổng tiền có cước ${vnd(a)} đ</b>${z.C ? ` (${tn(z.C)} tệ × ${tn(a / z.C)})` : ""} · Bên vận chuyển: <b>${esc(carName(z.car) || "không ghi")}</b> · ${o ? `đã trả ${vnd(a - o)} đ, <b class="pos">còn nợ ${vnd(o)} đ</b>${s?.cLeft ? ` (${tn(s.cLeft)} tệ)` : ""}` : "đã trả đủ"}</div>`; },
    delMsg: (x) => { const z = frtOf(x); if (!z) return ""; const p = Math.round(famt(x)) - owed(x, z); return !z.car ? (p ? `<br><br>Cước đã trả <b>${vnd(p)} đ</b> cộng lại vào Tồn quỹ.` : "") : `<br><br>Khoản nợ cước với ${esc(carName(z.car))} của phiếu này cũng hết.${p ? ` Phần đã trả <b>${vnd(p)} đ</b> giữ là tiền trả trước; muốn lấy lại thì hủy lần trả ở màn Đơn vị vận chuyển.` : ""}`; },
  };

  /* ---------- app gọi vào ---------- */
  let NO = null;
  const back1 = (trip, sale) => {
      const cp = raw("carpay"), T = Object.values(raw("capital")).filter((x) => live(x) && x.kind === "exp" && x.trip === trip); if (!T.length) return "";
      const keep = (x) => x.carpay && live(cp[x.carpay]), L = T.filter((x) => !keep(x)), K = T.filter(keep), sum = (a) => a.reduce((s, x) => s + (+x.amount || 0), 0); // giống tripDelIds ở server
      const fee = sum(L), paid = sum(L.filter((x) => x.paid !== false)), kept = sum(K), car = carName(T[0].car);
      return `<br><br>${fee ? `${sale ? "Hoa hồng" : "Phí vận chuyển"} <b>${vnd(fee)} đ</b> của phiếu cũng bị xóa khỏi chi phí.` : ""}${paid ? ` Phần đã trả lúc ghi phiếu <b>${vnd(paid)} đ</b> sẽ cộng lại vào Tồn quỹ.` : ""}${fee > paid ? ` Hết khoản nợ ${vnd(fee - paid)} đ${car ? " với " + esc(car) : ""}.` : ""}${kept ? ` Phần <b>${vnd(kept)} đ</b> đã trả cho ${car ? esc(car) : sale ? "nhân viên sale" : "đơn vị vận chuyển"} ở màn ${sale ? "Nhân viên sale" : "Công nợ vận chuyển"} vẫn giữ là chi phí; muốn bỏ thì hủy lần trả đó trước.` : ""}`;
    };
  window.kpVc = {
    hh: (id) => { const x = id && raw("carriers")[id]; return live(x) && kdOf(x) ? +x.hh || 0 : 0; }, // % hoa hồng đặt sẵn (CR-086)
    open: (kd, br) => { if (br !== undefined) KF = br || "main"; home(kd === "sale" ? "sale" : ""); },
    pick, cars, name: carName, kind: kdOf,
    feeBad: (z) => feeBad(DB(), z),
    // Ai còn nợ, cho Trang chủ: số người và lúc gần nhất. Trang chủ vẽ lại liên tục nên nhớ 3 giây.
    no: (kd) => { const t = Date.now(); if (!NO || t - NO.t > 3000) { NO = { t, "": { n: 0, at: 0 }, sale: { n: 0, at: 0 } }; for (const [id, x] of Object.entries(raw("carriers"))) { if (!live(x)) continue; const s = carStat(DB(), id); if (s.owe > 0) { const o = NO[kdOf(x)]; o.n++; for (const z of s.trips) if (z.owe > 0) o.at = Math.max(o.at, z.at); } } } return NO[kd || ""]; },
    // Vốn thực tế: khoản chưa trả tách theo loại; người nào âm (trừ hoa hồng sau khi đã trả đủ) là shop trả trước
    von: () => { const E = {}, r = { tru: 0, sale: 0, pre: 0 }; for (const x of Object.values(raw("capital"))) if (live(x) && x.kind === "exp" && x.car && x.paid === false && kdOf(raw("carriers")[x.car])) E[x.car] = (E[x.car] || 0) + (+x.amount || 0); for (const v of Object.values(E)) { r.tru += v; r.sale += Math.max(0, v); r.pre += Math.max(0, -v); } return r; },
    view, // kamy-chung.js vẽ lại thẻ sau khi đổi dùng chung
    stat: (id) => carStat(DB(), id), // công nợ một đơn vị: { fee, paid, owe, trips }
    // Trường lưu kèm phiếu trở hàng (HTML_FIXES.van_chuyen)
    fields: (S) => (+S?.fee > 0 ? { car: S.car || "", feePd: +S.feePd || 0, feeM: S.feeM || "cash" } : { car: "", feePd: 0 }),
    // Phiếu bán vừa làm từ phiếu sắp hàng có phí: ghi phí
    fee: async (pick, move) => { const k = (A().PK || []).find((x) => x.id === pick) || raw("picks")[pick]; const ex = EX?.pick === pick ? EX.o.ex : null; EX = null; if (!k || k.br || !(+(ex || k).fee > 0)) return; if (!(await api({ a: "fee", pick, move, ...(ex ? { ex } : {}) }))) setTimeout(() => toast(`Đã bán xong nhưng CHƯA ghi được chi phí ${vnd((ex || k).fee)} đ. Vào Chi phí ghi lại khoản này.`, 12000), 300); },
    exBox,
    unfee: async (move) => { if (Object.values(raw("capital")).some((x) => x?.trip === "mv-" + move)) await api({ a: "unfee", move }); },
    // Câu báo trước khi hủy phiếu có phí: phần đã trả cộng lại vào Tồn quỹ
    backMsg: (trip) => { const m = /^(mv|bm)-(.+)$/.exec(trip); return back1(trip) + (m ? back1("sl-" + m[2], 1) : ""); },
    // Dòng phí trên phiếu: đơn vị, đã trả, còn nợ
    feeTxt: (k) => {
      if (!(+k?.fee > 0)) return "";
      const pd = k.feePd === undefined ? +k.fee : Math.min(+k.feePd || 0, +k.fee);
      return `${k.car && carName(k.car) ? ` · ${esc(carName(k.car))}` : ""}${pd >= +k.fee ? " · đã trả" : ` · <b class="pos">còn nợ ${vnd(+k.fee - pd)} đ</b>`}`;
    },
  };
})();
