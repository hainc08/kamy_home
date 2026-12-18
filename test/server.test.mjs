// Kiểm server.mjs ở chế độ file + demo (không cần MySQL). Chạy: node --test test/
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, startServer, tmpDir } from "./helpers.mjs";

let srv, BASE;

const post = async (p, body) => {
  const r = await fetch(BASE + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const snapshot = async () => {
  const ac = new AbortController();
  const r = await fetch(BASE + "/api/events", { signal: ac.signal });
  const rd = r.body.getReader();
  let buf = "";
  for (;;) {
    const { value } = await rd.read();
    buf += new TextDecoder().decode(value);
    const m = buf.match(/event: snapshot\ndata: (.*)\n\n/);
    if (m) { ac.abort(); return JSON.parse(m[1]); }
  }
};

before(async () => { srv = await startServer({ env: { KAMY_AUTH: "none" } }); BASE = srv.base; });
after(async () => { await srv?.stop(); });

test("GET / chèn kamy-shim.js trước thẻ <script> đầu tiên", async () => {
  const html = await (await fetch(BASE + "/")).text();
  const i = html.indexOf('<script src="/kamy-shim.js"></script>');
  assert.ok(i > 0);
  assert.equal(html.indexOf("<script>"), html.indexOf("<script>", i));
});

test("GET / sửa ngoặc @media(max-width:520px) của prototype để CSS chung có hiệu lực trên máy tính", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.ok(html.includes("#back span{font-size:14px}}\n.kq{"), "đóng @media ngay sau dòng 51");
  assert.ok(html.includes("#sh2 [data-back]{color:var(--ac);background:var(--acs);border:2px solid var(--ac);font-weight:800}\n#stat{"), "bỏ ngoặc thừa cuối dòng 66");
  const raw = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const link = "APP_LINK=location.origin+'/';".length - "APP_LINK='https://claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr';".length;
  assert.equal(html.length, raw.length + '<script src="/kamy-shim.js"></script>\n'.length + link, "chỉ dời một dấu ngoặc và đổi APP_LINK, không thêm bớt gì khác");
});

test("GET /healthz trả ok và số bản ghi", async () => {
  const r = await fetch(BASE + "/healthz");
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.ok, true);
  assert.equal(b.store, "file");
  assert.equal(typeof b.docs, "number");
  assert.equal(typeof b.uptimeS, "number");
});

test("set merge giữ trường cũ", async () => {
  await post("/api/set", { c: "products", id: "A1", data: { code: "A1", price: 1 } });
  await post("/api/set", { c: "products", id: "A1", data: { name: "Áo" }, merge: true });
  assert.deepEqual((await snapshot()).products.A1, { code: "A1", price: 1, name: "Áo" });
});

test("update bản ghi chưa có trả 404 not-found, không tạo mới", async () => {
  const r = await post("/api/update", { c: "moves", id: "khong-co", data: { note: "x" } });
  assert.equal(r.status, 404);
  assert.equal(r.body.error, "not-found");
  assert.equal((await snapshot()).moves?.["khong-co"], undefined);
});

test("update trộn nông, hai lần sửa hai trường đều còn", async () => {
  await post("/api/set", { c: "partners", id: "P1", data: { name: "Lan", phone: "" } });
  await post("/api/update", { c: "partners", id: "P1", data: { phone: "0909" } });
  await post("/api/update", { c: "partners", id: "P1", data: { note: "VIP" } });
  assert.deepEqual((await snapshot()).partners.P1, { name: "Lan", phone: "0909", note: "VIP" });
});

test("acquire: holder khác bị từ chối khi khóa còn hạn, cùng holder thì được", async () => {
  const a = await post("/api/acquire", { c: "products", id: "A1", holder: "m1", ttlMs: 3000 });
  const b = await post("/api/acquire", { c: "products", id: "A1", holder: "m2", ttlMs: 3000 });
  const c = await post("/api/acquire", { c: "products", id: "A1", holder: "m1", ttlMs: 3000 });
  assert.deepEqual([a.body.acquired, b.body.acquired, c.body.acquired], [true, false, true]);
});

test("import-json nạp 2 lần vẫn đúng số bản ghi, bỏ secure và pin", () => {
  const dir = tmpDir("kamyhome-imp-");
  const f = path.join(dir, "x.json");
  fs.writeFileSync(f, JSON.stringify({ v: 1, kind: "full-export", cols: {
    products: [{ id: "P9", data: { code: "P9" } }, { id: "P8", data: { code: "P8" } }],
    settings: [{ id: "expmulti", data: { emps: [], cats: [], wd: 26 } }],
    secure: [{ id: "owner", data: { hash: "x" } }], pin: [{ id: "x", data: {} }],
  }, counts: { products: 2, settings: 1 } }));
  const env = { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir };
  const imp = path.join(ROOT, "local", "import-json.mjs");
  execFileSync(process.execPath, [imp, f], { env });
  execFileSync(process.execPath, [imp, f], { env });
  const db = path.join(dir, "db");
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(db, "products.json")))).sort(), ["P8", "P9"]);
  assert.ok(fs.existsSync(path.join(db, "settings.json")));
  assert.ok(!fs.existsSync(path.join(db, "secure.json")));
  assert.ok(!fs.existsSync(path.join(db, "pin.json")));
});

test("ảnh cũ có trong legacy thì phục vụ được", async () => {
  const leg = path.join(srv.dir, "assets", "legacy");
  fs.mkdirSync(leg, { recursive: true });
  fs.writeFileSync(path.join(leg, "abc123.jpg"), Buffer.from([0xff, 0xd8, 0xff]));
  const r = await fetch(BASE + "/_blob/abc123");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "image/jpeg");
  assert.equal(Buffer.from(await r.arrayBuffer()).length, 3);
});

test("id ảnh có .. bị từ chối", async () => {
  for (const id of ["..%2Fdb%2Fproducts", "..%2F..%2Fusers", "a%2Fb", "abc123%00"]) assert.equal((await fetch(BASE + "/_blob/" + id)).status, 404, id);
});

test("import-assets chép ảnh vào legacy và báo ảnh còn thiếu", () => {
  const src = tmpDir("kamyhome-img-"), dir = tmpDir("kamyhome-imp-");
  fs.writeFileSync(path.join(src, "img1.png"), "p");
  fs.writeFileSync(path.join(src, "ghi chu.txt"), "bỏ qua");
  const exp = path.join(src, "export.json");
  fs.writeFileSync(exp, JSON.stringify({ v: 1, kind: "full-export", cols: {}, assets: [{ id: "img1" }, { id: "img2" }] }));
  const out = execFileSync(process.execPath, [path.join(ROOT, "local", "import-assets.mjs"), src, exp],
    { env: { ...process.env, KAMY_DATA_DIR: dir }, encoding: "utf8" });
  assert.deepEqual(fs.readdirSync(path.join(dir, "assets", "legacy")), ["img1.png"]);
  assert.match(out, /img2/);
  assert.doesNotMatch(out.split("\n").filter((l) => /thiếu/i.test(l) || l.startsWith("  ")).join("\n"), /img1/);
});

test("GET / thay APP_LINK bằng domain đang chạy", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.ok(html.includes("APP_LINK=location.origin+'/';"));
  assert.ok(!html.includes("claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr"));
});
