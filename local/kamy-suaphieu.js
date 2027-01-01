/*
 * Hộp "Kiểm tra trước khi lưu" khi sửa phiếu (CR-107): một câu báo mọi thứ thay đổi, báo ngày đã chốt sổ, chọn bù kho hay không.
 * Luật câu chữ ở suaphieu.mjs (server ghép vào đầu file này). App gọi qua window.kpSp (nhóm sua_phieu trong HTML_FIXES), đọc app qua window.KPSP.
 * Cách b (mặc định): kho bù trừ theo số mới. Cách a: kho giữ nguyên, phần chênh ghi thành phiếu điều chỉnh (hao hụt, thừa) ngay sau phiếu gốc:
 * cửa hàng chính là moves "adj", chi nhánh là bmoves "xout" hoặc "xin". Đổi sang mã, màu, size khác thì chỉ có cách b.
 */
const S = () => window.KPSP, esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const css = document.createElement("style");
css.textContent = `.kpspc{font-size:17px;line-height:1.45;font-weight:700;margin:4px 0 10px}.kpspo{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line,#ddd);border-radius:10px;margin:0 0 8px;cursor:pointer;min-height:44px;box-sizing:border-box}
.kpspo input{width:20px;height:20px;margin:1px 0 0;flex:none}.kpspo span{min-width:0}.kpspo small{display:block;font-size:13px;opacity:.75;font-weight:400}.kpspo:has(input:checked){border-color:currentColor}`;
document.head.append(css);

const khoaNgay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// Các ngày đã chốt sổ (Kết sổ đếm tiền, CR-034) trong những mốc thời gian đưa vào
const daChot = (T) => { const R = (window.kpRaw && window.kpRaw("ksclose")) || {}; return [...new Set(T.filter(Boolean).map(khoaNgay))].filter((k) => R[k] && R[k].status !== "deleted"); };
const chot = (...T) => { const L = daChot(T); return L.length ? ` <b style="color:var(--bad,#b91c1c)">Ngày ${L.map((k) => k.split("-").reverse().join("/")).join(", ")} đã chốt sổ. Làm xong thì vào Kết sổ đếm tiền chốt lại ngày đó.</b>` : ""; };

const chon = (coA) => `<div data-kpsp><label class="kpspo"><input type="radio" name="kpsp" value="b" checked><span><b>Bù trừ kho</b><small>Kho cộng, trừ đúng theo số vừa sửa</small></span></label>${coA ? '<label class="kpspo"><input type="radio" name="kpsp" value="a"><span><b>Không bù trừ kho</b><small>Kho giữ nguyên, phần chênh ghi vào hao hụt hoặc thừa</small></span></label>' : ""}</div>`;
// Ruột hộp: câu báo, ngày chốt sổ, hai cách. O là một hoặc nhiều phiếu.
const ruot = (O, coA, at) => `${O.map((o, i) => `<p class="kpspc" data-kpcau="${i}">${esc(spCau(o))}</p>`).join("")}${chot(...at) ? `<div class="note">${chot(...at)}</div>` : ""}${O.some((o) => o.kho?.length) && coA !== null ? chon(coA) : ""}`;
const nghe = (w, O) => w.addEventListener("change", (e) => { if (e.target.name === "kpsp") w.querySelectorAll("[data-kpcau]").forEach((p) => { p.textContent = spCau(O[+p.dataset.kpcau], e.target.value); }); });
const cachChon = (w) => w.querySelector("input[name=kpsp]:checked")?.value || "b";

// Hỏi trong hộp nhỏ của app. Trả "a", "b" hoặc false. coA: có cho chọn không bù kho; null là không hiện phần chọn.
function hoi(O, { coA = false, at = [], duoi = "", nut = "Xác nhận sửa" } = {}) {
  return new Promise((xong) => {
    const ov = document.querySelector("#ov2"), sh = document.querySelector("#sh2"), w = document.createElement("div");
    w.innerHTML = `<h2 style="font-size:20px;margin:0 0 6px">Kiểm tra trước khi lưu</h2>${ruot(O, coA, at)}${duoi ? `<div class="hint" style="margin:6px 0 0">${duoi}</div>` : ""}<div class="row" style="margin-top:14px"><button type="button" class="btn" data-y>${nut}</button><button type="button" class="btn g" data-n data-nopin>Quay lại</button></div>`;
    sh.replaceChildren(w); nghe(w, O); ov.classList.add("on");
    sh.onclick = (e) => { const y = e.target.closest("[data-y]"); if (!y && !e.target.closest("[data-n]")) return; const c = y ? cachChon(w) : false; ov.classList.remove("on"); xong(c); };
  });
}

const tenNo = (id, kh) => `${kh ? "khách" : "NCC"} ${S().PA[id]?.name || "(đã xóa)"}`;
// Nợ tăng, giảm của từng người. s: chiều của tiền hàng với số nợ (bán, nhập 1; trả hàng -1)
function noDoi(p0, e0, p1, e1, kh) { if (p0 === p1) return p0 ? [{ ten: tenNo(p0, kh), d: e1 - e0 }] : []; return [p0 && { ten: tenNo(p0, kh), d: -e0 }, p1 && { ten: tenNo(p1, kh), d: e1 }].filter(Boolean); }
const chieu = (t) => (t === "out" || t === "in" ? 1 : -1), laKh = (t) => t === "out" || t === "ret", traCh = (t) => (t === "out" ? "khách đã trả" : t === "in" ? "đã trả NCC" : t === "ret" ? "đã hoàn khách" : "NCC đã hoàn");

// Phiếu cửa hàng chính. L: dòng mới, T: tiền phiếu mới, paid: tiền trả kèm phiếu mới
function moTaDon(m, C, L, T, paid) {
  const tra0 = S().PY.filter((y) => y.move === m.id).reduce((a, y) => a + (+y.amount || 0), 0), kh = laKh(C.type), mat = C.type === "out" && C.reason === "other";
  const kho = spKho(m.lines, L, S().delta(m.type, m.restock), S().delta(C.type, C.restock)), dong = m.fx ? spDong(m.lines, L).map((x) => ({ ...x, g0: null })) : spDong(m.lines, L);
  return { dong, kho, no: m.fx || C.fx?.fx ? [] : noDoi(m.partner || "", chieu(m.type) * (S().amt(m) - tra0), C.partner || "", chieu(C.type) * ((mat ? 0 : T) - paid), kh), tra: [tra0, paid], chuTra: traCh(C.type),
    them: C.type === "in" && dong.length ? ["giá vốn và lãi của hàng đã bán tính lại theo"] : [] };
}
// Phiếu chi nhánh
function moTaCn(m, B, L, T, paid) {
  const g = S().brPriced(m.type), tra0 = S().bPaidOf(m), d = S().brSg(m), d1 = S().brSg({ type: m.type, restock: m.type === "ret" ? B.restock !== false : undefined });
  return { dong: g ? spDong(m.lines, L) : spDong(m.lines, L).map((x) => ({ ...x, g0: null })), kho: spKho(m.lines, L, d, d1), tenKho: "kho " + S().brName(m.br), no: g ? noDoi(m.partner || "", chieu(m.type) * (S().bAmt(m) - tra0), B.partner || "", chieu(m.type) * (T - paid), true) : [], tra: g ? [tra0, paid] : null, chuTra: traCh(m.type) };
}
const quyenA = (o, cn) => !o.kho.length || (S().R("s_count") && (!cn || ((!o.kho.some((x) => x.d > 0) || S().R("s_out")) && (!o.kho.some((x) => x.d < 0) || S().R("s_in")))));
const coA = (m, L, o, cn) => o.kho.length > 0 && m.type !== "xin" && m.type !== "xout" && !spDoiMa(m.lines, L) && quyenA(o, cn);

const ghiChu = (m) => `Sửa phiếu ${S().ono(m.id)}, không bù trừ kho`;
// Cách a ở cửa hàng chính: kho không đụng tới, ghi phiếu điều chỉnh đúng bằng phần đáng lẽ bù, đặt ngay sau phiếu gốc để giá vốn nối tiếp đúng thứ tự
async function buKho(m, L, d1) {
  const lines = spKho(m.lines, L, S().delta(m.type, m.restock), d1).map((x) => { const c = S().pcost(x.code, x.color); return { code: x.code, color: x.color, size: x.size, qty: -x.d, unit: 0, cost: c }; });
  if (lines.length) await S().db.collection("moves").add({ type: "adj", reason: "", partner: "", note: ghiChu(m), sp: m.id, lines, by: S().me || "", byName: S().myNm(), at: (+m.at || Date.now()) + 1 });
}
async function buCn(m, K) {
  for (const [t, s] of [["xout", 1], ["xin", -1]]) {
    const lines = K.filter((x) => x.d * s > 0).map((x) => ({ code: x.code, color: x.color, size: x.size, qty: Math.abs(x.d), unit: 0, cost: (m.lines || []).find((l) => l.code === x.code && l.color === x.color)?.cost ?? S().pcost(x.code, x.color) })), now = Date.now();
    if (lines.length) await S().db.collection("bmoves").add({ br: m.br, type: t, partner: "", lines, restock: null, dest: "", unit: "", note: ghiChu(m), sp: m.id, by: S().me || "", byName: S().myNm(), at: (+m.at || now) + 1, hist: [{ at: now, by: S().me || "", byName: S().myNm(), act: "Tạo phiếu", txt: ghiChu(m) }] });
  }
}

window.kpSp = {
  chot, hoi,
  // bấm Xác nhận sửa ở biên lai: trả cách bù kho, hoặc false nếu quay lại
  don: (C, R, T) => { const o = moTaDon(C.edit, C, R, T, +C.paid || 0); return hoi([o], { coA: coA(C.edit, R, o), at: [C.edit.at], duoi: S().orderExplain(C, R) }); },
  buKho,
  // phần chèn vào hộp kiểm tra của phiếu chi nhánh
  cn: (B, L, paid, T) => { const m = S().BM.find((x) => x.id === B.edit); if (!m) return ""; const o = moTaCn(m, B, L, T, +paid || 0); setTimeout(() => { const w = document.querySelector("#sh2 [data-kpspcn]"); if (w) nghe(w, [o]); }); return `<div data-kpspcn style="margin-top:10px">${ruot([o], coA(m, L, o, true), [m.at])}</div>`; },
  cachCn: () => cachChon(document.querySelector("#sh2")),
  cnTinh: (m, L, restock) => spKho(m.lines, L, S().brSg(m), S().brSg({ type: m.type, restock })), buCn,
  // phiếu mua vải, NVL: câu chèn trước câu hỏi của app
  nvl: (x, ls, doc) => {
    const ten = (l) => S().MATS[l.mat]?.code || "?", doi = (L) => L.map((l) => ({ code: ten(l), color: l.color || " ", size: " ", qty: +l.qty || 0, unit: +l.price || 0 })), mua = x.type === "buy", dv = Object.fromEntries([...x.lines, ...ls].map((l) => [ten(l), S().MATS[l.mat]?.unit || ""]));
    const moi = { ...x, ...doc, lines: ls }, no = (y) => S().mvSup(y) - S().bPaid(y);
    const o = { dong: spDong(doi(x.lines), doi(ls)).map((d) => ({ ...d, phu: d.phu.trim(), dv: dv[d.ma] || " ", ...(mua ? {} : { g0: null }) })), kho: spKho(doi(x.lines), doi(ls), mua ? 1 : -1, mua ? 1 : -1).map((k) => ({ ...k, color: k.color.trim(), size: "" })), no: mua && !x.fx && !doc.fx ? (x.supId === moi.supId ? [{ ten: "NCC " + (x.supplier || ""), d: no(moi) - no(x) }] : []) : [] };
    return `<b data-kpcau>${esc(spCau(o).replace(/ SL tổng/g, ""))}</b>${chot(x.at)}<br>`;
  },
  // bảng sửa công nợ: K = [{ m, L, T, paid, cn }] là các phiếu hàng; cau = câu viết sẵn cho phần khác (NVL, lần trả)
  bang: (K, cau, at, no) => {
    const O = K.map(({ m, L, T, paid, cn }) => (cn ? moTaCn(m, { partner: m.partner, restock: m.restock !== false }, L, T, paid) : moTaDon(m, { type: m.type, reason: m.reason, partner: m.partner || "", restock: m.restock !== false }, L, T, paid))), co = O.some((o) => o.kho.length);
    return hoi([...O, ...cau], { coA: co ? K.every(({ m, L, cn }, i) => !O[i].kho.length || coA(m, L, O[i], cn)) : null, at: [...K.map((k) => k.m.at), ...at], duoi: no });
  },
};
