// Luật trả lời của bot Zalo (CR-120): từng kết quả phải trùng bản Python, sinh bằng tools/bot-doi-chieu.py.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as L from "../local/botluat.mjs";

const DC = JSON.parse(fs.readFileSync(new URL("./bot-doi-chieu.json", import.meta.url), "utf8"));
const goi = {
  hang: (ten) => L[ten],
  TOOLS: () => L.TOOLS,
  loiNhac: (x) => L.loiNhac(x).replace(L.QUY_TAC_HOI_LAI, ""), // mục chỉ bản trong app có (CR-121)
  trongGio: (gio, ms) => L.trongGio(gio, new Date(ms)),
};
for (const ham of new Set(DC.map((x) => x.ham))) test(`${ham}: giống bản Python`, () => {
  const dong = DC.filter((x) => x.ham === ham); assert.ok(dong.length);
  for (const { vao, ra } of dong) assert.deepEqual((goi[ham] || L[ham])(...vao), ra, JSON.stringify(vao).slice(0, 300));
});

test("mép từ có dấu: chữ nằm giữa từ khác thì không tính", () => {
  assert.equal(L.baoLoiDuMa("mã 0301 bị ố"), true);
  assert.equal(L.baoLoiDuMa("mã 0301 số lượng nhiều"), false);
  assert.equal(L.baoLoiDuMa("mã 0301 có bị lỗi không"), false);
  assert.equal(L.coHua("Em sẽ báo lại anh/chị ạ".normalize("NFD")), true);
});
test("cắt tin dài không cắt đôi emoji, không quá 2000", () => {
  const P = L.catTin("a".repeat(1999) + "😀b");
  assert.ok(P.every((x) => x.length <= 2000 && x === x.toWellFormed?.() || x.length <= 2000 && !/[\uD800-\uDBFF]$/.test(x)));
  assert.equal(P.join(""), "a".repeat(1999) + "😀b");
});
test("ngày theo giờ Việt Nam, không theo giờ máy chủ", () => {
  assert.equal(L.ngayVN(new Date("2026-12-31T17:00:00Z")), "2027-01-01");
  assert.equal(L.ngayVN(new Date("2026-12-31T16:59:59Z")), "2026-12-31");
});
test("lời nhắc luôn kết bằng chốt an toàn khi app đã có cấu hình", () => {
  for (const { vao, ra } of DC.filter((x) => x.ham === "loiNhac" && x.vao[0].data)) assert.ok(L.loiNhac(vao[0]).endsWith(L.CHOT_AN_TOAN) && ra.endsWith(L.CHOT_AN_TOAN));
});
test("lời nhắc có mục hỏi lại khi khách hỏi chưa rõ (CR-121)", () => { assert.ok(L.loiNhac({ data: null, soDo: [], laNhom: true, homNay: "2027-01-01" }).includes(L.QUY_TAC_HOI_LAI)); });
test("kết quả có mã gần giống thì kèm lời dặn hỏi lại, không có thì như cũ", () => {
  const a = L.luuY({ items: [], them: false, gan: [{ ma: "7732", ten: "Quần" }] }); assert.deepEqual(a.gan, [{ ma: "7732", ten: "Quần" }]); assert.match(a.luu_y_gan, /hỏi lại/i); assert.ok(!("gan" in L.luuY({ items: [], them: false })));
});
