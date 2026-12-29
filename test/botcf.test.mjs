// Cấu hình bot khách hàng sửa từ app (CR-081): luật từng ô, hai người cùng sửa, ai xem được, bot tải về và báo trạng thái.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";
import { cfSach, cfNhac, cfBot, SHOP_O } from "../local/botcf.mjs";

const PW = newPw(), PIN = "48213", dir = tmpDir(), TOKEN = crypto.randomBytes(32).toString("hex"), KEY = { Authorization: "Bearer " + TOKEN };
let s, admin, shop, sales;
const D = (o = {}) => ({ on: true, gio: null, shop: { ten: "Kamy", phiGiao: "30.000đ" }, kmDen: "", hoiDap: [{ h: "Cắt vải lẻ?", d: "Dạ có", on: true }],
  noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "" }, imPhut: 120, chuyenThem: "", ...o });
const luu = (ck, v, data, tk) => call(s.base, ck, "/api/botcauhinh", { v, data, act: { id: "b" + v, btn: "Lưu", ...(tk ? { tk } : {}) } });
const doc = (ck) => call(s.base, ck, "/api/botcauhinh").then((r) => r.body);

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn", KAMY_GUARD: "on", KAMY_BOT_TOKEN: TOKEN } });
  admin = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, admin, PIN);
  shop = (await mkAcc(s.base, admin, { user: "chushop", role: "shop", email: "shop@t.vn" })).cookie; sales = (await mkAcc(s.base, admin, { user: "ban1", role: "sales" })).cookie;
});
after(() => s?.stop());

test("Chủ shop lưu lần đầu không cần mật mã, lần sau cần; phiên bản tăng, giữ bản cũ", async () => {
  const g0 = await doc(shop); assert.deepEqual([g0.v, g0.data, g0.cu], [0, null, []]); assert.deepEqual(g0.o, JSON.parse(JSON.stringify(SHOP_O)));
  assert.deepEqual((await luu(shop, 0, D())).body, { ok: true, v: 1, nhac: [] });
  assert.equal((await luu(shop, 1, D({ on: false }))).status, 428);
  assert.equal((await luu(shop, 1, D({ on: false }), await ticket(s.base, shop, PIN))).body.v, 2);
  const g = await doc(admin);
  assert.equal(g.data.on, false); assert.deepEqual(g.cu.map((x) => [x.v, x.data.on]), [[1, true]]);
});
test("hai người sửa: người lưu sau bị từ chối, dữ liệu không đổi", async () => {
  const r = await luu(admin, 1, D({ imPhut: 60 }), await ticket(s.base, admin, PIN));
  assert.equal(r.status, 409); assert.match(r.body.error, /vừa lưu bản khác\. Chữ bạn đang gõ vẫn còn/);
  const g = await doc(admin); assert.deepEqual([g.v, g.data.imPhut], [2, 120]);
});
test("nhân viên 403, chưa đăng nhập 401; không ghi, đọc được bằng đường khác", async () => {
  assert.equal((await call(s.base, sales, "/api/botcauhinh")).status, 403); assert.equal((await luu(sales, 2, D())).status, 403);
  assert.equal((await call(s.base, "", "/api/botcauhinh")).status, 401); assert.equal((await luu("", 2, D())).status, 401);
  for (const c of [admin, shop, sales]) { const r = await call(s.base, c, "/api/snapshot"); assert.equal(r.status, 200); assert.ok(!JSON.stringify(r.body).includes("Cắt vải lẻ?")); }
  for (const p of ["set", "update", "delete"]) assert.equal((await call(s.base, admin, "/api/" + p, { c: "botcf", id: "khach", data: { v: 9 } })).status, 403, p);
  assert.equal((await doc(admin)).v, 2);
});
test("lịch sử chỉnh sửa ghi đúng ô đã đổi, không chép các bản cũ", async () => {
  const L = (await call(s.base, admin, "/api/audit")).body.items.filter((e) => e.c === "botcf");
  assert.equal(L.length, 2); assert.deepEqual(L[0].ch, [["on", "true", "false"]]);
});
test("lưu nhiều lần chỉ giữ 10 bản trước, mới nhất đứng đầu", async () => {
  const tk = await ticket(s.base, shop, PIN); let v = 2;
  for (; v < 14; v++) assert.equal((await luu(shop, v, D({ imPhut: 100 + v }), tk)).body.v, v + 1);
  const g = await doc(shop); assert.equal(g.v, 14); assert.deepEqual(g.cu.map((x) => x.v), [13, 12, 11, 10, 9, 8, 7, 6, 5, 4]);
});
test("kiểm từng ô: báo đúng nhãn, trường lạ bị bỏ", () => {
  const loi = (o) => cfSach(D(o)).error;
  assert.equal(loi({ shop: { phiGiao: "x".repeat(1001) } }), "Phí giao hàng tối đa 1.000 ký tự");
  assert.equal(loi({ shop: { vai: "x".repeat(4000), khac: "x".repeat(2000) } }), undefined); assert.ok(loi({ shop: { khac: "x".repeat(2001) } }));
  assert.ok(loi({ gio: { tu: "8h", den: "21:00", ngoai: "traloi" } })); assert.ok(loi({ gio: { tu: "24:00", den: "21:00", ngoai: "traloi" } })); assert.ok(loi({ gio: { tu: "08:00", den: "21:00", ngoai: "x" } }));
  assert.ok(loi({ gio: { tu: "08:00", den: "21:00", ngoai: "bao" } })); assert.equal(loi({ gio: { tu: "20:00", den: "02:00", ngoai: "bao" }, noi: { ngoaiGio: "Mai nhé" } }), undefined);
  for (const n of [5, 14, 1441, 60.5, "abc", null]) assert.ok(loi({ imPhut: n }), String(n));
  const q = { h: "a", d: "b", on: true };
  assert.equal(loi({ hoiDap: Array(50).fill(q) }), undefined);
  for (const L of [Array(51).fill(q), [{ ...q, h: " " }], [{ ...q, d: "" }], [{ ...q, h: "x".repeat(201) }], [{ ...q, d: "x".repeat(1001) }], [null]]) assert.ok(loi({ hoiDap: L }));
  assert.ok(loi({ noi: { xung: "x".repeat(51) } })); assert.ok(loi({ noi: { chao: "x".repeat(501) } })); assert.ok(loi({ chuyenThem: "x".repeat(501) }));
  assert.ok(loi({ kmDen: "31/12/2026" })); assert.ok(loi({ kmDen: "2026-02-30" })); assert.equal(loi({ kmDen: "2026-12-31" }), undefined);
  for (const x of [null, "a", [], 5]) assert.ok(cfSach(x).error);
  const { data } = cfSach({ ...D({ shop: { ten: "  Kamy ", la: "x" } }), khoa: "abc" }); assert.equal(data.khoa, undefined); assert.deepEqual(data.shop, { ten: "Kamy" });
});
test("nhắc khi ghi giá cạnh mã hàng có thật", () => {
  const P = { 7732: { code: "7732" }, "AO-1": { code: "AO-1" } };
  assert.deepEqual(cfNhac(D({ shop: { khac: "7732 giá 185.000đ" } }), P), ["7732"]);
  assert.deepEqual(cfNhac(D({ hoiDap: [{ h: "ao-1 bao nhiêu?", d: "Dạ 150k ạ", on: true }] }), P), ["AO-1"]);
  assert.deepEqual(cfNhac(D({ shop: { phiGiao: "30.000đ", khac: "Hỏi mã 7732" } }), P), []);
  assert.deepEqual(cfNhac(D({ shop: { khac: "Mã 7732 còn hàng\nPhí 30.000đ" } }), P), []); assert.deepEqual(cfNhac(D({ shop: { dienThoai: "0977320000 phí 30k" } }), P), []);
});

/* ---------- phía bot ---------- */
const bot = (p, o = {}) => fetch(s.base + p, { headers: KEY, ...o });
const bao = (b, h = KEY) => fetch(s.base + "/api/bot/trangthai", { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) });
test("cfBot: bỏ ô trống, đúng thứ tự, khuyến mãi có hạn thì mang ngày cuối; chưa có cấu hình thì v 0", () => {
  const { data } = cfSach(D({ shop: { khuyenMai: "Giảm 10%", ten: "Kamy", diaChi: " " }, kmDen: "2026-12-31" }));
  assert.deepEqual(cfBot({ v: 4, data }).data.shop, [{ t: "Tên shop", d: "Kamy" }, { t: "Khuyến mãi", d: "Giảm 10%", den: "2026-12-31" }]);
  assert.deepEqual(cfBot(undefined), { v: 0, data: null });
});
test("bot nhận đúng phần cần, không có người sửa, bản cũ; không đổi thì 304", async () => {
  const r = await bot("/api/bot/cauhinh"), j = await r.json();
  assert.equal(r.status, 200); assert.equal(r.headers.get("cache-control"), "no-store"); const tag = r.headers.get("etag"); assert.match(tag, /^"14-\d+"$/);
  assert.deepEqual(Object.keys(j).sort(), ["data", "v"]); assert.equal(j.v, 14);
  assert.deepEqual(Object.keys(j.data).sort(), ["chuyenThem", "gio", "hoiDap", "imPhut", "noi", "on", "shop"]);
  assert.deepEqual(j.data.shop, [{ t: "Tên shop", d: "Kamy" }, { t: "Phí giao hàng", d: "30.000đ" }]);
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": tag } })).status, 304);
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": "W/" + tag } })).status, 304); // proxy nén có thể thêm W/
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": '"14-1"' } })).status, 200); // cùng số bản nhưng của app khác, hoặc trước khi khôi phục sao lưu
});
test("trạng thái hiện ở màn cấu hình, không ghi vào dữ liệu", async () => {
  const dem = async () => (await (await fetch(s.base + "/healthz")).json()).docs, n = await dem();
  assert.equal((await doc(shop)).tt, null);
  const r = await bao({ v: 13, ten: "Kamy bot", ai: "gemini", loi: "x".repeat(200), tin: 7, la: "bí mật" });
  assert.deepEqual([r.status, await r.json()], [200, { ok: true, v: 14 }]);
  const { at, ...tt } = (await doc(shop)).tt;
  assert.ok(Date.now() - at < 5000); assert.deepEqual(tt, { song: true, v: 13, ten: "Kamy bot", ai: "gemini", loi: "x".repeat(80), tin: 7 });
  await bao({ v: "a", ten: { a: 1 }, tin: -3 }); const t2 = (await doc(shop)).tt; assert.deepEqual([t2.v, t2.ten, t2.tin], [0, "", 0]);
  assert.equal(await dem(), n); assert.equal((await bao("{")).status, 400); assert.equal((await bao({ ten: "x".repeat(3000) })).status, 413);
});
test("sai khóa 401, sai method 404, chưa khai khóa 404, khóa bot không lưu được cấu hình", async () => {
  const sai = { Authorization: "Bearer " + "a".repeat(64) };
  assert.equal((await bot("/api/bot/cauhinh", { headers: sai })).status, 401); assert.equal((await bot("/api/bot/cauhinh", { headers: {} })).status, 401); assert.equal((await bao({}, sai)).status, 401);
  assert.equal((await bot("/api/bot/cauhinh", { method: "POST" })).status, 404); assert.equal((await bot("/api/bot/trangthai")).status, 404);
  assert.equal((await bot("/api/botcauhinh")).status, 401);
  assert.equal((await fetch(s.base + "/api/botcauhinh", { method: "POST", headers: { ...KEY, "Content-Type": "application/json" }, body: JSON.stringify({ v: 14, data: D() }) })).status, 401);
  const x = await startServer();
  try { for (const p of ["/api/bot/cauhinh", "/api/bot/trangthai"]) assert.equal((await fetch(x.base + p, { method: p.endsWith("i") ? "POST" : "GET", headers: KEY })).status, 404); } finally { await x.stop(); }
});
