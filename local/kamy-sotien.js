/* Hiện tiền gọn: bớt 3 số cuối (CR-100). Công tắc ở Cài đặt, lưu settings/app.money3 nên áp cho mọi máy, cả chi nhánh.
 * Chỉ đổi CHỮ đang hiện trên màn hình (text node), không đụng số liệu, hàm định dạng của app: chữ tiền còn được lưu vào nhật ký, tin nhắn.
 * Ô nhập tiền (CR-113): gõ 150 là 150.000, cạnh số có chữ k. Ô được nhận theo danh sách O_TIEN, không đoán; ô tiền mới thì thêm vào đó, ô số không phải tiền thì khai trong test/onhaptien.test.mjs.
 * Mã của app đọc, ghi .value vẫn là số đầy đủ: thuộc tính value của riêng ô đó được bọc lại, chỉ chữ đang hiện trong ô là phần nghìn.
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
  /* ---------- ô nhập tiền (CR-113) ---------- */
  const O_TIEN = [
    // Quần áo
    "#fcost", "#fprice", "#fpricew", "[data-frt]", '[data-bf="price"]', '[data-bf="cost"]', '[data-bf="rmay"]', '[data-bf="rgiat"]', '[data-bf="rht"]', '[data-i][data-f="unit"]', '[data-i][data-f="line"]', "#ct-paid", "[data-mrate]", "#ipxa", "#ipya", "[data-frg]", "#ica", "#imp", '[data-li][data-f="price"]', "#mmpaid", "[data-bw]", "#bwo", "#mwpa", "[data-wage]", "#pf-a", "#vp-a", "[data-tlp]", "input#mxw", "#bc-a", "#bs-pd", "#bs-fee", "[data-shu]", "#sh-fee", "#fbkp", "#fbs", "#fby", "#fbpaid", "#mxamt", "#fxa", "#nda", '[data-f="v"]', "[data-exa]", "[data-exeb]", "#foc", "#fob", "#vba",
    "[data-kbpr]", "[data-ssg]", "[data-ssd]", "[data-ssa]", '[id^="kpbv"][id$="t"]', '[data-f="gb"]', "#fxp", "#kpsxa", "[data-crate]", '[data-kpof*="cost"]', '[data-kpof*="price"]', "[data-da]", "[data-sw]", "[data-ha]", "[data-bsp]", "[data-bspc]", "#kpgr", "#kpgw", "textarea[data-kpgc]", "[data-ghu]", "#kpgh-pd", '[data-so="fee"]', '[data-so="paid"]', '[data-giam="d"]', "#kptru", "#kpksc", "input[data-tien]", '[data-kpnvc$="|kp"]', '[data-kpnvc$="|s"]', "#kpnvp", "#kpnvpd", "#fipr", "#tgs", "#kpvc-pd", "#kpex-f", "#kpex-pd", "input[data-was]", "#kpvc-amt", "#kpfr-pd",
    // Bán vải
    "#ff-cost", "#ff-price", "#ff-si", "#bk-mp", "#bk-p", "#bk-ap", '[data-bk="price"]', '[data-bk="kgp"]', '[data-bk="ship"]', '[data-bk="sale"]', '[data-bxa="ship"]', '[data-bxa="comm"]', "[data-trs]", "[data-rss]", '[data-k="price"]', "#bp-disc", "#bp-pay", "#py-a", "#c0-c", "#c0-b", '[data-k="amount"]', '[data-k="amt"]', "#qa-p", "#fu-a", '[data-stk="sal"]', "[data-stav]", "#ex-a", "[data-pr]", "#hd-d", '[data-gn="price"]', '[data-gn="ship"]', "#cd-o", "#cd-c", "#npay", "#nspay", "#pf-ob", "[data-oq]",
  ], SEL = O_TIEN.map((x) => (/^(input|textarea)/.test(x) ? x : "input" + x)).join(","), DOI = "#fby,#fbs,#fbkp,#tgs,#kpnvp,#pf-ob,[data-kpnvc],[data-oq],[data-k]";
  const P = (e) => Object.getOwnPropertyDescriptor(e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value"), vn = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 3 });
  // Ô đổi được giữa đồng và tệ: đang là tệ thì để nguyên
  const phOf = new WeakMap(), phGoc = (e) => { const g = phOf.get(e); return g && g.gon === e.placeholder ? g.du : e.placeholder; };
  const laTe = (e) => {
    if (/tệ|¥/i.test(phGoc(e))) return true; const k = e.dataset.kpnvc;
    if (e.id === "fby") { const t = e.closest("#fabfw")?.querySelector("#kptgy"); return !t || /tệ/.test(t.textContent); }
    if (e.id === "fbkp" || e.id === "kpnvp") { const s = e.closest("#fabfw")?.querySelector("#fbs"); return !!s && /tệ/.test(phGoc(s)); }
    if (k && /\|kp$/.test(k)) { const s = e.parentElement.querySelector('[data-kpnvc$="|s"]'); return !!s && /tệ/.test(phGoc(s)); }
    if (e.id === "tgs") return !!document.querySelector('#kptg [data-tgsc="cny"].on'); if (e.id === "pf-ob") return /tệ/.test(document.querySelector("#pf-obu")?.textContent || ""); return false;
  };
  // Số đầy đủ app ghi vào ô; null: không phải số (để trống, chữ)
  const docDu = (v) => { const s = String(v ?? "").trim(); if (/^-?\d+$/.test(s)) return +s; if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Math.round(+s.replace(/\./g, "").replace(",", ".")); return /^-?\d{4,}[.,]\d{1,2}$/.test(s) ? Math.round(+s.replace(",", ".")) : null; };
  // Chữ người dùng gõ: 150 → 150.000; 45,5 → 45.500; 150k như 150; 2tr → 2.000.000; chữ khác để app tự hiểu
  const docGo = (v) => {
    const m = String(v).trim().toLowerCase().match(/^(-?)([\d.]*)(?:,(\d*))?\s*(k|tr)?$/); if (!m || !/\d/.test(m[2] + (m[3] || ""))) return null; let a = m[2], b = m[3] || "";
    if (a.includes(".") && !/^\d{1,3}(\.\d{3})+$/.test(a)) { const i = a.lastIndexOf("."); if (!m[3] && a.indexOf(".") === i) [a, b] = [a.slice(0, i), a.slice(i + 1)]; }
    return (m[1] ? -1 : 1) * Math.round(+((a.replace(/\./g, "") || "0") + "." + (b || "0")) * (m[4] === "tr" ? 1e6 : 1e3));
  };
  const nho = new WeakMap(), nang = new Set(); let go = null, cuoi = null; // go: ô đang gõ dở trong lượt này; cuoi: chữ vừa gõ, để giữ "45," khi app vẽ lại cả ô
  const ten = (e) => e.id + JSON.stringify(e.dataset);
  const layDu = (e) => { const t = P(e).get.call(e), g = nho.get(e); if (g && g.chu === t) return g.goc; const n = docGo(t); return n === null ? t : vn(n); };
  function ghiDu(e, v) {
    const s = String(v ?? ""), n = docDu(s), t = P(e).get.call(e), c = docGo(t);
    if ((e === go && (n || 0) === (c || 0) && t.trim()) || (n !== null && n === c)) { nho.set(e, { chu: t, goc: s }); return; } // "45," hay "0," đang gõ dở thì giữ chữ
    const moi = n === null ? s : vn(n / 1000); P(e).set.call(e, moi); nho.set(e, { chu: P(e).get.call(e), goc: s });
  }
  const gonPh = (e) => { const d = phGoc(e), g = d.replace(/\d{1,3}(?:\.\d{3})+|\d{4,}/g, (x) => vn(+x.replace(/\./g, "") / 1000)).replace(/(\d)k(?![\p{L}\d])/gu, "$1"); if (g !== d) { e.placeholder = g; phOf.set(e, { du: d, gon: g }); } };
  function len(e) { // ô này gõ theo nghìn
    if (!Object.hasOwn(e, "value")) {
      const v = P(e).get.call(e); Object.defineProperty(e, "value", { configurable: true, get: () => layDu(e), set: (x) => ghiDu(e, x) }); nang.add(new WeakRef(e)); ghiDu(e, v);
      if (e === document.activeElement && cuoi && Date.now() - cuoi.luc < 1500 && cuoi.ten === ten(e) && (docDu(v) || 0) === (docGo(cuoi.chu) || 0)) { P(e).set.call(e, cuoi.chu); nho.set(e, { chu: cuoi.chu, goc: v }); }
    }
    if (!e.classList.contains("kpk")) e.classList.add("kpk"); if (e.inputMode === "numeric") { e.inputMode = "decimal"; e.kpim = 1; } gonPh(e);
  }
  function xuong(e) { // trả ô về số đầy đủ
    if (!Object.hasOwn(e, "value")) return; const v = layDu(e); delete e.value; if (P(e).get.call(e) !== v) P(e).set.call(e, v); nho.delete(e); e.classList.remove("kpk"); if (e.kpim) { e.inputMode = "numeric"; delete e.kpim; } const g = phOf.get(e); if (g && e.placeholder === g.gon) e.placeholder = g.du; phOf.delete(e);
  }
  const mo = (e) => (laTe(e) ? xuong(e) : len(e)), oTrong = (r) => { if (r.nodeType !== 1) return; if (r.matches(SEL)) mo(r); r.querySelectorAll(SEL).forEach(mo); };
  const soLai = () => { document.querySelectorAll(DOI).forEach((e) => e.matches(SEL) && mo(e)); const a = document.activeElement; if (a?.matches?.(SEL)) mo(a); };
  const haHet = () => { for (const w of nang) { const e = w.deref(); if (e) xuong(e); } nang.clear(); };
  // Sửa lại chữ đang gõ trước khi app nhận: dấu chấm vừa gõ là dấu phẩy, nhóm nghìn lại, tối đa 3 số lẻ
  function sua(e, ev) {
    let t = P(e).get.call(e), c = e.selectionStart ?? t.length; if (/[^\d.,\s-]/.test(t)) return; const k = ev.inputType || "", tay = /^(insertText|insertComposition|delete)/.test(k);
    if (/^insert(Text|Comp)/.test(k) && t[c - 1] === ".") t = t.slice(0, c - 1) + "," + t.slice(c); if (!tay) { const n = docGo(t); if (n === null) return; if (/^\d+\.\d{1,2}$|^\d+\.\d{4,}$/.test(t.trim())) t = t.replace(".", ","); }
    const phai = t.slice(c).replace(/[^\d,]/g, "").length, am = t.trim()[0] === "-" ? "-" : "", s = t.replace(/[^\d,]/g, ""), i = s.indexOf(","), a = (i < 0 ? s : s.slice(0, i)).replace(/^0+(?=\d)/, ""), b = i < 0 ? "" : "," + s.slice(i + 1).replace(/,/g, "").slice(0, 3), moi = am + a.replace(/\B(?=(\d{3})+$)/g, ".") + b;
    if (moi === P(e).get.call(e)) return; P(e).set.call(e, moi); let x = moi.length; for (let n = phai; n > 0 && x > 0;) if (/[\d,]/.test(moi[--x])) n--; try { e.setSelectionRange(x, x); } catch {}
  }
  const laO = (e) => bat && e?.nodeType === 1 && Object.hasOwn(e, "value") && e.matches(SEL);
  window.addEventListener("input", (ev) => { const e = ev.target; if (!laO(e)) return; sua(e, ev); go = doi = e; cuoi = { ten: ten(e), chu: P(e).get.call(e), luc: Date.now() }; setTimeout(() => { go = null; nhac(); }); }, true);
  // Ghi lại chữ trong lúc gõ có thể làm trình duyệt (iPhone) không báo change khi rời ô, mà màn bán nhận giá ở change: thiếu thì tự báo
  let doi = null; window.addEventListener("change", (ev) => { if (ev.target === doi) doi = null; }, true);
  window.addEventListener("focusout", (ev) => { const e = ev.target; if (e !== doi) return; doi = null; if (e.isConnected) e.dispatchEvent(new Event("change", { bubbles: true })); }, true);
  // Dán số đầy đủ chép từ nơi khác (150.000, 150000 đ) thì hiểu là số đầy đủ
  window.addEventListener("paste", (ev) => {
    const e = ev.target, t = ev.clipboardData?.getData("text") || ""; if (!laO(e) || e.readOnly || e.disabled) return; const r = P(e).get.call(e); if (r && !(e.selectionStart === 0 && e.selectionEnd === r.length)) return;
    if (!/^\s*(\d{1,3}([.,]\d{3})+\s*(đ|₫|vnđ|vnd)?|\d+\s*(đ|₫|vnđ|vnd))\s*$/i.test(t)) return; ev.preventDefault(); P(e).set.call(e, ""); nho.delete(e); ghiDu(e, t.replace(/\D/g, "")); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
  }, true);
  // Số từ 10 triệu thì hiện số đầy đủ dưới ô: quen tay gõ 150000 là thành 150 triệu
  let bong = null;
  function nhac() {
    const e = document.activeElement, n = laO(e) ? docDu(layDu(e)) : 0; if (!(Math.abs(n) >= 1e7)) { if (bong) bong.hidden = true; return; }
    if (!bong) { bong = document.createElement("div"); bong.id = "kpkdu"; bong.dataset.du = ""; } if (bong.parentNode !== document.body) document.body.append(bong);
    const r = e.getBoundingClientRect(); bong.textContent = "= " + vn(n) + " đ"; bong.hidden = false; bong.style.top = r.bottom + 2 + "px"; bong.style.right = Math.max(4, document.documentElement.clientWidth - r.right) + "px";
  }
  addEventListener("focusin", () => setTimeout(nhac)); addEventListener("focusout", () => setTimeout(nhac)); addEventListener("scroll", () => bong && !bong.hidden && nhac(), true);
  const chuK = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="16"><text x="0" y="13" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="#6b7280">k</text></svg>');
  document.head.insertAdjacentHTML("beforeend", `<style>.kpk.kpk.kpk{background-image:url("data:image/svg+xml,${chuK}")!important;background-repeat:no-repeat!important;background-position:right 7px center!important;background-size:10px 16px!important;padding-right:21px!important}#kpkdu{position:fixed;z-index:99999;pointer-events:none;background:#1f2937;color:#fff;font-size:13px;font-weight:700;padding:3px 8px;border-radius:6px;white-space:nowrap}#kpkdu[hidden]{display:none}@media print{#kpkdu{display:none}}</style>`);

  const xem = () => ob.observe(document.body, { childList: true, subtree: true, characterData: true });
  const lam = (f) => { ob?.disconnect(); try { f(); } finally { if (bat && ob) { ob.takeRecords(); xem(); } } };
  const lai = () => { if (bat) lam(() => { moi(document.body, mot); oTrong(document.body); }); }, tam = () => { if (bat) lam(() => { moi(document.body, tra); haHet(); }); };
  function ve() {
    const c = !!window.__SET?.money3; if (c === bat) return; if (c) { bat = true; ob ||= new MutationObserver((R) => lam(() => { for (const r of R) if (r.type === "characterData") mot(r.target); else r.addedNodes.forEach((x) => { if (x.isConnected) { moi(x, mot); oTrong(x); } }); soLai(); })); lai(); } else { tam(); bat = false; ob.disconnect(); nhac(); }
    document.documentElement.classList.toggle("kpgon", bat);
  }
  // Nút xuất đọc chữ ngay lúc bấm: trả số đầy đủ trước khi nút chạy
  window.addEventListener("click", (e) => { if (bat && e.target.closest?.("[data-pdf],[data-pdfsh],[data-mperpdf],[data-ispdf],[data-ipdf],[data-icpdf],[data-impdf],[data-icostpdf],[data-mpdf],#tpdf,#lgpdf,[data-xpdf],[data-kppdf],[data-xl],[data-xlt]")) { tam(); setTimeout(lai); } }, true);
  addEventListener("beforeprint", tam); addEventListener("afterprint", lai);
  // Rê chuột (máy tính) xem số đầy đủ
  document.addEventListener("mouseover", (e) => { if (!bat || e.target.title || !e.target.childNodes) return; const n = [...e.target.childNodes].find((x) => x.nodeType === 3 && goc.has(x)); if (n && goc.get(n).gon === n.data) { e.target.title = goc.get(n).du.trim(); e.target.addEventListener("mouseleave", () => e.target.removeAttribute("title"), { once: true }); } });
  window.kpSt = { ve, tam, lai, gon, on: () => bat, O_TIEN };
  ve();
})();
