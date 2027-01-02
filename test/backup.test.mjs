// Sao lưu tự động (NFR-06).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, tmpDir, startServer } from "./helpers.mjs";
import { writeBackup, pruneBackups } from "../local/backup.mjs";

const IMPORT = path.join(ROOT, "local", "import-json.mjs");
const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

test("sao lưu rồi nạp lại ra đúng dữ liệu", () => {
  const dir = tmpDir(), dir2 = tmpDir();
  const f = writeBackup(dir, { products: { A: { code: "A" } }, moves: { m1: { type: "in" } } }, Date.UTC(2026, 11, 18, 19, 0));
  assert.match(path.basename(f), /^kamyhome-20261219-0200\.json\.gz$/); // 19:00 UTC = 02:00 hôm sau giờ VN
  execFileSync(process.execPath, [IMPORT, f], { env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir2 } });
  assert.deepEqual(Object.keys(readJson(path.join(dir2, "db/products.json"))), ["A"]);
  assert.deepEqual(readJson(path.join(dir2, "db/moves.json")), { m1: { type: "in" } });
});

test("bỏ bản sao lưu quá 30 ngày, giữ bản còn hạn", () => {
  const dir = tmpDir();
  const names = [];
  for (let d = 1; d <= 16; d++) {
    const n = `kamyhome-202612${String(d).padStart(2, "0")}-0200.json.gz`;
    fs.writeFileSync(path.join(dir, n), "x");
    names.push(n);
  }
  fs.writeFileSync(path.join(dir, "ghi-chu.txt"), "không phải bản sao lưu");
  const removed = pruneBackups(dir, Date.UTC(2027, 0, 1)).map((f) => path.basename(f)).sort();
  assert.deepEqual(removed, names.slice(0, 2));
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith(".json.gz")).length, 14);
  assert.ok(fs.existsSync(path.join(dir, "ghi-chu.txt")));
});

test("server khởi động mà chưa có bản sao lưu thì sao lưu ngay", async () => {
  const s = await startServer({ env: { KAMY_AUTH: "none" } });
  try {
    const bdir = path.join(s.dir, "backups");
    for (let i = 0; i < 30 && !(fs.existsSync(bdir) && fs.readdirSync(bdir).length); i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal(fs.readdirSync(bdir).filter((f) => /^kamyhome-\d{8}-\d{4}\.json\.gz$/.test(f)).length, 1);
  } finally { await s.stop(); }
});

test("lịch sao lưu: lần tới đúng 02:00 giờ Việt Nam", async () => {
  const { msUntilNext2am } = await import("../local/backup.mjs");
  assert.equal(msUntilNext2am(Date.UTC(2026, 11, 18, 18, 0)), 3600 * 1000);        // 01:00 VN → 1 giờ
  assert.equal(msUntilNext2am(Date.UTC(2026, 11, 18, 19, 0)), 24 * 3600 * 1000);   // đúng 02:00 → hôm sau
  assert.equal(msUntilNext2am(Date.UTC(2026, 11, 18, 3, 0)), 16 * 3600 * 1000);    // 10:00 VN → 16 giờ
});

test("bản sao lưu của server giữ secure, không chứa mật mã thao tác (CR-005 quy tắc 11)", () => {
  const dir = tmpDir(), dir2 = tmpDir();
  const f = writeBackup(dir, { products: { A: { code: "A" } }, pin: { main: { hash: "h" } }, secure: { owner: { hash: "s" } } }, Date.now());
  const out = execFileSync(process.execPath, [IMPORT, f], { env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir2 }, encoding: "utf8" });
  assert.equal(fs.existsSync(path.join(dir2, "db/pin.json")), false);
  assert.deepEqual(readJson(path.join(dir2, "db/secure.json")), { owner: { hash: "s" } });
  assert.doesNotMatch(out, /Bỏ nhóm/);
});
