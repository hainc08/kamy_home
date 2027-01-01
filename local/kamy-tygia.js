/*
 * Phiếu nhập bằng tệ (CR-022): ô chọn tệ, tỷ giá, cước ở form nhập hàng, mua NVL, nhập vải; trả nhà cung cấp bằng tệ;
 * hai dòng Giá gốc, Thực tế trên phiếu; cảnh báo bán thấp hơn giá vốn thực tế. Luật ở tygia.mjs (server ghép vào đầu file này).
 * Màn hình chỉ ghi số gốc (fx) và lần trả; giá thực tế của lô do server tính lại (tygialo.mjs).
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s);
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const int = (v) => Math.round(+String(v ?? "").replace(/\D/g, "").slice(0, 15) || 0), dec = (v) => +String(v ?? "").replace(/\s/g, "").replace(",", ".") || 0;
  const vn = (n, d = 2) => (+n || 0).toLocaleString("vi-VN", { maximumFractionDigits: d }), dg = (n) => vn(Math.round(+n || 0)) + " đ", inp = (n) => (n ? String(Math.round(n * 1e4) / 1e4).replace(".", ",") : "");
  const css = document.createElement("style");
  css.textContent = ".kptg{border:1px solid #cbd5e1;border-radius:12px;padding:8px 10px;margin:8px 0}.kptg .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}.kptg .f{margin-top:4px}.kptg .seg{margin:0}.kptg .seg.mini button{padding:2px 10px;min-height:0;font-size:13px}.kptgw{color:#c62828;font-weight:700;font-size:13px;margin:4px 0 0}.kptgw:empty{display:none}.kptgd{display:block;font-weight:400;font-size:12px;color:var(--mut);white-space:normal}";
  document.head.appendChild(css);
  const seg = (k, v, mini) => `<div class="seg${mini ? " mini" : ""}">${[["vnd", "Đồng"], ["cny", "Tệ"]].map(([x, l]) => `<button type="button" data-${k}="${x}" class="${v === x ? "on" : ""}">${l}</button>`).join("")}</div>`;

  /* ---------- sổ nợ theo nhà cung cấp, nhớ trong một nhịp ---------- */
  let memo = {};
  function led(k, id) { // k: "sup" vải, NVL; "pa" hàng hóa
    const key = k + id; if (memo[key]) return memo[key]; if (!Object.keys(memo).length) setTimeout(() => { memo = {}; }, 0);
    const a = A(); return (memo[key] = k === "sup" ? matLedger(id, a.MMV, a.MSPAY, a.MSUP[id]?.nd, a.MSUP[id]?.xn) : goodsLedger(id, a.MV, a.PY, a.PA[id]?.ndBr ? 0 : a.PA[id]?.nd, a.PA[id]?.xn));
  }
  const anyFx = (k, id) => (k === "sup" ? A().MMV.some((x) => x.type === "buy" && x.supId === id && fxOf(x)) : A().MV.some((m) => m.type === "in" && m.partner === id && fxOf(m)));
  const slipOf = (d) => { if (!d?.id) return null; const [k, id] = d.lines?.[0]?.mat ? ["sup", d.supId] : ["pa", d.partner]; return (id && led(k, id).slips[d.id]) || null; };
  function lastRate() { let at = -1, r = 0; const a = A(); for (const L of [a.MMV, a.MSPAY, a.MV, a.PY]) for (const x of L || []) { const v = +x.cny > 0 ? +x.amount / +x.cny : fxOf(x)?.rate; if (v > 1 && (+x.at || 0) > at) { at = +x.at || 0; r = v; } } return Math.round(r); }

  /* ---------- ô chọn tệ, tỷ giá, cước ở form phiếu nhập ---------- */
  function ctl(doc) {
    const x = doc ? fxOf(doc) : null, s = x ? slipOf(doc) : null;
    const S = { on: !!x, rate: x ? x.rate : g(lastRate, 0), ship: x ? x.ship : 0, sc: x ? x.sc : "vnd" };
    // Phiếu đã trả một phần: giá theo tỷ giá đã trả, phần chưa trả theo tỷ giá đang gõ.
    S.eff = () => (s && s.C > 0 ? s.eff + (s.cLeft / s.C) * (S.rate - s.rate) : S.rate);
    S.unit = (i, q) => (x && +q > 0 ? inp(x.cp[i] / q) : "");
    S.calc = (rows) => { const fx = { rate: S.rate, ship: S.ship, sc: S.sc, cp: rows.map((r) => r2((+r.q || 0) * (+r.cy || 0))) }; const tot = lineTotals(fx, S.eff(), rows.map((r) => +r.q || 0)); return { fx, tot }; };
    S.put = (rows) => (S.on ? { fx: S.calc(rows).fx } : doc?.fx ? { fx: undefined } : {});
    S.bad = () => (S.on && !(S.rate >= 100) ? "Nhập tỷ giá (đồng cho 1 tệ)" : "");
    S.html = () => `<div class="kptg" id="kptg"><div class="row" style="gap:8px;align-items:center"><span>Tính giá bằng</span>${seg("tgc", S.on ? "cny" : "vnd")}</div>${S.on ? `<div class="g2"><div><label class="f" for="tgr">Tỷ giá (đ/tệ)</label><input class="in" id="tgr" inputmode="numeric" value="${S.rate ? vn(S.rate) : ""}" placeholder="VD: 3.550"></div><div><label class="f" for="tgs">Cước cả phiếu</label><input class="in" id="tgs" inputmode="decimal" value="${S.ship ? (S.sc === "cny" ? inp(S.ship) : vn(S.ship)) : ""}" placeholder="0"></div></div><div class="row" style="gap:8px;align-items:center;margin-top:6px"><span class="hint" style="margin:0">Cước tính bằng</span>${seg("tgsc", S.sc, 1)}</div>${s && Math.abs(s.eff - s.rate) > 1e-6 ? `<div class="hint" style="margin:6px 0 0">Phiếu đã trả một phần, tiền đồng bên dưới theo tỷ giá thực trả.</div>` : ""}` : ""}</div>`;
    S.input = (t) => { if (t.id === "tgr") { S.rate = int(t.value); t.value = S.rate ? vn(S.rate) : ""; return true; } if (t.id === "tgs") { if (S.sc === "cny") S.ship = Math.max(0, dec(t.value)); else { S.ship = int(t.value); t.value = S.ship ? vn(S.ship) : ""; } return true; } return false; };
    S.click = (b) => { const d = b.dataset; if (d.tgc) S.on = d.tgc === "cny"; else if (d.tgsc) { S.sc = d.tgsc; S.ship = 0; } else return false; const w = $("#kptg"); if (w) w.outerHTML = S.html(); A().dirty = true; return true; };
    return S;
  }

  /* ---------- form Nhập vải: ô giá, tỷ giá, cước có sẵn của app; thêm chọn đồng hay tệ ---------- */
  function fab(doc) {
    const f = doc?.fab || {}, x = doc ? fxOf(doc) : null, c = ctl(doc), F = { se: null, cur: doc ? (x ? "cny" : "vnd") : "cny", sc: x?.sc || "vnd" };
    const q = (s) => $("#fabfw " + s), lab = () => {
      q("#kptgf").innerHTML = `<span class="hint" style="margin:0">Giá tính bằng</span>${seg("tgf", F.cur, 1)}`; q("#kptgk").innerHTML = F.cur === "cny" ? `<span class="hint" style="margin:0">Cước tính bằng</span>${seg("tgk", F.sc, 1)}` : "";
      q("#kptgy").textContent = F.cur === "cny" ? "tệ" : "đồng"; q("#fby").placeholder = F.cur === "cny" ? "VD: 12,5" : "VD: 45.000"; q("#fbr").closest("div").hidden = F.cur !== "cny"; q("#fbs").placeholder = F.sc === "cny" ? "Cước tệ" : "Cước đ";
    };
    F.init = () => {
      if (!doc && int(q("#fbr").value) === 1) { F.cur = "vnd"; q("#fbr").value = ""; }
      if (!doc && !int(q("#fbr").value)) { const r = g(lastRate, 0); if (r) q("#fbr").value = vn(r); }
      if (F.cur === "vnd" && doc) q("#fby").value = f.cny ? vn((+f.cny || 0) * (+f.rate || 1)) : "";
      if (F.sc === "cny") { q("#fbs").value = inp(x.ship); q("#fbkp").value = inp(+f.kgp); } lab();
    };
    const ship = () => (F.sc === "cny" ? dec(q("#fbs").value) : int(q("#fbs").value)); F.ship = ship; F.kgp = () => (F.sc === "cny" ? dec(q("#fbkp").value) : int(q("#fbkp").value));
    // Trả { cny, rate, vnd, ship } bằng đồng; rate 1 khi tính bằng đồng.
    F.calc = (Q) => { const v = F.cur === "vnd", cny = v ? int(q("#fby").value) : dec(q("#fby").value), rate = v ? 1 : int(q("#fbr").value); c.rate = rate; const e = v ? 1 : c.eff(); return { cny, rate, vnd: Math.round(Q * cny * e), ship: Math.round(F.sc === "cny" ? ship() * (F.se ? F.se(rate, e) : e) : ship()) }; }; // se: cước nợ bên vận chuyển riêng thì theo tỷ giá của bên đó (CR-041)
    F.put = (o) => (F.cur === "cny" && o.rate > 1 && o.cny > 0 ? { fx: { rate: o.rate, ship: ship(), sc: F.sc, cp: [r2((o.QB ?? o.Q) * o.cny)] } } : doc?.fx ? { fx: undefined } : {});
    F.input = (t) => {
      if (t.id === "fby" && F.cur === "vnd") { const v = int(t.value); t.value = v ? vn(v) : ""; return false; }
      if (F.sc !== "cny" || !["fbkg", "fbkp", "fbs"].includes(t.id)) return false;
      if (t.id !== "fbs") { const v = dec(q("#fbkg").value) * dec(q("#fbkp").value); if (v > 0) q("#fbs").value = inp(r2(v)); } return true;
    };
    F.click = (b) => { const d = b.dataset; if (d.tgf) { if (F.cur !== d.tgf) q("#fby").value = ""; F.cur = d.tgf; if (F.cur === "vnd") { if (F.sc === "cny") q("#fbs").value = q("#fbkp").value = ""; F.sc = "vnd"; } } else if (d.tgk) { if (F.sc !== d.tgk) q("#fbs").value = q("#fbkp").value = ""; F.sc = d.tgk; } else return false; lab(); A().dirty = true; return true; };
    return F;
  }

  /* ---------- trả nhà cung cấp bằng tệ ---------- */
  let cur = null;
  document.addEventListener("input", (e) => { if (cur && $("#kptp")) cur.input(e.target); });
  function pay(k, sid, amt, vnd) { // sid(): nhà cung cấp đang chọn; amt: ô số tiền đồng của app; vnd: mở sẵn ở tiền đồng
    const T = { on: false }, box = () => $("#kptp"), id0 = { v: null }, owe = () => { const id = sid(); return id ? oweOf(led(k, id)).cny : 0; };
    const sum = () => { const c = r2(dec($("#tpc")?.value)), r = int($("#tpr")?.value); $(amt).value = c > 0 && r > 0 ? vn(Math.round(c * r)) : ""; };
    const draw = () => {
      const o = owe();
      box().innerHTML = `<div class="kptg"><div class="row" style="gap:8px;align-items:center"><span>Trả bằng</span>${seg("tpc", T.on ? "cny" : "vnd")}</div>${T.on ? `<div class="g2"><div><label class="f" for="tpc">Số tệ trả</label><input class="in" id="tpc" inputmode="decimal" placeholder="VD: 400"></div><div><label class="f" for="tpr">Tỷ giá hôm trả (đ/tệ)</label><input class="in" id="tpr" inputmode="numeric" value="${vn(g(lastRate, 0)) === "0" ? "" : vn(lastRate())}"></div></div>` : ""}${o > 0 ? `<div class="hint" style="margin:6px 0 0">Còn nợ <b>${vn(o)} tệ</b>${T.on ? ' <button type="button" class="btn g s" data-tpall>Trả hết số tệ</button>' : ""}</div>` : o < 0 ? `<div class="hint" style="margin:6px 0 0">Đang trả trước <b>${vn(-o)} tệ</b></div>` : ""}</div>`;
      const e = $(amt); e.readOnly = T.on; if (T.on) sum();
    };
    T.upd = () => { const id = sid(); if (id0.v !== id) { id0.v = id; T.on = !vnd && owe() > 0; if ($(amt).readOnly || T.on) $(amt).value = ""; } draw(); };
    T.input = (t) => { if (t.id === "tpr") { const v = int(t.value); t.value = v ? vn(v) : ""; } if (t.id === "tpc" || t.id === "tpr") { sum(); A().dirty = true; return true; } return false; };
    T.all = () => { if (!T.on) return false; $("#tpc").value = inp(Math.max(0, owe())); sum(); A().dirty = true; return true; };
    T.click = (b) => { const d = b.dataset; if (d.tpc) { T.on = d.tpc === "cny"; $(amt).value = ""; draw(); return true; } if ("tpall" in d) return T.all(); return false; };
    T.get = () => (T.on ? { cny: r2(dec($("#tpc").value)), rate: int($("#tpr").value) } : {});
    T.bad = () => { if (!T.on) return ""; const v = T.get(); return !(v.cny > 0) ? "Nhập số tệ trả" : !(v.rate >= 100) ? "Nhập tỷ giá (đồng cho 1 tệ)" : ""; };
    // Số trả vượt nợ: xét bằng tệ khi trả tệ. null: để app xét bằng đồng như cũ.
    T.over = () => (T.on ? T.get().cny > Math.max(0, owe()) + 0.011 : null);
    T.put = () => { setTimeout(() => g(() => A().invSoon()), 2500); return T.get(); };
    return (cur = T);
  }

  /* ---------- chữ trên phiếu, danh sách ---------- */
  const txt = (p) => (+p?.cny > 0 ? ` · ${vn(p.cny)} tệ × ${vn(+p.amount / +p.cny, 1)}` : "");
  const base = (x) => fxC(x) * x.rate + fxV(x);
  function note(d) {
    const x = fxOf(d); if (!x || d.type !== "buy" && d.type !== "in") return "";
    const s = slipOf(d), e = s ? s.eff : x.rate, one = d.lines.length === 1 && +d.lines[0].qty > 0 ? +d.lines[0].qty : 0, C = x.cp.reduce((a, v) => a + v, 0), per = (v) => (one ? ` · ${dg(v / one)} một đơn vị` : "");
    const ship = x.ship ? ` + cước ${x.sc === "cny" ? vn(x.ship) + " tệ" : dg(x.ship)}` : "", now = frtOf(d) ? sumOf(d.lines, "price") : fxC(x) * e + fxV(x);
    return `<div class="inv-n kptgn"><b>Giá gốc:</b> ${vn(C)} tệ × ${vn(x.rate)}${ship} = ${dg(base(x))}${per(base(x))}${frtOf(d) ? " (cước nợ bên vận chuyển riêng)" : ""}<br><b>Thực tế:</b> ${dg(now)}${per(now)}${s ? (s.cLeft > 0 ? ` · đã trả ${vn(s.C - s.cLeft)} tệ, còn nợ ${vn(s.cLeft)} tệ tạm tính theo ${vn(x.rate)}` : ` · đã trả đủ ${vn(s.C)} tệ, tỷ giá bình quân ${vn(e, 1)}`) : ""}</div>`;
  }
  const oweTxt = (k, id) => { if (!g(() => anyFx(k, id) || oweOf(led(k, id)).cny, 0)) return ""; const o = oweOf(led(k, id)); return `<div class="hint kptgo" style="margin:4px 0">${o.cny > 0 ? `Trong đó còn nợ <b>${vn(o.cny)} tệ</b>, tạm tính theo tỷ giá trên phiếu.${k === "sup" && o.vnd > 0 ? ` <b>${duoT(id)}</b> ghi bằng đồng.` : k === "sup" ? ` <b>${duoT(id)}</b>.` : ""}` : o.cny < 0 ? `Đang trả trước <b>${vn(-o.cny)} tệ</b>.` : "Đã trả đủ số tệ."}</div>`; };
  // Nợ nhà cung cấp vải, NVL có phần tệ (CR-041 B): số tệ kèm số đồng tạm tính, phần ghi bằng đồng, cộng lại đúng số nợ app hiện.
  const cny = (id) => (g(() => anyFx("sup", id), 0) ? oweOf(led("sup", id)).cny : 0);
  function duoT(id) { const c = cny(id); if (!c) return ""; if (c < 0) return `trả trước ${vn(-c)} tệ`; const L = led("sup", id), v = Math.round(Object.values(L.slips).reduce((a, s) => a + s.cLeft * s.rate, 0) - L.pre.cny.reduce((a, p) => a + p.cny * p.rate, 0)), o = oweOf(L).vnd; return `${vn(c)} tệ ≈ ${dg(v)}${o > 0 ? ` + ${dg(o)}` : o < 0 ? `, trả trước ${dg(-o)}` : ""}`; }
  const duo = (id) => { const t = duoT(id); return t ? `<small class="kptgd">${t}</small>` : ""; };
  const gross = (x) => { const z = fxOf(x); return z ? `${vn(z.cp.reduce((a, v) => a + v, 0))} tệ × ${vn(z.rate)}` : ""; };
  const left = (s) => Math.max(0, Math.round(s.cLeft * s.rate + s.vLeft));
  function due(x) { if (!x?.supId || !anyFx("sup", x.supId)) return null; const s = led("sup", x.supId).slips[x.id]; return s ? left(s) : null; }
  function slips(C) { const ids = new Set(A().MV.filter((m) => m.type === "in" && m.partner && fxOf(m)).map((m) => m.partner)); for (const id of ids) for (const [m, s] of Object.entries(led("pa", id).slips)) if (Object.hasOwn(C, m)) C[m] = left(s); }

  /* ---------- cảnh báo bán thấp hơn giá vốn thực tế: giá của lô sắp xuất (nhập trước bán trước) ---------- */
  function cost(code, color, br) {
    const S = g(() => A().rcBuild().S[br ? "B" + br : "M"], null) || {}, L = Object.entries(S).filter(([k, p]) => p[0] && (color ? k === code + "|" + color : k.startsWith(code + "|"))).map(([, p]) => +p[0].c || 0);
    return L.length ? Math.max(...L) : +g(() => A().pcost(code, color), 0) || 0;
  }
  const low = (code, color, br, unit) => { const c = cost(code, color, br); return unit > 0 && c - unit >= 1 ? `Thấp hơn giá vốn thực tế ${dg(c)}, lỗ ${dg(c - unit)} một cái` : ""; };
  function warn(o) { if (o.type !== "out" || !o.code || !g(() => A().R("p_cost"), false)) return ""; return `<div class="kptgw" data-kptgw="${h(JSON.stringify([o.code, o.color || "", o.br || ""]))}">${low(o.code, o.color, o.br, +o.unit || 0)}</div>`; }
  document.addEventListener("input", (e) => { const t = e.target.closest?.("input[data-bsp]"); if (!t) return; for (const w of document.querySelectorAll("[data-kptgw]")) { const [c, co, br] = JSON.parse(w.dataset.kptgw); if (br && c === t.dataset.bsp) w.textContent = low(c, co, br, int(t.value)); } });

  window.kpTg = { cny, duo, duoT, gross, lastRate: () => g(lastRate, 0), ctl, fab, pay, txt, note, oweTxt, due, slips, warn, is: (x) => !!fxOf(x), stash: null };
})();
