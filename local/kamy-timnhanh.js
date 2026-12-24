/*
 * Tìm nhanh trong khung trò chuyện (CR-044, docs/spec/06 mục 6.8): gõ tên, mã hoặc việc cần làm ở "Hỏi AI", ở Bàn giao
 * thì hiện nút mở thẳng màn đó. Không dùng AI, không ghi dữ liệu. Luật khớp ở timnhanh.mjs (server ghép vào đầu file này).
 * Hàm của app lấy qua window.KPTN (HTML_FIXES.tim_nhanh), KPAPP, KPCNA. Mỗi nút kiểm lại quyền lúc bấm.
 * Loại dữ liệu mới thì thêm vào ents(); màn mới thì thêm vào screens().
 */
const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const $ = (s, r = document) => r.querySelector(s), A = () => window.KPAPP, N = () => window.KPTN, C = () => window.KPCNA;
const R = (k) => !!g(() => A().R(k), false), here = () => g(() => A().myBr(), "") || "", raw = (c) => g(() => window.kpRaw(c), {}) || {};
const live = (x) => x && x.status !== "deleted" && !x.deleted, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const STAGE = { cat: ["✂️", "Tổ cắt"], theu: ["🪡", "In, thêu"], may: ["🧵", "Nhà may"], giat: ["🫧", "Xưởng giặt"], ht: ["✨", "Hoàn thiện"] };

/* ---------- dữ liệu đã tạo, đúng quyền người đang dùng ---------- */
let ACC = [], accAt = 0;
function staff() { // danh sách tài khoản chỉ Admin, Chủ shop lấy được; tải nền, lần gõ sau là có
  if (!window.kpStaff || !g(() => A().admin, false) || here()) return [];
  if (Date.now() - accAt > 60000) { accAt = Date.now(); fetch("/api/accounts").then((r) => (r.ok ? r.json() : null)).then((b) => { if (b?.items) { ACC = b.items; IX = null; redraw(); } }).catch(() => {}); }
  return ACC;
}
function ents() {
  const L = [], br = here(), add = (k, id, ic, sub, keys, o = {}) => L.push({ k: k + "|" + id, ic, sub, keys: keys.filter(Boolean).map(String), name: o.name || String(keys[0] || id), ...o });
  const cn = (k, n) => (n && n !== k ? `${k} ${n}` : String(k));
  for (const [c, p] of Object.entries(g(() => A().P, {}))) if (live(p)) add("p", c, "👕", p.stop ? "Mã hàng, đã dừng bán" : "Mã hàng", [p.code || c, p.name], { code: true, name: cn(p.code || c, p.name), hint: ["ma"], open: () => A().openProduct(c) });
  if (g(() => N().pv.partners, false)) for (const [id, p] of Object.entries(g(() => A().PA, {}))) if (live(p) && p.name) {
    const sup = p.kind === "supplier", at = br || p.branch || "", pl = p.branch && !br ? g(() => A().BRS[p.branch].name, "") : "";
    add("k", id, sup ? "🏭" : "👤", (sup ? "Nhà cung cấp" : "Khách hàng") + (pl ? " · " + pl : ""), [p.name, p.phone], { hint: sup ? ["ncc"] : ["khach"], debt: "Công nợ " + (sup ? "nhà cung cấp" : "khách hàng") + (pl ? " · " + pl : ""), open: (no) => (at && !sup ? N().brPartner(at, id) : N().openPartner(id, no ? "tien" : "")) });
  }
  if (br) return L; // tài khoản chi nhánh: các loại dưới đây thuộc cửa hàng chính
  if (R("m_view")) for (const [id, u] of Object.entries(g(() => A().MU, {}))) if (live(u) && u.name) { const [ic, t] = STAGE[u.stage] || ["🏭", "Xưởng"]; add("u", id, ic, t, [u.name, u.phone], { hint: [u.stage], all: true, debt: "Công nợ, tiền công " + t.toLowerCase(), open: (no) => (no ? N().debtUnit(id) : N().mUnitView(id)) }); }
  const fab = g(() => N().fabCan(), false), inv = R("i_view") || R("i_edit");
  if (fab) for (const [id, m] of Object.entries(g(() => A().MATS, {}))) if (live(m)) add("m", id, m.fab ? "🧵" : "🔩", m.fab ? "Mã vải" : "Nguyên vật liệu", [m.code || id, m.name], { code: true, name: cn(m.code || id, m.name), hint: [m.fab ? "vai" : "nvl"], open: () => (m.fab ? N().fabView(id) : N().matView(id)) });
  if (inv) for (const [id, s] of Object.entries(g(() => A().MSUP, {}))) if (live(s) && s.name) add("s", id, "🏭", "Nhà cung cấp vải, NVL", [s.name, s.phone], { hint: ["ncc"], debt: "Công nợ nhà cung cấp vải, NVL", open: () => N().supView(id) });
  if (g(() => N().brOK(), false)) for (const [id, b] of Object.entries(g(() => A().BRS, {}))) if (live(b) && b.name) add("b", id, "🏬", "Chi nhánh", [b.name], { hint: ["cn"], all: true, open: () => { g(() => { C().BRT = "stock"; }); C().brView(id); } });
  if (R("k_view") || R("i_view")) for (const [id, x] of Object.entries(raw("carriers"))) if (live(x) && x.name) add("v", id, "🚚", "Đơn vị vận chuyển", [x.name, x.phone], { hint: ["vc"], debt: "Công nợ vận chuyển", open: () => window.kpVc.view(id) });
  for (const x of staff()) add("n", x.uid, "🧑‍💼", "Nhân viên", [x.name, x.user], { hint: ["nv"], open: () => openStaff(x.uid) });
  return L;
}
async function openStaff(uid) { N().show("nhanvien"); for (let i = 0; i < 40; i++) { const b = document.querySelector(`#v-nhanvien [data-kpu="${CSS.escape(uid)}"]`); if (b) return b.click(); await wait(150); } }
// Phiếu theo số thứ tự app đang hiện (#12); mỗi loại phiếu đếm riêng nên ra đủ các loại trùng số
function slips(text) {
  const L = [], no = slipNos(text); if (!no.length) return L;
  const br = here(), T = [["o", "🧾", "MV", br || !g(() => N().pv.orders || N().full, false), (x) => (g(() => A().TYPES[x.type], "") || "Đơn hàng"), (id) => N().viewOrder(id)], ["c", "✂️", "CO", br || !R("m_view"), () => "Phiếu cắt hàng", (id) => A().coView(id)],
    ["i", "📋", "PK", br || !(R("s_pick") || R("s_out")), () => "Phiếu sắp hàng", (id) => N().viewPick({ id })], ["d", "🏬", "BM", !g(() => N().brOK() && (R("o_view") || R("s_out")), false), (x) => `${g(() => A().BRTY[x.type], "") || "Phiếu"} · ${g(() => A().BRS[x.br].name, "Chi nhánh")}`, (id) => A().brDoc(id)]];
  for (const n of no) for (const [k, ic, arr, off, sub, open] of T) if (!off) for (const x of g(() => N()[arr], []) || []) if ((!br || x.br === br) && live(x) && x.type !== "adj" && A().ono(x.id) === "#" + n) L.push({ k: k + "|" + x.id, ic, name: "Phiếu #" + n, sub: sub(x), open: () => open(x.id) });
  return L;
}

/* ---------- màn hình, tính năng ---------- */
const btn = (s) => { const b = $(s); return !!b && !b.hidden; }; // ô ở trang chủ: app đã tự ẩn theo quyền
function screens() {
  const L = [], br = here(), add = (k, ic, name, ph, ok, open) => { if (g(ok, false)) L.push({ k: "f|" + k, ic, name, sub: "Mở màn", ph: [name, ...ph], open }); };
  const chung = () => {
    add("hd", "📖", "Hướng dẫn sử dụng", ["hướng dẫn", "cách dùng"], () => true, () => N().openGuide());
    add("cd", "⚙️", "Cài đặt", ["cỡ chữ", "đổi màu", "tên shop", "mật mã", "sao lưu"], () => true, () => N().openSettings());
    add("tb", "🔔", "Lịch sử thông báo", ["thông báo"], () => !br, () => N().ntHist());
  };
  if (br) { // đúng các ô và menu mà màn chi nhánh đang cho người này thấy
    const w = document.createElement("div"); w.innerHTML = g(() => window.kpCn.nav("stock", br), "");
    const PH = { stock: ["tồn kho", "kho hàng"], cust: ["khách hàng", "khách", "công nợ", "khách nợ"], slips: ["đơn hàng", "phiếu"], pay: ["thanh toán", "thu tiền", "thu chi"], cost: ["chi phí", "lương", "lương nhân viên"], rep: ["báo cáo", "doanh thu"], chat: ["bàn giao", "tin nhắn"] };
    w.querySelectorAll("[data-brt]").forEach((b) => { const t = b.dataset.brt; add("t-" + t, { stock: "👕", cust: "👤", slips: "🧾", pay: "💳", cost: "💰", rep: "📊", chat: "💬" }[t] || "🏬", b.querySelector("span")?.textContent || t, PH[t] || [], () => true, () => { C().BRT = t; C().brView(br); }); });
    const AP = { out: ["bán hàng", "bán"], ret: ["khách trả", "trả hàng"], in: ["nhận hàng"], back: ["trả về kho"], pick: ["phiếu sắp hàng", "sắp hàng"], xin: ["nhập khác"], xout: ["xuất khác"], wsh: ["gửi lại xưởng"], buy: ["nhập hàng"] };
    for (const [t, l] of g(() => N().brAct(br), [])) { const m = String(l).match(/^(\P{L}*)(.*)$/u); add("a-" + t, m[1].trim() || "🧾", m[2], AP[t] || [], () => true, () => A().brNew(t, br)); }
    chung(); return L;
  }
  g(() => N().hgoUpd());
  const ty = (t) => () => N().canType(t), slip = (t) => () => { N().show("phieu"); N().setType(t); }, go = (r) => () => N().exGo(r, async (v) => { if (v) N().show(v); return true; }), tap = (s) => () => { N().show("kho"); $(s).click(); };
  const inv = () => R("i_view") || R("i_edit"), db = (x) => () => N().dbList(x), vw = (v) => () => N().viewOk(v), kv = () => N().pv.partners;
  add("ban", "🛒", "Bán hàng", ["xuất bán", "lên đơn"], ty("out"), slip("out")); add("nhap", "📥", "Nhập hàng", ["nhập kho"], ty("in"), slip("in"));
  add("tra", "↩️", "Khách trả hàng", ["khách trả", "đổi trả"], ty("ret"), slip("ret")); add("trancc", "📤", "Trả hàng nhà cung cấp", ["trả hàng ncc", "trả ncc"], ty("rets"), slip("rets"));
  add("sap", "📋", "Phiếu sắp hàng", ["sắp hàng", "soạn hàng"], ty("pick"), slip("pick")); add("tl", "🏷️", "Bán thanh lý", ["thanh lý"], () => btn("#gtl"), tap("#gtl"));
  add("ton", "👕", "Hàng tồn kho", ["tồn kho", "kho hàng", "hàng tồn", "mã hàng"], () => true, () => { N().show("kho"); $("#tjump")?.click(); }); add("mamoi", "➕", "Tạo mã hàng mới", ["tạo mã hàng", "tạo mã", "thêm mã"], () => btn("#knew"), tap("#knew"));
  add("khach", "👤", "Khách hàng, nhà cung cấp", ["khách hàng", "khách", "danh bạ", "ncc", "nhà cung cấp"], vw("khach"), () => N().show("khach")); add("don", "🧾", "Đơn hàng", ["đơn", "lịch sử đơn"], vw("don"), () => N().show("don"));
  add("tien", "💳", "Thanh toán", ["thu chi", "lịch sử thanh toán", "chuyển khoản", "chứng từ"], vw("tien"), () => N().show("tien")); add("bc", "📊", "Báo cáo", ["doanh thu", "lợi nhuận", "lãi lỗ", "bán chạy"], vw("baocao"), () => N().show("baocao"));
  add("bccat", "✂️", "Báo cáo cắt vải", ["hao hụt vải", "vải thừa"], vw("baocao"), go({ what: "fcut" })); add("ks", "📒", "Kết sổ cuối ngày", ["kết sổ", "chốt sổ", "đếm tiền"], () => btn("#gks"), tap("#gks"));
  add("bg", "💬", "Bàn giao", ["tin nhắn", "nhắn tin"], vw("chat"), () => N().show("chat")); add("nv", "🧑‍💼", "Nhân viên", ["phân quyền", "tài khoản"], () => A().admin, () => N().show("nhanvien"));
  add("no1", "💵", "Khách đang nợ", ["công nợ khách", "công nợ khách hàng", "khách nợ", "công nợ", "ai đang nợ", "thu nợ"], kv, db("customer")); add("no2", "💵", "Công nợ nhà cung cấp hàng", ["công nợ nhà cung cấp", "công nợ ncc", "nợ ncc", "công nợ"], kv, db("supplier"));
  add("no3", "💵", "Công nợ nhà cung cấp vải", ["công nợ vải", "nợ vải", "công nợ ncc vải", "công nợ"], () => kv() && inv(), db("fab")); add("no4", "💵", "Công nợ nhà cung cấp phụ liệu", ["công nợ nvl", "công nợ phụ liệu", "công nợ"], () => kv() && inv(), db("npl"));
  add("no5", "💵", "Công nợ tiền công gia công", ["công nợ nhà may", "công nợ xưởng", "tiền công", "nợ tiền công", "công nợ gia công", "công nợ"], () => kv() && R("m_view"), db("gc")); add("no6", "💵", "Khách chi nhánh đang nợ", ["công nợ chi nhánh"], () => kv() && N().brOK() && Object.values(A().BRS).some(live), db("brc"));
  add("sx", "🏭", "Khu vực sản xuất", ["sản xuất", "xưởng"], ty("prod"), go({ what: "prod" }));
  for (const [st, ph] of [["cat", ["cắt hàng", "báo cắt", "kho cắt"]], ["theu", ["in thêu", "in", "thêu"]], ["may", ["nhà may", "xưởng may"]], ["giat", ["giặt", "xưởng giặt"]], ["ht", ["hoàn thiện"]]]) add("sx-" + st, STAGE[st][0], g(() => A().STG[st], STAGE[st][1]), ph, ty("prod"), go({ what: "stage", stage: st }));
  add("pcat", "✂️", "Phiếu cắt hàng", ["phiếu cắt", "chờ cắt"], () => R("m_view"), go({ what: "cut_orders" }));
  add("vai", "🧵", "Vải", ["tồn vải", "kho vải", "cây vải"], () => N().fabCan(), () => N().fabHub("ton")); add("nvai", "🧵", "Nhập vải", ["mua vải"], () => N().fabCan() && R("f_edit"), () => N().fabForm(null));
  add("kkvai", "📏", "Kiểm kê vải", ["kiểm vải"], () => N().fabCan() && R("f_edit"), () => N().fabCount()); add("xvai", "📤", "Trả vải, bán vải", ["trả vải", "bán vải", "xuất vải"], () => N().fabCan() && R("f_edit"), () => N().fabXOut());
  add("nvl", "🔩", "Nguyên vật liệu", ["nvl", "phụ liệu", "nguyên phụ liệu"], inv, go({ what: "nvl" })); add("nnvl", "🔩", "Nhập NVL", ["nhập nguyên vật liệu", "nhập phụ liệu", "mua nvl", "mua nguyên vật liệu"], () => btn("#gnvl"), tap("#gnvl"));
  add("ncc2", "🏭", "Nhà cung cấp vải, NVL", ["ncc vải", "ncc nvl", "nhà cung cấp vải", "nhà cung cấp nvl"], inv, go({ what: "sup" })); add("gv", "🧮", "Giá thành, giá vốn", ["giá thành", "giá vốn"], inv, go({ what: "cost" }));
  add("cp", "💰", "Chi phí, vốn", ["chi phí", "góp vốn", "tồn quỹ", "rút tiền", "vốn"], inv, go({ what: "capital" })); add("luong", "💵", "Lương nhân viên", ["lương", "trả lương", "bảng lương"], () => R("i_edit"), () => N().salAI({}));
  add("tq", "📊", "Tổng quan kinh doanh", ["tổng quan", "vốn thực tế", "tài sản"], () => btn("#tov"), tap("#tov")); add("cn", "🏬", "Chi nhánh cửa hàng", ["chi nhánh", "chuyển hàng chi nhánh"], () => btn("#gbr"), tap("#gbr"));
  add("vc", "🚚", "Đơn vị vận chuyển", ["vận chuyển", "nhà xe", "phí ship"], () => window.kpVc && kv(), () => window.kpVc.open());
  add("ph", "🗑️", "Phiếu đã hủy, xóa, sửa", ["phiếu đã hủy", "phiếu đã xóa", "phiếu đã sửa"], () => window.kpPhieu && (A().isOwn || A().admin), () => window.kpPhieu.open());
  chung(); return L;
}

/* ---------- tìm, vẽ ---------- */
let IX = null, ixAt = 0, MSG = new Map();
function index() { if (!IX || Date.now() - ixAt > 5000) { IX = build(ents(), screens()); ixAt = Date.now(); MSG = new Map(); } return IX; }
const item = (e, no) => ({ k: (no && e.debt ? "$" : "") + e.k, ic: e.ic, name: e.name, sub: no && e.debt ? e.debt : e.sub });
function look(text, typing) { // mã, tên trước, màn hình sau (theo ảnh mẫu của khách)
  if (!g(() => A().loaded, false)) return [];
  const r = find(index(), String(text || "").slice(0, 2000), typing), E = [...slips(text), ...r.ents];
  return [...E.slice(0, r.feats.length ? 5 : 8), ...r.feats.slice(0, 5), ...E.slice(r.feats.length ? 5 : 8, 60), ...r.feats.slice(5)].map((e) => item(e, r.debt));
}
const card = (x) => `<button type="button" class="kptn" data-kptn="${h(x.k)}" data-nopin><i aria-hidden="true">${h(x.ic)}</i><span><b>${h(x.name)}</b> <small>${h(x.sub)}</small></span><em aria-hidden="true">›</em></button>`;
const html = (L, max) => L.slice(0, max).map(card).join("") + (L.length > max ? `<button type="button" class="kptnm" data-kptnm data-nopin>Xem thêm ${L.length - max} mục</button><div hidden>${L.slice(max).map(card).join("")}</div>` : "");
const now = (k) => { const id = k.replace(/^\$/, ""); return /^[ocid]\|/.test(id) ? null : [...ents(), ...screens()].find((e) => e.k === id); };

async function open(k, src) {
  let e = now(k); // dựng lại theo quyền lúc này
  if (!e) { const no = src?.querySelector("b")?.textContent || ""; e = /^\$?[ocid]\|/.test(k) ? slips(no).find((x) => x.k === k) : null; }
  if (!e) return A().toast("Mục này không còn, hoặc bạn không còn quyền xem", 4000);
  const inp = [$("#cin"), $("#cnin")].filter((i) => i && i.value), keep = inp.map((i) => i.value); // tin đang viết dở vẫn giữ lại, không hỏi
  inp.forEach((i) => { i.value = ""; }); let ok; try { ok = await A().leaveOk("Tiếp tục"); } finally { inp.forEach((i, n) => { i.value = keep[n]; }); }
  if (!ok) return;
  if ($("#v-nhac.musov")) { window.musClose(false); await wait(450); } // app lùi lịch sử trình duyệt, đợi xong mới mở màn
  if ($("#ov.on")) A().close();
  BOX.forEach((b) => { b.last = null; b.el.hidden = true; });
  try { await e.open(k[0] === "$"); } catch (er) { console.error(er); A().toast("Chưa mở được mục này", 4000); }
}

const BOX = new Map(); // ô nhập → khung nút
const INP = { mci: 5, cin: 4, cnin: 4 };
function draw(id) {
  const i = document.getElementById(id); let b = BOX.get(id);
  if (!i || !i.offsetParent) { if (b) { b.last = null; b.el.hidden = true; } return; }
  if (!b || !b.el.isConnected) {
    const el = document.createElement("div"); el.className = "kptnl nopdf"; el.hidden = true; el.dataset.for = id;
    if (id === "mci") i.closest(".bar").insertAdjacentElement("afterend", el); else { el.classList.add("up"); i.parentElement.style.position ||= getComputedStyle(i.parentElement).position === "static" ? "relative" : ""; i.parentElement.appendChild(el); }
    BOX.set(id, (b = { el, last: null }));
  }
  const v = i.value.trim(); if (v === b.last) return; b.last = v;
  const L = v ? look(v, true) : []; b.el.innerHTML = html(L, INP[id]); b.el.hidden = !L.length; b.el.scrollTop = 0;
  if (L.length && id === "mci") { const V = window.visualViewport, end = V ? V.offsetTop + V.height : innerHeight, r = b.el.getBoundingClientRect(), w = $("#v-nhac.musov"); if (w && r.bottom > end) w.scrollTop += r.bottom - end + 8; }
}
const redraw = () => { for (const id in INP) { const b = BOX.get(id); if (b) b.last = null; draw(id); } };
document.addEventListener("input", (e) => { if (e.target?.id in INP) draw(e.target.id); });
setInterval(() => { for (const id in INP) draw(id); }, 500); // micro và app điền chữ không phát sự kiện gõ
document.addEventListener("click", (e) => {
  const m = e.target.closest?.("[data-kptnm]"); if (m) { e.preventDefault(); e.stopPropagation(); m.nextElementSibling.hidden = false; m.remove(); return; }
  const b = e.target.closest?.("[data-kptn]"); if (!b) return;
  e.preventDefault(); e.stopPropagation(); document.activeElement?.blur?.(); open(b.dataset.kptn, b);
}, true);

// Việc trong Hướng dẫn mà người này làm được: ô ở trang chủ đang hiện, menu được xem
const canDo = (id) => !here() && g(() => window.TOURS.find((t) => t.id === id).go.every((s) => (/^[a-z]+$/.test(s) ? N().viewOk(s) : s.startsWith("[data-kst") || s === "#kcut" ? R("m_view") : /^(#g|#knew|#kadd|\[data-ht)/.test(s) ? btn(s) : true)), false);
window.kpTn = {
  // Nút dưới một tin bàn giao; tin app tự báo có nút riêng rồi
  msg: (t) => { if (!t) return ""; index(); let x = MSG.get(t); if (x === undefined) { x = look(t, false); x = x.length ? `<div class="kptnl nopdf">${html(x, 3)}</div>` : ""; MSG.set(t, x); } return x; },
  // Nút đã lưu trong khung Hỏi AI: chỉ hiện mục còn quyền xem
  btns: (L) => { if (!Array.isArray(L) || !L.length) return ""; index(); const S = new Set([...IX.E, ...IX.F].map((x) => x.e.k)), O = L.filter((x) => x && typeof x.k === "string" && (/^\$?[ocid]\|/.test(x.k) || S.has(x.k.replace(/^\$/, "")))); return O.length ? `<div class="kptnl nopdf">${html(O, 6)}</div>` : ""; },
  // Bấm gửi ở Hỏi AI: trả lời ngay nếu khớp; null là để AI trả lời
  send: (t, ai) => {
    const how = /(^|\s)(cach|lam sao|the nao|huong dan|o dau|tai sao|vi sao)(\s|$)/.test(A().norm(t).replace(/[^a-z0-9\s]/g, " ")), kt = look(t, true).slice(0, 12);
    if (ai && (how || !kt.length)) return null;
    const go = how || !kt.length ? g(() => window.tourMatch(t), []).filter(canDo) : [];
    if (go.length) return { t: "Bấm để tới đúng chỗ, app chỉ từng bước:", go, kt: how ? [] : kt };
    if (kt.length) return { t: "Bấm vào mục cần mở:", kt };
    return { t: "Không thấy mục nào khớp trong phần bạn được xem. Gõ tên khách, mã hàng, tên nhà may, mã vải hoặc việc cần làm, ví dụ: “công nợ nhà may”, “nhập vải”, “báo cáo”." };
  },
};

const st = document.createElement("style");
st.textContent = `.kptnl{display:flex;flex-direction:column;gap:6px;margin-top:6px}.kptnl[hidden]{display:none}.kptnl>div:not([hidden]){display:flex;flex-direction:column;gap:6px}
.kptn{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;border:1.5px solid #0ea5e9;border-radius:14px;background:color-mix(in srgb,#0ea5e9 7%,var(--bg));color:var(--ink);font:inherit;font-size:16px;text-align:left;cursor:pointer}
.kptn i{font-style:normal;font-size:18px;flex:none}.kptn span{flex:1;min-width:0;overflow-wrap:anywhere}.kptn b{color:color-mix(in srgb,#0369a1 65%,var(--ink));margin-right:4px}.kptn small{font-size:14px;color:color-mix(in srgb,#0284c7 70%,var(--ink))}.kptn em{font-style:normal;font-weight:800;font-size:18px;flex:none;color:color-mix(in srgb,#0369a1 65%,var(--ink))}
.msg .pv{width:auto;height:auto;border-radius:0;background:none}
.kptnm{align-self:flex-start;border:0;background:none;color:#0284c7;font:inherit;font-size:14px;font-weight:700;padding:8px 4px;min-height:40px;cursor:pointer}
.kptnl.up{position:absolute;left:0;right:0;bottom:100%;margin:0 0 4px;padding:8px;max-height:min(46vh,300px);overflow-y:auto;background:var(--bg);border:1px solid var(--line);border-radius:16px;box-shadow:0 -8px 24px rgba(0,0,0,.14);z-index:5}
.cm .kptn,.msg .kptn{font-size:15px;min-height:40px;padding:6px 10px}#mchat .msg:has(.kptnl){width:85%}#mchat .msg .kptnl{white-space:normal}`;
document.head.appendChild(st);
g(() => A().loaded && window.KPTN.renderChat());
