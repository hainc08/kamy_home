// CR-114 (mục 83): xóa công nợ về 0, sao lưu 30 ngày, khôi phục và xóa toàn bộ cần mật khẩu bảo mật 3 lần
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc, setPin, ticket } from "./helpers.mjs";
import { xnGhi, xnHoan, xnSum } from "../local/xoano.mjs";
import { matLedger, goodsLedger, oweOf } from "../local/tygia.mjs";
import { recalc } from "../local/tygialo.mjs";
import { see, fill } from "../local/brview.mjs";
import { bkOf, snapOf, wipeOps } from "../local/khoiphuc.mjs";
import { writeBackup, pruneBackups, infoOf, latestBackupAt } from "../local/backup.mjs";

const who = { uid: "a", name: "Admin" }, D = 864e5; let n = 0; const id = () => "x" + n++;
const db0 = () => ({ partners: { k: { kind: "customer", name: "K" }, s: { kind: "supplier", name: "S" } }, msup: { v: { name: "V" } }, munits: { m: { stage: "may", name: "M" } }, branches: { b1: { name: "B1" } } });

test("xóa nhiều người một lần, một khách ở hai nơi; hoàn lại từng lần", () => {
  const db = db0(), r = xnGhi(db, [{ k: "pa", id: "k", br: "", v: 500, n: 0 }, { k: "pa", id: "k", br: "b1", v: -200, n: 0 }, { k: "mu", id: "m", v: 9, n: 0 }], who, "khớp sổ", id, 5);
  assert.equal(r.n, 3); assert.equal(r.ops.length, 2); for (const o of r.ops) db[o.c][o.id] = o.data;
  assert.deepEqual([xnSum(db.partners.k), xnSum(db.partners.k, "b1"), xnSum(db.munits.m)], [500, -200, 9]);
  const h = xnHoan(db, { k: "pa", id: "k", x: db.partners.k.xn[0].id }); assert.deepEqual(h.ops[0].data.xn.map((x) => x.br), ["b1"]);
  assert.equal(xnHoan(db, { k: "pa", id: "k", x: "khong-co" }).status, 404);
});
test("chặn: hai máy cùng xóa, gửi trùng, sai nơi, sai số", () => {
  const db = db0(), g = (r) => xnGhi(db, r, who, "", id, 1).status, k = { k: "pa", id: "k", v: 5, n: 0 };
  db.partners.s.xn = [{ id: "c", v: 1 }];
  assert.deepEqual([g([{ k: "pa", id: "s", v: 5, n: 0 }]), g([k, k]), g([{ ...k, br: "zz" }]), g([{ k: "sup", id: "v", br: "b1", v: 5, n: 0 }]), g([{ ...k, v: 0 }]), g([{ ...k, v: "5" }]), g([{ ...k, k: "__proto__" }]), g([{ ...k, id: "constructor" }]), g([])], [409, 400, 400, 400, 400, 400, 404, 404, 400]);
});
test("nợ tệ: xóa xong hết nợ, giá thực tế của lô không đổi; phiếu sau tính như thường", () => {
  const buy = (i, at, cny, paid = 0) => ({ id: i, type: "buy", supId: "v", at, paid, fx: { rate: 3500, ship: 0, sc: "cny", cp: [cny] }, lines: [{ mat: "F", qty: 10, price: cny * 350 }] });
  const M = [buy("p1", 1, 100), buy("p2", 2, 50)], P = [{ id: "t", sup: "v", at: 3, cny: 100, rate: 3600, amount: 360000 }], truoc = matLedger("v", M, P, 0), no = oweOf(truoc);
  assert.equal(no.cny, 50); const xn = [{ id: "a", at: 4, v: 175000 }], sau = matLedger("v", M, P, 0, xn);
  assert.deepEqual([oweOf(sau), sau.slips.p1.eff, sau.slips.p2.eff], [{ cny: 0, vnd: 0 }, truoc.slips.p1.eff, truoc.slips.p2.eff]);
  assert.deepEqual(oweOf(matLedger("v", [...M, buy("p3", 5, 20)], P, 0, xn)), { cny: 20, vnd: 0 });
  assert.deepEqual(oweOf(matLedger("v", M, [...P, { id: "u", sup: "v", at: 4, cny: 80, rate: 3600, amount: 288000 }], 0, [{ id: "a", at: 6, v: -30 * 3600 }])), { cny: 0, vnd: 0 }); // đang trả dư
});
test("nợ tệ: tính lại giá lô sau khi xóa nợ không ghi gì thêm", () => {
  const db = { msup: { v: { xn: [{ id: "a", at: 9, v: 350000 }] } }, mats: { F: { stock: 10, price: 35000 } }, matmv: { p: { type: "buy", supId: "v", at: 1, paid: 0, fx: { rate: 3500, ship: 0, sc: "cny", cp: [100] }, lines: [{ mat: "F", qty: 10, price: 35000 }] } } };
  assert.deepEqual(recalc(db, who), []);
});
test("NCC hàng: sửa tăng phiếu cũ sau khi xóa thì chỉ còn phần tăng", () => {
  const m = (u) => [{ id: "a", type: "in", partner: "s", at: 1, lines: [{ qty: 10, unit: u }] }], xn = [{ id: "x", at: 2, v: 1000 }];
  assert.deepEqual([oweOf(goodsLedger("s", m(100), [], 0, xn)).vnd, oweOf(goodsLedger("s", m(150), [], 0, xn)).vnd], [0, 500]);
});
test("chi nhánh chỉ thấy lần xóa ở chi nhánh mình, ghi lại hồ sơ không làm mất lần xóa nơi khác", () => {
  const k = { kind: "customer", name: "K", branch: "b1", xn: [{ id: "1", br: "", v: 5 }, { id: "2", br: "b1", v: 7 }] }, db = { partners: { k }, branches: { b1: {} } };
  assert.deepEqual(see(db, "b1", "u", "partners", "k", k, false).xn.map((x) => x.id), ["2"]);
  assert.deepEqual(fill(db, "b1", "set", "partners", k, { name: "K2", xn: [] }).xn, k.xn); assert.equal("xn" in fill(db, "b1", "update", "partners", k, { name: "K2", xn: [] }), false);
});
test("sao lưu: giữ 30 ngày, luôn còn 3 bản hằng ngày mới nhất, bản trước khi xóa không đè nhau", () => {
  const dir = tmpDir(), t = Date.UTC(2027, 0, 1, 19, 0); for (let i = 0; i < 40; i++) writeBackup(dir, { a: {} }, t - i * D); writeBackup(dir, {}, t - 31 * D, "before-reset");
  const a = path.basename(writeBackup(dir, {}, t, "before-reset")), b = path.basename(writeBackup(dir, {}, t + 1, "before-reset")); assert.notEqual(a, b); assert.deepEqual(infoOf(a), { at: t, kind: "before-reset" });
  assert.equal(pruneBackups(dir, t).length, 10); assert.equal(fs.readdirSync(dir).length, 33); assert.equal(pruneBackups(dir, t + 300 * D).length, 30); assert.equal(fs.readdirSync(dir).length, 3); assert.ok(latestBackupAt(dir) > 0);
});
test("khôi phục chỉ ghi phần khác; bản lỗi thì không nhận", () => {
  const K = { cols: ["products", "moves"], cfg: ["openstock"] }, db = { products: { A: { q: 1 }, B: { q: 2 } }, moves: { m: {} }, logs: { l: {} }, settings: { openstock: { rows: [1] }, app: { x: 1 } } };
  const s = snapOf({ cols: { products: [{ id: "A", data: { q: 1 } }, { id: "C", data: { q: 3 } }], settings: [{ id: "openstock", data: { rows: [] } }, { id: "app", data: {} }] } }, K);
  assert.deepEqual(wipeOps(db, K, s, "u", 1).map((o) => o.kind + o.c + o.id), ["delproductsB", "setproductsC", "delmovesm", "setsettingsopenstock"]);
  assert.deepEqual(wipeOps(db, K, null, "u", 1).map((o) => o.kind + o.c + o.id), ["delproductsA", "delproductsB", "delmovesm", "setsettingsopenstock", "dellogsl"]);
  assert.equal(snapOf({ cols: { products: [{ id: "A" }] } }, K), null); assert.equal(snapOf({}, K), null); assert.throws(() => bkOf("<html>"));
});

/* ---------- qua API ---------- */
let s, own, shop, nv; const SEC = newPw(), PIN = "2468";
before(async () => {
  const dir = tmpDir(), email = "chu@shop.test", pw = newPw(); seedUsers(dir, [{ email, pw }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const ghi = (c, d) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(d));
  ghi("products", { A: { code: "A", stock: {}, colors: ["Đen"], sizes: ["S"] } }); ghi("partners", db0().partners); ghi("moves", { m: { type: "out", partner: "k", at: 1, lines: [{ code: "A", color: "Đen", size: "S", qty: 1, unit: 5000 }] } });
  s = await startServer({ dir, env: { OWNER_EMAILS: email } }); own = (await login(s.base, "chu", pw)).cookie;
  shop = await mkAcc(s.base, own, { user: "shop1", role: "shop", email: "shop@shop.test" }); nv = await mkAcc(s.base, own, { user: "nv1", role: "sales" }); shop = shop.cookie; nv = nv.cookie;
  const salt = crypto.randomBytes(16), hash = crypto.pbkdf2Sync(SEC, salt, 1000, 32, "sha256").toString("base64");
  assert.equal((await call(s.base, own, "/api/set", { c: "secure", id: "owner", data: { salt: salt.toString("base64"), iter: 1000, hash, at: 1 } })).status, 200); await setPin(s.base, own, PIN);
});
after(() => s?.stop());
const all = (c) => JSON.parse(fs.readFileSync(path.join(s.dir, "db", c + ".json"), "utf8"));
const rows = [{ k: "pa", id: "k", br: "", v: 5000, n: 0 }];

test("xóa công nợ: nhân viên bị chặn, thiếu mật mã bị chặn, có vé thì ghi, phiếu không đổi, có bản sao lưu trước", async () => {
  const go = (ck, tk) => call(s.base, ck, "/api/xoano", { a: "xoa", rows, act: { id: "t1", tk } }), m0 = JSON.stringify(all("moves"));
  assert.equal((await go(nv)).status, 403); assert.equal((await go(own)).status, 428); assert.equal(all("partners").k.xn, undefined);
  const r = await go(shop, await ticket(s.base, shop, PIN, "Khớp sổ cũ")); assert.equal(r.status, 200, JSON.stringify(r.body));
  const x = all("partners").k.xn; assert.deepEqual([x.length, x[0].v, x[0].why], [1, 5000, "Khớp sổ cũ"]); assert.equal(JSON.stringify(all("moves")), m0); assert.ok(Object.values(all("backups")).some((b) => b.kind === "before-xoano" && fs.existsSync(path.join(s.dir, "backups", b.file))));
  assert.equal((await go(own, await ticket(s.base, own, PIN))).status, 409); // máy thứ hai còn thấy số cũ
  const h = (v) => call(s.base, own, "/api/update", { c: "partners", id: "k", data: v }); assert.equal((await h({ xn: [] })).status, 409); assert.equal(all("partners").k.xn.length, 1);
});
test("khôi phục, xóa toàn bộ: chỉ Admin, đủ 3 lần đúng mới chạy; khôi phục về đúng dữ liệu trước khi xóa", async () => {
  const P = (ck, b) => call(s.base, ck, "/api/saoluu", b), truoc = JSON.stringify([all("products"), all("partners"), all("moves")]);
  assert.equal((await P(shop, { a: "xoahet", pws: [SEC, SEC, SEC] })).status, 403); assert.equal((await P(own, { a: "xoahet", pws: [SEC, SEC] })).status, 400); assert.equal((await P(own, { a: "xoahet", pws: [SEC, SEC, "sai"] })).status, 403); assert.equal((await P(own, { a: "xoahet", password: SEC })).status, 400);
  assert.deepEqual([(await P(own, { a: "thu", password: SEC })).status, (await P(own, { a: "thu", password: "sai" })).status], [200, 403]); assert.equal(JSON.stringify([all("products"), all("partners"), all("moves")]), truoc);
  assert.equal((await P(own, { a: "xoahet", pws: [SEC, SEC, SEC] })).status, 200); assert.deepEqual([all("products"), all("partners"), all("moves")], [{}, {}, {}]);
  const [bid, b] = Object.entries(all("backups")).find(([, x]) => x.kind === "before-reset"); assert.equal(b.counts.products, 1);
  assert.equal((await P(own, { a: "khoiphuc", id: "khong-co", pws: [SEC, SEC, SEC] })).status, 404); assert.equal((await P(own, { a: "khoiphuc", id: bid, pws: [SEC, SEC, SEC] })).status, 200);
  assert.deepEqual([all("products"), all("partners"), all("moves")], JSON.parse(truoc));
  assert.equal((await call(s.base, own, "/api/delete", { c: "backups", id: bid })).status, 200); assert.equal(fs.existsSync(path.join(s.dir, "backups", b.file)), false);
});
