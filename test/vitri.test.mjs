// CR-019: ô vị trí để hàng của từng nơi trên mã hàng (loc_<nơi>), ghi không cần mật mã, chỉ sửa được vị trí nơi mình.
import { test } from "node:test";
import assert from "node:assert/strict";
import { locKey, locKeys, locBad, specBad } from "../local/vitri.mjs";
import { needRights } from "../local/rightcheck.mjs";
import { needTicket } from "../local/guard.mjs";

const P = { code: "A", name: "Áo", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 3 }, loc_main: "Kệ 3" };

test("locKey, locKeys: mỗi nơi một trường; chỉ lấy trường vị trí đã đổi", () => {
  assert.deepEqual([locKey(""), locKey("main"), locKey("b1")], ["loc_main", "loc_main", "loc_b1"]);
  assert.deepEqual(locKeys(P, { ...P, loc_b1: "Tủ kính", name: "Áo 2" }), ["loc_b1"]);
  assert.deepEqual(locKeys(P, P), []);
});

test("locBad: nhân viên chỉ sửa vị trí nơi mình; Admin, Chủ shop sửa mọi nơi; tối đa 200 ký tự", () => {
  assert.equal(locBad(P, { ...P, loc_main: "Kệ 4" }, { place: "main", boss: false }), "");
  assert.equal(locBad(P, { ...P, loc_b1: "Tủ" }, { place: "b1", boss: false }), "");
  assert.equal(locBad(P, { ...P, loc_main: "Kệ 4" }, { place: "b1", boss: false }), 403);
  assert.equal(locBad(P, { ...P, loc_b1: "Tủ" }, { place: "main", boss: false }), 403);
  assert.equal(locBad(P, { ...P, loc_b1: "Tủ" }, { place: "main", boss: true }), "");
  assert.equal(locBad(P, { ...P, loc_main: "x".repeat(201) }, { place: "main", boss: true }), 400);
  assert.equal(locBad(P, { ...P, loc_main: 5 }, { place: "main", boss: true }), 400);
  assert.equal(locBad(P, { ...P, name: "Áo 2" }, { place: "b1", boss: false }), "", "không đụng vị trí thì không xét");
  assert.equal(locBad(undefined, { ...P, loc_main: "Kệ 1" }, { place: "b1", boss: false }), "", "mã mới, đổi mã: trường đi theo bản ghi");
  assert.equal(locBad(undefined, { ...P, loc_main: { a: 1 } }, { place: "main", boss: true }), 400, "mã mới vẫn kiểm giá trị");
  assert.equal(locBad(undefined, { ...P, loc_b1: "x".repeat(201) }, { place: "main", boss: true }), 400);
});

test("ghi vị trí không cần quyền sửa mã, không cần mật mã và lý do", () => {
  const next = { ...P, loc_main: "Kệ 4", updatedAt: 9 };
  assert.deepEqual(needRights("update", "products", "A", P, next), []);
  assert.equal(needTicket("update", "products", "A", P, next, {}), false);
  assert.deepEqual(needRights("update", "products", "A", P, { ...next, name: "Áo 2" }), [["p_edit"]], "đổi tên vẫn cần quyền sửa mã");
  assert.equal(needTicket("update", "products", "A", P, { ...next, name: "Áo 2" }, {}), true);
});

test("CR-089 thông số: chữ tối đa 300 ký tự; sửa riêng thì không cần quyền sửa mã, không cần mật mã", () => {
  assert.equal(specBad(P, { ...P, specs: "Vải: cotton" }), false);
  assert.equal(specBad(P, { ...P, specs: "x".repeat(301) }), true);
  assert.equal(specBad(P, { ...P, specs: { a: 1 } }), true);
  assert.equal(specBad(undefined, { ...P, specs: 5 }), true, "mã mới vẫn kiểm giá trị");
  const next = { ...P, specs: "Vải: cotton", updatedAt: 9 };
  assert.deepEqual(needRights("update", "products", "A", P, next), []);
  assert.equal(needTicket("update", "products", "A", P, next, {}), false);
  assert.equal(needTicket("update", "products", "A", next, { ...next, specs: "Vải: lụa" }, {}), false, "sửa chữ đã có cũng không hỏi");
  assert.deepEqual(needRights("update", "products", "A", P, { ...next, price: 5 }), [["p_edit"]], "kèm giá thì vẫn cần quyền");
});

// Qua server: không hỏi mật mã, nhân viên chi nhánh chỉ sửa vị trí chi nhánh mình (điều kiện nghiệm thu 1–3)
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin } from "./helpers.mjs";

test("server: ghi vị trí không cần vé; người chi nhánh sửa vị trí cửa hàng chính bị từ chối", async (t) => {
  const dir = tmpDir(), pw = newPw();
  seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify({ A: { code: "A", name: "Áo", colors: ["Đen"], sizes: ["S"], price: 100000, stock: {} } }));
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); t.after(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, "2468");
  const nv = await mkAcc(s.base, own, { user: "q1", role: "sales", rights: { s_out: true } });
  const kho = await mkAcc(s.base, own, { user: "kho", role: "sales", rights: { s_out: true } });
  assert.equal((await call(s.base, own, "/api/set", { c: "branches", id: "b1", data: { name: "Q1", staff: [nv.uid] } })).status, 200);
  const all = () => JSON.parse(fs.readFileSync(path.join(dir, "db", "products.json"), "utf8")).A;
  const up = (ck, data) => call(s.base, ck, "/api/update", { c: "products", id: "A", data: { ...data, updatedAt: Date.now() } });

  let r = await up(kho.cookie, { loc_main: "Kệ 3" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  r = await up(nv.cookie, { loc_b1: "Tủ kính" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await up(nv.cookie, { loc_main: "Kệ 9" })).status, 403);
  assert.equal((await up(kho.cookie, { loc_b1: "x" })).status, 403);
  assert.equal((await up(own, { loc_b1: "x".repeat(201) })).status, 400);
  assert.equal((await up(nv.cookie, { loc_b1: "Tủ kính", name: "Áo 2" })).status === 200, false, "đổi tên vẫn cần quyền, mật mã");
  // CR-089: thông số là của chung, nhân viên cửa hàng chính và chi nhánh đều sửa được
  r = await up(kho.cookie, { specs: "Vải: cotton" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  r = await up(nv.cookie, { specs: "Vải: lụa" }); assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await up(own, { specs: "x".repeat(301) })).status, 400);
  assert.equal(all().specs, "Vải: lụa");
  const A = all(); assert.equal(A.loc_main, "Kệ 3"); assert.equal(A.loc_b1, "Tủ kính"); assert.equal(A.name, "Áo");
});
