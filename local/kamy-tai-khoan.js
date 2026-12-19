/*
 * kamy-tai-khoan.js – phần chỉ có ở bản đăng nhập (server không chèn vào bản demo):
 *  1. kpStaff(el): màn Nhân viên quản lý theo tài khoản, thay renderStaff của app (HTML_FIXES nhan_vien_tai_khoan).
 *  2. kpJob(k, id): khung chọn người cắt, người giao trong phiếu cắt và đơn bán (HTML_FIXES giao_viec); tên người làm ở danh sách.
 *  3. Nút Đăng xuất trong Cài đặt.
 * Quyền do server kiểm (/api/accounts, /api/job); ở đây chỉ hiện đúng nút. Lớp .kpov, .kpbox ở kamy-patch.js.
 */
(function () {
  "use strict";
  const A = () => window.KPAPP || {};
  const h = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROLE = { admin: "Admin", shop: "Chủ shop", sales: "Bán hàng", stock: "Thủ kho", cut: "Nhân viên cắt", ship: "Nhân viên giao" };
  const HINT = {
    shop: "Xem và làm mọi việc của shop, tạo tài khoản nhân viên. Không đổi mật mã, không sao lưu, khôi phục.",
    sales: "Bán hàng, trả hàng, sắp hàng, xem đơn và khách.", stock: "Nhập, xuất kho, sửa mã hàng, sản xuất, giao việc cắt và giao hàng.",
    cut: "Chỉ thấy phiếu cắt được giao cho mình.", ship: "Chỉ thấy đơn được giao cho mình đi giao.",
  };
  const isOwn = () => !!A().isOwn;

  async function api(p, body) {
    let r;
    const act = window.kpAct ? window.kpAct() : undefined;
    try { r = await fetch(p, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, act }) } : { cache: "no-store" }); }
    catch { throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); }
    if (r.status === 401) { location.reload(); throw new Error("Phiên đăng nhập đã hết"); }
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(b.error || "Chưa lưu được, thử lại sau");
    return b;
  }

  /* ---------- 1. Màn Nhân viên ---------- */
  let LIST = [], staffEl = null, seq = 0;
  const seen = (t) => (t ? new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "");
  function branchSel(x) {
    const B = Object.values(A().BRS || {}).filter((b) => b.status !== "deleted");
    if (!B.length || !["sales", "stock"].includes(x.role)) return "";
    const cur = B.find((b) => (b.staff || []).includes(x.uid))?.id || "";
    return `<div class="row" style="margin:8px 0 0;gap:6px;align-items:center"><label class="f" style="margin:0" for="brst-u${h(x.uid)}">🏬 Làm việc ở</label><select class="in" id="brst-u${h(x.uid)}" data-brst="u" data-id="${h(x.uid)}" style="flex:1;min-width:0"><option value="">Kho tổng (thấy tất cả)</option>${B.map((b) => `<option value="${h(b.id)}"${b.id === cur ? " selected" : ""}>Chi nhánh ${h(b.name)} (chỉ thấy chi nhánh này)</option>`).join("")}</select></div>`;
  }
  const card = (x, me) => `<div class="card" data-acc="${h(x.uid)}" style="margin:0 0 10px${x.locked ? ";opacity:.75" : ""}">
    <div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:160px"><b style="font-size:17px">${h(x.name)}</b>${x.uid === me ? " (bạn)" : ""}<div class="hint" style="margin:0">Tài khoản: <b>${h(x.user)}</b>${x.email ? " · " + h(x.email) : ""}</div></div>
    <span class="chip" style="min-height:28px;font-size:13px">${h(ROLE[x.role] || "Chưa có vai trò")}</span>${x.locked ? '<span class="chip" style="min-height:28px;font-size:13px;color:var(--bad)">🔒 Đã khóa</span>' : ""}</div>
    ${x.jobs ? `<div class="hint" style="margin:4px 0 0">Đang được giao ${x.jobs} việc chưa xong</div>` : ""}${x.seenAt ? `<div class="hint" style="margin:4px 0 0">Mở app gần nhất: ${seen(x.seenAt)}</div>` : ""}
    ${x.can === "all" ? branchSel(x) : ""}
    ${x.can ? `<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="btn g s" data-kpa="edit" data-nopin>Sửa${x.can === "all" && ["sales", "stock"].includes(x.role) ? ", phân quyền" : ""}</button>${x.can === "all" ? `<button class="btn g s" data-kpa="pw" data-nopin>Đặt lại mật khẩu</button><button class="btn g s" data-kpa="lock" data-nopin>${x.locked ? "Mở khóa" : "Khóa"}</button><button class="btn r s" data-kpa="del">Xóa tài khoản</button>` : ""}</div>` : ""}</div>`;
  async function kpStaff(el) {
    staffEl = el;
    const k = ++seq;
    let b;
    try { b = await api("/api/accounts"); } catch (e) { if (k === seq) el.innerHTML = `<div class="empty">${h(e.message)}</div>`; return; }
    if (k !== seq) return; // đã có lần vẽ mới hơn
    LIST = b.items;
    const rank = ["admin", "shop", "stock", "sales", "cut", "ship"], L = LIST.slice().sort((x, y) => rank.indexOf(x.role) - rank.indexOf(y.role) || x.name.localeCompare(y.name, "vi"));
    el.innerHTML = `<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><div style="flex:1;min-width:180px"><b>${L.length} tài khoản</b><div class="hint" style="margin:0">Mỗi người một tài khoản. Nhân viên quên mật khẩu thì đặt lại ở thẻ của họ.</div></div><button class="btn" data-kpa="new" data-nopin>+ Tạo tài khoản</button></div>${L.map((x) => card(x, b.me)).join("")}`;
    el.onclick = onStaff;
  }
  window.kpStaff = kpStaff;
  const redraw = () => staffEl && kpStaff(staffEl);

  async function onStaff(e) {
    const b = e.target.closest("[data-kpa]");
    if (!b) return;
    const a = b.dataset.kpa, x = LIST.find((y) => y.uid === b.closest("[data-acc]")?.dataset.acc);
    if (a === "new") return form(null);
    if (!x) return;
    if (a === "edit") return form(x);
    if (a === "pw") return pwForm(x);
    if (a === "lock" && !(await A().ask(x.locked ? `Mở khóa tài khoản <b>${h(x.user)}</b>? ${h(x.name)} đăng nhập lại được bằng mật khẩu cũ.` : `Khóa tài khoản <b>${h(x.user)}</b>? ${h(x.name)} bị đăng xuất khỏi mọi máy và không vào được cho tới khi mở khóa.`, x.locked ? "Mở khóa" : "Khóa", x.locked ? "Mở khóa tài khoản?" : "Khóa tài khoản?"))) return;
    if (a === "del" && !(await A().ask(`Xóa tài khoản <b>${h(x.user)}</b> (${h(x.name)})? Người này bị đăng xuất khỏi mọi máy và không vào lại được. Phiếu và lịch sử họ đã làm vẫn giữ.${x.jobs ? ` <b>Còn ${x.jobs} việc chưa xong</b>, nhớ giao cho người khác.` : ""}`, "Xóa tài khoản", "Xóa tài khoản?"))) return;
    b.disabled = true;
    try {
      await api("/api/accounts/" + (a === "del" ? "delete" : "update"), a === "del" ? { uid: x.uid } : { uid: x.uid, locked: !x.locked });
      A().toast(a === "del" ? "Đã xóa tài khoản " + x.user : x.locked ? "Đã mở khóa " + x.user : "Đã khóa " + x.user, 3000);
    } catch (err) { A().toast(err.message, 4500); }
    redraw();
  }

  // Hộp nhập: save(form) ném lỗi thì hiện lỗi ngay trong hộp, không mất chữ đã gõ.
  function box(title, html, okText, save) {
    const ov = document.createElement("div");
    ov.className = "kpov";
    ov.innerHTML = `<form class="kpbox" role="dialog" aria-modal="true" aria-label="${h(title)}" autocomplete="off"><h2>${h(title)}</h2>${html}<p class="kpe" role="alert" style="color:var(--bad);font-weight:600;margin:10px 0 0"></p>
      <div class="row" style="margin-top:14px;gap:8px"><button class="btn" data-nopin>${h(okText)}</button><button type="button" class="btn g" data-kpx data-nopin>Đóng</button></div></form>`;
    const f = ov.querySelector("form"), err = ov.querySelector(".kpe"), ok = f.querySelector(".btn:not([type])");
    f.onsubmit = async (e) => {
      e.preventDefault();
      err.textContent = ""; ok.disabled = true;
      try { await save(f); ov.remove(); redraw(); } catch (x) { err.textContent = x.message; err.scrollIntoView({ block: "nearest" }); }
      ok.disabled = false;
    };
    ov.querySelector("[data-kpx]").onclick = () => ov.remove();
    document.body.appendChild(ov);
    return f;
  }
  const fld = (lab, name, val, o = "") => `<label class="f" style="display:block;margin-top:10px">${lab}<input class="in" name="${name}" value="${h(val)}" ${o}></label>`;
  const USER_O = 'maxlength="32" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" required';
  const PW_O = 'maxlength="200" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="new-password" required';

  function form(x) {
    const adm = x?.role === "admin";
    const roles = [...(isOwn() ? ["shop"] : []), "sales", "stock", "cut", "ship"];
    const rights = x && ["sales", "stock"].includes(x.role) ? `<details class="kprights" style="margin-top:12px"${x.rights ? " open" : ""}><summary><b>Quyền chi tiết</b></summary>${(A().RGR || []).map(([g, L]) => { const K = L.filter(([k]) => k !== "a_staff" && k !== "p_view"); return K.length ? `<div style="margin-top:8px"><div class="hint" style="margin:0">${h(g)}</div><div style="display:flex;flex-wrap:wrap;gap:2px 14px">${K.map(([k, l]) => `<label style="display:inline-flex;gap:6px;align-items:center;min-height:40px"><input type="checkbox" data-rt="${k}"${x.rights?.[k] ? " checked" : ""} style="width:20px;height:20px">${h(l)}</label>`).join("")}</div></div>` : ""; }).join("")}</details>` : "";
    const f = box(x ? "Sửa tài khoản" : "Tạo tài khoản",
      fld("Tài khoản (dùng để đăng nhập)", "user", x?.user || "", USER_O + ' placeholder="VD: nv_cat"') + '<div class="hint" style="margin:2px 0 0">Chữ thường không dấu, số, dấu _ hoặc dấu chấm.</div>'
      + fld("Tên hiển thị", "nm", x?.name || "", 'maxlength="60" autocomplete="off"')
      + (adm ? "" : `<label class="f" style="display:block;margin-top:10px">Vai trò<select class="in" name="role">${roles.map((r) => `<option value="${r}"${r === (x?.role || "sales") ? " selected" : ""}>${ROLE[r]}</option>`).join("")}</select></label><div class="hint" data-rh style="margin:2px 0 0"></div>`
        + fld('Email <span data-em></span>', "email", x?.email || "", 'type="email" inputmode="email" maxlength="180" autocomplete="off"') + '<div class="hint" style="margin:2px 0 0">Chỉ để liên hệ, không dùng để đăng nhập.</div>')
      + (x ? "" : fld("Mật khẩu ban đầu (ít nhất 6 ký tự)", "pw", "", PW_O)) + rights,
      x ? "Lưu" : "Tạo tài khoản",
      async (f) => {
        const v = { user: f.user.value.trim(), name: f.nm.value.trim() };
        if (!adm) { v.role = f.role.value; v.email = f.email.value.trim(); }
        if (!x) { await api("/api/accounts/create", { ...v, password: f.pw.value }); return A().toast(`Đã tạo ${v.user}. Đưa tài khoản và mật khẩu cho nhân viên.`, 5000); }
        if (rights && v.role === x.role) v.rights = Object.fromEntries([...f.querySelectorAll("[data-rt]")].map((i) => [i.dataset.rt, i.checked]));
        await api("/api/accounts/update", { uid: x.uid, ...v });
        A().toast("Đã lưu tài khoản " + v.user, 3000);
      });
    if (adm) return;
    const roleUi = () => {
      const r = f.role.value, d = f.querySelector(".kprights");
      f.querySelector("[data-rh]").textContent = HINT[r] + (x && r !== x.role ? " Đổi vai trò thì người này bị đăng xuất và nhận quyền mẫu của vai trò mới." : "");
      f.querySelector("[data-em]").textContent = r === "shop" ? "(bắt buộc)" : "(không bắt buộc)";
      f.email.required = r === "shop";
      if (d) d.hidden = r !== x.role;
    };
    f.role.onchange = roleUi; roleUi();
  }
  const pwForm = (x) => box("Đặt lại mật khẩu", `<p style="margin:0">Tài khoản <b>${h(x.user)}</b> (${h(x.name)}). Mật khẩu cũ hết dùng và mọi máy đang đăng nhập bị đăng xuất.</p>${fld("Mật khẩu mới (ít nhất 6 ký tự)", "pw", "", PW_O)}<div class="hint" style="margin:2px 0 0">Ghi lại để đưa cho nhân viên: lưu xong không xem lại được.</div>`,
    "Đặt lại mật khẩu", async (f) => { await api("/api/accounts/password", { uid: x.uid, password: f.pw.value }); A().toast("Đã đặt lại mật khẩu cho " + x.user, 4000); });

  /* ---------- 2. Giao việc ---------- */
  const J = { cut: {}, ship: {} }; // id phiếu -> việc
  const K = { cut: { c: "cutjobs", src: "cutords", who: "Người cắt", none: "Chưa giao cho ai" }, ship: { c: "shipjobs", src: "moves", who: "Người giao hàng", none: "Chưa giao cho ai" } };
  const ST = { todo: "chưa làm", doing: "đang cắt", reported: "đã báo cắt xong", done: "đã giao" };
  const stOf = (k, j) => (k === "ship" && j.st === "todo" ? "chưa giao" : ST[j.st] || "");
  let cur = null; // khung đang mở { k, id, el, workers }
  const canAssign = () => ["admin", "shop", "stock"].includes(window.KPME?.role);

  async function kpJob(k, id) {
    const sh = document.getElementById("sh"), first = sh?.firstElementChild, db = A().db;
    if (!first || !db) return;
    const d = (await db.doc(K[k].src + "/" + id).get()).data();
    const ok = d && (k === "cut" ? d.status === "open" : d.type === "out" && d.reason !== "other");
    if (!ok || (!canAssign() && !J[k][id])) return;
    let workers = [];
    if (canAssign()) try { workers = (await api("/api/workers")).items.filter((w) => w.role === k); } catch { return; }
    if (sh.firstElementChild !== first || sh.querySelector("[data-kpjob]")) return; // đã chuyển sang phiếu khác
    const el = document.createElement("div");
    el.className = "card"; el.dataset.kpjob = k; el.style.cssText = "max-width:560px;margin:12px auto 0";
    const bar = sh.querySelector("[data-x]")?.closest(".row");
    if (bar) bar.before(el); else sh.appendChild(el);
    cur = { k, id, el, workers };
    drawJob();
  }
  window.kpJob = kpJob;
  function drawJob() {
    if (!cur || !cur.el.isConnected) { cur = null; return; }
    const { k, id, el, workers } = cur, j = J[k][id];
    const cut = j?.cut ? `<div style="margin-top:6px">Số báo đã cắt: ${j.cut.map((l) => `${h(l.code)} ${h(l.color)} <b>${(+l.qty).toLocaleString("vi-VN")}</b>`).join(" · ")}</div>${A().R?.("m_edit") ? '<div class="hint" style="margin:2px 0 0">Kiểm lại rồi bấm "Báo đã cắt, chuyển giao" để trừ vải.</div>' : ""}` : "";
    const gone = j && !workers.some((w) => w.uid === j.to);
    const pick = canAssign() && j?.st !== "done" ? `<select class="in" style="margin-top:6px" aria-label="${K[k].who}"><option value="">${K[k].none}</option>${gone ? `<option value="${h(j.to)}" selected>${h(j.toName)} (đã khóa hoặc đã xóa)</option>` : ""}${workers.map((w) => `<option value="${h(w.uid)}"${j?.to === w.uid ? " selected" : ""}>${h(w.name)}${w.name !== w.user ? ` (${h(w.user)})` : ""}</option>`).join("")}</select>${workers.length ? "" : `<div class="hint" style="margin:4px 0 0">Chưa có tài khoản ${k === "cut" ? "Nhân viên cắt" : "Nhân viên giao"}. Tạo ở mục Nhân viên.</div>`}` : "";
    el.innerHTML = `<b>${k === "cut" ? "✂️" : "🛵"} ${K[k].who}</b>${j ? `: ${h(j.toName)} · ${stOf(k, j)}${j.doneAt ? " " + seen(j.doneAt) : ""}` : ""}${pick}${cut}`;
    const s = el.querySelector("select");
    if (s) s.onchange = async () => {
      const to = s.value;
      if (j && j.st !== "todo" && !(await A().ask(`${h(j.toName)} <b>${stOf(k, j)}</b>. Đổi người thì tiến độ này bỏ đi, người mới làm lại từ đầu.`, "Đổi người", "Đổi người làm?"))) return drawJob();
      s.disabled = true;
      try { await api("/api/job/assign", { k, id, uid: to }); A().toast(to ? "Đã giao cho " + (workers.find((w) => w.uid === to)?.name || "") : "Đã bỏ giao việc", 2500); }
      catch (e) { A().toast(e.message, 4500); }
      setTimeout(drawJob, 400); // dữ liệu mới về qua đồng bộ; lỗi thì trở lại người cũ
    };
  }
  // Tên người làm ở danh sách phiếu cắt, đơn bán.
  function tags() {
    for (const [k, sel, at] of [["cut", ".pr[data-coid]", "coid"], ["ship", ".pr[data-ord]", "ord"]])
      for (const r of document.querySelectorAll(sel)) {
        const j = J[k][r.dataset[at]], t = j ? `${k === "cut" ? "✂️" : "🛵"} ${j.toName} · ${stOf(k, j)}` : "", old = r.querySelector("[data-kpt]");
        if ((old?.textContent || "") === t) continue;
        old?.remove();
        if (t) { const s = Object.assign(document.createElement("div"), { textContent: t }); s.dataset.kpt = ""; s.style.cssText = "font-size:13px;font-weight:600"; (r.querySelector(".sb")?.parentElement || r.firstElementChild || r).appendChild(s); }
      }
  }

  /* ---------- 3. Đăng xuất ---------- */
  function logout() {
    const w = document.getElementById("setw");
    if (!w || w.querySelector("[data-kpout]")) return;
    const me = window.KPME || {};
    w.insertAdjacentHTML("beforeend", `<div class="sec"><h3>Tài khoản</h3><div>Đang đăng nhập: <b>${h(me.name)}</b> (${h(me.user)}) · ${h(ROLE[me.role] || "")}</div>${me.owner ? "" : '<div class="hint" style="margin:4px 0 0">Muốn đổi mật khẩu, liên hệ quản trị để được đặt lại.</div>'}<button type="button" class="btn g" data-kpout data-nopin style="margin-top:8px">Đăng xuất</button></div>`);
    w.querySelector("[data-kpout]").onclick = (e) => { e.stopPropagation(); location.href = "/logout"; };
  }

  let q = 0;
  const pass = () => { q = 0; try { tags(); logout(); } catch (e) { console.error(e); } };
  const ask = () => { q ||= setTimeout(pass, 80); };
  new MutationObserver(ask).observe(document.body, { childList: true, subtree: true });
  window.claude?.use("db").then((db) => {
    for (const k of ["cut", "ship"]) db.collection(K[k].c).onSnapshot((s) => { J[k] = {}; s.docs.forEach((d) => (J[k][d.id] = d.data())); ask(); if (cur?.k === k) drawJob(); });
  });
})();
