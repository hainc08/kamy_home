import { test } from "node:test";
import assert from "node:assert/strict";
import { codeKey, nameKey, codeTaken, nameTaken, namesLike, suggestNames, dupBlock } from "../local/dupcheck.mjs";

const db = {
  products: { A01: { code: "A01", name: "Áo thun", createdAt: 1 } }, mats: { V1: { code: "V1", name: "Vải", fab: true, at: 1 } },
  partners: { h1: { kind: "customer", name: "Chị Hoa", phone: "0912345678" }, h2: { kind: "customer", name: "chị hoà", branch: "b1" }, s1: { kind: "supplier", name: "Minh Phát" }, x: { kind: "customer", name: "Cũ", status: "deleted" } },
  msup: { m1: { name: "Vải Tân", fab: true } }, munits: { u1: { stage: "may", name: "Hoa" } },
};
test("so mã và tên", () => {
  assert.equal(codeKey(" a01 "), codeKey("A01"));
  assert.equal(new Set(["Chị Hoa", "chị hoà", " CHI  HOA ", "chị hoa"].map(nameKey)).size, 1); assert.equal(nameKey("Đức"), "duc"); assert.notEqual(nameKey("Hoa"), nameKey("Hoan"));
  assert.deepEqual(codeTaken(db, "products", "a01"), { id: "A01", name: "Áo thun" }); assert.equal(codeTaken(db, "products", "a01", "A01"), null); assert.equal(codeTaken(db, "mats", "A01"), null);
});
test("cùng loại mới là trùng", () => {
  assert.equal(nameTaken(db, "partners", { kind: "supplier", name: "Chị Hoa" }), null);
  assert.deepEqual(nameTaken(db, "msup", { name: "minh  phat" }), { c: "partners", id: "s1" }); assert.deepEqual(nameTaken(db, "partners", { kind: "supplier", name: "vai tan" }), { c: "msup", id: "m1" });
  assert.equal(nameTaken(db, "munits", { stage: "giat", name: "Hoa" }), null); assert.ok(nameTaken(db, "munits", { stage: "may", name: "hoa" })); assert.equal(nameTaken(db, "partners", { kind: "customer", name: "Cũ" }), null);
  assert.equal(namesLike(db, "partners", { kind: "customer", name: "Chị Hoa" }).length, 2);
});
test("gợi ý tên khác", () => {
  assert.deepEqual(suggestNames(db, "partners", { kind: "customer", name: "Chị Hoa" }, { phone: "0987 650 912", place: "Quận 1" }), ["Chị Hoa 0912", "Chị Hoa Quận 1"]);
  assert.deepEqual(suggestNames(db, "partners", { kind: "customer", name: "Chị Hoa" }), ["Chị Hoa 2", "Chị Hoa 3"]);
});
test("lần ghi nào bị chặn", () => {
  const P = db.products.A01, H = db.partners.h2;
  assert.match(dupBlock(db, "set", "products", "A01", P, { code: "A01", createdAt: 9 }), /Mã A01 đã có \(Áo thun\)/); assert.match(dupBlock(db, "set", "products", "a01", undefined, { code: "a01", createdAt: 9 }), /Mã A01 đã có/);
  assert.equal(dupBlock(db, "set", "products", "A01", P, { ...P, name: "Khác" }), ""); assert.equal(dupBlock(db, "set", "products", "A02", undefined, { ...P, code: "A02" }, "A01"), ""); assert.equal(dupBlock(db, "update", "products", "A01", P, { ...P, stock: {} }), "");
  assert.match(dupBlock(db, "set", "mats", "V1", db.mats.V1, { code: "V1", at: 5 }), /Mã V1/);
  assert.equal(dupBlock(db, "update", "partners", "h2", H, { ...H, phone: "1" }), ""); assert.equal(dupBlock(db, "update", "partners", "h2", H, { ...H, name: "CHỊ HOA" }), ""); assert.match(dupBlock(db, "update", "partners", "s1", db.partners.s1, { kind: "supplier", name: "vải tân" }), /đã có, thêm ký tự/);
  assert.match(dupBlock(db, "set", "partners", "n", undefined, { kind: "customer", name: "chi hoa" }), /đã có/); assert.equal(dupBlock(db, "del", "partners", "h1", db.partners.h1), "");
});
test("đơn vị vận chuyển (CR-014 B): trùng tên với đơn vị khác thì chặn, trùng tên khách thì được", () => {
  const d = { ...db, carriers: { v1: { name: "Xe Tùng" }, v0: { name: "Xe Cũ", status: "deleted" } } };
  assert.match(dupBlock(d, "set", "carriers", "v2", undefined, { name: "xe  tung" }), /đã có/);
  assert.equal(dupBlock(d, "set", "carriers", "v2", undefined, { name: "Chị Hoa" }), "");
  assert.equal(dupBlock(d, "set", "carriers", "v2", undefined, { name: "Xe Cũ" }), "");
  assert.equal(dupBlock(d, "update", "carriers", "v1", d.carriers.v1, { name: "Xe Tùng", phone: "09" }), "");
  assert.equal(nameTaken(d, "partners", { kind: "customer", name: "Xe Tùng" }), null);
});
