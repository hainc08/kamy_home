// POST /api/openstock: quyền, vé, bấm lại, ghi cùng lúc (CR-006 B)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc, setPin, ticket } from "./helpers.mjs";

const dir = tmpDir(), pw = newPw(), EM = "boss@test.local";
let s, own, kho, full;
const api = (ck, b) => call(s.base, ck, "/api/openstock", b), raw = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
const P = (key, qty = 5) => ({ a: "save", key, at: 5, rows: [{ k: "p", code: "A", lines: [{ color: "Đen", size: "S", qty }] }] }), SX = { a: "save", key: "sxsxsxsx1", at: 5, rows: [{ k: "sx", unit: "m1", code: "A", lines: [{ color: "Đen", qty: 100 }], per: 65000 }] };
const rows = () => raw("settings").openstock?.rows || [], stock = () => raw("products").A.stock["Đen__S"];
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true }); const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("products", { A: { code: "A", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 10 }, cost: 1000, createdAt: 1 } }); put("munits", { m1: { stage: "may", name: "May" } });
  seedUsers(dir, [{ email: EM, pw }]); s = await startServer({ dir, env: { OWNER_EMAILS: EM } });
  own = (await login(s.base, EM, pw)).cookie || (await login(s.base, "boss", pw)).cookie; await setPin(s.base, own, "2468");
  kho = await mkAcc(s.base, own, { user: "kho1", role: "stock", rights: { s_in: true } }); full = await mkAcc(s.base, own, { user: "kho2", role: "stock", rights: { s_in: true, i_edit: true } });
});
after(() => s?.stop());

test("quyền: thiếu quyền ghi vốn, thiếu quyền sản xuất", async () => {
  assert.equal((await api(kho.cookie, P("aaaaaaaa1"))).status, 403); assert.equal((await api(full.cookie, SX)).status, 403); assert.equal((await api("", P("aaaaaaaa1"))).status, 401); assert.equal(stock(), 10);
});
test("bấm lại sau khi mất mạng, gửi trùng cùng lúc: cộng một lần", async () => {
  const r = await Promise.all([api(full.cookie, P("aaaaaaaa2")), api(full.cookie, P("aaaaaaaa2")), api(full.cookie, P("aaaaaaaa2"))]);
  assert.deepEqual(r.map((x) => x.status), [200, 200, 200]); assert.equal(stock(), 15); assert.equal(rows().length, 1); assert.equal(Object.keys(raw("moves")).length, 1);
});
test("bán đúng lúc đang lưu: chờ khóa, cộng trừ đủ cả hai", async () => {
  assert.equal((await call(s.base, own, "/api/acquire", { c: "products", id: "A", holder: "ban", ttlMs: 3000 })).body.acquired, true);
  const p = api(full.cookie, P("aaaaaaaa3")); await new Promise((r) => setTimeout(r, 200));
  assert.equal((await call(s.base, own, "/api/update", { c: "products", id: "A", data: { stock: { "Đen__S": 12 } } })).status, 200); assert.equal((await p).status, 200); assert.equal(stock(), 17); // 15 bán 3, cộng 5
});
test("hàng ở xưởng: ghi thẳng bị chặn, xóa cần vé", async () => {
  assert.equal((await api(own, SX)).status, 200); const r = rows().find((x) => x.k === "sx"), w = (p, b) => call(s.base, own, "/api/" + p, b).then((x) => x.status);
  assert.deepEqual([await w("delete", { c: "mprod", id: r.mp }), await w("update", { c: "mprod", id: r.mp, data: { note: "x" } }), await w("set", { c: "settings", id: "openstock", data: { rows: [] } }), await w("set", { c: "mprod", id: "gia", data: { op: "ot", lines: [] } })], [409, 409, 409, 409]);
  assert.equal((await api(own, { a: "del", id: r.id })).status, 428); assert.equal((await api(own, { a: "price", items: [{ id: r.id, per: 1 }], force: true })).body.done, true);
  assert.equal((await api(own, { a: "del", id: r.id, act: { id: "x", tk: await ticket(s.base, own, "2468") } })).status, 200); assert.equal(raw("mprod")[r.mp], undefined); assert.equal(rows().some((x) => x.k === "sx"), false);
});
test("sai một dòng: báo lỗi, không ghi gì", async () => {
  const a = JSON.stringify([raw("products"), rows()]), r = await api(own, { ...P("aaaaaaaa4"), rows: [...P("x").rows, { k: "m", mat: "khong", qty: 1 }] }); assert.equal(r.status, 400); assert.match(r.body.error, /không còn/); assert.equal(JSON.stringify([raw("products"), rows()]), a);
  assert.equal((await api(own, { a: "xxx" })).status, 400);
});
