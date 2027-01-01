/*
 * Bán lại vải, NVL cho khách, công nợ gộp chung với hàng thành phẩm (CR-102). Luật ở banvl.mjs, server ghép vào đầu file.
 * Ở form bán vải, bán NVL: chọn hoặc tạo khách, ghi số trả ngay. Công nợ đọc từ nhóm msell (server ghi kèm phiếu, không giá vốn).
 * Màn "Mua bán vải, NVL": báo cáo, khách hàng, nhà cung cấp, không tính phần dùng cho sản xuất. Nối app qua window.KPBV, nhóm ban_vat_lieu.
 */
(function () {
  "use strict";
  const A = () => window.KPBV, $ = (s, r = document) => r.querySelector(s), h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const tien = (v) => A().money(v), so = (v) => +String(v ?? "").replace(/\D/g, "") || 0, vn = (v) => Math.round(v).toLocaleString("vi-VN"), gon = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();

  /* ---------- phiếu bán có khách ---------- */
  let nho = { k: "", L: [], P: {} }, het = false; // đọc lại một lần mỗi lượt vẽ; cùng nội dung thì giữ nguyên mảng để nơi khác so nhanh
  function ds() {
    if (het) return nho.L; het = true; setTimeout(() => { het = false; }, 0);
    const R = Object.entries(window.kpRaw?.("msell") || {}).filter(([, x]) => x?.partner), k = R.map(([i, x]) => [i, x.partner, x.amount, x.at, (x.lines || []).length].join()).join("|");
    if (k !== nho.k) { nho = { k, L: R.map(([id, x]) => ({ ...x, id })), P: {} }; for (const x of nho.L) (nho.P[x.partner] ||= []).push(x); }
    return nho.L;
  }
  const cua = (pid) => (ds(), nho.P[pid] || []), co = (id) => ds().some((x) => x.id === id), tra = (id) => (A().PY || []).reduce((a, y) => a + (y.mat === id ? +y.amount || 0 : 0), 0), con = (id) => A().slip()[id] || 0;
  const hang = (x) => (x.lines || []).map((l) => `${l.code} ${l.color || ""} ${banDong(l, `${A().fq(Math.round(l.qty * 1000) / 1000)} ${l.unit}`)}`.replace(/\s+/g, " ")).join("; ");
  const dong = (x) => { const n = con(x.id); return `<div class="pr" data-bvd="${h(x.id)}" role="button" tabindex="0" style="cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">Bán vải, NVL</div><div class="sb">${A().when(x.at)} · ${h(hang(x))}${x.note ? "<br>" + h(x.note) : ""}</div></div><div style="text-align:right"><b class="money">${tien(x.amount)}</b><div class="sb ${n > 0 ? "pos" : ""}">${n > 0 ? "còn nợ " + tien(n) : "đã trả đủ"}</div></div></div>`; };
  const pdf = (x, i) => { const p = tra(x.id); return { tra: p, h: `<tr><td>${i + 1}</td><td>${A().when(x.at)}</td><td><b>Bán vải, NVL</b><br>${h(hang(x))}</td><td class="r"></td><td class="r">${vn(x.amount)}</td><td class="r">${p ? vn(p) : ""}</td></tr>` }; };
  const phieu = (x) => { const s = x.xr; if (!s) return ""; if (s.kind === "ret") return `${bangGia(x)}<div class="inv-sum"><span>Trả lại nhà cung cấp</span><b>${h(s.supName || "")}</b><span>Trừ công nợ</span><b class="ibig">${tien(s.amount)}</b></div>`;
    const n = s.partner ? con(x.id) : 0; return `${bangGia(x)}<div class="inv-sum"><span>Bán cho</span><b>${h((s.partner && A().PA[s.partner]?.name) || s.to || "")}</b><span>Tiền bán</span><b class="ibig">${tien(s.amount)}</b>${s.partner ? `<span>Trả ngay lúc bán</span><b>${tien(tra(x.id))}</b><span>Phiếu này còn nợ</span><b class="${n > 0 ? "pos" : ""}">${tien(n)}</b>` : ""}<span>Hình thức</span><b>${s.method === "transfer" ? "Chuyển khoản" : "Tiền mặt"}</b></div>`; };

  /* ---------- chọn khách, số trả ngay trong hai form bán ---------- */
  const O = { mx: ["#mxto", "#mxamt"], fx: ["#fxto", "#fxa"], sx: ["#kpsxto", "#kpsxa"] }, st = { mx: {}, fx: {}, sx: {} };
  const khach = () => { const dung = A().paInG("customer"); return Object.entries(A().PA).filter(([id, p]) => p && dung(id, p)).map(([id, p]) => ({ id, name: p.name || "", phone: p.phone || "" })); };
  const KH = "#kpbvmx,#kpbvfx,#kpbvsx"; let sua = null; // sua: phiếu đang sửa ở form Sửa tiền, khách
  function gan(p) {
    st[p] = {}; if (p === "fx") ganVai(); const i = $(O[p][0]); if (!i || $("#kpbv" + p)) return; i.placeholder = "Gõ tên khách để chọn hoặc tạo mới"; i.autocomplete = "off";
    i.insertAdjacentHTML("afterend", `<div id="kpbv${p}g" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"></div>`);
    $(O[p][1]).insertAdjacentHTML("afterend", `<div id="kpbv${p}"><label class="f" for="kpbv${p}t">Khách trả ngay</label><input class="in" id="kpbv${p}t" inputmode="numeric"><div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn g s" data-bvt="${p}:1">Trả đủ</button><button type="button" class="btn g s" data-bvt="${p}:0">Ghi nợ hết</button></div><div class="hint" id="kpbv${p}n" style="margin:4px 0 0"></div></div>`); upd(p);
  }
  const chon = (p) => { const t = $(O[p][0])?.value.trim() || ""; if (st[p].id && st[p].ten === t) return st[p].id; const k = t && khach().filter((x) => gon(x.name) === gon(t)); return k && k.length === 1 ? k[0].id : ""; }; // gõ đúng tên khách có sẵn thì coi như đã chọn
  const doc = (p) => { const a = so($(O[p][1])?.value), id = chon(p), t = st[p].tay ? so($(`#kpbv${p}t`)?.value) : a; return { a, id, t }; };
  function upd(p) {
    const w = $("#kpbv" + p), i = $(O[p][0]); if (!w || !i) return; const ban = !i.closest("[hidden]"); w.hidden = !ban; if (!ban) return;
    const { a, id, t } = doc(p), o = $(`#kpbv${p}t`), g = i.value.trim(), q = gon(g); if (!st[p].tay) o.value = a ? vn(a) : "";
    const L = id ? [] : khach().filter((x) => !q || gon(x.name).includes(q) || x.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "x")).slice(0, 6), no = id ? A().balance(id) - (p === "sx" && sua?.xr.partner === id ? (+sua.xr.amount || 0) - tra(sua.id) : 0) : 0; // đang sửa: không tính phần nợ của chính phiếu này
    const html = id ? `<span class="hint" style="margin:0">Khách: <b>${h(A().PA[id]?.name)}</b>${no > 0 ? ` · đang nợ ${tien(no)}` : no < 0 ? ` · shop nợ ${tien(-no)}` : ""}</span>` : L.map((x) => `<button type="button" class="chip" data-bvk="${p}:${h(x.id)}">${h(x.name)}${x.phone ? " · " + h(x.phone) : ""}</button>`).join("") + (g && A().themKhach ? `<button type="button" class="chip" data-bvm="${p}"><b>+ Tạo khách “${h(g)}”</b></button><input class="in" id="kpbv${p}s" inputmode="tel" placeholder="Số điện thoại khách mới (không bắt buộc)" aria-label="Số điện thoại khách mới" style="flex:1 1 100%;min-width:0">` : ""), d = $(`#kpbv${p}g`); if (d.kpH !== html) { const s = $(`#kpbv${p}s`)?.value || ""; d.kpH = html; d.innerHTML = html; if (s && $(`#kpbv${p}s`)) $(`#kpbv${p}s`).value = s; }
    $(`#kpbv${p}n`).innerHTML = t > a ? '<b class="pos">Số trả ngay lớn hơn tiền bán</b>' : a && t < a ? (id ? `Ghi nợ <b class="pos">${tien(a - t)}</b> · khách nợ tất cả <b>${tien(Math.max(0, no + a - t))}</b>` : '<b class="pos">Bán nợ thì phải chọn hoặc tạo khách</b>') : "";
  }
  const bad = (p) => { const { a, id, t } = doc(p); return t > a ? "Số khách trả ngay lớn hơn tiền bán" : t < a && !id ? "Bán nợ thì phải chọn khách, hoặc bấm Tạo khách" : ""; };
  const xr = (p) => { const { id, t } = doc(p); return id ? { partner: id, paid: t, to: A().PA[id]?.name || "" } : {}; };
  const hoi = (p) => { const { a, t } = doc(p); return `tiền bán <b>${tien(a)}</b>, ${t >= a ? "khách trả đủ" : `trả ngay <b>${tien(t)}</b>, ghi nợ <b>${tien(a - t)}</b>`}`; };
  const xong = (p) => { st[p] = {}; const i = $(O[p][0]); if (i) i.value = ""; if (p === "fx" && $("#fxp")) { $("#fxp").value = ""; delete $("#fxu").dataset.tay; V = null; } setTimeout(() => upd(p), 0); };
  const thu = (x) => (x.xr.partner ? ` · bán ${tien(x.xr.amount)}${con(x.id) > 0 ? " · còn nợ " + tien(con(x.id)) : ""}` : ` · thu ${tien(x.xr.amount)}`);
  const ve = () => setTimeout(() => { upd("mx"); upd("fx"); upd("sx"); }, 0);
  document.addEventListener("input", (e) => { const m = /^kpbv(mx|fx|sx)t$/.exec(e.target.id || ""); if (m) { st[m[1]].tay = true; const v = e.target.value.trim(); e.target.value = v === "" ? "" : vn(so(v)); } if ($(KH)) ve(); }, true);
  document.addEventListener("change", () => $(KH) && ve(), true);
  document.addEventListener("click", async (e) => {
    if ($(KH)) ve(); const b = e.target.closest?.("[data-bvt],[data-bvk],[data-bvm]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const D = b.dataset;
    if (D.bvt) { const [p, x] = D.bvt.split(":"); st[p].tay = x === "0"; $(`#kpbv${p}t`).value = "0"; return upd(p); }
    if (D.bvk) { const i = D.bvk.indexOf(":"), p = D.bvk.slice(0, i), id = D.bvk.slice(i + 1), ten = A().PA[id]?.name || ""; st[p].id = id; st[p].ten = ten.trim(); $(O[p][0]).value = ten; return upd(p); }
    const p = D.bvm, ten = $(O[p][0]).value.trim().slice(0, 80); b.disabled = true; const id = await A().tao(ten, ($(`#kpbv${p}s`)?.value || "").trim().slice(0, 20)); b.disabled = false; if (id) { st[p].id = id; st[p].ten = ten; } upd(p);
  }, true);

  /* ---------- đơn vị, đơn giá lúc bán, trả, xuất dùng (CR-111) ----------
   * Dòng NVL: qty là số gõ theo đơn vị u ("b" đơn vị mua, "d" đơn vị dùng, "x" đơn vị khác: un tên, up = mấy đơn vị dùng), gb là đơn giá theo đơn vị đó.
   * Lưu: qty theo đơn vị dùng, price là giá vốn như cũ; thêm sq, su, sp (số lượng, đơn vị, đơn giá lúc bán), chỉ để xem. */
  let LN = [], opt = null, inf = null, dg = true, V = null;
  const YD = 0.9144, r6 = (v) => Math.round(v * 1e6) / 1e6, cach = () => $("#mxk .on")?.dataset.mxk || "use", coGia = () => cach() !== "use", dungGia = () => coGia() && dg;
  const mat = (l) => A().MATS[l.mat], cv = (l) => (mat(l) ? A().cvOf(mat(l)) : null), dv = (l) => (l.u === "b" && cv(l) ? "b" : l.u === "x" ? "x" : "d");
  const hs = (l) => (dv(l) === "b" ? cv(l).per : dv(l) === "x" ? A().qtyIn(l.up) : 1), tenDv = (l) => (dv(l) === "b" ? cv(l).bu : dv(l) === "x" ? String(l.un || "").trim() : mat(l)?.unit || "");
  const sl = (l) => r6(A().qtyIn(l.qty) * hs(l)), gia = (l) => (dungGia() ? so(l.gb) : 0), vonD = (l) => sl(l) * (+mat(l)?.price || 0), macDinh = (l) => { l.u = coGia() && cv(l) ? "b" : "d"; };
  const von = () => Math.round(LN.reduce((a, l) => a + vonD(l), 0)), tienNvl = () => Math.round(LN.reduce((a, l) => a + (gia(l) ? A().qtyIn(l.qty) * gia(l) : vonD(l)), 0));
  const moD = (l) => { const c = l.cu; if (!c) return { u: "d" }; if (!(c.sq > 0)) return { u: "d" }; const m = A().MATS[c.mat], k = c.qty / c.sq, b = m && A().cvOf(m), g = c.sp ? { gb: vn(c.sp), gb0: c.sp } : {}; return b && b.bu === c.su && Math.abs(k - b.per) < 1e-6 ? { u: "b", ...g } : m?.unit === c.su && Math.abs(k - 1) < 1e-6 ? { u: "d", ...g } : { u: "x", un: c.su, up: String(r6(k)).replace(".", ","), ...g }; };
  const tt = (l) => { const q = A().qtyIn(l.qty); if (!mat(l) || !q) return ""; const k = hs(l), g = gia(l); return (dv(l) !== "d" && k ? ` · ${A().fq(q)} ${h(tenDv(l))} = <b>${A().fq(sl(l))} ${h(mat(l).unit || "")}</b>` : "") + (g ? ` · thành tiền <b>${tien(q * g)}</b>` : coGia() && dg ? " · chưa nhập đơn giá, đang lấy giá vốn" : ""); };
  function veD(L, o, i) {
    if (L) { if (L !== LN) dg = true; LN = L; opt = o; inf = i; } const w = $("#mml"); if (!w || !opt) return; const g = dungGia();
    const o1 = (v, n, l) => `<option value="${v}"${dv(l) === v ? " selected" : ""}>${h(n)}</option>`;
    w.innerHTML = (coGia() ? `<label class="kpdg"><input type="checkbox" data-bvdg${dg ? " checked" : ""}> Nhập đơn giá từng dòng, tự cộng tiền</label>` : "") + LN.map((l, n) => { const c = cv(l), t = tenDv(l), a = `class="in" data-li="${n}"`, ten = h(mat(l)?.code || "dòng " + (n + 1));
      return `<div class="bl kpb${g ? " g" : ""}"><select ${a} data-f="mat" aria-label="Nguyên vật liệu">${opt(l.mat)}</select><button class="ib" data-lrm="${n}" aria-label="Bỏ dòng">✕</button><input ${a} data-f="qty" inputmode="decimal" placeholder="Số lượng" aria-label="Số lượng ${ten}" value="${h(l.qty)}"><select ${a} data-f="u" aria-label="Đơn vị ${ten}">${c ? o1("b", c.bu, l) : ""}${o1("d", mat(l)?.unit || "đơn vị", l)}${o1("x", "Khác…", l)}</select>${g ? `<input ${a} data-f="gb" inputmode="numeric" placeholder="Giá${t ? "/" + h(t) : ""}" aria-label="Đơn giá ${ten}" value="${h(l.gb || "")}">` : ""}</div>${dv(l) === "x" ? `<div class="kpbx"><input ${a} data-f="un" placeholder="Tên đơn vị (bó, tá…)" aria-label="Tên đơn vị" maxlength="20" value="${h(l.un || "")}"><span>=</span><input ${a} data-f="up" inputmode="decimal" placeholder="mấy" aria-label="Quy đổi" value="${h(l.up || "")}"><span>${h(mat(l)?.unit || "đơn vị dùng")}</span></div>` : ""}<div class="hint mmi" data-mi="${n}" style="margin:-2px 0 8px">${inf(l)}</div>`; }).join("");
  }
  // Một ô vừa đổi: trả true nếu phải vẽ lại dòng. cu: giá trị trước khi đổi
  function go(t, l, cu, e) {
    const f = t.dataset.f; if (f === "gb") { const v = so(t.value); l.gb = t.value = v ? vn(v) : ""; l.gb0 = v; return false; }
    if (f === "mat") { if (cu !== t.value) { macDinh(l); l.gb = ""; l.gb0 = 0; } return false; }
    if (f === "u") { if (cu === t.value) return e.type === "change"; l.ud = 1; const k0 = hs({ ...l, u: cu }), k1 = hs(l); if (l.gb0 && k0 > 0 && k1 > 0) { l.gb0 = (l.gb0 * k1) / k0; l.gb = vn(l.gb0); } return true; }
    return f === "un" && e.type === "change" && dungGia() ? true : false;
  }
  const doi = () => { const b = $("#mmp")?.closest(".note"); if (b) b.hidden = coGia(); for (const l of LN) if (!l.ud && !A().qtyIn(l.qty)) macDinh(l); veD(); };
  const loi = (L = LN) => { const x = L.find((l) => l.mat && A().qtyIn(l.qty) > 0 && dv(l) === "x" && !(hs(l) > 0 && tenDv(l))); return x ? `${mat(x)?.code || ""}: nhập tên đơn vị và 1 đơn vị đó bằng mấy ${mat(x)?.unit || "đơn vị dùng"}` : ""; };
  const ghi = (l) => { const g = gia(l) || (!$("#mxk") && l.cu?.sp ? so(l.gb) : 0); return dv(l) === "d" && !g ? {} : { sq: A().qtyIn(l.qty), su: tenDv(l), ...(g ? { sp: g } : {}) }; };

  // Bán, trả vải: đơn giá theo yard, mét hoặc cây; số mét trừ kho vẫn là số ở từng cây
  const DVV = { m: "mét", y: "yard", c: "cây" };
  function ganVai() { const n = $("#fxal"); if (!n || $("#fxp")) return; V = null; n.insertAdjacentHTML("beforebegin", `<label class="f" for="fxp">Đơn giá (để trống thì nhập tổng tiền)</label><div class="row" style="gap:6px;flex-wrap:nowrap"><input class="in" id="fxp" inputmode="numeric" placeholder="0" style="flex:1;min-width:0"><select class="in" id="fxu" aria-label="Đơn vị tính giá" style="flex:none;width:auto;min-width:104px">${Object.entries(DVV).map(([k, t]) => `<option value="${k}">mỗi ${t}</option>`).join("")}</select></div><div class="hint" id="fxpn" style="margin:4px 0 0"></div>`); }
  function vai(pick, RS, c) {
    ganVai(); const o = $("#fxp"), u = $("#fxu"); if (!o) return c; const ks = Object.keys(pick).filter((k) => +pick[k] > 0), R = ks.map((k) => RS.find((r) => r.key === k));
    if (!u.dataset.tay && R[0]) u.value = R[0].unit === "y" ? "y" : "m"; const m = ks.reduce((a, k) => a + +pick[k], 0), q = Math.round((u.value === "c" ? ks.length : u.value === "y" ? ks.reduce((a, k, i) => a + +pick[k] / (R[i]?.unit === "y" && R[i].k > 0 ? R[i].k : YD), 0) : m) * 100) / 100, g = so(o.value);
    V = g && q ? { sq: q, su: DVV[u.value], sp: g } : null; $("#fxpn").innerHTML = V ? `${A().fq(q)} ${V.su} × ${tien(g)} = <b>${tien(q * g)}</b>` : ""; return V ? Math.round(q * g) : c;
  }
  document.addEventListener("input", (e) => { const t = e.target; if (t.id === "fxp") { const v = so(t.value); t.value = v ? vn(v) : ""; } if (t.id === "fxu") t.dataset.tay = 1; }, true);
  document.addEventListener("change", (e) => { if (e.target.dataset?.bvdg == null) return; dg = e.target.checked; veD(); }, true);
  document.head.insertAdjacentHTML("beforeend", "<style>#sh .bl.kpb{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 44px;margin-bottom:6px}#sh .bl.kpb.g{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr) 44px}#sh .kpb>[data-f=mat]{grid-column:1/-2}#sh .kpb>.ib{width:44px;height:44px}#sh .kpb:not(.g)>[data-f=u]{grid-column:2/-1}#sh .kpb.g>[data-f=gb]{grid-column:3/-1}.kpbx{display:grid;grid-template-columns:minmax(0,1.6fr) auto minmax(0,1fr) auto;gap:6px;align-items:center;margin-bottom:6px}.kpbx .in{min-width:0;width:100%}.kpdg{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer}.kpdg input{width:22px;height:22px;flex:none}</style>");
  const banDong = (l, t) => (l.sq > 0 && l.su ? `${A().fq(l.sq)} ${l.su}${l.sp ? ` × ${tien(l.sp)}` : ""}` : t);
  const bangGia = (x) => { const L = (x.lines || []).filter((l) => l.sq > 0 && l.sp > 0); if (!L.length) return ""; const t = L.reduce((a, l) => a + l.sq * l.sp, 0), d = L.length === x.lines.length ? Math.round(x.xr.amount - t) : 0; return L.map((l) => `<div class="inv-n">${h(A().MATS[l.mat]?.code || "")}: ${A().fq(l.sq)} ${h(l.su)} × ${tien(l.sp)}/${h(l.su)} = <b>${tien(l.sq * l.sp)}</b></div>`).join("") + (Math.abs(d) >= 1 ? `<div class="inv-n">${d > 0 ? "Thêm" : "Bớt"} so với đơn giá: <b>${tien(Math.abs(d))}</b></div>` : ""); };

  /* ---------- sửa tiền, đổi khách trên phiếu đã lưu (CR-106): vải, NVL và tồn kho giữ nguyên ---------- */
  const nut = (x) => (x.xr?.kind === "sell" && A().R("f_edit") ? '<button class="btn" data-bvsua data-nopin>Sửa tiền, đổi khách</button>' : "");
  function moSua(x) {
    const a = A(), s = x.xr, v = (x.lines || []).reduce((c, l) => c + (+l.qty || 0) * (+l.price || 0), 0), t0 = s.partner ? tra(x.id) : +s.amount || 0; sua = x; let pp = s.method === "transfer" ? "transfer" : "cash";
    a.sheet(`<h2 style="margin:0 0 4px">Sửa tiền, đổi khách</h2><p class="hint" style="margin:0 0 6px">${h(hang(bvTom(x)))}. Số lượng, tồn kho giữ nguyên. Giá vốn ${tien(v)}.</p>
<label class="f" for="kpsxto">Bán cho</label><input class="in" id="kpsxto"><label class="f" for="kpsxa">Tiền bán</label><input class="in" id="kpsxa" inputmode="numeric" value="${vn(+s.amount || 0)}">
<label class="f">Hình thức</label><div class="seg" id="kpsxm">${[["cash", "Tiền mặt"], ["transfer", "Chuyển khoản"]].map(([k, n]) => `<button type="button" data-sxm="${k}" class="${pp === k ? "on" : ""}">${n}</button>`).join("")}</div>
<div class="row" style="margin-top:14px"><button class="btn" data-sxok>Lưu thay đổi</button><button class="btn g" data-x>Hủy</button></div>`);
    gan("sx"); const ten = (s.partner && a.PA[s.partner]?.name) || s.to || ""; $("#kpsxto").value = ten; st.sx = { tay: true, ...(s.partner ? { id: s.partner, ten: ten.trim() } : {}) }; $("#kpbvsxt").value = vn(t0); upd("sx");
    $("#kpsxa").oninput = (e) => { const n = so(e.target.value); e.target.value = n ? vn(n) : ""; };
    $("#sh").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; const D = b.dataset;
      if ("x" in D) return a.invDoc("m", x.id);
      if (D.sxm) { pp = D.sxm; return b.parentElement.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === b)); }
      if (!("sxok" in D)) return;
      const { a: am, id, t } = doc("sx"), to = $("#kpsxto").value.trim(), loi = !to ? "Nhập tên người mua" : !(am > 0) ? "Nhập số tiền bán" : bad("sx"); if (loi) return a.toast(loi, 6000);
      const m = { ...s, to: id ? a.PA[id]?.name || to : to, amount: am, method: pp }; if (id) { m.partner = id; m.paid = t; } else { delete m.partner; delete m.paid; }
      b.disabled = true; if (await a.luuXr(x.id, m)) { a.toast("Đã sửa phiếu"); a.invDoc("m", x.id); } else b.disabled = false;
    };
  }
  const bvTom = (x) => ({ lines: (x.lines || []).map((l) => ({ code: A().MATS[l.mat]?.code || "?", unit: A().MATS[l.mat]?.unit || "", qty: +l.qty || 0, color: l.color, sq: l.sq, su: l.su, sp: l.sp })) });

  /* ---------- màn Mua bán vải, NVL ---------- */
  let M = { tab: "bc", loai: "", ai: null };
  const LOAI = [["", "Tất cả"], ["vai", "Vải"], ["nvl", "NVL"]], TAB = [["bc", "Báo cáo"], ["kh", "Khách hàng"], ["ncc", "Nhà cung cấp"]];
  const seg = (L, v, a) => `<div class="seg" style="margin:6px 0">${L.map(([k, t]) => `<button type="button" data-${a}="${k}" class="${k === v ? "on" : ""}" aria-pressed="${k === v}">${t}</button>`).join("")}</div>`;
  const dongPhieu = (x) => { const s = x.xr, L = (x.lines || []).map((l) => { const m = A().MATS[l.mat] || {}; return `${m.code || "?"} ${banDong(l, `${A().fq(Math.round(+l.qty * 1000) / 1000)} ${m.unit || ""}`)}`; }).join("; "), n = s?.partner ? con(x.id) : 0;
    return `<div class="pr" data-bvd="${h(x.id)}" role="button" tabindex="0" style="cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${s ? (s.kind === "ret" ? "Trả lại nhà cung cấp" : "Bán ra") : "Mua vào"}</div><div class="sb">${A().when(x.at)} · ${h(L)}</div></div><div style="text-align:right"><b class="money">${tien(s ? s.amount : A().mvAmt(x))}</b>${n > 0 ? `<div class="sb pos">còn nợ ${tien(n)}</div>` : ""}</div></div>`; };
  function mo(o) {
    const a = A(); if (!a.R("i_view")) return a.toast("Bạn chưa được cấp quyền xem vải, NVL"); M = { ...M, ...(o || {}) }; a.nav(mo); a.cb("bv", () => mo());
    const [f, t] = a.rng("bv"), R = bvBaoCao({ MMV: a.MMV, MATS: a.MATS, amt: a.mvAmt, no: a.slip(), khach: (i) => a.PA[i]?.name || "", ncc: (x) => [x.supId || "", (x.supId && a.MSUP[x.supId]?.name) || x.supplier || x.supName || ""] }, f, t, M.loai);
    const o1 = (v, n, c = "") => `<div><b class="money ${c}">${tien(v)}</b><span>${n}</span></div>`, khoa = (r) => (r.id ? "i" + r.id : "t" + r.ten);
    const nguoi = (L, k) => L.map((r) => { const no = k === "kh" ? r.no : r.id ? Math.max(0, a.supStat(r.id).owe) : 0; return `<div class="pr" data-bvn="${h(khoa(r))}" role="button" tabindex="0" style="cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${h(r.ten)}</div><div class="sb">${r.n} lần${k === "ncc" && r.tra ? " · trả lại " + tien(r.tra) : ""}</div></div><div style="text-align:right"><b class="money">${tien(k === "kh" ? r.tien : r.mua)}</b><div class="sb ${no > 0 ? "pos" : ""}">${no > 0 ? (k === "kh" ? "còn nợ " : "shop còn nợ ") + tien(no) : ""}</div></div></div>`; }).join("") || '<div class="hint">Chưa có giao dịch trong khoảng này.</div>';
    const L = M.tab === "kh" ? R.KH : R.NCC, ai = M.ai && L.find((r) => khoa(r) === M.ai);
    const than = M.tab === "bc" ? `<div class="kp">${o1(R.ban, `đã bán (${R.nBan} phiếu)`)}${o1(R.von, "giá vốn hàng bán")}${o1(R.lai, R.lai < 0 ? "lỗ" : "lãi", R.lai < 0 ? "pos" : "neg")}${o1(R.thu, "khách đã trả")}${o1(R.no, "khách còn nợ", R.no > 0 ? "pos" : "")}${o1(R.mua, "đã mua vào")}${o1(R.tra, "trả lại nhà cung cấp")}</div><h3>Giao dịch</h3>${[...R.KH, ...R.NCC].flatMap((r) => r.P).sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, 200).map(dongPhieu).join("") || '<div class="hint">Chưa có giao dịch trong khoảng này.</div>'}`
      : ai ? `<div class="row" style="align-items:center;gap:8px;margin:8px 0"><button type="button" class="btn g s" data-bvn="">‹ Danh sách</button><h3 style="margin:0">${h(ai.ten)}</h3></div>${ai.id ? `<button type="button" class="btn g s" data-bvso="${h(ai.id)}">${M.tab === "kh" ? "Mở sổ công nợ chung, thu tiền" : "Mở sổ công nợ, trả tiền"}</button>` : ""}<div style="margin-top:8px">${ai.P.slice().sort((x, y) => (y.at || 0) - (x.at || 0)).map(dongPhieu).join("")}</div>` : nguoi(L, M.tab);
    a.sheet(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Mua bán vải, NVL</h2><button class="btn g" data-x>Đóng</button></div><p class="hint" style="margin:2px 0 0">Chỉ hàng mua vào và bán ra, không tính phần dùng cho sản xuất.</p>${seg(TAB, M.tab, "bvtab")}${seg(LOAI, M.loai, "bvl")}${a.dateCtl("bv")}<div id="kpbvm">${than}</div>`);
    a.pdfBtn("Mua ban vai NVL", () => $("#kpbvm").innerHTML, "Mua bán vải, NVL");
    $("#sh").onclick = (e) => { const b = e.target.closest("[data-x],[data-bvtab],[data-bvl],[data-bvn],[data-bvso],[data-bvd]"); if (!b) return; const D = b.dataset;
      if ("x" in D) return a.close(); if (D.bvtab) return mo({ tab: D.bvtab, ai: null }); if (D.bvl != null) return mo({ loai: D.bvl, ai: null }); if (D.bvn != null) return mo({ ai: D.bvn || null }); if (D.bvso) return M.tab === "kh" ? a.openPartner(D.bvso) : a.moNcc(D.bvso); };
  }
  // Bấm vào dòng bán vải, NVL ở bất cứ đâu (sổ khách, màn này): mở phiếu
  const moPhieu = (e) => { const b = e.target.closest?.("[data-bvd]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const a = A(); a.R("i_view") && a.MMV.some((x) => x.id === b.dataset.bvd) ? a.invDoc("m", b.dataset.bvd) : a.toast("Bạn chưa được cấp quyền xem phiếu vải, NVL"); };
  document.addEventListener("click", moPhieu, true); document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-bvd]")) moPhieu(e); }, true);
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-bvmo]")) { e.preventDefault(); e.stopPropagation(); mo({ tab: "bc", ai: null, loai: e.target.closest("[data-bvmo]").dataset.bvmo }); } }, true);

  window.kpBv = { ds, co, cua: (pid) => cua(pid).map((x) => ({ ...x, tra: tra(x.id) })), no: (pid) => cua(pid).reduce((a, x) => a + (+x.amount || 0), 0), tong: (pid) => cua(pid).reduce((a, x) => a + (+x.amount || 0), 0), noMoi: (inR) => ds().reduce((a, x) => a + (inR(x.at) ? con(x.id) : 0), 0), chia: (by) => { for (const x of ds()) (by[x.partner + "|out"] ||= []).push({ m: x, raw: Math.max(0, Math.round(x.amount - tra(x.id))) }); }, ve: veD, go, moD, hs, sl, tt, ghi, loi, von, doi, tien: tienNvl, vai, vaiGhi: () => V || {}, dong, pdf, phieu, nut, sua: moSua, gan, bad, xr, hoi, xong, thu, mo };
  let cu = null; setInterval(() => { if (document.hidden || !A()) return; ds(); if (cu !== null && cu !== nho.k) A().ve(); cu = nho.k; }, 1500); // phiếu bán từ máy khác tới: vẽ lại danh sách khách
})();
