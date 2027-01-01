// API mục phiếu đã hủy, xóa, sửa: bản cũ đủ dòng, ai thấy gì, ai khôi phục được (CR-015)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const PIN = "2468", D = {}, T0 = Date.now();
let s, own, shop, sales, all, q1, none, n = 0;
const J = JSON.stringify, L = (i = 0, o = {}) => ({ code: "A", color: "Đen", size: "S" + i, qty: 1, unit: 5001, cost: 4321, ...o });
const raw = (c) => JSON.parse(fs.readFileSync(path.join(D.dir, "db", c + ".json"), "utf8"));
const w = (a, p, b, tk = a.tk) => call(s.base, a.cookie, "/api/" + p, { ...b, act: { id: "a" + ++n, btn: "x", ...(tk ? { tk } : {}) } });
const ok = async (...a) => { const r = await w(...a); assert.equal(r.status, 200, J([a[1], a[2].c, a[2].id, r.body])); return r; };
const list = async (a, q) => { const r = await call(s.base, a.cookie, "/api/slips?" + q); assert.equal(r.status, 200, J(r.body)); return r.body.items; };
const one = (a, key) => call(s.base, a.cookie, "/api/slips/one?key=" + encodeURIComponent(key));

before(async () => {
  D.dir = tmpDir(); const pw = newPw(); seedUsers(D.dir, [{ email: "chu@shop.vn", pw }]);
  s = await startServer({ dir: D.dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } });
  const c = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, c, PIN); own = { cookie: c };
  shop = await mkAcc(s.base, c, { user: "chushop", role: "shop", email: "s@shop.vn" });
  sales = await mkAcc(s.base, c, { user: "xem", role: "sales", rights: { h_view: true, s_out: true } });
  all = await mkAcc(s.base, c, { user: "du", role: "sales", rights: { h_view: true, k_view: true, p_cost: true, i_view: true, m_view: true, m_pay: true, s_out: true } });
  q1 = await mkAcc(s.base, c, { user: "qmot", role: "sales", rights: { h_view: true, s_out: true } });
  none = await mkAcc(s.base, c, { user: "khong", role: "sales", rights: { s_out: true } });
  for (const a of [own, shop, sales, all, q1, none]) a.tk = await ticket(s.base, a.cookie, PIN);
  await ok(own, "set", { c: "branches", id: "b1", data: { name: "Q1", staff: [q1.uid] } });
  await ok(own, "set", { c: "branches", id: "b2", data: { name: "Q2", staff: [] } });
});
after(() => s?.stop());

test("sửa phiếu dài: giữ đủ bản trước khi sửa, không trả ra ở Lịch sử chỉnh sửa", async () => {
  const lines = Array.from({ length: 40 }, (_, i) => L(i)); await ok(own, "set", { c: "moves", id: "dai", data: { type: "in", partner: "ncc", at: T0 - 9e8, lines } });
  await ok(own, "update", { c: "moves", id: "dai", data: { lines: lines.slice(0, 30) } });
  const e = Object.values(raw("audit")).find((x) => x.c === "moves" && x.op === "edit"); assert.equal(JSON.parse(e.was).lines.length, 40);
  const h = (await call(s.base, own.cookie, "/api/audit?limit=50")).body.items; assert.ok(h.some((x) => x.c === "moves" && x.op === "edit")); assert.ok(h.every((x) => !("was" in x)));
  const r = (await list(own, "tab=sua")).find((x) => x.id === "dai"); assert.equal(r.back, "sua"); assert.ok(!("was" in r));
  const o = (await one(own, r.key)).body; assert.deepEqual([o.old.lines.length, o.now.lines.length, o.row.key], [40, 30, r.key]);
});
test("app tự cập nhật, mã hàng: không lưu bản cũ, không vào thẻ Đã sửa", async () => {
  await ok(own, "set", { c: "products", id: "A", data: { code: "A", colors: ["Đen"], sizes: ["S"], stock: {} } }); await ok(own, "update", { c: "products", id: "A", data: { stock: { "Đen__S": 4 } } }); await ok(own, "update", { c: "products", id: "A", data: { price: 5 } });
  await ok(own, "set", { c: "picks", id: "k", data: { status: "open", lines: [] } }); await ok(own, "update", { c: "picks", id: "k", data: { status: "done", moveId: "m" } });
  assert.ok(Object.values(raw("audit")).filter((x) => ["products", "picks"].includes(x.c)).every((x) => !x.was)); assert.ok((await list(own, "tab=sua")).every((x) => x.c === "moves"));
});
test("lý do hủy do server ghi vào nhật ký, máy khách không tự đặt được", async () => {
  await ok(own, "set", { c: "moves", id: "huy", data: { type: "in", partner: "ncc", at: T0 - 8e8, lines: [L()] } });
  const act = { id: "huy1", tk: own.tk }; assert.equal((await call(s.base, own.cookie, "/api/delete", { c: "moves", id: "huy", act })).status, 200);
  assert.equal((await call(s.base, own.cookie, "/api/set", { c: "logs", id: "lh", data: { kind: "move", title: "Nhập hàng", by: "x", byName: "N", at: Date.now(), why: "giả", data: { move: { id: "huy", type: "in", at: T0 - 8e8, lines: [L()] }, pays: [{ id: "tra", amount: 777 }] } }, act })).status, 200);
  const r = (await list(own, "tab=huy")).find((x) => x.id === "huy"); assert.ok(r.why && r.why !== "giả"); assert.deepEqual(r.sum, { qty: 1, amount: 5001 });
});
test("ai thấy gì", async () => {
  assert.equal((await call(s.base, none.cookie, "/api/slips?tab=huy")).status, 403); assert.equal((await one(none, "l:lh")).status, 403);
  await ok(own, "set", { c: "logs", id: "lp", data: { kind: "pay", title: "Thu 1", at: Date.now(), data: { id: "y", amount: 1 } } });
  for (const b of ["b1", "b2"]) { await ok(own, "set", { c: "bmoves", id: "p" + b, data: { type: "out", br: b, at: T0, lines: [L()], status: "deleted" } }); await ok(own, "set", { c: "logs", id: "l" + b, data: { kind: "bmove", title: "Bán " + b, at: Date.now(), data: { id: "p" + b, type: "out", br: b, lines: [L()] } } }); }
  const ids = async (a, q) => (await list(a, q)).map((x) => x.key).sort();
  assert.deepEqual(await ids(shop, "tab=xoa"), ["l:lb1", "l:lb2", "l:lp"]); assert.deepEqual(await ids(sales, "tab=xoa"), ["l:lb1", "l:lb2"], "thiếu k_view"); assert.deepEqual(await ids(all, "tab=xoa"), ["l:lb1", "l:lb2", "l:lp"]);
  assert.deepEqual([await ids(q1, "tab=xoa"), await ids(q1, "tab=huy"), await ids(q1, "tab=sua")], [["l:lb1"], [], []], "chỉ chi nhánh của mình");
  for (const k of ["l:lb2", "l:lh", "l:lp", "l:khong", "x", "a:0000", "t:z", "l:__proto__"]) assert.equal((await one(q1, k)).status, 404, k);
  assert.equal((await one(q1, "l:lb1")).status, 200);
  const x = J([(await list(sales, "tab=huy")), (await one(sales, "l:lh")).body, (await list(sales, "tab=sua")), (await one(sales, (await list(sales, "tab=sua"))[0].key)).body]);
  assert.ok(!/4321|5001|777/.test(x.replace(/\b\d{13}\b/g, "")), "không có giá vốn, giá nhập, tiền trả"); assert.ok(/5001/.test(J((await one(sales, "l:lb1")).body)), "giá bán thì thấy"); assert.ok(/4321/.test(J((await one(all, "l:lh")).body)));
  assert.equal((await list(sales, "tab=huy"))[0].back, "", "chỉ xem"); assert.equal((await list(shop, "tab=huy"))[0].back, "khoiphuc");
});
test("lọc theo ngày, loại, nơi; xem tiếp trang sau", async () => {
  const ks = async (q) => (await list(own, q)).map((x) => x.key).sort();
  assert.deepEqual(await ks("tab=xoa&br=b1"), ["l:lb1"]); assert.deepEqual(await ks("tab=xoa&br=main"), ["l:lp"]); assert.deepEqual(await ks("tab=xoa&kind=payments,bpays"), ["l:lp"]);
  assert.deepEqual(await ks("tab=xoa&to=" + (T0 - 1000)), []); assert.deepEqual(await ks("tab=sua&from=" + (Date.now() + 1000)), []); assert.equal((await ks("tab=sua&kind=bmoves")).length, 0);
  for (const id of ["a", "b", "c"]) await ok(own, "set", { c: "logs", id: "tr" + id, data: { kind: "pick", title: id, at: 1000, data: { id: "z" + id } } }); // cùng một lúc
  for (const tab of ["xoa", "sua"]) { if (tab === "sua") for (let i = 0; i < 4; i++) await ok(own, "update", { c: "moves", id: "dai", data: { note: "n" + i } });
    const full = (await list(own, "tab=" + tab)).map((x) => x.key), got = []; let before = "";
    for (let i = 0; i < 20; i++) { const b = (await call(s.base, own.cookie, `/api/slips?tab=${tab}&limit=2&before=${encodeURIComponent(before)}`)).body; got.push(...b.items.map((x) => x.key)); before = b.next; if (!before) break; }
    assert.deepEqual(got, full, tab); }
});
test("khôi phục: chỉ Admin, Chủ shop; người khác bị chặn kể cả có vé", async () => {
  const doc = { type: "in", partner: "ncc", at: T0 - 8e8, lines: [L()] };
  for (const a of [all, sales, q1]) { assert.equal((await w(a, "set", { c: "moves", id: "huy", data: doc })).status, 403); assert.equal((await w(a, "update", { c: "bmoves", id: "pb1", data: { status: "" } })).status, 403); assert.equal((await w(a, "set", { c: "bmoves", id: "pb1", data: { type: "out", br: "b1", lines: [] } })).status, 403); }
  assert.equal((await w(shop, "set", { c: "moves", id: "huy", data: doc }, "")).status, 428); await ok(shop, "set", { c: "moves", id: "huy", data: doc }); await ok(shop, "update", { c: "logs", id: "lh", data: { restoredAt: 123 } });
  assert.equal(Object.values(raw("audit")).find((x) => x.c === "moves" && x.id === "huy" && x.uid === shop.uid).res, 1);
  const r = (await list(own, "tab=huy")).find((x) => x.id === "huy"); assert.deepEqual([r.back, r.done], ["", 123]);
  await ok(shop, "update", { c: "bmoves", id: "pb1", data: { status: "" } }); assert.equal((await list(own, "tab=xoa&br=b1"))[0].back, "");
});
test("nhật ký hủy xóa: nhân viên không nhận khi mở app, chỉ thêm được dòng mới", async () => {
  const snap = async (a) => { const r = await fetch(s.base + "/api/events", { headers: { Cookie: a.cookie } }); let t = ""; for await (const b of r.body) { t += Buffer.from(b).toString(); const m = /event: snapshot\ndata: (.*)\n\n/.exec(t); if (m) return JSON.parse(m[1]); } };
  assert.equal(Object.keys((await snap(all)).logs || {}).length, 0); assert.ok(Object.keys((await snap(shop)).logs).length > 3);
  const d = { kind: "pick", title: "x", at: 1, data: null }; await ok(none, "set", { c: "logs", id: "moi", data: d });
  assert.equal((await w(none, "set", { c: "logs", id: "lh", data: d })).status, 403); assert.equal((await w(none, "update", { c: "logs", id: "lh", data: { title: "" } })).status, 403); for (const a of [none, shop]) assert.equal((await w(a, "delete", { c: "logs", id: "lh" })).status, 403);
});
test("phiếu chuyển đã hủy nằm ở Đã hủy, chi nhánh khác không thấy", async () => {
  const t = { br: "b1", type: "in", st: "cancel", lines: [L()], at: T0, x: { by: "u", byName: "N", reason: "Sai hàng" }, hist: [{ at: T0 }] }; await ok(own, "set", { c: "transfers", id: "tx", data: t }); await ok(own, "set", { c: "transfers", id: "ty", data: { ...t, br: "b2" } });
  assert.deepEqual((await list(q1, "tab=huy")).map((x) => [x.key, x.why]), [["t:tx", "Sai hàng"]]); assert.equal((await one(q1, "t:ty")).status, 404); assert.ok(!J((await one(q1, "t:tx")).body).includes("4321"));
});
