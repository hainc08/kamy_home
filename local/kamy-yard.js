/*
 * Tồn vải hiện cả yard và mét (CR-039 mục 4). Chỉ hiển thị: kho vẫn trừ theo mét, công thức của app giữ nguyên.
 * Yard còn lại của một cây = mét còn lại ÷ quy đổi của đúng cây đó. Cây nhập theo mét không có yard nên không cộng vào tổng yard,
 * chỗ có cả hai loại thì ghi "trong đó". HTML_FIXES.hien_yard nối các màn vải của app vào window.kpYd.
 */
(() => {
  const A = () => window.KPAPP || {};
  const n2 = (v) => Math.round((+v || 0) * 100) / 100, vn = (v) => n2(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  const isY = (r) => r?.unit === "y" && +r.k > 0;
  const m = (v) => `${vn(v)} m`;
  // Yard còn của một màu. y: số yard, mix: màu này còn cả vải không theo yard.
  function col(o) {
    let y = 0, my = 0, all = 0;
    for (const r of o?.rs || []) { const l = Math.max(0, +r.left || 0); all += l; if (isY(r)) { y += l / r.k; my += l; } }
    const left = Math.max(0, +o?.left || 0);
    // Có lần dùng không ghi cây nào (trừ theo tổng): tồn thật ít hơn cộng các cây, yard giảm theo cùng tỷ lệ.
    if (all > left + 0.05) { y *= left / all; my *= left / all; }
    return { y, mix: left - my > 0.05 };
  }
  const sum = (L) => L.reduce((a, o) => { const c = col(o); return { y: a.y + c.y, mix: a.mix || c.mix }; }, { y: 0, mix: false });
  const show = (c, left) => (!(c.y > 0.005) ? m(left) : c.mix ? `${m(left)} (trong đó ${vn(c.y)} y)` : `${vn(c.y)} y / ${m(left)}`);
  const cols = (id) => { try { return A().fabCols(id) || []; } catch { return []; } };
  window.kpYd = {
    roll: (r) => (isY(r) ? `${vn(r.left / r.k)} y / ${m(r.left)}` : m(r.left)),
    // Dòng trong phiếu cắt đã lưu (k chỉ có từ bản này)
    part: (r, v) => (r.unit === "y" && +r.k > 0 && +v > 0.005 ? `<br><small>${vn(v / r.k)} y</small>` : ""),
    col: (o) => show(col(o), o.left),
    colN: (o) => { const y = col(o).y; return y > 0.005 ? n2(y) : ""; },
    colV: (o) => { const y = col(o).y; return y > 0.005 ? vn(y) : ""; },
    sum: (L, left) => show(sum(L), left),
    sumV: (L) => { const y = sum(L).y; return y > 0.005 ? vn(y) : ""; },
    mat: (id, left) => show(sum(cols(id)), left),
    kho: (L) => { const y = sum(L.flatMap((x) => cols(x.id))).y; return y > 0.005 ? ` · ${(Math.round(y * 10) / 10).toLocaleString("vi-VN")} y` : ""; },
  };
})();
