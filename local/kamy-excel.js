/*
 * Nút Xuất Excel cạnh mọi nút Xuất PDF, và ở các màn chưa có nút nào (CR-074, docs/spec/06 mục 6.6).
 * Nút không tự lấy số: bấm hộ nút PDF của app, exportPdf (HTML_FIXES.xuat_excel) thấy cờ thì chuyển nội dung sang đây, nên kỳ, bộ lọc, quyền đúng như bản PDF.
 * Bảng dữ liệu gốc của app (EXB) dùng cho kho, khách, sản xuất, NVL, vốn…; màn khác đọc bảng và chữ đang hiện. Nút PDF mới thì thêm vào PDF; màn không có PDF thì thêm vào THEM.
 */
(function () {
  "use strict";
  const X = () => window.KPXE, g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PDF = "[data-pdf],[data-pdfsh],[data-mperpdf],[data-ispdf],[data-ipdf],[data-icpdf],[data-impdf],[data-icostpdf],[data-mpdf],#tpdf,#lgpdf,[data-xpdf],[data-kppdf]";
  let co = null; // nút PDF đang được bấm hộ
  const duoc = () => g(() => X().ok() && window.KPAPP.R("x_pdf"), false);

  /* ---------- đọc bảng, chữ đang hiện ---------- */
  const sach = (v) => (typeof v === "string" ? v.replace(/\p{Extended_Pictographic}\uFE0F?|[›▾▸]/gu, "").replace(/\s+/g, " ").trim() : v), chu = (e) => (e?.innerText || e?.textContent || "").replace(/\s+/g, " ").trim();
  function doc(el, boChu, tenMan) {
    const L = [], T = $$("table", el).filter((t) => t.getClientRects().length), H = $$("h1,h2,h3,h4,summary", el);
    T.forEach((t, i) => {
      const rows = X().exTab(t).map((r) => r.map(sach)); if (!rows.length) return;
      const h = H.filter((x) => x.compareDocumentPosition(t) & 4).at(-1), ten = (h ? h.textContent : "").replace(/[^\p{L}\p{N} ,.%/-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 26) || (T.length === 1 && String(tenMan || "").slice(0, 26)) || "Bảng " + (i + 1);
      L.push({ name: ten, rows });
    });
    if (!(boChu && L.length)) { const so = $$(".kp>*", el).filter((x) => x.getClientRects().length && $("b", x) && $("span", x)), bo = new Set(so.map((x) => (chu($("b", x)) + " " + chu($("span", x))).toLowerCase())), da = (t) => bo.has(String(t).trim().toLowerCase()); // ô số lớn: tách thành hai cột tên, số
      const c = X().exLines(el).filter((r) => !da(r.join(" "))).map((r) => r.map(sach)).filter((r) => r.some((v) => v !== "")); if (so.length) L.unshift({ name: "Số chính", rows: so.map((x) => [sach(chu($("span", x))), X().exVal(chu($("b", x)))]), head: false });
      if (c.length) L.push({ name: L.length ? "Nội dung" : "Danh sách", rows: c, head: false }); }
    return L;
  }
  function ngoai(html, boChu, ten) { // nội dung dựng riêng cho PDF: gắn tạm ngoài màn hình để đọc
    const d = document.createElement("div"); d.className = "pdfdoc"; d.setAttribute("aria-hidden", "true"); d.innerHTML = html;
    document.body.append(d); try { return doc(d, boChu, ten); } finally { d.remove(); }
  }
  const bo = (S, cot) => S.map((s) => { const i = s.rows[0].map((t, n) => (cot.includes(t) ? n : -1)).filter((n) => n >= 0); return i.length ? { ...s, rows: s.rows.map((r) => r.filter((_, n) => !i.includes(n))) } : s; });
  const dong = (S) => S.some((s) => s.rows.length > 1); // có số liệu, không chỉ dòng tiêu đề

  /* ---------- màn có dữ liệu gốc ---------- */
  const GOC = {
    "v-kho": () => { const c = X().maKho(), S = X().EXB.kho().map((s) => ({ ...s, rows: s.rows.filter((r, i) => !i || c.has(r[0])) })); return window.KPAPP.R("p_cost") ? S : bo(S, ["Giá vốn", "Tiền vốn tồn"]); },
    "v-khach": () => X().khach(),
    "v-chat": () => X().chat(),
    mper: () => X().EXB.prod(X().tab()), mov: () => X().EXB.prod(""),
    icl: () => X().EXB.capital(), iml: () => X().EXB.nvl(), icc: () => X().EXB.cost(), isl: () => X().EXB.sup(),
  };
  function xuat(src, ten, goc) {
    const b = co; co = null; const title = ten || (b?.closest("#sh") && chu($("#sh h2")).replace(/^[^\p{L}\p{N}]+/u, "")) || goc || "Bảng số liệu"; const chinh = !!b?.matches("[data-pdf],#tpdf,#lgpdf,[data-kppdf]"); let S;
    if (typeof src === "string") S = ngoai(src, chinh, title);
    else { S = src.id && GOC[src.id] ? g(GOC[src.id], []) : []; if (!dong(S)) S = src.isConnected ? doc(src, chinh, title) : ngoai(src.outerHTML, chinh, title); }
    window.kpXls.cuoi = { title, sheets: S };
    return X().exXlsx(title, S);
  }

  /* ---------- màn chưa có nút PDF: [phần tử, tên, dữ liệu, chỗ đặt nút] ---------- */
  const THEM = [
    ["#pkw:not([hidden])", () => "Phiếu sắp hàng", () => X().sap(), (e) => ["beforebegin", $("#pkf", e)]],
    ["#dblw", (e) => $("h2", e).textContent, () => X().no()], ["#dbdw", (e) => $("h2", e).textContent], ["#colw", () => "Phiếu cắt hàng", () => X().cat()],
    ["#kps", () => "Phiếu đã hủy, xóa, sửa"], ["#mhw", () => "Lịch sử dùng nguyên vật liệu"], ["#sh:has(.tqk)", () => "Tồn quỹ"], ["#sh:has([data-kpvcl])", (e) => $("h2", e).textContent], ["#sh[data-kpvc]:has([data-kpvchome])", (e) => $("h2", e).textContent], ["#v-nhanvien", () => "Danh sách nhân viên"],
  ];
  const nut = (cls) => { const b = document.createElement("button"); b.type = "button"; b.className = cls.replace(/\b(gdchinh|gdpdf)\b/g, "").trim(); b.textContent = "Xuất Excel"; b.dataset.nopin = ""; return b; };
  function ve() {
    const ok = duoc();
    for (const p of $$(PDF)) {
      if (p.matches("[data-gdtap]")) continue; let b = p._xl;
      if (!b?.isConnected || b.previousElementSibling !== p) { b?.remove(); b = p._xl = nut(p.className); b.dataset.xl = ""; b._pdf = p; p.after(b); }
      const an = p.hidden || !ok; if (b.hidden !== an) b.hidden = an; if (b.style.display !== p.style.display) b.style.display = p.style.display;
    }
    THEM.forEach(([s, , , dat], i) => {
      const e = $(s); if (!e) return; let b = $(`[data-xlt="${i}"]`, e); if (!ok) return b?.remove(); if (b) return;
      if ($(PDF, e) && !dat && e.id !== "v-nhanvien") return; b = nut("btn g s"); b.dataset.xlt = i;
      const [vt, o] = dat ? dat(e) : [null, $("[data-x],[data-kpsx]", e)?.closest(".row") && $("[data-x],[data-kpsx]", e)]; if (o) return o.insertAdjacentElement(vt || "beforebegin", b);
      const w = document.createElement("div"); w.className = "row nopdf"; w.style.margin = "4px 0 8px"; w.append(b); ($("h2", e)?.closest(".row") || $("h2", e) || e.firstElementChild)?.after(w);
    });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-xl],[data-xlt]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (b.dataset.xlt != null) { const [s, ten, du] = THEM[+b.dataset.xlt], el = $(s); let S = du ? g(du, []) : []; if (!dong(S)) S = doc(el); const t = chu({ textContent: ten(el) }).replace(/^[^\p{L}\p{N}]+/u, ""); window.kpXls.cuoi = { title: t, sheets: S }; return void X().exXlsx(t, S); }
    co = b._pdf; b._pdf.click(); setTimeout(() => { co = null; }, 1500);
  }, true);
  window.kpXls = { on: () => !!co, xuat, cuoi: null, ve };
  let cho = 0; const hen = () => { if (!cho) cho = setTimeout(() => { cho = 0; g(ve); }, 60); };
  new MutationObserver(hen).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); hen(); setTimeout(hen, 1600);
})();
