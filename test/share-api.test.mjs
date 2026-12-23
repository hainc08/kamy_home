// CR-014 phần A qua server: đánh dấu dùng chung dữ liệu cũ lúc khởi động, ai đổi được nơi dùng chung, phiếu không chọn được người của nơi khác.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const PIN = "2468";

const stops = []; after(async () => { for (const s of stops) await s(); });
let S;
const L1 = [{ code: "A", color: "Đen", size: "S", qty: 1, unit: 100000 }];
before(async () => {
  const dir = tmpDir(), pw = newPw();
  seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  const put = (c, docs) => fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(docs));
  put("products", { A: { name: "Áo", colors: ["Đen"], sizes: ["S"], price: 100000 } });
  put("branches", { b1: { name: "Q1" }, b2: { name: "Q2" } });
  put("partners", {
    hoa: { kind: "customer", name: "Chị Hoa" }, lan: { kind: "customer", name: "Lan Q1", branch: "b1" },
    cu: { kind: "customer", name: "Khách cũ B1", branch: "b1" }, cu2: { kind: "customer", name: "Khách cũ chính" },
    da: { kind: "customer", name: "Đã chốt", branch: "b1", share: [] }, ncc: { kind: "supplier", name: "NCC" },
  });
  put("moves", { m1: { type: "out", partner: "cu", lines: L1, at: 1000 }, m2: { type: "out", partner: "da", lines: L1, at: 1000 } });
  put("bmoves", { b1m: { br: "b1", type: "out", partner: "cu2", lines: L1, at: 1000 }, b2m: { br: "b2", type: "out", partner: "hoa", lines: L1, at: 1000, status: "deleted" } });
  put("carriers", { xt: { name: "Xe Tùng" }, xb: { name: "Xe B1", br: "b1" } });
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const ban = await mkAcc(s.base, own, { user: "banhang", role: "sales", rights: { s_out: true, k_edit: true } });
  const all = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8")); } catch { return {}; } };
  const set = (ck, c, id, data) => call(s.base, ck, "/api/set", { c, id, data });
  const edit = async (ck, c, id, data) => call(s.base, ck, "/api/set", { c, id, data, act: { tk: await ticket(s.base, ck, PIN, "Sửa"), id } }); // sửa cần mật mã, lý do (CR-005)
  S = { s, own, ban, all, set, edit };
});

test("lúc khởi động: khách cũ đã có phiếu ở nơi khác thành dùng chung đúng nơi đó; khách đã chốt, phiếu đã hủy không tính", () => {
  const P = S.all("partners");
  assert.deepEqual(P.cu.share, ["main"]);
  assert.deepEqual(P.cu2.share, ["b1"]);
  assert.equal(Object.hasOwn(P.hoa, "share"), false, "phiếu chi nhánh đã hủy không làm thành dùng chung");
  assert.deepEqual(P.da.share, [], "đã có trường share thì không đụng");
});

test("chỉ Admin, Chủ shop đổi được nơi dùng chung; nơi phải có thật", async () => {
  const { own, ban, edit, all } = S, lan = all("partners").lan;
  assert.equal((await edit(ban.cookie, "partners", "lan", { ...lan, share: ["main"] })).status, 403);
  assert.equal((await edit(own, "partners", "lan", { ...lan, share: ["zz"] })).status, 400);
  const r = await edit(ban.cookie, "partners", "lan", { ...lan, phone: "0912" }); assert.equal(r.status, 200, JSON.stringify(r.body));
});

test("phiếu bán ở cửa hàng chính không chọn được khách chi nhánh; bật dùng chung thì được", async () => {
  const { own, set, edit, all } = S;
  const sale = { type: "out", reason: "store", partner: "lan", note: "", lines: L1, at: Date.now() };
  const r = await set(own, "moves", "s1", sale); assert.equal(r.status, 409); assert.match(r.body.error, /Lan Q1 không dùng ở cửa hàng chính/);
  const e = await edit(own, "partners", "lan", { ...all("partners").lan, share: ["main"] }); assert.equal(e.status, 200, JSON.stringify(e.body));
  const r2 = await set(own, "moves", "s1", sale); assert.equal(r2.status, 200, JSON.stringify(r2.body));
});

test("phiếu chi nhánh Q2 không chọn được khách của Q1", async () => {
  const r = await S.set(S.own, "bmoves", "q2", { br: "b2", type: "out", partner: "cu", lines: L1, at: Date.now(), paidNow: 0 });
  assert.equal(r.status, 409); assert.match(r.body.error, /không dùng ở chi nhánh Q2/);
});

test("phiếu trở hàng ở cửa hàng chính không chọn được đơn vị vận chuyển của chi nhánh", async () => {
  const r = await S.set(S.own, "ships", "sh1", { tp: "hoa", car: "xb", fee: 0, lines: L1, status: "open", at: Date.now() });
  assert.equal(r.status, 409); assert.match(r.body.error, /Xe B1 không dùng ở cửa hàng chính/);
  assert.equal((await S.set(S.own, "ships", "sh2", { tp: "hoa", car: "xt", fee: 0, lines: L1, status: "open", at: Date.now() })).status, 200);
});
