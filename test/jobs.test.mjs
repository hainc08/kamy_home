// Giao việc cắt, giao hàng và trang việc của người được giao (docs/spec/03 mục 3.8).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call as call0, mkAcc, seedUsers, newPw, tmpDir, setPin, ticket } from "./helpers.mjs";

const PW = newPw(), PIN = "48213", dir = tmpDir();
let s, own, A = {};
const call = (ck, p, b) => call0(s.base, ck, p, b);
const set = (c, id, data) => call(own, "/api/set", { c, id, data });
const rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
const give = (ck, k, id, uid) => call(ck, "/api/job/assign", { k, id, uid }).then((r) => r.status);
const act = (who, id, a, cut) => call(A[who].cookie, "/api/viec/act", { id, a, cut }).then((r) => r.status);
const viec = (who, q = "") => call(A[who].cookie, "/api/viec" + q).then((r) => r.body);

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie;
  await setPin(s.base, own, PIN);
  for (const [k, role] of [["shop", "shop"], ["stock", "stock"], ["sales", "sales"], ["cat1", "cut"], ["cat2", "cut"], ["giao1", "ship"], ["giao2", "ship"]])
    A[k] = await mkAcc(s.base, own, { user: k + "_tk", role, email: role === "shop" ? "shop@t.vn" : "" });
  await set("products", "AO1", { code: "AO1", name: "Áo một", cost: 55555, price: 99999 });
  await set("partners", "k1", { kind: "customer", name: "Chị Lan", phone: "0901", address: "12 Hàng Đào", note: "nợ xấu" });
  const co = (at, o = {}) => ({ status: "open", at, note: "gấp", lines: [{ code: "AO1", color: "Đen", qty: 100 }, { code: "AO1", color: "Đỏ", qty: 50 }], ...o });
  for (const [id, at] of [["c1", 1], ["c2", 2], ["c3", 3]]) await set("cutords", id, co(at));
  await set("cutords", "c4", co(4, { status: "done" }));
  const mv = (at, o = {}) => ({ type: "out", reason: "online", partner: "k1", at, note: "bí mật nội bộ", lines: [{ code: "AO1", color: "Đen", size: "S", qty: 2, unit: 99999, cost: 55555 }], ...o });
  for (const [id, at] of [["m1", 1], ["m2", 2], ["m3", 3]]) await set("moves", id, mv(at));
  await set("moves", "mi", mv(4, { type: "in" }));
  await set("moves", "mo", mv(5, { reason: "other" }));
});
after(() => s?.stop());

test("ai được giao việc: Admin, Chủ shop, Thủ kho; người khác 403", async () => {
  for (const k of ["sales", "cat1", "giao1"]) assert.equal(await give(A[k].cookie, "cut", "c1", A.cat1.uid), 403, k);
  assert.equal((await call(A.sales.cookie, "/api/workers")).status, 403);
  assert.equal((await call(A.stock.cookie, "/api/workers")).body.items.length, 4);
  assert.equal(await give(A.stock.cookie, "cut", "c1", A.cat1.uid), 200);
  assert.equal(await give(A.shop.cookie, "cut", "c2", A.cat1.uid), 200);
  assert.equal(await give(own, "cut", "c3", A.cat2.uid), 200);
  assert.equal(await give(A.stock.cookie, "ship", "m1", A.giao1.uid), 200);
  assert.equal(await give(own, "ship", "m2", A.giao1.uid), 200);
  assert.equal(await give(own, "ship", "m3", A.giao2.uid), 200);
});

test("không giao sai người, sai phiếu", async () => {
  assert.equal(await give(own, "cut", "c1", A.giao1.uid), 400);
  assert.equal(await give(own, "ship", "m1", A.cat1.uid), 400);
  assert.equal(await give(own, "cut", "c1", "khongco"), 400);
  assert.equal(await give(own, "cut", "c4", A.cat1.uid), 409, "phiếu đã báo cắt");
  assert.equal(await give(own, "ship", "mi", A.giao1.uid), 409, "phiếu nhập");
  assert.equal(await give(own, "ship", "mo", A.giao1.uid), 409, "xuất khác");
  assert.equal(await give(own, "ship", "__proto__", A.giao1.uid), 409);
  assert.equal(await give(own, "toString", "m1", A.giao1.uid), 400);
});

test("người cắt chỉ thấy phiếu của mình, không có giá; mọi API khác 403", async () => {
  const a = await viec("cat1"), b = await viec("cat2");
  assert.deepEqual(a.items.map((x) => x.id), ["c1", "c2"]);
  assert.deepEqual(b.items.map((x) => [x.id, x.no]), [["c3", "#3"]]);
  assert.deepEqual(a.counts, { total: 2, doing: 0, todo: 2 });
  assert.deepEqual(a.items[0].lines[0], { code: "AO1", name: "Áo một", color: "Đen", qty: 100 });
  assert.ok(!/55555|99999|Lan/.test(JSON.stringify(a)));
  for (const w of ["cat1", "giao1"]) {
    for (const p of ["/api/me", "/api/events", "/api/audit", "/api/accounts", "/api/workers", "/api/export", "/_blob/local/x.png"]) assert.equal((await call(A[w].cookie, p)).status, 403, p);
    for (const p of ["/api/set", "/api/update", "/api/delete", "/api/acquire", "/api/profiles", "/api/assets", "/api/assets/delete"]) assert.equal((await call(A[w].cookie, p, { c: "chat", id: "x", data: { a: 1 }, ids: [] })).status, 403, p);
  }
  assert.equal((await call(A.stock.cookie, "/api/viec")).status, 404, "trang việc chỉ cho người cắt, người giao");
});

test("bắt đầu cắt, báo cắt xong, sửa lại: ba con số khớp danh sách; phiếu cắt không đổi", async () => {
  const truoc = rec("cutords");
  assert.equal(await act("cat1", "c3", "start"), 403, "phiếu của người khác");
  assert.equal(await act("cat1", "c1", "done"), 400);
  assert.equal(await act("cat1", "c1", "start"), 200);
  assert.equal(await act("cat1", "c1", "start"), 409, "bấm hai lần ở hai máy");
  assert.deepEqual((await viec("cat1")).counts, { total: 2, doing: 1, todo: 1 });
  const D = (d, r) => [{ code: "AO1", color: "Đen", qty: d }, { code: "AO1", color: "Đỏ", qty: r }];
  for (const cut of [undefined, [], D(0, 0), D(-1, 5), D(1.5, 5), D("9", 5), [{ code: "AO1", color: "Xanh", qty: 5 }], [...D(1, 1), ...D(1, 1)]]) assert.equal(await act("cat1", "c1", "report", cut), 400, JSON.stringify(cut));
  assert.equal(await act("cat1", "c1", "report", D(98, 50)), 200);
  let v = await viec("cat1");
  assert.deepEqual([v.counts, v.items.map((x) => x.id), v.reported.map((x) => x.id)], [{ total: 1, doing: 0, todo: 1 }, ["c2"], ["c1"]]);
  const chat = Object.values(rec("chat"));
  assert.match(chat[0].text, /cat1_tk báo cắt xong Phiếu cắt #1: AO1 Đen 98, AO1 Đỏ 50/);
  assert.equal(await act("cat1", "c1", "reopen"), 200);
  v = await viec("cat1");
  assert.deepEqual([v.counts.doing, v.items[0].cut], [1, undefined]);
  assert.deepEqual(rec("cutords"), truoc);
});

test("đổi người: người cũ mất việc, người mới bắt đầu từ Chưa làm; phiếu xác nhận hoặc xóa thì hết trong danh sách", async () => {
  assert.equal(await give(own, "cut", "c1", A.cat1.uid), 200);
  assert.equal(rec("cutjobs").c1.st, "doing", "chọn lại đúng người thì giữ tiến độ");
  assert.equal(await give(own, "cut", "c1", A.cat2.uid), 200);
  assert.equal(await act("cat1", "c1", "report", [{ code: "AO1", color: "Đen", qty: 1 }]), 403);
  assert.deepEqual((await viec("cat2")).items.map((x) => [x.id, x.st]), [["c1", "todo"], ["c3", "todo"]]);
  await call(own, "/api/update", { c: "cutords", id: "c3", data: { status: "done" } });
  assert.deepEqual((await viec("cat2")).items.map((x) => x.id), ["c1"]);
  assert.equal(await act("cat2", "c3", "start"), 409);
  assert.equal(await give(own, "cut", "c1", ""), 200);
  assert.equal((await viec("cat2")).counts.total, 0);
});

test("người giao: thấy khách, địa chỉ, hàng; không thấy tiền; giao xong, hoàn tác; kho và nợ không đổi", async () => {
  const truoc = [rec("moves"), rec("products"), rec("partners")];
  let v = await viec("giao1");
  assert.deepEqual(v.counts, { total: 2, todo: 2, done: 0 });
  assert.deepEqual([v.items[0].name, v.items[0].phone, v.items[0].address, v.items[0].lines[0].qty], ["Chị Lan", "0901", "12 Hàng Đào", 2]);
  assert.ok(!/55555|99999|bí mật|nợ/.test(JSON.stringify(v)));
  assert.equal(await act("giao1", "m3", "done"), 403);
  assert.equal(await act("giao1", "m1", "done"), 200);
  assert.equal(await act("giao1", "m1", "done"), 409);
  v = await viec("giao1");
  assert.deepEqual(v.counts, { total: 2, todo: 1, done: 1 });
  assert.deepEqual((await viec("giao1", "?day=2020-01-01")).counts, { total: 1, todo: 1, done: 0 }, "ngày khác: chỉ còn đơn chưa giao");
  assert.equal(await give(own, "ship", "m1", A.giao2.uid), 409, "đã giao xong");
  assert.equal(await act("giao1", "m1", "undo"), 200);
  assert.deepEqual((await viec("giao1")).counts, { total: 2, todo: 2, done: 0 });
  assert.deepEqual([rec("moves"), rec("products"), rec("partners")], truoc);
  await call(own, "/api/delete", { c: "moves", id: "m2", act: { tk: await ticket(s.base, own, PIN) } });
  assert.deepEqual((await viec("giao1")).items.map((x) => x.id), ["m1"], "đơn hủy tự biến mất");
});

test("máy người cắt được báo khi có việc mới, không nhận dữ liệu shop", async () => {
  const ac = new AbortController(), r = await fetch(s.base + "/api/viec/events", { headers: { Cookie: A.cat1.cookie }, signal: ac.signal });
  const rd = r.body.getReader(), dec = new TextDecoder(); let t = "";
  const wait = async (n) => { while ((t.match(/event: viec/g) || []).length < n) { const { value, done } = await rd.read(); if (done) throw new Error("đóng sớm"); t += dec.decode(value); } };
  await wait(1);
  await set("products", "AO2", { code: "AO2", cost: 77777 });
  await give(own, "cut", "c2", "");
  await give(own, "cut", "c2", A.cat1.uid);
  await wait(3);
  ac.abort();
  assert.ok(!/77777|AO2|snapshot/.test(t), t);
});

test("khóa hoặc xóa người cắt: không giao thêm được, việc vẫn ở phiếu để giao người khác", async () => {
  assert.equal((await call(own, "/api/accounts/update", { uid: A.cat1.uid, locked: true })).status, 200);
  assert.equal((await call(A.cat1.cookie, "/api/viec")).status, 401);
  assert.equal(await give(own, "cut", "c1", A.cat1.uid), 400);
  assert.equal(await give(own, "cut", "c2", A.cat2.uid), 200);
});

test("lịch sử ghi ai giao, ai làm", async () => {
  const L = (await call(own, "/api/audit?limit=500")).body.items;
  assert.ok(L.some((e) => e.c === "cutjobs" && e.id === "c1" && e.name === "stock_tk"));
  assert.ok(L.some((e) => e.c === "shipjobs" && e.name === "giao1_tk"));
});
