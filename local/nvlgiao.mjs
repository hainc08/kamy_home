/*
 * NVL trừ kho lúc giao hàng, theo khâu (CR-068). Hàm thuần; server ghép vào đầu /kamy-nvlgiao.js nên không import.
 * Báo cắt chỉ trừ vải. NVL "giao đi để may" trừ khi hàng qua khâu may, NVL "giao đi để hoàn thiện" trừ khi hàng tới hoàn thiện.
 * Phiếu mprod kiểu mới mang nv: { may: { "mã|màu": số }, ht: {...} } = số cái trên phiếu này đã trừ NVL khâu đó từ trước.
 * Phiếu không có nv (cắt trước CR-068, tồn đầu kỳ ở xưởng, chi nhánh gửi xưởng) là hàng đã trừ đủ NVL: giao tiếp không trừ nữa.
 * st(nơi) trả công đoạn của nơi đó ("cat" cho CUT, "" khi không phải nơi gia công); ord là thứ tự công đoạn đang dùng (SORD).
 */
const NVK = ["may", "ht"], nvO = (k) => (k === "may" ? "nvMay" : "nvHt"), nvSo = (v) => +v || 0;
export const nvChua = (m) => !!m && !m.fab && !m.nvMay && !m.nvHt; // tạo trước CR-068, chưa chọn giao đi đâu
export const nvKhau = (m) => (m?.fab ? "vai" : m?.nvHt && !m.nvMay ? "ht" : "may"); // khâu trừ mặc định
export const nvCo = (m, k) => !!m && !m.fab && (nvChua(m) || !!m[nvO(k)]); // có hiện ở bảng của khâu k không
export const nvDong = (x, m) => (x?.nk === "ht" && nvCo(m, "ht") ? "ht" : nvKhau(m)); // dòng định mức; nk: người dùng chọn thêm ở bảng hoàn thiện

const nvMoi = (d) => !!d.nv && typeof d.nv === "object";
const hang = (ord, s) => (s ? ord.indexOf(s) : -1), moc = (ord, k) => (k === "may" ? Math.max(1, ord.indexOf("may")) : ord.indexOf("ht") < 0 ? ord.length : ord.indexOf("ht"));
// Dòng hàng này có đi qua khâu k không. Không có nơi giao: chỉ tính khi giao thẳng vào đúng khâu đó.
const qua = (k, from, to, st, ord) => { const b = hang(ord, st(to)), m = moc(ord, k); return b >= 0 && b >= m && (from ? hang(ord, st(from)) >= 0 && hang(ord, st(from)) < m : b === m); };

export const nvTruoc = (k, u, st, ord) => { const i = hang(ord, st(u)); return i >= 0 && i < moc(ord, k); }; // nơi này nằm trước khâu k

// Các bảng NVL của phiếu: vai (vải, lúc hàng vào sản xuất), may, ht
export function nvPha(d, st, ord) {
  if (d.op === "done" || d.op === "dmg" || d.op === "ot") return [];
  const L = (d.lines || []).filter((l) => l.to !== "LOSS" && nvSo(l.qty) > 0), r = [];
  if (!d.from && L.some((l) => { const s = hang(ord, st(l.to)); return s >= 0 && s <= moc(ord, "may"); })) r.push("vai");
  for (const k of NVK) if (L.some((l) => qua(k, d.from, l.to, st, ord))) r.push(k);
  return r;
}
// Số cái đang ở trước mỗi khâu mà đã trừ NVL khâu đó từ trước; giu là số đang có trước khâu
export function nvSan(docs, st, ord) {
  const R = { may: {}, ht: {}, giu: { may: {}, ht: {} } };
  for (const d of docs) {
    if (!d || d.op === "dmg") continue;
    for (const k of NVK) {
      const m = moc(ord, k), P = R[k], G = R.giu[k], truoc = (u) => { const i = hang(ord, st(u)); return i >= 0 && i < m; }, f = !!d.from && truoc(d.from), moi = nvMoi(d);
      const cong = (o, l, q) => { const i = l.code + "|" + l.color; o[i] = (o[i] || 0) + q; };
      for (const l of d.lines || []) {
        const q = nvSo(l.qty), v = d.op !== "done" && truoc(l.to); if (v === f) continue;
        const g = v || !l.c0 ? l : { ...l, color: l.c0 }; cong(G, g, v ? q : -q); // rời nơi giao: trừ theo màu gốc (CR-090)
        if (d.dc) continue;
        if (v ? d.from || !moi : !moi) cong(P, g, v ? q : -q); // quay lại từ sau khâu: đã trừ rồi
      }
      if (f) for (const l of d.extra || []) { cong(G, l, nvSo(l.qty)); if (!moi && !d.dc) cong(P, l, nvSo(l.qty)); }
      if (moi) for (const [i, q] of Object.entries(d.nv[k] || {})) P[i] = (P[i] || 0) - nvSo(q);
    }
  }
  for (const k of NVK) for (const i of Object.keys(R[k])) { const v = Math.max(0, Math.min(R[k][i], R.giu[k][i] || 0)); if (v) R[k][i] = v; else delete R[k][i]; }
  return R;
}
// Phiếu sắp lưu: nv để ghi vào phiếu, can là các dòng phải trừ NVL ở từng khâu. Phần đã trừ sẵn dành cho hàng chuyển đi trước, còn lại mới tới hàng hỏng.
export function nvTach(d, san, st, ord) {
  const nv = {}, can = { may: [], ht: [] };
  if (d.op !== "done" && d.from) for (const k of NVK) {
    if (hang(ord, st(d.from)) < 0 || hang(ord, st(d.from)) >= moc(ord, k)) continue;
    const con = { ...san[k] }, o = {};
    for (const l of [...(d.lines || [])].sort((a, b) => (a.to === "LOSS") - (b.to === "LOSS"))) {
      const i = l.code + "|" + (l.c0 || l.color), q = Math.min(con[i] || 0, nvSo(l.qty)); if (!(q > 0) || !(l.to === "LOSS" || qua(k, d.from, l.to, st, ord))) continue;
      con[i] -= q; o[i] = (o[i] || 0) + q;
    }
    if (Object.keys(o).length) nv[k] = o;
  }
  Object.assign(can, nvCon({ ...d, nv }, st, ord));
  return { nv, can };
}
export function nvCon(d, st, ord) {
  const can = { may: [], ht: [] }; if (d.op === "done" || d.op === "dmg" || d.op === "ot") return can;
  for (const k of NVK) {
    const con = { ...(d.nv?.[k] || {}) };
    for (const l of d.lines || []) {
      if (l.to === "LOSS" || !(nvSo(l.qty) > 0) || !qua(k, d.from, l.to, st, ord)) continue;
      const i = l.code + "|" + (l.c0 || l.color), a = Math.min(con[i] || 0, nvSo(l.qty)); con[i] = (con[i] || 0) - a;
      if (nvSo(l.qty) > a) can[k].push({ ...l, qty: nvSo(l.qty) - a });
    }
  }
  return can;
}
// Số lô giao giặt 1 đến 100 rồi quay lại 1, chung cho mọi nhà giặt. MU: { id: công đoạn hoặc { stage } }. Trả { id xưởng: số } hoặc null.
export function loGiat(mprod, MU, d) {
  if (d.op !== "in" && d.op !== "move") return null;
  const g = (u) => Object.hasOwn(MU, u) && (MU[u]?.stage || MU[u]) === "giat", to = [...new Set((d.lines || []).filter((l) => l.to && l.to !== "LOSS" && nvSo(l.qty) > 0 && g(l.to)).map((l) => l.to))];
  if (!to.length) return null;
  let at = -1, n = 0;
  for (const x of Object.values(mprod)) if (x?.lg && typeof x.lg === "object") { const v = Object.values(x.lg).map(nvSo); if (!v.length) continue; const lt = nvSo(x.lgAt) || nvSo(x.at), y = v[v.length - 1]; if (lt > at || (lt === at && y > n)) { at = lt; n = y; } }
  return Object.fromEntries(to.map((u) => [u, (n = (n % 100) + 1)]));
}
