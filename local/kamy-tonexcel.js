/*
 * kamy-tonexcel.js – Nhập tồn đầu kỳ từ Excel (CR-051): nút ở tab Hàng thành phẩm, Hàng ở chi nhánh của màn Nhập tồn đầu kỳ.
 * Chọn file → hộp xem trước (dòng sai báo đỏ, không nhập) → đưa số vào màn nhập rồi bấm Lưu của chính màn đó. Luật ở tonexcel.mjs.
 */
const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), toast = (s, ms = 5000) => A().toast(s, ms), vn = (n) => (+n || 0).toLocaleString("vi-VN");
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const css = document.createElement("style");
css.textContent = ".kpxlb{display:flex;gap:8px;margin:0 0 8px;flex-wrap:wrap}.kpxlb .btn{flex:1 1 150px}#kpxl .kpbox{max-width:760px;width:100%;max-height:92vh;display:flex;flex-direction:column}#kpxl .kpxt{overflow:auto;flex:1;min-height:120px;border:1px solid var(--line);border-radius:10px}#kpxl table{width:100%;border-collapse:collapse;font-size:14px}#kpxl :is(td,th){padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}#kpxl th{position:sticky;top:0;background:var(--bg)}#kpxl tr.e td{background:#fee2e2;color:#991b1b}#kpxl tr.d td{background:#fef3c7;color:#78350f}#kpxl small{display:block;font-weight:600}#kpxl .q{text-align:right;white-space:nowrap}";
document.head.appendChild(css);
const lib = async () => { try { await window.KPXL.load(); return window.XLSX; } catch { toast("Chưa tải được phần đọc Excel. Kiểm tra mạng rồi thử lại."); return null; } };
const prods = () => ({ ...A().P, ...(window.kpOt.drafts()?.products || {}) });
// Lưu một file mẫu: tờ đầu để điền, tờ Huong dan chỉ để xem.
async function luuMau(ten, L, help) {
  if (!window.KPXL.downloads) return toast("Thiết bị này chưa cho phép lưu file"); const X = await lib(); if (!X) return;
  const wb = X.utils.book_new(), add = (n, rows, w) => { const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = w; X.utils.book_append_sheet(wb, ws, n); };
  add("Nhap", L, L[0].map((x) => ({ wch: /^Tên/.test(x) ? 26 : 15 }))); if (help) add("Huong dan", help, Array(7).fill({ wch: 16 }));
  try { await window.KPXL.downloads.save({ filename: ten, data: new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) }); toast("Đã tải file mẫu. Điền xong thì bấm Nhập từ file."); } catch { toast("Chưa tải được file mẫu, thử lại"); }
}
const where = () => (A().OTS.tab === "b" ? A().OTS.br : ""), place = (br) => (br ? A().BRS[br]?.name || "chi nhánh" : "cửa hàng chính");

async function template() {
  if (!window.KPXL.downloads) return toast("Thiết bị này chưa cho phép lưu file");
  const L = xlTemplate(prods()); if (L.length < 2) return toast("Chưa có mã hàng nào. Tạo mã hàng trước rồi tải file mẫu.");
  const X = await lib(); if (!X) return;
  const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(L); ws["!cols"] = [{ wch: 18 }, { wch: 16 }, { wch: 10 }, { wch: 12 }]; X.utils.book_append_sheet(wb, ws, "Ton dau ky");
  try { await window.KPXL.downloads.save({ filename: "mau-ton-dau-ky.xlsx", data: new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) }); toast("Đã tải file mẫu. Điền cột Số lượng, dòng nào không có hàng thì để trống."); } catch { toast("Chưa tải được file mẫu, thử lại"); }
}
async function pick(f, xem = show) {
  if (!f) return; if (f.size > 1e7) return toast("File lớn quá 10 MB"); const X = await lib(); if (!X) return;
  let aoa; try { const wb = X.read(new Uint8Array(await f.arrayBuffer()), { type: "array" }); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "", blankrows: true }); } catch { return toast("Không đọc được file này. Chọn file Excel (.xlsx, .xls) hoặc CSV."); }
  xem(aoa);
}
function show(aoa) {
  const br = where(), R = xlParse(aoa, prods()); if (!R.rows.length) return toast("File chưa có dòng nào điền số lượng");
  const S = br ? A().brStock(br) : null, now = (r) => +((br ? S[r.code] : A().P[r.code]?.stock) || {})[r.color + "__" + r.size] || 0;
  const had = new Set((A().OT.rows || []).filter((r) => (br ? r.k === "b" && r.br === br : r.k === "p")).flatMap((r) => (r.lines || []).map((l) => l.code || r.code))), again = [...new Set(R.rows.filter((r) => !r.err && had.has(r.code)).map((r) => r.code))];
  const L = [...R.rows.filter((r) => r.err), ...R.rows.filter((r) => !r.err)], ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpxl"; ov.style.zIndex = 9400;
  ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>Xem trước tồn đầu kỳ, ${h(place(br))}</h2>
<p style="margin:0 0 6px"><b>${vn(R.ok)}</b> dòng đúng, <b>${vn(R.sum)}</b> cái${R.bad ? ` · <b style="color:#b91c1c">${vn(R.bad)} dòng sai, sẽ không nhập</b>` : ""}</p>
${again.length ? `<p class="note" style="margin:0 0 6px">Đã nhập tồn đầu kỳ trước đó cho: <b>${h(again.slice(0, 12).join(", "))}${again.length > 12 ? "…" : ""}</b>. Lưu nữa thì số cộng thêm.</p>` : ""}
<div class="kpxt"><table><thead><tr><th>Dòng</th><th>Mã</th><th>Màu</th><th>Size</th><th class="q">Đang có</th><th class="q">Nhập</th></tr></thead><tbody>${L.slice(0, 500).map((r) => `<tr class="${r.err ? "e" : r.dup ? "d" : ""}"><td>${r.n}</td><td><b>${h(r.code)}</b>${r.err ? `<small>${h(r.err)}</small>` : r.dup ? `<small>Trùng dòng ${r.dup}, cộng dồn</small>` : ""}</td><td>${h(r.color)}</td><td>${h(r.size || (r.err ? "" : "SL tổng"))}</td><td class="q">${r.err ? "" : vn(now(r))}</td><td class="q"><b>${r.err ? h(r.qty) : "+" + vn(r.qty)}</b></td></tr>`).join("")}</tbody></table></div>${L.length > 500 ? `<p class="hint">Đang hiện 500 dòng đầu trong ${vn(L.length)} dòng.</p>` : ""}
<div class="row" style="gap:8px;margin-top:10px"><button class="btn" data-xy data-nopin${R.ok ? "" : " disabled"}>${R.bad ? `Nhập ${vn(R.ok)} dòng đúng` : "Lưu tồn đầu kỳ"}</button><button class="btn g" data-xn data-nopin>Không nhập</button></div></div>`;
  $("[data-xn]", ov).onclick = () => ov.remove();
  $("[data-xy]", ov).onclick = () => {
    ov.remove(); const O = A().OTS, st = br ? (O.B[br] ||= {}) : O.P;
    for (const [code, c] of Object.entries(xlCells(R.rows))) st[code] = { ...st[code], ...c };
    A().dirty = true; A().otDraw(); const b = $("#otw [data-otsv]"); if (b) window.kpOt.commit(b); // không đồng ý ở hộp hỏi thì số vẫn nằm trong màn nhập để sửa tay
  };
  document.body.appendChild(ov);
}
/* ---------- vải, NVL và tạo mã mới (CR-091) ---------- */
const TEN = { p: "mã hàng", f: "mã vải", m: "mã NVL" }, DV = { p: "cái", f: "m", m: "" };
const may = (k) => { const a = A(); try { return !a.myBr() && a.R("f_edit") && (k === "p" ? a.R("p_add") : a.R("i_edit")); } catch { return false; } };
// Bảng xem trước dùng chung: L các dòng đã đọc, cot [[tiêu đề, khóa]], go() khi bấm lưu.
function bang({ title, note, R, cot, nut, dv, go }) {
  const L = [...R.rows.filter((r) => r.err), ...R.rows.filter((r) => !r.err)], ov = document.createElement("div"); document.querySelector("#kpxl")?.remove(); ov.className = "kpov"; ov.id = "kpxl"; ov.style.zIndex = 9400;
  ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>${h(title)}</h2><p style="margin:0 0 6px"><b>${vn(R.ok)}</b> dòng đúng${R.sum ? `, <b>${R.sum.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}</b> ${dv}` : ""}${R.bad ? ` · <b style="color:#b91c1c">${vn(R.bad)} dòng sai, sẽ không nhập</b>` : ""}</p>${note ? `<p class="hint" style="margin:0 0 6px">${note}</p>` : ""}
<div class="kpxt"><table><thead><tr><th>Dòng</th>${cot.map(([t]) => `<th>${t}</th>`).join("")}</tr></thead><tbody>${L.slice(0, 500).map((r) => `<tr class="${r.err ? "e" : r.dup ? "d" : ""}"><td>${r.n}</td>${cot.map(([, k], i) => `<td>${i ? h(r[k]) : `<b>${h(r[k])}</b>${r.err ? `<small>${h(r.err)}</small>` : r.dup ? `<small>Trùng dòng ${r.dup}, cộng dồn</small>` : ""}`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${L.length > 500 ? `<p class="hint">Đang hiện 500 dòng đầu trong ${vn(L.length)} dòng.</p>` : ""}
<div class="row" style="gap:8px;margin-top:10px"><button class="btn" data-xy data-nopin${R.ok ? "" : " disabled"}>${nut}</button><button class="btn g" data-xn data-nopin>Không nhập</button></div></div>`;
  $("[data-xn]", ov).onclick = () => ov.remove(); $("[data-xy]", ov).onclick = (e) => go(ov, e.currentTarget); document.body.appendChild(ov);
}
const COT = (k, keys) => XL_NEW[k].filter(([x]) => !keys || keys.includes(x)).map(([x, t]) => [t, x]);
function xemMoi(k, aoa) {
  const S = { products: A().P, mats: A().MATS, partners: A().PA, msup: A().MSUP }, D = window.kpDup;
  const R = xlNew(aoa, k, { has: (code) => !!D.codeTaken(S, k === "p" ? "products" : "mats", code), codeBad: (c) => D.codeBad(c) });
  if (!R.rows.length) return toast("File chưa có dòng nào được điền"); if (R.codes > 2000) return toast("Mỗi lần nhập tối đa 2.000 mã. Chia file ra nhập nhiều lần.");
  bang({ title: `Xem trước, tạo ${TEN[k]} mới`, note: "Số lượng tính là tồn đầu kỳ: không tạo phiếu mua, không ghi nợ, không trừ quỹ.", R, cot: COT(k), nut: `Tạo ${vn(R.codes)} mã`, dv: DV[k], go: async (ov, b) => {
    b.disabled = true; b.textContent = "Đang lưu…"; const last = (R.body.products || R.body.mats).at(-1)?.code;
    const ok = await window.kpOt.quick(R.body, () => !!(k === "p" ? A().P : A().MATS)[last]); if (!ok) { b.disabled = false; b.textContent = `Tạo ${vn(R.codes)} mã`; return; }
    ov.remove(); toast(`Đã tạo ${vn(R.codes)} ${TEN[k]}${R.sum ? `, tồn đầu kỳ ${R.sum.toLocaleString("vi-VN")} ${DV[k]}` : ""}`); if (k === "f" && $("#fabhw")) window.KPXL.fabHub(); if (k === "m") window.KPXL.renderInv();
  } });
}
function xemDien(k, aoa) {
  const R = xlFill(aoa, k, { ...A().MATS, ...(window.kpOt.drafts()?.mats || {}) }); if (!R.rows.length) return toast(`File chưa có dòng nào điền ${k === "f" ? "số mét" : "số lượng"}`);
  bang({ title: `Xem trước tồn đầu kỳ, ${k === "f" ? "vải" : "NVL"}`, note: "Số này cộng thêm vào tồn đang có.", R, cot: COT(k, XL_FILL[k]), nut: R.bad ? `Nhập ${vn(R.ok)} dòng đúng` : "Lưu tồn đầu kỳ", dv: DV[k], go: (ov) => {
    ov.remove(); const O = A().OTS; for (const [id, c] of Object.entries(R.cells)) if (k === "m") O.M[id] = c; else O.F[id] = { ...O.F[id], ...c };
    A().dirty = true; A().otDraw(); const b = $("#otw [data-otsv]"); if (b) window.kpOt.commit(b);
  } });
}
// Hộp Tạo từ Excel ở màn Kho, Vải, NVL
function moi(k) {
  if (!may(k)) return toast("Bạn chưa được cấp quyền tạo mã và nhập tồn đầu kỳ"); document.querySelector("#kpxl")?.remove(); const ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpxl"; ov.style.zIndex = 9400;
  ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>Tạo ${TEN[k]} từ Excel</h2><p style="margin:0 0 10px">Tải file mẫu, điền mỗi dòng một ${k === "m" ? "mã" : k === "f" ? "màu của mã" : "màu, một size của mã"}, rồi chọn lại file đó. App cho xem trước rồi mới lưu.</p><div class="kpxlb"><button type="button" class="btn g" data-xm data-nopin>Tải file mẫu</button><button type="button" class="btn" data-xf data-nopin>Nhập từ file</button></div><input type="file" accept=".xlsx,.xls,.csv" hidden><div class="row" style="margin-top:4px"><button type="button" class="btn g s" data-xn data-nopin>Đóng</button></div></div>`;
  const f = $("input", ov); $("[data-xn]", ov).onclick = () => ov.remove(); $("[data-xf]", ov).onclick = () => f.click(); $("[data-xm]", ov).onclick = () => luuMau(`mau-tao-${{ p: "ma-hang", f: "ma-vai", m: "ma-nvl" }[k]}.xlsx`, xlNewTpl(k), XL_HELP[k]);
  f.onchange = (e) => { e.stopPropagation(); pick(f.files[0], (aoa) => xemMoi(k, aoa)).finally(() => { f.value = ""; }); }; document.body.appendChild(ov);
}
const tab = () => A().OTS.tab, vai = () => tab() === "f" || tab() === "m";
document.addEventListener("click", (e) => {
  const m = e.target.closest?.("[data-kpxln]"); if (m) { e.stopPropagation(); return moi(m.dataset.kpxln); }
  const b = e.target.closest?.("#otw [data-kpxl]"); if (!b) return; e.stopPropagation(); if (b.dataset.kpxl !== "mau") return $("#kpxlf")?.click();
  if (!vai()) return template(); const L = xlFillTpl(tab(), { ...A().MATS, ...(window.kpOt.drafts()?.mats || {}) }); if (L.length < 2) return toast(`Chưa có ${TEN[tab()]} nào. Tạo mã trước rồi tải file mẫu.`); luuMau(`mau-ton-dau-ky-${tab() === "f" ? "vai" : "nvl"}.xlsx`, L);
}, true);
document.addEventListener("change", (e) => { if (e.target.id !== "kpxlf") return; e.stopPropagation(); const f = e.target.files[0], k = tab(); pick(f, vai() ? (aoa) => xemDien(k, aoa) : show).finally(() => { e.target.value = ""; }); }, true);
// Nút ở màn Kho nằm cạnh nút Tạo mã và ẩn hiện theo nút đó; giao diện mới bấm hộ (NUT ở kamy-trangchu.js)
const kn = $("#knew"); if (kn) {
  kn.insertAdjacentHTML("afterend", '<button type="button" class="btn g" id="kpxlk" data-kpxln="p" data-nopin hidden>Tạo từ Excel</button>');
  const x = $("#kpxlk"), dong = () => { const v = kn.hidden || !may("p"); if (x.hidden !== v) x.hidden = v; }; new MutationObserver(dong).observe(kn, { attributes: true, attributeFilter: ["hidden"] }); setInterval(dong, 2000);
}
window.kpXl = { show, xemMoi, xemDien, moi, may, nut: (k) => (may(k) ? `<button type="button" class="btn g s" data-kpxln="${k}" data-nopin>Tạo từ Excel</button>` : ""), bar: (t) => (["p", "b", "f", "m"].includes(t) ? '<div class="kpxlb"><button type="button" class="btn" data-kpxl="file" data-nopin>📄 Nhập tồn từ Excel</button><button type="button" class="btn g" data-kpxl="mau" data-nopin>⬇ Tải file mẫu</button><input type="file" id="kpxlf" accept=".xlsx,.xls,.csv" hidden></div>' : "") };
