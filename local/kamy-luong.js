/*
 * Màn Lương nhân viên, Chấm công (CR-077). server.mjs ghép luong.mjs (bỏ export) vào đầu file này: lgMonth, lgNo, lgOffL, lgChua, lgToday...
 * window.kpLg: mo(nơi, thẻ, tháng) mở màn; homNay() xem ai nghỉ, ai tăng ca hôm nay (chỉ xem); moi() số người mới được chấm mà máy này chưa xem;
 *   nhac(từ, tới, các nơi) dòng chữ đỏ ở báo cáo khi tháng trong kỳ chưa trả đủ lương, baoCao(từ, tới) đặt dòng đó ở màn Báo cáo (CR-087); thay() quyền; nut, la, nutPhieu, ai: chỗ nối vào form chi phí, phiếu chi, lệnh AI (nhóm HTML_FIXES.bang_luong).
 * Đọc dữ liệu thô qua kpRaw, ghi qua POST /api/luong. Bấm vào ô nào mở khung sửa ngay dưới thẻ người đó, không chồng thêm bảng trượt.
 */
const A = () => window.KPAPP || {}, g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const raw = (c) => g(() => window.kpRaw(c), {}) || {}, DB = () => ({ emps: raw("emps"), attend: raw("attend"), capital: raw("capital"), settings: raw("settings"), branches: raw("branches") });
const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN"), tien = (n) => so(n) + " đ", le = (n) => String(+n || 0).replace(".", ",");
const R = (k) => g(() => A().R(k) !== false, false), my = () => g(() => A().myBr(), "") || "", boss = () => !!(A().isOwn || A().admin);
const thay = () => ({ cong: R("l_cong") || (R("i_edit") && !my()), sua: R("i_edit") && !my(), xem: (R("i_view") || R("i_edit")) && !my() });
const duoc = () => { const q = thay(); return q.cong || q.xem; };
const toast = (t, ms = 4500) => g(() => A().toast(t, ms)), soGo = (s) => +String(s ?? "").replace(/[^\d]/g, "") || 0;
const xem = () => my() || g(() => A().noiXem(), "") || ""; // nơi mở sẵn (Bán vải: nơi đang xem)
const homnay = () => lgDay(Date.now()), dmy = (d) => (d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : ""), my2 = (m) => m.slice(5) + "/" + m.slice(0, 4), ngay = (t) => dmy(lgDay(t));
const noi = () => { const b = my(); if (b) return [b]; return ["", ...(boss() || thay().sua ? Object.entries(raw("branches")).filter(([, x]) => x && x.status !== "deleted").sort((a, c) => a[1].name.localeCompare(c[1].name, "vi")).map(([k]) => k) : [])]; };
const tenNoi = (b) => (b ? raw("branches")[b]?.name || "Chi nhánh" : "Cửa hàng chính");
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 24);
let S = null, busy = false, dau = "", POP = null; // S: { br, tab, ym, nghi: hiện người đã nghỉ, p: { id, k } khung đang mở, moi: tên điền sẵn }

document.head.insertAdjacentHTML("beforeend", `<style>
#ov .shx:has(#kplgw){max-width:1180px}
#kplgw{--v:var(--vien,#dbe0e7);--c2:var(--chu-2,#525b68);--l:var(--loi,#b3261e);font-size:15px;line-height:1.45}
#kplgw .lgd{display:flex;align-items:center;gap:8px;margin:0 0 12px}#kplgw .lgd h2{flex:1;min-width:0;margin:0}
#kplgw .lgb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}#kplgw select.in,#kplgw .lgb .in{width:auto;min-width:0;min-height:44px;font-size:16px}
#kplgw .lgtab{display:flex;border-bottom:1px solid var(--v);margin:0 0 12px}#kplgw .lgtab button{flex:0 1 auto;min-height:44px;padding:0 16px;border:0;border-bottom:3px solid transparent;background:none;color:var(--c2);font:inherit;font-size:16px;font-weight:600;border-radius:0}#kplgw .lgtab button.on{color:var(--ac,#1a56b8);border-color:var(--ac,#1a56b8)}
#kplgw .lgm{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;flex:1 1 280px}#kplgw .lgm button{min-height:44px;padding:0;border:1px solid var(--v);border-radius:6px;background:none;color:inherit;font:inherit;font-weight:600}#kplgw .lgm button.on{background:var(--ac,#1a56b8);border-color:var(--ac,#1a56b8);color:#fff}
#kplgw .lgs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--v);border:1px solid var(--v);border-radius:8px;overflow:hidden;margin:0 0 12px}#kplgw .lgs>*{background:var(--bg,#fff);padding:10px 12px;text-align:left;border:0;font:inherit;color:inherit;min-width:0}#kplgw .lgs span{display:block;font-size:13px;color:var(--c2)}#kplgw .lgs b{font-size:18px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#kplgw .lgno,#kplgw .lgh{font-size:14px;color:var(--c2);margin:0 0 12px}#kplgw .lgno{color:inherit;border-left:3px solid var(--l);padding:2px 0 2px 12px}#kplgw .lgno button{min-height:44px;padding:0 4px;border:0;background:none;color:var(--ac,#1a56b8);font:inherit;font-weight:600;text-decoration:underline}
#kplgw .lge{border-top:1px solid var(--v);padding:12px 0}#kplgw .lge.nghi{opacity:.75}#kplgw .lgt{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;margin:0 0 8px}#kplgw .lgt b{font-size:17px}#kplgw .lgt small{font-size:13px;color:var(--c2)}#kplgw .lgt .st{margin-left:auto;font-size:14px;font-weight:600}#kplgw .st.do,#kplgw .do{color:var(--l)}#kplgw .st.xong{color:var(--tot,#176637)}
#kplgw .lgo{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 12px;margin:0 0 10px}#kplgw .lgo div{min-width:0}#kplgw .lgo span{display:block;font-size:13px;color:var(--c2)}#kplgw .lgo b{font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}#kplgw .lgo .tong b{font-size:17px;font-weight:700}
#kplgw .lgn{display:flex;flex-wrap:wrap;gap:8px}#kplgw .lgp{border:1px solid var(--v);border-radius:8px;padding:12px;margin:10px 0 0}#kplgw .lgp h3{margin:0 0 8px;font-size:16px}#kplgw .lgp label{display:block;font-weight:600;margin:8px 0 4px}#kplgw .lgp .in{font-size:16px;min-height:44px;width:100%}#kplgw .lgp .hai{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0 12px}#kplgw .lgp .cho label{display:flex;gap:10px;align-items:center;min-height:44px;margin:0;font-weight:500}#kplgw .lgp .cho input{width:22px;height:22px;flex:none;margin:0}#kplgw .lgp .lgn{margin-top:12px}#kplgw .lgp p{margin:4px 0}
#kplgw details>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--c2);font-size:14px}#kplgw .lgls{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:14px;padding:4px 0}#kplgw .lgls button{min-height:44px}
#kplgw .lgthem{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:end;border-top:1px solid var(--v);padding:12px 0}#kplgw .lgthem label{font-weight:600;font-size:14px}#kplgw .lgthem .in{width:100%;font-size:16px;min-height:44px}#kplgw .lgthem .btn{min-height:48px}
#kplgw .lgx{overflow-x:auto;border:1px solid var(--v);border-radius:8px;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}#kplgw .lgx table{border-collapse:separate;border-spacing:0;font-size:13px;width:max-content;min-width:100%}#kplgw .lgx th,#kplgw .lgx td{border-right:1px solid var(--v);border-bottom:1px solid var(--v);padding:0;text-align:center;height:44px;min-width:46px;font-weight:500}#kplgw .lgx tbody tr:last-child>*{border-bottom:0}
#kplgw .lgx th:first-child{position:sticky;left:0;z-index:2;background:var(--bg,#fff);min-width:104px;max-width:132px;padding:0 8px;text-align:left;font-weight:600;overflow-wrap:anywhere}#kplgw .lgx thead th{font-weight:600;line-height:1.2}#kplgw .lgx thead small{display:block;font-weight:500;color:var(--c2)}#kplgw .lgx .cn{background:var(--nen-2,#f3f5f8)}#kplgw .lgx .nay{box-shadow:inset 0 3px 0 var(--ac,#1a56b8)}
#kplgw .lgx td button{width:100%;min-width:46px;min-height:44px;border:0;border-radius:0;background:none;color:inherit;font:inherit;font-weight:600;line-height:1.15;padding:0 2px}#kplgw .lgx td button:hover{background:var(--acs,#e8eefb)}#kplgw .lgx td.co{background:var(--acs,#e8eefb)}#kplgw .lgx td i{display:block;font-style:normal}#kplgw .lgx td .n{color:var(--l)}#kplgw .lgx td .t{color:var(--tot,#176637)}#kplgw .lgx td.k{background:repeating-linear-gradient(135deg,transparent 0 5px,var(--v) 5px 6px)}#kplgw .lgx .tg{padding:0 10px;font-variant-numeric:tabular-nums}#kplgw .lgx .ngan>*{border-bottom:2px solid var(--vien-dam,#7a8494)}
#lgpop{position:fixed;inset:0;z-index:2147482000;background:#0006;display:flex;align-items:flex-end;justify-content:center}#lgpop>div{background:var(--bg,#fff);color:var(--ink,#161616);width:100%;max-width:460px;max-height:86vh;overflow:auto;border-radius:8px 8px 0 0;padding:16px}@media(min-width:760px){#lgpop{align-items:center}#lgpop>div{border-radius:8px}}
#lgpop h3{margin:0 0 4px;font-size:18px}#lgpop p{margin:0 0 8px;font-size:14px;color:var(--chu-2,#525b68)}#lgpop .d{display:flex;align-items:center;gap:10px;min-height:48px;border-top:1px solid var(--vien,#dbe0e7);font-size:16px}#lgpop .d label{display:flex;align-items:center;gap:12px;flex:1;min-height:48px;min-width:0;overflow-wrap:anywhere}#lgpop input[type=checkbox],#lgpop input[type=radio]{width:22px;height:22px;flex:none;margin:0}#lgpop .sl{display:flex;align-items:center;gap:6px}#lgpop .sl button{width:44px;height:44px;border:1px solid var(--vien-dam,#7a8494);border-radius:6px;background:none;color:inherit;font-size:20px}#lgpop .sl b{min-width:24px;text-align:center}#lgpop .cuoi{display:flex;gap:8px;position:sticky;bottom:-16px;background:inherit;padding:12px 0 0;margin:0 0 -4px}#lgpop .cuoi .btn{flex:1}
@media(min-width:640px){#kplgw .lgs{grid-template-columns:repeat(4,minmax(0,1fr))}#kplgw .lgm{grid-template-columns:repeat(12,minmax(0,1fr))}#kplgw .lgo{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(min-width:1024px){#kplgw .lgo{grid-template-columns:repeat(9,minmax(0,1fr))}#kplgw .lgo .tong{text-align:right}}
#lgnay .d{padding:8px 0;border-top:1px solid var(--vien,#dbe0e7);display:flex;gap:12px;font-size:16px}#lgnay .d b{flex:1;min-width:0;overflow-wrap:anywhere}#lgnay h3{margin:16px 0 4px;font-size:16px}
</style>`);

/* ---------- gửi lên server ---------- */
const HANG = new Set(); // việc đang gửi, đang chờ: bấm đúp thì bỏ, việc khác thì đợi tới lượt
async function api(b, ok) {
  const k = JSON.stringify(b); if (HANG.has(k)) return false; HANG.add(k); const p0 = S?.p; let thoi = false; // thoi: bấm Thôi ở hộp mật mã, giữ nguyên số đang gõ
  while (busy) await new Promise((r) => setTimeout(r, 60));
  busy = true; const truoc = van(), act = () => g(() => window.kpAct(), undefined);
  const send = async () => { let r; try { r = await fetch((window.VAI_BASE || "") + "/api/luong", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: act() }) }); } catch { throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); } const d = await r.json().catch(() => ({})); if (r.status === 401) { location.reload(); throw new Error("Phiên đăng nhập đã hết"); } return { s: r.status, d }; };
  try {
    let r = await send();
    if (r.s === 428) { if (window.kpTicket) window.kpTicket.dead = true; if (!window.kpPinGate || !(await window.kpPinGate("Sửa thông tin lương, chấm công"))) { thoi = true; return false; } r = await send(); }
    if (r.s !== 200) throw new Error(r.d.error || "Chưa lưu được, thử lại sau");
    if (r.d.why && window.kpTicket) window.kpTicket.used = true;
    if (ok) toast(ok); if (S && S.p === p0) S.p = null; await cho(r.d, truoc); return true;
  } catch (e) { toast(e.message, 6000); return false; } finally { busy = false; HANG.delete(k); if (!thoi) ve(); }
}
const cho = async (d, a) => { if (d?.done) return; for (let i = 0; i < 50 && van() === a; i++) await new Promise((k) => setTimeout(k, 60)); }; // chờ dữ liệu mới về máy
const van = () => { const D = DB(); let n = 0; for (const c of ["emps", "attend"]) for (const x of Object.values(D[c])) n += (+x?.at || 0) + 1; const C = Object.values(D.capital); return [n, D.settings.luong?.at, C.length, C.reduce((a, x) => a + (x?.eid ? (+x.amount || 0) + 1 : x?.salm ? 7 : 0), 0), Object.keys(D.branches).length].join("|"); };

/* ---------- mở màn ---------- */
const lui = () => { if ($("#ov.on #brw")) g(() => window.kpCn.veLai(window.KPCNA.BRT)); }; // mở từ màn chi nhánh: đóng thì về lại đúng thẻ đó
const open = () => !!$("#ov.on #kplgw");
function mo(br, tab, ym) {
  const q = thay(); if (!duoc()) return toast("Bạn chưa được cấp quyền Chấm công");
  const L = noi(); S = { br: L.includes(br || "") ? br || "" : L[0], tab: q.xem ? tab || "luong" : "cong", ym: ym || homnay().slice(0, 7), nghi: false, p: null, moi: null };
  g(() => window.navMark(mo, [S.br, S.tab, S.ym])); lui(); A().sheet('<div id="kplgw"></div>'); $("#sh").onclick = null; dau = ""; ve(); if (S.tab === "cong") cuon();
}
const cuon = () => { const w = $("#kplgw .lgx"), t = $("#kplgw .lgx th.nay"); if (w && t) w.scrollLeft = t.offsetLeft - 150; };
function dieuKhien() {
  const L = noi(), y = +S.ym.slice(0, 4), y0 = +homnay().slice(0, 4), Y = []; for (let i = Math.min(y, y0 - 3); i <= y0 + 1; i++) Y.push(i);
  return `<div class="lgd"><h2>${thay().xem ? "Lương nhân viên" : "Chấm công"}</h2><button type="button" class="btn g s" data-lg="dong">Đóng</button></div>
<div class="lgb">${L.length > 1 ? `<select class="in" data-lgc="br" aria-label="Nơi làm việc">${L.map((b) => `<option value="${h(b)}"${b === S.br ? " selected" : ""}>${h(tenNoi(b))}</option>`).join("")}</select>` : my() ? `<b>${h(tenNoi(my()))}</b>` : ""}<select class="in" data-lgc="nam" aria-label="Năm">${Y.map((i) => `<option${i === y ? " selected" : ""}>${i}</option>`).join("")}</select>
<div class="lgm" role="group" aria-label="Tháng">${Array.from({ length: 12 }, (_, i) => `<button type="button" data-lg="thang" data-v="${i + 1}" aria-label="Tháng ${i + 1}" aria-pressed="${+S.ym.slice(5) === i + 1}" class="${+S.ym.slice(5) === i + 1 ? "on" : ""}">${i + 1}</button>`).join("")}</div></div>
${thay().xem ? `<div class="lgtab">${[["luong", "Bảng lương"], ["cong", "Chấm công"]].map(([k, t]) => `<button type="button" data-lg="tab" data-v="${k}" class="${S.tab === k ? "on" : ""}" aria-pressed="${S.tab === k}">${t}</button>`).join("")}</div>` : ""}`;
}
function ve() {
  const w = $("#kplgw"); if (!w || !S) return; const D = DB(), x = $(".lgx", w)?.scrollLeft; dau = van();
  w.innerHTML = dieuKhien() + (S.tab === "cong" ? bangCong(D) : bangLuong(D)); if (x != null) { const n = $(".lgx", w); if (n) n.scrollLeft = x; }
}

/* ---------- bảng lương ---------- */
const ST = { cho: ["Chưa trả lương", "do"], xong: ["Đã trả lương", "xong"], cu: ["Đã ghi lương theo cách cũ", "xong"], none: ["", ""] };
const daNghi = (e) => lgOff(e, Date.now());
function bangLuong(D) {
  const q = thay(), cur = homnay().slice(0, 7), L = lgEmps(D, S.br), M = new Map(L.map((e) => [e.id, lgMonth(D, e.id, S.ym)])), an = L.filter((e) => daNghi(e) && M.get(e.id).st === "none"), H = L.filter((e) => S.nghi || !an.includes(e));
  const tong = { l: 0, d: 0, c: 0 }; for (const r of M.values()) { tong.l += r.cu ? r.da : r.tong; tong.d += r.da; tong.c += Math.max(0, r.pays.length ? r.sai : r.con); }
  const no = {}; for (const e of L) for (const r of lgNo(D, e.id, Date.now())) { const o = (no[r.ym] ||= { n: 0, t: 0 }); o.n++; o.t += r.con; }
  const otv = +lgVal(D.settings.luong?.ot, S.ym === cur ? homnay() : S.ym + "-01") || 0, truoc = Object.keys(no).filter((m) => m < cur).sort();
  return `<div class="lgs"><div><span>Tổng lương tháng ${my2(S.ym)}</span><b>${tien(tong.l)}</b></div><div><span>Đã trả, gồm phần trừ ứng</span><b>${tien(tong.d)}</b></div><div><span>Còn phải trả tháng này</span><b class="${tong.c ? "do" : ""}">${tien(tong.c)}</b></div><div><span>Các tháng đã qua chưa trả</span><b class="${truoc.some((m) => no[m].t) ? "do" : ""}">${tien(truoc.reduce((a, m) => a + no[m].t, 0))}</b></div></div>
${truoc.map((m) => `<div class="lgno">Tháng ${my2(m)}: ${no[m].n} người chưa trả đủ, còn <b>${tien(no[m].t)}</b>. Trả hết thì báo cáo tháng này mới chốt. ${m === S.ym ? "" : `<button type="button" data-lg="toi" data-v="${m}">Mở tháng này</button>`}</div>`).join("")}
<div class="lgb"><span>Ngày công <b>${lgWd(D, S.ym)}</b> ngày · Tăng ca <b>${otv ? tien(otv) + "/lần" : "chưa có giá"}</b></span>${q.sua ? '<button type="button" class="btn g s" data-lg="mo" data-k="ot">Đổi giá tăng ca</button><button type="button" class="btn g s" data-lg="mo" data-k="wd">Đổi ngày công</button>' : ""}<button type="button" class="btn g s" data-lg="excel">Excel bảng lương</button></div>
${S.p?.k === "wd" ? khungWd(D) : S.p?.k === "ot" && !S.p.id ? khungOt(D) : ""}
${H.map((e) => the(D, e, M.get(e.id), q, cur)).join("") || `<div class="empty">Chưa có nhân viên nào ở ${h(tenNoi(S.br))}. Điền tên, lương tháng ở dưới rồi bấm Thêm.</div>`}
${an.length ? `<div class="lgb"><button type="button" class="btn g s" data-lg="nghi">${S.nghi ? "Ẩn" : "Hiện"} ${an.length} người đã nghỉ làm</button></div>` : ""}
${q.sua ? `<div class="lgthem"><label>Tên nhân viên mới<input class="in" id="lgten" autocomplete="off" value="${h(S.moi?.name || "")}"></label><label>Lương tháng<input class="in" id="lgbase" data-tien inputmode="numeric" autocomplete="off" value="${S.moi?.base ? so(S.moi.base) : ""}"></label><label>Bắt đầu làm (không bắt buộc)<input class="in" type="date" id="lgbd" max="${homnay().slice(0, 4) + "-12-31"}"></label><button type="button" class="btn" data-lg="them">Thêm nhân viên</button></div>` : ""}
<p class="lgh">Lương = lương tháng − ngày nghỉ × (lương tháng ÷ ngày công) + tăng ca. Người vào làm, nghỉ việc giữa tháng thì lương tháng chia theo số ngày của tháng. Khoản ứng tự trừ lúc trả. Tháng đã trả rồi mới sửa chấm công thì phần dư, thiếu tự chuyển sang lần trả lương sau.</p>`;
}
function the(D, e, r, q, cur) {
  const off = daNghi(e), st = r.lech ? [r.sai > 0 ? `⚠ Trả thiếu ${tien(r.sai)}, tự cộng vào tháng sau` : `⚠ Trả dư ${tien(-r.sai)}, tự trừ vào tháng sau`, "do"] : S.ym === cur && r.st === "cho" ? ["Chưa tới kỳ trả", ""] : ST[r.st], o = (t, v, c = "") => `<div class="${c}"><span>${t}</span><b>${v}</b></div>`;
  const s = e.per.at(-1).s, tt = [s && `Vào làm ${dmy(s)}`, e.per.at(-1).e && `Nghỉ việc ${dmy(e.per.at(-1).e)}`, lgVal(e.ot, homnay()) != null && `Tăng ca riêng ${tien(lgVal(e.ot, homnay()))}`].filter(Boolean).join(" · ");
  const con = r.pays.length ? Math.max(0, r.tra) : r.hien, tra = r.phai && S.ym <= cur && !r.cu, kt = r.pays.length ? -r.pays.reduce((a, x) => a + x.trud, 0) : -r.du;
  return `<div class="lge ${off ? "nghi" : ""}" data-e="${h(e.id)}"><div class="lgt"><b>${h(e.name)}</b>${tt ? `<small>${tt}</small>` : ""}<span class="st ${st[1]}">${st[0]}</span></div>
<div class="lgo">${o("Lương tháng", tien(r.base))}${o("Ngày làm", r.lam < r.dim ? `${le(Math.max(0, r.lam - r.off))} (${r.lam}/${r.dim} ngày)` : `${le(Math.max(0, r.wd - r.off))}/${r.wd}`)}${o("Ngày nghỉ", r.off ? `${le(r.off)} (−${so(Math.min(r.truNghi, r.theoNgay))})` : "0")}${o("Tăng ca", r.ot ? `${r.ot} lần (+${so(r.otm)})` : "0")}${o("Tổng lương", tien(r.cu ? r.da : r.tong))}${o("Ứng chưa trừ", r.ung ? "−" + so(r.ung) : "0")}${o("Kỳ trước chuyển sang", kt ? (kt > 0 ? "+" : "−") + so(Math.abs(kt)) : "0")}${o("Đã trả", tien(r.da))}${o(con < 0 ? "Ứng quá lương" : "Còn lại", tien(con), "tong" + (con < 0 ? " do" : ""))}</div>
${q.sua ? `<div class="lgn">${tra ? `<button type="button" class="btn s" data-lg="mo" data-k="pay">${r.pays.length ? "Trả thêm" : "Trả lương"} ${tien(r.tra)}</button>` : ""}${off ? '<button type="button" class="btn g s" data-lg="mo" data-k="back">Đi làm lại</button>' : '<button type="button" class="btn g s" data-lg="mo" data-k="adv">Ứng lương</button>'}<button type="button" class="btn g s" data-nopin data-lg="mo" data-k="edit">Sửa</button>${off || e.per.at(-1).e ? "" : '<button type="button" class="btn g s" data-lg="mo" data-k="off">Nghỉ làm</button>'}</div>` : ""}
${r.sang ? `<div class="lgls">${r.sang > 0 ? `Trả thiếu ${tien(r.sang)}, đã cộng` : `Trả dư ${tien(-r.sang)}, đã trừ`} vào lần trả lương khác</div>` : ""}
${S.p?.id === e.id ? khung(D, e, r) : ""}${lichSu(D, e, r, q)}</div>`;
}
function lichSu(D, e, r, q) {
  const U = Object.entries(D.capital).filter(([, x]) => x?.adv && x.status !== "deleted" && (x.eid ? x.eid === e.id : lgNm(x.emp) === lgNm(e.name) && (x.br || "") === (e.br || "")) && lgDay(x.at).slice(0, 7) === S.ym), n = r.pays.length + U.length; if (!n) return "";
  const cach = (x) => (x.method === "transfer" ? "chuyển khoản" : "tiền mặt");
  return `<details${S.ls?.has(e.id) ? " open" : ""}><summary>Lịch sử trả, ứng của tháng: ${n} lần</summary>${r.pays.map((x) => `<div class="lgls"><span>${ngay(x.paidAt)} · Trả lương <b>${tien(x.amount)}</b>, ${x.no ? "chưa thanh toán" : cach(x)}${x.ung ? `, đã trừ ứng ${tien(x.ung)}` : ""}${x.trud > 0 ? `, trừ trả dư kỳ trước ${tien(x.trud)}` : x.trud ? `, cộng trả thiếu kỳ trước ${tien(-x.trud)}` : ""}${x.by ? " · " + h(x.by) : ""}</span>${!q.sua ? "" : x.cu ? `<button type="button" class="btn g s" data-lg="cu" data-v="${h(x.id)}">Đây là lương tháng ${my2(lgYm(S.ym, -1))}</button>` : `<button type="button" class="btn g s" data-lg="huy" data-v="${h(x.id)}">Hủy lần trả</button>`}</div>`).join("")}${U.map(([k, x]) => `<div class="lgls"><span>${ngay(x.at)} · ${x.am ? "Ứng quá lương lần trước" : "Ứng lương"} <b>${tien(x.amount)}</b>${x.am ? ", trừ vào lần trả sau" : ", " + cach(x)}</span><button type="button" class="btn g s" data-lg="phieu" data-v="${h(k)}">Xem phiếu</button></div>`).join("")}</details>`;
}
/* ---------- khung nhập ---------- */
const oCach = `<div class="cho hai"><label><input type="radio" name="lgm" value="cash" checked>Tiền mặt</label><label><input type="radio" name="lgm" value="transfer">Chuyển khoản</label></div>`;
const oNgay = (t, d) => `<div><label for="lgday">${t}</label><input class="in" type="date" id="lgday" value="${d || homnay()}" max="${homnay()}"></div>`;
const cuoi = (k, t) => `<div class="lgn"><button type="button" class="btn" data-lg="ok" data-k="${k}">${t}</button><button type="button" class="btn g" data-lg="thoi">Thôi</button></div>`;
const oOt = (rieng, v, tru) => `<label for="lgot">Giá tăng ca một lần</label><input class="in" id="lgot" data-tien inputmode="numeric" autocomplete="off" value="${v ? so(v) : ""}" placeholder="${rieng ? "Để trống là theo giá chung" : "0"}">
<div class="cho">${[["now", `Từ hôm nay ${dmy(homnay()).slice(0, 5)}, các ngày trước giữ giá cũ`], ["month", `Tất cả các ngày trong tháng ${my2(S.ym)}`], ["next", `Từ tháng sau ${my2(lgYm(homnay().slice(0, 7), 1))}`]].map(([k, t], i) => `<label><input type="radio" name="lgmode" value="${k}"${i ? "" : " checked"}>${t}</label>`).join("")}</div>${tru || ""}`;
const khungOt = (D) => `<div class="lgp"><h3>Giá tăng ca chung ở mọi nơi</h3>${oOt(false, lgVal(D.settings.luong?.ot, homnay()))}<p class="lgh">Lần đầu đặt giá thì tính cho cả những ngày đã chấm trước đó.</p>${cuoi("ot", "Xác nhận giá tăng ca")}</div>`;
const khungWd = (D) => `<div class="lgp"><h3>Ngày công một tháng</h3><label for="lgwd">Số ngày công, tính từ tháng ${my2(S.ym)}</label><input class="in" id="lgwd" inputmode="numeric" value="${lgWd(D, S.ym)}"><p class="lgh">Lương một ngày = lương tháng ÷ ngày công. Các tháng trước giữ số cũ.</p>${cuoi("wd", "Lưu ngày công")}</div>`;
function khung(D, e, r) {
  const k = S.p.k, ten = h(e.name);
  if (k === "pay") return `<div class="lgp"><h3>${r.pays.length ? "Trả thêm lương" : "Trả lương"} ${ten}, tháng ${my2(S.ym)}</h3><p>${r.pays.length ? `Còn thiếu ${tien(r.sai)}` : `Lương ${tien(r.luong)}${r.otm ? ` + tăng ca ${tien(r.otm)}` : ""}`}${r.pays.length ? "" : r.trud > 0 ? ` − trả dư kỳ trước ${tien(r.trud)}` : r.trud ? ` + trả thiếu kỳ trước ${tien(-r.trud)}` : ""}${r.trUng ? ` − đã ứng ${tien(r.trUng)}` : ""} = <b>${tien(r.tra)}</b></p>${S.ym === homnay().slice(0, 7) ? "<p>Tháng này chưa hết: trả bây giờ là tính như làm đủ tới cuối tháng. Chấm nghỉ, tăng ca thêm sau đó thì phần chênh lệch tự chuyển sang tháng sau.</p>" : ""}${oCach}<div class="hai">${oNgay("Ngày trả")}<div><label for="lgnote">Ghi chú</label><input class="in" id="lgnote" maxlength="120" autocomplete="off"></div></div>${cuoi("pay", r.tra ? `Xác nhận trả ${tien(r.tra)}` : "Chốt lương, đã ứng đủ")}</div>`;
  if (k === "adv") return `<div class="lgp"><h3>Ứng lương cho ${ten}</h3><div class="hai"><div><label for="lgamt">Số tiền ứng</label><input class="in" id="lgamt" data-tien inputmode="numeric" autocomplete="off"></div>${oNgay("Ngày ứng")}</div>${oCach}<p class="lgh">Tự trừ vào lương kỳ gần nhất. Ứng quá lương thì phần còn lại trừ tiếp kỳ sau.</p>${cuoi("adv", "Xác nhận ứng")}</div>`;
  if (k === "off") { const d = S.p.day || homnay(), t = canTra(D, e.id, d); return `<div class="lgp"><h3>Cho ${ten} nghỉ làm</h3><div class="hai">${oNgay("Ngày làm việc cuối cùng", d)}</div>${t.L.length ? `<p>Phải trả hết lương mới cho nghỉ được: ${t.L.map((x) => `tháng ${my2(x.ym)} <b>${tien(x.tra)}</b>`).join(", ")}. Tổng <b>${tien(t.t)}</b>.</p>${oCach}` : "<p>Lương tới ngày này đã trả đủ.</p>"}${t.hien < 0 ? `<p class="do">Người này còn khoản ứng, trả dư ${tien(-t.hien)} chưa trừ hết.</p>` : ""}${cuoi("off", t.L.length ? `Trả ${tien(t.t)} và cho nghỉ làm` : "Xác nhận nghỉ làm")}</div>`; }
  if (k === "back") return `<div class="lgp"><h3>${ten} đi làm lại</h3><label for="lgback">Từ ngày</label><input class="in" type="date" id="lgback" value="${homnay()}">${cuoi("back", "Xác nhận đi làm lại")}</div>`;
  const p = e.per.at(-1), co = Object.values(D.attend).some((a) => a?.s?.[e.id] || a?.c?.[e.id] || a?.t?.[e.id]) || Object.values(D.capital).some((x) => x?.cat === LG_CAT && (x.eid ? x.eid === e.id : lgNm(x.emp) === lgNm(e.name) && (x.br || "") === (e.br || "")));
  return `<div class="lgp"><h3>Sửa thông tin ${ten}</h3><div class="hai"><div><label for="lgn2">Tên</label><input class="in" id="lgn2" value="${ten}" maxlength="60" autocomplete="off"></div><div><label for="lgb2">Lương tháng, từ tháng ${my2(S.ym)}</label><input class="in" id="lgb2" data-tien inputmode="numeric" autocomplete="off" value="${r.base ? so(r.base) : ""}"></div><div><label for="lgs2">Bắt đầu làm</label><input class="in" type="date" id="lgs2" value="${p.s || ""}"></div></div><p class="lgh">Để trống ngày bắt đầu là làm từ trước. Sửa số đã có thì phải nhập mật mã.</p>${cuoi("edit", "Lưu thông tin")}
<h3 style="margin-top:16px">Giá tăng ca riêng</h3>${oOt(true, lgVal(e.ot, homnay()))}<div class="lgn"><button type="button" class="btn g" data-lg="ok" data-k="ote">Xác nhận giá tăng ca riêng</button></div>
<div class="lgn">${co ? '<p class="lgh">Người đã có chấm công hoặc lương thì không xóa được, dùng Nghỉ làm để ẩn đi.</p>' : '<button type="button" class="btn r s" data-nopin data-lg="xoa">Xóa nhân viên</button>'}</div></div>`;
}
const canTra = (D, id, d) => lgOffL(D, id, d, Date.now()); // còn phải trả nếu nghỉ việc ngày d, cùng hàm với server

/* ---------- bảng chấm công ---------- */
const THU = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"], thu = (d) => new Date(d + "T12:00:00Z").getUTCDay();
const BUOI = { s: "Nghỉ sáng", c: "Nghỉ chiều", t: "Tăng ca" };
const cham = () => thay().cong;
function bangCong(D) {
  const q = thay(), days = lgDays(S.ym), nay = homnay(), L = lgEmps(D, S.br).filter((e) => days.some((d) => lgOn(e, d))), at = (d) => D.attend[lgKey(S.br, d)] || {}; if (!L.length) return `<div class="empty">Chưa có nhân viên nào làm việc trong tháng ${my2(S.ym)}.${q.sua ? " Thêm người ở thẻ Bảng lương." : " Báo chủ shop thêm người vào danh sách."}</div>`;
  const co = new Set(L.map((e) => e.id)), cl = (d) => (d === nay ? "nay " : "") + (thu(d) ? "" : "cn"), dem = (d, k) => Object.entries(at(d)[k] || {}).filter(([i, v]) => +v > 0 && co.has(i));
  const hang = (k, t) => `<tr class="${k === "t" ? "ngan" : ""}"><th scope="row">${t}</th>${days.map((d) => { const X = dem(d, k), n = k === "t" ? X.reduce((a, [, v]) => a + +v, 0) : X.length, ten = X.map(([i, v]) => D.emps[i].name + (k === "t" && v > 1 ? " " + v + " lần" : "")).join(", "); return `<td class="${cl(d)} ${n ? "co" : ""}"><button type="button" ${cham() ? `data-lg="o" data-d="${d}" data-k="${k}"` : "disabled"} title="${h(ten)}" aria-label="${t} ngày ${dmy(d)}: ${h(ten) || "chưa có ai"}">${n || "+"}</button></td>`; }).join("")}<td class="tg" colspan="${q.xem ? 3 : 2}"></td></tr>`;
  return `<p class="lgh">Bấm ô Sáng, Chiều, Tăng ca của một ngày để chọn nhiều người một lúc. Bấm ô của từng người ở dưới để sửa riêng. Ai không có dấu là đi làm đủ.</p>
<div class="lgx"><table><thead><tr><th scope="col">Tháng ${my2(S.ym)}</th>${days.map((d) => `<th scope="col" class="${cl(d)}">${+d.slice(8)}<small>${THU[thu(d)]}</small></th>`).join("")}<th scope="col" class="tg">Ngày nghỉ</th><th scope="col" class="tg">Tăng ca</th>${q.xem ? '<th scope="col" class="tg">Tiền tăng ca</th>' : ""}</tr></thead><tbody>${hang("s", "Nghỉ sáng")}${hang("c", "Nghỉ chiều")}${hang("t", "Tăng ca")}
${L.map((e) => { let off = 0, ot = 0; const c = days.map((d) => { if (!lgOn(e, d)) return '<td class="k"></td>'; const a = at(d), s = a.s?.[e.id], b = a.c?.[e.id], t = +a.t?.[e.id] || 0; off += (s ? 0.5 : 0) + (b ? 0.5 : 0); ot += t; const chu = s && b ? "Cả ngày" : s ? "Sáng" : b ? "Chiều" : ""; return `<td class="${cl(d)}"><button type="button" ${cham() ? `data-lg="ng" data-d="${d}" data-e="${h(e.id)}"` : "disabled"} aria-label="${h(e.name)} ngày ${dmy(d)}: ${[chu && "nghỉ " + chu.toLowerCase(), t && "tăng ca " + t].filter(Boolean).join(", ") || "đi làm đủ"}">${chu ? `<i class="n">${chu}</i>` : ""}${t ? `<i class="t">+${t}</i>` : ""}</button></td>`; }).join(""); return `<tr><th scope="row">${h(e.name)}</th>${c}<td class="tg"><b>${le(off)}</b></td><td class="tg"><b>${ot}</b></td>${q.xem ? `<td class="tg">${tien(lgMonth(D, e.id, S.ym).otm)}</td>` : ""}</tr>`; }).join("")}</tbody></table></div>
${q.xem ? '<div class="lgb" style="margin-top:12px"><button type="button" class="btn g s" data-lg="excel">Excel bảng lương</button></div>' : ""}`;
}
// Khung chọn: một ngày nhiều người (k), hoặc một người một ngày (e)
function pop(o) { POP = o; dong(); const w = document.createElement("div"); w.id = "lgpop"; w.innerHTML = '<div role="dialog" aria-modal="true"></div>'; document.body.append(w); vePop(); $("button,input", w)?.focus({ preventScroll: true }); }
const dong = () => $("#lgpop")?.remove();
const sl = (i, n) => `<span class="sl"><button type="button" data-lp="-" data-i="${h(i)}" aria-label="Bớt">−</button><b>${n}</b><button type="button" data-lp="+" data-i="${h(i)}" aria-label="Thêm">+</button></span>`;
function vePop() {
  const b = $("#lgpop>div"), o = POP; if (!b || !o) return; const top = b.scrollTop, D = DB();
  if (o.k) {
    const L = lgEmps(D, S.br).filter((e) => lgOn(e, o.d)), all = L.length && L.every((e) => o.v[e.id]);
    b.innerHTML = `<h3>${BUOI[o.k]}, ${THU[thu(o.d)]} ${dmy(o.d)}</h3><p>${o.k === "t" ? "Chọn người tăng ca, bấm + nếu tăng ca nhiều lần trong ngày." : "Chọn những người nghỉ buổi này."}</p><div class="d"><label><input type="checkbox" data-lp="all"${all ? " checked" : ""}><b>Tất cả ${L.length} người</b></label></div>${L.map((e) => `<div class="d"><label><input type="checkbox" data-lp="1" data-i="${h(e.id)}"${o.v[e.id] ? " checked" : ""}>${h(e.name)}</label>${o.k === "t" && o.v[e.id] ? sl(e.id, o.v[e.id]) : ""}</div>`).join("")}<div class="cuoi"><button type="button" class="btn" data-lp="ok">Xác nhận</button><button type="button" class="btn g" data-lp="x">Thôi</button></div>`;
  } else b.innerHTML = `<h3>${h(D.emps[o.e]?.name)}, ${THU[thu(o.d)]} ${dmy(o.d)}</h3>${[["", "Đi làm đủ"], ["s", "Nghỉ buổi sáng"], ["c", "Nghỉ buổi chiều"], ["sc", "Nghỉ cả ngày"]].map(([k, t]) => `<div class="d"><label><input type="radio" name="lgn" data-lp="n" value="${k}"${o.n === k ? " checked" : ""}>${t}</label></div>`).join("")}<div class="d"><label>Tăng ca, số lần</label>${sl("", o.t)}</div><div class="cuoi"><button type="button" class="btn" data-lp="ok">Xác nhận</button><button type="button" class="btn g" data-lp="x">Thôi</button></div>`;
  b.scrollTop = top;
}
async function okPop() {
  const o = POP, a = DB().attend[lgKey(S.br, o.d)] || {}, ch = [];
  if (o.k) for (const e of lgEmps(DB(), S.br)) { const v = +o.v[e.id] || 0, cu = +o.v0[e.id] || 0; if (v !== cu) ch.push({ e: e.id, k: o.k, v }); } // chỉ gửi người mình vừa đổi
  else { for (const k of ["s", "c"]) { const v = o.n.includes(k) ? 1 : 0; if (v !== (a[k]?.[o.e] ? 1 : 0)) ch.push({ e: o.e, k, v }); } if (o.t !== (+a.t?.[o.e] || 0)) ch.push({ e: o.e, k: "t", v: o.t }); }
  dong(); POP = null; if (ch.length) await api({ a: "mark", br: S.br, day: o.d, ch }, "Đã chấm công ngày " + dmy(o.d));
}

/* ---------- hôm nay: chỉ xem ---------- */
const KEY = () => "kplgx:" + (g(() => A().me, "") || ""), xemLuc = () => g(() => +localStorage.getItem(KEY()) || 0, 0);
const nayAll = () => { const D = DB(); return noi().map((b) => ({ br: b, ...lgToday(D, b, homnay()) })); };
const moi = () => (duoc() ? nayAll().reduce((a, x) => a + (x.at > xemLuc() ? new Set([...x.nghi, ...x.tang].map((y) => y.id)).size : 0), 0) : 0);
const tom = () => { const L = nayAll(), n = L.reduce((a, x) => a + x.nghi.length, 0), t = L.reduce((a, x) => a + x.tang.length, 0); return [[n && n + " người nghỉ", t && t + " người tăng ca"].filter(Boolean).join(" · "), Math.max(0, ...L.map((x) => (x.nghi.length + x.tang.length ? x.at : 0)))]; };
function homNay() {
  if (!duoc()) return toast("Bạn chưa được cấp quyền Chấm công"); const L = nayAll(), nhieu = L.length > 1, K = { d: "Nghỉ cả ngày", s: "Nghỉ sáng", c: "Nghỉ chiều" }; g(() => localStorage.setItem(KEY(), String(Math.max(Date.now(), ...L.map((x) => x.at)))));
  const dong1 = (n, t) => `<div class="d"><b>${h(n)}</b><span>${t}</span></div>`, co = L.filter((x) => x.nghi.length + x.tang.length);
  lui(); A().sheet(`<div id="lgnay"><h2 style="margin:0 0 4px">Chấm công hôm nay</h2><p class="hint" style="margin:0 0 8px">${THU[thu(homnay())]} ${dmy(homnay())}. Ai không có tên là đi làm đủ.</p>${co.map((x) => `${nhieu ? `<h3>${h(tenNoi(x.br))}</h3>` : ""}${x.nghi.map((y) => dong1(y.name, K[y.k])).join("")}${x.tang.map((y) => dong1(y.name, `Tăng ca ${y.n} lần`)).join("")}`).join("") || '<div class="empty">Hôm nay chưa có ai nghỉ hoặc tăng ca.</div>'}
<div class="row" style="margin-top:16px;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-lgmo="${h(xem())}" data-t="cong">Mở bảng chấm công</button>${thay().xem ? '<button type="button" class="btn g" data-lgmo="' + h(xem()) + '" data-t="luong">Lương nhân viên</button>' : ""}<button type="button" class="btn g" data-lgdong>Đóng</button></div></div>`);
  $("#sh").onclick = null; touch();
}

/* ---------- Excel ---------- */
function excel() {
  const D = DB(), L = lgEmps(D, S.br), M = L.map((e) => [e, lgMonth(D, e.id, S.ym)]), T = `tháng ${my2(S.ym)}`, C = g(() => A().chiPhi(S.br, S.ym)) || Object.entries(D.capital).filter(([, x]) => x && x.status !== "deleted" && x.kind === "exp" && (g(() => window.kpCn.capBr(x)) ?? (x.br || "")) === S.br && lgDay(x.at).slice(0, 7) === S.ym).sort((a, b) => a[1].at - b[1].at);
  const tt = (r) => (r.lech ? (r.sai > 0 ? "Trả thiếu, cộng tháng sau" : "Trả dư, trừ tháng sau") : { cho: "Chưa trả", xong: "Đã trả", cu: "Đã trả", none: "" }[r.st]), tong = (R) => [...R, ["TỔNG", ...R[0].slice(1).map((_, i) => (R.slice(1).every((x) => typeof x[i + 1] === "number") ? R.slice(1).reduce((a, x) => a + x[i + 1], 0) : ""))]];
  const luong = [["Nhân viên", "Lương tháng", "Ngày công", "Ngày trong biên chế", "Ngày nghỉ", "Ngày được tính lương", "Tiền trừ nghỉ", "Số lần tăng ca", "Tiền tăng ca", "Tổng lương", "Ứng đã trừ", "Kỳ trước chuyển sang (dư là số âm)", "Tiền đã trả", "Ứng chưa trừ", "Còn lại", "Trạng thái", "Ngày trả"], ...M.filter(([, r]) => r.st !== "none" || r.lam).map(([e, r]) => { const P = r.pays; return [e.name, r.base, r.wd, r.lam, r.off, Math.max(0, r.lam < r.dim ? r.lam - r.off : r.wd - r.off), Math.min(r.truNghi, r.theoNgay), r.ot, r.otm, r.cu ? r.da : r.tong, P.reduce((a, x) => a + x.ung, 0), (P.length ? -P.reduce((a, x) => a + x.trud, 0) : -r.du) || 0, P.reduce((a, x) => a + x.amount, 0), r.ung, r.pays.length ? r.sai : r.hien, tt(r), P.map((x) => ngay(x.paidAt)).join(", ")]; })];
  const nv = [["Nhân viên", "Nơi làm", "Lương tháng", "Bắt đầu", "Nghỉ việc", "Tình trạng", "Giá tăng ca", "Các tháng đã qua chưa trả"], ...L.map((e) => [e.name, tenNoi(e.br), +lgVal(e.base, S.ym) || 0, dmy(e.per.at(-1).s), dmy(e.per.at(-1).e), daNghi(e) ? "Đã nghỉ làm" : "Đang làm", lgOtv(D, e, homnay()), lgNo(D, e.id, Date.now()).reduce((a, r) => a + Math.max(0, r.con), 0)])];
  const days = lgDays(S.ym), cong = [["Nhân viên", ...days.map((d) => +d.slice(8)), "Ngày nghỉ", "Tăng ca"], ...M.filter(([, r]) => r.lam).map(([e, r]) => [e.name, ...days.map((d) => { if (!lgOn(e, d)) return "–"; const a = D.attend[lgKey(e.br, d)] || {}, s = a.s?.[e.id], c = a.c?.[e.id], t = +a.t?.[e.id] || 0; return [s && c ? "Nghỉ" : s ? "Nghỉ sáng" : c ? "Nghỉ chiều" : "", t ? "TC " + t : ""].filter(Boolean).join(", "); }), r.off, r.ot])];
  const cp = [["Ngày", "Hạng mục", "Số tiền", "Hình thức", "Trạng thái", "Ngày trả", "Ghi chú"], ...C.map(([, x]) => [ngay(x.at), x.cat || "", +x.amount || 0, x.method === "transfer" ? "Chuyển khoản" : "Tiền mặt", x.paid === false ? "Chưa trả" : "Đã trả", x.paid === false ? "" : ngay(x.paidAt || x.at), x.note || ""])];
  if (cp.length > 1) cp.push(["TỔNG", "", C.reduce((a, [, x]) => a + (+x.amount || 0), 0)]);
  const sheets = [{ name: "Bảng lương", rows: luong.length > 1 ? tong(luong) : luong }, { name: "Nhân viên", rows: nv }, { name: "Chấm công", rows: cong }, { name: "Chi phí trong tháng", rows: cp }], title = `Bảng lương ${tenNoi(S.br)} ${T}`;
  window.kpLg.cuoi = { title, sheets }; return window.KPXE?.exXlsx(title, sheets);
}

/* ---------- bấm ---------- */
const giu = (i) => { const n = soGo(i.value); i.value = n ? so(n) : ""; }, v = (s) => $("#kplgw " + s)?.value ?? "", cach = () => $("#kplgw input[name=lgm]:checked")?.value || "cash", mode = () => $("#kplgw input[name=lgmode]:checked")?.value || "now";
async function ok(k, id) {
  const D = DB();
  if (k === "wd") return api({ a: "wd", ym: S.ym, v: soGo(v("#lgwd")) }, "Đã lưu ngày công");
  if (k === "ot") return v("#lgot").trim() === "" ? toast("Nhập giá tăng ca") : api({ a: "ot", ym: S.ym, v: soGo(v("#lgot")), mode: mode() }, "Đã đổi giá tăng ca, tiền tăng ca đã tính lại");
  if (k === "ote") return api({ a: "ot", emp: id, ym: S.ym, v: v("#lgot").trim() === "" ? null : soGo(v("#lgot")), mode: mode() }, "Đã lưu giá tăng ca riêng");
  if (k === "pay") return api({ a: "pay", emp: id, ym: S.ym, id: S.p.rid, want: lgMonth(D, id, S.ym).tra, method: cach(), day: v("#lgday"), note: v("#lgnote") }, `Đã trả lương ${D.emps[id].name}`);
  if (k === "adv") return soGo(v("#lgamt")) ? api({ a: "adv", emp: id, id: S.p.rid, amount: soGo(v("#lgamt")), method: cach(), day: v("#lgday") }, `Đã ghi ứng lương ${D.emps[id].name}`) : toast("Nhập số tiền ứng");
  if (k === "off") { const t = canTra(D, id, v("#lgday")); return api({ a: "off", emp: id, day: v("#lgday"), ...(t.L.length ? { pay: 1, want: t.t, method: cach() } : {}) }, `${D.emps[id].name} đã nghỉ làm từ sau ngày ${dmy(v("#lgday"))}`); }
  if (k === "back") return api({ a: "back", emp: id, day: v("#lgback") }, `${D.emps[id].name} đi làm lại`);
  if (k === "edit") return api({ a: "edit", emp: id, name: v("#lgn2"), start: v("#lgs2"), ym: S.ym, ...(soGo(v("#lgb2")) ? { base: soGo(v("#lgb2")) } : {}) }, "Đã lưu thông tin");
}
document.addEventListener("click", async (e) => {
  const m = e.target.closest?.("[data-lgmo]");
  if (m) {
    e.preventDefault(); e.stopImmediatePropagation(); const F = window.KPULA; if ($("#exmw") && F?.EXS?.rows.some((x) => +x.amt > 0) && !(await A().ask("Các số chi phí đang điền chưa lưu sẽ mất.", "Mở Lương nhân viên", "Bỏ các số đang điền?"))) return;
    if (F) F.dirty = false; return mo(m.dataset.lgmo, m.dataset.t, m.dataset.m);
  }
  if (e.target.closest?.("[data-lgdong]")) { A().close(); return; }
  if (e.target.id === "lgpop") { dong(); POP = null; return; }
  const p = e.target.closest?.("#lgpop button[data-lp]");
  if (p) { const o = POP, k = p.dataset.lp, i = p.dataset.i; if (k === "x") { dong(); POP = null; } else if (k === "ok") okPop(); else { const d = k === "+" ? 1 : -1; if (o.k) { o.v[i] = Math.min(9, Math.max(0, (o.v[i] || 0) + d)); } else o.t = Math.min(9, Math.max(0, o.t + d)); vePop(); } return; }
  const b = e.target.closest?.("#kplgw [data-lg]"); if (!b || !S || b.disabled) return; e.stopPropagation(); const d = b.dataset, id = b.closest("[data-e]")?.dataset.e;
  switch (d.lg) {
    case "dong": return A().close();
    case "tab": S.tab = d.v; S.p = null; ve(); return S.tab === "cong" && cuon();
    case "thang": S.ym = S.ym.slice(0, 5) + String(d.v).padStart(2, "0"); S.p = null; ve(); return S.tab === "cong" && cuon();
    case "toi": S.ym = d.v; S.p = null; return ve();
    case "nghi": S.nghi = !S.nghi; return ve();
    case "mo": S.p = S.p?.k === d.k && S.p?.id === id ? null : { k: d.k, id, rid: rid() }; ve(); return void $("#kplgw .lgp input:not([type=radio]):not([type=date])")?.focus({ preventScroll: true });
    case "thoi": S.p = null; return ve();
    case "ok": return ok(d.k, id);
    case "them": { const n = v("#lgten").trim(), l = soGo(v("#lgbase")); if (!n) return toast("Ghi tên nhân viên"); if (!l) return toast("Nhập lương tháng"); if (await api({ a: "add", br: S.br, name: n, base: l, start: v("#lgbd") }, `Đã thêm ${n}`)) { S.moi = null; ve(); } return; }
    case "huy": { const x = raw("capital")[d.v]; if (await A().ask(`Hủy lần trả <b>${tien(x?.amount)}</b> cho <b>${h(x?.emp)}</b>? Tiền về lại quỹ, tháng này thành chưa trả.`, "Hủy lần trả", "Hủy lần trả lương?")) api({ a: "unpay", cap: d.v }, "Đã hủy lần trả"); return; }
    case "cu": return api({ a: "cu", cap: d.v }, "Đã chuyển sang lương tháng " + my2(lgYm(S.ym, -1)));
    case "xoa": { const n = raw("emps")[id]?.name; if (await A().ask(`Xóa <b>${h(n)}</b> khỏi danh sách lương?`, "Xóa", "Xóa nhân viên?")) api({ a: "del", emp: id }, "Đã xóa " + n); return; }
    case "phieu": return window.KPLG?.invDoc(d.v);
    case "excel": return excel();
    case "o": { const o = { ...(raw("attend")[lgKey(S.br, d.d)]?.[d.k] || {}) }; return pop({ d: d.d, k: d.k, v: o, v0: { ...o } }); }
    case "ng": { const a = raw("attend")[lgKey(S.br, d.d)] || {}; return pop({ d: d.d, e: d.e, n: (a.s?.[d.e] ? "s" : "") + (a.c?.[d.e] ? "c" : ""), t: +a.t?.[d.e] || 0 }); }
  }
}, true);
document.addEventListener("change", (e) => {
  const t = e.target, k = t?.dataset?.lp;
  if (k && POP) { if (k === "all") for (const x of lgEmps(DB(), S.br)) { if (lgOn(x, POP.d)) POP.v[x.id] = t.checked ? POP.v[x.id] || 1 : 0; } else if (k === "1") POP.v[t.dataset.i] = t.checked ? 1 : 0; else if (k === "n") POP.n = t.value; return vePop(); }
  if (!S || !t?.closest?.("#kplgw")) return;
  if (t.dataset.lgc === "br") { S.br = t.value; S.p = null; ve(); } else if (t.dataset.lgc === "nam") { S.ym = t.value + S.ym.slice(4); S.p = null; ve(); }
  else if (t.id === "lgday" && S.p?.k === "off" && t.value) { S.p.day = t.value; ve(); }
}, true);
document.addEventListener("input", (e) => { if (e.target?.dataset && "tien" in e.target.dataset && e.target.closest("#kplgw")) giu(e.target); }, true);
document.addEventListener("toggle", (e) => { const i = e.target?.closest?.("#kplgw .lge")?.dataset.e; if (i && S) (S.ls ||= new Set())[e.target.open ? "add" : "delete"](i); }, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && POP) { e.stopPropagation(); dong(); POP = null; } }, true);

/* ---------- nút Trang chủ, dữ liệu từ máy khác ---------- */
function touch() {
  const x = duoc(), n = x ? moi() : 0, b0 = $("#glg"); if (b0 && b0.hidden === x) b0.hidden = !x;
  if (x) for (const b of [b0, $("[data-cnlg]")]) if (b) dan(b, n);
  const k = x ? n + tom().join() : "-"; if (k !== nhoK) { nhoK = k; g(() => window.kpGd.veKho()); } // dòng Chấm công ở Trang chủ giao diện mới
}
let nhoK = "";
function dan(b, n) {
  let e = $("em", b); if (n) { if (!e) { e = document.createElement("em"); e.className = "lgem"; b.append(e); } if (e.textContent !== String(n)) e.textContent = n; } else e?.remove();
}
document.head.insertAdjacentHTML("beforeend", "<style>#glg,[data-cnlg]{position:relative}.lgem{font-style:normal;font-size:13px;font-weight:700;line-height:22px;min-width:22px;padding:0 6px;border-radius:11px;background:#b3261e;color:#fff;text-align:center;margin-left:6px}#hgo>#glg .lgem{position:absolute;top:6px;right:6px}</style>");
setInterval(() => { // máy khác vừa ghi: vẽ lại, trừ lúc đang gõ dở
  touch(); nhacLai(); if (busy || !open() || van() === dau) return; const a = document.activeElement; if (a?.closest?.("#kplgw") && /INPUT/.test(a.tagName) && a.value) return; ve();
}, 700);
document.addEventListener("click", (e) => { if (e.target.closest?.("#glg")) homNay(); });

/* ---------- dòng nhắc ở báo cáo (CR-087): tháng trả đủ lương cho mọi người trong bảng thì báo cáo mới chốt ---------- */
function nhacChu(f, t, brs) {
  if (!thay().xem) return ""; const L = lgChua(DB(), brs, f, t, Date.now()); if (!L.length) return ""; const x = L[0], nhieu = noi().length > 1;
  return `Lương tháng ${L.slice(0, 6).map((y) => my2(y.ym)).join(", ")}${L.length > 6 ? ` và ${L.length - 6} tháng khác` : ""} chưa thanh toán gọn! <span>Còn ${L.length > 1 ? "có người" : x.n + " người"} chưa trả${L.length === 1 && nhieu ? " ở " + x.br.map((b) => h(tenNoi(b))).join(", ") : ""}, lãi đang là số tạm tính.</span> <button type="button" class="nopdf" data-lgmo="${h(x.br[0])}" data-t="luong" data-m="${x.ym}">Mở bảng lương</button>`;
}
const nhac = (f, t, brs) => { const c = nhacChu(f, t, brs); return `<div class="lgnhac"${c ? "" : " hidden"} data-f="${f}" data-to="${t}" data-br="${h(brs ? JSON.stringify(brs) : "")}">${c}</div>`; };
function baoCao(f, t) { const e = $("#rkp"); if (!e) return; let w = $("#lgnbc"); if (!w) { w = document.createElement("div"); w.id = "lgnbc"; e.before(w); } w.innerHTML = nhac(f, t); }
const nhacO = (ym) => { const f = lgAt(ym + "-01") - 12 * 36e5; return thay().xem && lgChua(DB(), null, f, f, Date.now()).length ? '<small class="lgnho">chưa trả hết lương</small>' : ""; }; // một dòng ở bảng 12 tháng
let nhV = "";
function nhacLai() { // lương vừa trả, danh sách nhân viên về sau báo cáo: đổi lại dòng đang hiện
  const L = $$(".lgnhac"); if (!L.length) return void (nhV = ""); const v = van(); if (v === nhV) return; nhV = v;
  for (const e of L) { const d = e.dataset, c = nhacChu(+d.f, +d.to, d.br ? JSON.parse(d.br) : null); e.hidden = !c; e.innerHTML = c; }
}
document.head.insertAdjacentHTML("beforeend", "<style>.lgnho{display:block;color:var(--loi,#b3261e);font-size:13px;font-weight:600}.lgnhac{margin:8px 0;font-size:14px;line-height:1.5;font-weight:600;color:var(--loi,#b3261e)}.lgnhac[hidden]{display:none}.lgnhac span{font-weight:400}.gd .lgnhac button{min-height:44px}.lgnhac button{border:0;background:none;padding:8px 4px;margin:-8px 0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}</style>");

window.kpLg = {
  mo, homNay, moi, tom, duoc, thay, touch, canTra, nhac, nhacO, baoCao,
  nut: (i, br) => `<div class="exsal" data-exi="${i}"><button type="button" class="exsh" data-lgmo="${h(br || "")}"><span class="exn">👥 ${LG_CAT}<small>Mở bảng lương, chấm công, trả lương từng người</small></span><span class="exch">›</span></button></div>`,
  la: (x) => !!x?.eid && !x.adv && x.cat === LG_CAT, // khoản trả lương: sửa, hủy ở màn lương
  nutPhieu: (x) => (x?.eid && x.cat === LG_CAT && thay().xem ? `<button class="btn" data-lgmo="${h(x.br || "")}" data-t="luong" data-m="${h(x.salm || lgDay(x.at).slice(0, 7))}">Mở Lương nhân viên</button>` : ""),
  ai: (r) => { const x = (Array.isArray(r?.rows) ? r.rows : []).find((y) => y?.name && +y.base > 0 && !lgEmps(DB(), "").some((e) => lgNm(e.name) === lgNm(y.name))); mo("", "luong"); if (x && S) { S.moi = { name: String(x.name).slice(0, 60), base: Math.round(+x.base) }; ve(); } if (r?.rows?.length) toast("Đã mở bảng lương. Ngày nghỉ, tăng ca ghi ở thẻ Chấm công.", 5000); },
};
