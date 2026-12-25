// CR-061: ứng lương — luật ở local/ungluong.mjs và chặn ở server
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { advOf, advTake, advOrphans, advBad } from "../local/ungluong.mjs";
import { startServer, tmpDir, seedUsers, login, mkAcc, call, newPw, setPin, ticket } from "./helpers.mjs";

const SAL = "Lương nhân viên", adv = (id, amount, at, o = {}) => ({ id, kind: "exp", cat: SAL, emp: "Lan", adv: 1, paid: true, amount, at, ...o });
const map = (L) => ({ capital: Object.fromEntries(L.map((x) => [x.id, x])) });

test("khoản ứng chưa trừ: theo tên không phân biệt hoa thường, đúng nơi, cũ trước", () => {
  const L = [adv("b", 200, 20), adv("a", 100, 10, { emp: " lan " }), adv("c", 300, 30, { br: "b1" }), adv("d", 400, 40, { emp: "Hoa" }), adv("e", 500, 50, { status: "deleted" })];
  assert.deepEqual(advOf(L, "Lan", "").map((x) => [x.id, x.left]), [["a", 100], ["b", 200]]); assert.deepEqual(advOf(L, "Lan", "b1").map((x) => x.id), ["c"]); assert.deepEqual(advOf(L, "", ""), []);
});
test("trừ vào lương: đủ thì hết, thiếu thì phần còn lại để kỳ sau", () => {
  const A = advOf([adv("a", 100, 10), adv("b", 200, 20)], "Lan", "");
  assert.deepEqual(advTake(A, 1000), { advs: { a: 100, b: 200 }, sum: 300, net: 700 }); assert.deepEqual(advTake(A, 250), { advs: { a: 100, b: 150 }, sum: 250, net: -50 });
  assert.deepEqual(advTake([], 1000), { advs: {}, sum: 0, net: 1000 });
  const L = [adv("a", 100, 10), adv("b", 200, 20), { id: "s", kind: "exp", cat: SAL, emp: "Lan", amount: 0, advs: { a: 100, b: 150 }, at: 30 }];
  assert.deepEqual(advOf(L, "Lan", "").map((x) => [x.id, x.left]), [["b", 50]]); L[2].status = "deleted"; assert.equal(advOf(L, "Lan", "").length, 2, "xóa khoản lương thì trả lại khoản ứng");
});
test("khoản ứng của người không còn trong bảng lương vẫn được nhắc", () => {
  assert.deepEqual(advOrphans([adv("a", 100, 10), adv("b", 50, 11), adv("c", 70, 12, { emp: "Hoa" })], ["hoa"], ""), [{ name: "Lan", sum: 150 }]);
});
test("luật chặn: khoản đã trừ không xóa, không giảm; không trừ quá, không trừ của người khác", () => {
  const a = adv("a", 100, 10), s = { id: "s", kind: "exp", cat: SAL, emp: "Lan", amount: 900, advs: { a: 100 }, at: 30 }, db = map([a, s]);
  assert.match(advBad(db, "a", a, undefined), /đã trừ/); assert.match(advBad(db, "a", a, { ...a, amount: 90 }), /đã trừ/); assert.match(advBad(db, "a", a, { ...a, emp: "Hoa" }), /đã trừ/);
  assert.equal(advBad(db, "a", a, { ...a, amount: 120, note: "x" }), ""); assert.equal(advBad(db, "s", s, undefined), ""); assert.equal(advBad(map([a]), "a", a, undefined), "");
  assert.match(advBad(db, "s2", undefined, { ...s, id: "s2", advs: { a: 1 } }), /đã được trừ/); assert.equal(advBad(db, "s", s, { ...s, note: "y" }), "");
  assert.match(advBad(map([a]), "s", undefined, { ...s, emp: "Hoa" }), /không đúng người/); assert.match(advBad(map([a]), "s", undefined, { ...s, br: "b1" }), /không đúng người/); assert.match(advBad(map([a]), "s", undefined, { ...s, advs: { z: 5 } }), /không còn/);
  for (const x of [{ amount: 0 }, { emp: "" }, { paid: false }, { cat: "Khác" }]) assert.ok(advBad({}, "n", undefined, { ...a, ...x }), JSON.stringify(x));
  assert.equal(advBad({}, "n", undefined, a), ""); assert.equal(advBad({}, "n", undefined, { kind: "exp", cat: "Khác", amount: 5 }), "");
});

const OW = "chu@shop.vn", PW = newPw(); let s, own, ke, ban;
before(async () => {
  const dir = tmpDir(); seedUsers(dir, [{ email: OW, pw: PW }]);
  s = await startServer({ dir, env: { KAMY_AUTH: "password", KAMY_SIGNUP: "invite", OWNER_EMAILS: OW } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, "2468"); ke = await mkAcc(s.base, own, { user: "ketoan", role: "acct" }); ban = await mkAcc(s.base, own, { user: "ban", role: "sales" });
});
after(() => s.stop());
const del = async (id) => call(s.base, own, "/api/delete", { c: "capital", id, act: { id: "x" + id, btn: "Xóa", ctx: "", tk: await ticket(s.base, own, "2468") } });
const put = (ck, id, data) => call(s.base, ck, "/api/set", { c: "capital", id, data });
test("server: Kế toán ghi được, Bán hàng không; hai máy cùng trừ một khoản ứng thì máy sau bị chặn", async () => {
  const { id: _, ...a } = adv("a", 1500000, Date.now()), sal = { kind: "exp", cat: SAL, emp: "Lan", amount: 6300000, salBase: 7800000, advs: { u1: 1500000 }, at: Date.now(), paid: true };
  assert.equal((await put(ban.cookie, "u0", a)).status, 403); assert.equal((await put(ke.cookie, "u1", a)).status, 200);
  assert.equal((await put(ke.cookie, "l1", sal)).status, 200); const r = await put(own, "l2", sal); assert.equal(r.status, 409); assert.match(r.body.error, /đã được trừ/);
  assert.equal((await del("u1")).status, 409); assert.equal((await del("l1")).status, 200); assert.equal((await del("u1")).status, 200);
});
test("server: người không xem được chi phí không nhận tên người ứng", async () => {
  const { id: _, ...a } = adv("a", 777000, Date.now(), { note: "Ứng lương Lan" }); assert.equal((await put(ke.cookie, "u9", a)).status, 200);
  const t = await (await fetch(s.base + "/api/snapshot", { headers: { Cookie: ban.cookie } })).text(); assert.ok(!/Lan|"adv/.test(t), "lộ khoản ứng");
});
