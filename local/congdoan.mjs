/*
 * Công đoạn riêng của từng mã (CR-020, docs/spec/03 mục 3.1). Hàm thuần, chỉ đổi cái gì hiện trên màn hình.
 * Server ghép file này vào đầu /kamy-congdoan.js (bỏ chữ export), nên không import gì ở đây.
 * products.stages: các công đoạn giữa (không gồm cắt, hoàn thiện) mã đã tích; chưa có trường = chưa khai.
 */
const ALWAYS = ["cat", "ht"];
const arr = (o) => (Array.isArray(o) ? o : Object.values(o || {}));

// Mã đã có giá công lớn hơn 0 ở công đoạn này (giá chung hoặc giá theo màu).
export function hasRate(p, st) {
  const r = p?.mrates;
  if (!r) return false;
  const pos = (v) => +v > 0;
  if (st === "giat") return pos(r.giat0) || Object.values(r.giat || {}).some(pos);
  return pos(r[st]) || Object.values(r.col?.[st] || {}).some(pos);
}

// Mã chưa khai: công đoạn mã đã từng qua hoặc đã có giá công; chưa có gì thì null (hiện đủ).
export function suggest({ code, p, MP, MU }) {
  const s = new Set();
  for (const d of arr(MP)) for (const l of d?.lines || []) if (l.code === code && MU?.[l.to]?.stage) s.add(MU[l.to].stage);
  for (const st of Object.keys(p?.mrates || {})) if (st !== "col" && st !== "giat0" && hasRate(p, st)) s.add(st);
  if (hasRate(p, "giat")) s.add("giat");
  for (const st of Object.keys(p?.mrates?.col || {})) if (hasRate(p, st)) s.add(st);
  ALWAYS.forEach((x) => s.delete(x));
  return s.size ? [...s] : null;
}

// Các công đoạn hiện cho phiếu có những mã này; null = hiện đủ như cũ.
// Mã chưa khai thì hiện đủ: công đoạn đã từng qua chỉ dùng để tích sẵn ở form (suggest), vì mã đang làm lần đầu
// chưa từng qua công đoạn kế tiếp.
export function visibleSet({ codes, P, MU, MH }) {
  if (!codes?.length) return null;
  const v = new Set(ALWAYS);
  for (const code of codes) {
    const p = P?.[code];
    if (!p) return null;
    if (!Array.isArray(p.stages)) return null;
    p.stages.forEach((x) => v.add(x));
    for (const [u, h] of Object.entries(MH || {})) if (MU?.[u]?.stage && Object.values(h?.[code] || {}).some((q) => +q)) v.add(MU[u].stage); // đang cầm hàng
    for (const st of Object.values(MU || {}).map((x) => x.stage)) if (st && hasRate(p, st)) v.add(st); // đã có giá công
  }
  return v;
}

// orig: các nơi nhận app vẫn đưa ra (mDstOf). Bỏ công đoạn mã không dùng; công đoạn kế tiếp bị bỏ thì lấy công đoạn sau nó.
// all: người dùng bấm "+ Công đoạn đã ẩn". Trả { list, hidden }.
export function filterDst(orig, st, SORD, off, vis, all) {
  if (!vis) return { list: [...orig], hidden: [] };
  const r = orig.filter((x) => vis.has(x));
  const i = SORD.indexOf(st);
  if (i >= 0 && st !== "ht") for (const x of SORD.slice(i + 1)) { if (off(x) || !vis.has(x)) continue; if (!r.includes(x)) r.push(x); break; }
  const hidden = orig.filter((x) => !r.includes(x));
  const list = all ? [...new Set([...r, ...hidden])] : r;
  return { list: SORD.filter((x) => list.includes(x) && !off(x)), hidden };
}

// Phiếu sản xuất vừa lưu: mã đã khai mà vừa giao sang công đoạn chưa tích thì thêm công đoạn đó. Trả { mã: danh sách mới }.
export function addUsed(d, P, MU) {
  const out = {};
  for (const l of d?.lines || []) {
    const st = MU?.[l.to]?.stage, p = P?.[l.code];
    if (!st || ALWAYS.includes(st) || !Array.isArray(p?.stages)) continue;
    const cur = out[l.code] || p.stages;
    if (!cur.includes(st)) out[l.code] = [...cur, st];
  }
  return out;
}
