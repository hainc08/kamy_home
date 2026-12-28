// Đọc nội dung mã QR (CR-072): mã hàng của shop hoặc QR chuyển khoản ngân hàng (VietQR, chuẩn EMVCo). Chỉ đọc. Server chép vào đầu /kamy-qr.js nên không import.
const NH = { 970400: "Saigonbank", 970403: "Sacombank", 970405: "Agribank", 970406: "Vikki Bank (DongA Bank)", 970407: "Techcombank", 970408: "GPBank", 970409: "Bac A Bank", 970412: "PVcomBank", 970414: "MBV (OceanBank)", 970415: "VietinBank", 970416: "ACB", 970418: "BIDV", 970419: "NCB", 970422: "MB Bank", 970423: "TPBank", 970424: "Shinhan Bank", 970425: "ABBANK", 970426: "MSB", 970427: "VietABank", 970428: "Nam A Bank", 970429: "SCB", 970430: "PGBank", 970431: "Eximbank", 970432: "VPBank", 970433: "VietBank", 970436: "Vietcombank", 970437: "HDBank", 970438: "BaoViet Bank", 970440: "SeABank", 970441: "VIB", 970443: "SHB", 970448: "OCB", 970449: "LPBank", 970452: "KienlongBank", 970454: "BVBank", 970457: "Woori Bank", 970458: "UOB", 546034: "CAKE by VPBank", 546035: "Ubank by VPBank", 963388: "Timo", 971005: "Viettel Money", 971011: "VNPT Money" };
// App ngân hàng của người trả tiền: [mã ở đường link mở app của VietQR, tên], ngân hàng nhiều người dùng đứng trước (CR-073)
export const APP_NH = [["vcb", "Vietcombank"], ["tcb", "Techcombank"], ["mb", "MB Bank"], ["icb", "VietinBank"], ["bidv", "BIDV"], ["vba", "Agribank"], ["acb", "ACB"], ["vpb", "VPBank"], ["tpb", "TPBank"], ["vib-2", "VIB"], ["hdb", "HDBank"], ["shb", "SHB"], ["ocb", "OCB"], ["lpb", "LPBank"], ["seab", "SeABank"], ["scb", "SCB"], ["eib", "Eximbank"], ["nab", "Nam A Bank"], ["abb", "ABBANK"], ["pvcb", "PVcomBank"], ["ncb", "NCB"], ["klb", "KienlongBank"], ["bvb", "BaoViet Bank"], ["vab", "VietABank"], ["sgicb", "Saigonbank"], ["mbv", "MBV"], ["cake", "CAKE"], ["timo", "Timo"], ["shbvn", "Shinhan Bank"], ["wvn", "Woori Bank"], ["cimb", "CIMB"], ["pbvn", "Public Bank"], ["coopbank", "Co-opBank"], ["acb-biz", "ACB doanh nghiệp"]];
// Link chỉ mang mã app: không gửi số tài khoản, số tiền, nội dung ra ngoài. Ngân hàng dùng lần trước lên đầu
export const linkNh = (id) => "https://dl.vietqr.io/pay?app=" + encodeURIComponent(id);
export const xepNh = (cuoi) => [...APP_NH.filter(([k]) => k === cuoi), ...APP_NH.filter(([k]) => k !== cuoi)];
function tlv(s) { const o = {}; let i = 0; while (i + 4 <= s.length) { const k = s.slice(i, i + 2), n = +s.slice(i + 2, i + 4); if (!/^\d\d$/.test(k) || !Number.isInteger(n) || i + 4 + n > s.length) return null; o[k] = s.slice(i + 4, i + 4 + n); i += 4 + n; } return i === s.length ? o : null; }
function crc(s) { let c = 0xffff; for (const b of new TextEncoder().encode(s)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return c.toString(16).toUpperCase().padStart(4, "0"); }
/* { nh, bin, stk, tien, nd, ten } nếu là QR chuyển khoản; { loi } nếu đúng dạng đó nhưng hỏng; null nếu không phải. Sai số kiểm thì không trả số tài khoản. */
export function nganHang(s) {
  s = String(s || "").trim(); if (!s.startsWith("000201")) return null;
  const o = tlv(s); if (!o || !o["63"] || crc(s.slice(0, -4)) !== o["63"].toUpperCase()) return { loi: "Mã QR ngân hàng bị lỗi hoặc đọc thiếu, hãy quét lại" };
  const m = tlv(o["38"] || ""), t = m && m["00"] === "A000000727" ? tlv(m["01"] || "") : null; if (!t || !t["00"] || !t["01"]) return { loi: "Mã QR thanh toán này không có số tài khoản ngân hàng" };
  return { nh: NH[t["00"]] || "Ngân hàng mã " + t["00"], bin: t["00"], stk: t["01"], tien: o["54"] ? Math.round(+o["54"]) || 0 : 0, nd: tlv(o["62"] || "")?.["08"] || "", ten: o["59"] || "" };
}
/* Mã hàng trong nội dung QR: đúng cả chuỗi, hoặc một phần của đường link, dòng chữ trên tem. Nhiều mã khớp thì lấy mã dài nhất. "" nếu không có. */
export function maHang(s, codes) {
  const g = (x) => String(x || "").trim().toUpperCase(); let t = g(s); try { t = g(decodeURIComponent(String(s))); } catch {}
  const m = new Map(codes.map((c) => [g(c), c])); if (m.has(t)) return m.get(t);
  const chu = (c) => !!c && /[\p{L}\p{N}_-]/u.test(c); let kq = "";
  for (const [k, c] of m) { if (k.length < 3 || k.length <= kq.length) continue; for (let i = t.indexOf(k); i >= 0; i = t.indexOf(k, i + 1)) if (!chu(t[i - 1]) && !chu(t[i + k.length])) { kq = c; break; } }
  return kq;
}
