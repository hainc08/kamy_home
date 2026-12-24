// Thử AI thật (CR-035): node test/ui/ai-thu.mjs. Đọc khóa ở local/.env, chạy app với dữ liệu giả trong thư mục tạm, không đụng dữ liệu shop.
// 30 câu lệnh + 3 ảnh phiếu, mỗi lượt chạy tốn lượt AI miễn phí của tài khoản Cloudflare. Không nằm trong npm test.
import fs from "node:fs";
import path from "node:path";
import { openChrome, env } from "./lib.mjs";
import { ROOT } from "../helpers.mjs";

const f = path.join(ROOT, "local", ".env"); if (fs.existsSync(f)) process.loadEnvFile(f);
const { CF_ACCOUNT_ID, CF_AI_TOKEN, CF_AI_BASE = "", KAMY_AI_MODEL = "" } = process.env;
if (!CF_ACCOUNT_ID || !CF_AI_TOKEN) { console.error("Chưa có CF_ACCOUNT_ID, CF_AI_TOKEN trong local/.env"); process.exit(1); }

const P = (code, name, colors, sizes, price) => [code, { code, name, colors, sizes, price, cost: price / 2, stock: Object.fromEntries(colors.flatMap((c) => sizes.map((z) => [c + "__" + z, 30]))), createdAt: 1 }];
const seed = {
  products: Object.fromEntries([P("A01", "Áo thun nữ", ["Đen", "Trắng", "Be"], ["S", "M", "L"], 150000), P("A02", "Áo sơ mi", ["Trắng", "Xanh"], ["M", "L", "XL"], 220000), P("7701", "Quần jean ống rộng", ["Đen", "Nhạt"], ["26", "27", "28", "29"], 280000), P("7736", "Quần kaki", ["Be", "Nâu"], ["28", "29", "30"], 260000), P("V05", "Váy hoa", ["Đỏ", "Vàng"], ["S", "M"], 320000)]),
  partners: Object.fromEntries([["Chị Lan", "customer"], ["Anh Tuấn", "customer"], ["Cô Hoa Quảng Ninh", "customer"], ["Xưởng Minh", "supplier"], ["Vải Hùng Cường", "supplier"]].map(([name, kind], i) => ["p" + i, { kind, name, createdAt: i + 1 }])),
  munits: { m1: { stage: "may", name: "Nhà may Hòa" }, m2: { stage: "may", name: "Nhà may Lan" }, g1: { stage: "giat", name: "Giặt Tâm" } },
};
const nm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
const items = (L) => (L || []).map((i) => [i.code, i.color, i.size, i.qty].map(nm).join(" ")).sort().join("; ");
// want: các trường phải khớp; "items" so mã, màu, size, số lượng; hàm thì tự kiểm
const S = (type, partner, it, o = {}) => ({ action: "stock", type, partner, items: it, ...o });
const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(Date.now() + n * 864e5);
const CASES = [
  ["bán cho chị Lan A01 đen M 2 cái", S("out", "Chị Lan", "a01 den m 2")],
  ["ban cho chi lan a01 den m 2", S("out", "Chị Lan", "a01 den m 2")],
  ["bán anh Tuấn 7701 nhạt 28 ba cái, 7736 be 30 một cái", S("out", "Anh Tuấn", "7701 nhat 28 3; 7736 be 30 1")],
  ["ban a tuan 7701 den 27 5c ck het", S("out", "Anh Tuấn", "7701 den 27 5", { paidFull: true, method: "transfer" })],
  ["nhập của xưởng Minh A02 trắng L 20 giá 110k", S("in", "Xưởng Minh", "a02 trang l 20", { price: 110000 })],
  ["nhap xuong minh v05 do s 10 v05 vang m 15", S("in", "Xưởng Minh", "v05 do s 10; v05 vang m 15")],
  ["chị Lan trả lại 1 áo A01 trắng S", S("ret", "Chị Lan", "a01 trang s 1")],
  ["trả hàng xưởng Minh 3 cái A02 xanh XL bị lỗi", S("rets", "Xưởng Minh", "a02 xanh xl 3")],
  ["bán cô Hoa A01 đen S 2 M 3 L 1, đưa trước 500k tiền mặt", S("out", "Cô Hoa Quảng Ninh", "a01 den l 1; a01 den m 3; a01 den s 2", { paid: 500000, method: "cash" })],
  ["ban le a01 be l 1", S("out", "", "a01 be l 1")],
  ["bán cho chị Lan 7701 đen 28 hai cái, bán cho anh Tuấn 7736 be 30 một cái", (r) => r.action === "stock_multi" && r.slips?.length === 2 && items(r.slips[0].items) === "7701 den 28 2" && items(r.slips[1].items) === "7736 be 30 1"],
  ["sắp hàng cho chị Lan A02 xanh M 4", { action: "pick", partner: "Chị Lan", items: "a02 xanh m 4" }],
  ["soan hang anh tuan a01 den l 6", { action: "pick", partner: "Anh Tuấn", items: "a01 den l 6" }],
  ["chị Lan trả nợ 1 triệu 2 chuyển khoản", { action: "payment", partner: "Chị Lan", dir: "in", amount: 1200000, method: "transfer" }],
  ["tra tien xuong minh 5 trieu tien mat", { action: "payment", partner: "Xưởng Minh", dir: "out", amount: 5000000, method: "cash" }],
  ["thu anh Tuấn 2 lít", { action: "payment", partner: "Anh Tuấn", dir: "in", amount: 200000 }],
  ["tiền điện tháng này 850k", { action: "invest", op: "exp", amount: 850000 }],
  ["giao nhà may Hòa 7701 đen 50, nhà may Lan 7701 nhạt 30", (r) => r.action === "prod" && r.stage === "may" && r.op === "in" && r.lines?.map((l) => [l.code, l.color, l.qty].map(nm).join(" ")).sort().join("; ") === "7701 den 50; 7701 nhat 30"],
  ["mở mã 7736", { action: "open_product", code: "7736" }],
  ["đổi giá V05 thành 350k", (r) => r.action === "edit_product" && nm(r.code) === "v05" && +r.changes?.price === 350000],
  ["thêm màu xám cho mã A01", (r) => r.action === "edit_product" && nm(r.code) === "a01" && nm(r.changes?.addColors?.[0]) === "xam"],
  ["kiểm lại A01 đen M còn 12", (r) => r.action === "adjust_stock" && nm(r.code) === "a01" && items(r.items).trim() === "den m 12"],
  ["tạo mã B10 áo khoác giá 450k màu đen, nâu size M L", (r) => r.action === "new_product" && nm(r.code) === "b10" && +r.price === 450000 && r.colors?.length === 2 && r.sizes?.length === 2],
  ["thêm khách chị Mai 0912345678 ở Hải Phòng", (r) => r.action === "new_partner" && r.kind === "customer" && /mai/.test(nm(r.name)) && String(r.phone).replace(/\D/g, "") === "0912345678"],
  ["cong no chi lan", { action: "open_partner", partner: "Chị Lan" }],
  ["báo cáo hôm qua", { action: "report", from: day(-1), to: day(-1) }],
  ["mã nào sắp hết hàng", { action: "stock_filter", level: "low" }],
  ["ai đang nợ", { action: "partners" }],
  ["xem đơn bán cho anh Tuấn gần nhất", { action: "open_order", partner: "Anh Tuấn" }],
  ["hôm nay trời đẹp quá", { action: "unknown" }],
];
const IMGS = [
  ["ban theo phieu trong anh", ["PHIẾU BÁN HÀNG", "Khách: Chị Lan", "A01  Đen  M  x 4", "A01  Trắng  L  x 2", "7701  Nhạt  27  x 3"], S("out", "Chị Lan", "7701 nhat 27 3; a01 den m 4; a01 trang l 2")],
  ["nhập hàng theo ảnh", ["XƯỞNG MINH - PHIẾU GIAO", "A02 trắng L: 20 cái, giá 110.000", "A02 xanh XL: 15 cái, giá 110.000"], S("in", "Xưởng Minh", "a02 trang l 20; a02 xanh xl 15", { price: 110000 })],
  ["sắp hàng theo ảnh", ["Soạn cho anh Tuấn", "7736 be 30 - 6", "7736 nâu 28 - 4", "V05 đỏ S - 2"], { action: "pick", partner: "Anh Tuấn", items: "7736 be 30 6; 7736 nau 28 4; v05 do s 2" }],
];
function sai(r, w) {
  if (!r) return "không trả lời"; if (typeof w === "function") return w(r) ? "" : "khác mong đợi";
  for (const [k, v] of Object.entries(w)) {
    if (k === "items") { if (items(r.items) !== v) return `hàng: ${items(r.items)}`; }
    else if (k === "price") { if (!(r.items || []).every((i) => +i.price === v)) return "giá: " + r.items?.map((i) => i.price); }
    else if (k === "partner") { const a = nm(r.partner), b = nm(v); if (b ? !a || !(b.includes(a) || a.includes(b)) : a && !/^khach( le)?$/.test(a)) return `người: ${r.partner}`; }
    else if (typeof v === "number" ? +r[k] !== v : nm(r[k]) !== nm(v)) return `${k}: ${r[k]}`;
  }
  return "";
}
const s = await env({ extra: { CF_ACCOUNT_ID, CF_AI_TOKEN, KAMY_AI_MODEL, ...(CF_AI_BASE ? { CF_AI_BASE } : {}), KAMY_AI_PER_MIN: "200", KAMY_AI_DAILY: "500" } }), C = await openChrome();
let ma = 0;
try {
  await s.seed(seed); const p = await C.page(s.base); await p.open();
  await p.run(() => T.until(() => __ev("Object.keys(P).length===5&&Object.keys(PA).length===5&&!!sample&&!sample.off"), 10000, "AI bật"));
  const L = [...CASES.map(([t, w]) => ({ t, w })), ...IMGS.map(([t, chu, w]) => ({ t, chu, w }))], res = new Array(L.length); let k = 0;
  const hoi = (x) => p.run(async (t, chu) => {
    const t0 = Date.now(); let AT = null;
    if (chu) { const c = document.createElement("canvas"); c.width = 900; c.height = 120 + chu.length * 90; const g = c.getContext("2d"); g.fillStyle = "#fffdf5"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#1a237e"; chu.forEach((s, i) => { g.font = (i ? "" : "bold ") + "44px Segoe Print, Comic Sans MS, sans-serif"; g.fillText(s, 40, 90 + i * 90); }); AT = [{ kind: "img", name: "phieu.jpg", blob: await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85)) }]; }
    window.__AT = AT; try { return { r: await __ev(`aiRoute(${JSON.stringify(t)},'',window.__AT)`), ms: Date.now() - t0 }; } catch (e) { return { loi: e.text || e.code || String(e), ms: Date.now() - t0 }; }
  }, x.t, x.chu);
  const chay = async (list) => { for (;;) { const i = list.shift(); if (i === undefined) return; const o = await hoi(L[i]); res[i] = { ...o, why: o.loi || sai(o.r, L[i].w) }; } };
  const cau = L.map((x, i) => i).filter((i) => !L[i].chu), anh = L.map((x, i) => i).filter((i) => L[i].chu);
  await Promise.all([1, 2, 3, 4].map(((q) => () => chay(q))([...cau]))); await chay([...anh]); // ảnh dùng chung biến window.__AT nên chạy lần lượt, sau các câu chữ
  L.forEach((x, i) => { const o = res[i]; console.log(`${o.why ? "✖" : "✔"} ${x.chu ? "[ảnh] " : ""}${x.t}  (${(o.ms / 1000).toFixed(1)} giây)${o.why ? "\n    " + o.why + "\n    " + JSON.stringify(o.r ?? null).slice(0, 300) : ""}`); });
  const dung = (T) => T.filter((i) => !res[i].why).length, ms = res.map((o) => o.ms).sort((a, b) => a - b);
  console.log(`\nMẫu: ${KAMY_AI_MODEL || "mặc định (Gemma 4 26B)"}\nCâu chữ đúng ${dung(cau)}/${cau.length}, ảnh đúng ${dung(anh)}/${anh.length}; thường ${(ms[ms.length >> 1] / 1000).toFixed(1)} giây, lâu nhất ${(ms.at(-1) / 1000).toFixed(1)} giây`);
} catch (e) { console.error(e.message); ma = 1; } finally { await C.close(); await s.stop(); }
process.exit(ma);
