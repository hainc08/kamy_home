/*
 * Màn cắt hàng của Nhân viên cắt (CR-011). Chỉ có trong trang /viec/cat (window.KPCUT); app chính không nạp file này.
 * App chạy nguyên màn "Báo cắt theo phiếu" trên dữ liệu không giá; mọi lần ghi chỉ nằm trên máy (kamy-shim.js).
 * KPCUT.save bọc mSaveDoc (HTML_FIXES.cat_vai): app ghi xong hết thì gom thành một gói gửi POST /api/viec/cut, server trừ vải một lần.
 */
(function () {
  const C = window.KPCUT, A = () => window.KPAPP, X = () => window.KPCATA, $ = (s) => document.querySelector(s);
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const n = (v) => (+v || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  const KEY = "kpcat:" + C.uid + ":" + C.id, home = (t) => { left = true; if (C.sua) try { sessionStorage.setItem("kpsc", JSON.stringify({ id: C.sua, t: t || "" })); } catch {} location.replace("/" + (t && !C.sua ? "?tb=" + t : "")); };
  let ready = false, left = false, ord = null;

  document.head.insertAdjacentHTML("beforeend", `<style>
body.kpcat>header,body.kpcat #nav,body.kpcat #ptype,body.kpcat #v-phieu>h2,body.kpcat #gtab,body.kpcat #mtop .seg,body.kpcat #mtop .gdloc,body.kpcat .gdloc[data-ten="Công đoạn"],body.kpcat:not(.kpthem) #mbarw,body.kpcat [data-cox],body.kpcat .hgo,body.kpcat #pback,body.kpcat .fab,body.kpcat #mbot,body.kpcat #kstmore,body.kpcat #mop,body.kpcat .mstg,body.kpcat #mtop>.note,body.kpcat #mclear,body.kpcat [data-cmo],body.kpcat #mopl,body.kpcat [data-mop]{display:none!important}
#kpcatbar{position:sticky;top:0;z-index:30;background:#fff;color:#161616;border-bottom:1px solid #e4dfdb;padding:8px 12px;display:flex;gap:10px;align-items:center}
#kpcatbar a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid #cfc8c2;border-radius:12px;color:inherit;text-decoration:none;font-weight:700;white-space:nowrap;flex:none}
#kpcatbar b{display:block;line-height:1.25}#kpcatbar small{display:block;color:#5f5f5f;overflow-wrap:anywhere}
#kpcatbar div{min-width:0}</style>`);
  document.body.classList.add("kpcat");
  document.body.insertAdjacentHTML("afterbegin", '<div id="kpcatbar"><a href="/" data-nopin>' + (C.sua ? "‹ Không sửa" : "‹ Việc cắt") + '</a><div><b>' + (C.sua ? "Sửa phiếu cắt" : "Phiếu cắt hàng") + '</b><small>Đang mở…</small></div></div>');
  C.gone = (t) => { if (!left && !C.busy) home(t || "doi"); }; // đang gửi thì chờ câu trả lời, không để tin cập nhật báo nhầm là mất phiếu

  /* ---------- giữ số đang điền dở trên máy này ---------- */
  const PK = () => A().PRD;
  let st = 0;
  const keep = () => { if (!ready || left || C.sua) return; clearTimeout(st); st = setTimeout(() => { if (ready && !left && !C.busy) try { localStorage.setItem(KEY, JSON.stringify({ v: C.over, p: PK() })); } catch {} }, 400); };
  for (const e of ["input", "change", "click"]) document.addEventListener(e, keep);
  function restore() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || "null"), p = o?.p;
      if (!p || o.v !== C.over || !Array.isArray(p.codes) || p.cdone !== C.id) return false;
      const P = A().P, M = A().MATS;
      p.codes = p.codes.filter((c) => P[c]); p.fabs = (p.fabs || []).filter((f) => M[f]);
      if (!p.codes.length && (ord.lines || []).length) return false; // nháp không còn mã nào: dùng lại phiếu (CR-065)
      for (const f of Object.keys(p.froll || {})) { const R = M[f] ? A().fabRolls(f) : []; p.froll[f] = p.froll[f].filter((k) => R.some((r) => r.key === k && r.left > 0.0005)); }
      Object.assign(PK(), p); A().renderProd(); return true;
    } catch { return false; }
  }

  /* ---------- mở phiếu ---------- */
  const head = () => { $("#kpcatbar div").innerHTML = C.sua ? `<b>Sửa phiếu cắt</b><small>Vải của phiếu này đang tính là đã trả lại kho. Sửa xong thì bấm Tiếp tục để lưu.</small>` : `<b>Phiếu cắt ${h(C.no)}</b><small>${h(ord.note ? "Ghi chú: " + ord.note : "Người lập: " + (ord.byName || ""))}</small>`; };
  async function boot() {
    for (let i = 0; i < 200; i++) { try { ord = A().loaded && X() && A().CO.find((x) => x.id === C.id); if (ord && Object.keys(A().P).length) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
    if (!ord) return home("loi");
    C.over = String(ord.editedAt || ord.at || "") + "|" + C.no;
    await X().coEdit(ord, true);
    if (C.sua) { PK().fper = JSON.parse(JSON.stringify(ord.fper || {})); if (ord.fccol) PK().fccol = JSON.parse(JSON.stringify(ord.fccol)); A().renderProd(); }
    const back = !C.sua && restore();
    head();
    ready = true;
    // Phiếu đã có mã: ô gõ mã thu lại thành một nút (CR-065)
    if (PK().codes.length) { $("#mbarw").insertAdjacentHTML("beforebegin", '<button type="button" class="btn g" id="kpthem" data-nopin style="width:100%;margin:8px 0">+ Thêm mã khác</button>'); $("#kpthem").onclick = () => { document.body.classList.add("kpthem"); $("#kpthem").remove(); $("#gq").focus(); }; }
    else document.body.classList.add("kpthem");
    if (back) A().toast("Đã mở lại số đang điền dở", 2500);
    if (C.st === "todo" && !C.sua) fetch("/api/viec/act", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: C.id, a: "start", act: { btn: "Mở phiếu cắt", ctx: "Trang việc" } }) }).catch(() => {});
  }

  // Shop sửa phiếu lúc đang nhập: mở lại theo phiếu mới, giữ số người cắt đã tự gõ.
  const key = (k) => JSON.stringify([k.lines, k.fabs, k.fper, k.froll, k.cfab, k.csz, k.note]);
  C.fresh = async () => {
    if (!ready || left || C.busy) return;
    const k = A().CO.find((x) => x.id === C.id);
    if (!k || key(k) === key(ord)) return;
    ready = false;
    const p = PK(), was = {}, q = { ...p.q }, dm = JSON.parse(JSON.stringify(p.fper || {}));
    for (const l of ord.lines || []) was[l.code + "|" + l.color + "|CUT"] = (was[l.code + "|" + l.color + "|CUT"] || 0) + (+l.qty || 0);
    document.querySelectorAll("#ov.on,#ov2.on").forEach((x) => x.classList.remove("on"));
    ord = k; C.over = String(k.editedAt || k.at || "") + "|" + C.no;
    X().reset(); await X().coEdit(k, true);
    for (const [i, v] of Object.entries(q)) if (i in PK().q && +v !== (was[i] || 0)) PK().q[i] = v;
    for (const [f, o] of Object.entries(dm)) if ((PK().fabs || []).includes(f)) for (const [c, v] of Object.entries(o)) if (parseFloat(String(v).replace(",", ".")) > 0) (PK().fper[f] ||= {})[c] = v; // định mức đã gõ (CR-056)
    A().renderProd(); head(); ready = true; keep();
    A().toast("Shop vừa sửa phiếu này. Xem lại màu và số lượng trước khi xác nhận.", 7000);
  };

  /* ---------- bảng tóm tắt trước khi xác nhận ---------- */
  function sum() {
    const row = $("#sh [data-mok]")?.closest(".row");
    if (!row || $("#kpcsum") || !ord) return;
    const want = {}, cut = {};
    for (const l of ord.lines || []) want[l.code + "|" + l.color] = (want[l.code + "|" + l.color] || 0) + (+l.qty || 0);
    for (const l of X().lines()) cut[l.code + "|" + l.color] = (cut[l.code + "|" + l.color] || 0) + (+l.qty || 0);
    const R = [...new Set([...Object.keys(want), ...Object.keys(cut)])].map((k) => { const [c, o] = k.split("|"), a = want[k] || 0, b = cut[k] || 0; return `<tr><td><b>${h(c)}</b> ${h(o)}</td><td class="r">${a ? n(a) : "—"}</td><td class="r"><b${a && a !== b ? ' style="color:#dc2626"' : ""}>${n(b)}</b></td></tr>`; }).join("");
    const V = X().fabSel().map((f) => { const m = A().MATS[f], a = X().fabAct(f), used = a ? a.t : 0, bo = a && /sell|loss/.test(X().left() || "") ? a.left : 0; return `<tr><td><b>${h(m.code)}</b> ${h(m.name || "")}</td><td class="r">${n(used)}</td><td class="r">${n((+m.stock || 0) - used - bo)}</td></tr>`; }).join("");
    row.insertAdjacentHTML("beforebegin", `<div id="kpcsum" style="margin-top:12px"><h3 style="margin:0 0 4px">Kiểm lại trước khi xác nhận</h3><table class="inv-tb"><thead><tr><th>Mã, màu</th><th class="r">${C.sua ? "Phiếu cũ" : "Phiếu ghi"}</th><th class="r">${C.sua ? "Sửa thành" : "Đã cắt"}</th></tr></thead><tbody>${R}</tbody></table>${V ? `<table class="inv-tb" style="margin-top:8px"><thead><tr><th>Vải</th><th class="r">Dùng (m)</th><th class="r">Còn lại (m)</th></tr></thead><tbody>${V}</tbody></table>` : ""}<div class="note" style="margin-top:8px">${C.sua ? "Bấm xong thì số cắt, vải, giá thành tính theo số mới. Phiếu giữ nguyên ngày và người lập." : "Bấm xong là <b>trừ vải ngay</b>, phiếu thành Đã cắt. Ghi sai thì phải nhờ chủ shop sửa phiếu báo cắt."}</div></div>`);
  }
  new MutationObserver(sum).observe(document.body, { childList: true, subtree: true });

  // App cho bỏ qua khi chưa chọn vải; người cắt thì phải chọn, vì bấm xong là trừ vải (server cũng chặn, 422)
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("#msave") || !ready || X().fabSel().length || (C.sua && !(ord.fabs || []).length) || !Object.values(A().MATS).some((m) => m.fab)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    $("#mlines .cfb,#fabw")?.scrollIntoView({ block: "center" });
    A().toast("Chưa chọn vải đã cắt. Bấm nút Chọn vải ở từng dòng màu, rồi bấm lại Tiếp tục.", 6000);
  }, true);

  /* ---------- hoàn thành ---------- */
  C.save = async (run) => {
    if (C.busy) return false;
    C.busy = true; C.wait = null;
    const fail = (t) => { C.rollback(); C.busy = false; A().dirty = false; A().close(); A().toast(t, 7000); return false; };
    try {
      const pid = await run();
      if (!pid || typeof pid !== "string") { C.rollback(); C.busy = false; return false; }
      if (C.wait) await C.wait();
      const now = C.wrote(), doc = now.mprod?.[pid];
      if (!doc) return fail("Chưa lưu được, bấm lại");
      const body = () => JSON.stringify({ id: C.sua || C.id, rev: C.rev, pid, doc, ...(C.sua ? { key: pid } : {}), use: Object.values(now.matmv || {}).sort((a, b) => !!a.fle - !!b.fle || a.at - b.at), bom: Object.fromEntries(Object.entries(now.bom || {}).map(([c, b]) => [c, (b.mats || []).map((x) => ({ mat: x.mat, qty: +String(x.qty).replace(",", ".") }))])), act: C.sua ? { ...(window.kpAct?.() || {}), btn: "Lưu bản sửa", ctx: "Sửa phiếu cắt" } : { btn: "Xác nhận đã cắt", ctx: "Phiếu cắt " + C.no } });
      const send = () => fetch(C.sua ? "/api/suacat" : "/api/viec/cut", { method: "POST", headers: { "Content-Type": "application/json" }, body: body() });
      // Mất mạng giữa chừng: gửi lại đúng gói đó, server đã nhận rồi thì chỉ trả lời đã xong.
      let r = null;
      const gui = async () => { r = null; for (let i = 0; i < 3 && !r; i++) { r = await send().catch(() => null); if (!r) await new Promise((x) => setTimeout(x, 1200)); } };
      await gui();
      if (r?.status === 428 && window.kpPinGate) { if (window.kpTicket) window.kpTicket.dead = true; if (!(await window.kpPinGate("sửa phiếu cắt"))) return fail("Chưa lưu bản sửa"); await gui(); } // sửa phiếu cần mật mã và lý do
      if (!r) { await C.pull().catch(() => {}); return fail(C.sua ? "Mất mạng, chưa rõ đã lưu chưa. Có mạng lại thì mở phiếu ra xem số." : "Mất mạng, chưa rõ đã lưu chưa. Có mạng lại thì xem danh sách việc: phiếu còn đó là chưa lưu."); }
      const b = await r.json().catch(() => ({}));
      if (r.status === 401) { location.reload(); return false; }
      if (!r.ok) { fail(b.error || "Chưa lưu được, thử lại sau"); await C.pull(); return false; }
      try { localStorage.removeItem(KEY); } catch {}
      ready = false; clearTimeout(st);
      setTimeout(() => home("xong"), 900);
      return pid;
    } catch (e) { console.error(e); return fail("Chưa lưu được, thử lại sau"); }
  };
  boot();
})();
