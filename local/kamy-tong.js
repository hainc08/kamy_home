/*
 * Tổng thực tế một mã (CR-007): thẻ mã ở trang chủ, chi tiết mã, ô Gõ mã hàng khu sản xuất, bảng gợi ý mã.
 * Luật ở tong.mjs (server ghép vào đầu file này). App gọi kpTong.line / kpTong.table thay cho mpLine / mpTable
 * (HTML_FIXES nhóm tong_thuc_te). Chỉ người có quyền Xem sản xuất (m_view) thấy; chỉ đổi phần hiển thị.
 */
(function () {
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP;
  const sum = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);
  const raw = (c) => g(() => window.kpRaw(c), {}) || {};

  // Tồn chi nhánh tính lại khi danh sách phiếu chi nhánh đổi; một lần vẽ danh sách dùng chung.
  let memo = { BM: null, BRS: null, o: {} };
  function brAll() {
    const a = A(), BM = a.BM, BRS = a.BRS;
    if (memo.BM !== BM || memo.BRS !== BRS) memo = { BM, BRS, o: {} };
    const out = [];
    for (const [id, b] of Object.entries(BRS || {})) {
      if (!b || b.status === "deleted") continue;
      memo.o[id] ||= g(() => a.brStock(id), {}) || {};
      out.push({ id, b, S: memo.o[id] });
    }
    return out;
  }

  function data(code) {
    const a = A(), p = g(() => a.P[code]);
    if (!p) return null;
    const MP = raw("mprod");
    return tongOf({
      code,
      main: sum(p.stock),
      brs: brAll().map((x) => ({ id: x.id, name: x.b.name || "Chi nhánh", n: sum(x.S[code]) })).filter((x) => x.n),
      tr: g(() => window.kpXf.total(code) - (window.kpGh ? kpGh.total(code) : 0), 0),
      dg: g(() => kpGh.total(code), 0),
      MH: g(() => a.MH, {}),
      MU: g(() => a.MU, {}),
      SORD: Object.keys(g(() => a.STG, {}) || {}),
      CO: g(() => a.CO, []),
      cutOf: (id) => { const o = {}; for (const l of MP[id]?.lines || []) if (l.to === "CUT" && l.code === code) o[l.color] = (o[l.color] || 0) + (+l.qty || 0); return o; },
      jobs: raw("cutjobs"),
      only: g(() => A().myBr(), "") || undefined,
    });
  }
  const can = () => g(() => A().R("m_view"), false);
  const num = (id) => g(() => A().ono(id), "");
  const red = (q) => (q < 0 ? ' style="color:var(--red,#c0392b)"' : "");
  const stName = (st) => g(() => A().STG[st], "") || "";

  function line(code) {
    const giu = g(() => kpGh.held(code), ""); // đang giữ cho đơn giao (CR-012)
    if (!can()) return giu;
    const L = tongLine(g(() => data(code), null));
    if (!L.text) return giu;
    return giu + `<div class="hint kptg" style="margin:2px 0 0">🧵 ${h(L.text)}${L.warn ? ` <b style="color:#c2410c;white-space:nowrap">⚠ ${L.warn} đã cắt chưa giao</b>` : ""}</div>`;
  }

  // Phiếu chờ cắt của mã (CR-049): xem, giao người cắt (mở phiếu), lập phiếu mới cho đúng mã này.
  function cho(code, t) {
    const add = g(() => A().R("m_edit") && !A().P[code].stop, false), L = t.waitRows;
    if (!L.length && !add) return "";
    return `<div id="kpcho"><h3 style="margin:14px 0 6px">✂️ Phiếu chờ cắt${L.length ? ` (${L.length})` : ""}</h3>`
      + (L.map((r) => `<button class="btn g" data-kptco="${h(r.id)}" style="display:block;width:100%;height:auto;text-align:left;white-space:normal;margin:0 0 6px;padding:8px 12px"><b>Chờ cắt ${h(num(r.id))}: ${r.q ? r.q.toLocaleString("vi-VN") + " cái" : "chưa ghi số"}</b> · ${r.who ? h(r.who) + " · " + r.st : '<span style="color:#c2410c">chưa giao người cắt, bấm để giao</span>'}${r.cos.length ? `<br><span class="hint" style="margin:0">${r.cos.map(([c, q]) => h(c) + " " + q.toLocaleString("vi-VN")).join(" · ")}</span>` : ""}</button>`).join("") || '<div class="hint" style="margin:0 0 6px">Chưa có phiếu nào chờ cắt.</div>')
      + (add ? `<button class="btn g s" data-kptnew="${h(code)}">＋ Lập phiếu cắt mã này</button>` : "") + "</div>";
  }

  function table(code) {
    if (!can()) return "";
    const t = g(() => data(code), null);
    if (!t) return "";
    if (!(t.wip || t.waitRows.length || t.tr || t.dg || t.brT)) return cho(code, t);
    const row = (a, q, o = {}) => `<tr${o.cls ? ` class="${o.cls}"` : ""}><td${o.sub ? ' style="padding-left:18px"' : ""}>${a}</td><td class="r"${red(q)}><b>${q.toLocaleString("vi-VN")}</b></td></tr>`;
    const R = [row("Kho chính", t.main)];
    if (t.brs.length) { R.push(row("Chi nhánh", t.brT)); for (const b of t.brs) R.push(row(h(b.name), b.n, { sub: 1 })); }
    if (t.tr) R.push(row("Đang chuyển", t.tr));
    if (t.dg) R.push(row("Đang giao khách", t.dg));
    if (t.wip) {
      R.push(row("Đang làm", t.wip));
      if (t.cut) R.push(row('<span style="color:#c2410c">Đã cắt, chưa giao (!)</span>', t.cut, { sub: 1 }));
      for (const s of t.stages) R.push(row(h([stName(s.st), s.name].filter(Boolean).join(" · ")), s.q, { sub: 1 }));
    }
    R.push(`<tr><td><b>Tổng thực tế</b></td><td class="r"${red(t.total)}><b>${t.total.toLocaleString("vi-VN")}</b></td></tr>`);
    if (t.wait) R.push(row('<span style="color:var(--mut)">Chờ cắt (chưa tính)</span>', t.wait));
    const co = (id, txt) => `<button class="btn g s" data-kptco="${h(id)}" style="margin:3px 6px 0 0">${txt}</button>`;
    const links = [
      ...t.cutRows.map((r) => co(r.id, `✂️ Phiếu cắt ${h(num(r.id))}: phiếu ${r.q} · đã cắt ${r.cut} · chưa giao ${r.left}`)),
    ];
    const C = t.colors.map((r) => `<tr><td>${r.kind === "wait" ? "Chờ cắt " + h(num(r.id)) : r.kind === "cut" ? '<span style="color:#c2410c">Đã cắt, chưa giao</span>' : h([stName(r.st), r.name].filter(Boolean).join(" · "))}</td><td>${h(r.co)}</td><td class="r"${red(r.q)}><b>${r.q}</b></td></tr>`);
    return `<div id="kptong"><h3 style="margin:14px 0 6px">Hàng đang ở đâu · Tổng thực tế ${t.total.toLocaleString("vi-VN")}</h3>`
      + `<div class="wrapx"><table class="mx"><tbody>${R.join("")}</tbody></table></div>`
      + (t.cut ? `<div class="hint" style="color:#c2410c">⚠ Còn ${t.cut} cái đã cắt chưa giao đi đâu.</div>` : "")
      + (links.length ? `<div>${links.join("")}</div>` : "")
      + (C.length ? `<h3 style="margin:12px 0 6px">Theo màu</h3><div class="wrapx"><table class="mx"><thead><tr><th>Nơi đang cầm</th><th>Màu</th><th>SL</th></tr></thead><tbody>${C.join("")}</tbody></table></div>` : "")
      + `</div>` + cho(code, t);
  }

  document.addEventListener("click", (e) => {
    const w = e.target.closest?.("[data-kptnew]");
    if (w) { e.stopPropagation(); return g(() => A().coNew(w.dataset.kptnew)); }
    const b = e.target.closest?.("[data-kptco]");
    if (!b) return;
    e.stopPropagation();
    g(() => { A().close(); A().coView(b.dataset.kptco); });
  }, true);

  const text = (code) => (can() ? tongLine(g(() => data(code), null)) : { text: "", warn: 0 });
  window.kpTong = { line, table, data, text };
})();
