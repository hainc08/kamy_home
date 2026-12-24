// CR-043: quyền ở chi nhánh như cửa hàng chính; tài khoản Cửa hàng chi nhánh cũ giữ đủ việc
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call as call0, mkAcc, setPin, ticket } from "./helpers.mjs";

const ENV = { OWNER_EMAILS: "chu@t.vn" }, PW = newPw(), PIN = "2468", dir = tmpDir();
const file = (c) => path.join(dir, "db", c + ".json"), rec = (c) => JSON.parse(fs.readFileSync(file(c), "utf8"));
let s, own, nv, cn;
const call = (ck, p, b) => call0(s.base, ck, p, b);
const ghi = async (ck, c, id, data) => (await call(ck, "/api/set", { c, id, data })).status;
const sua = async (ck, c, id, data) => (await call(ck, "/api/update", { c, id, data, act: { tk: await ticket(s.base, ck, PIN) } })).status;
const L = [{ code: "AO", color: "Đen", size: "S", qty: 1, unit: 10, cost: 5 }], ban = (o = {}) => ({ br: "b1", type: "out", partner: "k1", lines: L, note: "", at: 1, ...o });

before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: ENV }); own = (await login(s.base, "chu", PW)).cookie; await setPin(s.base, own, PIN);
  for (const [c, id, d] of [["products", "AO", { code: "AO", name: "Áo", price: 10, cost: 5, colors: ["Đen"], sizes: ["S"], stock: { Đen__S: 50 } }], ["branches", "b1", { name: "Q1", staff: [] }], ["partners", "k1", { kind: "customer", name: "Lan", branch: "b1" }]]) assert.equal(await ghi(own, c, id, d), 200);
  nv = await mkAcc(s.base, own, { user: "nv", role: "sales" }); cn = await mkAcc(s.base, own, { user: "cn", role: "branch", br: "b1" });
  const r = await call(own, "/api/accounts/update", { uid: nv.uid, br: "b1", rights: { p_view: true, s_out: true, s_price: true, k_view: true, o_view: true } }); assert.equal(r.status, 200, r.body.error);
});
after(() => s?.stop());

test("người ở chi nhánh chỉ có quyền Bán hàng: bán, thu tiền trên phiếu được; sửa, hủy, khách trả, thu nợ, xóa khoản thu bị chặn", async () => {
  assert.deepEqual([await ghi(nv.cookie, "bmoves", "p1", ban()), await ghi(nv.cookie, "bpays", "y1", { br: "b1", partner: "k1", amount: 5, dir: "in", bmove: "p1", at: 1 })], [200, 200]);
  assert.deepEqual([await sua(nv.cookie, "bmoves", "p1", { note: "a" }), await sua(nv.cookie, "bmoves", "p1", { status: "deleted" }), await ghi(nv.cookie, "bmoves", "p2", ban({ type: "ret", restock: true })),
    await ghi(nv.cookie, "bpays", "y2", { br: "b1", partner: "k1", amount: 5, dir: "in", bmove: "", at: 1 }), await sua(nv.cookie, "bpays", "y1", { status: "deleted" })], [403, 403, 403, 403, 403]);
});
test("tài khoản Cửa hàng chi nhánh mới làm đủ các việc đó", async () => {
  assert.deepEqual([await ghi(cn.cookie, "bmoves", "q1", ban()), await ghi(cn.cookie, "bmoves", "q2", ban({ type: "ret", restock: true })), await ghi(cn.cookie, "bpays", "z1", { br: "b1", partner: "k1", amount: 5, dir: "in", bmove: "", at: 1 }),
    await sua(cn.cookie, "bmoves", "q1", { note: "a" }), await sua(cn.cookie, "bpays", "z1", { status: "deleted" }), await sua(cn.cookie, "bmoves", "q1", { status: "deleted" })], Array(6).fill(200));
});
test("chỉ Admin, Chủ shop tạo, sửa chi nhánh", async () => {
  const cs = await mkAcc(s.base, own, { user: "cs", role: "shop", email: "cs@t.vn" }), ban2 = await mkAcc(s.base, own, { user: "ban2", role: "sales" });
  assert.deepEqual([await ghi(ban2.cookie, "branches", "bx", { name: "Lạ" }), await sua(ban2.cookie, "branches", "b1", { name: "Lạ" }), await ghi(cs.cookie, "branches", "b2", { name: "Q2", staff: [] })], [403, 403, 200]);
});
test("nâng cấp một lần: tài khoản Cửa hàng chi nhánh có từ trước được bật Nhận khách trả, Xóa khoản thu; tắt đi rồi thì không tự bật lại", async () => {
  await s.stop();
  const st = rec("staff"); Object.assign(st[cn.uid].rights, { s_ret: false, y_del: false }); fs.writeFileSync(file("staff"), JSON.stringify(st));
  const m = rec("meta"); delete m.cr043; fs.writeFileSync(file("meta"), JSON.stringify(m));
  s = await startServer({ dir, env: ENV });
  assert.deepEqual([rec("staff")[cn.uid].rights.s_ret, rec("staff")[cn.uid].rights.y_del, rec("staff")[nv.uid].rights.s_ret], [true, true, false], "chỉ vai trò Cửa hàng chi nhánh");
  const r = { ...rec("staff")[cn.uid].rights, s_ret: false }; assert.equal((await call(own, "/api/accounts/update", { uid: cn.uid, rights: r })).status, 200);
  await s.stop(); s = await startServer({ dir, env: ENV });
  assert.equal(rec("staff")[cn.uid].rights.s_ret, false);
});
