/*
 * kamy-xoano.js – màn Xóa công nợ (CR-114, mục 83): chọn khách, nhà cung cấp, khách chi nhánh, nhà gia công rồi đưa số nợ về 0.
 * Luật ở xoano.mjs (server), đọc app qua KPXN (nhóm xoa_cong_no trong HTML_FIXES). Chỉ Admin, Chủ shop. Không đổi phiếu, kho, quỹ, lãi lỗ.
 * window.kpXn: nut() chỗ đặt trong Cài đặt; mo() mở màn.
 */
(function () {
  "use strict";
  if (window.KPCUT) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], N = () => window.KPXN, toast = (s, ms = 5000) => window.KPAPP.toast(s, ms);
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const tien = (v) => Math.round(Math.abs(v)).toLocaleString("vi-VN") + " đ", norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const duoc = () => { try { return !!window.kpBoss?.(); } catch { return false; } };
  const css = document.createElement("style");
  // Khung dùng lớp riêng: header, main, section, h3 đã có kiểu chung của app.
  css.textContent = `#kpxn .kpbox{width:min(760px,100%);max-width:none;height:min(92vh,900px);max-height:92vh;padding:0;display:flex;flex-direction:column;overflow:hidden}#kpxn .xnh,#kpxn .xnf{flex:none;padding:14px 16px}#kpxn .xnh{border-bottom:1px solid var(--line,#e5e7eb)}#kpxn .xnf{border-top:1px solid var(--line,#e5e7eb)}
#kpxn .xnm{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 16px 16px}#kpxn .xnd{display:flex;align-items:center;justify-content:space-between;gap:10px}#kpxn .xnd h2{margin:0;font-size:20px}#kpxn .xnt{display:flex;gap:4px;margin:10px 0 0;border-bottom:1px solid var(--line,#e5e7eb)}
#kpxn .xnt button{flex:1;min-height:44px;border:0;background:none;color:inherit;font:inherit;cursor:pointer;border-bottom:3px solid transparent}#kpxn .xnt [aria-selected=true]{font-weight:700;border-bottom-color:currentColor}
#kpxn .xngh{position:sticky;top:0;z-index:1;background:linear-gradient(rgba(100,116,139,.16),rgba(100,116,139,.16)),var(--card,#fff);margin:14px 0 0;padding:4px 8px;border-bottom:1px solid var(--line,#e5e7eb);font-weight:700}#kpxn label.xnr,#kpxn .xngh label{display:flex;align-items:center;gap:10px;min-height:44px;margin:0;cursor:pointer}#kpxn .xnr{border-bottom:1px solid var(--line,#e5e7eb);padding:4px 8px}
#kpxn input[type=checkbox]{width:22px;height:22px;flex:none;margin:0}#kpxn .xnn{flex:1;min-width:0;overflow-wrap:anywhere}#kpxn .xnn small,#kpxn .xns small{display:block;color:var(--mut,#64748b);font-weight:400;font-size:13px}#kpxn .xns{text-align:right;white-space:nowrap}#kpxn div.xnr{display:flex;align-items:center;gap:10px}#kpxn [hidden]{display:none!important}`;
  document.head.appendChild(css);

  const CHIEU = (r) => (r.g === "kh" || r.g.startsWith("b:") ? (r.v > 0 ? "khách nợ shop" : "shop nợ lại khách") : r.v > 0 ? "shop đang nợ" : "shop trả dư");
  const nhom = () => [["kh", "Khách cửa hàng chính"], ...N().br(), ["ncc", "Nhà cung cấp hàng"], ["vai", "Nhà cung cấp vải"], ["nvl", "Nhà cung cấp nguyên phụ liệu"], ...N().st().map(([k, t]) => [k, "Gia công: " + t])];
  const khoa = (r) => [r.k, r.id, r.br].join("|");
  let ov = null, L = [], CHON = new Set(), TAB = "con";

  function mo() {
    if (!duoc()) return toast("Chỉ Admin, Chủ shop mới xóa được công nợ");
    ov?.remove(); CHON = new Set(); TAB = "con"; ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpxn"; ov.style.zIndex = 8900; // dưới hộp mật mã và hộp hỏi
    ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true" aria-labelledby="kpxnt"><div class="xnh"><div class="xnd"><h2 id="kpxnt">Xóa công nợ</h2><button class="btn g" data-dong data-nopin>Đóng</button></div>
<div class="xnt" role="tablist"><button role="tab" data-tab="con" data-nopin>Đang có nợ</button><button role="tab" data-tab="da" data-nopin>Đã xóa</button></div>
<div data-tim style="margin-top:10px"><input class="in" type="search" id="kpxnq" placeholder="Tìm tên, số điện thoại" aria-label="Tìm tên, số điện thoại" autocomplete="off" style="width:100%"></div></div><div class="xnm"></div><div class="xnf"></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", bam); ov.addEventListener("change", doi); $("#kpxnq", ov).oninput = loc; ov.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); dong(); } }; ve();
  }
  const dong = () => { ov?.remove(); ov = null; };
  function ve() {
    $$("[data-tab]", ov).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === TAB)); $("[data-tim]", ov).hidden = TAB !== "con"; $(".xnf", ov).hidden = TAB !== "con";
    if (TAB === "da") return veDa();
    L = N().ds(); const co = new Set(L.map(khoa)); for (const k of CHON) if (!co.has(k)) CHON.delete(k);
    $(".xnm", ov).innerHTML = (L.length ? `<p class="hint" style="margin:12px 0 4px">Tích người cần đưa nợ về 0. Hàng hóa, phiếu, tồn quỹ và lãi lỗ giữ nguyên.</p>` : '<p class="hint" style="margin-top:16px">Không còn ai đang nợ.</p>') + nhom().map(([g, t]) => {
      const R = L.filter((r) => r.g === g).sort((a, b) => Math.abs(b.v) - Math.abs(a.v) || a.ten.localeCompare(b.ten, "vi")); if (!R.length) return "";
      const no = R.reduce((a, r) => a + Math.max(0, r.v), 0), du = R.reduce((a, r) => a + Math.max(0, -r.v), 0);
      return `<div data-g="${h(g)}"><div class="xngh"><label><input type="checkbox" data-het="${h(g)}" aria-label="Chọn tất cả ${h(t)}"><span class="xnn">${h(t)}<small>${R.length} người</small></span><span class="xns">${tien(no)}${du ? `<small>trả dư ${tien(du)}</small>` : ""}</span></label></div>${R.map((r) => `<label class="xnr" data-t="${h(norm(r.ten + " " + r.sdt))}"><input type="checkbox" data-r="${h(khoa(r))}"><span class="xnn"><b>${h(r.ten)}</b>${r.sdt ? `<small>${h(r.sdt)}</small>` : ""}</span><span class="xns"><b>${tien(r.v)}</b><small>${CHIEU(r)}</small></span></label>`).join("")}</div>`;
    }).join("");
    loc(); chan();
  }
  function loc() { const q = norm($("#kpxnq", ov).value.trim()); $$(".xnr", ov).forEach((e) => (e.hidden = !!q && !e.dataset.t.includes(q))); $$("[data-g]", ov).forEach((s) => (s.hidden = !$$(".xnr", s).some((e) => !e.hidden))); chan(); }
  const dangChon = () => L.filter((r) => CHON.has(khoa(r)));
  function tong(R) { const K = (r) => r.g === "kh" || r.g.startsWith("b:"), s = (f) => R.filter(f).reduce((a, r) => a + Math.abs(r.v), 0), thu = s((r) => K(r) === r.v > 0), tra = s((r) => K(r) !== r.v > 0); return [thu && `người khác nợ shop ${tien(thu)}`, tra && `shop nợ ${tien(tra)}`].filter(Boolean).join(", "); }
  function chan() {
    $$("[data-r]", ov).forEach((i) => (i.checked = CHON.has(i.dataset.r)));
    $$("[data-het]", ov).forEach((i) => { const R = $$(".xnr:not([hidden]) [data-r]", i.closest("[data-g]")), n = R.filter((x) => x.checked).length; i.checked = n > 0 && n === R.length; i.indeterminate = n > 0 && n < R.length; });
    const R = dangChon(); $(".xnf", ov).innerHTML = `<div style="margin:0 0 8px">${R.length ? `Đã chọn <b>${R.length}</b>: ${tong(R)}` : "Chưa chọn ai"}</div><button class="btn r" data-xoa data-nopin style="width:100%"${R.length ? "" : " disabled"}>Xóa công nợ đã chọn</button>`;
  }
  function doi(e) {
    const i = e.target; if (i.dataset.r) { if (i.checked) CHON.add(i.dataset.r); else CHON.delete(i.dataset.r); }
    else if (i.dataset.het) $$(".xnr:not([hidden]) [data-r]", i.closest("[data-g]")).forEach((x) => (i.checked ? CHON.add(x.dataset.r) : CHON.delete(x.dataset.r)));
    else return; chan();
  }
  function veDa() {
    const R = []; for (const [k, M] of N().hs()) for (const [id, d] of Object.entries(M)) for (const x of d?.xn || []) R.push({ k, id, x, ten: d.name || "(không tên)", kh: k === "pa" && d.kind !== "supplier" });
    R.sort((a, b) => b.x.at - a.x.at); const luc = (t) => new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
    $(".xnm", ov).innerHTML = R.length ? `<p class="hint" style="margin:12px 0 4px">Bấm Hoàn lại thì số nợ trở về như chưa xóa.</p>` + R.map((r) => `<div class="xnr"><span class="xnn"><b>${h(r.ten)}</b>${r.x.br ? ` · ${h(N().brTen(r.x.br))}` : ""}<small>${luc(r.x.at)} · ${h(N().who(r.x))}${r.x.why ? " · " + h(r.x.why) : ""}</small></span><span class="xns"><b>${tien(r.x.v)}</b><small>${CHIEU({ g: r.kh ? "kh" : "ncc", v: r.x.v })}</small></span><button class="btn g s" data-hoan="${h([r.k, r.id, r.x.id].join("|"))}" data-nopin aria-label="Hoàn lại nợ của ${h(r.ten)}">Hoàn lại</button></div>`).join("") : '<p class="hint" style="margin-top:16px">Chưa xóa công nợ lần nào.</p>';
  }

  // Luôn hỏi mật mã và lý do trước khi gửi. Trả true khi xong.
  async function gui(b, viec) {
    if (window.kpPinGate && !(await window.kpPinGate(viec, true))) return false;
    let r; try { const q = await fetch("/api/xoano", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) }); r = { ...(await q.json().catch(() => ({}))), status: q.status }; } catch { r = { status: 0 }; }
    if (window.kpTicket) { if (r.status === 428) window.kpTicket.dead = true; else window.kpTicket.used = Date.now(); }
    if (r.status === 200) return true;
    toast(r.error && r.error !== "ticket" ? r.error : r.status ? "Chưa lưu được, thử lại" : "Mất mạng, chưa lưu được", 6000); return false;
  }
  const hoi = (cau, nut) => new Promise((done) => {
    const o = document.createElement("div"); o.className = "kpov"; o.id = "kpxnh"; o.style.zIndex = 8950; o.innerHTML = `<div class="kpbox" role="alertdialog" aria-modal="true"><p style="margin:0 0 14px">${cau}</p><div class="row" style="gap:8px"><button class="btn r" data-y data-nopin>${nut}</button><button class="btn g" data-n data-nopin>Không</button></div></div>`;
    document.body.appendChild(o); const xong = (v) => { o.remove(); done(v); }; $("[data-y]", o).onclick = () => xong(true); $("[data-n]", o).onclick = () => xong(false); o.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); xong(false); } }; $("[data-n]", o).focus();
  });
  let ban = false;
  async function bam(e) {
    const b = e.target.closest("button"); if (!b || ban) return; const d = b.dataset;
    if ("dong" in d) return dong(); if (d.tab) { TAB = d.tab; return ve(); }
    if (!("xoa" in d) && !d.hoan) return; ban = true;
    try {
      if ("xoa" in d) {
        const R = dangChon(), T = tong(R); if (!R.length) return;
        if (!(await hoi(`Đưa công nợ của <b>${R.length === 1 ? h(R[0].ten) : R.length + " người"}</b> về 0 (${T})?<br><span class="hint">Chỉ số nợ đổi. Phiếu, hàng hóa, tồn quỹ, lãi lỗ giữ nguyên. Hoàn lại được ở thẻ Đã xóa.</span>`, "Xóa công nợ"))) return;
        if (!(await gui({ a: "xoa", rows: R.map(({ k, id, br, v, n }) => ({ k, id, br, v, n })) }, "xóa công nợ"))) { if (ov) setTimeout(() => ov && ve(), 400); return; }
        CHON.clear(); toast(`Đã xóa công nợ của ${R.length} người`);
      } else { const [k, id, x] = d.hoan.split("|"); if (!(await gui({ a: "hoan", k, id, x }, "hoàn lại công nợ đã xóa"))) return; toast("Đã hoàn lại số nợ"); }
      setTimeout(() => ov && ve(), 400); // chờ dữ liệu mới về máy
    } finally { ban = false; }
  }

  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-kpxn]")) mo(); });
  window.kpXn = { mo, duoc, nut: () => (duoc() ? '<div class="sec" id="kpxnnut"><h3>Xóa công nợ</h3><div class="hint" style="margin:0 0 8px">Đưa số nợ của khách, nhà cung cấp, chi nhánh, nhà gia công về 0 khi sổ chuyển từ cách cũ sang chưa khớp. Không đổi hàng hóa, tồn quỹ, lãi lỗ.</div><button type="button" class="btn g" data-kpxn data-nopin>Chọn người cần xóa nợ</button></div>' : "") };
})();
