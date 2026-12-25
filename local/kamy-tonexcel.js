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
const where = () => (A().OTS.tab === "b" ? A().OTS.br : ""), place = (br) => (br ? A().BRS[br]?.name || "chi nhánh" : "cửa hàng chính");

async function template() {
  if (!window.KPXL.downloads) return toast("Thiết bị này chưa cho phép lưu file");
  const L = xlTemplate(prods()); if (L.length < 2) return toast("Chưa có mã hàng nào. Tạo mã hàng trước rồi tải file mẫu.");
  const X = await lib(); if (!X) return;
  const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(L); ws["!cols"] = [{ wch: 18 }, { wch: 16 }, { wch: 10 }, { wch: 12 }]; X.utils.book_append_sheet(wb, ws, "Ton dau ky");
  try { await window.KPXL.downloads.save({ filename: "mau-ton-dau-ky.xlsx", data: new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }) }); toast("Đã tải file mẫu. Điền cột Số lượng, dòng nào không có hàng thì để trống."); } catch { toast("Chưa tải được file mẫu, thử lại"); }
}
async function pick(f) {
  if (!f) return; if (f.size > 1e7) return toast("File lớn quá 10 MB"); const X = await lib(); if (!X) return;
  let aoa; try { const wb = X.read(new Uint8Array(await f.arrayBuffer()), { type: "array" }); aoa = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "", blankrows: true }); } catch { return toast("Không đọc được file này. Chọn file Excel (.xlsx, .xls) hoặc CSV."); }
  show(aoa);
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
document.addEventListener("click", (e) => { const b = e.target.closest?.("#otw [data-kpxl]"); if (!b) return; e.stopPropagation(); if (b.dataset.kpxl === "mau") return template(); $("#kpxlf")?.click(); }, true);
document.addEventListener("change", (e) => { if (e.target.id !== "kpxlf") return; e.stopPropagation(); const f = e.target.files[0]; pick(f).finally(() => { e.target.value = ""; }); }, true);
window.kpXl = { show, bar: (t) => (t === "p" || t === "b" ? '<div class="kpxlb"><button type="button" class="btn" data-kpxl="file" data-nopin>📄 Nhập tồn từ Excel</button><button type="button" class="btn g" data-kpxl="mau" data-nopin>⬇ Tải file mẫu</button><input type="file" id="kpxlf" accept=".xlsx,.xls,.csv" hidden></div>' : "") };
