/*
 * Tạo mã vải không cần nhập lô (CR-026) và tồn đầu kỳ ngay ở form tạo mã vải, NVL, xưởng (CR-030). Nạp sau kamy-dauky.js.
 * Form là form của app, HTML_FIXES.tao_ma_vai và ton_khi_tao nối vào đây. Có số tồn đầu kỳ thì mã mới và số lượng đi cùng một lần
 * qua POST /api/openstock (kpOt.quick), nên ra đúng số như màn Nhập tồn đầu kỳ và sửa, xóa tiếp ở màn đó.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), toast = (s, ms = 5000) => A().toast(s, ms);
  const r3 = (v) => Math.round(v * 1000) / 1000, pr2 = (v) => Math.round(v * 100) / 100, vnd = (n) => Math.round(+n || 0).toLocaleString("vi-VN");

  /* ---------- mã vải ---------- */
  let kind = "", hand = false; // "dk" tồn đầu kỳ, "mua" hàng mua; hand: người dùng tự chọn, không đổi theo NCC nữa
  const head = () => { kind = "dk"; hand = false; return '<div class="hint" id="kpmv" style="margin:0 0 8px">Chưa có vải thì để trống số cây, số mét: chỉ tạo mã, tồn 0, không ghi nợ.</div>'; };
  const pick = () => '<div id="kpmvk" hidden><div class="fbsec">Số vải này là</div><div class="seg" style="margin:0"><button type="button" data-kpmvk="dk" data-nopin>Tồn đầu kỳ</button><button type="button" data-kpmvk="mua" data-nopin>Hàng mua</button></div><div class="hint" id="kpmvh" style="margin:6px 0 0"></div></div>';
  let qty = 0;
  function upd(q) {
    qty = q; const w = $("#fabfw"); if (!w || !$("#kpmv")) return;
    if (!hand) kind = $("#fbsup")?.value ? "mua" : "dk";
    const buy = q > 0 && kind === "mua"; w.classList.toggle("kpmv0", !buy);
    $("#kpmvk").hidden = !(q > 0); w.querySelectorAll("[data-kpmvk]").forEach((b) => b.classList.toggle("on", b.dataset.kpmvk === kind));
    $("#kpmvh").textContent = buy ? "Ra phiếu nhập vải, tính vào công nợ nhà cung cấp." : "Vải có sẵn trước khi dùng app: không ghi nợ nhà cung cấp, không trừ Tồn quỹ.";
    const b = $("#sh [data-fbok]"); if (b && !b.disabled) b.textContent = buy ? "Lưu nhập vải" : "Tạo mã vải";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpmvk]"); if (!b) return;
    e.stopPropagation(); e.preventDefault(); kind = b.dataset.kpmvk; hand = true; A().dirty = true; upd(qty);
  }, true);
  // Trả "mua": để app lưu như phiếu nhập vải. Còn lại đã xử lý xong ở đây. o: các hàm, biến của form (fabForm).
  async function vai(o) {
    const err = (s) => { toast(s, 5000); return ""; };
    const code = $("#fbc").value.trim().toUpperCase(), name = $("#fbn").value.trim();
    if (!code) return err("Nhập mã vải"); { const x = window.kpDup.codeBad(code); if (x) return err(x); }
    if (window.kpDup.codeTaken({ mats: A().MATS }, "mats", code)) return err(`Mã ${code} đã có. Đổi mã khác để tạo mới.`);
    const c = o.calc(), K = c.K > 0 ? c.K : 0, by = new Map();
    for (const r of o.F.cols) { // cùng một màu ghi hai dòng thì gộp lại
      const color = r.color.trim(), rl = o.rlQ(r); if (!color && !rl.length) continue;
      const k = A().norm(color), x = by.get(k) || { color, rl: [], yd: [] }; x.rl.push(...rl.map((v) => r3(v * K))); x.yd.push(...rl.map(r3)); by.set(k, x);
    }
    const L = [...by.values()], has = L.some((x) => x.rl.length);
    if (has && kind === "mua") return "mua";
    if (has && L.some((x) => !x.color)) return err("Ghi tên màu cho các cây vải");
    if (has && L.some((x) => x.rl.some((v) => !(v > 0)))) return err("Nhập ô quy đổi ra mét chính phẩm");
    if (L.some((x) => x.color.includes("__") || x.color.includes("|") || x.color.length > 60)) return err("Tên màu có ký tự lạ hoặc quá dài");
    // Chưa có số lượng thì cước chưa chia được, giá một mét chỉ tính từ giá tệ.
    const price = has ? pr2(c.ppm) : c.nk ? pr2(c.cny * c.rate) : K ? pr2((c.cny * c.rate) / K) : 0, b = o.b;
    if (has && !(price > 0) && !(await A().ask("Chưa có giá, giá trị tồn đầu kỳ của mã này là 0 đ. Có giá lần đầu sẽ tự cập nhật. Vẫn lưu?", "Vẫn lưu", "Thiếu giá"))) return "";
    b.disabled = true; b.textContent = "Đang lưu…";
    const off = () => { b.disabled = false; b.textContent = "Tạo mã vải"; return ""; };
    for (const f of o.F.nf) { const up = await g(() => o.up(f), null)?.catch(() => null); if (up?.id) o.F.imgs.push(up.id); }
    o.F.nf = [];
    const colors = L.map((x) => x.color).filter(Boolean);
    if (has) {
      const yk = o.F.unit === "y" ? K : 0, cols = L.filter((x) => x.rl.length).map((x) => ({ color: x.color, m: r3(x.rl.reduce((a, v) => a + v, 0)), n: x.rl.length, ...(yk ? { yd: x.yd } : { rl: x.rl }) }));
      if (!(await window.kpOt.quick({ mats: [{ code, name: name || code, fab: true, price, colors, imgs: o.F.imgs, ...window.kpNv.mat() }], rows: [{ k: "f", mat: code, ...(yk ? { yk } : {}), cols }] }, () => A().MATS[code]))) return off();
    } else {
      const doc = { code, name: name || code, unit: "m", buyUnit: "m", per: 1, price, stock: 0, fab: true, imgs: o.F.imgs, colors, ...window.kpNv.mat(), minStock: 0, norm: 0, normAuto: false, note: $("#fbnote").value.trim(), at: Date.now(), by: A().me || "" };
      try { await A().db.doc("mats/" + code).set(doc); A().MATS[code] ||= { ...doc, id: code }; } catch (e) { off(); return err("Chưa lưu được: " + o.werr(e)); }
    }
    A().dirty = false; toast(has ? `Đã tạo mã vải ${code}, tồn đầu kỳ ${c.Mt.toLocaleString("vi-VN", { maximumFractionDigits: 2 })} m` : `Đã tạo mã vải ${code}`, 4000); o.go(code);
    return "";
  }

  /* ---------- sửa mã vải chưa có số lượng: đủ ô như lúc tạo (CR-046) ---------- */
  const raw = (c) => g(() => window.kpRaw(c), {}) || {}, vn = (n) => (+n > 0 ? String(n).replace(".", ",") : "");
  const dec = (s) => { const t = String(s || "").trim().replace(/\s/g, ""); return t ? Number(/,/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t) : 0; };
  // Mã hàng đang khai vải này trong định mức hoặc màu vải: đổi mã vải thì các chỗ đó mất vải.
  const inBom = (id) => { const has = (v) => JSON.stringify(v || "").includes(JSON.stringify(id)); return [...new Set([...Object.entries(raw("bom")).filter(([, b]) => has(b)).map(([c]) => c), ...Object.entries(raw("products")).filter(([, p]) => has(p.cfab)).map(([c]) => c)])]; };
  const free = (id) => !g(() => window.kpXoa.why("mats", id), [""]).length;
  function full(id) {
    const m = A().MATS[id]; if (!m) return "";
    if (!free(id)) return `<div class="hint" id="kpff0" style="margin:0 0 8px">Mã này đã có số lượng hoặc có phiếu nên chỉ sửa được các ô dưới đây. Số mét, giá sửa ở từng lần nhập.</div>`;
    const B = inBom(id), money = g(() => A().R("p_cost"), true);
    return `<div id="kpff"><label class="f" for="fic">Mã vải</label><input class="in" id="fic" data-id="${h(id)}" value="${h(m.code || id)}" ${B.length ? "disabled" : ""} autocomplete="off">${B.length ? `<div class="hint">Đang có trong định mức của ${h(B.slice(0, 5).join(", "))}${B.length > 5 ? "…" : ""} nên giữ mã.</div>` : ""}
<label class="f" for="ficol">Các màu, cách nhau dấu phẩy</label><input class="in" id="ficol" value="${h((m.colors || []).join(", "))}" autocomplete="off">
<div class="row" style="gap:8px;flex-wrap:nowrap"><div style="flex:1;min-width:0"><label class="f" for="fifw">Khổ (m)</label><input class="in" id="fifw" inputmode="decimal" value="${vn(m.fw)}"></div><div style="flex:1;min-width:0"><label class="f" for="figsm">Gam/m²</label><input class="in" id="figsm" inputmode="decimal" value="${vn(m.gsm)}"></div>${money ? `<div style="flex:1;min-width:0"><label class="f" for="fipr">Giá mỗi mét (đ)</label><input class="in" id="fipr" inputmode="decimal" value="${vn(m.price)}"></div>` : ""}</div></div>`;
  }
  // Bấm Lưu ở form sửa. up: các ô app tự đọc. Trả mã sau khi sửa đã lưu xong, "" nếu dừng (đã báo), null để app lưu như cũ.
  async function fullSave(id, up, werr) {
    if (!$("#kpff")) return null;
    const m = A().MATS[id], err = (s) => { toast(s, 6000); return ""; };
    if (!m || !free(id)) return err("Mã này vừa có số lượng hoặc có phiếu ở máy khác. Đóng lại rồi mở lại để sửa");
    const code = $("#fic").value.trim().toUpperCase(), colors = $("#ficol").value.split(",").map((s) => s.trim()).filter(Boolean), fw = dec($("#fifw").value), gsm = dec($("#figsm").value), price = $("#fipr") ? dec($("#fipr").value.trim().replace(/^\d{1,3}(\.\d{3})+$/, (s) => s.replace(/\./g, ""))) : +m.price || 0;
    if (!code) return err("Nhập mã vải"); const x = code === id ? "" : window.kpDup.codeBad(code); if (x) return err(x);
    if (new Set(colors.map((c) => A().norm(c))).size < colors.length) return err("Có hai màu trùng tên");
    if (colors.some((c) => c.includes("__") || c.includes("|") || c.length > 60)) return err("Tên màu có ký tự lạ hoặc quá dài");
    if (!(fw >= 0 && fw <= 10)) return err("Khổ vải tính bằng mét, từ 0 đến 10"); if (!(gsm >= 0 && gsm <= 5000)) return err("Gam/m² không đúng"); if (!(price >= 0 && price <= 1e9)) return err("Giá không đúng");
    const doc = { ...m, ...up, name: up.name === (m.code || id) ? code : up.name, colors, fw, gsm, price: pr2(price) }; delete doc.id;
    if (code === id) { const o = { ...up, colors, fw, gsm, price: doc.price }; try { await A().db.doc("mats/" + id).update(o); } catch (e) { return err(werr(e)); } Object.assign(A().MATS[id] || {}, o); return id; }
    if (window.kpDup.codeTaken({ mats: A().MATS }, "mats", code, id)) return err(`Mã ${code} đã có. Đổi mã khác để lưu.`);
    // Đổi mã: ghi mã mới trước rồi mới bỏ mã cũ, để mất mạng giữa chừng không mất mã. Server chặn bỏ mã cũ nếu vừa phát sinh, khi đó gỡ mã mới.
    try { await A().db.doc("mats/" + code).set({ ...doc, code }); } catch (e) { return err(werr(e)); }
    try { await A().db.doc("mats/" + id).delete(); } catch (e) { await A().db.doc("mats/" + code).delete().catch(() => {}); return err(werr(e)); }
    delete A().MATS[id]; A().MATS[code] ||= { ...doc, code, id: code }; return code;
  }

  /* ---------- NVL ---------- */
  // doc: bản ghi app sắp lưu, q: tồn theo đơn vị dùng. Trả true nếu đã lưu.
  const nvl = (code, doc, q) => window.kpOt.quick({ mats: [{ ...doc, code }], rows: [{ k: "m", mat: code, qty: r3(q) }] }, () => A().MATS[code]);

  /* ---------- xưởng ---------- */
  let U = { st: "", m: {}, id: "" }; // id giữ nguyên khi bấm lại sau lúc mất mạng, để không ra hai xưởng
  const may = () => g(() => A().R("f_edit") && A().R("m_edit") && !A().myBr(), false);
  const prods = (q) => { const T = A().norm(q).split(/\s+/).filter(Boolean); return Object.values(A().P).filter((p) => !p.stop && !U.m[p.code] && T.every((t) => A().norm(`${p.code} ${p.name || ""}`).includes(t))).slice(0, 8); };
  function box(st) {
    U = { st, m: {}, id: window.kpOt.rid() }; if (!may()) return "";
    return `<div id="kpuo"><label class="f" for="kpuoq">Hàng đang ở đây lúc bắt đầu dùng app (không có thì bỏ qua)</label><div id="kpuol"></div><input class="in" id="kpuoq" placeholder="Gõ mã hàng, tên hàng để thêm" autocomplete="off"><div class="kpoc" id="kpuos" style="margin:6px 0 0"></div></div>`;
  }
  function draw() {
    const e = $("#kpuol"); if (!e) return;
    e.innerHTML = Object.entries(U.m).map(([code, m]) => {
      const p = A().P[code] || {}, v = window.kpOt.per(code, U.st);
      return `<div class="card" style="padding:8px;margin:0 0 8px"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap"><div style="min-width:0;overflow-wrap:anywhere"><b>${h(code)}</b> ${h(p.name || "")}</div><button type="button" class="ib" data-kpuox="${h(code)}" data-nopin aria-label="Bỏ ${h(code)}">✕</button></div><div class="hint" style="margin:4px 0 6px">${v.ok ? `Giá trị mỗi cái: <b>${vnd(v.v)} đ</b> (vải, NVL và công đã làm)` : `<span class="kpo0">${window.kpOt.NO}</span>`}</div><div class="kpog">${(p.colors || []).map((c) => `<label><span>${h(c)}</span><input class="in" inputmode="numeric" data-kpuoc="${h(code)}" data-c="${h(c)}" value="${m[c] || ""}" placeholder="0"></label>`).join("")}</div></div>`;
    }).join("");
  }
  const sug = () => { const i = $("#kpuoq"), e = $("#kpuos"); if (i && e) e.innerHTML = i.value.trim() ? prods(i.value).map((p) => `<button type="button" class="chip" data-kpuop="${h(p.code)}" data-nopin>${h(p.code)}${p.name ? " · " + h(p.name) : ""}</button>`).join("") || '<span class="hint" style="margin:0">Không có mã hàng nào khớp.</span>' : ""; };
  document.addEventListener("input", (e) => {
    const t = e.target, d = t.dataset; if (t.id === "kpuoq") return sug(); if (!d?.kpuoc) return;
    const q = +t.value.replace(/\D/g, "") || 0; if (t.value && String(q) !== t.value) t.value = q || ""; if (q) U.m[d.kpuoc][d.c] = q; else delete U.m[d.kpuoc][d.c];
  }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-kpuop],[data-kpuox]"); if (!b) return; e.stopPropagation(); e.preventDefault();
    if (b.dataset.kpuop) { U.m[b.dataset.kpuop] = {}; $("#kpuoq").value = ""; sug(); draw(); return $(`#kpuol [data-kpuoc="${CSS.escape(b.dataset.kpuop)}"]`)?.focus(); }
    delete U.m[b.dataset.kpuox]; draw(); sug();
  }, true);
  const lines = () => Object.entries(U.m).map(([code, m]) => ({ code, L: Object.entries(m).filter(([, q]) => q > 0).map(([color, qty]) => ({ color, qty })) })).filter((x) => x.L.length);
  const unitN = () => !!$("#kpuo") && lines().length > 0;
  async function unit(data, btn) { // trả id xưởng vừa tạo, "" nếu chưa lưu được
    const id = U.id, body = { units: [{ id, ...data }], rows: lines().map(({ code, L }) => { const p = window.kpOt.per(code, data.stage); return { k: "sx", unit: id, code, lines: L, per: p.v, ...(p.ok ? {} : { np: 1 }) }; }) };
    if (btn) btn.disabled = true; const ok = await window.kpOt.quick(body, () => A().MU[id]); if (btn) btn.disabled = false;
    if (!ok) return ""; toast(`Đã thêm ${data.name}, ${data.stage === "cat" ? "hàng cắt chờ giao thêm" : "đang giữ"} ${lines().reduce((a, x) => a + x.L.reduce((s, l) => s + l.qty, 0), 0)} cái`, 4000); return id;
  }

  const st = document.createElement("style");
  st.textContent = "#fabfw.kpmv0 #fbpw,#fabfw.kpmv0 #fbowe,#fabfw.kpmv0 #kpfr,#fabfw.kpmv0 label[for=fbd],#fabfw.kpmv0 #fbd{display:none}#kpmvk[hidden]{display:none}";
  document.head.appendChild(st);
  window.kpMv = { full, fullSave, mua: () => { kind = "mua"; hand = true; }, head, pick, upd, vai, nvl, box, unitN, unit };
})();
