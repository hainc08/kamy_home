// Server chặn phiếu thiếu giá (CR-064) và tính lại giá phiếu đã dùng khi sửa phiếu mua (CR-063)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc, setPin, ticket } from "./helpers.mjs";

const dir = tmpDir(), raw = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")), pw = newPw(), email = "chu@example.com";
let s, own, may; const w = (ck, p, b) => call(s.base, ck, "/api/" + p, b);
const back = (o = {}) => ({ op: "move", stage: "may", from: "m1", lines: [{ code: "A", color: "Đen", qty: 5, to: "g1", ...o }], at: 9 });
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true }); const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("munits", { m1: { stage: "may", name: "May" }, g1: { stage: "giat", name: "Giặt" } }); put("mats", { CHI: { code: "CHI", unit: "cuộn", per: 1, price: 20, stock: 60 } }); put("msup", { v: { name: "NCC" } });
  put("matmv", { b: { type: "buy", supId: "v", lines: [{ mat: "CHI", qty: 100, price: 20 }], paid: 0, at: 1 }, u: { type: "use", auto: true, prod: "p", lines: [{ mat: "CHI", qty: 40, price: 20 }], at: 2 } });
  seedUsers(dir, [{ email, pw }]); s = await startServer({ dir, env: { OWNER_EMAILS: email } }); own = (await login(s.base, "chu", pw)).cookie;
  may = (await mkAcc(s.base, own, { user: "may1", name: "Quản lý may", role: "stock", rights: { m_view: true, m_edit: true, m_pay: false } })).cookie;
});
after(() => s?.stop());

test("xưởng trả hàng thiếu tiền công: người xem được giá bị chặn, tích Không tính công thì được; người không xem được giá vẫn lưu", async () => {
  const r = await w(own, "set", { c: "mprod", id: "a", data: back() }); assert.equal(r.status, 422); assert.match(r.body.error, /A Đen: chưa có tiền công/);
  assert.equal((await w(own, "set", { c: "mprod", id: "a", data: { ...back(), nw: 1 } })).status, 200); assert.equal((await w(own, "set", { c: "mprod", id: "b", data: { ...back({ wage: 10 }), wage: 50 } })).status, 200);
  const k = await w(may, "set", { c: "mprod", id: "c", data: back() }); assert.equal(k.status, 200, JSON.stringify(k.body));
});
test("mua NVL thiếu giá bị chặn; sửa giá mua thì phiếu đã dùng đổi theo trong cùng lần ghi", async () => {
  const b = raw("matmv").b; assert.equal((await w(own, "set", { c: "matmv", id: "x", data: { ...b, lines: [{ mat: "CHI", qty: 1, price: 0 }] } })).status, 422);
  await setPin(s.base, own, "2468"); const tk = await ticket(s.base, own, "2468");
  const r = await w(own, "set", { c: "matmv", id: "b", data: { ...b, lines: [{ mat: "CHI", qty: 100, price: 30 }] }, act: { tk } }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.equal(raw("matmv").u.lines[0].price, 30);
});
