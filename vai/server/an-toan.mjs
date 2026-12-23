// CR-041: hai luật cần mật mã khi lưu phiếu, xét trên cả gói. Hàm thuần.
const num = (v) => +v || 0, EPS = 0.005;
const day = (t) => new Date(num(t) + 7 * 36e5).toISOString().slice(0, 10).replaceAll("-", ""); // ngày theo giờ Việt Nam, như dkey trong web/js/10-cong-thuc.js
/** Mã bản chốt sổ của nơi `br` vào ngày chứa `t`. */
export const closeKey = (br, t) => (br ? br + "_" : "") + day(t);
const DATED = new Set(["moves", "payments", "expenses", "funds"]);

/** Dữ liệu hỏng, trả 400: thời điểm không ra ngày được; đơn đặt hàng có ngày hẹn hay dòng vải sai dạng (chúng hiện ở màn Kho của mọi người). */
export function badData(c, d) {
  if (DATED.has(c) && Math.abs(num(d?.at)) > 8e15) return true;
  if (c !== "porders") return false;
  return !(d.eta == null || d.eta === "" || typeof d.eta === "string" && /^\d{4}-\d\d-\d\d$/.test(d.eta))
    || !Array.isArray(d.lines) || d.lines.some((l) => !l || typeof l !== "object" || typeof l.code !== "string");
}

/**
 * Gói có ghi thêm bản ghi vào một ngày đã qua và đã chốt sổ không. Hôm nay thì bán tiếp bình thường dù đã chốt.
 * `list` = các lệnh của gói, `db` = dữ liệu trước gói, `swap` = id phiếu cũ được thay bằng bản sửa (đã hỏi mật mã lúc bấm Sửa): bản sửa giữ đúng ngày gốc thì thôi.
 */
export function intoClosed(list, db, swap, now) {
  const same = new Map(); // id phiếu mới -> ngày của phiếu gốc
  for (const o of list) if (o.c === "voids" && swap.has(o.id)) { const m = db.voids?.[o.id]?.m; same.set(o.data.repId, closeKey(m?.br, m?.at)); }
  return list.some((o) => {
    if (o.type === "del" || !DATED.has(o.c) || db[o.c]?.[o.id] || !(num(o.data?.at) > 0) || day(o.data.at) >= day(now)) return false;
    const k = closeKey(o.data.br, o.data.at);
    return !!db.closings?.[k] && same.get(o.c === "moves" ? o.id : o.data.move) !== k;
  });
}

/** Gói có phiếu bán, phiếu chuyển, đơn báo hàng mới lấy vào phần đang giữ cho khách không. `post` = dữ liệu sau gói, `back` = phiếu đang khôi phục. Giống heldHit trong web/js/56-dat-coc-giu-hang.js. */
export function holdBroken(list, db, post, back) {
  const text = (v) => JSON.stringify(v?.lines);
  return list.some((o) => {
    if (o.type === "del" || back.has(o.id)) return false;
    const prev = db[o.c]?.[o.id], d = o.data, dv = o.c === "deliv";
    if (dv ? d.st !== "wait" || text(prev) === text(d) : o.c !== "moves" || prev || !["out", "tr"].includes(d.type)) return false;
    const br = d.br || "", H = Object.values(post.holds || {}).filter((h) => h?.status === "open" && (h.br || "") === br), need = new Map();
    if (!H.length) return false;
    for (const l of d.lines || []) {
      const k = l.fab + "|" + (l.color || "");
      need.set(k, (need.get(k) || 0) + (dv ? (l.cuts || []).reduce((a, x) => a + num(x.qty), 0) : 0)); // đơn báo hàng chưa trừ kho
      if ((l.cuts || []).some((x) => H.some((h) => (h.lines || []).some((y) => (y.sel || []).includes(x.roll))))) return true;
    }
    return [...need].some(([k, q]) => {
      const of = (x) => x?.fab + "|" + (x?.color || "") === k;
      const held = H.reduce((a, h) => a + (h.lines || []).filter(of).reduce((s, l) => s + num(l.qty), 0), 0);
      const left = Object.values(post.rolls || {}).reduce((a, r) => a + (of(r) && (r.br || "") === br ? num(r.left) : 0), 0);
      return held > 0 && left - q < held - EPS;
    });
  });
}
