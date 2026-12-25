/*
 * Theo dõi vải (CR-060). server.mjs ghép theovai.mjs vào đầu file này; nối vào app qua nhóm HTML_FIXES.theo_vai.
 * Trang chủ: mục #kptv dưới Chi tiết hàng tồn kho. Chi tiết mã vải: fabView của app, chia thẻ bằng [data-tvs], bản in vẫn đủ mọi thẻ.
 */
const V = () => window.KPTVA, A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s);
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const vn = (v, n = 2) => (Math.round((+v || 0) * 10 ** n) / 10 ** n).toLocaleString("vi-VN", { maximumFractionDigits: n }), money = (n) => V().money(n);
const bo = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const ok = () => { try { return !!V().fabCan(); } catch { return false; } }, lab = (c) => c || "Chưa rõ màu";
document.head.insertAdjacentHTML("beforeend", `<style>
#kptv{margin-top:18px}#kptv .tvh{display:flex;justify-content:space-between;align-items:center;gap:8px}#kptv .tvh h2{margin:6px 0;color:#a21caf}
.kptvk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 10px;padding:0;background:none;align-items:stretch}
.kptvk>div{background:#fff;border:1px solid #ead9f0;border-radius:12px;padding:9px 12px;min-width:0}.kptvk span{display:block;font-size:12.5px;color:#64748b}.kptvk b{display:block;text-align:left;font-size:17px;line-height:1.35;color:#1e293b;overflow-wrap:anywhere}.kptvk small{display:block;font-size:12.5px;color:#64748b}.kptvk .bad b,.kptvk b.bad{color:#b91c1c}
#kptv .tvb{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0 0 8px}#kptv .tvb .in{min-height:44px;min-width:0}#kptvs{width:auto;max-width:150px;font-size:14.5px}
#kptv .seg{margin:0 0 10px}#kptvl{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
#kptv .tvc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;width:100%;text-align:left;font:inherit;color:inherit;background:#fff;border:1px solid var(--line);border-left:5px solid #a21caf;border-radius:14px;padding:10px 12px;cursor:pointer}
#kptv .tvq .bad{color:#b91c1c}
#kptv .tvc.out{border-left-color:#94a3b8}#kptv .tvc.lo{border-left-color:#dc2626}#kptv .tvc>:first-child{grid-row:1/3}
#kptv .tvn{min-width:0;overflow-wrap:anywhere;font-size:14px;color:#475569}#kptv .tvn b{font-size:17px;color:#1e293b}#kptv .tvq{text-align:right;font-weight:800;font-size:16px}#kptv .tvq small{display:block;font-weight:400;font-size:12.5px;color:#64748b}
#kptv .tvm{grid-column:2/4;display:flex;flex-wrap:wrap;gap:5px}#kptv .tvm span{font-size:13px;background:#f8f1fb;border-radius:8px;padding:2px 8px}#kptv .tvm .low{background:#fee2e2;color:#b91c1c;font-weight:700}#kptv .tvm .cho{background:#eff6ff;color:#1d4ed8}#kptv .tvm .cho.bad{background:#fee2e2;color:#b91c1c}
@media(min-width:900px){.kptvk{grid-template-columns:repeat(4,minmax(0,1fr))}#kptvl{grid-template-columns:repeat(2,minmax(0,1fr))}}
#fabvw .tvt{display:flex;gap:0;overflow-x:auto;scrollbar-width:none;position:sticky;top:0;z-index:3;background:#fff;padding:8px 0;margin:4px 0 0;border-bottom:1px solid #ead9f0}#fabvw .tvt::-webkit-scrollbar{display:none}
#fabvw .tvt button{flex:1 0 auto;min-height:44px;padding:6px 7px;border:0;border-radius:10px;background:none;font:inherit;font-weight:700;font-size:14px;color:#64748b;white-space:nowrap;cursor:pointer}#fabvw .tvt button.on{background:#a21caf;color:#fff}#fabvw .tvt small{font-weight:600;opacity:.8}
${["ton", "nhap", "dung", "ma", "cho"].map((t) => `#sh #fabvw[data-t=${t}] [data-tvs]:not([data-tvs=${t}])`).join(",")}{display:none}
#fabvw .tvg{width:100%;border-collapse:collapse;margin:0 0 12px;font-size:14.5px}#fabvw .tvg td,#fabvw .tvg th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}#fabvw .tvg th{font-size:12.5px;color:#64748b;font-weight:600}#fabvw .tvg :is(td,th):first-child{text-align:left}
#fabvw .bad{color:#b91c1c}#fabvw [data-tvp]{cursor:pointer;color:#a21caf;font:inherit;font-weight:700;background:none;border:0;padding:6px 0;text-align:left}
</style>`);

const per = (id) => (c) => { const x = (V().BOM[c]?.mats || []).find((y) => y.mat === id); return (x && tvNum(x.qty)) || (window.kpVk?.per(c, id) || 0); };
// Số của một mã vải cho thẻ ở trang chủ và trang chi tiết
function info(m) {
  const cs = V().fabCols(m.id), W = tvWait(A().CO || [], m.id, per(m.id)), need = {}; let w = 0;
  for (const k of W) { w += k.m; for (const [c, q] of Object.entries(k.col)) { const o = cs.find((x) => bo(x.color) === bo(c)), key = o ? o.color : c; need[key] = (need[key] || 0) + q; } }
  const short = Object.entries(need).map(([c, q]) => ({ c, q: tvR(q), left: Math.max(0, cs.find((x) => x.color === c)?.left || 0) })).map((x) => ({ ...x, d: tvR(Math.max(0, x.q - x.left)) }));
  return { m, cs, W, w: tvR(w), short, thieu: tvR(short.reduce((a, x) => a + x.d, 0)), left: Math.max(0, +m.stock || 0) };
}
const val = (m) => Math.max(0, +m.stock || 0) * (+m.price || 0);

/* ---------- trang chủ ---------- */
let S = { q: "", f: "all", s: "low", n: 20 }, tm = 0, near = false, dirty = true;
const box = () => {
  let w = $("#kptv"); if (w) return w; const t = $("#tonw"); if (!t) return null;
  t.insertAdjacentHTML("afterend", `<div id="kptv" class="nopdf" hidden></div>`); w = $("#kptv");
  if ("IntersectionObserver" in window) new IntersectionObserver((e) => { near = e.some((x) => x.isIntersecting); if (near && dirty) draw(); }, { rootMargin: "600px 0px" }).observe(w); else near = true;
  return w;
};
function list(LO) {
  const q = bo(S.q).split(/\s+/).filter(Boolean), M = A().MMV, st = (x) => (x.left <= 0.05 ? "out" : LO[x.m.id] ? "low" : "in");
  let L = V().fabL().filter((m) => !q.length || (() => { const t = bo([m.code, m.name, ...(m.colors || []), ...M.filter((x) => x.type === "buy" && tvLn(x, m.id).length).flatMap((x) => [x.supplier, ...(x.fab?.cols || []).map((c) => c.color)])].join(" ")); return q.every((k) => t.includes(k)); })()).map(info);
  const N = { all: L.length, in: 0, low: 0, out: 0 }; for (const x of L) { x.st = st(x); N[x.st === "out" ? "out" : "in"]++; if (x.st === "low") N.low++; }
  L = L.filter((x) => S.f === "all" || (S.f === "in" ? x.st !== "out" : x.st === S.f));
  const R = { low: 0, in: 1, out: 2 }, by = { low: (a, b) => R[a.st] - R[b.st], desc: (a, b) => b.left - a.left, asc: (a, b) => a.left - b.left, val: (a, b) => val(b.m) - val(a.m), code: () => 0 }[S.s];
  return { L: L.sort(by), N };
}
function card(x, LO) {
  const lo = LO[x.m.id] || {}, cs = x.cs.filter((o) => o.color || Math.abs(o.left) > 0.05).sort((a, b) => (b.color in lo) - (a.color in lo) || b.left - a.left);
  return `<button type="button" class="tvc ${x.st === "out" ? "out" : x.st === "low" ? "lo" : ""}" data-kptv="${h(x.m.id)}">${V().fabTh(x.m, 56).replace(/ data-(zoom|gal)="[^"]*"/g, "")}<span class="tvn"><b>${h(x.m.code)}</b> ${h(x.m.name || "")}</span><span class="tvq">${x.st === "out" ? `<span class="bad">Hết</span>` : window.kpYd.sum(x.cs, x.m.stock)}<small>${money(val(x.m))}</small></span><span class="tvm">${cs.slice(0, 8).map((o) => `<span${o.color in lo ? ' class="low"' : ""}>${h(lab(o.color))} <b>${vn(o.left, 1)} m</b></span>`).join("")}${cs.length > 8 ? `<span>+${cs.length - 8} màu</span>` : ""}${x.w > 0 ? `<span class="cho${x.thieu > 0 ? " bad" : ""}">Chờ cắt cần ${vn(x.w, 1)} m${x.thieu > 0 ? `, thiếu ${vn(x.thieu, 1)} m` : ""}</span>` : ""}</span></button>`;
}
function draw() {
  const w = box(); if (!w) return; const on = ok(); w.hidden = !on; if (!on) { w.innerHTML = ""; return; }
  dirty = false; const all = V().fabL(), LO = {}; for (const x of V().fabLow()) (LO[x.id] ||= {})[x.color] = x.lim;
  if (!$("#kptvq")) w.innerHTML = `<div class="tvh"><h2>🧵 Theo dõi vải</h2><button type="button" class="btn g s" data-tvhub>Mở màn Vải</button></div><div class="kptvk"></div>
   <div class="tvb"><input class="in" id="kptvq" placeholder="Tìm mã vải, tên, màu, nhà cung cấp" autocomplete="off" aria-label="Tìm mã vải"><select class="in" id="kptvs" aria-label="Sắp xếp"><option value="low">Sắp hết trước</option><option value="desc">Tồn nhiều</option><option value="asc">Tồn ít</option><option value="val">Giá trị cao</option><option value="code">Theo mã</option></select></div>
   <div class="seg" id="kptvf"></div><div id="kptvl"></div>`;
  const nl = Object.values(LO).reduce((a, o) => a + Object.keys(o).length, 0), tot = all.reduce((a, m) => a + Math.max(0, +m.stock || 0), 0), { L, N } = list(LO);
  $(".kptvk", w).innerHTML = `<div><span>Mã vải</span><b>${all.length}</b><small>${all.filter((m) => +m.stock > 0.05).length} mã còn hàng</small></div><div><span>Tổng vải còn</span><b>${vn(tot, 1)} m</b><small>${h(window.kpYd.kho(all).replace(/^ · /, "")) || "&nbsp;"}</small></div><div><span>Giá trị tồn</span><b>${money(all.reduce((a, m) => a + val(m), 0))}</b></div><div${nl ? ' class="bad"' : ""}><span>Màu sắp hết</span><b>${nl}</b><small>${all.some((m) => +m.minC > 0 || Object.keys(m.cmin || {}).length) ? "theo mức đã đặt" : "chưa đặt mức báo"}</small></div>`;
  $("#kptvf").innerHTML = [["all", "Tất cả"], ["in", "Còn"], ["low", "Sắp hết"], ["out", "Hết"]].map(([k, t]) => `<button type="button" data-tvf="${k}" class="${S.f === k ? "on" : ""}">${t} (${N[k]})</button>`).join("");
  $("#kptvl").innerHTML = L.slice(0, S.n).map((x) => card(x, LO)).join("") + (L.length > S.n ? `<button type="button" class="btn g" data-tvmore>Xem thêm ${L.length - S.n} mã vải</button>` : "") || `<div class="empty">${all.length ? "Không có mã vải nào khớp." : "Chưa có mã vải nào. Bấm “Nhập vải · tồn vải” ở đầu trang để tạo."}</div>`;
}
// Dữ liệu vừa đổi: gom lại, chỉ vẽ khi người dùng đang ở gần mục này
function touch() { dirty = true; const w = box(); if (w && ok()) w.hidden = false; clearTimeout(tm); tm = setTimeout(() => { if (near || !ok()) draw(); }, 200); }

/* ---------- chi tiết một mã vải ---------- */
const T = { id: "", t: "ton" };
const cay = (cs) => { const s = (k) => cs.reduce((a, o) => a + (+o[k] || 0), 0), l = s("le"); return `${l ? "" : "≈ "}${vn(s("rl"), 1)} cây${l ? ` nguyên, ${vn(l)} cây lẻ` : ""}`; };
const kpi = (m, cs) => { const x = info(m); return `<div class="tot kptvk"><div><span>Còn</span><b class="${+m.stock <= 0.05 ? "bad" : ""}">${window.kpYd.sum(cs, m.stock)}</b><small>${cay(cs)}</small></div><div><span>Giá trị tồn</span><b>${money(val(m))}</b></div><div><span>Giá 1 m (bình quân)</span><b>${money(m.price)}</b></div><div${x.thieu > 0 ? ' class="bad"' : ""}><span>Chờ cắt cần</span><b>${vn(x.w)} m</b>${x.thieu > 0 ? `<small>thiếu ${vn(x.thieu)} m</small>` : ""}</div></div>`; };
const codesOf = (id) => [...new Set([...Object.entries(V().BOM).filter(([c, b]) => (b.mats || []).some((x) => x.mat === id) || window.kpVk?.per(c, id) > 0).map(([c]) => c), ...Object.entries(A().P).filter(([, p]) => Object.values(p.cfab || {}).some((a) => (a || []).some?.((y) => y.f === id))).map(([c]) => c)])].filter((c) => A().P[c]);
function rows(id) { const m = A().MATS[id], x = info(m), cut = new Set(V().MP.filter((d) => d.stage === "cat" && d.op === "in").map((d) => d.id)); return { x, L: tvCodes({ MMV: A().MMV, id, codes: codesOf(id), per: per(id), isCut: (p) => cut.has(p), free: x.left - x.w }) }; }
function tabs(id, nCol, nBuy, nUse) {
  if (T.id !== id) { T.id = id; T.t = "ton"; } const { x, L } = rows(id);
  return `<div class="tvt nopdf">${[["ton", "Tồn", nCol], ["nhap", "Nhập", nBuy], ["dung", "Đã dùng", nUse], ["ma", "Mã hàng", L.length], ["cho", "Chờ cắt", x.W.length]].map(([k, t, n]) => `<button type="button" data-tvt="${k}" class="${T.t === k ? "on" : ""}">${t} <small>${n}</small></button>`).join("")}</div>`;
}
const pn = (c) => `<button type="button" data-tvp="${h(c)}">${h(c)}${A().P[c]?.name ? ` · ${h(A().P[c].name)}` : ""}</button>`;
function buys(id, B) {
  if (!B.length) return ""; let m = 0, v = 0, r = 0, due = 0; const G = [];
  for (const x of B) { const L = tvLn(x, id); m += L.reduce((a, l) => a + (+l.qty || 0), 0); v += L.reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0), 0); r += (x.fab?.cols || []).reduce((a, c) => a + (+c.rolls || 0), 0); due += Math.max(0, V().buyDue(x)); if (+L[0]?.price) G.push(+L[0].price); }
  return `<div class="kptvk"><div><span>Tổng đã nhập</span><b>${vn(m)} m</b><small>${vn(r)} cây, ${B.length} lần</small></div><div><span>Tiền vải</span><b>${money(v)}</b></div><div><span>Giá 1 m lần gần nhất</span><b>${money(G[0])}</b>${G.length > 1 ? `<small>thấp ${money(Math.min(...G))}, cao ${money(Math.max(...G))}</small>` : ""}</div><div${due > 0 ? ' class="bad"' : ""}><span>Còn nợ</span><b>${money(due)}</b></div></div>`;
}
function uses(id, n) {
  const L = tvSum(A().MMV, id); if (!L.length) return "";
  return `<table class="tvg"><thead><tr><th>Loại</th><th>Số lần</th><th>Mét</th><th>Tiền</th></tr></thead><tbody>${L.map((o) => `<tr><td>${o.t}</td><td>${o.n}</td><td><b>${vn(o.m)} m</b></td><td>${money(o.v)}</td></tr>`).join("")}</tbody></table>${n > 60 ? `<div class="hint">Dưới đây là 60 lần gần nhất trong ${n} lần. Bảng trên cộng đủ.</div>` : ""}`;
}
function codes(id) {
  const { x, L } = rows(id); if (!L.length) return `<h3 style="margin:14px 0 8px">Mã hàng dùng vải này</h3><div class="hint">Chưa có mã hàng nào.</div>`;
  return `<h3 style="margin:14px 0 4px">Mã hàng dùng vải này</h3><div class="hint">Còn cắt được: tính riêng từng mã, từ ${vn(Math.max(0, x.left - x.w))} m${x.w > 0 ? ` (đã trừ ${vn(x.w)} m của phiếu chờ cắt)` : ""}, cộng mọi màu vải.</div>${L.map((o) => `<div class="icard">${pn(o.code)}${V().kvl([["Định mức", o.per ? `${vn(o.per, 3)} m / cái` : "Chưa khai"], ["Thực tế khi cắt", o.real ? `<span class="${o.per && o.real > o.per * 1.03 ? "bad" : ""}">${vn(o.real, 3)} m / cái</span>` : ""], ["Đã cắt", o.n ? `${vn(o.n)} cái, hết ${vn(o.m)} m` : ""], ["Tiền vải 1 cái", o.per || o.real ? money((o.per || o.real) * (+x.m.price || 0)) : ""], ["Còn cắt được", o.can == null ? "" : `khoảng ${vn(o.can)} cái`]])}</div>`).join("")}`;
}
function waits(id) {
  const x = info(A().MATS[id]); let s = `<h3 style="margin:14px 0 8px">Phiếu cắt đang chờ</h3>`; if (!x.W.length) return s + `<div class="hint">Không có phiếu nào chờ cắt vải này.</div>`;
  if (x.short.length) s += `<table class="tvg"><thead><tr><th>Màu vải</th><th>Cần</th><th>Còn</th><th></th></tr></thead><tbody>${x.short.map((o) => `<tr><td>${h(lab(o.c))}</td><td>${vn(o.q)} m</td><td>${vn(o.left)} m</td><td>${o.d > 0 ? `<b class="bad">thiếu ${vn(o.d)} m</b>` : "đủ"}</td></tr>`).join("")}</tbody></table>`;
  return s + x.W.map((k) => `<div class="icard"><b>Phiếu ${h(A().ono(k.id))}</b> <span class="hint" style="margin:0">${V().when(k.at)}</span>${V().kvl([...k.codes.map((c) => [h(c.code), `${vn(c.n)} cái${c.per ? ` × ${vn(c.per, 3)} m = ${vn(c.m)} m` : ""}`]), ["Cần", `<b>${vn(k.m)} m</b>`]])}${k.miss.length ? `<div class="hint bad" style="margin:4px 0 0">Chưa có định mức: ${k.miss.map(h).join(", ")}. Số mét cần chưa tính các mã này.</div>` : ""}</div>`).join("");
}

document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-tvt],[data-tvp],#kptv [data-kptv],#kptv [data-tvf],#kptv [data-tvmore],#kptv [data-tvhub]"); if (!t) return; const d = t.dataset;
  if (d.tvt) { T.t = d.tvt; const w = $("#fabvw"); w.dataset.t = d.tvt; w.querySelectorAll("[data-tvt]").forEach((b) => b.classList.toggle("on", b === t)); t.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  else if (d.tvp) A().openProduct(d.tvp); else if (d.kptv) V().fabView(d.kptv); else if (d.tvf) { S.f = d.tvf; S.n = 20; draw(); } else if ("tvmore" in d) { S.n += 40; draw(); } else V().fabHub("ton");
});
let qt = 0;
document.addEventListener("input", (e) => { if (e.target.id !== "kptvq") return; S.q = e.target.value; S.n = 20; clearTimeout(qt); qt = setTimeout(draw, 150); });
document.addEventListener("change", (e) => { if (e.target.id === "kptvs") { S.s = e.target.value; draw(); } });
window.kpTv = { draw, touch, kpi, tabs, buys, uses, codes, waits, cur: (id) => (T.id === id ? T.t : "ton"), loai: (x) => tvKind(x).t };
touch();
