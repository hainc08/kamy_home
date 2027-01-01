// Zalo đẩy tin vào server thật (CR-120). Zalo, Gemini là máy giả ở 127.0.0.1; dữ liệu bịa.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { startServer, seedUsers, login, newPw, tmpDir, setPin, ticket, mkAcc, call } from "./helpers.mjs";
import { khoaWebhook } from "../local/botzalo.mjs";
import { tin, noi, tool, baoNv, luu } from "./zalo-gia.mjs";

const TOKEN = "TOKEN-GIA-123", KHOA = khoaWebhook(TOKEN), eq = assert.deepEqual, ok = assert.ok;
const Z = { goi: [], ai: [], goiAi: [], treo: 0, web: { url: "" }, xacMinh: true, loi: false };
const may = http.createServer(async (req, res) => {
  let s = ""; for await (const c of req) s += c; const b = JSON.parse(s || "{}"), tra = (x) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
  if (req.url === "/ai/chat") { Z.goiAi.push(b); if (Z.treo) await new Promise((r) => setTimeout(r, Z.treo)); return tra({ choices: [{ message: Z.ai.shift() || noi("Dạ") }] }); }
  const m = req.url.split("/").at(-1); Z.goi.push([m, b]); ok(req.url.startsWith(`/bot${TOKEN}/`));
  if (Z.loi) return tra({ ok: false, error_code: 401 });
  if (m === "setWebhook") { Z.web = { url: b.url }; return tra({ ok: true, result: { url: b.url, verification: { ok: Z.xacMinh, outcome: "webhook.http_error" } } }); }
  if (m === "deleteWebhook") { Z.web = { url: "" }; return tra({ ok: true, result: { url: "" } }); }
  if (m === "getWebhookInfo") return tra(Z.web.url ? { ok: true, result: Z.web } : { ok: false, description: "Not Found", error_code: 404 }); // Zalo thật trả vậy khi chưa nối
  if (m === "getMe") return tra({ ok: true, result: { account_name: "bot.Gia" } });
  tra({ ok: true, result: {} });
});
const PRODUCTS = { 7732: { code: "7732", name: "Quần jean ống rộng", price: 185000, priceW: 165000, cost: 91234, colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 573 } } };
const dir = tmpDir("kamyhome-zalo-"), pw = newPw(), PIN = "48213"; let env, s, admin, shop, nv;
const bat = async () => { s = await startServer({ dir, env, port: s?.port }); };
before(async () => {
  await new Promise((r) => may.listen(0, "127.0.0.1", r)); const g = `http://127.0.0.1:${may.address().port}`;
  env = { OWNER_EMAILS: "chu@t.vn", ZALO_BOT_TOKEN: TOKEN, GEMINI_API_KEY: "KEY-GIA", STAFF_CHAT_ID: "nhanvien1", ZALO_API_URL: g, GEMINI_API_URL: g + "/ai/chat" };
  fs.mkdirSync(path.join(dir, "db"), { recursive: true }); fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify(PRODUCTS)); seedUsers(dir, [{ email: "chu@t.vn", pw }]);
  await bat(); admin = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, admin, PIN);
  shop = (await mkAcc(s.base, admin, { user: "chushop", role: "shop", email: "shop@t.vn" })).cookie; nv = (await mkAcc(s.base, admin, { user: "banhang", role: "sales" })).cookie;
});
after(async () => { await s?.stop(); may.close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
const day = (than, khoa = KHOA, o = {}) => fetch(s.base + "/api/bot/zalo", { method: "POST", headers: { "Content-Type": "application/json", ...(khoa ? { "X-Bot-Api-Secret-Token": khoa } : {}) }, body: typeof than === "string" ? than : JSON.stringify(than), ...o });
const gui = (chat) => Z.goi.filter(([m, b]) => m === "sendMessage" && b.chat_id === chat).map(([, b]) => b.text);
const choToi = async (fn, vi = "") => { for (let i = 0; i < 300; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail("chờ quá lâu " + vi); };
const doi = async (chat, n = 1) => { await choToi(() => gui(chat).length >= n, chat); return gui(chat); };

test("chưa khai token hoặc khóa Gemini thì như không có", async () => {
  for (const k of ["ZALO_BOT_TOKEN", "GEMINI_API_KEY"]) { const x = await startServer({ env: { ...env, [k]: "" } }); eq((await fetch(x.base + "/api/bot/zalo", { method: "POST", headers: { "X-Bot-Api-Secret-Token": KHOA }, body: "{}" })).status, 404); await x.stop(); }
});
test("sai khóa 403, GET 404, body hỏng 400, quá lớn 413", async () => {
  eq((await day({}, "")).status, 403); eq((await day({}, KHOA + "x")).status, 403); eq((await day({}, TOKEN)).status, 403); eq((await fetch(s.base + "/api/bot/zalo")).status, 404);
  eq((await day("{")).status, 400); eq((await day(JSON.stringify({ a: "x".repeat(70000) })).catch(() => ({ status: 413 }))).status, 413); eq(Z.goi, []);
});
test("Zalo thử kết nối bằng tin rỗng hoặc lạ thì 200, không gọi AI", async () => { for (const b of [{}, { event_name: "webhook.verify" }, { message: null }, []]) eq((await day(b)).status, 200); eq(Z.goiAi, []); });
test("AI chậm thì vẫn trả 200 ngay, server vẫn nhanh", async () => {
  Z.treo = 2500; const t = Date.now(); for (let i = 0; i < 5; i++) eq((await day(tin("Alo", { chat: "cham" + i }))).status, 200); ok(Date.now() - t < 1500);
  const t2 = Date.now(); eq((await fetch(s.base + "/healthz")).status, 200); ok(Date.now() - t2 < 500); Z.treo = 0; for (let i = 0; i < 5; i++) await doi("cham" + i);
});
test("tra hàng thật, AI không thấy giá vốn, giá buôn, số tồn", async () => {
  Z.goiAi = []; Z.ai = [tool("tra_hang", { ma: "7732", tim: "" }), noi("Dạ 185.000đ ạ.")]; await day(tin("7732 giá sao?", { chat: "hoigia" })); eq(await doi("hoigia"), ["Dạ 185.000đ ạ."]);
  const c = JSON.stringify(Z.goiAi[1]); ok(c.includes("185000")); for (const x of ["91234", "165000", "573"]) ok(!c.includes(x), x);
});
test("lưu cài đặt xong là bot dùng ngay; câu chưa trả lời được lên danh sách", async () => {
  const cu = (await call(s.base, admin, "/api/botcauhinh")).body; eq(cu.v, 0);
  Z.ai = [baoNv("Khách hỏi ship Lào"), noi("Dạ em chưa có thông tin này, em sẽ báo lại ạ.")]; await day(tin("Có ship Lào không?", { chat: "lao" })); await doi("lao"); ok(gui("nhanvien1").some((x) => x.includes("ship Lào")));
  await choToi(async () => (await call(s.base, admin, "/api/botcauhinh")).body.cq.length === 1); const [q] = (await call(s.base, admin, "/api/botcauhinh")).body.cq; eq(q.h, "Có ship Lào không?");
  const data = { on: true, gio: null, shop: { ten: "Shop Thử" }, kmDen: "", hoiDap: [{ h: q.h, d: "Dạ có, 80.000đ một đơn ạ", on: true }], noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "" }, imPhut: 120, chuyenThem: "" };
  const w = await call(s.base, admin, "/api/botcauhinh", { v: 0, data, xong: [q.id] }); eq(w.status, 200, JSON.stringify(w.body));
  Z.goiAi = []; await day(tin("Ship Lào?", { chat: "lao2" })); await doi("lao2"); ok(Z.goiAi[0].messages[0].content.includes("80.000đ một đơn"));
});
test("chat, số điện thoại khách không gửi cho máy nào, không ghi thẳng được, không vào lịch sử và file sao lưu", async () => {
  Z.ai = [luu("Mua 2 cái 7732", "0987654321"), noi("Dạ em đã lưu ạ.")]; await day(tin("Lấy 2 cái 7732, số chị 0987654321", { chat: "deso" })); await doi("deso"); ok(fs.readFileSync(path.join(dir, "db", "botkh.json"), "utf8").includes("0987654321"));
  for (const ck of [admin, shop, nv]) {
    const r = await call(s.base, ck, "/api/snapshot"); eq(r.status, 200); ok(!JSON.stringify(r.body).includes("0987654321")); for (const k of ["botchat", "botkh", "botst"]) eq(r.body.docs[k] || {}, {}, k);
    for (const k of ["botchat", "botkh", "botst"]) { const w = await call(s.base, ck, "/api/set", { c: k, id: "x", data: { a: 1 } }); ok(w.status === 403, `${k} ${w.status}`); }
  }
  ok(!JSON.stringify((await call(s.base, admin, "/api/audit")).body).includes("0987654321"));
  const { writeBackup } = await import("../local/backup.mjs"), zlib = await import("node:zlib"), t = tmpDir(), f = writeBackup(t, { products: PRODUCTS, botchat: { a: { bimat: 1 } }, botkh: { b: { bimat: 1 } }, botst: {} });
  const raw = fs.readFileSync(f), txt = (raw[0] === 0x1f ? zlib.gunzipSync(raw) : raw).toString(); ok(txt.includes("7732") && !txt.includes("bimat")); fs.rmSync(t, { recursive: true });
});
test("server tắt lúc tin còn chờ: bật lại trả lời đúng một câu", async () => {
  await s.stop(); const f = path.join(dir, "db", "botchat.json"), d = JSON.parse(fs.readFileSync(f, "utf8"));
  d.dolo = { t: [], da: ["d1"], cho: [{ id: "d1", ten: "Chị Lan", n: "Alo", nhom: false, luc: Date.now() - 5000, bat: 0 }], at: Date.now() }; fs.writeFileSync(f, JSON.stringify(d));
  await bat(); await day(tin("Alo", { chat: "dolo", id: "d1" })); await doi("dolo"); await new Promise((r) => setTimeout(r, 200)); eq(gui("dolo").length, 1);
});

/* ---------- nút Nối, danh sách khách để lại số ---------- */
const noiZalo = (ck, than, origin) => fetch(s.base + "/api/botcauhinh/noi", { method: "POST", headers: { "Content-Type": "application/json", Cookie: ck, ...(origin === null ? {} : { Origin: origin || s.base }) }, body: JSON.stringify(than) });
const tt = async (ck = admin) => (await call(s.base, ck, "/api/botcauhinh/noi")).body;
test("chỉ Admin nối, ngắt được; nhân viên không xem được", async () => {
  Z.goi = []; for (const ck of [shop, nv]) { eq((await noiZalo(ck, { bat: true })).status, 403); eq((await noiZalo(ck, { bat: false })).status, 403); } ok(!Z.goi.some(([m]) => /Webhook$/.test(m) && m !== "getWebhookInfo"));
  eq((await call(s.base, nv, "/api/botcauhinh/noi")).status, 403); eq((await call(s.base, shop, "/api/botcauhinh/noi")).body.sua, false);
});
test("nối: gửi đúng địa chỉ và khóa; trạng thái trong app; ngắt", async () => {
  eq((await tt()).noi, "chua"); Z.goi = []; const r = await noiZalo(admin, { bat: true }); eq([r.status, (await r.json()).noi], [200, "day"]);
  eq(Z.goi.find(([m]) => m === "setWebhook")[1], { url: s.base + "/api/bot/zalo", secret_token: KHOA }); eq(await tt(), { co: true, thieu: [], sua: true, noi: "day" });
  const x = (await call(s.base, admin, "/api/botcauhinh")).body.tt; eq([x.trong, x.ten, x.song], [true, "bot.Gia", true]); ok(x.tin > 0);
  const n = await noiZalo(admin, { bat: false }); eq([n.status, (await n.json()).noi], [200, "chua"]); eq(Z.web.url, "");
});
test("Zalo không gọi được trang: báo lỗi, ngắt luôn", async () => { Z.xacMinh = false; const r = await noiZalo(admin, { bat: true }); eq(r.status, 502); ok(/Zalo/.test((await r.json()).error)); eq(Z.web.url, ""); eq((await tt()).noi, "chua"); Z.xacMinh = true; });
test("đang nối trang khác, token sai: báo đúng, không lộ địa chỉ, token", async () => {
  await noiZalo(admin, { bat: false }); Z.web = { url: "https://khac.test/api/bot/zalo" }; await s.stop(); await bat(); const a = await tt(); eq(a.noi, "khac"); ok(!JSON.stringify(a).includes("khac.test")); eq((await noiZalo(admin, { bat: false })).status, 409); ok(Z.web.url);
  Z.loi = true; await s.stop(); await bat(); const b = await tt(); eq(b.noi, "loi"); eq((await noiZalo(admin, { bat: true })).status, 502); ok(!JSON.stringify(b).includes(TOKEN)); Z.loi = false; Z.web = { url: "" };
});
test("giành từ trang khác: phải xác nhận; xác minh hỏng thì trả webhook về trang cũ", async () => {
  const cu = "https://khac.test/api/bot/zalo"; Z.web = { url: cu }; eq((await noiZalo(admin, { bat: true })).status, 409); eq(Z.web.url, cu);
  Z.xacMinh = false; const r = await noiZalo(admin, { bat: true, gianh: true }); eq(r.status, 502); const e = (await r.json()).error; ok(/trang cũ/.test(e), e); ok(!e.includes("khac.test")); eq(Z.web.url, cu);
  Z.xacMinh = true; eq((await noiZalo(admin, { bat: true, gianh: true })).status, 200); eq(Z.web.url, s.base + "/api/bot/zalo"); await noiZalo(admin, { bat: false });
});
test("tin của bot không vào nhật ký nối lại: máy nhân viên không phải tải lại toàn bộ", async () => {
  const ma = async () => { const ac = new AbortController(), rd = (await fetch(s.base + "/api/events", { headers: { Cookie: nv }, signal: ac.signal })).body.getReader(), td = new TextDecoder(); let t = ""; while (!/^id: .+$/m.test(t)) t += td.decode((await rd.read()).value); ac.abort(); return /^id: (.+)$/m.exec(t)[1]; };
  const a = await ma(); await day(tin("Alo", { chat: "nhatky" })); await doi("nhatky"); await new Promise((r) => setTimeout(r, 200)); eq(await ma(), a);
});
test("địa chỉ không phải https thì không nối; thiếu Origin thì không nối", async () => { Z.goi = []; eq((await noiZalo(admin, { bat: true }, null)).status, 400); eq((await noiZalo(admin, { bat: 1 })).status, 400); eq((await noiZalo(admin, { bat: true }, "http://khac.test")).status, 403); ok(!Z.goi.some(([m]) => m === "setWebhook")); });
test("khách để lại số: Admin, Chủ shop xem và xóa; nhân viên thì không", async () => {
  eq((await call(s.base, nv, "/api/botcauhinh/khach")).status, 403); const L = (await call(s.base, shop, "/api/botcauhinh/khach")).body.items, k = L.find((x) => x.sdt === "0987654321"); eq([k.ten, k.nhuCau], ["Lan", "Mua 2 cái 7732"]); ok(!("chat" in k));
  eq((await call(s.base, nv, "/api/botcauhinh/khach/xoa", { id: k.id })).status, 403); eq((await call(s.base, shop, "/api/botcauhinh/khach/xoa", { id: "__proto__" })).status, 404); eq((await call(s.base, shop, "/api/botcauhinh/khach/xoa", { id: k.id })).status, 200);
  ok(!(await call(s.base, admin, "/api/botcauhinh/khach")).body.items.some((x) => x.id === k.id)); ok(!fs.readFileSync(path.join(dir, "db", "botkh.json"), "utf8").includes("0987654321"));
});
test("thiếu biến thì nói tên biến cho Admin", async () => {
  const d = tmpDir(); seedUsers(d, [{ email: "chu@t.vn", pw }]); const x = await startServer({ dir: d, env: { OWNER_EMAILS: "chu@t.vn", GEMINI_API_KEY: "KEY-GIA" } });
  try { const ck = (await login(x.base, "chu", pw)).cookie; eq((await call(x.base, ck, "/api/botcauhinh/noi")).body, { co: false, thieu: ["ZALO_BOT_TOKEN", "STAFF_CHAT_ID"], sua: true, noi: "" }); eq((await call(x.base, ck, "/api/botcauhinh/noi", { bat: true })).status, 409); } finally { await x.stop(); }
});
