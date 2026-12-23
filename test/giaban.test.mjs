// CR-008 phần B, D: giá tự điền theo khách, giá lẻ và giá buôn của từng nơi (docs/spec/01 mục 1.4).
import { test } from "node:test";
import assert from "node:assert/strict";
import { salePrice, lastSale, tierPrice, branchPrice, bpriceBad } from "../local/giaban.mjs";

const A01 = (o = {}) => ({ code: "A01", colors: ["Đen", "Trắng"], sizes: ["S", "M"], price: 200000, ...o });
const PA = { lan: { kind: "customer", name: "Lan" }, hoa: { kind: "customer", name: "Hoa" }, buon: { kind: "customer", name: "Buôn", ctype: "w" } };
const out = (o) => ({ type: "out", partner: "lan", at: 100, lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 180000 }], ...o });
const base = (o = {}) => ({ P: { A01: A01() }, MV: [], BM: [], PA, BP: {}, code: "A01", color: "Đen", size: "S", ...o });

test("bán cho Lan 180.000: lần sau Lan tự điền 180.000, khách khác 200.000", () => {
  const MV = [out()];
  assert.equal(salePrice(base({ MV, partner: "lan" })).unit, 180000);
  assert.equal(salePrice(base({ MV, partner: "hoa" })).unit, 200000);
  assert.equal(salePrice(base({ MV, partner: "" })).unit, 200000);
});

test("sửa phiếu sau cùng là giá gần nhất; hủy phiếu thì về lần trước", () => {
  const MV = [out({ at: 100 }), out({ at: 50, editedAt: 200, lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 175000 }] })];
  assert.equal(salePrice(base({ MV, partner: "lan" })).unit, 175000);
  MV[1].status = "deleted";
  assert.equal(salePrice(base({ MV, partner: "lan" })).unit, 180000);
});

test("đúng màu, size trước; rồi cùng màu; rồi cùng mã", () => {
  const MV = [out({ at: 300, lines: [{ code: "A01", color: "Trắng", size: "M", qty: 1, unit: 150000 }] }), out({ at: 100, lines: [{ code: "A01", color: "Đen", size: "M", qty: 1, unit: 160000 }] })];
  assert.equal(salePrice(base({ MV, partner: "lan", color: "Đen", size: "S" })).unit, 160000);
  assert.equal(salePrice(base({ MV, partner: "lan", color: "Trắng", size: "M" })).unit, 150000);
  assert.equal(salePrice(base({ MV, partner: "lan", color: "Xanh", size: "S" })).unit, 150000);
});

test("bỏ phiếu bán thanh lý, dòng 0 đ, phiếu nhập", () => {
  const MV = [out({ note: "Bán thanh lý", lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 1000 }] }), out({ lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 0 }] }), out({ type: "in", partner: "lan" })];
  assert.equal(lastSale({ MV, BM: [], br: "", partner: "lan", code: "A01", color: "Đen", size: "S" }), null);
});

test("chi nhánh B nhớ riêng: B bán Lan 190.000, xưởng vẫn 175.000", () => {
  const MV = [out({ lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 175000 }] })];
  const BM = [out({ br: "B", lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 190000 }] })];
  assert.equal(salePrice(base({ MV, BM, br: "B", partner: "lan" })).unit, 190000);
  assert.equal(salePrice(base({ MV, BM, br: "", partner: "lan" })).unit, 175000);
  assert.equal(salePrice(base({ MV, BM, br: "C", partner: "lan" })).unit, 200000);
});

test("đổi giá lẻ sau lần bán: vẫn điền giá cũ của khách, báo giá đã đổi", () => {
  const MV = [out({ at: 100, lines: [{ code: "A01", color: "Đen", size: "S", qty: 1, unit: 175000 }] })];
  const r = salePrice(base({ MV, P: { A01: A01({ price: 220000, priceAt: 500 }) }, partner: "lan" }));
  assert.equal(r.unit, 175000);
  assert.equal(r.changed, true);
  assert.equal(r.tier.price, 220000);
  assert.equal(salePrice(base({ MV, P: { A01: A01({ price: 220000, priceAt: 500 }) }, partner: "hoa" })).unit, 220000);
  assert.equal(salePrice(base({ MV, P: { A01: A01({ price: 220000, priceAt: 50 }) }, partner: "lan" })).changed, false); // đổi trước lần bán
});

test("giá buôn: khách buôn 170.000, khách lẻ 200.000; chưa có giá buôn thì theo giá lẻ", () => {
  const P = { A01: A01({ priceW: 170000 }) };
  assert.equal(salePrice(base({ P, partner: "buon" })).unit, 170000);
  assert.equal(salePrice(base({ P, partner: "hoa" })).unit, 200000);
  assert.equal(salePrice(base({ partner: "buon" })).unit, 200000);
});

test("chi nhánh B đặt giá lẻ 230.000: khách lẻ ở B 230.000, xưởng và C 200.000, khách buôn ở B vẫn 170.000", () => {
  const P = { A01: A01({ priceW: 170000 }) }, BP = { "B__A01": { br: "B", code: "A01", r: 230000, at: 9 } };
  assert.equal(salePrice(base({ P, BP, br: "B", partner: "hoa" })).unit, 230000);
  assert.equal(salePrice(base({ P, BP, br: "B", partner: "" })).unit, 230000);
  assert.equal(salePrice(base({ P, BP, br: "", partner: "hoa" })).unit, 200000);
  assert.equal(salePrice(base({ P, BP, br: "C", partner: "hoa" })).unit, 200000);
  assert.equal(salePrice(base({ P, BP, br: "B", partner: "buon" })).unit, 170000);
  assert.equal(salePrice(base({ BP, br: "B", partner: "buon" })).unit, 230000); // chưa có giá buôn nào: giá lẻ của nơi bán
});

test("giá chi nhánh trống ô nào thì ô đó theo giá xưởng; bản mới nhất thắng", () => {
  const p = A01({ priceW: 170000 });
  assert.deepEqual(tierPrice(p, { r: 0, w: 160000 }, false).price, 200000);
  assert.deepEqual(tierPrice(p, { r: 0, w: 160000 }, true).price, 160000);
  const BP = { a: { br: "B", code: "A01", r: 1, at: 1 }, b: { br: "B", code: "A01", r: 2, at: 5 } };
  assert.equal(branchPrice(BP, "B", "A01").r, 2);
});

test("luật ghi bprice: chỉ nơi mình, cần quyền; Admin, Chủ shop mọi nơi; dữ liệu sai 400", () => {
  const db = { branches: { B: { name: "B" }, C: { name: "C" }, X: { status: "deleted" } }, products: { A01: A01() } };
  const d = { br: "B", code: "A01", r: 230000, w: null, at: 1 };
  assert.equal(bpriceBad(db, "B__A01", undefined, d, { place: "B", boss: false, right: true }), "");
  assert.equal(bpriceBad(db, "B__A01", undefined, d, { place: "B", boss: false, right: false }), 403);
  assert.equal(bpriceBad(db, "C__A01", undefined, { ...d, br: "C" }, { place: "B", boss: false, right: true }), 403);
  assert.equal(bpriceBad(db, "C__A01", undefined, { ...d, br: "C" }, { place: "main", boss: true, right: false }), "");
  assert.equal(bpriceBad(db, "B__A01", d, undefined, { place: "C", boss: false, right: true }), 403); // xóa giá của nơi khác
  assert.equal(bpriceBad(db, "X__A01", undefined, { ...d, br: "X" }, { place: "X", boss: true }), 400);
  assert.equal(bpriceBad(db, "B__Z", undefined, { ...d, code: "Z" }, { place: "B", boss: true }), 400);
  assert.equal(bpriceBad(db, "B__A01", undefined, { ...d, r: -5 }, { place: "B", boss: true }), 400);
  assert.equal(bpriceBad(db, "B__A01", undefined, { ...d, r: 1.5 }, { place: "B", boss: true }), 400);
  assert.equal(bpriceBad(db, "lung", undefined, d, { place: "B", boss: true }), 400);
  assert.equal(bpriceBad(db, "B__A01", d, { ...d, br: "C" }, { place: "B", boss: true }), 400);
});

import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";
import { cleanRights } from "../local/accounts.mjs";

test("quyền đổi giá chi nhánh: bản ghi cũ chưa có ô thì theo quyền bán hàng; vai trò mẫu có sẵn", () => {
  assert.equal(cleanRights("sales", { s_out: true }).b_price, true);
  assert.equal(cleanRights("sales", { s_out: false }).b_price, false);
  assert.equal(cleanRights("sales", { s_out: true, b_price: false }).b_price, false);
  assert.equal(cleanRights("stock").b_price, true);
  assert.equal(cleanRights("sales").b_price, true);
});

test("server: giá chi nhánh chỉ nơi mình, cần quyền và mật mã; Chủ shop đổi mọi nơi", async (t) => {
  const dir = tmpDir(), pw = newPw();
  seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify({ A01: A01({ name: "Áo", stock: {} }) }));
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); t.after(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, "2468");
  const nv = await mkAcc(s.base, own, { user: "q1", role: "sales", rights: { s_out: true } });
  const nv2 = await mkAcc(s.base, own, { user: "q1b", role: "sales", rights: { s_out: true, b_price: false } });
  const kho = await mkAcc(s.base, own, { user: "kho", role: "sales", rights: { s_out: true } });
  for (const [id, staff] of [["B", [nv.uid, nv2.uid]], ["C", []]]) assert.equal((await call(s.base, own, "/api/set", { c: "branches", id, data: { name: id, staff } })).status, 200);
  const put = async (ck, id, data, pin) => call(s.base, ck, "/api/set", { c: "bprice", id, data: { at: Date.now(), ...data }, ...(pin ? { act: { tk: await ticket(s.base, ck, pin, "Đổi giá") } } : {}) });
  assert.equal((await put(nv.cookie, "B__A01", { br: "B", code: "A01", r: 230000 })).status, 428, "đổi giá cần mật mã");
  let r = await put(nv.cookie, "B__A01", { br: "B", code: "A01", r: 230000 }, "2468"); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await put(nv.cookie, "C__A01", { br: "C", code: "A01", r: 1 }, "2468")).status, 403, "giá chi nhánh khác");
  assert.equal((await put(nv2.cookie, "B__A01", { br: "B", code: "A01", r: 2 }, "2468")).status, 403, "đã tắt quyền đổi giá");
  assert.equal((await put(kho.cookie, "B__A01", { br: "B", code: "A01", r: 3 }, "2468")).status, 403, "người cửa hàng chính không đổi giá chi nhánh");
  assert.equal((await put(own, "C__A01", { br: "C", code: "A01", r: 210000 }, "2468")).status, 200);
  assert.equal((await put(own, "C__A01", { br: "C", code: "A01", r: -1 }, "2468")).status, 400);
  const db = JSON.parse(fs.readFileSync(path.join(dir, "db", "bprice.json"), "utf8"));
  assert.equal(db["B__A01"].r, 230000); assert.equal(db["C__A01"].r, 210000);
  const del = await call(s.base, nv.cookie, "/api/delete", { c: "bprice", id: "C__A01", act: { tk: await ticket(s.base, nv.cookie, "2468", "Dùng lại giá xưởng") } });
  assert.equal(del.status, 403, "xóa giá chi nhánh khác");
});
