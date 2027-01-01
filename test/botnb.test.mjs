// Bot Zalo cho nhóm nhân viên (CR-122). Dữ liệu bịa.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { makeBotNb, tonNoi, traLoiTon, KHONG_TIEN, CHAT_RIENG, HUONG_DAN } from "../local/botnb.mjs";
import { tongOf } from "../local/tong.mjs";
import { tin, tool, noi } from "./zalo-gia.mjs";

const eq = assert.deepEqual, ok = assert.ok, NAY = Date.parse("2027-01-01T10:45:00Z");
const DB = () => ({
  products: {
    7732: { code: "7732", name: "Quần bò", price: 180000, cost: 91234, colors: ["Đen", "Nhạt", "Kem"], sizes: ["S", "M"], stock: { "Đen__": 44, "Nhạt__": 20, "Kem__": 60, "Kem__S": 8 } },
    7739: { code: "7739", name: "Áo thun", colors: ["Trắng"], sizes: ["S"], stock: { "Trắng__S": 5 } },
    "KP 01": { code: "KP 01", name: "Váy xòe", colors: ["Đỏ"], sizes: [], stock: {} },
    9001: { code: "9001", name: "Áo cũ", stop: true, colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": -2 } },
  },
  branches: { b1: { id: "b1", name: "Chợ Lớn", at: 1 }, b2: { id: "b2", name: "Đã xóa", at: 2, status: "deleted" } },
  bmoves: {
    a: { br: "b1", type: "in", lines: [{ code: "7732", color: "Đen", size: "S", qty: 30 }, { code: "7732", color: "Kem", size: "", qty: 25 }] },
    b: { br: "b1", type: "out", lines: [{ code: "7732", color: "Đen", size: "S", qty: 5, z0: 2 }, { code: "7732", color: "Kem", size: "", qty: 1 }] },
    c: { br: "b1", type: "ret", restock: false, lines: [{ code: "7732", color: "Đen", size: "S", qty: 9 }] },
    d: { br: "b1", type: "out", status: "deleted", lines: [{ code: "7732", color: "Đen", size: "S", qty: 9 }] },
    e: { br: "b2", type: "in", lines: [{ code: "7732", color: "Đen", size: "S", qty: 99 }] },
  },
  munits: { u1: { name: "Xưởng Hà", stage: "may" } },
  mprod: {
    c1: { op: "cut", at: 1, lines: [{ to: "CUT", code: "7732", color: "Đen", qty: 240 }] },
    c2: { op: "in", at: 2, from: "CUT", lines: [{ to: "u1", code: "7732", color: "Đen", qty: 200 }] },
    c3: { op: "done", at: 3, from: "u1", lines: [{ to: "KHO", code: "7732", color: "Đen", qty: 50 }], extra: [{ code: "7732", color: "Đen", qty: 1 }] },
  },
  transfers: { t1: { st: "wait_br", type: "in", hold: [{ code: "7732", color: "Đen", size: "S", qty: 3 }], lines: [{ code: "7732", color: "Đen", size: "S", qty: 3 }] }, t2: { st: "done", type: "in", hold: [], lines: [{ code: "7732", color: "Đen", size: "S", qty: 7 }] } },
  delis: { d1: { st: "wait", hold: [{ code: "7732", color: "Nhạt", size: "", qty: 2 }] } },
});
function dung({ db = DB(), duyet = true } = {}) {
  const s = { db: { botnb: {}, ...db }, nay: NAY, gui: [], ai: [], goiAi: [], log: [], hong: false };
  const ai = { ganNhat: {}, goi: async (m, t) => { s.goiAi.push({ m: structuredClone(m), t }); const k = s.ai.shift(); if (!k) throw new Error("AI hỏng"); return [k, "gemini"]; } };
  s.bot = makeBotNb({ token: "TK-NB", ai, db: () => s.db, ghi: async (ops) => { if (s.hong) throw new Error("db"); for (const o of ops) if (o.kind === "del") delete s.db.botnb[o.id]; else s.db.botnb[o.id] = structuredClone(o.data); },
    fetch: async (u, o) => { if (u.endsWith("sendMessage")) { const b = JSON.parse(o.body); s.gui.push([b.chat_id, b.text]); } return { json: async () => ({ ok: true, result: {} }) }; }, now: () => s.nay, log: (...a) => s.log.push(a.join(" ")) });
  if (duyet) s.db.botnb.nhom1 = { ma: "1111", st: "duoc" };
  s.hoi = async (t, o = {}) => { const n = s.gui.length; await s.bot.nhan(tin(t, { chat: "nhom1", kieu: "GROUP", ten: "Hoa", nguoi: "u1", ...o })); await s.bot.xong(); return s.gui.slice(n).map(([, x]) => x).join("\n"); };
  return s;
}

test("số từng nơi khớp hàm của app và tổng thực tế", () => {
  const db = DB(), x = tonNoi(db, "7732"), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const dong = (ten) => html.split("\n").filter((l) => l.startsWith(ten));
  const app = vm.runInNewContext(`const K=(c,s)=>c+'__'+s;const BM=D.bm;${dong("const brSg=")[0]}\n${dong("function brStock(br)")[0]}\n${html.slice(html.indexOf("function mHoldOf("), html.indexOf("const mSum=o=>"))}\n({b:brStock('b1')['7732'],H:mHoldOf(D.mp)})`, { D: { bm: Object.values(db.bmoves), mp: Object.values(db.mprod) } });
  const phang = (q) => Object.fromEntries(Object.entries(q).flatMap(([c, o]) => Object.entries(o).filter(([, n]) => n).map(([z, n]) => [c + "__" + z, n])));
  const gon = (o) => Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(o))).filter(([, n]) => n));
  eq(x.brs.map((b) => [b.ten, phang(b.q)]), [["Chợ Lớn", gon(app.b)]]);
  eq(x.cut, app.H.CUT["7732"].Đen); eq(x.xuong.map((u) => [u.ten, u.n]), [["Xưởng Hà", app.H.u1["7732"].Đen]]);
  const sum = (o) => Object.values(o).reduce((a, v) => a + v, 0), t = tongOf({ code: "7732", main: sum(db.products[7732].stock), brs: [{ id: "b1", name: "", n: sum(app.b) }], tr: 3, dg: 2, MH: app.H, MU: db.munits });
  eq(x.tong, t.total); eq(x.tong, 132 + 49 + 3 + 2 + 40 + 151);
});
test("câu trả lời: kho, chi nhánh, xưởng, đang chuyển, tổng, giờ; không có tiền", async () => {
  const s = dung(), t = await s.hoi("@Bot nội bộ 7732 còn bao nhiêu và ở đâu?");
  eq(t, `7732 Quần bò
Kho chính: 132 cái
- Đen 44 (chưa chia size)
- Nhạt 20 (chưa chia size)
- Kem 68 (S 8, chưa chia size 60)
Chi nhánh: 49 cái
- Chợ Lớn 49: Đen 25, Kem 24
Đang làm: 191 cái
- Đã cắt, chưa giao: 40
- Xưởng Hà (May): 151
Đang chuyển: 3 cái
Đang giao khách: 2 cái
Tổng thực tế: 377 cái
Số lúc 17:45 01/01`);
  ok(!/180|91234|000/.test(t)); eq(s.goiAi, []);
});
test("hỏi một màu thì chỉ cộng màu đó; đến không phải đen", async () => {
  const s = dung(), t = await s.hoi("7732 màu đen còn mấy cái"); ok(t.includes("7732 Quần bò, màu Đen\nKho chính: 44 cái")); ok(!/Kem|Nhạt|giao khách/.test(t)); ok(t.includes("Tổng thực tế: 263 cái"));
  ok((await s.hoi("7732 đến giờ còn bao nhiêu")).includes("132 cái")); ok((await s.hoi("7732 den con khong")).includes("màu Đen"));
});
test("hết hàng, mã có dấu cách, dừng kinh doanh, tồn âm, hai mã một câu", async () => {
  const s = dung(); ok((await s.hoi("kp01 còn không")).includes("KP 01 Váy xòe\nKho chính: 0 cái")); ok((await s.hoi("KP 01 còn không")).startsWith("KP 01"));
  const a = await s.hoi("9001 còn không"); ok(/đã dừng kinh doanh/.test(a) && /-2/.test(a) && /kiểm kê/.test(a));
  const b = await s.hoi("7732 với 7739 còn bao nhiêu"); ok(b.includes("7732 Quần bò") && b.includes("7739 Áo thun"));
});
test("gõ sai mã: hỏi lại, đồng ý thì trả số, giữ màu đã hỏi; không phải thì thôi", async () => {
  const s = dung(), a = await s.hoi("732 màu đen còn bao nhiêu"); eq(a, "Không có mã 732. Có phải 7732 Quần bò không?"); ok((await s.hoi("đúng rồi")).startsWith("7732 Quần bò, màu Đen")); eq(s.goiAi, []);
  await s.hoi("732 còn không"); eq(await s.hoi("không phải"), HUONG_DAN);
  ok(/7732 Quần bò, 7739 Áo thun/.test(await s.hoi("773 còn không")));
});
test("hỏi bằng tên: AI chỉ nhận câu hỏi, không nhận số tồn; nhiều mã thì liệt kê", async () => {
  const s = dung(); s.ai = [tool("tra_ton", { ma: "", tim: "quần bò" })]; ok((await s.hoi("quần bò còn nhiều không")).startsWith("7732 Quần bò"));
  s.ai = [tool("tra_ton", { ma: "", tim: "áo" })]; ok((await s.hoi("áo còn không")).startsWith("7739")); s.ai = [tool("tra_ton", { ma: "7732", tim: "" })]; await s.hoi("thế cái quần thì sao");
  s.ai = [tool("tra_ton", { ma: "", tim: "xyz" })]; ok(/Không thấy/.test(await s.hoi("xyz còn không")));
  const g = JSON.stringify(s.goiAi); for (const x of ["132", "377", "44", "180000", "91234"]) ok(!g.includes(x), x); ok(JSON.stringify(s.goiAi[2]).includes("7739"), "nhớ mã vừa hỏi");
  const d = dung(); d.db.products.Q1 = { code: "Q1", name: "Quần âu", colors: [], stock: {} }; d.ai = [tool("tra_ton", { ma: "", tim: "quần" })]; const t = await d.hoi("quần còn không"); ok(/7732 Quần bò/.test(t) && /Q1 Quần âu/.test(t) && !/132/.test(t));
});
test("AI hỏng, AI nói suông, tham số lạ thì hướng dẫn", async () => { const s = dung(); eq(await s.hoi("chào bot"), HUONG_DAN); s.ai = [noi("Còn 500 cái")]; eq(await s.hoi("còn hàng không"), HUONG_DAN); s.ai = [tool("tra_ton", "{hỏng")]; eq(await s.hoi("còn hàng không"), HUONG_DAN); s.ai = [tool("tra_ton", "null")]; eq(await s.hoi("còn hàng không"), HUONG_DAN); });
test("hỏi tiền thì từ chối, không gọi AI", async () => { const s = dung(); for (const t of ["7732 giá vốn bao nhiêu", "chị Lan còn nợ bao nhiêu", "lãi tháng này", "doanh thu hôm nay"]) eq(await s.hoi(t), KHONG_TIEN, t); eq(s.goiAi, []); const a = await s.hoi("7732 còn bao nhiêu, giá vốn mấy"); ok(a.includes("132 cái") && a.endsWith(KHONG_TIEN)); });
test("nhóm chưa duyệt, chat riêng: không có số nào, không gọi AI", async () => {
  const s = dung({ duyet: false }), a = await s.hoi("7732 còn bao nhiêu"); const n = s.db.botnb.nhom1; eq([n.st, n.ten], ["cho", "Hoa"]); ok(/^\d{4}$/.test(n.ma) && a.includes(n.ma) && !a.includes("132")); eq(await s.hoi("7732"), "");
  s.nay += 11 * 60e3; ok((await s.hoi("7732")).includes(n.ma)); eq(await s.hoi("7732 còn không", { chat: "rieng", kieu: "PRIVATE" }), CHAT_RIENG); eq(s.db.botnb.rieng, undefined); eq(s.goiAi, []);
});
test("duyệt, bỏ duyệt theo mã nhóm", async () => {
  const s = dung({ duyet: false }); await s.hoi("alo"); const { ma } = s.db.botnb.nhom1; eq(await s.bot.duyet("0", "Sếp"), false); eq(await s.bot.duyet(ma, "Sếp"), true); eq([s.db.botnb.nhom1.st, s.db.botnb.nhom1.byName], ["duoc", "Sếp"]); ok((await s.hoi("7732")).includes("132 cái"));
  eq(Object.keys(s.bot.nhom()[0]).sort(), ["at", "byName", "luc", "ma", "st", "ten"]); eq(await s.bot.bo(ma), true); ok(!(await s.hoi("7732")).includes("132"));
});
test("tối đa 20 nhóm chờ, không đẩy nhóm đã duyệt; mã không trùng", async () => { const s = dung(); for (let i = 0; i < 25; i++) { s.nay += 1000; await s.hoi("x", { chat: "la" + i }); } const L = Object.values(s.db.botnb); eq(L.filter((x) => x.st === "cho").length, 20); eq(s.db.botnb.nhom1.st, "duoc"); ok(s.db.botnb.la24 && !s.db.botnb.la0); eq(new Set(L.map((x) => x.ma)).size, 21); });
test("bỏ duyệt lúc AI đang nghĩ thì không trả số", async () => { const s = dung(); s.ai = [tool("tra_ton", { ma: "7732", tim: "" })]; const day = s.ai.shift.bind(s.ai); s.ai.shift = () => { s.db.botnb = {}; return day(); }; eq(await s.hoi("quần còn không"), ""); });
test("tin trùng, tin ảnh, tin của bot bỏ qua; quá 30 câu một phút thì dừng; log không có nội dung", async () => {
  const s = dung(); await s.hoi("7732", { id: "x1" }); eq(await s.hoi("7732", { id: "x1" }), ""); eq(await s.hoi("", { loai: "image" }), ""); eq(await s.hoi("7732", { bot: true }), "");
  for (let i = 0; i < 35; i++) await s.hoi("7732"); ok(s.gui.length <= 31); s.nay += 61e3; ok(await s.hoi("7732")); ok(!/7732|Hoa|TK-NB/.test(s.log.join("\n")));
});
test("database lỗi lúc ghi nhóm lạ: không rơi, không lộ số", async () => { const s = dung({ duyet: false }); s.hong = true; ok(!(await s.hoi("7732")).includes("132")); });
