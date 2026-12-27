// Đổi mã, tên màu, tên size: mọi phiếu đổi theo (BR-SP-03)
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { renameSlips, leftOver } from "../local/rename.mjs";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const L = (code = "A", color = "Đen", size = "S", o = {}) => ({ code, color, size, qty: 1, ...o });
const REN = { from: "A", colors: { "Đen": "Than", "Than": "Đen" }, sizes: { S: "M" } };
const run = (db, ren = REN, to = "B") => Object.fromEntries(renameSlips(db, to, ren).map((o) => [`${o.kind} ${o.c}/${o.id}`, o.data]));

test("dòng phiếu của mọi nhóm đổi mã, màu, size; mã khác và phiếu không liên quan giữ nguyên", () => {
  for (const c of ["moves", "bmoves", "mprod", "mpay", "picks", "ships", "cutords", "cutjobs"]) {
    const r = run({ [c]: { x: { note: "A", lines: [L(), L("C"), L("A", "Than")] }, y: { lines: [L("C")] } } });
    assert.deepEqual(r, { [`set ${c}/x`]: { note: "A", lines: [L("B", "Than", "M"), L("C"), L("B", "Đen", "M")] } }, c); // hoán đổi tên hai màu không bị đổi hai lần
  }
});
test("phiếu lồng, bảng theo mã, theo mã|màu", () => {
  const r = run({ bmoves: { x: { lines: [L()], mdata: { lines: [L()] } } }, matmv: { u: { lines: [{ mat: "v", qty: 2 }], bycode: { A: { n: 1, m: { v: 2 } }, C: { n: 1 } } } }, cutords: { k: { lines: [], cut: [L()], fper: { v: { A: "1,2" } }, cfab: { "A|Đen": [1], "C|Đen": [2] } } }, mprod: { p: { lines: [L()], nv: { may: { "A|Đen": 5, "C|Đen": 2 }, ht: {} } } } });
  assert.deepEqual(r["set mprod/p"].nv, { may: { "B|Than": 5, "C|Đen": 2 }, ht: {} }); // số đã trừ NVL từ trước (CR-068)
  assert.equal(r["set bmoves/x"].mdata.lines[0].code, "B");
  assert.deepEqual(r["set matmv/u"], { lines: [{ mat: "v", qty: 2 }], bycode: { B: { n: 1, m: { v: 2 } }, C: { n: 1 } } });
  assert.deepEqual([r["set cutords/k"].cut[0].code, r["set cutords/k"].fper, r["set cutords/k"].cfab], ["B", { v: { B: "1,2" } }, { "B|Than": [1], "C|Đen": [2] }]);
});
test("phiếu chuyển đã xong đổi ở đây, phiếu chưa xong do transfer.mjs lo; tồn đầu kỳ; nhật ký xóa trừ mã hàng", () => {
  const t = (st) => ({ st, lines: [L()], recv: null, hold: [] });
  const r = run({ transfers: { a: t("done"), b: t("wait_br"), c: t("cancel") }, settings: { openstock: { rows: [{ k: "p", code: "A", lines: [L()] }, { k: "b", lines: [L()] }] }, app: { code: "A" } }, logs: { m: { kind: "move", title: "A", data: { move: { lines: [L()] } } }, p: { kind: "product", data: { code: "A" } } } });
  assert.deepEqual(Object.keys(r).sort(), ["set logs/m", "set settings/openstock", "set transfers/a", "set transfers/c"]);
  assert.deepEqual(r["set settings/openstock"].rows.map((x) => [x.code, x.lines[0].code, x.lines[0].color]), [["B", "B", "Than"], [undefined, "B", "Than"]]);
});
test("định mức sang mã mới kèm màu; mã mới đã có định mức thì không đè", () => {
  const bom = { mats: [{ mat: "v" }], cmats: { "Đen": [1] } };
  assert.deepEqual(run({ bom: { A: bom } }), { "set bom/B": { mats: [{ mat: "v" }], cmats: { Than: [1] } }, "del bom/A": undefined });
  assert.deepEqual(run({ bom: { A: bom, B: {} } }), {});
  assert.deepEqual(run({ bom: { A: bom } }, REN, "A"), { "set bom/A": { mats: [{ mat: "v" }], cmats: { Than: [1] } } });
  assert.deepEqual(run({ bom: { A: { mats: [] } } }, REN, "A"), {});
});
test("leftOver: kho tổng, chi nhánh, đang chuyển, xưởng; bù trừ giữa size, số âm vẫn là chưa về 0", () => {
  const db = (o) => ({ products: { A: { stock: {} } }, branches: { b: { name: "Q1" }, x: { name: "cũ", status: "deleted" } }, munits: { u: { name: "May 1" } }, ...o });
  assert.deepEqual(leftOver(db({}), "A"), []);
  assert.deepEqual(leftOver(db({ products: { A: { stock: { a__S: 3, a__M: -3 } } } }), "A"), ["kho tổng lệch size"]);
  assert.deepEqual(leftOver(db({ products: { A: { stock: { a__S: -2 } } } }), "A"), ["kho tổng -2"]);
  assert.deepEqual(leftOver(db({ bmoves: { i: { br: "b", type: "xin", lines: [L()] }, j: { br: "x", type: "xin", lines: [L()] } } }), "A"), ["Q1 1"]);
  assert.deepEqual(leftOver(db({ transfers: { t: { st: "wait_br", lines: [L()] }, d: { st: "done", lines: [L()] } } }), "A"), ["đang chuyển 1"]);
  const inn = { op: "in", lines: [{ ...L(), to: "u" }, { ...L("C"), to: "u" }] };
  assert.deepEqual(leftOver(db({ mprod: { i: inn } }), "A"), ["May 1 1"]);
  assert.deepEqual(leftOver(db({ mprod: { i: inn, o: { op: "done", from: "u", lines: [{ ...L(), to: "KHO" }] } } }), "A"), []);
  assert.deepEqual(leftOver(db({ mprod: { i: { op: "in", lines: [{ ...L(), to: "CUT" }] } } }), "A"), ["đã cắt chưa giao 1"]);
  assert.deepEqual(leftOver(db({ mprod: { i: { op: "in", from: "CUT", lines: [{ ...L(), to: "u" }] } } }), "A"), ["May 1 1"]);
});

const stops = []; after(async () => { for (const s of stops) await s(); });
test("server: đổi cùng một lần ghi, cần mật mã, chỉ từ mã đang có sang mã chưa có; lịch sử ghi là app tự cập nhật", async () => {
  const dir = tmpDir(), pw = newPw(), PIN = "2468"; seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const nv = await mkAcc(s.base, own, { user: "nhanvien", role: "sales", rights: { p_add: true, p_edit: true, s_out: true } });
  const all = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
  const p = { code: "A", colors: ["Đen"], sizes: ["S"], stock: {} }, set = (c, id, data) => call(s.base, own, "/api/set", { c, id, data });
  for (const id of ["A", "Z"]) await set("products", id, { ...p, code: id });
  await set("branches", "b1", { name: "Q1", staff: [] });
  await set("bmoves", "m", { br: "b1", type: "xin", lines: [L()] });
  const np = { ...p, code: "B", colors: ["Than"] }, ren = { from: "A", colors: { "Đen": "Than" }, sizes: {} };
  const save = (id, data, r, tk) => call(s.base, nv.cookie, "/api/set", { c: "products", id, data, ren: r, act: { id: "x", btn: "Lưu mã hàng", tk } });
  const tk = await ticket(s.base, nv.cookie, PIN);
  assert.equal((await save("Z", { ...p, code: "Z" }, ren, tk)).status, 400, "gộp vào mã đang có");
  assert.equal((await save("B", np, { ...ren, from: "KHONG" }, tk)).status, 400, "mã cũ không có");
  const con = await save("B", np, ren, tk); assert.equal(con.status, 409); assert.match(con.body.error, /A còn hàng \(Q1 1\)/);
  await set("bmoves", "m2", { br: "b1", type: "xout", lines: [L()] });
  assert.equal((await save("B", np, ren)).status, 428); assert.equal(all("bmoves").m.lines[0].code, "A");
  assert.equal((await save("B", np, ren, tk)).status, 200); assert.equal(all("products").A, undefined, "mã cũ bỏ cùng lúc");
  assert.deepEqual([all("bmoves").m.lines[0].code, all("bmoves").m.lines[0].color, all("products").B.colors], ["B", "Than", ["Than"]]);
  const H = (await call(s.base, own, "/api/audit?limit=20")).body.items; assert.ok(H, "đọc lịch sử");
  const e = H.find((x) => x.c === "bmoves" && x.op === "edit"); assert.equal(e?.auto, 1);
  // sửa tên màu tại chỗ: lần sửa mã hàng vẫn là người dùng sửa
  assert.equal((await save("B", { ...np, colors: ["Xám"] }, { from: "B", colors: { Than: "Xám" }, sizes: {} }, tk)).status, 200);
  assert.equal(all("bmoves").m.lines[0].color, "Xám");
  const q = (await call(s.base, own, "/api/audit?limit=20")).body.items.find((x) => x.c === "products" && x.op === "edit"); assert.equal(q.auto, undefined);
});
test("mã hàng còn hàng không xóa được kể cả Admin, mã tạo nhầm chưa phát sinh thì xóa được (CR-029); dừng kinh doanh cần quyền, mật mã và lý do", async () => {
  const dir = tmpDir(), pw = newPw(), PIN = "2468"; seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const mk = async (user, rights) => { const a = await mkAcc(s.base, own, { user, role: "sales", rights }); return { ...a, tk: await ticket(s.base, a.cookie, PIN) }; };
  const a = await mk("coquyen", { p_edit: true, p_del: true }), b = await mk("khongquyen", { p_edit: true }), tk = await ticket(s.base, own, PIN);
  await call(s.base, own, "/api/set", { c: "products", id: "A", data: { code: "A", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 1 } } });
  await call(s.base, own, "/api/set", { c: "products", id: "NHAM", data: { code: "NHAM", colors: ["Đen"], sizes: ["S"], stock: {} } });
  assert.deepEqual([(await call(s.base, b.cookie, "/api/delete", { c: "products", id: "NHAM", act: { tk: b.tk } })).status, (await call(s.base, a.cookie, "/api/delete", { c: "products", id: "NHAM", act: { tk: a.tk } })).status], [403, 200], "mã tạo nhầm: cần quyền xóa mã");
  for (const [ck, t, o] of [[own, tk, {}], [a.cookie, a.tk, {}], [a.cookie, a.tk, { bulk: true }]]) assert.equal((await call(s.base, ck, "/api/delete", { c: "products", id: "A", act: { tk: t }, ...o })).status, 409);
  const stop = (u, t) => call(s.base, u.cookie, "/api/update", { c: "products", id: "A", data: { stop: { at: 1 } }, act: { tk: t } });
  assert.deepEqual([(await stop(b, b.tk)).status, (await stop(a)).status, (await stop(a, a.tk)).status], [403, 428, 200]);
  assert.equal((await call(s.base, own, "/api/delete", { c: "products", id: "A", bulk: true, act: { tk } })).status, 200, "Admin xóa toàn bộ dữ liệu, khôi phục bản sao lưu");
});
test("xóa màu, size còn hàng ở bất cứ đâu thì chặn; về 0 thì xóa được", async () => {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, "2468"); const tk = await ticket(s.base, own, "2468");
  const set = (c, id, data, o = {}) => call(s.base, own, "/api/set", { c, id, data, act: { id: "x", tk }, ...o });
  const p = { code: "A", colors: ["Đen", "Trắng", "Đỏ"], sizes: ["S", "M"], stock: { "Đen__S": 2, "Đen__M": 0, "Trắng__S": 0, "Đỏ__S": 0 } };
  await set("products", "A", p); await set("branches", "b1", { name: "Q1", staff: [] }); await set("munits", "m1", { name: "May 1" });
  await set("bmoves", "m", { br: "b1", type: "xin", lines: [L("A", "Trắng", "S", { qty: 3 })] });
  await set("mprod", "x", { lines: [{ code: "A", color: "Đỏ", qty: 4, to: "m1" }] });
  const drop = async (o, ren) => { const r = await set("products", "A", { ...p, ...o }, ren ? { ren: { from: "A", colors: {}, sizes: {}, ...ren } } : {}); return [r.status, r.body.error || ""]; };
  const no = async (re, ...a) => { const [st, m] = await drop(...a); assert.equal(st, 409); assert.match(m, re); };
  await no(/Đen.*kho tổng 2/, { colors: ["Trắng", "Đỏ"] }); await no(/Trắng.*Q1 3/, { colors: ["Đen", "Đỏ"] }); await no(/Đỏ.*May 1 4/, { colors: ["Đen", "Trắng"] }); await no(/size S.*kho tổng 2/, { sizes: ["M"] });
  await no(/Đen/, { colors: ["Đen", "Đỏ"] }, { colors: { "Trắng": "Đen" } }); // xóa Đen rồi đặt tên Trắng thành Đen
  const upd = await call(s.base, own, "/api/update", { c: "products", id: "A", data: { colors: ["Đỏ"] }, act: { id: "x", tk } }); assert.equal(upd.status, 409);
  assert.deepEqual(await drop({ sizes: ["S"], stock: { "Đen__S": 2 } }), [200, ""], "size M hết hàng");
  assert.deepEqual(await drop({ colors: ["Than", "Trắng", "Đỏ"], sizes: ["S"], stock: { "Than__S": 2 } }, { colors: { "Đen": "Than" } }), [200, ""], "đổi tên không phải xóa");
});
