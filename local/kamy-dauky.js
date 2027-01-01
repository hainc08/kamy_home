/*
 * Tồn đầu kỳ đủ khu vực (CR-006 phần B, docs/spec/05 mục 5.4). Nạp sau kamy-trung.js; dữ liệu app qua window.KPAPP.
 * Màn nhập vẫn là màn của app (otDraw, otTabP…), HTML_FIXES.dau_ky_man_hinh nối thêm: tab hàng đang sản xuất, tạo mã ngay
 * trong màn, lưu và xóa qua POST /api/openstock (ghi một lần, mất mạng bấm lại không cộng hai lần).
 * Mã tạo trong màn chỉ nằm trong bộ nhớ (N) tới lúc bấm Lưu; app thấy chúng nhờ ghép tạm vào P, MATS, MU khi vẽ.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), toast = (s, ms = 5000) => A().toast(s, ms);
  const sum = (L, f) => L.reduce((a, x) => a + f(x), 0), vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN"), dg = (v) => +String(v ?? "").replace(/\D/g, "") || 0;
  const wait50 = async (f) => { for (let i = 0; i < 40 && !f(); i++) await new Promise((z) => setTimeout(z, 50)); }; // chờ server báo bản mới về máy này
  const rid = () => { const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; return [...crypto.getRandomValues(new Uint8Array(20))].map((x) => a[x % a.length]).join(""); };
  const NO = "Chưa có giá, giá trị tồn đầu kỳ của mã này sẽ là 0 đ.";
  const rows = () => g(() => A().OT.rows, []) || [];

  /* ---------- giá trị ---------- */
  // Giá trị một cái đang ở công đoạn: vải, NVL và công các công đoạn trước. ok: đã đủ giá để chốt (định mức đủ giá NVL, hoặc có vải cắt thật).
  function per(code, stage) {
    const b = g(() => A().BOM[code], null), v = Math.round(g(() => (window.kpNg?.du || A().penPer)(code, stage), 0) || 0);
    const L = b ? g(() => A().bomMats(code, b), []) : [], cut = g(() => +A().fabCostOf(code).v, 0) > 0;
    const ok = v > 0 && (L.length ? L.every((x) => +A().MATS[x.mat]?.price > 0) : cut);
    return { v: ok ? v : 0, ok };
  }
  const stageOf = (u) => (u === "CUT" ? "cat" : g(() => A().MU[u].stage, "") || "");
  // Dòng đầu kỳ 0 đ giờ đã có giá chưa. Trả { id, per? } để gửi, null nếu chưa.
  function priced(r) {
    if (r.adj) return null;
    if (r.k === "m" || r.k === "f") return +g(() => A().MATS[r.mat].price, 0) > 0 ? { id: r.id } : null;
    if (r.k === "sx") { const p = per(r.code, stageOf(r.unit)); return p.ok ? { id: r.id, per: p.v } : null; }
    return (r.lines || []).some((l) => !(+l.cost > 0) && A().P[l.code || r.code] && A().otPc(l.code || r.code, l.color) > 0) ? { id: r.id } : null;
  }
  // Còn dòng đầu kỳ chờ giá của mã này không: lần mua đầu tiên quyết định giá, không bình quân với số 0 đ.
  const wait = (kind, id) => rows().some((r) => r.np && !r.adj && (kind === "mat" ? (r.k === "m" || r.k === "f") && r.mat === id : (r.k === "p" || r.k === "b") && (r.code === id || (r.lines || []).some((l) => l.code === id))));

  // Giá lần mua đầu tiên của một NVL trong danh sách phiếu, nếu tồn đầu kỳ của nó đang theo giá đó (hoặc đang chờ giá); null nếu không.
  function first(id, docs) {
    if (!rows().some((r) => (r.k === "m" || r.k === "f") && !r.adj && r.mat === id && (r.np || (r.ap && r.ap !== 1)))) return null;
    const L = docs.filter((d) => d.type === "buy" && (d.lines || []).some((l) => l.mat === id && +l.price > 0 && +l.qty > 0)).sort((a, b) => (a.at || 0) - (b.at || 0))[0]?.lines.filter((l) => l.mat === id && +l.price > 0) || [];
    return L.length ? sum(L, (l) => l.qty * l.price) / sum(L, (l) => +l.qty) : 0;
  }
  // Sửa, hủy phiếu nhập đã cho giá vốn lần đầu: số hàng đầu kỳ còn trong kho cũng mang giá đó, nên phần chênh phải tính cả vào nó.
  function fix(CA, old, lines) {
    if (old.type !== "in") return;
    const avg = (L, code) => { const X = (L || []).filter((l) => l.code === code && +l.unit > 0 && +l.qty > 0), q = sum(X, (l) => +l.qty); return { q, p: q ? sum(X, (l) => l.qty * l.unit) / q : 0 }; };
    const W = { moves: A().MV.some((m) => m.id === old.id) ? A().MV : [...A().MV, old], bmoves: g(() => A().BM, []) };
    for (const code of Object.keys(CA)) {
      const was = avg(old.lines, code), p = A().P[code]; if (!p || p.costLock) continue;
      const q = {}; for (const r of rows()) if (r.k === "p" && r.code === code && r.mv) { const n = sum((r.lines || []).filter((l) => l.ap === old.id), (l) => +l.qty || 0); if (n > 0) q[r.mv] = n; }
      const L = [...A().MV.filter((m) => m.id !== old.id && m.type === "in" && m.reason !== "init" && m.reason !== "prod"), { ...old, lines }].filter((m) => avg(m.lines, code).q).sort((a, b) => (a.at || 0) - (b.at || 0));
      const nc = goodsAvg(W, code, { stock: sum(Object.values(p.stock || {}), (v) => +v || 0), cost: +p.cost || 0 }, old, lines, was.q ? { q, d: (L.length ? avg(L[0].lines, code).p : 0) - was.p } : null);
      if (nc !== null) CA[code].set = nc; // CR-063: thay cho phép cộng trừ thẳng của app
    }
  }

  /* ---------- gửi lên server ---------- */
  async function post(b) {
    try {
      const r = await fetch("/api/openstock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    } catch { return { status: 0 }; }
  }
  async function send(b, label) {
    const act = () => (window.kpAct ? window.kpAct() : {});
    let r = await post({ ...b, act: act() });
    if (r.status === 428 && window.kpPinGate) {
      if (window.kpTicket) window.kpTicket.dead = true;
      if (!(await window.kpPinGate(label))) return { status: -1 };
      r = await post({ ...b, act: act() });
    }
    if (r.status === 200 && b.a !== "save" && window.kpTicket) window.kpTicket.used = Date.now();
    return r;
  }
  const errOf = (r) => (r.status === 0 ? "Chưa kết nối được server." : r.status === 401 ? "Phiên đăng nhập đã hết, tải lại trang rồi đăng nhập lại." : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Server chưa ghi được.");

  // Có giá lần đầu thì máy đang mở (người có quyền tồn kho) tự báo server áp giá, một lần duy nhất. Chờ hai nhịp cho giá đứng yên.
  let last = "", until = Date.now() + 4000, busy = false;
  setInterval(async () => {
    if (busy || Date.now() < until || !g(() => A().loaded && A().R("f_edit"), false)) return;
    const items = rows().filter((r) => r.np).map((r) => g(() => priced(r), null)).filter(Boolean), sig = JSON.stringify(items);
    if (!items.length || sig !== last) { last = items.length ? sig : ""; return; }
    busy = true;
    const r = await post({ a: "price", items, act: {} });
    busy = false; last = ""; until = Date.now() + (r.status === 200 && !r.done ? 1500 : 60000);
    if (r.status === 200) setTimeout(() => { if ($("#otw") && !$("#otw").contains(document.activeElement)) g(() => A().otDraw()); }, 600);
  }, 2000);

  /* ---------- màn nhập ---------- */
  let sx = {}, sxBad = {}, N = { products: {}, mats: {}, units: {} }, stage = "", unit = "", form = null, key = "", sent = "", seq = 0;
  const O = () => A().OTS, nw = () => Object.values(N).some((x) => Object.keys(x).length > 0);
  const drafts = () => (nw() ? N : null), draw = () => A().otDraw();
  function reset() { sx = {}; sxBad = {}; N = { products: {}, mats: {}, units: {} }; form = null; key = sent = ""; }
  const each = (f) => { for (const [u, C] of Object.entries(sx)) for (const [code, o] of Object.entries(C)) { const L = Object.entries(o).filter(([, q]) => q > 0); if (L.length) f(u, code, L); } };
  const stOf = (u) => N.units[u]?.stage || stageOf(u);
  const cnt = () => { let n = 0; each((u, c, L) => { n += sum(L, ([, q]) => q); }); return n; };
  const val = () => { let v = 0; each((u, c, L) => { v += per(c, stOf(u)).v * sum(L, ([, q]) => q); }); return v; };

  // Số cái ở xưởng: chỉ nhận số nguyên từ 0. Ô gõ sai giữ nguyên chữ, viền đỏ, không tính và chặn lưu.
  const sxKey = (...a) => a.join("|"), BADA = ' aria-invalid="true" style="border-color:var(--bad);color:var(--bad)"', sxNum = /^(\d+|\d{1,3}([.,]\d{3})+)$/;
  const xBad = () => Object.values(sxBad).filter((b) => (N.products[b.code] || A().P[b.code]) && (b.unit === "CUT" || N.units[b.unit] || A().MU[b.unit])).map((b) => `${b.code} ${b.c}: số cái phải là số nguyên từ 0 trở lên, đang ghi ${b.v}`);
  function sxCard(p, cell, H) {
    const o = cell[p.code] || {}, n = sum(Object.values(o), (q) => q), op = !!O().open[p.code], v = op ? per(p.code, stage) : null;
    return `<div class="card otp" style="margin:0 0 8px;padding:8px"><button class="otph" data-otop="${h(p.code)}" data-nopin><b>${h(p.code)}</b> ${h(p.name || "")}<span class="hint" style="margin:0">${n ? `<b style="color:#16a34a">+${n} cái</b> · ` : ""}${op ? "▲" : "▼ bấm để điền số lượng"}</span></button>${!op ? "" : `<div class="hint kpogia" style="margin:6px 0">${v.ok ? `Giá trị mỗi cái: <b>${vnd(v.v)} đ</b> (vải, NVL và công đã làm)` : `<span class="kpo0">${NO}</span> Cần định mức có đủ giá vải, NVL; khi có đủ, giá trị tự cập nhật một lần.`}</div><div class="kpog">${(p.colors || []).map((c) => `<label><span>${h(c)}<small>đang giữ ${+H[p.code]?.[c] || 0}</small></span><input class="in" inputmode="numeric" data-kposx="${h(p.code)}" data-c="${h(c)}" value="${h(sxBad[sxKey(unit, p.code, c)]?.v ?? (o[c] || ""))}"${sxBad[sxKey(unit, p.code, c)] ? BADA : ""} placeholder="0"></label>`).join("")}</div>`}</div>`;
  }
  function tab() { // hàng đang nằm ở xưởng
    const F = A().SFLOW();
    if (!F.includes(stage)) stage = F.find((k) => A().mUnits(k).length) || F[0] || "";
    const U = stage === "cat" ? [["CUT", { name: "Hàng cắt chờ giao" }]] : A().mUnits(stage); // hàng cắt nằm một chỗ, phiếu giao đi trừ ở đó (CR-092)
    if (!U.some(([u]) => u === unit)) unit = U[0]?.[0] || "";
    const H = g(() => A().MH[unit], {}) || {};
    return `<div class="hint" style="margin:0 0 8px">Hàng đã cắt, đang nằm ở nơi gia công trước khi dùng app. Chọn công đoạn, chọn nơi đang giữ rồi điền số cái theo màu. Không trừ vải, không tạo tiền công.</div>
<div class="kpoc" data-kpostages>${F.map((k) => `<button type="button" class="chip${k === stage ? " on" : ""}" data-kpost="${h(k)}" data-nopin>${h(A().STG[k])}</button>`).join("")}</div>
<div class="kpoc" data-kpounits>${U.map(([u, x]) => `<button type="button" class="chip${u === unit ? " on" : ""}" data-kpou="${h(u)}" data-nopin>${h(x.name)}</button>`).join("")}${stage === "cat" ? "" : `<button type="button" class="chip" data-kponew="u" data-nopin>+ Thêm nơi gia công</button>`}</div>${form?.k === "u" ? formH() : ""}
${unit ? `<input class="in" id="otq" placeholder="🔍 Tìm mã hàng, tên hàng" value="${h(O().q)}" style="margin:0 0 8px">${A().otProds().map((p) => sxCard(p, sx[unit] || {}, H)).join("") || '<div class="hint">Không có mã hàng nào khớp.</div>'}` : '<div class="hint">Công đoạn này chưa có nơi gia công nào.</div>'}`;
  }

  /* ---------- tạo mã ngay trong màn ---------- */
  const KIND = {
    p: { t: "Tạo mã hàng mới", right: "p_add", f: [["code", "Mã hàng", "VD: B05"], ["name", "Tên hàng", ""], ["colors", "Màu, cách nhau bằng dấu phẩy", "Đen, Trắng"], ["sizes", "Size, cách nhau bằng dấu phẩy", "S, M, L"], ["cost", "Giá vốn một cái (chưa biết thì để trống)", "0"], ["price", "Giá bán", "0"]] },
    m: { t: "Tạo mã NVL mới", right: "f_edit", f: [["code", "Mã NVL", "VD: NVL05"], ["name", "Tên", ""], ["unit", "Đơn vị dùng", "cái, cuộn, m"], ["price", "Giá một đơn vị (chưa biết thì để trống)", "0"]] },
    f: { t: "Tạo mã vải mới", right: "f_edit", f: [["code", "Mã vải", "VD: V05"], ["name", "Tên vải", ""], ["colors", "Màu, cách nhau bằng dấu phẩy", "Đen, Trắng"], ["price", "Giá một mét (chưa biết thì để trống)", "0"]] },
    u: { t: "Thêm nơi gia công", right: "m_edit", f: [["name", "Tên", "VD: Xưởng may Hòa"], ["phone", "Số điện thoại", ""]] },
  };
  const kindOf = (t) => (t === "m" || t === "f" ? t : "p"), split = (v) => String(v || "").split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  const codeOf = () => { const v = String(form.v.code || "").trim().toUpperCase(); return form.k === "p" ? v.replace(/\s+/g, "-") : v; };
  // Vướng gì ở form đang mở: { msg, use? }, null nếu tạo được.
  function bad() {
    const D = window.kpDup, v = form.v;
    const S = { products: { ...A().P, ...N.products }, mats: { ...A().MATS, ...N.mats }, munits: { ...A().MU, ...N.units }, partners: A().PA, msup: A().MSUP };
    if (form.k === "u") {
      const name = String(v.name || "").trim(); if (!name) return { msg: "" };
      const L = D.namesLike(S, "munits", { name, stage });
      return L.length ? { msg: "Tên này đã có, thêm ký tự để phân biệt.", use: L[0].id, name: "Dùng nơi đang có" } : null;
    }
    const c = form.k === "p" ? "products" : "mats", code = codeOf(); if (!code) return { msg: "" };
    const x = D.codeTaken(S, c, code), d = x && S[c][x.id];
    if (x) return { msg: `Mã ${d?.code || x.id} đã có${d?.name ? ` (${d.name})` : ""}. Đổi mã khác để tạo mới.`, ...(c === "mats" && !!d?.fab !== (form.k === "f") ? {} : { use: x.id, name: "Dùng mã đang có" }) };
    if (form.k === "p" ? !/^[A-Z0-9][A-Z0-9_.\-]{0,39}$/.test(code) : !!window.kpDup?.codeBad(code)) return { msg: "Mã chỉ gồm chữ không dấu, số, dấu - hoặc _." };
    return null;
  }
  const errH = () => { const b = bad(); return b?.msg ? `<b>${h(b.msg)}</b>${b.use ? `<button type="button" data-kpouse="${h(b.use)}" data-nopin>${b.name}</button>` : ""}` : ""; };
  function formH() {
    const K = KIND[form.k], e = errH();
    const line = ([k, l, ph], i) => `<label class="f">${l}</label><input class="in" data-kpof="${k}" value="${h(form.v[k] || "")}" placeholder="${h(ph)}"${/cost|price|phone/.test(k) ? ' inputmode="numeric"' : ""} autocomplete="off">${i ? "" : `<div id="kpofe" class="kpdup" role="alert"${e ? "" : " hidden"}>${e}</div>`}`;
    return `<div class="card kpof" style="padding:10px;margin:0 0 10px"><b>${K.t}${form.k === "u" ? " · " + h(A().STG[stage]) : ""}</b>${K.f.map(line).join("")}${form.k === "m" ? `<label class="f">NVL này giao đi đâu (phải tích ít nhất một ô)</label><div class="ngo">${[["nvMay", "Giao đi để may"], ["nvHt", "Giao đi để hoàn thiện"]].map(([k, t]) => `<label><input type="checkbox" data-kpong="${k}"${form.v[k] ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>` : ""}<div class="row" style="margin-top:10px"><button type="button" class="btn" data-kpoadd data-nopin${bad() ? " disabled" : ""}>${form.k === "u" ? "Thêm" : "Tạo mã"}</button><button type="button" class="btn g" data-kpoff data-nopin>Thôi</button></div><div class="hint" style="margin:6px 0 0">Chỉ lưu thật khi bấm Lưu tồn đầu kỳ.</div></div>`;
  }
  function bar(t) {
    const k = kindOf(t), L = [...["products", "mats"].flatMap((c) => Object.keys(N[c]).map((id) => [c, id, id])), ...Object.entries(N.units).map(([id, x]) => ["units", id, x.name])];
    const xl = form ? "" : window.kpXl?.bar(t) || "", top = form && form.k !== "u" ? formH() : A().R(KIND[k].right) ? `<button type="button" class="btn g" style="width:100%;margin:0 0 8px" data-kponew="${k}" data-nopin>+ ${KIND[k].t}</button>` : "";
    return xl + top + (L.length ? `<div class="kpoc kpon"><span class="hint" style="margin:0">Mới, chưa lưu:</span>${L.map(([c, id, n]) => `<button type="button" class="chip" data-kpodrop="${c}:${h(id)}" data-nopin aria-label="Bỏ ${h(n)}">${h(n)} ✕</button>`).join("")}</div>` : "");
  }
  const show = (sel) => setTimeout(() => { const i = g(() => $(sel), null); if (i) { i.scrollIntoView({ block: "center" }); i.focus({ preventScroll: true }); } }, 30);
  const cellOf = (code) => `#otw [data-${{ sx: "kposx", m: "otm", f: "otf" }[O().tab] || "otp"}="${CSS.escape(code)}"]`;
  const openP = (code, q) => { O().q = q; O().open = { ...O().open, [code]: true }; };
  function use(id) { // mở đúng mã, đúng nơi đang có
    const k = form.k; form = null;
    if (k === "u") { unit = id; return draw(); }
    if (k === "p") { const p = N.products[id] || A().P[id]; openP(p.code, N.products[id] ? "" : p.code); }
    else O().q = "";
    draw(); show(cellOf(id));
  }
  function add() {
    if (bad()) return;
    const v = form.v, k = form.k, name = String(v.name || "").trim().slice(0, 200), L = {};
    if (k === "u") { const id = rid(); N.units[id] = { stage, name: name.slice(0, 80), phone: String(v.phone || "").trim().slice(0, 30), note: "" }; unit = id; form = null; A().dirty = true; return draw(); }
    for (const [f, n] of [["colors", "màu"], ["sizes", "size"]]) if (KIND[k].f.some(([x]) => x === f)) {
      L[f] = split(v[f]);
      if (!L[f].length) return toast(`Cần ít nhất 1 ${n}`);
      if (new Set(L[f].map((x) => x.toLowerCase())).size < L[f].length || L[f].some((x) => x.includes("__") || x.includes("|") || x.length > 60)) return toast(`Tên ${n} bị trùng hoặc có ký tự lạ`);
    }
    if (k === "m" && !v.nvMay && !v.nvHt) return toast("Tích NVL này giao đi để may hoặc giao đi để hoàn thiện");
    const code = codeOf(), u = k === "f" ? "m" : String(v.unit || "").trim().slice(0, 30) || "cái";
    if (k === "p") { N.products[code] = { code, name, price: dg(v.price), cost: dg(v.cost), ...L, stock: {}, kpn: ++seq }; openP(code, ""); }
    else N.mats[code] = { id: code, code, name: name || code, unit: u, buyUnit: u, per: 1, price: dg(v.price), stock: 0, ...(k === "f" ? { fab: true } : { nvMay: !!v.nvMay, nvHt: !!v.nvHt }), ...L, kpn: ++seq };
    if (k !== "p") O().q = "";
    form = null; A().dirty = true; draw(); show(cellOf(code));
  }
  function drop(c, id) {
    const o = O(); delete N[c][id];
    if (c === "products") { delete o.P[id]; for (const B of [...Object.values(o.B), ...Object.values(sx)]) delete B[id]; }
    else if (c === "mats") { delete o.M[id]; delete o.F[id]; } else delete sx[id];
    draw();
  }

  /* ---------- tìm mã vải, NVL; số yard từng cây vải (CR-040) ---------- */
  const toks = () => A().norm(O().q || "").split(/\s+/).filter(Boolean);
  const hit = (L) => { const T = toks(); return T.length ? L.filter((m) => { const s = A().norm(`${m.code} ${m.name || ""}`); return T.every((t) => s.includes(t)); }) : L; };
  const find = (L, what) => `<input class="in" id="otq" placeholder="🔍 Tìm mã ${what}, tên ${what}" value="${h(O().q)}" autocomplete="off" style="margin:0 0 8px">${hit(L).length ? "" : `<div class="hint">Không có mã ${what} nào khớp.</div>`}`;
  const YK = 0.9144, vnn = (v, n = 3) => (+v || 0).toLocaleString("vi-VN", { maximumFractionDigits: n, useGrouping: false }), r3 = (v) => Math.round(v * 1000) / 1000;
  const numOf = (s) => (/^\d+([.,]\d+)?$/.test(s) ? +s.replace(",", ".") : NaN);
  // Đọc ô số yard: các cây cách nhau bằng dấu cách. Trả { yd, m, bad }.
  function yards(txt, kt) {
    const L = String(txt || "").trim().split(/[\s;+]+/).filter(Boolean).map((x) => x.replace(/y$/i, "")), k = String(kt ?? "").trim() === "" ? NaN : numOf(String(kt).trim());
    const wrong = L.filter((x) => !(numOf(x) > 0 && numOf(x) <= 1e5)), yd = L.filter((x) => !wrong.includes(x)).map((x) => r3(numOf(x))), kOk = k > 0 && k <= 10;
    return { yd, k, m: kOk ? r3(sum(yd, (v) => r3(v * k))) : 0, bad: !L.length ? "" : wrong.length ? `Số yard “${wrong[0]}” không đúng` : !kOk ? "Nhập số mét của 1 yard" : "" };
  }
  const ySum = (r) => { const y = yards(r?.yt, r?.yk); return !r?.yt ? "" : y.bad ? `<b style="color:var(--bad)">${h(y.bad)}</b>` : `<b>${y.yd.length}</b> cây · <b>${vnn(sum(y.yd, (v) => v))} y</b> = <b>${vnn(y.m, 2)} m</b>`; };
  const yOff = (r) => (r?.yt ? " disabled" : "");
  const yBox = (id, c, r) => `<div class="kpoy" data-kpoyb><b class="otfc">${h(c || "Chưa rõ màu")}</b><label class="kpoyl"><span>Số yard từng cây, xong một cây thì bấm + Cây</span><span class="kpcach"><input class="in" inputmode="decimal" data-kpoyd="${h(id)}" data-c="${h(c)}" value="${h(r?.yt || "")}" placeholder="VD: 109 98,5 102" autocomplete="off"><button type="button" class="btn g s" data-kpcach data-nopin>+ Cây</button></span></label><label class="kpoyl kpoyk"><span>1 yard = ? mét</span><input class="in" data-kpoyk="${h(id)}" data-c="${h(c)}" inputmode="decimal" value="${h(r?.yk ?? vnn(YK, 4))}"></label><div class="hint kpoys" data-kpoys>${ySum(r)}</div></div>`;
  function yIn(t) {
    const d = t.dataset, id = d.kpoyd || d.kpoyk, B = t.closest("[data-kpoyb]"), o = (O().F[id] ||= {}), r = (o[d.c] ||= { m: 0, n: 0 }), had = !!r.yt;
    r.yt = B.querySelector("[data-kpoyd]").value.trim(); r.yk = B.querySelector("[data-kpoyk]").value;
    if (r.yt) { const y = yards(r.yt, r.yk); r.m = y.m; r.n = y.yd.length; } else if (had) { r.m = 0; r.n = 0; }
    B.querySelector("[data-kpoys]").innerHTML = ySum(r);
    for (const x of B.nextElementSibling.querySelectorAll("input,button")) { x.disabled = !!r.yt; if (x.dataset.f && (r.yt || had)) x.value = (x.dataset.f === "m" ? vnn(r.m) : r.n) || ""; if (x.value === "0") x.value = ""; }
    if (!r.m && !r.n && !r.yt && numOf(r.yk.trim()) === YK) delete o[d.c];
    A().dirty = true; A().otSum();
  }
  // Số mét tính ra có thể bằng 0 khi quy đổi sai: vẫn phải báo, không lặng lẽ bỏ qua.
  const yBad = () => Object.entries(O().F).flatMap(([id, C]) => Object.entries(C).map(([c, r]) => [id, c, yards(r.yt, r.yk).bad]).filter(([, , b]) => r0(id) && b).map(([, c, b]) => `${r0(id).code} ${c || "chưa rõ màu"}: ${b}`));
  const r0 = (id) => A().MATS[id];

  document.addEventListener("input", (e) => {
    const t = e.target, d = t.dataset; if (!t.closest?.("#otw")) return;
    if (d.kpoyd !== undefined || d.kpoyk !== undefined) { e.stopPropagation(); return yIn(t); }
    if (d.kposx) { const o = ((sx[unit] ||= {})[d.kposx] ||= {}), v = t.value.trim(), bad = !!v && !sxNum.test(v), q = bad ? 0 : dg(v), K = sxKey(unit, d.kposx, d.c); if (bad) sxBad[K] = { unit, code: d.kposx, c: d.c, v }; else delete sxBad[K]; if (bad) t.setAttribute("aria-invalid", "true"); else t.removeAttribute("aria-invalid"); t.style.borderColor = t.style.color = bad ? "var(--bad)" : ""; if (q) o[d.c] = q; else delete o[d.c]; A().dirty = true; return A().otSum(); }
    if (d.kpong && form) { form.v[d.kpong] = t.checked; return; }
    if (!d.kpof || !form) return;
    if (d.kpof === "cost" || d.kpof === "price") t.value = dg(t.value) ? vnd(dg(t.value)) : "";
    form.v[d.kpof] = t.value;
    const E = $("#kpofe"), x = errH(), b = $("#otw [data-kpoadd]");
    if (E) { E.innerHTML = x; E.hidden = !x; } if (b) b.disabled = !!bad();
  }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button"), d = b?.dataset; if (!d || !b.closest("#otw") || !Object.keys(d).some((k) => k.startsWith("kpo"))) return;
    e.stopPropagation(); e.preventDefault();
    if (d.kpost) { stage = d.kpost; unit = ""; if (form?.k === "u") form = null; return draw(); }
    if (d.kpou) { unit = d.kpou; return draw(); }
    if (d.kponew) { form = { k: d.kponew, v: d.kponew === "p" ? { sizes: g(() => A().newSz().map((x) => x.name).join(", "), "S, M, L") } : {} }; draw(); return show("#otw [data-kpof]"); }
    if ("kpoff" in d) { form = null; return draw(); }
    if ("kpoadd" in d) return add();
    if (d.kpouse) return use(d.kpouse);
    if (d.kpodrop) return drop(...d.kpodrop.split(/:(.*)/s));
    if (d.kpoup) return again(d.kpoup, b);
  }, true);

  /* ---------- lưu, xóa ---------- */
  // Bớt mét vải: chọn cây như app, cây đầu kỳ trước, cây dài trước. Trả { fr } hoặc { err }.
  function cutRolls(m, mat, color, need) {
    const left = g(() => A().fabCols(mat).find((x) => x.color === color).left, 0) || 0, fr = {}; let rest = need;
    if (need > left + 1e-6) return { err: `${m.code} ${color || "chưa rõ màu"} chỉ còn ${left.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} m` };
    const R = g(() => A().fabRolls(mat), []).filter((x) => x.color === color && x.left > 0.0005).sort((a, b) => String(b.buy).startsWith("ot_") - String(a.buy).startsWith("ot_") || b.left - a.left);
    for (const x of R) { if (rest <= 0.0005) break; const a = Math.min(rest, x.left); fr[x.key] = Math.round(a * 1000) / 1000; rest = Math.round((rest - a) * 1000) / 1000; }
    return { fr };
  }
  function build() { // các dòng gửi lên, mã chưa có giá, chỗ trừ quá số
    const o = O(), P = A().P, M = A().MATS, R = [], zero = new Set(), fail = [];
    const cells = (code, m) => (P[code] ? Object.entries(m) : []).filter(([, q]) => q > 0).map(([k, qty]) => { const i = k.lastIndexOf("__"), color = k.slice(0, i); if (!(A().otPc(code, color) > 0)) zero.add(code); return { color, size: k.slice(i + 2), qty }; });
    for (const [code, m] of Object.entries(o.P)) { const lines = cells(code, m); if (lines.length) R.push({ k: "p", code, lines }); }
    for (const [br, C] of Object.entries(o.B)) { const lines = Object.entries(A().BRS[br] ? C : {}).flatMap(([code, m]) => cells(code, m).map((l) => ({ code, ...l }))); if (lines.length) R.push({ k: "b", br, lines }); }
    for (const [mat, qty] of Object.entries(o.M)) if (M[mat] && qty) { if (qty > 0 && !(+M[mat].price > 0)) zero.add(M[mat].code); R.push({ k: "m", mat, qty }); }
    for (const [mat, C] of Object.entries(o.F)) {
      const m = M[mat]; if (!m) continue;
      const neg = [], yard = new Map(), pos = Object.entries(C).filter(([, r]) => r.m > 0 && !r.yt).map(([color, r]) => ({ color, m: r.m, n: Math.max(1, r.n || 1) }));
      for (const [color, r] of Object.entries(C)) if (r.yt) { const y = yards(r.yt, r.yk); if (!y.bad) yard.set(y.k, [...(yard.get(y.k) || []), { color, m: y.m, n: y.yd.length, yd: y.yd }]); } // mỗi mức quy đổi một dòng
      for (const [color, r] of Object.entries(C).filter(([, x]) => x.m < 0)) { const x = cutRolls(m, mat, color, -r.m); if (x.err) fail.push(x.err); else neg.push({ color, m: r.m, fr: x.fr }); }
      if (neg.length) R.push({ k: "f", mat, cols: neg });
      if (pos.length) { if (!(+m.price > 0)) zero.add(m.code); R.push({ k: "f", mat, cols: pos }); }
      for (const [yk, cols] of yard) { if (!(+m.price > 0)) zero.add(m.code); R.push({ k: "f", mat, yk, cols }); }
    }
    each((u, code, L) => { const p = per(code, stOf(u)); if (!p.ok) zero.add(code); R.push({ k: "sx", unit: u, code, lines: L.map(([color, qty]) => ({ color, qty })), per: p.v, ...(p.ok ? {} : { np: 1 }) }); });
    if (hide()) zero.clear(); // máy này không nhận giá vốn, server tự điền
    const pick = (x, L) => Object.fromEntries(L.map((k) => [k, x[k]]));
    return {
      zero: [...zero], fail, wrong: [...yBad(), ...xBad()], body: {
        rows: R, products: Object.values(N.products).map((x) => pick(x, ["code", "name", "price", "cost", "colors", "sizes"])),
        mats: Object.values(N.mats).map((x) => pick(x, ["code", "name", "unit", "price", "colors", "fab", "nvMay", "nvHt"])), units: Object.entries(N.units).map(([id, x]) => ({ id, ...pick(x, ["stage", "name", "phone"]) })),
      },
    };
  }
  async function commit(btn) {
    const { zero, fail, wrong, body } = A().otN(build), v = A().otVal(), c = A().otCnt();
    if (wrong.length) return toast(`${wrong[0]}. Sửa lại rồi lưu.`, 6000);
    if (fail.length) return toast(`Trừ quá số đang có: ${fail.join(", ")}`, 6000);
    if (!body.rows.length) return toast("Chưa điền số lượng nào");
    const [Y, M, D] = (O().day || A().otDay(A().otFirst())).split("-").map(Number), at = new Date(Y, M - 1, D).getTime();
    if (!(at > 0)) return toast("Chọn ngày tồn đầu kỳ");
    const tot = v.p + v.b + v.m + v.f + v.sx, fresh = [...body.products.map((x) => x.code), ...body.mats.map((x) => x.code), ...body.units.map((x) => x.name)];
    if (!(await A().ask(`Nhập tồn đầu kỳ ngày ${new Date(at).toLocaleDateString("vi-VN")}${hide() ? "" : `, tổng giá trị <b>${A().money(tot)}</b>`}?<br>${A().otSumH(v, c, tot)}${fresh.length ? `<br>Tạo mới: <b>${fresh.map(h).join(", ")}</b>.` : ""}${zero.length ? `<br>Chưa có giá, giá trị 0 đ: <b>${zero.map(h).join(", ")}</b>.` : ""}<br>Số lượng cộng thẳng vào tồn. Không tạo nợ nhà cung cấp, không trừ Tồn quỹ, không tính vào lãi lỗ.`, "Lưu tồn đầu kỳ", "Xác nhận tồn đầu kỳ"))) return;
    const now = JSON.stringify([at, body]);
    if (!key) { key = rid(); sent = now; }
    btn.disabled = true; btn.textContent = "Đang lưu…";
    const k = key, r = await send({ a: "save", key: k, at, ...body }, "nhập tồn đầu kỳ");
    if (r.status !== 200) {
      const lost = r.status === 0 || r.status >= 500; // không rõ đã ghi chưa: giữ mã lần lưu để bấm lại không cộng hai lần
      if (!lost) key = sent = "";
      btn.disabled = false; btn.textContent = "Lưu tồn đầu kỳ";
      if (r.status !== -1) toast(`Chưa lưu được: ${errOf(r)}${lost ? " Bấm Lưu lại, số không bị cộng hai lần." : ""}`, 7000);
      return;
    }
    const other = r.done && sent !== now; // lần bấm trước (mất mạng) thật ra đã lưu, với số khác số đang thấy
    await wait50(() => rows().some((x) => String(x.id).startsWith("ot" + k + "_")));
    reset(); Object.assign(O(), { P: {}, B: {}, M: {}, F: {}, open: {}, q: "" }); A().dirty = false;
    if ($("#otw")) draw(); g(() => A().renderKho()); g(() => A().invSoon());
    toast(other ? "Lần bấm Lưu trước đã lưu xong với số lúc đó, số vừa sửa chưa lưu. Xem mục Đã nhập tồn đầu kỳ ở dưới, cần thì xóa dòng sai rồi nhập lại." : `Đã lưu tồn đầu kỳ: ${A().money(tot)}`, other ? 9000 : 3500);
  }
  // Tồn đầu kỳ ngay ở form tạo mã (CR-030, kamy-taoma.js): body như lúc bấm Lưu ở màn này. ready: bản mới đã về máy chưa. Trả true nếu đã lưu.
  let qk = null; // lần gửi không rõ kết quả: bấm lại với đúng số đó thì dùng lại mã lần lưu, không cộng hai lần
  async function quick(body, ready) {
    const sig = JSON.stringify(body); if (qk?.sig !== sig) { const d = new Date(A().otFirst()); qk = { sig, key: rid(), at: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() }; }
    const r = await send({ a: "save", key: qk.key, at: qk.at, ...body }, "nhập tồn đầu kỳ"), lost = r.status === 0 || r.status >= 500;
    if (!lost) qk = null;
    if (r.status !== 200) { if (r.status !== -1) toast(`Chưa lưu được: ${errOf(r)}${lost ? " Bấm lưu lại, số không bị cộng hai lần." : ""}`, 7000); return false; }
    await wait50(ready); g(() => A().renderKho()); g(() => A().invSoon()); return true;
  }
  async function del(id) {
    const r = rows().find((x) => x.id === id); if (!r) return;
    if (!A().R("f_edit")) return toast("Bạn chưa được cấp quyền nhập tồn đầu kỳ");
    if (r.k === "f") {
      const used = g(() => sum(A().fabRolls(r.mat).filter((o) => o.buy === "ot_" + r.id), (o) => +o.used || 0), 0);
      if (used > 0.001) return toast(`Vải tồn đầu kỳ này đã cắt hoặc đã điều chỉnh ${used.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} m, không xóa được. Muốn bớt số thì nhập số mét âm ở tab Vải.`, 6000);
    }
    if (!(await A().ask("Xóa mục tồn đầu kỳ này? Số lượng đã cộng vào tồn sẽ được trừ lại.", "Đồng ý xóa"))) return;
    const x = await send({ a: "del", id }, "xóa tồn đầu kỳ");
    if (x.status !== 200) { if (x.status !== -1) toast("Chưa xóa được: " + errOf(x), 6000); return; }
    await wait50(() => !rows().some((y) => y.id === id));
    toast("Đã xóa mục tồn đầu kỳ", 3000); if ($("#otw")) draw(); g(() => A().renderKho());
  }
  const lab = (r) => `Đang ở ${h(r.unit === "CUT" ? "kho cắt nháp" : g(() => A().MU[r.unit].name, "(nơi gia công đã xóa)"))}: ${h(r.code)} ${sum(r.lines || [], (l) => +l.qty || 0)} cái`;
  const labY = (r) => { const L = r.yk > 0 ? (r.cols || []).flatMap((c) => c.yd || []) : []; return L.length ? ` (${L.length} cây, ${vnn(sum(L, (v) => +v || 0))} y)` : ""; };
  // Dòng 0 đ trong lịch sử: đang chờ giá, hoặc lưu từ trước bản này thì có nút cập nhật tay.
  const tag = (r) => (r.adj ? "" : r.np ? '<div class="hint kpo0" style="margin:0">Chưa có đủ giá, có giá sẽ tự cập nhật một lần</div>' : !(+r.val > 0) && priced(r) ? `<button type="button" class="btn g s" data-kpoup="${h(r.id)}" data-nopin style="margin-top:6px">Cập nhật theo giá hiện nay</button>` : "");
  async function again(id, b) {
    const r = rows().find((x) => x.id === id), it = r && priced(r); if (!it) return toast("Mã này chưa có giá");
    if (!(await A().ask("Tính giá trị dòng này theo giá hiện nay? Vốn ban đầu tăng theo. Chỉ làm được một lần.", "Cập nhật"))) return;
    b.disabled = true;
    const x = await send({ a: "price", items: [it], force: true }, "cập nhật giá trị tồn đầu kỳ");
    if (x.status !== 200) { b.disabled = false; if (x.status !== -1) toast("Chưa cập nhật được: " + errOf(x), 6000); return; }
    await wait50(() => +rows().find((y) => y.id === id)?.val > 0);
    toast("Đã cập nhật giá trị", 3000); if ($("#otw")) draw();
  }

  const st = document.createElement("style");
  st.textContent = ".kpoc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}.kpoc .chip{min-height:40px;max-width:100%;overflow-wrap:anywhere}.kpo0{color:#b45309}.kpog{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.kpog label{display:flex;flex-direction:column;justify-content:flex-end;gap:3px;min-width:0;font-weight:600;font-size:14px;overflow-wrap:anywhere}.kpog small{display:block;color:#64748b;font-weight:400;font-size:12px}.kpog input{width:100%;min-width:0;text-align:center;min-height:40px;padding:2px}.kpof .f{margin-top:8px}.kpof #kpofe[hidden]{display:none}.kpoy{display:grid;grid-template-columns:minmax(0,1fr) 104px;gap:4px 8px;align-items:end;border-top:1px dashed #e2e8f0;padding:8px 0 4px}.kpoy .otfc,.kpoys{grid-column:1/-1}.kpoys{margin:0}@media(max-width:639px){.kpoy>.kpoyl:not(.kpoyk){grid-column:1/-1}.kpoyk{grid-column:1/-1;flex-direction:row!important;align-items:center;justify-content:space-between}.kpoyk input{width:104px!important}}.kpoys:empty{display:none}.kpoyl{display:flex;flex-direction:column;gap:3px;min-width:0}.kpoyl span{font-size:12px;color:#64748b}.kpoyl input{width:100%;min-width:0;min-height:40px;padding:2px 8px}.kpoy+.otfr .otfc{font-weight:400;font-size:13px;color:#64748b}.kpoy+.otfr :disabled{opacity:.6}";
  document.head.appendChild(st);
  // Màn riêng của một chi nhánh (CR-051): chỉ tab chi nhánh, chỉ chi nhánh đó. nx: chi nhánh của lần mở sắp tới, br: đang mở.
  function openBr(id) {
    window.kpOt.nx = id; window.KPXL.otView();
    const t = setInterval(() => { if ($("#otw")) return; clearInterval(t); if (!$("#ov.on")) g(() => window.KPCNA.brView(id)); }, 250);
  }
  const hide = () => !!g(() => A().myBr() && !["p_cost", "r_view", "r_profit"].every((k) => A().R(k)), false); // nhân viên chi nhánh không được xem giá vốn
  window.kpOt = { avg: (code) => { const p = A().P[code]; return goodsAvg({ moves: A().MV, bmoves: A().BM }, code, { stock: Object.values(p?.stock || {}).reduce((a, v) => a + (+v || 0), 0), cost: +p?.cost || 0 }); }, br: "", nx: "", openBr, hide, per, wait, first, fix, reset, drafts, nw, tab, bar, val, cnt, commit, del, lab, tag, NO, rid, quick, find, hit, yBox, yOff, labY };
})();
