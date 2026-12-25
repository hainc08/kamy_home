import { test } from "node:test";
import assert from "node:assert/strict";
import { codeBad, codeFix } from "../local/dupcheck.mjs";
import { okName } from "../local/store.mjs";
test("codeBad khớp luật tên bản ghi của server, chỉ đúng ký tự sai", () => {
  for (const c of ["A01", "VAI.A", "VAI+1", "A_B-C", "VAI ĐỎ", "A/B", "A:B", "V%1", "VẢI(1)", ".", "..", "constructor"]) assert.equal(!codeBad(c), okName(c), c);
  assert.match(codeBad("VAI ĐỎ"), /khoảng trắng {2}Đ {2}Ỏ\./); assert.match(codeBad("A,1"), /: ,\./); assert.match(codeBad("A".repeat(41)), /dài quá 40/);
});
test("codeFix cho mã dùng được", () => { assert.deepEqual(["VẢI ĐỎ", "A/B", " Áo (1) ", "///"].map(codeFix), ["VAI-DO", "A-B", "Ao-1", ""]); });
