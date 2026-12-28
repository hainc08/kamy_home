/*
 * Quét mã QR (CR-072), chỉ khi KAMY_GD=moi: nút #gdqr cạnh dấu + ở thanh đầu. Quét bằng camera hoặc chọn ảnh có mã.
 * Mã hàng của shop thì mở mã đó; QR chuyển khoản (VietQR) thì hiện ngân hàng, số tài khoản, số tiền, nội dung kèm nút sao chép; mã khác chỉ hiện chữ, không tự mở đường link.
 * Trên điện thoại có danh sách app ngân hàng (CR-073): bấm thì chép số tài khoản rồi mở app đó qua link của VietQR, link chỉ có mã app.
 * Thư viện đọc mã: local/thuvien/jsqr.js (jsQR 1.4.0, Apache-2.0), chỉ tải khi bấm quét. Ảnh, nội dung mã không rời khỏi máy. Luật đọc ở local/maqr.mjs, server.mjs ghép vào đầu file.
 */
(function () {
  "use strict";
  const G = window.kpGd, nut = document.getElementById("gdqr"); if (!G || !nut) return;
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), vn = (n) => (+n || 0).toLocaleString("vi-VN");
  let lib = null, luong = null, dang = 0, o = null, truoc = null, chep = [];
  const tai = () => (lib ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/kamy-jsqr.js"; s.onload = () => ok(window.jsQR); s.onerror = () => { lib = null; s.remove(); no(new Error("Chưa tải được phần đọc mã, kiểm tra mạng rồi thử lại")); }; document.head.append(s); }));
  const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
  function doc(nguon, w, hh, max) { const k = Math.min(1, max / Math.max(w, hh)); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(hh * k)); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(nguon, 0, 0, cv.width, cv.height); return window.jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height)?.data || ""; }
  const tat = () => { dang++; luong?.getTracks().forEach((t) => t.stop()); luong = null; };
  function dong() { tat(); if (!o) return; o.remove(); o = null; document.removeEventListener("keydown", phim, true); truoc?.focus?.({ preventScroll: true }); }
  function phim(e) {
    if (e.key === "Escape") { e.stopPropagation(); return dong(); }
    if (e.key === "Tab") { const L = [...o.querySelectorAll("button,a[href],label[tabindex]")].filter((b) => b.offsetParent), i = L.indexOf(document.activeElement); if (L.length) { e.preventDefault(); L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus(); } }
  }
  const than = (html) => { o.querySelector(".qrthan").innerHTML = html; }, bao = (t) => { const e = o?.querySelector(".qrbao"); if (e) e.textContent = t; };
  const anh = '<label class="btn g" tabindex="0">Chọn ảnh có mã QR<input type="file" accept="image/*" data-qranh hidden></label>';

  async function quet() {
    tat(); const luot = dang; than(`<div class="qrcam"><video playsinline muted autoplay></video><i aria-hidden="true"></i></div><p class="qrbao" role="status">Đang mở camera…</p><div class="row">${anh}</div>`);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "KhongCo" });
      const [, l] = await Promise.all([tai(), navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false }).then((l) => { if (luot !== dang) l.getTracks().forEach((t) => t.stop()); else luong = l; return l; })]);
      if (luot !== dang) return; const v = o.querySelector("video"); v.srcObject = l; await v.play().catch(() => {}); bao("Đưa mã QR vào giữa khung");
      while (luot === dang && o) { if (v.videoWidth) { const s = doc(v, v.videoWidth, v.videoHeight, 720); if (s && luot === dang) return kq(s); } await new Promise((r) => setTimeout(r, 160)); }
    } catch (e) {
      if (luot !== dang || !o) return; tat(); o.querySelector(".qrcam")?.remove();
      bao({ NotAllowedError: "Chưa được phép dùng camera. Cho phép camera trong cài đặt trình duyệt rồi mở lại, hoặc chọn ảnh có mã.", NotFoundError: "Máy này không có camera. Hãy chọn ảnh có mã.", KhongCo: "Trình duyệt này không mở được camera. Hãy chọn ảnh có mã." }[e.name] || e.message || "Không mở được camera. Hãy chọn ảnh có mã.");
    }
  }
  async function tuAnh(f) {
    tat(); const luot = dang; o.querySelector(".qrcam")?.remove(); bao("Đang đọc ảnh…"); const u = URL.createObjectURL(f);
    try { await tai(); const i = new Image(); i.src = u; await i.decode().catch(() => { throw new Error("Không đọc được ảnh này"); }); if (luot !== dang || !o) return; for (const m of [1000, 1800, 500]) { const s = doc(i, i.naturalWidth, i.naturalHeight, m); if (s) return kq(s); } bao("Không thấy mã QR trong ảnh. Chọn ảnh rõ hơn, mã nằm trọn trong ảnh."); }
    catch (e) { if (o) bao(e.message); } finally { URL.revokeObjectURL(u); }
  }
  const nhoNh = (v) => { try { if (v) localStorage.setItem("kpnh", v); return localStorage.getItem("kpnh") || ""; } catch { return ""; } };
  function dsNh() {
    if (matchMedia("(min-width:1024px)").matches) return '<p class="hint">Mở app ngân hàng trên điện thoại rồi quét thẳng mã này, hoặc sao chép từng ô ở trên.</p>';
    return `<h3 id="qrnht">Chọn ngân hàng của bạn để chuyển</h3><p class="hint">Bấm vào ngân hàng: số tài khoản được sao chép sẵn, app ngân hàng mở ra, bạn dán vào ô số tài khoản.</p><div class="qrds" role="group" aria-labelledby="qrnht">${xepNh(nhoNh()).map(([k, t]) => `<a href="${h(linkNh(k))}" target="_blank" rel="noopener noreferrer" data-qrnh="${h(k)}">${h(t)}</a>`).join("")}</div>`;
  }
  const lai = '<button type="button" class="btn g" data-qrlai>Quét mã khác</button>';
  function kq(s) {
    tat(); const K = window.KPGD, b = nganHang(s); chep = [];
    if (b?.loi) return than(`<p class="qrbao" role="status">${h(b.loi)}</p><div class="row">${lai}</div>`), dau();
    if (b) {
      const d = (t, v, c = v) => (v ? `<div><span>${t}</span><b>${h(v)}</b><button type="button" class="btn g s" data-qrchep="${chep.push(String(c)) - 1}" aria-label="Sao chép ${t.toLowerCase()}">Sao chép</button></div>` : "");
      than(`<h3>Chuyển khoản ngân hàng</h3><div class="qrnh"><div><span>Ngân hàng</span><b>${h(b.nh)}</b></div>${d("Số tài khoản", b.stk)}${b.ten ? `<div><span>Tên trên mã</span><b>${h(b.ten)}</b></div>` : ""}${d("Số tiền", b.tien ? vn(b.tien) + " đ" : "", b.tien)}${d("Nội dung", b.nd)}</div>${dsNh()}<p class="hint">Kiểm lại tên người nhận trong app ngân hàng trước khi xác nhận.</p><div class="row">${lai}</div>`); return dau();
    }
    const c = K ? maHang(s, Object.keys(K.P)) : ""; if (c) { dong(); return void moMa(c); }
    chep = [s]; than(`<h3>Không có mã hàng này</h3><p class="qrchu">${h(s.slice(0, 500))}</p><div class="row"><button type="button" class="btn g" data-qrchep="0">Sao chép</button>${lai}</div>`); dau();
  }
  const dau = () => o?.querySelector(".qrthan button")?.focus({ preventScroll: true });
  async function moMa(c) { const K = window.KPGD; if (await window.KPAPP?.leaveOk("Mở mã " + c) === false) return; try { navigator.vibrate?.(60); } catch {} K.db.moMa(c); }
  async function saoChep(t, b) {
    let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; o.append(a); a.select(); try { ok = document.execCommand("copy"); } catch {} a.remove(); }
    b.textContent = ok ? "Đã chép" : "Chưa chép được"; setTimeout(() => (b.textContent = "Sao chép"), 1800);
  }
  nut.onclick = () => {
    if (o) return; truoc = document.activeElement; o = document.createElement("div"); o.id = "gdqrv"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Quét mã QR");
    o.innerHTML = `<div class="qrhop"><div class="qrdau"><h2>Quét mã QR</h2><button type="button" class="ib" data-qrdong aria-label="Đóng">${G.ic("x")}</button></div><div class="qrthan"></div></div>`;
    o.addEventListener("click", (e) => { e.stopPropagation(); if (e.target === o || e.target.closest("[data-qrdong]")) return dong(); if (e.target.closest("[data-qrlai]")) return void quet(); const n = e.target.closest("[data-qrnh]"); if (n) { nhoNh(n.dataset.qrnh); return void saoChep(chep[0], o.querySelector("[data-qrchep]")); } const b = e.target.closest("[data-qrchep]"); if (b) saoChep(chep[+b.dataset.qrchep], b); });
    o.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("label")) { e.preventDefault(); e.target.querySelector("input").click(); } });
    o.addEventListener("change", (e) => { const f = e.target.matches("[data-qranh]") && e.target.files[0]; if (f) tuAnh(f); });
    document.body.append(o); document.addEventListener("keydown", phim, true); o.querySelector("[data-qrdong]").focus(); quet();
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden && o && luong) { tat(); than(`<p class="qrbao" role="status">Đã tắt camera khi rời màn hình.</p><div class="row">${lai}</div>`); } });
})();
