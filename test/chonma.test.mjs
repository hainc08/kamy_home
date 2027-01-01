// CR-118: gõ vài ký tự ra mã vải, NVL đã có (local/chonma.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { cmTim } from "../local/chonma.mjs";

const M = [["VAI01", "Kaki thun"], ["VAI02", "Lụa satin"], ["VAI10", "Bò 12oz"], ["CUC-15", "Cúc đồng 15mm"], ["CHI01", "Chỉ may trắng"], ["KH20", "Khóa kéo đen"]].map(([code, name]) => ({ id: code, code, name }));
const ra = (q) => cmTim(M, q).map((x) => x.code);

test("chưa gõ gì: trả đủ danh sách theo mã", () => assert.deepEqual(ra(" "), ["CHI01", "CUC-15", "KH20", "VAI01", "VAI02", "VAI10"]));
test("gõ vài ký tự của mã, không cần đủ, không cần dấu gạch", () => { assert.deepEqual(ra("vai"), ["VAI01", "VAI02", "VAI10"]); assert.deepEqual(ra("cuc1"), ["CUC-15"]); assert.deepEqual(ra("10"), ["VAI10"]); });
test("đúng cả mã thì đứng đầu, không kèm mã chỉ gần giống", () => assert.deepEqual(ra("VAI01"), ["VAI01"]));
test("tên không dấu, đảo thứ tự từ", () => { assert.deepEqual(ra("lua"), ["VAI02"]); assert.deepEqual(ra("trang chi"), ["CHI01"]); assert.deepEqual(ra("khoa den"), ["KH20"]); assert.deepEqual(ra("Đồng"), ["CUC-15"]); });
test("gõ sai một ký tự hoặc thiếu ký tự giữa vẫn ra mã gần giống", () => { assert.deepEqual(ra("kaky"), ["VAI01"]); assert.deepEqual(ra("vi10"), ["VAI10"]); assert.deepEqual(ra("sattin"), ["VAI02"]); });
test("không liên quan thì không ra gì", () => assert.deepEqual(ra("xyzq"), []));
test("giới hạn số dòng; mã thiếu tên không lỗi", () => { assert.equal(cmTim(M, "", 2).length, 2); assert.equal(cmTim([{ id: "a", code: "A1" }], "a1").length, 1); });
