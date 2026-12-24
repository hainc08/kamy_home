// POST /api/doichieu (CR-018): bấm hai lần ghi một lần, quyền, mật mã, không ghi thẳng, xóa phiếu gốc, khôi phục sao lưu
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tmpDir, startServer, seedUsers, newPw, login, call as call0, setPin, ticket, mkAcc } from "./helpers.mjs";

const dir = tmpDir(), PW = newPw(), PIN = "4826", T = Date.now() - 1e7; let s, own; const A = {};
const call = (...a) => call0(s.base, ...a);
const rec = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
const l = (qty, to, x = {}) => ({ code: "A1", color: "Đen", qty, to, ...x });
const SEED = { products: { A1: { name: "Áo", colors: ["Đen"], sizes: ["S"], stock: {}, cost: 0, price: 100000, createdAt: 1 } }, munits: { m1: { stage: "may", name: "May" }, h1: { stage: "ht", name: "Hoàn thiện" } },
  mprod: { a: { op: "in", stage: "may", from: "", lines: [l(20, "m1")], at: T }, b: { op: "move", stage: "may", from: "m1", lines: [l(20, "h1", { wage: 15000 })], wage: 300000, at: T + 1 },
    z: { op: "done", stage: "ht", from: "h1", lines: [l(18, "KHO"), l(2, "LOSS")], dcw: 1, at: T + 2, by: "x" } } };
const send = (ck, shares, act) => call(ck, "/api/doichieu", { id: "z", rows: [{ kind: "thieu", code: "A1", color: "Đen", shares }], ...(act ? { act } : {}) });
const M1 = [{ to: "m1", qty: 2, t: "mat", amount: 160000, auto: 160000 }];
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]); s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  for (const [n, role] of [["kho", "stock"], ["ban", "sales"]]) A[n] = await mkAcc(s.base, own, { user: n + "_tk", role });
  for (const [c, X] of Object.entries(SEED)) for (const [id, data] of Object.entries(X)) assert.equal((await call(own, "/api/set", { c, id, data, bulk: true })).status, 200, c + id);
});
after(() => s?.stop());

test("người không có quyền trả công bị từ chối, chưa ghi gì", async () => {
  for (const n of ["kho", "ban"]) assert.equal((await send(A[n].cookie, M1)).status, 403, n);
  assert.deepEqual([rec("mpay"), rec("recons")], [{}, {}]);
});
test("bấm hai lần cùng lúc: chỉ một khoản đền; đổi nơi chịu cần mật mã", async () => {
  assert.deepEqual((await Promise.all([send(own, M1), send(own, M1)])).map((r) => r.status), [200, 200]);
  assert.deepEqual(Object.values(rec("mpay")).map((y) => [y.unit, y.amount, y.dc]), [["m1", 160000, "z"]]); assert.equal(rec("mprod").z.lost[0].qty, 2);
  const shop = [{ to: "shop", qty: 2, t: "hong" }]; assert.equal((await send(own, shop)).status, 428); assert.equal(Object.keys(rec("mpay")).length, 1);
  assert.equal((await send(own, shop, { tk: await ticket(s.base, own, PIN) })).status, 200);
  assert.deepEqual([rec("mpay"), rec("mprod").z.lost], [{}, undefined]);
  assert.equal((await send(own, M1, { tk: await ticket(s.base, own, PIN) })).status, 200);
});
test("không sửa, xóa thẳng khoản đền; Admin khôi phục bản sao lưu thì được", async () => {
  const [id, y] = Object.entries(rec("mpay"))[0], act = { tk: await ticket(s.base, own, PIN) };
  assert.equal((await call(own, "/api/delete", { c: "mpay", id, act })).status, 409);
  assert.equal((await call(own, "/api/set", { c: "mpay", id, data: { ...y, amount: 1 }, act })).status, 409);
  for (const [c, i, data] of [["mpay", id, y], ["recons", "z", rec("recons").z], ["mprod", "z", rec("mprod").z]]) assert.equal((await call(own, "/api/set", { c, id: i, data, bulk: true, act })).status, 200, c);
});
test("xóa phiếu nhập kho: khoản đền và kết quả đối chiếu bỏ theo", async () => {
  assert.equal((await call(own, "/api/delete", { c: "mprod", id: "z", act: { tk: await ticket(s.base, own, PIN) } })).status, 200);
  assert.deepEqual([rec("mpay"), rec("recons"), Object.keys(rec("mprod"))], [{}, {}, ["a", "b"]]);
});
