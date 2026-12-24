// Nhập một lúc nhiều mã vải (CR-038): chia cước, số kg, ghi cả lô một lần
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { estKg, splitShip, splitPaid, lotOps } from "../local/nhapvai.mjs";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc } from "./helpers.mjs";

test("số kg tính ra = mét × khổ × gam/m² ÷ 1000, thiếu một số thì là 0", () => {
  assert.equal(estKg(100, 1.5, 250), 37.5); assert.deepEqual([estKg(100, 0, 250), estKg(100, 1.5, 0), estKg(0, 1.5, 250)], [0, 0, 0]);
});
test("chia cước tổng: theo kg khi đủ thông tin, thiếu một mã thì theo mét; cộng lại đúng từng đồng", () => {
  const A = { mt: 100, w: 1.5, g: 200 }, B = { mt: 100, w: 1.5, g: 400 }, C = { mt: 100 };
  assert.deepEqual(splitShip(900000, [A, B]), [300000, 600000]); assert.deepEqual(splitShip(900000, [A, B, C]), [300000, 300000, 300000]);
  for (const t of [1000000, 1, 7, 99999]) assert.equal(splitShip(t, [A, B, C]).reduce((a, v) => a + v, 0), t);
  const te = splitShip(100.01, [A, B, C], 0.01); assert.equal(Math.round(te.reduce((a, v) => a + v, 0) * 100), 10001);
  assert.deepEqual(splitShip(5, [{ mt: 0 }]), [0]); assert.deepEqual(splitPaid(350, [300, 200, 100]), [300, 50, 0]);
});
const slip = (mat, qty, price, o = {}) => ({ type: "buy", supId: "v", supplier: "NCC", method: "cash", paid: 0, at: 1000, lines: [{ mat, qty, price }], fab: { unit: "m", factor: 1, cur: "vnd", cny: price, rate: 1, ship: 0, q: qty, cols: [{ color: "Đen", rolls: 1, q: qty, rl: [qty], m: qty }] }, ...o });
test("giá bình quân như màn nhập một mã; mã ghi hai lần, mã là NVL khác thì cả lô dừng", () => {
  const db = { mats: { V1: { code: "V1", fab: true, stock: 100, price: 40000, colors: ["Be"] }, K1: { code: "K1" } }, matmv: {} }, it = (id, code, ...a) => ({ id, code, colors: ["Đen"], imgs: [], doc: slip(code, ...a) });
  const r = lotOps(db, { items: [it("aaaaaa1", "v1", 100, 50000), it("aaaaaa2", "V9", 10, 1000)] }, { uid: "u", name: "A" }, 5);
  assert.deepEqual([r.items[0].mat.stock, r.items[0].mat.price, r.items[0].mat.colors, r.items[0].doc.lines[0].mat, r.items[1].mat.stock, r.items[1].mat.fab], [200, 45000, ["Be", "Đen"], "V1", 10, true]);
  assert.match(lotOps(db, { items: [it("aaaaaa1", "V7", 1, 1), it("aaaaaa2", "v7", 1, 1)] }, {}).error, /hai lần/);
  assert.match(lotOps(db, { items: [it("aaaaaa1", "V7", 1, 1), it("aaaaaa2", "K1", 1, 1)] }, {}).error, /nguyên vật liệu khác/);
});

const stops = []; after(async () => { for (const s of stops) await s(); });
let S;
before(async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]); fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("carriers", { xt: { name: "Xe Tùng" } }); put("msup", { v: { name: "NCC", fab: true } }); put("mats", {});
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie, ke = await mkAcc(s.base, own, { user: "ketoan", role: "sales", rights: { i_edit: true } }), ban = await mkAcc(s.base, own, { user: "ban", role: "sales", rights: { s_out: true } });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  S = { all, ke: ke.cookie, ban: ban.cookie, post: (ck, items) => call(s.base, ck, "/api/nhapvai", { items }) };
});
const F = (car, paid) => ({ frt: { car, paid, method: "cash" }, fab: { ...slip("x", 100, 10).fab, ship: 100000 } });
const it = (id, code, o = {}) => ({ id, code, colors: ["Đen"], imgs: [], doc: slip(code, 100, 11000, o) });
test("một mã lỗi thì không phiếu nào được lưu, báo rõ mã", async () => {
  for (const [o, re] of [[F("", 0), /^V2: .*đơn vị vận chuyển/], [{ supId: "", supplier: "" }, /^V2: .*nhà cung cấp/i]]) {
    const r = await S.post(S.ke, [it("bbbbbb1", "V1"), it("bbbbbb2", "V2", o)]); assert.equal(r.status, 422, JSON.stringify(r.body)); assert.match(r.body.error, re);
  }
  assert.deepEqual([S.all("matmv"), S.all("mats")], [{}, {}]);
});
test("nhân viên không có quyền nhập vải bị chặn", async () => { assert.equal((await S.post(S.ban, [it("bbbbbb1", "V1")])).status, 403); });
test("lưu cả lô: hai phiếu, hai mã, tiền cước đã trả; gửi lại không ghi hai lần", async () => {
  const L = [it("bbbbbb1", "V1", F("xt", 100000)), it("bbbbbb2", "V2", F("xt", 20000))];
  for (let i = 0; i < 2; i++) { const r = await S.post(S.ke, L); assert.equal(r.status, 200, JSON.stringify(r.body)); }
  assert.equal(Object.keys(S.all("matmv")).length, 2); assert.deepEqual(Object.values(S.all("mats")).map((m) => m.stock), [100, 100]);
  assert.deepEqual(Object.values(S.all("capital")).map((c) => [c.kind, c.amount]).sort(), [["frt", 100000], ["frt", 20000]]);
});
