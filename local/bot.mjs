/*
 * Dữ liệu cho bot Zalo tra mã hàng (CR-078, docs/spec/06 §6.13). Hàm thuần, chỉ đọc.
 * Bot đọc thẳng kết quả cho khách của shop: chỉ chép từng trường được phép. KHÔNG thêm giá vốn, giá buôn, số lượng tồn,
 * khách, phiếu, công nợ; không spread mã hàng, để trường mới của app mặc định không lộ ra.
 */
import crypto from "node:crypto";
import { nameKey } from "./dupcheck.mjs";
import { sizeKey } from "./botcf.mjs";

const MAX = 10; // số mã tối đa mỗi lần trả
const maKey = (s) => String(s ?? "").replace(/\s+/g, "").toUpperCase();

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

/** Tra theo mã (ưu tiên) hoặc theo từ khóa. Mã đã dừng kinh doanh thì bỏ. soDo là bảng số đo từ soDoBot (botcf.mjs). */
export function traHang(db, { ma, tim } = {}, soDo = []) {
  const m = maKey(ma), tu = nameKey(tim).split(" ").filter(Boolean);
  const khop = m ? (code) => maKey(code) === m : tu.length ? (code, name) => { const s = nameKey(code + " " + name); return tu.every((t) => s.includes(t)); } : () => false;
  const L = Object.entries(db.products || {}).filter(([, p]) => p && !p.stop)
    .map(([id, p]) => ({ code: String(p.code || id), name: String(p.name || ""), p }))
    .filter((x) => khop(x.code, x.name)).sort((a, b) => a.code.localeCompare(b.code, "vi"));
  return {
    items: L.slice(0, MAX).map(({ code, name, p }) => ({ ma: code, ten: name, gia: Math.round(+p.price) > 0 ? Math.round(+p.price) : null, ...chiTiet(name, p, soDo) })),
    them: L.length > MAX,
  };
}

/** Header "Authorization: Bearer <khóa>" có đúng khóa không. So bản băm nên độ dài khác nhau cũng không lỗi. */
export function khoaDung(header, token) {
  const k = /^Bearer (\S+)$/i.exec(String(header || ""))?.[1];
  if (!k || !token) return false;
  const h = (s) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(k), h(String(token)));
}
