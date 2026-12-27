/*
 * NVL trừ kho lúc giao may, giao hoàn thiện (CR-068). server.mjs ghép luật của nvlgiao.mjs vào đầu file; nối vào app qua nhóm HTML_FIXES.nvl_theo_khau.
 * Bảng NVL ở hộp xác nhận vẫn là bảng của app (mtBuild, mtHTML, mtUpd, mtSaveBom): ở đây chỉ lọc theo khâu của phiếu, thêm ô tích, liệt kê đủ NVL của khâu.
 * Biến của app đọc qua window.KPNG.
 */
const K = () => window.KPNG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const r3 = (v) => Math.round(v * 1000) / 1000, soV = (v) => String(v).replace(".", ","), ord = () => K().SORD, st = (u) => (u === "CUT" ? "cat" : K().MU[u]?.stage || "");
const TEN = { may: "để may", ht: "để hoàn thiện" };
let nho = {}; // phiếu sản xuất không đổi thì không tính lại
function san() { const k = K(), o = ord().join(); if (nho.a !== k.MP || nho.n !== k.MP.length || nho.b !== k.MU || nho.o !== o) nho = { a: k.MP, n: k.MP.length, b: k.MU, o, v: nvSan(k.MP, st, ord()) }; return nho.v; }
const phieu = (op, L) => ({ op: op === "in" ? "in" : K().PRD.tab === "ht" ? "done" : "move", from: op === "in" ? "" : K().PRD.src, lines: L });
let CT = { pha: [], can: { may: [], ht: [] }, du: {} }; // phiếu đang mở hộp xác nhận
function tinh(op, L) {
  const d = phieu(op, L), pha = nvPha(d, st, ord()), t = d.op === "done" ? { nv: {}, can: { may: [], ht: [] } } : nvTach(d, san(), st, ord()), du = {};
  for (const k of ["may", "ht"]) if (pha.includes(k)) { const n = {}; for (const l of L) if (l.to !== "LOSS") n[l.code] = (n[l.code] || 0) + (+l.qty || 0); for (const l of t.can[k]) n[l.code] -= l.qty; for (const c in n) if (n[c] > 0) du[c] = Math.max(du[c] || 0, n[c]); }
  return { d, pha, can: t.can, nv: t.nv, du };
}
const on = (t, op, L) => { CT = tinh(op, L); return CT.pha.length > 0; };
const dau = (op, L) => { const c = tinh(op, L); return c.d.op === "done" ? {} : { nv: c.nv }; };
const khau = (x) => nvDong(x, K().MATS[x.mat]);

/* ---------- bảng ở hộp xác nhận ---------- */
function build(L, goc) {
  const { pha, can } = CT, M = K().MATS, vai = pha.includes("vai"), Q = {};
  for (const [, X] of vai ? [["vai", L.filter((l) => l.to !== "LOSS")]] : Object.entries(can)) { const q = {}; for (const l of X) { const i = l.code + "|" + l.color; (q[i] ||= { ...l, qty: 0 }).qty += +l.qty; } for (const i in q) if (!(Q[i]?.qty >= q[i].qty)) Q[i] = q[i]; }
  const MT = goc(Object.values(Q)), n = (k, c) => (k === "vai" ? MT[c].N : can[k].reduce((a, l) => a + (l.code === c ? +l.qty : 0), 0));
  for (const [c, o] of Object.entries(MT)) {
    const own = K().BOM[c]?.mats || [], dg = (x) => own.find((y) => y.mat === x.mat) || x; // dòng mtBuild không mang nk
    o.CM = Object.fromEntries(Object.entries(o.CM || {}).map(([co, a]) => [co, (a || []).filter((x) => M[x.mat] && pha.includes(khau(x)))]).filter(([, a]) => a.length));
    if (pha.length === 1 && vai) { o.CQ = {}; o.CM = {}; } o.cmo = Object.keys(o.CM).length > 0;
    o.rows = o.rows.filter((r) => !r.cm && pha.includes(khau(dg(r))));
    for (const r of o.rows) { r.kh = khau(dg(r)); r.n = n(r.kh, c); r.tot = r.t0 = r3(r.n * r.per); }
    o.rows = o.rows.filter((r) => r.kh === "vai" || r.n > 0); o.n0 = o.rows.length;
    for (const k of ["may", "ht"]) if (pha.includes(k) && n(k, c) > 0) for (const m of Object.values(M).filter((m) => nvCo(m, k) && !o.rows.some((r) => r.mat === m.id)).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true }))) {
      const x = own.find((y) => y.mat === m.id); o.rows.push({ mat: m.id, per: K().qtyIn(x?.qty) || K().normOf(m), all: false, tot: 0, t0: 0, kh: k, n: n(k, c), off: 1, ...(x && khau(x) !== k ? { da: 1 } : {}) });
    }
    K().cmRows(o);
  }
  return MT;
}
function html(MT, s) {
  const { pha, du } = CT, vai = pha.includes("vai"), k = pha.filter((x) => x !== "vai"), M = K().MATS;
  const het = Object.keys(du).filter((c) => !MT[c]), note = het.length ? `<div class="note" id="ngdu" style="margin-top:10px">${het.map((c) => `<b>${h(c)}</b> ${du[c]} cái`).join(", ")}: nguyên vật liệu đã trừ từ lúc báo cắt, lần giao này không trừ nữa.</div>` : "";
  if (!s || !Object.keys(MT).length) return note ? `<div id="mtw">${note}</div>` : "";
  const T = document.createElement("template"); T.innerHTML = s; const w = $("#mtw", T.content);
  $("h3", w).textContent = !k.length ? "Vải trừ cho phiếu này" : (vai ? "Vải và nguyên vật liệu giao đi " : "Nguyên vật liệu giao đi ") + k.map((x) => TEN[x]).join(", ");
  $("h3+.hint", w).innerHTML = !k.length ? "Kiểm tra lại trước khi xác nhận, số này sẽ <b>tự trừ khỏi kho</b>. Cúc, khóa, mác và nguyên vật liệu khác trừ khi giao may, giao hoàn thiện." : "Tích nguyên vật liệu gửi kèm hàng. Số bên cạnh là số cần cho phiếu này, sửa được. Bỏ tích thì không trừ. Số đã tích sẽ <b>tự trừ khỏi kho nguyên vật liệu</b>.";
  for (const [c, o] of Object.entries(MT)) {
    const b = $$(".mtc", w).find((x) => x.dataset.mtc === c); if (!b) continue;
    if (du[c]) b.firstElementChild.insertAdjacentHTML("beforeend", ` <span class="hint" style="margin:0">(${du[c]} cái khác đã trừ từ lúc báo cắt)</span>`);
    o.rows.forEach((r, i) => {
      const inp = $$("[data-mtt]", b).find((x) => x.dataset.mtt === c + "|" + i), tr = inp?.closest("tr"); if (!tr || r.kh === "vai") return;
      tr.classList.add("ngr"); if (r.off && !r.tot) inp.setAttribute("value", ""); inp.placeholder = soV(r3((r.n || 0) * r.per)); if (r.cm) return;
      const m = M[r.mat], td = tr.cells[0]; td.innerHTML = `<label class="ngt"><input type="checkbox" data-ngt="${h(c)}|${i}"${r.tot > 0 ? " checked" : ""}><span>${td.innerHTML}</span></label>`;
      $(".ngt>span", td).insertAdjacentHTML("beforeend", (r.da ? '<div class="hint" style="margin:0">Mã này trừ lúc giao may. Tích nếu giao thêm để hoàn thiện.</div>' : "") + (nvChua(m) ? '<div class="hint ngch" style="margin:0">Chưa chọn giao may hay hoàn thiện</div>' : ""));
      $("[data-mtdel]", tr).remove();
    });
    const sel = $("[data-mtsel]", b); if (sel) { if (vai) [...sel.options].forEach((x) => { if (x.value && !M[x.value]?.fab) x.remove(); }); if (!vai || sel.options.length < 2) sel.closest(".row").remove(); }
    const e = $("tbody .hint[colspan]", b); if (e) e.textContent = k.length ? "Chưa có nguyên vật liệu nào để giao đi " + k.map((x) => TEN[x]).join(", ") + "." : "Mã này chưa có định mức vải, sẽ không trừ vải.";
  }
  if (note) w.insertAdjacentHTML("beforeend", note);
  return T.innerHTML;
}
const oCua = (a, k) => $$(`#sh [data-${a}]`).find((x) => x.dataset[a] === k);
function upd(MT) {
  for (const [c, o] of Object.entries(MT || {})) o.rows.forEach((r, i) => {
    if (r.kh === "vai" || r.cm) return; const k = c + "|" + i, t = oCua("ngt", k), p = oCua("mtp", k), s = oCua("mts", k), m = K().MATS[r.mat]; if (!t) return;
    t.checked = r.tot > 0; t.closest("tr").classList.toggle("bo", !(r.tot > 0));
    if (p) p.textContent = K().fq(Math.round((r.tot > 0 && r.n ? r.tot / r.n : r.per) * 1e4) / 1e4) + " " + (m.unit || "") + "/sp";
    if (s) s.textContent = !(r.tot > 0) || r.tot === r.t0 ? "" : r.off ? "thêm ngoài định mức của mã" : `đã sửa (định mức tính ra ${K().fq(r.t0)})`;
  });
}
document.addEventListener("change", (e) => {
  const t = e.target; if (!t.dataset?.ngt) return; const i = oCua("mtt", t.dataset.ngt); if (!i) return;
  i.value = t.checked ? i.placeholder : ""; i.dispatchEvent(new Event("input", { bubbles: true })); if (t.checked && !(K().qtyIn(i.value) > 0)) { i.focus(); }
}, true);
// Nhớ định mức cho mã: chỉ đổi các dòng thuộc khâu đang giao, dòng của khâu khác và vải giữ nguyên
async function save(MT) {
  const k = K(); if (!$("#mtsave")?.checked || !k.R("f_edit")) return; const { pha } = CT, M = k.MATS; let n = 0;
  for (const [c, o] of Object.entries(MT)) {
    if (!o.N) continue; const b0 = k.BOM[c] || { mats: [], wage: {}, other: 0, lock: true }, own = b0.mats || [], R = o.rows.filter((r) => !r.cm), up = {};
    if (R.some((r) => r.tot !== r.t0) || R.filter((r) => !r.off).length !== o.n0) {
      const thuoc = (x) => M[x.mat] && pha.includes(khau(x)), q = (r) => Math.round((r.tot / (r.n || o.N)) * 1e4) / 1e4, L = [];
      for (const x of own) { if (!thuoc(x)) { L.push(x); continue; } const r = R.find((y) => y.mat === x.mat); if (r?.tot > 0) L.push(r.tot === r.t0 ? x : { mat: x.mat, qty: q(r), ...(x.nk ? { nk: x.nk } : {}) }); }
      for (const r of R) if (r.tot > 0 && !own.some((x) => x.mat === r.mat) && !(r.all && r.tot === r.t0)) L.push({ mat: r.mat, qty: q(r), ...(r.kh === "ht" && nvKhau(M[r.mat]) !== "ht" ? { nk: "ht" } : {}) });
      if (JSON.stringify(L) !== JSON.stringify(own)) up.mats = L;
    }
    const cm0 = k.cmOf(c), cm = { ...cm0 };
    for (const co of Object.keys(o.CQ || {})) { const a = [...(cm0[co] || []).filter((x) => !M[x.mat] || !pha.includes(khau(x))), ...(o.CM?.[co] || []).filter((x) => M[x.mat] && k.qtyIn(x.qty) > 0).map((x) => ({ mat: x.mat, qty: k.qtyIn(x.qty), ...(x.def ? { def: true } : {}) }))]; if (a.length) cm[co] = a; else delete cm[co]; }
    if (JSON.stringify(cm) !== JSON.stringify(cm0)) up.cmats = cm;
    if (!Object.keys(up).length) continue; const doc = { ...b0, ...up, at: Date.now(), by: k.me || "" };
    try { await k.db.doc("bom/" + c).set(doc); k.BOM[c] = doc; n++; } catch (e) { k.toast("Chưa lưu được định mức " + c + ": " + k.writeErr(e)); }
  }
  if (n) { k.toast("Đã cập nhật định mức NVL cho " + n + " mã", 3500); try { k.invSoon(); } catch {} }
}

/* ---------- phiếu đã lưu, cảnh báo thiếu, giá trị hàng dở dang ---------- */
const dongCua = (l, k) => [...K().bomMats(l.code), ...K().cmList(l.code, l.color)].filter((x) => K().MATS[x.mat] && khau(x) === k);
function gom(d, can, pha, f) { for (const k of pha) for (const l of k === "vai" ? (d.lines || []).filter((x) => x.to !== "LOSS") : can[k]) for (const x of dongCua(l, k)) f(l, x.mat, (+l.qty || 0) * K().qtyIn(x.qty)); }
function need(d) { const n = {}; gom(d, nvCon(d, st, ord()), nvPha(d, st, ord()), (l, m, q) => { n[m] = (n[m] || 0) + q; }); return n; }
function bc(d) { const B = {}, can = nvCon(d, st, ord()), pha = nvPha(d, st, ord()), X = pha.includes("vai") ? (d.lines || []).filter((l) => l.to !== "LOSS") : can[pha[0]] || []; for (const l of X) (B[l.code] ||= { n: 0, m: {} }).n += +l.qty || 0; gom(d, can, pha, (l, m, q) => { const o = (B[l.code] ||= { n: 0, m: {} }); o.m[m] = r3((o.m[m] || 0) + q); }); return B; }
const tru = (d) => nvPha(d, st, ord()).length > 0;
function moc_(d) { // ghi chú, dấu khâu trên phiếu xuất NVL
  const p = nvPha(d, st, ord()), ten = [...new Set((d.lines || []).filter((l) => l.to !== "LOSS").map((l) => K().mName(l.to)))].join(", ");
  if (d.op === "in" && !d.from && d.stage === "cat") return { note: "Báo cắt hàng: " + [...new Set((d.lines || []).map((l) => l.code))].join(", ") };
  const k = p.includes("may") ? "may" : p.includes("ht") ? "ht" : ""; return { note: (k === "ht" ? "Giao hoàn thiện: " : k ? "Giao nhà may: " : "Giao gia công: ") + ten, ...(k ? { nvp: k } : {}) };
}
const canL = (L) => { const c = tinh(K().PRD.op, L), n = {}; gom(c.d, c.can, c.pha, (l, m, q) => { n[m] = (n[m] || 0) + q; }); CT = c; return n; };
const xem = () => { const p = K().PRD; return ["cat", "theu", "may"].includes(p.tab) && p.op === "in" || p.op === "in" && p.tab === "ht" || p.op === "out" && p.tab !== "ht" && !!p.src; };
const dung = (x) => CT.pha.includes(khau(x));
// Hàng thừa của xưởng: NVL khâu sau sẽ trừ khi giao tiếp, không điền ở phiếu bổ sung
const thua = (u, x) => { const m = K().MATS[x.mat]; return !m || m.fab || !nvTruoc(khau(x), u, st, ord()); };
// NVL của các khâu chưa tới, tính trên một cái đang ở công đoạn này (bớt khỏi giá trị hàng dở dang, tiền đền). Hàng đã trừ đủ từ trước thì không bớt.
function cho(code, s) {
  let t = 0; try {
    const cot = (k) => (s === k ? false : nvTruoc(k, s, (x) => x, ord())), P = ["may", "ht"].filter(cot); if (!P.length) return 0; const r = K().costOf(code); if (!r) return 0; const S = san(), M = K().MATS;
    const cm = K().BOM[code]?.cmats || {}, C = K().P[code]?.colors?.length ? K().P[code].colors : Object.keys(cm), sum = (o) => Object.entries(o).reduce((a, [i, q]) => a + (i.startsWith(code + "|") ? Math.max(0, q) : 0), 0);
    for (const k of P) {
      let v = (r.mats || []).reduce((a, x) => a + (M[x.mat] && !M[x.mat].fab && khau(x) === k ? x.c : 0), 0);
      if (C.length) v += C.reduce((a, co) => a + (cm[co] || []).reduce((b, x) => b + (M[x.mat] && khau(x) === k ? K().qtyIn(x.qty) * (+M[x.mat].price || 0) : 0), 0), 0) / C.length;
      const g = sum(S.giu[k]); t += v * (1 - (g > 0 ? Math.min(1, sum(S[k]) / g) : 0));
    }
  } catch (e) { console.warn(e); } return Math.round(t);
}
const du = (c, s) => K().pen0(c, s); // giá trị đủ NVL: tồn đầu kỳ ở xưởng
const dem = (o, x, n) => { const p = o.np ||= {}, k = x.nvp || (K().MP.find((d) => d.id === x.prod)?.nv ? "vai" : ""); p[k] = (p[k] || 0) + n; o.n = (p[""] || 0) + Math.max(p.vai || 0, p.may || 0, p.ht || 0); }; // một cái trừ NVL ở hai khâu vẫn là một cái

/* ---------- hai ô tích ở form NVL, nhắc NVL chưa chọn ---------- */
const o2 = (m) => `<div class="ngo"><label><input type="checkbox" data-ngm="nvMay"${m?.nvMay ? " checked" : ""}><span>Giao đi để may</span></label><label><input type="checkbox" data-ngm="nvHt"${m?.nvHt ? " checked" : ""}><span>Giao đi để hoàn thiện</span></label></div>`;
const form = (m) => `<label class="f">Nguyên vật liệu này giao đi đâu${m ? "" : " (phải tích ít nhất một ô)"}</label><div id="ngw">${o2(m)}</div><div class="hint" style="margin:2px 0 0">Khi giao hàng, NVL hiện và trừ kho ở đúng khâu đã tích. Tích cả hai thì trừ lúc giao may, bên hoàn thiện tích thêm nếu cần.</div>`;
const doc = (r = $("#ngw")) => (r ? Object.fromEntries($$("[data-ngm]", r).map((i) => [i.dataset.ngm, i.checked])) : {});
const thieu = (m) => { const v = doc(); if (!$("#ngw") || v.nvMay || v.nvHt || (m && nvChua(m))) return ""; $("#ngw").scrollIntoView({ block: "center" }); return "Tích NVL này giao đi để may hoặc giao đi để hoàn thiện"; };
const luu = (m) => { const v = doc(); return m && nvChua(m) && !v.nvMay && !v.nvHt ? {} : v; };
const nhan = (m) => (m.fab ? "" : nvChua(m) ? '<b class="ngch">chưa chọn</b>' : [m.nvMay && "may", m.nvHt && "hoàn thiện"].filter(Boolean).join(", "));
const chua = () => Object.values(K().MATS).filter(nvChua).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true }));
function nhac() {
  const e = $("#itop"), n = chua().length; if (!e || !n || !K().R("f_edit") || $("#ngnh")) return;
  e.insertAdjacentHTML("beforeend", `<div class="note" id="ngnh" style="margin:6px 0">${n} nguyên vật liệu chưa chọn giao đi để may hay để hoàn thiện, đang hiện ở cả hai bên. <button type="button" class="btn s" data-ngchon>Chọn ngay</button></div>`);
}
function chon() {
  const L = chua(); if (!L.length) return;
  K().sheet(`<h2 style="margin:0 0 4px">NVL giao đi đâu</h2><div class="hint" style="margin:0 0 8px">Tích cho từng loại. Loại nào chưa biết thì để trống, làm sau được.</div>${L.map((m) => `<div class="ngl" data-ngid="${h(m.id)}"><div><b>${h(m.code)}</b> ${h(m.name || "")}</div>${o2(m)}</div>`).join("")}<div class="row" style="margin-top:14px"><button class="btn" data-ngluu>Lưu</button><button class="btn g" data-x>Đóng</button></div>`);
  $("#sh").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return; if ("x" in b.dataset) return K().close(); if (!("ngluu" in b.dataset)) return;
    const X = $$("#sh .ngl").map((r) => [r.dataset.ngid, doc(r)]).filter(([, v]) => v.nvMay || v.nvHt); if (!X.length) return K().toast("Chưa tích loại nào");
    b.disabled = true; let n = 0; try { for (const [id, v] of X) { await K().db.doc("mats/" + id).update(v); if (K().MATS[id]) Object.assign(K().MATS[id], v); n++; } K().dirty = false; K().close(); K().renderInv(); K().toast(`Đã chọn cho ${n} nguyên vật liệu`); } catch (err) { b.disabled = false; K().toast("Chưa lưu được: " + K().writeErr(err), 5000); }
  };
}
document.addEventListener("click", (e) => { if (e.target.closest?.("[data-ngchon]")) { e.stopPropagation(); chon(); } }, true);

document.head.insertAdjacentHTML("beforeend", `<style>
.ngt{display:flex;gap:10px;align-items:flex-start;min-height:44px;cursor:pointer;margin:0}.ngt>input{width:22px;height:22px;flex:none;margin:2px 0 0}.ngt>span{min-width:0;overflow-wrap:anywhere}
#mtw tr.bo td{color:var(--mut)}#mtw tr.bo .ngt b{font-weight:500}.ngch{color:#b45309}
.ngo{display:flex;flex-wrap:wrap;gap:0 20px}.ngo label{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}.ngo input{width:22px;height:22px;flex:none}
.ngl{border-top:1px solid var(--line);padding:8px 0 2px}</style>`);
window.kpNg = { on, dau, build, html, upd, save, need, bc, tru, moc: moc_, canL, xem, dung, thua, cho, du, dem, form, thieu, luu, nhan, nhac, chon, san };
