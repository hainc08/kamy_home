// Mọi nhóm HTML_FIXES phải khớp khi áp lần lượt: nhóm lệch bị server bỏ qua cả nhóm, tính năng mất mà không báo.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("mọi chuỗi của mọi nhóm khớp đúng một lần, theo đúng thứ tự áp", () => {
  const rd = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n"), s = rd("local/server.mjs"), a = s.indexOf("const HTML_FIXES = {"), z = s.indexOf("\n};", a);
  const F = new Function(s.slice(a, z + 3) + "\nreturn HTML_FIXES")(), bad = []; let h = rd("index.html");
  assert.ok(Object.keys(F).length > 90);
  for (const [k, P] of Object.entries(F)) for (const [x, y] of P) { const n = h.split(x).length - 1; if (n === 1) h = h.replace(x, () => y); else bad.push(`${k}: ${n} lần: ${x.slice(0, 100)}`); }
  assert.deepEqual(bad, []);
});
