/*
 * kamy-patch.js – tính năng thêm cho app Kamyhome, chạy SAU script của app (index.html giữ nguyên).
 * Server chèn <script src="/kamy-patch.js"> trước </body>; các chỗ gọi vào đây được chèn bằng HTML_FIXES (local/server.mjs).
 *  1. Kiểm kê sửa ô đang âm: hỏi lý do – "Sai tồn đầu kỳ" (ghi thành tồn đầu kỳ, vào vốn tồn ban đầu, không tính lãi lỗ)
 *     hoặc "Hao hụt, mất, thừa" (chênh lệch kiểm kho, tính vào mục hao hụt của báo cáo lãi như trước).
 *  2. Lịch sử chỉnh sửa: nút dưới "Chi nhánh cửa hàng" ở trang chủ, thẻ trong màn Nhân viên. Ai, lúc nào, ở đâu, lý do, cũ → mới. Dữ liệu từ /api/audit.
 *  3. Mật mã và lý do: hộp hỏi trước mọi lần sửa, hủy, xóa, khôi phục (kpPinGate, kpPinAsk); server kiểm và cấp vé ở /api/pin/ticket.
 * Biến của app nằm trong khối { } nên đọc qua window.KPAPP (server chèn bằng HTML_FIXES kp_app): db, isOwn, admin, R, K, P, PA, MB, OT,
 * otSave, otPc, otFirst, TYPES, REASON, RGR, toast.
 */
(function () {
  "use strict";
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");

  /* ---------- CSS dùng chung ---------- */
  const css = document.createElement("style");
  css.textContent = `
.kpov{position:fixed;inset:0;z-index:9000;background:#0006;display:flex;align-items:center;justify-content:center;padding:12px}
.kpbox{background:var(--bg,#fff);color:var(--ink,#161616);border-radius:16px;width:min(520px,100%);max-height:92vh;overflow:auto;padding:18px;box-shadow:0 10px 40px #0003}
.kpbox h2{margin:0 0 6px;font-size:20px}.kpcell{font-size:14px;margin:2px 0}
.kpopt{display:block;width:100%;text-align:left;margin:10px 0 0;padding:12px 14px;border:1px solid var(--line,#e4dfdb);border-radius:12px;background:var(--soft,#f4f1ef);color:inherit;font:inherit;cursor:pointer}
.kpopt b{display:block;font-size:16px;margin-bottom:2px}.kpopt span{font-size:13px;color:var(--mut,#6b6b6b)}.kpopt:disabled{opacity:.5;cursor:not-allowed}
.kpopt:not(:disabled):hover{border-color:var(--ac,#d81b60)}
#kph{position:fixed;inset:0;z-index:8000;background:var(--bg,#fff);color:var(--ink,#161616);overflow:auto}
#kph .kpw{max-width:920px;margin:0 auto;padding:14px max(3vw,12px) 40px}
#kph .kphd{position:sticky;top:0;background:var(--bg,#fff);padding:10px 0 8px;z-index:1;border-bottom:1px solid var(--line,#e4dfdb)}
#kph .kpchips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}
#kph .kpchips button{border:1px solid var(--line,#e4dfdb);background:var(--bg,#fff);color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}
#kph .kpchips button.on{background:var(--ac,#d81b60);border-color:var(--ac,#d81b60);color:#fff}
#kph .kpday{margin:18px 0 6px;font-size:13px;font-weight:700;color:var(--mut,#6b6b6b);text-transform:uppercase;letter-spacing:.03em}
#kph .kpg{border:1px solid var(--line,#e4dfdb);border-radius:12px;padding:10px 12px;margin:0 0 8px}
#kph .kpgh{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
#kph .kpt{font-variant-numeric:tabular-nums;color:var(--mut,#6b6b6b);font-size:14px;min-width:44px}
#kph .kpwho{font-weight:700}#kph .kpwhat{flex:1;min-width:180px}
#kph .kpctx{font-size:13px;color:var(--mut,#6b6b6b)}
#kph .kpl{margin:6px 0 0 54px;font-size:14px;line-height:1.45}
#kph .kptag{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:1px 6px;margin-right:6px}
#kph .kp-add{background:#e9f7ef;color:#1b7a43}#kph .kp-edit{background:#fff4e0;color:#9a5b00}#kph .kp-del{background:#fde8ec;color:#b00020}
#kph .kpch{color:var(--mut,#6b6b6b)}#kph .kpch b{color:var(--ink,#161616);font-weight:600}
#kph .kpold{text-decoration:line-through;color:var(--mut,#6b6b6b)}
#kph .kpmore{border:0;background:none;color:var(--ac,#d81b60);font:inherit;font-size:13px;padding:2px 0;cursor:pointer}
#kph .kpwhyl{margin:4px 0 0 54px;font-size:14px}#kph .kpck{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:15px}#kph .kpck input{width:20px;height:20px}
#kph .kpsum{font-size:14px;color:var(--mut,#6b6b6b);margin:10px 0 0}
#kph select,#kph input{height:40px;border:1px solid var(--line,#e4dfdb);border-radius:10px;padding:0 10px;font:inherit;font-size:15px;background:var(--bg,#fff);color:inherit}
@media(max-width:600px){#kph .kpl,#kph .kpwhyl{margin-left:0}}
#kppin{z-index:2147483000}#kppin .kpbox{max-width:400px}#kppin label{display:block;font-weight:700;margin:12px 0 6px}
#kppin input{width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid var(--line,#e4dfdb);border-radius:12px;padding:8px 12px;font:inherit;font-size:16px;background:transparent;color:inherit}
#kppin [name=pin]{font-size:24px;letter-spacing:8px;text-align:center}
#kppin .kpwhy{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
#kppin .kpwhy button{min-height:44px;border:1.5px solid var(--line,#e4dfdb);border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:15px;cursor:pointer;padding:6px 8px}
#kppin .kpwhy button.on{border-color:var(--ac,#d81b60);background:var(--ac,#d81b60);color:#fff}
#kppin .kpe{color:#b91c1c;font-size:14px;min-height:20px;margin:8px 0}#kppin .row{display:flex;gap:8px}#kppin .row .btn{flex:1;min-height:46px}
#kppin .kplnk{background:none;border:0;color:inherit;font:inherit;font-size:14px;text-decoration:underline;padding:10px 0 0;cursor:pointer}`;
  document.head.appendChild(css);

  /* =====================================================================
     1. Kiểm kê sửa ô đang âm: chọn lý do
     ===================================================================== */
  setTimeout(function reason() { const RS = g(() => A().REASON, null); if (RS) { if (!RS.hh) RS.hh = "hao hụt, mất, thừa"; } else setTimeout(reason, 500); }, 0);
  const canOpen = () => !!(g(() => A().isOwn, false) || g(() => A().R("f_edit"), false));

  // Gọi từ adjust() (HTML_FIXES ton_am_ly_do) trước khi lưu. Trả {r:''} nếu không có ô âm, null nếu người dùng hủy.
  window.kpNegReason = function (code, lines, p) {
    const st = (p && p.stock) || {};
    const K = A().K || ((c, z) => c + "__" + z);
    const neg = lines.filter((l) => (+st[K(l.color, l.size)] || 0) < 0);
    if (!neg.length) return Promise.resolve({ r: "" });
    return new Promise((done) => {
      const ok = canOpen();
      const ov = document.createElement("div");
      ov.className = "kpov";
      ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true">
<h2>Sửa tồn âm: chọn lý do</h2>
<p class="hint" style="margin:0 0 8px">Mã <b>${h(code)}</b> có ô đang âm được đếm lại:</p>
${neg.map((l) => { const o = +st[K(l.color, l.size)] || 0; return `<div class="kpcell">• ${h(l.color)} ${l.size ? "size " + h(l.size) : "SL tổng"}: <b>${o}</b> → <b>${o + l.qty}</b> (+${l.qty})</div>`; }).join("")}
<button class="kpopt" data-r="init" data-nopin ${ok ? "" : "disabled"}><b>Sai tồn đầu kỳ</b><span>Lúc nhập tồn đầu kỳ đếm thiếu. Phần chênh được cộng vào tồn đầu kỳ (vốn tồn kho ban đầu) theo giá vốn, không tính vào lãi lỗ.${ok ? "" : " Chỉ chủ shop hoặc người có quyền Ghi vốn, chi phí, NVL chọn được."}</span></button>
<button class="kpopt" data-r="hh" data-nopin><b>Hao hụt, mất hoặc thừa</b><span>Chênh lệch kiểm kho. Tính vào mục hao hụt của báo cáo lãi theo giá vốn (thừa thì cộng lãi, thiếu thì trừ lãi).</span></button>
<div class="row" style="margin-top:14px"><button class="btn g" data-n data-nopin>Quay lại</button></div></div>`;
      ov.addEventListener("click", (e) => {
        const b = e.target.closest("[data-r],[data-n]");
        if (!b || b.disabled) return;
        e.stopPropagation();
        ov.remove();
        done(b.dataset.r ? { r: b.dataset.r, neg } : null);
      });
      document.body.appendChild(ov);
    });
  };

  // Ngày tồn đầu kỳ: ngày của các dòng tồn đầu kỳ đã có, chưa có thì ngày đầu tiên có dữ liệu (0 giờ).
  function openAt() {
    const ats = g(() => (A().OT.rows || []).map((r) => +r.at).filter(Boolean), []);
    const t = ats.length ? Math.min(...ats) : g(() => A().otFirst(), Date.now());
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  // Thay cho moves.add của adjust(): ghi phiếu sửa tồn theo lý do đã chọn.
  window.kpAdjMove = async function (kpR, m) {
    const { db, otPc, otSave } = A();
    if (!kpR || !kpR.r) return db.collection("moves").add(m);
    const isNeg = (l) => kpR.neg.some((n) => n.color === l.color && n.size === l.size);
    if (kpR.r === "hh") return db.collection("moves").add({ ...m, reason: "hh", note: "Kiểm kê tồn âm: hao hụt, mất, thừa" });
    // Sai tồn đầu kỳ: ô âm → một dòng tồn đầu kỳ (phiếu nhập "nhập ban đầu" + dòng trong màn Tồn đầu kỳ); ô khác giữ là kiểm kê.
    const rest = m.lines.filter((l) => !isNeg(l));
    if (rest.length) await db.collection("moves").add({ ...m, lines: rest });
    const neg = m.lines.filter(isNeg);
    const code = neg[0].code;
    const lines = neg.map((l) => { const c = g(() => otPc(code, l.color), +l.cost || 0); return { code, color: l.color, size: l.size, qty: l.qty, unit: c, cost: c }; });
    const at = openAt(), now = Date.now(), who = { by: m.by || "", byName: m.byName || "" };
    const ref = db.collection("moves").doc();
    await ref.set({ type: "in", reason: "init", partner: "", note: "Tồn đầu kỳ (sửa khi kiểm kê tồn âm)", lines, ...who, at });
    const val = Math.round(lines.reduce((a, l) => a + l.qty * l.cost, 0));
    await otSave([...(A().OT.rows || []), { id: "ot" + now.toString(36) + "k", k: "p", code, lines, mv: ref.id, at, val, ...who, ed: now }]);
    try { A().toast(`Đã cộng vào tồn đầu kỳ ngày ${new Date(at).toLocaleDateString("vi-VN")}: ${vnd(val)} đ`, 5000); } catch {}
  };

  /* =====================================================================
     3. Mật mã và lý do
     ===================================================================== */
  const WHYS = ["Nhập sai số lượng", "Sai giá", "Khách đổi ý"];
  const mins = (ms) => Math.max(1, Math.ceil(ms / 60000));
  const pinErr = { "pin-wrong": (b) => `Mật mã không đúng, còn ${b.left} lần`, "pin-locked": (b) => `Nhập sai nhiều lần. Thử lại sau ${mins(b.wait)} phút`, "pin-needed": () => "Nhập mật mã", reason: () => "Chưa ghi lý do" };
  const api = async (p, b) => {
    try {
      const r = await fetch(p, b ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) } : { cache: "no-store" });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    } catch { return { status: 0, error: "net" }; }
  };
  let opening = false;
  // Hỏi mật mã (trừ khi vừa nhập trong 5 phút) và lý do. Trả true khi server đã cấp vé (window.kpTicket).
  // strict: xóa lịch sử, hỏi cả khi chủ shop đang tạm tắt mật mã (CR-082).
  async function pinGate(what, strict) {
    if (opening) return false; // bấm hai lần liền: chỉ một hộp
    opening = true;
    try {
      for (;;) {
        const st = await api("/api/pin");
        if (st.status !== 200) { g(() => A().toast("Chưa kết nối được server, thử lại sau.", 3500)); return false; }
        if (st.set && st.off > 0 && strict !== true) {
          const r = await api("/api/pin/ticket", {});
          if (r.status === 200) { window.kpTicket = { id: r.ticket, reason: "", at: Date.now(), used: 0 }; return true; }
        }
        if (st.set) return await askPin(what, st.free > 5000 && !(st.off > 0), strict === true);
        if (!g(() => A().isOwn, false)) return await pinNote();
        if (!(await new Promise((r) => window.pinSet(r)))) return false;
      }
    } finally { opening = false; }
  }
  function overlay(html) {
    const ov = document.createElement("div");
    ov.id = "kppin"; ov.className = "kpov";
    ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true" aria-label="Mật mã và lý do">${html}</div>`;
    document.body.appendChild(ov);
    return ov;
  }
  const pinNote = () => new Promise((done) => {
    const ov = overlay(`<h2>Chưa sửa được</h2><p class="hint">Chưa đặt mật mã. Nhờ Admin đặt mật mã trong Cài đặt.</p><div class="row"><button class="btn" data-no data-nopin>Đã hiểu</button></div>`);
    ov.querySelector("[data-no]").onclick = () => { ov.remove(); done(false); };
  });
  const askPin = (what, free, strict) => new Promise((done) => {
    const old = window.kpTicket && !window.kpTicket.used ? window.kpTicket.reason : ""; // vé trước chưa dùng: điền sẵn lý do cũ
    const ov = overlay(`<h2>🔒 ${free ? "Ghi lý do" : "Mật mã và lý do"}</h2><p class="hint" style="margin:0">Để <b>${h(what || "sửa, hủy hoặc xóa")}</b>.</p>
${free ? "" : '<label for="kppinin">Mật mã</label><input id="kppinin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12">'}
<label for="kpwhyin">Lý do</label><div class="kpwhy">${[...WHYS, "Khác"].map((x) => `<button type="button" data-why data-nopin>${x}</button>`).join("")}</div>
<input id="kpwhyin" name="why" maxlength="300" autocomplete="off" placeholder="Hoặc gõ lý do">
<div class="kpe" role="alert"></div><div class="row"><button class="btn" data-ok data-nopin>Xác nhận</button><button class="btn g" data-no data-nopin>Hủy</button></div>
${free ? "" : '<button class="kplnk" data-forgot data-nopin>Quên mật mã?</button>'}`);
    const q = (s) => ov.querySelector(s), pin = q("[name=pin]"), why = q("[name=why]"), er = q(".kpe"), B = [...ov.querySelectorAll("[data-why]")];
    const mark = () => B.forEach((b) => b.classList.toggle("on", b.textContent === why.value));
    const fin = (v) => { ov.remove(); done(v); };
    why.value = old; mark(); why.oninput = mark;
    for (const b of B) b.onclick = () => {
      const other = b.textContent === "Khác";
      why.value = other ? "" : b.textContent; mark(); b.classList.add("on");
      if (other) why.focus();
    };
    const go = async () => {
      if (pin && !pin.value.trim()) { er.textContent = "Nhập mật mã"; return pin.focus(); }
      if (!why.value.trim()) { er.textContent = "Chưa ghi lý do"; return; }
      const ok = q("[data-ok]"); if (ok.disabled) return;
      ok.disabled = true; er.textContent = "";
      const r = await api("/api/pin/ticket", { pin: pin ? pin.value.trim() : undefined, reason: why.value, strict: strict || undefined });
      ok.disabled = false;
      if (r.status === 200) { window.kpTicket = { id: r.ticket, reason: why.value.trim(), at: Date.now(), used: 0 }; return fin(true); }
      if (r.error === "pin-needed" && !pin) { ov.remove(); return done(askPin(what, false, strict)); } // vừa hết 5 phút
      if (r.error === "pin-unset") { fin(false); g(() => A().toast("Mật mã vừa bị gỡ. Nhờ Admin đặt lại trong Cài đặt.", 4000)); return; }
      er.textContent = pinErr[r.error] ? pinErr[r.error](r) : "Chưa kết nối được server, thử lại sau.";
      if (pin && /^pin/.test(r.error || "")) { pin.value = ""; pin.focus(); }
    };
    q("[data-ok]").onclick = go;
    q("[data-no]").onclick = () => fin(false);
    ov.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); fin(false); } else if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); go(); } };
    if (q("[data-forgot]")) q("[data-forgot]").onclick = () => {
      if (!g(() => A().isOwn, false)) { er.textContent = "Nhờ Admin đặt lại mật mã trong Cài đặt."; return; }
      ov.remove(); window.pinSet(() => done(askPin(what, false, strict)));
    };
    setTimeout(() => (pin || why).focus(), 50);
  });
  // Nút b có phải hỏi không. Nút đồng ý trong hộp "Bạn có chắc" của chính thao tác vừa hỏi thì không hỏi lại.
  window.kpPinPass = null;
  function pinAsk(b) {
    if (window.kpPinPass === b) { window.kpPinPass = null; return false; }
    const k = window.kpTicket;
    return !(k && !k.dead && b.matches("#sh2 [data-y]") && Date.now() - (k.used || k.at) < 120000);
  }
  // Nút lưu bản sửa mở được không qua nút "Sửa" (bấm thẳng vào khoản thu, sửa số tồn, lệnh AI): hỏi ở đây, trước khi app ghi gì.
  const SAVE_RX = /^(Lưu số tồn|Xác nhận sửa|Đồng ý sửa|Đồng ý lưu|Đổi mã|Lưu thay đổi|Lưu kiểm kê|Đo lại)$/;
  document.addEventListener("click", async (e) => {
    const b = window.kpPinGate && e.target.closest?.("button");
    if (!b || b.closest("#kppin") || !(SAVE_RX.test(b.textContent.trim()) || (b.id === "fsave" && g(() => A().editing, "")))) return;
    if (window.kpPinPass === b) { window.kpPinPass = null; return; }
    const k = window.kpTicket;
    if (k && !k.dead && Date.now() - k.at < 58 * 60000 && (!k.used || (b.closest("#sh2") && Date.now() - k.used < 120000))) return; // đã hỏi lúc bấm Sửa
    e.preventDefault(); e.stopImmediatePropagation();
    if (await pinGate(b.textContent.trim().toLowerCase())) { window.kpPinPass = b; b.click(); }
  }, true);
  (function pinOn() { // server bật chặn thì thay hộp mật mã của app
    if (!window.KPME) return setTimeout(pinOn, 30);
    if (window.KPME.guard) { window.kpPinGate = pinGate; window.kpPinAsk = pinAsk; offCard(); }
  })();
  /* Cài đặt › Tắt, bật mật mã (CR-082): Admin, Chủ shop; chỉ tài khoản này, tự bật lại sau 2 giờ. */
  function offCard() {
    const sh = document.querySelector("#sh"); if (!sh) return;
    const hm = (ms) => new Date(Date.now() + ms).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const draw = async (box) => {
      const st = await api("/api/pin"); if (!box.isConnected) return;
      if (st.status !== 200 || !st.set) return void (box.hidden = true);
      box.hidden = false;
      box.innerHTML = `<h3>Tạm tắt mật mã</h3><p class="hint" style="margin:4px 0 8px">${st.off > 0 ? `<b>Mật mã đang tắt</b>, tự bật lại lúc ${hm(st.off)}. Sửa, hủy, xóa không hỏi mật mã và lý do.` : "Khi cần sửa nhiều phiếu: sửa, hủy, xóa không hỏi mật mã và lý do. Chỉ áp dụng cho tài khoản của bạn, tự bật lại sau 2 giờ. Lịch sử chỉnh sửa vẫn ghi đủ."}</p><button type="button" class="btn ${st.off > 0 ? "" : "g"} s" data-kpoff="${st.off > 0 ? 0 : 1}" data-nopin>${st.off > 0 ? "Bật lại mật mã" : "Tắt mật mã 2 giờ"}</button>`;
      box.querySelector("button").onclick = async (e) => {
        if (e.currentTarget.dataset.kpoff === "1") { if (await askOff()) A().toast("Đã tắt mật mã, tự bật lại sau 2 giờ", 3500); }
        else { const r = await api("/api/pin/off", { off: false }); A().toast(r.status === 200 ? "Đã bật lại mật mã" : "Chưa bật lại được, thử lại", 3000); }
        draw(box);
      };
    };
    const fit = () => {
      const w = sh.querySelector("#setw"); if (!w || w.querySelector("#kpoffc") || !g(() => window.kpBoss(), false)) return;
      const box = document.createElement("div"); box.id = "kpoffc"; box.className = "sec"; box.dataset.nodirty = ""; box.hidden = true; w.appendChild(box); draw(box);
    };
    new MutationObserver(fit).observe(sh, { childList: true, subtree: true });
  }
  const askOff = () => new Promise((done) => {
    const ov = overlay(`<h2>🔒 Tắt mật mã</h2><p class="hint" style="margin:0">Trong 2 giờ, tài khoản này sửa, hủy, xóa không cần mật mã.</p><label for="kppinin">Mật mã</label><input id="kppinin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12"><div class="kpe" role="alert"></div><div class="row"><button class="btn" data-ok data-nopin>Tắt mật mã</button><button class="btn g" data-no data-nopin>Hủy</button></div>`);
    const pin = ov.querySelector("[name=pin]"), er = ov.querySelector(".kpe"), ok = ov.querySelector("[data-ok]"), fin = (v) => { ov.remove(); done(v); };
    ok.onclick = async () => {
      if (ok.disabled) return; ok.disabled = true; er.textContent = "";
      const r = await api("/api/pin/off", { off: true, pin: pin.value.trim() }); ok.disabled = false;
      if (r.status === 200) return fin(true);
      er.textContent = pinErr[r.error] ? pinErr[r.error](r) : "Chưa kết nối được server, thử lại sau."; pin.value = ""; pin.focus();
    };
    ov.querySelector("[data-no]").onclick = () => fin(false);
    ov.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); fin(false); } else if (e.key === "Enter" && e.target === pin) { e.preventDefault(); ok.click(); } };
    setTimeout(() => pin.focus(), 50);
  });

  /* =====================================================================
     2. Lịch sử chỉnh sửa
     ===================================================================== */
  const COLL = {
    products: "Mã hàng", moves: "Phiếu kho", payments: "Thu chi", partners: "Khách / NCC", mats: "Nguyên vật liệu", matmv: "Phiếu NVL",
    bom: "Định mức", mprod: "Phiếu sản xuất", munits: "Xưởng", mpay: "Trả tiền công", recons: "Đối chiếu thừa, thiếu", capital: "Vốn, chi phí", emps: "Hồ sơ lương", attend: "Chấm công", msup: "NCC nguyên vật liệu",
    msupay: "Trả tiền NCC NVL", branches: "Chi nhánh", bmoves: "Phiếu chi nhánh", transfers: "Phiếu chuyển hàng", delis: "Đơn giao", bpays: "Thu nợ chi nhánh", picks: "Phiếu sắp hàng",
    ships: "Phiếu trở hàng", cutords: "Phiếu cắt hàng", staff: "Nhân viên", invites: "Lời mời nhân viên", settings: "Cài đặt", pin: "Mật mã sửa, xóa",
    proofs: "Chứng từ", matskip: "Bỏ qua NVL", matgroups: "Nhóm phụ kiện", accounts: "Tài khoản", cutjobs: "Giao việc:", shipjobs: "Giao việc:", botcf: "Cấu hình bot Zalo",
  };
  const FIELD = {
    name: "Tên", code: "Mã", price: "Giá bán", cost: "Giá vốn", stock: "Tồn", minStock: "Tồn tối thiểu", colors: "Màu", sizes: "Size",
    phone: "SĐT", address: "Địa chỉ", note: "Ghi chú", amount: "Số tiền", lines: "Hàng trong phiếu", partner: "Khách / NCC", type: "Loại",
    reason: "Lý do", recv: "Số nhận", hold: "Đang giữ ngoài kho", st: "Bước", x: "Yêu cầu hủy", status: "Trạng thái", qty: "Số lượng", unit: "Đơn vị", img: "Ảnh", imgs: "Ảnh", rights: "Quyền", levels: "Vai trò",
    dir: "Thu / chi", method: "Hình thức", at: "Ngày", total: "Tổng tiền", paid: "Đã trả", discount: "Giảm giá", ship: "Phí ship",
    debt: "Nợ", rows: "Các dòng", email: "Email", role: "Vai trò", supplier: "Nhà cung cấp", kind: "Loại", title: "Tiêu đề", val: "Giá trị",
    restock: "Cộng lại kho", move: "Phiếu", group: "Nhóm", cat: "Danh mục", desc: "Mô tả", hash: "Mật mã",
    user: "Tài khoản", locked: "Khóa", pwAt: "Đặt lại mật khẩu", toName: "Người làm", st: "Tiến độ", cut: "Số đã cắt", doneAt: "Giao lúc",
    gio: "Giờ hoạt động", shop: "Thông tin shop", hoiDap: "Hỏi đáp", noi: "Cách nói", imPhut: "Số phút bot im", chuyenThem: "Chuyển nhân viên khi", kmDen: "Khuyến mãi đến",
  };
  const MONEY = new Set(["price", "cost", "amount", "total", "paid", "discount", "ship", "debt", "val", "unit"]);
  const RLAB = () => { const o = {}; g(() => A().RGR.forEach((gr) => gr[1].forEach(([k, l]) => (o[k] = gr[0] + ": " + l))), 0); return o; };
  const VAL = {
    role: { admin: "Admin", shop: "Chủ shop", sales: "Bán hàng", stock: "Thủ kho", prod: "Quản lý sản xuất", acct: "Kế toán", branch: "Cửa hàng chi nhánh", cut: "Nhân viên cắt", ship: "Nhân viên giao", editor: "Quản lý", contributor: "Nhân viên" },
    st: { todo: "chưa làm", doing: "đang cắt", reported: "đã báo cắt xong", done: "đã giao" },
  };
  const OP = { add: ["Thêm", "kp-add"], edit: ["Sửa", "kp-edit"], del: ["Xóa", "kp-del"], res: ["Khôi phục", "kp-add"], wipe: ["Xóa", "kp-del"] };
  const opk = (e) => (OP[e.k] ? e.k : e.op);
  const brName = (id) => (id ? g(() => A().BRS[id].name, "") || "Chi nhánh đã xóa" : "Cửa hàng chính");

  const parse = (s) => { if (s === undefined) return undefined; try { return JSON.parse(s); } catch { return s; } };
  const rowText = (l) => [l.qty !== undefined ? "×" + vnd(l.qty) : "", l.m !== undefined ? vnd(l.m) + " m" : "",
    l.unit ? "giá " + vnd(l.unit) + " đ" : "", l.price ? "giá " + vnd(l.price) + " đ" : "", l.cost ? "vốn " + vnd(l.cost) + " đ" : ""].filter(Boolean).join(", ");
  function fmtVal(k, v) {
    if (v === undefined || v === null || v === "") return "(trống)";
    if (VAL[k] && VAL[k][v]) return VAL[k][v];
    if (k === "pwAt" || k === "doneAt") return new Date(v).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
    if (typeof v === "boolean") return v ? "có" : "không";
    if (typeof v === "number") {
      if (/^(at|date|day|due)$/.test(k) && v > 1e11) return new Date(v).toLocaleDateString("vi-VN");
      return MONEY.has(k) ? vnd(v) + " đ" : vnd(v);
    }
    if (Array.isArray(v)) {
      if (v.length && typeof v[0] === "object" && v[0] && "qty" in v[0]) {
        const L = v.filter((l) => "qty" in l), more = v.reduce((a, l) => a + (+l.more || 0), 0);
        if (L.length <= 4 && !more) return L.map((l) => `${[l.code, l.color, l.size].filter(Boolean).join(" ")} ×${vnd(l.qty)}${l.unit ? ` (${vnd(l.unit)} đ)` : ""}`).join("; ");
        const n = L.reduce((a, l) => a + Math.abs(+l.qty || 0), 0);
        return `${L.length + more} dòng${more ? "" : ", " + vnd(n) + " cái"}`;
      }
      if (v.every((x) => typeof x !== "object")) return v.join(", ") || "(trống)";
      return v.length + " mục";
    }
    if (typeof v === "object") {
      if ("qty" in v || "m" in v) return rowText(v); // một dòng hàng: số lượng và giá
      if (v.val !== undefined) return "trị giá " + vnd(v.val) + " đ";
      return ("_n" in v ? v._n : Object.keys(v).length) + " mục";
    }
    const s = String(v);
    return s.length > 80 ? s.slice(0, 77) + "…" : s;
  }
  function fieldLabel(path, rl) {
    const [k, sub] = path.split(/\.(.*)/s);
    if (sub === undefined) return FIELD[k] || k;
    if (k === "stock") { const [c, z] = sub.split("__"); return `Tồn ${c} / ${z || "SL tổng"}`; }
    if (k === "rights") return rl[sub] || "Quyền " + sub;
    if (k === "levels") return "Vai trò: " + sub;
    return path.split(".").map((x) => FIELD[x] || x).join(" › ");
  }
  function entName(e) {
    if (e.op === "wipe") return e.xt ? e.xt : e.all ? `Xóa toàn bộ lịch sử: ${vnd(e.n)} dòng` : `Xóa ${vnd(e.n)} dòng lịch sử`;
    const base = COLL[e.c] || e.c;
    if (e.c === "moves") {
      const t = g(() => A().TYPES[e.ty], "") || "Phiếu kho";
      const rs = e.rs ? g(() => A().REASON[e.rs], "") : "";
      const pa = e.pa ? g(() => A().PA[e.pa].name, "") : "";
      return t + (rs ? " (" + rs + ")" : "") + (pa ? " · " + pa : "");
    }
    if (e.c === "payments") { const pa = e.pa ? g(() => A().PA[e.pa].name, "") : ""; return "Thu chi" + (pa ? " · " + pa : ""); }
    if (e.c === "staff") { const n = g(() => A().MB[e.id].name, "") || e.t; return "Nhân viên" + (n ? " " + n : ""); }
    if (e.c === "invites") return "Lời mời " + e.id;
    if (e.c === "settings" && e.id === "openstock") return "Tồn đầu kỳ";
    return base + (e.t ? " " + e.t : "");
  }
  // Trường đã nằm trong tên dòng (loại phiếu, lý do, khách) thì không lặp lại khi thêm mới.
  const IN_TITLE = { moves: ["type", "reason", "partner"], payments: ["partner"], products: ["code"] };
  // Trường nội bộ, người đọc không cần.
  const JOB = ["title", "to", "by", "at", "startedAt", "reportedAt"], HIDE = { accounts: ["at", "by"], cutjobs: JOB, shipjobs: JOB };
  function changeLines(e, rl) {
    const skip = [...(e.op === "add" ? IN_TITLE[e.c] || [] : []), ...(HIDE[e.c] || [])];
    const empty = (v) => { const x = parse(v); return x === undefined || x === null || x === "" || x === false || (Array.isArray(x) && !x.length); };
    const keep = ([p, , b]) => !skip.includes(p) && !(e.op === "add" && empty(b)); // thêm mới: bỏ trường trống
    const L = (e.ch || []).filter(keep).map(([p, a, b]) => {
      const ps = p.split("."), last = ps[ps.length - 1], k = ps.length > 1 && FIELD[last] ? last : ps[0], A = parse(a), B = parse(b);
      if (e.op === "add") return `<b>${h(fieldLabel(p, rl))}</b>: ${h(fmtVal(k, B))}`;
      return `<b>${h(fieldLabel(p, rl))}</b>: <span class="kpold">${h(fmtVal(k, A))}</span> → ${h(fmtVal(k, B))}`;
    });
    if (e.cut) L.push(`còn ${vnd(e.cut)} chỗ đổi nữa, không lưu chi tiết`);
    if (e.op === "add") { // thêm mới: chỉ vài trường chính, còn lại ở "xem thêm"
      const pri = ["lines", "amount", "total", "price", "cost", "qty", "name", "code", "phone"];
      const idx = (e.ch || []).filter(keep).map((c, i) => [pri.indexOf(c[0].split(".")[0]), i]).filter(([r]) => r >= 0).sort((x, y) => x[0] - y[0]).map(([, i]) => i);
      const rest = L.map((_, i) => i).filter((i) => !idx.includes(i));
      return [...idx, ...rest].map((i) => L[i]);
    }
    return L;
  }

  // days: số ngày gần đây, 0 = tất cả, -1 = theo ô từ ngày – đến ngày (from, to dạng yyyy-mm-dd).
  const S = { days: 7, from: "", to: "", op: "", who: "", br: "", add: false, q: "", items: [], people: [], next: "", open: {}, seq: 0 };
  const dayMs = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
  const dayStart = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - (n - 1) * 864e5; };

  // more = true: tải tiếp phần cũ hơn, nối vào danh sách đang có.
  async function load(more) {
    const seq = ++S.seq;
    const qs = new URLSearchParams();
    if (S.days > 0) qs.set("from", dayStart(S.days));
    if (S.days < 0) {
      if (S.from) qs.set("from", dayMs(S.from));
      if (S.to) { const t = new Date(dayMs(S.to)); t.setDate(t.getDate() + 1); qs.set("to", t.getTime() - 1); }
    }
    if (S.who) qs.set("uid", S.who);
    if (S.op) qs.set("op", S.op);
    if (S.br) qs.set("br", S.br);
    if (!S.add) qs.set("add", "0");
    if (more && S.next) qs.set("before", S.next);
    qs.set("limit", "500");
    const box = document.querySelector("#kph .kplist");
    if (box && !more) box.innerHTML = '<p class="hint">Đang tải…</p>';
    try {
      const r = await fetch("/api/audit?" + qs, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status === 403 ? "Tài khoản này chưa được cấp quyền Xem lịch sử chỉnh sửa." : "Không tải được lịch sử.");
      const b = await r.json();
      if (seq !== S.seq) return; // đã bấm bộ lọc khác trong lúc chờ
      S.items = more ? S.items.concat(b.items || []) : b.items || [];
      S.next = b.next || ""; S.people = b.people || [];
    } catch (err) { if (seq !== S.seq) return; if (more) { g(() => A().toast(err.message, 4000)); return draw(); } S.items = []; S.next = ""; if (box) box.innerHTML = `<p class="hint">${h(err.message)}</p>`; return; }
    draw();
  }

  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  function draw() {
    const w = document.getElementById("kph");
    if (!w) return;
    const rl = RLAB();
    const ppl = S.people.slice().sort((a, b) => a[1].localeCompare(b[1], "vi"));
    const sel = w.querySelector("[data-kpwho]");
    sel.innerHTML = `<option value="">Mọi người</option>${ppl.map(([id, n]) => `<option value="${h(id)}" ${id === S.who ? "selected" : ""}>${h(n)}</option>`).join("")}`;
    const brs = Object.entries(g(() => A().BRS, {}) || {}).filter(([, b]) => b.status !== "deleted" || S.br);
    const bs = w.querySelector("[data-kpbr]");
    bs.hidden = !brs.length;
    bs.innerHTML = [["", "Mọi nơi"], ["main", "Cửa hàng chính"], ...brs.map(([id, b]) => [id, b.name])].map(([id, n]) => `<option value="${h(id)}" ${id === S.br ? "selected" : ""}>${h(n)}</option>`).join("");
    w.querySelector("[data-kpadd]").checked = S.add;
    w.querySelector("[data-kpfrom]").value = S.from; w.querySelector("[data-kpto]").value = S.to;
    w.querySelectorAll("[data-kpdays]").forEach((b) => b.classList.toggle("on", +b.dataset.kpdays === S.days));
    w.querySelectorAll("[data-kpop]").forEach((b) => b.classList.toggle("on", b.dataset.kpop === S.op));
    const toks = norm(S.q).split(/\s+/).filter(Boolean);
    const L = S.items.filter((e) => (!toks.length || toks.every((t) => norm([e.name, e.btn, e.ctx, e.why, brName(e.br), entName(e), e.t, ...(e.ch || []).flat(), OP[opk(e)][0]].join(" ")).includes(t))));
    // Gom theo thao tác: cùng người, cùng lần bấm (act), cách nhau dưới 20 giây.
    const G = [];
    for (const e of L) {
      const last = G[G.length - 1];
      if (last && last.uid === e.uid && e.act && last.act === e.act && last.at - e.at < 20000) last.items.push(e);
      else G.push({ uid: e.uid, act: e.act, at: e.at, name: e.name, owner: e.owner, btn: e.btn, ctx: e.ctx, items: [e] });
    }
    S.groups = Object.fromEntries(G.map((x) => [x.items[0].aid, x]));
    let html = "", day = "";
    for (const gr of G) {
      const d = new Date(gr.at);
      const dk = d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
      if (dk !== day) { day = dk; html += `<div class="kpday">${h(dk)}</div>`; }
      const wh = gr.items.find((e) => e.why)?.why, wipe = gr.items[0].op === "wipe", br = gr.items.find((e) => e.br)?.br;
      const what = gr.btn ? `${h(gr.btn)}${gr.ctx && gr.ctx !== gr.btn && gr.ctx !== "Bạn có chắc không?" ? ` <span class="kpctx">· ${h(gr.ctx)}</span>` : ""}` : `<span class="kpctx">${h(gr.ctx || "Cập nhật")}</span>`;
      const key = gr.items[0].aid;
      const lines = gr.items.slice().reverse().map((e) => { // trong một thao tác: theo thứ tự đã làm
        const ch = changeLines(e, rl), open = S.open[e.aid], max = e.op === "edit" ? 4 : 3, k = opk(e);
        const shown = open ? ch : ch.slice(0, max);
        const extra = ch.length - shown.length;
        return `<div class="kpl"><span class="kptag ${OP[k][1]}">${OP[k][0]}</span><b>${h(entName(e))}</b>${shown.length ? `<div class="kpch">${shown.join(" · ")}${extra > 0 ? ` <button class="kpmore" data-kpmore="${h(e.aid)}" data-nopin>+${extra} thay đổi</button>` : ""}</div>` : ""}</div>`;
      }).join("");
      html += `<div class="kpg" data-k="${h(key)}"><div class="kpgh"><span class="kpt">${d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span><span class="kpwho">👤 ${h(gr.name)}${gr.owner && !/chủ shop/i.test(gr.name) ? " (chủ shop)" : ""}</span><span class="kpwhat">${what}</span>${canWipe() && !wipe ? `<button class="kpmore" data-kpdel="${h(key)}" data-nopin aria-label="Xóa mục lịch sử này">🗑 Xóa</button>` : ""}</div><div class="kpwhyl">${wh ? `Lý do: <b>${h(wh)}</b>` : "Không có lý do"}${brs.length ? ` <span class="kpctx">· ${h(brName(br))}</span>` : ""}</div>${lines}</div>`;
    }
    w.querySelector(".kpsum").textContent = `${L.length} thay đổi trong ${G.length} thao tác${S.next ? `${toks.length ? `. Đang tìm trong ${vnd(S.items.length)} thay đổi đã tải` : ""}. Còn phần cũ hơn, bấm "Xem cũ hơn" ở cuối danh sách` : ""}.`;
    w.querySelector(".kplist").innerHTML = (html || `<p class="hint">${S.next ? "Chưa thấy trong phần đã tải." : "Chưa có thay đổi nào trong khoảng này."}</p>`) +
      (S.next ? '<button class="btn g" data-kpold data-nopin style="width:100%;margin-top:10px">Xem cũ hơn</button>' : "");
  }

  function openHistory() {
    if (document.getElementById("kph")) return;
    const w = document.createElement("div");
    w.id = "kph";
    w.innerHTML = `<div class="kpw"><div class="kphd">
<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">🕘 Lịch sử chỉnh sửa</h2><button class="btn g" data-kpx data-nopin>Đóng</button></div>
<div class="kpchips"><button data-kpdays="1" data-nopin>Hôm nay</button><button data-kpdays="7" data-nopin>7 ngày</button><button data-kpdays="30" data-nopin>30 ngày</button><button data-kpdays="0" data-nopin>Tất cả</button></div>
<div class="row" style="gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap"><input type="date" data-kpfrom aria-label="Từ ngày" style="flex:1;min-width:130px"><span>đến</span><input type="date" data-kpto aria-label="Đến ngày" style="flex:1;min-width:130px"></div>
<div class="kpchips"><button data-kpop="" data-nopin>Tất cả</button><button data-kpop="edit" data-nopin>Chỉnh sửa</button><button data-kpop="del" data-nopin>Hủy, xóa</button><button data-kpop="res" data-nopin>Khôi phục</button></div>
<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><select data-kpwho aria-label="Người thực hiện" style="flex:1;min-width:150px"></select><select data-kpbr aria-label="Nơi" style="flex:1;min-width:150px"></select><input data-kpq placeholder="Tìm: mã hàng, tên khách, lý do…" style="flex:2;min-width:180px" value="${h(S.q)}"><button class="btn g s" data-kpre data-nopin>Tải lại</button></div>
<div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap"><label class="kpck"><input type="checkbox" data-kpadd> Hiện cả tạo mới</label>${g(() => A().R("x_pdf"), false) ? '<button class="btn g s" data-kppdf data-nopin>Xuất PDF</button>' : ""}${canWipe() ? '<span><button class="btn g s" data-kpsave data-nopin>Tải lịch sử về máy</button> <button class="btn g s" data-kpwipe data-nopin>🗑 Xóa tất cả</button></span>' : ""}</div>
<p class="kpsum"></p></div><div class="kplist"></div></div>`;
    w.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("kpx" in b.dataset) { w.remove(); return; }
      if ("kpre" in b.dataset) return load();
      if (b.dataset.kpdays !== undefined) { S.days = +b.dataset.kpdays; S.from = S.to = ""; return load(); }
      if ("kpold" in b.dataset) { b.disabled = true; b.textContent = "Đang tải…"; return load(true); }
      if (b.dataset.kpop !== undefined) { S.op = b.dataset.kpop; return load(); }
      if (b.dataset.kpdel) return delGroup(S.groups[b.dataset.kpdel]);
      if ("kpwipe" in b.dataset) return wipeAll();
      if ("kpsave" in b.dataset) return saveAll(b);
      if ("kppdf" in b.dataset) return pdf(w);
      if (b.dataset.kpmore) { S.open[b.dataset.kpmore] = 1; return draw(); }
    });
    w.querySelector("[data-kpbr]").onchange = (e) => { S.br = e.target.value; load(); };
    w.querySelector("[data-kpadd]").onchange = (e) => { S.add = e.target.checked; load(); };
    w.querySelector("[data-kpwho]").onchange = (e) => { S.who = e.target.value; load(); };
    for (const k of ["from", "to"]) w.querySelector(`[data-kp${k}]`).onchange = (e) => { S[k] = e.target.value; S.days = S.from || S.to ? -1 : 7; load(); };
    w.querySelector("[data-kpq]").oninput = (e) => { S.q = e.target.value; draw(); };
    document.body.appendChild(w);
    load();
  }
  window.kpOpenHistory = openHistory;
  // Xuất PDF đúng phần đang xem (bộ lọc, chữ tìm). Trình duyệt vẽ cả tờ vào một ảnh nên giới hạn số thao tác.
  const PDF_MAX = 200;
  function pdf(w) {
    const box = w.querySelector(".kplist").cloneNode(true), G = [...box.querySelectorAll(".kpg")];
    if (!G.length) return tell("Chưa có dòng nào để xuất.");
    G.slice(PDF_MAX).forEach((x) => x.remove());
    box.querySelectorAll(".kpday").forEach((x) => { if (!x.nextElementSibling?.classList.contains("kpg")) x.remove(); });
    box.querySelectorAll("button").forEach((x) => x.remove());
    // CSS của màn lịch sử gắn theo #kph, tờ PDF nằm ngoài nên mang theo phần cần thiết.
    const css = document.createElement("style");
    css.textContent = ".pdfdoc .kpday{margin:14px 0 6px;font-weight:700}.pdfdoc .kpg{border:1px solid #ccc;border-radius:8px;padding:8px 10px;margin:0 0 6px}.pdfdoc .kpgh{display:flex;gap:10px;flex-wrap:wrap}.pdfdoc .kpwho{font-weight:700}.pdfdoc .kpl{margin-top:4px}.pdfdoc .kptag{margin-right:6px;font-weight:700}.pdfdoc .kpold{text-decoration:line-through;color:#666}";
    box.prepend(css);
    const d = (s) => s.split("-").reverse().join("/"), pick = (s) => { const e = w.querySelector(s); return e.value && !e.hidden ? e.selectedOptions[0].textContent : ""; };
    const day = S.days > 0 ? (S.days === 1 ? "Hôm nay" : S.days + " ngày gần đây") : S.days < 0 ? [S.from && "từ " + d(S.from), S.to && "đến " + d(S.to)].filter(Boolean).join(" ") : "Tất cả các ngày";
    const sub = [day, S.op && w.querySelector(`[data-kpop="${S.op}"]`).textContent, pick("[data-kpwho]"), pick("[data-kpbr]"), S.q.trim() && "Tìm: " + S.q.trim(), G.length > PDF_MAX ? `${PDF_MAX} thao tác mới nhất trong ${vnd(G.length)} thao tác` : `${G.length} thao tác`, S.next && G.length <= PDF_MAX && "còn phần cũ hơn chưa tải"].filter(Boolean).join(" · ");
    return A().exportPdf(box, "Lịch sử chỉnh sửa", sub);
  }

  /* Xóa lịch sử (CR-010): chỉ Admin, Chủ shop; server kiểm lại và ghi dấu vết không xóa được. */
  const canWipe = () => !!(g(() => A().isOwn, false) || g(() => A().admin, false));
  const tell = (s) => g(() => A().toast(s, 4000));
  async function delGroup(gr) {
    if (!gr) return;
    if (window.kpPinGate ? !(await pinGate("xóa mục lịch sử này", true)) : !confirm("Xóa mục lịch sử này?")) return;
    const r = await api("/api/audit/delete", { ids: gr.items.map((e) => e.aid), act: window.kpAct() });
    tell(r.status === 200 ? "Đã xóa mục lịch sử" : r.status === 428 ? "Chưa xóa được: cần mật mã và lý do" : "Chưa xóa được, thử lại");
    if (window.kpTicket) window.kpTicket.used = Date.now();
    if (r.status === 200) load();
  }
  // Tải toàn bộ lịch sử (không theo bộ lọc) thành một file JSON.
  async function saveAll(btn) {
    const t0 = btn.textContent, items = [];
    btn.disabled = true; btn.textContent = "Đang tải…";
    try {
      for (let before = ""; ; ) {
        const r = await fetch("/api/audit?limit=2000" + (before ? "&before=" + encodeURIComponent(before) : ""), { cache: "no-store" });
        if (!r.ok) throw new Error("audit " + r.status);
        const b = await r.json(); items.push(...b.items);
        if (!b.next) break;
        before = b.next;
      }
      const d = await window.claude.use("downloads"), n = new Date();
      await d.save({ filename: `kamyhome-lich-su-${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}.json`, data: JSON.stringify({ app: "kamyhome", kind: "history", at: n.toISOString(), items }, null, 1) });
      tell(`Đã tải ${vnd(items.length)} dòng lịch sử về máy`);
    } catch { tell("Chưa tải được lịch sử, thử lại"); }
    btn.disabled = false; btn.textContent = t0;
  }
  function wipeAll() {
    const ov = document.createElement("div");
    ov.className = "kpov"; ov.id = "kpwipe"; ov.style.zIndex = 9500;
    ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>Xóa toàn bộ lịch sử?</h2>
<p class="hint">Xóa mọi dòng lịch sử của cửa hàng và các chi nhánh, không chỉ phần đang lọc. <b>Không khôi phục được</b> và không nằm trong bản sao lưu. Phiếu, kho, công nợ không bị ảnh hưởng. Phần Đã sửa của thời gian này cũng mất, không xem lại bản cũ được.</p>
<button class="btn g" data-sv data-nopin style="width:100%">Tải lịch sử về máy trước</button>
<label style="display:block;font-weight:700;margin:14px 0 6px" for="kpwpw">Mật khẩu bảo mật</label>
<input class="in" id="kpwpw" type="password" autocomplete="off" style="width:100%;min-height:46px">
<div class="hint" style="margin-top:4px">Là mật khẩu Admin đặt trong Cài đặt, mục Dữ liệu và bảo mật.</div>
<div class="kpwe" role="alert" style="color:#b91c1c;font-size:14px;min-height:20px;margin:8px 0"></div>
<div class="row" style="gap:8px"><button class="btn r" data-ok data-nopin>Xóa toàn bộ lịch sử</button><button class="btn g" data-no data-nopin>Không xóa</button></div></div>`;
    const q = (s) => ov.querySelector(s), er = q(".kpwe");
    q("[data-no]").onclick = () => ov.remove();
    q("[data-sv]").onclick = (e) => saveAll(e.target);
    q("[data-ok]").onclick = async (e) => {
      const i = q("#kpwpw"), b = e.target;
      if (!i.value) { er.textContent = "Nhập mật khẩu bảo mật"; return i.focus(); }
      b.disabled = true;
      const r = await api("/api/audit/wipe", { password: i.value });
      b.disabled = false; i.value = "";
      if (r.status === 200) { ov.remove(); tell(`Đã xóa ${vnd(r.n)} dòng lịch sử`); return load(); }
      er.textContent = { "pw-unset": "Chưa đặt mật khẩu bảo mật. Admin đặt trong Cài đặt, mục Dữ liệu và bảo mật.", "pw-wrong": `Mật khẩu không đúng, còn ${r.left} lần`, "pw-locked": `Nhập sai nhiều lần. Thử lại sau ${mins(r.wait)} phút` }[r.error] || "Chưa xóa được, thử lại";
    };
    document.body.appendChild(ov);
    setTimeout(() => q("#kpwpw").focus(), 50);
  }

  // Lệnh ghim đang nằm ở ô tìm chính (cờ kpPinOn đặt trong HTML_FIXES): xóa trắng ô thì chữ gõ sau đó là tìm thường.
  document.addEventListener("input", (e) => { if (e.target?.id === "q" && !e.target.value.trim()) window.kpPinOn = 0; });

  // Nút mở lịch sử ngay dưới "Chi nhánh cửa hàng" ở trang chủ; người của chi nhánh chỉ có màn chi nhánh nên đặt ở cuối màn đó.
  const canSee = () => !!g(() => A().isOwn || A().R("h_view"), false);
  const mkBtn = (id, cls) => { const b = document.createElement("button"); b.id = id; b.className = cls; b.dataset.nopin = ""; b.innerHTML = "🕘 <span>Lịch sử chỉnh sửa</span>"; b.onclick = (e) => { e.stopPropagation(); openHistory(); }; return b; };
  function homeBtn() {
    const ok = canSee(), at = document.getElementById("gbr"); let b = document.getElementById("gkph");
    if (!ok) { b?.remove(); document.getElementById("gkph2")?.remove(); if (document.getElementById("kph") && window.KPME) document.getElementById("kph").remove(); return; }
    if (at && !b) { b = mkBtn("gkph", "btn g hgb"); b.style.setProperty("--hc", "#475569"); b.style.order = 24; b.innerHTML = '<i class="hgi">🕘</i><span>Lịch sử chỉnh sửa</span>'; at.after(b); } // trang chủ xếp 3 ô một hàng theo order: 21 Chi nhánh, 22, 23, rồi 24 nằm ngay dưới Chi nhánh
    const w = document.body.classList.contains("bronly") && document.querySelector('#sh #brw[data-brv="view"]');
    if (w && !document.getElementById("gkph2")) { const c = mkBtn("gkph2", "btn g"); c.style.cssText = "width:100%;margin-top:12px"; w.appendChild(c); }
  }
  // Thẻ "Lịch sử chỉnh sửa" trong màn Nhân viên, ngay trên Nhật ký hủy, xóa. Chủ shop và người có quyền Quản lý nhân viên.
  function card() {
    const sec = document.getElementById("v-nhanvien");
    if (!sec) return;
    let c = document.getElementById("kphc");
    const can = !!(g(() => A().isOwn, false) || g(() => A().admin, false));
    if (!can) { if (c) c.remove(); return; }
    if (c) return;
    c = document.createElement("div");
    c.id = "kphc";
    c.className = "card";
    c.style.cssText = "display:flex;gap:12px;align-items:center;justify-content:space-between;margin-top:22px;flex-wrap:wrap";
    c.innerHTML = `<div style="flex:1;min-width:200px"><b style="font-size:17px">🕘 Lịch sử chỉnh sửa</b><div class="hint" style="margin:4px 0 0">Mọi lần sửa, hủy, xóa, khôi phục: ai làm, lúc nào, lý do, số cũ → số mới.</div></div><button class="btn" data-kph data-nopin>Xem lịch sử</button>`;
    c.querySelector("[data-kph]").onclick = openHistory;
    const lg = document.getElementById("lgw");
    if (lg) sec.insertBefore(c, lg); else sec.appendChild(c);
  }
  // Hai máy cùng mở form sửa (CR-024): so với lúc mở form, ô nào không đổi thì lấy số đang có (máy khác có thể vừa sửa).
  const J = (v) => JSON.stringify(v ?? null), blank = (v) => (v === undefined || v === null || v === 0 ? "" : v);
  const imgs = (p) => (p.images?.length ? p.images : p.imageId ? [p.imageId] : []);
  const rates = (r) => { const { at, ...x } = r || {}; return x; };
  let was = null;
  window.kpKeep = {
    open: (p) => { was = JSON.parse(JSON.stringify(p)); },
    prod: (cur, data, stock) => {
      const out = { ...data, stock }; if (!was || was.code !== cur.code) return out;
      for (const k of ["name", "price", "priceW", "cost", "minStock"]) if (J(blank(data[k])) === J(blank(was[k]))) out[k] = cur[k] ?? data[k];
      if (J(data.images) === J(imgs(was))) { out.images = imgs(cur); out.imageId = out.images[0] || null; }
      if (data.mrates && J(rates(data.mrates)) === J(rates(was.mrates))) out.mrates = cur.mrates;
      // Màu, size máy khác vừa thêm: giữ lại cùng số tồn. Màu, size không đổi ở form này mới giữ, đổi thì theo form.
      if (J([data.colors, data.sizes]) === J([was.colors, was.sizes]) && J([cur.colors, cur.sizes]) !== J([was.colors, was.sizes])) { out.colors = cur.colors; out.sizes = cur.sizes; out.stock = cur.stock || {}; }
      // Lúc đổi giá lẻ, giá buôn (CR-008): để báo khách cũ "giá đã đổi" khi bán
      for (const [k, t] of [["price", "priceAt"], ["priceW", "priceWAt"]]) { if (J(blank(out[k])) !== J(blank(cur[k]))) out[t] = Date.now(); else if (cur[t]) out[t] = cur[t]; }
      return out;
    },
    diff: (old, d) => Object.fromEntries(Object.entries(d).filter(([k, v]) => k === "name" || J(blank(v)) !== J(blank(old[k])))),
  };
  // Cài đặt › Cần kiểm tra (CR-024 mục 6): các chỗ số liệu lệch hoặc phiếu kẹt, bấm vào để mở hoặc sửa. Chỉ Admin, Chủ shop.
  window.kpCanKT = {
    async rows() {
      const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      const A = window.KPAPP, db = A.db, R = [], all = async (c) => (await db.collection(c).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
      const day = (t) => (t ? new Date(t).toLocaleDateString("vi-VN") : "");
      for (const [id, p] of Object.entries(A.PA || {})) { if (p?.kind !== "customer") continue; const b = A.balance(id); if (b < -0.5) R.push({ t: `Khách <b>${esc(p.name || "")}</b> đang dư <b>${A.money(-b)}</b> (đã trả nhiều hơn tiền hàng, thường do đơn đã hủy). Trả lại khách hoặc trừ vào đơn sau.`, b: "Mở khách", f: () => A.openPartner(id) }); }
      const PY = new Set((A.PY || []).map((y) => y.id)), BPY = new Set((A.BPY || []).map((y) => y.id)), MV = new Set((A.MV || []).map((m) => m.id)), BM = new Set((A.BM || []).filter((m) => m.status !== "deleted").map((m) => m.id));
      for (const x of await all("proofs")) if ((x.col === "payments" && !PY.has(x.id)) || (x.col === "bpays" && !BPY.has(x.id))) R.push({ t: `Ảnh chứng từ chuyển khoản ngày ${day(x.at)} thuộc một khoản thu đã xóa (phiếu đã hủy). Kiểm tra lại tiền đã nhận có còn đúng không.` });
      for (const k of await all("picks")) { const mv = k.moveId || k.move; if (k.status === "done" && ((mv && !MV.has(mv)) || (k.bmove && !BM.has(k.bmove) && !["wait_br", "wait_main", "x_br", "x_main"].includes(window.kpRaw?.("transfers")?.[k.bmove]?.st)))) R.push({ t: `Phiếu sắp hàng <b>${esc(A.ono(k.id))}</b> ghi đã bán xong, nhưng phiếu bán đã hủy.`, b: "Mở lại phiếu", f: () => db.doc("picks/" + k.id).update({ status: "open", moveId: "", move: "", bmove: "", doneAt: 0, hist: A.slH(k, "Mở lại từ Cần kiểm tra") }) }); }
      for (const k of await all("picks")) if (k.status !== "done" && k.was && MV.has(k.was)) R.push({ t: `Phiếu sắp hàng <b>${esc(A.ono(k.id))}</b> còn đang mở, nhưng phiếu bán của nó đã được khôi phục. Làm tiếp phiếu này sẽ bán hai lần.`, b: "Đánh dấu đã bán", f: () => db.doc("picks/" + k.id).update({ status: "done", moveId: k.was, was: "", doneAt: Date.now(), hist: A.slH(k, "Phiếu bán đã khôi phục, đánh dấu đã bán từ Cần kiểm tra") }) });
      const MP = new Set((await all("mprod")).map((d) => d.id));
      for (const c of await all("cutords")) if (c.status === "done" && c.mdoc && !MP.has(c.mdoc)) R.push({ t: `Phiếu cắt <b>${esc(A.ono(c.id))}</b> ghi đã cắt, nhưng phiếu báo cắt đã xóa.`, b: "Đưa về Chờ cắt", f: () => db.doc("cutords/" + c.id).update({ status: "open", cut: [], mdoc: "", doneAt: 0, hist: A.slH(c, "Về Chờ cắt từ Cần kiểm tra") }) });
      // Phiếu nhập sửa giá trước CR-063 còn giữ giá vốn cũ trên dòng: lãi, vốn kho tính theo giá cũ. Chỉ sửa khi bấm.
      for (const m of A.MV || []) {
        if (m.type !== "in" || m.status === "deleted" || ["init", "prod"].includes(m.reason) || m.fx) continue;
        const bad = (m.lines || []).filter((l) => +l.unit > 0 && Math.abs((+l.cost || 0) - l.unit) > 0.5); if (!bad.length) continue;
        const seen = new Map(bad.map((l) => [[l.code, l.unit, l.cost].join("|"), l]));
        R.push({ t: `Phiếu nhập <b>${esc(A.ono(m.id))}</b> ngày ${day(m.at)}: giá vốn chưa theo giá nhập đã sửa. ${[...seen.values()].slice(0, 4).map((l) => `<b>${esc(l.code)}</b> đang tính ${A.money(+l.cost || 0)}, đúng là <b>${A.money(+l.unit)}</b>`).join("; ")}${seen.size > 4 ? ` và ${seen.size - 4} giá nữa` : ""}.`, b: "Sửa theo giá nhập", f: async () => {
          const lines = m.lines.map((l) => (+l.unit > 0 ? { ...l, cost: +l.unit } : l)); await db.doc("moves/" + m.id).update({ lines }); m.lines = lines;
          for (const c of new Set(bad.map((l) => l.code))) { const p = A.P[c], v = p && !p.costLock ? window.kpOt?.avg(c) : null; if (v > 0 && Math.round(v) !== Math.round(+p.cost || 0)) await db.doc("products/" + c).update({ cost: Math.round(v) }); }
        } });
      }
      return R;
    },
    async fill(el) {
      el.dataset.done = "1"; el.innerHTML = '<div class="sec"><h3>🔎 Cần kiểm tra</h3><div class="hint">Đang kiểm tra…</div></div>';
      let R = [];
      try { R = await this.rows(); } catch (e) { console.warn(e); }
      el.innerHTML = `<div class="sec"><h3>🔎 Cần kiểm tra${R.length ? ` (${R.length})` : ""}</h3>${R.length ? R.map((r, i) => `<div class="note" style="margin:0 0 6px">${r.t}${r.b ? ` <button class="btn g s" data-kpchk="${i}">${r.b}</button>` : ""}</div>`).join("") : '<div class="hint">Không có gì cần kiểm tra.</div>'}</div>`;
      el.onclick = async (e) => { const b = e.target.closest("[data-kpchk]"); if (!b) return; const r = R[+b.dataset.kpchk]; if (r.b !== "Mở khách" && window.kpPinGate && !(await window.kpPinGate(r.b.toLowerCase()))) return; try { await r.f(); if (r.b !== "Mở khách") { window.KPAPP.toast("Đã sửa"); el.dataset.done = ""; this.fill(el); } } catch (err) { window.KPAPP.toast("Chưa sửa được: " + (err?.message || err)); } };
    },
  };
  // CR-036: sau mỗi lần ghi của máy này, khoản chi nào vừa làm tiền mặt (hoặc tài khoản) thiếu và đã tự trừ sang bên kia thì báo một lần.
  // Chỉ báo khoản có ngày trong 10 phút gần đây, mỗi khoản một lần. Khoản chi có ngày trả lùi (CR-076) thì so tổng tự trừ trước và sau khi lưu.
  const xfSeen = new Set();
  const xfCheck = () => {
    try {
      if (typeof window.kpTq !== "function") return;
      const now = Date.now(), Q = window.kpTq(now + 864e5), X0 = window.kpTt?.xfCu();
      if (X0) for (const [k, a, b] of [["toCash", "Tiền mặt", "tài khoản"], ["toBank", "Tài khoản", "tiền mặt"]]) { const m = (Q.xf?.[k] || 0) - X0[k]; if (m > 0) A().toast(`${a} không đủ, đã trừ ${vnd(m)} đ từ ${b}.`, 5000); }
      for (const e of Q.xfL || []) {
        const k = e.at + "|" + e.to + "|" + Math.round(e.m);
        if (xfSeen.has(k)) continue; xfSeen.add(k);
        if (X0 || e.at < now - 600e3 || e.at > now + 6e4) continue;
        A().toast(e.to === "cash" ? `Tiền mặt không đủ, đã trừ ${vnd(e.m)} đ từ tài khoản.` : `Tài khoản không đủ, đã trừ ${vnd(e.m)} đ từ tiền mặt.`, 5000);
      }
    } catch {}
  };
  { const _rs = window.kpResnap; if (typeof _rs === "function") window.kpResnap = function () { const r = _rs.apply(this, arguments); setTimeout(xfCheck, 200); return r; }; }
  // Khoản đã có từ trước khi mở app không báo lại: ghi nhận một lần khi dữ liệu đã tải.
  { let n = 0; const t = setInterval(() => { n++; try { if (window.kpTq && A().P && Object.keys(A().P).length) { for (const e of window.kpTq(Date.now() + 864e5).xfL || []) xfSeen.add(e.at + "|" + e.to + "|" + Math.round(e.m)); clearInterval(t); } } catch {} if (n > 60) clearInterval(t); }, 500); }
  // CR-009: nhân viên chi nhánh dùng giá vốn server đã tính; có số mới thì vẽ lại màn chi nhánh.
  let brcV = null, brcR = null;
  window.kpBrc = () => {
    const d = Object.values((window.kpRaw && window.kpRaw("brcost")) || {})[0]; if (!d) return null;
    if (brcV !== d) { brcV = d; brcR = { imp: {}, loss: {}, dmg: {}, wshC: {}, D: {}, ...d }; }
    return brcR;
  };
  setInterval(() => { try { const o = brcV; if (window.kpBrc() && o && o !== brcV) A().brRe(); } catch {} }, 700);
  // renderStaff của app là hàm async trong khối { } nên không bọc được: kiểm định kỳ khi màn Nhân viên đang mở.
  setInterval(() => { try { homeBtn(); if (document.getElementById("v-nhanvien")?.classList.contains("on")) card(); } catch {} }, 1000);
})();
