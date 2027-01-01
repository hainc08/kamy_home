/*
 * Dữ liệu cho bot Zalo tra mã hàng (CR-078, docs/spec/06 §6.13). Hàm thuần, chỉ đọc.
 * Bot đọc thẳng kết quả cho khách của shop: chỉ chép từng trường được phép. KHÔNG thêm giá vốn, giá buôn, số lượng tồn,
 * khách, phiếu, công nợ; không spread mã hàng, để trường mới của app mặc định không lộ ra.
 */
import crypto from "node:crypto";
import { nameKey } from "./dupcheck.mjs";
import { sizeKey } from "./botcf.mjs";

const MAX = 10; // số mã tối đa mỗi lần trả
export const maKey = (s) => String(s ?? "").replace(/\s+/g, "").toUpperCase();

// Màu, size của mã và tồn cửa hàng chính: chỉ nói còn hay hết. Khóa của stock là "Màu__Size", size trống là hàng để ở SL tổng, chưa rõ size nào.
// Đếm cả màu, size đã khai mà đang hết, cộng màu, size lạ còn hàng. Mã chưa khai thì số lượng là null, không phải 0.
function mauSize(p) {
  const con = new Map((p.colors || []).map((c) => [c, new Set()]));
  for (const [k, q] of Object.entries(p.stock || {})) {
    const i = k.lastIndexOf("__"); if (i < 0) continue;
    const c = k.slice(0, i); if (!con.has(c)) con.set(c, new Set());
    if (+q > 0) con.get(c).add(k.slice(i + 2));
  }
  const thu = (p.sizes || []).filter((z) => String(z).trim()), khai = new Set(p.colors || []), la = (co) => [...co].filter((z) => z && !thu.includes(z));
  const size = [...thu, ...new Set([...con.values()].flatMap(la))];
  const mau = [...con].filter(([c, co]) => String(c).trim() && (khai.has(c) || co.size)).map(([c, co]) => (
    { mau: c, con: co.size > 0, size: [...thu.filter((z) => co.has(z)), ...la(co)], ...(co.has("") ? { chuaRoSize: true } : {}) }));
  return { soMau: mau.length || null, mau, soSize: size.length || null, size: size.length ? size : null };
}

/** Tên mã có phải quần, chân váy không. Xét nguyên từ và đúng dấu: bỏ dấu thì "bò" thành "bo", "đậm" thành "dam", loại nhầm quần bò, quần đậm. */
export function laQuan(name) {
  const T = String(name ?? "").normalize("NFC").toLowerCase().split(/[^\p{L}\d]+/u), co = (...W) => W.some((w) => T.includes(w));
  return (co("quần", "quan") || / chân váy | chan vay /.test(` ${T.join(" ")} `)) && !co("áo", "ao", "đầm", "bộ");
}
function chiTiet(name, p, soDo) {
  const x = mauSize(p), bang = new Map(soDo.map((d) => [sizeKey(d.size), d]));
  const L = laQuan(name) ? (x.size || []).filter((z) => bang.has(sizeKey(z))).map((z) => ({ ...bang.get(sizeKey(z)), size: z })) : [];
  return { ...x, thongSo: (typeof p.specs === "string" && p.specs.trim()) || null, ...(L.length ? { soDo: L } : {}) };
}

/** Tra theo mã (ưu tiên) hoặc theo từ khóa. Mã đã dừng kinh doanh thì bỏ. soDo là bảng số đo từ soDoBot (botcf.mjs). timMau: từ khóa khớp cả tên màu. */
export function traHang(db, { ma, tim } = {}, soDo = [], timMau = false) {
  const m = maKey(ma), tu = nameKey(tim).split(" ").filter(Boolean);
  const khop = m ? (code) => maKey(code) === m : tu.length ? (code, name, p) => { const s = nameKey([code, name, ...(timMau ? p.colors || [] : [])].join(" ")); return tu.every((t) => s.includes(t)); } : () => false;
  const L = Object.entries(db.products || {}).filter(([, p]) => p && !p.stop)
    .map(([id, p]) => ({ code: String(p.code || id), name: String(p.name || ""), p }))
    .filter((x) => khop(x.code, x.name, x.p)).sort((a, b) => a.code.localeCompare(b.code, "vi"));
  return {
    items: L.slice(0, MAX).map(({ code, name, p }) => ({ ma: code, ten: name, gia: Math.round(+p.price) > 0 ? Math.round(+p.price) : null, ...chiTiet(name, p, soDo) })),
    them: L.length > MAX,
  };
}

/* ---------- bot trong app: khách hỏi chưa rõ (CR-121) ---------- */
// Hai mã lệch nhau đúng một lần gõ: 1 là thiếu, thừa, đảo ký tự, 2 là sai một ký tự, 0 là không gần. Thiếu tới hai ký tự ở đầu hoặc cuối vẫn là 1.
function lech(a, b) {
  const [n, d] = a.length < b.length ? [a, b] : [b, a];
  if (n.length < 3 || d.length - n.length > 2) return 0;
  if (d.length > n.length && d.includes(n)) return 1;
  let i = 0; while (i < n.length && n[i] === d[i]) i++;
  if (d.length === n.length + 1) return n.slice(i) === d.slice(i + 1) ? 1 : 0;
  if (d.length !== n.length) return 0;
  if (n[i] === d[i + 1] && n[i + 1] === d[i] && n.slice(i + 2) === d.slice(i + 2)) return 1;
  return n.slice(i + 1) === d.slice(i + 1) ? 2 : 0;
}
/** Tối đa 3 mã đang bán gần giống mã đã gõ: [{ ma, ten }]. */
export const maGan = (db, go) => Object.entries(db.products || {}).filter(([, p]) => p && !p.stop).map(([id, p]) => ({ ma: String(p.code || id), ten: String(p.name || "") }))
  .map((g) => [lech(maKey(go), maKey(g.ma)), g]).filter(([n]) => n).sort(([a, x], [b, y]) => a - b || x.ma.localeCompare(y.ma, "vi")).slice(0, 3).map(([, g]) => g);
/** Như traHang, thêm gan: tối đa 3 mã đang bán gần giống mã khách gõ, chỉ mã và tên, để bot hỏi lại khách. */
export function traHangBot(db, { ma, tim } = {}, soDo = []) {
  const x = traHang(db, { ma, tim }, soDo); if (x.items.length) return x;
  const go = maKey(ma) || (/^\S*\d\S*$/.test(String(tim ?? "").trim()) ? maKey(tim) : "");
  if (!go) return traHang(db, { tim }, soDo, true);
  const gan = maGan(db, go);
  return gan.length ? { ...x, gan } : x;
}

/** Header "Authorization: Bearer <khóa>" có đúng khóa không. So bản băm nên độ dài khác nhau cũng không lỗi. */
export function khoaDung(header, token) {
  const k = /^Bearer (\S+)$/i.exec(String(header || ""))?.[1];
  if (!k || !token) return false;
  const h = (s) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(k), h(String(token)));
}
