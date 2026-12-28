/*
 * Kết sổ đếm tiền mặt (CR-034). Server chèn file này sau kamy-xoa.js; app gọi kpKS.mount(rng('ks'), RG.ks) mỗi lần vẽ Kết sổ
 * (HTML_FIXES.ket_so_dem). Chỉ khi xem một ngày: ô "Tiền mặt đếm được", số trên sổ là tiền mặt cuối ngày của Tồn quỹ
 * (đã gồm tự bù CR-036, window.kpTq), số chênh thừa hoặc thiếu, nút Chốt sổ ngày lưu bản ghi ksclose/<YYYY-MM-DD>.
 * Chênh lệch chỉ để đối chiếu, không sửa Tồn quỹ. Sửa, xóa bản chốt: server đòi mật mã và lý do (guard.mjs), shim tự hỏi.
 * Ghi bản chốt cần quyền thu chi k_pay (rightcheck.mjs); người không xem được tiền không thấy phần này.
 */
(() => {
  const A = () => window.KPAPP || {};
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const key = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const vnDay = (k) => k.split("-").reverse().join("/");
  const num = (s) => { const v = String(s ?? "").replace(/[^\d]/g, ""); return v === "" ? null : +v; };
  const all = () => Object.entries((window.kpRaw && window.kpRaw("ksclose")) || {}).map(([id, d]) => ({ id, ...d })).filter((d) => d && d.day && d.status !== "deleted");
  const chenh = (d) => (d > 0 ? `Thừa ${vnd(d)} đ` : d < 0 ? `Thiếu ${vnd(-d)} đ` : "Khớp sổ");
  const mau = (d) => (d < 0 ? "pos" : d > 0 ? "neg" : "");
  // Một ngày: Hôm nay, Hôm qua, hoặc khoảng tự chọn gói trong một ngày
  const oneDay = ([f, t], g) => (g && (g.d === 1 || g.d === -4)) || (isFinite(t) && t - f < 864e5 && key(f) === key(t));
  let last = null;

  function list() {
    const L = all().sort((a, b) => (a.day < b.day ? 1 : -1));
    if (!L.length) return '<div class="hint">Chưa chốt ngày nào.</div>';
    return `<div class="wrapx"><table class="mx"><thead><tr><th>Ngày</th><th>Trên sổ</th><th>Đếm được</th><th>Chênh</th></tr></thead><tbody>${L.map((d) => `<tr><td style="text-align:left"><b>${vnDay(d.day)}</b>${d.byName ? ` <span class="hint">${esc(d.byName)}</span>` : ""}${d.note ? `<div class="hint" style="margin:0">${esc(d.note)}</div>` : ""}</td><td>${vnd(d.book)}${((n) => (n !== +d.book ? `<div class="hint" style="margin:0">nay ${vnd(n)}</div>` : ""))(Math.round(window.kpTq(+new Date(d.day + "T00:00:00") + 864e5 - 1).cash || 0))}</td><td>${vnd(d.counted)}</td><td><b class="money ${mau(+d.diff || 0)}">${chenh(+d.diff || 0)}</b></td></tr>`).join("")}</tbody></table></div>`;
  }

  function mount(r, g) {
    last = [r, g];
    const w = document.getElementById("kpks"); if (!w) return;
    const ksb = document.getElementById("ksb");
    if (!ksb || /bạn chưa được xem tiền/.test(ksb.textContent || "") || typeof window.kpTq !== "function") { w.innerHTML = ""; return; }
    const n = all().length, f = r[0], k = key(f), one = oneDay(r, g);
    let h = `<h3 style="margin:12px 0 6px">🧮 Đếm tiền mặt</h3>`;
    if (one) {
      const book = Math.round(window.kpTq(f + 864e5 - 1).cash || 0), c = all().find((d) => d.id === k);
      h += `<div class="hint" style="margin:0 0 6px">Tiền mặt trên sổ cuối ngày ${vnDay(k)}: <b class="money">${vnd(book)} đ</b>. Đếm tiền trong két rồi nhập số đếm được; chênh lệch chỉ ghi lại để đối chiếu, không sửa Tồn quỹ.</div>`;
      if (c) h += `<div class="note" style="margin:0 0 6px">Đã chốt${c.at ? " lúc " + new Date(c.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : ""}${c.byName ? " · " + esc(c.byName) : ""}: đếm ${vnd(c.counted)} đ, ${chenh(+c.diff || 0)}${+c.book !== book ? `. Sổ lúc chốt là ${vnd(c.book)} đ, nay là ${vnd(book)} đ` : ""}.</div>`;
      h += `<label class="hint" for="kpksc">Tiền mặt đếm được</label><input id="kpksc" inputmode="numeric" placeholder="Số tiền đếm được" value="${c ? vnd(c.counted) : ""}" style="width:100%;margin:2px 0 6px">
        <div id="kpksd" class="hint" style="margin:0 0 6px"></div>
        <input id="kpksn" placeholder="Ghi chú (không bắt buộc)" value="${esc(c?.note || "")}" style="width:100%;margin:0 0 6px">
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" data-kpksok>${c ? "Lưu bản chốt" : "Chốt sổ ngày"}</button>${c ? '<button class="btn g" data-kpksdel>Xóa bản chốt</button>' : ""}<button class="btn g" data-kpkslist>Các ngày đã chốt (${n})</button></div>`;
      w.dataset.book = book; w.dataset.day = k; w.dataset.end = f + 864e5 - 1;
    } else { delete w.dataset.day; delete w.dataset.book; delete w.dataset.end; h += `<div class="hint" style="margin:0 0 6px">Chọn Hôm nay hoặc một ngày để nhập tiền mặt đếm được.</div><button class="btn g" data-kpkslist>Các ngày đã chốt (${n})</button>`; }
    w.innerHTML = h + '<div id="kpksl" style="margin-top:6px;display:none"></div>';
    const inp = document.getElementById("kpksc");
    const upd = () => { const d = document.getElementById("kpksd"); if (!d || !inp) return; const v = num(inp.value); d.innerHTML = v == null ? "" : `<b class="money ${mau(v - +w.dataset.book)}">${chenh(v - +w.dataset.book)}</b>`; };
    if (inp) { inp.oninput = () => { const v = num(inp.value); if (v != null) { const p = inp.selectionStart, L = inp.value.length; inp.value = vnd(v); try { inp.setSelectionRange(p + inp.value.length - L, p + inp.value.length - L); } catch {} } upd(); }; upd(); }
    w.onclick = async (e) => {
      if (e.target.closest("[data-kpkslist]")) { const l = document.getElementById("kpksl"); const on = l.style.display === "none"; l.style.display = on ? "" : "none"; if (on) l.innerHTML = list(); return; }
      if (e.target.closest("[data-kpksok]")) {
        const v = num(inp?.value); if (v == null) return A().toast("Nhập số tiền mặt đếm được trước khi chốt.", 3000);
        const book = Math.round(window.kpTq(+w.dataset.end).cash || 0), day = w.dataset.day, // tính lại lúc bấm: máy khác có thể vừa ghi thêm
        note = (document.getElementById("kpksn")?.value || "").trim();
        if (all().some((d) => d.id === day) && window.kpPinGate && !(await window.kpPinGate("sửa bản chốt sổ ngày " + vnDay(day)))) return;
        try {
          await A().db.doc("ksclose/" + day).set({ day, book, counted: v, diff: v - book, note, at: Date.now(), by: A().me || "", byName: (A().myNm && A().myNm()) || "" });
          A().toast(`Đã chốt sổ ngày ${vnDay(day)}: ${chenh(v - book)}`, 3500);
        } catch (er) { A().toast("Chưa lưu bản chốt: " + (er && er.message || "thử lại"), 4000); }
        setTimeout(() => last && mount(...last), 300); return;
      }
      if (e.target.closest("[data-kpksdel]")) {
        const day = w.dataset.day;
        if (A().ask && !(await A().ask(`Xóa bản chốt sổ ngày ${vnDay(day)}?`, "Xóa"))) return;
        if (window.kpPinGate && !(await window.kpPinGate("xóa bản chốt sổ ngày " + vnDay(day)))) return;
        try { await A().db.doc("ksclose/" + day).delete(); A().toast("Đã xóa bản chốt", 2500); } catch (er) { A().toast("Chưa xóa được: " + (er && er.message || "thử lại"), 4000); }
        setTimeout(() => last && mount(...last), 300);
      }
    };
  }
  // Phần đếm tiền cho bản PDF Kết sổ (chỉ khi xem một ngày): tiền trên sổ, tiền đếm (ô đang nhập, không có thì bản đã chốt), chênh lệch
  function pdf() {
    try {
      const w = document.getElementById("kpks"); if (!w || !w.dataset.day) return "";
      const day = w.dataset.day, book = Math.round(window.kpTq(+w.dataset.end).cash || 0), c = all().find((d) => d.id === day);
      const v = num(document.getElementById("kpksc")?.value), cnt = v != null ? v : c ? +c.counted || 0 : null;
      const note = (document.getElementById("kpksn")?.value ?? c?.note ?? "").trim();
      return `<h3 style="margin:12px 0 6px">💵 Đếm tiền mặt</h3><div>Tiền mặt trên sổ cuối ngày ${vnDay(day)}: <b>${vnd(book)} đ</b></div>` +
        (cnt == null ? "<div>Chưa nhập tiền mặt đếm được.</div>" : `<div>Tiền mặt đếm được: <b>${vnd(cnt)} đ</b></div><div><b>${chenh(cnt - book)}</b></div>`) +
        (note ? `<div>Ghi chú: ${esc(note)}</div>` : "");
    } catch { return ""; }
  }
  window.kpKS = { mount, list, pdf };
})();
