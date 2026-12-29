/*
 * Mục "Phiếu đã hủy, xóa, sửa" (CR-015, docs/spec/06 mục 6.10). Nạp sau kamy-chuyen.js; dữ liệu app qua window.KPAPP.
 * Danh sách và nội dung lấy từ /api/slips (server đã lọc quyền). Khôi phục, sửa lại đều đi qua hàm có sẵn của app để
 * tồn, công nợ, quỹ tính lại đúng như app; không tự ghi đè bản cũ lên phiếu hiện tại.
 */
(function () {
  "use strict";
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const A = () => window.KPAPP, toast = (s, ms = 5000) => g(() => A().toast(s, ms));
  const vnd = (n) => (+n || 0).toLocaleString("vi-VN"), money = (n) => vnd(Math.round(+n || 0)) + " đ";
  const P2 = (n) => String(n).padStart(2, "0");
  const day = (at) => { const d = new Date(at); return `${P2(d.getDate())}/${P2(d.getMonth() + 1)}/${d.getFullYear()}`; }, when = (at) => { const d = new Date(at); return `${P2(d.getHours())}:${P2(d.getMinutes())} ${day(at)}`; };
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const boss = () => !!(window.KPME?.owner || window.KPME?.role === "shop" || g(() => A().isOwn, false));
  const canSee = () => !!g(() => A().isOwn || A().R("h_view"), false);
  window.kpBoss = boss;

  const TAB = { huy: "Đã hủy", xoa: "Đã xóa", sua: "Đã sửa" };
  const KIND = {
    moves: "Phiếu kho, bán hàng", transfers: "Phiếu chuyển hàng", bmoves: "Phiếu chi nhánh", payments: "Thu chi", bpays: "Thu nợ chi nhánh", picks: "Phiếu sắp hàng", cutords: "Phiếu cắt hàng", ships: "Phiếu trở hàng",
    mprod: "Phiếu sản xuất", mpay: "Trả tiền công", matmv: "Phiếu NVL", msupay: "Trả tiền NCC NVL", capital: "Vốn, chi phí", products: "Mã hàng", partners: "Khách, NCC", mats: "Nguyên vật liệu", msup: "NCC nguyên vật liệu", munits: "Xưởng, nhà gia công", bom: "Định mức", branches: "Chi nhánh", chat: "Tin nhắn",
  };
  const SLIP = ["moves", "bmoves", "payments", "bpays", "picks", "cutords", "ships", "mprod", "mpay", "matmv", "msupay", "capital"];
  const KINDS = { huy: ["moves", "transfers"], xoa: Object.keys(KIND).filter((k) => k !== "moves" && k !== "transfers"), sua: SLIP };
  const S = { tab: "huy", days: 30, from: "", to: "", kind: "", br: "", q: "", items: [], next: "", seq: 0, err: "" };
  const dayMs = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };

  const brN = (id) => (id ? g(() => A().BRS[id].name, "") || "Chi nhánh đã xóa" : "Cửa hàng chính"), paN = (id) => (id ? g(() => A().PA[id].name, "") || "(đã xóa)" : "");
  const unitN = (id) => ({ CUT: "Phiếu cắt nháp", WH: "Kho", KHO: "Kho" })[id] || g(() => A().MU[id].name, "") || String(id || "");
  const no = (id) => g(() => A().ono(id), "") || "#" + String(id).slice(-5).toUpperCase();
  function title(r) {
    if (r.title) return r.title;
    const n = r.c === "moves" ? g(() => A().TYPES[r.ty], "") : r.c === "bmoves" ? g(() => A().BRTY[r.ty], "") : r.c === "transfers" ? (r.ty === "back" ? "Trả về kho tổng" : "Chuyển hàng cho chi nhánh") : "";
    return `${n || KIND[r.c] || "Phiếu"} ${no(r.id)}${r.pa ? " · " + paN(r.pa) : ""}`;
  }
  const sumT = (s) => [s?.qty ? vnd(s.qty) + " cái" : "", s?.amount ? money(s.amount) : ""].filter(Boolean).join(" · ");
  const CH = { lines: "hàng", partner: "khách, NCC", note: "ghi chú", amount: "số tiền", method: "hình thức", at: "ngày", reason: "lý do xuất", restock: "cộng lại kho", paid: "đã trả", cat: "hạng mục", supId: "nhà cung cấp", supplier: "nhà cung cấp", status: "trạng thái", br: "chi nhánh" };
  const chT = (ch) => [...new Set((ch || []).map(([p]) => CH[p.split(".")[0]]).filter(Boolean))].join(", ");

  async function api(u) { try { const r = await fetch(u, { cache: "no-store" }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; } catch { return { status: 0 }; } }
  async function load(more) {
    const seq = ++S.seq, qs = new URLSearchParams({ tab: S.tab, limit: "200" });
    if (S.days > 0) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - S.days + 1); qs.set("from", d.getTime()); }
    if (S.days < 0) { if (S.from) qs.set("from", dayMs(S.from)); if (S.to) { const t = new Date(dayMs(S.to)); t.setDate(t.getDate() + 1); qs.set("to", t.getTime() - 1); } }
    if (S.kind) qs.set("kind", S.kind);
    if (S.br) qs.set("br", S.br);
    if (more && S.next) qs.set("before", S.next);
    if (!more) { S.items = []; S.next = ""; S.err = "Đang tải…"; rows(); }
    const b = await api("/api/slips?" + qs);
    if (seq !== S.seq) return;
    if (b.status !== 200) { S.err = b.status === 403 ? "Tài khoản này chưa được cấp quyền Xem lịch sử chỉnh sửa." : "Không tải được danh sách, thử lại."; if (more) toast(S.err); return rows(); }
    S.err = ""; S.items = more ? S.items.concat(b.items) : b.items; S.next = b.next || "";
    rows();
  }
  function rows() {
    const w = document.querySelector("#kps [data-kpsl]"); if (!w) return;
    const T = norm(S.q).split(/\s+/).filter(Boolean);
    const L = S.items.filter((r) => { if (!T.length) return true; const s = norm([title(r), r.name, r.why, KIND[r.c], brN(r.br), paN(r.pa), no(r.id), ...(r.codes || [])].join(" ")); return T.every((t) => s.includes(t)); });
    const verb = { huy: "Hủy", xoa: "Xóa", sua: "Sửa" }[S.tab];
    w.innerHTML = (L.map((r) => `<div class="pr" data-kpsk="${h(r.key)}" role="button" tabindex="0"><div><div class="nm">${h(title(r))}</div><div class="sb">${[r.slipAt ? "Ngày phiếu " + day(r.slipAt) : "", r.br ? "📍 " + h(brN(r.br)) : "", h(sumT(r.sum))].filter(Boolean).join(" · ")}</div><div class="sb">${verb} lúc ${when(r.at)} · 👤 ${h(r.name)}${r.why ? ` · Lý do: <b>${h(r.why)}</b>` : ""}</div>${S.tab === "sua" && chT(r.ch) ? `<div class="sb">Đổi: ${h(chT(r.ch))}</div>` : ""}${r.done ? `<span class="kpsok">✓ Đã khôi phục${r.done > 1 ? " " + day(r.done) : ""}</span>` : r.gone ? '<span class="kpsno">Phiếu đã bị hủy, xóa sau đó</span>' : ""}</div><div>›</div></div>`).join("") ||
      `<p class="hint">${h(S.err || (S.next ? "Chưa thấy trong phần đã tải." : "Không có phiếu nào trong khoảng này."))}</p>`) + (S.next ? '<button class="btn g" data-kpsm data-nopin style="width:100%;margin-top:10px">Xem cũ hơn</button>' : "");
    const c = document.querySelector("#kps [data-kpsc]"); if (c) c.textContent = S.err ? "" : `${L.length} phiếu${S.next && T.length ? ", mới tìm trong phần đã tải" : ""}`;
  }
  // keep: vẽ lại danh sách đang có (từ chi tiết quay về), không tải lại.
  function open(tab, keep) {
    if (!canSee()) return toast("Tài khoản này chưa được cấp quyền Xem lịch sử chỉnh sửa.");
    if (window.navMark) window.navMark(open, [tab, keep]);
    if (TAB[tab] && tab !== S.tab) { S.tab = tab; S.kind = ""; keep = false; }
    const own = g(() => A().myBr(), "") && !boss(), opt = (v, t, cur) => `<option value="${h(v)}"${v === cur ? " selected" : ""}>${h(t)}</option>`;
    const brs = Object.entries(g(() => A().BRS, {}) || {});
    A().sheet(`<div id="kps" data-nodirty><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">🗂 Phiếu đã hủy, xóa, sửa</h2><button class="btn g" data-kpsx data-nopin>Đóng</button></div>
<div class="seg" style="margin:10px 0 6px">${Object.entries(TAB).map(([k, l]) => `<button data-kpst="${k}" data-nopin class="${k === S.tab ? "on" : ""}">${l}</button>`).join("")}</div>
<div class="seg" style="flex-wrap:wrap;margin:0 0 6px">${[[1, "Hôm nay"], [7, "7 ngày"], [30, "30 ngày"], [0, "Tất cả"]].map(([n, l]) => `<button data-kpsd="${n}" data-nopin class="${n === S.days ? "on" : ""}">${l}</button>`).join("")}</div>
<div class="kpsf"><input type="date" class="in" data-kpsfrom aria-label="Từ ngày" value="${h(S.from)}"><input type="date" class="in" data-kpsto aria-label="Đến ngày" value="${h(S.to)}">
<select class="in" data-kpskind aria-label="Loại phiếu">${opt("", "Mọi loại", S.kind)}${KINDS[S.tab].map((k) => opt(k, KIND[k], S.kind)).join("")}</select>
${own || !brs.length ? "" : `<select class="in" data-kpsbr aria-label="Nơi">${opt("", "Mọi nơi", S.br)}${opt("main", "Cửa hàng chính", S.br)}${brs.map(([id, b]) => opt(id, b.name + (b.status === "deleted" ? " (đã xóa)" : ""), S.br)).join("")}</select>`}</div>
<input class="in" type="search" data-kpsq placeholder="Tìm: mã hàng, tên khách, người làm, lý do…" value="${h(S.q)}" style="margin-top:6px"><div class="hint" data-kpsc style="margin:6px 0"></div><div data-kpsl></div></div>`);
    const sh = document.getElementById("sh"), w = document.getElementById("kps");
    sh.onclick = (e) => {
      const b = e.target.closest("button,[data-kpsk]"); if (!b) return; const d = b.dataset;
      if ("kpsx" in d) return A().close();
      if (d.kpst) return open(d.kpst);
      if (d.kpsd !== undefined) { S.days = +d.kpsd; S.from = S.to = ""; return open(S.tab); }
      if ("kpsm" in d) { b.disabled = true; return load(true); }
      if (d.kpsk) { S.y = sh.scrollTop; return one(d.kpsk); }
    };
    w.onchange = (e) => {
      const d = e.target.dataset;
      if ("kpsfrom" in d || "kpsto" in d) { S["kpsfrom" in d ? "from" : "to"] = e.target.value; S.days = S.from || S.to ? -1 : 30; w.querySelectorAll("[data-kpsd]").forEach((b) => b.classList.toggle("on", +b.dataset.kpsd === S.days)); load(); }
      if ("kpskind" in d) { S.kind = e.target.value; load(); }
      if ("kpsbr" in d) { S.br = e.target.value; load(); }
    };
    w.querySelector("[data-kpsq]").oninput = (e) => { S.q = e.target.value; rows(); };
    if (keep && !S.err) { rows(); sh.scrollTop = S.y || 0; } else load();
  }

  /* ---------- nội dung một phiếu ---------- */
  function info(c, d, pays) {
    const M = { cash: "Tiền mặt", transfer: "Chuyển khoản" }, o = [], add = (l, v) => v !== undefined && v !== null && v !== "" && o.push([l, String(v)]);
    add("Ngày phiếu", d.at && day(d.at));
    if (c === "products") { add("Mã", d.code); add("Giá bán", d.price && money(d.price)); add("Giá vốn", d.cost && money(d.cost)); add("Màu", (d.colors || []).join(", ")); add("Size", (d.sizes || []).join(", ")); }
    add("Tên", d.name); add("SĐT", d.phone); add("Địa chỉ", d.address); add("Nội dung", c === "chat" ? d.text : "");
    if (["moves", "bmoves", "payments", "bpays", "picks", "ships"].includes(c)) add("Khách, NCC", d.partner ? paN(d.partner) : "");
    add("Chi nhánh", d.br || d.branch ? brN(d.br || d.branch) : ""); add("Nơi giao", d.from && unitN(d.from)); add("Nơi nhận", d.to && unitN(d.to)); add("Xưởng", d.unit && typeof d.unit === "string" ? unitN(d.unit) : "");
    add("Hạng mục", d.cat); add("Nhà cung cấp", d.supId ? g(() => A().MSUP[d.supId].name, "") || d.supplier : d.supplier);
    add("Lý do xuất", c === "moves" && d.type === "out" ? g(() => A().REASON[d.reason], "") : ""); add("Cộng lại kho", d.type === "ret" && d.restock != null ? (d.restock ? "có" : "không") : "");
    if (c === "transfers" && d.type === "back") add("Trả về", d.dest === "good" ? "Kho chính phẩm" : "Hàng hỏng");
    add("Số tiền", d.amount != null ? money(d.amount) : ""); add("Phí chuyển", d.fee ? money(d.fee) : ""); add("Đã trả", c === "matmv" && d.paid != null ? money(d.paid) : ""); add("Hình thức", M[d.method]);
    if (pays?.length) add("Thu chi kèm phiếu", pays.map((y) => money(y.amount) + (M[y.method] ? " " + M[y.method].toLowerCase() : "")).join("; "));
    add("Ghi chú", typeof d.note === "string" ? d.note : ""); add("Người lập", d.byName);
    return o;
  }
  function lineMap(d) {
    const m = new Map();
    for (const l of Array.isArray(d?.lines) ? d.lines : []) {
      const k = l.mat ? g(() => A().MATS[l.mat].code + " " + (A().MATS[l.mat].name || ""), "") || l.mat : [l.code, l.color, l.size === "" ? "(không size)" : l.size].filter(Boolean).join(" "), p = l.bp ?? l.unit ?? l.price ?? l.rate, x = m.get(k + "|" + (p ?? ""));
      m.set(k + "|" + (p ?? ""), { k, q: (x?.q || 0) + (+(l.bq ?? l.qty) || 0), p });
    }
    return [...m.values()].reduce((o, v) => { (o[v.k] ||= []).push(v); return o; }, {});
  }
  const cell = (L) => (L || []).map((v) => `<b>${vnd(v.q)}</b>${+v.p ? ` × ${vnd(v.p)}` : ""}`).join("<br>");
  function table(c, old, now) {
    const two = !!now, I = info(c, old, old.pays), J = two ? info(c, now) : [], a = lineMap(old), b = two ? lineMap(now) : {};
    const tr = (l, x, y) => `<tr${two && x !== y ? ' class="kpsdf"' : ""}><td>${h(l)}</td><td>${x || "–"}</td>${two ? `<td>${y || "–"}</td>` : ""}</tr>`;
    const row = (l) => { const f = (z) => h(z.find(([k]) => k === l)?.[1] || ""); return tr(l, f(I), f(J)); };
    return `<table class="kpst"><thead><tr><th></th><th>${two ? "Trước khi sửa" : "Nội dung"}</th>${two ? "<th>Hiện tại</th>" : ""}</tr></thead><tbody>${[...new Set([...I, ...J].map(([l]) => l))].map(row).join("")}</tbody>${Object.keys({ ...a, ...b }).length ? `<thead><tr><th>Hàng</th><th>SL${two ? "" : " × giá"}</th>${two ? "<th>SL</th>" : ""}</tr></thead><tbody>${Object.keys({ ...a, ...b }).map((k) => tr(k, cell(a[k]), cell(b[k]))).join("")}</tbody>` : ""}</table>`;
  }
  async function one(key) {
    const seq = ++S.seq, b = await api("/api/slips/one?key=" + encodeURIComponent(key));
    if (seq !== S.seq || !document.getElementById("kps")) return;
    if (b.status !== 200) return toast(b.status === 404 ? "Không còn mục này, hoặc không có quyền xem." : "Không tải được phiếu, thử lại.");
    const { row: r, old, now, log } = b, has = Object.keys(old).length > 0, cut = r.tab === "sua" && !has;
    if (["cutords", "ships"].includes(r.c)) g(() => A().slLoad());
    const btn = r.back === "khoiphuc" ? '<button class="btn" data-kpsr>Khôi phục</button>' : r.back === "sua" ? '<button class="btn" data-kpse>Sửa lại theo bản cũ</button>' : r.back === "laplai" ? '<button class="btn" data-kpsn data-nopin>Lập lại phiếu</button>' : "";
    const note = r.done ? `✓ Đã khôi phục${r.done > 1 ? " lúc " + when(r.done) : ""}.` : r.gone ? "Phiếu đã bị hủy hoặc xóa sau lần sửa này. Muốn dùng lại thì khôi phục ở thẻ Đã hủy hoặc Đã xóa trước." : cut ? "Lần sửa này có từ trước khi phần mềm giữ bản cũ, chỉ xem được ở Lịch sử chỉnh sửa." :
      r.back === "sua" ? "Bấm nút dưới để mở phiếu với số cũ đã điền sẵn. Chưa lưu gì cho tới khi bấm Lưu trong phiếu." : r.back === "laplai" ? "Hàng đã về chỗ cũ khi hủy nên không khôi phục thẳng. Lập lại thì có phiếu mới, hai bên xác nhận từ đầu." :
      r.back ? "" : !boss() ? "Chỉ Admin, Chủ shop khôi phục hoặc sửa lại được." : r.tab === "sua" ? "Phiếu này không sửa trực tiếp được ở đây." : "Mục này không khôi phục được.";
    A().sheet(`<div id="kps1" data-nodirty data-key="${h(key)}"><button class="btn g s" data-kpsb data-nopin>‹ Danh sách</button><h2 style="margin:10px 0 4px">${h(title(r))}</h2>
<p class="hint" style="margin:0 0 4px">${TAB[r.tab]} lúc ${when(r.at)} · 👤 ${h(r.name)}</p>${r.why ? `<p style="margin:0 0 8px">Lý do: <b>${h(r.why)}</b></p>` : ""}
${has ? table(r.c, old, r.tab === "sua" && !r.gone ? now || {} : null) : ""}${log?.detail ? `<p class="hint" style="white-space:pre-wrap">${h(log.detail)}</p>` : ""}${note ? `<div class="note">${h(note)}</div>` : ""}
<div class="row" style="margin-top:14px">${btn}<button class="btn g" data-kpsb data-nopin>Đóng</button></div></div>`);
    const sh = document.getElementById("sh"); sh.scrollTop = 0;
    sh.onclick = async (e) => {
      const t = e.target.closest("button"); if (!t) return; const d = t.dataset;
      if ("kpsb" in d) return open(r.tab, true);
      if (t.disabled) return; t.disabled = true;
      try {
        if ("kpsr" in d) await restore(r, log);
        if ("kpse" in d) await edit(r, old, now);
        if ("kpsn" in d) await again(old);
      } catch (err) { toast("Chưa làm được: " + (err?.message || "thử lại")); }
      t.disabled = false;
    };
  }

  /* ---------- khôi phục, mở lại ---------- */
  const wait = async (f, ms = 4000) => { for (const t = Date.now(); ; await new Promise((r) => setTimeout(r, 100))) { const v = g(f); if (v || Date.now() - t > ms) return v; } };
  async function restore(r, log) {
    if (r.kind === "bmove") { const m = await wait(() => A().BM.find((x) => x.id === r.id)); if (!m) return toast("Phiếu này đã bị xóa hẳn, không khôi phục được."); await A().brRestore(m); }
    else if (r.kind === "cutord" || r.kind === "ship") {
      const k = await wait(() => A()[r.kind === "ship" ? "SH" : "CO"].find((x) => x.id === r.id)); if (!k) return toast("Phiếu này đã bị xóa hẳn, không khôi phục được.");
      if (!(await A().ask(`Khôi phục lại <b>${h(title(r))}</b> như trước khi bị xóa?`, "Khôi phục", "Khôi phục phiếu?"))) return;
      await A().db.doc(r.c + "/" + r.id).update({ status: k.prev && k.prev !== "deleted" ? k.prev : "open", hist: A().slH(k, "Khôi phục phiếu") });
      toast("Đã khôi phục: " + title(r), 4000);
    } else {
      if (r.kind === "move") { // app bỏ qua màu, size không còn: công nợ đổi mà kho không đổi
        const bad = usable("moves", log?.data?.move?.lines)[1];
        if (bad.length) return toast(`Không khôi phục được: ${bad.join(", ")} không còn trong danh mục. Thêm lại mã, màu, size đó trước.`, 8000);
      }
      await A().restoreLog(log);
    }
    const b = await api("/api/slips/one?key=" + encodeURIComponent(r.key));
    if (!b.row?.done) return;
    if (log && !log.restoredAt && b.row.done === 1) await A().db.doc("logs/" + log.id).update({ restoredAt: Date.now(), restoredBy: g(() => A().me, "") || "", restoredByName: g(() => A().myNm(), "") }).catch(() => {});
    open(r.tab);
  }
  // Bỏ dòng có mã, màu, size không còn; trả [dòng còn dùng được, tên dòng đã bỏ].
  function usable(c, L) {
    const ok = [], bad = [];
    for (const l of L || []) {
      const p = l.mat ? g(() => A().MATS[l.mat]) : g(() => A().P[l.code]);
      const fit = p && (l.mat || c === "cutords" || ((!p.colors?.length || p.colors.includes(l.color)) && (!l.size || !p.sizes?.length || p.sizes.includes(l.size))));
      if (fit) ok.push(l); else bad.push(l.mat || [l.code, l.color, l.size].filter(Boolean).join(" "));
    }
    return [ok, [...new Set(bad)]];
  }
  const put = (id, v) => { const e = document.getElementById(id); if (!e || e.disabled) return; e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
  const tap = (s) => document.querySelector("#sh " + s)?.click();
  const numT = (n) => (+n || 0).toLocaleString("vi-VN");
  async function edit(r, old, cur) {
    if (!cur || cur.status === "deleted") return toast("Phiếu này vừa bị hủy hoặc xóa. Khôi phục ở thẻ Đã hủy, Đã xóa trước.");
    const [lines, bad] = usable(r.c, old.lines), id = r.id, X = A(), gone = old.partner && !g(() => X.PA[old.partner]), partner = gone ? "" : old.partner || "";
    if (old.lines?.length && !lines.length) return toast(`Không mở được: ${bad.join(", ")} không còn trong danh mục.`, 7000);
    const k = { ...cur, id }, kbCu = (o, m) => { if (!window.kpKb) return undefined; const b = window.kpKb.of({ ...o, id, type: m.type, br: m.br }); b.cu = window.kpKb.of(m).cu; return b; }; // kênh, phí, hoa hồng, giảm giá của bản cũ (CR-083)
    if (r.c === "moves") {
      const pays = X.PY.filter((y) => y.move === id), m = X.MV.find((x) => x.id === id); if (!m) return toast("Phiếu chưa tải xong, thử lại.");
      X.openConfirm({ edit: m, type: m.type, reason: old.reason || "store", partner, restock: old.restock !== false, note: old.note || "", kb: kbCu(old, m), items: lines.map((l) => ({ code: l.code, color: l.color, size: l.size, qty: +l.qty || 0, price: +(l.unit0 ?? l.unit) || 0, tang: l.tang })), paid: pays.reduce((a, y) => a + (+y.amount || 0), 0), method: pays[0]?.method || "cash" });
    } else if (r.c === "bmoves") {
      const m = await wait(() => X.BM.find((x) => x.id === id)); if (!m) return toast("Phiếu chưa tải xong, thử lại.");
      await X.brNew(m.type, m.br, { edit: id, partner, lines, kb: kbCu(old, m), note: old.note || "", restock: old.restock !== false, paid: X.bPaidOf(m), method: X.BPY.find((y) => y.bmove === id && y.status !== "deleted")?.method });
    } else if (r.c === "payments") { X.viewPay(id); put("vp-a", numT(old.amount)); put("vp-n", old.note || ""); tap(`#vp-m [data-m="${old.method === "transfer" ? "transfer" : "cash"}"]`); }
    else if (r.c === "capital") {
      X.capForm(old.kind, { id }); tap(`#ick [data-k="${CSS.escape(old.kind || "exp")}"]`); tap(`#icm [data-m="${old.method === "transfer" ? "transfer" : "cash"}"]`);
      if (old.paid != null) tap(`#icp [data-pd="${old.paid ? 1 : 0}"]`);
      put("ica", numT(old.amount)); put("icc2", old.cat || ""); put("icn", old.note || ""); if (old.at) { const d = new Date(old.at); put("icd", `${d.getFullYear()}-${P2(d.getMonth() + 1)}-${P2(d.getDate())}`); }
    } else if (r.c === "matmv") {
      const c = (v) => String(v).replace(".", ",");
      X.matMove(cur.type, { edit: k, lines: lines.map((l) => (cur.type === "buy" ? { mat: l.mat, qty: c(l.bq != null ? l.bq : l.qty), price: l.bp != null ? l.bp : Math.round(+l.price || 0) } : { mat: l.mat, qty: c(l.qty) })), method: old.method, supId: old.supId, supplier: old.supplier, note: old.note });
    } else if (r.c === "picks") await X.loadPick({ ...old, id, lines, partner }, "pick");
    else if (r.c === "cutords") await X.coEdit({ ...old, id, lines });
    else if (r.c === "ships") await X.shEdit({ ...old, id, lines, partner, br: old.br || "" });
    else return;
    if (document.getElementById("kps1")) return; // form không mở được, app đã báo lý do
    NOTE = NBOX[r.c] ? { c: r.c, id, v: old.note || "" } : null;
    toast(`Đã điền số cũ. Xem lại rồi bấm lưu.${bad.length ? ` Đã bỏ ${bad.join(", ")} vì không còn trong danh mục.` : ""}${gone ? " Khách, NCC cũ đã bị xóa, hãy chọn lại." : ""}`, 8000);
  }
  // Ba loại này ghi chú nằm ở hộp hỏi cuối, app điền ghi chú hiện tại: thay bằng ghi chú cũ khi hộp đó hiện ra.
  const NBOX = { picks: "pk-n", cutords: "co-n", ships: "sh-n" };
  let NOTE = null;
  function oldNote() {
    const e = NOTE && document.getElementById(NBOX[NOTE.c]); if (!e || e.dataset.kpn) return;
    if (A().editId(NOTE.c) !== NOTE.id) return void (NOTE = null);
    e.dataset.kpn = 1; e.value = NOTE.v; e.addEventListener("input", () => { if (NOTE) NOTE.v = e.value; });
  }
  async function again(t) {
    const [lines, bad] = usable("transfers", t.lines), X = A();
    if (!lines.length) return toast(`Không lập lại được: ${bad.join(", ")} không còn trong danh mục.`, 7000);
    if (!g(() => X.BRS[t.br]) || X.BRS[t.br].status === "deleted") return toast("Chi nhánh của phiếu này đã bị xóa, không lập lại được.");
    await X.brNew(t.type, t.br, { lines, note: t.note || "", dest: t.dest || "dmg" });
    if (document.getElementById("kps1")) return;
    if (t.fee) g(() => { // CR-014 B: điền lại cả đơn vị vận chuyển, số đã trả; phiếu cũ chưa có feePd thì coi như trả đủ
      const c = t.car && window.kpRaw?.("carriers")?.[t.car];
      X.BS.fee = t.fee; X.BS.feeM = t.feeM; X.BS.car = c && c.status !== "deleted" ? t.car : ""; X.BS.feePd = t.feePd === undefined ? +t.fee : +t.feePd || 0; X.brDraw();
    });
    toast(`Đã điền lại phiếu cũ. Xem lại rồi bấm lưu để gửi phiếu mới.${bad.length ? ` Đã bỏ ${bad.join(", ")} vì không còn trong danh mục.` : ""}`, 7000);
  }

  /* ---------- chỗ mở ---------- */
  const mk = (id, css) => { const b = document.createElement("button"); b.id = id; b.className = "btn g"; b.dataset.nopin = ""; b.style.cssText = css; b.textContent = "🗂 Phiếu đã hủy, xóa, sửa"; b.onclick = async (e) => { e.stopPropagation(); if (await A().leaveOk("Mở mục này")) open(); }; return b; };
  function buttons() {
    if (!window.KPME && !g(() => A().isOwn, false)) return;
    document.body.classList.toggle("kpnb", !boss());
    const see = canSee(), set = document.getElementById("setw"), br = document.body.classList.contains("bronly") && document.querySelector('#sh #brw[data-brv="view"]');
    if (see) g(() => A().brLoad()); // tên chi nhánh; app chỉ nạp khi mở màn chi nhánh
    if (!see) return ["kpsb1", "kpsb2", "kpsb3"].forEach((i) => document.getElementById(i)?.remove());
    if (set && !document.getElementById("kpsb1")) { const b = mk("kpsb1", "width:100%"), s = document.createElement("div"); s.className = "sec"; s.appendChild(b); s.insertAdjacentHTML("beforeend", '<div class="hint" style="margin:6px 0 0">Tra theo ngày, xem lại nội dung, khôi phục hoặc sửa lại phiếu.</div>'); set.querySelector("h2").after(s); }
    if (br && !document.getElementById("kpsb2")) br.appendChild(mk("kpsb2", "width:100%;margin-top:8px"));
    const lg = document.getElementById("lgw"); // Nhật ký hủy, xóa cũ ở màn Nhân viên: thay bằng nút mở mục này
    if (boss() && lg && document.getElementById("v-nhanvien")?.classList.contains("on") && !document.getElementById("kpsb3")) lg.before(mk("kpsb3", "width:100%;margin-top:12px"));
  }
  const css = document.createElement("style");
  css.textContent = `#lgw{display:none!important}.kpnb [data-bdrs],.kpnb [data-cors],.kpnb [data-shrs]{display:none!important}
#kps .pr{width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto}#kps .nm,#kps .sb{white-space:normal;overflow-wrap:anywhere}
.kpsf{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px}.kpsf .in{min-width:0;margin:0;width:100%}
.kpsok,.kpsno{display:inline-block;margin-top:3px;font-size:13px;font-weight:700;color:var(--ok,#15803d)}.kpsno{color:var(--bad,#b91c1c)}
.kpst{width:100%;border-collapse:collapse;font-size:15px;margin:6px 0}.kpst td,.kpst th{padding:6px 4px;border-top:1px solid var(--line,#e5e5e5);text-align:left;vertical-align:top;overflow-wrap:anywhere}.kpst td:first-child{color:var(--mut,#6b6b6b);width:34%}.kpst .kpsdf td{background:#fef3c7;color:#1f2937}`;
  document.head.appendChild(css);
  (function start() {
    const sh = document.getElementById("sh");
    if (!g(() => A().db, null) || !sh) return setTimeout(start, 200);
    new MutationObserver(() => { g(buttons); g(oldNote); }).observe(sh, { childList: true });
    setInterval(() => g(buttons), 1000);
  })();
  window.kpPhieu = { open: (t) => open(t) };
})();
