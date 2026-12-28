/*
 * kamy-tai-khoan.js – phần chỉ có ở bản đăng nhập (server không chèn vào bản demo):
 *  1. kpStaff(el): màn Nhân viên (danh sách → chi tiết từng tài khoản), thay renderStaff của app (HTML_FIXES nhan_vien_tai_khoan).
 *  2. kpJob(k, id): khung chọn người cắt, người giao trong phiếu cắt và đơn bán (HTML_FIXES giao_viec); tên người làm ở danh sách.
 *  3. Nút Đăng xuất trong Cài đặt.
 * Quyền do server kiểm (/api/accounts, /api/job); ở đây chỉ hiện đúng nút. Lớp .kpov, .kpbox ở kamy-patch.js.
 */
(function () {
  "use strict";
  const A = () => window.KPAPP || {};
  const h = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROLE = { admin: "Admin", shop: "Chủ shop", sales: "Bán hàng", stock: "Thủ kho", prod: "Quản lý sản xuất", acct: "Kế toán", branch: "Cửa hàng chi nhánh", cut: "Nhân viên cắt", ship: "Nhân viên giao", fab: "Chỉ Bán vải" };
  const VROLE = { owner: "Chủ shop", manager: "Quản lý", accountant: "Kế toán", stock: "Thủ kho", sales: "Bán hàng", viewer: "Chỉ xem kho", cutter: "Nhân viên cắt", shipper: "Nhân viên giao" }; // vai trò bên Bán vải (CR-037), như VAI_ROLES ở accounts.mjs
  const HINT = {
    shop: "Xem và làm mọi việc của shop, tạo tài khoản nhân viên. Không đổi mật mã, không sao lưu, khôi phục.",
    sales: "Bán hàng, trả hàng, sắp hàng, xem đơn và khách.", stock: "Nhập, xuất kho, sửa mã hàng, sản xuất, giao việc cắt và giao hàng.",
    prod: "Vải, NVL, phiếu cắt, xưởng, công đoạn, tiền công, giao việc. Không thấy bán hàng, thu chi, lãi.", acct: "Thu chi, công nợ, chi phí, tiền công, tồn quỹ, kết sổ, báo cáo. Không sửa kho, không lập hay sửa phiếu.",
    branch: "Một cửa hàng chi nhánh đầy đủ: bán, khách trả, sắp hàng, đơn hàng, khách và công nợ, thu tiền, báo cáo của chi nhánh đó. Chỉ xem số tồn của cửa hàng chính.",
    cut: "Thấy phiếu cắt được giao cho mình; tự cắt hàng nếu được bật quyền.", ship: "Chỉ thấy đơn được giao cho mình đi giao; tìm mã xem số còn, ghi vị trí để hàng của cửa hàng chính; lập phiếu sắp hàng không giá nếu được bật quyền.",
    fab: "Chỉ vào phần Bán vải, không thấy gì ở phần Sản xuất quần áo / bán hàng.",
  };
  const isOwn = () => !!A().isOwn;
  // Tài khoản Cửa hàng chi nhánh chỉ hiện quyền có tác dụng ở chi nhánh (CR-043). Quyền không hiện thì giữ nguyên khi lưu.
  const AT_BR = new Set(["l_cong", "f_edit", "s_count", "b_price", "p_cost", "s_in", "s_ret", "b_in", "s_out", "s_pick", "s_pickok", "s_price", "k_view", "k_edit", "k_del", "k_pay", "o_view", "o_edit", "o_cancel", "y_del", "r_view", "r_profit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai", "h_view"]);
  const BR_LAB = { f_edit: "Nhập tồn đầu kỳ của chi nhánh", s_in: "Nhập khác (không qua nhà cung cấp)", b_in: "Nhập hàng nhà cung cấp", b_price: "Đổi giá bán", s_ret: "Nhận khách trả hàng" };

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

  /* ---------- 1. Màn Nhân viên: danh sách → chi tiết ---------- */
  const RANK = ["admin", "shop", "stock", "sales", "prod", "acct", "branch", "cut", "ship", "fab"], RIGHTS = ["sales", "stock", "prod", "acct", "branch"], LISTED = ["shop", ...RIGHTS]; // LISTED: có danh sách quyền chi tiết
  const css = document.createElement("style");
  css.textContent = `#v-nhanvien.kpdetail>*:not(#nv){display:none!important}
.kprow{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;padding:8px 12px;border:0;border-top:1px solid var(--line);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.kprow:first-child{border-top:0}.kprow:hover{background:var(--soft)}.kprow>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}.kprow small{display:block;font-size:13px;color:var(--mut)}
.kptag{display:inline-block;padding:3px 10px;border-radius:999px;background:var(--soft);border:1px solid var(--line);font-size:13px;white-space:nowrap}.kptag.bad{color:var(--bad)}
[data-kpd] h2{margin:0;overflow-wrap:anywhere}[data-kpd] h3{margin:0 0 4px;font-size:17px}[data-kpd] .card{margin:0;min-width:0}[data-kpd] .hint{margin:4px 0 0}
.kpgrid{display:grid;gap:14px;margin-top:14px;align-items:start}.kprt{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0 14px}
.kprt label{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}.kprt input{width:22px;height:22px;flex:none;accent-color:var(--ac)}
[data-kpr]{margin-top:10px;padding-top:8px;border-top:1px solid var(--line)}[data-kpr]>div:first-child{display:flex;justify-content:space-between;gap:8px;font-weight:700}
@media(min-width:900px){.kpgrid{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);grid-template-rows:auto auto 1fr}.kpgrid>*{grid-column:2}.kpgrid>[data-blk=quyen]{grid-column:1;grid-row:1/-1}}`;
  document.head.appendChild(css);

  let VON = false; // phần Bán vải đang bật
  let LIST = [], ME = "", staffEl = null, seq = 0;
  let open = "", listY = 0; // uid đang mở chi tiết ("" = danh sách)
  const sec = () => document.getElementById("v-nhanvien");
  const root = () => staffEl?.querySelector("[data-kpd]");
  const seen = (t) => (t ? new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "");

  async function kpStaff(el) {
    staffEl = el;
    el.onclick = onStaff;
    const k = ++seq;
    let b;
    try { b = await api("/api/accounts"); }
    catch (e) { if (k === seq && !root()) el.innerHTML = `<div class="empty">${h(e.message)}</div>`; return; }
    if (k !== seq) return; // đã có lần vẽ mới hơn
    LIST = b.items; ME = b.me; VON = !!b.vaiOn;
    if (open && !LIST.some((x) => x.uid === open)) { A().toast("Tài khoản này không còn nữa", 4000); return toList(); }
    if (open) drawDetail(); else drawList();
  }
  window.kpStaff = kpStaff;
  const redraw = () => staffEl && kpStaff(staffEl);

  function drawList() {
    sec()?.classList.remove("kpdetail");
    const row = (x) => `<button type="button" class="kprow" data-kpu="${h(x.uid)}" data-nopin><span><b>${h(x.name)}</b>${x.uid === ME ? " (bạn)" : ""}<small>${h(x.user)} · ${h(ROLE[x.role] || "Chưa có vai trò")}${VON && VROLE[x.vai] ? ` · Bán vải: ${VROLE[x.vai]}` : ""}</small></span>${x.locked ? '<span class="kptag bad">🔒 Đã khóa</span>' : ""}<span aria-hidden="true" style="font-size:22px;color:var(--mut)">›</span></button>`;
    const grp = (r, t) => { const L = LIST.filter((x) => (RANK.includes(x.role) ? x.role : "") === r).sort((a, b) => a.name.localeCompare(b.name, "vi")); return L.length ? `<h3 style="margin:16px 2px 6px;font-size:15px">${h(t)} (${L.length})</h3><div class="card" data-kpg="${r || "khac"}" style="padding:0;margin:0;overflow:hidden">${L.map(row).join("")}</div>` : ""; };
    staffEl.innerHTML = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>${LIST.length} tài khoản</b><div class="hint" style="margin:0">Bấm vào một người để xem và sửa quyền, mật khẩu, khóa tài khoản.</div></div><button type="button" class="btn" data-kpa="new" data-nopin>+ Tạo tài khoản</button></div>${RANK.map((r) => grp(r, ROLE[r])).join("")}${grp("", "Chưa có vai trò")}`;
  }

  // Giá trị đang có trong khối; khác lúc vẽ là đang sửa dở.
  const vals = (f) => JSON.stringify([...f.querySelectorAll("input,select")].map((i) => (i.type === "checkbox" ? i.checked : i.value)));
  const dirty = () => [...(root()?.querySelectorAll("form") || [])].some((f) => vals(f) !== f.kpBase);

  function openDetail(uid) {
    listY = scrollY; open = uid;
    try { history.pushState({ kpd: 1 }, "", location.hash); } catch {}
    staffEl.innerHTML = '<div data-kpd><button type="button" class="btn g" data-kpa="list" data-nopin>‹ Danh sách</button><div data-kph style="margin-top:12px"></div><div class="kpgrid"></div></div>';
    sec()?.classList.add("kpdetail");
    drawDetail(); scrollTo(0, 0);
    redraw(); // lấy số việc, lần mở app mới nhất
  }
  // Về danh sách; popped: nút Back đã tự bỏ bước lịch sử rồi.
  let skip = false;
  function toList(popped) {
    open = "";
    if (!popped && history.state?.kpd) { skip = true; history.back(); }
    drawList(); scrollTo(0, listY);
  }
  // Rời hẳn màn: bỏ cả phần đã gõ (có thể có mật khẩu) khỏi trang.
  function away() { open = ""; sec()?.classList.remove("kpdetail"); staffEl.innerHTML = ""; }
  if (history.state?.kpd) history.replaceState(null, "", location.hash); // tải lại trang lúc đang ở chi tiết
  let asking = false;
  async function leave() {
    if (asking) return false;
    if (!dirty()) return true;
    asking = true;
    try { return await A().ask("Những gì vừa sửa ở tài khoản này chưa được lưu.", "Bỏ thay đổi", "Bỏ thay đổi chưa lưu?"); } finally { asking = false; }
  }
  // Đóng, tải lại trang lúc đang sửa dở hoặc đang gõ hộp Tạo tài khoản: trình duyệt hỏi trước. Shim đọc cờ này để không tự tải lại trang.
  window.kpAccDirty = () => (!!open && dirty()) || [...document.querySelectorAll(".kpov form.kpbox")].some((f) => ["user", "nm", "pw"].some((k) => f[k]?.value));
  addEventListener("beforeunload", (e) => { if (window.kpAccDirty()) { e.preventDefault(); e.returnValue = ""; } });
  addEventListener("popstate", async (e) => {
    if (skip) { skip = false; e.stopImmediatePropagation(); if (open) try { history.pushState({ kpd: 1 }, "", location.hash); } catch {} return; }
    if (!open || history.state?.kpd) return;
    e.stopImmediatePropagation();
    if (!dirty()) return toList(true);
    try { history.pushState({ kpd: 1 }, "", location.hash); } catch {}
    if (await leave()) toList();
  }, true);
  // Nút Quay lại của app và thanh mục: hỏi trước khi bỏ phần sửa dở.
  let pass1 = false;
  document.addEventListener("click", async (e) => {
    const b = open && !pass1 && e.target.closest?.("#back,#nav button");
    if (!b || ["ov", "ov2", "iv"].some((i) => document.getElementById(i)?.classList.contains("on"))) return;
    const home = b.id === "back" || b.dataset.v === "nhanvien";
    if (!home && !dirty()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!(await leave())) return;
    if (home) return toList();
    away(); pass1 = true;
    try { b.click(); } finally { pass1 = false; }
  }, true);
  // Rời màn Nhân viên bằng đường khác thì lần sau vào lại từ danh sách.
  if (sec()) new MutationObserver(() => { if (open && !sec().classList.contains("on")) away(); }).observe(sec(), { attributes: true, attributeFilter: ["class"] });

  const branches = () => Object.values(A().BRS || {}).filter((b) => b.status !== "deleted");
  const branchOf = (uid) => branches().find((b) => (b.staff || []).includes(uid))?.id || "";
  const fld = (lab, name, val, o = "") => `<label class="f">${lab}<input class="in" name="${name}" value="${h(val)}" ${o}></label>`;
  const USER_O = 'maxlength="32" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" required';
  const PW_O = 'maxlength="200" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="new-password" required';
  const ERR = '<p class="kpe" role="alert" style="color:var(--bad);font-weight:600;margin:10px 0 0"></p>';
  const okBtn = (t) => `${ERR}<button class="btn" data-ok data-nopin style="margin-top:10px">${t}</button>`;
  const line = (a, b) => `<div style="margin-top:8px;overflow-wrap:anywhere"><span class="hint" style="margin:0">${a}</span><br>${h(b)}</div>`;

  // Ô chọn chi nhánh cạnh ô vai trò: chỉ hiện khi chọn vai trò Cửa hàng chi nhánh (CR-009)
  const NO_BR = "Chưa có chi nhánh nào. Tạo chi nhánh trước: Trang chủ → ô Chi nhánh cửa hàng → + Thêm chi nhánh, rồi quay lại đây.";
  const brSel = (cur) => `<label class="f" data-rbr hidden>Chi nhánh<select class="in" name="rbr"><option value="">Chọn chi nhánh</option>${branches().map((b) => `<option value="${h(b.id)}"${b.id === cur ? " selected" : ""}>${h(b.name)}</option>`).join("")}</select></label>`;
  const vaiSel = (cur, must) => `<label class="f">Vai trò ở phần Bán vải<select class="in" name="vai">${must ? "" : '<option value="">Không vào Bán vải</option>'}${Object.entries(VROLE).map(([k, n]) => `<option value="${k}"${k === (cur || (must ? "sales" : "")) ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
  function blocks(x) {
    const all = x.can === "all", B = branches(), br = RIGHTS.includes(x.role) && x.role !== "prod" && B.length, cur = branchOf(x.uid);
    const out = {};
    out.info = "<h3>Thông tin</h3>" + (x.can
      ? fld("Tài khoản (dùng để đăng nhập)", "user", x.user, USER_O) + '<div class="hint">Chữ thường không dấu, số, dấu _ hoặc dấu chấm.</div>' + fld("Tên hiển thị", "nm", x.name, 'maxlength="60" autocomplete="off"')
        + (all ? fld(`Email ${x.role === "shop" ? "(bắt buộc)" : "(không bắt buộc)"}`, "email", x.email || "", `type="email" inputmode="email" maxlength="180" autocomplete="off"${x.role === "shop" ? " required" : ""}`) : "")
        + (all && br ? `<label class="f">Làm việc ở<select class="in" name="br">${x.role === "branch" ? (cur ? "" : '<option value="">Chọn chi nhánh</option>') : '<option value="">Kho tổng (thấy tất cả)</option>'}${B.map((b) => `<option value="${h(b.id)}"${b.id === cur ? " selected" : ""}>Chi nhánh ${h(b.name)} (chỉ thấy chi nhánh này)</option>`).join("")}</select></label>` : "")
        + okBtn("Lưu thông tin")
      : line("Tài khoản", x.user) + line("Tên hiển thị", x.name) + (x.email ? line("Email", x.email) : ""));
    const roles = [...(isOwn() ? ["shop"] : []), "sales", "stock", "prod", "acct", "branch", "cut", "ship", ...(isOwn() && VON ? ["fab"] : [])];
    if (x.role && !roles.includes(x.role)) roles.unshift(x.role);
    // Chỉ xem thì khóa mọi ô; sửa được thì khóa ô của quyền mà chính người sửa không có (server cũng chặn).
    const off = (k) => (!all || (!x.rights?.[k] && !A().R(k)) ? " disabled" : "");
    const rights = x.role === "ship" && x.rights ? `<div data-rts><div data-kpr><div><span>Phiếu</span><span data-rn></span></div><div class="kprt"><label><input type="checkbox" data-rt="s_pick"${x.rights.s_pick ? " checked" : ""}${off("s_pick")}>Lập phiếu sắp hàng</label></div></div></div>` // CR-027
      : x.role === "cut" && x.rights ? `<div data-rts><div data-kpr><div><span>Cắt hàng</span><span data-rn></span></div><div class="kprt"><label><input type="checkbox" data-rt="m_edit"${x.rights.m_edit ? " checked" : ""}${off("m_edit")}>Tự cắt hàng, không cần shop giao phiếu</label></div></div></div>` // CR-049
      : LISTED.includes(x.role) && x.rights ? `<div data-rts>${(A().RGR || []).map(([g, L]) => { const K = L.filter(([k]) => k !== "a_staff" && k !== "p_view" && (k !== "y_draw" || x.role === "shop") && (x.role !== "branch" || AT_BR.has(k))); return K.length ? `<div data-kpr><div><span>${h(x.role === "branch" && K.every(([k]) => k === "f_edit") ? "Tồn đầu kỳ" : g)}</span><span data-rn></span></div><div class="kprt">${K.map(([k, l]) => `<label><input type="checkbox" data-rt="${h(k)}"${x.rights[k] ? " checked" : ""}${off(k)}>${h((x.role === "branch" && BR_LAB[k]) || l)}</label>`).join("")}</div></div>` : ""; }).join("")}</div>` : "";
    out.quyen = "<h3>Vai trò và quyền</h3>" + (all
      ? `<label class="f">Vai trò<select class="in" name="role">${x.role ? "" : '<option value="">Chưa có vai trò</option>'}${roles.map((r) => `<option value="${r}"${r === x.role ? " selected" : ""}>${ROLE[r]}</option>`).join("")}</select></label>${brSel(cur)}<div class="hint" data-rh></div>${rights}${okBtn("Lưu quyền")}`
      : `<p style="margin:6px 0 0"><b>${h(ROLE[x.role] || "")}</b>. ${h(x.role === "admin" ? "Có mọi quyền trong app." : rights ? "Chỉ Admin bật, tắt được quyền của Chủ shop." : HINT[x.role] || "")}</p>${rights}`);
    // Vào phần Bán vải (CR-037): chỉ Admin đổi được; người cắt, người giao chỉ có trang việc
    if (VON && all && isOwn() && !["cut", "ship"].includes(x.role)) out.vai = "<h3>Phần Bán vải</h3>" + vaiSel(x.vai, x.role === "fab") + '<div class="hint">Đổi vai trò thì quyền bên Bán vải về mẫu của vai trò mới. Quyền chi tiết sửa ở mục Tài khoản trong phần Bán vải.</div>' + okBtn("Lưu phần Bán vải");
    else if (VON && x.vai && x.role !== "admin") out.vai = "<h3>Phần Bán vải</h3>" + line("Vai trò", VROLE[x.vai]);
    if (all) {
      out.mk = "<h3>Mật khẩu</h3>" + fld("Mật khẩu mới (ít nhất 6 ký tự)", "pw", "", PW_O) + '<div class="hint">Mật khẩu cũ hết dùng, mọi máy đang đăng nhập bị đăng xuất. Ghi lại để đưa cho nhân viên: lưu xong không xem lại được.</div>' + okBtn("Đặt lại mật khẩu");
      out.khoa = `<h3>Khóa và xóa</h3><div class="hint">${x.locked ? "Đang khóa: người này không đăng nhập được." : "Khóa thì người này bị đăng xuất khỏi mọi máy, mở khóa lại lúc nào cũng được."}</div>${ERR}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn g" data-kpa="lock" data-nopin>${x.locked ? "Mở khóa" : "Khóa"}</button><button type="button" class="btn r" data-kpa="del">Xóa tài khoản</button></div>`;
    }
    return out;
  }

  // Vẽ lại từng khối khi dữ liệu khác trước; khối đang sửa dở thì để nguyên.
  function drawDetail() {
    const x = LIST.find((y) => y.uid === open), r = root();
    if (!x || !r) return;
    r.querySelector("[data-kph]").innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2>${h(x.name)}</h2>${x.uid === ME ? "<span>(bạn)</span>" : ""}</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><span style="overflow-wrap:anywhere">${h(x.user)}</span><span class="kptag">${h(ROLE[x.role] || "Chưa có vai trò")}</span><span class="kptag${x.locked ? " bad" : ""}">${x.locked ? "🔒 Đã khóa" : "Đang hoạt động"}</span></div><div class="hint">Mở app gần nhất: ${seen(x.seenAt) || "chưa lần nào"} · Việc chưa xong: ${x.jobs || 0}</div>`;
    const g = r.querySelector(".kpgrid"), B = blocks(x);
    for (const k of ["info", "quyen", "vai", "mk", "khoa"]) {
      let f = g.querySelector(`[data-blk="${k}"]`);
      if (!B[k]) { f?.remove(); continue; }
      if (!f) { f = document.createElement("form"); f.className = "card"; f.dataset.blk = k; f.autocomplete = "off"; f.kpHtml = ""; f.onsubmit = onSave; g.appendChild(f); }
      else if (f.kpHtml === B[k] || vals(f) !== f.kpBase) continue;
      f.innerHTML = f.kpHtml = B[k];
      f.kpBase = vals(f); f.kpRole = x.role;
      if (k === "quyen") { countUi(f); if (x.can === "all") { f.oninput = () => rightsUi(f); rightsUi(f); } }
    }
  }
  const countUi = (f) => { for (const g of f.querySelectorAll("[data-kpr]")) g.querySelector("[data-rn]").textContent = `${g.querySelectorAll("input:checked").length}/${g.querySelectorAll("input").length}`; };
  function rightsUi(f) {
    const x = LIST.find((y) => y.uid === open), r = f.role.value, d = f.querySelector("[data-rts]");
    f.querySelector("[data-rh]").textContent = (HINT[r] || "Chọn vai trò cho người này.") + (r !== x?.role && r ? " Đổi vai trò thì người này bị đăng xuất và nhận quyền mẫu của vai trò mới." : "");
    if (d) d.hidden = r !== x?.role;
    f.querySelector("[data-rbr]").hidden = !(r === "branch" && x?.role !== "branch");
    if (r === "branch" && x?.role !== r && !branches().length) f.querySelector("[data-rh]").textContent = NO_BR;
    countUi(f);
    f.querySelector("[data-ok]").textContent = d && !d.hidden ? "Lưu quyền" : "Lưu vai trò";
  }

  // Gán chi nhánh qua đúng chỗ xử lý của app (nghe sự kiện change của ô data-brst), chờ app ghi xong.
  async function setBranch(uid, to) {
    if (branchOf(uid) === to) return;
    const s = document.createElement("select");
    s.hidden = true; s.dataset.brst = "u"; s.dataset.id = uid; s.append(new Option("", to, true, true));
    document.body.append(s); s.dispatchEvent(new Event("change", { bubbles: true })); s.remove();
    for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 100)); if (branchOf(uid) === to) return; }
    throw new Error("Chưa đổi được chi nhánh, thử lại sau");
  }

  const SAVE = {
    info: async (x, f) => {
      const v = { uid: x.uid, user: f.user.value.trim(), name: f.nm.value.trim() };
      if (f.email) v.email = f.email.value.trim();
      const br = f.br?.value;
      if (x.role === "branch" && br !== undefined) v.br = br; // server ghi tên vào chi nhánh cùng lúc
      await api("/api/accounts/update", v);
      if (br !== undefined && x.role !== "branch") await setBranch(x.uid, br);
      return "Đã lưu thông tin " + v.user;
    },
    quyen: async (x, f) => {
      const role = f.role.value;
      if (!role) throw new Error("Chưa chọn vai trò");
      if (f.kpRole !== x.role) throw new Error(`Vai trò vừa được đổi thành ${ROLE[x.role]} ở máy khác. Quay lại danh sách rồi mở lại để xem quyền mới.`);
      if (role !== x.role) { await api("/api/accounts/update", { uid: x.uid, role, ...(role === "branch" ? { br: f.rbr.value } : {}), ...(role === "fab" && !x.vai ? { vai: "sales" } : {}) }); return `Đã đổi vai trò ${x.user} thành ${ROLE[role]}`; }
      if (f.querySelector("[data-rt]")) await api("/api/accounts/update", { uid: x.uid, rights: { ...(x.role === "branch" ? x.rights : {}), ...Object.fromEntries([...f.querySelectorAll("[data-rt]")].map((i) => [i.dataset.rt, i.checked])) } });
      return "Đã lưu quyền cho " + x.user;
    },
    vai: async (x, f) => { await api("/api/accounts/update", { uid: x.uid, vai: f.vai.value }); return f.vai.value ? `${x.user} vào được Bán vải: ${VROLE[f.vai.value]}` : `Đã thôi cho ${x.user} vào Bán vải`; },
    mk: async (x, f) => { await api("/api/accounts/password", { uid: x.uid, password: f.pw.value }); return "Đã đặt lại mật khẩu cho " + x.user; },
  };
  async function onSave(e) {
    e.preventDefault();
    const f = e.currentTarget, save = SAVE[f.dataset.blk], x = LIST.find((y) => y.uid === open);
    if (!save || !x) return;
    const err = f.querySelector(".kpe"), ok = f.querySelector("[data-ok]"), sent = vals(f);
    if (ok.disabled) return;
    err.textContent = ""; ok.disabled = true;
    try {
      A().toast(await save(x, f), 4000);
      f.kpBase = sent; f.kpHtml = ""; // đã lưu: lần vẽ tới lấy số liệu mới, trừ khi vừa gõ thêm
      await redraw();
    } catch (er) { err.textContent = er.message; err.scrollIntoView({ block: "nearest" }); }
    ok.disabled = false;
  }

  async function onStaff(e) {
    const u = e.target.closest("[data-kpu]");
    if (u) return openDetail(u.dataset.kpu);
    const b = e.target.closest("[data-kpa]");
    if (!b) return;
    const a = b.dataset.kpa;
    if (a === "new") return form();
    if (a === "list") { if (await leave()) toList(); return; }
    const x = LIST.find((y) => y.uid === open);
    if (!x) return;
    if (a === "lock" && !(await A().ask(x.locked ? `Mở khóa tài khoản <b>${h(x.user)}</b>? ${h(x.name)} đăng nhập lại được bằng mật khẩu cũ.` : `Khóa tài khoản <b>${h(x.user)}</b>? ${h(x.name)} bị đăng xuất khỏi mọi máy và không vào được cho tới khi mở khóa.`, x.locked ? "Mở khóa" : "Khóa", x.locked ? "Mở khóa tài khoản?" : "Khóa tài khoản?"))) return;
    if (a === "del" && !(await A().ask(`Xóa tài khoản <b>${h(x.user)}</b> (${h(x.name)})? Người này bị đăng xuất khỏi mọi máy và không vào lại được. Phiếu và lịch sử họ đã làm vẫn giữ.${x.jobs ? ` <b>Còn ${x.jobs} việc chưa xong</b>, nhớ giao cho người khác.` : ""}`, "Xóa tài khoản", "Xóa tài khoản?"))) return;
    const err = b.closest("form").querySelector(".kpe");
    b.disabled = true; err.textContent = "";
    try {
      if (a === "del") {
        seq++; // bỏ lần tải đang chạy để không báo "không còn nữa" cho chính người vừa xóa
        await api("/api/accounts/delete", { uid: x.uid });
        A().toast("Đã xóa tài khoản " + x.user, 3000);
        LIST = LIST.filter((y) => y !== x);
        if (open === x.uid) toList();
      } else {
        await api("/api/accounts/update", { uid: x.uid, locked: !x.locked });
        A().toast(x.locked ? "Đã mở khóa " + x.user : "Đã khóa " + x.user, 3000);
      }
      await redraw();
    } catch (er) { err.textContent = er.message; if (a === "del") redraw(); }
    b.disabled = false;
  }

  // Hộp tạo tài khoản: lỗi hiện ngay trong hộp, không mất chữ đã gõ. pre: { role, br, done } khi mở từ màn chi nhánh.
  window.kpNewAcc = (pre) => form(pre);
  function form(pre = {}) {
    const roles = [...(isOwn() ? ["shop"] : []), "sales", "stock", "prod", "acct", "branch", "cut", "ship", ...(isOwn() && VON ? ["fab"] : [])], ov = document.createElement("div");
    ov.className = "kpov";
    ov.innerHTML = `<form class="kpbox" role="dialog" aria-modal="true" aria-label="Tạo tài khoản" autocomplete="off"><h2>Tạo tài khoản</h2>
      ${fld("Tài khoản (dùng để đăng nhập)", "user", "", USER_O + ' placeholder="VD: nv_cat"')}<div class="hint" style="margin:2px 0 0">Chữ thường không dấu, số, dấu _ hoặc dấu chấm.</div>
      ${fld("Tên hiển thị", "nm", "", 'maxlength="60" autocomplete="off"')}
      <label class="f">Vai trò<select class="in" name="role">${roles.map((r) => `<option value="${r}"${r === (pre.role || "sales") ? " selected" : ""}>${ROLE[r]}</option>`).join("")}</select></label>${brSel(pre.br || "")}<div data-rvai hidden>${vaiSel("", true)}</div><div class="hint" data-rh style="margin:2px 0 0"></div>
      ${fld("Email <span data-em></span>", "email", "", 'type="email" inputmode="email" maxlength="180" autocomplete="off"')}<div class="hint" style="margin:2px 0 0">Chỉ để liên hệ, không dùng để đăng nhập.</div>
      ${fld("Mật khẩu ban đầu (ít nhất 6 ký tự)", "pw", "", PW_O)}${ERR}
      <div class="row" style="margin-top:14px;gap:8px"><button class="btn" data-nopin>Tạo tài khoản</button><button type="button" class="btn g" data-kpx data-nopin>Đóng</button></div></form>`;
    const f = ov.querySelector("form"), err = ov.querySelector(".kpe"), ok = f.querySelector(".btn:not([type])");
    f.onsubmit = async (e) => {
      e.preventDefault();
      err.textContent = ""; ok.disabled = true;
      try {
        const user = f.user.value.trim();
        await api("/api/accounts/create", { user, name: f.nm.value.trim(), role: f.role.value, email: f.email.value.trim(), password: f.pw.value, ...(f.role.value === "branch" ? { br: f.rbr.value } : {}), ...(f.role.value === "fab" ? { vai: f.vai.value } : {}) });
        A().toast(`Đã tạo ${user}. Đưa tài khoản và mật khẩu cho nhân viên.`, 5000);
        ov.remove(); redraw(); pre.done?.();
      } catch (x) { err.textContent = x.message; err.scrollIntoView({ block: "nearest" }); }
      ok.disabled = false;
    };
    ov.querySelector("[data-kpx]").onclick = () => ov.remove();
    const roleUi = () => {
      const r = f.role.value;
      f.querySelector("[data-rh]").textContent = r === "branch" && !branches().length ? NO_BR : HINT[r];
      f.querySelector("[data-rbr]").hidden = r !== "branch"; f.rbr.required = r === "branch";
      f.querySelector("[data-rvai]").hidden = r !== "fab";
      f.querySelector("[data-em]").textContent = r === "shop" ? "(bắt buộc)" : "(không bắt buộc)";
      f.email.required = r === "shop";
    };
    f.role.onchange = roleUi; roleUi();
    document.body.appendChild(ov);
  }

  /* ---------- 2. Giao việc ---------- */
  const J = { cut: {}, ship: {} }; // id phiếu -> việc
  const K = { cut: { c: "cutjobs", src: "cutords", who: "Người cắt", none: "Chưa giao cho ai" }, ship: { c: "shipjobs", src: "moves", who: "Người giao hàng", none: "Chưa giao cho ai" } };
  const ST = { todo: "chưa làm", doing: "đang cắt", reported: "đã báo cắt xong", done: "đã giao" };
  const stOf = (k, j) => (k === "ship" && j.st === "todo" ? "chưa giao" : ST[j.st] || "");
  let cur = null; // khung đang mở { k, id, el, workers }
  const canAssign = () => !!window.KPME?.owner || !!A().R("j_give");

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
  /* Hộp lưu phiếu cắt mới (HTML_FIXES.cat_vai, CR-011): phải chọn người cắt hoặc Tôi tự cắt. */
  window.kpCatBox = () => {
    api("/api/workers").then(({ items }) => {
      const s = document.getElementById("kpcatto"), L = items.filter((w) => w.role === "cut");
      if (!s) return;
      s.insertAdjacentHTML("beforeend", L.map((w) => `<option value="${h(w.uid)}">${h(w.name)} · ${w.wait ? `đang có ${w.wait} phiếu` : "chưa có phiếu nào"}</option>`).join(""));
      if (!L.length) s.insertAdjacentHTML("afterend", '<div class="hint" style="margin:4px 0 0">Chưa có tài khoản Nhân viên cắt. Tạo ở mục Nhân viên để giao phiếu cho người cắt.</div>');
    }).catch((e) => A().toast(e.message, 4500));
    return '<label class="f" for="kpcatto">Người cắt</label><select class="in" id="kpcatto"><option value="">Chọn người cắt</option><option value="me">Tôi tự cắt</option></select>';
  };
  window.kpCatTo = () => document.getElementById("kpcatto")?.value || "";
  function drawJob() {
    if (!cur || !cur.el.isConnected) { cur = null; return; }
    const { k, id, el, workers } = cur, j = J[k][id];
    // Việc báo xong theo cách cũ (trước CR-011) còn giữ số ở j.cut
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
    w.insertAdjacentHTML("beforeend", `<div class="sec" style="margin-top:14px"><h3>Tài khoản</h3><div>Đang đăng nhập: <b>${h(me.name)}</b> (${h(me.user)}) · ${h(ROLE[me.role] || "")}</div>${me.owner ? "" : '<div class="hint" style="margin:4px 0 0">Muốn đổi mật khẩu, liên hệ quản trị để được đặt lại.</div>'}<button type="button" class="btn g" data-kpout data-nopin style="margin-top:8px">Đăng xuất</button></div>`);
    // Dòng Giao diện ngay trên Ngôn ngữ (CR-037): chỉ người vào được cả hai phần mới thấy. Máy nhớ phần chọn cuối bằng cookie kp_gd.
    if (me.vai) {
      w.querySelector("[data-lang]")?.closest(".sec")?.insertAdjacentHTML("beforebegin", '<div class="sec" data-kpgd><h3>Giao diện (máy này)</h3><div class="row" style="gap:6px"><button type="button" class="chip on" aria-pressed="true" data-nopin>Sản xuất quần áo / bán hàng</button><button type="button" class="chip" aria-pressed="false" data-kpvai data-nopin>Bán vải</button></div><div class="hint" style="margin:8px 0 0">Hai phần tách riêng: kho, khách, thu chi, báo cáo không dùng chung.</div></div>');
      w.querySelector("[data-kpvai]").onclick = async (e) => {
        e.stopPropagation();
        if (!(await A().leaveOk("Chuyển giao diện"))) return; // đang làm dở thì app hỏi
        document.cookie = "kp_gd=vai; Path=/; Max-Age=31536000; SameSite=Lax"; location.href = "/vai/";
      };
    }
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
