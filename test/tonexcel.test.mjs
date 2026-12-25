// CR-051: đọc bảng tồn đầu kỳ từ Excel; nhân viên chi nhánh nhập tồn đầu kỳ của chi nhánh mình
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, tmpDir, call, seedUsers, newPw, login, mkAcc } from "./helpers.mjs";
import { xlParse, xlQty, xlCells, xlTemplate } from "../local/tonexcel.mjs";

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
