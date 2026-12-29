// CR-083: phí vận chuyển, hoa hồng, giảm giá đi theo phiếu bán khi ghi qua server; quyền, nơi, vé.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";
import { chiaGiam } from "../local/kenhban.mjs";

const PIN = "2468", stops = []; after(async () => { for (const s of stops) await s(); });
let S;
before(async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]); fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, docs) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(docs));
  put("carriers", { xt: { name: "Xe Tùng" }, sm: { name: "Mai", kind: "sale" }, sb: { name: "Bình", kind: "sale", br: "b1" } });
  put("partners", { k1: { kind: "customer", name: "Chị Hoa" } });
  put("products", { A: { code: "A", name: "Áo", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 50 }, price: 100000 } });
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const ban = await mkAcc(s.base, own, { user: "banhang", role: "sales", rights: { s_out: true, s_price: false } });
  const cn = await mkAcc(s.base, own, { user: "chinhanh", role: "sales", rights: { s_out: true } });
  await call(s.base, own, "/api/set", { c: "branches", id: "b1", data: { name: "Q1", staff: [cn.uid] } });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  const set = (ck, c, id, data, act) => call(s.base, ck, "/api/set", { c, id, data, ...(act ? { act } : {}) });
  S = { s, own, ban, cn, all, set, ve: async () => ({ tk: await ticket(s.base, own, PIN, "sửa đơn") }) };
});
const L = [{ code: "A", color: "Đen", size: "S", qty: 3, unit: 100000, cost: 0 }];
const don = (o = {}) => ({ type: "out", reason: "store", partner: "k1", at: 1000, lines: L, note: "", ...o });
const caps = (t) => Object.values(S.all("capital")).filter((x) => x.trip === t).map((x) => [x.car, x.amount, x.paid]);

test("người bán không có quyền ghi chi phí vẫn ghi được phí, hoa hồng trên phiếu; giảm giá thì cần quyền sửa giá", async () => {
  const r = await S.set(S.ban.cookie, "moves", "m1", don({ kenh: "Zalo", reason: "online", vcf: { car: "xt", fee: 30000, paid: 0, method: "cash" }, slf: { car: "sm", fee: 50000, paid: 0, method: "cash" } }));
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual([caps("mv-m1"), caps("sl-m1")], [[["xt", 30000, false]], [["sm", 50000, false]]]);
  const g = await S.set(S.ban.cookie, "moves", "m2", don({ disc: 10000, lines: chiaGiam(L, 10000) })); assert.equal(g.status, 422); assert.match(g.body.error, /giảm giá/);
  assert.equal((await S.set(S.own, "moves", "m2", don({ disc: 10000, lines: chiaGiam(L, 10000) }))).status, 200);
});
test("chặn: thiếu người nhận, sale của nơi khác, số giảm không khớp; phiếu không ghi", async () => {
  for (const [o, re] of [[{ slf: { car: "", fee: 5000, paid: 0 } }, /Chọn nhân viên sale/], [{ slf: { car: "sb", fee: 5000, paid: 0 } }, /không dùng ở/], [{ disc: 10000 }, /không khớp/]]) {
    const r = await S.set(S.own, "moves", "mx", don(o)); assert.equal(r.status, 422); assert.match(r.body.error, re);
  }
  assert.equal(S.all("moves").mx, undefined);
});
test("sửa số trên bảng công nợ thì phiếu theo; sửa phiếu, hủy phiếu thì nợ theo", async () => {
  let r = await call(S.s.base, S.own, "/api/vanchuyen", { a: "fix", id: "f1", car: "sm", rows: [{ trip: "sl-m1", was: 50000, fee: 60000 }], act: await S.ve() });
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(S.all("moves").m1.slf.fee, 60000);
  r = await S.set(S.own, "moves", "m1", { ...S.all("moves").m1, slf: { car: "sm", fee: 20000, paid: 0, method: "cash" } }, await S.ve());
  assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual(caps("sl-m1"), [["sm", 20000, false]]);
  r = await call(S.s.base, S.own, "/api/delete", { c: "moves", id: "m1", act: await S.ve() }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([caps("mv-m1"), caps("sl-m1")], [[], []]);
});
test("trừ hoa hồng: dòng âm không sửa được trên bảng", async () => {
  assert.equal((await S.set(S.own, "moves", "m3", don({ slf: { car: "sm", fee: 50000, paid: 0 } }))).status, 200);
  assert.equal((await S.set(S.own, "moves", "r3", { ...don(), type: "ret", restock: true, slr: { car: "sm", amount: 10000, mv: "m3" } })).status, 200);
  assert.deepEqual(caps("sr-r3"), [["sm", -10000, false]]);
  assert.equal((await call(S.s.base, S.own, "/api/vanchuyen", { a: "fix", id: "f2", car: "sm", rows: [{ trip: "sr-r3", was: -10000, fee: 5000 }], act: await S.ve() })).status, 409);
});
test("phiếu bán chi nhánh: khoản chi thuộc chi nhánh; nhân viên chi nhánh nhận lại đủ trường của phiếu, tạo được sale của nơi mình", async () => {
  const k = await S.set(S.cn.cookie, "carriers", "s9", { name: "Lan", kind: "sale", br: "b1", at: 1 }); assert.equal(k.status, 200, JSON.stringify(k.body));
  const r = await S.set(S.cn.cookie, "bmoves", "z1", { br: "b1", type: "out", partner: "", paidNow: 290000, kenh: "Shopee", disc: 10000, lines: chiaGiam(L, 10000), slf: { car: "s9", fee: 7000, paid: 0, method: "cash" }, at: 1000, note: "", by: S.cn.uid });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.values(S.all("capital")).filter((x) => x.trip === "sl-z1").map((x) => [x.br, x.amount]), [["b1", 7000]]);
  const ac = new AbortController(), rd = (await fetch(S.s.base + "/api/events", { headers: { cookie: S.cn.cookie }, signal: ac.signal })).body.getReader(), td = new TextDecoder(); let t = "", x;
  while (!(x = t.match(/event: snapshot\ndata: (.*)\n\n/))) t += td.decode((await rd.read()).value, { stream: true });
  ac.abort(); const z = JSON.parse(x[1]).bmoves.z1; assert.deepEqual([z.kenh, z.disc, z.slf.fee, z.lines[0].unit0], ["Shopee", 10000, 7000, 100000]);
});
test("cùng tên: một người vừa là đơn vị vận chuyển vừa là sale thì được, hai sale cùng tên thì không", async () => {
  assert.equal((await S.set(S.own, "carriers", "n1", { name: "Mai", at: 1 })).status, 200);
  assert.equal((await S.set(S.own, "carriers", "n2", { name: "mai", kind: "sale", at: 1 })).status, 409);
});
