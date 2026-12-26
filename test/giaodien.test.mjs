// Giao diện mới (CR-062): cờ KAMY_GD, nền màu chữ, font. Phần nhìn, bấm kiểm ở test/ui/z-gdmoi.mjs.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./helpers.mjs";
import fs from "node:fs";
import { VAI_NOI, gdCss, gdFixed, gdMau, gdOn, gdTrang, gdVai, mauMoi, revOf } from "../local/giaodien.mjs";

const mo = [];
const chay = async (env) => { const s = await startServer({ env: { KAMY_AUTH: "none", ...env } }); mo.push(s); return s; };
after(() => Promise.all(mo.map((s) => s.stop())));
const cu = await chay({}), moi = await chay({ KAMY_GD: "moi" });
const html = async (s, p = "/") => (await fetch(s.base + p)).text();

test("chỉ giá trị moi mới bật", () => {
  assert.equal(gdOn({ KAMY_GD: "moi" }), true);
  for (const v of [undefined, "", "cu", "1", "MOI"]) assert.equal(gdOn({ KAMY_GD: v }), false);
});
test("trang dev tự bật, KAMY_GD=cu thì tắt; bản chính thức và máy cá nhân không tự bật", () => {
  const dev = { KAMY_ENV: "production", KAMY_NOINDEX: "1" };
  assert.deepEqual([dev, { ...dev, KAMY_GD: "" }, { ...dev, KAMY_GD: "cu" }, { KAMY_ENV: "production" }, { KAMY_NOINDEX: "1" }, { KAMY_ENV: "production", KAMY_GD: "moi" }].map(gdOn), [true, true, false, false, false, true]);
});
test("không bật thì trang không có gì của giao diện mới", async () => {
  assert.ok(!/gdcss|class="gd"|kamy-khung|kamy-trangchu/.test(await html(cu)));
  assert.equal((await fetch(cu.base + "/gd/font/bvp-400-vietnamese.woff2")).status, 404);
});
test("bật thì CSS nằm thẳng trong trang, sau màn chờ, không tải tệp CSS nào", async () => {
  const h = await html(moi);
  assert.match(h, /<html lang="vi" class="gd">/);
  assert.ok(h.indexOf('id="kptai"') > 0 && h.indexOf('id="kptai"') < h.indexOf('<style id="gdcss">'));
  assert.ok(!/<link[^>]+(href="\/gd|fonts\.g)/.test(h));
});
test("CSS mới giữ đúng quy tắc", () => {
  const c = gdCss();
  assert.ok(!/gradient|backdrop-filter|light-dark\(|color-mix\(/.test(c));
  for (const f of ["ngoai.css", "vai.css"]) { const x = fs.readFileSync(new URL("../local/giaodien/" + f, import.meta.url), "utf8"); assert.ok(!/gradient|backdrop-filter|light-dark\(|color-mix\(/.test(x), f); }
  for (const [, n] of c.matchAll(/border-radius:\s*(\d+)px/g)) assert.ok(+n <= 8, "bo góc " + n);
  assert.ok(c.includes("--ac:#1a56b8"));
});
test("máy cũ: trang bật giao diện mới không còn light-dark()", async () => {
  assert.ok(!(await html(moi)).includes("light-dark("));
});
test("màu mặc định là xanh chàm, hồng vẫn chọn được", async () => {
  const h = await html(moi);
  assert.ok(h.includes("const THEMES=[['','Xanh chàm (mặc định)','#1a56b8'],['#d81b60','Hồng'],['#1d4ed8','Xanh dương']"));
  assert.ok(h.includes("setProperty('--ac',d.theme||'#1a56b8')"));
});
test("font chỉ phục vụ đúng tên trong danh sách", async () => {
  const r = await fetch(moi.base + "/gd/font/bvp-400-vietnamese.woff2");
  assert.equal(r.headers.get("content-type"), "font/woff2");
  assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0, 4).toString(), "wOF2");
  for (const p of ["/gd/font/..%2f..%2fserver.mjs", "/gd/font/khac.woff2", "/gd/font/"]) assert.equal((await fetch(moi.base + p)).status, 404, p);
});
test("chuỗi gốc đổi thì báo tên nhóm, không im lặng bỏ qua", () => {
  assert.throws(() => gdFixed("<html></html>"), /mau_nen/);
});
test("revOf: doanh thu đúng cách tính của màn Báo cáo", () => {
  const L = (qty, unit) => [{ qty, unit }];
  const mv = [
    { type: "out", reason: "store", at: 5, lines: L(2, 100) }, { type: "out", reason: "other", at: 5, lines: L(9, 100) },
    { type: "ret", at: 5, lines: L(1, 100) }, { type: "in", at: 5, lines: L(7, 100) }, { type: "out", reason: "online", at: 11, lines: L(1, 100) },
  ];
  assert.equal(revOf(mv, 0, 10), 100);
  assert.equal(revOf(mv, 0, 10, [{ op: "dmg", at: 6, total: 30 }, { op: "dmg", at: 12, total: 9 }, { op: "ot", at: 6, total: 9 }]), 130, "cộng bán thanh lý như Báo cáo");
  assert.equal(revOf([], 0, 10), 0);
});
test("mauMoi: đỏ, vàng, xanh lá là trạng thái; màu khác về xanh chàm; xám về bộ xám; giữ màu hãng", () => {
  for (const [a, b] of [["#dc2626", "#b3261e"], ["#b45309", "#7f4b00"], ["#15803d", "#176637"], ["#a21caf", "#1a56b8"], ["#2563eb", "#1a56b8"], ["#fef2f2", "#fce8e6"], ["#0f172a", "#14181f"], ["#ffffff", "#ffffff"], ["#d81b60", "#d81b60"], ["#0068ff", "#0068ff"]]) assert.equal(mauMoi(a), b, a);
});
test("gdMau: chỉ đổi mã màu và bo góc trên 8px, giữ dòng THEMES và id giống mã màu", () => {
  assert.equal(gdMau("a{color:#dc2626;border-radius:16px 4px}\nconst THEMES=[['#dc2626','Đỏ']]\n$('#abcdef-x')"), "a{color:#b3261e;border-radius:8px 4px}\nconst THEMES=[['#dc2626','Đỏ']]\n$('#abcdef-x')");
});
test("404: trình duyệt nhận trang, API vẫn nhận JSON; không bật thì như cũ", async () => {
  const g = (s, p, a) => fetch(s.base + p, { headers: { Accept: a } });
  const r = await g(moi, "/khong-co", "text/html"); assert.equal(r.status, 404); assert.match(await r.text(), /Về Trang chủ/);
  for (const [s, p, a] of [[moi, "/api/khong-co", "text/html"], [moi, "/khong-co", "*/*"], [cu, "/khong-co", "text/html"]]) { const x = await g(s, p, a); assert.equal(x.status, 404); assert.deepEqual(await x.json(), { error: "not_found" }); }
});
test("đăng nhập, trang việc: chỉ thêm kiểu, không đụng form và script; không bật thì giống tệp gốc", async () => {
  const goc = fs.readFileSync(new URL("../local/login.html", import.meta.url), "utf8"), m = gdTrang(goc);
  assert.match(m, /<html class="gd" lang="vi"|<html class="gd"/); assert.ok(!m.includes("#d81b60"));
  const s = (h) => [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => x[1]).join(""), f = (h) => h.match(/<form[\s\S]*<\/form>/)[0]; assert.equal(s(m), s(goc)); assert.equal(f(m), f(goc));
});
test("Bán vải: mỗi chuỗi nối trong app.js khớp đúng một lần; mã gốc đổi thì báo, không im lặng bỏ qua", () => {
  const D = new URL("../vai/web/js/", import.meta.url), js = fs.readdirSync(D).filter((f) => f.endsWith(".js")).sort().map((f) => fs.readFileSync(new URL(f, D), "utf8")).join("\n");
  for (const [a] of VAI_NOI) assert.equal(js.split(a).length, 2, a);
  assert.ok(gdVai.js(js).includes("window.KVGD=")); assert.throws(() => gdVai.js("let a=1;"), /không khớp chuỗi/);
});
test("gdMau: màu nhấn trong khai báo CSS theo màu shop chọn; chỗ khai biến, mã màu trong JS, thuộc tính giữ nguyên", () => {
  assert.equal(gdMau('<b style="color:#1d4ed8;border:1px solid #1d4ed8;background:#eff6ff">'), '<b style="color:var(--ac,#1a56b8);border:1px solid var(--ac,#1a56b8);background:var(--acs,#e9f0fc)">');
  for (const x of [":root{--ac:#1a56b8;--acs:#e9f0fc}", "const c=['#1a56b8','x'];", 'fill="#1a56b8"', "color:#b3261e"]) assert.equal(gdMau(x), x);
});
