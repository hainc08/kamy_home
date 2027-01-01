// Zalo và AI giả cho test bot Zalo (CR-120): không gọi mạng.
import { makeBotZalo } from "../local/botzalo.mjs";
import { LoiAI } from "../local/botai.mjs";

export const STAFF = "nhanvien1", KHACH = "khach1", TOKEN = "TOKEN-GIA-123";
let so = 0;
export function tin(text = "", { chat = KHACH, loai = "text", id, kieu = "PRIVATE", bot = false, ten = "Chị Lan", nguoi } = {}) {
  return { event_name: `message.${loai}.received`, message: { message_id: id || `m${so++}`, date: 1750316131602, from: { id: nguoi || chat, display_name: ten, is_bot: bot }, chat: { id: chat, chat_type: kieu }, ...(text ? { text } : {}) } };
}
export const tinNhom = (text = "", ten = "Chị Lan", loai = "text") => tin(text, { chat: "nhom1", kieu: "GROUP", loai, ten, nguoi: "u-" + ten });
export const noi = (content) => ({ role: "assistant", content });
export const tool = (name, args) => ({ role: "assistant", content: null, tool_calls: [{ id: "call1", type: "function", function: { name, arguments: typeof args === "string" ? args : JSON.stringify(args) }, extra_content: { google: { thought_signature: "chu-ky" } } }] });
export const baoNv = (ly_do) => tool("chuyen_nhan_vien", { ly_do });
export const luu = (nhu_cau, sdt = "0912345678") => tool("luu_khach", { ten: "Lan", sdt, nhu_cau });
export const cfApp = (o = {}) => ({ v: 3, data: { on: true, gio: null, shop: [{ t: "Phí giao hàng", d: "30.000đ" }], hoiDap: [{ h: "Cắt vải lẻ?", d: "Dạ có ạ", on: true }], noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "", ...o.noi }, imPhut: 120, chuyenThem: "", ...o, ...(o.noi ? { noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "", ...o.noi } } : {}) }, soDo: [] });
export const LOI = Symbol("AI lỗi");

// db dùng chung giữa hai lần dựng thì coi như server khởi động lại
export function dung({ db = { botchat: {}, botkh: {}, botst: {} }, staff = STAFF, nay = Date.parse("2026-12-29T03:00:00Z") } = {}) {
  const s = { db, nay, ai: [], goiAi: [], gui: [], goiZalo: [], guiLoi: new Set(), cf: { v: 0, data: null, soDo: [] }, hang: { items: [], them: false }, goiHang: [], cauHoi: [], log: [], mangHong: false, ghiHong: false, treo: null };
  const fetch = async (url, o) => {
    const m = url.split("/").at(-1), b = JSON.parse(o.body); s.goiZalo.push([m, b]);
    if (s.mangHong) throw new TypeError("fetch failed " + url);
    if (m === "sendMessage") {
      if (s.guiLoi.has(b.chat_id)) return { json: async () => ({ ok: false, error_code: 410 }) };
      if (!(b.text.length >= 1 && b.text.length <= 2000)) throw new Error("độ dài tin sai");
      s.gui.push([b.chat_id, b.text]);
    }
    return { json: async () => ({ ok: true, result: {} }) };
  };
  const kho = {
    chat: (id) => s.db.botchat[id], dsChat: () => Object.entries(s.db.botchat), khach: (id) => s.db.botkh[id], dem: () => s.db.botst.ngay,
    ghi: async (ops) => { await null; if (s.ghiHong) throw new Error("db"); for (const o of ops) if (o.kind === "del") delete s.db[o.c][o.id]; else s.db[o.c][o.id] = structuredClone(o.data); },
  };
  const ai = { ganNhat: { ai: "gemini", loi: "" }, goi: async (messages, tools, ben) => {
    s.goiAi.push({ messages: structuredClone(messages), tools, ben }); if (s.treo) await s.treo(messages);
    const kq = s.ai.shift(); if (kq === LOI) throw new LoiAI("hỏng"); if (kq === undefined) throw new Error("gọi AI thừa"); return [kq, "gemini"];
  } };
  s.bot = makeBotZalo({ token: TOKEN, staff, ai, kho, cauHinh: () => s.cf, traHang: (q) => { s.goiHang.push(q); if (s.hang instanceof Error) throw s.hang; return s.hang; }, baoCauHoi: async (h, ly) => { s.cauHoi.push({ h, ly }); if (s.cauHoiHong) throw new Error("db"); }, fetch, now: () => s.nay, log: (...a) => s.log.push(a.join(" ")) });
  s.nhan = async (...L) => { for (const t of L) { await s.bot.nhan(typeof t === "string" ? tin(t) : t); await s.bot.xong(); } };
  s.toi = (chat) => s.gui.filter(([c]) => c === chat).map(([, t]) => t);
  s.heThong = (i = -1) => s.goiAi.at(i).messages[0].content;
  s.ketQua = (i = -1) => JSON.parse(s.goiAi.at(i).messages.at(-1).content);
  s.lichSu = (chat = KHACH) => (s.db.botchat[chat]?.t || []).map((x) => x.n);
  s.sdt = () => Object.values(s.db.botkh).map((x) => x.sdt);
  return s;
}
