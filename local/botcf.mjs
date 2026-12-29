/*
 * Cấu hình bot khách hàng sửa từ app (CR-081, docs/zalo-ai-bot-spec/03). Hàm thuần, không import: khuôn dữ liệu, kiểm từng ô, phần gửi cho bot.
 * Bản ghi botcf/khach: { v, data, at, by, byName, cu: [{ v, data, at, byName }] }. Chỉ đọc ghi qua /api/botcauhinh.
 */
export const CU_MAX = 10;
// Các ô thông tin shop, theo thứ tự hiện; g là nhóm trên màn hình.
export const SHOP_O = [
  { k: "ten", t: "Tên shop", max: 1000, g: "Liên hệ" }, { k: "diaChi", t: "Địa chỉ", max: 1000, g: "Liên hệ" },
  { k: "dienThoai", t: "Điện thoại", max: 1000, g: "Liên hệ" }, { k: "gioMoCua", t: "Giờ mở cửa", max: 1000, g: "Liên hệ" },
  { k: "khuVuc", t: "Khu vực giao hàng", max: 1000, g: "Giao hàng, thanh toán" }, { k: "phiGiao", t: "Phí giao hàng", max: 1000, g: "Giao hàng, thanh toán" },
  { k: "thoiGianGiao", t: "Thời gian giao hàng", max: 1000, g: "Giao hàng, thanh toán" }, { k: "thanhToan", t: "Cách thanh toán", max: 1000, g: "Giao hàng, thanh toán" },
  { k: "datCoc", t: "Đặt cọc", max: 1000, g: "Giao hàng, thanh toán" }, { k: "doiTra", t: "Đổi trả", max: 1000, g: "Giao hàng, thanh toán" },
  { k: "bangSize", t: "Bảng size", max: 1000, g: "Hàng hóa" }, { k: "khuyenMai", t: "Khuyến mãi", max: 1000, g: "Hàng hóa" },
  { k: "vai", t: "Vải đang có", max: 4000, g: "Hàng hóa" }, { k: "khac", t: "Thông tin khác", max: 2000, g: "Hàng hóa" },
];
const NOI = [["xung", "Cách xưng hô", 50], ["chao", "Lời chào", 500], ["ban", "Câu khi bot bận", 500], ["anh", "Câu khi khách gửi ảnh", 500], ["ngoaiGio", "Câu báo ngoài giờ", 500]];
const HD_MAX = 50, obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v), S = (v) => (typeof v === "string" ? v.trim() : "");
const so = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "."), GIO = /^([01]\d|2[0-3]):[0-5]\d$/;
const dai = (t, v, max) => (v.length > max ? `${t} tối đa ${so(max)} ký tự` : "");
const ngay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

/** Giữ đúng trường trong khuôn, cắt khoảng trắng hai đầu. Trả { data } hoặc { error }. */
export function cfSach(d) {
  if (!obj(d)) return { error: "Dữ liệu không hợp lệ" };
  const shop = {}, noi = {}, hoiDap = [];
  let e = "";
  for (const o of SHOP_O) { const v = S(d.shop?.[o.k]); if ((e = dai(o.t, v, o.max))) return { error: e }; if (v) shop[o.k] = v; }
  for (const [k, t, max] of NOI) { noi[k] = S(d.noi?.[k]); if ((e = dai(t, noi[k], max))) return { error: e }; }
  const L = Array.isArray(d.hoiDap) ? d.hoiDap : [];
  if (L.length > HD_MAX) return { error: `Tối đa ${HD_MAX} câu hỏi đáp` };
  for (const [i, x] of L.entries()) {
    const h = S(x?.h), a = S(x?.d), t = `Hỏi đáp ${i + 1}`;
    if (!h || !a) return { error: `${t}: điền đủ câu hỏi và câu trả lời` };
    if ((e = dai(`${t}: câu hỏi`, h, 200) || dai(`${t}: câu trả lời`, a, 1000))) return { error: e };
    hoiDap.push({ h, d: a, on: x.on !== false });
  }
  let gio = null;
  if (d.gio) {
    const { tu, den, ngoai } = d.gio;
    if (!GIO.test(tu) || !GIO.test(den)) return { error: "Giờ hoạt động phải ghi dạng 08:00" };
    if (ngoai !== "traloi" && ngoai !== "bao") return { error: "Chọn cách trả lời ngoài giờ" };
    if (ngoai === "bao" && !noi.ngoaiGio) return { error: "Điền câu báo ngoài giờ" };
    gio = { tu, den, ngoai };
  }
  if (!Number.isInteger(d.imPhut) || d.imPhut < 15 || d.imPhut > 1440) return { error: "Thời gian bot im phải từ 15 phút đến 24 giờ" };
  const kmDen = S(d.kmDen), chuyenThem = S(d.chuyenThem);
  if (kmDen && !ngay(kmDen)) return { error: "Ngày hết khuyến mãi không đúng" };
  if ((e = dai("Trường hợp chuyển nhân viên thêm", chuyenThem, 500))) return { error: e };
  return { data: { on: d.on === true, gio, shop, kmDen, hoiDap, noi, imPhut: d.imPhut, chuyenThem } };
}

const TIEN = /\d{1,3}(?:[.,]\d{3})+(?!\d)|\d+\s*(?:k|đ|đồng|vnd|vnđ|nghìn|ngàn|triệu|tr)(?![\p{L}\d])/iu;
/** Mã hàng đang có nằm cùng dòng với số tiền (BR-CH-03): giá lấy từ mã hàng, chỉ nhắc, vẫn cho lưu. */
export function cfNhac(data, products) {
  const dong = [...Object.values(data.shop || {}), ...(data.hoiDap || []).map((x) => x.h + " " + x.d)].flatMap((s) => String(s).split("\n")).filter((s) => TIEN.test(s));
  if (!dong.length) return [];
  return Object.entries(products || {}).map(([id, p]) => String(p?.code || id)).filter((ma) => {
    const r = new RegExp(`(?<![\\p{L}\\d.,])${ma.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d]|[.,]\\d)`, "giu");
    return dong.some((s) => s.search(r) >= 0 && TIEN.test(s.replace(r, " ")));
  });
}

/** Phần gửi cho bot: không có người sửa, bản cũ; ô trống bỏ đi, khuyến mãi có hạn thì kèm ngày cuối. */
export function cfBot(doc) {
  if (!doc?.data) return { v: 0, data: null };
  const { shop, kmDen, ...x } = doc.data;
  return { v: doc.v, data: { ...x, shop: SHOP_O.filter((o) => shop?.[o.k]).map((o) => ({ t: o.t, d: shop[o.k], ...(o.k === "khuyenMai" && kmDen ? { den: kmDen } : {}) })) } };
}

/** Bản ghi mới từ bản đang lưu: tăng phiên bản, đẩy bản cũ vào danh sách khôi phục. */
export function cfMoi(cu, data, { uid, name }, at) {
  const L = cu ? [{ v: cu.v, data: cu.data, at: cu.at, byName: cu.byName }, ...(cu.cu || [])].slice(0, CU_MAX) : [];
  return { v: (cu?.v || 0) + 1, data, at, by: uid, byName: name, cu: L };
}
