/*
 * Bảng tiêu hao NVL của một mã hàng (CR-032): NVL hay dùng lên đầu, NVL đã tích dồn thành khối "Đã chọn", nhóm phụ kiện tích sẵn.
 * Danh sách, ô tích, nút Lưu vẫn của app (bomEdit); ở đây chỉ xếp lại các dòng có sẵn trong #maskl, không vẽ lại ô nhập.
 * Nhóm ở nhóm dữ liệu matgroups { name, mats: [mã NVL], at, by }: chỉ nhớ danh sách NVL, không nhớ số lượng.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], toast = (s, ms = 4000) => A().toast(s, ms);
  const groups = () => Object.entries(window.kpRaw("matgroups")).filter(([, x]) => x && x.name).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name), "vi"));
  // Số mã hàng đang dùng từng NVL, đếm từ định mức đã lưu.
  function uses() { const n = {}; for (const [code, b] of Object.entries(A().BOM)) if (A().P[code]) for (const id of new Set((b.mats || []).map((x) => x.mat))) n[id] = (n[id] || 0) + 1; return n; }
  let order = [], fix = false; // order: thứ tự gốc của danh sách; fix: đang chọn nhóm để sửa
  const rowOf = (id) => $(`#maskl [data-mk="${CSS.escape(id)}"]`)?.closest(".row");

  function lay() { // xếp dòng: đã tích ở trên, còn lại theo hay dùng
    const w = $("#maskl"); if (!w) return;
    const on = [], off = []; for (const id of order) { const r = rowOf(id); if (r) ($("[data-mk]", r).checked ? on : off).push(r); }
    const a = $("#kpnna"), b = $("#kpnnb"); a.textContent = `Đã chọn (${on.length})`; a.hidden = !on.length; b.hidden = !on.length || !off.length;
    const want = [a, ...on, b, ...off]; if (want.some((x, i) => w.children[i] !== x)) w.append(...want);
  }
  function bar() {
    const e = $("#kpnng"); if (!e) return; const L = groups(); if (!L.length) fix = false;
    e.innerHTML = `${L.map(([id, x]) => `<button type="button" class="chip" data-kpnn="${h(id)}" data-nopin>${fix ? "✎ " : ""}${h(x.name)}</button>`).join("")}<button type="button" class="chip" data-kpnnew data-nopin>+ Tạo nhóm</button>${L.length ? `<button type="button" class="chip${fix ? " on" : ""}" data-kpnnfix data-nopin>${fix ? "Xong" : "Sửa nhóm"}</button>` : ""}<div class="hint" style="margin:0;flex:1 1 100%">${fix ? "Bấm nhóm cần sửa." : L.length ? "Bấm một nhóm để tích sẵn các NVL của nhóm." : "Nhóm phụ kiện (quần bò, áo, váy…): tạo một lần, lần sau bấm là tích sẵn."}</div>`;
  }
  function open() { // app vừa vẽ xong bảng
    const w = $("#maskl"); if (!w) return; const n = uses(); fix = false;
    order = $$("[data-mk]", w).map((k) => k.dataset.mk).sort((a, b) => (n[b] || 0) - (n[a] || 0)); // sort giữ thứ tự mã A→Z khi bằng nhau
    for (const id of order) if (n[id]) $("span", rowOf(id)).insertAdjacentHTML("beforeend", `<small class="kpnnu">dùng ở ${n[id]} mã</small>`);
    for (const [id, t] of [["kpnna", ""], ["kpnnb", "Chưa chọn"]]) { const e = document.createElement("div"); e.id = id; e.className = "kpnnh"; e.textContent = t; w.append(e); }
    w.insertAdjacentHTML("beforebegin", '<div class="kpoc" id="kpnng"></div>'); bar(); lay();
    w.addEventListener("change", (e) => { if (e.target.dataset.mk !== undefined) lay(); });
    // Gõ số thì app tự tích; chờ rời ô mới xếp lại để không mất con trỏ.
    w.addEventListener("focusout", () => setTimeout(() => { if (!w.contains(document.activeElement) || document.activeElement.dataset.mq === undefined) lay(); }, 0));
  }
  function apply(id) {
    const x = window.kpRaw("matgroups")[id]; if (!x) return; let n = 0;
    for (const m of x.mats || []) { const k = $(`#maskl [data-mk="${CSS.escape(m)}"]`); if (k && !k.checked) { k.checked = true; n++; } }
    if (n) A().dirty = true; lay(); toast(n ? `Đã tích ${n} NVL của nhóm ${x.name}` : `NVL của nhóm ${x.name} đã tích đủ`);
  }

  /* ---------- tạo, sửa nhóm: mở ở lớp trên, bảng đang nhập bên dưới giữ nguyên ---------- */
  function form(id) {
    const x = id ? window.kpRaw("matgroups")[id] : null, M = A().MATS, s = $("#sh2"), ov = $("#ov2"), T = new Set((x ? x.mats || [] : $$("#maskl [data-mk]").filter((k) => k.checked).map((k) => k.dataset.mk)).filter((m) => M[m]));
    const L = [...order.filter((m) => T.has(m)), ...order.filter((m) => !T.has(m))], close = () => { ov.classList.remove("on"); s.onclick = null; };
    s.innerHTML = `<div id="kpnnf"><h2 style="font-size:20px;margin:0 0 8px">${x ? "Sửa nhóm phụ kiện" : "Tạo nhóm phụ kiện"}</h2><label class="f" for="kpnnn">Tên nhóm</label><input class="in" id="kpnnn" maxlength="60" value="${h(x?.name || "")}" placeholder="VD: Quần bò" autocomplete="off"><label class="f">Nguyên vật liệu của nhóm</label>${L.map((m) => `<label class="kpnnr"><input type="checkbox" data-kpnm="${h(m)}"${T.has(m) ? " checked" : ""}><span><b>${h(M[m].code)}</b> ${h(M[m].name || "")}</span></label>`).join("")}<div class="row" style="margin-top:14px"><button type="button" class="btn" data-y>Lưu nhóm</button>${x ? '<button type="button" class="btn r" data-del>Xóa nhóm</button>' : ""}<button type="button" class="btn g" data-n>Hủy</button></div></div>`;
    ov.classList.add("on"); if (!x) $("#kpnnn").focus();
    s.onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; if ("n" in b.dataset) return close();
      const ref = A().db.collection("matgroups"), run = async (f, ok) => { b.disabled = true; try { await f(); close(); bar(); toast(ok); } catch (err) { b.disabled = false; toast(err?.kpMsg || "Chưa lưu được, kiểm tra mạng rồi bấm lại."); } };
      if ("del" in b.dataset) { if (b.dataset.sure) return run(() => A().db.doc("matgroups/" + id).delete(), `Đã xóa nhóm ${x.name}`); b.dataset.sure = 1; b.textContent = "Bấm lần nữa để xóa"; return; }
      if (!("y" in b.dataset)) return;
      const name = $("#kpnnn").value.trim(), mats = $$("#kpnnf [data-kpnm]").filter((k) => k.checked).map((k) => k.dataset.kpnm);
      if (!name) return toast("Nhập tên nhóm"); if (!mats.length) return toast("Tích ít nhất một nguyên vật liệu");
      if (groups().some(([k, y]) => k !== id && A().norm(y.name) === A().norm(name))) return toast("Đã có nhóm tên này");
      const doc = { name, mats, at: Date.now(), by: A().me || "" };
      run(() => (id ? A().db.doc("matgroups/" + id) : ref.doc()).set(doc), `Đã lưu nhóm ${name}`);
    };
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#kpnng button"), d = b?.dataset; if (!d) return; e.stopPropagation(); e.preventDefault();
    if ("kpnnew" in d) return form(""); if ("kpnnfix" in d) { fix = !fix; return bar(); }
    if (d.kpnn) fix ? form(d.kpnn) : apply(d.kpnn);
  }, true);

  const st = document.createElement("style");
  st.textContent = ".kpnnh{font-weight:700;font-size:14px;margin:8px 0 6px}.kpnnh[hidden]{display:none}#kpnnb{border-top:1px solid var(--line,#e5e7eb);padding-top:8px}.kpnnu{display:block;color:#64748b;font-size:12px}.kpnnr{display:flex;gap:10px;align-items:center;min-height:40px;overflow-wrap:anywhere}.kpnnr input{width:22px;height:22px;flex:none}";
  document.head.appendChild(st);
  window.kpNn = { open };
})();
