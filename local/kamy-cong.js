/*
 * Giá gia công lúc giao xưởng, tiền công lúc xưởng trả phải có mới xác nhận được (CR-064). Luật ở slipcheck.mjs (window.kpCheck).
 * Muốn 0 đồng thì tích "Không tính công" trên phiếu (nw: 1). Người không có quyền m_pay không thấy giá: vẫn lưu, phiếu ghi "Chờ điền giá".
 */
(() => {
  const g = (f, d) => { try { return f() ?? d; } catch { return d; } }, A = () => window.KPAPP, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const h = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), num = (v) => +String(v ?? "").replace(/\D/g, "") || 0, vn = (n) => (n ? Math.round(n).toLocaleString("vi-VN") : "");
  const pay = () => g(() => A().R("m_pay"), false), C = () => window.kpCheck;
  const miss = (d) => [...new Set(C().slipMiss("mprod", d).map((x) => [x.code, x.color].join(" ").trim()))];
  const tick = (on) => `<label style="display:flex;gap:8px;align-items:center;min-height:44px;margin-top:8px"><input type="checkbox" id="mnw"${on ? " checked" : ""} style="width:22px;height:22px;flex:none"> <span>Không tính công (dòng chưa điền giá là 0 đ)</span></label>`;
  const stop = (d) => {
    if (!pay() || $("#mnw")?.checked) return false; const L = miss({ ...d, nw: 0 }); if (!L.length) return false;
    A().toast(`Chưa điền ${C().workKey({ ...d, nw: 0 }) === "rate" ? "giá gia công" : "tiền công"}: ${L.slice(0, 4).join(", ")}${L.length > 4 ? ` và ${L.length - 4} dòng nữa` : ""}. Điền giá, hoặc tích "Không tính công".`, 7000);
    const i = $$("#sh [data-wage],#sh [data-crate]").find((x) => !num(x.value)); (i || $("#mnw"))?.focus(); return true;
  };
  // Phiếu giao thiếu giá: điền ngay trên phiếu. Mỗi mã một ô, màu đang có giá khác nhau thì tách theo màu.
  function rate(d) {
    const X = A(), L = (d.lines || []).filter((l) => l.to !== "LOSS"), wash = (l) => g(() => X.MU[l.to].stage, "") === "giat", many = new Set(L.filter((l) => wash(l) || L.some((x) => x.code === l.code && (+x.rate || 0) !== (+l.rate || 0))).map((l) => l.code));
    const key = (l) => l.code + (many.has(l.code) ? "|" + l.color : ""), G = {}; for (const l of L) { const o = (G[key(l)] = G[key(l)] || { q: 0, r: +l.rate || 0 }); o.q += +l.qty || 0; }
    X.sheet(`<h2 style="margin:0 0 6px">Giá gia công phiếu ${h(X.ono(d.id))}</h2><div class="hint" style="margin:0 0 8px">Giá thỏa thuận lúc giao, tự điền sang tiền công khi xưởng trả hàng.</div><table class="inv-tb"><thead><tr><th>Mã</th><th class="r">SL giao</th><th class="r">Giá / cái</th></tr></thead><tbody>${Object.entries(G).map(([k, o]) => `<tr><td><b>${h(k.split("|")[0])}</b> ${h(k.split("|")[1] || "")}</td><td class="r">${o.q}</td><td class="r"><input class="in" style="max-width:120px;text-align:right" inputmode="numeric" data-crate="${h(k)}" value="${vn(o.r)}" placeholder="Nhập giá"></td></tr>`).join("")}</tbody></table>${tick(d.nw)}<div class="row" style="margin-top:14px"><button class="btn" data-crok>Lưu</button><button class="btn g" data-crx>Hủy</button></div>`);
    const sh = $("#sh"); sh.oninput = (e) => { if (e.target.dataset?.crate != null) e.target.value = vn(num(e.target.value)); };
    sh.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; if ("crx" in b.dataset) { sh.oninput = null; return X.viewMDoc(d); } if (!("crok" in b.dataset)) return;
      const V = Object.fromEntries($$("#sh [data-crate]").map((i) => [i.dataset.crate, num(i.value)])), nw = $("#mnw").checked ? 1 : 0;
      const lines = d.lines.map((l) => { if (l.to === "LOSS") return l; const { rate: r, rc, ...x } = l, v = V[key(l)]; return v > 0 ? { ...x, rate: v, ...(many.has(l.code) && !wash(l) ? { rc: 1 } : {}) } : x; });
      if (stop({ ...d, lines, nw })) return;
      if (window.kpPinGate && !(await window.kpPinGate("lưu giá gia công"))) return; // hỏi trước khi gửi, sửa phiếu cần mật mã và lý do (CR-005)
      b.disabled = true;
      const up = { lines, rateT: Math.round(lines.reduce((a, l) => a + (+l.rate || 0) * (+l.qty || 0), 0)), ...(nw === (+d.nw || 0) ? {} : { nw }) };
      try { await X.db.doc("mprod/" + d.id).update(up); sh.oninput = null; X.toast("Đã lưu giá gia công"); X.viewMDoc({ ...d, ...up }); } catch (err) { b.disabled = false; X.toast(err?.message || "Chưa lưu được"); }
    };
  }
  window.kpCong = {
    tick, stop, rate,
    box: (d) => (pay() && C().workKey(d) ? tick(false) : ""),
    note: (d) => (!C().workKey({ ...d, nw: 0 }) ? "" : d.nw && C().slipMiss("mprod", { ...d, nw: 0 }).length ? " <b>Không tính công</b> cho dòng chưa có giá." : C().slipMiss("mprod", d).length ? " <b>Chờ điền giá.</b>" : ""),
    btn: (d) => (pay() && g(() => A().R("m_edit"), false) && C().workKey({ ...d, nw: 0 }) === "rate" ? '<button class="btn" data-mred>Giá gia công</button>' : ""),
  };
})();
