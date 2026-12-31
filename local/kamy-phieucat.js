/*
 * Phiếu chờ cắt mở ra có sẵn mã, màu, size, vải (CR-065). Màn Báo cắt liệt kê phiếu đang chờ; gõ trúng mã có phiếu mà chưa điền gì thì điền đủ theo phiếu.
 * Dùng coEdit(k, true) của app (qua window.KPPC) nên số, vải, cây đi đúng đường "Báo cắt theo phiếu". Bản nháp giữ thêm số theo size, vải và phiếu đang cắt.
 */
(() => {
  const g = (f, d) => { try { return f() ?? d; } catch { return d; } }, A = () => window.KPAPP, $ = (s) => document.querySelector(s), J = (v) => JSON.stringify(v ?? null);
  const h = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), n = (v) => (+v || 0).toLocaleString("vi-VN");
  const PRD = () => A().PRD, raw = () => g(() => window.kpRaw("cutords"), {}) || {}, qty = (k) => (k.lines || []).reduce((a, l) => a + (+l.qty || 0), 0);
  const full = (o) => Object.values(o || {}).some((x) => (Array.isArray(x) ? x.length : +x > 0)), empty = () => !full(PRD().q) && !full(PRD().froll) && !full(PRD().cfab);
  const sig = () => J([PRD().q, PRD().csz, PRD().froll, PRD().cfab, PRD().fper]);
  let filled = ""; // số vừa điền theo phiếu; còn nguyên nghĩa là người dùng chưa sửa gì
  // Số từng size của một màu trên phiếu: "S 20 · M 30", theo thứ tự size của mã
  const sizes = (k, code, color) => { const o = k?.csz?.[code + "|" + color] || {}, S = g(() => A().P[code].sizes, []) || []; return [...S, ...Object.keys(o).filter((z) => !S.includes(z))].filter((z) => +o[z] > 0).map((z) => [z, +o[z]]); };
  const sz = (k, code, color) => { const L = sizes(k, code, color); return L.length ? `<small style="display:block;white-space:normal">${L.map(([z, q]) => `${h(z)} ${n(q)}`).join(" · ")}</small>` : ""; };
  async function load(k) {
    const P = PRD(), skip = P.coskip || []; P.codes = []; P.q = {}; P.csz = {}; P.froll = {}; P.cfab = {}; // chưa điền gì hoặc còn nguyên số của phiếu trước: khỏi hỏi thoát
    await window.KPPC.coEdit(k, true); P.cauto = true; P.coskip = skip; filled = sig(); A().renderProd();
  }
  let busy = false;
  const go = (id) => { const k = raw()[id]; if (!k || k.status !== "open" || busy) return false; busy = true; setTimeout(() => load({ ...k, id }).catch(console.warn).finally(() => { busy = false; }), 0); return true; };
  const KEEP = ["csz", "qman", "cdone", "cauto", "coskip", "cord", "cocols", "coall", "cfab", "fcodes", "fccol", "frrem", "flost", "mau"];
  window.kpPc = {
    // Sửa phiếu báo cắt đã lưu (CR-101): mở /suacat. Chưa đặt mật mã thì đặt trước, vì lưu bản sửa cần mật mã và lý do.
    sua: async (id) => {
      if (!(await A().leaveOk("Sửa phiếu cắt"))) return;
      if (window.KPME?.guard && A().isOwn && window.pinSet) { const r = await fetch("/api/pin", { cache: "no-store" }).then((x) => x.json()).catch(() => ({})); if (r.set === false && !(await new Promise((x) => window.pinSet(x)))) return; }
      location.assign("/suacat?id=" + encodeURIComponent(id));
    },
    sz,
    auto: (k) => { if (window.KPCUT || !empty()) return; const C = new Set((k.lines || []).map((l) => l.code)); if ((PRD().codes || []).every((c) => C.has(c))) go(k.id); },
    link: (id) => (empty() || sig() === filled) && go(id),
    skip: () => { if (sig() !== filled) return; const P = PRD(); Object.assign(P, { q: {}, csz: {}, qman: {}, froll: {}, cfab: {}, fper: {}, fabs: [], cocols: null }); },
    keep: () => Object.fromEntries(KEEP.filter((k) => PRD()[k] != null).map((k) => [k, JSON.parse(J(PRD()[k]))])),
    back: (d) => { const P = PRD(), open = (id) => raw()[id]?.status === "open"; for (const k of KEEP) if (d[k] != null) P[k] = d[k]; if (P.cdone && !open(P.cdone)) { P.cdone = null; P.cauto = false; P.cocols = null; } if (P.cord?.id && !open(P.cord.id)) P.cord = null; },
    list: () => {
      $("#kpcho")?.remove(); const P = PRD(), top = $("#mtop"); if (!top || window.KPCUT || P.tab !== "cat" || P.op !== "in" || P.cord || P.cdone || !g(() => A().R("m_edit"), false)) return;
      const L = Object.entries(raw()).filter(([, k]) => k?.status === "open").map(([id, k]) => ({ ...k, id })).sort((a, b) => (+a.at || 0) - (+b.at || 0)); if (!L.length) return;
      const mau = (k) => [...new Set((k.lines || []).map((l) => l.color))].join(", "), vai = (k) => [...new Set(Object.values(k.cfab || {}).flat().map((x) => x?.f).concat(k.fabs || []))].map((f) => g(() => A().MATS[f].code, "")).filter(Boolean).join(", ");
      top.insertAdjacentHTML("beforeend", `<div id="kpcho" style="margin-top:10px"><h3 style="margin:0 0 4px">Phiếu chờ cắt (${n(L.length)})</h3><div class="hint" style="margin:0 0 4px">Bấm vào phiếu để báo cắt, mã, màu, size và vải đã có sẵn.</div>${L.slice(0, 8).map((k) => `<div class="pr" role="button" tabindex="0" data-kpcho="${h(k.id)}" style="width:100%;cursor:pointer;grid-template-columns:minmax(0,1fr) auto"><div><div class="nm">${h([...new Set((k.lines || []).map((l) => l.code))].join(", "))}</div><div class="sb">${h(mau(k))}${vai(k) ? " · vải " + h(vai(k)) : ""}${k.note ? " · " + h(k.note) : ""}</div></div><b>${qty(k) ? n(qty(k)) + " cái" : "Chưa ghi số"}</b></div>`).join("")}${L.length > 8 ? `<button type="button" class="btn g" data-kpchoall style="width:100%;margin-top:8px">Xem cả ${n(L.length)} phiếu</button>` : ""}</div>`);
    },
  };
  const open = (e) => {
    if ("kpchoall" in (e.target.closest?.("[data-kpchoall]")?.dataset || {})) return window.KPPC.coList();
    const b = e.target.closest?.("[data-kpcho]"), k = b && raw()[b.dataset.kpcho]; if (k) { e.preventDefault(); window.KPPC.coEdit({ ...k, id: b.dataset.kpcho }, true); }
  };
  document.addEventListener("click", open); document.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") open(e); });
  // Vừa ở màn sửa phiếu về: báo kết quả, mở lại đúng phiếu đó
  (async () => {
    let o = null; try { o = JSON.parse(sessionStorage.getItem("kpsc") || "null"); sessionStorage.removeItem("kpsc"); } catch { /* máy chặn bộ nhớ */ } if (!o || window.KPCUT) return;
    for (let i = 0; i < 100 && !g(() => A().loaded && A().MP.some((x) => x.id === o.id), false); i++) await new Promise((r) => setTimeout(r, 100));
    if (o.t === "xong") A().toast("Đã sửa phiếu cắt", 4000); else if (o.t) A().toast("Phiếu cắt này không sửa được nữa", 6000);
    const d = A().MP.find((x) => x.id === o.id); if (d) A().viewMDoc(d);
  })();
  // Phiếu mới tới hoặc vừa có người cắt xong: vẽ lại danh sách
  let was = ""; setInterval(() => { const k = g(() => Object.entries(raw()).filter(([, x]) => x?.status === "open").map(([i, x]) => i + (x.editedAt || "")).join(), ""); if (k !== was) { was = k; g(() => window.kpPc.list()); } }, 1500);
})();
