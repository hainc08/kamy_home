/*
 * Đối chiếu thừa, thiếu lúc hoàn thiện nhập kho (CR-018). Server ghép doichieu.mjs (bỏ export) vào đầu file này: dcList, dcFlow, dcBack, dcItems...
 * - after(id): phiếu nhập kho vừa lưu có dòng thiếu, thừa thì mở bảng; người không có quyền trả công thì chỉ báo, khoản đó nằm ở Chưa xác định.
 * - open(id): bảng đối chiếu. Mỗi mã, màu một thẻ: từng nơi đã nhận, trả, giữ; điền số cái từng nơi chịu. Dòng để trống là Để sau.
 * - list(unit): danh sách Thừa, thiếu, đền ở phần công nợ. unitHTML(u): cùng danh sách trong sổ của từng nơi.
 * HTML_FIXES.doi_chieu nối app vào window.kpDc. Số đếm chờ ở trang chủ: bars() trong kamy-chuyen.js.
 */
(() => {
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const num = (s) => { const v = String(s ?? "").replace(/[^\d]/g, ""); return v === "" ? 0 : +v; };
  const toast = (t, ms = 4500) => g(() => A().toast(t, ms));
  const raw = (c) => g(() => window.kpRaw(c), {}) || {};
  const DB = () => ({ mprod: raw("mprod"), mpay: raw("mpay"), munits: raw("munits"), recons: raw("recons"), bmoves: raw("bmoves") });
  const R = (k) => g(() => A().R(k) !== false, false);
  const can = () => R("m_pay") && R("m_edit") && !g(() => A().myBr(), "");
  const day = (t) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const no = (id) => g(() => A().ono(id), id);
  const nameOf = (db, u) => (u === "shop" ? "Shop chịu" : u === "none" ? "Hoàn thiện" : db.munits[u]?.name || "(nơi đã xóa)");
  let WK = {}; // tài khoản Nhân viên cắt: uid → tên
  const workers = async () => { try { const r = await fetch("/api/workers"); if (r.ok) WK = Object.fromEntries((await r.json()).items.filter((x) => x.role === "cut").map((x) => [x.uid, x.name || x.user])); } catch {} };

  // Tiền đền mỗi cái: giá trị trước công đoạn đó cộng công nơi đó đã nhận cho cái đó. Hoàn thiện không được công cho hàng hỏng nên không cộng. null: chưa có giá thành.
  function perOf(db, F, u, code) {
    const st = u.startsWith("u:") ? "cat" : db.munits[u]?.stage; if (!st) return null;
    const v = g(() => A().penPer(code, st), 0); return v > 0 ? v + (st === "ht" || st === "cat" ? 0 : F.units[u]?.wage || 0) : null;
  }
  // Nơi chọn được: các nơi đã từng giữ (trừ hoàn thiện với hàng thừa); thợ đã cắt mã này đứng đầu, thợ khác nằm sau nút.
  function places(db, d, r, F) {
    const SO = Object.keys(g(() => A().STG, {}) || {}), ix = (u) => SO.indexOf(db.munits[u]?.stage);
    const L = Object.values(F.units).filter((x) => db.munits[x.unit] && (x.got || x.gave || x.loss) && (r.kind === "thieu" || x.unit !== d.from)).sort((a, b) => ix(a.unit) - ix(b.unit)).map((x) => ({ to: x.unit, x }));
    if (r.kind === "thua") return L;
    const C = new Map(); for (const [u, x] of Object.entries(db.munits)) if (x.stage === "cat") C.set(u, { to: u, cut: 0, name: x.name });
    for (const [uid, name] of Object.entries(WK)) { const u = dcCutter(db, uid, name) || "u:" + uid; const o = C.get(u) || { to: u, name }; o.cut = F.cut.by[uid] || 0; C.set(u, o); }
    for (const [u, o] of C) if (!o.cut && F.cut.by[db.munits[u]?.uid]) o.cut = F.cut.by[db.munits[u].uid];
    const T = [...C.values()], did = T.filter((o) => o.cut), some = did.length > 0;
    return [...T.map((o) => ({ ...o, more: some && !o.cut })).sort((a, b) => (b.cut || 0) - (a.cut || 0)), ...L.filter((x) => db.munits[x.to].stage !== "cat")];
  }

  /* ---------- bảng đối chiếu ---------- */
  let CUR = null; // { id, rows: [{r, F, L}] }
  const inp = (k, v, ph, w) => `<input class="in" inputmode="numeric" data-dq="${h(k)}" value="${v ? vnd(v) : ""}" placeholder="${ph}" style="width:${w}px;text-align:right">`;
  function placeHTML(db, i, r, F, p, old) {
    const u = p.to, x = p.x, S = (old?.shares || []).filter((s) => s.to === u), q = (t) => S.find((s) => (s.t || "") === t), nm = u === "shop" ? "Shop chịu" : u === "none" ? "Không nơi nào nhận" : p.name || nameOf(db, u);
    const st = u.startsWith("u:") ? "cat" : db.munits[u]?.stage, lech = x && x.got !== x.gave + x.loss - x.extra;
    let sub = u === "shop" ? "Không trừ tiền ai" : u === "none" ? "Ghi thừa ở hoàn thiện như trước nay" : x ? `nhận ${x.got} · trả ${x.gave}${x.loss ? ` · báo hỏng, thiếu ${x.loss}` : ""}${x.extra ? ` · báo thừa ${x.extra}` : ""} · còn giữ ${x.hold}` : p.cut ? `đã cắt ${p.cut}` : "thợ cắt";
    if (r.kind === "thua" && x) { const b = dcBack(db, u, r.code, r.color, r.qty); sub += b.lost > 0 ? ` · đã báo thiếu ${b.lost}, bù được ${b.max}` : ` · bù được ${b.max}`; }
    const k = `${i}|${u}`;
    return `<div class="kpdcp${lech ? " l" : ""}"${p.more ? " data-more hidden" : ""} data-pl="${h(k)}"><div class="n"><b>${h(nm)}</b>${st ? ` <small>${h(g(() => A().STG[st], "") || "")}</small>` : ""}${lech ? ' <small class="w">nhận và trả lệch nhau</small>' : ""}<div class="hint" style="margin:0">${sub}</div></div>
      <div class="q">${r.kind === "thieu" ? `<label>Hỏng${inp(k + "|hong", q("hong")?.qty, "0", 56)}</label><label>Mất${inp(k + "|mat", q("mat")?.qty, "0", 56)}</label>${x && !["cat", "ht"].includes(st) ? `<label class="su">Sửa${inp(k + "|sua", q("sua")?.qty, "0", 56)}</label>` : ""}` : `<label>Bù${inp(k + "|", S[0]?.qty, "0", 56)}</label>${u === "none" ? "" : `<label>Công / cái${inp(k + "|w", S.length ? S[0].wage : x?.wage, "0", 88)}</label>`}`}</div>
      <div class="a" data-am="${h(k)}"></div></div>`;
  }
  async function open(id, o = {}) {
    if (!can()) return toast("Bạn chưa được cấp quyền trả công, sửa sản xuất nên không đối chiếu được");
    await workers();
    const db = DB(), d = db.mprod[id]; if (!d) return toast("Phiếu này không còn");
    const rec = db.recons[id], rows = dcList(d).map((r) => { const F = dcFlow(db, r.code, r.color); return { r, F, L: [...places(db, d, r, F), { to: r.kind === "thieu" ? "shop" : "none" }], old: (rec?.rows || []).find((x) => dcKey(x) === dcKey(r)) }; });
    CUR = { id, rows, why: {} };
    // Tiền đã lưu khác số tự điền thì giữ số đã lưu
    for (const [i, x] of rows.entries()) for (const s of x.old?.shares || []) if (s.t && s.to !== "shop" && s.amount !== null && s.amount !== s.auto) CUR.why[`${i}|${s.to}|${s.t}`] = { amt: s.amount, why: s.why || "" };
    A().sheet(`<div id="kpdc"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="margin:0">Đối chiếu thừa, thiếu</h2><button class="btn g" data-dcx>${o.back ? "‹ Quay lại" : "Đóng"}</button></div>
      <div class="hint" style="margin:4px 0 8px">Phiếu nhập kho ${h(no(id))} · ${day(d.at)}. Phiếu đã lưu xong. Điền số cái từng nơi chịu, dòng nào chưa rõ thì để trống.</div>
      ${rows.map((x, i) => `<div class="kpdcc" data-row="${i}"><div class="t"><b>${h(x.r.code)} ${h(x.r.color)}</b><b class="${x.r.kind}">${x.r.kind === "thieu" ? "Thiếu, hỏng" : "Thừa"} ${x.r.qty} cái</b></div>
        <div class="hint" style="margin:0 0 6px">Đã cắt ${x.F.cut.qty} · đã nhập kho ${x.F.kho}${x.old ? " · <b>đã đối chiếu</b>, sửa thì hỏi mật mã và lý do" : ""}</div>
        ${x.L.map((p) => placeHTML(db, i, x.r, x.F, p, x.old)).join("")}${x.L.some((p) => p.more) ? '<button class="btn g s" data-dcmore style="margin-top:6px">Thợ cắt khác</button>' : ""}
        <div class="left" data-left="${i}"></div></div>`).join("")}
      <div class="note" data-dctong style="margin-top:8px"></div>
      <div class="row" style="margin-top:12px"><button class="btn" data-dcsave>Lưu đối chiếu</button><button class="btn g" data-dcx>Để sau</button></div></div>`);
    const sh = $("#sh"); calc(db);
    sh.oninput = (e) => { const t = e.target; if (t.dataset?.dq != null || t.dataset?.da != null) { const v = num(t.value); t.value = t.value.trim() === "" ? "" : vnd(v); g(() => { A().dirty = true; }); if (t.dataset.da != null) (CUR.why[t.dataset.da] ||= {}).amt = t.value === "" ? null : v; calc(db); } else if (t.dataset?.dw != null) (CUR.why[t.dataset.dw] ||= {}).why = t.value; };
    sh.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if ("dcmore" in b.dataset) { $$("[data-more]", b.parentElement).forEach((x) => (x.hidden = false)); return b.remove(); }
      if ("dcx" in b.dataset) { shut(); return o.back ? o.back() : undefined; }
      if ("dcsave" in b.dataset) {
        const P = payload(); if (P.error) return toast(P.error); if (!P.rows.length) return toast("Chưa điền nơi nào. Chưa rõ thì bấm Để sau.");
        b.disabled = true; const ok = await api({ id, rows: P.rows }); if (!ok) { b.disabled = false; return; }
        shut(); toast(P.rows.length < CUR.rows.length ? "Đã lưu. Dòng để trống nằm ở mục Thừa, thiếu, đền: Chưa xác định" : "Đã lưu đối chiếu"); if (o.back) setTimeout(o.back, 250);
      }
    };
  }
  const shut = () => { g(() => { A().dirty = false; }); const s = $("#sh"); s.oninput = null; g(() => A().close()); };
  const val = (k) => num($(`#kpdc [data-dq="${CSS.escape(k)}"]`)?.value);
  function calc(db) {
    let T = 0, back = 0, wait = 0;
    CUR.rows.forEach(({ r, F, L }, i) => {
      let n = 0;
      for (const p of L) {
        const k = `${i}|${p.to}`, box = $(`#kpdc [data-am="${CSS.escape(k)}"]`); let html = "";
        if (r.kind === "thieu") { const q = val(`${k}|sua`); n += q; if (q) html += `<div class="su">Gửi ${q} cái về sửa, không trừ tiền</div>`; }
        if (r.kind === "thieu") for (const t of ["hong", "mat"]) {
          const q = val(`${k}|${t}`), kk = `${k}|${t}`; n += q; if (!q || p.to === "shop") continue;
          const per = perOf(db, F, p.to, r.code), auto = per === null ? null : Math.round(per * q), w = CUR.why[kk]; if (w && w.q !== undefined && w.q !== q) { delete w.amt; } if (w) w.q = q;
          const amt = w && w.amt !== undefined ? w.amt : auto; T += amt || 0;
          html += `<div class="m"><span>Trừ đền ${t === "mat" ? "mất" : "hỏng"} ${q} cái${per === null ? " · <b>chưa có giá thành</b>" : ` × ${vnd(per)}`}</span><input class="in" inputmode="numeric" data-da="${h(kk)}" value="${amt === null ? "" : vnd(amt)}" placeholder="điền sau" style="width:112px;text-align:right"></div>${auto !== null && amt !== auto ? `<input class="in" data-dw="${h(kk)}" value="${h(w?.why || "")}" placeholder="Lý do sửa tiền đền" style="margin-top:4px">` : ""}`;
        } else {
          const q = val(`${k}|`); n += q;
          if (q && p.to !== "none") { const b = dcBack(db, p.to, r.code, r.color, q), w = val(`${k}|w`); back += b.refund; html = q > b.max ? `<b class="pos">Chỉ bù được ${b.max} cái</b>` : `${b.held ? `Số đang giữ ${b.hold} → ${b.hold - b.held}. ` : ""}${b.refund ? `Hoàn tiền đền ${vnd(b.refund)} đ. ` : ""}${w ? `Cộng công ${vnd(w * q)} đ.` : ""}`; }
        }
        // chỉ vẽ lại khi khung đổi, để không mất con trỏ ở ô tiền, ô lý do
        const f = document.activeElement, keep = box && box.contains(f) ? f : null;
        if (box && box.kpH !== html) { const at = keep && [keep.dataset.da != null ? "da" : "dw", keep.dataset.da ?? keep.dataset.dw]; box.kpH = html; window.kpGiu(() => { box.innerHTML = html; }); if (at) { const el = $(`[data-${at[0]}="${CSS.escape(at[1])}"]`, box); if (el) { el.focus(); el.setSelectionRange?.(el.value.length, el.value.length); } } }
      }
      const e = $(`#kpdc [data-left="${i}"]`), d = r.qty - n; if (!n) wait++;
      e.className = "left" + (n && d ? " b" : ""); e.textContent = !n ? "Để trống: chưa xác định" : d > 0 ? `Còn ${d} cái chưa chọn` : d < 0 ? `Chọn nhiều hơn ${-d} cái` : "Đủ";
    });
    const w = $("#kpdc [data-dctong]"); w.innerHTML = [T && `Trừ công nợ các nơi: <b>${vnd(T)} đ</b>`, back && `Hoàn tiền đền: <b>${vnd(back)} đ</b>`, wait && `${wait} dòng chưa xác định`].filter(Boolean).join(" · ") || "Chưa trừ tiền ai."; w.hidden = !w.innerHTML;
  }
  function payload() {
    const rows = [], db = DB();
    for (const [i, { r, F, L }] of CUR.rows.entries()) {
      const shares = [];
      for (const p of L) {
        const k = `${i}|${p.to}`;
        if (r.kind === "thieu" && val(`${k}|sua`)) shares.push({ to: p.to, qty: val(`${k}|sua`), t: "sua" });
        if (r.kind === "thieu") for (const t of ["hong", "mat"]) {
          const q = val(`${k}|${t}`); if (!q) continue; if (p.to === "shop") { shares.push({ to: "shop", qty: q, t }); continue; }
          const per = perOf(db, F, p.to, r.code), auto = per === null ? null : Math.round(per * q), w = CUR.why[`${k}|${t}`], amount = w && w.amt !== undefined ? w.amt : auto;
          if (auto !== null && amount === null) return { error: `${r.code} ${r.color}: điền tiền đền, hoặc 0 nếu không trừ` };
          if (auto !== null && amount !== auto && !(w.why || "").trim()) return { error: `${r.code} ${r.color}: ghi lý do sửa tiền đền` };
          shares.push({ to: p.to, qty: q, t, amount, auto, ...(auto !== amount && w?.why ? { why: w.why.trim() } : {}) });
        } else { const q = val(`${k}|`); if (q) shares.push({ to: p.to, qty: q, ...(p.to === "none" ? {} : { wage: val(`${k}|w`) }) }); }
      }
      const n = shares.reduce((a, s) => a + s.qty, 0); if (!n) continue;
      if (n !== r.qty) return { error: n < r.qty ? `${r.code} ${r.color}: còn ${r.qty - n} cái chưa chọn` : `${r.code} ${r.color}: chọn nhiều hơn ${n - r.qty} cái` };
      rows.push({ kind: r.kind, code: r.code, color: r.color, shares });
    }
    return { rows };
  }
  async function api(b) {
    const go = async () => { try { const r = await fetch("/api/doichieu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; } catch { return { status: 0 }; } };
    let r = await go();
    if (r.status === 428 && window.kpPinGate) { if (window.kpTicket) window.kpTicket.dead = true; if (!(await window.kpPinGate("sửa đối chiếu thừa, thiếu"))) return false; r = await go(); if (r.status === 200 && window.kpTicket) window.kpTicket.used = Date.now(); }
    if (r.status === 200) return true;
    toast(r.error && r.error !== "ticket" ? r.error : r.status ? "Chưa lưu được, thử lại" : "Mất mạng, chưa lưu được", 6000); return false;
  }

  /* ---------- hàng sửa ở nhà gia công (CR-082) ---------- */
  let SC = null; // nhớ tạm trong một lượt vẽ
  const suaL = () => { if (!SC) { SC = dcSua(DB()).filter((x) => x.left > 0); setTimeout(() => (SC = null)); } return SC; };
  const suaTag = (u, c, co) => { const n = suaL().filter((x) => x.unit === u && x.code === c && x.color === co).reduce((a, x) => a + x.left, 0); return n ? ` <span class="kpsut">sửa ${n}</span>` : ""; };
  const suaHTML = (u) => { const L = suaL().filter((x) => x.unit === u); return L.length ? `<div class="kpsu"><b>Hàng sửa: ${L.reduce((a, x) => a + x.left, 0)} cái</b><small>Bấm vào từng dòng khi sửa xong, hoặc khi báo hỏng.</small>${L.map((x) => `<button type="button" data-kpsua="${h(x.id)}" data-nopin><span><b>${h(x.code)} ${h(x.color)}</b><small>gửi sửa ${day(x.at)} · ${x.qty} cái</small></span><span class="r">còn <b>${x.left}</b> ›</span></button>`).join("")}</div>` : ""; };
  async function openSua(id, back) {
    const db = DB(), s = dcSua(db).find((x) => x.id === id); if (!s) return toast("Phiếu gửi sửa này không còn");
    const p = g(() => window.KPDCA.P[s.code], null), w = dcSuaWage(db, s), tien = R("m_pay"), kn = p ? g(() => window.kpNk.kieu(s.code, s.color), "s") : "s", z = kn === "t" ? [""] : [...(p?.sizes || []), ...(kn === "" ? [""] : [])], nhap = can() && R("m_done") && s.left > 0, ok = p && (p.colors || []).includes(s.color) && (p.sizes || []).length;
    const xong = Object.entries(db.mprod).filter(([, d]) => d && d.sx === id && d.status !== "deleted" && d.op !== "move" || (d?.sx === id && d.lines?.[0]?.to === "LOSS")).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
    const per = g(() => A().penPer(s.code, "ht"), 0) || 0; let how = "";
    A().sheet(`<div id="kpsua"><h2 style="margin:0 0 4px">Hàng sửa ${h(s.code)} ${h(s.color)}</h2><div class="hint" style="margin:0 0 10px">${h(nameOf(db, s.unit))} · gửi sửa ${day(s.at)}: ${s.qty} cái · còn <b>${s.left}</b> cái</div>
      ${nhap ? `<h3>Đã sửa xong</h3><div class="hint">Vào thẳng kho chính phẩm. ${w.wage ? `Công ${h(nameOf(db, s.ht))}: <b>${vnd(w.wage)} đ</b> một cái, theo giá của lô này.` : w.nw ? "Lô này không tính công hoàn thiện." : ""} ${h(nameOf(db, s.unit))} không tính thêm công.</div>
        ${ok ? `<div class="szs">${z.map((x) => `<label>${h(x || "SL tổng")}<input class="in" inputmode="numeric" data-sz="${h(x)}" placeholder="0"></label>`).join("")}</div>${w.wage === null ? '<label class="f">Công hoàn thiện một cái (lô này chưa ghi giá)</label><input class="in" inputmode="numeric" data-sw placeholder="0 nếu không tính công">' : ""}<div class="row" style="margin-top:8px"><button class="btn" data-suok data-nopin>Nhập kho hàng sửa</button></div>` : `<div class="note">Mã ${h(s.code)} chưa có màu ${h(s.color)} hoặc chưa có size, sửa mã trước.</div>`}` : ""}
      ${can() && s.left > 0 ? `<h3 style="margin-top:16px">Không sửa được</h3><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn r" data-suh="1" data-nopin>Hỏng trừ tiền</button><button class="btn g" data-suh="0" data-nopin>Hỏng không trừ tiền</button></div><div data-suf></div>` : ""}
      ${xong.length ? `<h3 style="margin-top:16px">Đã xử lý</h3>${xong.map(([i, d]) => { const q = d.lines.reduce((a, l) => a + (+l.qty || 0), 0), y = d.pay && db.mpay[d.pay]; return `<div class="kpsud"><span>${day(d.at)} · ${d.op === "done" ? `nhập kho <b>${q}</b> cái` : `hỏng <b>${q}</b> cái, ${y ? (tien ? "trừ " + vnd(y.amount) + " đ" : "có trừ tiền") : "không trừ tiền"}`}</span>${d.op === "done" ? `<button class="btn g s" data-suxem="${h(i)}">Xem phiếu</button>` : can() ? `<button class="btn g s" data-subo="${h(i)}" data-nopin>Bỏ báo hỏng</button>` : ""}</div>`; }).join("")}` : ""}
      <div class="row" style="margin-top:14px"><button class="btn g" data-dcx>${back ? "‹ Quay lại" : "Đóng"}</button></div></div>`);
    const sh = $("#sh"), ra = () => { shut(); if (back) setTimeout(back, 250); };
    sh.oninput = (e) => { if (e.target.closest("#kpsua")) { const v = e.target.value; e.target.value = v.trim() === "" ? "" : vnd(num(v)); g(() => { A().dirty = true; }); } };
    sh.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if ("dcx" in d) return ra();
      if (d.suxem) { shut(); return A().viewMDoc({ ...db.mprod[d.suxem], id: d.suxem }); }
      if (d.subo) { if (await api({ a: "bo", id: d.subo })) { toast("Đã bỏ, hàng về lại " + nameOf(db, s.unit)); shut(); setTimeout(() => openSua(id, back), 250); } return; }
      if (d.suh) { how = d.suh; $("[data-suf]", sh).innerHTML = `<div class="q"><label>Số cái hỏng<input class="in" inputmode="numeric" data-hq value="${s.left}"></label>${how === "1" ? `<label>Số tiền trừ<input class="in" inputmode="numeric" data-ha value="${per ? vnd(per * s.left) : ""}" placeholder="0"></label>` : ""}</div><div class="hint">${how === "1" ? `Trừ vào công nợ của ${h(nameOf(db, s.unit))}.` : `Công nợ của ${h(nameOf(db, s.unit))} giữ nguyên, shop chịu phần này.`}</div><div class="row" style="margin-top:8px"><button class="btn r" data-suhok data-nopin>Ghi hỏng</button></div>`; return; }
      if ("suhok" in d) {
        const qty = num($("[data-hq]", sh).value), amount = how === "1" ? num($("[data-ha]", sh).value) : 0;
        if (!qty || qty > s.left) return toast(`Điền số cái hỏng, nhiều nhất ${s.left}`); if (how === "1" && !amount) return toast("Điền số tiền trừ, hoặc chọn Hỏng không trừ tiền");
        b.disabled = true; if (await api({ a: "hong", id, qty, amount })) { toast(amount ? `Đã trừ ${vnd(amount)} đ vào công nợ ${nameOf(db, s.unit)}` : "Đã ghi hỏng, không trừ tiền"); ra(); } else b.disabled = false; return;
      }
      if ("suok" in d) {
        const L = $$("[data-sz]", sh).map((i) => ({ z: i.dataset.sz, q: num(i.value) })).filter((x) => x.q), n = L.reduce((a, x) => a + x.q, 0), o = $("[data-sw]", sh);
        if (!n) return toast("Điền số cái theo size"); if (L.some((x) => !x.z) && L.length > 1) return toast("Chỉ điền theo size hoặc chỉ điền SL tổng"); const moi = dcSua(DB()).find((x) => x.id === id)?.left || 0; if (n > moi) return toast(`Chỉ còn ${moi} cái hàng sửa`);
        if (o && o.value.trim() === "") return toast("Điền công hoàn thiện một cái, 0 nếu không tính công"); const wage = o ? num(o.value) : w.wage || 0;
        b.disabled = true;
        const r = await window.KPDCA.luu({ op: "done", stage: "ht", from: s.ht, sx: id, lines: L.map((x) => ({ code: s.code, color: s.color, size: x.z, qty: x.q, to: "KHO", sua: 1, ...(wage ? { wage } : {}) })), note: `Hàng sửa từ ${nameOf(db, s.unit)}`, ...(wage ? { wage: wage * n } : { nw: 1 }) });
        if (r) ra(); else b.disabled = false;
      }
    };
  }

  /* ---------- danh sách ở phần công nợ ---------- */
  const ST = { wait: ["Chưa xác định", "#b45309"], noprice: ["Chưa có giá thành", "#b45309"], pen: ["Đã trừ", "#b91c1c"], back: ["Đã hoàn", "#15803d"], shop: ["Shop chịu", "#475569"], plus: ["Ghi thừa", "#1d4ed8"], fix: ["Đang sửa", "#c2410c"], fixed: ["Đã xử lý", "#475569"] };
  const line = (db, x) => `<button type="button" class="kpdcl" data-kpdci="${h(x.id)}"><span><b>${h(x.code)} ${h(x.color)}</b> · ${h(x.kind)} <b>${x.qty}</b><small>${day(x.at)} · ${x.unit ? h(nameOf(db, x.unit)) : "chưa chọn nơi"} · phiếu ${h(no(x.id))}</small></span><span class="r"><b>${x.amount ? vnd(Math.abs(x.amount)) : x.wage ? "công " + vnd(x.wage) : x.left ? "còn " + x.left : ""}</b><small style="color:${ST[x.st][1]}">${ST[x.st][0]}</small></span></button>`;
  const FL = { unit: "", q: "", st: "", from: "", to: "" };
  const picked = (db) => { const q = g(() => A().norm(FL.q), FL.q.toLowerCase()) || "", f = FL.from ? new Date(FL.from + "T00:00").getTime() : 0, t = FL.to ? new Date(FL.to + "T23:59:59").getTime() : Infinity; return dcItems(db).filter((x) => (!FL.unit || x.unit === FL.unit) && (!FL.st || x.st === FL.st) && (!q || (g(() => A().norm(x.code + " " + x.color), "") || "").includes(q)) && x.at >= f && x.at <= t); };
  function body() {
    const db = DB(), L = picked(db), s = (f, v) => L.filter(f).reduce((a, x) => a + v(x), 0);
    return `<div class="tot" style="margin:8px 0"><span>Thiếu, hỏng, mất</span><b>${s((x) => x.kind !== "Thừa", (x) => x.qty)} cái</b><span>Thừa</span><b>${s((x) => x.kind === "Thừa", (x) => x.qty)} cái</b><span>Đã trừ công nợ</span><b class="money">${vnd(s((x) => x.st === "pen", (x) => x.amount))} đ</b><span>Đã hoàn</span><b class="money">${vnd(-s((x) => x.st === "back", (x) => x.amount))} đ</b></div>${L.slice(0, 300).map((x) => line(db, x)).join("") || '<div class="hint">Không có khoản nào.</div>'}${L.length > 300 ? `<div class="hint">Còn ${L.length - 300} khoản cũ hơn, lọc theo ngày để xem.</div>` : ""}`;
  }
  function list(st) {
    if (!R("m_pay")) return toast("Bạn chưa được cấp quyền xem tiền công"); if (typeof st === "string") Object.assign(FL, { unit: "", q: "", from: "", to: "", st });
    const db = DB(), us = [...new Set(dcItems(db).map((x) => x.unit).filter((u) => u && u !== "shop"))].sort((a, b) => nameOf(db, a).localeCompare(nameOf(db, b), "vi"));
    A().sheet(`<div id="kpdcl"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="margin:0">Thừa, thiếu, đền</h2><button class="btn g" data-dcx>Đóng</button></div>
      <div class="kpdcf"><select class="in" data-f="unit"><option value="">Tất cả các nơi</option>${us.map((u) => `<option value="${h(u)}"${u === FL.unit ? " selected" : ""}>${h(nameOf(db, u))}</option>`).join("")}</select><select class="in" data-f="st"><option value="">Mọi trạng thái</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}"${k === FL.st ? " selected" : ""}>${v[0]}</option>`).join("")}</select>
      <label>Từ ngày<input class="in" type="date" data-f="from" value="${FL.from}"></label><label>Đến ngày<input class="in" type="date" data-f="to" value="${FL.to}"></label><input class="in w" data-f="q" value="${h(FL.q)}" placeholder="Tìm mã, màu"></div><div data-dcb>${body()}</div></div>`);
    const sh = $("#sh"); sh.oninput = (e) => { const k = e.target.dataset?.f; if (!k) return; FL[k] = e.target.value; $("[data-dcb]", sh).innerHTML = body(); };
    sh.onclick = (e) => { if (e.target.closest("[data-dcx]")) shut(); };
  }
  function view(id, back) { const db = DB(), d = db.mprod[id]; if (d?.s0) return openSua(id, back); if (dcNeeds(d) && can()) return open(id, { back }); g(() => A().viewMDoc(d ? { ...d, id } : null)); }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpdci],[data-kpdco],[data-kpdcs],[data-kpsua]"); if (!b) return; e.stopPropagation();
    if (b.dataset.kpsua) { const u = dcSua(DB()).find((x) => x.id === b.dataset.kpsua)?.unit, lo = !!b.closest("#loview"); return openSua(b.dataset.kpsua, u ? () => (lo && window.kpLo ? kpLo.noi(u) : window.mUnitView(u)) : null); }
    if (b.dataset.kpdcs != null) return list(b.dataset.kpdcs); if (b.dataset.kpdco) return open(b.dataset.kpdco); view(b.dataset.kpdci, $("#kpdcl") ? () => list() : null);
  }, true);

  window.kpDc = {
    // Mỗi phiếu một dòng, gộp các mã, màu còn lệch (CR-115)
    viec() { if (!can()) return []; const db = DB(), M = {}; for (const x of dcItems(db)) if (x.st === "wait" || x.st === "noprice") { const m = (M[x.id] ||= { id: x.id, at: x.at, L: [], n: 0 }); m.L.push(x.code + " " + x.color); m.n += x.qty; } return Object.values(M).map((m) => ({ id: m.id, at: m.at, t: "Thừa, thiếu chưa xác định", p: `${m.n} cái · ${[...new Set(m.L)].join(", ")}` })); },
    open, list, openSua, suaTag, suaHTML,
    // Số đang cầm trừ hàng sửa: phiếu trả hàng thường không được lấy hàng sửa đi
    bot(u, o) { const L = suaL().filter((x) => x.unit === u); if (!L.length) return o; const r = { ...o }; for (const x of L) if (r[x.code]) r[x.code] = { ...r[x.code], [x.color]: (+r[x.code][x.color] || 0) - x.left }; return r; },
    wip: (u, c, s) => { const n = suaL().filter((x) => x.unit === u && x.code === c).reduce((a, x) => a + x.left, 0); return n ? n * (g(() => A().penPer(c, "ht"), 0) - g(() => A().penPer(c, s), 0)) : 0; },
    giu: (id) => { const db = DB(); return dcKeep(db, id); },
    count: () => (can() ? g(() => dcItems(DB()).filter((x) => x.st === "wait" || x.st === "noprice").length, 0) : 0),
    async after(id) {
      for (let i = 0; i < 20 && !raw("mprod")[id]; i++) await new Promise((r) => setTimeout(r, 100));
      if (!dcNeeds(raw("mprod")[id])) return;
      if (!can()) return toast("Phiếu có hàng thừa hoặc thiếu, chờ người có quyền trả công đối chiếu", 6000);
      await open(id); await new Promise((res) => { const t = setInterval(() => { if (!$("#ov")?.classList.contains("on") || !$("#kpdc")) { clearInterval(t); res(); } }, 200); });
    },
    btn: (d) => (dcNeeds(raw("mprod")[d?.id]) && can() ? `<button class="btn" data-kpdco="${h(d.id)}">Đối chiếu thừa, thiếu</button>` : ""),
    link: () => { const n = window.kpDc.count(); return R("m_pay") ? `<button class="btn g" data-kpdcs style="width:100%;margin:0 0 6px">⚖️ Thừa, thiếu, đền${n ? ` · <b class="pos">${n} khoản chưa xong</b>` : ""}</button>` : ""; },
    unitHTML(u) { if (!R("m_pay")) return ""; const db = DB(), L = dcItems(db).filter((x) => x.unit === u); return L.length ? `<h3 style="margin:14px 0 6px">⚖️ Thừa, thiếu, đền (${L.length})</h3>${L.slice(0, 60).map((x) => line(db, x)).join("")}` : ""; },
  };
  document.head.insertAdjacentHTML("beforeend", `<style>
.kpsu{border:2px solid #ea580c;background:#fff7ed;border-radius:12px;padding:10px;margin:10px 0}.kpsu>b{color:#c2410c}.kpsu small{display:block;color:#64748b;font-size:12.5px;font-weight:400}.kpsu button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:48px;margin-top:6px;padding:8px 10px;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid #fdba74;border-radius:10px;cursor:pointer}.kpsu .r{white-space:nowrap}
.kpsut{display:inline-block;background:#ea580c;color:#fff;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700;white-space:nowrap}#kpdc .su{color:#c2410c;font-weight:700}
#kpsua .szs{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px;margin-top:8px}#kpsua .szs label,#kpsua .q label{font-size:14px;font-weight:600}#kpsua .szs .in{width:100%;min-width:0;margin:2px 0 0;text-align:right}#kpsua .q{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}#kpsua .q .in{width:100%;min-width:0;margin:2px 0 0}#kpsua .kpsud{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #e2e8f0;padding:8px 0}
#kpdc .kpdcc{border:1px solid #cbd5e1;border-radius:12px;padding:10px;margin:0 0 10px;background:#fff}#kpdc .t{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:16px}#kpdc .thieu{color:#b91c1c}#kpdc .thua{color:#1d4ed8}
#kpdc .kpdcp{border-top:1px solid #e2e8f0;padding:8px 0}#kpdc .kpdcp.l{background:#fffbeb}#kpdc .kpdcp .w{color:#b45309;font-weight:700}#kpdc .kpdcp small{color:#64748b}
#kpdc .q{display:flex;gap:12px;margin-top:4px;flex-wrap:wrap}#kpdc .q label{display:flex;align-items:center;gap:6px;font-size:14px}#kpdc .q .in,#kpdc .m .in{margin:0;min-height:44px}
#kpdc .a{font-size:14px;margin-top:4px}#kpdc .m{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px}#kpdc .left{font-weight:700;margin-top:6px;color:#475569}#kpdc .left.b{color:#b91c1c}
.kpdcl{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:0;border-top:1px solid #e2e8f0;padding:9px 2px;min-height:44px;cursor:pointer}.kpdcl small{display:block;color:#64748b;font-size:12.5px}.kpdcl .r{text-align:right;white-space:nowrap}.kpdcl>span:first-child{min-width:0;overflow-wrap:anywhere}
.kpdcf{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-top:8px}.kpdcf .in{width:100%;min-width:0;margin:0}.kpdcf .w{grid-column:1/-1}.kpdcf label{font-size:12.5px;color:#64748b;min-width:0}
</style>`);
})();
