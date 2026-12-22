// API phí vận chuyển, trả nợ đơn vị vận chuyển (CR-014 phần B): ai được làm, ghi đúng chi phí và Tồn quỹ.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const PIN = "2468";
const stops = []; after(async () => { for (const s of stops) await s(); });
let S;
before(async () => {
  const dir = tmpDir(), pw = newPw();
  seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, docs) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(docs));
  put("carriers", { xt: { name: "Xe Tùng" }, xh: { name: "Xe Hải" } });
  put("partners", { k1: { kind: "customer", name: "Chị Hoa" } });
  put("moves", { m1: { type: "out", partner: "k1", lines: [{ code: "A", color: "Đen", size: "S", qty: 1, unit: 100 }], at: 1000 }, m2: { type: "out", partner: "k1", lines: [], at: 1000, status: "deleted" } });
  put("picks", { k1: { partner: "k1", fee: 200000, feePd: 0, car: "xt", feeM: "cash", status: "done", moveId: "m1" }, k2: { partner: "k1", fee: 80000, feePd: 0, car: "xh", status: "done", moveId: "m2" } });
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const ban = await mkAcc(s.base, own, { user: "banhang", role: "sales", rights: { s_out: true } });
  const ke = await mkAcc(s.base, own, { user: "ketoan", role: "sales", rights: { i_edit: true, s_out: true } });
  const cn = await mkAcc(s.base, own, { user: "chinhanh", role: "sales", rights: { i_edit: true, s_out: true } });
  await call(s.base, own, "/api/set", { c: "branches", id: "b1", data: { name: "Q1", staff: [cn.uid] } });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  const vc = (ck, b) => call(s.base, ck, "/api/vanchuyen", b);
  S = { s, own, ban, ke, cn, all, vc };
});
const caps = () => Object.values(S.all("capital"));
const quy = () => caps().filter((x) => x.paid !== false).reduce((a, x) => a + x.amount, 0);
const chi = () => caps().reduce((a, x) => a + x.amount, 0);

test("phiếu bán làm từ phiếu sắp hàng có phí: ghi chi phí chưa trả, gửi lại không ghi hai lần", async () => {
  const { ban, vc } = S;
  assert.equal((await vc(ban.cookie, { a: "fee", pick: "k1", move: "m2" })).status, 404, "phiếu bán đã hủy thì không ghi");
  const r = await vc(ban.cookie, { a: "fee", pick: "k1", move: "m1" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await vc(ban.cookie, { a: "fee", pick: "k1", move: "m1" })).status, 200);
  assert.deepEqual([chi(), quy()], [200000, 0]);
  const c = caps()[0]; assert.deepEqual([c.car, c.trip, c.move, c.cat, c.paid], ["xt", "mv-m1", "m1", "Vận chuyển trở hàng", false]);
  assert.equal((await vc(ban.cookie, { a: "unfee", move: "m1" })).status, 409, "phiếu bán còn thì không xóa phí");
});

test("trả nợ: cần quyền ghi chi phí, nhân viên chi nhánh không trả; trả 150.000 còn nợ 50.000", async () => {
  const { ban, ke, cn, vc } = S;
  assert.equal((await vc(ban.cookie, { a: "pay", id: "pa", car: "xt", amount: 1000 })).status, 403);
  assert.equal((await vc(cn.cookie, { a: "pay", id: "pa", car: "xt", amount: 1000 })).status, 403);
  assert.equal((await vc(ke.cookie, { a: "pay", id: "pa", car: "xt", amount: 300000 })).status, 409);
  const r = await vc(ke.cookie, { a: "pay", id: "pa", car: "xt", amount: 150000, method: "transfer" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await vc(ke.cookie, { a: "pay", id: "pa", car: "xt", amount: 150000 })).status, 200, "gửi lại do mất mạng");
  assert.deepEqual([chi(), quy()], [200000, 150000]);
  assert.equal(S.all("carpay").pa.amount, 150000);
  const w = await call(S.s.base, ke.cookie, "/api/set", { c: "carpay", id: "zz", data: { car: "xt", amount: 1 } }); assert.equal(w.status, 403, "không ghi thẳng lần trả");
});

test("hủy lần trả cần mật mã và lý do; xong thì nợ, Tồn quỹ về như trước", async () => {
  const { ke, vc, s } = S;
  assert.equal((await vc(ke.cookie, { a: "unpay", id: "pa" })).status, 428);
  const tk = await ticket(s.base, ke.cookie, PIN, "Trả nhầm");
  const r = await vc(ke.cookie, { a: "unpay", id: "pa", act: { tk, id: "pa" } }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([chi(), quy(), S.all("carpay").pa.status], [200000, 0, "deleted"]);
});

test("phiếu bán bị hủy: xóa phí và phần nợ", async () => {
  const { ban, vc, own } = S;
  // hủy phiếu bán như app làm: xóa bản ghi
  const d = await call(S.s.base, own, "/api/delete", { c: "moves", id: "m1", act: { tk: await ticket(S.s.base, own, PIN, "Hủy") , id: "m1" } });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  const r = await vc(ban.cookie, { a: "unfee", move: "m1" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([chi(), quy()], [0, 0]);
});
