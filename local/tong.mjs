/*
 * Tổng thực tế của một mã (CR-007, docs/spec/03 mục 3.4). Hàm thuần, chỉ để hiển thị: không đổi tồn, giá vốn, báo cáo.
 * Server ghép file này vào đầu /kamy-tong.js (bỏ chữ export), nên không import gì ở đây.
 * Một cái hàng chỉ đếm ở một nơi: phiếu cắt Chờ cắt (vải chưa thành hàng, không cộng vào tổng),
 * kho cắt nháp CUT (đã cắt, chưa giao), các xưởng đang cầm (MH theo MU), kho chính, chi nhánh, đang chuyển.
 */
const sumO = (o) => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0);

// o: { code, main, brs:[{id,name,n}], tr, dg (đang giao khách), MH, MU, SORD, CO, cutOf(mdoc)→{màu:số}, jobs:{id:{toName,st}}, only? }
export function tongOf(o) {
  const code = o.code, MH = o.MH || {}, MU = o.MU || {}, SORD = o.SORD || [];
  const brs = (o.brs || []).filter((b) => !o.only || b.id === o.only);
  const brT = brs.reduce((a, b) => a + (+b.n || 0), 0);
  const colors = [];
  const cutC = MH.CUT?.[code] || {}, cut = sumO(cutC);
  for (const [co, q] of Object.entries(cutC)) if (+q) colors.push({ kind: "cut", name: "Đã cắt, chưa giao", co, q: +q });
  const stages = [];
  for (const [u, h] of Object.entries(MH)) {
    if (!MU[u]) continue;
    const C = h?.[code] || {}, q = sumO(C);
    if (!Object.values(C).some((v) => +v)) continue;
    stages.push({ u, st: MU[u].stage, name: MU[u].name || "", q });
    for (const [co, v] of Object.entries(C)) if (+v) colors.push({ kind: "st", st: MU[u].stage, u, name: MU[u].name || "", co, q: +v });
  }
  const ord = (s) => { const i = SORD.indexOf(s); return i < 0 ? 99 : i; };
  stages.sort((a, b) => ord(a.st) - ord(b.st) || a.name.localeCompare(b.name, "vi"));
  const wip = cut + stages.reduce((a, s) => a + s.q, 0);

  const live = (o.CO || []).filter((c) => c && c.status !== "deleted");
  const mine = (c) => (c.lines || []).filter((l) => l.code === code);
  const waitRows = [];
  for (const c of live) {
    if (c.status !== "open") continue;
    const L = mine(c), q = L.reduce((a, l) => a + (+l.qty || 0), 0);
    if (!L.length) continue;
    const j = o.jobs?.[c.id];
    waitRows.push({ id: c.id, q, who: j?.toName || "", st: j?.st === "doing" ? "đang cắt" : j?.st === "reported" ? "đã báo cắt" : "chưa làm", at: +c.at || 0, cos: L.filter((l) => +l.qty).map((l) => [l.color, +l.qty]) });
    for (const l of L) if (+l.qty) colors.push({ kind: "wait", name: "Chờ cắt", id: c.id, co: l.color, q: +l.qty });
  }
  waitRows.sort((a, b) => a.at - b.at);
  const wait = waitRows.reduce((a, r) => a + r.q, 0);

  // Số chưa giao của từng màu chia cho phiếu cắt xong gần nhất trước: phiếu cũ thường đã giao hết.
  const cutRows = [], rem = {};
  for (const [co, q] of Object.entries(cutC)) rem[co] = Math.max(0, +q || 0);
  for (const c of live.filter((c) => c.status === "done" && mine(c).length).sort((a, b) => (+b.doneAt || 0) - (+a.doneAt || 0))) {
    const D = o.cutOf ? o.cutOf(c.mdoc) || {} : {};
    let take = 0;
    for (const [co, v] of Object.entries(D)) { const t = Math.min(+v || 0, rem[co] || 0); if (t > 0) { take += t; rem[co] -= t; } }
    if (take > 0) cutRows.push({ id: c.id, q: mine(c).reduce((a, l) => a + (+l.qty || 0), 0), cut: sumO(D), left: take });
  }

  const main = +o.main || 0, tr = +o.tr || 0, dg = +o.dg || 0;
  return { code, main, brs, brT, tr, ...(dg ? { dg } : {}), cut, stages, wip, total: main + brT + tr + dg + wip, wait, waitRows, cutRows, colors };
}

// Dòng gọn ở thẻ mã, ô Gõ mã hàng khu sản xuất và bảng gợi ý. Khâu bằng 0 thì ẩn.
export function tongLine(t) {
  if (!t || !(t.brT || t.tr || t.dg || t.wip || t.wait)) return { text: "", warn: 0 };
  const p = ["Kho " + t.main];
  if (t.brT) p.push("Chi nhánh " + t.brT);
  if (t.tr) p.push("Đang chuyển " + t.tr);
  if (t.dg) p.push("Đang giao khách " + t.dg);
  if (t.wip) p.push("Đang làm " + t.wip);
  if (t.wait) p.push("Chờ cắt " + t.wait);
  p.push("Tổng thực tế " + t.total);
  return { text: p.join(" · "), warn: t.cut > 0 ? t.cut : 0 };
}
