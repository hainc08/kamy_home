// Câu báo thay đổi trước khi lưu bản sửa phiếu (CR-107). Không import: server ghép file này vào đầu /kamy-suaphieu.js.
const spSo = (n) => (+n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 3 }), spTien = (n) => Math.round(Math.abs(+n || 0)).toLocaleString("vi-VN");
const spGon = (L, n, chu) => (L.length > n ? [...L.slice(0, n), `${L.length - n} ${chu}`] : L);

// Dòng phiếu cũ và mới gộp theo mã, màu, size: [{ ma, phu, q0, q1, g0, g1 }], chỉ dòng có đổi. Giá lấy giá trước giảm.
export function spDong(cu, moi) {
  const M = new Map(), put = (L, a, b) => { for (const l of L || []) { const k = [l.code, l.color || "", l.size || ""].join("|"), o = M.get(k) || { k, ma: l.code, phu: [l.color, l.size || "SL tổng"].filter(Boolean).join(" "), q0: 0, q1: 0, t0: 0, t1: 0 }, q = +l.qty || 0; o[a] += q; o[b] += q * (+(l.unit0 ?? l.unit) || 0); M.set(k, o); } };
  put(cu, "q0", "t0"); put(moi, "q1", "t1");
  return [...M.values()].map(({ t0, t1, ...o }) => ({ ...o, g0: o.q0 ? t0 / o.q0 : null, g1: o.q1 ? t1 / o.q1 : null })).filter((o) => o.q0 !== o.q1 || Math.abs((o.g0 ?? 0) - (o.g1 ?? 0)) > 0.5);
}
// Số cái kho tăng, giảm theo từng ô khi sửa. d0, d1: chiều của phiếu cũ, phiếu mới với kho (1 vào, -1 ra, 0 không đụng).
export function spKho(cu, moi, d0, d1) {
  const M = new Map(), put = (L, d) => { for (const l of L || []) { const k = [l.code, l.color || "", l.size || ""].join("|"), o = M.get(k) || { code: l.code, color: l.color || "", size: l.size || "", d: 0 }; o.d += d * (+l.qty || 0); M.set(k, o); } };
  put(cu, -d0); put(moi, d1);
  return [...M.values()].filter((o) => Math.abs(o.d) > 1e-9);
}
// Có mã, màu, size chưa từng nằm trên phiếu cũ: đổi hàng, bắt buộc bù kho.
export const spDoiMa = (cu, moi) => { const k = (l) => [l.code, l.color || "", l.size || ""].join("|"), S = new Set((cu || []).map(k)); return (moi || []).some((l) => +l.qty > 0 && !S.has(k(l))); };

/* Một câu: "AO-01 Đen S 10 → 8 cái: khách Lan bớt nợ 1.000.000 đ, kho AO-01 Đen S +2."
   o: { dong: [spDong…, dv], no: [{ ten, d }], tra: [cũ, mới], chuTra, kho: [spKho…], tenKho, them: [chữ] }, cach "a" là không bù kho. */
export function spCau(o, cach = "b") {
  const dv = (x) => x.dv || "cái", ten = (x) => [x.ma, x.phu].filter(Boolean).join(" "), gia = (x) => x.g0 != null && x.g1 != null && Math.abs(x.g0 - x.g1) > 0.5 ? `giá ${spTien(x.g0)} → ${spTien(x.g1)} đ` : "";
  const G = new Map(), trai = []; // chỉ đổi giá mà giống nhau cả mã thì gộp một lần
  for (const x of o.dong || []) { if (x.q0 !== x.q1) { trai.push(`${ten(x)} ${spSo(x.q0)} → ${spSo(x.q1)} ${dv(x)}${gia(x) ? ", " + gia(x) : ""}`); continue; } const k = x.ma + "|" + gia(x), g = G.get(k); if (g) g.n++; else { const r = { x, n: 1, i: trai.length }; G.set(k, r); trai.push(""); } }
  for (const g of G.values()) trai[g.i] = `${g.n > 1 ? g.x.ma : ten(g.x)} ${gia(g.x)}`;
  const phai = [];
  for (const n of o.no || []) if (Math.abs(n.d) >= 1) phai.push(`${n.ten} ${n.d > 0 ? "tăng" : "bớt"} nợ ${spTien(n.d)} đ`);
  if (o.tra && Math.round(o.tra[0]) !== Math.round(o.tra[1])) phai.push(`${o.chuTra || "đã trả"} ${spTien(o.tra[0])} → ${spTien(o.tra[1])} đ`);
  const K = (o.kho || []).filter((x) => x.d), kho = o.tenKho || "kho";
  if (K.length && cach === "a") { const t = K.filter((x) => x.d > 0).reduce((a, x) => a + x.d, 0), h = K.filter((x) => x.d < 0).reduce((a, x) => a - x.d, 0); phai.push(`${kho} giữ nguyên, ghi ${[t && `hao hụt ${spSo(t)} cái`, h && `thừa ${spSo(h)} cái`].filter(Boolean).join(", ")}`); }
  else if (K.length) {
    const M = new Map(); for (const x of K) M.set(x.code, [...(M.get(x.code) || []), x]);
    const dau = (v) => (v > 0 ? "+" : "−") + spSo(Math.abs(v));
    phai.push(`${kho} ` + spGon([...M].flatMap(([c, L]) => (L.length > 1 && L.every((x) => x.d > 0 === L[0].d > 0) ? [`${c} ${dau(L.reduce((a, x) => a + x.d, 0))}`] : L.map((x) => `${[c, x.color, x.size || "SL tổng"].filter(Boolean).join(" ")} ${dau(x.d)}`))), 5, "ô khác").join(", "));
  } else if (o.kho) phai.push(`${kho} không đổi`);
  phai.push(...(o.them || []));
  if (!trai.length && !phai.some((x) => !/không đổi$/.test(x))) return "Không đổi số lượng, tiền và kho.";
  const s = (trai.length ? spGon(trai, 4, "dòng khác").join("; ") + ": " : "") + (phai.length ? phai.join(", ") : "công nợ không đổi") + ".";
  return s[0].toUpperCase() + s.slice(1);
}
