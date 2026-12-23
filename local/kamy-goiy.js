/*
 * Gợi ý mã ngay dưới ô tìm ở trang chủ (CR-006 phần C, docs/spec/03 mục 3.2). Nạp sau kamy-dauky.js; dữ liệu app qua
 * window.KPAPP. Danh sách mã phía dưới của app vẫn lọc như cũ; câu lệnh (bán, nhập, trả…) thì không hiện bảng gợi ý.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, q = document.getElementById("q"), bar = q?.closest(".bar"); if (!bar) return;
  const MAX = 8, memo = new WeakMap(); // mã hàng → [mã, tên] đã bỏ dấu, tính một lần
  const keyOf = (p) => { let k = memo.get(p); if (!k) memo.set(p, (k = [A().norm(p.code), A().norm(p.name || ""), A().norm([p.code, p.name, ...(p.colors || []), ...(p.sizes || [])].join(" "))])); return k; };
  function find(t) { // mã bắt đầu bằng chữ gõ, rồi mã có chứa, rồi theo tên; mã dừng kinh doanh xếp cuối mỗi nhóm
    const W = t.split(/\s+/), L = [];
    for (const p of Object.values(A().P)) { const [c, n, all] = keyOf(p), r = c.startsWith(t) ? 0 : c.includes(t) ? 1 : W.every((w) => n.includes(w)) ? 2 : W.every((w) => all.includes(w)) ? 3 : -1; if (r >= 0) L.push([r * 2 + (p.stop ? 1 : 0), p]); }
    return L.sort((a, b) => a[0] - b[0] || String(a[1].code).localeCompare(String(b[1].code), "vi", { numeric: true })).map((x) => x[1]);
  }
  const box = document.createElement("div");
  box.id = "kpgy"; box.className = "nopdf"; box.hidden = true; box.setAttribute("role", "listbox"); box.setAttribute("aria-label", "Mã hàng gợi ý"); bar.appendChild(box);
  // Dòng gọn tổng thực tế của CR-007 (kamy-tong.js), chỉ người có quyền Xem sản xuất.
  const tg = (code) => { const L = g(() => window.kpTong.text(code), null); return L?.text ? `<small class="kptg" style="display:block">🧵 ${h(L.text)}${L.warn ? ` · ⚠ ${L.warn} đã cắt chưa giao` : ""}</small>` : ""; };
  const hide = () => { box.hidden = true; box.innerHTML = ""; };
  function fit() { // bảng nằm trọn phần màn còn thấy khi bàn phím đang mở
    if (box.hidden) return; const V = window.visualViewport, end = V ? V.offsetTop + V.height : innerHeight;
    box.style.maxHeight = Math.max(150, end - bar.getBoundingClientRect().bottom - 12) + "px";
  }
  function draw() {
    const raw = q.value.trim(), t = raw.includes("\n") ? "" : g(() => A().norm(raw), "");
    if (!t || t.length > 40 || g(() => A().isCmd(raw), false)) return hide();
    const L = find(t), qty = g(() => A().R("i_view"), false);
    box.innerHTML = L.slice(0, MAX).map((p) => {
      const n = Object.values(p.stock || {}).reduce((a, v) => a + (+v || 0), 0), im = g(() => A().imgUrl(p), "");
      return `<button type="button" role="option" data-kpgy="${h(p.code)}" data-nopin>${im ? `<img src="${h(im)}" alt="" loading="lazy">` : "<i></i>"}<span><b>${h(p.code)}</b>${p.name ? " " + h(p.name) : ""}${p.stop ? " <small>đã dừng kinh doanh</small>" : ""}${tg(p.code)}</span>${qty ? `<em>còn ${n.toLocaleString("vi-VN")}</em>` : ""}</button>`;
    }).join("") + (!L.length ? '<div class="kpgn">Không có mã nào khớp</div>' : L.length > MAX ? `<button type="button" class="kpga" data-kpgyall data-nopin>Xem tất cả ${L.length.toLocaleString("vi-VN")} mã</button>` : "");
    box.hidden = false; box.scrollTop = 0; fit();
  }
  q.addEventListener("input", draw);
  q.addEventListener("focus", () => { if (q.value.trim()) draw(); });
  q.addEventListener("keydown", (e) => { if (e.key === "Escape" || e.key === "Enter") hide(); });
  document.addEventListener("click", (e) => {
    if (e.target === q) return;
    const b = e.target.closest?.("#kpgy button"); if (!b) { if (!box.contains(e.target)) hide(); return; }
    e.preventDefault(); e.stopPropagation(); const code = b.dataset.kpgy; hide();
    if (code) return A().openProduct(code);
    q.blur(); document.getElementById("list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, true);
  window.visualViewport?.addEventListener("resize", fit);
  const st = document.createElement("style");
  st.textContent = "#v-kho .bar:has(>#kpgy){position:relative}#kpgy{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:30;overflow:auto;background:var(--bg,#fff);border:1px solid var(--line,#ddd);border-radius:14px;box-shadow:0 10px 28px rgba(0,0,0,.18);overscroll-behavior:contain}#kpgy[hidden]{display:none}#kpgy button{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:6px 12px;border:0;border-bottom:1px solid var(--line,#eee);background:none;color:inherit;font:inherit;font-size:15px;text-align:left}#kpgy button:last-child{border-bottom:0}#kpgy img,#kpgy i{flex:none;width:40px;height:40px;border-radius:8px;object-fit:cover;background:var(--soft,#f1f1f1)}#kpgy span{flex:1;min-width:0;overflow-wrap:anywhere}#kpgy small{color:var(--mut,#666)}#kpgy em{flex:none;font-style:normal;font-weight:700;font-size:14px}#kpgy .kpga{justify-content:center;font-weight:700;color:var(--ac,#e11d48)}#kpgy .kpgn{padding:14px 12px;color:var(--mut,#666)}";
  document.head.appendChild(st);
})();
