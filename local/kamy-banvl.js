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
  const hang = (x) => (x.lines || []).map((l) => `${l.code} ${l.color || ""} ${A().fq(Math.round(l.qty * 1000) / 1000)} ${l.unit}`.replace(/\s+/g, " ")).join("; ");
  const dong = (x) => { const n = con(x.id); return `<div class="pr" data-bvd="${h(x.id)}" role="button" tabindex="0" style="cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">Bán vải, NVL</div><div class="sb">${A().when(x.at)} · ${h(hang(x))}${x.note ? "<br>" + h(x.note) : ""}</div></div><div style="text-align:right"><b class="money">${tien(x.amount)}</b><div class="sb ${n > 0 ? "pos" : ""}">${n > 0 ? "còn nợ " + tien(n) : "đã trả đủ"}</div></div></div>`; };
  const pdf = (x, i) => { const p = tra(x.id); return { tra: p, h: `<tr><td>${i + 1}</td><td>${A().when(x.at)}</td><td><b>Bán vải, NVL</b><br>${h(hang(x))}</td><td class="r"></td><td class="r">${vn(x.amount)}</td><td class="r">${p ? vn(p) : ""}</td></tr>` }; };
  const phieu = (x) => { const s = x.xr; if (!s) return ""; if (s.kind === "ret") return `<div class="inv-sum"><span>Trả lại nhà cung cấp</span><b>${h(s.supName || "")}</b><span>Trừ công nợ</span><b class="ibig">${tien(s.amount)}</b></div>`;
    const n = s.partner ? con(x.id) : 0; return `<div class="inv-sum"><span>Bán cho</span><b>${h((s.partner && A().PA[s.partner]?.name) || s.to || "")}</b><span>Tiền bán</span><b class="ibig">${tien(s.amount)}</b>${s.partner ? `<span>Trả ngay lúc bán</span><b>${tien(tra(x.id))}</b><span>Phiếu này còn nợ</span><b class="${n > 0 ? "pos" : ""}">${tien(n)}</b>` : ""}<span>Hình thức</span><b>${s.method === "transfer" ? "Chuyển khoản" : "Tiền mặt"}</b></div>`; };

  /* ---------- chọn khách, số trả ngay trong hai form bán ---------- */
  const O = { mx: ["#mxto", "#mxamt"], fx: ["#fxto", "#fxa"], sx: ["#kpsxto", "#kpsxa"] }, st = { mx: {}, fx: {}, sx: {} };
  const khach = () => { const dung = A().paInG("customer"); return Object.entries(A().PA).filter(([id, p]) => p && dung(id, p)).map(([id, p]) => ({ id, name: p.name || "", phone: p.phone || "" })); };
  const KH = "#kpbvmx,#kpbvfx,#kpbvsx"; let sua = null; // sua: phiếu đang sửa ở form Sửa tiền, khách
  function gan(p) {
    st[p] = {}; const i = $(O[p][0]); if (!i || $("#kpbv" + p)) return; i.placeholder = "Gõ tên khách để chọn hoặc tạo mới"; i.autocomplete = "off";
    i.insertAdjacentHTML("afterend", `<div id="kpbv${p}g" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"></div>`);
    $(O[p][1]).insertAdjacentHTML("afterend", `<div id="kpbv${p}"><label class="f" for="kpbv${p}t">Khách trả ngay</label><input class="in" id="kpbv${p}t" inputmode="numeric"><div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn g s" data-bvt="${p}:1">Trả đủ</button><button type="button" class="btn g s" data-bvt="${p}:0">Ghi nợ hết</button></div><div class="hint" id="kpbv${p}n" style="margin:4px 0 0"></div></div>`); upd(p);
  }
  const chon = (p) => { const t = $(O[p][0])?.value.trim() || ""; if (st[p].id && st[p].ten === t) return st[p].id; const k = t && khach().filter((x) => gon(x.name) === gon(t)); return k && k.length === 1 ? k[0].id : ""; }; // gõ đúng tên khách có sẵn thì coi như đã chọn
  const doc = (p) => { const a = so($(O[p][1])?.value), id = chon(p), t = st[p].tay ? so($(`#kpbv${p}t`)?.value) : a; return { a, id, t }; };
  function upd(p) {
    const w = $("#kpbv" + p), i = $(O[p][0]); if (!w || !i) return; const ban = !i.closest("[hidden]"); w.hidden = !ban; if (!ban) return;
    const { a, id, t } = doc(p), o = $(`#kpbv${p}t`), g = i.value.trim(), q = gon(g); if (!st[p].tay) o.value = a ? vn(a) : "";
    const L = id ? [] : khach().filter((x) => !q || gon(x.name).includes(q) || x.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "x")).slice(0, 6), no = id ? A().balance(id) - (p === "sx" && sua?.xr.partner === id ? (+sua.xr.amount || 0) - tra(sua.id) : 0) : 0; // đang sửa: không tính phần nợ của chính phiếu này
    const html = id ? `<span class="hint" style="margin:0">Khách: <b>${h(A().PA[id]?.name)}</b>${no > 0 ? ` · đang nợ ${tien(no)}` : no < 0 ? ` · shop nợ ${tien(-no)}` : ""}</span>` : L.map((x) => `<button type="button" class="chip" data-bvk="${p}:${h(x.id)}">${h(x.name)}${x.phone ? " · " + h(x.phone) : ""}</button>`).join("") + (g && A().themKhach ? `<button type="button" class="chip" data-bvm="${p}"><b>+ Tạo khách “${h(g)}”</b></button>` : ""), d = $(`#kpbv${p}g`); if (d.innerHTML !== html) d.innerHTML = html;
    $(`#kpbv${p}n`).innerHTML = t > a ? '<b class="pos">Số trả ngay lớn hơn tiền bán</b>' : a && t < a ? (id ? `Ghi nợ <b class="pos">${tien(a - t)}</b> · khách nợ tất cả <b>${tien(Math.max(0, no + a - t))}</b>` : '<b class="pos">Bán nợ thì phải chọn hoặc tạo khách</b>') : "";
  }
  const bad = (p) => { const { a, id, t } = doc(p); return t > a ? "Số khách trả ngay lớn hơn tiền bán" : t < a && !id ? "Bán nợ thì phải chọn khách, hoặc bấm Tạo khách" : ""; };
  const xr = (p) => { const { id, t } = doc(p); return id ? { partner: id, paid: t, to: A().PA[id]?.name || "" } : {}; };
  const hoi = (p) => { const { a, t } = doc(p); return `tiền bán <b>${tien(a)}</b>, ${t >= a ? "khách trả đủ" : `trả ngay <b>${tien(t)}</b>, ghi nợ <b>${tien(a - t)}</b>`}`; };
  const xong = (p) => { st[p] = {}; const i = $(O[p][0]); if (i) i.value = ""; setTimeout(() => upd(p), 0); };
  const thu = (x) => (x.xr.partner ? ` · bán ${tien(x.xr.amount)}${con(x.id) > 0 ? " · còn nợ " + tien(con(x.id)) : ""}` : ` · thu ${tien(x.xr.amount)}`);
  const ve = () => setTimeout(() => { upd("mx"); upd("fx"); upd("sx"); }, 0);
  document.addEventListener("input", (e) => { const m = /^kpbv(mx|fx|sx)t$/.exec(e.target.id || ""); if (m) { st[m[1]].tay = true; const v = e.target.value.trim(); e.target.value = v === "" ? "" : vn(so(v)); } if ($(KH)) ve(); }, true);
  document.addEventListener("change", () => $(KH) && ve(), true);
  document.addEventListener("click", async (e) => {
    if ($(KH)) ve(); const b = e.target.closest?.("[data-bvt],[data-bvk],[data-bvm]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const D = b.dataset;
    if (D.bvt) { const [p, x] = D.bvt.split(":"); st[p].tay = x === "0"; $(`#kpbv${p}t`).value = "0"; return upd(p); }
    if (D.bvk) { const i = D.bvk.indexOf(":"), p = D.bvk.slice(0, i), id = D.bvk.slice(i + 1), ten = A().PA[id]?.name || ""; st[p].id = id; st[p].ten = ten.trim(); $(O[p][0]).value = ten; return upd(p); }
    const p = D.bvm, ten = $(O[p][0]).value.trim().slice(0, 80); b.disabled = true; const id = await A().tao(ten); b.disabled = false; if (id) { st[p].id = id; st[p].ten = ten; } upd(p);
  }, true);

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
  const bvTom = (x) => ({ lines: (x.lines || []).map((l) => ({ code: A().MATS[l.mat]?.code || "?", unit: A().MATS[l.mat]?.unit || "", qty: +l.qty || 0, color: l.color })) });

  /* ---------- màn Mua bán vải, NVL ---------- */
  let M = { tab: "bc", loai: "", ai: null };
  const LOAI = [["", "Tất cả"], ["vai", "Vải"], ["nvl", "NVL"]], TAB = [["bc", "Báo cáo"], ["kh", "Khách hàng"], ["ncc", "Nhà cung cấp"]];
  const seg = (L, v, a) => `<div class="seg" style="margin:6px 0">${L.map(([k, t]) => `<button type="button" data-${a}="${k}" class="${k === v ? "on" : ""}" aria-pressed="${k === v}">${t}</button>`).join("")}</div>`;
  const dongPhieu = (x) => { const s = x.xr, L = (x.lines || []).map((l) => { const m = A().MATS[l.mat] || {}; return `${m.code || "?"} ${A().fq(Math.round(+l.qty * 1000) / 1000)} ${m.unit || ""}`; }).join("; "), n = s?.partner ? con(x.id) : 0;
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

  window.kpBv = { ds, co, cua: (pid) => cua(pid).map((x) => ({ ...x, tra: tra(x.id) })), no: (pid) => cua(pid).reduce((a, x) => a + (+x.amount || 0), 0), tong: (pid) => cua(pid).reduce((a, x) => a + (+x.amount || 0), 0), noMoi: (inR) => ds().reduce((a, x) => a + (inR(x.at) ? con(x.id) : 0), 0), chia: (by) => { for (const x of ds()) (by[x.partner + "|out"] ||= []).push({ m: x, raw: Math.max(0, Math.round(x.amount - tra(x.id))) }); }, dong, pdf, phieu, nut, sua: moSua, gan, bad, xr, hoi, xong, thu, mo };
  let cu = null; setInterval(() => { if (document.hidden || !A()) return; ds(); if (cu !== null && cu !== nho.k) A().ve(); cu = nho.k; }, 1500); // phiếu bán từ máy khác tới: vẽ lại danh sách khách
})();
