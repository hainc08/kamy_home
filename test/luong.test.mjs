// Chấm công, lương nhân viên (CR-077, local/luong.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../local/luong.mjs";
const NOW = L.lgAt("2026-12-20"), W = { uid: "u", name: "Chủ", cong: true, luong: true, place: "*" };
const mk = (o = {}) => ({ emps: { a: { name: "Lan", br: "", base: [{ f: "", v: 7800000 }], per: [{ s: "", e: "" }], from: "2026-11" } }, attend: {}, capital: {}, branches: {}, settings: { luong: { wd: [{ f: "", v: 26 }], ot: [{ f: "", v: 50000 }] } }, ...o });
let n = 0; const go = (db, b, now = NOW, who = W) => { const r = L.lgStep(db, b, who, now, "nid" + n++); if (r.ops) for (const o of r.ops) { db[o.c] ||= {}; if (o.kind === "del") delete db[o.c][o.id]; else db[o.c][o.id] = o.data; } return r; };
const mark = (db, day, k, v = 1, e = "a", now) => go(db, { a: "mark", day, ch: [{ e, k, v }] }, now), M = (db, ym, id = "a") => L.lgMonth(db, id, ym);
const pay = (db, ym, o = {}) => go(db, { a: "pay", emp: "a", ym, id: "cap-" + n, want: M(db, ym).tra, ...o });

test("nghỉ nửa buổi, cả ngày, tăng ca vào đúng lương tháng", () => {
  const db = mk(); mark(db, "2026-11-02", "s"); mark(db, "2026-11-03", "s"); mark(db, "2026-11-03", "c"); mark(db, "2026-11-05", "t", 2);
  const r = M(db, "2026-11"); assert.deepEqual([r.off, r.ot, r.otm, r.tong, r.st], [1.5, 2, 100000, 7800000 - 450000 + 100000, "cho"]);
});
test("vào làm, nghỉ việc giữa tháng: chia theo số ngày của tháng", () => {
  const db = mk(); db.emps.a.per = [{ s: "2026-11-16", e: "" }]; assert.deepEqual([M(db, "2026-11").lam, M(db, "2026-11").tong, M(db, "2026-10").st], [15, 3900000, "none"]);
  db.emps.a.per = [{ s: "", e: "2026-11-10" }, { s: "2026-11-21", e: "" }]; assert.equal(M(db, "2026-11").tong, 5200000);
  assert.equal(mark(db, "2026-11-15", "s").status, 422, "không chấm ngày không làm");
});
test("giá tăng ca đổi: từ hôm nay, cả tháng, từ tháng sau; tháng cũ giữ giá cũ", () => {
  const v = (db, d) => L.lgOtv(db, db.emps.a, d), D = ["2026-11-10", "2026-12-05", "2026-12-25", "2027-01-05"];
  for (const [mode, ym, want] of [["now", "2026-12", [5, 5, 7, 7]], ["month", "2026-12", [5, 7, 7, 7]], ["next", "2026-12", [5, 5, 5, 7]], ["month", "2026-11", [7, 5, 5, 5]]]) {
    const db = mk(), r = go(db, { a: "ot", v: 70000, mode, ym }); assert.equal(r.need, true); assert.deepEqual(D.map((d) => v(db, d) / 1e4), want, mode + ym);
  }
  const db = mk(); go(db, { a: "ot", emp: "a", v: 90000, mode: "now", ym: "2026-12" }); assert.deepEqual(D.map((d) => v(db, d) / 1e4), [5, 5, 9, 9]); go(db, { a: "ot", emp: "a", v: null, mode: "month", ym: "2026-12" }); assert.equal(v(db, "2026-12-25"), 50000);
  const k = mk(); k.settings.luong.ot = []; assert.equal(go(k, { a: "ot", v: 40000, mode: "now", ym: "2026-12" }).need, false); assert.equal(v(k, "2026-12-01"), 40000, "lần đầu đặt giá thì tính cho cả ngày đã chấm trước đó");
});
test("đổi lương tháng chỉ từ tháng đang xem về sau", () => {
  const db = mk(); assert.equal(go(db, { a: "edit", emp: "a", base: 9000000, ym: "2026-12" }).need, true); assert.deepEqual(["2026-11", "2026-12", "2027-02"].map((m) => M(db, m).base), [7800000, 9000000, 9000000]);
  go(db, { a: "wd", v: 30, ym: "2026-12" }); assert.deepEqual(["2026-11", "2026-12"].map((m) => M(db, m).wd), [26, 30]);
});
test("trả lương tháng trước: chi phí ở tháng đó, tiền ra ngày trả; trả lại lần nữa thì chặn, gửi lặp thì bỏ qua", () => {
  const db = mk(), r = pay(db, "2026-11", { id: "cap-x1" }), c = db.capital["cap-x1"]; assert.equal(r.status, undefined);
  assert.deepEqual([c.amount, L.lgDay(c.at), L.lgDay(c.paidAt), c.salm, M(db, "2026-11").st], [7800000, "2026-11-30", "2026-12-20", "2026-11", "xong"]);
  assert.equal(pay(db, "2026-11", { id: "cap-x1" }).done, true); assert.equal(pay(db, "2026-11", { id: "cap-x2" }).status, 409); assert.equal(go(db, { a: "pay", emp: "a", ym: "2026-12", id: "cap-x3", want: 1 }).status, 409); assert.equal(pay(db, "2027-01").status, 422);
});
test("ứng lương trừ vào kỳ gần nhất; ứng quá thì kỳ sau trừ tiếp; ứng của tháng sau không trừ vào tháng trước", () => {
  const db = mk(); go(db, { a: "adv", emp: "a", amount: 8000000, id: "adv-01", day: "2026-11-20" }); go(db, { a: "adv", emp: "a", amount: 500000, id: "adv-02", day: "2026-12-10" });
  assert.deepEqual([M(db, "2026-11").tra, M(db, "2026-11").hien], [0, -200000]); pay(db, "2026-11"); assert.equal(M(db, "2026-11").st, "xong"); assert.equal(M(db, "2026-12").tra, 7800000 - 700000);
  pay(db, "2026-12"); assert.equal(Object.values(db.capital).reduce((a, x) => a + x.amount, 0), 15600000, "tổng chi bằng hai tháng lương");
});
test("sửa chấm công sau khi trả: thiếu thì trả thêm, dư thì trừ lần sau; tổng tiền chi luôn đúng", () => {
  const db = mk(); mark(db, "2026-11-02", "s"); pay(db, "2026-11"); assert.equal(mark(db, "2026-11-02", "s", 0).need, true); let r = M(db, "2026-11"); assert.deepEqual([r.lech, r.con], [true, 150000]); pay(db, "2026-11"); assert.equal(M(db, "2026-11").st, "xong");
  mark(db, "2026-11-03", "s"); mark(db, "2026-11-03", "c"); r = M(db, "2026-11"); assert.equal(r.con, -300000); assert.deepEqual(L.lgNo(db, "a", NOW).map((x) => x.con), [-300000]);
  go(db, { a: "tru", emp: "a", ym: "2026-11", on: 1 }); assert.deepEqual([M(db, "2026-11").st, M(db, "2026-12").tra], ["xong", 7500000]); const last = Object.keys(db.capital)[0]; assert.equal(go(db, { a: "unpay", cap: last }).status, 409);
  pay(db, "2026-12"); assert.equal(Object.values(db.capital).reduce((a, x) => a + x.amount, 0), 7800000 * 2 - 300000); assert.equal(go(db, { a: "tru", emp: "a", ym: "2026-11" }).status, 409, "đã trừ rồi thì không bỏ được");
  const k = Object.entries(db.capital).find(([, x]) => x.trud)[0]; assert.equal(go(db, { a: "unpay", cap: k }).need, true); assert.equal(M(db, "2026-12").tra, 7500000, "hủy lần trả thì phần trừ trở lại");
});
test("cho nghỉ làm phải trả hết lương các tháng; đi làm lại; xóa chỉ khi chưa có gì", () => {
  const db = mk(), b = { a: "off", emp: "a", day: "2026-12-15" }; let r = go(db, b); assert.equal(r.status, 409); assert.match(r.error, /11\/2026, tháng 12\/2026/); const tong = 7800000 + Math.round(7800000 * 15 / 31);
  assert.equal(go(db, { ...b, pay: 1, want: 5 }).status, 409); r = go(db, { ...b, pay: 1, want: tong }); assert.equal(r.ops.length, 3); assert.equal(L.lgOff(db.emps.a, NOW), "2026-12-15"); assert.equal(M(db, "2026-12").st, "xong"); assert.equal(M(db, "2027-01").st, "none");
  assert.equal(go(db, { a: "del", emp: "a" }).status, 409); go(db, { a: "back", emp: "a", day: "2026-12-18" }); assert.deepEqual(db.emps.a.per, [{ s: "", e: "2026-12-15" }, { s: "2026-12-18", e: "" }]); assert.equal(M(db, "2026-12").lam, 29);
  const k = mk(); assert.equal(go(k, { a: "del", emp: "a" }).need, true); assert.deepEqual(k.emps, {});
});
test("quyền: người chỉ chấm công không đụng lương, không chấm nơi khác; ngày cũ đã chấm thì cần mật mã", () => {
  const kho = { uid: "k", name: "Kho", cong: true, luong: false, place: "" }, db = mk({ branches: { b1: { name: "Q1" } } });
  assert.equal(go(db, { a: "mark", br: "b1", day: "2026-12-20", ch: [{ e: "a", k: "s", v: 1 }] }, NOW, kho).status, 403); for (const a of ["pay", "ot", "add", "edit", "unpay", "off"]) assert.equal(go(db, { a, emp: "a" }, NOW, kho).status, 403, a);
  assert.equal(go(db, { a: "mark", day: "2026-12-20", ch: [{ e: "a", k: "s", v: 1 }] }, NOW, { ...kho, cong: false }).status, 403);
  const c = (day, v) => go(db, { a: "mark", day, ch: [{ e: "a", k: "s", v }] }, NOW, kho).need; assert.deepEqual([c("2026-12-20", 1), c("2026-12-20", 0), c("2026-12-10", 1), c("2026-12-10", 0)], [false, false, false, true]);
});
test("thêm, đổi tên; tên trùng thì chặn; khoản ứng cũ đi theo tên mới", () => {
  const db = mk({ capital: { u: { kind: "exp", cat: L.LG_CAT, emp: "Lan", adv: 1, amount: 200000, at: L.lgAt("2026-12-02"), paid: true } } }); assert.equal(go(db, { a: "add", name: " lan ", base: 5 }).status, 409); assert.equal(go(db, { a: "add", name: "Hoa", base: 0 }).status, 422);
  const r = go(db, { a: "add", name: "Hoa", base: 6000000, start: "2026-12-10" }); assert.equal(M(db, "2026-12", r.id).lam, 22); go(db, { a: "edit", emp: "a", name: "Lan Anh" }); assert.equal(db.capital.u.emp, "Lan Anh"); assert.equal(M(db, "2026-12").ung, 200000);
});
test("chuyển danh sách lương cũ: một lần, tháng đã ghi lương kiểu cũ coi là xong", () => {
  const db = { settings: { expmulti: { cats: ["Điện"], emps: [{ name: "Lan", base: 7000000 }, { name: "Lan", base: 6000000, br: "b1" }], wd: 28 } }, capital: { l: { kind: "exp", cat: L.LG_CAT, emp: "Lan", amount: 6500000, at: NOW, paid: true } } };
  for (const o of L.lgMigrate(db, NOW, () => "e" + n++)) (db[o.c] ||= {})[o.id] = o.data; assert.equal(Object.keys(db.emps).length, 2); assert.equal(L.lgWd(db, "2026-12"), 28); assert.deepEqual(L.lgMigrate(db, NOW, () => "z"), []);
  const id = L.lgEmps(db, "")[0].id; assert.equal(M(db, "2026-12", id).st, "cu"); assert.equal(go(db, { a: "cu", cap: "l" }).need, true); assert.deepEqual([M(db, "2026-12", id).st, M(db, "2026-11", id).st], ["cho", "cu"]);
});
test("hôm nay: người nghỉ, người tăng ca; ghi thẳng khoản trả lương bị chặn", () => {
  const db = mk(); mark(db, "2026-12-20", "s"); mark(db, "2026-12-20", "c"); mark(db, "2026-12-20", "t", 1); const t = L.lgToday(db, "", "2026-12-20"); assert.deepEqual([t.nghi[0].k, t.tang[0].n, t.at], ["d", 1, NOW]);
  assert.ok(L.lgBlock("capital", undefined, { cat: L.LG_CAT, eid: "a" })); assert.equal(L.lgBlock("capital", undefined, { cat: L.LG_CAT, eid: "a", adv: 1 }), "");
});
