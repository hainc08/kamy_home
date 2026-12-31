// Cấu hình bot khách hàng sửa từ app (CR-081): luật từng ô, hai người cùng sửa, ai xem được, bot tải về và báo trạng thái.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";
import { cfSach, cfNhac, cfBot, soDoBot, SHOP_O, SO_DO_GOC, cqGop, cqDs, cqCon, CQ_MAX } from "../local/botcf.mjs";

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
  assert.equal(loi({ hoiDap: Array.from({ length: 50 }, (_, i) => ({ ...q, h: "câu " + i })) }), undefined);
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

test("ô sai: kèm tên ô để màn hình mở đúng thẻ (CR-095)", () => {
  const o = (x) => cfSach(D(x)).o, q = { h: "a", d: "b", on: true }, sd = (...L) => ({ soDo: L.map(([size, bung, mong = ""]) => ({ size, bung, mong })) });
  assert.equal(o({ shop: { phiGiao: "x".repeat(1001) } }), "shop.phiGiao"); assert.equal(o({ noi: { xung: "x".repeat(51) } }), "noi.xung");
  assert.equal(o({ hoiDap: [q, { ...q, h: "" }] }), "hd.1.h"); assert.equal(o({ hoiDap: [{ ...q, d: "" }] }), "hd.0.d"); assert.equal(o({ hoiDap: [{ ...q, d: "x".repeat(1001) }] }), "hd.0.d");
  assert.equal(o(sd(["S", "31"], ["", "32"])), "sd.1.size"); assert.equal(o(sd(["S", "31"], ["s", "32"])), "sd.1.size"); assert.equal(o(sd(["S", "31", "9"])), "sd.0.mong");
  assert.equal(o({ gio: { tu: "8h", den: "21:00", ngoai: "traloi" } }), "gio.tu"); assert.equal(o({ gio: { tu: "08:00", den: "", ngoai: "traloi" } }), "gio.den"); assert.equal(o({ gio: { tu: "08:00", den: "21:00", ngoai: "bao" } }), "noi.ngoaiGio");
  assert.equal(o({ imPhut: 5 }), "imPhut"); assert.equal(o({ kmDen: "31/12" }), "kmDen"); assert.equal(o({ chuyenThem: "x".repeat(501) }), "chuyenThem"); assert.equal(o({}), undefined);
});
test("bảng số đo: chuẩn hóa, báo lỗi đúng dòng, thiếu bảng khác bảng rỗng", () => {
  const sd = (...L) => cfSach(D({ soDo: L.map(([size, bung, mong = ""]) => ({ size, bung, mong })) }));
  assert.deepEqual(sd([" S ", "31 - 32 cm", "31.5"], ["M", "33", ""]).data.soDo, [{ size: "S", bung: "31-32", mong: "31,5" }, { size: "M", bung: "33", mong: "" }]);
  for (const b of ["32-31", "14", "81", "abc", "31-32-33", "-5"]) assert.match(sd(["S", b]).error, /^Size S: vòng bụng/, b);
  assert.match(sd(["S", "31", "9"]).error, /^Size S: vòng mông/);
  assert.match(sd(["S", "31"], ["s ", "32"]).error, /trùng size/i);
  assert.ok(sd(["", "31"]).error); assert.ok(sd(["x".repeat(21), "31"]).error); for (const x of ["a", null, {}, [null]]) assert.ok(cfSach(D({ soDo: x })).error, JSON.stringify(x));
  assert.ok(sd(...Array.from({ length: 21 }, (_, i) => ["Z" + i, "31"])).error);
  assert.equal("soDo" in cfSach(D()).data, false); assert.deepEqual(cfSach(D({ soDo: [] })).data.soDo, []);
});
test("số đo gửi bot: nhân 2 sẵn, ô trống bỏ trường, chưa cấu hình vẫn có bảng mặc định", () => {
  assert.deepEqual(soDoBot([{ size: "S", bung: "31,5-32", mong: "" }, { size: "M", bung: "", mong: "45" }, { size: "L", bung: "", mong: "" }]),
    [{ size: "S", bungNgang: "31,5-32", bungCaVong: "63-64" }, { size: "M", mongNgang: "45", mongCaVong: "90" }]);
  assert.deepEqual(soDoBot([{ size: "S", bung: "31,25", mong: "" }]), [{ size: "S", bungNgang: "31,25", bungCaVong: "62,5" }]);
  assert.deepEqual(soDoBot().map((x) => [x.size, x.bungNgang, x.bungCaVong]), [["S", "31-32", "62-64"], ["M", "33-34", "66-68"], ["L", "35-36", "70-72"]]);
  assert.deepEqual(cfBot({ v: 2, data: { ...D(), soDo: [] } }).soDo, []); assert.equal("soDo" in cfBot({ v: 2, data: { ...D(), soDo: [] } }).data, false);
});

/* ---------- phía bot ---------- */
const bot = (p, o = {}) => fetch(s.base + p, { headers: KEY, ...o });
const bao = (b, h = KEY) => fetch(s.base + "/api/bot/trangthai", { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) });
test("cfBot: bỏ ô trống, đúng thứ tự, khuyến mãi có hạn thì mang ngày cuối; chưa có cấu hình thì v 0", () => {
  const { data } = cfSach(D({ shop: { khuyenMai: "Giảm 10%", ten: "Kamy", diaChi: " " }, kmDen: "2026-12-31" }));
  assert.deepEqual(cfBot({ v: 4, data }).data.shop, [{ t: "Tên shop", d: "Kamy" }, { t: "Khuyến mãi", d: "Giảm 10%", den: "2026-12-31" }]);
  assert.deepEqual(cfBot(undefined), { v: 0, data: null, soDo: soDoBot() });
});
test("bot nhận đúng phần cần, không có người sửa, bản cũ; không đổi thì 304", async () => {
  const r = await bot("/api/bot/cauhinh"), j = await r.json();
  assert.equal(r.status, 200); assert.equal(r.headers.get("cache-control"), "no-store"); const tag = r.headers.get("etag"); assert.match(tag, /^"14-[0-9a-f]{16}"$/);
  assert.deepEqual(Object.keys(j).sort(), ["data", "soDo", "v"]); assert.equal(j.v, 14); assert.deepEqual(j.soDo, soDoBot());
  assert.deepEqual(Object.keys(j.data).sort(), ["chuyenThem", "gio", "hoiDap", "imPhut", "noi", "on", "shop"]);
  assert.deepEqual(j.data.shop, [{ t: "Tên shop", d: "Kamy" }, { t: "Phí giao hàng", d: "30.000đ" }]);
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": tag } })).status, 304);
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": "W/" + tag } })).status, 304); // proxy nén có thể thêm W/
  assert.equal((await bot("/api/bot/cauhinh", { headers: { ...KEY, "If-None-Match": '"14-1735000000000"' } })).status, 200); // khóa kiểu cũ (số bản, giờ lưu) không khớp nữa nên bot tự tải lại; cùng số bản nhưng của app khác, hoặc trước khi khôi phục sao lưu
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
test("bảng số đo: bot nhận cả vòng; trang mở từ trước gửi thiếu bảng thì giữ bảng đang lưu, bảng rỗng là xóa hết", async () => {
  const tk = await ticket(s.base, shop, PIN), tai = async () => { const r = await bot("/api/bot/cauhinh"); return [r.headers.get("etag"), (await r.json()).soDo]; };
  assert.deepEqual((await doc(shop)).sd, SO_DO_GOC);
  const [t0] = await tai();
  assert.equal((await luu(shop, 14, D({ soDo: [{ size: "S", bung: "40", mong: "" }] }), tk)).body.v, 15);
  const [t1, x1] = await tai(); assert.notEqual(t1, t0); assert.deepEqual(x1, [{ size: "S", bungNgang: "40", bungCaVong: "80" }]);
  assert.equal((await luu(shop, 15, D({ imPhut: 90 }), tk)).body.v, 16);
  assert.deepEqual((await tai())[1], x1); assert.deepEqual((await doc(shop)).data.soDo, [{ size: "S", bung: "40", mong: "" }]);
  assert.equal((await luu(shop, 16, D({ soDo: [] }), tk)).body.v, 17); assert.deepEqual((await tai())[1], []);
});

/* ---------- câu bot chưa trả lời được (CR-094) ---------- */
test("hai hỏi đáp đang dùng trùng câu hỏi thì không cho lưu, chỉ đúng ô; tắt một câu thì được", () => {
  const q = { h: "0302 dài bao nhiêu?", d: "1m2 ạ", on: true }, r = (L) => cfSach(D({ hoiDap: L }));
  const x = r([q, { ...q, h: " 0302  dài bao nhiêu ", d: "90 cm" }]); assert.equal(x.o, "hd.1.h"); assert.match(x.error, /Hỏi đáp 2 trùng câu hỏi với Hỏi đáp 1/);
  assert.equal(r([q, { ...q, on: false }]).error, undefined); assert.equal(r([q, { ...q, h: "0301 dài bao nhiêu?" }]).error, undefined);
  assert.equal(r([{ ...q, h: "Bán vải không?" }, { ...q, h: "Bán vai không?" }]).error, undefined, "khác dấu là câu khác");
});
test("cqCon: câu đã có trong hỏi đáp đang dùng thì không hiện nữa, tắt hỏi đáp thì hiện lại", () => {
  const db = Object.fromEntries(["0302 dài bao nhiêu?", "Giặt máy được không?"].flatMap((h, i) => cqGop({}, h, "", i + 1)).map((o) => [o.id, o.data])), q = { h: "0302 dài bao nhiêu ạ", d: "1m2", on: true };
  assert.deepEqual(cqCon(db, [q]).map((x) => x.h), ["Giặt máy được không?"]); assert.equal(cqCon(db, [{ ...q, on: false }]).length, 2); assert.equal(cqCon(db, undefined).length, 2);
});
test("cqGop: gộp câu giống nhau, che số điện thoại, đầy thì bỏ câu ít hỏi, cũ nhất", () => {
  const db = {}, them = (h, ly, at) => { for (const o of cqGop(db, h, ly, at)) if (o.kind === "del") delete db[o.id]; else db[o.id] = o.data; };
  them("Có ship Lào không?", "Khách hỏi ship Lào", 1); them("  có SHIP lào   không ạ? ", "ship Lào", 5); them("Số chị 0912 345 678, có sỉ không", "", 6);
  const L = cqDs(db); assert.deepEqual(L.map((x) => [x.h, x.ly, x.lan, x.dau, x.at]), [["có SHIP lào không ạ?", "ship Lào", 2, 1, 5], ["Số chị [số điện thoại], có sỉ không", "", 1, 6, 6]]);
  assert.deepEqual(cqGop(db, "  ", "x", 1), []); assert.deepEqual(cqGop(db, 5, "x", 1), []); assert.deepEqual(cqGop(db, "?!", "x", 1), []);
  assert.equal(cqGop({}, "a".repeat(900), "b".repeat(900), 1)[0].data.h.length, 300);
  for (let i = 0; i < CQ_MAX + 5; i++) them("câu số " + i, "", 100 + i);
  assert.equal(Object.keys(db).length, CQ_MAX); assert.ok(cqDs(db)[0].lan === 2, "câu hỏi nhiều không bị bỏ"); assert.ok(!cqDs(db).some((x) => x.h === "câu số 0"));
});
test("câu bot chưa trả lời được: bot gửi lên, chủ shop xem, trả lời thì hết, bỏ qua thì mất; người khác không xem được", async () => {
  const gui = (b, h = KEY) => bot("/api/bot/cauhoi", { method: "POST", headers: { ...h, "Content-Type": "application/json" }, body: typeof b === "string" ? b : JSON.stringify(b) });
  assert.equal((await gui({ h: "Có ship Lào không?", ly: "Hỏi ship Lào" })).status, 200); await gui({ h: "có ship lào không", ly: "" }); await gui({ h: "Giặt máy được không?", ly: "" });
  assert.equal((await gui({ h: "x" }, { Authorization: "Bearer " + "a".repeat(64) })).status, 401); assert.equal((await bot("/api/bot/cauhoi")).status, 404); assert.equal((await gui("{")).status, 400); assert.equal((await gui({ h: "x".repeat(9000) })).status, 413); assert.equal((await gui({ h: "" })).status, 400);
  const g = await doc(shop); assert.deepEqual(g.cq.map((x) => [x.h, x.ly, x.lan]), [["có ship lào không", "Hỏi ship Lào", 2], ["Giặt máy được không?", "", 1]]);
  for (const c of [admin, shop, sales]) assert.ok(!JSON.stringify((await call(s.base, c, "/api/snapshot")).body).includes("ship lào"));
  for (const p of ["set", "update", "delete"]) assert.equal((await call(s.base, admin, "/api/" + p, { c: "botq", id: g.cq[0].id, data: { h: "x" } })).status, 403, p);
  assert.equal((await call(s.base, sales, "/api/botcauhinh/boqua", { id: g.cq[1].id })).status, 403);
  // câu đã trả lời: sai mật mã thì chưa mất; lưu được thì mất, dù chữ câu hỏi đã sửa
  const body = { v: g.v, data: D({ hoiDap: [{ h: "Shop có gửi hàng sang Lào không?", d: "Dạ có ạ", on: true }] }), xong: [g.cq[0].id, "la", 5] };
  assert.equal((await call(s.base, shop, "/api/botcauhinh", { ...body, act: { id: "cq", btn: "Lưu" } })).status, 428); assert.equal((await doc(shop)).cq.length, 2);
  assert.equal((await call(s.base, shop, "/api/botcauhinh", { ...body, act: { id: "cq", btn: "Lưu", tk: await ticket(s.base, shop, PIN) } })).status, 200);
  assert.deepEqual((await doc(shop)).cq.map((x) => x.h), ["Giặt máy được không?"]);
  assert.equal((await call(s.base, shop, "/api/botcauhinh/boqua", { id: g.cq[1].id })).status, 200); assert.deepEqual((await doc(shop)).cq, []);
  assert.equal((await call(s.base, shop, "/api/botcauhinh/boqua", { id: "khongco" })).status, 200);
});
