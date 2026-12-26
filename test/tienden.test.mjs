// Khoản đền đi theo phiếu trả hàng của xưởng (CR-063): xóa phiếu thì bỏ ngay, khôi phục thì về lại.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call } from "./helpers.mjs";

const dir = tmpDir(), raw = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
let s; const w = (p, b) => call(s.base, "", "/api/" + p, b);
const doc = { op: "move", stage: "may", from: "m1", wage: 560000, lines: [{ code: "A", color: "Đen", qty: 28, to: "g1", wage: 20000 }, { code: "A", color: "Đen", qty: 2, to: "LOSS" }], at: 5 };
const pen = { unit: "m1", kind: "pen", method: "pen", prod: "p1", amount: 38000, at: 6 };
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("mprod", { p1: doc }); put("mpay", { y1: pen, y2: { ...pen, prod: "khac", amount: 1 }, y3: { unit: "m1", amount: 5, prod: "p1", method: "cash", at: 7 } });
  s = await startServer({ dir, env: { KAMY_AUTH: "none" } });
});
after(() => s?.stop());

test("xóa phiếu: khoản đền của phiếu mất ngay, khoản khác giữ nguyên; khôi phục thì về đúng bản cũ", async () => {
  assert.equal((await w("delete", { c: "mprod", id: "p1" })).status, 200);
  assert.deepEqual(Object.keys(raw("mpay")).sort(), ["y2", "y3"]);
  assert.equal((await w("set", { c: "logs", id: "l1", data: { kind: "prod", title: "Phiếu", at: 9, data: { ...doc, id: "p1" } } })).status, 200);
  assert.deepEqual(raw("logs").l1.data.kpen, [{ ...pen, id: "y1" }], "nhật ký giữ khoản đền");
  // khoản đền gửi kèm từ trình duyệt không được tin, lấy từ nhật ký
  assert.equal((await w("set", { c: "mprod", id: "p1", data: { ...doc, kpen: [{ ...pen, id: "gia", amount: 9e6 }] } })).status, 200);
  assert.deepEqual(raw("mprod").p1, doc); assert.deepEqual(Object.keys(raw("mpay")).sort(), ["y1", "y2", "y3"]); assert.deepEqual(raw("mpay").y1, pen);
});
