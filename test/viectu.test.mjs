// CR-048: người giao ghi vị trí để hàng của cửa hàng chính. CR-049: người cắt tự lập phiếu cắt.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, call as call0, mkAcc, seedUsers, login, newPw, tmpDir, setPin } from "./helpers.mjs";
import { locSet, selfCut, canSelfCut, cutCodes } from "../local/viectu.mjs";

const DB = () => ({ accounts: { c1: { role: "cut" }, c2: { role: "cut", selfcut: false } }, cutjobs: {}, cutords: { k0: { status: "open", at: 1, by: "x", lines: [] } },
  products: { A1: { name: "Áo", colors: ["Đen", "Be"], price: 987654, cost: 456789, stock: { "Đen__S": 5 }, loc_main: "Kệ 3", loc_b1: "Tủ" }, A2: { colors: ["Đen"], stop: true } } });
const C1 = { uid: "c1", role: "cut", name: "Cắt 1" }, C2 = { uid: "c2", role: "cut", name: "Cắt 2" }, ID = "abcdefghij0123456789";
const L = [{ code: "A1", color: "Đen" }];

test("vị trí: chỉ đổi loc_main, máy khác vừa đổi thì chặn, quá dài thì chặn", () => {
  const db = DB();
  assert.deepEqual(locSet(db, { code: "A1", v: " Kệ 4 ", was: "Kệ 3", loc_b1: "x", price: 1 }), { data: { loc_main: "Kệ 4" } });
  assert.equal(locSet(db, { code: "A1", v: "Kệ 4", was: "Kệ 1" }).status, 409);
  assert.equal(locSet(db, { code: "A1", v: "a".repeat(201), was: "Kệ 3" }).status, 400);
  for (const code of ["ZZ", "__proto__", undefined]) assert.equal(locSet(db, { code, v: "a", was: "" }).status, 404);
});
test("tự cắt: phiếu nháp của chính mình, gửi lại không ra hai phiếu", () => {
  const db = DB(), r = selfCut(db, C1, { a: "new", id: ID, lines: [...L, ...L], note: " a  b " }, 9);
  assert.deepEqual(r.ops[0].data.lines, [{ code: "A1", color: "Đen", qty: 0 }]);
  assert.deepEqual([r.ops[0].data.by, r.ops[0].data.self, r.ops[0].data.note, r.ops[1].data.to, r.ops[1].data.title], ["c1", 1, "a b", "c1", "Phiếu cắt #2"]);
  for (const o of r.ops) db[o.c][o.id] = o.data;
  assert.deepEqual(selfCut(db, C1, { a: "new", id: ID, lines: L }), { ops: [] });
  assert.equal(selfCut(db, C2, { a: "drop", id: ID }).status, 403);
  assert.equal(selfCut(db, C1, { a: "drop", id: "k0" }).status, 403);
  assert.deepEqual(selfCut(db, C1, { a: "drop", id: ID }).ops.map((o) => [o.kind, o.c, o.data?.status]), [["set", "cutords", "deleted"], ["del", "cutjobs", undefined]]);
  db.cutords[ID].status = "done"; assert.equal(selfCut(db, C1, { a: "drop", id: ID }).status, 409);
});
test("tự cắt: quyền, dữ liệu sai", () => {
  const db = DB(), f = (u, b) => selfCut(db, u, { a: "new", id: ID, lines: L, ...b }).status;
  assert.equal(canSelfCut(db, C1), true); assert.equal(canSelfCut(db, { uid: "s", role: "ship" }), false);
  assert.equal(f(C2, {}), 403); assert.equal(f(C1, { id: "k0" }), 400); assert.equal(f(C1, { lines: [] }), 400);
  assert.equal(f(C1, { lines: [{ code: "A2", color: "Đen" }] }), 400); assert.equal(f(C1, { lines: [{ code: "A1", color: "Tím" }] }), 400);
  assert.doesNotMatch(JSON.stringify(cutCodes(db)), /987654|456789|A2|stock/);
});

const dir = tmpDir(), PW = newPw(), A = {};
let s, own;

const call = (c, p, b) => call0(s.base, c, p, b);
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn" } }); own = (await login(s.base, "chu", PW)).cookie;
  await setPin(s.base, own, "482913");
  for (const [k, role] of [["giao", "ship"], ["cat", "cut"], ["kho", "stock"]]) A[k] = await mkAcc(s.base, own, { user: k, role });
  const r = await call(own, "/api/set", { c: "products", id: "A1", data: { code: "A1", name: "Áo", colors: ["Đen"], sizes: ["S"], cost: 456789, price: 987654, stock: {}, loc_main: "Kệ 3", loc_b1: "Tủ" }, bulk: true }); assert.equal(r.status, 200);
});
after(() => s?.stop());

test("server: người giao ghi vị trí không cần mật mã, chỉ đúng một ô; vai trò khác bị chặn", async () => {
  assert.equal((await call(A.giao.cookie, "/api/viec/loc", { code: "A1", v: "Kệ 9", was: "Kệ 3", loc_b1: "hỏng" })).status, 200);
  const p = JSON.parse(fs.readFileSync(path.join(dir, "db", "products.json"), "utf8")).A1;
  assert.deepEqual([p.loc_main, p.loc_b1, p.cost, p.price], ["Kệ 9", "Tủ", 456789, 987654]);
  assert.equal((await call(A.cat.cookie, "/api/viec/loc", { code: "A1", v: "x", was: "Kệ 9" })).status, 403);
  assert.equal((await call(A.giao.cookie, "/api/set", { c: "products", id: "A1", data: {} })).status, 403);
});
test("server: tự cắt theo quyền bật tắt ở màn Nhân viên", async () => {
  const quyen = async () => (await call(own, "/api/accounts")).body.items.find((x) => x.uid === A.cat.uid).rights;
  assert.deepEqual(await quyen(), { m_edit: true });
  assert.equal((await call(A.cat.cookie, "/api/viec/tucat", { a: "new", id: ID, lines: L })).status, 200);
  const v = (await call(A.cat.cookie, "/api/viec")).body; assert.deepEqual([v.self, v.items[0].self, v.items[0].st], [true, 1, "doing"]);
  assert.equal((await call(A.giao.cookie, "/api/viec/tucat", { a: "new", id: ID + "1", lines: L })).status, 403);
  assert.equal((await call(own, "/api/accounts/update", { uid: A.cat.uid, rights: { m_edit: false } })).status, 200);
  assert.deepEqual(await quyen(), { m_edit: false });
  assert.equal((await call(A.cat.cookie, "/api/viec/tucat", { a: "new", id: ID + "2", lines: L })).status, 403);
  assert.equal((await call(A.cat.cookie, "/api/viec/tucat")).status, 403);
  assert.equal((await call(own, "/api/accounts/update", { uid: A.cat.uid, rights: { s_out: true } })).status, 400);
  assert.equal((await call(A.cat.cookie, "/api/viec/tucat", { a: "drop", id: ID })).status, 200, "tắt quyền vẫn bỏ được phiếu dở");
});
