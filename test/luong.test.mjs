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
const chi = (db) => Object.values(db.capital).reduce((a, x) => a + x.amount, 0);
test("sửa chấm công sau khi trả: thiếu thì trả thêm được ngay; dư thì tự trừ tháng sau; tổng tiền chi luôn đúng", () => {
  const db = mk(); mark(db, "2026-11-02", "s"); pay(db, "2026-11"); assert.equal(mark(db, "2026-11-02", "s", 0).need, true); let r = M(db, "2026-11"); assert.deepEqual([r.lech, r.con, r.tra], [true, 150000, 150000]); pay(db, "2026-11"); assert.equal(M(db, "2026-11").st, "xong");
  mark(db, "2026-11-03", "s"); mark(db, "2026-11-03", "c"); r = M(db, "2026-11"); assert.deepEqual([r.con, r.st], [-300000, "lech"]); assert.deepEqual(L.lgNo(db, "a", NOW), [], "tháng đã trả thì không còn nhắc");
  assert.equal(M(db, "2026-12").tra, 7500000, "tự trừ, không phải bấm"); pay(db, "2026-12"); assert.equal(chi(db), 7800000 * 2 - 300000); assert.deepEqual([M(db, "2026-11").st, M(db, "2026-11").sang, M(db, "2026-12").st, M(db, "2027-01").tra], ["xong", -300000, "xong", 7800000], "trừ đúng một lần");
  const k = Object.entries(db.capital).find(([, x]) => x.trud)[0]; assert.equal(go(db, { a: "unpay", cap: k }).need, true); assert.deepEqual([M(db, "2026-12").tra, M(db, "2026-11").st], [7500000, "lech"], "hủy lần trả thì phần trừ trở lại");
});
test("đã chốt lương mà trả thiếu: tự cộng vào tháng sau, chi phí tháng đã chốt không đổi; bù rồi thì không trả thêm lần nữa", () => {
  const db = mk(); mark(db, "2026-11-02", "s"); pay(db, "2026-11"); mark(db, "2026-11-02", "s", 0); assert.equal(M(db, "2026-12").tra, 7950000);
  pay(db, "2026-12"); const c = Object.values(db.capital).find((x) => x.salm === "2026-12"); assert.deepEqual([c.amount, c.trud, L.lgDay(c.at).slice(0, 7)], [7950000, -150000, "2026-12"]); assert.match(c.note, /cộng trả thiếu kỳ trước 150\.000/);
  assert.deepEqual([chi(db), M(db, "2026-11").st, M(db, "2026-11").sang, M(db, "2027-01").tra], [15600000, "xong", 150000, 7800000]); assert.equal(pay(db, "2026-11").status, 409);
});
test("dư nhiều hơn một tháng lương: trừ dần qua các tháng; trừ rồi mà chấm công sửa lại thì phần đã trừ tự trả về", () => {
  const db = mk({ settings: { luong: { wd: [{ f: "", v: 30 }], ot: [{ f: "", v: 5000000 }] } } }); mark(db, "2026-10-05", "t", 2); db.emps.a.from = "2026-10"; pay(db, "2026-10"); mark(db, "2026-10-05", "t", 0);
  assert.equal(M(db, "2026-11").tra, 0); pay(db, "2026-11"); assert.equal(M(db, "2026-12").tra, 7800000 - 2200000); pay(db, "2026-12"); assert.equal(chi(db), 7800000 * 3);
  mark(db, "2026-10-05", "t", 2); assert.equal(M(db, "2027-01").tra, 17800000, "tăng ca đúng là có thì cộng lại đủ 10.000.000");
});
test("phần Trừ lần sau bấm từ trước vẫn tính đúng một lần, kể cả khi hủy lần trả", () => {
  const db = mk(); pay(db, "2026-11"); mark(db, "2026-11-03", "s"); mark(db, "2026-11-03", "c"); db.emps.a = { ...db.emps.a, tru: { "2026-11": 300000 } }; assert.deepEqual([M(db, "2026-11").st, M(db, "2026-12").tra], ["xong", 7500000]);
  pay(db, "2026-12"); go(db, { a: "unpay", cap: Object.keys(db.capital).find((k) => db.capital[k].salm === "2026-11") }); pay(db, "2026-11"); assert.equal(chi(db), 7800000 * 2 - 300000); assert.equal(M(db, "2027-01").tra, 7800000);
});
test("nghỉ làm: phần thiếu, dư của tháng đã chốt cũng được tính hết", () => {
  const off = (db) => { const b = { a: "off", emp: "a", day: "2026-12-20", pay: 1 }, o = L.lgOffL(db, "a", "2026-12-20", NOW), r = go(db, { ...b, want: o.t }); assert.equal(r.status, undefined, r.error); return [o.t, M(db, "2027-01").du]; }, thang12 = Math.round(7800000 * 20 / 31);
  let db = mk(); mark(db, "2026-11-02", "s"); pay(db, "2026-11"); mark(db, "2026-11-02", "s", 0); assert.deepEqual(off(db), [thang12 + 150000, 0]);
  db = mk(); pay(db, "2026-11"); mark(db, "2026-11-02", "s"); assert.deepEqual(off(db), [thang12 - 150000, 0]);
  db = mk(); pay(db, "2026-11"); mark(db, "2026-11-02", "s"); pay(db, "2026-12"); mark(db, "2026-11-02", "s", 0); db.emps.a.base = [{ f: "", v: 7800000 }]; const t = L.lgOffL(db, "a", "2026-12-31", NOW).t; assert.equal(t, 150000, "đã trừ nhầm thì phải trả lại trước khi nghỉ");
});
test("ngày công mặc định 30; shop đang để 26 mặc định thì đổi từ tháng chưa trả ai, tháng đã trả giữ 26", () => {
  const db = { emps: {}, capital: {}, settings: {} }; assert.equal(L.lgWd(db, "2026-12"), 30); assert.deepEqual(L.lgMigrate(db, NOW, () => "x"), []);
  const doi = (db) => { for (const o of L.lgMigrate(db, NOW, () => "e" + n++)) (db[o.c] ||= {})[o.id] = o.data; return db.settings.luong?.wd; };
  assert.deepEqual(doi(mk()), [{ f: "", v: 30 }]); const k = mk(); pay(k, "2026-11"); assert.deepEqual(doi(k), [{ f: "", v: 26 }, { f: "2026-12", v: 30 }]); assert.equal(M(k, "2026-11").st, "xong"); assert.deepEqual(L.lgMigrate(k, NOW, () => "x"), [], "chạy một lần");
  const m = mk({ settings: { luong: { ot: [] } } }); m.capital.c = { kind: "exp", cat: L.LG_CAT, eid: "a", salm: "2026-11", workDays: 26, amount: 7800000, at: NOW }; assert.deepEqual(doi(m), [{ f: "", v: 26 }, { f: "2026-12", v: 30 }]);
  assert.deepEqual(doi(mk({ settings: { luong: { wd: [{ f: "", v: 28 }] } } })), [{ f: "", v: 28 }], "shop đã tự đặt số khác thì giữ");
});
test("tháng chốt lương khi mọi người trong bảng đã trả: danh sách tháng chưa gọn theo kỳ báo cáo", () => {
  const db = mk({ branches: { b1: { name: "Q1" } } }); db.emps.b = { ...db.emps.a, name: "Hoa", br: "b1" }; const T = (a, z) => [L.lgAt(a) - 12 * 36e5, L.lgAt(z) + 12 * 36e5 - 1], X = (a, z, br) => L.lgChua(db, br, ...T(a, z), NOW);
  assert.deepEqual(X("2026-11-01", "2026-11-30"), [{ ym: "2026-11", n: 2, br: ["", "b1"] }]); assert.deepEqual(X("2026-11-01", "2026-11-30", ["b1"]).map((x) => x.n), [1]); pay(db, "2026-11"); go(db, { a: "pay", emp: "b", ym: "2026-11", id: "cap-bbb", want: M(db, "2026-11", "b").tra }); assert.deepEqual(X("2026-11-01", "2026-11-30"), []);
  mark(db, "2026-11-04", "s"); assert.deepEqual(X("2026-11-01", "2026-11-30"), [], "sửa sau khi chốt thì chuyển tháng sau, báo cáo vẫn chốt"); assert.deepEqual(L.lgChua(db, null, 0, Infinity, NOW).map((x) => x.ym), ["2026-12"], "không tính tháng trước khi theo dõi, tháng chưa tới"); assert.deepEqual(X("2026-12-20", "2026-12-20"), [], "xem một ngày thì không nhắc");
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
test("bấm ngẫu nhiên chấm công, ứng, trả, hủy, nghỉ làm: tổng tiền đã đưa luôn bằng tổng lương, không lệch đồng nào", () => {
  for (let seed = 1; seed <= 150; seed++) {
    let x = seed * 7919; const rd = (k) => ((x = (x * 48271) % 2147483647), x % k), db = mk(), TH = ["2026-09", "2026-10", "2026-11", "2026-12"]; db.emps.a.from = TH[0]; db.emps.a.base = [{ f: "", v: 7000001 + rd(3000000) }];
    for (let i = 0; i < 60; i++) {
      const ym = TH[rd(4)], d0 = ym + "-" + String(1 + rd(28)).padStart(2, "0"), day = d0 > "2026-12-20" ? "2026-12-20" : d0, k = rd(10);
      if (k < 5) mark(db, day, ["s", "c", "t"][rd(3)], rd(2)); else if (k < 6) go(db, { a: "adv", emp: "a", amount: 1 + rd(4000000), id: "adv-" + n, day });
      else if (k < 9) pay(db, ym); else { const P = Object.keys(db.capital).filter((c) => !db.capital[c].adv); if (P.length) go(db, { a: "unpay", cap: P[rd(P.length)] }); }
    }
    for (const m of TH) pay(db, m); const tong = TH.reduce((a, m) => a + M(db, m).tong, 0), sau = M(db, "2027-01"), con = sau.tong - sau.hien; // phần trừ tháng sau, âm là phải đưa thêm
    assert.equal(chi(db) - tong, con, "seed " + seed); assert.equal(L.lgNo(db, "a", NOW).length, 0);
    const o = L.lgOffL(db, "a", "2026-12-20", NOW), r = go(db, { a: "off", emp: "a", day: "2026-12-20", pay: 1, want: o.t }); assert.equal(r.status, undefined, r.error);
    assert.equal(chi(db) - TH.reduce((a, m) => a + M(db, m).tong, 0), -o.hien, "nghỉ làm, seed " + seed); assert.ok(o.hien <= 0 && (o.t === 0 || o.hien === 0), "seed " + seed);
  }
});
