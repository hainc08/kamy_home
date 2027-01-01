/*
 * kamy-chuyen.js – chuyển hàng giữa kho tổng và chi nhánh, hai bên xác nhận (CR-004, docs/spec/04 mục 4.1). Chạy SAU script của app.
 * Phiếu nằm ở nhóm transfers, chỉ ghi qua /api/transfer (luật: local/transfer.mjs). App gọi vào window.kpXf ở các chỗ chèn bằng
 * HTML_FIXES chuyen_hang, dang_chuyen (local/server.mjs). Biến của app đọc qua window.KPAPP.
 */
(function () {
  "use strict";
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toast = (s, ms) => g(() => A().toast(s, ms));
  const sum = (L) => (L || []).reduce((a, l) => a + (+l.qty || 0), 0), key = (l) => l.color + "__" + l.size, full = (l) => l.code + "|" + key(l);
  const when = (t) => (t ? new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "");
  const brN = (id) => g(() => A().BRS[id].name, "") || "chi nhánh";
  const OPEN = ["wait_br", "wait_main", "x_br", "x_main"];
  let XF = {}, ready = false; // phiếu chuyển: mã -> dữ liệu

  const css = document.createElement("style");
  css.textContent = `
.kpxbar{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0 0 10px;padding:10px 14px;border:0;border-radius:14px;color:#fff;font:inherit;font-size:16px;font-weight:700;text-align:left;cursor:pointer}
.kpxbar span{flex:1;min-width:0}.kpxbar.r{background:#c81e1e}.kpxbar.o{background:#b45309}
.kpxst{display:inline-block;border-radius:999px;padding:4px 12px;font-size:14px;font-weight:700;background:#e5e7eb;color:#1f2937}
.kpxst.r{background:#fde8e8;color:#9b1c1c}.kpxst.o{background:#fef3c7;color:#854d0e}.kpxst.g{background:#def7ec;color:#03543f}
#kpxd .kpxdiff td{background:#fef3c7;color:#713f12}#kpxd td input{width:84px;min-height:44px;text-align:right;font:inherit;font-size:16px;border:1.5px solid var(--line,#e4dfdb);border-radius:10px;padding:4px 8px;background:var(--bg,#fff);color:var(--ink,#161616)}
#kpxd .kpxb{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#kpxd .kpxb .btn{min-height:46px}
#kpxwhy{z-index:2147483000}#kpxwhy textarea{width:100%;box-sizing:border-box;min-height:80px;border:1.5px solid var(--line,#e4dfdb);border-radius:12px;padding:10px;font:inherit;font-size:16px;background:transparent;color:inherit}
#kpxwhy .kpe{color:#b91c1c;font-size:14px;min-height:20px;margin:6px 0}#kpxwhy .row{display:flex;gap:8px}#kpxwhy .row .btn{flex:1;min-height:46px}`;
  css.textContent += ".kpstop{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;background:#fde8e8;color:#9b1c1c;vertical-align:middle;white-space:nowrap}";
  document.head.appendChild(css);

  /* ---------- ai làm được gì (server kiểm lại) ---------- */
  function me() {
    const m = window.KPME || {}, boss = !!m.owner || m.role === "shop", R = (k) => !!g(() => A().R(k), false), branch = boss ? "" : g(() => A().myBr(), "") || "";
    return { uid: m.uid || "", boss, branch, ok: R("t_ok"), main: R("t_ok") && !branch, sell: R("s_out") || R("s_in") };
  }
  const isBr = (w, t) => (w.boss && w.ok) || (w.sell && w.branch === t.br); // Chủ shop thay chi nhánh thì cần quyền xác nhận (CR-023)
  const mine = (w, t) => w.boss || isBr(w, t) || w.main || (!w.branch && t.by === w.uid);
  const needBr = (t) => t.st === "wait_br" || t.st === "x_main", needMain = (t) => t.st === "wait_main" || t.st === "x_br";
  const all = () => Object.entries(XF).map(([id, t]) => ({ ...t, id })).sort((a, b) => lastAt(b) - lastAt(a));
  const lastAt = (t) => t.hist?.at(-1)?.at || t.at || 0;
  function label(t) {
    if (t.st === "wait_br") return ["Chờ chi nhánh duyệt", "r"];
    if (t.st === "wait_main") return [t.type === "back" ? "Chờ kho tổng nhận hàng" : "Chờ kho tổng xác nhận", "o"];
    if (t.st === "x_br") return ["Chi nhánh xin hủy, chờ kho tổng trả lời", "o"];
    if (t.st === "x_main") return ["Kho tổng xin hủy, chờ chi nhánh trả lời", "r"];
    return t.st === "done" ? ["Hoàn tất", "g"] : ["Đã hủy", ""];
  }
  const ten = (t) => (t.type === "in" && window.kpCh ? window.kpCh.tieuDe("in") : ""); // CR-084: tiêu đề phiếu chuyển đi chi nhánh, sửa ở Cài đặt
  const title = (t) => (t.type === "in" ? `Kho tổng → ${brN(t.br)}` : `${brN(t.br)} → Kho tổng`);

  /* ---------- gửi lên server ---------- */
  async function post(b) {
    try {
      const r = await fetch("/api/transfer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    } catch { return { status: 0 }; }
  }
  // Trả true nếu đã ghi. Lỗi thì báo bằng câu của server, không đổi gì trên màn.
  let lost = false; // lần gửi vừa rồi không nhận được trả lời: có thể server đã ghi
  async function send(b) {
    const act = () => (window.kpAct ? window.kpAct() : {});
    let r = await post({ ...b, act: act() });
    if (r.status === 428 && window.kpPinGate) {
      if (window.kpTicket) window.kpTicket.dead = true;
      if (!(await window.kpPinGate("hủy phiếu chuyển hàng"))) return false;
      r = await post({ ...b, act: act() });
    }
    lost = r.status === 0 || r.status >= 500;
    if (r.status === 200 && r.sent) return r;
    if (r.status === 200) {
      if (b.a === "cancel" && window.kpTicket) window.kpTicket.used = Date.now();
      if (r.doc) XF[b.id] = r.doc;
      draw();
      return true;
    }
    toast(r.status === 0 ? "Chưa kết nối được server, thử lại sau." : r.status === 401 ? "Phiên đăng nhập đã hết, tải lại trang rồi đăng nhập lại." : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Chưa lưu được, thử lại sau.", 7000);
    return false;
  }
  const newId = () => { const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; return [...crypto.getRandomValues(new Uint8Array(20))].map((x) => a[x % a.length]).join(""); };

  function askWhy(head, ok) { // hộp ghi lý do (việc không cần mật mã)
    return new Promise((done) => {
      const ov = document.createElement("div"); ov.id = "kpxwhy"; ov.className = "kpov";
      ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>${h(head)}</h2><label for="kpxw" style="display:block;font-weight:700;margin:10px 0 6px">Lý do</label><textarea id="kpxw" maxlength="300"></textarea><div class="kpe" role="alert"></div><div class="row"><button class="btn" data-ok data-nopin>${h(ok)}</button><button class="btn g" data-no data-nopin>Quay lại</button></div></div>`;
      document.body.appendChild(ov);
      const t = ov.querySelector("textarea"), fin = (v) => { ov.remove(); done(v); };
      ov.querySelector("[data-no]").onclick = () => fin("");
      ov.querySelector("[data-ok]").onclick = () => { const v = t.value.trim(); if (!v) { ov.querySelector(".kpe").textContent = "Chưa ghi lý do"; return t.focus(); } fin(v); };
      ov.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); fin(""); } };
      setTimeout(() => t.focus(), 50);
    });
  }
  // Hủy phiếu chuyển đã hoàn tất mà chi nhánh đã bán bớt: báo trước mã nào sẽ âm. Trả false nếu người dùng quay lại.
  async function okNeg(t, yes) {
    const S = g(() => A().brStock(t.br), {}) || {}, sumOf = new Map();
    const M = g(() => A().BM.find((m) => m.id === t.id)) || t; // z1: phần đã cộng vào SL tổng của chi nhánh (CR-047)
    if (t.type === "in") for (const l0 of M.lines || []) { const l = +l0.z1 > 0 ? { ...l0, size: "" } : l0; sumOf.set(full(l), { l, n: (sumOf.get(full(l))?.n || 0) + (+l.qty || 0) }); }
    const neg = [...sumOf.values()].map(({ l, n }) => ({ l, n, have: +(S[l.code] || {})[key(l)] || 0 })).filter((x) => x.have - x.n < 0);
    return !neg.length || A().ask(`Chi nhánh đã bán bớt hàng của phiếu này. Hủy phiếu thì <b style="color:var(--bad)">Tồn chi nhánh sẽ âm: ${neg.map(({ l, have }) => h(`${l.code} ${l.color} ${l.size} (còn ${have})`)).join(", ")}</b>.`, yes, "Hủy phiếu đã hoàn tất?");
  }
  async function askCancel() { // trả { ok, reason }: bật mật mã thì lý do nằm trong vé
    if (!window.kpPinGate) { const reason = await askWhy("Hủy phiếu chuyển hàng", "Gửi yêu cầu hủy"); return { ok: !!reason, reason }; }
    const k = window.kpTicket;
    return { ok: (k && !k.used && !k.dead && Date.now() - k.at < 60000) || (await window.kpPinGate("hủy phiếu chuyển hàng")) };
  }

  /* ---------- chi tiết một phiếu ---------- */
  function docHTML(t, id, print) { // print: bản xuất PDF, không có ô nhập số nhận
    const w = me(), br = isBr(w, t), edit = !print && t.st === "wait_br" && br, [lab, tone] = label(t), thay = w.boss ? " thay chi nhánh" : "";
    const got = new Map((t.recv || []).map((l) => [full(l), l.qty])), show = edit || !!t.recv, P = g(() => A().P, {}) || {};
    let last = "";
    const rows = t.lines.map((l, i) => {
      const q = t.recv ? got.get(full(l)) || 0 : l.qty, head = l.code !== last ? `<tr><td colspan="${show ? 3 : 2}"><b>${h(l.code)}</b> ${h(P[l.code]?.name || "")}</td></tr>` : "";
      last = l.code;
      return `${head}<tr class="${show && q !== l.qty ? "kpxdiff" : ""}" data-row="${i}"><td style="padding-left:12px">${h(l.color)} · ${l.size ? "size " + h(l.size) : "SL tổng"}</td><td class="r">${l.qty}</td>${show ? `<td class="r">${edit ? `<input type="number" min="0" step="1" inputmode="numeric" data-rq="${i}" value="${q}" aria-label="Số nhận ${h(l.code + " " + l.color + " " + l.size)}">` : `<b>${q}</b>`}</td>` : ""}</tr>`;
    }).join("");
    const B = [], btn = (a, l, c = "") => B.push(`<button class="btn ${c}" data-xa="${a}" data-nopin>${l}</button>`);
    if (edit) btn("accept", "Xác nhận đã nhận" + thay);
    if (t.st === "wait_main" && w.main) {
      btn("confirm", t.type === "back" ? "Đã nhận hàng" : "Xác nhận hoàn tất");
      if (t.type === "in") btn("recheck", "Trả lại để kiểm", "g"); else btn("refuse_back", "Không nhận hàng", "g");
    }
    if ((t.st === "x_main" && br) || (t.st === "x_br" && w.main)) { const s = t.st === "x_main" ? thay : ""; btn("agree", "Đồng ý hủy" + s); btn("refuse", "Không đồng ý hủy" + s, "g"); }
    if (["wait_br", "wait_main", "done"].includes(t.st) && mine(w, t) && (!w.boss || w.sell)) btn("cancel", "Hủy phiếu", "g r2");
    if (!print && t.st === "cancel" && laiDuoc(w, t)) B.push('<button class="btn" data-xlai data-nopin>Lập lại phiếu này</button>');
    const wait = t.st === "wait_br" && !br ? `Đang chờ ${h(brN(t.br))} kiểm hàng và xác nhận.` : (t.st === "wait_main" || t.st === "x_br") && !w.main ? "Đang chờ kho tổng trả lời." : t.st === "x_main" && !br ? `Đang chờ ${h(brN(t.br))} trả lời.` : "";
    return `<div id="kpxd" data-id="${h(id)}" data-st="${t.st}"><button class="btn g s" data-xback data-nopin style="margin-bottom:8px">‹ Phiếu chuyển hàng</button>
<div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap"><div><h2 style="margin:0">🚚 ${h(ten(t) || title(t))}</h2><div class="hint" style="margin:2px 0 0">${ten(t) ? h(title(t)) + " · " : ""}${t.type === "back" ? (t.dest === "good" ? "Trả hàng tốt" : "Trả hàng lỗi, hỏng") + " · " : ""}${when(t.at)} · 👤 ${h(t.byName || "")}</div></div><span class="kpxst ${tone}">${lab}</span></div>
${t.x && t.st !== "done" ? `<div class="note" style="margin-top:10px">${t.st === "cancel" ? "Đã hủy" : t.x.side === "br" ? "Chi nhánh xin hủy" : "Kho tổng xin hủy"}: <b>${h(t.x.reason)}</b> · 👤 ${h(t.x.byName)} · ${when(t.x.at)}</div>` : ""}
${wait ? `<div class="note" style="margin-top:10px">${wait}</div>` : ""}${edit ? '<div class="hint" style="margin:10px 0 0">Đếm hàng rồi sửa cột Nhận nếu khác số gửi.</div>' : ""}
<div class="wrapx" style="margin-top:10px"><table class="inv-tb"><thead><tr><th>Mã · màu · size</th><th class="r">Gửi</th>${show ? '<th class="r">Nhận</th>' : ""}</tr></thead><tbody>${rows}</tbody></table></div>
<div class="tot" style="margin-top:8px"><span>Tổng</span><b data-xtot>${tot(t, t.recv)}</b>${t.fee ? `<span>Phí chuyển hàng (${t.feeM === "transfer" ? "chuyển khoản" : "tiền mặt"})${window.kpVc ? window.kpVc.feeTxt(t) : ""}</span><b class="money">${(+t.fee).toLocaleString("vi-VN")} đ</b>` : ""}</div>
${t.note ? `<div class="hint">Ghi chú: ${h(t.note)}</div>` : ""}
<div class="kpxb">${B.join("")}${g(() => A().R("x_pdf"), false) ? '<button class="btn g" data-xpdf data-nopin>Xuất PDF</button>' : ""}<button class="btn g" data-xclose data-nopin>Đóng</button></div>
<h3 style="margin:16px 0 6px">Nhật ký phiếu</h3>${(t.hist || []).slice().reverse().map((x) => `<div class="sb" style="padding:6px 0;border-top:1px solid var(--line)">${when(x.at)} · 👤 ${h(x.byName || "")} · <b>${h(x.act)}</b>${x.thay ? " (làm thay chi nhánh)" : ""}${x.txt ? " · " + h(x.txt) : ""}</div>`).join("")}</div>`;
  }
  const tot = (t, recv) => `Gửi ${sum(t.lines)}${recv ? ` · Nhận ${sum(recv)}` : ""} cái`;
  const readRecv = (t) => t.lines.map((l, i) => { const e = document.querySelector(`#kpxd [data-rq="${i}"]`), v = e.value.trim(); return { ...l, qty: /^\d+$/.test(v) ? +v : NaN }; });
  /* Lập lại phiếu đã hủy (CR-086): mở phiếu mới của app có sẵn hàng, ghi chú; phí để trống vì khoản cũ đã bỏ theo phiếu. Quyền giống lúc lập phiếu ở transfer.mjs. */
  const laiDuoc = (w, t) => (t.type === "in" ? w.boss || (w.sell && !w.branch) : isBr(w, t)) && g(() => A().BRS[t.br].status !== "deleted", false);
  async function lai(t) {
    const P = A().P || {}, co = (l) => { const p = P[l.code]; return !!p && (p.colors || []).includes(l.color) && (!l.size || (p.sizes || []).includes(l.size)); };
    const L = t.lines.filter(co).map((l) => ({ code: l.code, color: l.color, size: l.size, qty: l.qty })), bo = t.lines.filter((l) => !co(l)).map((l) => [l.code, l.color, l.size].filter(Boolean).join(" "));
    if (!L.length) return toast("Các mã, màu, size của phiếu này không còn nữa nên không lập lại được.", 6000);
    const B0 = A().BS; await A().brNew(t.type, t.br, { lines: L, note: t.note || "", dest: t.dest || undefined });
    if (A().BS === B0) return; // chưa mở được phiếu mới (app đã báo)
    toast(bo.length ? `Không còn ${bo.join(", ")} nên đã bỏ ra. Xem lại số lượng rồi gửi.` : "Đã điền hàng của phiếu cũ. Xem lại số lượng rồi gửi." + (t.fee ? " Phí chuyển hàng điền lại nếu có." : ""), 6000);
  }
  let from = null; // danh sách đang mở trước khi vào phiếu
  function open(id) {
    const t = XF[id];
    if (!t) return false;
    A().sheet(docHTML(t, id));
    const sh = document.getElementById("sh");
    sh.oninput = (e) => {
      if (!e.target.matches("[data-rq]")) return;
      const R = readRecv(t), i = +e.target.dataset.rq;
      e.target.closest("tr").classList.toggle("kpxdiff", R[i].qty !== t.lines[i].qty);
      document.querySelector("#kpxd [data-xtot]").textContent = tot(t, R.map((l) => ({ qty: l.qty || 0 })));
    };
    sh.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if ("xclose" in b.dataset) return A().close();
      if ("xback" in b.dataset) return list(from || {});
      if ("xpdf" in b.dataset) return A().exportPdf(docHTML(t, id, true), (ten(t) || "Phiếu chuyển hàng") + " " + g(() => A().ono(id), ""), title(t));
      if ("xlai" in b.dataset) return lai(t);
      if (b.dataset.xa) await act(id, t, b.dataset.xa, b);
    };
    return true;
  }
  async function act(id, t, a, b) {
    const body = { a, id, st: t.st };
    if (a === "accept") {
      body.recv = readRecv(t);
      if (body.recv.some((l) => !(l.qty >= 0))) return toast("Số nhận phải là số nguyên từ 0 trở lên", 4000);
      if (!sum(body.recv)) return toast("Không nhận cái nào thì bấm Hủy phiếu", 4000);
    }
    const BB = [...document.querySelectorAll("#kpxd [data-xa]")]; BB.forEach((x) => (x.disabled = true));
    try {
      const fin = a === "cancel" ? t.st === "done" : a === "agree" && t.x?.prev === "done";
      if (fin && !(await okNeg({ ...t, lines: t.recv || t.lines }, a === "agree" ? "Đồng ý hủy" : "Vẫn xin hủy"))) return;
      const vm = fin && window.kpVc ? window.kpVc.backMsg(id) : ""; // CR-014 B: phí đã trả cộng lại vào Tồn quỹ khi hủy
      if (vm && !(await A().ask(vm.replace(/^(<br>)+/, ""), a === "agree" ? "Đồng ý hủy" : "Vẫn xin hủy", "Phí vận chuyển của phiếu"))) return;
      if (a === "cancel") { const r = await askCancel(); if (!r.ok) return; body.reason = r.reason; }
      if (a === "recheck") { body.reason = await askWhy("Trả lại để chi nhánh kiểm", "Trả lại"); if (!body.reason) return; }
      if (a === "refuse_back") { body.reason = await askWhy("Không nhận hàng trả về", "Không nhận hàng"); if (!body.reason) return; }
      if (await send(body)) { toast(DONE[a] || "Đã lưu", 3500); open(id); }
      else if (XF[id] && XF[id].st !== t.st) open(id);
    } finally { BB.forEach((x) => (x.disabled = false)); }
  }
  const DONE = { accept: "Đã xác nhận, chờ kho tổng", confirm: "Đã hoàn tất phiếu", recheck: "Đã trả lại, chờ chi nhánh kiểm", cancel: "Đã gửi yêu cầu hủy, chờ bên kia đồng ý", agree: "Đã hủy phiếu", refuse: "Phiếu tiếp tục như trước", refuse_back: "Đã trả hàng về chi nhánh" };

  /* ---------- danh sách phiếu ---------- */
  // o: { br: chỉ một chi nhánh (làm phần của chi nhánh đó), tab: need|wait|end }
  function split(o) {
    const w = me(), br = w.branch || o.br || "", L = all().filter((t) => !br || t.br === br), need = (t) => (br ? needBr(t) && isBr(w, t) : needMain(t) && w.main);
    return { br, need: L.filter((t) => need(t)), wait: L.filter((t) => OPEN.includes(t.st) && !need(t)), end: L.filter((t) => !OPEN.includes(t.st)).slice(0, 200) };
  }
  function list(o = {}) {
    if (window.navMark) window.navMark(list, [o]);
    from = o;
    const D = split(o), tab = o.tab || (D.need.length || !D.wait.length ? "need" : "wait"), L = D[tab];
    A().sheet(`<div id="kpxl" data-nodirty data-tab="${tab}"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">🚚 Phiếu chuyển hàng${D.br ? " · " + h(brN(D.br)) : ""}</h2><button class="btn g" data-xclose data-nopin>Đóng</button></div>
<div class="seg" style="margin:10px 0;flex-wrap:wrap">${[["need", "Cần xử lý"], ["wait", "Đang chờ bên kia"], ["end", "Đã xong, đã hủy"]].map(([k, l]) => `<button data-xtab="${k}" data-nopin class="${k === tab ? "on" : ""}">${l} (${D[k].length})</button>`).join("")}</div>
${L.map((t) => { const [l, c] = label(t), r = t.recv && sum(t.recv) !== sum(t.lines); return `<div class="pr" data-xid="${h(t.id)}" role="button" tabindex="0" style="width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${h(title(t))} · ${sum(t.lines)} cái${r ? `, nhận ${sum(t.recv)}` : ""}</div><div class="sb">${when(t.at)} · 👤 ${h(t.byName || "")} · ${h([...new Set(t.lines.map((x) => x.code))].slice(0, 4).join(", "))}</div><span class="kpxst ${c}" style="margin-top:4px">${l}</span></div><span>›</span></div>`; }).join("") || `<div class="hint">${tab === "need" ? "Không có phiếu nào cần xử lý." : "Chưa có phiếu nào."}</div>`}</div>`);
    const sh = document.getElementById("sh");
    sh.onclick = (e) => {
      const b = e.target.closest("button,[data-xid]"); if (!b) return;
      if ("xclose" in b.dataset) return A().close();
      if (b.dataset.xtab) return list({ ...o, tab: b.dataset.xtab });
      if (b.dataset.xid) { from = { ...o, tab }; if (window.navMark) window.navMark(open, [b.dataset.xid]); open(b.dataset.xid); }
    };
  }

  /* ---------- thanh báo và nút mở danh sách ---------- */
  function bars() {
    const w = me(), T = Object.values(XF), home = document.getElementById("hgo"), v = document.querySelector('#sh #brw[data-brv="view"]'), id = v && (w.branch || g(() => A().BRC, ""));
    const n = (f) => T.filter(f).length, ok = n((t) => t.st === "wait_main"), x = n((t) => t.st === "x_br");
    put(home?.closest(".row"), "kpxmain", w.main && !w.branch && ok + x ? [`Có ${ok + x} đơn từ chi nhánh chờ xác nhận (${ok} xác nhận, ${x} xin hủy)`, "o"] : null, () => list({}));
    put(home?.closest(".row"), "kpxgiao", !w.branch && window.kpGh ? kpGh.bar() : null, () => kpGh.list("need")); // đơn giao người giao đã xong hoặc xin hủy (CR-012)
    // CR-027: phiếu sắp hàng (của Nhân viên giao hay của ai lập) chờ chuyển thành phiếu bán
    const pk = (w.boss || w.sell) && !w.branch && g(() => A().R("s_out") && A().R("s_pickok"), false) ? (g(() => A().PK, []) || []).filter((k) => k.status !== "done" && !(window.kpGh && kpGh.live(k.id))).length : 0; // đã giao cho người đi giao thì theo thanh ở trên
    put(home?.closest(".row"), "kpxpick", pk ? [`Có ${pk} phiếu sắp hàng chờ duyệt`, "o"] : null, () => A().openPicks && A().openPicks());
    const dc = !w.branch && window.kpDc ? window.kpDc.count() : 0; // hàng thừa, thiếu lúc nhập kho chưa biết ai chịu (CR-018)
    put(home?.closest(".row"), "kpxdc", dc ? [`Có ${dc} khoản thừa, thiếu chưa xác định`, "o"] : null, () => window.kpDc.list(""));
    put(document.querySelector("#v-chat .sbar"), "kpxdc2", dc ? [`Có ${dc} khoản thừa, thiếu chưa xác định`, "o"] : null, () => window.kpDc.list(""));
    const sees = id && (w.boss || w.branch === id), a = sees ? n((t) => t.br === id && t.st === "wait_br") : 0, c = sees ? n((t) => t.br === id && t.st === "x_main") : 0;
    const at = v?.querySelector(".kp");
    put(at, "kpxbr", a ? [`Có ${a} đơn mới cần duyệt`, "r"] : null, () => list({ br: id }));
    put(at, "kpxbx", c ? [`Có ${c} phiếu kho tổng xin hủy, chờ xác nhận`, "r"] : null, () => list({ br: id }));
    const lk = (box, o) => { if (box && !box.querySelector("[data-xlist]")) { const b = document.createElement("button"); b.className = "btn g"; b.dataset.xlist = ""; b.dataset.nopin = ""; b.textContent = "🚚 Phiếu chuyển hàng"; b.onclick = (e) => { e.stopPropagation(); list(o()); }; box.appendChild(b); } };
    lk(document.querySelector("#sh [data-brxf], #sh [data-brrcv]")?.parentElement, () => ({}));
    lk(at, () => ({ br: w.branch || g(() => A().BRC, "") }));
  }
  function put(before, id, t, go) {
    let b = document.getElementById(id);
    if (!t || !before) return b?.remove();
    if (!b || b.nextElementSibling !== before) { if (b?.parentElement !== before.parentElement) { b?.remove(); b = document.createElement("button"); b.id = id; b.dataset.nopin = ""; before.before(b); } }
    b.className = "kpxbar nopdf " + t[1]; b.onclick = (e) => { e.stopPropagation(); go(); };
    const s = `<span>${h(t[0])}</span>›`; if (b.innerHTML !== s) b.innerHTML = s;
  }
  // Có thay đổi: vẽ lại thanh báo, danh sách và phiếu đang mở (phiếu chỉ vẽ lại khi trạng thái đã khác, để không mất số đang gõ).
  function draw() {
    g(bars);
    if (!document.getElementById("ov")?.classList.contains("on")) return;
    const d = document.getElementById("kpxd"), l = document.getElementById("kpxl");
    if (d && XF[d.dataset.id] && XF[d.dataset.id].st !== d.dataset.st) g(() => open(d.dataset.id));
    else if (l) { const y = document.getElementById("sh").scrollTop; g(() => list({ ...(from || {}), tab: l.dataset.tab })); document.getElementById("sh").scrollTop = y; }
  }

  /* ---------- hàng đang trên đường (giống inTransit ở transfer.mjs) ---------- */
  function qty(code) {
    const o = {};
    for (const t of Object.values(XF)) {
      if (!OPEN.includes(t.st) || t.x?.prev === "done" || (t.type === "back" && t.dest !== "good")) continue;
      for (const l of t.type === "in" ? t.hold || [] : t.lines) if (l.code === code && l.qty) o[key(l)] = (o[key(l)] || 0) + l.qty;
    }
    for (const l of window.kpGh ? kpGh.holds() : []) if (l.code === code) o[key(l)] = (o[key(l)] || 0) + (+l.qty || 0); // đang giao khách (CR-012)
    return o;
  }
  // Giá trị hàng đang chuyển theo giá vốn từng đợt, như fifoVal tính kho tổng; chưa tính được theo đợt thì lấy giá vốn của mã.
  function value() {
    return g(() => {
      const a = A().fifoVal("M+"), b = A().fifoVal("M");
      if (a != null && b != null) return Math.round(a - b);
      let v = 0; for (const c in A().P) for (const [k, q] of Object.entries(qty(c))) v += q * A().pcost(c, k.split("__")[0]);
      return Math.round(v);
    }, 0);
  }
  const cost = () => Object.entries(g(() => A().P, {}) || {}).reduce((a, [c, p]) => a + total(c) * (+p.cost || 0), 0);
  const keysOf = (code) => { const K = new Set(); for (const t of Object.values(XF)) if (OPEN.includes(t.st)) for (const l of t.lines) if (l.code === code) K.add(key(l)); return K; };
  const total = (code) => Object.values(qty(code)).reduce((a, v) => a + v, 0);

  // Nơi còn giữ mã, giống leftOver ở rename.mjs.
  function leftOver(code, only = () => true) {
    const cells = (o) => Object.entries(o || {}).filter(([k]) => { const i = k.lastIndexOf("__"); return only(k.slice(0, i), k.slice(i + 2)); }).map(([, v]) => v);
    const out = [], add = (name, vals) => { const q = vals.map((v) => +v || 0); if (q.some(Boolean)) { const n = q.reduce((a, v) => a + v, 0); out.push(n ? `${name} ${n}` : `${name} lệch size`); } };
    add("kho tổng", cells(g(() => A().P[code].stock, {})));
    for (const [id, b] of Object.entries(g(() => A().BRS, {}) || {})) if (b.status !== "deleted") add(b.name || "chi nhánh", cells(g(() => A().brStock(id)[code], {})));
    add("đang chuyển", Object.values(XF).filter((t) => OPEN.includes(t.st)).flatMap((t) => t.lines.filter((l) => l.code === code && only(l.color, l.size)).map((l) => l.qty)));
    add("đang giao khách", (window.kpGh ? kpGh.holds() : []).filter((l) => l.code === code && only(l.color, l.size)).map((l) => l.qty));
    const MU = g(() => A().MU, {}) || {};
    for (const [u, o] of Object.entries(g(() => A().MH, {}) || {})) if (u === "CUT" || MU[u]) add(u === "CUT" ? "đã cắt chưa giao" : MU[u].name || "xưởng", Object.entries(o[code] || {}).filter(([c]) => only(c)).map(([, v]) => (u === "CUT" ? Math.max(0, v) : v)));
    return out;
  }

  /* ---------- phiếu đi thẳng tới chi nhánh (CR-123, luật dithang.mjs) ---------- */
  const di = (f) => !!window.__SET?.[f], DI = [["goShip", "🚚 Trở hàng cho khách chờ chia"], ["goPick", "📋 Phiếu sắp hàng chờ bán"]];
  let diMo = false, diL = [], diT = 0;
  document.addEventListener("toggle", (e) => { if (e.target.id === "kpdi") diMo = e.target.open; }, true);

  window.kpXf = {
    di,
    // Mục trong Cài đặt. X: bản cài đặt đang soạn, lưu bằng nút Lưu của màn đó.
    diSet: (X) => ` <div class="sec"><details id="kpdi"${diMo ? " open" : ""}><summary style="cursor:pointer;padding:10px 0"><h3 style="margin:0;display:inline">Hướng đi của phiếu đi chi nhánh</h3></summary>
${DI.map(([f, t]) => `<div style="margin:10px 0 0"><b>${t}</b><div class="hint" style="margin:2px 0 6px">Cho phép chuyển thẳng phiếu cho chi nhánh</div><div class="row" style="gap:6px" role="group" aria-label="${t}">${[[1, "Có"], [0, "Không"]].map(([v, n]) => `<button class="chip${!!X[f] === !!v ? " on" : ""}" data-dith="${f}|${v}" aria-pressed="${!!X[f] === !!v}">${n}</button>`).join("")}</div></div>`).join("")}
<div class="hint" style="margin:10px 0 0">Không: phiếu chờ cửa hàng chính mở ra, bấm Chuyển hàng sang chi nhánh. Có: lưu phiếu là kho tổng trừ hàng và phiếu tới chi nhánh ngay; chi nhánh vẫn duyệt số nhận, kho tổng vẫn xác nhận cuối. Kho tổng không đủ hàng thì phiếu nằm chờ như cũ. Phiếu cho khách không đổi.</div></details></div>`,
    // Dòng báo trong hộp lưu phiếu. br: một mã chi nhánh hoặc danh sách; pick: phiếu sắp hàng đang sửa (đã giao cho người giao thì thôi)
    diNote(br, f, pick) {
      const L = (Array.isArray(br) ? br : [br]).filter(Boolean); if (!L.length || !di(f) || (pick && window.kpGh?.live?.(pick))) return "";
      return `<div class="note" data-dinote>Lưu xong phiếu <b>đi thẳng tới ${L.map((b) => h(brN(b))).join(", ")}</b>: kho tổng trừ ngay, chờ chi nhánh duyệt. Kho tổng không đủ thì phiếu nằm chờ như cũ.</div>`;
    },
    // Server báo kết quả (shim gọi). Chia cho nhiều chi nhánh một lúc thì gộp một câu.
    diBao(j) {
      diL.push(j); clearTimeout(diT);
      diT = setTimeout(() => { const ok = diL.filter((x) => x.thang), no = diL.filter((x) => x.cho); diL = []; toast([ok.length ? "Đã chuyển thẳng " + ok.map((x) => `${x.thang.qty} cái tới ${x.thang.br}`).join(", ") + ", kho tổng đã trừ, chờ chi nhánh duyệt." : "", ...no.map((x) => `Chưa chuyển thẳng được, phiếu nằm chờ duyệt. ${x.cho}.`)].filter(Boolean).join(" "), 7000); }, 300);
    },
    // Phiếu chờ người đang xem xử lý, cho luồng tin Bàn giao (CR-115). br rỗng là cửa hàng chính. Giờ là lúc phiếu chuyển sang bước này.
    viec: (br) => { const w = me(); return (!br && w.branch) || (br && !w.boss && w.branch !== br) ? [] : split({ br }).need.map((t) => ({ id: t.id, at: lastAt(t), t: label(t)[0], p: `${sum(t.recv || t.lines)} cái · ${title(t)}` })); },
    mo: (id, br) => { from = { br: br || "" }; if (window.navMark) window.navMark(open, [id]); open(id); },
    boss: () => me().boss, // CR-085: kho tổng thiếu, chỉ Admin, Chủ shop vẫn chuyển được
    // Gọi từ brCommit: gửi phiếu mới. Trả mã phiếu, null nếu chưa lưu được (phiếu đang soạn giữ nguyên).
    async create(BS, L) {
      if (BS.pick && window.kpGh && kpGh.locked(BS.pick)) { toast("Phiếu sắp hàng này người giao vừa xử lý, mở đơn giao để xem.", 6000); return null; }
      const b = { a: "create", type: BS.type, br: BS.br, dest: BS.type === "back" ? BS.dest : "", lines: L, note: BS.note || "", fee: BS.type === "in" ? +BS.fee || 0 : 0, feeM: BS.feeM || "cash", ...(BS.type === "in" && BS.force ? { force: true } : {}), ...(BS.type === "in" && +BS.fee > 0 ? { car: BS.car || "", feePd: +BS.feePd || 0 } : {}) }; // CR-014 B: đơn vị vận chuyển, số đã trả
      const k = JSON.stringify(b); // gửi lại đúng phiếu đó do mất mạng thì giữ mã cũ, server không trừ kho lần hai
      if (BS.kpKey !== k) { BS.kpKey = k; BS.kpId = newId(); }
      const id = BS.kpId, was = (BS.kpLost || []).filter((x) => x !== id);
      let r = await send({ ...b, id, ...(was.length ? { was } : {}) });
      if (r && r.sent) { // sửa nội dung sau khi mất mạng, mà phiếu trước đã tới nơi
        if (!(await A().ask(`Phiếu gửi lúc mất mạng <b>đã tới nơi</b> (${r.qty} cái), kho đã trừ. Phiếu đang soạn khác phiếu đó. Gửi thêm phiếu này thì thành <b>hai phiếu</b>.`, "Gửi thêm phiếu này", "Đã có một phiếu vừa gửi"))) { toast("Chưa gửi phiếu đang soạn. Phiếu đã tới nơi nằm ở Phiếu chuyển hàng, mục đang chờ.", 7000); return null; }
        BS.kpLost = []; r = await send({ ...b, id });
      }
      if (!r && lost) BS.kpLost = [...was, id];
      if (!r) return null;
      toast(BS.type === "in" ? `Đã gửi ${sum(L)} cái, chờ ${brN(BS.br)} duyệt` : `Đã gửi ${sum(L)} cái về kho tổng, chờ kho tổng nhận`, 4000);
      return id;
    },
    open,
    list,
    // Gọi từ brDel: phiếu chuyển không xóa thẳng mà xin bên kia đồng ý. Phiếu có từ trước cũng đi đường này.
    async cancel(m) {
      if (!(await okNeg(m, "Vẫn xin hủy"))) return;
      const r = await askCancel(); if (!r.ok) return;
      if (await send({ a: "cancel", id: m.id, st: XF[m.id]?.st || "done", reason: r.reason })) { toast(DONE.cancel, 4000); open(m.id); }
    },
    // Khôi phục phiếu chuyển đã hủy: mở phiếu đó để lập lại (CR-086)
    noRestore(m) {
      const t = XF[m?.id], nut = t?.st === "cancel" && laiDuoc(me(), t); if (t) open(m.id);
      toast("Phiếu chuyển hàng đã hủy không khôi phục được. " + (nut ? "Bấm Lập lại phiếu này để mở phiếu mới có sẵn hàng." : "Lập phiếu mới nếu cần chuyển lại."), 6000);
    },
    // Mã đang có hàng trên đường. Có dòng màu, dòng size của form sửa thì chỉ chặn khi xóa đúng màu, size đang chuyển; đổi tên thì được.
    busy(code, cols, sizes) {
      const K = keysOf(code), kept = (L, v) => (L || []).some((x) => x.orig === v && x.name.trim());
      const hit = [...K].find((k) => { const i = k.lastIndexOf("__"), z = k.slice(i + 2); return !cols || !kept(cols, k.slice(0, i)) || (z && !kept(sizes, z)); });
      if (hit === undefined) return false;
      toast(cols ? `${code} ${hit.replace("__", " ")} đang nằm trong phiếu chuyển hàng: đổi tên được, chưa xóa được.` : "Mã này đang có hàng chuyển đi chi nhánh, xử lý xong phiếu rồi xóa.", 6000);
      return true;
    },
    /* Mã hàng (CR-016): không xóa, chỉ dừng kinh doanh; mọi nơi về 0 mới đổi được mã. Server kiểm lại (rename.mjs leftOver). */
    noRen(code) {
      const L = leftOver(code);
      if (L.length) toast(`${code} còn hàng (${L.join(", ")}), về 0 hết mới đổi được mã.`, 6000);
      return !!L.length;
    },
    // Bỏ màu, size còn hàng ở bất cứ đâu (dropBlock ở rename.mjs). cols, sizes: dòng của form sửa.
    noDrop(code, cols, sizes) {
      const p = g(() => A().P[code]); if (!p) return false;
      for (const [L, rows, name, z] of [[p.colors, cols, "màu"], [p.sizes, sizes, "size", 1]]) for (const v of L || []) {
        if ((rows || []).some((x) => x.orig === v && x.name.trim())) continue;
        const left = leftOver(code, (c, s) => (z ? s : c) === v);
        if (left.length) { toast(`${code} ${name} ${v} còn hàng (${left.join(", ")}), về 0 hết mới xóa được.`, 6000); return true; }
      }
      return false;
    },
    canBack: (br) => isBr(me(), { br }), // trả hàng về kho tổng: chỉ phía chi nhánh, Chủ shop, Admin (server kiểm lại)
    lock(code) { // khóa ô mã ở form sửa khi còn hàng
      const i = document.getElementById("fcode"), d = document.getElementById("fdel"); if (!i) return;
      if (d && code) d.textContent = g(() => A().P[code].stop) ? "Kinh doanh lại" : "Dừng kinh doanh";
      const L = code ? leftOver(code) : []; let n = document.getElementById("kpfcode");
      i.readOnly = !!L.length; i.style.opacity = L.length ? ".6" : "";
      if (!L.length) return n?.remove();
      if (!n) { n = document.createElement("div"); n.id = "kpfcode"; n.className = "hint"; i.after(n); }
      n.textContent = `Còn hàng (${L.join(", ")}) nên chưa đổi được mã.`;
    },
    async stop(code) {
      const p = g(() => A().P[code]); if (!p) return;
      if (!A().R("p_del")) return toast("Bạn chưa được cấp quyền dừng kinh doanh mã");
      if (!p.stop && window.kpXoa && kpXoa.canDelProduct(code)) return kpXoa.product(code); // tạo nhầm, chưa phát sinh: xóa hẳn (CR-029)
      const on = !p.stop, L = leftOver(code);
      if (!(await A().ask(on ? `Dừng kinh doanh mã <b>${h(code)}</b>? Không nhập thêm, không lập phiếu cắt mới được nữa. ${L.length ? `Hàng đang còn (${h(L.join(", "))}) vẫn bán, trả, chuyển bình thường. ` : ""}Phiếu cũ giữ nguyên, mở lại được bất cứ lúc nào.`
        : `Kinh doanh lại mã <b>${h(code)}</b>?`, on ? "Dừng kinh doanh" : "Kinh doanh lại"))) return;
      if (window.kpPinGate && !(await window.kpPinGate((on ? "dừng kinh doanh" : "kinh doanh lại") + " mã " + code))) return;
      try { await A().db.doc("products/" + code).update({ stop: on ? { at: Date.now(), by: A().me || "", byName: A().myNm() } : null, updatedAt: Date.now() }); } catch (e) { return toast(e.kpMsg || e.message || "Chưa lưu được", 5000); }
      A().close(); toast((on ? "Đã dừng kinh doanh " : "Đã kinh doanh lại ") + code);
    },
    noStop(codes) {
      const L = [...new Set(codes)].filter((c) => g(() => A().P[c].stop));
      if (L.length) toast(`${L.join(", ")} đã dừng kinh doanh, không nhập thêm hoặc cắt mới được. Muốn làm tiếp thì mở mã, bấm Kinh doanh lại.`, 6000);
      return !!L.length;
    },
    // Gọi ngay trước khi app lưu mã đã sửa: shim gửi kèm bảng đổi tên để server đổi luôn trong mọi phiếu (local/rename.mjs).
    ren(from, to, cols, sizes) {
      const M = (L) => Object.fromEntries((L || []).filter((x) => x.orig && x.name.trim() && x.name.trim() !== x.orig).map((x) => [x.orig, x.name.trim()]));
      const colors = M(cols), zs = M(sizes);
      window.kpRen = from !== to || Object.keys(colors).length || Object.keys(zs).length ? { from, to, colors, sizes: zs } : null;
    },
    qty, total, value, cost,
    note: (code) => { const d = window.kpGh ? kpGh.total(code) : 0, n = total(code) - d; return (n ? ` · 🚚 Đang chuyển: ${n} cái` : "") + (d ? ` · 🛵 Đang giao khách: ${d} cái` : ""); },
    name: (t) => (window.kpGh && kpGh.holds().length ? t + ", đang giao khách" : t), // tên dòng ở Vốn thực tế, tổng tài sản
    me, bars: () => g(bars),
  };

  (function start() {
    if (!g(() => A().db, null) || !window.KPME) return setTimeout(start, 200);
    A().db.collection("transfers").onSnapshot((s) => { XF = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); ready = true; draw(); }, () => {});
    const sh = document.getElementById("sh");
    if (sh) new MutationObserver(() => g(bars)).observe(sh, { childList: true });
    setInterval(() => ready && g(bars), 1500); // chi nhánh, quyền đổi sau khi mở trang
  })();
})();
