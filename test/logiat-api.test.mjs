// Số lô giao giặt do server đánh, 1 đến 100 rồi quay lại 1 (CR-068)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call } from "./helpers.mjs";

const dir = tmpDir(), raw = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
let s; const w = (p, b) => call(s.base, "", "/api/" + p, b);
const doc = (q, to, o = {}) => ({ op: "move", stage: "may", from: "m1", nw: 1, nv: {}, lines: [{ code: "A", color: "Đen", qty: q, to }], at: 50 + q, ...o });
const set = (id, data, o = {}) => w("set", { c: "mprod", id, data, ...o });
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("munits", { m1: { stage: "may", name: "M" }, g1: { stage: "giat", name: "G1" }, g2: { stage: "giat", name: "G2" }, h1: { stage: "ht", name: "H" } });
  put("mprod", { p0: { op: "in", stage: "may", from: "", lines: [{ code: "A", color: "Đen", qty: 900, to: "m1" }], at: 1 }, cu: { ...doc(1, "g1"), at: 2, lg: { g1: 99 }, lgAt: 2 } });
  s = await startServer({ dir, env: { KAMY_AUTH: "none" } });
});
after(() => s?.stop());

test("giao giặt được số kế tiếp, qua 100 về 1, không tin số máy gửi lên", async () => {
  for (const [id, to, d] of [["a", "g1", {}], ["b", "h1", {}], ["c", "g2", { lg: { g2: 55 }, lgAt: 9e15 }]]) assert.equal((await set(id, doc(3, to, d))).status, 200, id);
  const P = raw("mprod"); assert.deepEqual([P.a.lg, P.b.lg, P.c.lg], [{ g1: 100 }, undefined, { g2: 1 }]);
});
test("hai máy giao cùng lúc không trùng số", async () => {
  await Promise.all(["d", "e", "f"].map((id) => set(id, doc(2, "g1")))); const P = raw("mprod");
  assert.deepEqual(["d", "e", "f"].map((k) => P[k].lg.g1).sort(), [2, 3, 4]);
});
test("sửa tiền công, khôi phục phiếu đã xóa giữ nguyên số", async () => {
  const a = raw("mprod").a; assert.equal((await w("update", { c: "mprod", id: "a", data: { wage: 5000 } })).status, 200); assert.deepEqual(raw("mprod").a.lg, { g1: 100 });
  const b = { ...a }; assert.equal((await w("delete", { c: "mprod", id: "a" })).status, 200);
  assert.equal((await w("set", { c: "logs", id: "l1", data: { kind: "prod", title: "x", at: 9, data: { ...b, id: "a" } } })).status, 200);
  assert.equal((await set("a", b)).status, 200); assert.deepEqual(raw("mprod").a.lg, { g1: 100 });
  assert.equal((await set("z", doc(1, "g1"))).status, 200); assert.equal(raw("mprod").z.lg.g1, 5);
});
