/*
 * Giao diện mới (CR-062), phần dùng chung cho mọi màn và bảng trượt: emoji trong chữ của app thành icon, nhóm nút lọc thành ô chọn trên điện thoại.
 * Chỉ đổi cách hiện: nút gốc của app giữ nguyên trong trang, ô chọn bấm hộ nút gốc. server.mjs ghép `const ICON = {…}` ở đầu kamy-khung.js.
 */
(function () {
  "use strict";
  if (!window.kpGd) return;
  /* ---------- emoji thành icon ---------- */
  const E = { "🧑‍💼": "users", "📣": "message-square", "🗓": "calendar", "🏪": "store", "🏢": "store", "🤝": "users", "🙋": "users", "👋": "users", "🏁": "wallet", "🏆": "sparkles", "💾": "download", "♻": "history", "🔄": "history", "🔁": "undo-2", "⏰": "clock", "⏳": "clock", "🖨": "printer", "📘": "book-open", "🔐": "lock", "🧩": "grid-2x2", "🧹": "trash-2", "📂": "inbox", "📬": "inbox", "📉": "chart-column", "🧵": "layers", "🧶": "layers", "⚠": "triangle-alert", "‼": "triangle-alert", "❗": "circle-alert", "🔴": "circle-alert", "🏬": "store", "🛍": "store", "👤": "users", "👥": "users", "🧑": "users", "👑": "user-cog", "✂": "scissors", "🎨": "palette", "🖌": "palette", "🪡": "shirt", "👕": "shirt",
    "💵": "banknote", "💸": "banknote", "💳": "banknote", "💰": "wallet", "💼": "wallet", "💎": "wallet", "🏦": "landmark", "📥": "inbox", "📤": "upload", "🚚": "truck", "🛵": "truck", "🚀": "truck", "📎": "paperclip", "🧷": "paperclip", "📦": "package", "🛒": "shopping-cart", "📋": "clipboard-list", "📝": "clipboard-list", "📜": "clipboard-list",
    "🏭": "factory", "🔩": "settings", "🔨": "settings", "⚙": "settings", "📌": "pin", "🧾": "receipt", "📄": "receipt", "⬇": "download", "⬆": "upload", "🔀": "arrow-up-down", "📒": "book-open", "📖": "book-open", "✨": "sparkles", "🤖": "sparkles", "⭐": "sparkles", "🫧": "droplets", "💧": "droplets", "➕": "plus", "➖": "minus", "🔔": "bell", "🔕": "bell", "🔒": "lock", "🔑": "lock",
    "📊": "chart-column", "📈": "chart-column", "💬": "message-square", "✉": "message-square", "🎤": "mic", "📷": "image", "🖼": "image", "↩": "undo-2", "🏷": "tag", "🎁": "tag", "🔍": "search", "🔎": "search", "🧮": "calculator", "❓": "circle-help", "💡": "circle-help", "🛟": "circle-help", "ℹ": "circle-help", "🎵": "music", "🗑": "trash-2", "📍": "map-pin", "🕘": "history", "✏": "pencil", "📏": "ruler", "⚖": "ruler", "🗂": "filter", "🔢": "calculator" };
  const RX = new RegExp("(" + Object.keys(E).join("|") + ")\\uFE0F?", "u");
  // Chữ người dùng gõ (tin nhắn, ô nhập) và chữ trong ô chọn giữ nguyên
  const BO = "script,style,textarea,select,svg,#toast,.cm,.msg,[contenteditable],.noi18n";
  function chu(n) {
    if (!n.data || !RX.test(n.data)) return;
    const p = n.parentElement; if (!p || p.closest(BO)) return;
    for (let m; (m = RX.exec(n.data));) {
      const sau = n.splitText(m.index + m[0].length); n.data = n.data.slice(0, m.index);
      const t = document.createElement("template"); t.innerHTML = window.kpGd.ic(E[m[1]], "gdem").replace("<svg ", '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" ');
      sau.before(t.content); sau.data = sau.data.replace(/^\s+/, " "); n = sau;
    }
  }
  function quet(g) {
    if (g.nodeType === 3) return chu(g);
    if (g.nodeType !== 1 || g.closest("svg")) return;
    const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT), L = []; for (let n; (n = w.nextNode());) if (RX.test(n.data)) L.push(n);
    L.forEach(chu); g.querySelectorAll('input[placeholder],textarea[placeholder]').forEach((e) => { if (RX.test(e.placeholder)) e.placeholder = e.placeholder.replace(RX, "").trim(); });
  }
  /* ---------- nhóm nút lọc thành ô chọn (dưới 640px) ---------- */
  const TEN = { ptype: "Loại phiếu", mtab: "Công đoạn", gtab: "Công đoạn", itab: "Mục", kkind: "Nhóm", dtype: "Loại đơn", ytype: "Loại thanh toán", ymeth: "Hình thức", "pt-tab": "Loại giao dịch", pkf: "Trạng thái", "kptvf": "Tình trạng" };
  const tenNhom = (g) => TEN[g.id] || (g.querySelector("[data-rg]") ? "Thời gian" : "");
  const chuNut = (b) => b.textContent.replace(/\s+/g, " ").trim();
  const thay = (b) => !b.hidden && getComputedStyle(b).display !== "none";
  function chon(g) {
    const B = [...g.children].filter((b) => b.tagName === "BUTTON"); let v = g.previousElementSibling?.classList.contains("gdloc") ? g.previousElementSibling : null, s = v?.querySelector("select");
    const L = !g.hidden && B.length > 3 && B.filter((b) => b.classList.contains("on")).length === 1 && B.every((b) => chuNut(b)) ? B.filter(thay) : [];
    if (L.length < 4) { v?.remove(); g.classList.remove("gdcoc"); return; }
    if (!s) {
      v = document.createElement("div"); v.className = "gdloc nopdf"; const ten = tenNhom(g); if (ten) { v.dataset.ten = ten; const t = document.createElement("span"); t.textContent = ten; t.setAttribute("aria-hidden", "true"); v.append(t); }
      s = document.createElement("select"); s.className = "in gdchon"; s.setAttribute("aria-label", ten || "Lọc"); s.dataset.nodirty = 1; v.append(s); g.before(v);
      s.addEventListener("input", (e) => e.stopPropagation());
      s.addEventListener("change", (e) => { e.stopPropagation(); const b = s._L[s.selectedIndex]; hen(g); b?.click(); });
    }
    g.classList.add("gdcoc"); s._L = L;
    const h = L.map(chuNut).join("\n") + L.map((b) => +b.disabled).join("");
    if (s._h !== h) { s._h = h; s.replaceChildren(...L.map((b) => { const o = new Option(chuNut(b)); o.disabled = b.disabled; return o; })); }
    const i = L.findIndex((b) => b.classList.contains("on")); if (s.selectedIndex !== i) s.selectedIndex = i;
  }
  /* ---------- màn lập phiếu: tên màn là loại phiếu đang lập ---------- */
  const LP = document.querySelector("#v-phieu"), tenPhieu = () => {
    if (/^(prod|inv)$/.test(LP.dataset.pt || "")) return;
    const h = LP.querySelector(":scope>h2"), t = LP.querySelector("#ptype button.on")?.textContent.trim(); if (h && t && h.textContent !== t) h.textContent = t;
  };
  if (LP) { new MutationObserver(() => requestAnimationFrame(tenPhieu)).observe(LP, { attributes: true, attributeFilter: ["data-pt", "class"] }); tenPhieu(); }
  // Chỉ đường: nút nằm trong nhóm đã gom thành ô chọn. nut = 1 trả nút để bấm hộ, không thì trả ô chọn để khoanh đỏ
  window.kpGd.coc = (sel, nut) => {
    try { for (const b of document.querySelectorAll(sel)) { const c = !nut && b.matches(".seg.gdcoc") && b.previousElementSibling?.querySelector("select"); if (c?.offsetParent) return c; const s = b.closest(".seg.gdcoc")?.previousElementSibling?.querySelector("select"); if (s?._L?.includes(b) && s.offsetParent) return nut ? b : s; const v = b.closest(".gdgom:not(.mo)")?.querySelector(":scope>.gdvk"); if (v?.offsetParent && b !== v) return nut ? b : v; } } catch {} return null;
  };
  /* ---------- đầu màn: nút chính và "Việc khác" (dưới 640px) ---------- */
  const GOM = ".gdv main>section>.row>h2+.row,main>section>.row:first-child>.hrow,#itop>.row,#gdsx", MO = new Set();
  function gom(r) {
    const B = [...r.children].filter((b) => b.tagName === "BUTTON" && !b.classList.contains("gdvk")), L = B.filter((b) => !b.hidden && b.style.display !== "none"); let v = r.querySelector(":scope>.gdvk");
    if (L.filter((b) => b.dataset.xl == null).length < 3) { // nút Xuất Excel đi cùng Xuất PDF, không tính (CR-074)
      v?.remove(); r.classList.remove("gdgom", "mo"); B.forEach((b) => b.classList.remove("gdchinh")); return; }
    const c = r.querySelector(":scope>#rks:not([hidden])") || L.filter((b) => !b.matches(".g,.r")).at(r.closest("#itop") ? 0 : -1), k = r.closest("section")?.id + (r.id || "") + (c?.textContent || "");
    B.forEach((b) => { if (b.classList.contains("gdchinh") !== (b === c)) b.classList.toggle("gdchinh", b === c); });
    if (!v) {
      v = document.createElement("button"); v.type = "button"; v.className = "btn g gdvk nopdf"; v.dataset.nopin = 1; v.innerHTML = "Việc khác" + window.kpGd.ic("chevron-down"); r.append(v);
      v.addEventListener("click", (e) => { e.stopPropagation(); const mo = r.classList.toggle("mo"); mo ? MO.add(v._k) : MO.delete(v._k); v.setAttribute("aria-expanded", mo); });
    }
    v._k = k; r.classList.add("gdgom"); r.classList.toggle("mo", MO.has(k)); v.setAttribute("aria-expanded", MO.has(k));
  }
  const cg = new Set(); let qg = 0;
  const henGom = (r) => { cg.add(r); qg ||= requestAnimationFrame(() => { qg = 0; const L = [...cg]; cg.clear(); L.forEach((x) => x.isConnected && gom(x)); }); };
  /* Số chính của dải số: to, đứng đầu */
  const TO = [[".gdv main .kp>*", /khách đang nợ shop/i], ["#kkp>*", /khách cả shop đang nợ|tiền vốn nằm trong kho/i], ["#sh .kp>div", /công nợ hiện tại/i], ["#itop .kp>*", /lợi nhuận ròng/i], ["#prodw .kp>*", /hàng chính phẩm trong kho/i]];
  const to = () => { for (const [s, rx] of TO) document.querySelectorAll(s).forEach((e) => { const o = rx.test(e.textContent); if (e.classList.contains("gdto") !== o) e.classList.toggle("gdto", o); }); };
  // Nút đính kèm: kẹp giấy
  const kep = (g) => [...(g.matches?.(".ib.satt:not([data-gdk])") ? [g] : []), ...(g.querySelectorAll?.(".ib.satt:not([data-gdk])") || [])].forEach((b) => { if (!b.querySelector("svg")) return; b.dataset.gdk = 1; b.innerHTML = window.kpGd.ic("paperclip"); });
  let qt = 0; const henTo = () => { qt ||= requestAnimationFrame(() => { qt = 0; to(); }); };
  let q = 0; const cho = new Set();
  const hen = (g) => { cho.add(g); q ||= requestAnimationFrame(() => { q = 0; const L = [...cho]; cho.clear(); L.forEach((x) => x.isConnected && chon(x)); }); };
  const nhom = (n) => { if (n.nodeType !== 1) return; const g = n.closest(".seg"); if (g) hen(g); n.querySelectorAll?.(".seg").forEach(hen); const r = n.closest(GOM); if (r && !n.classList.contains("gdvk")) henGom(r); n.querySelectorAll?.(GOM).forEach(henGom); if (n.closest(".kp") || n.querySelector(".kp")) henTo(); kep(n); };

  quet(document.body); document.querySelectorAll(".seg").forEach(chon); document.querySelectorAll(GOM).forEach(gom); to(); kep(document);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") chu(m.target);
      else if (m.type === "attributes") { const p = m.target.parentElement; if (p?.classList.contains("seg")) hen(p); else if (m.attributeName === "hidden" && p?.matches(GOM)) henGom(p); }
      else m.addedNodes.forEach((n) => { if (n.isConnected) { quet(n); nhom(n); } });
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "disabled", "hidden"] });
})();
