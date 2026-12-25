// Vải và định mức khai lúc tạo mã (CR-045). Server ghép file này vào đầu /kamy-vaima.js nên không import.
// bom.vkh = {main:[{f,q,p?}], cols:{màu:[{f,q,p?}]}}: f mã vải, q mét cho 1 cái, p:1 là vải phụ.
const vkArr = (v) => (Array.isArray(v) ? v : []);
export const vkAny = (k) => !!k && (vkArr(k.main).length > 0 || Object.values(k.cols || {}).some((a) => vkArr(a).length > 0));
// Vải của một màu: vải chính riêng thay vải chính chung, vải phụ chung và riêng cộng thêm. Cùng một vải thì lấy số khai riêng.
export function vkOf(k, color) {
  const all = vkArr(k?.main), own = vkArr(Object.hasOwn(k?.cols || {}, color) ? k.cols[color] : null), m = own.filter((x) => !x.p);
  const L = [...(m.length ? m : all.filter((x) => !x.p)), ...own.filter((x) => x.p)];
  return [...L, ...all.filter((x) => x.p && !L.some((y) => y.f === x.f))];
}
// Tiền vải 1 cái: trung bình các màu đã khai vải.
export function vkAvg(k, colors, price) {
  let v = 0, n = 0;
  for (const c of colors) { const L = vkOf(k, c); if (L.length) { n++; v += L.reduce((a, x) => a + (+x.q || 0) * (+price(x.f) || 0), 0); } }
  return n ? v / n : 0;
}
// Định mức của một vải trong cả mã (màn cắt chỉ nhận một số cho mỗi vải): trung bình các màu dùng vải đó.
export function vkQty(k, f, colors) {
  const L = colors.flatMap((c) => vkOf(k, c).filter((x) => x.f === f));
  return L.length ? Math.round((L.reduce((a, x) => a + (+x.q || 0), 0) / L.length) * 10000) / 10000 : 0;
}
// Màu → vải để màn cắt tự chọn (products.cfab); màu vải đã nhớ thì giữ. k0: bản khai trước khi sửa, màu nào không đổi vải thì giữ vải của lần cắt gần nhất (CR-056).
export function vkCfab(k, colors, old = {}, k0 = null) {
  const ma = (x, c) => vkOf(x, c).map((y) => y.f).sort().join();
  const o = { ...old };
  for (const c of colors) { const L = vkOf(k, c); if (L.length && !(k0 && vkArr(old[c]).length && ma(k, c) === ma(k0, c))) o[c] = L.map((x) => ({ f: x.f, fc: vkArr(old[c]).find((y) => y.f === x.f)?.fc || "" })); }
  return o;
}
// Giá gia công 1 cái của một khâu: trung bình các màu (giá riêng của màu, không có thì giá chung).
export function vkRate(r, st, colors) {
  if (!r || !colors.length) return 0;
  const one = (c) => +(st === "giat" ? r.giat?.[c] || r.giat0 : r.col?.[st]?.[c] || r[st]) || 0;
  return Math.round(colors.reduce((a, c) => a + one(c), 0) / colors.length);
}
