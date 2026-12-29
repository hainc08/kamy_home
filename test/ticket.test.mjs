// Server chặn sửa, hủy, xóa khi thiếu mật mã và lý do (CR-005).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call as call0, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";

const PW = newPw(), dir = tmpDir(), PIN = "48213", ENV = { OWNER_EMAILS: "chu@t.vn" };
let s, own, A = {};
const call = (ck, p, b) => call0(s.base, ck, p, b);
const rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
const add = (c, id, data) => call(own, "/api/set", { c, id, data }).then((r) => assert.equal(r.status, 200));
const price = (ck, p, tk) => call(ck, "/api/update", { c: "products", id: "A1", data: { price: p }, act: { id: "a" + p, btn: "Lưu", ctx: "", ...(tk ? { tk } : {}) } });

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: ENV });
  own = (await login(s.base, "chu", PW)).cookie;
  for (const role of ["stock", "sales", "cut"]) A[role] = await mkAcc(s.base, own, { user: "nv_" + role, role });
  await add("products", "A1", { code: "A1", price: 100, stock: { a: 5 } });
});
after(() => s?.stop());

test("chưa đặt mật mã: bán hàng được, sửa và xin vé thì không", async () => {
  assert.deepEqual((await call(own, "/api/pin")).body, { set: false, free: 0, off: 0 });
  assert.equal((await price(own, 101)).status, 428);
  const r = await call(own, "/api/pin/ticket", { pin: PIN, reason: "x" });
  assert.deepEqual([r.status, r.body.error], [409, "pin-unset"]);
  await add("moves", "m1", { type: "out", paidNow: 1000, lines: [{ code: "A1", qty: 1, unit: 1000 }] });
  assert.equal((await call(A.sales.cookie, "/api/update", { c: "products", id: "A1", data: { stock: { a: 4 } } })).status, 200);
});

test("sửa thiếu vé: 428, dữ liệu không đổi; có vé thì lưu và lịch sử có lý do", async () => {
  await setPin(s.base, own, PIN);
  const r = await price(A.stock.cookie, 200);
  assert.deepEqual([r.status, r.body.error], [428, "ticket"]);
  assert.equal(rec("products").A1.price, 100);
  const tk = await ticket(s.base, A.stock.cookie, PIN, "Sai giá");
  assert.equal((await price(A.stock.cookie, 200, tk)).status, 200);
  assert.equal(rec("products").A1.price, 200);
  // cùng thao tác, phần app tự cập nhật cũng mang lý do; thao tác khác thì không
  await call(A.stock.cookie, "/api/update", { c: "products", id: "A1", data: { stock: { a: 9 } }, act: { id: "a200", btn: "Lưu", tk } });
  await call(A.stock.cookie, "/api/update", { c: "products", id: "A1", data: { stock: { a: 8 } }, act: { id: "khac", btn: "Bán", tk } });
  const L = (await call(own, "/api/audit")).body.items.filter((e) => e.id === "A1");
  assert.deepEqual(L.slice(0, 3).map((e) => e.why), [undefined, "Sai giá", "Sai giá"]);
  assert.equal((await price(A.stock.cookie, 201, tk)).status, 200, "một vé dùng cho nhiều lần ghi");
});

test("vé của người này không dùng được bằng phiên người khác; không giả lý do qua act.why", async () => {
  const tk = await ticket(s.base, A.stock.cookie, PIN);
  assert.equal((await price(own, 300, tk)).status, 428);
  await call(own, "/api/set", { c: "products", id: "A2", data: { code: "A2" }, act: { id: "z", btn: "", why: "giả" } });
  assert.equal((await call(own, "/api/audit")).body.items.find((e) => e.id === "A2").why, undefined);
});

test("trong 5 phút không cần mật mã nhưng vẫn cần lý do", async () => {
  const ck = A.stock.cookie;
  assert.ok((await call(ck, "/api/pin")).body.free > 200000);
  assert.equal((await call(ck, "/api/pin/ticket", { reason: "Khách đổi ý" })).status, 200);
  for (const reason of ["", "  ", undefined, "a".repeat(301)]) { const r = await call(ck, "/api/pin/ticket", { reason }); assert.deepEqual([r.status, r.body.error], [400, "reason"]); }
  const l2 = await login(s.base, "nv_stock", A.stock.pw);
  const r = await call(l2.cookie, "/api/pin/ticket", { reason: "x" });
  assert.deepEqual([r.status, r.body.error], [403, "pin-needed"], "máy khác phải nhập");
});

test("sai 5 lần khóa tài khoản đó, gửi dồn dập cũng không lách được; người khác không bị khóa", async () => {
  const bad = (pin) => call(A.sales.cookie, "/api/pin/ticket", { pin, reason: "x" });
  const r1 = await bad("0000");
  assert.deepEqual([r1.status, r1.body.error, r1.body.left], [403, "pin-wrong", 4]);
  const st = (await Promise.all(Array.from({ length: 12 }, (_, i) => bad("11" + (10 + i))))).map((r) => r.status);
  assert.equal(st.filter((x) => x === 403).length, 3); assert.equal(st.filter((x) => x === 423).length, 9);
  const r = await bad(PIN);
  assert.equal(r.status, 423, "mật mã đúng cũng phải chờ");
  assert.ok(r.body.wait > 0);
  assert.equal((await call(own, "/api/pin/ticket", { pin: PIN, reason: "x" })).status, 200);
});

test("đổi mật mã: máy đang được miễn phải nhập mật mã mới", async () => {
  await setPin(s.base, own, "99999");
  assert.equal((await call(A.stock.cookie, "/api/pin/ticket", { reason: "x" })).status, 403);
  await setPin(s.base, own, PIN);
});

test("mã băm mật mã không xuống máy nào, kể cả Admin; không ghi đè bằng giá trị che", async () => {
  const hash = rec("pin").main.hash;
  for (const ck of [own, A.stock.cookie]) {
    const ac = new AbortController(), r = await fetch(s.base + "/api/events", { headers: { Cookie: ck }, signal: ac.signal });
    const rd = r.body.getReader(), dec = new TextDecoder(); let t = "";
    while (!t.includes("\n\n")) t += dec.decode((await rd.read()).value);
    await setPin(s.base, own, PIN);
    while (!/"c":"pin"/.test(t)) t += dec.decode((await rd.read()).value);
    ac.abort();
    assert.ok(t.includes('"pin":{"main":{"hash":"x"'), t.slice(0, 200));
    assert.ok(!t.includes(hash) && !t.includes(rec("pin").main.hash));
  }
  assert.equal((await call(own, "/api/set", { c: "pin", id: "main", data: { hash: "x", at: 1 } })).status, 400);
});

test("người cắt, người chưa đăng nhập không gọi được", async () => {
  assert.equal((await call(A.cut.cookie, "/api/pin/ticket", { pin: PIN, reason: "x" })).status, 403);
  assert.equal((await call("", "/api/pin/ticket", { pin: PIN, reason: "x" })).status, 401);
});

test("xóa tài khoản cần vé; mật mã không nằm trong lịch sử; khởi động lại thì vé cũ hết dùng", async () => {
  const m = await mkAcc(s.base, own, { user: "bo", role: "sales" });
  assert.equal((await call(own, "/api/accounts/delete", { uid: m.uid })).status, 428);
  assert.equal((await call(m.cookie, "/api/me")).status, 200);
  const tk = await ticket(s.base, own, PIN, "Nghỉ việc");
  assert.equal((await call(own, "/api/accounts/delete", { uid: m.uid, act: { id: "d", btn: "Xóa", tk } })).status, 200);
  const L = (await call(own, "/api/audit")).body;
  assert.ok(L.items.some((e) => e.c === "accounts" && e.op === "del" && e.why === "Nghỉ việc"));
  assert.ok(!JSON.stringify(L).includes(PIN));
  assert.ok(L.items.some((e) => e.c === "pin"), "có ghi lần đổi mật mã");
  assert.ok(!JSON.stringify(L).includes(rec("pin").main.hash) && !/"hash|salt/.test(JSON.stringify(L.items.filter((e) => e.c === "pin"))), "không có mã băm");
  await s.stop(); s = await startServer({ dir, env: ENV });
  assert.equal((await price(own, 400, tk)).status, 428);
  // vé cũ bị từ chối ngay ở lần ghi đầu của thao tác, kể cả phần app tự cập nhật: không để lưu nửa chừng
  assert.equal((await call(own, "/api/update", { c: "products", id: "A1", data: { stock: { a: 1 } }, act: { id: "q", tk } })).status, 428);
  assert.equal((await call(own, "/api/pin")).body.free, 0);
});

test("lịch sử: chỉ Admin, Chủ shop và người có quyền Xem lịch sử; lọc theo người, loại việc, chi nhánh", async () => {
  await setPin(s.base, own, PIN);
  const hist = (ck, q = "") => call(ck, "/api/audit?" + q);
  assert.equal((await hist(A.sales.cookie)).status, 403);
  const boss = await mkAcc(s.base, own, { user: "boss", role: "shop", email: "b@t.vn" });
  assert.equal((await hist(boss.cookie)).status, 200);
  const xem = await mkAcc(s.base, own, { user: "xem", role: "sales", rights: { h_view: true, p_view: true } });
  await add("branches", "b1", { name: "Q1", staff: [] }); await add("branches", "b2", { name: "Q2", staff: [] });
  for (const b of ["b1", "b2"]) await add("bmoves", "x" + b, { br: b, type: "out", note: "n", paidNow: 7, lines: [{ code: "A1", qty: 1, unit: 7, cost: 6543 }] });
  const act = { id: "xb", btn: "Xóa phiếu", tk: await ticket(s.base, own, PIN, "Trùng phiếu") };
  for (const b of ["b1", "b2"]) assert.equal((await call(own, "/api/update", { c: "bmoves", id: "x" + b, data: { status: "deleted" }, act })).status, 200);
  for (let i = 0; i < 30; i++) await call(own, "/api/set", { c: "capital", id: "c" + i, data: { amount: 98765 } });
  const r = (await hist(xem.cookie, "limit=3")).body;
  assert.equal(r.items.length, 3, "đủ trang dù nhiều dòng bị lọc");
  const t = JSON.stringify((await hist(xem.cookie)).body.items.map(({ c, ch, old, why }) => ({ c, ch, old, why })));
  assert.ok(!/98765|6543|"c":"accounts"/.test(t)); assert.ok(/Trùng phiếu/.test(t));
  // gán vào chi nhánh b1: chỉ còn dòng của b1
  assert.equal((await call(own, "/api/update", { c: "branches", id: "b1", data: { staff: [xem.uid] } })).status, 200);
  const B = (await hist(xem.cookie)).body.items;
  assert.ok(B.length >= 2 && B.every((e) => e.br === "b1"), JSON.stringify(B.map((e) => [e.c, e.br])));
  // lọc
  const ids = async (q) => (await hist(own, q)).body.items.map((e) => e.id);
  assert.deepEqual(await ids("op=del&br=b2"), ["xb2"]);
  assert.ok((await ids("br=main")).every((id) => !/^x?b[12]$/.test(id)));
  const D = (await hist(own, "add=0")).body.items;
  assert.ok(D.every((e) => e.why || (e.k !== "add" && !e.auto)) && D.some((e) => e.id === "xb1" && e.k === "del"), "mặc định của màn: chỉ sửa, hủy, xóa, khôi phục");
  assert.ok((await hist(own, "add=1")).body.items.some((e) => e.k === "add"));
});

test("bán hàng: phần app tự trừ tồn không tính là chỉnh sửa", async () => {
  await call(A.sales.cookie, "/api/update", { c: "products", id: "A1", data: { stock: { a: 77 } }, act: { id: "ban", btn: "Lưu" } });
  const f = async (q) => (await call(own, "/api/audit?" + q)).body.items.some((e) => e.id === "A1" && JSON.stringify(e.ch).includes('"77"'));
  assert.equal(await f("add=0"), false); assert.equal(await f(""), true);
});

// ---- CR-010: xóa lịch sử
const OPW = "bao-mat-9";
const setOwnerPw = () => { const salt = crypto.randomBytes(16), iter = 1000; return add("secure", "owner", { salt: salt.toString("base64"), iter, hash: crypto.pbkdf2Sync(OPW, salt, iter, 32, "sha256").toString("base64"), at: 1 }); };
const hist = async (ck = own, q = "") => (await call(ck, "/api/audit?" + q)).body.items;
test("xóa từng mục: chỉ Admin, Chủ shop, cần vé; ghi dấu vết, dấu vết không xóa được", async () => {
  const chu = await mkAcc(s.base, own, { user: "chushop2", role: "shop", email: "c2@t.vn" }), xem = await mkAcc(s.base, own, { user: "xem2", role: "stock", rights: { h_view: true } });
  const truoc = await hist(), ids = truoc.slice(0, 2).map((e) => e.aid);
  assert.equal((await call(xem.cookie, "/api/audit/delete", { ids, act: { tk: await ticket(s.base, xem.cookie, PIN) } })).status, 403);
  assert.equal((await call(chu.cookie, "/api/audit/delete", { ids })).status, 428);
  const act = { id: "h1", tk: await ticket(s.base, chu.cookie, PIN, "Ghi nhầm") };
  assert.deepEqual((await call(chu.cookie, "/api/audit/delete", { ids: [...ids, "khong-co"], act })).body, { n: 2 });
  const sau = await hist(), v = sau[0];
  assert.deepEqual([v.op, v.n, v.name, v.why], ["wipe", 2, "chushop2", "Ghi nhầm"]);
  assert.deepEqual(sau.slice(1).map((e) => e.aid), truoc.slice(2).map((e) => e.aid));
  assert.equal((await call(chu.cookie, "/api/audit/delete", { ids: [v.aid], act })).status, 400);
  assert.equal((await hist())[0].aid, v.aid);
  for (const b of [{}, { ids: [] }, { ids: "x" }, { ids: Array(501).fill(0).map((_, i) => "a" + i) }]) assert.equal((await call(chu.cookie, "/api/audit/delete", { ...b, act })).status, 400);
});
test("lý do đi theo mọi lần ghi của thao tác; khôi phục và kiểm kê vải đúng loại; vé cũ không cản nhắn tin", async () => {
  const act = async (id, why) => ({ id, btn: "x", tk: await ticket(s.base, own, PIN, why) }), dong = async (id, q = "add=0") => (await hist(own, q)).filter((e) => e.act === id).map((e) => [e.c, e.k, e.why]);
  await add("bom", "A1", { mats: [{ mat: "n", qty: 1 }] });
  await call(own, "/api/set", { c: "bom", id: "A1", data: { mats: [{ mat: "n", qty: 2 }] }, act: await act("dm", "Sai định mức") });
  assert.deepEqual(await dong("dm"), [["bom", "edit", "Sai định mức"]]);
  await call(own, "/api/set", { c: "moves", id: "dk", data: { type: "in", reason: "init", lines: [] }, act: await act("dauky", "Quên nhập") });
  assert.deepEqual(await dong("dauky"), [["moves", "add", "Quên nhập"]]);
  await add("logs", "lg", { kind: "pay", data: { id: "kp1" } });
  assert.equal((await call(own, "/api/set", { c: "payments", id: "kp1", data: { amount: 5 } })).status, 428);
  assert.equal((await call(own, "/api/set", { c: "payments", id: "kp1", data: { amount: 5 }, act: await act("kphuc", "Xóa nhầm") })).status, 200);
  assert.deepEqual(await dong("kphuc", "op=res"), [["payments", "res", "Xóa nhầm"]]);
  await call(own, "/api/set", { c: "matmv", id: "kkv", data: { type: "use", fkk: { reason: "Mất" }, lines: [] }, act: await act("kkvai", "Kiểm kê") });
  assert.deepEqual(await dong("kkvai"), [["matmv", "edit", "Kiểm kê"]]);
  assert.equal((await call(own, "/api/set", { c: "chat", id: "t1", data: { text: "a" }, act: { id: "q", tk: "het-han" } })).status, 200);
  assert.equal((await call(own, "/api/update", { c: "products", id: "A1", data: { stock: { a: 1 } }, act: { id: "q", tk: "het-han" } })).status, 428);
});
test("xóa một mục thì xóa cả cụm của thao tác, gồm dòng tự cập nhật đang ẩn; thao tác khác cùng lúc còn nguyên", async () => {
  await add("partners", "cum", { name: "Cụm", kind: "customer" });
  const act = { id: "cum1", btn: "Sửa", tk: await ticket(s.base, own, PIN, "Cụm") };
  await call(own, "/api/update", { c: "partners", id: "cum", data: { name: "Cụm 2" }, act });
  await call(own, "/api/update", { c: "products", id: "A1", data: { stock: { a: 55 } }, act });
  await call(own, "/api/update", { c: "products", id: "A1", data: { stock: { a: 56 } }, act: { id: "cum2" } });
  const L = await hist(), cum = L.filter((e) => e.act === "cum1");
  assert.equal(cum.length, 2);
  assert.deepEqual((await call(own, "/api/audit/delete", { ids: [cum.find((e) => e.c === "partners").aid], act: { id: "xoa", tk: act.tk } })).body, { n: 2 });
  const sau = await hist();
  assert.equal(sau.filter((e) => e.act === "cum1").length, 0); assert.equal(sau.filter((e) => e.act === "cum2").length, 1);
});
test("xóa tất cả: cần mật khẩu bảo mật đúng; sai 5 lần khóa; dữ liệu khác giữ nguyên; dòng ghi sau còn", async () => {
  const wipe = (ck, password) => call(ck, "/api/audit/wipe", { password });
  assert.equal((await wipe(own, OPW)).status, 409);
  await setOwnerPw();
  assert.equal((await wipe(A.stock.cookie, OPW)).status, 403);
  const n0 = (await hist()).length, giu = JSON.stringify([rec("products"), rec("moves"), rec("bmoves")]);
  const r = await wipe(own, "sai");
  assert.deepEqual([r.status, r.body.error, r.body.left], [403, "pw-wrong", 4]);
  assert.equal((await hist()).length, n0);
  const x = await wipe(own, OPW);
  assert.equal(x.status, 200);
  assert.ok(x.body.n > 10);
  await add("products", "SAU", { code: "SAU" });
  const L = await hist();
  assert.ok(L.slice(1).every((e) => e.op === "wipe") && L[0].id === "SAU" && L[1].all === 1 && L.length === 4, JSON.stringify(L.map((e) => [e.op, e.id])));
  assert.equal(JSON.stringify([rec("products"), rec("moves"), rec("bmoves")]).replace(/,"SAU":\{[^}]*\}/, ""), giu);
  assert.ok(!JSON.stringify(L).includes(OPW));
  for (let i = 0; i < 4; i++) assert.equal((await wipe(own, "sai")).status, 403);
  assert.equal((await wipe(own, "sai")).status, 423);
  assert.equal((await wipe(own, OPW)).status, 423, "đang khóa thì đúng cũng không được");
});

test("tắt mật mã (CR-082): Admin, Chủ shop, phải nhập mật mã; chỉ tài khoản đó; xóa lịch sử vẫn hỏi; bật lại thì hỏi như cũ", async () => {
  await setPin(s.base, own, PIN); // đổi mật mã: mọi máy hỏi lại từ đầu
  const boss = (await mkAcc(s.base, own, { user: "chushop", role: "shop", email: "cs@t.vn" })).cookie, off = (ck, b) => call(ck, "/api/pin/off", b);
  assert.equal((await off(A.stock.cookie, { off: true, pin: PIN })).status, 403);
  await ticket(s.base, boss, PIN, "Sai giá"); // vừa nhập đúng, còn trong 5 phút: tắt vẫn phải nhập
  assert.deepEqual([(await off(boss, { off: true })).body.error, (await off(boss, { off: true, pin: "0000" })).body.error], ["pin-needed", "pin-wrong"]);
  const r = await off(boss, { off: true, pin: PIN }); assert.equal(r.status, 200); assert.ok(r.body.off > 119 * 60000);
  assert.ok((await call(boss, "/api/pin")).body.off > 119 * 60000); assert.equal((await call(own, "/api/pin")).body.off, 0);
  assert.equal((await price(boss, 700)).status, 428, "vẫn cần vé");
  const k = await call(boss, "/api/pin/ticket", {}); assert.equal(k.status, 200); assert.equal((await price(boss, 700, k.body.ticket)).status, 200);
  const L = (await call(own, "/api/audit")).body.items; assert.equal(L.find((e) => e.id === "A1").why, "Đang tắt mật mã");
  const del = (tk) => call(boss, "/api/audit/delete", { ids: [L[0].aid], act: { id: "xoa", tk } });
  assert.equal((await del(k.body.ticket)).status, 428, "vé cấp lúc tắt không xóa được lịch sử");
  assert.equal((await call(boss, "/api/pin/ticket", { strict: true, reason: "x" })).body.error, "pin-needed");
  assert.equal((await del((await call(boss, "/api/pin/ticket", { strict: true, pin: PIN, reason: "x" })).body.ticket)).status, 200);
  assert.equal((await call(own, "/api/pin/ticket", {})).status, 400, "tài khoản khác vẫn phải có lý do");
  assert.equal((await off(boss, { off: false })).status, 200); assert.equal((await call(boss, "/api/pin")).body.off, 0);
  assert.equal((await price(boss, 701, k.body.ticket)).status, 428, "bật lại: vé cấp lúc tắt hết hiệu lực");
  assert.equal((await call(boss, "/api/pin/ticket", {})).status, 400);
});
