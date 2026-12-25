/*
 * Chọn vải và định mức ngay ở form tạo mã (CR-045), để mã mới có đủ giá vốn: vải + NVL + tiền công.
 * Nối vào app qua nhóm vai_tao_ma ở server.mjs. Luật ở local/vaima.mjs (ghép vào đầu file này).
 * Mã đã có phiếu cắt thật thì giá vốn lấy vải thực tế, vải khai ở đây chỉ còn để màn cắt tự điền.
 */
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
  const num = (v) => { const n = parseFloat(String(v ?? "").trim().replace(",", ".")); return n > 0 && n < 1000 ? Math.round(n * 10000) / 10000 : 0; };
  const show = (q) => String(q || "").replace(".", ","), copy = (a) => vkArr(a).map((x) => ({ ...x }));
  const mat = (f) => g(() => A().MATS[f]), price = (f) => +mat(f)?.price || 0, name = (f) => mat(f)?.code || "(vải đã xóa)";
  let F = null, code = null, D = { main: [], cols: {} }, was = "";

  document.head.insertAdjacentHTML("beforeend", `<style>
#kpvk{border-bottom:1px dashed #fdba74;padding:0 0 8px;margin:0 0 8px}
.kpvkb{font:inherit;font-size:13px;line-height:1.3;text-align:left;border:1px dashed #fb923c;background:#fff;color:#9a3412;border-radius:10px;padding:7px 10px;min-height:38px;max-width:100%;cursor:pointer;overflow-wrap:anywhere}
.kpvkb.on{border-style:solid;background:#ffedd5;font-weight:700}#kpvk .frg{align-items:center}#kpvk .kpvkb{flex:1.4}
.frgt .kpvkb{display:block;width:100%;min-width:104px;margin:0 0 4px;padding:5px 7px;font-size:12px;min-height:34px}
#kpvksum{background:#fff;border:1px solid #fed7aa;border-radius:10px;padding:8px 10px;margin:10px 0 0;font-size:13.5px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 10px}#kpvksum b{text-align:right}#kpvksum .t{font-weight:800;border-top:1px solid #fed7aa;padding-top:4px}
#kpvkbox .kpbox{max-width:480px;width:100%;max-height:88vh;overflow:auto}
#kpvkbox .r{display:grid;grid-template-columns:minmax(0,1fr) 80px 48px;gap:6px 8px;align-items:center;border:1px solid #fed7aa;background:#fff7ed;border-radius:12px;padding:8px 10px;margin:0 0 8px}
#kpvkbox .r .in{text-align:right}#kpvkbox .r .seg{grid-column:1/-1;margin:0}
#kpvkbox .l{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;font:inherit;background:#fff;border:0;border-top:1px solid #eef2f7;padding:10px 4px;min-height:44px;cursor:pointer;color:inherit}
</style>`);

  const can = () => !!F && !$("#fratew")?.hidden && !!F.inv && g(() => A().R("f_edit"), false);
  const label = (L) => L.map((x) => `${x.p ? "+ " : ""}${h(name(x.f))} · ${show(x.q)} m`).join("<br>");
  const names = () => F.cols().map((c) => c.name);
  const plan = () => { const cols = {}; for (const c of F.cols()) if (vkArr(D.cols[c.k]).length) cols[c.name] = copy(D.cols[c.k]); return { main: copy(D.main), cols }; };

  // Nút vải trong ô Cắt của từng màu (app gọi lúc vẽ bảng giá theo màu)
  function cell(k) {
    if (!can()) return "";
    const own = vkArr(D.cols[k]);
    return `<button type="button" class="kpvkb${own.length ? " on" : ""}" data-kpvk="${h(k)}" data-nopin>${own.length ? label(own) : D.main.length ? "Theo vải chung" : "🧵 Chọn vải"}</button>`;
  }
  function paint() {
    const w = $("#fratew"); if (!w) return;
    let b = $("#kpvk"); const s = $("#kpvksum");
    if (!can()) { b?.remove(); s?.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "kpvk"; w.querySelector(".frg").before(b); }
    b.innerHTML = `<div class="frg"><label>🧵 Vải, định mức / cái</label><button type="button" class="kpvkb${D.main.length ? " on" : ""}" data-kpvk="" data-nopin>${D.main.length ? label(D.main) : "Chọn vải cho mọi màu"}</button></div><div class="hint" style="margin:0">Màu nào dùng vải khác thì bấm ô vải ở cột Cắt của màu đó.</div>`;
    if (!s) w.insertAdjacentHTML("beforeend", '<div id="kpvksum" hidden></div>');
    calc();
  }
  // Giá vốn ước tính theo đúng số đang gõ trên form; mã mới thì điền luôn vào ô Giá vốn.
  function calc() {
    const s = $("#kpvksum"), i = $("#fcost"); if (!s || !F) return;
    const k = plan(), on = vkAny(k); s.hidden = !on;
    if (!on) { if (i?.dataset.kpvk) { delete i.dataset.kpvk; i.disabled = false; i.value = ""; } return; }
    const b0 = g(() => A().BOM[code]) || {}, own = vkArr(b0.mats), form = g(() => F.mats(), null);
    const mats = form ? [...own.filter((x) => +mat(x.mat)?.allQty > 0), ...form] : own;
    const r = g(() => F.cost(code || "", { ...b0, mats, wage: b0.wage || {}, other: b0.other || 0, vkh: k, kpw: 1, kpr: F.rates(), kpc: names() }), null);
    if (!r) { s.hidden = true; return; }
    const kh = r.kh || 0, real = r.ft > 0;
    s.innerHTML = `<span>${real ? "Vải (thực tế khi cắt)" : "Vải (trung bình các màu)"}</span><b>${vnd(real ? r.ft : kh)}</b><span>Nguyên vật liệu</span><b>${vnd(r.mt - kh)}</b><span>Tiền công các khâu</span><b>${vnd(r.wt)}</b>${r.ot ? `<span>Chi phí khác</span><b>${vnd(r.ot)}</b>` : ""}<span class="t">Giá vốn 1 cái</span><b class="t">${vnd(r.total)} đ</b>`;
    if (!code && i) { i.dataset.kpvk = "1"; i.disabled = true; i.value = String(r.total); }
  }

  /* ---------- hộp chọn vải ---------- */
  function open(k) {
    const c = k ? F.cols().find((x) => x.k === k) : null; if (k && !c) return;
    const L = copy(k ? D.cols[k] : D.main), ov = document.createElement("div");
    ov.id = "kpvkbox"; ov.className = "kpov";
    ov.innerHTML = `<div class="kpbox"><h2 style="margin:0 0 4px">${k ? "Vải của màu " + h(c.name) : "Vải chung cho mọi màu"}</h2>
<div class="hint" style="margin:0 0 10px">${k ? "Vải chính chọn ở đây thay vải chính chung ở màu này; vải phụ thì cộng thêm. Để trống là dùng vải chung." : "Gõ số mét dùng cho 1 cái, ví dụ 1,3."}</div>
<div data-sel></div><input class="in" data-q placeholder="Tìm mã vải, tên vải" autocomplete="off"><div data-list style="margin:6px 0 12px"></div>
<div class="row" style="gap:8px;position:sticky;bottom:0;background:#fff;padding:8px 0 0"><button type="button" class="btn" data-ok data-nopin>Xong</button><button type="button" class="btn g" data-no data-nopin>Hủy</button></div></div>`;
    const sel = () => { $("[data-sel]", ov).innerHTML = L.map((x, i) => `<div class="r"><span><b>${h(name(x.f))}</b> ${h(mat(x.f)?.name || "")}<br><span class="hint" style="margin:0">${price(x.f) ? vnd(price(x.f)) + " đ/m" : "chưa có giá, tạm tính 0 đ"}</span></span><input class="in" inputmode="decimal" data-i="${i}" value="${h(x.t ?? show(x.q))}" placeholder="m/cái" aria-label="Định mức ${h(name(x.f))}"><button type="button" class="ib" data-rm="${i}" data-nopin aria-label="Bỏ vải này">✕</button><div class="seg"><button type="button" data-p="${i}|0" data-nopin class="${x.p ? "" : "on"}">Vải chính</button><button type="button" data-p="${i}|1" data-nopin class="${x.p ? "on" : ""}">Vải phụ</button></div></div>`).join(""); };
    const list = () => {
      const n = (s) => A().norm(String(s || "")), q = n($("[data-q]", ov).value);
      const M = Object.values(A().MATS).filter((m) => m.fab && !L.some((x) => x.f === m.id) && (!q || n(m.code + " " + (m.name || "")).includes(q))).sort((a, b) => String(a.code).localeCompare(String(b.code), "vi"));
      $("[data-list]", ov).innerHTML = M.slice(0, 40).map((m) => `<button type="button" class="l" data-add="${h(m.id)}" data-nopin><span><b>${h(m.code)}</b> ${h(m.name || "")}</span><span class="hint" style="margin:0;white-space:nowrap">${+m.price ? vnd(m.price) + " đ/m" : "chưa có giá"}</span></button>`).join("") + (M.length > 40 ? `<div class="hint">Còn ${M.length - 40} mã, gõ để tìm.</div>` : "") || `<div class="hint">${q ? "Không thấy vải nào." : L.length ? "Đã chọn hết các mã vải." : "Chưa có mã vải. Tạo ở mục Vải trước."}</div>`;
    };
    ov.oninput = (e) => { if (e.target.dataset.i != null) L[+e.target.dataset.i].t = e.target.value; else list(); };
    ov.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset; e.stopPropagation();
      if ("no" in d) return ov.remove();
      if (d.add) { L.push({ f: d.add, q: 0, ...(L.some((x) => !x.p) ? { p: 1 } : {}) }); $("[data-q]", ov).value = ""; sel(); list(); return $(`[data-i="${L.length - 1}"]`, ov)?.focus(); }
      if (d.rm != null) { L.splice(+d.rm, 1); sel(); return list(); }
      if (d.p) { const [i, p] = d.p.split("|"); if (+p) L[+i].p = 1; else delete L[+i].p; return sel(); }
      if (!("ok" in d)) return;
      for (const x of L) { x.q = x.t != null ? num(x.t) : x.q; if (!(x.q > 0)) return A().toast(`Nhập định mức của vải ${name(x.f)}, ví dụ 1,3`, 4000); }
      const R = L.map(({ f, q, p }) => ({ f, q, ...(p ? { p: 1 } : {}) }));
      if (!k && R.length && R.every((x) => x.p)) return A().toast("Chọn ít nhất một vải là vải chính", 4000);
      if (k) { if (R.length) D.cols[k] = R; else delete D.cols[k]; } else D.main = R;
      ov.remove(); F.touch(); F.redraw(); paint();
    };
    document.body.append(ov); sel(); list();
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.("#fratew [data-kpvk]"); if (!b) return; e.preventDefault(); if (can()) open(b.dataset.kpvk); });
  for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => { if (e.target.closest?.("#pf")) setTimeout(calc, 0); });
  // Thêm, bỏ màu không phát sự kiện input
  document.addEventListener("click", (e) => { if (e.target.closest?.("#pf")) setTimeout(calc, 60); });

  window.kpVk = {
    cell,
    draw(c, f) {
      F = f; code = c || null; D = { main: [], cols: {} };
      const i = $("#fcost"); if (i?.dataset.kpvk) { delete i.dataset.kpvk; i.disabled = false; }
      const k = code && g(() => A().BOM[code].vkh);
      if (k) { D.main = copy(k.main); for (const x of F.cols()) if (x.orig && Object.hasOwn(k.cols || {}, x.orig)) D.cols[x.k] = copy(k.cols[x.orig]); }
      was = JSON.stringify(plan()); F.redraw(); paint();
    },
    // app gọi lúc bấm Lưu: bản khai trên form, null là không đổi
    take() { if (!can()) return null; calc(); const k = plan(); return JSON.stringify(k) === was ? null : { k, colors: names() }; },
    async save(id, { k, colors }, old) {
      const a = A(), b0 = a.BOM[id] || a.BOM[old] || { wage: {}, other: 0, lock: true, mats: [] }, on = vkAny(k), k0 = b0.vkh;
      // định mức đã nhớ từ lần cắt trước: đổi theo khi sửa số ở đây
      const mats = vkArr(b0.mats).map((x) => { const q = vkQty(k, x.mat, colors); return q > 0 && q !== vkQty(k0, x.mat, colors) ? { ...x, qty: q } : x; });
      const doc = { ...b0, mats, vkh: k, at: Date.now(), by: a.me || "" };
      if (!on) { delete doc.vkh; if (!mats.length && !Object.keys(b0.wage || {}).length && !+b0.other) doc.lock = false; }
      await a.db.doc("bom/" + id).set(doc); a.BOM[id] = doc;
      if (on) { const p = a.P[id] || a.P[old] || {}, cf = vkCfab(k, colors, p.cfab || {}, k0); if (JSON.stringify(cf) !== JSON.stringify(p.cfab || {})) { await a.db.doc("products/" + id).update({ cfab: cf }); if (a.P[id]) a.P[id].cfab = cf; } }
      a.invSoon();
    },
    // vải khai lúc tạo mã của một màu, dùng khi màu đó chưa nhớ vải nào (CR-056)
    fab: (c, co) => g(() => vkOf(A().BOM[c]?.vkh, co).map((x) => ({ f: x.f, fc: "" })), []),
    // định mức dự tính khi mã chưa cắt lần nào: điền sẵn lúc lập phiếu, chỉ để tham khảo lúc báo cắt
    per: (c, f) => g(() => { const k = A().BOM[c]?.vkh; return k ? vkQty(k, f, A().P[c]?.colors || []) : 0; }, 0),
    // chạy sau costOf của app. b không truyền: giá thành chung của mã; truyền b: tính cho một lô, tiền công chỉ lấy số thật
    cost(c, b, r, SORD) {
      const bb = b || A().BOM[c], k = bb && (bb.vkh || A().BOM[c]?.vkh); if (!r || !vkAny(k)) return r;
      const cols = bb.kpc || A().P[c]?.colors || [];
      if (!r.fab) {
        const L = r.mats.filter((x) => x.m?.fab), kh = vkAvg(k, cols, price);
        r.mats = r.mats.filter((x) => !x.m?.fab); r.mt += kh - L.reduce((a, x) => a + x.c, 0); r.kh = Math.round(kh);
      }
      if (!b || b.kpw) for (const st of SORD) if (!(+r.w[st] > 0) && (bb.wage?.[st] == null || bb.wage[st] === "")) { const v = vkRate(bb.kpr || A().P[c]?.mrates, st, cols); r.w[st] = v; r.wt += v; }
      r.total = Math.round(r.mt + r.wt + r.ot + (r.ft || 0)); return r;
    },
    snap: () => (can() ? plan() : null),
    fill(k) { D = { main: copy(k.main), cols: {} }; for (const x of F.cols()) if (Object.hasOwn(k.cols || {}, x.name)) D.cols[x.k] = copy(k.cols[x.name]); setTimeout(paint, 0); },
  };
