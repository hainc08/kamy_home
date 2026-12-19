// Khai báo testcase: tc(mã, yêu cầu, ưu tiên, tên, { given, steps, expect, seed, vp, ... }, hàm chạy)
export const CASES = [];
export const tc = (id, ref, pri, title, o, fn) => CASES.push({ id, ref, pri, title, vp: "phone", ...o, fn });
const J = (v) => JSON.stringify(v);
export const eq = (a, b, what) => { if (J(a) !== J(b)) throw new Error(`${what}: mong đợi ${J(b)}, thực tế ${J(a)}`); };
export const near = (a, b, what, d = 1) => { if (!(Math.abs(a - b) <= d)) throw new Error(`${what}: mong đợi ${b}, thực tế ${a}`); };
export const yes = (v, what) => { if (!v) throw new Error(what); };
export const has = (s, re, what) => { if (!(re instanceof RegExp ? re.test(s) : String(s).includes(re))) throw new Error(`${what}: không thấy ${re} trong “${String(s).slice(0, 260)}”`); };
// Ca chưa kết luận được: ghi lý do thay vì đạt/lỗi.
export class Unsure extends Error {}
export const nz = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v));
export const stock = (s, c = "AO-01") => s.all("products")[c].stock;
export const prod = (code, o = {}) => ({ code, name: "Hàng " + code, price: 200000, cost: 100000, colors: ["Đen", "Trắng"], sizes: ["S", "M"], stock: {}, createdAt: 1, ...o });
export const base = (st = { "Đen__S": 10, "Đen__M": 20 }, po = {}) => ({
  products: { "AO-01": prod("AO-01", { stock: st, ...po }) },
  partners: { k1: { kind: "customer", name: "Khách Một", phone: "0901", createdAt: 1 }, k2: { kind: "customer", name: "Khách Hai", phone: "0902", createdAt: 2 }, n1: { kind: "supplier", name: "NCC Một", createdAt: 3 } },
});
export const units = { munits: { c1: { stage: "cat", name: "Tổ cắt A" }, t1: { stage: "theu", name: "In Thêu A" }, m1: { stage: "may", name: "Xưởng May" }, m2: { stage: "may", name: "Xưởng May 2" }, g1: { stage: "giat", name: "Giặt A" }, h1: { stage: "ht", name: "Hoàn Thiện A" } } };
export const move = (type, lines, o = {}) => ({ type, reason: type === "out" ? "store" : "", partner: "", restock: type === "ret" ? true : null, note: "", lines: lines.map(([color, size, qty, unit, cost = 100000, code = "AO-01"]) => ({ code, color, size, qty, unit, cost })), by: "demo-owner", byName: "Demo", at: Date.now() - 60000, ...o });
