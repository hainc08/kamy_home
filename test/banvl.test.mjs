// Bán lại vải, NVL có khách, công nợ chung (CR-102): luật ở local/banvl.mjs và đường ghi của server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startServer, login, call, mkAcc, setPin, ticket, seedUsers, newPw, tmpDir } from "./helpers.mjs";
import { bvBad, bvSync, bvBoot, bvBaoCao } from "../local/banvl.mjs";

const DB = () => ({ partners: { k1: { name: "Lan", kind: "customer" }, n1: { name: "NCC", kind: "supplier" } }, mats: { V: { code: "V1", name: "Kaki", unit: "m", fab: true }, C: { code: "C1", unit: "cái" } }, matmv: {}, msell: {}, payments: {} });
const X = (xr, o = {}) => ({ type: "use", at: 5, by: "u", byName: "U", lines: [{ mat: "V", qty: 10, price: 40 }], xr: { kind: "sell", to: "Lan", partner: "k1", amount: 1000, method: "cash", ...xr }, ...o });

test("bán nợ phải có khách còn dùng; tiền trả ngay từ 0 đến tiền bán; phiếu cũ không khách vẫn ghi được", () => {
  const db = DB(), m = (x) => bvBad(db, null, x);
  assert.equal(m(X({ paid: 0 })), ""); assert.equal(m(X({ paid: 1000 })), ""); assert.equal(m(X({ partner: undefined })), "");
  for (const x of [X({ paid: -1 }), X({ paid: 1001 }), X({ paid: "5" }), X({ paid: 0, partner: undefined }), X({ partner: "n1" }), X({ partner: "khong" }), X({ partner: "__proto__" })]) assert.notEqual(m(x), "");
  assert.match(bvBad(db, null, X({}), () => false), /Dùng chung/); assert.equal(bvBad(db, X({ partner: "khong" }), X({ partner: "khong" }, { note: "sửa ghi chú" })), "", "phần xr không đổi thì không xét lại");
});
test("ghi kèm: tóm tắt không có giá vốn, phiếu thu đúng số trả ngay; xóa phiếu thì bỏ cả hai; nạp sao lưu không sinh phiếu thu", () => {
  const db = DB(), x = X({ paid: 300 }), o = bvSync(db, "p", undefined, x); assert.deepEqual(o.map((z) => [z.c, z.id]), [["msell", "p"], ["payments", "ms-p"]]);
  assert.ok(!/price|40/.test(JSON.stringify(o[0].data))); assert.deepEqual([o[1].data.amount, o[1].data.dir, o[1].data.partner, o[1].data.mat, o[1].data.at], [300, "in", "k1", "p", 5]);
  db.msell.p = o[0].data; db.payments["ms-p"] = o[1].data; db.matmv.p = x;
  assert.deepEqual(bvSync(db, "p", x, { ...x, editedAt: 9 }), []); assert.deepEqual(bvSync(db, "p", x, undefined).map((z) => z.kind + z.c), ["delmsell", "delpayments"]);
  assert.deepEqual(bvSync(DB(), "p", undefined, X({ paid: 0 })).map((z) => z.c), ["msell"]); assert.equal(bvSync(DB(), "p", undefined, X({})).at(-1).data.amount, 1000, "không ghi paid là trả đủ");
  assert.deepEqual(bvSync(DB(), "p", undefined, x, true).map((z) => z.c), ["msell"]); assert.deepEqual(bvSync(DB(), "p", undefined, X({ partner: undefined })), []);
  const d2 = DB(); d2.matmv.p = x; d2.msell.cu = { partner: "k1" }; assert.deepEqual(bvBoot(d2).map((z) => z.kind + z.id), ["setp", "delcu"]);
});
test("báo cáo mua bán: tách vải, NVL; lãi, còn nợ, theo từng khách và nhà cung cấp; không tính xuất dùng, tồn đầu kỳ", () => {
  const db = DB(), MMV = [{ id: "m", type: "buy", at: 1, supId: "s", lines: [{ mat: "V", qty: 100, price: 40 }] }, { id: "o", type: "buy", ot: 1, at: 1, lines: [{ mat: "V", qty: 9, price: 40 }] }, { id: "d", type: "use", at: 2, lines: [{ mat: "V", qty: 5, price: 40 }] },
    { id: "r", type: "use", at: 3, lines: [{ mat: "V", qty: 1, price: 40 }], xr: { kind: "ret", sup: "s", supName: "Hải", amount: 40 } }, { ...X({}), id: "a" }, { ...X({ partner: undefined, to: "Khách qua đường", amount: 90 }), id: "b", lines: [{ mat: "C", qty: 10, price: 5 }] }];
  const d = { MMV, MATS: db.mats, amt: (x) => x.lines.reduce((v, l) => v + l.qty * l.price, 0), no: { a: 700 }, khach: (i) => db.partners[i].name, ncc: (x) => [x.supId, "Hải"] }, R = bvBaoCao(d, 0, 99);
  assert.deepEqual([R.mua, R.tra, R.ban, R.von, R.lai, R.thu, R.no, R.nBan], [4000, 40, 1090, 450, 640, 390, 700, 2]); assert.deepEqual(R.KH.map((k) => [k.id, k.ten, k.tien, k.no]), [["k1", "Lan", 1000, 700], ["", "Khách qua đường", 90, 0]]); assert.deepEqual(R.NCC.map((k) => [k.ten, k.mua, k.tra, k.n]), [["Hải", 4000, 40, 2]]);
  assert.equal(bvBaoCao(d, 0, 99, "nvl").ban, 90); assert.equal(bvBaoCao(d, 0, 99, "vai").ban, 1000); assert.equal(bvBaoCao(d, 6, 99).ban, 0);
});

test("server: ghi phiếu bán nợ thì công nợ, phiếu thu đi kèm; người không xem được vải vẫn nhận bản tóm tắt; sửa, xóa đi theo", async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]); const S = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } });
  try {
    const own = (await login(S.base, "chu", pw)).cookie, set = (c, id, data, x) => call(S.base, own, "/api/set", { c, id, data, ...x }), snap = async (ck) => (await call(S.base, ck, "/api/snapshot")).body; await setPin(S.base, own, "2468");
    const DU = (s) => { const d = s.docs || s.snapshot || s; return [Object.values(d.msell || {}), Object.values(d.payments || {})]; };
    for (const [id, p] of Object.entries(DB().partners)) assert.equal((await set("partners", id, p)).status, 200); assert.equal((await set("mats", "V", { ...DB().mats.V, stock: 100, price: 40 })).status, 200);
    const nv = await mkAcc(S.base, own, { user: "nv", role: "sales", rights: { s_out: true, k_view: true, i_view: false, i_edit: false } });
    assert.equal((await set("matmv", "p", X({ paid: 1001 }))).status, 422); assert.equal((await set("matmv", "p", X({ paid: 300 }))).status, 200);
    for (const ck of [own, nv.cookie]) { const [m, y] = DU(await snap(ck)); assert.deepEqual([m.map((x) => [x.partner, x.amount]), y.map((x) => [x.partner, x.amount, x.mat])], [[["k1", 1000]], [["k1", 300, "p"]]]); assert.ok(!/price|cost/.test(JSON.stringify(m))); }
    assert.equal((await set("msell", "gia", { partner: "k1", amount: 1 })).status, 403, "không ghi thẳng bản tóm tắt"); assert.equal((await call(S.base, own, "/api/delete", { c: "partners", id: "k1" })).status, 409, "khách còn phiếu");
    const act = { tk: await ticket(S.base, own, "2468") }, r = await call(S.base, own, "/api/delete", { c: "matmv", id: "p", act }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual(DU(await snap(own)), [[], []]);
  } finally { await S.stop(); }
});
