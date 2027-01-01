/*
 * kamy-giaohang.js – đơn giao từ phiếu sắp hàng (CR-012, docs/spec/03 mục 3.8). Chạy SAU kamy-chuyen.js.
 * Đơn nằm ở nhóm delis, chỉ ghi qua /api/giao hoặc kèm phiếu (trường giao của ships, picks); luật: local/giaohang.mjs.
 * App gọi vào window.kpGh ở các chỗ chèn bằng HTML_FIXES don_giao (local/server.mjs).
 */
(function () {
  "use strict";
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const vn = (v) => (+v || 0).toLocaleString("vi-VN"), numIn = (s) => +String(s ?? "").replace(/\D/g, "") || 0;
  const toast = (s, ms) => g(() => A().toast(s, ms));
  const cell = (l) => [l.code, l.color, l.size || ""].join("|"), key = (l) => l.color + "__" + (l.size || "");
  const sum = (L, f = "qty") => (L || []).reduce((a, l) => a + (+l[f] || 0), 0), ten = (l) => [l.code, l.color, l.size].filter(Boolean).join(" ");
  const when = (t) => (t ? new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "");
  let D = {}, W = [], tab = "need", st = null; // đơn giao; người giao đang hoạt động; tab đang xem; đơn đang mở { id, st, U, paid, touched, method }
  const picks = () => g(() => A().PK, []) || [], pickOf = (id) => picks().find((k) => k.id === id);
  const live = (id) => { const d = D[id], k = d && pickOf(id); return d && (d.st === "wait" || d.st === "x" || (d.st === "todo" && k && k.status !== "done")) ? d : null; };
  const me = () => g(() => window.kpXf.me(), {}) || {};
  const canOk = () => { const w = me(); return !!w.ok && !w.branch; };
  const canGiao = () => { const w = me(); return !w.branch && (!!window.KPME?.owner || !!g(() => A().R("j_give"), false) || !!g(() => A().R("s_pick"), false)); };
  const ST = { todo: ["Chờ giao", "o"], wait: ["Chờ xác nhận cuối", "o"], x: ["Người giao xin hủy", "r"], done: ["Hoàn tất", "g"], cancel: ["Đã hủy", ""] };
  const kh = (d, k) => { const s = k || d; return s.br ? "🏬 " + (g(() => A().BRS[s.br].name, "") || "Chi nhánh") : g(() => A().PA[s.partner].name, "") || (s.partner ? "(đã xóa khỏi danh bạ)" : "Khách lẻ"); };

  const css = document.createElement("style");
  css.textContent = `#kpgh .kpxdiff td{background:#fef3c7;color:#713f12}#kpgh td input{width:104px;min-height:44px;text-align:right;font:inherit;font-size:16px;border:1.5px solid var(--line,#e4dfdb);border-radius:10px;padding:4px 8px;background:var(--bg,#fff);color:var(--ink,#161616)}
#kpgh .kpxb{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#kpgh .kpxb .btn{min-height:46px}#kpgh .kpgm{padding-left:12px}
@media(max-width:520px){#kpgh .kpgt td:nth-child(5),#kpgh .kpgt th:nth-child(5){display:none}#kpgh .kpgt td,#kpgh .kpgt th{padding-left:5px;padding-right:5px}#kpgh td input{width:92px}}`;
  document.head.appendChild(css);

  async function post(b, need) {
    const go = async () => {
      try {
        const r = await fetch("/api/giao", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) });
        return { status: r.status, ...(await r.json().catch(() => ({}))) };
      } catch { return { status: 0 }; }
    };
    let r = await go();
    if (r.status === 428 && need && window.kpPinGate) {
      if (window.kpTicket) window.kpTicket.dead = true;
      if (!(await window.kpPinGate(need))) return false;
      r = await go();
    }
    if (r.status === 200) { if (need && window.kpTicket) window.kpTicket.used = Date.now(); if (r.doc) D[b.id] = r.doc; draw(); return true; }
    toast(r.status === 0 ? "Chưa kết nối được server, thử lại sau." : r.status === 401 ? "Phiên đăng nhập đã hết, tải lại trang rồi đăng nhập lại." : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Chưa lưu được, thử lại sau.", 7000);
    return false;
  }
  let wAt = 0, wRun = null; // lần tải gần nhất; tài khoản giao hàng có thể vừa được tạo, vừa bị khóa
  const loadW = () => (wRun ||= loadW1().finally(() => (wRun = null)));
  async function loadW1() { try { const r = await fetch("/api/giao", { cache: "no-store" }); if (r.ok) { W = (await r.json()).items || []; wAt = Date.now(); } } catch { /* giữ danh sách cũ */ } return W; }
  const opts = (v, none) => `<option value="">${none}</option>${v && !W.some((w) => w.uid === v) ? `<option value="${h(v)}" selected>(đã khóa hoặc đã xóa)</option>` : ""}${W.map((w) => `<option value="${h(w.uid)}"${w.uid === v ? " selected" : ""}>${h(w.name)}${w.user && w.name !== w.user ? ` (${h(w.user)})` : ""}</option>`).join("")}`;

  /* ---------- ô Người giao hàng ở phiếu trở hàng, lúc chia hàng ---------- */
  let chonT = ""; // người đã chọn khi ô này không bắt buộc
  let chon = ""; // người đang chọn: màn hình vẽ lại nhiều lần khi đổi khách, đổi số
  const dflt = () => (W.some((w) => w.uid === chon) ? chon : W.length === 1 ? W[0].uid : "");
  let tuy = false; // phiếu đi thẳng chi nhánh (CR-123): không bắt buộc có người giao
  const boxIn = () => (!W.length ? "" : `<label class="f" for="kpgh-to">🛵 Người giao hàng${tuy ? " (không bắt buộc)" : ""}</label><select id="kpgh-to" class="in">${opts(tuy ? (W.some((w) => w.uid === chonT) ? chonT : "") : dflt(), tuy ? "Không, chuyển thẳng tới chi nhánh" : "Chọn người giao")}</select><div class="hint" style="margin:4px 0 0">${tuy ? "Chọn người giao thì phiếu tới chi nhánh khi người này hoàn thành." : "Đơn hiện ngay ở máy người này. Kho trừ khi người giao hoàn thành."}</div>`);
  function box(opt) {
    tuy = !!opt;
    if (!canGiao()) return "";
    const cu = JSON.stringify(W);
    if (Date.now() - wAt > 15000) loadW().then(() => { const e = document.getElementById("kpgh-box"); if (e && JSON.stringify(W) !== cu) e.innerHTML = boxIn(); });
    return `<div id="kpgh-box">${boxIn()}</div>`;
  }
  // Trả { giao } để lưu kèm phiếu, {} nếu không cần, null nếu còn thiếu.
  function boxOk(must, opt) {
    if (must && wRun && canGiao()) { toast("Đang tải danh sách người giao, bấm lại sau giây lát", 3000); return null; }
    const e = document.getElementById("kpgh-to"); if (!e || !must) return {};
    if (!e.value && opt) return {};
    if (!e.value) { toast("Chọn người giao hàng", 4000); e.focus(); return null; }
    if (opt) chonT = ""; else chon = e.value; return { giao: e.value };
  }
  document.addEventListener("change", (e) => { if (e.target.id === "kpgh-to") { if (tuy) chonT = e.target.value; else chon = e.target.value; } });
  function hop(head, body, ok, read) { // hộp nhỏ hỏi thêm một thông tin; trả giá trị hoặc null
    return new Promise((done) => {
      const ov = document.createElement("div"); ov.id = "kpxwhy"; ov.className = "kpov";
      ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>${h(head)}</h2>${body}<div class="kpe" role="alert"></div><div class="row"><button class="btn" data-ok data-nopin>${h(ok)}</button><button class="btn g" data-no data-nopin>Quay lại</button></div></div>`;
      document.body.appendChild(ov);
      const fin = (v) => { ov.remove(); done(v); };
      ov.querySelector("[data-no]").onclick = () => fin(null);
      ov.querySelector("[data-ok]").onclick = () => { const v = read(ov); if (v.error) ov.querySelector(".kpe").textContent = v.error; else fin(v); };
      ov.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); fin(null); } };
      setTimeout(() => ov.querySelector("select,textarea")?.focus(), 50);
    });
  }
  async function ask(opt) { // opt: đi thẳng chi nhánh thì không hỏi người giao (CR-123)
    if (opt) return {};
    if (!canGiao()) return {};
    await loadW(); if (!W.length) return {};
    return hop("Giao cho ai?", `<label for="kpgh-a" style="display:block;font-weight:700;margin:10px 0 6px">Người giao hàng</label><select id="kpgh-a" class="in">${opts(dflt(), "Chọn người giao")}</select>`, "Tạo và giao", (o) => { const v = o.querySelector("select").value; if (!v) return { error: "Chưa chọn người giao" }; chon = v; return { giao: v }; });
  }
  const askWhy = (head, ok) => hop(head, `<label for="kpxw" style="display:block;font-weight:700;margin:10px 0 6px">Lý do</label><textarea id="kpxw" maxlength="300"></textarea>`, ok, (o) => { const v = o.querySelector("textarea").value.trim(); return v ? { reason: v } : { error: "Chưa ghi lý do" }; });

  /* ---------- khung trong phiếu sắp hàng ---------- */
  async function pick(id) {
    const sh = document.getElementById("sh"), first = sh?.firstElementChild, k = pickOf(id), d = live(id) || (k?.status === "done" ? D[id] : null);
    if (!first || !k || (!d && (k.status === "done" || !canGiao()))) return;
    if (d && d.st !== "todo") sh.querySelectorAll("[data-pkconv],[data-pked],[data-pkdel]").forEach((b) => (b.hidden = true));
    if (canGiao() && !W.length) await loadW();
    if (sh.firstElementChild !== first || sh.querySelector("[data-kpgh]") || (!d && !W.length)) return;
    const el = document.createElement("div"), can = canGiao() && k.status !== "done" && (!d || d.st === "todo");
    el.className = "card"; el.dataset.kpgh = id; el.style.cssText = "max-width:560px;margin:12px auto 0";
    el.innerHTML = `<b>🛵 Người giao hàng</b>${d ? `: ${h(d.toName)} · ${ST[d.st][0]}` : ""}${can ? `<select class="in" style="margin-top:6px" aria-label="Người giao hàng">${opts(d?.to || "", "Chưa giao cho ai")}</select><div class="hint" style="margin:4px 0 0">Giao rồi thì người giao chốt số thực tế, cửa hàng chỉ còn xác nhận cuối.</div>` : ""}${d && d.st !== "todo" ? '<div class="row" style="margin-top:8px"><button class="btn" data-ghopen data-nopin>Mở đơn giao</button></div>' : ""}`;
    const bar = sh.querySelector("[data-x]")?.closest(".row"); if (bar) bar.before(el); else sh.appendChild(el);
    const s = el.querySelector("select"), o = el.querySelector("[data-ghopen]");
    if (o) o.onclick = (e) => { e.stopPropagation(); open(id); };
    if (s) s.onchange = async () => {
      s.disabled = true; const to = s.value;
      if (await post({ a: "assign", id, uid: to })) toast(to ? "Đã giao cho " + (W.find((w) => w.uid === to)?.name || "") : "Đã bỏ giao việc", 2500);
      setTimeout(() => { if (el.isConnected) { el.remove(); pick(id); } }, 400);
    };
  }

  /* ---------- một đơn giao ---------- */
  const giaDau = (d, k, l) => { const o = (k?.lines || []).find((x) => cell(x) === cell(l) && +x.unit > 0) || (k?.lines || []).find((x) => x.code === l.code && +x.unit > 0); return o ? Math.round(+o.unit) : g(() => window.kpGia.unit({ code: l.code, partner: d.partner || "", color: l.color, size: l.size, br: "" }), 0) || 0; };
  function open(id, giu) {
    const d = D[id]; if (!d) return false;
    const k = pickOf(id);
    if (!giu || st?.id !== id || st.st !== d.st) {
      st = { id, st: d.st, U: {}, paid: 0, touched: false, method: "cash" };
      if (d.st === "wait") for (const l of d.hold || []) st.U[cell(l)] = giaDau(d, k, l);
    }
    if (window.navMark && !giu) window.navMark(open, [id]);
    const S = st, ed = d.st === "wait" && canOk(), L = d.st === "todo" ? (k?.lines || []).map((l) => ({ ...l, need: l.qty })) : d.lines || [], P = g(() => A().P, {}) || {};
    const tong = () => L.reduce((a, l) => a + (+l.qty || 0) * (S.U[cell(l)] || 0), 0);
    if (ed && !S.touched) S.paid = d.partner ? 0 : tong();
    let last = "";
    const rows = L.map((l, i) => { const head = l.code !== last ? `<tr><td colspan="${ed ? 5 : 3}"><b>${h(l.code)}</b> ${h(P[l.code]?.name || "")}</td></tr>` : ""; last = l.code; return `${head}<tr class="${d.st !== "todo" && d.st !== "x" && +l.need !== +l.qty ? "kpxdiff" : ""}" data-ghr="${i}"><td class="kpgm">${h(l.color)}${l.size ? " · " + h(l.size) : ""}</td><td class="r">${vn(l.need)}</td><td class="r"><b>${d.st === "todo" || d.st === "x" ? "–" : vn(l.qty)}</b></td>${ed ? `<td class="r">${+l.qty ? `<input inputmode="numeric" data-ghu="${i}" value="${S.U[cell(l)] ? vn(S.U[cell(l)]) : ""}" aria-label="Giá ${h(ten(l))}">` : ""}</td><td class="r" data-ght="${i}">${vn((+l.qty || 0) * (S.U[cell(l)] || 0))}</td>` : ""}</tr>`; }).join("");
    const B = [], btn = (a, t, c = "") => B.push(`<button class="btn ${c}" data-gha="${a}" data-nopin>${t}</button>`);
    if (ed) { btn("confirm", "Xác nhận, thành đơn bán"); btn("back", "Trả lại người giao", "g"); btn("cancel", "Hủy đơn", "r"); }
    if (d.st === "x" && canOk()) { btn("agree", "Đồng ý hủy"); btn("refuse", "Không đồng ý, giao tiếp", "g"); }
    if (d.st === "done" && d.moveId && g(() => A().MV.some((m) => m.id === d.moveId), false)) btn("mv", "Xem hóa đơn", "g");
    if (d.st === "done" && d.bmove) btn("xf", "Xem phiếu chuyển hàng", "g");
    const [lab, tone] = ST[d.st];
    A().sheet(`<div id="kpgh" data-id="${h(id)}" data-st="${d.st}" data-nodirty><button class="btn g s" data-ghlist data-nopin style="margin-bottom:8px">‹ Đơn giao</button>
<div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap"><div><h2 style="margin:0">🛵 ${h(kh(d, k))}</h2><div class="hint" style="margin:2px 0 0">Phiếu sắp hàng ${h(d.no || g(() => A().ono(id), ""))} · người giao <b>${h(d.toName)}</b>${d.doneAt ? " · giao xong " + when(d.doneAt) : ""}</div></div><span class="kpxst ${tone}">${lab}</span></div>
${d.x?.reason ? `<div class="note" style="margin-top:10px">Lý do hủy: <b>${h(d.x.reason)}</b> · 👤 ${h(d.x.byName)} · ${when(d.x.at)}</div>` : ""}${d.st === "wait" ? `<div class="note" style="margin-top:10px">Kho đã trừ ${vn(sum(d.hold))} cái theo số thực tế. ${canOk() ? "Xác nhận thì mới ghi doanh thu, công nợ." : "Đang chờ người có quyền xác nhận."}</div>` : ""}
<div class="wrapx" style="margin-top:10px"><table class="inv-tb kpgt"><thead><tr><th>Màu · size</th><th class="r">Cần</th><th class="r">Thực</th>${ed ? '<th class="r">Giá</th><th class="r">Thành tiền</th>' : ""}</tr></thead><tbody>${rows}</tbody></table></div>
<div class="tot" style="margin-top:8px"><span>Số lượng</span><b>Cần ${vn(sum(L, "need"))}${d.st === "todo" || d.st === "x" ? "" : ` · Thực tế ${vn(sum(L))}`}</b>${ed ? `<span>Tiền hàng</span><b class="money" id="kpgh-tt">${vn(tong())} đ</b>` : ""}</div>
${ed ? `<label class="f" for="kpgh-pd">Khách trả${d.partner ? "" : " (khách lẻ phải trả đủ)"}</label><div class="row" style="gap:8px;flex-wrap:wrap"><input id="kpgh-pd" class="in" inputmode="numeric" style="flex:1 1 140px" value="${vn(S.paid)}"><button class="btn g" data-gha="full" data-nopin>Trả đủ</button></div><div class="seg" id="kpgh-m" style="margin-top:8px">${[["cash", "Tiền mặt"], ["transfer", "Chuyển khoản"]].map(([v, t]) => `<button data-ghm="${v}" data-nopin class="${S.method === v ? "on" : ""}">${t}</button>`).join("")}</div><div class="hint" id="kpgh-no" style="margin-top:6px"></div>` : ""}
${k?.note ? `<div class="hint" style="margin-top:6px">Ghi chú: ${h(k.note)}</div>` : ""}${ed && window.kpVc ? window.kpVc.exBox(S, k, id) : ""}
<div class="kpxb">${B.join("")}<button class="btn g" data-ghx data-nopin>Đóng</button></div>
<h3 style="margin:16px 0 6px">Nhật ký đơn</h3>${(d.hist || []).slice().reverse().map((x) => `<div class="sb" style="padding:6px 0;border-top:1px solid var(--line)">${when(x.at)} · 👤 ${h(x.byName || "")} · <b>${h(x.act)}</b>${x.txt ? " · " + h(x.txt) : ""}</div>`).join("")}</div>`);
    const sh = document.getElementById("sh"), $ = (q) => sh.querySelector(q);
    const tien = () => { const e = $("#kpgh-no"); if (!e) return; const t = tong(), no = t - S.paid; $("#kpgh-tt").textContent = vn(t) + " đ"; e.textContent = no > 0 ? (d.partner ? `Khách nợ thêm ${vn(no)} đ.` : `Còn thiếu ${vn(no)} đ.`) : no < 0 ? `Khách trả dư ${vn(-no)} đ.` : "Trả đủ."; };
    tien();
    sh.oninput = (e) => {
      const t = e.target, i = t.dataset.ghu;
      if (i !== undefined) { const l = L[i], n = numIn(t.value); S.U[cell(l)] = n; t.value = n ? vn(n) : ""; $(`[data-ght="${i}"]`).textContent = vn(l.qty * n); if (!S.touched && !d.partner) { S.paid = tong(); $("#kpgh-pd").value = vn(S.paid); } tien(); }
      if (t.id === "kpgh-pd") { S.paid = numIn(t.value); S.touched = true; t.value = vn(S.paid); tien(); }
    };
    sh.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if ("ghx" in b.dataset) return A().close();
      if ("ghlist" in b.dataset) return list();
      if (b.dataset.ghm) { S.method = b.dataset.ghm; sh.querySelectorAll("[data-ghm]").forEach((x) => x.classList.toggle("on", x === b)); return; }
      const a = b.dataset.gha; if (!a) return;
      if (a === "full") { S.paid = tong(); S.touched = true; $("#kpgh-pd").value = vn(S.paid); return tien(); }
      if (a === "mv") return A().viewOrder(d.moveId);
      if (a === "xf") return window.kpXf.open(d.bmove) || toast("Phiếu chuyển hàng này không còn");
      const BB = [...sh.querySelectorAll("[data-gha]")]; BB.forEach((x) => (x.disabled = true));
      try { await buoc(a, id, d, S, L, tong()); } finally { BB.forEach((x) => (x.disabled = false)); }
    };
    return true;
  }
  const DONE = { confirm: "Đã xác nhận, thành đơn bán", back: "Đã trả lại, hàng về kho", cancel: "Đã hủy đơn, hàng về kho", agree: "Đã hủy đơn", refuse: "Đơn quay lại máy người giao" };
  async function buoc(a, id, d, S, L, tong) {
    const b = { a, id, st: d.st }; let need = "";
    if (a === "confirm") {
      const thieu = L.find((l) => +l.qty && !S.U[cell(l)]); if (thieu) return toast(`${ten(thieu)}: chưa có giá`, 4500);
      if (!d.partner && S.paid !== tong) return toast(`Khách lẻ phải trả đủ ${vn(tong)} đ.`, 4500);
      const canh = L.filter((l) => +l.qty && S.U[cell(l)] < g(() => A().pcost(l.code, l.color), 0) && g(() => A().R("p_cost"), false)); // chỉ nhắc, vẫn cho bán
      if (!(await A().ask(`Đơn <b>${vn(sum(L))}</b> cái cho <b>${h(kh(d))}</b>, tiền hàng <b>${vn(tong)} đ</b>, khách trả <b>${vn(S.paid)} đ</b>${tong > S.paid ? `, nợ thêm <b>${vn(tong - S.paid)} đ</b>` : ""}.${canh.length ? `<br><b style="color:var(--bad)">Bán dưới giá vốn: ${canh.map((l) => h(ten(l))).join(", ")}</b>` : ""}`, "Xác nhận", "Xác nhận cuối?"))) return;
      Object.assign(b, { units: S.U, paid: S.paid, method: S.method, ...(S.ex ? { ex: S.ex } : {}) });
    }
    if (a === "back") { const r = await askWhy("Trả lại cho người giao", "Trả lại"); if (!r) return; Object.assign(b, r); }
    if (a === "cancel") {
      need = "hủy đơn giao";
      if (!window.kpPinGate) { const r = await askWhy("Hủy đơn giao", "Hủy đơn"); if (!r) return; Object.assign(b, r); }
      else { const t = window.kpTicket; if (!(t && !t.used && !t.dead && Date.now() - t.at < 60000) && !(await window.kpPinGate(need))) return; }
    }
    if (a === "agree" && !(await A().ask(`Hủy đơn giao cho <b>${h(kh(d))}</b>? Lý do: ${h(d.x?.reason || "")}. Kho không thay đổi. Phiếu sắp hàng được bỏ, vẫn xem lại được ở nhật ký hủy, xóa.`, "Đồng ý hủy", "Đồng ý hủy đơn?"))) return;
    if (a === "refuse") {
      await loadW();
      const r = await hop("Không đồng ý hủy", `<label for="kpgh-r" style="display:block;font-weight:700;margin:10px 0 6px">Ai giao tiếp</label><select id="kpgh-r" class="in">${opts(d.to, "Chọn người giao")}</select><label for="kpgh-w" style="display:block;font-weight:700;margin:10px 0 6px">Nhắn người giao (không bắt buộc)</label><textarea id="kpgh-w" maxlength="300"></textarea>`, "Giao tiếp", (o) => { const v = o.querySelector("select").value; return v ? { uid: v, reason: o.querySelector("textarea").value.trim() } : { error: "Chưa chọn người giao" }; });
      if (!r) return; Object.assign(b, r);
    }
    if (await post(b, need)) { toast(DONE[a], 3500); const con = nhom().need.length; if (con) list("need"); else open(id); }
    else if (D[id] && D[id].st !== d.st) open(id);
  }

  /* ---------- danh sách, thanh báo ---------- */
  const nhom = () => {
    const L = Object.entries(D).map(([id, d]) => ({ ...d, id })).sort((a, b) => (+b.hist?.at(-1)?.at || 0) - (+a.hist?.at(-1)?.at || 0));
    return { need: L.filter((d) => d.st === "wait" || d.st === "x"), todo: L.filter((d) => d.st === "todo" && live(d.id)), end: L.filter((d) => d.st === "done" || d.st === "cancel").slice(0, 200) };
  };
  function list(t) {
    const G = nhom(); tab = t || tab;
    if (window.navMark) window.navMark(list, [tab]);
    A().sheet(`<div id="kpghl" data-nodirty data-tab="${tab}"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">🛵 Đơn giao</h2><button class="btn g" data-ghx data-nopin>Đóng</button></div>
<div class="seg" style="margin:10px 0;flex-wrap:wrap">${[["need", "Cần xác nhận"], ["todo", "Chờ giao"], ["end", "Đã xong, đã hủy"]].map(([k, l]) => `<button data-ghtab="${k}" data-nopin class="${k === tab ? "on" : ""}">${l} (${G[k].length})</button>`).join("")}</div>
${G[tab].map((d) => { const k = pickOf(d.id), L = d.st === "todo" ? k.lines : d.lines, [lab, c] = ST[d.st]; return `<div class="pr" data-ghid="${h(d.id)}" role="button" tabindex="0" style="width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${h(kh(d, k))} · ${d.st === "wait" || d.st === "done" ? `${vn(sum(L))}${sum(L) !== sum(L, "need") ? "/" + vn(sum(L, "need")) : ""}` : vn(d.st === "todo" ? sum(L) : sum(L, "need"))} cái</div><div class="sb">🛵 ${h(d.toName)} · ${when(d.hist?.at(-1)?.at || d.at)}${d.x?.reason ? " · " + h(d.x.reason) : ""}</div><span class="kpxst ${c}" style="margin-top:4px">${lab}</span></div><span>›</span></div>`; }).join("") || '<div class="hint">Không có đơn nào ở mục này.</div>'}</div>`);
    document.getElementById("sh").onclick = (e) => {
      const b = e.target.closest("button,[data-ghid]"); if (!b) return;
      if ("ghx" in b.dataset) return A().close();
      if (b.dataset.ghtab) return list(b.dataset.ghtab);
      if (b.dataset.ghid) open(b.dataset.ghid);
    };
  }
  function draw() {
    g(() => window.kpXf.bars());
    if (!document.getElementById("ov")?.classList.contains("on")) return;
    const o = document.getElementById("kpgh"), l = document.getElementById("kpghl"), f = document.querySelector("#sh [data-kpgh]");
    if (o && D[o.dataset.id] && D[o.dataset.id].st !== o.dataset.st) g(() => open(o.dataset.id, 1));
    else if (l) { const y = document.getElementById("sh").scrollTop; g(() => list(l.dataset.tab)); document.getElementById("sh").scrollTop = y; }
    else if (f && live(f.dataset.kpgh)?.st !== "todo" && !f.querySelector("[data-ghopen]") && live(f.dataset.kpgh)) { const id = f.dataset.kpgh; f.remove(); pick(id); }
  }

  /* ---------- số liệu: đang giao khách, đang giữ cho phiếu ---------- */
  const holds = () => Object.values(D).filter((d) => d.st === "wait").flatMap((d) => d.hold || []);
  const total = (code) => holds().reduce((a, l) => a + (l.code === code ? +l.qty || 0 : 0), 0);
  // Hàng còn ở kho nhưng đã giao việc đi giao: "Màu__Size" → số. trừ phiếu bo (đang bán chính phiếu đó).
  function giu(code, bo) {
    const o = {};
    for (const k of picks()) { const d = k.id !== bo && live(k.id); if (d && d.st !== "wait") for (const l of k.lines || []) if (l.code === code) o[key(l)] = (o[key(l)] || 0) + (+l.qty || 0); }
    return o;
  }
  // Phiếu sắp hàng bị sửa, hủy ở máy khác trong lúc đang duyệt: không cho bán theo số cũ (CR-042). v: phiên bản lúc mở.
  function doi(id, v) {
    const k = pickOf(id); let m = "";
    if (!k) m = "Phiếu sắp hàng này vừa bị hủy ở máy khác. Đóng lại, không bán theo phiếu này.";
    else if (k.status === "done") m = "Phiếu sắp hàng này vừa được duyệt ở máy khác. Đóng lại để khỏi bán hai lần.";
    else if (v !== undefined && v !== (+k.editedAt || +k.at || 0)) m = `${k.editedByName || "Người lập"} vừa sửa phiếu sắp hàng này. Mở lại phiếu để lấy số mới rồi duyệt.`;
    if (m) toast(m, 8000);
    return !!m;
  }
  document.addEventListener("click", (e) => {
    const S = e.target.closest?.("#sh [data-bsok]") && g(() => A().BS, null);
    if (S?.pick && S.pickV !== undefined && !S.edit && doi(S.pick, S.pickV)) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  async function saleOk(C, R) {
    if (C.edit) return true;
    if (C.pick && live(C.pick) && D[C.pick].st !== "todo") { toast("Phiếu sắp hàng này người giao vừa xử lý. Mở đơn giao để xác nhận.", 6000); return false; }
    if (C.pick && doi(C.pick, window.kpPkV?.id === C.pick ? window.kpPkV.v : undefined)) return false;
    const need = {}, H = {};
    const tong = (r) => (r.size && +r.z0 > 0 ? { ...r, size: "" } : r); // màu ở SL tổng: so theo SL tổng (CR-047)
    for (const r0 of R) { const r = tong(r0); if (+r.qty > 0) need[cell(r)] = { r, q: (need[cell(r)]?.q || 0) + +r.qty }; }
    const L = Object.values(need).map(({ r, q }) => { const G = (H[r.code] ||= giu(r.code, C.pick)), have = +g(() => A().P[r.code].stock[key(r)], 0) || 0; return { r, q, have, giu: r.size ? G[key(r)] || 0 : Object.entries(G).reduce((a, [k, v]) => a + (k.startsWith(r.color + "__") ? v : 0), 0) }; }).filter((x) => x.giu && x.q <= x.have && x.q > x.have - x.giu);
    return !L.length || !!(await A().ask(`<b>Hàng đang giữ cho đơn giao:</b><br>${L.map((x) => `${h(ten(x.r))}: còn ${vn(x.have)}, giữ ${vn(x.giu)}, bán ${vn(x.q)}`).join("<br>")}<br><br>Bán thì người giao có thể thiếu hàng. Vẫn bán?`, "Vẫn bán", "Bán vào hàng đang giữ"));
  }

  window.kpGh = {
    viec: () => (canOk() ? nhom().need.map((d) => ({ id: d.id, at: +d.hist?.at(-1)?.at || +d.at || 0, t: d.st === "x" ? "Đơn giao xin hủy" : "Đơn giao chờ xác nhận", p: `${vn(sum(d.lines, d.st === "x" ? "need" : "qty"))} cái · ${kh(d, pickOf(d.id))} · ${d.toName || ""}` })) : []), // CR-115
    box, boxOk, ask, pick, open, list, saleOk, holds, total,
    live: (id) => !!live(id), locked: (id) => { const s = live(id)?.st; return s === "wait" || s === "x"; },
    held: (code) => { const n = Object.values(giu(code)).reduce((a, v) => a + v, 0); return n ? `<div class="hint" style="margin:2px 0 0">📦 Đang giữ cho phiếu: <b>${vn(n)}</b></div>` : ""; },
    bar() { if (!canOk()) return null; const v = Object.values(D), a = v.filter((d) => d.st === "wait").length, b = v.filter((d) => d.st === "x").length; return a + b ? [`Có ${a} đơn giao chờ xác nhận, ${b} đơn xin hủy`, "r"] : null; },
  };
  (function start() {
    if (!g(() => A().db, null) || !window.KPME || !window.kpXf) return setTimeout(start, 200);
    A().db.collection("delis").onSnapshot((s) => { D = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); draw(); }, () => {});
    const w = () => { if (canGiao() || canOk()) loadW(); };
    w(); document.addEventListener("visibilitychange", () => { if (!document.hidden) w(); }); // tài khoản mới tạo
  })();
})();
