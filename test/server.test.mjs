// Kiểm server.mjs ở chế độ file + demo (không cần MySQL). Chạy: node --test test/
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "kamyhome-test-"));
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `http://127.0.0.1:${PORT}`;
const ENV = { ...process.env, KAMY_DB: "file", KAMY_AUTH: "none", KAMY_DATA_DIR: DIR, PORT: String(PORT), HOST: "127.0.0.1" };
let srv;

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

before(async () => {
  srv = spawn(process.execPath, [path.join(ROOT, "local", "server.mjs")], { env: ENV, stdio: "pipe" });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE + "/api/me")).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server không lên");
});
after(() => { srv?.kill(); });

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
});

test("GET / áp đủ các nhóm HTML_FIXES và chèn kamy-patch.js trước </body>", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.ok(html.includes("window.KPAPP={get isOwn(){return isOwn}"), "mở cửa đọc biến app cho kamy-patch.js");
  assert.ok(html.includes("if(ch[k]<0&&dv<0&&!opt.neg)short.push("), "tồn âm vẫn cho phiếu làm tồn tăng");
  assert.ok(html.includes("const kpR=cnt?await kpNegReason(code,lines,p):{r:''};if(!kpR)return;"), "kiểm kê hỏi lý do khi sửa ô âm");
  assert.ok(html.includes("await kpAdjMove(kpR,{type:'adj'"), "phiếu kiểm kê ghi theo lý do");
  assert.ok(html.includes("const otCan=()=>(isOwn||R('i_edit'))&&(otCanP()||otCanM());"), "tồn đầu kỳ chỉ chủ shop hoặc người được ủy quyền");
  assert.ok(html.endsWith('<script src="/kamy-patch.js"></script>\n</body>\n</html>\n') || /<script src="\/kamy-patch.js"><\/script>\n<\/body>/.test(html));
  assert.equal(html.split("<script src=\"/kamy-patch.js\">").length, 2);
  const js = await fetch(BASE + "/kamy-patch.js");
  assert.equal(js.status, 200);
  assert.match(await js.text(), /kpNegReason/);
});

test("AI tắt: lệnh ghim và nút đính kèm vẫn hiện, gõ chữ thường không bị đẩy sang AI", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.ok(html.includes("claude.use('sample_tay')"), "app nhận AI thay thế của shim (cả nhóm ai_tat_van_hien đã khớp)");
  assert.ok(!html.includes("if(sample&&t.split("), "không còn chỗ đẩy chữ gõ tay sang AI khi AI tắt");
  assert.ok(html.includes("if(sample.off)return aiCommand((editing?"), "form tạo, sửa mã mở bảng có ảnh và chỗ dán kết quả");
  // Dịch vụ sample_tay trong shim: luôn báo rate_limited để app mở bảng "Nhờ app AI khác"; AI thật vẫn tắt.
  const el = { addEventListener() {}, appendChild() {}, style: {}, dataset: {}, classList: { add() {} } };
  const win = { addEventListener() {} };
  const ctx = vm.createContext({
    window: win, crypto, console, setTimeout, clearTimeout, location: { reload() {} }, navigator: {}, Event: class {},
    document: { ...el, createElement: () => ({ ...el }), body: el, head: el, documentElement: el, querySelector: () => null, readyState: "complete" },
    EventSource: class { addEventListener() {} close() {} },
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ uid: "u", email: "", name: "", owner: true, member: true, demo: true }) }),
  });
  vm.runInContext(await (await fetch(BASE + "/kamy-shim.js")).text(), ctx);
  assert.equal(await win.claude.use("sample"), null);
  const s = await win.claude.use("sample_tay");
  await assert.rejects(() => s([]), { code: "rate_limited" });
  await assert.rejects(() => s.json("x"), { code: "rate_limited" });
  assert.equal((await s.limits()).images, true);
});

test("lịch sử thay đổi: ghi thêm/sửa/xóa kèm người làm, nút bấm, số cũ → mới; bỏ bảng ghi tự động", async () => {
  const act = { id: "act1", btn: "Lưu số tồn", ctx: "Kiểm kê, đếm lại số tồn H1" };
  await post("/api/set", { c: "products", id: "H1", data: { code: "H1", price: 100, stock: { "Đen__S": -8 } }, act });
  await post("/api/update", { c: "products", id: "H1", data: { stock: { "Đen__S": 0 }, updatedAt: 5 }, act });
  await post("/api/update", { c: "products", id: "H1", data: { updatedAt: 6 } }); // chỉ đổi dấu thời gian: không ghi
  await post("/api/set", { c: "reads", id: "demo-owner", data: { chat: 1 } }); // bảng tự động: không ghi
  await post("/api/delete", { c: "products", id: "H1", act: { id: "act2", btn: "Xóa mã", ctx: "" } });
  const r = await fetch(BASE + "/api/audit?from=0");
  assert.equal(r.status, 200);
  const L = (await r.json()).items.filter((e) => e.c === "products" && e.id === "H1");
  assert.deepEqual(L.map((e) => e.op), ["del", "edit", "add"], "mới nhất trước, bỏ lần chỉ đổi updatedAt");
  const ed = L[1];
  assert.deepEqual(ed.ch, [["stock.Đen__S", "-8", "0"]]);
  assert.equal(ed.btn, "Lưu số tồn");
  assert.equal(ed.act, "act1");
  assert.equal(ed.name, "Chủ shop", "bản demo không đăng nhập: ghi là chủ shop");
  assert.equal(L[0].old.includes('"H1"'), true, "xóa giữ bản cũ");
  const all = (await (await fetch(BASE + "/api/audit?from=0")).json()).items;
  assert.ok(!all.some((e) => e.c === "reads"));
  assert.equal((await snapshot()).audit, undefined, "lịch sử không gửi xuống trình duyệt trong snapshot");
  assert.equal((await post("/api/set", { c: "audit", id: "x", data: { a: 1 } })).status, 403, "không ai ghi tay vào lịch sử");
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kamyhome-imp-"));
  const f = path.join(dir, "x.json");
  fs.writeFileSync(f, JSON.stringify({ v: 1, kind: "full-export", cols: {
    products: [{ id: "P9", data: { code: "P9" } }, { id: "P8", data: { code: "P8" } }],
    settings: [{ id: "expmulti", data: { emps: [], cats: [], wd: 26 } }],
    secure: [{ id: "owner", data: { hash: "x" } }], pin: [{ id: "x", data: {} }],
  }, counts: { products: 2, settings: 1 } }));
  const env = { ...ENV, KAMY_DATA_DIR: dir };
  const imp = path.join(ROOT, "local", "import-json.mjs");
  execFileSync(process.execPath, [imp, f], { env });
  execFileSync(process.execPath, [imp, f], { env });
  const db = path.join(dir, "db");
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(db, "products.json")))).sort(), ["P8", "P9"]);
  assert.ok(fs.existsSync(path.join(db, "settings.json")));
  assert.ok(!fs.existsSync(path.join(db, "secure.json")));
  assert.ok(!fs.existsSync(path.join(db, "pin.json")));
});
