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
  put("products", { A: { code: "A", colors: ["Đen"], sizes: ["S"], stock: {} } }); put("moves", { cu: old, cu2: { ...old, lines: [L()] }, nin: { type: "in", reason: "", partner: "", note: "", lines: [L()], at: 5 } }); put("matmv", { mb: { type: "buy", lines: [{ mat: "X", qty: 1, price: 1000 }], paid: 1000, at: 5 } }); put("payments", { p1: { partner: "", amount: 500, method: "cash", dir: "in", move: "cu2", at: 5 } });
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
const VER = +fs.readFileSync(new URL("../local/server.mjs", import.meta.url), "utf8").match(/CLIENT_VER = (\d+)/)[1];
test("trang mở từ bản trước bị chặn ngay lần ghi đầu", async () => {
  assert.equal((await w("set", { c: "products", id: "B", data: {}, origin: "t", v: VER - 1 })).status, 409); assert.equal((await w("set", { c: "products", id: "B", data: {}, origin: "t", v: VER })).status, 200);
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
  assert.equal((await w("update", { c: "moves", id: "k1", data: { note: "sửa" } })).status, 200, "chỉ sửa ghi chú");
  const B = { br: "x", type: "out", partner: "", note: "", lines: [L({ unit: 50000 })], at: 8 };
  assert.equal((await w("set", { c: "bmoves", id: "b2", data: B })).status, 422, "chi nhánh");
  assert.equal((await w("set", { c: "bmoves", id: "b2", data: { ...B, paidNow: 50000 } })).status, 200);
});
test("CR-033 (soát): sửa phiếu thành khách lẻ thiếu tiền thì chặn; chỉ sửa ghi chú phiếu cũ thì không", async () => {
  const S = { type: "out", reason: "store", partner: "", note: "", lines: [L({ qty: 2, unit: 200000 })], at: 7, paidNow: 400000 };
  assert.equal((await set("e1", S)).status, 200);
  assert.equal((await set("e1", { ...S, paidNow: 0 })).status, 422, "sửa tiền trả về 0");
  assert.equal((await set("e1", { ...S, lines: [L({ qty: 3, unit: 200000 })] })).status, 422, "thêm hàng, không trả thêm");
  assert.equal((await set("e1", { ...S, lines: [L({ qty: 3, unit: 200000 })], paidNow: 600000 })).status, 200, "thêm hàng, trả đủ");
  assert.equal((await set("e2", { ...S, partner: "kh", paidNow: 0 })).status, 200);
  assert.equal((await set("e2", { ...S, partner: "", paidNow: 0 })).status, 422, "bỏ khách có tên");
  assert.equal((await set("cu2", { ...old, lines: [L()], note: "ghi chú", paidNow: 500 })).status, 200, "phiếu cũ thiếu từ trước, chỉ sửa ghi chú");
  assert.equal((await set("cu2", { ...old, lines: [L()], paidNow: 200 })).status, 422, "phiếu cũ đổi tiền trả mà vẫn thiếu");
  const B = { br: "x", type: "out", partner: "", note: "", lines: [L({ unit: 50000 })], at: 8, paidNow: 50000 };
  assert.equal((await w("set", { c: "bmoves", id: "b3", data: B })).status, 200);
  assert.equal((await w("update", { c: "bmoves", id: "b3", data: { lines: [L({ qty: 2, unit: 50000 })], paidNow: 50000 } })).status, 422, "chi nhánh thêm hàng, không trả thêm");
  assert.equal((await w("update", { c: "bmoves", id: "b3", data: { note: "x" } })).status, 200, "chi nhánh chỉ sửa ghi chú");
});
test("CR-021: nhập hàng, mua vải, NVL phải có nhà cung cấp; tồn đầu kỳ, từ hoàn thiện, phiếu cũ thì không", async () => {
  const I = { type: "in", reason: "", partner: "", note: "", lines: [L()], at: 7 }, B = { type: "buy", lines: [{ mat: "X", qty: 2, price: 1000 }], paid: 0, at: 7 };
  const r = await set("i1", I); assert.equal(r.status, 422, "nhập hàng không NCC"); assert.match(r.body.error, /Chưa chọn nhà cung cấp/);
  assert.equal((await set("i1", { ...I, partner: "ncc" })).status, 200, "có NCC");
  assert.equal((await set("i2", { ...I, reason: "init" })).status, 200, "tồn đầu kỳ");
  assert.equal((await set("i3", { ...I, reason: "prod" })).status, 200, "từ hoàn thiện về kho");
  assert.equal((await set("i1", { ...I })).status, 422, "bỏ NCC của phiếu đang có");
  assert.equal((await set("nin", { type: "in", reason: "", partner: "", note: "ghi chú mới", lines: [L({ qty: 2 })], at: 5 })).status, 200, "phiếu cũ thiếu NCC sửa phần khác");
  const m = (id, data) => w("set", { c: "matmv", id, data });
  assert.equal((await m("b1", B)).status, 422, "mua NVL không NCC");
  assert.equal((await m("b1", { ...B, fab: { total: 2000 } })).status, 422, "nhập vải không NCC");
  assert.equal((await m("b1", { ...B, supId: "s1", supplier: "Chợ" })).status, 200, "có NCC");
  assert.equal((await m("u1", { type: "use", lines: [{ mat: "X", qty: 1, price: 1000 }], at: 7 })).status, 200, "xuất dùng");
  assert.equal((await w("update", { c: "matmv", id: "mb", data: { note: "sửa" } })).status, 200, "phiếu mua cũ thiếu NCC sửa phần khác");
});
