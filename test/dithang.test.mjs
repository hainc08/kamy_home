// Phiếu đi chi nhánh chuyển thẳng, không chờ duyệt lần đầu (CR-123, local/dithang.mjs)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call, mkAcc, seedUsers, newPw, tmpDir, setPin } from "./helpers.mjs";
import { thangNen, thangOps } from "../local/dithang.mjs";

const D = "Đen__S", L = (qty) => [{ code: "AO-01", color: "Đen", size: "S", qty }];
const db0 = (app = { goShip: true, goPick: true }) => ({ settings: { app }, branches: { b1: { name: "Q1" } }, products: { "AO-01": { code: "AO-01", colors: ["Đen"], sizes: ["S"], stock: { [D]: 20 }, cost: 100 } }, picks: {}, ships: {}, delis: {}, carriers: {} });
const pk = (o = {}) => ({ partner: "", br: "b1", reason: "store", lines: L(4), note: "", status: "open", by: "x", at: 1, ...o });

test("chỉ đi thẳng khi công tắc của đúng loại phiếu bật, có chi nhánh nhận, phiếu vừa lập hoặc vừa sửa", () => {
  const A = db0({ goShip: true }), B = db0({ goPick: true });
  assert.equal(thangNen(A, "ships", "s", undefined, pk()), true);
  assert.equal(thangNen(B, "ships", "s", undefined, pk()), false);
  assert.equal(thangNen(A, "picks", "p", undefined, pk()), false);
  assert.equal(thangNen(B, "picks", "p", undefined, pk()), true);
  assert.equal(thangNen(A, "picks", "p", undefined, pk({ ship: "s" })), true); // chia từ phiếu trở hàng: theo công tắc trở hàng
  assert.equal(thangNen(B, "picks", "p", undefined, pk({ ship: "s" })), false);
  const C = db0();
  for (const o of [{ br: "", partner: "k1" }, { pbr: "b1" }, { status: "done" }]) assert.equal(thangNen(C, "picks", "p", undefined, pk(o)), false, JSON.stringify(o));
  assert.equal(thangNen(C, "picks", "p", pk(), pk({ note: "x" })), false); // ghi kèm, không phải sửa phiếu
  assert.equal(thangNen(C, "picks", "p", pk(), pk({ editedAt: 5 })), true);
  assert.equal(thangNen(db0({}), "ships", "s", undefined, pk()), false);
  C.picks.p = pk(); C.delis.p = { st: "todo", to: "g1" };
  assert.equal(thangNen(C, "picks", "p", pk(), pk({ editedAt: 5 })), false); // đã giao cho Nhân viên giao
});

test("phiếu trở hàng có phí: một lần ghi đủ phiếu sắp hàng đã xong, phiếu chuyển, kho trừ; kho thiếu thì báo lỗi, không có bản ghi nào", () => {
  const db = db0(); db.carriers.c1 = { name: "Nhà xe" };
  const r = thangOps(db, "ships", "s1", pk({ dist: {}, picks: [], fee: 30000, feePd: 0, car: "c1" }), { uid: "u", name: "An" }, { pick: "p9", xf: "t9" }, 1000), by = (c) => r.ops.find((o) => o.c === c);
  assert.equal(r.error, undefined);
  assert.deepEqual([by("ships").data.status, by("ships").data.picks, by("picks").id, by("picks").data.status, by("picks").data.bmove], ["done", ["p9"], "p9", "done", "t9"]);
  const t = by("transfers").data;
  assert.deepEqual([t.st, t.br, t.fee, t.feePd, t.car, t.by, t.lines[0].cost], ["wait_br", "b1", 30000, 0, "c1", "u", 100]);
  assert.equal(by("products").data.stock[D], 16);
  const x = thangOps(db, "picks", "p1", pk({ lines: L(21) }), { uid: "u", name: "An" }, { pick: "p", xf: "t" });
  assert.equal(x.status, 409); assert.match(x.error, /Kho tổng không đủ/); assert.equal(x.ops, undefined);
});

const PIN = "2468"; let s, dir, own, nv, b1, g1;
before(async () => {
  dir = tmpDir(); const pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } });
  own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  nv = await mkAcc(s.base, own, { user: "nhanvien", role: "sales", rights: { s_pick: true } });
  b1 = await mkAcc(s.base, own, { user: "banmot", role: "sales", rights: { s_out: true } });
  g1 = await mkAcc(s.base, own, { user: "giaomot", role: "ship" });
  await set("products", "AO-01", { code: "AO-01", colors: ["Đen"], sizes: ["S"], stock: { [D]: 100 } });
  await set("branches", "b1", { name: "Q1", staff: [b1.uid] });
});
after(() => s?.stop());
const set = (c, id, data, ck = own) => call(s.base, ck, "/api/set", { c, id, data });
const all = (c) => { const f = path.join(dir, "db", c + ".json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}; };
const kho = () => all("products")["AO-01"].stock[D], so = () => Object.keys(all("transfers")).length;
const bat = async (o) => assert.equal((await set("settings", "app", o)).status, 200);

test("server: tắt thì phiếu nằm chờ; bật thì tới chi nhánh ngay, các bước sau giữ nguyên", async () => {
  assert.deepEqual((await set("ships", "s0", pk({ dist: {}, picks: [] }), nv.cookie)).body, { ok: true });
  assert.deepEqual([kho(), so(), all("ships").s0.status], [100, 0, "open"]);
  await bat({ goShip: true });
  assert.deepEqual([so(), all("ships").s0.status], [0, "open"]); // phiếu chờ từ trước không tự đi
  const r = await set("ships", "s1", pk({ dist: {}, picks: [] }), nv.cookie);
  assert.deepEqual(r.body, { ok: true, thang: { br: "Q1", qty: 4 } });
  assert.deepEqual([kho(), so(), all("ships").s1.status], [96, 1, "done"]);
  await set("picks", "p1", pk(), nv.cookie); assert.deepEqual([so(), all("picks").p1.status], [1, "open"]); // công tắc kia còn tắt
  const id = Object.keys(all("transfers"))[0], xf = (ck, b) => call(s.base, ck, "/api/transfer", { origin: "t", id, ...b });
  assert.equal((await xf(nv.cookie, { a: "accept", st: "wait_br", recv: L(4) })).status, 403); // người lập không duyệt thay chi nhánh
  assert.equal((await xf(b1.cookie, { a: "accept", st: "wait_br", recv: L(3) })).body.st, "wait_main");
  assert.deepEqual(Object.keys(all("bmoves")), []); // chi nhánh chưa cộng tới khi kho tổng xác nhận
  assert.equal((await xf(own, { a: "confirm", st: "wait_main" })).body.st, "done");
  assert.deepEqual([kho(), all("bmoves")[id].lines[0].qty], [97, 3]);
});

test("server: kho thiếu thì phiếu vẫn lưu, nằm chờ, có lý do; phiếu cho khách không đổi", async () => {
  await bat({ goShip: true, goPick: true }); const k = kho(), n = so();
  const r = await set("picks", "p2", pk({ lines: L(500) }), nv.cookie);
  assert.equal(r.status, 200); const g = (b) => call(s.base, g1.cookie, "/api/viec/pick", { br: "b1", ...b }), x = (await g({ a: "new", lines: L(500) })).body; assert.match(x.cho, /Kho tổng không đủ/); assert.match(r.body.cho, /Kho tổng không đủ/);
  await set("partners", "k1", { kind: "customer", name: "Lan" }); await set("picks", "p3", pk({ br: "", partner: "k1" }), nv.cookie);
  assert.deepEqual([kho(), so(), all("picks").p2.status, all("picks").p3.status], [k, n, "open", "open"]);
  const e = await g({ a: "edit", id: x.id, lines: L(2) }); // sửa lại đủ hàng thì đi
  assert.equal(e.body.thang?.qty, 2, JSON.stringify(e)); assert.deepEqual([kho(), so(), all("picks")[x.id].status], [k - 2, n + 1, "done"]);
});

test("server: Nhân viên giao lập phiếu đi chi nhánh thì đi thẳng; hai phiếu cùng lúc không trừ quá kho", async () => {
  const k = kho(), go = (q) => call(s.base, g1.cookie, "/api/viec/pick", { a: "new", br: "b1", lines: L(q) });
  const r = await go(5); assert.equal(r.status, 200); assert.deepEqual(r.body.thang, { br: "Q1", qty: 5 });
  assert.deepEqual([kho(), all("picks")[r.body.id].status], [k - 5, "done"]);
  const con = k - 5, R = await Promise.all([go(con), go(con)]);
  assert.deepEqual(R.map((x) => x.status), [200, 200]); assert.equal(R.filter((x) => x.body.thang).length, 1); assert.equal(R.filter((x) => x.body.cho).length, 1);
  assert.equal(kho(), 0);
});

test("server: có chọn người giao thì đi theo đơn giao, chưa trừ kho", async () => {
  await set("products", "AO-01", { code: "AO-01", colors: ["Đen"], sizes: ["S"], stock: { [D]: 10 } }); const n = so();
  const r = await set("ships", "s5", { ...pk({ dist: {}, picks: [] }), giao: g1.uid }); assert.equal(r.status, 200); assert.equal(r.body.thang, undefined);
  assert.deepEqual([kho(), so(), Object.values(all("delis")).filter((d) => d.st === "todo").length], [10, n, 1]);
});
