/*
 * Các lô hàng ở từng công đoạn, tích nhiều lô để giao một lần (CR-068), nạp sau kamy-trangchu.js, chỉ khi KAMY_GD=moi.
 * noi(u): lô đang nằm ở một nơi ("CUT" là kho cắt nháp), dưới là công đoạn kế tiếp và tên nhà gia công. cd(st): hàng chờ giao tới công đoạn, các nhà đang cầm.
 * Bấm tên nhà thì mở phiếu giao của app đã điền nơi giao, nơi nhận, số lượng (KPGD.lo.giao); kiểm số, giá công, NVL, lưu vẫn là phiếu của app.
 * Lô do loOf (local/lohang.mjs) chia từ phiếu sản xuất, server.mjs ghép vào đầu file. Không ghi dữ liệu.
 */
(function () {
  "use strict";
  const G = window.kpGd, D = () => window.KPGD, L = () => window.KPGD.lo; if (!G) return;
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], vn = (n) => (+n || 0).toLocaleString("vi-VN"), sum = (X) => X.reduce((a, x) => a + x.q, 0);
  const gop = (X) => { const o = {}; for (const x of X) for (const c in x.ma) for (const k in x.ma[c]) { const i = c + "|" + k; o[i] = (o[i] || 0) + x.ma[c][k]; } return o; };
  const st = (u) => (u === "CUT" ? "cat" : D().MU[u]?.stage || ""), ten = (u) => (u === "CUT" ? "Hàng cắt xong" : D().MU[u]?.name || ""), id = (x) => x.id + "|" + x.u;
  const los = () => loOf(D().MP, (u) => u === "CUT" || !!D().MU[u]).filter((x) => !x.sua), // hàng gửi sửa hiện ở khung riêng (kpDc.suaHTML)
    ma = (X) => [...new Set(X.flatMap((x) => Object.keys(x.ma)))];
  const lot = (x) => +D().MP.find((d) => d.id === x.id)?.lg?.[x.u] || 0;
  let chon = new Set(), nay = null; // lô đã tích; màn đang mở
  const DS = {}; let nguon = ""; // danh sách lô đang hiện theo nơi giữ; nơi đang tích

  function dong(x, ed) {
    const n = lot(x), M = Object.entries(x.ma).sort(([a], [b]) => a.localeCompare(b, "vi", { numeric: true }));
    const chu = M.map(([c, m]) => `<div class="loma"><b>${h(c)}</b><span>${Object.entries(m).map(([k, q]) => `${h(k)} <b>${vn(q)}</b>`).join(" · ")}</span></div>`).join("");
    return `<label class="lod${ed ? "" : " xem"}">${ed ? `<input type="checkbox" data-loi="${h(id(x))}" data-lou="${h(x.u)}"${chon.has(id(x)) ? " checked" : ""}>` : ""}<div class="lom">${n ? `<span class="los">Lô ${n}</span>` : ""}${chu}</div><div class="lot"><b>${vn(x.q)} cái</b><time>${h(L().when(x.at))}</time></div></label>`;
  }
  const nhom = (u, X, ed) => { DS[u] = X; return `<div class="lods" data-lods="${h(u)}">${ed && X.length > 1 ? `<label class="lod loall"><input type="checkbox" data-loall="${h(u)}"${X.every((x) => chon.has(id(x))) ? " checked" : ""}><div class="lom"><b>Tích tất cả ${X.length} lô</b></div><div class="lot"><b>${vn(sum(X))} cái</b></div></label>` : ""}${X.map((x) => dong(x, ed)).join("")}</div>`; };
  const nha = (s, so) => `<div class="lonha">${L().units(s).map(([u, x]) => { const n = so(u); return `<button type="button" data-log="${h(u)}"><span>${h(x.name)}</span><small>${n ? "đang cầm " + vn(n) + " cái" : "chưa cầm hàng"}</small>${G.ic("chevron-right")}</button>`; }).join("")}</div>${L().ed() ? `<button type="button" class="btn g s" data-lothem="${h(s)}">+ Thêm nhà ${h(D().cdTen(s).toLowerCase())}</button>` : ""}`;
  const dau = (t, phu, nut = "") => `<div id="loview"><h2 style="margin:0 0 4px">${h(t)}</h2><div class="hint" style="margin:0 0 10px">${phu}</div>${nut}`;
  const cuoi = '<div class="row" style="margin-top:14px"><button type="button" class="btn g" data-x>Đóng</button></div></div>';
  const tinh = () => { const X = (DS[nguon] || []).filter((x) => chon.has(id(x))); return { X, q: sum(X) }; };
  function dem() { // câu đếm số lô đã tích, không vẽ lại cả màn khi tích từng ô
    const { X, q } = tinh(), e = $("#lodem"); if (e) e.innerHTML = X.length ? `Đã tích <b>${X.length} lô, ${vn(q)} cái</b>${nay[0] === "cd" ? " ở " + h(ten(nguon)) : ""}. Bấm tên nơi nhận để mở phiếu.` : e.dataset.t;
    $$("#loview [data-loi]").forEach((i) => (i.checked = chon.has(i.dataset.loi))); $$("#loview [data-loall]").forEach((i) => (i.checked = DS[i.dataset.loall].every((x) => chon.has(id(x)))));
    $("#loview")?.classList.toggle("co", X.length > 0);
  }
  function ve(html) {
    D().lo.sheet(html); dem();
    $("#sh").onclick = async (e) => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if ("x" in d) return L().close();
      if ("lophieu" in d) return D().coList(); if ("locat" in d) return D().cutView(); if ("lott" in d) return L().trkUnit(d.lott);
      if (d.lothem) { const [f, a] = nay; if (await L().them(d.lothem)) (f === "cd" ? cd : noi)(a, 1); return; }
      if ("lokho" in d) { const { X } = tinh(); return L().giao({ tab: "ht", src: nay[1], codes: X.length ? Object.keys(gop(X)) : null }); }
      if (!d.log) return; const { X } = tinh(), u = d.log;
      if (!X.length) return nay[0] === "cd" ? noi(u) : D().lo.toast("Tích lô cần giao trước");
      if (!L().ed()) return D().lo.toast("Bạn chưa được cấp quyền mục này");
      const moi = los().filter((x) => x.u === nguon && chon.has(id(x))); if (moi.length < X.length || sum(moi) !== tinh().q) { D().lo.toast("Số hàng vừa đổi ở máy khác, xem lại rồi bấm tiếp", 5000); return nay[0] === "cd" ? cd(nay[1], 1) : noi(nay[1], 1); }
      L().giao({ tab: st(nguon), src: nguon, dst: u, codes: Object.keys(gop(moi)), q: gop(moi) });
    };
  }
  document.addEventListener("change", (e) => {
    const i = e.target, d = i.dataset; if (!i.closest?.("#loview") || !(d.loi || d.loall)) return;
    const u = d.lou || d.loall; if (nguon !== u) { if (chon.size) D().lo.toast("Mỗi phiếu giao từ một nơi. Đã bỏ tích các lô ở " + ten(nguon) + "."); chon.clear(); nguon = u; }
    for (const x of d.loall ? DS[u] : [{ k: d.loi }]) { const k = x.k || id(x); i.checked ? chon.add(k) : chon.delete(k); } dem();
    setTimeout(() => (window.KPAPP.dirty = false)); // app coi mọi ô vừa đổi là phần nhập dở, ở đây chỉ là tích chọn
  }, true);

  function noi(u, giu) {
    D().lo.navMark(noi, [u]); nay = ["noi", u]; if (!giu) chon.clear(); nguon = u;
    const X = los().filter((x) => x.u === u), s = st(u), ed = L().ed() && (s !== "ht" || L().done()), cho = u === "CUT" ? D().CO.filter((k) => k.status === "open").length : 0;
    const nut = u === "CUT" ? `<div class="row" style="gap:8px;margin:0 0 10px">${cho ? `<button type="button" class="btn g" data-lophieu>${vn(cho)} phiếu chờ cắt</button>` : ""}<button type="button" class="btn g" data-locat>Lịch sử cắt, giao đi</button></div>` : `<div class="row" style="margin:0 0 10px"><button type="button" class="btn g" data-lott="${h(u)}">Xem theo mã, xuất PDF</button></div>`;
    const S = s === "ht" ? [] : L().dst(s, ma(X)), giao = !X.length || !ed ? "" : s === "ht" ? '<h3>Nhập về kho</h3><button type="button" class="btn" data-lokho style="width:100%">Mở phiếu nhập kho</button>' : S.map((k) => `<h3>Giao sang ${h(D().cdTen(k).toLowerCase())}</h3>${nha(k, (v) => L().hold(v))}`).join("");
    const t = s === "ht" ? "Tích mã cần nhập kho, không tích thì hiện hết. Số lượng điền theo size ở phiếu." : "Tích một hoặc nhiều lô, rồi bấm tên nơi nhận.";
    ve(dau(ten(u), X.length ? `${vn(X.length)} lô · ${vn(sum(X))} cái${u === "CUT" ? " chờ giao" : " · " + h(D().cdTen(s))}` : "Không còn hàng ở đây.", nut) + (window.kpDc ? kpDc.suaHTML(u) : "") + (X.length ? nhom(u, X, ed) : "") + (giao ? `<div class="hint" id="lodem" data-t="${t}"></div>${giao}` : "") + cuoi);
  }
  function cd(s, giu) {
    D().lo.navMark(cd, [s]); nay = ["cd", s]; if (!giu) { chon.clear(); nguon = ""; }
    const A = los(), noiG = [...new Set(A.map((x) => x.u))].filter((u) => st(u) !== s && st(u) !== "ht" && L().dst(st(u), ma(A.filter((x) => x.u === u))).includes(s)), dang = A.filter((x) => st(x.u) === s), cho = A.filter((x) => noiG.includes(x.u));
    ve(dau(D().cdTen(s), `${cho.length ? `${vn(cho.length)} lô chờ giao đến · ` : ""}${dang.length ? `${vn(dang.length)} lô, ${vn(sum(dang))} cái đang làm` : "chưa có hàng đang làm"}`)
      + (cho.length ? `<h3>Chờ giao đến ${h(D().cdTen(s).toLowerCase())}</h3>${noiG.map((u) => `<div class="hint lonoi">${h(ten(u))}</div>${nhom(u, cho.filter((x) => x.u === u), L().ed())}`).join("")}` : "")
      + `<h3>Nơi ${h(D().cdTen(s).toLowerCase())}</h3><div class="hint" id="lodem" data-t="Bấm tên để xem các lô đang cầm${cho.length && L().ed() ? ", hoặc tích lô ở trên rồi bấm tên để giao" : ""}."></div>${nha(s, (v) => L().hold(v))}` + cuoi);
  }
  window.kpLo = { noi, cd };
})();
