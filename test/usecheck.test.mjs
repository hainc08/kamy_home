// Xóa được khi chưa phát sinh (CR-029): còn tồn, còn phiếu đang hiệu lực dùng tới thì không xóa
import { test } from "node:test";
import assert from "node:assert/strict";
import { usedBy } from "../local/usecheck.mjs";

const db = () => ({
  mats: { CHI: { code: "CHI", unit: "cuộn", stock: 12 }, KHUY: { code: "KHUY", unit: "cái", stock: 0 }, V1: { code: "V1", fab: true, unit: "m", stock: 0 } },
  matmv: { b1: { type: "buy", supId: "s1", lines: [{ mat: "V1", qty: 5 }] }, b2: { type: "buy", supId: "s1", status: "deleted", lines: [{ mat: "KHUY", qty: 3 }] } },
  msup: { s1: { name: "NCC Vải" }, s2: { name: "NCC mới" } },
  munits: { m1: { stage: "may", name: "Xưởng may" }, m2: { stage: "may", name: "Xưởng mới" } },
  mprod: { p1: { op: "in", stage: "may", from: "CUT", lines: [{ code: "AO", color: "Đen", qty: 5, to: "m1" }] } },
  partners: { k1: { kind: "customer", name: "Lan" }, k2: { kind: "customer", name: "Mai" } },
  moves: { o1: { type: "out", partner: "k1", lines: [{ code: "AO", color: "Đen", size: "S", qty: 1 }] }, o2: { type: "out", partner: "k2", status: "deleted", lines: [{ code: "QUAN", qty: 1 }] } },
  products: { AO: { code: "AO", stock: { Đen__S: 0 } }, QUAN: { code: "QUAN", stock: {} }, MOI: { code: "MOI", stock: { Đen__S: 2 } } },
});

test("CR-029: NVL còn tồn không xóa được, báo số tồn", () => assert.deepEqual(usedBy(db(), "mats", "CHI"), ["Còn tồn 12 cuộn"]));
test("CR-029: NVL tồn 0, chỉ có phiếu mua đã xóa thì xóa được", () => assert.deepEqual(usedBy(db(), "mats", "KHUY"), []));
test("CR-029: vải tồn 0 nhưng còn phiếu mua đang hiệu lực thì không xóa", () => assert.match(usedBy(db(), "mats", "V1").join(), /1 phiếu NVL, vải/));
test("CR-029: NCC còn phiếu mua thì không xóa, NCC mới thì xóa được", () => { assert.match(usedBy(db(), "msup", "s1").join(), /1 phiếu NVL, vải/); assert.deepEqual(usedBy(db(), "msup", "s2"), []); });
test("CR-029: xưởng có phiếu sản xuất hiệu lực thì không xóa, xưởng mới thì được", () => { assert.match(usedBy(db(), "munits", "m1").join(), /1 phiếu sản xuất/); assert.deepEqual(usedBy(db(), "munits", "m2"), []); });
test("CR-029: khách có phiếu thì không xóa, khách chỉ có phiếu đã hủy thì được", () => { assert.match(usedBy(db(), "partners", "k1").join(), /1 phiếu kho/); assert.deepEqual(usedBy(db(), "partners", "k2"), []); });
test("CR-029: mã hàng có phiếu giữ như CR-016; tạo nhầm chưa có phiếu thì xóa được; còn hàng thì không", () => {
  assert.match(usedBy(db(), "products", "AO").join(), /phiếu kho/); assert.match(usedBy(db(), "products", "AO").join(), /phiếu sản xuất/);
  assert.deepEqual(usedBy(db(), "products", "QUAN"), []);
  assert.deepEqual(usedBy(db(), "products", "MOI"), ["Còn tồn 2"]);
});
test("CR-029: nhóm không có luật thì không chặn", () => assert.deepEqual(usedBy(db(), "capital", "x"), []));
test("CR-029 (soát): còn nợ đầu kỳ thì không xóa khách, NCC, xưởng", () => {
  const d = db(); d.partners.k3 = { kind: "customer", name: "Hà", nd: 500000 }; d.msup.s3 = { name: "NCC cũ", nd: -20000 }; d.munits.m3 = { stage: "may", name: "Xưởng cũ", nd: 70000 };
  for (const [c, id] of [["partners", "k3"], ["msup", "s3"], ["munits", "m3"]]) assert.match(usedBy(d, c, id).join(), /nợ đầu kỳ/, c);
});
test("CR-029 (soát): phiếu chuyển hàng đã hủy không tính là đang dùng", () => {
  const d = db(); d.products.CH = { code: "CH", stock: {} }; d.transfers = { t1: { st: "cancel", br: "b1", lines: [{ code: "CH", qty: 1 }] } };
  assert.deepEqual(usedBy(d, "products", "CH"), []);
  d.transfers.t1.st = "wait_br"; assert.match(usedBy(d, "products", "CH").join(), /phiếu chuyển hàng/);
});
test("đơn vị vận chuyển còn khoản phí, phiếu trỏ tới thì không xóa (CR-014 B)", () => {
  const db = { carriers: { v1: { name: "Xe Tùng" }, v2: { name: "Xe Hải" } }, capital: { c1: { kind: "exp", car: "v1", amount: 5 } }, ships: { s1: { car: "v1" } } };
  assert.match(usedBy(db, "carriers", "v1").join(";"), /khoản phí vận chuyển.*phiếu giao/);
  assert.deepEqual(usedBy(db, "carriers", "v2"), []);
});
