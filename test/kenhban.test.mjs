// CR-083 (mục 65): kênh bán, giảm giá cả đơn, phí vận chuyển và hoa hồng sale ghi nợ theo phiếu bán.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chiaGiam, hhTinh, discBad, kenhOf, kenhList, giaGoc } from "../local/kenhban.mjs";
import { phiSync, phiBad } from "../local/phidon.mjs";
import { carStat, payOps, unpayOps } from "../local/vanchuyen.mjs";
import { lastSale, priceBad } from "../local/giaban.mjs";

const who = { uid: "u1", name: "Lan" };
const L = [{ code: "A", color: "Đen", size: "S", qty: 3, unit: 100000 }, { code: "B", color: "Đen", size: "S", qty: 1, unit: 70000 }];
const base = () => ({ branches: { b1: { name: "Q1" } }, carriers: { xt: { name: "Xe Tùng" }, sm: { name: "Mai", kind: "sale" }, s2: { name: "Nam", kind: "sale" }, sb: { name: "Bình", kind: "sale", br: "b1" } }, partners: { k1: { kind: "customer", name: "Khách Một" } }, capital: {}, carpay: {}, moves: {}, bmoves: {} });
const apply = (db, ops) => { for (const o of ops) { const t = (db[o.c] ||= {}); if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; } return db; };
// Ghi phiếu như server: đổi phiếu rồi áp phần phí
const ghi = (db, c, id, next) => { const prev = db[c][id]; if (next) db[c][id] = next; else delete db[c][id]; const r = phiSync(db, c, id, prev, next, who); assert.equal(r.error, undefined, r.error); return apply(db, r.ops); };
const caps = (db) => Object.values(db.capital);
const chi = (db) => caps(db).reduce((a, x) => a + x.amount, 0), quy = (db) => caps(db).filter((x) => x.paid !== false).reduce((a, x) => a + x.amount, 0);
const don = (o = {}) => ({ type: "out", reason: "store", partner: "k1", at: 100, lines: L, ...o });

test("chiaGiam: tổng sau giảm đúng tới đồng, giữ giá gốc, chia theo tiền hàng", () => {
  const R = chiaGiam(L, 37001);
  assert.equal(Math.round(R.reduce((a, l) => a + l.qty * l.unit, 0)), 370000 - 37001);
  assert.deepEqual(R.map((l) => l.unit0), [100000, 70000]);
  assert.ok(Math.abs(R[0].unit / 100000 - R[1].unit / 70000) < 1e-9);
  assert.equal(discBad({ type: "out", lines: R, disc: 37001 }), "");
  assert.deepEqual(chiaGiam(L, 0), L); // không giảm: dòng y nguyên
  assert.deepEqual(chiaGiam(R, 0).map((l) => [l.unit, "unit0" in l]), [[100000, false], [70000, false]]); // bỏ giảm giá: về giá gốc
  assert.equal(giaGoc(R[0]), 100000); assert.equal(giaGoc(L[0]), 100000);
});
test("discBad: giảm hết tiền hàng, số giảm không khớp dòng, phiếu không phải phiếu bán thì chặn", () => {
  assert.match(discBad({ type: "out", lines: L, disc: 370000 }), /nhỏ hơn tiền hàng/);
  assert.match(discBad({ type: "out", lines: L, disc: 1000 }), /không khớp/);
  assert.match(discBad({ type: "ret", lines: chiaGiam(L, 1000), disc: 1000 }), /phiếu bán/);
  assert.match(discBad({ type: "out", reason: "other", lines: chiaGiam(L, 1000), disc: 1000 }), /phiếu bán/);
  assert.match(discBad({ type: "out", lines: chiaGiam(L, 1000) }), /không khớp/);
  assert.equal(discBad({ type: "out", lines: L }), "");
});
test("kênh bán: phiếu cũ theo Bán tại cửa hàng, Bán online; kênh tự tạo lấy từ phiếu đã bán", () => {
  assert.deepEqual([don(), don({ reason: "online" }), don({ reason: "online", kenh: "Zalo" }), don({ reason: "other" })].map(kenhOf), ["Tại cửa hàng", "Online", "Zalo", "Xuất khác"]);
  const K = kenhList([don({ kenh: "Lazada" }), don({ kenh: "Zalo" })], [{ type: "out", kenh: "lazada" }, { type: "out", kenh: "Sỉ chợ" }]);
  assert.deepEqual(K, ["Tại cửa hàng", "Online", "Facebook", "Zalo", "TikTok", "Shopee", "Giao tận nơi", "Lazada", "Sỉ chợ"]);
});
test("giá tự điền, chặn sửa giá tính theo giá gốc; không có quyền sửa giá thì không giảm giá được", () => {
  const m = don({ lines: chiaGiam(L, 37000), disc: 37000 });
  assert.equal(lastSale({ MV: [m], partner: "k1", code: "A", color: "Đen", size: "S" }).unit, 100000);
  const db = { ...base(), products: { A: { price: 100000 }, B: { price: 70000 } } };
  assert.match(priceBad(db, "moves", undefined, m), /giảm giá/);
  assert.equal(priceBad(db, "moves", m, { ...m, note: "x" }), ""); // không đổi số giảm thì sửa phần khác được
  assert.equal(priceBad(db, "moves", undefined, don()), "");
});
test("phí, hoa hồng chưa trả: ghi chi phí đúng ngày bán, đúng nơi, là nợ của từng người; trả một phần tách hai khoản", () => {
  const db = ghi(base(), "moves", "m1", don({ vcf: { car: "xt", fee: 30000, paid: 0, method: "cash" }, slf: { car: "sm", fee: 50000, paid: 20000, method: "transfer" } }));
  assert.deepEqual([carStat(db, "xt").owe, carStat(db, "sm").owe, chi(db), quy(db)], [30000, 30000, 80000, 20000]);
  assert.deepEqual([...new Set(caps(db).map((x) => x.trip))].sort(), ["mv-m1", "sl-m1"]);
  assert.ok(caps(db).every((x) => x.at === 100 && x.br === undefined && x.kind === "exp"));
  assert.match(caps(db).find((x) => x.car === "sm").note, /Mai.*Khách Một/);
  const d2 = ghi(base(), "bmoves", "z1", don({ br: "b1", slf: { car: "sb", fee: 10000, paid: 0 } }));
  assert.equal(caps(d2)[0].br, "b1");
});
test("sửa đơn: đổi số thì nợ theo số mới; không đụng phần phí thì khoản chi giữ nguyên; bỏ tích thì hết nợ", () => {
  const vcf = { car: "xt", fee: 30000, paid: 0, method: "cash" }, db = ghi(base(), "moves", "m1", don({ vcf }));
  const cu = JSON.stringify(db.capital); ghi(db, "moves", "m1", don({ vcf, note: "x" })); assert.equal(JSON.stringify(db.capital), cu);
  ghi(db, "moves", "m1", don({ vcf: { ...vcf, fee: 45000, paid: 45000 } })); assert.deepEqual([carStat(db, "xt").owe, chi(db), quy(db)], [0, 45000, 45000]);
  ghi(db, "moves", "m1", don()); assert.equal(chi(db), 0);
});
test("đã trả ở màn công nợ: không hạ phí dưới số đã trả, không đổi người; tăng thì phần tăng là nợ; hủy đơn giữ phần đã trả", () => {
  const slf = { car: "sm", fee: 50000, paid: 0, method: "cash" }, db = ghi(base(), "moves", "m1", don({ slf }));
  apply(db, payOps(db, { car: "sm", amount: 40000, method: "cash", now: 500, who, id: "p1" }).ops);
  const thu = (n) => phiSync({ ...db, moves: { m1: n } }, "moves", "m1", db.moves.m1, n, who);
  assert.match(thu(don({ slf: { ...slf, fee: 30000 } })).error, /đã trả 40\.000/);
  assert.match(thu(don({ slf: { ...slf, car: "s2" } })).error, /đã trả/);
  assert.match(thu(don()).error, /đã trả/);
  ghi(db, "moves", "m1", don({ slf: { ...slf, fee: 60000 } })); assert.deepEqual([carStat(db, "sm").fee, carStat(db, "sm").owe], [60000, 20000]);
  ghi(db, "moves", "m1", undefined); assert.deepEqual([chi(db), quy(db), carStat(db, "sm").owe], [40000, 40000, 0]);
  ghi(db, "moves", "m1", don({ slf: { ...slf, fee: 60000 } })); assert.deepEqual([carStat(db, "sm").fee, carStat(db, "sm").owe], [60000, 20000]); // khôi phục đơn
});
test("phiếu chi nhánh xóa mềm và khôi phục: nợ đi theo", () => {
  const m = don({ br: "b1", slf: { car: "sb", fee: 10000, paid: 0 } }), db = ghi(base(), "bmoves", "z1", m);
  ghi(db, "bmoves", "z1", { ...m, status: "deleted" }); assert.equal(chi(db), 0);
  ghi(db, "bmoves", "z1", m); assert.equal(carStat(db, "sb").owe, 10000);
});
test("khách trả hàng, trừ hoa hồng: chưa trả thì bớt nợ; trả sale số còn lại thì quỹ trừ đúng số thực trả; hủy phiếu trả thì nợ về lại", () => {
  const db = ghi(base(), "moves", "m1", don({ slf: { car: "sm", fee: 50000, paid: 0 } })), R = { type: "ret", partner: "k1", at: 200, lines: [L[1]], slr: { car: "sm", amount: 20000, mv: "m1" } };
  ghi(db, "moves", "r1", R); assert.deepEqual([carStat(db, "sm").owe, chi(db)], [30000, 30000]);
  const r = payOps(db, { car: "sm", amount: 30000, method: "cash", now: 500, who, id: "p1" }); assert.equal(r.error, undefined); apply(db, r.ops);
  assert.deepEqual([carStat(db, "sm").owe, quy(db)], [0, 30000]); assert.ok(caps(db).every((x) => x.paid !== false));
  ghi(db, "moves", "r1", undefined); assert.deepEqual([carStat(db, "sm").owe, quy(db)], [20000, 30000]);
  ghi(db, "moves", "r1", R); assert.equal(carStat(db, "sm").owe, 0);
  apply(db, unpayOps(db, "p1", who, 600).ops); assert.deepEqual([carStat(db, "sm").owe, quy(db)], [30000, 0]);
});
test("trừ hoa hồng khi sale đã nhận đủ: thành trả trước, đơn sau bù", () => {
  const db = ghi(base(), "moves", "m1", don({ slf: { car: "sm", fee: 50000, paid: 50000 } }));
  ghi(db, "moves", "r1", { type: "ret", partner: "k1", at: 200, lines: [L[1]], slr: { car: "sm", amount: 20000, mv: "m1" } });
  assert.deepEqual([carStat(db, "sm").owe, quy(db)], [-20000, 50000]);
  ghi(db, "moves", "m2", don({ at: 300, slf: { car: "sm", fee: 25000, paid: 0 } })); assert.equal(carStat(db, "sm").owe, 5000);
});
test("phí ghi từ phiếu sắp hàng (không có trên phiếu) giữ nguyên khi sửa đơn, bỏ khi hủy đơn", () => {
  const db = base(); db.moves.m1 = don(); db.capital["mv-m1-phi"] = { kind: "exp", trip: "mv-m1", car: "xt", amount: 9000, paid: false, at: 1 };
  ghi(db, "moves", "m1", don({ note: "x" })); assert.equal(chi(db), 9000); ghi(db, "moves", "m1", undefined); assert.equal(chi(db), 0);
});
test("phiBad: sai người, thiếu người, trả quá, sai loại phiếu, người của nơi khác", () => {
  const db = base(), b = (o, c = "moves") => phiBad(db, c, undefined, don(o));
  assert.match(b({ slf: { car: "", fee: 5000, paid: 0 } }), /Chọn nhân viên sale/);
  assert.match(b({ slf: { car: "", fee: 5000, paid: 5000 } }), /Chọn nhân viên sale/);
  assert.match(b({ slf: { car: "xt", fee: 5000, paid: 0 } }), /nhân viên sale/);
  assert.match(b({ vcf: { car: "sm", fee: 5000, paid: 0 } }), /vận chuyển/);
  assert.match(b({ vcf: { car: "", fee: 5000, paid: 0 } }), /chọn đơn vị vận chuyển/);
  assert.match(b({ slf: { car: "sm", fee: 5000, paid: 6000 } }), /lớn hơn/);
  assert.match(b({ slf: { car: "sb", fee: 5000, paid: 0 } }), /không dùng ở/);
  assert.match(b({ type: "ret", slf: { car: "sm", fee: 5000, paid: 0 } }), /phiếu bán/);
  assert.match(b({ slr: { car: "sm", amount: 5000 } }), /phiếu khách trả/);
  assert.match(b({ type: "ret", slr: { car: "sm", amount: -5 } }), /không hợp lệ/);
  assert.match(b({ kenh: "x".repeat(41) }), /40/);
  assert.equal(b({ kenh: "Zalo", vcf: { car: "xt", fee: 5000, paid: 0 }, slf: { car: "sm", fee: 5000, paid: 0 } }), "");
  assert.equal(b({ br: "b1", slf: { car: "sb", fee: 5000, paid: 0 } }, "bmoves"), "");
});

// CR-085: hàng tặng trên từng dòng phiếu bán, phiếu khách trả
const tien = (R) => Math.round(R.reduce((a, l) => a + l.qty * l.unit, 0));
test("hàng tặng: không tính tiền, giữ giá gốc; cộng được với giảm giá cả đơn", () => {
  const T = [{ ...L[0], tang: 1 }, L[1]], R = chiaGiam(T, 0);
  assert.equal(tien(R), 270000); assert.deepEqual([R[0].unit0, R[0].tang, "unit0" in R[1]], [100000, 1, false]); assert.equal(discBad({ type: "out", lines: R }), "");
  const D = chiaGiam(T, 20000); assert.equal(tien(D), 250000); assert.equal(discBad({ type: "out", lines: D, disc: 20000 }), "");
  const F = chiaGiam([{ ...L[1], tang: 1 }], 0); assert.deepEqual([F[0].unit, F[0].unit0], [0, 70000]); assert.equal(discBad({ type: "out", lines: F }), "");
  assert.deepEqual(chiaGiam(R.map((l) => ({ ...l, tang: 0 })), 0), L); // bỏ tặng: về như cũ
});
test("hàng tặng sai: quá số lượng, số lẻ, tiền dòng không khớp, sai loại phiếu", () => {
  const R = chiaGiam([{ ...L[0], tang: 1 }], 0), p = (o, q = {}) => discBad({ type: "out", lines: [{ ...R[0], ...o }], ...q });
  assert.match(p({ tang: 4 }), /tặng/); assert.match(p({ tang: 0.5 }), /tặng/); assert.match(p({ tang: -1 }), /tặng/); assert.match(p({ unit: 10 }), /không khớp/);
  assert.match(p({}, { type: "in" }), /tặng/); assert.match(p({}, { reason: "other" }), /tặng/); assert.equal(p({}, { type: "ret" }), "");
});
test("hàng tặng cần quyền sửa giá; giá tự điền lần sau vẫn là giá gốc; cái tặng không làm giá 0", () => {
  const db = { ...base(), products: { A: { price: 100000 }, B: { price: 70000 } } }, m = don({ lines: chiaGiam([{ ...L[0], tang: 1 }, { ...L[1], tang: 1 }], 0) });
  assert.match(priceBad(db, "moves", undefined, m), /tặng/); assert.equal(priceBad(db, "moves", m, { ...m, note: "x" }), "");
  assert.equal(lastSale({ MV: [m], partner: "k1", code: "A", color: "Đen", size: "S" }).unit, 100000); assert.equal(lastSale({ MV: [m], partner: "k1", code: "B" }), null);
});

test("% hoa hồng đặt sẵn của nhân viên sale (CR-086)", () => {
  const db = base(), b = (o, c = "carriers") => phiBad(db, c, undefined, { name: "Lan", kind: "sale", ...o });
  for (const hh of [undefined, 0, 5, 2.5, 100]) assert.equal(b({ hh }), "", String(hh));
  for (const hh of [-1, 101, "5", NaN, null]) assert.match(b({ hh }), /Hoa hồng/, String(hh));
  assert.match(b({ kind: undefined, hh: 5 }), /nhân viên sale/);
  const L = [{ qty: 3, unit: 200000, unit0: 200000 }];
  assert.equal(hhTinh(5, L, 60000), 27000);
  assert.equal(hhTinh(5, [{ qty: 3, unit: 133333, unit0: 200000, tang: 1 }], 0), 20000); // không tính cái tặng
  assert.equal(hhTinh(5, [], 0), 0);
});
