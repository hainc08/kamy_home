/*
 * Dữ liệu cho bot Zalo tra mã hàng (CR-078, docs/spec/06 §6.13). Hàm thuần, chỉ đọc.
 * Bot đọc thẳng kết quả cho khách của shop: chỉ chép từng trường được phép. KHÔNG thêm giá vốn, giá buôn, số lượng tồn,
 * khách, phiếu, công nợ; không spread mã hàng, để trường mới của app mặc định không lộ ra.
 */
import crypto from "node:crypto";
import { nameKey } from "./dupcheck.mjs";

const MAX = 10; // số mã tối đa mỗi lần trả
const maKey = (s) => String(s ?? "").replace(/\s+/g, "").toUpperCase();

// Tồn cửa hàng chính theo màu: chỉ nói còn hay hết. Khóa của stock là "Màu__Size", size trống là hàng chưa chia size.
function mauCon(p) {
  const con = new Map((p.colors || []).map((c) => [c, new Set()]));
  for (const [k, q] of Object.entries(p.stock || {})) {
    const i = k.lastIndexOf("__"); if (i < 0) continue;
    const c = k.slice(0, i); if (!con.has(c)) con.set(c, new Set());
    if (+q > 0) con.get(c).add(k.slice(i + 2));
  }
  const thu = p.sizes || [];
  return [...con].map(([mau, co]) => ({ mau, con: co.size > 0, size: [...thu.filter((z) => co.has(z)), ...[...co].filter((z) => z && !thu.includes(z))] }));
}

/** Tra theo mã (ưu tiên) hoặc theo từ khóa. Mã đã dừng kinh doanh thì bỏ. */
export function traHang(db, { ma, tim } = {}) {
  const m = maKey(ma), tu = nameKey(tim).split(" ").filter(Boolean);
  const khop = m ? (code) => maKey(code) === m : tu.length ? (code, name) => { const s = nameKey(code + " " + name); return tu.every((t) => s.includes(t)); } : () => false;
  const L = Object.entries(db.products || {}).filter(([, p]) => p && !p.stop)
    .map(([id, p]) => ({ code: String(p.code || id), name: String(p.name || ""), p }))
    .filter((x) => khop(x.code, x.name)).sort((a, b) => a.code.localeCompare(b.code, "vi"));
  return {
    items: L.slice(0, MAX).map(({ code, name, p }) => ({ ma: code, ten: name, gia: Math.round(+p.price) > 0 ? Math.round(+p.price) : null, mau: mauCon(p) })),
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
