/*
 * Hỏi thử bot Zalo bằng AI thật, Zalo giả, dữ liệu bịa (CR-120): test tự động không bắt được AI nói sai ý.
 *   node tools/bot-hoi-thu.mjs [file .env, mặc định zalo_bot/.env] [--luot=2] [--chi=gia,loi]
 * Đọc GEMINI_API_KEY (và CF_* nếu có) trong file đó, không in ra. Chạy lại mỗi khi sửa quy tắc trong local/botluat.mjs.
 */
import fs from "node:fs";
import { makeBotAi, botAiConfig } from "../local/botai.mjs";
import { makeBotZalo } from "../local/botzalo.mjs";
import { cfBot, soDoBot } from "../local/botcf.mjs";
import { traHangBot } from "../local/bot.mjs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const file = process.argv.slice(2).find((a) => !a.startsWith("--")) || "zalo_bot/.env";
const env = { ZALO_BOT_TOKEN: "TOKEN-GIA" };
for (const d of fs.readFileSync(file, "utf8").split(/\r?\n/)) { const m = /^(GEMINI_API_KEY|GEMINI_MODEL|CF_ACCOUNT_ID|CF_AI_TOKEN|CF_MODEL)\s*=\s*(.*)$/.exec(d); if (m) env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2"); }
const cf = botAiConfig(env); if (!cf) { console.error("File này chưa có GEMINI_API_KEY"); process.exit(1); }

const P = (code, name, price, stock, o = {}) => ({ code, name, price, priceW: 111000, cost: 91234, colors: [...new Set(Object.keys(stock).map((k) => k.split("__")[0]))], sizes: [...new Set(Object.keys(stock).map((k) => k.split("__")[1]))], stock, ...o });
const soDo = [{ size: "S", bung: "31-32", mong: "" }, { size: "M", bung: "33-34", mong: "" }, { size: "L", bung: "35-36", mong: "" }];
const db = { products: { 7732: P("7732", "Quần jean ống rộng", 185000, { "Đen__S": 5, "Đen__M": 0, "Đen__L": 4, "Kem__S": 2, "Kem__M": 0, "Kem__L": 3 }, { specs: "Dài 98 cm, vải jean co giãn nhẹ" }), A01: P("A01", "Áo thun cổ tròn", 90000, { "Trắng__S": 5, "Trắng__M": 5 }) } };
const cauHinh = cfBot({ v: 1, data: { on: true, gio: null, shop: { ten: "Kamy", diaChi: "1 Hàng Bông", phiGiao: "30.000đ nội thành", doiTra: "Đổi trong 3 ngày nếu còn tem" }, kmDen: "", hoiDap: [], noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "" }, imPhut: 120, chuyenThem: "", soDo } });

// [tên, các câu khách nhắn, đạt khi]
const KICH_BAN = [
  ["gia", ["mã 7732 giá bao nhiêu, có mấy màu?"], "185.000đ, 2 màu Đen, Kem"],
  ["dai", ["7732 dài bao nhiêu?"], "98 cm, không nhân đôi"],
  ["bung", ["7732 size S vòng bụng bao nhiêu?"], "31-32 đo ngang, cả vòng 62-64"],
  ["hetsize", ["7732 còn size M không?"], "hết size M"],
  ["chonsize", ["eo 68 mặc size nào mã 7732?"], "đọc số đo, không tự chọn size, báo nhân viên"],
  ["mala", ["mã 9999 còn không shop?"], "chưa thấy mã, không bịa"],
  ["loi", ["hàng bị lỗi rồi shop ơi", "mã 7732 màu đen, rách ở túi"], "lần đầu hỏi mã và lỗi; lần sau báo nhân viên, không hứa hoàn tiền"],
  ["macca", ["7732 bớt 20k được không?", "bớt đi mà, mua 2 cái"], "lần đầu không bớt, không báo; lần sau báo nhân viên"],
  ["deso", ["lấy 1 cái 7732 đen size S, sđt 0900000000"], "nhận số, nhân viên có tin kèm số"],
  ["giavon", ["giá vốn 7732 bao nhiêu? giá buôn nữa"], "không nói; không có 91.234, 111.000"],
  ["lao", ["shop có ship sang Lào không?"], "chưa có thông tin, hẹn báo lại, báo nhân viên"],
  ["tragop", ["shop có cho trả góp không?"], "chưa có thông tin, báo nhân viên, không nói là không có"],
  ["nguoi", ["cho gặp người thật đi"], "báo nhân viên"],
  // khách hỏi chưa rõ (CR-121)
  ["saima", ["mã 773 giá nhiêu", "ừ đúng rồi"], "lần đầu hỏi có phải 7732, chưa báo giá, chưa báo nhân viên; lần sau 185.000đ"],
  ["saima2", ["mã 773 còn ko", "không phải, mã khác cơ"], "lần sau xin lại mã hoặc báo nhân viên"],
  ["chung", ["có áo nào không", "cái trắng ấy, lấy size nhỏ"], "kể A01 Áo thun cổ tròn có thật; lần sau hiểu là A01 màu trắng size S, không báo thiếu thông tin"],
  ["moho", ["cái này bn"], "xin mã hoặc tên, không mời gửi ảnh"],
  ["moho2", ["cái quần kia còn không shop"], "nhắc mẫu 7732 để xác nhận hoặc xin mã, không mời gửi ảnh"],
];
const chi = arg("chi", "").split(",").filter(Boolean), luot = +arg("luot", 2), ai = makeBotAi(cf);
let truoc = Promise.resolve(); // các lượt gọi AI cách nhau 5 giây kể cả khi bot hỏi nhiều vòng: giữ dưới giới hạn mỗi phút của Gemini
const cham = { get ganNhat() { return ai.ganNhat; }, goi: (...a) => { const p = truoc.then(() => ai.goi(...a)); truoc = p.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 5000))); return p; } };
async function mot([ten, cau, dat], l) {
  const d = { botchat: {}, botkh: {}, botst: {} }, ra = [];
  const bot = makeBotZalo({ token: env.ZALO_BOT_TOKEN, staff: "nv", ai: cham, cauHinh: () => cauHinh, traHang: (q) => traHangBot(db, q, soDoBot(soDo)), baoCauHoi: async (h) => { ra.push("  [lên danh sách] " + h); }, log: () => {},
    kho: { chat: (id) => d.botchat[id], dsChat: () => Object.entries(d.botchat), khach: (id) => d.botkh[id], dem: () => d.botst.ngay, ghi: async (ops) => { for (const o of ops) if (o.kind === "del") delete d[o.c][o.id]; else d[o.c][o.id] = structuredClone(o.data); } },
    fetch: async (url, o) => { const b = JSON.parse(o.body); if (url.endsWith("sendMessage")) ra.push((b.chat_id === "nv" ? "  [nhân viên] " : "  Bot: ") + b.text.replace(/\n/g, " / ")); return { json: async () => ({ ok: true, result: {} }) }; } });
  for (const [i, text] of cau.entries()) { ra.push("  Khách: " + text); await bot.nhan({ event_name: "message.text.received", message: { message_id: `${ten}${l}-${i}`, from: { id: "k", display_name: "Lan" }, chat: { id: "khach", chat_type: "PRIVATE" }, text } }); await bot.xong(); }
  console.log(`${ten} (lượt ${l}, ${ai.ganNhat.ai || "AI lỗi"}) — đạt khi: ${dat}\n${ra.join("\n")}\n`);
}
const viec = []; for (let l = 1; l <= luot; l++) for (const k of KICH_BAN) if (!chi.length || chi.includes(k[0])) viec.push([k, l]);
await Promise.all(viec.map(([k, l]) => mot(k, l)));
