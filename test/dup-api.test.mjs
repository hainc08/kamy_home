// Server chặn mã trùng, tên trùng (CR-006 A, CR-014 C)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call } from "./helpers.mjs";

const dir = tmpDir(), P = (code, o) => ({ code, name: "Hàng", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 5 }, createdAt: Math.random(), ...o }), K = (name, o) => ({ kind: "customer", name, ...o });
let s;
const w = (p, b) => call(s.base, "", "/api/" + p, b), set = (c, id, data, o) => w("set", { c, id, data, ...o }), raw = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("products", { A01: P("A01") }); put("mats", { V1: { code: "V1", name: "Vải", at: 1, stock: 3 } });
  put("partners", { h1: K("Chị Hoa"), h2: K("chị hoà"), t: K("Chú Tư") }); put("logs", { l: { kind: "partner", data: { id: "cu", ...K("Chị Hoa") } } });
  s = await startServer({ dir, env: { KAMY_AUTH: "none" } });
});
after(() => s?.stop());

test("mã trùng: từ chối, bản cũ còn nguyên", async () => {
  for (const [c, id, d] of [["products", "A01", P("A01", { stock: {} })], ["products", "a01", P("a01")], ["mats", "V1", { code: "V1", at: 9, stock: 0 }], ["mats", "v1", { code: "v1", at: 9 }]]) {
    const r = await set(c, id, d); assert.equal(r.status, 409, c + id); assert.match(r.body.error, /đã có/);
  }
  assert.deepEqual(raw("products").A01.stock, { "Đen__S": 5 }); assert.equal(raw("mats").V1.stock, 3);
  assert.equal((await w("update", { c: "products", id: "A01", data: { stock: { "Đen__S": 4 } } })).status, 200);
});
test("hai máy cùng tạo một mã, một tên: chỉ một được", async () => {
  const two = async (f) => (await Promise.all([f("x"), f("y")])).map((r) => r.status).sort();
  assert.deepEqual(await two(() => set("products", "A03", P("A03"))), [200, 409]); assert.deepEqual(await two((id) => set("partners", id, K("Lan Mới"))), [200, 409]);
});
test("người trùng tên từ trước vẫn sửa được phần khác, đổi sang tên của người khác thì không", async () => {
  const up = (id, data) => w("update", { c: "partners", id, data }).then((r) => r.status);
  assert.deepEqual([await up("h2", { phone: "09" }), await up("h2", { name: "CHỊ HOA" }), await up("t", { name: "chi hoa" }), await up("h2", { name: "Chị Hoa Q1" })], [200, 200, 409, 200]);
});
test("khôi phục người đã xóa mà tên đã có người dùng: báo; nạp bản sao lưu: không chặn", async () => {
  const d = K("Chị Hoa"); assert.equal((await set("partners", "cu", d)).status, 409); assert.equal((await set("partners", "cu", d, { bulk: true })).status, 200);
});
test("đổi mã sang mã đang có", async () => {
  assert.notEqual((await set("products", "A03", P("A03"), { ren: { from: "A01", colors: {}, sizes: {} } })).status, 200);
});
