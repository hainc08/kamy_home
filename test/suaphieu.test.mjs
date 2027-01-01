// Câu báo thay đổi trước khi lưu bản sửa phiếu (CR-107)
import { test } from "node:test";
import assert from "node:assert/strict";
import { spCau, spDong, spKho, spDoiMa } from "../local/suaphieu.mjs";
const l = (size, qty, unit = 500000, code = "AO-01", color = "Đen") => ({ code, color, size, qty, unit });
const cau = (a, b, o = {}, c) => spCau({ dong: spDong(a, b), kho: spKho(a, b, -1, -1), ...o }, c);

test("giảm số lượng đơn bán: nói số, nợ, kho trong một câu", () => {
  assert.equal(cau([l("S", 10)], [l("S", 8)], { no: [{ ten: "khách Lan", d: -1000000 }] }), "AO-01 Đen S 10 → 8 cái: khách Lan bớt nợ 1.000.000 đ, kho AO-01 Đen S +2.");
});
test("không bù kho: kho giữ nguyên, ghi hao hụt hoặc thừa", () => {
  assert.match(cau([l("S", 10)], [l("S", 8)], {}, "a"), /kho giữ nguyên, ghi hao hụt 2 cái\.$/);
  assert.match(cau([l("S", 5)], [l("S", 8)], {}, "a"), /ghi thừa 3 cái\.$/);
});
test("chỉ đổi giá: gộp các size của một mã, kho không đổi", () => {
  assert.equal(cau([l("S", 1), l("M", 1)], [l("S", 1, 450000), l("M", 1, 450000)]), "AO-01 giá 500.000 → 450.000 đ: kho không đổi.");
});
test("chỉ đổi tiền trả; không đổi gì", () => {
  assert.equal(cau([l("S", 1)], [l("S", 1)], { tra: [0, 200000], chuTra: "khách đã trả" }), "Khách đã trả 0 → 200.000 đ, kho không đổi.");
  assert.equal(cau([l("S", 1)], [l("S", 1)]), "Không đổi số lượng, tiền và kho.");
});
test("đổi sang mã khác: kho mã cũ cộng, mã mới trừ, bắt buộc bù", () => {
  const a = [l("S", 2)], b = [l("S", 2, 500000, "B02")];
  assert.match(cau(a, b), /kho AO-01 Đen S \+2, B02 Đen S −2\.$/); assert.equal(spDoiMa(a, b), true); assert.equal(spDoiMa(a, [l("S", 1)]), false);
});
test("phiếu dài thì rút gọn", () => { const L = [1, 2, 3, 4, 5, 6].map((i) => l("S" + i, i)); assert.match(cau(L, L.map((x) => ({ ...x, qty: x.qty + 1 }))), /; 2 dòng khác: kho AO-01 −6\.$/); });
