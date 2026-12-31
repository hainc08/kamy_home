/* Hiện tiền gọn: bớt 3 số cuối (CR-100). Công tắc ở Cài đặt, lưu settings/app.money3 nên áp cho mọi máy, cả chi nhánh.
 * Chỉ đổi CHỮ đang hiện trên màn hình (text node), không đụng số liệu, ô nhập, hàm định dạng của app: chữ tiền còn được lưu vào nhật ký, tin nhắn.
 * Chữ có "đ" thì luôn đổi; số trơn trong bảng chỉ đổi khi tiêu đề cột chắc chắn là tiền (TIEN). Màn mới có số tiền không kèm "đ" thì ghi tiêu đề cột rõ, hoặc gắn data-tien.
 * Tem, bản in, PDF, Excel, hộp hỏi xác nhận, thông báo, tin nhắn, nhật ký giữ số đầy đủ. exportPdf gọi tam() để lấy lại số đầy đủ rồi lai(). */
(function () {
  "use strict";
  const CO = /(?<![\d.,])([-−]?)(\d{1,3}(?:\.\d{3})+)(\s*)(?:đ|₫|VNĐ|VND)(?![\p{L}\p{N}])/gu, TRON = /^(\s*[-−+]?)(\d{1,3}(?:\.\d{3})+)(\s*)$/, NHANH = /\d\.\d{3}/;
  const BO = "script,style,textarea,option,[contenteditable],.temdoc,.pdfdoc,.pfpdf,#kpin,#toast,#sh2,#v-chat,#chl,.pdhost,.thx,#kph,[data-du]";
  const TIEN = /^(≈\s*)?(giá(?! gia công\?)|đơn giá|công \/|tiền|thành tiền|tổng tiền|số tiền|doanh thu|lãi|lợi nhuận|vốn|còn nợ|nợ|phí|cước|chi phí|trả ngay|thanh toán|hoa hồng|giảm giá|đền|lương)/, MOHO = /^(đã trả|còn lại|trả|trừ|tổng)$/, CAI = /còn cầm|đang cầm|SL giao|SL nhận|Tổng màu|Mét|Yard/i, KHONG = /tệ|¥|tỷ giá|tỉ giá/;
  // Số tròn nghìn thì bỏ hẳn ba số 0; dưới 1 triệu mà lẻ thì giữ một số lẻ (45.678 → 45,7k)
  const gon = (s) => { const n = +s.replace(/\./g, ""), k = n / 1000; return (n % 1000 && n < 1e6 ? Math.round(k * 10) / 10 : Math.round(k)).toLocaleString("vi-VN") + "k"; };
  // Cột thứ mấy của ô, tính cả ô gộp cột và ô gộp dòng ở các dòng trên
  const cot = (td) => {
    const r = td.parentElement, s = r.parentElement; let i = 0;
    if (!s.querySelector("[rowspan]")) { for (let c = td.previousElementSibling; c; c = c.previousElementSibling) i += c.colSpan || 1; return i; }
    const con = []; for (const x of s.rows) { i = 0; for (const c of x.cells) { while (con[i] > 0) i++; if (c === td) return i; for (let k = 0; k < c.colSpan; k++) con[i + k] = c.rowSpan; i += c.colSpan; } for (let k = 0; k < con.length; k++) if (con[k] > 0) con[k]--; }
    return i;
  };
  function tieuDe(td) {
    const t = td.closest("table"), r = t?.tHead?.rows; if (!r?.length) return ""; const i = cot(td); let k = 0;
    for (const c of r[r.length - 1].cells) { if (i >= k && i < k + c.colSpan) return c.textContent.trim().toLowerCase(); k += c.colSpan; } return "";
  }
  const laTien = (n) => {
    const p = n.parentElement; if (p.closest("[data-tien]")) return true;
    if (/^\s*(đ|₫)(?![\p{L}])/u.test(n.nextSibling?.textContent || "")) return false; // "đ" nằm ở thẻ sau: để nguyên cả cụm
    const td = p.closest("td"); if (!td || td.textContent.trim() !== n.data.trim()) return false; const h = tieuDe(td); if (KHONG.test(h)) return false; if (TIEN.test(h)) return true;
    return MOHO.test(h) && !CAI.test(td.closest("table").tHead.textContent); // "Đã trả", "Còn": là số cái ở bảng hàng nhà gia công đang cầm
  };
  const goc = new WeakMap(); let bat = false, ob = null;
  function mot(n) {
    const t = n.data; if (!NHANH.test(t)) return; const p = n.parentElement; if (!p || p.closest(BO)) return;
    let s = t.replace(CO, (_, d, v) => d + gon(v)); if (s === t && TRON.test(t) && laTien(n)) s = t.replace(TRON, (_, d, v, c) => d + gon(v) + c);
    if (s !== t) { goc.set(n, { du: t, gon: s }); n.data = s; }
  }
  const moi = (r, f) => { if (r.nodeType === 3) return f(r); if (r.nodeType !== 1) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(f); };
  const tra = (n) => { const g = goc.get(n); if (g && n.data === g.gon) n.data = g.du; goc.delete(n); };
  const xem = () => ob.observe(document.body, { childList: true, subtree: true, characterData: true });
  const lam = (f) => { ob?.disconnect(); try { f(); } finally { if (bat && ob) { ob.takeRecords(); xem(); } } };
  const lai = () => { if (bat) lam(() => moi(document.body, mot)); }, tam = () => { if (bat) lam(() => moi(document.body, tra)); };
  function ve() {
    const c = !!window.__SET?.money3; if (c === bat) return; if (c) { bat = true; ob ||= new MutationObserver((R) => lam(() => { for (const r of R) if (r.type === "characterData") mot(r.target); else r.addedNodes.forEach((x) => x.isConnected && moi(x, mot)); })); lai(); } else { tam(); bat = false; ob.disconnect(); }
    document.documentElement.classList.toggle("kpgon", bat);
  }
  // Nút xuất đọc chữ ngay lúc bấm: trả số đầy đủ trước khi nút chạy
  window.addEventListener("click", (e) => { if (bat && e.target.closest?.("[data-pdf],[data-pdfsh],[data-mperpdf],[data-ispdf],[data-ipdf],[data-icpdf],[data-impdf],[data-icostpdf],[data-mpdf],#tpdf,#lgpdf,[data-xpdf],[data-kppdf],[data-xl],[data-xlt]")) { tam(); setTimeout(lai); } }, true);
  addEventListener("beforeprint", tam); addEventListener("afterprint", lai);
  // Rê chuột (máy tính) xem số đầy đủ
  document.addEventListener("mouseover", (e) => { if (!bat || e.target.title || !e.target.childNodes) return; const n = [...e.target.childNodes].find((x) => x.nodeType === 3 && goc.has(x)); if (n && goc.get(n).gon === n.data) { e.target.title = goc.get(n).du.trim(); e.target.addEventListener("mouseleave", () => e.target.removeAttribute("title"), { once: true }); } });
  window.kpSt = { ve, tam, lai, gon, on: () => bat };
  ve();
})();
