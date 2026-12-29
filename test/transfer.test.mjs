// Luật chuyển hàng hai bên xác nhận (CR-004, docs/spec/04 mục 4.1): hàm thuần, không cần server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { step, inTransit, busy, pending } from "../local/transfer.mjs";

const D = "Đen__S";
const BOSS = { uid: "chu", name: "Chủ", boss: true, branch: "" }, KHO = { uid: "kho", name: "Kho", tOk: true, sell: true, branch: "" };
const NV = { uid: "nv", name: "Nhân viên", sell: true, branch: "" }, B1 = { uid: "b1nv", name: "Q1", sell: true, branch: "b1" }, B2 = { uid: "b2nv", name: "Q2", sell: true, tOk: true, branch: "b2" };
const L = (qty, o = {}) => [{ code: "A", color: "Đen", size: "S", qty, cost: 100, ...o }];
const mk = (o = {}) => ({ products: { A: { code: "A", colors: ["Đen"], sizes: ["S", "M"], stock: { [D]: 20 } } }, branches: { b1: { name: "Q1" }, b2: { name: "Q2" }, bx: { name: "X", status: "deleted" } }, ...o });
// Chạy một bước rồi áp ops vào db. Trả kết quả của step.
function run(db, b, who) {
  const cur = db.transfers?.[b.id]?.st, r = step(db, { id: "t1", ...(b.a === "create" ? {} : { st: cur ?? "done" }), ...b }, who, 1000);
  for (const o of r.ops || []) { const t = (db[o.c] ||= {}); if (o.kind === "del") delete t[o.id]; else t[o.id] = o.data; }
  return r;
}
const ok = (r) => { assert.equal(r.error, undefined); return r; };
const kho = (db) => db.products.A.stock[D], T = (db) => db.transfers.t1;
const gui = (db, q = 10, o = {}, who = KHO) => run(db, { id: "t1", a: "create", type: "in", br: "b1", lines: L(q), ...o }, who);
const do_ = (db, a, who, o = {}) => run(db, { id: "t1", a, ...o }, who);
const bad = (db, f, status, re) => { const s = JSON.stringify(db), r = f(); assert.equal(r.status, status, JSON.stringify(r)); if (re) assert.match(r.error, re); assert.equal(JSON.stringify(db), s, "dữ liệu không đổi"); };

test("gửi 10: kho trừ ngay, chi nhánh chưa có phiếu, hàng ở Đang chuyển", () => {
  const db = mk(); ok(gui(db));
  assert.equal(kho(db), 10); assert.equal(db.bmoves, undefined); assert.equal(T(db).st, "wait_br");
  assert.deepEqual(inTransit(db), { A: { [D]: 10 } }); assert.deepEqual([...busy(db, "A")], [D]); assert.deepEqual([pending(db, "b1"), pending(db, "b2")], [1, 0]);
});
test("gửi quá tồn: báo rõ mã, màu, size và số còn", () => { const db = mk(); bad(db, () => gui(db, 25), 409, /A Đen size S.*còn 20/); });
test("nhận 8 trên 10: 2 cái chỉ về kho lúc kho tổng xác nhận", () => {
  const db = mk(); gui(db); ok(do_(db, "accept", B1, { recv: L(8) }));
  assert.deepEqual([kho(db), T(db).st, inTransit(db).A[D]], [10, "wait_main", 10]);
  ok(do_(db, "confirm", KHO));
  assert.equal(kho(db), 12); assert.deepEqual(inTransit(db), {}); assert.equal(T(db).st, "done");
  const m = db.bmoves.t1; assert.deepEqual([m.type, m.br, m.lines[0].qty, m.lines[0].cost, m.at], ["in", "b1", 8, 100, 1000]);
});
test("nhận nhiều hơn rồi kiểm lại còn ít hơn: chỉ trừ số cuối", () => {
  const db = mk(); gui(db); ok(do_(db, "accept", B1, { recv: L(12) })); assert.equal(kho(db), 8);
  bad(db, () => do_(db, "recheck", KHO, { reason: " " }), 400);
  ok(do_(db, "recheck", KHO, { reason: "Đếm lại" })); assert.deepEqual([T(db).st, kho(db)], ["wait_br", 8]);
  ok(do_(db, "accept", B1, { recv: L(8) })); ok(do_(db, "confirm", KHO)); assert.equal(kho(db), 12); assert.equal(db.bmoves.t1.lines[0].qty, 8);
});
test("số nhận không hợp lệ hoặc kho không đủ", () => {
  const db = mk(); gui(db);
  bad(db, () => do_(db, "accept", B1, { recv: L(31) }), 409, /còn 10/);
  for (const recv of [L(0), L(-1), L(1.5), L(3, { size: "M" }), [], null, [...L(1), { code: "A", color: "Đen", size: "S", qty: "x" }]]) bad(db, () => do_(db, "accept", B1, { recv }), 400);
});
test("dòng không gửi lên coi như nhận 0; dòng trùng được gộp", () => {
  const db = mk(); db.products.A.stock["Đen__M"] = 5;
  ok(gui(db, 0, { lines: [...L(4), ...L(6), ...L(5, { size: "M" })] })); assert.deepEqual(T(db).lines.map((l) => l.qty), [10, 5]);
  ok(do_(db, "accept", B1, { recv: L(10) })); ok(do_(db, "confirm", BOSS)); assert.deepEqual(db.products.A.stock, { [D]: 10, "Đen__M": 5 }); assert.equal(db.bmoves.t1.lines.length, 1);
});
test("phí chỉ ghi lúc hoàn tất; hủy phiếu đã xong thì tồn và phí về như cũ", () => {
  const db = mk(); gui(db, 10, { fee: 30000, feeM: "cash" }); do_(db, "accept", B1, { recv: L(8) }); assert.equal(db.capital, undefined);
  ok(do_(db, "confirm", KHO)); const [[cid, c]] = Object.entries(db.capital); assert.deepEqual([c.kind, c.cat, c.amount, c.paid, c.method, c.bmove, db.bmoves.t1.feeCap], ["exp", "Chuyển hàng chi nhánh", 30000, true, "cash", "t1", cid]);
  ok(do_(db, "cancel", KHO, { reason: "Nhầm" })); assert.deepEqual([T(db).st, kho(db), db.bmoves.t1.status || ""], ["x_main", 12, ""]); assert.deepEqual(inTransit(db), {}, "hàng đã ở chi nhánh, không phải đang chuyển");
  ok(do_(db, "agree", B1)); assert.deepEqual([T(db).st, kho(db), db.bmoves.t1.status, db.capital], ["cancel", 20, "deleted", {}]);
});
test("hủy lúc đang chuyển: bên kia đồng ý thì hàng về kho, không đồng ý thì về bước trước", () => {
  let db = mk(); gui(db, 10, { fee: 5000 }); ok(do_(db, "cancel", B1, { reason: "Không cần" })); assert.deepEqual([T(db).st, T(db).x.reason, T(db).x.by, kho(db)], ["x_br", "Không cần", "b1nv", 10]);
  ok(do_(db, "agree", KHO)); assert.deepEqual([kho(db), db.bmoves, db.capital, T(db).st, T(db).x.reason], [20, undefined, undefined, "cancel", "Không cần"]);
  db = mk(); gui(db); do_(db, "cancel", KHO, { reason: "Nhầm" }); ok(do_(db, "refuse", B1)); assert.deepEqual([T(db).st, T(db).x, kho(db)], ["wait_br", null, 10]);
  do_(db, "accept", B1, { recv: L(7) }); do_(db, "cancel", KHO, { reason: "Nhầm" }); ok(do_(db, "refuse", B1)); assert.deepEqual([T(db).st, T(db).recv[0].qty], ["wait_main", 7]);
});
test("hủy phải có lý do; bên xin hủy không tự đồng ý", () => {
  const db = mk(); gui(db); for (const reason of ["", "  ", undefined, 5]) bad(db, () => do_(db, "cancel", B1, { reason }), 400, /lý do/);
  do_(db, "cancel", B1, { reason: "x" }); bad(db, () => do_(db, "agree", B1), 403); bad(db, () => do_(db, "refuse", B1), 403);
});
test("ai làm được gì", () => {
  const db = mk(); bad(db, () => gui(db, 1, {}, B1), 403); ok(gui(db, 10, {}, NV));
  bad(db, () => do_(db, "accept", B2, { recv: L(1) }), 403); bad(db, () => do_(db, "accept", KHO, { recv: L(1) }), 403); bad(db, () => do_(db, "cancel", B2, { reason: "x" }), 403);
  ok(do_(db, "accept", BOSS, { recv: L(10) })); assert.equal(T(db).hist.at(-1).thay, true);
  for (const w of [B1, B2, NV]) bad(db, () => do_(db, "confirm", w), 403);
  bad(db, () => do_(db, "cancel", { ...NV, uid: "khac" }, { reason: "x" }), 403); ok(do_(db, "cancel", NV, { reason: "Lập nhầm" })); assert.equal(T(db).st, "x_main");
  bad(db, () => do_(db, "agree", NV), 403); ok(do_(db, "agree", BOSS)); assert.equal(T(db).hist.at(-1).thay, true);
});
test("Admin, Chủ shop xin hủy thay chi nhánh", () => { const db = mk(); gui(db); ok(do_(db, "cancel", BOSS, { reason: "x", side: "br" })); assert.equal(T(db).st, "x_br"); bad(db, () => do_(db, "agree", B1), 403); ok(do_(db, "agree", KHO)); });

const back = (db, dest, who = B1) => run(db, { id: "t1", a: "create", type: "back", br: "b1", dest, lines: L(3) }, who);
const HAS = () => mk({ bmoves: { x0: { br: "b1", type: "in", lines: L(5), at: 1 } } });
test("trả hàng tốt: chi nhánh trừ ngay, kho xác nhận một lần thì cộng", () => {
  const db = HAS(); ok(back(db, "good")); assert.deepEqual([T(db).st, db.bmoves.t1.type, db.bmoves.t1.xf, kho(db), inTransit(db).A[D]], ["wait_main", "back", 1, 20, 3]);
  bad(db, () => do_(db, "confirm", B1), 403); bad(db, () => do_(db, "recheck", KHO, { reason: "x" }), 409);
  ok(do_(db, "confirm", KHO)); assert.deepEqual([kho(db), "xf" in db.bmoves.t1, T(db).st], [23, false, "done"]);
});
test("kho không nhận hàng trả về: hàng quay lại chi nhánh", () => { const db = HAS(); back(db, "good"); bad(db, () => do_(db, "refuse_back", KHO, {}), 400); ok(do_(db, "refuse_back", KHO, { reason: "Sai hàng" })); assert.deepEqual([db.bmoves.t1.status, kho(db), T(db).st, T(db).x.reason], ["deleted", 20, "cancel", "Sai hàng"]); });
test("hàng hỏng: không cộng kho, không tính vào Đang chuyển hàng tốt", () => { const db = HAS(); back(db, "dmg"); assert.deepEqual(inTransit(db), {}); ok(do_(db, "confirm", KHO)); assert.deepEqual([kho(db), "xf" in db.bmoves.t1], [20, false]); });
test("trả quá tồn chi nhánh, hoặc chi nhánh khác: bị chặn", () => { const db = HAS(); bad(db, () => run(db, { a: "create", type: "back", br: "b1", dest: "good", lines: L(6) }, B1), 409, /còn 5/); bad(db, () => back(db, "good", B2), 403); });
test("phiếu trả hàng: nhân viên cửa hàng chính không lập thay chi nhánh; Chủ shop lập thì ghi làm thay", () => { const db = HAS(); for (const w of [NV, KHO]) bad(db, () => back(db, "good", w), 403, /Chỉ nhân viên/); ok(back(db, "good", BOSS)); assert.equal(T(db).hist[0].thay, true); });
test("hủy phiếu trả đã xong khi kho tổng không đủ: chặn", () => {
  const db = HAS(); back(db, "good"); do_(db, "confirm", KHO); db.products.A.stock[D] = 1; do_(db, "cancel", B1, { reason: "x" }); bad(db, () => do_(db, "agree", KHO), 409, /còn 1/);
  db.products.A.stock[D] = 9; ok(do_(db, "agree", KHO)); assert.deepEqual([kho(db), db.bmoves.t1.status], [6, "deleted"]);
});
test("phiếu cũ chưa có luồng này coi như hoàn tất; hủy trả đúng ô SL tổng cũ", () => {
  const db = mk({ bmoves: { t1: { br: "b1", type: "in", by: "kho", at: 5, lines: L(10, { z0: 4 }), fee: 7, feeCap: "c9" } }, capital: { c9: { amount: 7 } } });
  ok(do_(db, "cancel", B1, { reason: "Nhầm" })); assert.deepEqual([T(db).st, T(db).x.prev], ["x_br", "done"]);
  ok(do_(db, "agree", BOSS)); assert.deepEqual([kho(db), db.products.A.stock["Đen__"], db.capital, db.bmoves.t1.status], [26, 4, {}, "deleted"]);
});
test("phiếu vừa được xử lý ở máy khác", () => { const db = mk(); gui(db); do_(db, "accept", B1, { recv: L(10) }); bad(db, () => do_(db, "accept", B1, { recv: L(10), st: "wait_br" }), 409, /vừa được xử lý ở máy khác/); do_(db, "confirm", KHO); bad(db, () => do_(db, "confirm", KHO, { st: "wait_main" }), 409); });
test("lập phiếu sai", () => {
  const db = mk(); bad(db, () => gui(db, 1, { br: "bx" }), 400); bad(db, () => gui(db, 1, { br: "zz" }), 400); bad(db, () => gui(db, 1, { lines: [] }), 400); bad(db, () => gui(db, 1, { type: "out" }), 400);
  bad(db, () => gui(db, 1, { lines: L(1, { size: "XXL" }) }), 400); bad(db, () => gui(db, 1, { lines: L(1, { code: "constructor" }) }), 400); bad(db, () => gui(db, 1, { fee: -5 }), 400);
  bad(db, () => do_(db, "accept", BOSS, { id: "khongco", recv: L(1) }), 404); bad(db, () => do_(db, "bay", BOSS), 400);
});
test("sửa nội dung sau khi mất mạng: phiếu trước đã tới nơi thì báo lại, không lập thêm; phiếu đã hủy hoặc của người khác thì bỏ qua", () => {
  const db = mk(); gui(db); const id = Object.keys(db.transfers)[0], who = { uid: db.transfers[id].by, name: "A", boss: true, sell: true, tOk: true, branch: "" };
  const b = { a: "create", id: "moi", type: "in", br: db.transfers[id].br, lines: [{ ...db.transfers[id].lines[0], qty: 2 }], was: ["khong-co", id] };
  const r = step(db, b, who); assert.equal(r.sent, id); assert.equal(r.ops, undefined); assert.equal(r.qty, db.transfers[id].lines.reduce((a, l) => a + l.qty, 0));
  assert.ok(step(db, { ...b, was: undefined }, who).ops.length, "không gửi was thì lập phiếu như thường");
  assert.ok(step(db, b, { ...who, uid: "nguoikhac" }).ops.length, "phiếu của người khác");
  db.transfers[id].st = "cancel"; assert.ok(step(db, b, who).ops.length, "phiếu trước đã hủy");
});
test("gửi lại cùng một phiếu do mất mạng: không trừ kho lần hai", () => { const db = mk(); gui(db); ok(gui(db)); assert.equal(kho(db), 10); bad(db, () => gui(db, 1, {}, BOSS), 409); });
test("hủy phiếu trả hàng tốt có từ trước còn z0: trừ đúng ô size, không đụng ô SL tổng", () => {
  const db = mk({ bmoves: { t1: { br: "b1", type: "back", dest: "good", by: "kho", at: 5, lines: L(10, { z0: 4 }) } } }); db.products.A.stock["Đen__"] = 4;
  ok(do_(db, "cancel", B1, { reason: "Nhầm" })); ok(do_(db, "agree", BOSS)); assert.deepEqual([kho(db), db.products.A.stock["Đen__"], db.bmoves.t1.status], [10, 4, "deleted"]);
});
test("ngày của phiếu và của khoản phí là ngày lập phiếu, không phải ngày xác nhận", () => {
  const db = mk(); gui(db, 10, { fee: 5 }); const t0 = T(db).at; do_(db, "accept", B1, { recv: L(10) });
  const r = step(db, { id: "t1", a: "confirm", st: "wait_main" }, KHO, t0 + 86400000 * 3), v = (c) => r.ops.find((o) => o.c === c).data;
  assert.deepEqual([v("bmoves").at, v("capital").at, v("bmoves").hist.at(-1).at], [t0, t0, t0 + 86400000 * 3]);
});
// CR-014 phần B: phí chưa trả là nợ của đơn vị vận chuyển, trả đủ thì trừ Tồn quỹ ngay.
const quy = (db) => Object.values(db.capital || {}).filter((x) => x.paid !== false).reduce((a, x) => a + x.amount, 0);
const chi = (db) => Object.values(db.capital || {}).reduce((a, x) => a + x.amount, 0);
const CAR = { xt: { name: "Xe Tùng" } };
test("phí 200.000 Xe Tùng chưa trả: chi phí +200.000, Tồn quỹ không đổi; hủy thì hết nợ, phần đã trả cho xe ở ngày khác vẫn giữ", () => {
  const db = mk({ carriers: CAR }); ok(gui(db, 10, { fee: 200000, feePd: 0, car: "xt" })); do_(db, "accept", B1, { recv: L(10) }); ok(do_(db, "confirm", KHO));
  assert.deepEqual([chi(db), quy(db), db.bmoves.t1.car, Object.values(db.capital)[0].car, Object.values(db.capital)[0].trip], [200000, 0, "xt", "xt", "t1"]);
  db.capital["t1-phi-x"] = { ...db.capital["t1-phi"], amount: 150000, paid: true, paidAt: 2000, carpay: "p1" }; db.capital["t1-phi"].amount = 50000; // đã trả 150.000 (tách khoản)
  db.carpay = { p1: { car: "xt", amount: 150000, at: 2000, parts: [{ id: "t1-phi-x", amt: 150000 }] } };
  ok(do_(db, "cancel", KHO, { reason: "Nhầm" })); ok(do_(db, "agree", B1)); assert.deepEqual([chi(db), quy(db)], [150000, 150000]); // tiền đã ra khỏi quỹ, Tồn quỹ ngày cũ không đổi
});
test("phí 200.000 trả đủ lúc ghi: Tồn quỹ −200.000, không cần đơn vị vận chuyển; trả một phần thì còn nợ", () => {
  let db = mk({ carriers: CAR }); ok(gui(db, 10, { fee: 200000, feePd: 200000 })); do_(db, "accept", B1, { recv: L(10) }); ok(do_(db, "confirm", KHO)); assert.deepEqual([chi(db), quy(db)], [200000, 200000]);
  db = mk({ carriers: CAR }); ok(gui(db, 10, { fee: 200000, feePd: 50000, car: "xt" })); do_(db, "accept", B1, { recv: L(10) }); ok(do_(db, "confirm", KHO)); assert.deepEqual([chi(db), quy(db)], [200000, 50000]);
});
test("còn nợ mà chưa chọn đơn vị vận chuyển: không lập được phiếu; trang cũ không gửi feePd thì coi như đã trả", () => {
  const db = mk({ carriers: CAR }); bad(db, () => gui(db, 10, { fee: 200000, feePd: 0 }), 400, /chọn đơn vị vận chuyển/);
  bad(db, () => gui(db, 10, { fee: 200000, feePd: 0, car: "khong" }), 400, /không còn/);
  ok(gui(db, 10, { fee: 200000 })); do_(db, "accept", B1, { recv: L(10) }); ok(do_(db, "confirm", KHO)); assert.deepEqual([chi(db), quy(db)], [200000, 200000]);
});
test("CR-014 A: phiếu chuyển hàng ở kho tổng không chọn được đơn vị vận chuyển của chi nhánh; dùng chung thì được", () => {
  const db = mk({ carriers: { xb: { name: "Xe B1", br: "b1" }, xs: { name: "Xe chung", br: "b1", share: ["main"] } } });
  bad(db, () => gui(db, 10, { fee: 200000, feePd: 0, car: "xb" }), 400, /Xe B1 không dùng/);
  ok(gui(db, 10, { fee: 200000, feePd: 0, car: "xs" }));
});

// CR-085: Chủ shop chuyển khi kho tổng thiếu
test("kho tổng thiếu: chỉ Admin, Chủ shop chuyển được khi đã đồng ý; tồn âm, hủy thì về như cũ", () => {
  const db = mk();
  bad(db, () => gui(db, 25, { force: true }), 409, /Kho tổng không đủ/); bad(db, () => gui(db, 25, {}, BOSS), 409);
  ok(gui(db, 25, { force: true }, BOSS)); assert.equal(kho(db), -5); assert.match(T(db).hist[0].txt, /kho tổng âm/);
  ok(do_(db, "cancel", BOSS, { reason: "nhầm", side: "main" })); ok(do_(db, "agree", B1)); assert.equal(kho(db), 20);
});
test("kho tổng đang âm vì chuyển thiếu: chi nhánh nhận đủ, kho xác nhận bình thường; nhận nhiều hơn số gửi thì vẫn chặn", () => {
  const db = mk(); ok(gui(db, 25, { force: true }, BOSS)); bad(db, () => do_(db, "accept", B1, { recv: L(26) }), 409);
  ok(do_(db, "accept", B1, { recv: L(23) })); ok(do_(db, "confirm", KHO)); assert.equal(kho(db), -3); assert.equal(db.bmoves.t1.lines[0].qty, 23);
});
test("chi nhánh trả hàng về vượt tồn chi nhánh: có force vẫn chặn", () => { const db = mk(); bad(db, () => run(db, { a: "create", type: "back", br: "b1", dest: "good", lines: L(6), force: true }, BOSS), 409); });
