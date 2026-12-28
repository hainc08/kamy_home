// CR-079: chấm công, lương ở phần Bán vải dùng chung luật luong.mjs qua lớp chuyển đổi luongvai.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { startServer, seedUsers, newPw, login, call, mkAcc, tmpDir } from "./helpers.mjs";
import { lgDay, lgAt, lgMonth, lgNo, lgYm, LG_CAT } from "../local/luong.mjs";
import { lvDB, lvStep, lvMigrate, lvLock, lvHide } from "../local/luongvai.mjs";

const NOW = lgAt("2026-12-28"), YM = "2026-12", T = (d) => lgAt(d), who = { uid: "u", name: "Chủ", cong: true, luong: true, place: "*" };
const emp = (name, v, o = {}) => ({ name, br: "", base: [{ f: "", v }], per: [{ s: "", e: "" }], from: YM, at: 1, ...o });
const base = (o = {}) => ({ emps: { a: emp("Lan", 9e6), b: emp("Hoa", 6e6) }, attend: {}, expenses: {}, settings: {}, ...o });
const ghi = (v, r) => { for (const o of r.ops) { v[o.c] ||= {}; if (o.type === "del") delete v[o.c][o.id]; else v[o.c][o.id] = o.data; } return v; };
let n = 0; const buoc = (v, b) => { const r = lvStep(v, b, who, NOW, "id" + ++n + "xxxxxx"); if (r.ops) ghi(v, r); return r; };

test("ngày công mặc định bên vải là 30; đặt rồi thì theo số đã đặt", () => {
  const v = base(); buoc(v, { a: "mark", br: "", day: "2026-12-10", ch: [{ e: "a", k: "s", v: 1 }, { e: "a", k: "c", v: 1 }] });
  assert.equal(lgMonth(lvDB(v), "a", YM).tong, 9e6 - 3e5);
  buoc(v, { a: "ot", ym: YM, v: 50000, mode: "now" }); assert.deepEqual(v.settings.luong.wd, [{ f: "", v: 30 }], "đổi giá tăng ca không làm mất ngày công 30");
  buoc(v, { a: "wd", ym: YM, v: 25 }); assert.equal(lgMonth(lvDB(v), "a", YM).tong, 9e6 - 36e4); assert.equal(lgMonth(lvDB(v), "a", "2026-11").wd, 30);
});
test("ứng rồi trả lương: ghi vào expenses đúng dạng của app vải, trừ ứng, hủy được", () => {
  const v = base(); buoc(v, { a: "adv", emp: "a", id: "ung0001", amount: 1e6, method: "transfer", day: "2026-12-05" });
  const u = v.expenses.ung0001; assert.deepEqual([u.cat, u.adv, u.amount, u.method, u.by, u.at, u.paidAt], ["salary", "Lan", 1e6, "transfer", "Chủ", T("2026-12-05"), T("2026-12-05")]);
  assert.ok(!("kind" in u) && !("byName" in u));
  assert.equal(buoc(v, { a: "pay", emp: "a", ym: YM, id: "tra0001", want: 9e6, method: "cash" }).status, 409, "số cũ chưa trừ ứng thì từ chối");
  const r = buoc(v, { a: "pay", emp: "a", ym: YM, id: "tra0001", want: 8e6, method: "cash" }), x = v.expenses.tra0001;
  assert.deepEqual([x.cat, x.amount, x.eid, x.salm, x.advs, x.paidAt, x.partner], ["salary", 8e6, "a", YM, { ung0001: 1e6 }, NOW, ""]);
  assert.ok(r.ops.some((o) => o.c === "logs" && /Lan/.test(o.data.what) && o.data.by === "Chủ"), "có nhật ký");
  assert.equal(lgMonth(lvDB(v), "a", YM).st, "xong");
  const h = buoc(v, { a: "unpay", cap: "tra0001" }); assert.equal(h.need, true); assert.ok(!v.expenses.tra0001); assert.equal(lgMonth(lvDB(v), "a", YM).tra, 8e6);
});
test("khoản lương cũ gộp nhiều người: tháng đó coi là xong, ứng đã trừ không trừ lại, phần âm chuyển sang lần sau", () => {
  const v = base({ expenses: {
    u1: { cat: "salary", adv: "Hoa", amount: 7e6, method: "cash", at: T("2026-11-10") }, u2: { cat: "salary", adv: "lan.", amount: 2e5, method: "cash", at: T("2026-12-02") },
    s1: { cat: "salary", amount: 9e6, method: "cash", at: T("2026-11-30"), staff: { days: 30, list: [{ name: "Lan", sal: 9e6, off: 0, net: 9e6 }, { name: "Hoa", sal: 6e6, off: 0, adv: 7e6, advs: ["u1"], net: -1e6 }] } } } });
  v.emps.a.from = v.emps.b.from = "2026-11"; const D = lvDB(v);
  assert.deepEqual([lgMonth(D, "a", "2026-11").st, lgMonth(D, "b", "2026-11").st, lgNo(D, "a", NOW), lgNo(D, "b", NOW)], ["cu", "cu", [], []]);
  assert.deepEqual([lgMonth(D, "a", YM).tra, lgMonth(D, "b", YM).tra], [9e6 - 2e5, 5e6]);
  buoc(v, { a: "pay", emp: "b", ym: YM, id: "tra0002", want: 5e6, method: "cash" }); assert.equal(lgMonth(lvDB(v), "b", YM).st, "xong"); assert.equal(lgMonth(lvDB(v), "b", "2027-01").ung, 0, "phần âm chỉ trừ một lần");
  assert.equal(lvLock(v, { type: "del", id: "s1" }), "luong-used"); assert.equal(lvLock(v, { type: "set", id: "s1", data: { ...v.expenses.s1, amount: 1 } }), "luong-used"); assert.equal(lvLock(v, { type: "set", id: "s1", data: { ...v.expenses.s1, imgs: ["x"] } }), "");
});
test("phần âm đã trừ ở khoản lương cũ sau đó thì không trừ nữa", () => {
  const v = base({ expenses: { s1: { cat: "salary", amount: 0, at: T("2026-10-30"), staff: { days: 30, list: [{ name: "Hoa", sal: 6e6, off: 0, net: -1e6 }] } }, s2: { cat: "salary", amount: 5e6, at: T("2026-11-30"), staff: { days: 30, list: [{ name: "Hoa", sal: 6e6, off: 0, owe: 1e6, oweOf: ["s1"], net: 5e6 }] } } } });
  assert.equal(lgMonth(lvDB(v), "b", YM).tra, 6e6);
});
test("lương trả đầu tháng cho tháng trước: chuyển tháng ghi vào đúng khoản cũ; đổi tên người thì phiếu cũ theo tên mới", () => {
  const v = base({ expenses: { s1: { cat: "salary", amount: 15e6, at: T("2026-12-02"), note: "Lương", staff: { days: 30, list: [{ name: "Lan", sal: 9e6, net: 9e6 }, { name: "Hoa", sal: 6e6, net: 6e6 }] } }, u1: { cat: "salary", adv: "Lan", amount: 1e5, at: T("2026-12-20") } } });
  assert.equal(lgMonth(lvDB(v), "a", YM).st, "cu"); buoc(v, { a: "cu", cap: "s1#0" });
  assert.deepEqual([v.expenses.s1.salm, v.expenses.s1.amount, Object.keys(v.expenses).length], ["2026-11", 15e6, 2]); assert.deepEqual([lgMonth(lvDB(v), "a", YM).st, lgMonth(lvDB(v), "b", "2026-11").st], ["cho", "cu"]);
  const r = buoc(v, { a: "edit", emp: "a", name: "Lan Anh", ym: YM }); assert.equal(r.need, true); assert.deepEqual([v.expenses.s1.staff.list.map((x) => x.name), v.expenses.u1.adv], [["Lan Anh", "Hoa"], "Lan Anh"]); assert.equal(lgMonth(lvDB(v), "a", YM).ung, 1e5);
});
test("chi nhánh: nhân viên, khoản trả mang đúng nơi; cùng tên ở hai nơi không lẫn", () => {
  const v = base({ settings: { branches: { list: [{ id: "cn1", name: "CN 1" }] } } }); assert.equal(buoc(v, { a: "add", br: "cn9", name: "X", base: 1e6 }).status, 409);
  const r = buoc(v, { a: "add", br: "cn1", name: "Lan", base: 3e6 }); buoc(v, { a: "pay", emp: r.id, ym: YM, id: "tra0003", want: 3e6 });
  assert.equal(v.expenses.tra0003.br, "cn1"); assert.equal(lgMonth(lvDB(v), "a", YM).st, "cho");
});
test("chuyển danh sách lương cũ: một lần, đủ nơi, ngày công theo cửa hàng chính, người còn nợ ứng không có trong danh sách vẫn được giữ", () => {
  const v = { expenses: { u: { cat: "salary", adv: "Tú", amount: 3e5, at: T("2026-12-01") } }, settings: { costs: { items: [], staff: { _: { days: 28, list: [{ name: "Lan", sal: 9e6 }, { name: "lan", sal: 1 }, { name: "", sal: 5 }] }, cn1: { days: 30, list: [{ name: "Lan", sal: 5e6 }] } } } } };
  let i = 0; ghi(v, { ops: lvMigrate(v, NOW, () => "e" + ++i) }); const E = Object.values(v.emps).map((e) => [e.name, e.br, e.base[0].v, e.from]);
  assert.deepEqual(E, [["Lan", "", 9e6, YM], ["Lan", "cn1", 5e6, YM], ["Tú", "", 0, YM]]); assert.equal(v.settings.luong.wd[0].v, 28); assert.equal(v.settings.costs.staffMv, 1); assert.deepEqual(lvMigrate(v, NOW, () => "z"), []); assert.deepEqual(lvMigrate({}, NOW, () => "z"), []);
});
test("khóa ghi thẳng: khoản trả lương chỉ đổi được ảnh; khoản ứng chưa trừ thì sửa được, đã trừ thì không", () => {
  const v = base(); buoc(v, { a: "adv", emp: "a", id: "ung0002", amount: 1e6 }); const u = v.expenses.ung0002;
  assert.equal(lvLock(v, { type: "set", id: "ung0002", data: { ...u, amount: 5e5 } }), ""); assert.equal(lvLock(v, { type: "set", id: "moi", data: { cat: "salary", eid: "a", salm: YM, amount: 1 } }), "luong-lock");
  buoc(v, { a: "pay", emp: "a", ym: YM, id: "tra0004", want: 8e6 }); const x = v.expenses.tra0004;
  assert.equal(lvLock(v, { type: "del", id: "tra0004" }), "luong-lock"); assert.equal(lvLock(v, { type: "set", id: "tra0004", data: { ...x, eid: undefined, cat: "other" } }), "luong-lock"); assert.equal(lvLock(v, { type: "set", id: "tra0004", data: { ...x, imgs: ["a"] } }), "");
  assert.equal(lvLock(v, { type: "del", id: "ung0002" }), "luong-used"); assert.equal(lvLock(v, { type: "set", id: "k", data: { cat: "rent", amount: 1 } }), "");
});
test("người chỉ chấm công không nhận số lương; số tiền khoản chi vẫn còn để quỹ đúng", () => {
  const w = { rights: { l_cong: true } }, e = lvHide(w, "emps", "a", emp("Lan", 9e6, { ot: [{ f: "", v: 1 }], tru: { [YM]: 5 } })); assert.deepEqual(Object.keys(e).sort(), ["at", "br", "from", "name", "per"]);
  assert.deepEqual(lvHide(w, "expenses", "x", { cat: "salary", amount: 5, at: 1, method: "cash", note: "Lương Lan 9tr", eid: "a", staff: {} }), { cat: "salary", amount: 5, at: 1, method: "cash", note: "Lương nhân viên" });
  assert.deepEqual(lvHide(w, "settings", "luong", { wd: [1], ot: [2], at: 3 }), { at: 3 }); const k = { cat: "rent", amount: 5 }; assert.equal(lvHide(w, "expenses", "x", k), k); const f = emp("L", 1); assert.equal(lvHide({ rights: { r_view: true } }, "emps", "a", f), f);
});

/* ---------- qua server thật ---------- */
const OWN = "chu@x.vn", wait = (ms) => new Promise((r) => setTimeout(r, ms)), PIN = "2468";
import crypto from "node:crypto";
async function shop(seed = {}) {
  const dir = tmpDir(), pw = newPw(); seedUsers(dir, [{ email: OWN, pw }]); fs.mkdirSync(path.join(dir, "vai", "db"), { recursive: true });
  const D = { ...seed, settings: { shop: { name: "V", liqh: crypto.createHash("sha256").update("kv:" + PIN).digest("hex") }, ...seed.settings } }; for (const [c, x] of Object.entries(D)) fs.writeFileSync(path.join(dir, "vai", "db", c + ".json"), JSON.stringify(x));
  const s = await startServer({ dir, env: { OWNER_EMAILS: OWN, VAI_DB: "file" } }), own = (await login(s.base, "chu", pw)).cookie;
  for (let i = 0; i < 100 && (await (await fetch(s.base + "/healthz")).json()).vai !== "on"; i++) await wait(50);
  const db = (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, "vai", "db", c + ".json"), "utf8")); } catch { return {}; } };
  const nv = async (user, rights) => { const a = await mkAcc(s.base, own, { user, role: "fab", vai: "sales" }), r = await call(s.base, own, "/vai/api/accounts/" + a.uid, { rights }); assert.equal(r.status, 200, JSON.stringify(r.body)); return a.cookie; };
  return { ...s, own, db, nv, L: (c, b) => call(s.base, c, "/vai/api/luong", b), pin: (c) => call(s.base, c, "/vai/api/pin", { pin: PIN }) };
}
const snap = async (s, c) => { const r = await fetch(s.base + "/vai/api/events", { headers: { Cookie: c } }), rd = r.body.getReader(); let t = ""; while (!/event: snapshot\ndata: .*\n\n/.test(t)) t += new TextDecoder().decode((await rd.read()).value); await rd.cancel(); return JSON.parse(/event: snapshot\ndata: (.*)\n\n/.exec(t)[1]); };

test("server: chuyển danh sách lúc khởi động; ghi qua /api/luong; sửa số có sẵn, hủy lần trả cần mật mã, kể cả Admin", async () => {
  const s = await shop({ settings: { costs: { items: [], staff: { _: { days: 30, list: [{ name: "Lan", sal: 9e6 }] } } } } });
  try {
    const [id] = Object.keys(s.db("emps")), ym = lgDay(Date.now()).slice(0, 7); assert.equal(s.db("emps")[id].name, "Lan");
    const want = 9e6; assert.equal((await s.L(s.own, { a: "pay", emp: id, ym, id: "traabc1", want, method: "cash" })).status, 200); assert.equal(s.db("expenses").traabc1.amount, want);
    const r = await s.L(s.own, { a: "unpay", cap: "traabc1" }); assert.deepEqual([r.status, r.body.error], [428, "pin-required"]);
    assert.equal((await s.pin(s.own)).status, 200); assert.equal((await s.L(s.own, { a: "unpay", cap: "traabc1" })).status, 200); assert.ok(!s.db("expenses").traabc1);
    assert.equal((await s.L(s.own, { a: "edit", emp: id, base: 1e7, ym })).status, 428, "mật mã chỉ dùng cho một lần sửa");
    for (const [c, k, d] of [["emps", "z", emp("Z", 1)], ["attend", "z", {}], ["settings", "luong", {}], ["expenses", "z", { cat: "salary", eid: id, salm: ym, amount: 1, at: 1 }]]) assert.ok([403, 409].includes((await call(s.base, s.own, "/vai/api/set", { c, id: k, data: d })).status), c);
    assert.equal((await call(s.base, s.own, "/vai/api/set", { c: "emps", id: "z", data: emp("Z", 1), raw: 1 })).status, 200, "khôi phục sao lưu");
  } finally { await s.stop(); }
});
test("server: quyền chấm công chỉ chấm được, không thấy số lương; người không có quyền bị từ chối; ghi vào ngày đã chốt sổ cần mật mã", async () => {
  const qua = lgDay(Date.now() - 864e5), s = await shop({ emps: { a: emp("Lan", 9e6) }, closings: { [qua.replaceAll("-", "")]: { at: 1 } } });
  try {
    const cc = await s.nv("chamcong", { l_cong: true }), ban = await s.nv("banhang", { b_out: true }), nay = lgDay(Date.now()), ym = nay.slice(0, 7), mark = { a: "mark", br: "", day: nay, ch: [{ e: "a", k: "s", v: 1 }] };
    assert.deepEqual([(await s.L(ban, mark)).status, (await s.L(cc, mark)).status, (await s.L(cc, { a: "adv", emp: "a", id: "ungabc1", amount: 1 })).status], [403, 200, 403]);
    assert.ok(s.db("attend")["main__" + nay].s.a); const x = await snap(s, cc); assert.deepEqual([x.emps.a.name, x.emps.a.base], ["Lan", undefined]); assert.ok((await snap(s, s.own)).emps.a.base);
    if (qua.slice(0, 7) === ym) { const b = { a: "adv", emp: "a", id: "ungabc2", amount: 1000, day: qua }; assert.equal((await s.L(s.own, b)).status, 428); await s.pin(s.own); assert.equal((await s.L(s.own, b)).status, 200); }
  } finally { await s.stop(); }
});
test("server: khoản chưa trả bấm thanh toán không cần mật mã, hủy lần trả thì cần; trả vào ngày đã chốt sổ cần mật mã", async () => {
  const qua = lgDay(Date.now() - 864e5), s = await shop({ closings: { [qua.replaceAll("-", "")]: { at: 1 } } });
  try {
    const k = await s.nv("ketoan", { e_edit: true }), put = (data) => call(s.base, k, "/vai/api/set", { c: "expenses", id: "e1", data }), e = { cat: "rent", amount: 5e6, method: "cash", note: "Nhà", at: lgAt(qua), by: "K", partner: "", paid: false };
    assert.equal((await put(e)).status, 200, "khoản chưa trả ghi vào ngày đã chốt không đụng két");
    const tra = { ...e, paid: true, paidAt: Date.now(), paidBy: "K", method: "transfer" }; assert.equal((await put({ ...tra, paidAt: lgAt(qua) })).status, 403); assert.equal((await put({ ...tra, amount: 1 })).status, 403, "đổi cả số tiền thì là sửa");
    assert.equal((await put(tra)).status, 200); assert.equal((await put(e)).status, 403); await s.pin(k); assert.equal((await put(e)).status, 200);
  } finally { await s.stop(); }
});
