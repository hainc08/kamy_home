// CR-007: tổng thực tế một mã (kho chính, chi nhánh, đang chuyển, đang làm) và Chờ cắt để riêng.
import { test } from "node:test";
import assert from "node:assert/strict";
import { tongOf, tongLine } from "../local/tong.mjs";

const base = () => ({
  code: "A01",
  main: 40,
  brs: [{ id: "b1", name: "Chi nhánh A", n: 15 }, { id: "b2", name: "Chi nhánh B", n: 10 }],
  tr: 10,
  MH: { CUT: { A01: { Đỏ: 30, Xanh: 20 } }, u1: { A01: { Đỏ: 100 } }, u2: { A01: { Xanh: 80 } }, LOSS: { A01: { Đỏ: 5 } } },
  MU: { u1: { name: "Nhà may Hòa", stage: "may" }, u2: { name: "Giặt Minh", stage: "giat" } },
  SORD: ["cat", "theu", "may", "giat", "ht"],
  CO: [
    { id: "c1", status: "open", at: 3, lines: [{ code: "A01", color: "Đỏ", qty: 70 }, { code: "A01", color: "Xanh", qty: 50 }, { code: "B02", color: "Đỏ", qty: 9 }] },
    { id: "c2", status: "deleted", at: 4, lines: [{ code: "A01", color: "Đỏ", qty: 999 }] },
    { id: "c3", status: "done", at: 1, doneAt: 10, mdoc: "m3", lines: [{ code: "A01", color: "Đỏ", qty: 120 }] },
    { id: "c4", status: "done", at: 2, doneAt: 20, mdoc: "m4", lines: [{ code: "A01", color: "Xanh", qty: 40 }] },
  ],
  cutOf: (id) => ({ m3: { Đỏ: 118 }, m4: { Xanh: 38 } })[id] || {},
  jobs: { c1: { toName: "Lan", st: "doing" } },
});

test("Tổng thực tế = kho chính + chi nhánh + đang chuyển + đang làm; Chờ cắt không cộng", () => {
  const t = tongOf(base());
  assert.equal(t.cut, 50);
  assert.equal(t.wip, 50 + 100 + 80);
  assert.equal(t.brT, 25);
  assert.equal(t.total, 40 + 25 + 10 + 230);
  assert.equal(t.wait, 120);
  assert.deepEqual(t.stages.map((s) => [s.name, s.q]), [["Nhà may Hòa", 100], ["Giặt Minh", 80]]);
});

test("Phiếu cắt đã xóa, hàng hao hụt không tính", () => {
  const t = tongOf(base());
  assert.equal(t.waitRows.length, 1);
  assert.equal(t.waitRows[0].id, "c1");
  assert.ok(!t.stages.some((s) => s.u === "LOSS"));
});

test("Chờ cắt ghi số trên phiếu, người cắt, tình trạng", () => {
  const [w] = tongOf(base()).waitRows;
  assert.deepEqual([w.q, w.who, w.st], [120, "Lan", "đang cắt"]);
  const b = base(); b.jobs = {};
  assert.equal(tongOf(b).waitRows[0].st, "chưa làm");
});

test("Đã cắt chưa giao chia cho phiếu cắt mới nhất trước, ghi số trên phiếu và số đã cắt", () => {
  const t = tongOf(base());
  assert.deepEqual(t.cutRows.map((r) => [r.id, r.q, r.cut, r.left]), [["c4", 40, 38, 20], ["c3", 120, 118, 30]]);
  const b = base(); b.MH.CUT.A01 = { Đỏ: 10 };
  assert.deepEqual(tongOf(b).cutRows.map((r) => [r.id, r.left]), [["c3", 10]]);
});

test("Bảng theo màu cộng đúng bằng Đang làm, Chờ cắt tách riêng", () => {
  const t = tongOf(base());
  const wip = t.colors.filter((r) => r.kind !== "wait").reduce((a, r) => a + r.q, 0);
  assert.equal(wip, t.wip);
  assert.equal(t.colors.filter((r) => r.kind === "wait").reduce((a, r) => a + r.q, 0), t.wait);
});

test("Số âm do ghi phiếu sai vẫn hiện, không giấu", () => {
  const b = base(); b.MH.u1.A01 = { Đỏ: -3 };
  const t = tongOf(b);
  assert.equal(t.stages.find((s) => s.u === "u1").q, -3);
  assert.equal(t.wip, 50 - 3 + 80);
});

test("Nhân viên chi nhánh chỉ thấy kho chính và chi nhánh mình", () => {
  const t = tongOf({ ...base(), only: "b2" });
  assert.deepEqual(t.brs.map((b) => b.id), ["b2"]);
  assert.equal(t.brT, 10);
});

test("Dòng gọn: khâu bằng 0 thì ẩn, có nhắc hàng đã cắt chưa giao", () => {
  assert.equal(tongLine(tongOf(base())).text, "Kho 40 · Chi nhánh 25 · Đang chuyển 10 · Đang làm 230 · Chờ cắt 120 · Tổng thực tế 305");
  assert.equal(tongLine(tongOf(base())).warn, 50);
  const b = { ...base(), brs: [], tr: 0, MH: {}, CO: [] };
  assert.equal(tongLine(tongOf(b)).text, "");
});

test("Hàng đang giao khách (CR-012) là một khâu riêng, cộng vào Tổng thực tế; bằng 0 thì ẩn", () => {
  const t = tongOf({ ...base(), dg: 8 });
  assert.equal(t.total, tongOf(base()).total + 8);
  assert.equal(tongLine(t).text, "Kho 40 · Chi nhánh 25 · Đang chuyển 10 · Đang giao khách 8 · Đang làm 230 · Chờ cắt 120 · Tổng thực tế 313");
  assert.ok(!("dg" in tongOf(base())));
});

test("Mã không có trong sản xuất: không có dòng nào", () => {
  const t = tongOf({ ...base(), code: "Z9" });
  assert.equal(t.wip + t.wait, 0);
  assert.deepEqual(t.colors, []);
});
