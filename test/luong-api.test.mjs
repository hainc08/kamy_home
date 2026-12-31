// API chấm công, lương (CR-077): quyền, che lương, chuyển danh sách cũ, ghi thẳng bị chặn, mật mã
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call as call0, mkAcc, setPin, ticket } from "./helpers.mjs";
import { RIGHT_KEYS } from "../local/accounts.mjs";

const PW = newPw(), PIN = "2468", dir = tmpDir(), CAT = "Lương nhân viên", now = new Date(Date.now() + 7 * 36e5), HN = now.toISOString().slice(0, 10), YM = HN.slice(0, 7);
let s, own, kho, ban, cn, kt;
const call = (ck, p, b) => call0(s.base, ck, p, b), rec = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
const lg = (ck, b) => call(ck, "/api/luong", b), cols = async (ck) => { // máy chi nhánh nhận dữ liệu lần đầu qua SSE
  const ac = new AbortController(), r = await fetch(s.base + "/api/events", { signal: ac.signal, headers: { cookie: ck } }), rd = r.body.getReader();
  for (let buf = "", t = new TextDecoder(); ;) { buf += t.decode((await rd.read()).value, { stream: true }); const m = buf.match(/event: snapshot\ndata: (.*)\n\n/); if (m) { ac.abort(); const b = JSON.parse(m[1]); return b.docs || b; } }
};
const id = (n) => Object.entries(rec("emps")).find(([, e]) => e.name === n)[0];

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]); fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  fs.writeFileSync(path.join(dir, "db", "settings.json"), JSON.stringify({ expmulti: { cats: [], emps: [{ name: "Lan", base: 7800000 }, { name: "Mai", base: 5200000, br: "b1" }], wd: 26 } }));
  s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  assert.equal((await call(own, "/api/set", { c: "branches", id: "b1", data: { name: "Q1", staff: [] } })).status, 200);
  kho = await mkAcc(s.base, own, { user: "kho", role: "stock" }); ban = await mkAcc(s.base, own, { user: "ban", role: "sales" }); kt = await mkAcc(s.base, own, { user: "kt", role: "acct" });
  cn = await mkAcc(s.base, own, { user: "cn", role: "branch", br: "b1" });
});
after(() => s?.stop());

test("khởi động: danh sách lương cũ thành hồ sơ nhân viên, đúng nơi; sửa hạng mục chi phí sau đó không làm chuyển lại", async () => {
  assert.deepEqual(Object.values(rec("emps")).map((e) => [e.name, e.br, e.base[0].v]).sort(), [["Lan", "", 7800000], ["Mai", "b1", 5200000]]);
  assert.deepEqual(rec("settings").luong.wd, [{ f: "", v: 30 }], "26 là số mặc định cũ (CR-087)"); assert.equal(rec("settings").expmulti.mv, 1); await call(own, "/api/set", { c: "settings", id: "expmulti", data: { cats: ["Điện"], emps: [], wd: 26 } }); assert.equal(rec("settings").expmulti.mv, 1);
});
test("thủ kho chấm công được nơi mình, không thấy lương; người bán hàng không thấy danh sách; tắt quyền là hết", async () => {
  const L = id("Lan"), M = id("Mai"), k = await cols(kho.cookie), b = await cols(ban.cookie), n = await cols(cn.cookie), a = await cols(kt.cookie);
  assert.equal(k.emps[L].name, "Lan"); assert.equal(k.emps[L].base, undefined); assert.equal(k.settings?.luong, undefined); assert.deepEqual(Object.keys(b.emps || {}), []); assert.deepEqual(Object.keys(n.emps || {}), []); assert.equal(a.emps[L].base[0].v, 7800000);
  assert.equal((await lg(kho.cookie, { a: "mark", day: HN, ch: [{ e: L, k: "s", v: 1 }] })).status, 200); assert.equal((await lg(kho.cookie, { a: "mark", br: "b1", day: HN, ch: [{ e: M, k: "s", v: 1 }] })).status, 403);
  assert.equal((await lg(ban.cookie, { a: "mark", day: HN, ch: [{ e: L, k: "c", v: 1 }] })).status, 403); assert.equal((await lg(kho.cookie, { a: "pay", emp: L, ym: YM, id: "x-kho-1", want: 1 })).status, 403);
  const rights = rec("staff")[cn.uid].rights; assert.equal((await call(own, "/api/accounts/update", { uid: cn.uid, rights: { ...rights, l_cong: true } })).status, 200);
  const n2 = await cols(cn.cookie); assert.deepEqual(Object.values(n2.emps).map((e) => [e.name, e.base]), [["Mai", undefined]]); assert.equal((await lg(cn.cookie, { a: "mark", br: "b1", day: HN, ch: [{ e: M, k: "t", v: 2 }] })).status, 200);
  assert.equal((await call(own, "/api/accounts/update", { uid: kho.uid, rights: { ...rec("staff")[kho.uid].rights, l_cong: false } })).status, 200); assert.equal((await lg(kho.cookie, { a: "mark", day: HN, ch: [{ e: L, k: "c", v: 1 }] })).status, 403); assert.deepEqual(Object.keys((await cols(kho.cookie)).emps || {}), []);
});
test("trả lương ghi khoản chi; sửa, xóa thẳng bị chặn; hủy cần mật mã; hai lần bấm chỉ ghi một", async () => {
  const L = id("Lan"), b = { a: "pay", emp: L, ym: YM, id: "tra-lan-01" }; let r = await lg(own, { ...b, want: 1 }); assert.equal(r.status, 409); const so = +r.body.error.match(/([\d.]+) đ/)[1].replace(/\./g, "");
  const two = await Promise.all([lg(own, { ...b, want: so }), lg(own, { ...b, id: "tra-lan-02", want: so })]); assert.deepEqual(two.map((x) => x.status).sort(), [200, 409]); const [cid, c] = Object.entries(rec("capital")).find(([, x]) => x.eid === L); assert.deepEqual([c.amount, c.cat, c.salm, c.kind], [so, CAT, YM, "exp"]);
  assert.equal((await call(own, "/api/set", { c: "capital", id: cid, data: { ...c, amount: 1 } })).status, 409); assert.equal((await call(own, "/api/delete", { c: "capital", id: cid })).status, 409); assert.equal((await call(own, "/api/set", { c: "capital", id: "gia", data: { ...c, id: undefined } })).status, 409);
  assert.equal((await call(kt.cookie, "/api/set", { c: "emps", id: L, data: { name: "x" } })).status, 403);
  assert.equal((await lg(own, { a: "unpay", cap: cid })).status, 428); const tk = await ticket(s.base, own, PIN); assert.equal((await lg(own, { a: "unpay", cap: cid, act: { id: "a1", tk } })).status, 200); assert.equal(rec("capital")[cid], undefined);
});
test("bản sao lưu cũ khôi phục đè lên: danh sách lương cũ được chuyển tiếp", async () => {
  await call(own, "/api/set", { c: "settings", id: "expmulti", data: { cats: [], emps: [{ name: "Người cũ", base: 1000000 }], wd: 26 }, bulk: true });
  for (let i = 0; i < 200 && !Object.values(rec("emps")).some((e) => e.name === "Người cũ"); i++) await new Promise((k) => setTimeout(k, 100)); assert.ok(id("Người cũ"));
});
test("quyền Chấm công có trong danh sách quyền", () => assert.ok(RIGHT_KEYS.includes("l_cong")));
