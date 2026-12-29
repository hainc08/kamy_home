// Luật lần ghi nào cần mật mã và lý do (docs/superpowers/specs/2026-12-20-mat-ma-ly-do-lich-su-design.md).
import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { isRestore, needTicket, checkHash, makeGuard } from "../local/guard.mjs";

const row = (id, val) => ({ id, val });
// [mô tả, kind, bảng, id, bản cũ, bản sau khi trộn, cần vé]
const CASES = [
  ["bán hàng trừ tồn", "update", "products", "A", { price: 5, stock: { a: 3 } }, { price: 5, stock: { a: 2 }, updatedAt: 9 }, false],
  ["app tính lại giá vốn", "update", "products", "A", { cost: 1 }, { cost: 2, costLock: true, mrates: {}, cfab: 1, cdel: 1 }, false],
  ["nhập hàng tính lại giá vốn bình quân", "update", "products", "A", { cost: 1 }, { cost: 2, costPrev: { c0: 1, c1: 2 }, stock: {} }, false],
  ["sửa giá bán", "update", "products", "A", { price: 5, stock: {} }, { price: 6, stock: {} }, true],
  ["giao sang công đoạn đã ẩn thì thêm vào mã (CR-020)", "update", "products", "A", { stages: ["may"] }, { stages: ["may", "giat"] }, false],
  ["đổi tồn kèm giá", "update", "products", "A", { price: 5, stock: { a: 3 } }, { price: 6, stock: { a: 2 } }, true],
  ["lưu lại không đổi gì", "set", "products", "A", { price: 5 }, { price: 5 }, false],
  ["tạo mã mới", "set", "products", "A", undefined, { price: 5 }, false],
  ["xóa mã", "del", "products", "A", { price: 5 }, undefined, true],
  ["xóa bản không có", "del", "products", "A", undefined, undefined, false],
  ["kiểm kê", "set", "moves", "m", undefined, { type: "adj", lines: [] }, true],
  ["kiểm kê chi nhánh", "set", "bmoves", "m", undefined, { type: "badj" }, true],
  ["bán mới", "set", "moves", "m", undefined, { type: "out", lines: [] }, false],
  ["sửa phiếu bán", "set", "moves", "m", { type: "out", lines: [1] }, { type: "out", lines: [2] }, true],
  ["hủy phiếu bán", "del", "moves", "m", { type: "out" }, undefined, true],
  ["sửa thanh toán", "update", "payments", "p", { amount: 1 }, { amount: 2 }, true],
  ["xóa mềm", "update", "bmoves", "m", { type: "out" }, { type: "out", status: "deleted" }, true],
  ["khôi phục", "update", "bmoves", "m", { status: "deleted" }, { status: "" }, true],
  ["ghi phí chuyển hàng", "update", "bmoves", "m", { type: "out" }, { type: "out", fee: 5, feeM: "cash", feeCap: "c" }, false],
  ["báo đã cắt", "update", "cutords", "k", { status: "open", lines: [1] }, { status: "done", lines: [1], cut: [], mdoc: "x", doneAt: 1, doneBy: "u", doneByName: "n", hist: [1] }, false],
  ["mở lại phiếu đã cắt", "update", "cutords", "k", { status: "done" }, { status: "open" }, true],
  ["sửa phiếu cắt", "update", "cutords", "k", { status: "open", lines: [1] }, { status: "open", lines: [2] }, true],
  ["phiếu sắp hàng thành đơn", "update", "picks", "k", { status: "open" }, { status: "done", moveId: "m", doneAt: 1, doneBy: "u", doneByName: "n" }, false],
  ["trở hàng chia một phần", "update", "ships", "k", { status: "open" }, { status: "part", dist: {}, picks: ["a"], pkn: {} }, false],
  ["trở hàng chia nốt", "update", "ships", "k", { status: "part", dist: {} }, { status: "done", dist: { 0: 2 } }, false],
  ["sửa phiếu trở hàng", "update", "ships", "k", { status: "open", note: "" }, { status: "open", note: "x" }, true],
  ["trả khoản chi chưa trả", "update", "capital", "c", { paid: false, amount: 9 }, { paid: true, method: "cash", amount: 9, paidAt: 1, paidBy: "u", paidByName: "n" }, false],
  ["sửa khoản đã trả", "update", "capital", "c", { paid: true, method: "cash" }, { paid: true, method: "transfer" }, true],
  ["hủy lần trả", "update", "capital", "c", { paid: true, paidAt: 5, amount: 9 }, { paid: false, paidAt: null, amount: 9 }, true],
  ["trả kèm đổi số tiền", "update", "capital", "c", { paid: false, amount: 9 }, { paid: true, amount: 1 }, true],
  ["nhập vải đổi giá, tồn", "update", "mats", "v", { price: 1, stock: 1, name: "" }, { price: 2, lastPrice: 2, stock: 5, name: "Kate" }, false],
  ["NVL cũ chọn nơi giao lần đầu (CR-068)", "update", "mats", "v", { name: "Cúc" }, { name: "Cúc", nvMay: true, nvHt: false }, false],
  ["đổi nơi giao NVL (CR-068)", "update", "mats", "v", { name: "Cúc", nvMay: true, nvHt: false }, { name: "Cúc", nvMay: false, nvHt: true }, true],
  ["đổi tên vải", "update", "mats", "v", { name: "Kate" }, { name: "Kaki" }, true],
  ["trả tiền phiếu vải", "update", "matmv", "b", { paid: 0 }, { paid: 5, pays: [1] }, false],
  ["xóa khoản đã trả của phiếu vải", "update", "matmv", "b", { paid: 5, pays: [1] }, { paid: 0, pays: [] }, true],
  ["tăng số đã trả mà không có lần trả", "update", "matmv", "b", { paid: 5, pays: [1] }, { paid: 9, pays: [1] }, true],
  ["đổi lần trả cũ", "update", "matmv", "b", { paid: 5, pays: [1] }, { paid: 9, pays: [2, 3] }, true],
  ["đo cây vải lần đầu", "update", "matmv", "b", { fab: { q: 9, cols: [{ rl: [5, 4] }] } }, { fab: { q: 9, cols: [{ rl: [5, 4], ma: { 0: 4 } }] } }, false],
  ["đo thêm cây khác", "update", "matmv", "b", { fab: { cols: [{ ma: { 0: 4 } }] } }, { fab: { cols: [{ ma: { 0: 4, 1: 3 } }] } }, false],
  ["đo lại cây đã đo", "update", "matmv", "b", { fab: { cols: [{ ma: { 0: 4 } }] } }, { fab: { cols: [{ ma: { 0: 3 } }] } }, true],
  ["xóa cây trong phiếu vải", "update", "matmv", "b", { fab: { cols: [{ rl: [5] }] } }, { fab: {} }, true],
  ["kiểm kê vải", "set", "matmv", "k", undefined, { type: "use", fkk: { reason: "Mất" }, lines: [] }, true],
  ["xuất vải, NVL", "set", "matmv", "k", undefined, { type: "use", lines: [] }, false],
  ["tăng tiền công không khớp phần cộng thêm", "update", "mprod", "d", { wage: 10, xwage: 0 }, { wage: 900, xwage: 1 }, true],
  ["phiếu tự trừ NVL cập nhật giá", "update", "matmv", "b", { auto: true, lines: [1] }, { auto: true, lines: [2] }, false],
  ["sửa phiếu nhập vải", "update", "matmv", "b", { lines: [1] }, { lines: [2] }, true],
  ["cộng thêm công", "update", "mprod", "d", { wage: 10, xwage: 0 }, { wage: 15, xwage: 5 }, false],
  ["sửa tiền công", "update", "mprod", "d", { wage: 10 }, { wage: 15 }, true],
  ["bớt công qua xwage", "update", "mprod", "d", { wage: 15, xwage: 5 }, { wage: 10, xwage: 0 }, true],
  ["gán chi nhánh lần đầu", "update", "partners", "k", { name: "A" }, { name: "A", branch: "b1" }, false],
  ["chuyển chi nhánh khách", "update", "partners", "k", { branch: "b1" }, { branch: "b2" }, true],
  ["nợ đầu kỳ lần đầu", "update", "partners", "k", { name: "A" }, { name: "A", nd: 5, ndAt: 1, ndNote: "", ndBy: "u", ndByName: "n", ndUp: 1, ndH: [] }, false],
  ["sửa nợ đầu kỳ", "update", "munits", "k", { nd: 5 }, { nd: 6 }, true],
  ["đánh dấu NCC vải", "update", "msup", "s", { name: "A" }, { name: "A", fab: true }, false],
  ["gán nhân viên chi nhánh", "update", "branches", "b", { staff: [] }, { staff: ["u"], emails: [], hist: [1] }, false],
  ["đổi tên chi nhánh", "update", "branches", "b", { name: "A" }, { name: "B" }, true],
  ["thêm dòng đầu kỳ", "set", "settings", "openstock", { rows: [row("1", 5)] }, { rows: [row("1", 5), row("2", 1)], at: 2 }, false],
  ["bỏ dòng đầu kỳ", "set", "settings", "openstock", { rows: [row("1", 5)] }, { rows: [] }, true],
  ["sửa dòng quỹ đầu kỳ", "set", "settings", "fundopen", { rows: [row("1", 5)] }, { rows: [row("1", 6)] }, true],
  ["lưu cài đặt", "set", "settings", "app", { a: 1 }, { a: 2 }, false],
  ["xóa tin nhắn", "del", "chat", "c", { text: "a" }, undefined, false],
  ["xóa định mức", "del", "bom", "A", { mats: [] }, undefined, true],
  ["sửa định mức", "set", "bom", "A", { mats: [] }, { mats: [1] }, false],
  ["nhóm lạ bị sửa", "update", "abc", "x", { x: 1 }, { x: 2 }, true],
  ["nhóm lạ thêm mới", "set", "abc", "x", undefined, { x: 2 }, false],
];
for (const [name, kind, c, id, prev, next, want] of CASES)
  test(`${want ? "cần vé" : "không cần"}: ${name}`, () => assert.equal(needTicket(kind, c, id, prev, next, {}), want));

test("app tự dọn tiền công của phiếu đã mất; phiếu còn thì cần vé", () => {
  const y = { kind: "pen", prod: "d1" };
  assert.equal(needTicket("del", "mpay", "y", y, undefined, { mprod: { d1: {} } }), true);
  assert.equal(needTicket("del", "mpay", "y", y, undefined, { mprod: {} }), false);
  assert.equal(needTicket("del", "mpay", "y", { kind: "pay" }, undefined, {}), true);
});

const MIN = 60000;
const clock = () => { const c = { t: 1e12 }; return { c, g: makeGuard({ now: () => c.t }) }; };
test("vé: đúng phiên mới dùng được, hết hạn sau 60 phút", () => {
  const { c, g } = clock(), k = g.issue("s1", "u1", "  Sai giá ");
  assert.equal(g.take("s1", k), "Sai giá");
  assert.equal(g.take("s2", k), null);
  assert.equal(g.take("s1", "bịa"), null);
  assert.equal(g.take("s1", undefined), null);
  c.t += 59 * MIN; assert.equal(g.take("s1", k), "Sai giá");
  c.t += 2 * MIN; assert.equal(g.take("s1", k), null);
});
test("lý do rỗng, toàn dấu cách, quá 300 ký tự bị từ chối", () => {
  const { g } = clock();
  for (const r of ["", "   ", undefined, 5, {}, "a".repeat(301)]) assert.throws(() => g.issue("s", "u", r), String(r));
  assert.ok(g.issue("s", "u", "a".repeat(300)));
});
test("nhập đúng thì 5 phút không hỏi lại mật mã, chỉ phiên đó", () => {
  const { c, g } = clock();
  assert.equal(g.free("s1"), 0);
  g.passed("s1");
  assert.equal(g.free("s1"), 5 * MIN); assert.equal(g.free("s2"), 0);
  c.t += 5 * MIN; assert.equal(g.free("s1"), 0);
});
test("sai 5 lần khóa 5 phút theo tài khoản, hết hạn đếm lại từ đầu", () => {
  const { c, g } = clock();
  for (const left of [4, 3, 2, 1]) assert.deepEqual(g.fail("u1"), { left });
  assert.deepEqual(g.fail("u1"), { wait: 5 * MIN });
  assert.equal(g.locked("u1"), 5 * MIN); assert.equal(g.locked("u2"), 0);
  c.t += 5 * MIN; assert.equal(g.locked("u1"), 0);
  assert.deepEqual(g.fail("u1"), { left: 4 });
  g.reset("u1"); assert.deepEqual(g.fail("u1"), { left: 4 });
});
test("checkHash khớp cách băm của app (PBKDF2-SHA256, base64)", async () => {
  const salt = webcrypto.getRandomValues(new Uint8Array(16)), iter = 1000, pin = "4821";
  const k = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const hash = Buffer.from(await webcrypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, k, 256)).toString("base64");
  const d = { salt: Buffer.from(salt).toString("base64"), iter, hash };
  assert.equal(await checkHash(pin, d), true);
  assert.equal(await checkHash("4822", d), false);
  assert.equal(await checkHash(pin, {}), false);
  assert.equal(await checkHash(pin, null), false);
});

test("khôi phục bản ghi đã xóa hẳn cần vé, tạo mới trùng mã thì không", () => {
  const A = { code: "A", name: "Áo", colors: ["Đen"], createdAt: 5, updatedAt: 6 };
  const db = { logs: { l1: { kind: "move", data: { move: { id: "m1" }, pays: [{ id: "p1" }] } }, l2: { kind: "product", data: A }, l3: { kind: "capital", data: { id: "c1" } }, l4: { kind: "bom", title: "Định mức A", data: { mats: [1] } }, l5: { kind: "reset", data: null } } };
  const t = (c, id, d) => needTicket("set", c, id, undefined, d, db);
  assert.deepEqual([t("moves", "m1", {}), t("payments", "p1", {}), t("capital", "c1", {}), t("products", "A", { ...A, updatedAt: 9 }), t("bom", "A", { mats: [1] })], [true, true, true, true, true]);
  assert.deepEqual([t("moves", "m2", {}), t("products", "A", { ...A, createdAt: 99 }), t("bom", "A", { mats: [2] })], [false, false, false]);
});

test("tạo lại mã NVL trùng mã đã xóa không phải là khôi phục, trừ khi đúng nội dung cũ", () => {
  const old = { id: "VAI01", code: "VAI01", name: "Kate", price: 9 }, db = { logs: { l: { kind: "mat", data: old } } }, { id, ...d } = old;
  assert.equal(isRestore("mats", "VAI01", { code: "VAI01", name: "Đũi", price: 5 }, db), false);
  assert.equal(isRestore("mats", "VAI01", d, db), true);
});

test("tắt mật mã: chỉ tài khoản đó, tự bật lại sau 2 giờ, bật lại hoặc đổi mật mã thì hết ngay (CR-082)", () => {
  const { c, g } = clock();
  assert.equal(g.off("u1"), 0);
  g.setOff("u1"); assert.equal(g.off("u1"), 120 * MIN); assert.equal(g.off("u2"), 0);
  c.t += 119 * MIN; assert.equal(g.off("u1"), MIN); c.t += MIN; assert.equal(g.off("u1"), 0);
  g.setOff("u1"); g.setOn("u1"); assert.equal(g.off("u1"), 0);
  g.setOff("u1"); g.relock(); assert.equal(g.off("u1"), 0);
});
