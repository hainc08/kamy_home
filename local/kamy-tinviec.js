/*
 * kamy-tinviec.js – việc đang chờ hiện thành từng dòng trong luồng tin Bàn giao (CR-115, mục 82, docs/spec/06 mục 6.4).
 * Không ghi gì: dòng việc lấy thẳng từ phiếu đang chờ, nên phiếu xong, hủy, xóa là dòng tự mất. Giờ của dòng là lúc phiếu tới tay người xem.
 * window.kpTin: tron() trộn việc vào tin của cửa hàng chính, cn() của một chi nhánh, dong() vẽ một dòng. Đọc app qua KPTIN (nhóm tin_viec trong HTML_FIXES).
 * Loại phiếu chờ mới thì thêm vào viec() hoặc viecCn(): { k, id, at, ic, t: tên, p: nội dung ngắn }, và cách mở vào MO.
 */
(function () {
  "use strict";
  if (window.KPCUT) return;
  const g = (f, d) => { try { return f(); } catch { return d; } }, N = () => window.KPTIN, A = () => window.KPAPP;
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const sl = (L) => (L || []).reduce((a, l) => a + (+l.qty || 0), 0).toLocaleString("vi-VN"), ma = (L) => [...new Set((L || []).map((l) => l.code))].join(", "), gio = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const css = document.createElement("style");
  css.textContent = `.tinv{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:6px 12px;border:1px solid var(--line,#e5e7eb);border-radius:8px;background:var(--acs,#eff4ff);color:inherit;font:inherit;font-size:15px;text-align:left;cursor:pointer}
.tinv .tt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tinv time{flex:none;font-size:13px;color:var(--mut,#64748b);font-variant-numeric:tabular-nums}`;
  document.head.appendChild(css);

  const MO = {
    co: (id) => N().coView(id), sh: (id) => N().shView(id), gh: (id) => window.kpGh.open(id), dc: (id) => window.kpDc.open(id), xf: (id, br) => window.kpXf.mo(id, br),
    pk: (id) => { const k = N().PK.find((x) => x.id === id); return k ? N().viewPick(k) : A().toast("Phiếu này vừa được làm xong"); }, cp: (id) => window.kpCn.pick(id),
  };
  // Cửa hàng chính: đúng các loại đang có ở màn Bàn giao và thanh báo Trang chủ, theo quyền của người xem
  function viec() {
    const a = N(), L = [], add = (k, ic, t, p, x) => L.push({ viec: 1, k, ic, t, p, id: x.id, at: +x.at || 0 });
    if (g(() => a.R("m_view"), false)) for (const k of a.CO) if (k.status === "open") add("co", "✂️", "Phiếu cắt " + a.ono(k.id), `${ma(k.lines)} · ${sl(k.lines)} cái`, k);
    if (g(() => a.SHOK(), false)) {
      for (const k of a.SH) if (k.status === "open" || k.status === "part") add("sh", "🚚", "Trở hàng " + a.ono(k.id), `${k.status === "part" ? "đang chia dở · " : ""}${sl(k.lines)} cái · ${ma(k.lines)}`, k);
      for (const k of a.PK) if (k.status !== "done" && !g(() => window.kpGh.live(k.id), false)) add("pk", "📋", "Sắp hàng " + a.ono(k.id), `${a.pkName(k)} · ${sl(k.lines)} cái`, k);
    }
    for (const x of g(() => window.kpGh.viec(), [])) L.push({ viec: 1, k: "gh", ic: "🛵", ...x });
    for (const x of g(() => window.kpXf.viec(""), [])) L.push({ viec: 1, k: "xf", ic: "🚚", ...x });
    for (const x of g(() => window.kpDc.viec(), [])) L.push({ viec: 1, k: "dc", ic: "⚖️", ...x });
    return L;
  }
  function viecCn(br) {
    const L = g(() => window.kpXf.viec(br), []).map((x) => ({ viec: 1, k: "xf", ic: "🚚", br, ...x })), a = N();
    if (g(() => a.SHOK(), false)) for (const k of window.kpCnPk || []) if (k.pbr === br && k.status !== "done") L.push({ viec: 1, k: "cp", ic: "📋", t: "Sắp hàng " + a.ono(k.id), p: `${g(() => a.pkName(k), "")} · ${sl(k.lines)} cái`, id: k.id, at: +k.at || 0 });
    return L;
  }
  // Tin app tự gửi lúc lập phiếu: dòng việc đã thay, ẩn khỏi luồng tin (tin vẫn còn trong dữ liệu, tìm chữ thì vẫn ra)
  const TU = [[/^✂️ Phiếu cắt hàng mới /, () => N().R("m_view")], [/^🚚 Phiếu trở hàng cho khách mới /, () => N().SHOK()], [/^📦 Phiếu sắp hàng mới /, () => N().SHOK()]];
  const tuDong = (m) => TU.some(([r, ok]) => r.test(m.text || "") && g(ok, false));
  const xep = (L) => L.sort((a, b) => (a.at || 0) - (b.at || 0));

  let cu = "";
  const dau = (V) => V.map((v) => [v.k, v.id, v.at, v.t, v.p].join("~")).join("\n");
  window.kpTin = {
    tron(L, f, t, q) {
      const V = viec(); cu = dau(V); const nq = (s) => N().norm(s);
      return xep([...(q ? L : L.filter((m) => !tuDong(m))), ...V.filter((v) => v.at >= f && v.at <= t && (!q || nq(v.t + " " + v.p).includes(q)))]);
    },
    cn: (L, br) => xep([...L, ...viecCn(br)]),
    dong: (v) => `<button type="button" class="tinv" data-tinv="${h([v.k, v.id, v.br || ""].join("|"))}" data-nopin title="${h(v.t + " · " + v.p)}"><span aria-hidden="true">${v.ic}</span><span class="tt"><b>${h(v.t)}</b> · ${h(v.p)}</span><time>${gio(v.at)}</time></button>`,
  };
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-tinv]"); if (!b) return; e.stopPropagation(); const [k, id, br] = b.dataset.tinv.split("|"); MO[k](id, br); }, true);
  // Phiếu đổi ở máy khác: vẽ lại khi danh sách việc khác đi. Không vẽ theo nhịp để khỏi mất chỗ đang cuộn.
  setInterval(() => {
    if (!N() || document.hidden) return;
    if (document.querySelector("#v-chat.on") && dau(viec()) !== cu) return void g(() => N().renderChat());
    if (document.querySelector('#ov.on #brw[data-brv="view"] #cnchat')) g(() => window.kpCn.ve());
  }, 1500);
})();
