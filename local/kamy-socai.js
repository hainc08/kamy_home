/*
 * Sổ công nợ dạng bảng (CR-070), chỉ khi KAMY_GD=moi. Chạy ngay sau khi app vẽ xong màn, thay danh sách cũ bằng bảng; nút, chỗ bấm của app giữ nguyên thuộc tính.
 * xuong: màn từng nhà gia công, hai mục Đang cầm và Tổng thể. khach: khách, nhà cung cấp hàng. ncc: nhà cung cấp vải, NVL. chiNhanh: khách của chi nhánh.
 * Dữ liệu do chỗ gọi trong giaodien.mjs đưa vào (nhóm so_cai). Luật chia dòng ở local/socai.mjs, server.mjs ghép vào đầu file. Không ghi dữ liệu.
 */
(function () {
  "use strict";
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const vn = (n) => (+n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 3 }), tien = (n) => { const v = Math.round(+n || 0); return (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("vi-VN"); };
  const hai = (n) => String(n).padStart(2, "0"), gio = (t) => { const d = new Date(t); return `${hai(d.getDate())}/${hai(d.getMonth() + 1)} ${hai(d.getHours())}:${hai(d.getMinutes())}`; };
  const ngay = (t) => { if (!t) return "—"; const d = new Date(t); return `${hai(d.getDate())}/${hai(d.getMonth() + 1)}<i class="sonam">/${hai(d.getFullYear() % 100)}</i>`; }; // điện thoại ẩn năm cho đủ chỗ
  const mau = (m) => Object.entries(m || {}).map(([k, q]) => `${h(k || "không màu")} ${vn(q)}`).join(" · "), CACH = { cash: "Tiền mặt", transfer: "Chuyển khoản", pen: "Trừ đền hàng hỏng, thiếu" };
  const khung = (html, lop = "") => `<div class="sokh" tabindex="0"><table class="sotb ${lop}">${html}</table></div>`;
  const dauBang = (L) => `<thead><tr>${L.map(([t, c]) => `<th${c ? ` class="${c}"` : ""}>${t}</th>`).join("")}</tr></thead>`;
  const HET = 300; // bảng dài thì hiện chừng này dòng, bấm mới hiện hết; dòng Tổng luôn tính đủ
  const them = (n, cot) => (n > HET ? `<tbody class="sothem"><tr><td colspan="${cot}"><button type="button" class="btn g s" data-sohet>Hiện cả ${vn(n)} dòng</button></td></tr></tbody>` : "");
  // Vài biến động gần nhất, đặt ngay dưới tên. x: { at, t, v (tiền, có dấu), attr }
  const moi = (X) => { const L = X.filter((x) => x.at).sort((a, b) => b.at - a.at).slice(0, 3); return L.length ? `<div class="somoi nopdf"><h3>Biến động gần nhất</h3>${L.map((x) => `<div class="somd" ${x.attr || ""}><time>${gio(x.at)}</time><span>${x.t}${Date.now() - x.at < 864e5 ? ' <i class="somn">Mới</i>' : ""}</span>${x.v ? `<b>${x.v > 0 ? "+" : ""}${tien(x.v)} đ</b>` : ""}</div>`).join("")}</div>` : ""; };
  const bo = (e, den) => { while (e && e !== den) { const n = e.nextSibling; e.remove(); e = n; } };
  const gan = (e, html) => e.insertAdjacentHTML("beforeend", html);
  const hetDong = (w) => w.addEventListener("click", (e) => { const b = e.target.closest("[data-sohet]"); if (b) { const t = b.closest("table"); t.classList.add("het"); b.closest("tbody").remove(); } });
  const an = (i) => (i >= HET ? ' class="soan"' : "");

  /* ---------- nhà gia công ---------- */
  const xoaNo = (o) => (o.xn || []).reduce((a, x) => a + (+x.v || 0), 0), evXoa = (o) => (o.xn || []).map((x) => ({ at: x.at, attr: "data-xn", loai: "Xóa công nợ", phu: h([x.why, x.byName].filter(Boolean).join(" · ")), tra: +x.v || 0 })); // CR-114
  let nho = null; // mục đang xem, giữ khi màn vẽ lại sau một lần sửa; mở lại từ ngoài thì về Đang cầm
  document.addEventListener("click", (e) => { if (e.target.closest("#sh [data-x]") || !e.target.closest("#ov,#ov2,#toast")) nho = null; }, true);
  // Hàng gửi sửa (CR-082): dòng màu cam, bấm mở bảng sửa xong, báo hỏng của kamy-doichieu.js
  const dongVao = (x) => (!x.vao ? "" : x.sua ? ` class="sosua" data-kpsua="${h(x.vao)}" data-nopin` : ` data-mdoc2="${h(x.vao)}"`);
  function bangCam(S) {
    if (!S.cam.length) return '<div class="hint">Không cầm hàng nào, đã trả hết.</div>';
    return khung(`${dauBang([["Ngày nhận"], ["Mã hàng", "dinh"], ["SL nhận", "r"], ["Đã trả", "r"], ["Còn cầm", "r"], ["Đã giữ", "r"]])}<tbody>${S.cam.map((x) => `<tr${dongVao(x)}><td>${ngay(x.at)}</td><td class="dinh"><b>${h(x.ma)}</b><small>${mau(x.mau)}${x.dk ? " · Tồn đầu kỳ" : ""}${x.sua ? ' <i class="sosn">Hàng sửa</i>' : ""}</small></td><td class="r">${vn(x.nhan)}</td><td class="r">${x.nhan > x.q ? vn(x.nhan - x.q) : "—"}</td><td class="r"><b>${vn(x.q)}</b></td><td class="r">${x.at ? vn(Math.max(0, Math.floor((Date.now() - x.at) / 864e5))) + " ngày" : "—"}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Tổng</td><td class="dinh"></td><td class="r">${vn(S.cam.reduce((a, x) => a + x.nhan, 0))}</td><td class="r">${vn(S.cam.reduce((a, x) => a + x.nhan - x.q, 0))}</td><td class="r">${vn(S.tong.cam)}</td><td></td></tr></tfoot>`);
  }
  function bangTong(S, o) {
    const T = S.tong, C = o.pay ? conNo(S.xong, o.paid - o.nd + xoaNo(o)) : null, cot = o.pay ? 7 : 5, n = S.xong.length;
    if (!n && !S.cam.length) return '<div class="hint">Chưa có lần nhận, trả hàng nào.</div>';
    const xong = S.xong.map((x, i) => `<tr data-mdoc2="${h(x.ra)}"${an(i)}><td>${ngay(x.at)}</td><td class="dinh"><b>${h(x.ma)}</b><small>${mau(x.mau)}${x.dk ? " · Tồn đầu kỳ" : ""}${x.sua ? ' <i class="sosn">Hàng sửa</i>' : ""}</small></td><td class="r">${vn(x.q + x.hong)}</td><td>${ngay(x.ratAt)}</td><td class="r">${x.q ? vn(x.q) : ""}${x.hong ? `<small class="sol">hỏng, thiếu ${vn(x.hong)}</small>` : ""}</td>${o.pay ? `<td class="r">${x.gia ? tien(x.gia) : "—"}</td><td class="r"><b>${tien(x.tien)}</b>${x.tien > 0 ? (C.get(x) > 0 ? `<small class="sol">còn nợ ${tien(C.get(x))}</small>` : "<small>đã trả đủ</small>") : ""}</td>` : ""}</tr>`).join("");
    const cam = S.cam.map((x) => `<tr${dongVao(x)}><td>${ngay(x.at)}</td><td class="dinh"><b>${h(x.ma)}</b><small>${mau(x.mau)}${x.dk ? " · Tồn đầu kỳ" : ""}${x.sua ? ' <i class="sosn">Hàng sửa</i>' : ""}</small></td><td class="r">${vn(x.q)}</td><td class="sol">Chưa trả</td><td class="r">—</td>${o.pay ? '<td class="r"></td><td class="r"></td>' : ""}</tr>`).join("");
    const muc = (t) => `<tbody class="som"><tr><th colspan="${cot}"><span>${t}</span></th></tr></tbody>`;
    return khung(`${dauBang([["Ngày nhận"], ["Mã hàng", "dinh"], ["SL nhận", "r"], ["Ngày trả"], ["SL trả", "r"], ...(o.pay ? [["Đơn giá", "r"], ["Tổng tiền", "r"]] : [])])}
      ${n ? `${muc(`Đã trả hàng (${vn(T.tra)} cái)`)}<tbody>${xong}</tbody>${them(n, cot)}` : ""}${S.cam.length ? `${muc(`Chưa trả hàng (${vn(T.cam)} cái)`)}<tbody>${cam}</tbody>` : ""}
      <tfoot><tr><td>Tổng</td><td class="dinh"></td><td class="r">${vn(T.tra + T.hong + T.cam)}</td><td></td><td class="r">${vn(T.tra)}</td>${o.pay ? `<td></td><td class="r">${tien(T.tien)}</td>` : ""}</tr></tfoot>`);
  }
  // Các lần trả tiền: dùng cho nhà gia công và mục Chuyển tiền của khách, NCC
  const bangTra = (Y, dau, tong = "Tổng đã trả") => (Y.length || dau ? khung(`${dauBang([["Ngày"], ["Cách trả"], ["Ghi chú"], ["Số tiền", "r"]])}<tbody>${Y.map((y, i) => `<tr ${y.attr}${an(i)}><td>${ngay(y.at)}</td><td>${h(y.cach)}</td><td>${h(y.ghi || "")}</td><td class="r"><b>${tien(y.v)}</b></td></tr>`).join("")}</tbody>${them(Y.length, 4)}<tfoot><tr><td colspan="3">${tong}</td><td class="r">${tien(Y.reduce((a, y) => a + y.v, 0))}</td></tr></tfoot>`, "sotra") : '<div class="hint">Chưa có lần nào.</div>');

  /* ---------- sửa ngay trên bảng của nhà gia công (CR-082, suaso.mjs) ---------- */
  const A = () => window.KPAPP || {}, toast = (t, ms = 5000) => { try { A().toast(t, ms); } catch { /* chưa mở app */ } }, quyen = (k) => { try { return A().R(k) !== false; } catch { return false; } };
  const so0 = (s) => +String(s).replace(/[^\d]/g, "") || 0;
  async function guiSua(b) {
    const go = async () => { try { const r = await fetch("/api/suaso", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, act: window.kpAct ? window.kpAct() : {} }) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; } catch { return { status: 0 }; } };
    let r = await go();
    if (r.status === 428 && window.kpPinGate) { if (window.kpTicket) window.kpTicket.dead = true; if (!(await window.kpPinGate("sửa bảng công nợ"))) return false; r = await go(); }
    if (r.status === 200) { if (window.kpTicket) window.kpTicket.used = Date.now(); return true; }
    toast(r.error && r.error !== "ticket" ? r.error : r.status ? "Chưa lưu được, thử lại" : "Mất mạng, chưa lưu được", 6000); return false;
  }
  function suaBang(o, w, S) {
    const L = ssRows(o.docs, o.id), Y = ssPays(o.pays).sort((a, b) => b.at - a.at), no = S.tong.tien + (+o.nd || 0) - (+o.paid || 0) - xoaNo(o), g = (v) => (v ? tien(v) : "");
    const p = $('[data-sop="tong"]', w), cu = [...p.children]; cu.forEach((e) => (e.hidden = true));
    const f = document.createElement("div"); f.className = "sosua0"; f.dataset.sosua = "";
    f.innerHTML = `<h3>Sửa ngay trên bảng</h3><div class="hint">Chỉ phiếu của dòng đó và công nợ đổi theo. Tồn kho và phiếu ở khâu sau giữ nguyên.</div>
      ${L.length > 12 ? '<input class="in" type="search" data-ssloc placeholder="Tìm mã, màu" aria-label="Tìm mã, màu">' : ""}
      ${L.length ? khung(`${dauBang([["Ngày trả"], ["Mã hàng", "dinh"], ["SL trả", "r"], ["Đơn giá", "r"], ["Thành tiền", "r"]])}<tbody>${L.map((x, i) => `<tr data-ss="${i}"${an(i)}><td>${ngay(x.at)}</td><td class="dinh"><b>${h(x.ma)}</b><small>${h([x.mau || "không màu", x.size].filter(Boolean).join(" · "))}</small></td><td class="r"><input class="in" inputmode="numeric" data-ssq value="${vn(x.q)}" aria-label="Số lượng ${h(x.ma)} ${h(x.mau)}"></td><td class="r"><input class="in gia" inputmode="numeric" data-ssg value="${g(x.gia)}" placeholder="0" aria-label="Đơn giá ${h(x.ma)} ${h(x.mau)}"></td><td class="r"><b data-sst>${tien(x.q * x.gia)}</b></td></tr>`).join("")}</tbody>${them(L.length, 5)}`, "sosuab") : '<div class="hint">Chưa có lần trả hàng nào.</div>'}
      ${Y.length ? `<h3>Tiền công đã trả</h3>${khung(`${dauBang([["Ngày"], ["Cách trả"], ["Số tiền", "r"]])}<tbody>${Y.map((y, i) => `<tr data-ssy="${i}"><td>${ngay(y.at)}</td><td>${h(CACH[y.method] || y.method || "")}${y.note ? `<small>${h(y.note)}</small>` : ""}</td><td class="r"><input class="in tien" inputmode="numeric" data-ssa value="${tien(y.amount)}" aria-label="Số tiền đã trả"></td></tr>`).join("")}</tbody>`, "sosuab")}` : ""}
      <div class="sosuac"><div data-ssn></div><div class="row"><button type="button" class="btn" data-ssok data-nopin>Lưu</button><button type="button" class="btn g" data-sshuy data-nopin>Hủy</button></div></div>`;
    p.append(f);
    const doc = () => { // dòng có đổi, và số nợ sau khi sửa
      let d = 0; const rows = [], pays = [];
      $$("[data-ss]", f).forEach((r) => { const x = L[+r.dataset.ss], q = so0($("[data-ssq]", r).value), iG = $("[data-ssg]", r), gia = iG.dataset.doi ? so0(iG.value) : x.gia, doi = q !== x.q || gia !== x.gia; r.classList.toggle("doi", doi); $("[data-sst]", r).textContent = tien(q * gia); if (doi) { d += q * gia - x.q * x.gia; rows.push({ id: x.id, i: x.i, code: x.ma, color: x.mau, was: [x.q, x.gia], qty: q, gia }); } });
      $$("[data-ssy]", f).forEach((r) => { const y = Y[+r.dataset.ssy], v = so0($("[data-ssa]", r).value), doi = v !== +y.amount; r.classList.toggle("doi", doi); if (doi) { d -= v - y.amount; pays.push({ id: y.id, was: +y.amount || 0, amount: v }); } });
      $("[data-ssn]", f).innerHTML = rows.length + pays.length ? `Đổi ${rows.length + pays.length} dòng. Còn nợ ${tien(no)} → <b>${tien(no + d)} đ</b>` : `Còn nợ <b>${tien(no)} đ</b>`; return { rows, pays };
    };
    const sach = (v) => { try { A().dirty = v; } catch { /* bỏ qua */ } }; doc();
    f.addEventListener("input", (e) => { const i = e.target; if (i.dataset.ssloc !== undefined) { const t = i.value.trim().toLowerCase(); $(".sosuab", f).classList.toggle("het", !!t); $$("[data-ss]", f).forEach((r) => (r.hidden = !!t && !r.cells[1].textContent.toLowerCase().includes(t))); return; }
      if (i.dataset.ssg !== undefined) i.dataset.doi = 1; const v = i.value.replace(/[^\d]/g, ""); i.value = v ? vn(+v) : ""; const k = doc(); sach(k.rows.length + k.pays.length > 0); });
    const dong = () => { f.remove(); cu.forEach((e) => (e.hidden = false)); sach(false); };
    f.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return; if ("sshuy" in b.dataset) return dong(); if (!("ssok" in b.dataset)) return;
      const k = doc(); if (!k.rows.length && !k.pays.length) return dong(); if (k.rows.some((r) => !r.qty)) return toast("Số lượng phải từ 1. Muốn bỏ hẳn thì mở phiếu rồi xóa");
      if (window.kpSp) { // CR-107: bảng này chỉ đổi phiếu và tiền công, kho giữ nguyên
        const cau = [...k.rows.map((r) => ({ dong: [{ ma: r.code, phu: r.color, q0: r.was[0], q1: r.qty, g0: r.was[1], g1: r.gia }], no: [{ ten: "nhà gia công", d: r.qty * r.gia - r.was[0] * r.was[1] }] })), ...k.pays.map((y) => ({ dong: [], tra: [y.was, y.amount], chuTra: "lần trả tiền công", no: [{ ten: "nhà gia công", d: y.was - y.amount }] }))].map((c) => ({ ...c, them: ["kho giữ nguyên"] }));
        if (!(await window.kpSp.hoi(cau, { coA: null, at: [...k.rows.map((r) => L.find((x) => x.id === r.id)?.at), ...k.pays.map((y) => Y.find((x) => x.id === y.id)?.at)], duoi: $("[data-ssn]", f).innerHTML }))) return;
      }
      b.disabled = true; if (!(await guiSua({ unit: o.id, ...k }))) { b.disabled = false; return; }
      sach(false); toast(`Đã sửa ${k.rows.length + k.pays.length} dòng, công nợ đã tính lại`); nho = { id: o.id, t: "tong" }; setTimeout(() => window.mUnitView(o.id), 350);
    });
  }

  function xuong(o) {
    const w = $("#muv"), u = $("#uvx"); if (!w || w.dataset.so) return; w.dataset.so = 1;
    const S = soXuong(o.docs, o.id), dau = w.children[1], uvt = $(".uvt", u), nd = $(".ndbar", w), H = $$("h3", u), i = H.findIndex((x) => /Thừa, thiếu, hỏng/.test(x.textContent));
    const X = [...o.docs.filter((d) => d.op !== "dmg").flatMap((d) => { const q = (L) => L.reduce((a, l) => a + (+l.qty || 0), 0), R = [], v = (d.lines || []).filter((l) => l.to === o.id), a = `data-mdoc2="${h(d.id)}"`, M = (L) => [...new Set(L.map((l) => l.code))].map(h).join(", ");
      if (v.length) R.push({ at: d.at, attr: a, t: `${d.op === "ot" ? "Tồn đầu kỳ" : d.s0 ? "Nhận hàng sửa" : "Nhận"} ${vn(q(v))} cái ${M(v)}` }); if (d.from === o.id) { const g = d.lines || []; R.push({ at: d.at, attr: a, v: o.pay ? +d.wage || 0 : 0, t: `Trả ${vn(q(g))} cái ${M(g)}` }); } return R; }),
      ...(o.pay ? o.pays.map((y) => ({ at: y.at, attr: `data-mpy="${h(y.id)}"`, v: -y.amount, t: y.kind === "pen" ? "Trừ đền hàng hỏng, thiếu" : "Trả tiền công · " + h(CACH[y.method] || "") })) : []), ...(o.pay ? (o.xn || []).map((x) => ({ at: x.at, attr: "data-xn", v: -x.v, t: "Xóa công nợ" })) : [])];
    const phan = document.createElement("div"); if (i >= 0) { let e = H[i]; while (e) { const n = e.nextSibling; phan.append(e); e = n; } }
    bo(dau.nextSibling); const v = document.createElement("div"); v.id = "uvx"; w.append(v); // kiểu của app cho các dòng này gắn theo #uvx
    if (uvt) v.append(uvt); gan(v, moi(X)); if (nd) v.append(nd);
    const t = nho?.id === o.id ? nho.t : "cam", nut = (k, s) => `<button type="button" role="tab" data-sotab="${k}" aria-selected="${t === k}">${s}</button>`;
    gan(v, `<div class="sotab nopdf" role="tablist">${nut("cam", `Đang cầm ${vn(S.tong.cam)} cái`)}${nut("tong", "Tổng thể công nợ")}</div><div data-sop="cam"><h3>Đang cầm ${vn(S.tong.cam)} cái chưa trả</h3>${S.cam.some((x) => x.sua) ? '<div class="hint">Dòng màu cam là hàng sửa, bấm vào khi sửa xong hoặc khi báo hỏng.</div>' : ""}${bangCam(S)}</div>
      <div data-sop="tong">${o.pay && quyen("m_edit") && (ssRows(o.docs, o.id).length || ssPays(o.pays).length) ? '<div class="row nopdf" style="margin:0 0 4px"><button type="button" class="btn g" data-ssmo data-nopin>Sửa số lượng, đơn giá</button></div>' : ""}<h3>Nhận hàng, trả hàng${o.pay ? ", tiền công" : ""}</h3>${bangTong(S, o)}${o.pay ? `<h3>Các lần trả tiền, trừ đền (${o.pays.length})</h3>${bangTra(o.pays.slice().sort((a, b) => b.at - a.at).map((y) => ({ at: y.at, attr: `data-mpy="${h(y.id)}"`, cach: CACH[y.method] || y.method || "", ghi: y.note, v: y.amount })), 0)}` : ""}</div>`);
    $('[data-sop="tong"]', w).append(phan);
    const chon = (k) => { $$("[data-sotab]", w).forEach((b) => b.setAttribute("aria-selected", b.dataset.sotab === k)); $$("[data-sop]", w).forEach((s) => (s.hidden = s.dataset.sop !== k)); }; chon(t);
    w.addEventListener("click", async (e) => { if (e.target.closest("[data-ssmo]")) { if (!window.kpPinGate || (await window.kpPinGate("sửa bảng công nợ"))) { if (w.isConnected && !$("[data-sosua]", w)) suaBang(o, w, S); } return; } const b = e.target.closest("[data-sotab]"); if (b) { nho = { id: o.id, t: b.dataset.sotab }; chon(nho.t); } }); hetDong(w);
  }

  /* ---------- khách, nhà cung cấp ---------- */
  // ev: { at, loai, phu, L: [{ ma, mau, q, dv, gia }], no, tra, attr, nut }. Cột cuối là số nợ sau từng giao dịch.
  function bangSo(ev, o) {
    const R = soDu(ev, o.dau).filter((x) => !o.loc || o.loc(x)), dk = o.dau && (!o.loc || o.loc({ at: o.dauAt || 0 }));
    if (!R.length && !dk) return '<div class="hint">Chưa có giao dịch.</div>';
    const than = R.map((x, i) => { const L = x.L?.length ? x.L : [null], n = L.length > 1 ? ` rowspan="${L.length}"` : "";
      const d = (l) => (l ? `<td><b>${h(l.ma)}</b>${l.mau ? `<small>${l.mau}</small>` : ""}</td><td class="r">${vn(l.q)}${l.dv ? " " + h(l.dv) : ""}</td><td class="r">${l.gia ? tien(l.gia) : "—"}</td>` : '<td></td><td class="r"></td><td class="r"></td>');
      return `<tbody ${x.attr || ""}${an(i)}>${L.map((l, j) => `<tr>${j ? "" : `<td class="dinh"${n}>${ngay(x.at)}</td><td${n}>${x.loai}${x.phu ? `<small>${x.phu}</small>` : ""}${x.nut || ""}</td>`}${d(l)}${j ? "" : `<td class="r"${n}>${x.no ? `<b>${tien(x.no)}</b>` : ""}</td><td class="r"${n}>${x.tra ? tien(x.tra) : ""}</td><td class="r"${n}><b class="${x.du > 0 ? "sol" : ""}">${tien(x.du)}</b></td>`}</tr>`).join("")}</tbody>`; }).join("");
    const s = (k) => R.reduce((a, x) => a + (+x[k] || 0), 0);
    return khung(`${dauBang([["Ngày", "dinh"], ["Giao dịch"], ["Mã hàng"], ["SL", "r"], ["Đơn giá", "r"], ["Thành tiền", "r"], ["Đã trả", "r"], ["Còn nợ", "r"]])}${than}${them(R.length, 8)}${dk ? `<tbody><tr><td class="dinh">${ngay(o.dauAt)}</td><td colspan="4">Nợ đầu kỳ (trước khi dùng app)</td><td class="r"><b>${tien(o.dau)}</b></td><td></td><td class="r"><b>${tien(o.dau)}</b></td></tr></tbody>` : ""}
      <tfoot><tr><td class="dinh">Tổng</td><td colspan="4"></td><td class="r">${tien(s("no") + (dk ? o.dau : 0))}</td><td class="r">${tien(s("tra"))}</td><td></td></tr></tfoot>`, "sokhach");
  }
  const hang = (m) => dongHang(m.lines).map((l) => ({ ...l, mau: mau(l.mau) }));
  const moiSo = (ev) => moi(ev.map((x) => ({ at: x.at, attr: x.attr, t: `${x.loai}${x.L?.length ? " · " + [...new Set(x.L.map((l) => l.ma))].map(h).join(", ") : ""}`, v: (+x.no || 0) - (+x.tra || 0) })));

  function khach(o) {
    const w = $("#sh .hist"); if (!w) return; const d = o.cust ? 1 : -1, ban = o.ban || [], co = new Set([...o.ms, ...ban].map((m) => m.id)), tra = (y) => (y.dir === "in" ? 1 : -1) * d * (+y.amount || 0);
    const ev = [...o.ms.map((m) => { const Y = o.ys.filter((y) => y.move === m.id); return { at: m.at, hang: 1, attr: `data-ord="${h(m.id)}"`, loai: h(o.loai[m.type] || m.type), phu: [m.toBr ? "cho chi nhánh " + h(o.noi(m.toBr)) : "", h(m.note || "")].filter(Boolean).join(" · "), L: hang(m), no: d * (o.sgn[m.type] || 0) * o.amt(m), tra: Y.reduce((a, y) => a + tra(y), 0) }; }),
      ...ban.map((x) => ({ at: x.at, hang: 1, attr: `data-bvd="${h(x.id)}"`, loai: "Bán vải, NVL", phu: h(x.note || ""), L: x.lines.map((l) => ({ ma: l.code, mau: h(l.color || ""), q: l.qty, dv: l.unit, gia: x.lines.length === 1 && l.qty ? x.amount / l.qty : 0 })), no: x.amount, tra: x.tra })),
      ...o.ys.filter((y) => !co.has(y.move || y.mat)).map((y) => ({ at: y.at, attr: `data-payid="${h(y.id)}"`, loai: h(o.ten(y)), phu: h([CACH[y.method], y.note].filter(Boolean).join(" · ")), tra: tra(y) })), ...evXoa(o)];
    w.innerHTML = o.tab === "tien" ? bangTra(o.ys.filter(o.loc).sort((a, b) => b.at - a.at).map((y) => ({ at: y.at, attr: `data-payid="${h(y.id)}"`, cach: `${o.ten(y)} · ${CACH[y.method] || ""}`, ghi: [y.note, y.move ? "kèm đơn hàng" : ""].filter(Boolean).join(" · "), v: tra(y) })), 0, "Tổng") : bangSo(ev, { dau: o.dau, dauAt: o.dauAt, loc: (x) => o.loc(x) && (o.tab !== "hang" || x.hang || !x.loai) });
    w.classList.add("sohis"); $("#sh>.kp,#sh .kp")?.insertAdjacentHTML("beforebegin", moiSo(ev)); hetDong(w); suaDuoc(() => window.kpSs?.khach(o, w, conLai(ev, o.dau)));
  }
  // Nút sửa ngay trên bảng (kamy-bangsua.js, CR-082). Lỗi ở đó không làm hỏng bảng.
  const conLai = (ev, dau) => ev.reduce((a, x) => a + (+x.no || 0) - (+x.tra || 0), +dau || 0), suaDuoc = (f) => { try { f(); } catch (e) { console.error("Sửa trên bảng:", e); } };
  function ncc(o) {
    const w = $("#isvw"), H = w && $$("h3", w).find((x) => /Lịch sử mua và trả tiền/.test(x.textContent)); if (!H) return;
    const ev = [...o.mua.map((x) => ({ at: x.at, attr: `data-ivd="m:${h(x.id)}"`, loai: "Mua hàng", phu: [o.goc(x), x.frt ? "chưa gồm cước vận chuyển" : "", h(x.note || "")].filter(Boolean).join(" · "), L: (x.lines || []).map((l) => { const q = +(l.bq || l.qty) || 0; return { ma: o.mats[l.mat]?.code || "?", mau: h(l.color || ""), q, dv: l.bu || o.mats[l.mat]?.unit || "", gia: q ? (+l.price || 0) * (+l.qty || 0) / q : 0 }; }), no: o.sup(x), tra: o.paid(x) })),
      ...o.tra.map((x) => ({ at: x.at, attr: `data-ivd="m:${h(x.id)}"`, loai: "Trả lại hàng", phu: h(x.note || ""), L: (x.lines || []).map((l) => ({ ma: o.mats[l.mat]?.code || "?", mau: h(l.color || ""), q: Math.abs(+l.qty || 0), dv: o.mats[l.mat]?.unit || "" })), no: -(+x.xr.amount || 0) })),
      ...o.pays.map((p) => ({ at: p.at, attr: `data-ispd="${h(p.id)}"`, loai: "Trả tiền", phu: h([CACH[p.method], p.note].filter(Boolean).join(" · ")), tra: +p.amount || 0 })), ...evXoa(o)];
    bo(H.nextSibling); H.insertAdjacentHTML("afterend", bangSo(ev, { dau: o.dau, dauAt: o.dauAt })); $(".tot", w).insertAdjacentHTML("beforebegin", moiSo(ev)); hetDong(w); suaDuoc(() => window.kpSs?.ncc(o, H.nextElementSibling, conLai(ev, o.dau)));
  }
  function chiNhanh(o) {
    const w = $("#bpv"), t = w && $(".tot", w), H = t && $$("h3", w).find((x) => /^\s*Phiếu/.test(x.textContent)); if (!H) return;
    const co = new Set(o.ms.map((m) => m.id)), tra = (y) => (y.dir === "in" ? 1 : -1) * (+y.amount || 0);
    const ev = [...o.ms.map((m) => ({ at: m.at, attr: `data-bdoc="${h(m.id)}"`, loai: h(o.loai[m.type] || m.type), phu: h(m.note || ""), L: hang(m), no: (m.type === "out" ? 1 : m.type === "ret" ? -1 : 0) * o.amt(m), tra: o.ys.filter((y) => y.bmove === m.id).reduce((a, y) => a + tra(y), 0) })),
      ...o.ys.filter((y) => !co.has(y.bmove)).map((y) => ({ at: y.at, loai: y.dir === "in" ? "Khách trả nợ" : "Trả lại khách", phu: h([CACH[y.method], y.note].filter(Boolean).join(" · ")), tra: tra(y), nut: o.xoa ? `<button type="button" class="btn g s nopdf" data-bydel="${h(y.id)}">Xóa</button>` : "" })), ...evXoa(o)];
    bo(H); gan(w, `<h3>Lịch sử giao dịch</h3>${bangSo(ev, { dau: o.dau, dauAt: o.dauAt, loc: o.loc })}`); t.insertAdjacentHTML("beforebegin", moiSo(ev)); hetDong(w); suaDuoc(() => window.kpSs?.chiNhanh(o, w.lastElementChild, conLai(ev, o.dau)));
  }
  const an1 = (f, k) => (o) => { try { f(o); window.kpDb?.xem(k + ":" + o.id); } catch (e) { console.error("Bảng công nợ:", e); } };
  window.kpSo = { xuong: an1(xuong, "mu"), khach: an1(khach, "pa"), ncc: an1(ncc, "sup"), chiNhanh: an1(chiNhanh, "pa") };
})();
