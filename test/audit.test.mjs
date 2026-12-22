// Lịch sử thay đổi khi dùng lâu dài: xem được phần cũ, thấy đúng giá/tồn đầu kỳ đã đổi, không phình sao lưu và khôi phục.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { ROOT, startServer, tmpDir } from "./helpers.mjs";

const IMPORT = path.join(ROOT, "local", "import-json.mjs");
let s;
before(async () => { s = await startServer({ env: { KAMY_AUTH: "none" } }); });
after(async () => { await s?.stop(); });

const post = async (p, b) => { const r = await fetch(s.base + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); assert.equal(r.status, 200); };
const list = async (q = "") => (await fetch(s.base + "/api/audit?" + q)).json();


test("đổi giá một dòng trong phiếu dài: lịch sử giữ đúng dòng đó, giá cũ → giá mới", async () => {
  const lines = Array.from({ length: 12 }, (_, i) => ({ code: "A01", color: "Đen", size: "S" + i, qty: 2, unit: 120000, cost: 70000 }));
  await post("/api/set", { c: "moves", id: "gia1", data: { type: "out", partner: "k", lines, paidNow: 12 * 2 * 120000 } });
  await post("/api/update", { c: "moves", id: "gia1", data: { lines: lines.map((l, i) => (i === 11 ? { ...l, unit: 1000 } : l)) } });
  const e = (await list()).items.find((x) => x.c === "moves" && x.op === "edit");
  assert.equal(e.ch.length, 1, "chỉ ghi dòng đã đổi");
  const [p, a, b] = e.ch[0];
  assert.equal(p, "lines.A01 Đen S11");
  assert.equal(JSON.parse(a).unit, 120000);
  assert.equal(JSON.parse(b).unit, 1000);
});

test("bỏ một dòng giữa phiếu: chỉ ghi dòng bị bỏ, dòng sau không bị tính là đổi", async () => {
  const L = ["S", "M", "L"].map((size) => ({ code: "B01", color: "Đỏ", size, qty: 1, unit: 5 }));
  await post("/api/set", { c: "moves", id: "bo1", data: { type: "in", partner: "ncc", lines: L } });
  await post("/api/update", { c: "moves", id: "bo1", data: { lines: [L[0], L[2]] } });
  const e = (await list()).items.find((x) => x.op === "edit" && JSON.stringify(x.ch).includes("B01"));
  assert.deepEqual(e.ch.map((c) => [c[0], c[2] ?? null]), [["lines.B01 Đỏ M", null]]);
});

test("sửa tồn đầu kỳ: lịch sử ghi đúng mã, size, số cũ → số mới", async () => {
  const row = (qty) => ({ rows: [{ id: "ot1", k: "p", code: "C01", val: qty * 10, lines: [{ code: "C01", color: "Đen", size: "S", qty, unit: 0, cost: 10 }], ed: qty }] });
  await post("/api/set", { c: "settings", id: "openstock", data: row(100) });
  await post("/api/set", { c: "settings", id: "openstock", data: row(40) });
  const e = (await list()).items.find((x) => x.c === "settings" && x.op === "edit");
  const m = Object.fromEntries(e.ch.map(([p, a, b]) => [p, [a, b]]));
  assert.deepEqual(m["rows.C01.val"], ["1000", "400"]);
  const l = m["rows.C01.lines.C01 Đen S"];
  assert.equal(JSON.parse(l[0]).qty, 100);
  assert.equal(JSON.parse(l[1]).qty, 40);
});

test("xem tiếp phần cũ hơn bằng before, lọc theo người, loại thao tác và khoảng ngày", async () => {
  for (let i = 0; i < 7; i++) await post("/api/set", { c: "partners", id: "pg" + i, data: { name: "Khách " + i } });
  const all = (await list()).items;
  const got = [];
  let before = "";
  for (let k = 0; k < 50; k++) {
    const b = await list("limit=3" + (before ? "&before=" + before : ""));
    assert.ok(b.items.length <= 3);
    got.push(...b.items);
    if (!b.next) break;
    before = b.next;
  }
  assert.deepEqual(got.map((e) => [e.at, e.c, e.t]), all.map((e) => [e.at, e.c, e.t]), "ghép các trang ra đủ, không trùng, không sót");
  assert.ok((await list("op=edit")).items.every((e) => e.op === "edit"));
  assert.equal((await list("uid=khong-co")).items.length, 0);
  assert.equal((await list("uid=demo-owner")).items.length, all.length);
  const mid = all[3].at;
  assert.ok((await list("to=" + mid)).items.every((e) => e.at <= mid));
  assert.equal((await list("to=" + (all.at(-1).at - 1))).items.length, 0);
  assert.equal((await list("from=" + (Date.now() + 1000))).items.length, 0);
  assert.ok((await list()).people.some(([uid, name]) => uid === "demo-owner" && name === "Chủ shop"), "danh sách người để lọc");
});

test("lịch sử không nằm trong dữ liệu chính: không vào sao lưu, khôi phục --replace không xóa, khởi động lại vẫn còn", async () => {
  const n = (await list()).items.length, docs = (await (await fetch(s.base + "/healthz")).json()).docs;
  assert.ok(n > 10);
  await s.stop();
  const f = path.join(tmpDir(), "sao-luu.json.gz");
  const cols = { partners: [{ id: "cu", data: { name: "Cũ" } }], audit: [{ id: "x", data: { at: 1 } }] };
  fs.writeFileSync(f, zlib.gzipSync(JSON.stringify({ v: 1, kind: "full-export", by: "server-backup", cols, counts: { partners: 1 } })));
  execFileSync(process.execPath, [IMPORT, f, "--replace"], { env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: s.dir }, stdio: "pipe" });
  for (const x of fs.readdirSync(path.join(s.dir, "backups"))) fs.unlinkSync(path.join(s.dir, "backups", x));
  s = await startServer({ dir: s.dir, env: { KAMY_AUTH: "none" } });
  assert.equal((await list()).items.length, n, "lịch sử còn nguyên sau khi khôi phục");
  assert.equal((await (await fetch(s.base + "/healthz")).json()).docs, docs - 7 + 1, "lịch sử không tính vào dữ liệu nạp lên bộ nhớ");
  const dir = path.join(s.dir, "backups");
  for (let i = 0; i < 50 && !(fs.existsSync(dir) && fs.readdirSync(dir).some((x) => x.endsWith(".gz"))); i++) await new Promise((r) => setTimeout(r, 100));
  const b = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((x) => x.endsWith(".gz"))))));
  assert.deepEqual(b.cols.partners.map((r) => r.id), ["cu"]);
  assert.equal(b.cols.audit, undefined);
});

test("nạp file có tên nhóm, id nguy hiểm (__proto__, constructor) thì bỏ qua", () => {
  const dir = tmpDir(), f = path.join(dir, "x.json");
  fs.writeFileSync(f, '{"cols":{"__proto__":[{"id":"a","data":{"x":1}}],"partners":[{"id":"__proto__","data":{"x":1}},{"id":"ok","data":{"name":"n"}}]}}');
  execFileSync(process.execPath, [IMPORT, f], { env: { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir }, stdio: "pipe" });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, "db/partners.json"), "utf8")), { ok: { name: "n" } });
  assert.ok(!fs.existsSync(path.join(dir, "db/__proto__.json")));
});
