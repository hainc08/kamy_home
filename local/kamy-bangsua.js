/*
 * Sửa ngay trên bảng công nợ của khách, nhà cung cấp hàng, NCC vải và NVL, khách chi nhánh (CR-082 mục 61, 63), chỉ khi KAMY_GD=moi.
 * Khác bảng nhà gia công (suaso.mjs): ở đây tồn, giá vốn, công nợ đi theo số mới. Không có luật riêng: từng phiếu lưu bằng đúng hàm sửa phiếu của app
 * qua window.KPSS (nhóm sua_so trong giaodien.mjs). kamy-socai.js gọi kpSs.khach, ncc, chiNhanh sau khi vẽ bảng. server.mjs ghép file này sau kamy-socai.js.
 */
(function () {
  "use strict";
  const S = () => window.KPSS, h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const vn = (n) => (+n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 3 }), tien = (n) => { const v = Math.round(+n || 0); return (v < 0 ? "−" : "") + Math.abs(v).toLocaleString("vi-VN"); };
  const ngay = (t) => { const d = new Date(t || 0), z = (n) => String(n).padStart(2, "0"); return `${z(d.getDate())}/${z(d.getMonth() + 1)}/${z(d.getFullYear() % 100)}`; };
  const so0 = (s) => +String(s).replace(/[^\d]/g, "") || 0, so1 = (s) => { const v = parseFloat(String(s).replace(/[^\d,]/g, "").replace(",", ".")); return v > 0 ? Math.round(v * 1000) / 1000 : 0; };
  const CACH = { cash: "Tiền mặt", transfer: "Chuyển khoản" }, HET = 60; // số phiếu hiện sẵn, bấm mới hiện hết
  const toast = (t, ms = 6000) => S().toast(t, ms);

  /* o: { nut (chèn nút trước phần tử này), an: [phần tử ẩn khi sửa], no, P: [phiếu], Y: [lần trả], lai() }
     phiếu: { id, at, loai, phu, L: [{ ma, mau, q, qb (số để nhân giá), dv, gia, le (số lẻ), kq (khóa số lượng) }], cong (tiền cố định trên phiếu), dn (dấu của tiền hàng trong nợ), dt (dấu của tiền trả), tra, du (trả đủ theo phiếu), kt (khóa ô đã trả), khoa: { t, sua }, luu(L, tra) }
     lần trả: { id, at, cach, v, dt, khoa, luu(v) } */
  function gan(o) {
    if (!S() || !o.nut || !(o.P.some((x) => !x.khoa || x.khoa.sua) || o.Y.some((y) => !y.khoa))) return;
    const r = document.createElement("div"); r.className = "row nopdf"; r.style.margin = "8px 0"; r.innerHTML = '<button type="button" class="btn g" data-ssmo data-nopin>Sửa số lượng, đơn giá</button>'; o.nut.before(r);
    r.firstChild.addEventListener("click", async (e) => { e.stopPropagation(); if (window.kpPinGate && !(await window.kpPinGate("sửa bảng công nợ"))) return; if (r.isConnected && !r.hidden) mo(o, r); });
  }
  function mo(o, r) {
    const P = o.P.slice().sort((a, b) => b.at - a.at), Y = o.Y.slice().sort((a, b) => b.at - a.at), tong = (x) => (x.cong || 0) + x.L.reduce((a, l) => a + (l.qb ?? l.q) * l.gia, 0);
    const f = document.createElement("div"); f.className = "sosua0"; f.dataset.sosua = "";
    const dong = (x, i) => (l, j) => `<tr data-ss="${i}|${j}"><td class="dinh"><b>${h(l.ma)}</b>${l.mau ? `<small>${h(l.mau)}</small>` : ""}</td><td class="r">${l.kq || x.khoa ? `${vn(l.q)}${l.dv ? " " + h(l.dv) : ""}` : `<input class="in" inputmode="${l.le ? "decimal" : "numeric"}" data-ssq value="${vn(l.q)}" aria-label="Số lượng ${h(l.ma)} ${h(l.mau)}">${l.dv ? `<small>${h(l.dv)}</small>` : ""}`}</td><td class="r">${x.khoa ? tien(l.gia) : `<input class="in gia" inputmode="numeric" data-ssg value="${l.gia ? tien(l.gia) : ""}" placeholder="0" aria-label="Đơn giá ${h(l.ma)} ${h(l.mau)}">`}</td><td class="r"><b data-sst>${tien((l.qb ?? l.q) * l.gia)}</b></td></tr>`;
    f.innerHTML = `<h3>Sửa ngay trên bảng</h3><div class="hint">Phiếu của dòng đó đổi theo, tồn kho và công nợ tự cộng trừ. Số lượng 0 là bỏ dòng đó khỏi phiếu.</div>
      ${P.length > 8 ? '<input class="in" type="search" data-ssloc placeholder="Tìm mã, màu, ngày" aria-label="Tìm mã, màu, ngày">' : ""}
      ${P.length ? `<div class="sokh" tabindex="0"><table class="sotb sosuab"><thead><tr><th class="dinh">Mã hàng</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead>${P.map((x, i) => `<tbody data-ssp="${i}"${i >= HET ? ' class="soan"' : ""}><tr class="sossp"><td colspan="4"><div><span><b>${ngay(x.at)}</b> · ${h(x.loai)}${x.phu ? `<small>${h(x.phu)}</small>` : ""}</span>${x.khoa ? `<span class="sossk">${h(x.khoa.t)}${x.khoa.sua ? ` <button type="button" class="btn g s" data-ssform="${i}" data-nopin>Sửa phiếu</button>` : ""}</span>` : x.kt ? `<span>Đã trả ${tien(x.tra)}</span>` : `<label>${x.hoan ? "Đã hoàn" : "Đã trả"} <input class="in tien" inputmode="numeric" data-ssd value="${tien(x.tra)}"></label>`}</div></td></tr>${x.L.map(dong(x, i)).join("")}</tbody>`).join("")}${P.length > HET ? `<tbody class="sothem"><tr><td colspan="4"><button type="button" class="btn g s" data-sshet data-nopin>Hiện cả ${vn(P.length)} phiếu</button></td></tr></tbody>` : ""}</table></div>` : ""}
      ${Y.length ? `<h3>Các lần trả tiền</h3><div class="sokh" tabindex="0"><table class="sotb sosuab"><thead><tr><th>Ngày</th><th>Cách trả</th><th class="r">Số tiền</th></tr></thead><tbody>${Y.map((y, i) => `<tr data-ssy="${i}"><td>${ngay(y.at)}</td><td>${h(y.cach)}${y.khoa ? `<small>${h(y.khoa)}</small>` : ""}</td><td class="r">${y.khoa ? tien(y.v) : `<input class="in tien" inputmode="numeric" data-ssa value="${tien(y.v)}" aria-label="Số tiền đã trả">`}</td></tr>`).join("")}</tbody></table></div>` : ""}
      <div class="sosuac"><div data-ssn></div><div class="row"><button type="button" class="btn" data-ssok data-nopin>Lưu</button><button type="button" class="btn g" data-sshuy data-nopin>Hủy</button></div></div>`;
    const cu = [r, ...o.an].filter((e) => e && !e.hidden); cu.forEach((e) => (e.hidden = true)); r.after(f);
    const doc = () => { // phiếu, lần trả có đổi và số nợ sau khi sửa
      let d = 0; const ps = [], ys = [];
      $$("[data-ssp]", f).forEach((b) => {
        const x = P[+b.dataset.ssp]; if (x.khoa) return; let doi = false;
        const L = $$("[data-ss]", b).map((t, j) => { const l = x.L[j], iq = $("[data-ssq]", t), ig = $("[data-ssg]", t), q = iq?.dataset.doi ? (l.le ? so1 : so0)(iq.value) : l.q, gia = ig.dataset.doi ? so0(ig.value) : l.gia, k = q !== l.q || gia !== l.gia; t.classList.toggle("doi", k); doi ||= k; $("[data-sst]", t).textContent = tien((l.kq ? l.qb ?? l.q : q) * gia); return { ...l, q, gia, doi: k }; });
        const id = $("[data-ssd]", b), moi = (x.cong || 0) + L.reduce((a, l) => a + (l.kq ? l.qb ?? l.q : l.q) * l.gia, 0), td = !!id?.dataset.doi && so0(id.value) !== Math.round(x.tra), tra = td ? so0(id.value) : x.du ? x.tra + moi - tong(x) : x.tra;
        if (id && !id.dataset.doi) id.value = tien(tra); $(".sossp", b).classList.toggle("doi", td);
        if (doi || td) { d += x.dn * (moi - tong(x)) - x.dt * (tra - x.tra); ps.push({ x, L, tra: td ? tra : undefined, moi }); }
      });
      $$("[data-ssy]", f).forEach((t) => { const y = Y[+t.dataset.ssy], i = $("[data-ssa]", t); if (!i) return; const v = so0(i.value), k = v !== Math.round(y.v); t.classList.toggle("doi", k); if (k) { d -= y.dt * (v - y.v); ys.push({ y, v }); } });
      const n = ps.length + ys.length; $("[data-ssn]", f).innerHTML = n ? `Đổi ${[ps.length && ps.length + " phiếu", ys.length && ys.length + " lần trả"].filter(Boolean).join(", ")}. Còn nợ ${tien(o.no)} → <b>${tien(o.no + d)} đ</b>` : `Còn nợ <b>${tien(o.no)} đ</b>`; S().dirty = n > 0; return { ps, ys };
    };
    doc();
    f.addEventListener("input", (e) => {
      const i = e.target; e.stopPropagation();
      if (i.dataset.ssloc !== undefined) { const t = i.value.trim().toLowerCase(), T = $("table", f); T.classList.toggle("het", !!t || !$(".sothem", T)); $$("[data-ssp]", f).forEach((b) => (b.hidden = !!t && !b.textContent.toLowerCase().includes(t))); return; }
      i.dataset.doi = 1; if (i.inputMode === "decimal") i.value = i.value.replace(/[^\d.,]/g, ""); else { const v = i.value.replace(/[^\d]/g, ""); i.value = v ? vn(+v) : ""; } doc();
    });
    const dongLai = () => { f.remove(); cu.forEach((e) => (e.hidden = false)); S().dirty = false; };
    f.addEventListener("click", async (e) => {
      e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; // chỗ bấm của app nghe ở khung ngoài, không cho lọt ra
      if ("sshet" in b.dataset) { b.closest("table").classList.add("het"); b.closest("tbody").remove(); return; }
      if ("sshuy" in b.dataset) return dongLai();
      const k = doc(), n = k.ps.length + k.ys.length;
      if (b.dataset.ssform !== undefined) { if (n) return toast("Lưu hoặc hủy các dòng đang sửa trước"); S().dirty = false; return P[+b.dataset.ssform].khoa.sua(); }
      if (!("ssok" in b.dataset)) return; if (!n) return dongLai();
      for (const { x, L, tra, moi } of k.ps) {
        if (!L.some((l) => l.q > 0)) return toast(`Phiếu ngày ${ngay(x.at)}: phải còn ít nhất một dòng. Muốn bỏ cả phiếu thì mở phiếu rồi hủy`);
        if (x.tru !== undefined && tra !== undefined && tra > Math.round(moi - x.tru) + 1) return toast(`Phiếu ngày ${ngay(x.at)}: số đã trả lớn hơn tiền hàng ${tien(moi - x.tru)}`);
      }
      if (k.ys.some((y) => !y.v)) return toast("Số tiền trả phải lớn hơn 0. Muốn bỏ thì mở lần trả rồi xóa");
      let kho; // CR-107: một câu cho mỗi phiếu, chọn bù kho hay không cho cả lượt sửa
      if (window.kpSp) {
        const hg = k.ps.filter((p) => p.x.hang), r = (p) => p.tra ?? p.x.tra, ten = o.ten || "NCC";
        const cau = [...k.ps.filter((p) => !p.x.hang).map((p) => ({ dong: p.L.filter((l) => l.doi).map((l) => { const g = p.x.L.find((y) => y.goc === l.goc); return { ma: l.ma, phu: "", dv: l.dv || " ", q0: g.q, q1: l.q, g0: g.gia, g1: l.gia }; }), no: [{ ten, d: p.moi - tong(p.x) - (r(p) - p.x.tra) }], tra: [p.x.tra, r(p)], chuTra: "đã trả", them: ["tồn và giá vốn tính lại theo"] })), ...k.ys.map(({ y, v }) => ({ dong: [], no: [{ ten, d: -y.dt * (v - y.v) }], tra: [y.v, v], chuTra: "lần trả ngày " + ngay(y.at) }))];
        kho = await window.kpSp.bang(hg.map((p) => ({ ...p.x.hang, L: hangMoi(p.L.filter((l) => l.q > 0)), T: p.moi, paid: r(p) })), cau, [...k.ps.filter((p) => !p.x.hang).map((p) => p.x.at), ...k.ys.map(({ y }) => y.at)], $("[data-ssn]", f).innerHTML);
        if (!kho) return;
      }
      b.disabled = true; let xong = 0;
      try { // từng phiếu lưu trọn; dừng ở phiếu đầu tiên không lưu được
        for (const { x, L, tra } of k.ps) { if (!(await x.luu(L.filter((l) => l.q > 0), tra, kho))) break; xong++; }
        if (xong === k.ps.length) for (const { y, v } of k.ys) { if (!(await y.luu(v))) break; xong++; }
      } catch (er) { toast("Chưa lưu được: " + S().loi(er)); }
      if (!xong) { b.disabled = false; return; }
      S().dirty = false; if (xong < n) setTimeout(() => toast(`Mới lưu được ${xong} trong ${n} chỗ sửa. Mở lại bảng để sửa tiếp phần còn lại`, 9000), 1200); else toast(`Đã sửa ${n} chỗ, tồn kho và công nợ đã tính lại`);
      setTimeout(o.lai, 350);
    });
  }

  const hang = (m) => (m.lines || []).map((l) => ({ goc: l, ma: l.code, mau: [l.color, l.size ? "size " + l.size : "SL tổng"].filter(Boolean).join(" · "), q: +l.qty || 0, gia: +l.unit || 0 }));
  const hangMoi = (L) => L.map((l) => ({ code: l.goc.code, color: l.goc.color, size: l.goc.size, qty: l.q, unit: l.gia }));

  // Khách, nhà cung cấp hàng. dau: công nợ hiện tại. Dấu tiền giống bảng trong kamy-socai.js.
  function khach(o, w, no) {
    const d = o.cust ? 1 : -1, co = new Set(o.ms.map((m) => m.id)), nut = w, ty = (y) => (y.dir === "in" ? 1 : -1) * d;
    gan({ nut, an: [w], no, ten: (o.cust ? "khách " : "NCC ") + (window.KPSP?.PA[o.id]?.name || ""), lai: () => S().moKhach(o.id, o.tab),
      P: o.tab === "tien" ? [] : o.ms.filter((m) => o.loc(m)).map((m) => { const Y = o.ys.filter((y) => y.move === m.id); return { id: m.id, at: m.at, loai: o.loai[m.type] || m.type, phu: m.note || "", hoan: m.type === "ret" || m.type === "rets", L: hang(m), dn: d * (o.sgn[m.type] || 0), dt: d * (m.type === "out" || m.type === "rets" ? 1 : -1), tra: Y.reduce((a, y) => a + (+y.amount || 0), 0), khoa: S().khoaMv(m), hang: { m }, luu: (L, tra, kho) => S().luuMv(m, hangMoi(L), tra, kho) }; }),
      Y: o.tab === "hang" ? [] : o.ys.filter((y) => !co.has(y.move) && o.loc(y)).map((y) => ({ at: y.at, cach: `${o.ten(y)} · ${CACH[y.method] || ""}`, v: +y.amount || 0, dt: ty(y), khoa: y.cny ? "Trả bằng tệ" : S().khoaPy(), luu: (v) => S().luuTien("payments", y, v) })) });
  }
  // NCC vải, NVL. Vải mua bằng đồng: sửa đơn giá; số lượng theo từng cây nên sửa ở phiếu.
  function ncc(o, bang, no) {
    const mats = o.mats;
    gan({ nut: bang, an: [bang], no, lai: () => S().moNcc(o.id),
      P: o.mua.map((x) => {
        const l0 = (x.lines || [])[0], f = x.fab, qb = f ? (f.nk ? +l0?.qty : +f.q) || 0 : 0, ship = +f?.ship || 0;
        const vai = !!f && !x.fx && f.cur === "vnd" && x.lines.length === 1 && Math.abs(qb * f.cny + ship - (+l0.qty || 0) * (+l0.price || 0)) < 2;
        const L = vai ? [{ goc: l0, ma: mats[l0.mat]?.code || "?", mau: `đơn giá 1 ${f.nk ? "m" : f.unit === "y" ? "yard" : f.unit}`, q: +f.q || 0, qb, dv: f.unit, gia: +f.cny || 0, kq: 1 }]
          : (x.lines || []).map((l) => { const q = +(l.bq || l.qty) || 0; return { goc: l, ma: mats[l.mat]?.code || "?", mau: l.color || "", q, le: 1, dv: l.bu || mats[l.mat]?.unit || "", gia: q ? ((+l.price || 0) * (+l.qty || 0)) / q : 0 }; });
        const khoa = !S().sua("i_edit") ? { t: "Bạn chưa có quyền sửa" } : x.fx || (f && !vai) ? { t: x.fx ? "Phiếu bằng tệ" : "Phiếu vải", sua: () => S().moNvl(x) } : (x.lines || []).some((l) => !mats[l.mat]) ? { t: "Mã đã xóa" } : null;
        return { id: x.id, at: x.at, loai: "Mua hàng", phu: x.note || "", L, cong: vai ? ship : 0, tru: Math.max(0, o.amt(x) - o.sup(x)), dn: 1, dt: 1, tra: o.paid(x), du: x.paid == null, kt: !!x.pays?.length, khoa, luu: (R, tra) => S().luuNvl(x, R, tra, vai) };
      }),
      Y: o.pays.map((p) => ({ at: p.at, cach: [CACH[p.method], p.note].filter(Boolean).join(" · "), v: +p.amount || 0, dt: 1, khoa: p.cny ? "Trả bằng tệ" : S().sua("i_edit") ? "" : "Bạn chưa có quyền sửa", luu: (v) => S().luuTien("msupay", p, v) })) });
  }
  function chiNhanh(o, bang, no) {
    const co = new Set(o.ms.map((m) => m.id));
    gan({ nut: bang, an: [bang], no, ten: "khách " + (window.KPSP?.PA[o.id]?.name || ""), lai: () => S().moKhachCn(o.br, o.id),
      P: o.ms.filter((m) => o.loc(m) && (m.type === "out" || m.type === "ret")).map((m) => ({ id: m.id, at: m.at, loai: o.loai[m.type] || m.type, phu: m.note || "", hoan: m.type === "ret" || m.type === "rets", L: hang(m), dn: m.type === "out" ? 1 : -1, dt: m.type === "out" ? 1 : -1, tra: o.ys.filter((y) => y.bmove === m.id).reduce((a, y) => a + (+y.amount || 0), 0), khoa: S().khoaBm(m), hang: { m, cn: true }, luu: (L, tra, kho) => S().luuBm(m, hangMoi(L), tra, kho) })),
      Y: o.ys.filter((y) => !co.has(y.bmove) && o.loc(y)).map((y) => ({ at: y.at, cach: `${y.dir === "in" ? "Khách trả nợ" : "Trả lại khách"} · ${CACH[y.method] || ""}`, v: +y.amount || 0, dt: y.dir === "in" ? 1 : -1, khoa: S().khoaPy(), luu: (v) => S().luuTien("bpays", y, v) })) });
  }
  window.kpSs = { khach, ncc, chiNhanh };
})();
