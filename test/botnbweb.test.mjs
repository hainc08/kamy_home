// Bot nhân viên trên server thật (CR-122): token riêng, duyệt nhóm, không lộ số. Zalo giả ở 127.0.0.1, dữ liệu bịa.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { startServer, seedUsers, login, newPw, tmpDir, setPin, mkAcc, call } from "./helpers.mjs";
import { khoaWebhook } from "../local/botzalo.mjs";
import { tin } from "./zalo-gia.mjs";

const TK = "TOKEN-KHACH", NB = "TOKEN-NB", eq = assert.deepEqual, ok = assert.ok, Z = { goi: [], web: {} };
const may = http.createServer(async (req, res) => {
  let s = ""; for await (const c of req) s += c; const b = JSON.parse(s || "{}"), [, bot, m] = req.url.split("/"), tra = (x) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
  Z.goi.push([bot, m, b]);
  if (m === "setWebhook") { Z.web[bot] = b.url; return tra({ ok: true, result: { verification: { ok: true } } }); } if (m === "deleteWebhook") { delete Z.web[bot]; return tra({ ok: true, result: {} }); }
  if (m === "getWebhookInfo") return tra(Z.web[bot] ? { ok: true, result: { url: Z.web[bot] } } : { ok: false, error_code: 404 }); if (m === "getMe") return tra({ ok: true, result: { account_name: bot === "bot" + NB ? "bot.NhanVien" : "bot.Khach" } });
  tra({ ok: true, result: {} });
});
const P = { 7732: { code: "7732", name: "Quần bò", price: 180000, cost: 91234, colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 573 } } };
const dir = tmpDir("kamyhome-nb-"), pw = newPw(); let env, s, admin, shop, nv;
const bat = async () => { s = await startServer({ dir, env, port: s?.port }); };
before(async () => {
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  env = { OWNER_EMAILS: "chu@t.vn", ZALO_BOT_TOKEN: TK, ZALO_BOT_NB_TOKEN: NB, GEMINI_API_KEY: "KEY-GIA", STAFF_CHAT_ID: "nv1", ZALO_API_URL: `http://127.0.0.1:${may.address().port}`, GEMINI_API_URL: `http://127.0.0.1:${may.address().port}/ai/chat` };
  fs.mkdirSync(path.join(dir, "db"), { recursive: true }); fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify(P)); seedUsers(dir, [{ email: "chu@t.vn", pw }]);
  await bat(); admin = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, admin, "48213");
  shop = (await mkAcc(s.base, admin, { user: "chushop", role: "shop", email: "shop@t.vn" })).cookie; nv = (await mkAcc(s.base, admin, { user: "banhang", role: "sales" })).cookie;
});
after(async () => { await s?.stop(); may.close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
const day = (t, khoa = khoaWebhook(NB), d = "/api/bot/zalonb") => fetch(s.base + d, { method: "POST", headers: { "Content-Type": "application/json", "X-Bot-Api-Secret-Token": khoa }, body: JSON.stringify(t) });
const nhom = (t) => tin(t, { chat: "g1", kieu: "GROUP", ten: "Hoa", nguoi: "u1" }), gui = () => Z.goi.filter(([b, m, x]) => b === "bot" + NB && m === "sendMessage" && x.chat_id === "g1").map(([, , x]) => x.text);
const doi = async (n) => { for (let i = 0; i < 300 && gui().length < n; i++) await new Promise((r) => setTimeout(r, 20)); eq(gui().length, n); return gui().at(-1); };
const nb = (ck, than) => fetch(s.base + "/api/botcauhinh/nb", { method: than ? "POST" : "GET", headers: { Cookie: ck, Origin: s.base, "Content-Type": "application/json" }, ...(than ? { body: JSON.stringify(than) } : {}) }).then(async (r) => ({ s: r.status, b: await r.json() }));

test("khóa của bot khách không vào được bot nhân viên và ngược lại", async () => { eq((await day(nhom("7732"), khoaWebhook(TK))).status, 403); eq((await day(nhom("7732"), khoaWebhook(NB), "/api/bot/zalo")).status, 403); eq((await day(nhom("7732"), "")).status, 403); eq((await fetch(s.base + "/api/bot/zalonb")).status, 404); eq(gui(), []); });
test("nhóm lạ: báo mã; Admin duyệt thì có số; khởi động lại vẫn nhớ; bỏ duyệt thì hết", async () => {
  eq((await day(nhom("7732 còn bao nhiêu"))).status, 200); const a = await doi(1); ok(!a.includes("573")); const x = (await nb(admin)).b; eq([x.co, x.trung, x.sua, x.noi, x.ten], [true, false, true, "chua", "bot.NhanVien"]); const { ma } = x.nhom[0]; ok(a.includes(ma)); ok(!JSON.stringify(x).includes("g1"), "lộ mã chat");
  for (const ck of [shop, nv]) for (const a of ["duyet", "bo"]) eq((await nb(ck, { a, ma })).s, 403); eq((await nb(nv)).s, 403); eq((await nb(shop)).b.sua, false);
  eq((await nb(admin, { a: "duyet", ma: "0" })).s, 404); eq((await nb(admin, { a: "lạ", ma })).s, 400); const d = await nb(admin, { a: "duyet", ma }); eq([d.s, d.b.nhom[0].st], [200, "duoc"]); ok(d.b.nhom[0].byName);
  await day(nhom("7732 còn bao nhiêu")); ok((await doi(2)).includes("Kho chính: 573 cái")); await s.stop(); await bat(); await day(nhom("7732")); ok((await doi(3)).includes("573"));
  eq((await nb(admin, { a: "bo", ma })).s, 200); await day(nhom("7732")); ok(!(await doi(4)).includes("573"));
});
test("botnb không gửi cho máy nào, không ghi được từ ngoài, không vào lịch sử", async () => {
  const t = (await call(s.base, admin, "/api/snapshot")).body; ok(!JSON.stringify(t).includes("g1")); ok((await call(s.base, admin, "/api/set", { c: "botnb", id: "g1", data: { ma: "1", st: "duoc" } })).status >= 400); ok(!JSON.stringify((await call(s.base, admin, "/api/audit")).body).includes("botnb"));
});
test("nối, ngắt bot nhân viên không đụng bot khách", async () => {
  Z.web["bot" + TK] = s.base + "/api/bot/zalo"; eq((await nb(shop, { a: "noi", bat: true })).s, 403); eq((await nb(admin, { a: "noi", bat: true })).b.noi, "day"); eq(Z.web, { ["bot" + TK]: s.base + "/api/bot/zalo", ["bot" + NB]: s.base + "/api/bot/zalonb" });
  const k = Z.goi.find(([b, m]) => b === "bot" + NB && m === "setWebhook")[2]; eq(k.secret_token, khoaWebhook(NB)); eq((await nb(admin, { a: "noi", bat: false })).b.noi, "chua"); eq(Object.keys(Z.web), ["bot" + TK]);
});
test("chưa khai hoặc trùng token bot khách thì không chạy", async () => {
  for (const [v, trung] of [["", false], [TK, true]]) { const d = tmpDir(); seedUsers(d, [{ email: "chu@t.vn", pw }]); const x = await startServer({ dir: d, env: { ...env, ZALO_BOT_NB_TOKEN: v } });
    try { eq((await fetch(x.base + "/api/bot/zalonb", { method: "POST", headers: { "X-Bot-Api-Secret-Token": khoaWebhook(v || "x") }, body: "{}" })).status, 404); const ck = (await login(x.base, "chu", pw)).cookie, b = (await call(x.base, ck, "/api/botcauhinh/nb")).body; eq([b.co, b.trung, b.nhom], [false, trung, []]); } finally { await x.stop(); } }
});
