// CR-051: đọc bảng tồn đầu kỳ từ Excel; nhân viên chi nhánh nhập tồn đầu kỳ của chi nhánh mình
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc } from "./helpers.mjs";
import { xlParse, xlQty, xlCells, xlTemplate, xlNew, xlNewTpl, xlFill, xlFillTpl, xlNum, XL_HELP } from "../local/tonexcel.mjs";
import { save } from "../local/openstock.mjs";
import { codeBad } from "../local/dupcheck.mjs";

const P = { "AO-01": { code: "AO-01", colors: ["Đen", "Trắng"], sizes: ["S", "M"] }, B2: { code: "B2", colors: ["Be"], sizes: [] }, OLD: { code: "OLD", colors: ["Be"], sizes: ["S"], stop: true } };
const errs = (r) => r.rows.filter((x) => x.err).map((x) => [x.n, x.err]);
test("nhận cột theo tiêu đề, không phân biệt hoa thường; dòng trống số bỏ qua", () => {
  const r = xlParse([["Bảng tồn"], ["Số lượng", "MÃ HÀNG", "Size", "Màu"], [5, "ao-01", "s", "đen"], ["", "AO-01", "M", "Đen"], [0, "AO-01", "M", "Đen"], ["1.200", "B2", "", "be"]], P);
  assert.deepEqual([r.ok, r.bad, r.sum], [2, 0, 1205]); assert.deepEqual(xlCells(r.rows), { "AO-01": { "Đen__S": 5 }, B2: { "Be__": 1200 } });
});
test("không có tiêu đề: mã, màu, size, số lượng; dòng trùng cộng dồn", () => {
  const r = xlParse([["AO-01", "Đen", "S", 5], ["AO-01", "Đen", "S", 3], ["AO-01", "Đen", "SL tổng", 2]], P);
  assert.equal(r.rows[1].dup, 1); assert.deepEqual(xlCells(r.rows), { "AO-01": { "Đen__S": 8, "Đen__": 2 } });
});
test("dòng sai báo đúng chỗ, không nhập", () => {
  const r = xlParse([["Mã", "Màu", "Size", "SL"], ["X9", "Đen", "S", 1], ["AO-01", "Tím", "S", 1], ["AO-01", "", "S", 1], ["AO-01", "Đen", "XL", 1], ["AO-01", "Đen", "S", -2], ["AO-01", "Đen", "S", 1.5], ["AO-01", "Đen", "S", "nhiều"], ["", "Đen", "S", 4], ["AO-01", "Đen", "M", 4]], P);
  assert.deepEqual([r.ok, r.bad], [1, 8]); assert.deepEqual(errs(r).map((x) => x[0]), [2, 3, 4, 5, 6, 7, 8, 9]);
  assert.match(errs(r)[0][1], /Không có mã X9/); assert.match(errs(r)[1][1], /Không có màu Tím.*Đen, Trắng/); assert.match(errs(r)[3][1], /Không có size XL/); assert.match(errs(r)[4][1], /số nguyên/); assert.deepEqual(xlCells(r.rows), { "AO-01": { "Đen__M": 4 } });
});
test("số lượng và file mẫu", () => {
  assert.deepEqual([xlQty("1,200"), xlQty(" 7 "), xlQty(null), xlQty("1.5"), xlQty(2e7)], [{ q: 1200 }, { q: 7 }, { empty: true }, { bad: true }, { bad: true }]);
  const T = xlTemplate(P); assert.deepEqual(T, [["Mã hàng", "Màu", "Size", "Số lượng"], ["AO-01", "Đen", "S", ""], ["AO-01", "Đen", "M", ""], ["AO-01", "Trắng", "S", ""], ["AO-01", "Trắng", "M", ""], ["B2", "Be", "", ""]]);
  assert.equal(xlParse(T, P).rows.length, 0);
});

/* CR-091: tạo mã mới và điền tồn vải, NVL từ file */
const T0 = { has: (c) => c === "CU", codeBad }, W0 = { uid: "u", name: "U", edit: true, sell: true, make: true, add: true };
const luu = (body) => { const r = save({ products: {}, mats: {} }, { a: "save", key: "abcdefgh12", at: 5, ...body }, W0, 10); assert.equal(r.error, undefined); return Object.fromEntries(r.ops.map((o) => [o.c + "/" + o.id, o.data])); };
test("số có phần lẻ", () => { assert.deepEqual([xlNum("1.200"), xlNum("1,5"), xlNum("1.234,5"), xlNum(90.5), xlNum(""), xlNum("nhiều")], [1200, 1.5, 1234.5, 90.5, null, NaN]); });
test("tạo mã hàng: gộp dòng cùng mã, dòng có số chỉ một màu một size; server nhận đúng gói", () => {
  const r = xlNew([["Mã hàng", "Tên hàng", "Màu", "Size", "Số lượng", "Giá vốn", "Giá bán"], ["ao 01", "Áo", "Đen", "S", 20, 90000, "180.000"], ["AO-01", "", "đen", "M", 15], ["QU5", "Quần", "Be, Nâu", "28, 29", "", 1, 2]], "p", T0);
  assert.deepEqual([r.ok, r.bad, r.codes, r.sum], [3, 0, 2, 35]);
  assert.deepEqual(r.body.products[0], { code: "AO-01", name: "Áo", price: 180000, cost: 90000, colors: ["Đen"], sizes: ["S", "M"] });
  const o = luu(r.body); assert.deepEqual(o["products/AO-01"].stock, { "Đen__S": 20, "Đen__M": 15 }); assert.deepEqual([o["products/QU5"].colors, o["products/QU5"].stock], [["Be", "Nâu"], {}]);
  assert.equal(Object.keys(o).filter((k) => k.startsWith("moves/")).length, 1);
});
test("tạo mã vải, mã NVL; chỉ tạo mã không số lượng thì server vẫn nhận", () => {
  const f = xlNew([["Mã vải", "Tên vải", "Màu", "Số mét", "Số cây", "Giá một mét"], ["K1", "Kaki", "Đen", 250, 3, 45000], ["K1", "", "Be", "90,5", "", ""]], "f", T0), o = luu(f.body);
  assert.deepEqual([o["mats/K1"].stock, o["mats/K1"].colors, o["mats/K1"].price, o["settings/openstock"].rows[0].cols], [340.5, ["Đen", "Be"], 45000, [{ color: "Đen", m: 250, n: 3 }, { color: "Be", m: 90.5, n: 1 }]]);
  const m = xlNew([["CUC", "Cúc", "cái", 5000, 300, "x", ""], ["TEM", "Tem", "", "", 150, "", "X"]], "m", T0), q = luu(m.body);
  assert.deepEqual([q["mats/CUC"].stock, q["mats/CUC"].nvMay, q["mats/CUC"].nvHt, q["mats/TEM"].unit, q["mats/TEM"].nvHt], [5000, true, false, "cái", true]);
  const k = luu(xlNew([["TEM", "Tem", "", "", 150, "", "x"]], "m", T0).body); assert.equal(k["mats/TEM"].stock, 0);
});
test("dòng sai: cả mã đó không nhập, mã khác vẫn nhập", () => {
  const H = xlNewTpl("p")[0], e = (L, k = "p") => xlNew([xlNewTpl(k)[0], ...L], k, T0).rows.map((r) => r.err || "");
  const r = xlNew([H, ["A1", "", "Đen", "S", 5], ["A1", "", "Đỏ", "S", -1], ["A2", "", "Đen", "S", 1]], "p", T0); assert.deepEqual([r.ok, r.bad, r.body.products.map((x) => x.code)], [1, 2, ["A2"]]); assert.match(r.rows[0].err, /dòng khác bị sai/);
  for (const [L, re] of [[["CU", "", "Đen", "S"], /đã có/], [["Áo", "", "Đen", "S"], /không dấu/], [["", "x"], /Thiếu mã/], [["A", "", "", "S"], /Thiếu màu/], [["A", "", "Đen", ""], /Thiếu size/], [["A", "", "Đen, Be", "S", 5], /một màu, một size/], [["A", "", "Đen", "S", 1.5], /số nguyên/], [["A", "", "Đen", "S", 1, "x"], /Giá vốn/]]) assert.match(e([L])[0], re, L.join());
  assert.match(e([["A", "", "Đen", "S", 1, 5], ["A", "", "Đen", "M", 1, 6]])[1], /khác dòng/); assert.match(e([["N", "", "", 5]], "m")[0], /Đánh x/); assert.match(e([["N", "", "", 5, "", "x"], ["N", "", "", 5, "", "x"]], "m")[1], /Trùng mã/);
});
test("điền tồn đầu kỳ vải, NVL đã có; file mẫu và ví dụ đọc lại được", () => {
  const M = { V1: { code: "V1", name: "Kaki", fab: true, colors: ["Đen", "Be"] }, C1: { code: "C1", name: "Cúc", unit: "cái" } };
  const t = xlFillTpl("f", M); assert.deepEqual(t, [["Mã vải", "Tên vải", "Màu", "Số mét", "Số cây"], ["V1", "Kaki", "Đen", "", ""], ["V1", "Kaki", "Be", "", ""]]); assert.equal(xlFill(t, "f", M).rows.length, 0);
  t[1][3] = 100.5; t[1][4] = 2; const r = xlFill([...t, ["v1", "", "be", 10, ""], ["V1", "", "Tím", 5], ["C1", "", "", 5]], "f", M);
  assert.deepEqual([r.ok, r.bad, r.sum, r.cells], [2, 2, 110.5, { V1: { "Đen": { m: 100.5, n: 2 }, Be: { m: 10, n: 1 } } }]);
  assert.deepEqual(xlFill([["C1", "", "", "1.500"]], "m", M).cells, { C1: 1500 });
  for (const k of ["p", "f", "m"]) { const i = XL_HELP[k].findIndex((x) => x[0] === "Ví dụ"); assert.equal(xlNew(XL_HELP[k].slice(i + 1), k, T0).bad, 0, k); assert.equal(xlNew(xlNewTpl(k), k, T0).rows.length, 0); }
});

const dir = tmpDir(), pw = newPw(), EM = "boss@test.local"; let s, own, nv, no;
before(async () => {
  seedUsers(dir, [{ email: EM, pw }]); s = await startServer({ dir, env: { OWNER_EMAILS: EM } }); own = (await login(s.base, "boss", pw)).cookie;
  const put = async (c, id, data) => assert.equal((await call(s.base, own, "/api/set", { c, id, data, bulk: true })).status, 200, c);
  nv = await mkAcc(s.base, own, { user: "nv1", name: "NV", role: "sales", rights: { f_edit: true, p_view: true } }); no = await mkAcc(s.base, own, { user: "nv2", name: "NV2", role: "sales", rights: { s_in: true, p_view: true } });
  await put("products", "A", { code: "A", name: "A", colors: ["Đen"], sizes: ["S"], stock: {}, cost: 50000, createdAt: 1 }); await put("branches", "b1", { name: "Q1", staff: [nv.uid, no.uid], at: 1 }); await put("branches", "b2", { name: "Q2", staff: [], at: 1 });
});
after(() => s?.stop());
const ot = (ck, rows, k, x = {}) => call(s.base, ck, "/api/openstock", { a: "save", key: "khoathu0" + k, at: 5, rows, ...x });
const row = (br, qty) => ({ k: "b", br, lines: [{ code: "A", color: "Đen", size: "S", qty }] });
test("nhân viên chi nhánh có quyền: chỉ nhập được nơi mình, không ghi thẳng, không tạo mã", async () => {
  assert.equal((await ot(own, [row("b2", 9)], 1)).status, 200);
  assert.equal((await ot(nv.cookie, [row("b1", 4)], 2)).status, 200);
  assert.equal((await ot(nv.cookie, [row("b2", 4)], 3)).status, 403); assert.equal((await ot(nv.cookie, [{ k: "p", code: "A", lines: row("", 4).lines }], 4)).status, 403);
  assert.equal((await ot(nv.cookie, [row("b1", 1)], 5, { products: [{ code: "MOI", colors: ["x"], sizes: ["S"] }] })).status, 403);
  assert.equal((await ot(no.cookie, [row("b1", 1)], 6)).status, 403);
  assert.ok([403, 404].includes((await call(s.base, nv.cookie, "/api/set", { c: "settings", id: "openstock", data: { rows: [] } })).status));
});
test("dữ liệu gửi xuống: chỉ dòng của chi nhánh mình, không có giá vốn; thiếu quyền thì không có", async () => {
  const snap = async (ck) => {
    const ac = new AbortController(), rd = (await fetch(s.base + "/api/events", { headers: { cookie: ck }, signal: ac.signal })).body.getReader(), dec = new TextDecoder(); let t = "", m;
    while (!(m = /event: snapshot\r?\ndata: (.*)\n/.exec(t))) { const x = await rd.read(); if (x.done) throw new Error("đứt kết nối"); t += dec.decode(x.value, { stream: true }); }
    ac.abort(); return JSON.parse(m[1]);
  }, find = (o) => o.settings?.openstock;
  const a = find(await snap(nv.cookie)), b = find(await snap(no.cookie)); assert.equal(b, undefined);
  assert.deepEqual([a.rows.length, a.rows[0].br, a.rows[0].val, a.rows[0].lines[0].qty, a.rows[0].lines[0].cost], [1, "b1", undefined, 4, undefined]);
});
