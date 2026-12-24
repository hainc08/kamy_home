// API cước nhập vải nợ bên vận chuyển (CR-041): server ghi khoản tiền theo phiếu, chặn phiếu thiếu bên vận chuyển, chặn sửa thẳng khoản tiền
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const PIN = "2468", stops = []; after(async () => { for (const s of stops) await s(); });
let S;
const phieu = (o = {}) => ({ type: "buy", supId: "v", supplier: "NCC Vải", method: "cash", paid: 0, at: 1000, lines: [{ mat: "V1", qty: 100, price: 40000 }], fab: { unit: "m", factor: 1, cny: 35000, rate: 1, cur: "vnd", vnd: 3500000, ship: 500000, total: 4000000, rolls: 1, q: 100, cols: [{ color: "Đen", rolls: 1, q: 100, rl: [100], m: 100 }] }, ...o });
before(async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]); fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("carriers", { xt: { name: "Xe Tùng" }, xb: { name: "Xe Q1", br: "b1" } }); put("branches", { b1: { name: "Q1" } });
  put("mats", { V1: { code: "V1", name: "Vải", unit: "m", fab: true, price: 0, stock: 0, colors: ["Đen"] } }); put("msup", { v: { name: "NCC Vải", fab: true } });
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const ke = await mkAcc(s.base, own, { user: "ketoan", role: "sales", rights: { i_edit: true, s_out: true } });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  S = { own, ke: ke.cookie, all, base: s.base, set: (ck, c, id, data, act) => call(s.base, ck, "/api/set", { c, id, data, ...(act ? { act } : {}) }) };
});

test("còn nợ cước mà chưa chọn bên vận chuyển, trả quá cước: 422; đơn vị của nơi khác: 409", async () => {
  assert.equal((await S.set(S.ke, "matmv", "p1", phieu({ frt: { car: "", paid: 0, method: "cash" } }))).status, 422);
  assert.equal((await S.set(S.ke, "matmv", "p1", phieu({ frt: { car: "xt", paid: 600000, method: "cash" } }))).status, 422);
  assert.equal((await S.set(S.ke, "matmv", "p1", phieu({ frt: { car: "xb", paid: 0, method: "cash" } }))).status, 409);
  assert.deepEqual([S.all("matmv"), S.all("capital")], [{}, {}]);
});
test("ghi phiếu trả ngay 200.000: khoản tiền và lần trả ghi cùng lúc, chỉ một lần", async () => {
  const f = phieu({ frt: { car: "xt", paid: 200000, method: "cash" } });
  for (let i = 0; i < 2; i++) { const r = await S.set(S.ke, "matmv", "p1", f); assert.equal(r.status, 200, JSON.stringify(r.body)); }
  const c = Object.values(S.all("capital")), p = Object.values(S.all("carpay")); assert.deepEqual([c.length, p.length], [1, 1]);
  assert.deepEqual([c[0].kind, c[0].amount, c[0].car, c[0].mm, p[0].amount], ["frt", 200000, "xt", "p1", 200000]);
});
test("khoản tiền cước không sửa, không xóa, không tạo thẳng được", async () => {
  const id = Object.keys(S.all("capital"))[0];
  for (const ck of [S.ke, S.own]) {
    assert.equal((await S.set(ck, "capital", id, { ...S.all("capital")[id], amount: 1 })).status, 409);
    assert.equal((await S.set(ck, "capital", "moi", { kind: "frt", amount: 5, at: 1 })).status, 409);
    assert.equal((await call(S.base, ck, "/api/delete", { c: "capital", id })).status, 409);
  }
  assert.equal(S.all("capital")[id].amount, 200000);
});
test("trả tiếp ở màn vận chuyển, hủy lần trả; không trả quá nợ", async () => {
  const vc = (b) => call(S.base, S.ke, "/api/vanchuyen", b);
  assert.equal((await vc({ a: "pay", id: "l1", car: "xt", amount: 300001, method: "cash" })).status, 409);
  assert.equal((await vc({ a: "pay", id: "l1", car: "xt", amount: 300000, method: "cash" })).status, 200);
  const sum = () => Object.values(S.all("capital")).reduce((a, x) => a + x.amount, 0); assert.equal(sum(), 500000);
  assert.equal((await vc({ a: "unpay", id: "l1" })).status, 428, "cần mật mã, lý do");
  const tk = await ticket(S.base, S.ke, PIN, "Trả nhầm"); assert.equal((await vc({ a: "unpay", id: "l1", act: { tk, id: "l1" } })).status, 200); assert.equal(sum(), 200000);
});
