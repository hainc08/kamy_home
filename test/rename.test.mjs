// Đổi mã, tên màu, tên size: mọi phiếu đổi theo (BR-SP-03)
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { renameSlips } from "../local/rename.mjs";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc, setPin, ticket } from "./helpers.mjs";

const L = (code = "A", color = "Đen", size = "S", o = {}) => ({ code, color, size, qty: 1, ...o });
const REN = { from: "A", colors: { "Đen": "Than", "Than": "Đen" }, sizes: { S: "M" } };
const run = (db, ren = REN, to = "B") => Object.fromEntries(renameSlips(db, to, ren).map((o) => [`${o.kind} ${o.c}/${o.id}`, o.data]));

test("dòng phiếu của mọi nhóm đổi mã, màu, size; mã khác và phiếu không liên quan giữ nguyên", () => {
  for (const c of ["bmoves", "mprod", "mpay", "picks", "ships", "cutords", "cutjobs"]) {
    const r = run({ [c]: { x: { note: "A", lines: [L(), L("C"), L("A", "Than")] }, y: { lines: [L("C")] } } });
    assert.deepEqual(r, { [`set ${c}/x`]: { note: "A", lines: [L("B", "Than", "M"), L("C"), L("B", "Đen", "M")] } }, c); // hoán đổi tên hai màu không bị đổi hai lần
  }
});
test("phiếu lồng, bảng theo mã, theo mã|màu", () => {
  const r = run({ bmoves: { x: { lines: [L()], mdata: { lines: [L()] } } }, matmv: { u: { lines: [{ mat: "v", qty: 2 }], bycode: { A: { n: 1, m: { v: 2 } }, C: { n: 1 } } } }, cutords: { k: { lines: [], cut: [L()], fper: { v: { A: "1,2" } }, cfab: { "A|Đen": [1], "C|Đen": [2] } } } });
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

const stops = []; after(async () => { for (const s of stops) await s(); });
test("server: đổi cùng một lần ghi, cần mật mã, chỉ từ mã đang có sang mã chưa có; lịch sử ghi là app tự cập nhật", async () => {
  const dir = tmpDir(), pw = newPw(), PIN = "2468"; seedUsers(dir, [{ email: "chu@shop.vn", pw }]);
  const s = await startServer({ dir, env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: "chu@shop.vn" } }); stops.push(s.stop);
  const own = (await login(s.base, "chu", pw)).cookie; await setPin(s.base, own, PIN);
  const nv = await mkAcc(s.base, own, { user: "nhanvien", role: "sales", rights: { p_edit: true, s_out: true } });
  const all = (c) => JSON.parse(fs.readFileSync(path.join(dir, "db", c + ".json"), "utf8"));
  const p = { code: "A", colors: ["Đen"], sizes: ["S"], stock: {} }, set = (c, id, data) => call(s.base, own, "/api/set", { c, id, data });
  for (const id of ["A", "Z"]) await set("products", id, { ...p, code: id });
  await set("bmoves", "m", { br: "b1", type: "xin", lines: [L()] });
  const np = { ...p, code: "B", colors: ["Than"] }, ren = { from: "A", colors: { "Đen": "Than" }, sizes: {} };
  const save = (id, data, r, tk) => call(s.base, nv.cookie, "/api/set", { c: "products", id, data, ren: r, act: { id: "x", btn: "Lưu mã hàng", tk } });
  assert.equal((await save("B", np, ren)).status, 428); assert.equal(all("bmoves").m.lines[0].code, "A");
  const tk = await ticket(s.base, nv.cookie, PIN);
  assert.equal((await save("Z", { ...p, code: "Z" }, ren, tk)).status, 400, "gộp vào mã đang có");
  assert.equal((await save("B", np, { ...ren, from: "KHONG" }, tk)).status, 400, "mã cũ không có");
  assert.equal((await save("B", np, ren, tk)).status, 200);
  assert.deepEqual([all("bmoves").m.lines[0].code, all("bmoves").m.lines[0].color, all("products").B.colors], ["B", "Than", ["Than"]]);
  const H = (await call(s.base, own, "/api/audit?limit=20")).body.items; assert.ok(H, "đọc lịch sử");
  const e = H.find((x) => x.c === "bmoves" && x.op === "edit"); assert.equal(e?.auto, 1);
  // sửa tên màu tại chỗ: lần sửa mã hàng vẫn là người dùng sửa
  assert.equal((await save("B", { ...np, colors: ["Xám"] }, { from: "B", colors: { Than: "Xám" }, sizes: {} }, tk)).status, 200);
  assert.equal(all("bmoves").m.lines[0].color, "Xám");
  const q = (await call(s.base, own, "/api/audit?limit=20")).body.items.find((x) => x.c === "products" && x.op === "edit"); assert.equal(q.auto, undefined);
});
