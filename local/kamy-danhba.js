/*
 * Danh bạ dưới Trang chủ (CR-071), chỉ khi KAMY_GD=moi: khách, chi nhánh, nhà cung cấp, nhà gia công, ai có giao dịch mới nhất đứng đầu.
 * Số đỏ là số giao dịch từ lần xem trước, mở màn của người đó thì hết (kpSo gọi kpDb.xem). Lần xem nhớ theo tài khoản trên từng máy (localStorage).
 * Quyền xem từng nhóm theo khOk của app. Luật gom ở local/danhba.mjs, server.mjs ghép vào đầu file. Không ghi dữ liệu.
 */
(function () {
  "use strict";
  const G = window.kpGd, kho = document.getElementById("v-kho"), ds = document.getElementById("gdds"); if (!G || !ds) return;
  const K = () => window.KPGD?.db, vn = (n) => Math.round(+n || 0).toLocaleString("vi-VN"), TRANG = 40;
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const NHOM = [["", "Tất cả"], ["kh", "Khách"], ["cn", "Chi nhánh"], ["ncc", "Nhà cung cấp"], ["gc", "Nhà gia công"]], IC = { kh: "users", cn: "store", ncc: "truck", gc: "factory" };
  const nhomOf = (o) => ({ br: "cn", sup: "ncc", mu: "gc" })[o.k.split(":")[0]] || (o.x.kind === "supplier" ? "ncc" : "kh");
  const VIEC = { "pa": { out: "Bán hàng", in: "Nhập hàng", ret: "Khách trả hàng", vl: "Bán vải, NVL", rets: "Trả hàng NCC", buy: "Nhập hàng", "tien-in": "Thu tiền", "tien-out": "Trả tiền" }, br: { in: "Nhận từ kho", out: "Bán hàng", ret: "Khách trả hàng", back: "Trả về kho", wsh: "Gửi lại xưởng", xin: "Nhập khác", xout: "Xuất khác", buy: "Nhập nhà cung cấp", "tien-in": "Thu tiền", "tien-out": "Trả tiền" },
    sup: { mua: "Mua hàng", tra: "Trả lại hàng", "tien-out": "Trả tiền" }, mu: { nhan: "Nhận", giao: "Trả hàng", den: "Trừ đền", "tien-out": "Trả tiền công" } };
  const hai = (n) => String(n).padStart(2, "0"), gio = (at) => { if (!at) return ""; const d = new Date(at), n = new Date(); return d.toDateString() === n.toDateString() ? hai(d.getHours()) + ":" + hai(d.getMinutes()) : hai(d.getDate()) + "/" + hai(d.getMonth() + 1) + (d.getFullYear() === n.getFullYear() ? "" : "/" + String(d.getFullYear()).slice(2)); };

  /* lần xem gần nhất */
  let xem = null, chu = "";
  const khoa = () => "kpdb:" + chu;
  function nap() { const m = K().me || ""; if (xem && chu === m) return; chu = m; try { xem = JSON.parse(localStorage.getItem(khoa())); } catch {} if (!xem?.t0) { xem = { t0: Date.now(), s: {} }; luu(); } }
  function luu() { try { localStorage.setItem(khoa(), JSON.stringify(xem)); } catch {} }
  const daXem = (k) => { if (!K()) return; nap(); const o = (nho.L || []).find((x) => x.k === k); xem.s[k] = Math.max(Date.now(), o?.E[0]?.at || 0); luu(); hen(); };

  /* gom lại khi có dữ liệu mới */
  let nho = {};
  function gom() {
    const D = K(), pa = D.ok("customer"), sup = D.ok("fab"), gc = D.ok("gc"), br = pa && D.ok("brc");
    if (br) D.brLoad();
    const X = [pa && D.PA, pa && D.MV, pa && D.PY, br && D.BRS, br && D.BM, br && D.BPY, sup && D.MSUP, sup && D.MMV, sup && D.MSPAY, gc && D.MU, gc && D.MP, gc && D.ok("cong") && D.MPY, pa && window.kpBv?.ds()];
    if (nho.X && X.every((x, i) => x === nho.X[i])) return nho.L;
    const [PA, MV, PY, BRS, BM, BPY, MSUP, MMV, MSPAY, MU, MP, MPY, MS] = X.map((x) => x || undefined);
    nho = { X, L: danhBa({ PA, MV, PY, BRS, BM, BPY, MSUP, MMV, MSPAY, MU, MP, MPY, MS }), no: new Map() }; return nho.L;
  }
  const o = document.createElement("div"); o.id = "gddb"; o.className = "nopdf"; o.innerHTML = `<h2>Danh bạ</h2><div class="gddbn" role="group" aria-label="Lọc danh bạ"></div><div class="gddbl"></div><div class="gddbc"></div>`; ds.after(o);
  const [, loc, ban, cuoi] = o.children; let nh = "", n = TRANG, cu = "";
  function no(x) { // còn nợ hay không, đúng hàm app dùng ở màn của người đó; Trang chủ không ghi số tiền (CR-067)
    if (nho.no.has(x.k)) return nho.no.get(x.k); const D = K(), [k] = x.k.split(":"), br = x.E[0]?.br || (!x.E.length && x.x.branch) || ""; let t = "";
    if (k === "pa") { const kh = x.x.kind !== "supplier", v = br ? D.brBal(br, x.id) : D.balance(x.id); if (v) t = kh ? (v > 0 ? "Còn nợ" : "Shop nợ") : v < 0 ? "Shop nợ" : "Trả dư"; }
    else if (k !== "br" && (k !== "mu" || D.ok("cong"))) { const v = k === "sup" ? D.owe(x.id) : D.mOwe(x.id); if (Math.round(v)) t = v > 0 ? "Shop nợ" : "Trả dư"; }
    if (k === "mu") { const c = D.hold(x.id); t = [c > 0 ? `Đang cầm ${vn(c)} cái` : "", t].filter(Boolean).join(" · "); }
    nho.no.set(x.k, t); return t;
  }
  function viec(x) { const e = x.E[0]; if (!e) return "Chưa có giao dịch"; return [VIEC[x.k.split(":")[0]][e.t] || "", e.q ? vn(e.q) + " cái" : ""].filter(Boolean).join(" "); }
  function ve() {
    const D = K(); if (!D || !window.KPGD.loaded || G.mode() !== "home" || !kho.classList.contains("on")) return; nap();
    const A = gom(), co = new Set(A.map(nhomOf)); o.hidden = !A.length; if (nh && !co.has(nh)) nh = "";
    const dem = {}; for (const x of A) { const c = chuaXem(x, xem); x.c = c; if (c) { const g = nhomOf(x); dem[g] = (dem[g] || 0) + 1; } }
    let L = nh ? A.filter((x) => nhomOf(x) === nh) : A; if (nh === "gc") { const F = D.luong; L = L.slice().sort((a, b) => F.indexOf(a.x.stage) - F.indexOf(b.x.stage)); } // nhà gia công theo thứ tự công đoạn (mục 52)
    const nut = NHOM.filter(([k]) => !k || co.has(k)).map(([k, t]) => `<button type="button" data-dbn="${k}" aria-pressed="${nh === k}">${t}${k && dem[k] ? `<em>${dem[k]}</em>` : ""}</button>`).join("");
    let cd = ""; const html = L.slice(0, n).map((x) => { const g = nhomOf(x), t = no(x), s = nh === "gc" && x.x.stage !== cd ? ((cd = x.x.stage), `<h3>${h(D.tenCd(cd))}</h3>`) : "";
      return `${s}<button type="button" data-db="${h(x.k)}"${x.c ? ' class="viec"' : ""}><i class="gdtron ${g}">${G.ic(IC[g])}</i><b>${h(x.ten || "(chưa có tên)")}</b><small>${h(viec(x))}</small>${t ? `<small class="dbno">${h(t)}</small>` : ""}<time>${gio(x.E[0]?.at)}</time>${x.c ? `<em aria-label="${x.c} giao dịch mới">${x.c > 99 ? "99+" : x.c}</em>` : ""}</button>`; }).join("");
    const m = nut + "\n" + html + "\n" + L.length; if (m === cu) return; cu = m;
    const f = document.activeElement?.closest?.("#gddb [data-db],#gddb [data-dbn]"), fk = f && (f.dataset.db != null ? `[data-db="${CSS.escape(f.dataset.db)}"]` : `[data-dbn="${f.dataset.dbn}"]`);
    loc.innerHTML = nut; ban.innerHTML = html; cuoi.textContent = L.length > n ? `Còn ${vn(L.length - n)} người, kéo xuống để xem` : ""; if (fk) o.querySelector(fk)?.focus({ preventScroll: true });
  }
  o.addEventListener("click", (e) => {
    const b = e.target.closest("[data-dbn]"); if (b) { e.stopPropagation(); nh = b.dataset.dbn; n = TRANG; return ve(); }
    const c = e.target.closest("[data-db]"); if (!c) return; e.stopPropagation(); const k = c.dataset.db, i = k.indexOf(":"), id = k.slice(i + 1), D = K(), x = nho.L.find((z) => z.k === k); daXem(k);
    ({ pa: () => { const br = x.E[0]?.br || (!x.E.length && x.x.branch) || ""; br ? D.moKhachCn(br, id) : D.moKhach(id); }, br: () => D.moCn(id), sup: () => D.moNcc(id), mu: () => D.moXuong(id) })[k.slice(0, i)]();
  });
  new IntersectionObserver((E) => { if (E.some((e) => e.isIntersecting) && nho.L && n < nho.L.length) { n += TRANG; ve(); } }, { rootMargin: "400px" }).observe(cuoi);
  let cho = 0; function hen() { if (!cho) cho = setTimeout(() => { cho = 0; try { ve(); } catch (e) { console.error("Danh bạ:", e); } }, 120); }
  window.addEventListener("gdve", hen); setInterval(() => { if (!document.hidden) hen(); }, 3000); hen();
  window.kpDb = { xem: daXem };
})();
