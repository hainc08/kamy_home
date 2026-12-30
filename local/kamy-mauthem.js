/*
 * kamy-mauthem.js – Thêm màu khác khi giao sang hoàn thiện (CR-090). Mỗi màu đang cầm có nút mở danh sách màu của mã, chọn màu nào thì thêm một dòng nhập.
 * Số nhập nằm ở PRD.q với khóa "mã|màu gốc|nơi nhận|màu mới"; mCollect đổi thành dòng { color: màu mới, c0: màu gốc }. Luật ở mauthem.mjs.
 */
(function () {
  const K = () => window.KPMA, h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const css = document.createElement("style");
  css.textContent = `#mlines .kpmb td{text-align:left;padding:2px 6px 10px;border-top:0}#mlines .kpmb .kpmh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#mlines .kpmb .kpmr{font-size:13px}#mlines .kpmb .kpml{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#mlines .kpmb .kpml button{min-height:44px;padding:4px 14px;border:1px solid var(--line,#cbd5e1);border-radius:8px;background:var(--bg,#fff);color:var(--ink,#0f172a);font:inherit}#mlines .kpmb .kpml button.on{background:var(--ac,#1d4ed8);border-color:var(--ac,#1d4ed8);color:#fff;font-weight:700}
#mlines .kpmc td:first-child{padding-left:16px;border-left:3px solid var(--ac,#1d4ed8)}`;
  document.head.appendChild(css);
  const n = (v) => Math.max(0, Math.round(+v || 0)), duoc = (u) => K().MU[u]?.stage === "ht", st = (k) => ((K().PRD.mau ||= {})[k] ||= { mo: false, L: [] });
  const tong = (c, co) => Object.entries(K().PRD.q).reduce((a, [k, v]) => { const x = k.split("|"); return a + (x.length === 4 && x[0] === c && x[1] === co && K().PRD.dst.includes(x[2]) && duoc(x[2]) ? n(v) : 0); }, 0);
  const con = (c, co) => { // số còn chưa chia của màu gốc
    const { PRD } = K(), cam = (+(K().cam(PRD.src)[c] || {})[co] || 0) + n(PRD.q[`${c}|${co}|EXTRA`]), r = cam - [...PRD.dst, "LOSS"].reduce((a, u) => a + n(PRD.q[`${c}|${co}|${u}`]), 0) - tong(c, co);
    return r > 0 ? `Còn <b>${r}</b> cái chưa chia` : r < 0 ? `<b style="color:var(--bad,#dc2626)">Vượt ${-r} cái</b>` : "Đã chia hết";
  };
  function dong(c, co, DC, gia) {
    const { PRD, P } = K(); if (PRD.op !== "out" || PRD.src === "CUT" || !PRD.dst.some(duoc)) return "";
    const khac = (P[c]?.colors || []).filter((x) => x !== co); if (!khac.length) return "";
    const k = c + "|" + co, s = st(k); s.L = s.L.filter((x) => khac.includes(x));
    return s.L.map((x) => `<tr class="kpmc"><td>${h(x)}<small style="display:block;font-weight:400">từ ${h(co)}</small></td>${DC.map((u) => `<td>${duoc(u) ? K().o(`${k}|${u}|${x}`) : ""}</td>`).join("")}${gia ? "<td></td>" : ""}</tr>`).join("") +
      `<tr class="kpmb"><td colspan="${DC.length + 1 + (gia ? 1 : 0)}"><div class="kpmh"><button type="button" class="btn g s" data-kpmo="${h(k)}" data-nopin aria-expanded="${s.mo}">${s.mo ? "Ẩn danh sách màu" : "+ Thêm màu khác"}</button>${s.L.length ? `<span class="kpmr" data-kpmr="${h(k)}">${con(c, co)}</span>` : ""}</div>${s.mo ? `<div class="kpml">${khac.map((x) => `<button type="button" class="${s.L.includes(x) ? "on" : ""}" data-kpmc="${h(k + "|" + x)}" data-nopin aria-pressed="${s.L.includes(x)}">${h(x)}</button>`).join("")}</div>` : ""}</td></tr>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#mlines [data-kpmo],#mlines [data-kpmc]"); if (!b) return; e.stopPropagation(); e.preventDefault();
    if (b.dataset.kpmo) { const s = st(b.dataset.kpmo); s.mo = !s.mo; return K().ve(); }
    const [c, co, x] = b.dataset.kpmc.split("|"), s = st(c + "|" + co), q = K().PRD.q;
    if (s.L.includes(x)) { s.L = s.L.filter((y) => y !== x); for (const k of Object.keys(q)) { const y = k.split("|"); if (y.length === 4 && y[0] === c && y[1] === co && y[3] === x) delete q[k]; } } else s.L.push(x);
    K().ve();
  }, true);
  document.addEventListener("input", (e) => { if (!e.target.matches?.("#mlines input[data-k]")) return; const [c, co] = e.target.dataset.k.split("|"), r = [...document.querySelectorAll("#mlines [data-kpmr]")].find((x) => x.dataset.kpmr === c + "|" + co); if (r) setTimeout(() => { r.innerHTML = con(c, co); }, 0); });
  window.kpMau = { dong, tong, duoc, nhan: (l) => (l.c0 ? ` <small>(từ ${h(l.c0)})</small>` : "") };
})();
