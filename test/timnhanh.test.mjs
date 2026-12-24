// Tìm nhanh trong khung trò chuyện (CR-044)
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, find, slipNos } from "../local/timnhanh.mjs";

const E = [
  { k: "p|8506", name: "8506 Quần ống rộng", keys: ["8506", "Quần ống rộng"], code: true, hint: ["ma"] }, { k: "p|AO-01", name: "AO-01", keys: ["AO-01", "Áo sơ mi"], code: true, hint: ["ma"] },
  { k: "m|v4", name: "VAI04", keys: ["VAI04", "VAI04"], code: true, hint: ["vai"] }, { k: "m|v9", name: "F9166 Vải bò", keys: ["F9166", "Vải bò"], code: true, hint: ["vai"] },
  { k: "u|hoa", name: "Nhà may Hòa", keys: ["Nhà may Hòa"], hint: ["may"], all: true }, { k: "u|g", name: "Giặt Hòa", keys: ["Giặt Hòa"], hint: ["giat"], all: true },
  { k: "c|lan", name: "Lan", keys: ["Lan", "0901"], hint: ["khach"] }, { k: "c|la", name: "Lan Anh", keys: ["Lan Anh"], hint: ["khach"] }, { k: "c|mai", name: "Mai", keys: ["Mai"], hint: ["khach"] },
];
const F = [{ k: "f|luong", name: "Lương nhân viên", ph: ["lương nhân viên", "lương", "trả lương"] }, { k: "f|vai", name: "Vải", ph: ["vải"] }, { k: "f|bccat", name: "Báo cáo cắt vải", ph: ["vải thừa"] }, { k: "f|nhapvai", name: "Nhập vải", ph: ["nhập vải"] }, { k: "f|nvl", name: "Nguyên vật liệu", ph: ["nguyên vật liệu", "nvl"] }, { k: "f|no", name: "Công nợ", ph: ["công nợ"] }];
const ix = build(E, F), go = (t, ty = true) => { const r = find(ix, t, ty); return [r.ents.map((e) => e.k), r.feats.map((e) => e.k)]; };

test("ba ảnh mẫu của khách: Lương, Nvl, Vải", () => {
  assert.deepEqual(go("Lương"), [[], ["f|luong"]]); assert.deepEqual(go("Nvl"), [[], ["f|nvl"]]);
  const [e, f] = go("Vải"); assert.deepEqual([e.sort(), f], [["m|v4", "m|v9"], ["f|vai"]]);
});
test("gõ dở, không dấu, viết liền vẫn ra", () => {
  assert.deepEqual(go("luo")[1], ["f|luong"]); assert.deepEqual(go("85")[0], ["p|8506"]); assert.deepEqual(go("ao01")[0], ["p|AO-01"]);
  assert.deepEqual(go("khách l")[0], ["c|lan", "c|la"]); assert.deepEqual(go("l")[0], []);
  assert.deepEqual(go("hoa")[0].sort(), ["u|g", "u|hoa"]); assert.deepEqual(go("0901")[0], ["c|lan"]);
});
test("công nợ nhà may Hòa: đúng nhà may, không lẫn xưởng giặt cùng tên", () => {
  for (const t of ["công nợ nhà may Hòa", "xem cong no nha may hoa", "công nợ nhà may Hoà"]) { const r = find(ix, t, true); assert.deepEqual([r.ents.map((e) => e.k), r.debt], [["u|hoa"], true], t); }
});
test("câu dài trong tin nhắn: ra đủ mã và tên được nhắc", () => {
  assert.deepEqual(go("Kiểm tra công nợ nhà may Hòa với mã 8506 nhé, chị Lan Anh hỏi", false)[0].sort(), ["c|la", "p|8506", "u|hoa"]);
});
test("chữ thường trùng tên, trùng tính năng thì không ra nút sai", () => {
  assert.deepEqual(go("lần này mai em giao hàng", false), [[], []]); assert.deepEqual(go("số lượng 50 cái nhé", false), [[], []]);
  assert.deepEqual(go("so luong con it lam", false)[1], []); assert.deepEqual(go("giao cho Mai trước nhé", false)[0], ["c|mai"]);
});
test("cụm dài thắng cụm ngắn nằm bên trong", () => assert.deepEqual(go("nhập vải", false)[1], ["f|nhapvai"]));
test("tin đã gửi: đã có nút của đúng người thì không thêm nút màn chung", () => { assert.deepEqual(go("xem công nợ Lan Anh nhé", false), [["c|la"], []]); assert.deepEqual(go("xem công nợ", false)[1], ["f|no"]); });
test("chữ rỗng, ký tự lạ không lỗi", () => { for (const t of ["", "   ", "???", null, "😀", "a"]) assert.doesNotThrow(() => go(t)); assert.deepEqual(go("???"), [[], []]); });
test("số phiếu trong câu", () => { assert.deepEqual(slipNos("mở đơn 12 và #7, phiếu số 3"), [12, 7, 3]); assert.deepEqual(slipNos("bán 12 cái"), []); });
