/*
 * Khung "Kênh bán / chi phí phát sinh" trên phiếu bán (CR-083, docs/spec/01 mục 1.7b). Server ghép kenhban.mjs (bỏ export) vào đầu file này.
 * Một khung dùng cho ba chỗ: màn Bán hàng (cạnh #preason), bước kiểm tra (cạnh #ct-r), phiếu bán ở chi nhánh (#bsw).
 * Số đang nhập là kb = { kenh, disc, pct, vc, sl, giam, tru }; vc, sl = { on, car, fee, paid, method, all }. App giữ ở C.kb (openConfirm), BS.kb (chi nhánh).
 * Dòng hàng trên màn hình luôn là giá gốc; lúc lưu chia() mới đưa giảm giá vào đơn giá. put() trả các trường ghi lên phiếu, công nợ do server ghi (phidon.mjs).
 * Hàng tặng, bớt phần lẻ cho khách lẻ (CR-085): R[i].tang ở kho chính, BS.tg["mã|Màu__Size"] ở chi nhánh; giam() gồm cả tiền hàng tặng.
 * Hoa hồng theo % đặt sẵn của nhân viên sale (CR-086): sl.tu là đang tự tính, theoPt() đổi tiền theo hàng, giảm giá; gõ tay thì bỏ tu. Phiếu đã lưu chỉ giữ số tiền, sửa phiếu không tự tính lại.
 * Khách trả hàng: tra() là hai lựa chọn hoàn theo giá gốc hay giá sau giảm, giữ hay trừ hoa hồng.
 * HTML_FIXES.kenh_ban nối app vào window.kpKb.
 */
(() => {
  const A = () => window.KPAPP || {}, V = () => window.kpVc, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN"), num = (s) => +String(s ?? "").replace(/[^\d]/g, "") || 0, toast = (t, ms = 5000) => A().toast(t, ms);
  const R = (k) => { try { return A().R(k) !== false; } catch { return true; } };
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {}, live = (x) => !!x && x.status !== "deleted";
  const TEN = "Kênh bán / chi phí phát sinh";

  /* ---------- số đang nhập ---------- */
  const rong = () => ({ on: false, car: "", fee: 0, paid: 0, method: "cash", all: false });
  const doc1 = (z) => (z && +z.fee > 0 ? { on: true, car: z.car || "", fee: +z.fee, paid: +z.paid || 0, method: z.method === "transfer" ? "transfer" : "cash", all: +z.paid === +z.fee } : rong());
  // Phí ghi từ phiếu sắp hàng (CR-042) không có trên phiếu bán: đọc từ khoản chi để vẫn xem, sửa được
  const tuChi = (id) => { const T = Object.values(raw("capital")).filter((x) => live(x) && x.kind === "exp" && x.trip === "mv-" + id); return T.length ? { car: T[0].car, fee: T.reduce((a, x) => a + (+x.amount || 0), 0), paid: T.filter((x) => x.paid !== false).reduce((a, x) => a + (+x.amount || 0), 0), method: T[0].method } : null; };
  const goc1 = (z) => JSON.stringify([z.on, z.car, z.fee, z.paid, z.method]);
  function of(m) {
    const vc = doc1(m?.vcf || (m?.id && !m.br && m.type === "out" ? tuChi(m.id) : null)), sl = doc1(m?.slf);
    return { kenh: m?.kenh || "", disc: +m?.disc || 0, pct: 0, vc, sl, giam: false, tru: m?.slr ? { on: true, car: m.slr.car, amount: +m.slr.amount || 0, mv: m.slr.mv || "", tay: true } : { on: false, car: "", amount: 0, mv: "", tay: false }, cu: { kenh: !!m && "kenh" in m, disc: !!m && "disc" in m, vcf: !!m && "vcf" in m, slf: !!m && "slf" in m, slr: !!m && "slr" in m, vc0: goc1(vc) } };
  }
  const ban = (o) => o?.type === "out" && o.reason !== "other";
  const tinh = (kb, g) => (kb.pct ? Math.round((g * kb.pct) / 100) : +kb.disc || 0);
  const coTang = (o) => ban(o) || o?.type === "ret";
  const giamDon = (o, L) => (o?.kb && ban(o) ? tinh(o.kb, tienGoc(L)) : 0); // giảm cả đơn của phiếu đang soạn
  const giam = (o, L) => (coTang(o) ? giamDon(o, L) + tienTang(L) : 0); // mọi khoản trừ khỏi tiền hàng: tặng, giảm cả đơn
  const chia = (o, L) => { const d = giamDon(o, L); if (!coTang(o)) L = L.map(({ tang, ...l }) => l); return d || L.some((l) => l.unit0 !== undefined || l.tang !== undefined) ? chiaGiam(L, d) : L; };
  const hhPt = (z) => V()?.hh?.(z.car) || 0, ptT = (v) => String(v).replace(".", ",") + "%";
  const tinhHH = (z, L, d) => { if (!z.on || !z.tu) return; z.fee = L ? hhTinh(hhPt(z), L, d) : 0; if (z.all) z.paid = z.fee; };
  const theoPt = (o, L) => { if (o?.kb && ban(o)) tinhHH(o.kb.sl, L, L ? giamDon(o, L) : 0); };
  const zPut = (z, co) => (z.on && z.fee > 0 ? { car: z.car, fee: z.fee, paid: z.paid, method: z.method } : co ? { car: "", fee: 0, paid: 0 } : null);
  function put(o, L) {
    const k = o.kb || (o.edit ? of(typeof o.edit === "string" ? A().BM.find((m) => m.id === o.edit) : o.edit) : null); if (!k) return {};
    if (o.type === "ret") return k.tru.on && k.tru.amount > 0 ? { slr: { car: k.tru.car, amount: k.tru.amount, mv: k.tru.mv } } : k.cu.slr ? { slr: null } : {};
    if (!ban(o)) return {};
    theoPt(o, L); const d = o.kb ? giamDon(o, L) : k.disc, vc = k.cu.vcf || goc1(k.vc) !== k.cu.vc0 ? zPut(k.vc, true) : null, sl = zPut(k.sl, k.cu.slf);
    return { ...(k.kenh || k.cu.kenh ? { kenh: k.kenh } : {}), ...(d || k.cu.disc ? { disc: d } : {}), ...(vc ? { vcf: vc } : {}), ...(sl ? { slf: sl } : {}) };
  }
  // Câu báo khi chưa lưu được, "" nếu được
  function bad(o, L) {
    const k = o?.kb; if (!k) return "";
    if (o.type === "ret") { if (L) goiYTru(o, L); return k.tru.on ? (!k.tru.car ? "Chọn nhân viên sale bị trừ hoa hồng" : !k.tru.amount ? "Điền số hoa hồng trừ lại, hoặc chọn Giữ nguyên" : "") : ""; }
    if (!ban(o)) return "";
    theoPt(o, L);
    if (k.vc.on && !k.vc.fee) return "Điền số tiền phí vận chuyển, hoặc bỏ tích";
    if (k.sl.on && !k.sl.fee && !k.sl.tu) return "Điền số tiền hoa hồng, hoặc bỏ tích";
    if (k.sl.on && !k.sl.car) return "Chọn nhân viên sale nhận hoa hồng";
    const m = (k.vc.on && V()?.feeBad(k.vc)) || (k.sl.on && V()?.feeBad(k.sl).replace(/phí vận chuyển/i, "hoa hồng")) || ""; if (m) return m;
    const g = L ? tienGoc(L) : 0; return g > 0 && giamDon(o, L) >= g ? "Tiền giảm phải nhỏ hơn tiền hàng" : "";
  }

  /* ---------- nút mở khung và dòng tóm tắt ---------- */
  let O = null; // phiếu đang mở: { o, L: () => dòng hàng giá gốc, ve: vẽ lại, noi: chi nhánh }
  const P = { type: "out", reason: "store", kb: of(null) }; // màn Bán hàng, trước bước kiểm tra
  const kenhDang = (o) => ("reason" in o ? kenhOf({ reason: o.reason, kenh: o.kb.kenh }) : kenhOf({ kenh: o.kb.kenh }));
  const noTxt = (z) => (z.paid >= z.fee ? "đã trả" : `còn nợ ${vnd(z.fee - z.paid)} đ`);
  function tom(o, L) {
    const k = o.kb, d = L ? giamDon(o, L) : +k.disc || 0;
    return [kenhDang(o), k.vc.on && k.vc.fee && `Vận chuyển ${vnd(k.vc.fee)} đ${V()?.name(k.vc.car) ? " · " + V().name(k.vc.car) : ""}, ${noTxt(k.vc)}`, k.sl.on && k.sl.tu && !L ? `Hoa hồng ${ptT(hhPt(k.sl))} · ${V().name(k.sl.car)}${k.sl.all ? ", trả đủ" : ""}` : k.sl.on && k.sl.fee && `Hoa hồng ${vnd(k.sl.fee)} đ${V()?.name(k.sl.car) ? " · " + V().name(k.sl.car) : ""}, ${noTxt(k.sl)}`, k.pct ? `Giảm giá ${String(k.pct).replace(".", ",")}%${d ? ` (${vnd(d)} đ)` : ""}` : d ? `Giảm giá ${vnd(d)} đ` : ""].filter(Boolean);
  }
  const tomH = (o, L) => tom(o, L).map((x) => `<span>${h(x)}</span>`).join("");
  function nut(o, L, ve, pick) {
    if (!o.kb || !ban(o)) return "";
    O = { o, L, ve, pick }; const m = bad(o, L());
    return `<button type="button" class="btn g kpkbn" data-kpkb data-nopin>📂 ${TEN}</button><div class="kpkbt" id="kpkbt">${tomH(o, L())}${m ? `<b class="em">${h(m)}</b>` : ""}</div>${"br" in o ? nutTang(L()) : ""}`;
  }
  // Màn Bán hàng: ô chọn cửa hàng, online có sẵn của app; nút nằm cạnh
  function veP(t, coHang) {
    if (t !== undefined) { if (t !== "out" || !coHang) P.kb = of(null); P.t = t; }
    const w = $("#kpkbp"), s = $("#preason"); if (!w || !s) return; P.reason = s.value;
    const on = P.t === "out" && ["store", "online"].includes(s.value); w.hidden = !on; $("#kpkbpt").hidden = !on;
    if (P.reason === "store") P.kb.kenh = ""; if (on) $("#kpkbpt").innerHTML = tomH(P, null);
  }
  document.addEventListener("change", (e) => { if (e.target.id === "preason") veP(); });

  /* ---------- khung ---------- */
  function mo(c) {
    const o = c.o, B = JSON.parse(JSON.stringify(o.kb)), ov = document.createElement("div"); let kenh = kenhDang(o), them = false;
    ov.className = "kpov"; ov.id = "kpkbov"; const L = () => (c.L ? c.L() : null), gia = R("s_price");
    const nguoi = (k, z, sale) => `<div class="kpkbc"><button type="button" class="btn g" data-k="${k}" data-nguoi style="width:100%;text-align:left;justify-content:flex-start">${sale ? "🧑‍💼" : "🚚"} ${z.car && V()?.name(z.car) ? `<b>${h(V().name(z.car))}</b> <span class="hint">· đổi</span>` : `Chọn ${sale ? "nhân viên sale" : "đơn vị vận chuyển"} <span class="hint">· chọn hoặc thêm mới</span>`}</button>
<div class="kpkb2"><label>${sale ? "Tiền hoa hồng" : "Tiền phí"}<input class="in" inputmode="numeric" data-k="${k}" data-so="fee" value="${z.fee ? vnd(z.fee) : ""}" placeholder="${z.tu && !L() ? "tự tính" : "0"}"></label><label>Đã trả<input class="in" inputmode="numeric" data-k="${k}" data-so="paid" value="${z.paid ? vnd(z.paid) : ""}" placeholder="0"></label></div>
<div class="row" style="gap:6px;flex-wrap:wrap"><button type="button" class="btn g s" data-k="${k}" data-chua>Chưa trả</button><button type="button" class="btn g s" data-k="${k}" data-du>Trả đủ</button><div class="seg" style="margin:0">${[["cash", "Tiền mặt"], ["transfer", "Chuyển khoản"]].map(([v, l]) => `<button type="button" data-k="${k}" data-cach="${v}" class="${z.method === v ? "on" : ""}">${l}</button>`).join("")}</div></div>${sale ? '<div class="hint" data-kq="pt"></div>' : ""}<div class="hint" data-kq="${k}"></div></div>`;
    function kq() {
      if (B.sl.tu) { tinhHH(B.sl, L(), L() ? tinh(B, tienGoc(L())) : 0); for (const f of ["fee", "paid"]) { const i = $(`[data-k="sl"][data-so="${f}"]`, ov); if (i && document.activeElement !== i) i.value = B.sl[f] ? vnd(B.sl[f]) : ""; } }
      const pe = $("[data-kq=pt]", ov), pt = hhPt(B.sl); if (pe) pe.innerHTML = !pt ? "" : B.sl.tu ? `Tự tính ${ptT(pt)} tiền hàng khách phải trả${L() ? "" : ", ra số ở bước kiểm tra"}. Gõ số khác vào ô Tiền hoa hồng nếu muốn.` : `<button type="button" class="btn g s" data-theopt>Lấy theo ${ptT(pt)} tiền hàng</button>`;
      for (const k of ["vc", "sl"]) { const z = B[k], e = $(`[data-kq="${k}"]`, ov); if (e) e.innerHTML = !z.fee ? "" : z.paid > z.fee ? '<b style="color:var(--bad)">Số đã trả lớn hơn số tiền.</b>' : `Shop chịu, vào chi phí ${vnd(z.fee)} đ, không cộng vào tiền khách nợ. ` + (z.paid === z.fee ? "Đã trả đủ, trừ Tồn quỹ ngay." : `Còn nợ <b class="pos">${vnd(z.fee - z.paid)} đ</b>.`); }
      const g = L() ? tienGoc(L()) : 0, d = tinh(B, g), e = $("[data-kq=disc]", ov); if (e) e.innerHTML = !d && !B.pct ? "" : g > 0 ? (d >= g ? '<b style="color:var(--bad)">Tiền giảm phải nhỏ hơn tiền hàng.</b>' : `Tiền hàng ${vnd(g)} đ, giảm ${vnd(d)} đ, khách phải trả <b>${vnd(g - d)} đ</b>.`) : "Trừ vào tổng tiền hàng ở bước kiểm tra.";
    }
    function ve() {
      const K = kenhList(A().MV, A().BM); if (kenh && kenh !== "Xuất khác" && !K.includes(kenh)) K.push(kenh);
      ov.innerHTML = `<div class="kpbox kpkbb" role="dialog" aria-label="${TEN}"><h2>📂 ${TEN}</h2>
<h3>📣 Kênh bán</h3><div class="kpkbk">${K.map((x) => `<button type="button" data-kenh="${h(x)}" class="${x === kenh ? "on" : ""}" aria-pressed="${x === kenh}">${h(x)}</button>`).join("")}<button type="button" data-kenhmoi>+ Kênh khác</button></div>${them ? '<div class="row" style="gap:6px;margin-top:6px"><input class="in" id="kpkbm" maxlength="40" placeholder="Tên kênh, VD: Lazada" style="flex:1;min-width:0"><button type="button" class="btn s" data-kenhok>Thêm</button></div>' : ""}
${c.pick ? '<h3>🚚 Phí vận chuyển</h3><div class="hint">Đơn này làm từ phiếu sắp hàng: ghi ở ô Chi phí phát sinh, vận chuyển bên dưới.</div>' : `<label class="kpkbx"><input type="checkbox" data-k="vc" data-on${B.vc.on ? " checked" : ""}> 🚚 Phí vận chuyển</label>${B.vc.on ? nguoi("vc", B.vc) : ""}`}
<label class="kpkbx"><input type="checkbox" data-k="sl" data-on${B.sl.on ? " checked" : ""}> 🧑‍💼 Nhân viên sale (hoa hồng)</label>${B.sl.on ? nguoi("sl", B.sl, 1) : ""}
<h3>🏷 Chiết khấu, giảm giá cả đơn</h3>${gia ? `<div class="kpkb2"><label>Số tiền giảm<input class="in" inputmode="numeric" data-giam="d" value="${!B.pct && B.disc ? vnd(B.disc) : ""}" placeholder="0"></label><label>Hoặc giảm %<input class="in" inputmode="decimal" data-giam="p" value="${B.pct ? String(B.pct).replace(".", ",") : ""}" placeholder="0"></label></div>` : `<div class="hint">${B.disc ? `Đang giảm ${vnd(B.disc)} đ. ` : ""}Cần quyền sửa giá bán để đổi giảm giá.</div>`}<div class="hint" data-kq="disc"></div>
<div class="row kpkbf"><button type="button" class="btn" data-xong>Xong</button><button type="button" class="btn g" data-bo>Đóng, không đổi</button></div></div>`;
      kq(); if (them) $("#kpkbm", ov).focus();
    }
    const themKenh = () => { const t = $("#kpkbm", ov).value.replace(/\s+/g, " ").trim(); if (!t) return toast("Nhập tên kênh"); kenh = kenhList(A().MV, A().BM).find((x) => x.toLowerCase() === t.toLowerCase()) || t; them = false; ve(); };
    ov.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "kpkbm") { e.preventDefault(); themKenh(); } if (e.key === "Escape") ov.remove(); });
    ov.addEventListener("input", (e) => {
      e.stopPropagation(); const t = e.target, d = t.dataset;
      if (d.so) { const z = B[d.k], n = num(t.value); t.value = n ? vnd(n) : ""; z[d.so] = n; if (d.k === "sl" && d.so === "fee") z.tu = false; if (d.so === "paid") z.all = false; else if (z.all) { z.paid = n; $(`[data-k="${d.k}"][data-so="paid"]`, ov).value = t.value; } }
      if (d.giam === "d") { const n = num(t.value); t.value = n ? vnd(n) : ""; B.disc = n; B.pct = 0; $("[data-giam=p]", ov).value = ""; }
      if (d.giam === "p") { t.value = t.value.replace(/[^\d,.]/g, ""); const v = parseFloat(t.value.replace(",", ".")); B.pct = v > 0 && v < 100 ? Math.round(v * 100) / 100 : 0; B.disc = 0; $("[data-giam=d]", ov).value = ""; }
      kq();
    });
    ov.addEventListener("change", (e) => { e.stopPropagation(); const d = e.target.dataset; if ("on" in d) { B[d.k] = { ...(B[d.k].fee || B[d.k].tu ? B[d.k] : rong()), on: e.target.checked }; ve(); } });
    ov.addEventListener("click", async (e) => {
      e.stopPropagation(); if (e.target === ov) return ov.remove(); const b = e.target.closest("button"); if (!b) return; const d = b.dataset, z = B[d.k];
      if ("bo" in d) return ov.remove();
      if ("kenh" in d) { kenh = d.kenh; return ve(); } if ("kenhmoi" in d) { them = true; return ve(); } if ("kenhok" in d) return themKenh();
      if ("chua" in d) { z.paid = 0; z.all = false; return ve(); } if ("du" in d) { z.paid = z.fee; z.all = true; return ve(); } if (d.cach) { z.method = d.cach; return ve(); }
      if ("theopt" in d) { B.sl.tu = true; return ve(); }
      if ("nguoi" in d) { const id = await V().pick(z.car, d.k === "sl" ? "sale" : ""); if (id != null && ov.isConnected) { const cu = z.car; z.car = id; if (d.k === "sl" && (z.tu || !z.fee || (id !== cu && hhPt(z)))) { z.tu = hhPt(z) > 0; if (!z.tu) z.fee = z.paid = 0; } ve(); } return; }
      if (!("xong" in d)) return;
      const t = { ...o, kb: B }; if ("reason" in o) { t.reason = kenh === "Tại cửa hàng" ? "store" : "online"; B.kenh = kenh === "Tại cửa hàng" || kenh === "Online" ? "" : kenh; } else B.kenh = kenh === "Tại cửa hàng" ? "" : kenh;
      const m = bad(t, L()); if (m) return toast(m);
      // Khách đang trả đủ thì số trả đi theo tổng mới
      const T0 = L() ? tienGoc(L()) - giamDon(o, L()) : 0, du = T0 > 0 && (typeof o.paid === "string" ? num(o.paid) : +o.paid || 0) === Math.round(T0);
      Object.assign(o.kb, B); if ("reason" in o) o.reason = t.reason;
      if (du) { const T1 = Math.round(tienGoc(L()) - giamDon(o, L())); o.paid = typeof o.paid === "string" ? String(T1) : T1; }
      ov.remove(); c.ve();
    });
    document.body.append(ov); ve();
  }

  /* ---------- khách trả hàng ---------- */
  // Lần bán gần nhất của khách có mã này, giống cách app lấy giá trả
  function lanBan(o, code, color, size) {
    if (!o.partner) return null; let hit = null;
    for (const m of "br" in o ? A().BM : A().MV) {
      if (m.partner !== o.partner || m.type !== "out" || m.status === "deleted" || ("br" in o && m.br !== o.br)) continue;
      for (const l of m.lines || []) if (l.code === code) { if (l.color === color && (l.size || "") === (size || "")) return { m, l }; hit ||= { m, l }; }
    }
    return hit;
  }
  const giaSau = (l) => { const q = +l.qty || 0, g = tangOf(l); return q > g ? Math.round(((+l.unit || 0) * q) / (q - g)) : giaGoc(l); }; // giá sau giảm của một cái không phải hàng tặng
  const giaTra = (l) => (O?.o.type === "ret" && O.o.kb?.giam ? giaSau(l) : giaGoc(l)); // app gọi khi tự điền giá trả
  // Hoa hồng gợi ý: theo phần tiền hàng trả lại trên đơn bán gần nhất có sale
  function goiY(o, L) {
    const S = new Map(); for (const l of L) { const x = lanBan(o, l.code, l.color, l.size); if (x && +x.m.slf?.fee > 0) { const s = S.get(x.m) || { t: 0 }; s.t += ((+l.qty || 0) - tangOf(l)) * giaGoc(x.l); S.set(x.m, s); } }
    const [m, s] = [...S.entries()].sort((a, b) => (b[0].at || 0) - (a[0].at || 0))[0] || []; if (!m) return null;
    return { car: m.slf.car, mv: m.id, amount: Math.min(+m.slf.fee, Math.round((+m.slf.fee * s.t) / (tienGoc(m.lines) || 1))) };
  }
  // Chưa sửa tay thì số trừ đi theo hàng đang trả; bad() cũng gọi vì app tính nút Lưu trước khi vẽ khung
  function goiYTru(o, L) { const k = o.kb.tru, g = k.on && !k.tay && goiY(o, L); if (g) Object.assign(k, g); }
  function tra(o, L, ve) {
    const k = o.kb; if (o.type !== "ret" || !k) return ""; O = { o, L, ve };
    const D = L(), coGiam = D.some((l) => +lanBan(o, l.code, l.color, l.size)?.m.disc > 0), tangCu = [...new Set(D.filter((l) => !tangOf(l) && tangOf(lanBan(o, l.code, l.color, l.size)?.l)).map((l) => l.code))], coSale = V()?.cars(true, "sale").length || k.tru.on;
    goiYTru(o, D);
    const seg = (n, v, X) => `<div class="seg" style="margin:0">${X.map(([id, l]) => `<button type="button" data-kptra="${n}" data-v="${id}" data-nopin class="${v === id ? "on" : ""}">${l}</button>`).join("")}</div>`;
    return `${"br" in o ? nutTang(D) : ""}<div class="kpkbtra" id="kpkbtra">${tangCu.length ? `<div class="hint kpkbtc">Lần bán gần nhất có tặng ${h(tangCu.join(", "))}. Khách trả lại cái được tặng thì điền số cái đó vào Tặng để không hoàn tiền.</div>` : ""}${coGiam ? `<div><span>Hoàn theo</span>${seg("gia", k.giam ? "giam" : "goc", [["goc", "Giá gốc"], ["giam", "Giá sau giảm"]])}</div>` : ""}${coSale ? `<div><span>Hoa hồng sale</span>${seg("hh", k.tru.on ? "tru" : "giu", [["giu", "Giữ nguyên"], ["tru", "Trừ lại"]])}</div>${k.tru.on ? `<div><button type="button" class="btn g" data-kptra="ai" data-nopin>🧑‍💼 ${V().name(k.tru.car) ? h(V().name(k.tru.car)) + ' <span class="hint">· đổi</span>' : "Chọn nhân viên sale"}</button><input class="in" id="kptru" inputmode="numeric" value="${k.tru.amount ? vnd(k.tru.amount) : ""}" placeholder="Số tiền trừ" aria-label="Số hoa hồng trừ lại"></div><div class="hint">Trừ vào hoa hồng đang nợ, giảm chi phí ngày trả hàng. Đã trả hết hoa hồng thì thành trả trước, bù vào đơn sau.</div>` : ""}` : ""}${bad(o, D) ? `<b class="em">${h(bad(o, D))}</b>` : ""}</div>`;
  }
  document.addEventListener("input", (e) => {
    if (e.target.id !== "kptru" || !O) return; e.stopPropagation(); const n = num(e.target.value), t = O.o.kb.tru, doi = !n !== !t.amount; e.target.value = n ? vnd(n) : ""; Object.assign(t, { amount: n, tay: true });
    if (doi) { window.kpGiu(() => O.ve()); const i = $("#kptru"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } // từ trống sang có số (hoặc ngược lại): nút Lưu phải mở, khóa theo
  }, true);
  document.addEventListener("change", (e) => { if (e.target.id === "kptru") e.stopPropagation(); }, true);

  document.addEventListener("click", async (e) => {
    const b = e.target.closest?.("[data-kpkb],[data-kptra],[data-kpkbno]"); if (!b) return; e.stopPropagation(); e.preventDefault(); const d = b.dataset;
    if ("kpkbno" in d) return V().open(d.kpkbno, d.br);
    if (d.kpkb === "p") { P.reason = $("#preason").value; return mo({ o: P, ve: () => { $("#preason").value = P.reason; veP(); } }); }
    if ("kpkb" in d) return O && mo(O);
    const c = O, k = c?.o.kb; if (!k) return;
    if (d.kptra === "gia") {
      k.giam = d.v === "giam";
      if ("br" in c.o) { for (const l of c.L()) if (lanBan(c.o, l.code, l.color, l.size)) { delete c.o.pr[l.code]; for (const i in c.o.prc || {}) if (i.startsWith(l.code + "|")) delete c.o.prc[i]; } }
      else for (const r of c.L()) { const x = lanBan(c.o, r.code, r.color, r.size); if (x) { r.unit = giaTra(x.l); r.uTouched = false; } }
    } else if (d.kptra === "hh") { k.tru = { on: d.v === "tru", car: "", amount: 0, mv: "", tay: false }; }
    else { const id = await V().pick(k.tru.car, "sale"); if (id == null) return; Object.assign(k.tru, { car: id, tay: k.tru.amount > 0 }); }
    c.ve();
  }, true);

  /* ---------- hàng tặng, bớt phần lẻ (CR-085) ---------- */
  const thu = (o, l) => (+l.qty || 0) - (coTang(o) ? tangOf(l) : 0); // số cái có tính tiền
  const oTang = (o, r, i) => (!coTang(o) || (!R("s_price") && !tangOf(r)) ? "" : `<label class="kpqt">Tặng<input type="number" min="0" max="${+r.qty || 0}" inputmode="numeric" data-i="${i}" data-f="tang" value="${tangOf(r) || ""}" placeholder="0"${R("s_price") ? "" : " readonly"}></label>`);
  const nhan = (l) => (tangOf(l) ? ` <b class="kpqtn">(tặng ${tangOf(l)})</b>` : "");
  const nutTang = (L) => { const n = L.reduce((a, l) => a + tangOf(l), 0); return R("s_price") || n ? `<div class="kpkbt"><button type="button" class="btn g s" data-kptang data-nopin>🎁 Hàng tặng</button>${n ? `<span>Tặng ${n} cái, trừ ${vnd(tienTang(L))} đ</span>` : ""}</div>` : ""; };
  const kTang = (l) => l.code + "|" + l.color + "__" + (l.size || "");
  function moTang(c) {
    const L = c.L(), B = { ...(c.o.tg || {}) }, ov = document.createElement("div"); if (!L.length) return toast("Điền số lượng trước, rồi chọn cái nào tặng"); if (!R("s_price")) return toast("Bạn chưa được cấp quyền sửa giá bán nên không đổi hàng tặng được");
    ov.className = "kpov"; ov.id = "kpqtov";
    ov.innerHTML = `<div class="kpbox kpkbb" role="dialog" aria-label="Hàng tặng"><h2>🎁 Hàng tặng</h2><div class="hint">Điền số cái tặng trong số lượng của từng dòng. Cái tặng vẫn trừ kho, không tính tiền.</div>${L.map((l, i) => `<label class="kpqtr"><span><b>${h(l.code)}</b> ${h(l.color)} · ${h(l.size || "SL tổng")} · có ${l.qty} cái</span><input class="in" type="number" min="0" max="${l.qty}" inputmode="numeric" data-tg="${i}" value="${tangOf({ ...l, tang: B[kTang(l)] }) || ""}" placeholder="0"></label>`).join("")}<div class="row kpkbf"><button type="button" class="btn" data-xong>Xong</button><button type="button" class="btn g" data-bo>Đóng, không đổi</button></div></div>`;
    for (const t of ["input", "change"]) ov.addEventListener(t, (e) => e.stopPropagation());
    ov.addEventListener("keydown", (e) => { if (e.key === "Escape") ov.remove(); });
    ov.addEventListener("click", (e) => {
      e.stopPropagation(); if (e.target === ov || e.target.closest("[data-bo]")) return ov.remove(); if (!e.target.closest("[data-xong]")) return;
      for (const i of $$("[data-tg]", ov)) { const l = L[i.dataset.tg], n = +i.value || 0; if (n < 0 || !Number.isInteger(n) || n > l.qty) { i.focus(); return toast(`${l.code} ${l.color} ${l.size}: số tặng phải từ 0 đến ${l.qty}`); } B[kTang(l)] = n; }
      c.o.tg = Object.fromEntries(Object.entries(B).filter(([, n]) => n > 0)); ov.remove(); c.ve();
    });
    document.body.append(ov);
  }
  document.addEventListener("click", (e) => { if (!e.target.closest?.("[data-kptang]")) return; e.stopPropagation(); e.preventDefault(); if (O) moTang(O); }, true);
  // Khách lẻ trả thiếu phần lẻ: nút ghi phần thiếu thành giảm giá cả đơn. Cùng quyền với giảm giá.
  const botHut = (o, tot, paid) => { const x = Math.round(tot) - Math.round(+paid || 0); return o?.kb && ban(o) && !o.partner && R("s_price") && +paid > 0 && x > 0 ? x : 0; };
  const nutBot = (o, tot, paid) => { const x = botHut(o, tot, paid); return x ? `<button type="button" class="btn g s kpbot" data-kpbot="${x}" data-nopin>Bớt ${vnd(x)} đ cho khách, ghi vào Giảm giá</button>` : ""; };
  const bot = (o, L, x) => { o.kb.disc = Math.round(giamDon(o, L) + +x); o.kb.pct = 0; };
  document.addEventListener("click", (e) => { const b = e.target.closest?.("#sh [data-kpbot]"); if (!b || !O?.o.kb) return; e.stopPropagation(); e.preventDefault(); bot(O.o, O.L(), b.dataset.kpbot); O.ve(); }, true);

  /* ---------- in phiếu, xem phiếu ---------- */
  const goc = (m) => tienGoc(m.lines) + tienTang(m.lines), coTru = (m) => +m?.disc > 0 || (m?.lines || []).some((l) => tangOf(l));
  const tru = (m) => { const n = (m.lines || []).reduce((a, l) => a + tangOf(l), 0); return [["Tiền hàng", vnd(goc(m))], ...(n ? [[`Hàng tặng (${n} cái)`, "−" + vnd(tienTang(m.lines))]] : []), ...(+m.disc > 0 ? [["Giảm giá", "−" + vnd(m.disc)]] : [])]; };
  const dong = (m) => (coTru(m) ? tru(m).map(([a, b]) => `<span>${a}</span><b class="money">${b} đ</b>`).join("") : "");
  const dongC = (o, L) => { return giam(o, L) ? dong({ lines: L, disc: giamDon(o, L) }) : ""; };
  const dongTem = (m) => (coTru(m) ? tru(m).map(([a, b]) => `<div class="t-tln"><span>${a}</span><b>${b}</b></div>`).join("") : "");
  const dongTin = (m) => (coTru(m) ? tru(m).map(([a, b]) => `${a}: ${b.replace("−", "")} đ`) : []);
  // Phần nội bộ dưới phiếu, không in ra cho khách
  function noi(m) {
    const k = of(m), L = [];
    if (m.type === "out" && m.reason !== "other") { if (m.br) L.push("Kênh bán: " + kenhOf(m)); if (k.vc.on) L.push(`Phí vận chuyển: ${vnd(k.vc.fee)} đ${V()?.name(k.vc.car) ? " · " + V().name(k.vc.car) : ""}`); if (k.sl.on) L.push(`Hoa hồng sale: ${vnd(k.sl.fee)} đ · ${V()?.name(k.sl.car) || ""}`); }
    if (m.type === "ret" && k.tru.on) L.push(`Trừ hoa hồng sale: ${vnd(k.tru.amount)} đ · ${V()?.name(k.tru.car) || ""}`);
    return L.length ? `<div class="note nopdf kpkbnoi">${L.map(h).join("<br>")}<br><span class="hint">Phần này shop xem, không in lên phiếu của khách.</span></div>` : "";
  }

  /* ---------- báo cáo theo kênh, theo nhân viên sale ---------- */
  function bang(br, f, t) {
    if (!R("r_view")) return ""; const mo = !window.KPCHA || (KPCHA.pv.partners && KPCHA.pv.reports !== false), K = new Map(), S = new Map(), phi = {};
    for (const x of Object.values(raw("capital"))) if (live(x) && x.kind === "exp" && x.trip) phi[x.trip] = (phi[x.trip] || 0) + (+x.amount || 0);
    const them = (M, k, o) => { const r = M.get(k) || { don: 0, sp: 0, tien: 0, giam: 0, vc: 0, hh: 0 }; for (const i in o) r[i] += o[i]; M.set(k, r); };
    for (const m of br ? A().BM : A().MV) {
      if (m.status === "deleted" || (br && !br.includes(m.br)) || (m.at || 0) < f || (m.at || 0) > t) continue;
      if (m.type === "ret" && m.slr) them(S, m.slr.car, { hh: -(+m.slr.amount || 0) });
      if (!ban(m)) continue;
      const tien = (m.lines || []).reduce((a, l) => a + (+l.qty || 0) * (+l.unit || 0), 0), vc = phi[(br ? "bm-" : "mv-") + m.id] ?? (+m.vcf?.fee || 0), hh = phi["sl-" + m.id] ?? (+m.slf?.fee || 0), o = { don: 1, sp: (m.lines || []).reduce((a, l) => a + (+l.qty || 0), 0), tien, giam: +m.disc || 0, vc, hh };
      them(K, kenhOf(m), o); if (hh && m.slf?.car) them(S, m.slf.car, { don: 1, sp: o.sp, tien, hh });
    }
    if (!K.size && !S.size) return "";
    const ds = (M) => [...M.entries()].sort((a, b) => b[1].tien - a[1].tien || b[1].don - a[1].don), T = [...K.values()].reduce((a, r) => { for (const i in r) a[i] = (a[i] || 0) + r[i]; return a; }, {}), so = (v) => `<td class="r">${v ? vnd(v) : "–"}</td>`;
    const hang = (n, r, b) => `<tr><td>${b ? `<b>${n}</b>` : h(n)}</td><td class="r">${r.don}</td><td class="r">${r.sp}</td>${mo ? [r.tien, r.giam, r.vc, r.hh].map(so).join("") : ""}</tr>`;
    return `${K.size ? `<h3 style="margin:12px 0 6px">📣 Theo kênh bán</h3><div class="wrapx"><table class="inv-tb kpkbtb"><thead><tr><th>Kênh</th><th class="r">Đơn</th><th class="r">SP</th>${mo ? '<th class="r">Doanh thu</th><th class="r">Giảm giá</th><th class="r">Phí vận chuyển</th><th class="r">Hoa hồng</th>' : ""}</tr></thead><tbody>${ds(K).map(([n, r]) => hang(n, r)).join("")}${K.size > 1 ? hang("Tổng", T, 1) : ""}</tbody></table></div><div class="hint">Doanh thu đã trừ giảm giá, chưa trừ hàng khách trả lại.</div>` : ""}
${S.size && mo ? `<h3 style="margin:12px 0 6px">🧑‍💼 Theo nhân viên sale</h3><div class="wrapx"><table class="inv-tb kpkbtb"><thead><tr><th>Nhân viên sale</th><th class="r">Đơn</th><th class="r">SP</th><th class="r">Doanh thu</th><th class="r">Hoa hồng</th></tr></thead><tbody>${ds(S).map(([id, r]) => `<tr><td>${h(V()?.name(id) || "(đã xóa)")}</td><td class="r">${r.don}</td><td class="r">${r.sp}</td>${so(r.tien)}${so(r.hh)}</tr>`).join("")}</tbody></table></div>` : ""}
${br && br.length === 1 && !A().myBr?.() && (R("k_view") || R("i_view")) ? `<div class="row nopdf" style="gap:6px;margin-top:8px"><button type="button" class="btn g s" data-kpkbno="" data-br="${h(br[0])}">🚚 Nợ vận chuyển</button><button type="button" class="btn g s" data-kpkbno="sale" data-br="${h(br[0])}">🧑‍💼 Nợ nhân viên sale</button></div>` : ""}`;
  }
  function baoCao(f, t) {
    let w = $("#kpkbr"); const x = bang(null, f, t); if (!w) { const e = $("#rkp"); if (!e) return; w = document.createElement("div"); w.id = "kpkbr"; w.className = "card"; w.style.margin = "10px 0"; e.after(w); }
    w.hidden = !x; w.innerHTML = x;
  }

  const css = document.createElement("style"); css.textContent = `.kpkbn{white-space:normal;text-align:left}.kpkbt{display:flex;flex-wrap:wrap;gap:4px 10px;margin:6px 2px;font-size:14px;color:var(--mut)}.kpkbt .em,.kpkbtra .em{color:#c62828;font-size:13px;width:100%}
.kpkbb{max-width:520px;width:100%;max-height:90vh;overflow:auto}.kpkbb h2{margin:0;font-size:20px}.kpkbb h3{margin:14px 0 6px;font-size:16px}.kpkbk{display:flex;flex-wrap:wrap;gap:6px}.kpkbk button{min-height:44px;padding:6px 12px;border:1px solid var(--line);border-radius:8px;background:var(--card,#fff);color:var(--ink);font:inherit}.kpkbk .on{border-color:var(--ac);background:var(--acs);font-weight:700}
.kpkbx{display:flex;align-items:center;gap:8px;min-height:44px;margin-top:8px;font-weight:700;font-size:16px}.kpkbx input{width:20px;height:20px;flex:none}.kpkbc{display:grid;gap:8px}.kpkb2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kpkb2 label{font-size:14px;min-width:0}.kpkb2 input{width:100%;margin-top:4px}.kpkbf{gap:8px;margin-top:16px;position:sticky;bottom:0;background:var(--card,#fff);padding:8px 0}
.kpkbtra{display:grid;gap:8px;margin:10px 0}.kpkbtra>div:not(.hint){display:flex;flex-wrap:wrap;gap:8px;align-items:center}.kpkbtra>div>span:first-child{min-width:110px;font-weight:700}#kptru{width:150px}.kpqtr{display:flex;align-items:center;gap:10px;min-height:52px;border-bottom:1px solid var(--line)}.kpqtr span{flex:1;min-width:0}.kpqtr input{width:84px}.kpqtn{white-space:nowrap}.kpbot{white-space:normal;margin-top:6px}.kpkbnoi{max-width:560px;margin:10px auto 0}.kpkbtb td,.kpkbtb th{white-space:nowrap}`;
  document.head.append(css);

  window.kpKb = {
    thu, oTang, nhan, nutBot, bot, coTru, tru, tangB: (o, c, k) => o.tg?.[c + "|" + k] > 0 ? { tang: o.tg[c + "|" + k] } : {},
    of, giam, chia, put, bad, nut, veP, tra, giaTra, dong, dongC, dongTem, dongTin, noi, bang, baoCao, giaGoc,
    P: () => P.kb, xoa: () => { P.kb = of(null); veP(); }, lay: (k) => { if (k) { P.kb = { ...of(null), ...k }; veP(); } },
    ten: (m) => kenhOf(m), tenC: (o) => (ban(o) && o.kb ? kenhDang(o) : kenhOf(o)),
    tomC: (o, L) => { const X = o.kb && ban(o) ? tom(o, L).slice(1) : o.kb?.tru.on ? [`Trừ hoa hồng ${V()?.name(o.kb.tru.car) || ""} ${vnd(o.kb.tru.amount)} đ`] : []; return X.length ? `<br>${X.map(h).join(". ")}.` : ""; },
  };
})();
