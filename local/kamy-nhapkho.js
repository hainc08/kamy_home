/* Hoàn thiện nhập kho chính phẩm: ô SL tổng (nhập cả lô không chia size) và bố cục ô số lượng khu sản xuất (CR-099).
 * Màu đã chia size trong kho thì chỉ nhập theo size; màu đang ở SL tổng thì chỉ nhập SL tổng; màu chưa có hàng thì chọn một trong hai.
 * Dòng phiếu nhập tổng có size rỗng, tồn cộng vào ô SL tổng ("Màu__"), giá vốn tính theo mã và màu nên không đổi.
 * Nối vào app ở nhóm nhap_kho_tong trong HTML_FIXES. */
(function () {
  "use strict";
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPMA, so = (v) => Math.max(0, Math.round(+v || 0)), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // "s": đã chia size; "t": đang ở SL tổng; "": chưa có hàng
  const kieu = (c, co) => { const p = A().P[c], st = p?.stock || {}; return (p?.sizes || []).some((z) => +st[co + "__" + z]) ? "s" : +st[co + "__"] ? "t" : ""; };
  const tach = (tr) => { const I = $$("input[data-k]", tr), la = (i) => i.dataset.k.split("|")[2]; return { tg: I.find((i) => la(i) === ""), sz: I.filter((i) => !["", "LOSS", "EXTRA"].includes(la(i))) }; };
  const khoa1 = (i, on, vi) => { if (i.disabled !== on) i.disabled = on; i.classList.toggle("zlk", on); i.title = on ? vi : ""; for (const b of i.closest(".stp")?.querySelectorAll("button") || []) if (b.disabled !== on) b.disabled = on; };
  const tuDien = (i) => A().PRD.szauto?.[i.dataset.k] != null; // số app điền sẵn theo size lúc cắt, chưa ai sửa
  // Bảng Sửa số tồn, Kiểm kê (cửa hàng chính, chi nhánh): trên điện thoại xếp ô như màn nhập kho
  const nhan = () => { for (const t of $$("table.adjt:not(.kpnk)")) { t.classList.add("kpnk"); for (const td of $$("tbody td:not(:first-child)", t)) { const i = td.querySelector("input[data-c]"); td.dataset.l = i ? i.dataset.s || "SL tổng" : "Tổng màu"; } } };
  function khoa() {
    nhan();
    for (const tr of $$("#mlines tr[data-nk]")) {
      const [c, co] = tr.dataset.nk.split("|"), m = kieu(c, co), { tg, sz } = tach(tr); if (!tg) continue;
      const go = sz.some((i) => so(i.value) && !tuDien(i)), t = so(tg.value) > 0, cong = sz.reduce((a, i) => a + so(i.value), 0);
      khoa1(tg, m === "s" || go, m === "s" ? "Màu này đã chia size, nhập theo từng size" : "Đang nhập theo size"); for (const i of sz) khoa1(i, m === "t" || t, m === "t" ? "Màu này đang để ở SL tổng, chưa chia size" : "Đang nhập SL tổng");
      const ph = tg.disabled && cong ? cong.toLocaleString("vi-VN") : ""; if (tg.placeholder !== ph) tg.placeholder = ph; tg.classList.toggle("ztc", !!ph);
    }
  }
  const boTuDien = (tr) => { const { PRD } = A(); for (const i of tach(tr).sz) if (tuDien(i)) { delete PRD.szauto[i.dataset.k]; delete PRD.q[i.dataset.k]; i.value = ""; i.classList.remove("szred"); } };
  // Nút điền cả lô: số đang cầm trừ hao hụt, cộng thừa hàng
  const con = (c, co) => { const { PRD, cam } = A(), q = (x) => so(PRD.q[`${c}|${co}|${x}`]); return Math.max(0, (+(cam(PRD.src)[c] || {})[co] || 0) + q("EXTRA") - q("LOSS")); };
  const nut = (c, L) => (L.some((co) => (A().P[c]?.colors || []).includes(co) && kieu(c, co) !== "s") ? `<button type="button" class="btn g s" data-nkall="${h(c)}" data-nopin style="margin:0 0 8px">Nhập tổng cả lô, không chia size</button>` : "");
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#mlines [data-nkall]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const { PRD } = A(), c = b.dataset.nkall;
    for (const tr of $$("#mlines tr[data-nk]")) { const [x, co] = tr.dataset.nk.split("|"); if (x !== c || kieu(c, co) === "s") continue; for (const i of tach(tr).sz) { delete PRD.q[i.dataset.k]; if (PRD.szauto) delete PRD.szauto[i.dataset.k]; } PRD.q[`${c}|${co}|`] = String(con(c, co) || ""); }
    A().ve();
  }, true);
  document.addEventListener("input", (e) => { const i = e.target; if (!i.matches?.("#mlines tr[data-nk] input[data-k]")) return; if (i.dataset.k.split("|")[2] === "" && so(i.value)) boTuDien(i.closest("tr")); setTimeout(khoa); });

  const css = document.createElement("style"), O = "#mlines .mx .stp", K = "table.mx.kpnk";
  css.textContent = `.mx .stp>input{width:56px!important;height:40px}.mx .stp>button{width:28px;height:40px;font-size:17px}.mx .stp{gap:2px}
${O}>input{width:60px!important;height:44px;font-size:16px;font-weight:600;padding:0!important}${O}>button{width:32px!important;min-width:32px!important;height:44px;font-size:18px;border-radius:8px}.gd #mlines .mx:not(.kpnk) .stp>button{width:44px!important;min-width:44px!important}${O}{display:inline-flex;flex-wrap:nowrap;gap:2px}
${K} td.nkt input{border-style:dashed}${K} td.nkt input:disabled{border-style:solid}
@media(max-width:760px){${K},${K} tbody{display:block;width:100%;min-width:0!important}${K} thead{display:none}${K} tr{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px 4px;padding:10px 0;border-top:1px solid var(--line)}${K} tr:first-child{border-top:0;padding-top:0}
${K} td{display:block!important;padding:0!important;border:0!important;min-width:0;background:none!important;text-align:left}${K} td:first-child{grid-column:1/-1;position:static!important;font-size:16px;font-weight:700;max-width:none!important}${K} td:first-child small{display:inline!important;margin-left:8px;font-size:14px}
${K} td[data-l]::before{content:attr(data-l);display:block;margin-bottom:3px;font-size:13px;line-height:18px;font-weight:600;color:var(--mut)}${K} .stp{display:flex!important;width:100%}${K} .stp>button{flex:0 0 28px;width:28px!important;min-width:28px!important}${K} .stp>input{flex:1 1 0;width:0!important;min-width:44px!important}
${K} td.adjs{align-self:end;padding-bottom:8px!important}${K} td.mrtd{grid-column:1/-1}${K} td.mrtd::before{content:"Giá riêng màu";display:block;margin-bottom:3px;font-size:13px;font-weight:600;color:var(--mut)}${K} td.mrtd input{width:100%;max-width:180px}}`;
  document.head.append(css);
  window.kpNk = { kieu, khoa, nut };
})();
