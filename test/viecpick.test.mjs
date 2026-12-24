// CR-027: Nhân viên giao tìm mã, xem tồn (không giá), lập phiếu sắp hàng của mình (docs/spec/06 mục 6.2, docs/spec/01 phiếu sắp hàng).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, login, call as call0, mkAcc, seedUsers, newPw, tmpDir, setPin } from "./helpers.mjs";
import { khoList, pickAct, myPicks, canPick, imgOk, places } from "../local/viecpick.mjs";

const P = (o = {}) => ({ code: "AO1", name: "Áo một", colors: ["Đen", "Trắng"], sizes: ["S", "M"], cost: 55555, price: 99999, stock: { "Đen__S": 3, "Trắng__M": 0 }, images: ["img1"], loc_main: "Kệ 3", loc_b1: "Tủ kính", ...o });
const DB = () => ({
  accounts: { g1: { role: "ship", name: "Giao 1" }, g2: { role: "ship", name: "Giao 2", pick: false }, c1: { role: "cut", name: "Cắt" } },
  products: { AO1: P(), QU1: P({ code: "QU1", name: "Quần", stop: true, images: [], loc_main: "", loc_b1: undefined }) },
  branches: { b1: { name: "Q1", at: 1 }, b2: { name: "Cũ", status: "deleted" } },
  bmoves: { x1: { br: "b1", type: "in", lines: [{ code: "AO1", color: "Đen", size: "M", qty: 4, unit: 77777 }] }, x2: { br: "b1", type: "out", lines: [{ code: "AO1", color: "Đen", size: "M", qty: 1, unit: 88888 }] } },
  transfers: { t1: { br: "b1", type: "in", st: "wait_br", lines: [{ code: "AO1", color: "Trắng", size: "S", qty: 2 }], hold: [{ code: "AO1", color: "Trắng", size: "S", qty: 2 }] } },
  partners: { k1: { kind: "customer", name: "Chị Lan", phone: "0901" }, k2: { kind: "customer", name: "Khách Q1", branch: "b1" }, s1: { kind: "supplier", name: "NCC" } },
  picks: {}, logs: {},
});
const G1 = { uid: "g1", role: "ship", name: "Giao 1" }, G2 = { uid: "g2", role: "ship", name: "Giao 2" };
const L1 = [{ code: "AO1", color: "Đen", size: "S", qty: 2 }];

test("bản rút gọn mã hàng: không giá, đủ tồn kho tổng, chi nhánh, đang chuyển, vị trí", () => {
  const r = khoList(DB(), G1), a = r.items.find((x) => x.code === "AO1");
  assert.deepEqual(r.branches, [{ id: "b1", name: "Q1" }]);
  assert.deepEqual(a.main, { "Đen__S": 3 });
  assert.deepEqual(a.br, { b1: { "Đen__M": 3 } });
  assert.deepEqual(a.go, { "Trắng__S": 2 });
  assert.deepEqual(a.loc, { main: "Kệ 3", b1: "Tủ kính" });
  assert.deepEqual(a.img, "img1");
  assert.equal(r.items.find((x) => x.code === "QU1").stop, 1);
  assert.doesNotMatch(JSON.stringify(r), /55555|99999|77777|88888|cost|price|unit/);
  assert.equal(r.pick, true);
  assert.equal(khoList(DB(), G2).pick, false);
});

test("quyền lập phiếu sắp hàng và ảnh được xem", () => {
  const db = DB();
  assert.equal(canPick(db, G1), true);
  assert.equal(canPick(db, G2), false);
  assert.equal(canPick(db, { uid: "c1", role: "cut" }), false);
  assert.equal(imgOk(db, "img1"), true);
  assert.equal(imgOk(db, "img2"), false);
});

test("tạo phiếu: kiểm kênh, khách, mã, màu, size, số; không giá", () => {
  const db = DB(), mk = (b, u = G1) => pickAct(db, u, { a: "new", reason: "online", partner: "k1", lines: L1, ...b }, 1000, "pk1");
  const r = mk({ partner: "k1", note: " giao chiều ", lines: [...L1, { code: "AO1", color: "Đen", size: "S", qty: 1, unit: 5 }] });
  assert.equal(r.error, undefined);
  const d = r.ops[0];
  assert.deepEqual([d.kind, d.c, d.id], ["set", "picks", "pk1"]);
  assert.deepEqual(d.data, { partner: "k1", br: "", reason: "online", lines: [{ code: "AO1", color: "Đen", size: "S", qty: 3 }], note: "giao chiều", status: "open", by: "g1", byName: "Giao 1", at: 1000 });
  const ch = r.ops[1];
  assert.equal(ch.c, "chat");
  assert.equal(ch.data.pick, "pk1");
  assert.match(ch.data.text, /Phiếu sắp hàng mới #1: Chị Lan · 3 sản phẩm \(1 mã\)\. Ghi chú: giao chiều\./);
  assert.equal(mk({}, G2).status, 403);
  for (const [b, re] of [
    [{ reason: "x" }, /kênh bán/], [{ partner: "k2" }, /không dùng ở cửa hàng chính/], [{ partner: "s1" }, /không còn trong danh bạ/], [{ partner: "" }, /Chọn khách nhận hàng/], [{ br: "b2" }, /Chi nhánh này không còn/], [{ br: "zz" }, /Chi nhánh này không còn/],
    [{ lines: [] }, /ít nhất một/], [{ lines: [{ ...L1[0], code: "ZZ" }] }, /ZZ không còn/], [{ lines: [{ ...L1[0], code: "QU1" }] }, /dừng kinh doanh/],
    [{ lines: [{ ...L1[0], color: "Đỏ" }] }, /màu Đỏ/], [{ lines: [{ ...L1[0], size: "XL" }] }, /size XL/], [{ lines: [{ ...L1[0], qty: 0 }] }, /Số lượng/], [{ lines: [{ ...L1[0], qty: 1.5 }] }, /Số lượng/],
  ]) { const x = mk(b); assert.equal(x.status, 400, JSON.stringify(b)); assert.match(x.error, re); }
  // CR-042: chở sang chi nhánh thì ghi br, không ghi khách, không hỏi kênh bán
  const x = mk({ br: "b1", partner: "k1", reason: undefined });
  assert.deepEqual([x.ops[0].data.br, x.ops[0].data.partner, x.ops[0].data.reason], ["b1", "", "store"]);
  assert.match(x.ops[1].data.text, /🏬 Q1 · 2 sản phẩm .*chuyển hàng sang chi nhánh/);
  assert.deepEqual(places(db), [{ id: "b1", name: "Q1" }]);
});

test("sửa, hủy: chỉ phiếu của mình khi còn chờ duyệt; hủy để lại nhật ký", () => {
  const db = DB();
  db.picks = { pk1: { partner: "", reason: "store", lines: L1, note: "", status: "open", by: "g1", byName: "Giao 1", at: 5 }, pk2: { ...L1, lines: L1, status: "open", by: "x" }, pk3: { lines: L1, status: "done", by: "g1", moveId: "m9", at: 6 } };
  const e = pickAct(db, G1, { a: "edit", id: "pk1", reason: "online", partner: "k1", lines: [{ ...L1[0], qty: 5 }], note: "" }, 2000);
  assert.deepEqual(e.ops[0].data, { ...db.picks.pk1, partner: "k1", br: "", reason: "online", lines: [{ ...L1[0], qty: 5 }], editedAt: 2000, editedBy: "g1", editedByName: "Giao 1" });
  assert.equal(e.ops.length, 1);
  assert.equal(pickAct(db, G1, { a: "edit", id: "pk2", reason: "store", lines: L1 }).status, 403);
  assert.equal(pickAct(db, G1, { a: "edit", id: "pk3", reason: "store", lines: L1 }).status, 409);
  assert.equal(pickAct(db, G1, { a: "cancel", id: "pk9" }).status, 404);
  assert.equal(pickAct(db, G1, { a: "x" }).status, 400);
  const c = pickAct(db, G1, { a: "cancel", id: "pk1" }, 3000, "lg1");
  assert.deepEqual(c.ops[0], { kind: "del", c: "picks", id: "pk1" });
  assert.deepEqual([c.ops[1].c, c.ops[1].id, c.ops[1].data.kind, c.ops[1].data.data.id, c.ops[1].data.by], ["logs", "lg1", "pick", "pk1", "g1"]);
  assert.equal(pickAct(db, G1, { a: "cancel", id: "pk3" }).status, 409);
});

test("phiếu của tôi: chờ duyệt, đã thành phiếu bán, đã hủy", () => {
  const db = DB();
  db.picks = { pk1: { reason: "store", lines: L1, status: "open", by: "g1", at: 5 }, pk3: { reason: "online", partner: "k1", lines: L1, status: "done", by: "g1", at: 6 }, pk4: { lines: L1, status: "open", by: "g9", at: 7 } };
  db.logs = { l1: { kind: "pick", title: "Phiếu sắp hàng #9", data: { id: "pk8", by: "g1", lines: L1, reason: "store" }, byName: "Chủ shop", at: 40 * 864e5 }, l2: { kind: "pick", data: { id: "pk1", by: "g1", lines: L1 }, at: 1 }, l3: { kind: "pick", data: { id: "pk7", by: "g1", lines: L1 }, at: 1 } };
  const L = myPicks(db, "g1", 41 * 864e5); // l3 quá 30 ngày; l2 là phiếu đã khôi phục
  assert.deepEqual(L.map((x) => [x.id, x.st]), [["pk1", "open"], ["pk8", "cancel"], ["pk3", "done"]]);
  assert.equal(L[1].no, "#9");
  assert.equal(L[1].byName, "Chủ shop");
  assert.equal(L[2].partnerName, "Chị Lan");
  assert.equal(L[0].lines[0].name, "Áo một");
});

/* ---------- qua server ---------- */
const PW = newPw(), PIN = "48213", dir = tmpDir();
let s, own, A = {};
const call = (ck, p, b) => call0(s.base, ck, p, b);
before(async () => {
  seedUsers(dir, [{ email: "chu@t.vn", pw: PW }]);
  s = await startServer({ dir, env: { OWNER_EMAILS: "chu@t.vn" } });
  own = (await login(s.base, "chu", PW)).cookie;
  await setPin(s.base, own, PIN);
  for (const [k, role] of [["giao1", "ship"], ["giao2", "ship"], ["cat1", "cut"], ["ban", "sales"]]) A[k] = await mkAcc(s.base, own, { user: k, role });
  const d = DB();
  for (const c of ["products", "partners", "branches"]) for (const [id, x] of Object.entries(d[c])) await call(own, "/api/set", { c, id, data: x, bulk: true });
  fs.mkdirSync(path.join(dir, "assets", "legacy"), { recursive: true });
  for (const f of ["img1", "img2"]) fs.writeFileSync(path.join(dir, "assets", "legacy", f + ".png"), "x");
});
after(() => s?.stop());

test("server: chỉ Nhân viên giao đọc được bản rút gọn, không có giá; ảnh mã hàng xem được", async () => {
  const r = await call(A.giao1.cookie, "/api/viec/kho");
  assert.equal(r.status, 200);
  assert.equal(r.body.items.find((x) => x.code === "AO1").loc.main, "Kệ 3");
  assert.doesNotMatch(JSON.stringify(r.body), /55555|99999|cost|price/);
  assert.equal((await call(A.cat1.cookie, "/api/viec/kho")).status, 403);
  assert.equal((await call(A.giao1.cookie, "/_blob/img1")).status, 200);
  assert.equal((await call(A.giao1.cookie, "/_blob/img2")).status, 403);
  // CR-011: màn cắt hiện ảnh mã hàng, ảnh khác vẫn cấm
  assert.equal((await call(A.cat1.cookie, "/_blob/img1")).status, 200);
  assert.equal((await call(A.cat1.cookie, "/_blob/img2")).status, 403);
  assert.equal((await call(A.giao1.cookie, "/api/snapshot")).status, 403);
});

test("server: lập, sửa, hủy phiếu sắp hàng của mình; tắt quyền thì bị chặn", async () => {
  const go = (who, b) => call(A[who].cookie, "/api/viec/pick", b);
  const r = await go("giao1", { a: "new", reason: "store", partner: "k1", lines: L1, note: "gói kỹ" });
  assert.equal(r.status, 200);
  const id = r.body.id, all = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
  assert.equal(all("picks")[id].by, A.giao1.uid);
  assert.ok(Object.values(all("chat")).some((m) => m.pick === id));
  let v = (await call(A.giao1.cookie, "/api/viec")).body;
  assert.deepEqual(v.picks.map((x) => [x.id, x.st]), [[id, "open"]]);
  assert.equal(v.pick, true);
  assert.deepEqual(v.customers.map((x) => x.id), ["k1"]);
  assert.equal((await go("giao2", { a: "edit", id, reason: "store", lines: L1 })).status, 403);
  assert.equal((await go("giao1", { a: "edit", id, reason: "online", partner: "k1", lines: L1 })).status, 200);
  assert.equal(all("picks")[id].reason, "online");
  assert.equal((await go("giao1", { a: "new", reason: "store", lines: L1 })).status, 400); // CR-042: bắt buộc có khách
  assert.deepEqual(v.places, [{ id: "b1", name: "Q1" }]);
  assert.equal((await go("giao1", { a: "cancel", id })).status, 200);
  assert.equal(all("picks")[id], undefined);
  v = (await call(A.giao1.cookie, "/api/viec")).body;
  assert.deepEqual(v.picks.map((x) => [x.id, x.st]), [[id, "cancel"]]);
  // Admin tắt quyền ở màn Nhân viên
  const acc = (await call(own, "/api/accounts")).body.items.find((x) => x.uid === A.giao2.uid);
  assert.deepEqual(acc.rights, { s_pick: true });
  assert.equal((await call(own, "/api/accounts/update", { uid: A.giao2.uid, rights: { s_pick: false } })).status, 200);
  assert.deepEqual((await call(own, "/api/accounts")).body.items.find((x) => x.uid === A.giao2.uid).rights, { s_pick: false });
  assert.equal((await go("giao2", { a: "new", reason: "store", lines: L1 })).status, 403);
  assert.equal((await call(A.giao2.cookie, "/api/viec")).body.pick, false);
  assert.equal((await call(own, "/api/accounts/update", { uid: A.cat1.uid, rights: { s_pick: true } })).status, 400);
});

test("soát lại: sửa, hủy từ bản cũ bị chặn; danh sách có phiên bản phiếu", () => {
  const db = DB();
  db.picks = { pk1: { reason: "store", lines: L1, status: "open", by: "g1", at: 5, editedAt: 7 } };
  eq(myPicks(db, "g1")[0].v, 7);
  assert.equal(pickAct(db, G1, { a: "edit", id: "pk1", v: 5, reason: "store", lines: L1 }).status, 409);
  assert.equal(pickAct(db, G1, { a: "cancel", id: "pk1", v: 5 }).status, 409);
  assert.equal(pickAct(db, G1, { a: "edit", id: "pk1", v: 7, reason: "store", partner: "k1", lines: L1 }).error, undefined);
});
const eq = assert.equal;

test("soát lại: nhiều mã, nhiều chi nhánh vẫn nhanh", () => {
  const db = DB(), cs = ["Đen", "Trắng", "Be"], zs = ["S", "M", "L", "XL"];
  for (let i = 0; i < 2000; i++) db.products["M" + i] = P({ code: "M" + i });
  for (let b = 0; b < 3; b++) { db.branches["b" + b] = { name: "CN" + b, at: b }; for (let i = 0; i < 2000; i++) db.bmoves[`y${b}_${i}`] = { br: "b" + b, type: "in", lines: cs.flatMap((c) => zs.map((z) => ({ code: "M" + i, color: c, size: z, qty: 2 }))) }; }
  const t = Date.now(), r = khoList(db, G1);
  assert.ok(Date.now() - t < 1500, "chậm: " + (Date.now() - t) + " ms");
  assert.deepEqual(r.items.find((x) => x.code === "M5").br.b2, Object.fromEntries(cs.flatMap((c) => zs.map((z) => [c + "__" + z, 2]))));
});

test("server (soát lại): Chủ shop không có s_pick tạo hay đổi sang Nhân viên giao thì quyền tắt", async () => {
  const cs = await mkAcc(s.base, own, { user: "chu2", role: "shop", email: "chu2@t.vn" });
  const r0 = (await call(own, "/api/accounts")).body.items.find((x) => x.uid === cs.uid).rights;
  assert.equal((await call(own, "/api/accounts/update", { uid: cs.uid, rights: { ...r0, s_pick: false } })).status, 200);
  const ck = (await login(s.base, "chu2", cs.pw)).cookie;
  const n = await call(ck, "/api/accounts/create", { user: "giao3", name: "Giao 3", role: "ship", password: newPw() });
  assert.equal(n.status, 200);
  const pickOf = async (uid) => (await call(own, "/api/accounts")).body.items.find((x) => x.uid === uid).rights?.s_pick;
  assert.equal(await pickOf(n.body.uid), false);
  assert.equal((await call(ck, "/api/accounts/update", { uid: A.giao1.uid, role: "sales" })).status, 200);
  assert.equal((await call(ck, "/api/accounts/update", { uid: A.giao1.uid, role: "ship" })).status, 200);
  assert.equal(await pickOf(A.giao1.uid), false);
});
