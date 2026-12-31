/* Thông tin cửa hàng (CR-084): mục riêng trong Cài đặt, chữ in trên phiếu bán, phiếu chuyển chi nhánh, tin nhắn gửi khách.
 * Dữ liệu ở settings/app.shop: name, phone, addr, logo (có sẵn), foot (dòng cuối), bank (số tài khoản), tSale, tMove (tiêu đề phiếu), slog (giới thiệu dưới tên), qr (ảnh QR nhận tiền); slog, qr chỉ in trên tem (CR-098).
 * Cỡ chữ nhớ theo máy (localStorage kpfs, 0,7–1,6), áp cho màn bán và phiếu bán qua biến CSS --kpfs. Chỉ đổi chữ in, không đụng số liệu.
 * Nối vào app ở nhóm cua_hang trong HTML_FIXES; đọc app qua window.KPCHA. */
(function () {
  "use strict";
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPCHA, shop = () => (window.__SET || {}).shop || {};
  const GOC = { out: "Phiếu tạm tính", in: "Hàng trung chuyển nội bộ" }, KEY = { out: "tSale", in: "tMove" };
  // Tiêu đề phiếu bán (out), phiếu chuyển hàng đi chi nhánh (in).
  const tieuDe = (t) => String(shop()[KEY[t]] || "").trim() || GOC[t];

  /* ---------- cỡ chữ (máy này) ---------- */
  let co = 1;
  try { const v = +localStorage.getItem("kpfs"); if (v >= 0.7 && v <= 1.6) co = v; } catch { }
  const css = document.createElement("style");
  css.textContent = `#v-phieu[data-pt=out],#bsw[data-bt=out],.inv.kpban{zoom:var(--kpfs,1)}.pdfdoc .inv.kpban{zoom:1}#sh .inv.kpban{overflow-x:auto}
.kpck{margin-top:10px;white-space:pre-line;color:var(--ink)!important;overflow-wrap:anywhere}.kpcuoi{margin-top:10px;text-align:center;white-space:pre-line;overflow-wrap:anywhere}
.kpch>summary{cursor:pointer;font-weight:700;list-style-position:inside}.kpch>summary small{display:block;font-weight:400;font-size:13px;color:var(--mut)}
.kpch input[type=range]{width:100%;min-height:44px;accent-color:var(--ac)}`;
  document.head.appendChild(css);
  const apCo = () => document.documentElement.style.setProperty("--kpfs", co);
  apCo();
  // html2canvas không hiểu zoom nên bản in, PDF phóng từng cỡ chữ.
  function phong(box, sel) {
    if (co === 1) return;
    const E = (sel ? [...box.querySelectorAll(sel)] : [box]).flatMap((r) => [r, ...r.querySelectorAll("*")]);
    const S = E.map((e) => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), parseFloat(c.lineHeight)]; });
    E.forEach((e, i) => { const [f, l] = S[i]; if (f) e.style.setProperty("font-size", f * co + "px", "important"); if (l) e.style.setProperty("line-height", l * co + "px", "important"); });
  }

  /* ---------- chữ cuối phiếu ---------- */
  function cuoi() {
    const x = shop();
    return `${x.bank ? `<div class="inv-n kpck">Chuyển khoản: <b>${h(x.bank)}</b></div>` : ""}${x.foot ? `<div class="inv-n kpcuoi">${h(x.foot)}</div>` : ""}`;
  }

  /* ---------- tin nhắn gửi khách ---------- */
  function tin(m) {
    const a = A(), x = shop(), d = a.temData(m), mo = a.pv.partners, v = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
    // Khách trả thêm sau (Thu tiền, trả hàng) thì báo số còn nợ lúc này, không báo số lúc lập phiếu.
    const no = d.owe > 0 && m.partner ? Math.min(d.owe, Math.max(0, +a.no(m) || 0)) : d.owe, sau = d.owe > no ? `Đã trừ thêm sau đó: ${v(d.owe - no)} đ` : "";
    const tra = d.pd > 0 ? `Đã trả: ${v(d.pd)} đ` : "", con = no > 0 ? `Còn nợ: ${v(no)} đ` : d.owe < 0 ? `Trả dư: ${v(-d.owe)} đ` : "Đã thanh toán đủ";
    return [a.shopName(), `${tieuDe("out")} ${a.ono(m.id)} · ${a.when(m.at)}`, `Khách: ${d.pa ? d.pa.name : "Khách lẻ"}`, "",
      ...(m.lines || []).map((l) => `- ${l.code} ${l.color} ${a.szT(l.size)}: ${l.qty}${mo ? ` x ${v(l.unit0 ?? l.unit)} = ${v(l.qty * (+(l.unit0 ?? l.unit) || 0))}` : ""}${l.tang > 0 ? ` (tặng ${l.tang})` : ""}`), "",
      `Tổng số lượng: ${d.qty}`, ...(mo ? [...(window.kpKb ? window.kpKb.dongTin(m) : []), `Tổng tiền: ${v(d.tot)} đ`, tra, sau, con] : []), x.bank ? `Chuyển khoản: ${x.bank}` : "", x.foot || "", x.phone ? `SĐT: ${x.phone}` : ""]
      .filter((s, i, L) => s || (i === 3 || L[i - 1]?.startsWith("- "))).join("\n");
  }
  async function chep(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch { }
    const e = document.createElement("textarea"); e.value = t; e.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(e); e.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { } e.remove(); return ok;
  }
  const nut = (m) => (m.type === "out" ? `<button class="btn g" data-kptin="${h(m.id)}" data-nopin>Chép tin nhắn</button>` : "");
  document.addEventListener("click", async (e) => {
    const b = e.target.closest?.("[data-kptin]"); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    const m = A().tim(b.dataset.kptin); if (!m) return;
    A().toast((await chep(tin(m))) ? "Đã chép nội dung phiếu, dán vào Zalo hoặc tin nhắn" : "Máy không cho chép tự động", 3500);
  }, true);

  /* ---------- mục trong Cài đặt ---------- */
  const MO = new WeakMap(); let cur = null; // đang mở hay đóng, nhớ theo từng lần mở Cài đặt
  function muc(X, own, up) {
    cur = X; const s = X.shop, ds = own ? "" : " disabled";
    const o = (k, id, lab, ph = "", more = "") => `<label class="f" for="${id}">${lab}</label><input class="in" id="${id}" data-sh="${k}" placeholder="${h(ph)}" value="${h(s[k] || "")}" ${more}${ds}>`;
    const d = (k, id, lab, ph, max, r) => `<label class="f" for="${id}">${lab}</label><textarea class="in" id="${id}" data-sh="${k}" rows="${r}" placeholder="${h(ph)}" maxlength="${max}"${ds}>${h(s[k] || "")}</textarea>`;
    return `<details class="sec kpch"${MO.get(X) ? " open" : ""}><summary><span>Thông tin cửa hàng<small>In lên hóa đơn và tin nhắn gửi khách</small></span></summary>
${o("name", "ssn", "Tên cửa hàng", "kamyhome", 'maxlength="80"')}${d("slog", "ssl", "Dòng giới thiệu dưới tên cửa hàng (in trên tem)", "VD: Xưởng sản xuất trực tiếp", 200, 2)}${o("phone", "ssp", "Số điện thoại", "", 'inputmode="tel" maxlength="40"')}${o("addr", "ssa", "Địa chỉ", "", 'maxlength="160"')}
${d("foot", "ssf", "Dòng cuối hóa đơn", "VD: Cảm ơn quý khách!", 300, 3)}${d("bank", "ssb", "Số tài khoản nhận tiền", "VD: Vietcombank 0123456789 - Nguyễn Văn A", 120, 2)}
<label class="f">Ảnh mã QR của tài khoản (in cuối tem hóa đơn)</label><div class="row" style="gap:8px;align-items:center">${s.qr ? `<img src="${h(s.qr)}" alt="Mã QR" style="max-height:120px;max-width:120px;border:1px solid var(--line);border-radius:8px">` : '<span class="hint" style="margin:0">Chưa có ảnh QR</span>'}${own && up ? `<button class="btn g s" data-qrtk>${s.qr ? "Đổi ảnh QR" : "Chọn ảnh QR"}</button>` : ""}${own && s.qr ? '<button class="btn g s" data-noqrtk>Bỏ ảnh QR</button>' : ""}</div>
${o("tSale", "sst", "Tiêu đề phiếu bán", GOC.out, 'maxlength="60"')}${o("tMove", "ssm", "Tiêu đề phiếu chuyển hàng đi chi nhánh", GOC.in, 'maxlength="60"')}
<label class="f" for="kpfs">Cỡ chữ màn bán hàng và phiếu bán (máy này): <b id="kpfsv">${Math.round(co * 100)}%</b></label><input id="kpfs" type="range" min="70" max="160" step="5" value="${Math.round(co * 100)}">
<label class="f">Logo</label><div class="row" style="gap:8px;align-items:center">${s.logo ? `<img src="${h(s.logo)}" alt="Logo" style="max-height:48px;max-width:120px;border:1px solid var(--line);border-radius:8px">` : '<span class="hint" style="margin:0">Chưa có logo</span>'}${own && up ? '<button class="btn g s" data-logo>Chọn ảnh logo</button>' : ""}${own && s.logo ? '<button class="btn g s" data-nologo>Bỏ logo</button>' : ""}</div><input type="file" id="slogo" accept="image/*" hidden>
${own ? "" : '<div class="hint">Chỉ chủ shop sửa được, trừ cỡ chữ.</div>'}</details>`;
  }
  document.addEventListener("toggle", (e) => { if (cur && e.target.matches?.(".kpch")) MO.set(cur, e.target.open); }, true);
  // Kéo cỡ chữ là lưu ngay ở máy này, không tính là Cài đặt chưa lưu.
  for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => {
    if (e.target.id !== "kpfs") return;
    e.stopPropagation(); co = Math.min(1.6, Math.max(0.7, e.target.value / 100)); apCo();
    document.getElementById("kpfsv").textContent = Math.round(co * 100) + "%";
    try { localStorage.setItem("kpfs", co); } catch { }
  }, true);

  window.kpCh = { tieuDe, cuoi, tin, nut, muc, phong };
})();
