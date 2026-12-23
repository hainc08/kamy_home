/*
 * Giá bán (CR-008). Server ghép local/giaban.mjs vào trước file này (salePrice, branchPrice, tierPrice, isWholesale).
 * - Phần A: tạo mã mới xong hỏi "tạo mã mới tiếp?" (app gọi again, snap, fill qua nhóm tao_ma_tiep ở server.mjs).
 * - Phần B: giá tự điền theo lần bán gần nhất cho đúng khách, tại đúng nơi (app gọi unit trong defUnit, bsDefPrice);
 *   dòng nguồn giá dưới ô giá (hint), bấm để dùng giá hiện tại.
 * - Phần D: thẻ mã hàng có mục Giá bán: giá lẻ, giá buôn của cửa hàng chính và từng chi nhánh; chi nhánh đặt giá riêng (nhóm bprice).
 *   Thẻ khách có Loại khách (lẻ, buôn), đổi được nhiều khách cùng lúc. Đổi giá, đổi loại khách cần mật mã và lý do.
 */
(function () {
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { return f(); } catch { return d; } };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toast = (m, t) => g(() => A().toast(m, t));
  const raw = (c) => (window.kpRaw && window.kpRaw(c)) || {};
  const boss = () => !!(window.kpBoss ? window.kpBoss() : g(() => A().isOwn, false));
  const R = (k) => !!g(() => A().R(k), false);
  const vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const num = (s) => +String(s ?? "").replace(/[^\d]/g, "") || 0;
  const day = (t) => (t ? new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
  const brs = () => Object.entries(g(() => A().BRS, {}) || {}).filter(([, b]) => b && b.status !== "deleted").map(([id, b]) => ({ id, name: b.name || id }));
  const brName = (id) => g(() => A().BRS[id]?.name, "") || id;
  const ctx = () => ({ P: g(() => A().P, {}), MV: g(() => A().MV, []), BM: g(() => A().BM, []), PA: g(() => A().PA, {}), BP: raw("bprice") });
  const pin = async (what) => !window.kpPinGate || (await window.kpPinGate(what));
  const err = (er) => er?.message || "mất mạng, thử lại";

  /* ---------- Phần B: giá tự điền và dòng nguồn giá ---------- */
  function unit(o) { const r = g(() => salePrice({ ...ctx(), ...o }), null); return r ? r.unit : null; }
  const tierLabel = (t, br) => (t.kind === "w" ? "Giá buôn" : "Giá lẻ") + (br && t.own ? " chi nhánh" : "");
  function hint(o) {
    if (o.type !== "out" || !o.code || !o.partner) return "";
    const r = g(() => salePrice({ ...ctx(), ...o }), null); if (!r) return "";
    const lab = tierLabel(r.tier, o.br), use = (v) => `<button type="button" class="btn g s" data-kpgu="${esc(o.at)}|${v}" style="padding:1px 8px;min-height:0">${vnd(v)}</button>`;
    let h;
    if (r.last) {
      h = `Giá bán cho khách này ngày ${day(r.last.at)}: ${vnd(r.last.unit)}.`;
      if (r.changed) h = `<span style="color:#c2410c;font-weight:600">${h} ${lab} đã đổi thành ${vnd(r.tier.price)} ngày ${day(r.tier.at)}.</span> Dùng giá mới: ${use(r.tier.price)}`;
      else if (r.tier.price !== r.last.unit) h += ` ${lab} hiện tại: ${use(r.tier.price)}`;
    } else h = `${lab}${r.tier.kind === "w" ? " (khách buôn)" : ""}: ${vnd(r.tier.price)}.`;
    return `<div class="hint kpgh" style="margin:4px 0 0;font-size:13px">${h}</div>`;
  }
  // Bấm giá trong dòng nguồn giá: điền vào ô giá như người dùng gõ
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpgu]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const s = b.dataset.kpgu, k = s.lastIndexOf("|"), at = s.slice(0, k), v = +s.slice(k + 1);
    const i = at.startsWith("i:") ? $(`#sh input[data-i="${CSS.escape(at.slice(2))}"][data-f="unit"]`) : $(`#sh input[data-bsp="${CSS.escape(at.slice(2))}"]`);
    if (!i) return;
    i.value = vnd(v);
    i.dispatchEvent(new Event(at.startsWith("i:") ? "change" : "input", { bubbles: true }));
    b.closest(".kpgh")?.remove();
  }, true);

  /* ---------- Phần A: tạo mã mới tiếp ---------- */
  function box(html) {
    const ov = document.createElement("div"); ov.className = "kpov"; ov.innerHTML = `<div class="kpbox" style="max-width:460px">${html}</div>`;
    document.body.appendChild(ov); return ov;
  }
  function again(code, { bom } = {}) {
    return new Promise((done) => {
      const ov = box(`<h2>Đã tạo mã ${esc(code)}</h2><p style="margin:4px 0 14px">Bạn có muốn tạo mã mới tiếp không?</p>
<div class="hint" style="margin:0 0 12px">Chọn Có: giữ giá, màu, size, giá gia công, nguyên vật liệu; để trống mã, tên, ảnh, số tồn ban đầu.</div>
<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" data-a="more">Có, tạo tiếp</button><button class="btn g" data-a="home">Không, về trang chủ</button></div>
${bom ? `<button class="btn g s" data-a="bom" style="margin-top:10px">Điền định mức, giá thành cho mã ${esc(code)}</button>` : ""}`);
      ov.id = "kpagain";
      ov.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b && e.target !== ov) return; ov.remove(); done(b ? b.dataset.a : "home"); };
      setTimeout(() => $("[data-a=more]", ov)?.focus(), 30);
    });
  }
  const FIELDS = ["fprice", "fpricew", "fcost", "fmin"];
  function snap() {
    return {
      v: Object.fromEntries(FIELDS.map((id) => [id, $("#" + id)?.value ?? ""])),
      rt: Object.fromEntries($$("#fratew [data-frt]").map((i) => [i.dataset.frt, i.value])),
      mk: $$("#fmatl input[data-fmk]").filter((i) => i.checked).map((i) => i.dataset.fmk),
      mq: Object.fromEntries($$("#fmatl input[data-fmq]").filter((i) => i.value).map((i) => [i.dataset.fmq, i.value])),
    };
  }
  function fill(s) {
    for (const [id, v] of Object.entries(s.v || {})) { const i = $("#" + id); if (i) i.value = v; }
    for (const [k, v] of Object.entries(s.rt || {})) { const i = $(`#fratew [data-frt="${CSS.escape(k)}"]`); if (i) i.value = v; }
    for (const id of s.mk || []) { const i = $(`#fmatl input[data-fmk="${CSS.escape(id)}"]`); if (i && !i.disabled) i.checked = true; }
    for (const [id, v] of Object.entries(s.mq || {})) { const i = $(`#fmatl input[data-fmq="${CSS.escape(id)}"]`); if (i && !i.disabled) i.value = v; }
  }

  /* ---------- Phần D: giá trên thẻ mã hàng ---------- */
  const myBr = () => g(() => A().myBr(), "") || "";
  const canBr = (br) => boss() || (R("b_price") && myBr() === br);
  function priceRows(code) {
    const p = g(() => A().P[code]); if (!p) return "";
    const mine = myBr(), L = boss() ? brs() : brs().filter((b) => b.id === mine);
    const row = (name, r, w, own, br) => `<tr><td>${esc(name)}</td><td class="r">${vnd(r)}</td><td class="r">${w ? vnd(w) : '<span class="hint">= giá lẻ</span>'}</td><td>${br != null ? (own ? '<span class="hint">riêng</span> ' : '<span class="hint">theo xưởng</span> ') + (canBr(br) ? `<button class="btn g s" data-kpgb="${esc(br)}|${esc(code)}">Đổi</button>` : "") : ""}</td></tr>`;
    const bp = (b) => branchPrice(raw("bprice"), b, code);
    const cell = (b) => { const x = bp(b.id), r = tierPrice(p, x, false), w = tierPrice(p, x, true); return row("Chi nhánh " + b.name, r.price, w.kind === "w" ? w.price : 0, !!(x && (+x.r > 0 || +x.w > 0)), b.id); };
    return `<div id="kpgia" data-sig="${esc(sig(code))}" style="margin:10px 0 0"><div style="font-weight:600;margin:0 0 4px">💰 Giá bán</div><div class="wrapx"><table class="inv-tb"><thead><tr><th>Nơi bán</th><th class="r">Giá lẻ</th><th class="r">Giá buôn</th><th></th></tr></thead><tbody>
${!mine || boss() ? row("Cửa hàng chính", +p.price || 0, +p.priceW || 0, false, null) : ""}${L.map(cell).join("")}</tbody></table></div>
<div class="hint" style="margin:2px 0 0">Khách đã mua thì lần sau tự điền giá đã bán cho khách đó. Đổi giá cửa hàng chính ở nút Sửa mã.</div></div>`;
  }
  // Dữ liệu giá của mã: đổi ở máy này hay máy khác thì vẽ lại bảng
  const sig = (code) => { const p = g(() => A().P[code], {}) || {}; return JSON.stringify([p.price, p.priceW, Object.values(raw("bprice")).filter((x) => x && x.code === code).map((x) => [x.br, x.r, x.w, x.at])]); };
  setInterval(() => { const w = $("#kpgia"), code = w && String($("#sh h2")?.firstChild?.textContent || "").trim(); if (w && code && w.dataset.sig !== sig(code)) w.outerHTML = priceRows(code); }, 700);
  function putProd() {
    const sh = $("#sh"); if (!sh || $("#kpgia", sh)) return;
    const h = $("h2", sh), mx = $('#sh > div[style="margin-top:10px"]'); if (!h || !mx) return;
    const code = String(h.firstChild?.textContent || "").trim(); if (!g(() => A().P[code])) return;
    const at = $("#kplocst", sh) || $("#sh > img.big") || h.closest(".row")?.nextElementSibling || h;
    at.insertAdjacentHTML("afterend", priceRows(code));
  }
  function redrawProd(code) { const w = $("#kpgia"); if (w) w.outerHTML = priceRows(code); }
  function editBr(br, code) {
    const p = g(() => A().P[code]); if (!p || !canBr(br)) return;
    const x = branchPrice(raw("bprice"), br, code), xid = x && Object.keys(raw("bprice")).find((k) => raw("bprice")[k] === x), id = xid || br + "__" + code;
    const ov = box(`<h2>Giá ${esc(code)} ở chi nhánh ${esc(brName(br))}</h2><div class="hint" style="margin:0 0 10px">Chỉ áp cho khách mua ở chi nhánh này. Để trống thì theo giá cửa hàng chính.</div>
<label class="f" for="kpgr">Giá lẻ (đ)</label><input id="kpgr" class="in" inputmode="numeric" value="${+x?.r > 0 ? vnd(x.r) : ""}" placeholder="Theo xưởng: ${vnd(p.price)}">
<label class="f" for="kpgw">Giá buôn (đ)</label><input id="kpgw" class="in" inputmode="numeric" value="${+x?.w > 0 ? vnd(x.w) : ""}" placeholder="Theo xưởng: ${+p.priceW > 0 ? vnd(p.priceW) : "giá lẻ"}">
<div class="row" style="gap:6px;margin-top:14px;flex-wrap:wrap"><button class="btn" data-s>Lưu</button>${x ? '<button class="btn g" data-d>Dùng lại giá xưởng</button>' : ""}<button class="btn g" data-x>Hủy</button></div>`);
    ov.oninput = (e) => { const i = e.target; if (i.id === "kpgr" || i.id === "kpgw") { const v = num(i.value); i.value = v ? vnd(v) : ""; } };
    ov.onclick = async (e) => {
      if (e.target === ov || e.target.closest("[data-x]")) return ov.remove();
      const b = e.target.closest("[data-s],[data-d]"); if (!b || b.disabled) return;
      const del = "d" in b.dataset, r = num($("#kpgr", ov).value), w = num($("#kpgw", ov).value), now = Date.now();
      if (!del && !r && !w && !x) return ov.remove();
      if (!del && x && r === (+x.r || 0) && w === (+x.w || 0)) return ov.remove();
      if (!(await pin((del ? "dùng lại giá xưởng cho " : "đổi giá bán ") + code + " ở chi nhánh " + brName(br)))) return;
      b.disabled = true;
      try {
        const ref = A().db.doc("bprice/" + id);
        if (del || (!r && !w)) await ref.delete();
        else await ref.set({ br, code, r: r || null, w: w || null, rAt: r !== (+x?.r || 0) ? now : +x?.rAt || now, wAt: w !== (+x?.w || 0) ? now : +x?.wAt || now, at: now, by: g(() => A().me, "") || "", byName: g(() => A().myNm(), "") });
        toast(del ? "Đã dùng lại giá xưởng" : "Đã lưu giá chi nhánh"); ov.remove(); setTimeout(() => redrawProd(code), 300);
      } catch (er) { b.disabled = false; toast("Chưa lưu được: " + err(er), 6000); }
    };
  }

  /* ---------- Phần D: loại khách ---------- */
  const CT = { r: "Khách lẻ", w: "Khách buôn" };
  const ctOf = (pa) => (isWholesale(pa) ? "w" : "r");
  const ctLine = (id) => { const p = g(() => A().PA[id]); return p ? `<div id="kpctype" class="hint" style="margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>🏷 Loại khách: <b>${CT[ctOf(p)]}</b></span>${R("k_edit") ? `<button class="btn g s" data-kpct="${esc(id)}">Đổi</button>` : ""}</div>` : ""; };
  function putCust() {
    const sh = $("#sh"); if (!sh || $("#kpctype", sh)) return;
    const w = $("#brw[data-brv=cust]", sh);
    let id;
    if (w) id = w.dataset.pid;
    else { id = g(() => A().PTX?.id); if (!id || !$("[data-pay], .kp", sh)) return; }
    const p = id && g(() => A().PA[id]); if (!p || p.kind !== "customer") return;
    const h = $("h2", w || sh); if (!h || (!w && h.textContent.trim() !== String(p.name || "").trim())) return;
    const at = $("#kpchung", w || sh) || h.closest(".row")?.nextElementSibling || h;
    at.insertAdjacentHTML("afterend", ctLine(id));
  }
  async function setType(ids, t, what) {
    const PA = g(() => A().PA, {}), L = ids.filter((id) => PA[id] && ctOf(PA[id]) !== t);
    if (!L.length) return true;
    if (!(await pin(what))) return false;
    let ok = 0;
    for (const id of L) {
      try { await A().db.doc("partners/" + id).update({ ctype: t === "w" ? "w" : "", updatedAt: Date.now() }); ok++; }
      catch (er) { toast(`Đã đổi ${ok}/${L.length} khách. Chưa đổi được ${PA[id]?.name}: ${err(er)}`, 7000); return false; }
    }
    toast(L.length > 1 ? `Đã đổi ${ok} khách thành ${CT[t]}` : `Đã đổi thành ${CT[t]}`);
    return true;
  }
  function redrawCust() { const e = $("#kpctype"); if (e) e.remove(); setTimeout(putCust, 50); g(() => A().renderPartners()); }
  function editCt(id) {
    const p = g(() => A().PA[id]); if (!p) return;
    const ov = box(`<h2>Loại khách: ${esc(p.name)}</h2><div class="hint" style="margin:0 0 10px">Khách buôn tự điền giá buôn, khách lẻ giá lẻ. Khách đã mua thì vẫn ưu tiên giá đã bán cho khách đó.</div>
${["r", "w"].map((t) => `<label style="display:flex;gap:8px;align-items:center;padding:8px 0"><input type="radio" name="kpct" value="${t}" ${ctOf(p) === t ? "checked" : ""}> ${CT[t]}</label>`).join("")}
<div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-s>Lưu</button><button class="btn g" data-m>Đổi nhiều khách cùng lúc</button><button class="btn g" data-x>Hủy</button></div>`);
    ov.onclick = async (e) => {
      if (e.target === ov || e.target.closest("[data-x]")) return ov.remove();
      if (e.target.closest("[data-m]")) { ov.remove(); return bulk(); }
      const b = e.target.closest("[data-s]"); if (!b || b.disabled) return;
      const t = $("input[name=kpct]:checked", ov)?.value || "r";
      b.disabled = true;
      if (await setType([id], t, "đổi loại khách của " + p.name)) { ov.remove(); redrawCust(); } else b.disabled = false;
    };
  }
  function bulk() {
    const PA = g(() => A().PA, {}), mine = myBr();
    const L = Object.entries(PA).filter(([, p]) => p && p.kind === "customer" && p.status !== "deleted" && (boss() || !mine || p.branch === mine || (p.share || []).includes(mine)))
      .sort((a, b) => String(a[1].name).localeCompare(String(b[1].name), "vi"));
    const nm = (s) => g(() => A().norm(s), String(s).toLowerCase());
    const ov = box(`<h2>Đổi loại nhiều khách</h2><input class="in" id="kpctq" placeholder="Tìm tên, số điện thoại" style="margin:0 0 8px">
<label style="display:flex;gap:8px;align-items:center;margin:0 0 6px"><input type="checkbox" id="kpctall"> Chọn tất cả đang hiện</label>
<div id="kpctl" style="max-height:45vh;overflow:auto;border-top:1px solid var(--line,#e5e7eb)">${L.map(([id, p]) => `<label data-n="${esc(nm(p.name + " " + (p.phone || "")))}" style="display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line,#e5e7eb)"><input type="checkbox" data-id="${esc(id)}"><span style="flex:1">${esc(p.name)}${p.phone ? ` <span class="hint">${esc(p.phone)}</span>` : ""}</span><span class="hint">${CT[ctOf(p)]}</span></label>`).join("") || '<div class="hint">Chưa có khách.</div>'}</div>
<div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-t="w">Đặt là Khách buôn</button><button class="btn g" data-t="r">Đặt là Khách lẻ</button><button class="btn g" data-x>Đóng</button></div>`);
    ov.oninput = (e) => {
      if (e.target.id === "kpctq") { const q = nm(e.target.value.trim()); $$("#kpctl label", ov).forEach((l) => { l.hidden = !!q && !l.dataset.n.includes(q); }); }
      if (e.target.id === "kpctall") $$("#kpctl label", ov).filter((l) => !l.hidden).forEach((l) => { l.querySelector("input").checked = e.target.checked; });
    };
    ov.onclick = async (e) => {
      if (e.target === ov || e.target.closest("[data-x]")) return ov.remove();
      const b = e.target.closest("[data-t]"); if (!b || b.disabled) return;
      const ids = $$("#kpctl input[data-id]", ov).filter((i) => i.checked).map((i) => i.dataset.id);
      if (!ids.length) return toast("Chưa chọn khách nào");
      b.disabled = true;
      if (await setType(ids, b.dataset.t, `đổi ${ids.length} khách thành ${CT[b.dataset.t]}`)) { ov.remove(); redrawCust(); } else b.disabled = false;
    };
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpgb],[data-kpct]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.kpgb) { const [br, code] = b.dataset.kpgb.split("|"); editBr(br, code); } else editCt(b.dataset.kpct);
  }, true);
  new MutationObserver(() => { putProd(); putCust(); }).observe(document.documentElement, { childList: true, subtree: true });

  window.kpGia = { unit, hint: (o) => hint(o) + (window.kpTg ? kpTg.warn(o) : ""), again, snap, fill, editBr, editCt, bulk, priceRows };

  // Không có quyền Sửa giá bán (CR-031): khóa ô giá trên phiếu bán, server cũng chặn.
  document.addEventListener("focusin", (e) => {
    const t = e.target, x = t.matches?.('#sh [data-f="unit"],#sh [data-f="line"]'), b = t.matches?.("[data-bsp]");
    if (!(x || b) || g(() => A().R("s_price"), true) || (x ? !document.querySelector('#sh [data-t="out"].on') : A().BS?.type !== "out")) return;
    t.readOnly = true; A().toast("Bạn chưa được cấp quyền sửa giá bán", 3000);
  });
})();
