// Server chặn sửa, hủy, xóa khi thiếu mật mã và lý do (CR-005).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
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
  assert.deepEqual((await call(own, "/api/pin")).body, { set: false, free: 0 });
  assert.equal((await price(own, 101)).status, 428);
  const r = await call(own, "/api/pin/ticket", { pin: PIN, reason: "x" });
  assert.deepEqual([r.status, r.body.error], [409, "pin-unset"]);
  await add("moves", "m1", { type: "out", lines: [{ code: "A1", qty: 1 }] });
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
