/*
 * Mở app và cập nhật nhanh (CR-057). Không đụng số liệu, chỉ là cách gửi.
 * - taoKho: tệp tĩnh dựng một lần rồi giữ trong bộ nhớ, tệp trên đĩa đổi thì dựng lại.
 * - taoNhatKy: nhật ký các thay đổi gần nhất, để máy nối lại chỉ nhận phần đã lỡ.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const bam = (s) => crypto.createHash("sha256").update(s).digest("base64url").slice(0, 16);

// Dấu của các tệp nguồn; xem lại tối đa mỗi giây một lần để không tốn công mỗi lượt mở app.
export function taoKho(dirs, files = [], moi = 1000) {
  const kho = new Map(); let dau = "", luc = -Infinity;
  const xem = () => {
    if (performance.now() - luc < moi) return;
    const L = [...dirs.flatMap((d) => fs.readdirSync(d).filter((f) => /\.(js|mjs|html)$/.test(f)).map((f) => path.join(d, f))), ...files];
    const d = L.map((f) => { const s = fs.statSync(f, { throwIfNoEntry: false }); return s ? `${f}:${s.mtimeMs}:${s.size}` : f; }).join("|");
    luc = performance.now(); if (d !== dau) { dau = d; kho.clear(); }
  };
  // dung(): trả chuỗi nội dung. Trả { body, tag }.
  return (khoa, dung) => { xem(); let x = kho.get(khoa); if (!x) { const s = dung(); x = { s, body: Buffer.from(s), tag: bam(s) }; kho.set(khoa, x); } return x; };
}
// Máy chủ web đứng trước có thể thêm W/ hoặc đuôi nén vào ETag, nên chỉ tìm phần mã.
export const conMoi = (req, tag) => String(req.headers["if-none-match"] || "").includes(tag);

/* Mã một lần gửi: <lần chạy server>.<số thứ tự>.<người nhận>. Máy nối lại đưa mã cuối đã nhận (Last-Event-ID hoặc ?last=). */
export function taoNhatKy(max = 2000, day = 500) {
  const lan = crypto.randomBytes(6).toString("base64url"), L = []; let n = 0;
  return {
    ghi: (op) => { L.push(op); n++; if (L.length > max) L.shift(); },
    ma: (nguoi) => `${lan}.${n}.${bam(String(nguoi))}`,
    // Các thay đổi sau mã đó; null: không nối tiếp được, phải gửi lại toàn bộ. doi(op): thay đổi làm quyền xem khác đi.
    sau(ma, nguoi, doi) {
      const [a, b, c] = String(ma || "").split("."), k = Number(b);
      if (a !== lan || c !== bam(String(nguoi)) || !Number.isInteger(k) || k > n || n - k > Math.min(day, L.length)) return null;
      const x = n === k ? [] : L.slice(k - n); return x.some(doi) ? null : x;
    },
  };
}
