// Server từ chối phiếu thiếu thông tin (CR-017)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call } from "./helpers.mjs";

const dir = tmpDir(), L = (o = {}) => ({ code: "A", color: "Đen", size: "S", qty: 1, unit: 1000, cost: 1, ...o });
const old = { type: "out", reason: "store", partner: "", note: "", lines: [L({ unit: 0 })], at: 5 }; // phiếu cũ, lưu từ trước khi có luật
let s;
const w = (p, b) => call(s.base, "", "/api/" + p, b), set = (id, data, o) => w("set", { c: "moves", id, data, ...o });
const raw = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  put("products", { A: { code: "A", colors: ["Đen"], sizes: ["S"], stock: {} } }); put("moves", { cu: old });
  put("logs", { l1: { kind: "move", at: 9, data: { move: { ...old, id: "huy" }, pays: [] } } });
  s = await startServer({ dir, env: { KAMY_AUTH: "none" } });
});
after(() => s?.stop());

test("tạo phiếu thiếu giá: 422, không có phiếu, không có dòng lịch sử", async () => {
  const r = await set("m1", { ...old, at: 6 }); assert.equal(r.status, 422); assert.match(r.body.error, /A Đen S: chưa có giá/);
  assert.equal((await w("set", { c: "bmoves", id: "b1", data: { br: "x", type: "out", lines: [L({ unit: 0 })] } })).status, 422);
  assert.equal(raw("moves").m1, undefined); assert.ok(!fs.existsSync(path.join(dir, "db", "audit.json")) || !Object.values(raw("audit")).some((x) => x.id === "m1"));
  assert.equal((await set("m1", { ...old, lines: [L()], paidNow: 1000 })).status, 200);
});
test("phiếu cũ giá 0: đổi ghi chú được, đổi dòng hàng thì phải có giá", async () => {
  const up = (data) => w("update", { c: "moves", id: "cu", data });
  assert.equal((await up({ note: "x" })).status, 200);
  // App ghi lại cả phiếu, giá vốn từng dòng tính lại: dòng hàng không đổi thì vẫn được (kho đã chạy trước khi ghi phiếu).
  assert.equal((await set("cu", { ...old, note: "y", partner: "k", lines: [L({ unit: 0, cost: 77 })] })).status, 200); assert.equal((await up({ lines: [L({ unit: 0, qty: 2 })] })).status, 422);
  assert.equal((await up({ reason: "other", note: "" })).status, 422); assert.equal((await up({ lines: [L({ qty: 2 })] })).status, 200);
});
test("khôi phục phiếu cũ, nạp sao lưu, đổi tên màu: không bị chặn", async () => {
  assert.equal((await set("huy", old)).status, 200); assert.equal((await set("sl", old, { bulk: true })).status, 200);
  assert.equal((await w("set", { c: "products", id: "A", data: { code: "A", colors: ["Đen tuyền"], sizes: ["S"], stock: {} }, ren: { from: "A", colors: { "Đen": "Đen tuyền" }, sizes: {} } })).status, 200);
  assert.equal(raw("moves").sl.lines[0].color, "Đen tuyền");
});
test("trang mở từ bản trước bị chặn ngay lần ghi đầu", async () => {
  assert.equal((await w("set", { c: "products", id: "B", data: {}, origin: "t", v: 6 })).status, 409); assert.equal((await w("set", { c: "products", id: "B", data: {}, origin: "t", v: 7 })).status, 200);
});
test("CR-033: phiếu bán khách lẻ mới phải trả đủ; có khách, xuất khác, sửa phiếu cũ không xét", async () => {
  const S = { type: "out", reason: "store", partner: "", note: "", lines: [L({ qty: 2, unit: 200000 })], at: 7 };
  const r = await set("k1", S); assert.equal(r.status, 422); assert.match(r.body.error, /Khách lẻ phải trả đủ 400\.000 đ/);
  assert.equal((await set("k1", { ...S, paidNow: 300000 })).status, 422, "trả thiếu");
  assert.equal((await set("k1", { ...S, paidNow: 500000 })).status, 422, "trả dư");
  assert.equal(raw("moves").k1, undefined);
  assert.equal((await set("k1", { ...S, paidNow: 400000 })).status, 200, "trả đủ");
  assert.equal((await set("k2", { ...S, partner: "kh" })).status, 200, "khách có tên bán nợ được");
  assert.equal((await set("k3", { ...S, reason: "other", note: "Tặng", lines: [L({ unit: 0 })] })).status, 200, "xuất khác");
  assert.equal((await w("update", { c: "moves", id: "k1", data: { note: "sửa", paidNow: 0 } })).status, 200, "sửa phiếu đã có");
  const B = { br: "x", type: "out", partner: "", note: "", lines: [L({ unit: 50000 })], at: 8 };
  assert.equal((await w("set", { c: "bmoves", id: "b2", data: B })).status, 422, "chi nhánh");
  assert.equal((await w("set", { c: "bmoves", id: "b2", data: { ...B, paidNow: 50000 } })).status, 200);
});
