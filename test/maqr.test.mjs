import test from "node:test";
import assert from "node:assert/strict";
import { nganHang, maHang } from "../local/maqr.mjs";
import { taoQr } from "./ma-qr-gia.mjs";
import fs from "node:fs";
// Chuỗi mẫu trong tài liệu VietQR của NAPAS, kể cả số kiểm ở cuối
const MAU = "00020101021138570010A00000072701270006970403011300110123456780208QRIBFTTA53037045802VN63049E6F";
test("QR ngân hàng: đọc ngân hàng, số tài khoản; sai một ký tự thì báo hỏng, không trả số tài khoản", () => {
  assert.deepEqual(nganHang(MAU), { nh: "Sacombank", bin: "970403", stk: "0011012345678", tien: 0, nd: "", ten: "" });
  assert.deepEqual(Object.keys(nganHang(MAU.replace("0011012345678", "0011012345679"))), ["loi"]); assert.deepEqual(Object.keys(nganHang(MAU.slice(0, 60))), ["loi"]);
  assert.equal(nganHang("AO-01"), null); assert.equal(nganHang(""), null);
});
test("mã hàng: cả chuỗi, trong đường link, trong dòng chữ; không nhận nhầm mã nằm trong mã khác", () => {
  const C = ["AO-01", "8506", "AO-01-B", "QJ", "Áo thun"];
  assert.equal(maHang(" ao-01 ", C), "AO-01"); assert.equal(maHang("https://shop.vn/p?ma=8506&s=M", C), "8506"); assert.equal(maHang("Mã AO-01-B màu Đen", C), "AO-01-B"); assert.equal(maHang("%C3%81o%20thun", C), "Áo thun");
  assert.equal(maHang("98506", C), ""); assert.equal(maHang("AO-01-C", C), ""); assert.equal(maHang("hello QJ", C), ""); assert.equal(maHang("QJ", C), "QJ");
});
test("thư viện jsQR đi kèm đọc đúng mã, có chữ tiếng Việt", () => {
  const m = { exports: {} }; new Function("module", "exports", fs.readFileSync(new URL("../local/thuvien/jsqr.js", import.meta.url), "utf8"))(m, m.exports);
  for (const s of ["AO-01", "Mã 8506 màu Đen", MAU]) { const Q = taoQr(s), k = 5, w = (41 + 8) * k, a = new Uint8ClampedArray(w * w * 4).fill(255); for (let y = 0; y < 41 * k; y++) for (let x = 0; x < 41 * k; x++) if (Q[(y / k) | 0][(x / k) | 0] === "1") { const i = ((y + 4 * k) * w + x + 4 * k) * 4; a[i] = a[i + 1] = a[i + 2] = 0; } assert.equal((m.exports.default || m.exports)(a, w, w)?.data, s); }
});
