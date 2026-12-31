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

/*
 * Bảng số đo theo size (CR-096), dùng chung cho mọi quần, chân váy. Số lưu là đo ngang một mặt khi đặt quần nằm phẳng, cm; cả vòng = × 2.
 * Bản ghi thiếu soDo là chưa ai sửa bảng, dùng SO_DO_GOC; soDo rỗng là shop cố ý xóa hết.
 */
export const SO_DO_GOC = [{ size: "S", bung: "31-32", mong: "" }, { size: "M", bung: "33-34", mong: "" }, { size: "L", bung: "35-36", mong: "" }];
const SD_MAX = 20, SD_O = [["bung", "vòng bụng"], ["mong", "vòng mông"]];
const sdSo = (n) => +n.replace(",", "."), sdChu = (n) => String(n).replace(".", ",");
export const sizeKey = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, "").toUpperCase();
// "31 - 32 cm" → "31-32"; ô trống → ""; sai dạng → null
function sdDoc(v) {
  const s = S(v).toLowerCase().replace(/cm|\s/g, "").replace("–", "-"); if (!s) return S(v) ? null : "";
  const L = s.split("-"); if (L.length > 2 || !L.every((n) => /^\d{1,3}([.,]\d{1,2})?$/.test(n))) return null;
  const N = L.map(sdSo); return N.every((n) => n >= 15 && n <= 80) && N[0] <= N[N.length - 1] ? N.map(sdChu).join("-") : null;
}
function sdSach(L) {
  if (!Array.isArray(L)) return { error: "Bảng số đo không hợp lệ" };
  if (L.length > SD_MAX) return { error: `Bảng số đo tối đa ${SD_MAX} size` };
  const ra = [], co = new Set();
  for (const [i, x] of L.entries()) {
    const size = S(x?.size), k = sizeKey(size), r = { size };
    if (!size) return { error: `Bảng số đo dòng ${i + 1}: điền tên size`, o: `sd.${i}.size` };
    if (size.length > 20) return { error: `Bảng số đo dòng ${i + 1}: tên size tối đa 20 ký tự`, o: `sd.${i}.size` };
    if (co.has(k)) return { error: `Bảng số đo bị trùng size ${size}`, o: `sd.${i}.size` };
    co.add(k);
    for (const [o, t] of SD_O) if ((r[o] = sdDoc(x[o])) === null) return { error: `Size ${size}: ${t} ghi dạng 32 hoặc 31-32, từ 15 đến 80 cm, đo ngang`, o: `sd.${i}.${o}` };
    ra.push(r);
  }
  return { rows: ra };
}
/** Bảng gửi cho bot: đã tính sẵn cả vòng, ô trống bỏ trường, dòng không có số nào thì bỏ. */
export function soDoBot(rows = SO_DO_GOC) {
  const haiLan = (s) => s.split("-").map((n) => sdChu(sdSo(n) * 2)).join("-");
  return rows.filter((x) => x.bung || x.mong).map((x) => ({ size: x.size,
    ...(x.bung ? { bungNgang: x.bung, bungCaVong: haiLan(x.bung) } : {}), ...(x.mong ? { mongNgang: x.mong, mongCaVong: haiLan(x.mong) } : {}) }));
}

/** Giữ đúng trường trong khuôn, cắt khoảng trắng hai đầu. Trả { data } hoặc { error, o }: o là tên ô sai (data-o ở kamy-bot.js), màn hình mở đúng thẻ (CR-095). */
export function cfSach(d) {
  if (!obj(d)) return { error: "Dữ liệu không hợp lệ" };
  const shop = {}, noi = {}, hoiDap = [];
  let e = "";
  for (const o of SHOP_O) { const v = S(d.shop?.[o.k]); if ((e = dai(o.t, v, o.max))) return { error: e, o: "shop." + o.k }; if (v) shop[o.k] = v; }
  for (const [k, t, max] of NOI) { noi[k] = S(d.noi?.[k]); if ((e = dai(t, noi[k], max))) return { error: e, o: "noi." + k }; }
  const L = Array.isArray(d.hoiDap) ? d.hoiDap : [], daCo = new Map();
  if (L.length > HD_MAX) return { error: `Tối đa ${HD_MAX} câu hỏi đáp` };
  for (const [i, x] of L.entries()) {
    const h = S(x?.h), a = S(x?.d), t = `Hỏi đáp ${i + 1}`;
    if (!h || !a) return { error: `${t}: điền đủ câu hỏi và câu trả lời`, o: `hd.${i}.${h ? "d" : "h"}` };
    if ((e = dai(`${t}: câu hỏi`, h, 200) || dai(`${t}: câu trả lời`, a, 1000))) return { error: e, o: `hd.${i}.${h.length > 200 ? "h" : "d"}` };
    const k = h.normalize("NFC").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim(); // giữ dấu: "bán vải" khác "bán vai"
    if (x.on !== false && daCo.has(k)) return { error: `${t} trùng câu hỏi với Hỏi đáp ${daCo.get(k)}. Xóa một câu, hoặc bỏ dấu Đang dùng`, o: `hd.${i}.h` };
    if (x.on !== false) daCo.set(k, i + 1);
    hoiDap.push({ h, d: a, on: x.on !== false });
  }
  const sd = d.soDo === undefined ? null : sdSach(d.soDo); if (sd?.error) return sd;
  let gio = null;
  if (d.gio) {
    const { tu, den, ngoai } = d.gio;
    if (!GIO.test(tu) || !GIO.test(den)) return { error: "Giờ hoạt động phải ghi dạng 08:00", o: GIO.test(tu) ? "gio.den" : "gio.tu" };
    if (ngoai !== "traloi" && ngoai !== "bao") return { error: "Chọn cách trả lời ngoài giờ", o: "ngoai" };
    if (ngoai === "bao" && !noi.ngoaiGio) return { error: "Điền câu báo ngoài giờ", o: "noi.ngoaiGio" };
    gio = { tu, den, ngoai };
  }
  if (!Number.isInteger(d.imPhut) || d.imPhut < 15 || d.imPhut > 1440) return { error: "Thời gian bot im phải từ 15 phút đến 24 giờ", o: "imPhut" };
  const kmDen = S(d.kmDen), chuyenThem = S(d.chuyenThem);
  if (kmDen && !ngay(kmDen)) return { error: "Ngày hết khuyến mãi không đúng", o: "kmDen" };
  if ((e = dai("Trường hợp chuyển nhân viên thêm", chuyenThem, 500))) return { error: e, o: "chuyenThem" };
  return { data: { on: d.on === true, gio, shop, kmDen, hoiDap, noi, imPhut: d.imPhut, chuyenThem, ...(sd ? { soDo: sd.rows } : {}) } };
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

/** Phần gửi cho bot: không có người sửa, bản cũ; ô trống bỏ đi, khuyến mãi có hạn thì kèm ngày cuối. Số đo nằm ngoài data để app chưa cấu hình vẫn gửi bảng mặc định. */
export function cfBot(doc) {
  if (!doc?.data) return { v: 0, data: null, soDo: soDoBot() };
  const { shop, kmDen, soDo, ...x } = doc.data;
  return { v: doc.v, data: { ...x, shop: SHOP_O.filter((o) => shop?.[o.k]).map((o) => ({ t: o.t, d: shop[o.k], ...(o.k === "khuyenMai" && kmDen ? { den: kmDen } : {}) })) }, soDo: soDoBot(soDo) };
}

/*
 * Câu bot chưa trả lời được (CR-094): nhóm botq, mỗi câu một bản { h: câu khách hỏi gần nhất, ly: bot ghi, lan: số lần, dau, at: lần đầu, gần nhất }.
 * Không giữ tên, số điện thoại, mã chat của khách. Chỉ server ghi; Admin, Chủ shop xem qua /api/botcauhinh.
 */
export const CQ_MAX = 200;
const cqChu = (s) => (typeof s === "string" ? s : "").normalize("NFC").replace(/(?<!\d)(?:\+?84|0)(?:[\s.-]?\d){8,10}(?!\d)/g, "[số điện thoại]").replace(/\s+/g, " ").trim().slice(0, 300);
/** Chuỗi để so hai câu hỏi có là một không; server chép cả hàm này vào đầu /kamy-bot.js nên không gọi hàm khác. */
export const cqDem = (s) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").replace(/(?:^|\s)(?:ạ|dạ|em|shop|ơi|nhé|nhỉ|vậy|với|ad)(?=\s|$)/gu, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();
function cqId(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return "q" + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
/** Các lệnh ghi khi bot báo một câu: cộng vào câu giống nó, đầy thì bỏ câu ít người hỏi và cũ nhất. Câu rỗng trả []. */
export function cqGop(ds, h, ly, at) {
  const cau = cqChu(h), k = cqDem(cau); if (!k) return [];
  const id = cqId(k), cu = ds?.[id], ops = [{ kind: "set", c: "botq", id, data: { h: cau, ly: cqChu(ly) || cu?.ly || "", lan: (cu?.lan || 0) + 1, dau: cu?.dau || at, at } }];
  const L = Object.entries(ds || {}); if (cu || L.length < CQ_MAX) return ops;
  L.sort(([, x], [, y]) => x.lan - y.lan || x.at - y.at);
  return [...L.slice(0, L.length - CQ_MAX + 1).map(([i]) => ({ kind: "del", c: "botq", id: i })), ...ops];
}
/** Danh sách cho màn cài đặt: nhiều người hỏi đứng trước, rồi tới mới nhất. */
export const cqDs = (ds) => Object.entries(ds || {}).map(([id, x]) => ({ id, ...x })).sort((x, y) => y.lan - x.lan || y.at - x.at);
/** Danh sách cần chủ shop trả lời: bỏ câu đã có trong hỏi đáp đang dùng (khách hỏi trước lúc bot tải bản mới). Tắt hỏi đáp thì câu hiện lại. */
export const cqCon = (ds, hoiDap) => { const co = new Set((hoiDap || []).filter((x) => x.on !== false).map((x) => cqDem(x.h))); return cqDs(ds).filter((x) => !co.has(cqDem(x.h))); };
export const cqXoa = (ds, ids) => [...new Set(Array.isArray(ids) ? ids : [])].filter((i) => typeof i === "string" && Object.hasOwn(ds || {}, i)).map((id) => ({ kind: "del", c: "botq", id }));

/** Bản ghi mới từ bản đang lưu: tăng phiên bản, đẩy bản cũ vào danh sách khôi phục. */
export function cfMoi(cu, data, { uid, name }, at) {
  const L = cu ? [{ v: cu.v, data: cu.data, at: cu.at, byName: cu.byName }, ...(cu.cu || [])].slice(0, CU_MAX) : [];
  return { v: (cu?.v || 0) + 1, data, at, by: uid, byName: name, cu: L };
}
