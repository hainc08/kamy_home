/*
 * Màn Đơn hàng tách theo nơi (CR-110): Cửa hàng chính, Chi nhánh, Xưởng. Mỗi nơi có loại đơn riêng.
 * App gọi window.kpDon trong renderOrders, ordersPdf (nhóm don_theo_noi trong HTML_FIXES), đọc app qua window.KPDON. Chỉ hiển thị, không ghi dữ liệu.
 * Cửa hàng chính vẫn do renderOrders vẽ; phiếu nhập kho từ sản xuất, phiếu nhập NCC cho chi nhánh chuyển sang đúng nơi của nó.
 */
(function () {
"use strict";
const A = () => window.KPDON, $ = (s) => document.querySelector(s), h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const TEN = { chinh: "Cửa hàng chính", cn: "Chi nhánh", xuong: "Xưởng" };
const LCN = [["out", "Bán"], ["in", "Nhận từ kho tổng"], ["back", "Trả về kho tổng"], ["ret", "Khách trả"], ["buy", "Nhập NCC"], ["wsh", "Gửi lại xưởng"], ["xin", "Nhập khác"], ["xout", "Xuất khác"]];
let noi = "chinh", cn = "", CUOI = null, GOC = "";
const coNoi = () => ({ chinh: true, cn: !!A().brOK(), xuong: !!A().R("m_view") });
const dang = () => (coNoi()[noi] ? noi : "chinh");
const loaiCn = (m) => (m.buy ? "buy" : m.type), loaiX = (d) => (d.op === "done" ? "done" : d.op === "ot" ? "ot" : d.s0 ? "sua" : d.stage || "");
const nhanX = (d) => (d.op === "ot" ? "Tồn đầu kỳ" : d.op === "in" ? A().mOpLab(d.stage, "in") : d.op === "done" ? A().mOpLab("ht", "out") : d.s0 ? "Gửi hàng sửa" : A().mOpLab(d.stage, "out"));
const sl = (m) => (m.lines || []).reduce((a, l) => a + Math.abs(+l.qty || 0), 0);
const phieuX = () => A().MP.filter((d) => d.op !== "dmg" && (d.lines || []).length);
// Phiếu nhập kho từ hoàn thiện, phiếu nhập NCC cho chi nhánh: có chỗ riêng thì không lẫn vào cửa hàng chính
const bo = (m) => { const C = coNoi(); return (m.reason === "prod" && C.xuong) || (!!m.toBr && C.cn); };
const nhapLe = () => { const S = new Set(A().MP.map((d) => d.moveId).filter(Boolean)); return A().MV.filter((m) => m.reason === "prod" && !S.has(m.id)); }; // phiếu sản xuất không còn, phiếu kho còn

function loai(n) {
  if (n === "cn") { const co = new Set(A().BM.filter((m) => m.status !== "deleted").map(loaiCn)); return [["", "Tất cả"], ...LCN.filter(([k]) => k === "out" || k === "in" || co.has(k))]; }
  if (n === "xuong") {
    const co = new Set(phieuX().map(loaiX)); if (nhapLe().length) co.add("done");
    return [["", "Tất cả"], ...(A().CO.some((k) => k.status === "open") ? [["co", "Chờ cắt"]] : []), ...Object.keys(A().STG).filter((k) => co.has(k) || k === "cat").map((k) => [k, A().STG[k]]), ["done", "Nhập kho"], ...(co.has("sua") ? [["sua", "Hàng gửi sửa"]] : []), ...(co.has("ot") ? [["ot", "Tồn đầu kỳ"]] : [])];
  }
  return null;
}
function khung() { // hàng nút Nơi, rồi loại đơn của nơi đó
  const t = $("#dtype"); GOC ||= t.innerHTML; let w = $("#dnoi");
  if (!w) { w = document.createElement("div"); w.className = "seg nopdf"; w.id = "dnoi"; t.before(w); w.addEventListener("click", (e) => { const b = e.target.closest("[data-noi]"); if (b) doi(b.dataset.noi); }); }
  const C = coNoi(), n = dang(), K = Object.keys(TEN).filter((k) => C[k]), H = K.map((k) => `<button type="button" data-noi="${k}" class="${k === n ? "on" : ""}">${TEN[k]}</button>`).join("");
  w.hidden = K.length < 2; if (w._h !== H) { w._h = H; w.innerHTML = H; }
  const sap = A().PK.some((k) => k.status !== "done" && !k.pbr) && A().canType("pick"), L = loai(n), DT = A().DT;
  const T = (L ? L.map(([k, x]) => `<button type="button" data-t="${h(k)}">${h(x)}</button>`).join("") : GOC.replace(' class="on"', "") + (sap || DT === "pick" ? '<button type="button" data-t="pick">Sắp hàng chờ</button>' : ""));
  if (t._h !== T) { t._h = T; t.innerHTML = T; }
  let on = [...t.children].find((b) => b.dataset.t === DT); if (!on) { A().DT = ""; on = t.children[0]; } for (const b of t.children) b.classList.toggle("on", b === on);
  let s = $("#dcn"); const B = A().brList();
  if (!s) { s = document.createElement("select"); s.id = "dcn"; s.className = "in nopdf"; s.setAttribute("aria-label", "Chi nhánh"); t.after(s); s.addEventListener("change", () => { cn = s.value; A().ve(); }); }
  s.hidden = n !== "cn" || B.length < 2; if (!B.some((b) => b.id === cn)) cn = "";
  const O = `<option value="">Mọi chi nhánh</option>${B.map((b) => `<option value="${h(b.id)}">${h(b.name)}</option>`).join("")}`; if (s._h !== O) { s._h = O; s.innerHTML = O; } s.value = cn;
  const no = $("#ddebt").closest("label"); no.hidden = n === "xuong" || A().DT === "pick"; no.style.display = no.hidden ? "none" : "";
}
function doi(n) { if (n === noi) return; noi = n; A().DT = ""; $("#ddebt").checked = false; A().ve(); }

// Một dòng chung cho mọi nơi: { at, loai, ten, n, tien, no, attr }
function dong() {
  const n = dang(), DT = A().DT, PA = A().PA, kh = (id) => (id ? PA[id]?.name || "(đã xóa)" : ""), tien = A().tien;
  if (n === "chinh") return A().PK.filter((k) => k.status !== "done" && !k.pbr).map((k) => ({ at: k.at, loai: "Phiếu sắp hàng", ten: k.br ? A().brName(k.br) : kh(k.partner) || "Chưa chọn khách", lines: k.lines, n: sl(k), note: k.note, attr: `data-dpk="${h(k.id)}"`, by: A().whoN(k.by, k.byName) }));
  if (n === "cn") return A().BM.filter((m) => m.status !== "deleted" && (!cn || m.br === cn) && (!DT || loaiCn(m) === DT)).map((m) => {
    const co = tien && A().brPriced(m.type), a = co ? A().bAmt(m) : 0, pd = co ? A().bPaidOf(m) : 0;
    return { at: m.at, loai: LCN.find(([k]) => k === loaiCn(m))?.[1] || m.type, ten: A().brName(m.br), phu: m.supName || kh(m.partner) || (m.type === "out" ? "khách lẻ" : ""), lines: m.lines, n: sl(m), note: m.note, tien: a, tra: pd, no: m.type === "out" && m.partner && a - pd > 0 && !((PA[m.partner]?.xn || []).some((x) => x.br === m.br && x.at > m.at)) ? a - pd : 0, ban: m.type === "out", attr: `data-bdoc="${h(m.id)}"`, by: A().whoN(m.by, m.byName) };
  });
  if (DT === "co") return A().CO.filter((k) => k.status === "open").map((k) => ({ at: k.at, loai: "Chờ cắt", ten: [...new Set((k.lines || []).map((l) => l.code))].join(", "), lines: k.lines, n: sl(k), note: k.note, attr: `data-dco="${h(k.id)}"`, by: A().whoN(k.by, k.byName) }));
  const X = phieuX().filter((d) => !DT || loaiX(d) === DT).map((d) => ({ at: d.at, loai: nhanX(d), ten: [d.from ? A().mName(d.from) : "", [...new Set((d.lines || []).map((l) => A().mName(l.to)))].join(", ")].filter(Boolean).join(" → "), phu: [...new Set((d.lines || []).map((l) => l.code))].join(", "), lines: d.lines, n: sl(d), note: d.note, cong: A().R("m_pay") ? +d.wage || 0 : 0, attr: `data-dmp="${h(d.id)}"`, by: A().whoN(d.by, d.byName) }));
  return !DT || DT === "done" ? [...X, ...nhapLe().map((m) => ({ at: m.at, loai: "Nhập kho từ sản xuất", ten: "Kho chính phẩm", lines: m.lines, n: sl(m), note: m.note, attr: `data-ord="${h(m.id)}"`, by: A().whoN(m.by, m.byName) }))] : X;
}
// Trả true khi đã vẽ xong danh sách của nơi khác, app không vẽ nữa
function ve(from, to, q) {
  khung(); CUOI = null; const n = dang(), DT = A().DT; if (n === "chinh" && DT !== "pick") return false;
  const { norm, money, when } = A(), chua = n === "chinh" || DT === "co"; // việc đang chờ: hiện hết, không lọc theo ngày
  let L = dong().filter((x) => chua || ((x.at || 0) >= from && (x.at || 0) <= to));
  if (q) L = L.filter((x) => norm([x.loai, x.ten, x.phu, x.note, ...(x.lines || []).map((l) => `${l.code} ${l.color} ${l.size || ""}`)].join(" ")).includes(q));
  if ($("#ddebt").checked) L = L.filter((x) => x.no > 0);
  L.sort((a, b) => (b.at || 0) - (a.at || 0)); CUOI = L;
  const T = L.reduce((a, x) => a + (x.ban ? x.tien : 0), 0), C = L.reduce((a, x) => a + (x.cong || 0), 0);
  $("#dsum").textContent = `${chua ? "" : A().rngLabel("od")}${L.length} ${n === "xuong" ? "phiếu" : "đơn"} · ${L.reduce((a, x) => a + x.n, 0).toLocaleString("vi-VN")} sp${T ? " · tiền bán " + money(T) : ""}${C ? " · tiền công " + money(C) : ""}`;
  const ct = L.some((x) => x.tien), cg = L.some((x) => x.cong);
  $("#dlist").innerHTML = (L.length && window.kpGd ? `<div class="gddh nopdf" aria-hidden="true"><span>Ngày giờ</span><span>Loại</span><span>${n === "cn" ? "Chi nhánh, khách" : n === "xuong" ? "Nơi giao → nơi nhận" : "Khách"}</span><span>Sản phẩm</span><span>${ct ? "Tiền hàng" : cg ? "Tiền công" : ""}</span><span>${ct ? "Thanh toán" : ""}</span></div>` : "") + (L.slice(0, 300).map((x) => `<div class="pr gddon" ${x.attr} style="cursor:pointer"><div><div class="nm"><span class="gdl">${h(x.loai)}</span><span class="gdph"> · </span><span class="gdn">${h(x.ten)}${x.phu ? " · " + h(x.phu) : ""}</span></div>
  <div class="sb"><span class="gdt">${when(x.at)}</span><span class="gdph"> · </span><span class="gds">${x.n}<i> sp</i></span></div></div>
  <div class="bl">${x.tien ? `<b class="money">${money(x.tien)}</b><small>${x.no ? `<span class="gdtt no"><span class="pos">còn nợ ${money(x.no)}</span></span>` : x.ban ? '<span class="gdtt"><span>đã trả đủ</span></span>' : ""}</small>` : x.cong ? `<b class="money">${money(x.cong)}</b>` : ""}</div></div>`).join("") || '<div class="empty">Không có đơn nào.</div>');
  return true;
}
function pdf() { // bảng in, xuất Excel của nơi đang xem
  if (!CUOI) return ""; const v = (n) => (n ? Math.round(n).toLocaleString("vi-VN") : ""), ct = CUOI.some((x) => x.tien), cg = CUOI.some((x) => x.cong), S = (k) => CUOI.reduce((a, x) => a + (x[k] || 0), 0);
  return `<table class="ptb"><thead><tr><th>#</th><th>Ngày giờ</th><th>Loại</th><th>${dang() === "xuong" ? "Nơi giao → nơi nhận" : "Nơi, khách"}</th><th>Người làm</th><th>Mã hàng</th><th class="r">SL</th>${ct ? '<th class="r">Tiền hàng</th><th class="r">Đã trả</th><th class="r">Còn nợ</th>' : ""}${cg ? '<th class="r">Tiền công</th>' : ""}</tr></thead><tbody>${CUOI.map((x, i) => `<tr><td>${i + 1}</td><td>${A().when(x.at)}</td><td>${h(x.loai)}</td><td>${h(x.ten)}${x.phu && dang() === "cn" ? " · " + h(x.phu) : ""}</td><td>${h(x.by)}</td><td>${h([...new Set((x.lines || []).map((l) => l.code))].join(", "))}</td><td class="r">${x.n}</td>${ct ? `<td class="r">${v(x.tien)}</td><td class="r">${v(x.tra)}</td><td class="r">${v(x.no)}</td>` : ""}${cg ? `<td class="r">${v(x.cong)}</td>` : ""}</tr>`).join("") || '<tr><td colspan="7">Không có đơn nào.</td></tr>'}</tbody><tfoot><tr><td colspan="6">Tổng ${CUOI.length} dòng</td><td class="r">${S("n")}</td>${ct ? `<td></td><td></td><td class="r">${v(S("no"))}</td>` : ""}${cg ? `<td class="r">${v(S("cong"))}</td>` : ""}</tr></tfoot></table>`;
}
document.addEventListener("click", (e) => {
  const r = e.target.closest?.("#dlist .pr"); if (!r) return; const d = r.dataset, tim = (L, id) => L.find((x) => x.id === id);
  if (d.bdoc) A().brDoc(d.bdoc); else if (d.dmp) { const x = tim(A().MP, d.dmp); if (x) A().viewMDoc(x); } else if (d.dpk) { const x = tim(A().PK, d.dpk); if (x) A().viewPick(x); } else if (d.dco) A().coView(d.dco);
});
window.kpDon = { ve, bo, pdf, ten: () => (dang() === "chinh" ? "" : TEN[dang()]), chinh: () => { noi = "chinh"; khung(); }, moi: () => { if ($("#v-don")?.classList.contains("on")) A().ve(); } };
})();
