/*
 * Màn Nhập vải: năm ô khổ × gam/m², đối chiếu số kg, và nhập một lúc nhiều mã (CR-038). Nạp sau kamy-vanchuyen.js; server ghép nhapvai.mjs vào đầu.
 * Mỗi mã là một form fabForm của app. Form không hiện thì khung #fabfw được cất nguyên (chữ đã gõ, hàm xử lý) ở items[].node, mở lại thì gắn vào #sh.
 */
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), toast = (s, ms = 5000) => A().toast(s, ms);
  const int = (s) => +String(s ?? "").replace(/\D/g, "") || 0, dec = (s) => { const v = parseFloat(String(s ?? "").replace(/\s/g, "").replace(",", ".")); return v > 0 ? v : 0; };
  const vn = (v, n = 2) => (+v || 0).toLocaleString("vi-VN", { maximumFractionDigits: n }), dg = (v) => vn(Math.round(v), 0) + " đ", inp = (v) => (v ? String(v).replace(".", ",") : "");
  const wid = (v) => { const w = dec(v); return w > 10 ? w / 100 : w; }; // gõ 150 là 150 cm

  /* ---------- năm ô tham chiếu ---------- */
  const box = (EX, m) => {
    const r = EX?.fab?.ref || {}, w = r.w || m?.fw || 0, gs = r.g || m?.gsm || 0, c = (id, lab, v, ro, ph = "") => `<div><label for="${id}">${lab}</label><input class="in" id="${id}" inputmode="decimal" value="${v}" ${ro ? 'readonly tabindex="-1"' : `placeholder="${ph}" autocomplete="off"`}></div>`;
    return `<label class="f">Khổ vải × gam/m² <span class="hint" style="font-weight:400">· không bắt buộc, chỉ để đối chiếu</span></label><div class="kpnv5">${c("kpnvw", "Khổ (m)", inp(w), 0, "1,5")}${c("kpnvg", "Gam/m²", inp(gs), 0, "250")}${c("kpnvk", "Kg/m", "", 1)}${c("kpnvp", "Giá cước", r.p ? vn(r.p) : "", 0, "1 kg")}${c("kpnv1", "Cước 1 m", "", 1)}</div><div class="hint" id="kpnvh" style="margin:4px 0 0"></div>`;
  };
  // Số đang ghi trên một form (đang mở hoặc đang cất)
  const read = (n, sc) => { const v = (s) => $(s, n)?.value, p = v("#kpnvp"), kp = v("#fbkp"); return { w: wid(v("#kpnvw")), g: dec(v("#kpnvg")), p: sc === "cny" ? dec(p) || dec(kp) : int(p) || int(kp), own: sc === "cny" ? dec(p) : int(p), kg: dec(v("#fbkg")) }; };
  const cmp = (est, kg) => { const d = Math.round((kg - est) * 100) / 100; return `Tính ra <b>${vn(est)} kg</b>, thực tế ${vn(kg)} kg: ${Math.abs(d) < 0.01 ? "<b>khớp</b>" : d > 0 ? `<b class="pos">thừa ${vn(d)} kg</b>` : `<b class="pos">thiếu ${vn(-d)} kg</b>`}`; };
  const scOf = (d) => d?.TF?.sc || "vnd";

  /* ---------- lô nhiều mã ---------- */
  let L = null, cur = null, adding = false; // L: { items, kg, kgp, s (cước tổng), car, paid, full, m, busy, id }
  const many = () => !!L && L.items.length > 1, here = () => !!cur && cur.node.isConnected && cur.node === $("#fabfw"), lotSc = () => scOf(L.items[0]);
  const reg = (o) => {
    const d = { ...o, node: $("#fabfw"), sid: g(() => A().db.collection("matmv").doc().id, ""), sum: null, s0: null };
    if (adding && L) L.items.push(d); else L = { items: [d], kg: "", kgp: "", s: "", car: "", paid: 0, full: false, m: "cash", busy: false };
    cur = d; if (d.EX) return; draw(); d.owe();
  };
  const stash = () => { if (!cur) return; const s = $("#sh"); cur.on = [s.oninput, s.onchange, s.onclick]; cur.node.remove(); };
  function show(d) {
    if (d === cur && here()) return; stash(); const s = $("#sh"); s.replaceChildren(d.node); [s.oninput, s.onchange, s.onclick] = d.on; cur = d; draw(); d.owe();
  }
  const code = (d) => ($("#fbc", d.node).value || "").trim().toUpperCase(), sup = (d) => $("#fbsup", d.node).value;
  const shares = () => { // cước từng mã khi dùng dòng tổng
    const cn = lotSc() === "cny", T = cn ? dec(L.s) : int(L.s); if (!(T > 0)) return null;
    return splitShip(T, L.items.map((d) => ({ mt: d.sum?.Mt || 0, ...read(d.node, scOf(d)) })), cn ? 0.01 : 1);
  };
  const fmtS = (v) => (lotSc() === "cny" ? inp(v) : v ? vn(v, 0) : "");
  // Ghi cước của từng mã vào ô #fbs trên form của mã đó; bỏ dòng tổng thì trả lại số cũ.
  function spread() {
    const S = many() ? shares() : null;
    L.items.forEach((d, i) => { const e = $("#fbs", d.node); if (S) { d.s0 ??= e.value; e.value = fmtS(S[i]); } else if (d.s0 !== null) { e.value = d.s0; d.s0 = null; } });
    return S;
  }
  const feeOf = (d) => { const e = $("#fbs", d.node).value; return scOf(d) === "cny" ? Math.round(dec(e) * int($("#fbr", d.node).value)) : int(e); };
  let deep = false;
  function upd(c) { // gọi trong owe() của form đang mở
    const n = $("#fabfw"); if (!n || !$("#kpnvw")) return;
    const sc = here() ? scOf(cur) : "vnd", r = read(n, sc), km = (r.w * r.g) / 1000, one = km * r.p * (sc === "cny" ? c.rate : 1), est = estKg(c.Mt, r.w, r.g);
    $("#kpnvk").value = km ? vn(km, 3) : ""; $("#kpnv1").value = km && r.p ? dg(one) : ""; const p = $("#kpnvp"); p.placeholder = r.p && !r.own ? (sc === "cny" ? inp(r.p) : vn(r.p, 0)) : "1 kg";
    const kgOn = !many() && r.kg > 0;
    $("#kpnvh").innerHTML = est ? (kgOn ? cmp(est, r.kg) : `${vn(c.Mt)} m tính ra <b>${vn(est)} kg</b>${many() ? "" : ' <button type="button" class="chip" data-kpnvuse data-nopin>Dùng số này</button>'}`) + (r.w && dec($("#kpnvw").value) > 10 ? ` · khổ ${vn(r.w)} m` : "") : kgOn && (r.w || r.g) ? "Điền cả khổ vải và gam/m² để so số kg." : "";
    if (!here() || cur.EX) return;
    cur.sum = { Mt: c.Mt, Q: c.Q, RL: c.RL, vnd: c.vnd, rate: c.rate };
    if (many() && !deep) {
      const want = L.items.some((d) => (d.TF?.cur || "cny") !== "cny") && L.items.some((d) => scOf(d) === "cny");
      if (want) { setSc("vnd"); toast("Có mã tính giá bằng đồng nên cước của cả lô tính bằng đồng"); }
      const e = $("#fbs"), v = e.value; spread(); if (e.value !== v) { deep = true; try { cur.owe(); } finally { deep = false; } }
    }
    paint();
  }
  function setSc(k) { // đổi đồng, tệ cho cước của mọi mã; TF.click chỉ làm việc với form đang mở
    const keep = cur; deep = true; L.kgp = L.s = ""; spread();
    try { for (const d of L.items) if (scOf(d) !== k && (k === "vnd" || d.TF.cur === "cny")) { show(d); d.TF.click({ dataset: { tgk: k } }); } show(keep); } finally { deep = false; }
    draw();
  }
  const row3 = (k, kg, kp, s) => `<div class="row" style="gap:6px;align-items:center;flex-wrap:nowrap"><input class="in" data-kpnvc="${k}|kg" inputmode="decimal" placeholder="Số kg" value="${h(kg)}" style="flex:1;min-width:0"><span>×</span><input class="in" data-kpnvc="${k}|kp" inputmode="decimal" placeholder="Giá 1 kg" value="${h(kp)}" style="flex:1;min-width:0"><span>=</span><input class="in" data-kpnvc="${k}|s" inputmode="decimal" placeholder="${lotSc() === "cny" ? "Cước tệ" : "Cước đ"}" value="${h(s)}" style="flex:1.2;min-width:0"></div>`;
  const card = (d, i) => `<div class="card kpnvi" style="padding:8px 10px;margin:0 0 8px;border-left:4px solid #a21caf"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap;gap:8px"><div style="min-width:0;overflow-wrap:anywhere" data-kpnvt="${i}"></div><div class="row" style="gap:6px;flex:none;flex-wrap:nowrap"><button type="button" class="btn g s" data-kpnvo="${i}" data-nopin>Mở sửa</button><button type="button" class="ib" data-kpnvx="${i}" data-nopin aria-label="Bỏ mã này">✕</button></div></div></div>`;
  function draw() {
    if (!here() || cur.EX) return; const n = cur.node, i = L.items.indexOf(cur), M = many(), sc = lotSc(), all = L.items.map(card); n.classList.toggle("kpnvl", M);
    $("#kpnvt", n).innerHTML = M ? all.slice(0, i).join("") + `<div class="row" style="justify-content:space-between;align-items:center;margin:0 0 6px"><b style="color:#a21caf">Mã ${i + 1} trong ${L.items.length} mã</b><button type="button" class="btn g s" data-kpnvx="${i}" data-nopin>Bỏ mã này</button></div>` : "";
    $("#kpnvm", n).innerHTML = (M ? all.slice(i + 1).join("") : "") + `<button type="button" class="btn g" data-kpnvadd data-nopin style="width:100%;margin:12px 0 0;border-style:dashed">+ Nhập thêm mã hàng</button>` + (!M ? "" : `<div class="fbsec">Cước: số kg × giá 1 kg</div>
${L.items.every((d) => d.TF?.cur === "cny") ? `<div class="row" style="gap:8px;align-items:center;margin:0 0 6px"><span class="hint" style="margin:0">Cước tính bằng</span><div class="seg" style="margin:0"><button type="button" data-kpnvs="vnd" data-nopin class="${sc === "vnd" ? "on" : ""}">Đồng</button><button type="button" data-kpnvs="cny" data-nopin class="${sc === "cny" ? "on" : ""}">Tệ</button></div></div>` : ""}
<div id="kpnvr">${L.items.map((d, k) => `<div style="margin:0 0 10px"><div data-kpnvn="${k}" style="font-weight:700;margin:0 0 4px;overflow-wrap:anywhere"></div>${row3(k, $("#fbkg", d.node).value, $("#fbkp", d.node).value, d.s0 ?? $("#fbs", d.node).value)}<div class="hint" data-kpnvd="${k}" style="margin:4px 0 0"></div></div>`).join("")}</div>
<div class="card" style="padding:8px 10px;margin:0"><b>Cước tổng của các mã gộp với nhau</b><div style="margin:6px 0 0">${row3("t", L.kg, L.kgp, L.s)}</div><div class="hint" id="kpnvth" style="margin:4px 0 0"></div></div>
<div id="kpnvv"><div class="fbsec">Bên vận chuyển của cả lô</div><button type="button" class="btn g" id="kpnvb" data-kpnvcar data-nopin style="width:100%;text-align:left;justify-content:flex-start"></button><label class="f" for="kpnvpd">Đã trả cước</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input id="kpnvpd" class="in" inputmode="numeric" placeholder="0" style="flex:1;min-width:0"><button type="button" class="btn g s" data-kpnv0 data-nopin style="flex:none">Chưa trả</button><button type="button" class="btn g s" data-kpnvf data-nopin style="flex:none">Trả đủ</button></div><div class="seg" id="kpnvpm" style="margin-top:8px"><button type="button" data-kpnvpm="cash" data-nopin>Tiền mặt</button><button type="button" data-kpnvpm="transfer" data-nopin>Chuyển khoản</button></div><div class="hint" id="kpnvst" style="margin:6px 0 0"></div></div>`);
    paint();
  }
  const fees = () => L.items.map(feeOf), sumA = (a) => a.reduce((x, v) => x + v, 0);
  function paint() {
    if (!here() || cur.EX) return; const n = cur.node, b = $("[data-fbok]", n); if (!many()) return;
    if (!b.disabled) b.textContent = `Lưu tất cả (${L.items.length} mã)`;
    const S = shares(), R = L.items.map((d) => read(d.node, scOf(d))), E = L.items.map((d, i) => estKg(d.sum?.Mt || 0, R[i].w, R[i].g)), names = L.items.map((d, i) => code(d) || `Mã ${i + 1}`);
    L.items.forEach((d, i) => {
      const s = d.sum || {}, t = $(`[data-kpnvt="${i}"]`, n), nm = $("#fbn", d.node).value.trim(), sp = A().MSUP?.[sup(d)]?.name;
      if (t) t.innerHTML = `<b>${h(names[i])}</b>${nm && nm.toUpperCase() !== names[i] ? " · " + h(nm) : ""}<div class="hint" style="margin:2px 0 0">${s.RL ? `${vn(s.RL)} cây, ${vn(s.Mt)} m · tiền vải ${dg(s.vnd)}` : '<b class="pos">chưa có số vải</b>'} · ${sp ? h(sp) : '<b class="pos">chưa chọn nhà cung cấp</b>'}</div>`;
      $(`[data-kpnvn="${i}"]`, n).innerHTML = `<span style="color:#a21caf">${h(names[i])}</span>${nm && nm.toUpperCase() !== names[i] ? ` <span class="hint" style="font-weight:400">${h(nm)}</span>` : ""}`;
      $(`[data-kpnvd="${i}"]`, n).innerHTML = E[i] ? (R[i].kg ? cmp(E[i], R[i].kg) : `${vn(s.Mt)} m tính ra <b>${vn(E[i])} kg</b>`) : R[i].kg ? `Chưa đủ khổ vải, gam/m² nên không tính được thừa thiếu <button type="button" class="chip" data-kpnvo="${i}" data-w="1" data-nopin>Bổ sung</button>` : "";
    });
    $("#kpnvr", n).hidden = !!S; const miss = names.filter((_, i) => !E[i]), kg = dec(L.kg);
    $("#kpnvth", n).innerHTML = !S ? "Hàng về cân chung cả lô thì chỉ gõ dòng này, các dòng ở trên tự ẩn." : `Chia vào giá vốn theo ${miss.length ? "số mét" : "số kg tính ra"}: ${names.map((x, i) => `${h(x)} <b>${lotSc() === "cny" ? vn(S[i]) + " tệ" : dg(S[i])}</b>`).join(", ")}.<br>${miss.length ? `${h(miss.join(", "))} chưa đủ khổ vải, gam/m² nên không tính được thừa thiếu kg. ${L.items.map((d, i) => (E[i] ? "" : `<button type="button" class="chip" data-kpnvo="${i}" data-w="1" data-nopin>Bổ sung ${h(names[i])}</button>`)).join(" ")}` : kg ? cmp(Math.round(sumA(E) * 1000) / 1000, kg) : `Cả lô tính ra <b>${vn(sumA(E))} kg</b>`}`;
    const F = sumA(fees()), v = $("#kpnvv", n), pd = L.full ? F : L.paid; v.hidden = !F; if (!F) return;
    const cn = g(() => window.kpFr.name(L.car), ""); $("#kpnvb", n).innerHTML = cn ? `🚚 <b>${h(cn)}</b> <span class="hint">· đổi</span>` : '🚚 Chưa chọn <span class="hint">· bấm để chọn, thêm mới</span>';
    v.querySelectorAll("[data-kpnvpm]").forEach((x) => x.classList.toggle("on", x.dataset.kpnvpm === L.m)); const e = $("#kpnvpd", n); if (document.activeElement !== e || L.full) e.value = pd ? vn(pd, 0) : "";
    $("#kpnvst", n).innerHTML = pd > F ? '<b style="color:var(--bad)">Số đã trả lớn hơn tiền cước</b>' : `Cước cả lô <b>${dg(F)}</b>: ` + (pd >= F ? "đã trả đủ, trừ Tồn quỹ ngay." : `còn nợ <b class="pos">${dg(F - pd)}</b>${cn ? ` với ${h(cn)}` : ' · <b style="color:var(--bad)">chọn bên vận chuyển để biết shop nợ ai</b>'}.`);
  }
  // Chọn mã cho khung mới: mã mới hoặc nhập thêm mã đã có
  function pickCode() {
    const N = A().norm, used = new Set(L.items.map((d) => N(code(d)))), all = Object.values(A().MATS).filter((m) => m.fab && !used.has(N(m.code))).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true }));
    const o = document.createElement("div"); o.className = "kpov on"; o.id = "kpnvov"; o.innerHTML = `<div class="kpnvp"><div class="row" style="justify-content:space-between;align-items:center;margin:0 0 8px"><b style="font-size:17px">Nhập thêm mã hàng</b><button type="button" class="btn g s" data-c data-nopin>Đóng</button></div><button type="button" class="btn" data-new data-nopin style="width:100%;background:#a21caf;border-color:#a21caf">+ Mã vải mới</button>${all.length ? '<input class="in" placeholder="Hoặc tìm mã vải đã có" autocomplete="off" style="margin:10px 0 6px"><div class="kpnvli"></div>' : ""}</div>`;
    const li = $(".kpnvli", o), ls = (q = "") => { const T = N(q).split(/\s+/).filter(Boolean); if (li) li.innerHTML = all.filter((m) => T.every((t) => N(`${m.code} ${m.name || ""}`).includes(t))).slice(0, 60).map((m) => `<button type="button" class="btn g" data-id="${h(m.id)}" data-nopin style="width:100%;justify-content:flex-start;text-align:left;margin:0 0 6px"><b>${h(m.code)}</b>&nbsp;${h(m.name && m.name !== m.code ? m.name : "")}</button>`).join("") || '<div class="hint">Không có mã nào khớp.</div>'; };
    ls(); o.oninput = (e) => ls(e.target.value); o.onclick = (e) => { const b = e.target.closest("button"); if (e.target === o || (b && "c" in b.dataset)) return o.remove(); if (!b) return; o.remove(); add("new" in b.dataset ? null : b.dataset.id); };
    document.body.append(o);
  }
  function add(id) {
    const p = cur, v = (s) => $(s, p.node).value, pre = { sup: v("#fbsup"), r: v("#fbr"), kp: v("#fbkp"), d: v("#fbd"), cur: p.TF?.cur, sc: scOf(p) };
    if (!many()) { L.car = p.FR?.car || ""; L.paid = p.FR?.paid || 0; L.full = !!p.FR?.full; L.m = p.FR?.m || "cash"; }
    if (p.NEW) g(() => window.kpMv.mua()); p.owe(); stash(); cur = null; adding = true; try { p.form(id); } finally { adding = false; }
    const set = (s, x) => { const e = $(s); if (e) e.value = x; }, d = cur;
    if (d.TF) { if (pre.cur && d.TF.cur !== pre.cur) d.TF.click({ dataset: { tgf: pre.cur } }); if (d.TF.sc !== pre.sc) d.TF.click({ dataset: { tgk: pre.sc } }); }
    set("#fbsup", pre.sup); set("#fbr", pre.r); set("#fbkp", pre.kp); set("#fbd", pre.d);
    if (!id) { const N = A().norm, no = new Set([...Object.values(A().MATS).map((m) => N(m.code)), ...L.items.filter((x) => x !== d).map((x) => N(code(x)))]); let i = 1, c; do c = "VAI" + String(i++).padStart(2, "0"); while (no.has(N(c))); set("#fbc", c); }
    A().dirty = true; draw(); d.owe(); $("#sh").scrollTop = 0;
  }
  async function drop(i) {
    const d = L.items[i], keep = cur; if (d.sum?.Q && !(await A().ask(`Bỏ mã <b>${h(code(d))}</b> khỏi lô đang nhập?`, "Bỏ mã này"))) return;
    spread(); const next = keep === d ? L.items[i + 1] || L.items[i - 1] : keep; if (keep === d) show(next); L.items = L.items.filter((x) => x !== d);
    if (!many()) { const o = L.items[0]; if (o.s0 !== null) { $("#fbs", o.node).value = o.s0; o.s0 = null; } if (o.FR) Object.assign(o.FR, { car: L.car, paid: L.paid, full: L.full, m: L.m }); L.kg = L.kgp = L.s = ""; const b = $("[data-fbok]", o.node); b.textContent = "Lưu nhập vải"; }
    draw(); cur.owe();
  }

  /* ---------- lưu ---------- */
  // App gọi khi bấm Lưu. true: lô nhiều mã, xử lý ở đây.
  function go() { if (!here() || !many() || L.busy) return false; save().catch((e) => { L.busy = false; toast("Chưa lưu được: " + (e?.message || e)); }); return true; }
  async function save() {
    const N = A().norm, stop = (d, s) => { show(d); $("#sh").scrollTop = 0; toast(`${code(d) || "Mã chưa đặt tên"}: ${s}. Chưa phiếu nào được lưu.`, 6000); };
    for (const d of L.items) {
      if (!code(d)) return stop(d, "nhập mã vải"); if (L.items.some((x) => x !== d && N(code(x)) === N(code(d)))) return stop(d, "ghi hai lần trong lô, nhiều màu thì thêm màu trong cùng mã");
      if (!(d.sum?.Q > 0)) return stop(d, "điền số vải của từng cây"); if (!sup(d)) return stop(d, "chưa chọn nhà cung cấp");
    }
    spread(); const F = fees(), T = sumA(F), pd = L.full ? T : L.paid;
    if (T && pd > T) return toast("Số đã trả lớn hơn tiền cước"); if (T && pd < T && !L.car) { $("#kpnvb").scrollIntoView({ block: "center" }); return toast("Cước còn nợ thì chọn bên vận chuyển, để biết shop nợ ai"); }
    const P = splitPaid(pd, F), out = []; L.busy = true; L.id ||= g(() => A().db.collection("matmv").doc().id, String(Date.now()));
    try {
      for (const [i, d] of L.items.entries()) {
        show(d); if (d.FR) Object.assign(d.FR, { car: L.car, paid: P[i], full: false, m: L.m }); d.got = null; const b = $("[data-fbok]");
        await $("#sh").onclick.call($("#sh"), { target: b }); if (!d.got) { $("#sh").scrollTop = 0; return; } out.push(d.got);
      }
      const b = $("[data-fbok]"); b.disabled = true; b.textContent = "Đang lưu…";
      try {
        const items = [];
        for (const [i, x] of out.entries()) {
          const F_ = L.items[i].F, left = []; for (const f of F_.nf) { const u = await x.up(f).catch(() => null); if (u?.id) F_.imgs.push(u.id); else left.push(f); } F_.nf = left;
          items.push({ id: L.items[i].sid, code: x.code, name: x.name, imgs: $("#fbc", L.items[i].node).disabled ? F_.imgs : window.kpCm.anhMa(x.code, F_), colors: x.cols.map((c) => c.color).filter(Boolean), ...mat(L.items[i].node), doc: x.doc });
        }
        const r = await fetch("/api/nhapvai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, act: { id: "kpnv", btn: "Lưu tất cả", ctx: "Nhập vải nhiều mã" } }) }).then(async (r) => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) }), () => ({ ok: false, error: "mất mạng, bấm lưu lại, không bị ghi hai lần" }));
        if (!r.ok) return toast("Chưa phiếu nào được lưu: " + (r.error || "thử lại sau"), 7000);
        for (let k = 0; k < 60 && !items.every((x) => A().MMV.some((m) => m.id === x.id)); k++) await new Promise((z) => setTimeout(z, 50));
        A().dirty = false; g(() => A().invSoon()); toast(`Đã nhập ${items.length} mã vải: ${items.map((x) => x.code).join(", ")}`, 5000); const hub = cur.hub; L = cur = null; hub();
      } finally { b.disabled = false; if (L) paint(); }
    } finally { if (L) L.busy = false; }
  }
  // App gọi khi đã kiểm xong một mã, trước lúc ghi. true: đang gom cả lô.
  const take = (x) => { if (!here() || !L.busy) return false; cur.got = x; return true; };
  const mat = (n = $("#fabfw")) => { const r = read(n, "vnd"); return { ...(r.w ? { fw: r.w } : {}), ...(r.g ? { gsm: r.g } : {}) }; };
  function put(c, EX) { // phần thêm vào fab của phiếu
    const r = read($("#fabfw"), here() ? scOf(cur) : "vnd"), o = r.w || r.g ? { ref: { w: r.w, g: r.g, ...(r.own ? { p: r.own } : {}) } } : {};
    if (!many() || !here() || EX) return { ...o, ...(EX?.fab?.lo ? { lo: EX.fab.lo } : {}) };
    const S = shares(), E = L.items.map((d) => estKg(d.sum.Mt, read(d.node).w, read(d.node).g)), lo = { id: L.id, codes: L.items.map(code) };
    return { ...o, ...(S ? { kg: 0, kgp: 0 } : {}), lo: S ? { ...lo, sc: lotSc(), s: lotSc() === "cny" ? dec(L.s) : int(L.s), kg: dec(L.kg), kgp: lotSc() === "cny" ? dec(L.kgp) : int(L.kgp), est: E.every((v) => v > 0) ? Math.round(sumA(E) * 1000) / 1000 : 0, miss: L.items.filter((_, i) => !E[i]).map(code) } : lo };
  }
  // Chữ ghi thêm trên phiếu nhập vải
  function doc(x) {
    const f = x?.type === "buy" && x.fab, r = f?.ref, o = f?.lo; if (!f || (!r && !o)) return ""; const T = [], mt = (x.lines || []).reduce((a, l) => a + (+l.qty || 0), 0), cn = (sc) => (sc === "cny" ? " tệ" : " đ");
    if (r?.w && r?.g) { const e = estKg(mt, r.w, r.g), km = (r.w * r.g) / 1000; T.push(`<b>Kiểm số kg:</b> khổ ${vn(r.w)} m × ${vn(r.g)} g/m² = ${vn(km, 3)} kg/m · ${f.kg ? cmp(e, f.kg) : `${vn(mt)} m tính ra ${vn(e)} kg`}`); }
    if (o?.codes?.length > 1) T.push(`<b>Nhập cùng lô:</b> ${o.codes.map(h).join(", ")}`);
    if (o?.s) T.push(`<b>Cước tổng cả lô:</b> ${o.kg && o.kgp ? `${vn(o.kg)} kg × ${vn(o.kgp)} = ` : ""}${vn(o.s)}${cn(o.sc)}, phiếu này chịu phần cước ghi ở trên · ${o.est ? (o.kg ? cmp(o.est, o.kg) : `tính ra ${vn(o.est)} kg`) : `${h((o.miss || []).join(", "))} thiếu khổ vải, gam/m² nên không so được số kg`}`);
    return T.length ? `<div class="inv-n">${T.join("<br>")}</div>` : "";
  }

  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.id && !t.dataset) return;
    if (t.id === "kpnvp" && here()) { if (scOf(cur) !== "cny") { const v = int(t.value); t.value = v ? vn(v, 0) : ""; } return; }
    if (t.id === "kpnvpd" && L) { L.full = false; L.paid = int(t.value); t.value = L.paid ? vn(L.paid, 0) : ""; return; }
    if (!t.dataset.kpnvc || !L) return; const [k, f] = t.dataset.kpnvc.split("|"), cn = lotSc() === "cny", R = t.closest(".row"), q = (x) => $(`[data-kpnvc="${k}|${x}"]`, R);
    if (!cn && f !== "kg") { const v = int(t.value); t.value = v ? vn(v, 0) : ""; }
    if (f !== "s") { const m = cn ? Math.round(dec(q("kg").value) * dec(q("kp").value) * 100) / 100 : Math.round(dec(q("kg").value) * int(q("kp").value)); if (m > 0) q("s").value = fmtS(m); else if (k === "t") q("s").value = ""; }
    if (k === "t") { L.kg = q("kg").value; L.kgp = q("kp").value; L.s = q("s").value; } else { const d = L.items[+k]; $("#fbkg", d.node).value = q("kg").value; $("#fbkp", d.node).value = q("kp").value; $("#fbs", d.node).value = q("s").value; }
    A().dirty = true; // sự kiện đi tiếp tới #sh.oninput, app gọi owe() rồi upd()
  }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button"), d = b?.dataset; if (!d || !L || !Object.keys(d).some((k) => k.startsWith("kpnv")) || !here()) return; e.stopPropagation(); e.preventDefault(); if (L.busy) return;
    if ("kpnvadd" in d) return pickCode(); if (d.kpnvo) { show(L.items[+d.kpnvo]); if (d.w) { const i = $("#kpnvw"); i.scrollIntoView({ block: "center" }); return i.focus({ preventScroll: true }); } $("#sh").scrollTop = 0; return; }
    if (d.kpnvx) return drop(+d.kpnvx); if (d.kpnvs) return setSc(d.kpnvs), cur.owe();
    if ("kpnvuse" in d) { const r = read(cur.node, scOf(cur)), i = $("#fbkg"); i.value = inp(estKg(cur.sum.Mt, r.w, r.g)); A().dirty = true; return i.dispatchEvent(new Event("input", { bubbles: true })); }
    if ("kpnvcar" in d) return window.kpFr.pick(L.car).then((id) => { if (id != null && L && here()) { L.car = id; paint(); } });
    if ("kpnv0" in d) { L.full = false; L.paid = 0; $("#kpnvpd").value = ""; } else if ("kpnvf" in d) L.full = true; else if (d.kpnvpm) L.m = d.kpnvpm; A().dirty = true; paint();
  }, true);
  const st = document.createElement("style");
  st.textContent = "#fabfw .kpnv5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}#fabfw .kpnv5 label{display:block;font-size:11px;color:var(--mut);margin:0 0 2px;white-space:nowrap}#fabfw .kpnv5 .in{padding:8px 5px;font-size:14px;width:100%;min-width:0}#fabfw .kpnv5 .in[readonly]{background:#fdf4ff;font-weight:700;color:#a21caf}#fabfw.kpnvl .kpnvck,#fabfw.kpnvl #kpfr,#fabfw.kpnvl #kpmvk,#fabfw.kpmv0 #kpnvm{display:none}#kpnvr[hidden],#kpnvv[hidden]{display:none}#kpnvov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}.kpnvp{background:var(--card,#fff);border-radius:16px 16px 0 0;padding:14px;width:min(560px,100%);max-height:80vh;overflow:auto;box-sizing:border-box}";
  document.head.append(st);
  window.kpNv = { box, reg, upd, go, take, put, mat, doc };
