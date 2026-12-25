// CR-050: xóa tồn kho theo nơi, xóa dữ liệu báo cáo
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc } from "./helpers.mjs";
import { xtOn, clear, reset, holds, broken } from "../local/xoathu.mjs";
import { branchStock } from "../local/transfer.mjs";

const who = { uid: "ad", name: "Admin" };
const l = (color, size, qty, o = {}) => ({ code: "A", color, size, qty, unit: 0, cost: 0, ...o });
const mk = () => ({
  products: { A: { code: "A", cost: 100, colors: ["Đen", "Be"], sizes: ["S"], stock: { "Đen__S": 5, "Be__": 2, "Be__S": -1 } } },
  mats: { N: { code: "N", stock: 7, price: 10 }, V: { code: "V", fab: true, stock: 30, price: 20, colors: ["Đen"] } },
  munits: { m1: { stage: "may", name: "May", nd: 500 }, h1: { stage: "ht", name: "HT" } }, branches: { b1: { name: "CN" } },
  partners: { k: { kind: "customer", name: "K", nd: 900 } }, msup: { s: { name: "S", nd: 1 } }, payments: { p: { amount: 5 } },
  mprod: { x1: { op: "in", stage: "cat", from: "", lines: [{ code: "A", color: "Đen", qty: 20, to: "CUT" }], at: 1 }, x2: { op: "in", stage: "may", from: "CUT", lines: [{ code: "A", color: "Đen", qty: 12, to: "m1" }], at: 2 }, x3: { op: "move", stage: "may", from: "m1", lines: [{ code: "A", color: "Đen", qty: 6, to: "h1" }], at: 3 }, x4: { op: "move", from: "h1", lines: [{ code: "A", color: "Đen", qty: 2, to: "LOSS" }], at: 4 } },
  bmoves: { q: { br: "b1", type: "xin", lines: [l("Đen", "S", 9, { cost: 80 })], at: 5 } }, moves: { i: { type: "in", lines: [l("Đen", "S", 5, { cost: 70 })], at: 5 } }, matmv: {}, settings: { fundopen: { rows: [] } },
});
const FAB = { V: { rolls: [{ key: "b:0:0", color: "Đen", left: 10 }, { key: "b:0:1", color: "Đen", left: 15.5 }], cols: [{ color: "Đen", left: 25.5 }, { color: "", left: 4.5 }] } };
const apply = (d, r) => { const o = structuredClone(d); for (const x of r.ops) { const t = (o[x.c] ||= {}); if (x.kind === "del") delete t[x.id]; else t[x.id] = x.data; } return o; };
const tot = (o) => Object.values(o).reduce((a, v) => a + (typeof v === "object" ? tot(v) : v), 0);

test("hiện khi thử, ẩn ở bản chạy thật", () => {
  assert.deepEqual([{}, { KAMY_ENV: "production" }, { KAMY_ENV: "production", KAMY_NOINDEX: "1" }, { KAMY_ENV: "production", KAMY_XOA_THU: "1" }, { KAMY_XOA_THU: "0" }].map(xtOn), [true, false, true, true, false]);
});
test("xóa tồn tất cả: mọi nơi về 0, danh mục và công nợ giữ nguyên", () => {
  const d = mk(), r = clear(d, { all: true }, who, FAB), n = apply(d, r);
  assert.deepEqual([tot(n.products.A.stock), n.mats.N.stock, n.mats.V.stock, tot(holds(n)), tot(broken(n)), tot(Object.fromEntries(branchStock(n, "b1")))], [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([n.products.A.colors, n.products.A.cost, n.partners, n.payments, Object.keys(n.mprod).length > 4], [["Đen", "Be"], 100, d.partners, d.payments, true]);
  const v = r.ops.find((x) => x.c === "matmv" && x.data.lines[0].mat === "V").data; assert.deepEqual([v.froll.V, v.fcol.V], [{ "b:0:0": 10, "b:0:1": 15.5 }, { Đen: 25.5, "": 4.5 }]);
  assert.ok(r.ops.filter((x) => ["moves", "bmoves", "matmv", "mprod"].includes(x.c)).every((x) => x.data.xt === 1));
});
test("chọn từng nơi: chỉ nơi đó về 0; cắt gồm kho cắt nháp", () => {
  const d = mk(), n = apply(d, clear(d, { nvl: true, st: ["cat"] }, who, FAB)), H = holds(n);
  assert.deepEqual([n.mats.N.stock, n.mats.V.stock, H.CUT.A.Đen, H.m1.A.Đen, H.h1.A.Đen, n.products.A], [0, 30, 0, 6, 4, d.products.A]);
  assert.equal(clear(d, {}, who, FAB).status, 400);
  assert.equal(clear({ ...d, transfers: { t: { st: "wait_br" } } }, { kho: true }, who, FAB).status, 409); assert.ok(clear({ ...d, transfers: { t: { st: "wait_br" } } }, { nvl: true }, who, FAB).ops);
});
test("xóa báo cáo: phiếu, thu chi, công nợ hết; số tồn giữ nguyên với giá vốn đang mang", () => {
  const d = mk(), n = apply(d, reset(d, who, FAB, { S: { M: { "A|Đen": [{ q: 5, c: 70 }] }, Bb1: { "A|Đen": [{ q: 9, c: 80 }] } }, P: { m1: { "A|Đen": [{ q: 2, c: 30 }, { q: 4, c: 60 }] } } }));
  assert.deepEqual([n.payments, n.partners.k.nd, n.munits.m1.nd, n.msup.s.nd, n.settings.fundopen], [{}, 0, 0, 0, undefined]);
  assert.deepEqual(n.products.A.stock, { "Đen__S": 5, "Be__": 2, "Be__S": 0 }); assert.equal(branchStock(n, "b1").get("A|Đen__S"), 9);
  assert.deepEqual([holds(n).CUT.A.Đen, holds(n).m1.A.Đen, holds(n).h1.A.Đen, tot(broken(n))], [8, 6, 4, 0]);
  const R = n.settings.openstock.rows, by = (k) => R.filter((x) => x.k === k);
  assert.deepEqual([by("p")[0].val, by("b")[0].val, by("sx").find((x) => x.unit === "m1").val, by("m")[0].val, by("f")[0].val], [5 * 70 + 2 * 100, 720, 300, 70, 600]);
  assert.deepEqual(by("f")[0].cols, [{ color: "Đen", m: 25.5, n: 2, rl: [10, 15.5] }, { color: "", m: 4.5, n: 1, rl: [4.5] }]);
  assert.ok(Object.keys(n.moves).length === 1 && n.moves[by("p")[0].mv].reason === "init");
});

const dir = tmpDir(), pw = newPw(), EM = "boss@test.local", SEC = "khoa-thu-1"; let s, own, shop;
const raw = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
const api = (ck, b) => call(s.base, ck, "/api/xoathu", b);
before(async () => {
  fs.mkdirSync(path.join(dir, "db"), { recursive: true }); const salt = crypto.randomBytes(16), iter = 1000;
  for (const [c, d] of Object.entries({ ...mk(), secure: { owner: { salt: salt.toString("base64"), iter, hash: crypto.pbkdf2Sync(SEC, salt, iter, 32, "sha256").toString("base64"), at: 1 } } })) fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  seedUsers(dir, [{ email: EM, pw }]); s = await startServer({ dir, env: { OWNER_EMAILS: EM } }); own = (await login(s.base, "boss", pw)).cookie || (await login(s.base, EM, pw)).cookie;
  shop = await mkAcc(s.base, own, { user: "chu1", role: "shop", email: "chu1@test.local" });
});
after(() => s?.stop());
test("API: chỉ Admin, đúng mật khẩu bảo mật, có bản sao lưu vừa tạo", async () => {
  assert.equal((await api("", { a: "xem" })).status, 401); assert.equal((await api(shop.cookie, { a: "ton", pick: { all: true }, password: SEC })).status, 403);
  assert.equal((await api(own, { a: "ton", pick: { all: true }, password: "sai" })).status, 403); assert.equal((await api(own, { a: "ton", pick: { all: true }, password: SEC })).status, 409);
  assert.equal(raw("products").A.stock["Đen__S"], 5);
  const v = (await api(own, { a: "xem" })).body; assert.deepEqual([v.kho, v.cn, v.hong, v.st, v.nvl, v.vai], [7, 9, 2, { cat: 8, may: 6, ht: 4 }, 1, 30]);
  await call(s.base, own, "/api/set", { c: "backups", id: "k", data: { at: Date.now(), kind: "before-thu" } });
  assert.equal((await api(own, { a: "ton", pick: { kho: true }, password: SEC })).status, 200); assert.equal(raw("products").A.stock["Đen__S"], 0); assert.equal(raw("mats").N.stock, 7);
  assert.equal((await api(own, { a: "bao", password: SEC })).status, 200); assert.deepEqual([raw("payments"), raw("partners").k.nd, raw("mats").N.stock], [{}, 0, 7]);
  const L = (await call(s.base, own, "/api/audit?")).body.items.filter((e) => e.xt); assert.equal(L.length, 2); assert.match(L[1].xt, /Xóa tồn kho: hàng cửa hàng chính/);
});
test("tắt bằng KAMY_XOA_THU=0: không có nút, API trả 404", async () => {
  const d2 = tmpDir(); seedUsers(d2, [{ email: EM, pw }]); const t = await startServer({ dir: d2, env: { OWNER_EMAILS: EM, KAMY_XOA_THU: "0" } });
  try { const ck = (await login(t.base, "boss", pw)).cookie || (await login(t.base, EM, pw)).cookie; assert.equal((await call(t.base, ck, "/api/xoathu", { a: "xem" })).status, 404); assert.ok(!(await (await fetch(t.base + "/", { headers: { Cookie: ck } })).text()).includes("kamy-xoathu.js")); assert.equal((await (await fetch(t.base + "/api/me", { headers: { Cookie: ck } })).json()).xt, undefined); } finally { await t.stop(); }
});
