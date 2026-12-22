// API chuyển hàng: ghi một lần nhiều bản, ai được làm bước nào, chặn ghi thẳng (CR-004)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";
import { fileStore } from "../local/store.mjs";

const PIN = "2468", D = "Đen__S";
const stops = []; after(async () => { for (const s of stops) await s(); });
const line = (qty) => [{ code: "AO-01", color: "Đen", size: "S", qty, cost: 100 }];

test("saveMany: ghi nhiều nhóm một lần; một nhóm lỗi thì các nhóm kia về như cũ", async () => {
  const dir = tmpDir(), s = fileStore(dir); await s.init();
  await s.saveMany([{ kind: "set", c: "products", id: "A", data: { n: 1 } }, { kind: "set", c: "transfers", id: "t", data: { st: "x" } }]);
  const read = async () => (await fileStore(dir).init()).docs;
  assert.deepEqual(await read(), { products: { A: { n: 1 } }, transfers: { t: { st: "x" } } });
  fs.mkdirSync(path.join(dir, "db", "capital.json"));
  await assert.rejects(s.saveMany([{ kind: "set", c: "products", id: "A", data: { n: 2 } }, { kind: "del", c: "transfers", id: "t" }, { kind: "set", c: "bmoves", id: "m", data: {} }, { kind: "set", c: "capital", id: "c", data: {} }]));
  fs.rmdirSync(path.join(dir, "db", "capital.json"));
  const d = await read(); assert.deepEqual([d.products, d.transfers, d.bmoves || {}], [{ A: { n: 1 } }, { t: { st: "x" } }, {}]);
});

let n = 0;
async function shop() {
  const dir = tmpDir(), pw = newPw();
  seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const set = (c, id, data, ck = own, act) => call(s.base, ck, "/api/set", { c, id, data, act });
  const mk = (user, rights) => mkAcc(s.base, own, { user, role: "sales", rights });
  const b1 = await mk("banmot", { s_out: true, t_ok: true }), b2 = await mk("banhai", { s_out: true, t_ok: true }), nv = await mk("nhanvien", { s_out: true }), nv2 = await mk("nhanvienhai", { s_out: true }), kho = await mk("thukho", { t_ok: true });
  const boss = await mkAcc(s.base, own, { user: "chushop", role: "shop", email: "cs@shop.vn" });
  await set("products", "AO-01", { code: "AO-01", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: { [D]: 100 } });
  await set("branches", "b1", { name: "Q1", staff: [b1.uid] }); await set("branches", "b2", { name: "Q2", staff: [b2.uid] });
  const all = async (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
  const xf = (ck, b) => call(s.base, ck, "/api/transfer", { origin: "t", ...b });
  const tao = async (ck = nv.cookie, o = {}) => { const id = "p" + ++n, r = await xf(ck, { a: "create", id, type: "in", br: "b1", lines: line(10), ...o }); assert.equal(r.status, 200, JSON.stringify(r.body)); return id; };
  return { s, dir, own, b1, b2, nv, nv2, kho, boss, set, all, xf, tao, stock: async () => (await all("products"))["AO-01"].stock[D] };
}
let S; before(async () => { S = await shop(); });

test("từng bên chỉ làm được phần của mình", async () => {
  const { xf, b1, b2, nv, kho, tao, stock, all } = S, t0 = await stock(), id = await tao(nv.cookie, { fee: 5000 });
  assert.equal(await stock(), t0 - 10);
  const ac = { a: "accept", id, st: "wait_br", recv: line(8) };
  assert.equal((await xf(b2.cookie, ac)).status, 403); assert.equal((await xf(kho.cookie, ac)).status, 403); assert.equal((await xf("", ac)).status, 401);
  assert.equal((await xf(b1.cookie, ac)).body.st, "wait_main");
  const cf = { a: "confirm", id, st: "wait_main" };
  for (const w of [b1, nv]) assert.equal((await xf(w.cookie, cf)).status, 403);
  assert.equal((await xf(kho.cookie, cf)).status, 200);
  assert.equal(await stock(), t0 - 8); assert.equal((await all("bmoves"))[id].lines[0].qty, 8); assert.equal((await all("capital"))[id + "-phi"].amount, 5000);
});
test("Chủ shop nhận thay chi nhánh, lịch sử ghi làm thay", async () => {
  const { xf, boss, tao, all } = S, id = await tao(); assert.equal((await xf(boss.cookie, { a: "accept", id, st: "wait_br", recv: line(10) })).status, 200);
  assert.equal((await all("transfers"))[id].hist.at(-1).thay, true);
});
test("hủy phải có mật mã và lý do; lý do vào phiếu và vào lịch sử", async () => {
  const { s, xf, nv, nv2, b1, own, tao, all } = S, id = await tao(), act = { id: "a1", btn: "Hủy phiếu" };
  const no = await xf(nv.cookie, { a: "cancel", id, st: "wait_br", reason: "tự khai", act }); assert.deepEqual([no.status, no.body.error], [428, "ticket"]);
  assert.equal((await xf(nv2.cookie, { a: "cancel", id, st: "wait_br", act: { ...act, tk: await ticket(s.base, nv2.cookie, PIN) } })).status, 403);
  const tk = await ticket(s.base, nv.cookie, PIN, "Lập nhầm chi nhánh");
  assert.equal((await xf(nv.cookie, { a: "cancel", id, st: "wait_br", reason: "tự khai", act: { ...act, tk } })).status, 200);
  assert.equal((await all("transfers"))[id].x.reason, "Lập nhầm chi nhánh");
  const L = (await call(s.base, own, "/api/audit")).body.items; assert.equal(L.find((e) => e.c === "transfers" && e.id === id && e.op === "edit").why, "Lập nhầm chi nhánh");
  assert.equal((await xf(b1.cookie, { a: "agree", id, st: "x_main" })).status, 200); assert.equal((await all("transfers"))[id].st, "cancel");
});
test("lý do trả lại kiểm cũng vào lịch sử", async () => {
  const { s, xf, b1, kho, own, tao } = S, id = await tao(); await xf(b1.cookie, { a: "accept", id, st: "wait_br", recv: line(9) });
  assert.equal((await xf(kho.cookie, { a: "recheck", id, st: "wait_main" })).status, 400); assert.equal((await xf(kho.cookie, { a: "recheck", id, st: "wait_main", reason: "Đếm lại" })).status, 200);
  assert.equal((await call(s.base, own, "/api/audit")).body.items.find((e) => e.c === "transfers" && e.id === id).why, "Đếm lại");
});
test("hai máy xác nhận cùng lúc: chỉ một lần được tính", async () => {
  const { xf, b1, kho, boss, tao, stock, all } = S, id = await tao(); await xf(b1.cookie, { a: "accept", id, st: "wait_br", recv: line(7) }); const t = await stock();
  const r = await Promise.all([kho, boss].map((w) => xf(w.cookie, { a: "confirm", id, st: "wait_main" })));
  assert.deepEqual(r.map((x) => x.status).sort(), [200, 409]); assert.equal(await stock(), t + 3); assert.equal((await all("bmoves"))[id].lines[0].qty, 7);
});
test("máy khác đang giữ khóa kho: chờ rồi vẫn đúng; giữ lâu quá thì báo bận", async () => {
  const { s, own, xf, nv, stock } = S, hold = (ttlMs) => call(s.base, own, "/api/acquire", { c: "products", id: "AO-01", holder: "may-khac", ttlMs });
  const t = await stock(); await hold(600); const a = Date.now(), id = await S.tao(); assert.ok(Date.now() - a >= 400, "không chờ"); assert.equal(await stock(), t - 10);
  await hold(8000); const r = await xf(nv.cookie, { a: "create", id: "ban1", type: "in", br: "b1", lines: line(1) }); assert.equal(r.status, 409); assert.match(r.body.error, /đang bận/); assert.equal(await stock(), t - 10);
  await hold(100); await new Promise((r) => setTimeout(r, 150)); assert.equal((await call(s.base, own, "/api/acquire", { c: "products", id: "AO-01", holder: "x2", ttlMs: 100 })).body.acquired, true);
  await new Promise((r) => setTimeout(r, 150)); await S.tao(); assert.equal((await call(s.base, own, "/api/acquire", { c: "products", id: "AO-01", holder: "x3", ttlMs: 100 })).body.acquired, true, "khóa đã nhả"); await new Promise((r) => setTimeout(r, 150));
  void id;
});
test("nhân viên, Chủ shop không ghi thẳng phiếu chuyển; phiếu bán chi nhánh vẫn ghi được", async () => {
  const { s, set, own, nv, b1, boss, all } = S;
  for (const w of [nv, b1, boss]) {
    assert.equal((await set("transfers", "gia", { st: "done" }, w.cookie)).status, 403);
    for (const type of ["in", "back"]) assert.equal((await set("bmoves", "gia", { br: "b1", type, lines: line(5) }, w.cookie)).status, 403);
  }
  await set("bmoves", "cu1", { br: "b1", type: "in", lines: line(5), note: "", at: 1 }, own); const old = (await all("bmoves")).cu1, tk = await ticket(s.base, nv.cookie, PIN);
  for (const d of [{ status: "deleted" }, { lines: line(9) }, { type: "out" }, { br: "b2" }]) assert.equal((await set("bmoves", "cu1", { ...old, ...d }, nv.cookie, { id: "z", tk })).status, 403, JSON.stringify(d));
  assert.equal((await call(s.base, nv.cookie, "/api/delete", { c: "bmoves", id: "cu1", act: { id: "z", tk } })).status, 403);
  assert.equal((await set("bmoves", "ban", { br: "b1", type: "out", lines: line(1).map((l) => ({ ...l, unit: 1000 })), paidNow: line(1).reduce((a, l) => a + l.qty * 1000, 0), at: 2 }, b1.cookie)).status, 200);
  assert.equal((await set("bmoves", "ban", { br: "b1", type: "in", lines: line(1), at: 2 }, b1.cookie, { id: "z2", tk: await ticket(s.base, b1.cookie, PIN) })).status, 403, "đổi phiếu bán thành phiếu chuyển");
});
test("mã, màu, chi nhánh còn phiếu chuyển thì không xóa được", async () => {
  const { s, set, own, boss, xf, b2, kho } = S; await set("products", "QU-01", { code: "QU-01", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: { [D]: 5 } });
  const id = "giu1"; assert.equal((await xf(boss.cookie, { a: "create", id, type: "in", br: "b2", lines: [{ ...line(5)[0], code: "QU-01" }] })).status, 200);
  const tk = await ticket(s.base, own, PIN), act = { id: "q", tk }, p = { code: "QU-01", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: { [D]: 0 } };
  const del = (c, i) => call(s.base, own, "/api/delete", { c, id: i, act });
  assert.equal((await del("products", "QU-01")).status, 409);
  for (const r of [await set("products", "QU-01", { ...p, colors: ["Đỏ"] }, own, act), await set("products", "QU-01", { ...p, sizes: ["M"] }, own, act), await del("branches", "b2"), await set("branches", "b2", { name: "Q2", staff: [b2.uid], status: "deleted" }, own, act)]) { assert.equal(r.status, 409); assert.match(r.body.error, /chuyển/); }
  assert.equal((await set("products", "QU-01", { ...p, colors: ["Đen"] }, own, act)).status, 200, "màu khác vẫn bỏ được");
  await xf(b2.cookie, { a: "accept", id, st: "wait_br", recv: [{ ...line(5)[0], code: "QU-01" }] }); assert.equal((await xf(kho.cookie, { a: "confirm", id, st: "wait_main" })).status, 200);
  assert.equal((await del("products", "QU-01")).status, 409, "không còn phiếu cũng không xóa mã");
});
test("người cắt, người giao không dùng được; gửi sai thì 400", async () => {
  const { s, own, xf } = S, w = await mkAcc(s.base, own, { user: "nguoicat", role: "cut" });
  assert.equal((await xf(w.cookie, { a: "create", id: "c1", type: "in", br: "b1", lines: line(1) })).status, 403);
  for (const b of [{ a: "create", id: "../x" }, { a: "create" }, { a: "bay", id: "c2" }]) assert.equal((await xf(own, b)).status, 400);
});
test("không đăng nhập, không bật mật mã: lý do lấy từ phiếu gửi lên", async () => {
  const s = await startServer({ env: { KAMY_AUTH: "none", KAMY_NOINDEX: "1" } }); stops.push(s.stop); const set = (c, id, data) => call(s.base, "", "/api/set", { c, id, data }), xf = (b) => call(s.base, "", "/api/transfer", b);
  await set("products", "AO-01", { code: "AO-01", colors: ["Đen"], sizes: ["S"], stock: { [D]: 5 } }); await set("branches", "b1", { name: "Q1" });
  await xf({ a: "create", id: "k1", type: "in", br: "b1", lines: line(5) }); assert.equal((await xf({ a: "cancel", id: "k1", st: "wait_br" })).status, 400); assert.equal((await xf({ a: "cancel", id: "k1", st: "wait_br", reason: "Nhầm" })).status, 200);
});
test("trang mở từ trước bản mới: bị chặn ngay lần ghi đầu, kho không bị trừ mất", async () => {
  const { s, nv, stock } = S, t = await stock(), w = (p, b) => call(s.base, nv.cookie, p, { origin: "tabcu", ...b });
  for (let i = 0; i < 2; i++) { const r = await w("/api/update", { c: "products", id: "AO-01", data: { stock: { [D]: t - 10 } } }); assert.equal(r.status, 409); assert.match(r.body.error, /tải lại trang/); }
  assert.equal((await w("/api/set", { c: "bmoves", id: "tabcu", data: { br: "b1", type: "in", lines: line(10) } })).status, 409); assert.equal((await w("/api/delete", { c: "products", id: "AO-01" })).status, 409);
  assert.equal(await stock(), t);
  const v = +/const VER = (\d+)/.exec(await (await fetch(s.base + "/kamy-shim.js")).text())[1];
  assert.equal((await w("/api/update", { c: "products", id: "AO-01", data: { updatedAt: 1 }, v })).status, 200, "trang mới ghi bình thường");
});
test("không tự thêm, bớt mình khỏi chi nhánh để đứng cả hai bên; chủ shop thì gán được", async () => {
  const { s, set, b1, kho, boss, all } = S, up = (w, id, data) => call(s.base, w.cookie, "/api/update", { c: "branches", id, data }), b = (await all("branches")).b1;
  for (const [w, d] of [[kho, { staff: [...b.staff, kho.uid] }], [b1, { staff: [] }], [kho, { emails: ["x@shop.vn"] }]]) assert.equal((await up(w, "b1", d)).status, 403);
  assert.equal((await set("branches", "bmoi", { name: "Mới", staff: [kho.uid] }, kho.cookie)).status, 403); assert.deepEqual((await all("branches")).b1.staff, b.staff);
  assert.equal((await up(boss, "b1", { staff: [...b.staff, "u9"] })).status, 200); assert.equal((await up(boss, "b1", { staff: b.staff })).status, 200);
});
test("mã đang chuyển: đổi tên màu, size được, phiếu đổi theo; đổi mã, xóa màu đang chuyển thì không", async () => {
  const { s, own, boss, xf, kho, b2, set, all } = S, p = { code: "DM-01", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: { [D]: 9 } }, ln = (c, z, q, k = "DM-01") => [{ code: k, color: c, size: z, qty: q, cost: 1 }], id = "doi1";
  await set("products", "DM-01", p); assert.equal((await xf(boss.cookie, { a: "create", id, type: "in", br: "b2", lines: ln("Đen", "S", 4) })).status, 200);
  const np = { ...p, colors: ["Đen nhám", "Đỏ"], sizes: ["M"], stock: { "Đen nhám__M": 5 } }, ren = { from: "DM-01", colors: { "Đen": "Đen nhám" }, sizes: { S: "M" } };
  const nv = await mkAcc(s.base, own, { user: "suamahang", role: "sales", rights: { s_out: true, p_edit: true } }); // sửa mã cần quyền Sửa mã hàng (CR-024 mục 7)
  const save = async (id, data, ren, tk) => call(s.base, nv.cookie, "/api/set", { c: "products", id, data, ren, act: { id: "dm", tk } }), tk = await ticket(s.base, nv.cookie, PIN);
  assert.equal((await save("DM-01", np, ren)).status, 428, "thiếu mật mã"); assert.equal((await all("transfers"))[id].lines[0].code, "DM-01");
  assert.equal((await save("DM-01", { ...p, colors: ["Đỏ"] }, { from: "DM-01", colors: {}, sizes: {} }, tk)).status, 409, "bỏ hẳn màu");
  assert.equal((await save("DM-01", { ...np, colors: ["Đỏ"] }, ren, tk)).status, 409, "đổi sang màu không có");
  const dm = await save("DM-02", { ...np, code: "DM-02" }, ren, tk); assert.equal(dm.status, 409); assert.match(dm.body.error, /còn hàng \(kho tổng 5, đang chuyển 4\)/);
  assert.equal((await save("DM-01", np, ren, tk)).status, 200); const t = (await all("transfers"))[id];
  assert.deepEqual([t.lines, t.hold].map((L) => L.map((l) => [l.code, l.color, l.size, l.qty])), [[["DM-01", "Đen nhám", "M", 4]], [["DM-01", "Đen nhám", "M", 4]]]); assert.match(t.hist.at(-1).txt, /DM-01 Đen S → DM-01 Đen nhám M/);
  await xf(b2.cookie, { a: "accept", id, st: "wait_br", recv: ln("Đen nhám", "M", 3, "DM-01") }); assert.equal((await xf(kho.cookie, { a: "confirm", id, st: "wait_main" })).status, 200);
  assert.deepEqual([(await all("products"))["DM-01"].stock["Đen nhám__M"], (await all("bmoves"))[id].lines[0].code], [6, "DM-01"]); void own;
});
