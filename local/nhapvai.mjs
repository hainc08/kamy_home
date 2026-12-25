/*
 * Nhập một lúc nhiều mã vải (CR-038). Hàm thuần: server dùng ở POST /api/nhapvai, màn hình dùng chung (server ghép vào đầu /kamy-nhapvai.js), nên không import.
 * Mỗi mã ra một phiếu matmv như màn Nhập vải, cả lô ghi một lần. Khổ vải, gam/m² (mats.fw, mats.gsm) chỉ để đối chiếu số kg, không đổi tiền.
 */
const nvN = (v) => { const n = +v; return Number.isFinite(n) ? n : 0; };
// Số kg đáng ra phải có của mt mét vải; 0 là chưa đủ thông tin.
export const estKg = (mt, w, g) => (nvN(mt) > 0 && nvN(w) > 0 && nvN(g) > 0 ? Math.round(mt * w * g) / 1000 : 0);
// Chia cước tổng cho từng mã: theo số kg tính ra, có mã thiếu khổ hoặc gam/m² thì cả lô theo số mét. unit: 1 là đồng, 0.01 là tệ. Cộng lại đúng bằng total.
export function splitShip(total, items, unit = 1) {
  const kg = items.map((x) => estKg(x.mt, x.w, x.g)), W = kg.every((v) => v > 0) ? kg : items.map((x) => Math.max(0, nvN(x.mt))), S = W.reduce((a, v) => a + v, 0), T = Math.round(nvN(total) / unit);
  if (!(S > 0) || !(T > 0)) return items.map(() => 0);
  const raw = W.map((v) => (T * v) / S), out = raw.map(Math.floor); let left = T - out.reduce((a, v) => a + v, 0);
  for (const i of raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1])) { if (left <= 0) break; out[i]++; left--; }
  return out.map((v) => Math.round(v * unit * 100) / 100);
}
// Tiền đã trả cước của cả lô: trừ vào phiếu đầu trước.
export const splitPaid = (paid, fees) => { let p = Math.max(0, Math.round(nvN(paid))); return fees.map((f) => { const v = Math.min(p, f); p -= v; return v; }); };

/* Server. b: { items: [{ id, code, name, imgs, colors, fw, gsm, doc }] }. Trả { error, status } hoặc { items: [{ id, doc, mid, mat, was }] }; done: gửi lại do mất mạng. */
export function lotOps(db, b, who, now = Date.now()) {
  const bad = (error, status = 400) => ({ status, error }), L = Array.isArray(b?.items) ? b.items : [], S = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : ""), nm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();
  if (!L.length || L.length > 50) return bad("Chưa có mã vải nào");
  if (L.some((x) => !x || typeof x.id !== "string" || !/^[\w-]{6,60}$/.test(x.id)) || new Set(L.map((x) => x.id)).size !== L.length) return bad("invalid-argument");
  const had = L.filter((x) => Object.hasOwn(db.matmv || {}, x.id));
  if (had.length) return had.length === L.length && had.every((x) => db.matmv[x.id].by === who.uid) ? { done: true, items: [] } : bad("Lô này đã lưu, tải lại trang", 409);
  const seen = new Set(), out = [];
  for (const x of L) {
    const code = S(x.code, 41).toUpperCase(), d = x.doc, l = Array.isArray(d?.lines) && d.lines.length === 1 ? d.lines[0] : null;
    if (!code || code.length > 40 || !/^[A-Z0-9_\-@.+]+$/.test(code)) return bad(`Mã vải “${code}” có ký tự không dùng được, chỉ gồm chữ không dấu, số và các dấu - _ . +`);
    if (seen.has(nm(code))) return bad(`Mã ${code} ghi hai lần trong lô, gộp lại thành một mã`);
    seen.add(nm(code));
    const [mid, was] = Object.entries(db.mats || {}).find(([id, m]) => m && (id === code || nm(String(m.code || id)) === nm(code))) || [code];
    if (was && !was.fab) return bad(`Mã ${code} đã là nguyên vật liệu khác. Đặt mã vải khác`, 409);
    if (d?.type !== "buy" || !d.fab || !l || !(nvN(l.qty) > 0) || l.qty > 1e7 || !(+l.price >= 0) || l.price > 1e10) return bad(`Mã ${code}: chưa có số mét hoặc giá không đúng`);
    const ref = (v, max) => (nvN(v) > 0 && v <= max ? nvN(v) : 0), fw = ref(x.fw, 10), gsm = ref(x.gsm, 5000), names = (A, n) => [...new Set((Array.isArray(A) ? A : []).filter((v) => typeof v === "string" && v.trim() && v.length <= n))];
    const imgs = names(x.imgs, 120).filter((i) => /^[\w./-]+$/.test(i) && !i.includes("..")).slice(0, 20), colors = names(x.colors, 60), name = S(x.name, 200), more = { ...(fw ? { fw } : {}), ...(gsm ? { gsm } : {}) };
    // Giá bình quân như matStock của app; tồn đầu kỳ chưa có giá thì lấy luôn giá lô này (kpOt.wait).
    const m = was || { code, name: name || code, unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, minStock: 0, norm: 0, normAuto: false, note: "", at: now, by: who.uid };
    const s0 = nvN(m.stock), p0 = nvN(m.price), q = +l.qty, amt = q * +l.price, wait = !(p0 > 0) && Object.values(db.settings?.openstock?.rows || []).some((r) => r?.np && !r.adj && (r.k === "m" || r.k === "f") && r.mat === mid);
    const price = Math.round(s0 > 0 && !wait ? (s0 * p0 + amt) / (s0 + q) : amt / q);
    const mat = { ...m, ...(name ? { name } : {}), imgs: x.imgs ? imgs : m.imgs || [], colors: [...new Set([...(m.colors || []), ...colors])], ...more, stock: Math.round((s0 + q) * 1000) / 1000, price, lastPrice: Math.round(amt / q), ...(s0 > 0 ? { pricePrev: { p0, p1: price } } : {}) };
    out.push({ id: x.id, mid, mat, was, code, doc: { ...d, lines: [{ ...l, mat: mid }], at: nvN(d.at) > 0 ? +d.at : now, by: who.uid, byName: who.name } });
  }
  return { items: out };
}
