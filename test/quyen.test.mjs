// Quyền tách ra, vai trò Quản lý sản xuất, Kế toán (CR-031)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cleanRights, fillRights, RIGHT_KEYS } from "../local/accounts.mjs";
import { lacks } from "../local/rightcheck.mjs";
import { priceBad } from "../local/giaban.mjs";
import { startServer, seedUsers, login, mkAcc, setPin, call as call0 } from "./helpers.mjs";

const only = (on, ...a) => !lacks((k) => on.includes(k), ...a, {});
test("bản ghi chưa có khóa mới thì theo quyền cũ; đã có khóa thì giữ đúng khóa", () => {
  const f = (r, role) => { const x = fillRights(r, role); return Object.keys(x).filter((k) => x[k] && !(k in r)).sort(); };
  assert.deepEqual(f({ i_edit: true }, "sales"), ["d_del", "f_edit", "l_cong"]);
  assert.deepEqual(f({ p_edit: true, s_out: true, r_view: true }, "sales"), ["s_count", "s_pickok", "s_price", "y_fund"]);
  assert.deepEqual(f({ i_edit: true }, "shop"), ["d_del", "f_edit", "j_give", "l_cong", "y_draw"]);
  assert.deepEqual(f({}, "stock"), ["j_give", "l_cong"], "Thủ kho đang giao việc được thì vẫn giao được");
  assert.equal(fillRights({ i_edit: true, f_edit: false }, "sales").f_edit, false);
});
test("vai trò mẫu: Quản lý sản xuất không bán hàng, thu chi, lãi; Kế toán không sửa kho, phiếu; rút tiền chỉ Chủ shop", () => {
  const p = cleanRights("prod"), k = cleanRights("acct");
  for (const x of ["s_out", "s_in", "k_view", "k_pay", "i_view", "i_edit", "r_view", "r_profit", "p_cost", "y_fund"]) assert.equal(p[x], false, "prod " + x);
  for (const x of ["m_edit", "m_done", "m_pay", "f_edit", "j_give"]) assert.equal(p[x], true, "prod " + x);
  for (const x of ["s_out", "s_in", "p_edit", "p_add", "s_count", "f_edit", "m_edit", "o_edit", "o_cancel", "s_pickok"]) assert.equal(k[x], false, "acct " + x);
  for (const x of ["k_pay", "i_edit", "r_profit", "y_fund", "m_pay"]) assert.equal(k[x], true, "acct " + x);
  assert.equal(cleanRights("acct", { y_draw: true, i_edit: true }).y_draw, false);
  assert.ok(RIGHT_KEYS.filter((x) => x !== "a_staff").every((x) => cleanRights("shop")[x]));
});
test("xóa vải, NVL, NCC vải, xưởng cần thêm quyền xóa danh mục; thêm, sửa thì không", () => {
  for (const [c, k] of [["mats", "f_edit"], ["msup", "f_edit"], ["munits", "m_edit"]]) {
    assert.deepEqual([only([k], "del", c, "x", { name: "a" }, undefined), only([k, "d_del"], "del", c, "x", { name: "a" }, undefined), only(["d_del"], "del", c, "x", { name: "a" }, undefined)], [false, true, false], c);
    assert.equal(only([k], "set", c, "x", undefined, { name: "a" }), true, c + " thêm");
  }
});
test("không có quyền Sửa giá bán: chỉ nhận giá tự điền, giá theo loại khách, giá trên phiếu sắp hàng, giá cũ của phiếu", () => {
  const db = { products: { A: { price: 200, priceW: 150 } }, partners: { k: {}, w: { ctype: "w" } }, moves: { m: { type: "out", partner: "k", at: 5, lines: [{ code: "A", color: "Đen", size: "S", unit: 180 }] } }, picks: { p: { status: "open", partner: "k", lines: [{ code: "A", unit: 170 }] } } };
  const ban = (partner, unit, prev, o = {}) => priceBad(db, "moves", prev, { type: "out", reason: "store", partner, lines: [{ code: "A", color: "Đen", size: "S", qty: 1, unit }], ...o });
  for (const [p, u] of [["k", 180], ["k", 200], ["k", 170], ["w", 150], ["", 200]]) assert.equal(ban(p, u), "", p + u);
  assert.match(ban("k", 100), /chưa được cấp quyền sửa giá bán.*A Đen S: giá là 180/);
  assert.match(ban("", 0), /sửa giá bán/, "bán giá 0");
  assert.equal(ban("", 0, null, { reason: "gift" }), "", "xuất tặng");
  assert.equal(ban("w", 99, { lines: [{ code: "A", color: "Đen", size: "S", unit: 99 }] }), "", "giá đã có trên phiếu đang sửa");
  assert.equal(priceBad(db, "moves", null, { type: "in", lines: [{ code: "A", unit: 1 }] }), "", "phiếu nhập");
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kamy-quyen-")), PW = "matkhau1", PIN = "2468";
let s, own;
const call = (ck, p, b) => call0(s.base, ck, p, b);
const ghi = async (ck, c, id, data) => (await call(ck, "/api/set", { c, id, data })).status;
const snap = async (ck) => {
  const ac = new AbortController(), r = await fetch(s.base + "/api/events", { signal: ac.signal, headers: { cookie: ck } }), rd = r.body.getReader();
  for (let buf = ""; ;) { buf += new TextDecoder().decode((await rd.read()).value); const m = buf.match(/event: snapshot\ndata: (.*)\n\n/); if (m) { ac.abort(); return JSON.parse(m[1]); } }
};
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  for (const [c, id, d] of [["products", "AO", { code: "AO", name: "Áo", price: 200, cost: 5, colors: ["Đen"], sizes: ["S"], stock: { Đen__S: 50 } }], ["partners", "k1", { kind: "customer", name: "Lan" }], ["capital", "v1", { kind: "inv", amount: 9, at: 1 }], ["payments", "t1", { partner: "k1", amount: 7, method: "cash", at: 1 }]]) assert.equal(await ghi(own, c, id, d), 200);
});
after(() => s?.stop());

test("API: Quản lý sản xuất ghi được vải, xưởng, không ghi chi phí, bán hàng; máy không nhận thu chi, vốn", async () => {
  const p = await mkAcc(s.base, own, { user: "qlsx", role: "prod" });
  assert.deepEqual([await ghi(p.cookie, "mats", "v1", { code: "V1", name: "Vải", at: 1 }), await ghi(p.cookie, "munits", "x1", { stage: "may", name: "Xưởng 1" })], [200, 200]);
  assert.deepEqual([await ghi(p.cookie, "capital", "c1", { kind: "exp", amount: 1 }), await ghi(p.cookie, "moves", "b1", { type: "out", reason: "store", partner: "k1", lines: [{ code: "AO", color: "Đen", size: "S", qty: 1, unit: 200 }], at: 1 }), await ghi(p.cookie, "payments", "t2", { amount: 1 })], [403, 403, 403]);
  const d = await snap(p.cookie);
  assert.deepEqual([Object.keys(d.capital || {}), Object.keys(d.payments || {}), !!d.products.AO, !!d.mats.v1], [[], [], true, true]);
  assert.equal((await call(p.cookie, "/api/workers")).status, 200, "giao việc cắt được");
});
test("API: Kế toán ghi được chi phí, thu nợ; không nhập vải, không kiểm kê, không lập phiếu, không rút tiền", async () => {
  const k = await mkAcc(s.base, own, { user: "ketoan", role: "acct" });
  assert.deepEqual([await ghi(k.cookie, "capital", "c2", { kind: "exp", cat: "Khác", amount: 1, at: 1 }), await ghi(k.cookie, "payments", "t3", { partner: "k1", amount: 1, method: "cash", dir: "in", at: 1 })], [200, 200]);
  assert.deepEqual([await ghi(k.cookie, "mats", "v2", { code: "V2", name: "Vải 2" }), await ghi(k.cookie, "moves", "a1", { type: "adj", lines: [], at: 1 }), await ghi(k.cookie, "capital", "r1", { kind: "draw", amount: 1, at: 1 })], [403, 403, 403]);
});
test("API: tắt quyền Sửa giá bán thì server từ chối giá khác, giá tự điền vẫn bán được; bật lại thì bán được", async () => {
  const b = await mkAcc(s.base, own, { user: "ban", role: "sales", rights: { s_out: true, s_price: false } });
  const ban = (id, unit) => call(b.cookie, "/api/set", { c: "moves", id, data: { type: "out", reason: "store", partner: "k1", lines: [{ code: "AO", color: "Đen", size: "S", qty: 1, unit }], at: 1 } });
  const r = await ban("g1", 150); assert.equal(r.status, 422); assert.match(r.body.error, /sửa giá bán/);
  assert.equal((await ban("g2", 200)).status, 200);
  assert.equal((await call(own, "/api/accounts/update", { uid: b.uid, rights: { s_out: true, s_price: true } })).status, 200);
  assert.equal((await ban("g3", 150)).status, 200);
});
test("API: tắt quyền Giao việc của Thủ kho thì không giao việc được nữa", async () => {
  const t = await mkAcc(s.base, own, { user: "kho", role: "stock" });
  const cat = await mkAcc(s.base, own, { user: "cat", role: "cut" });
  assert.equal(await ghi(own, "cutords", "o1", { status: "open", no: 1, lines: [], at: 1 }), 200);
  const giao = () => call(t.cookie, "/api/job/assign", { k: "cut", kind: "cut", id: "o1", to: cat.uid, uid: cat.uid });
  const co = (await giao()).status; assert.notEqual(co, 403);
  assert.equal((await call(own, "/api/accounts/update", { uid: t.uid, rights: { ...cleanRights("stock"), j_give: false } })).status, 200);
  assert.equal((await giao()).status, 403);
});
test("trang phục vụ: vải, NVL kiểm f_edit; chi phí, trả tiền giữ i_edit; nút Rút tiền theo y_draw", async () => {
  const html = await (await fetch(s.base + "/", { headers: { cookie: own } })).text(), src = fs.readFileSync(new URL("../local/server.mjs", import.meta.url), "utf8");
  const ten = (v) => [...src.match(new RegExp(v + " = new Set\\(\\[([^\\]]*)"))[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
  const o = {}; let fn = "";
  for (const m of html.matchAll(/function (\w+)\(|R\('([if]_edit)'\)/g)) if (m[1]) fn = m[1]; else (o[fn] ||= new Set()).add(m[2]);
  for (const f of ten("MONEY")) { assert.ok(html.includes("function " + f + "("), f + " còn trong app"); assert.ok(!o[f]?.has("f_edit"), f + " không theo f_edit"); }
  for (const f of ten("EITHER")) assert.deepEqual([...(o[f] || [])].sort(), ["f_edit", "i_edit"], f);
  for (const f of ["matForm", "fabForm", "bomEdit"]) assert.deepEqual([...(o[f] || [])], ["f_edit"], f);
  assert.deepEqual([...o.capForm, ...o.payItem], ["i_edit", "i_edit"]);
  assert.ok(html.includes("${admin&&R('y_draw')?'<button class=\"btn\" data-tqrut>") && html.includes("['s_pickok','Chuyển phiếu sắp hàng thành phiếu bán']"), "cả nhóm quyen_tach đã khớp");
});
