// Sửa phiếu báo cắt đã lưu (CR-101): luật ở local/suacat.mjs và API.
import { test } from "node:test";
import assert from "node:assert/strict";

import { rolls } from "../local/catvai.mjs";
import { scSnap, scLuu, scMo, scOk, scCut } from "../local/suacat.mjs";

const U = { uid: "u1", name: "Chủ shop" }, P = "PHIEUCAT01";
// Vải V1 mua 200 m (hai cây 100), phiếu cắt 48 cái × 1 m lấy cây đầu, thừa 52 m trong đó 2 m ghi hao hụt; đã giao may 30
const DB = () => ({
  products: { A1: { code: "A1", name: "Áo", colors: ["Đen", "Đỏ"], sizes: ["S"], stock: {} }, A2: { code: "A2", colors: ["Đen"], sizes: ["S"] } },
  mats: { V1: { code: "V1", name: "Kaki", unit: "m", price: 41000, stock: 150, fab: true, colors: ["Đen"] }, C1: { code: "C1", name: "Cúc", unit: "cái", price: 500, stock: 1000 } },
  matmv: { b1: { type: "buy", at: 1, lines: [{ mat: "V1", qty: 200, price: 40000 }], fab: { factor: 1, unit: "m", cols: [{ color: "Đen", rolls: 2, rl: [100, 100], m: 200 }] } },
    u1: { type: "use", auto: true, prod: P, lines: [{ mat: "V1", qty: 48, price: 40000 }], froll: { V1: { "b1:0:0": 48 } }, fcol: { V1: { Đen: 48 } }, bycode: { A1: { n: 48, m: { V1: 48 } } }, at: 100, by: "kho", byName: "Kho" },
    l1: { type: "use", lines: [{ mat: "V1", qty: 2, price: 40000 }], froll: { V1: { "b1:0:0": 2 } }, fcol: { V1: { Đen: 2 } }, fle: { reason: "Hao hụt khi cắt", key: "b1:0:0", prod: P, short: true }, at: 101, by: "kho" } },
  bom: { A1: { wage: { may: 7000 }, other: 0, lock: true, mats: [{ mat: "V1", qty: 1, lp: 40000 }, { mat: "C1", qty: 5 }] } }, settings: { app: {} },
  cutords: { k1: { status: "done", mdoc: P, at: 50, lines: [{ code: "A1", color: "Đen", qty: 50 }], cut: [{ code: "A1", color: "Đen", qty: 48 }], hist: [] } }, cutjobs: {},
  mprod: { [P]: { op: "in", stage: "cat", from: "", at: 100, by: "kho", byName: "Kho", note: "gấp", nv: {}, lines: [{ code: "A1", color: "Đen", qty: 48, to: "CUT" }], fabs: ["V1"], fbal: { V1: { code: "V1", per: { A1: 1 }, need: 48, pulled: 100, t: 48, left: 52, short: 0, over: 0, price: 40000, rolls: [{ key: "b1:0:0", color: "Đen", start: 100, used: 48, lost: 0 }] } } },
    g1: { op: "in", stage: "may", from: "CUT", at: 200, by: "kho", nv: {}, lines: [{ code: "A1", color: "Đen", qty: 30, to: "m1" }] } },
});
let k = 0; const id = () => "moi" + ++k;
const goi = (db, q, o = {}) => ({ id: P, rev: scSnap(db, U, P).rev, key: "KEY" + q, doc: { lines: [{ code: "A1", color: "Đen", qty: q, to: "CUT" }], note: "", fabs: ["V1"], fper: { V1: { A1: 1 } }, fbal: { V1: { per: { A1: 1 }, need: q, pulled: 100, t: q, left: 100 - q, short: 0, over: 0, rolls: [{ key: "b1:0:0", color: "Đen", start: 100, used: q, lost: 0 }] } } },
  use: [{ lines: [{ mat: "V1", qty: q }], froll: { V1: { "b1:0:0": q } }, fcol: { V1: { Đen: q } }, bycode: { A1: { n: q, m: { V1: q } } } }], bom: { A1: [{ mat: "V1", qty: 1 }] }, ...o });
const ghi = (db, r) => { for (const o of r.ops) if (o.kind === "del") delete db[o.c][o.id]; else db[o.c][o.id] = o.data; };

test("mở phiếu để sửa: vải của phiếu tính như đã trả lại, định mức, cây vải, số cái điền sẵn; dữ liệu thật không đổi", () => {
  const db = DB(), truoc = JSON.stringify(db), s = scSnap(db, U, P), k = s.docs.cutords["sua-" + P];
  assert.equal(s.docs.mats.V1.stock, 200); assert.deepEqual(Object.keys(s.docs.matmv), ["b1"]);
  assert.deepEqual([k.lines, k.fabs, k.fper, k.froll], [[{ code: "A1", color: "Đen", qty: 48 }], ["V1"], { V1: { A1: "1" } }, { V1: ["b1:0:0"] }]);
  assert.equal(JSON.stringify(db), truoc);
  assert.equal(scOk(db.mprod.g1), false); assert.equal(scMo(db, "g1", U).status, 409); assert.equal(scMo(db, "khongco", U).status, 404); assert.equal(scMo(db, "__proto__", U).status, 404);
});

test("lưu bản sửa: tăng, giảm số cái thì vải, phiếu trừ vải theo số mới; giữ mã, ngày, người lập, ghi chú", () => {
  for (const [q, ton] of [[60, 140], [40, 160], [48, 152]]) {
    const db = DB(), r = scLuu(db, U, goi(db, q), id, 999); assert.equal(r.error, undefined); ghi(db, r); const d = db.mprod[P];
    assert.deepEqual([d.lines[0].qty, d.at, d.by, d.byName, d.note, d.editedBy, d.editedAt], [q, 100, "kho", "Kho", "gấp", "u1", 999], "phiếu " + q);
    assert.equal(db.mats.V1.stock, ton, "tồn vải " + q); assert.equal(rolls(db, "V1")["b1:0:0"].left, 100 - q);
    assert.deepEqual(Object.keys(db.matmv).sort(), ["b1", "u1"], "phiếu trừ vải cũ thay tại chỗ, phiếu hao hụt cũ bỏ"); assert.deepEqual([db.matmv.u1.at, db.matmv.u1.by], [100, "kho"]);
    assert.deepEqual([db.cutords.k1.status, db.cutords.k1.cut[0].qty, db.cutords.k1.hist.at(-1).txt], ["done", q, `48 → ${q} cái`]); assert.equal(Object.keys(db.cutords).length, 1); assert.equal(Object.keys(db.cutjobs).length, 0);
  }
});

test("chọn lại cách xử lý vải thừa: hao hụt mới thay hao hụt cũ", () => {
  const db = DB(), g = goi(db, 50); g.use.push({ lines: [{ mat: "V1", qty: 50 }], fle: { reason: "Đưa vải đổi/bán", key: "b1:0:0" } });
  ghi(db, scLuu(db, U, g, id, 999)); assert.equal(db.mats.V1.stock, 100); const L = Object.values(db.matmv).filter((x) => x.fle); assert.equal(L.length, 1); assert.deepEqual([L[0].fle.reason, L[0].fle.prod, L[0].lines[0].qty], ["Đưa vải đổi/bán", P, 50]);
});

test("hàng đã giao đi thì không sửa xuống dưới số đã giao; số vải đổi ở máy khác thì báo; gửi lại cùng gói không ghi lần hai", () => {
  const db = DB(), r = scLuu(db, U, goi(db, 29), id, 999); assert.equal(r.status, 409); assert.match(r.error, /từ 30 cái/); assert.equal(scCut(db.mprod)["A1|Đen"], 18);
  assert.equal(scLuu(db, U, goi(db, 30), id, 999).error, undefined);
  const g = goi(db, 60); db.mats.V1.stock = 90; assert.equal(scLuu(db, U, g, id, 999).status, 409);
  const d2 = DB(), g2 = goi(d2, 60); ghi(d2, scLuu(d2, U, g2, id, 999)); assert.deepEqual(scLuu(d2, U, g2, id, 1000), { done: true });
  const d3 = DB(), g3 = goi(d3, 48); g3.doc.lines[0].color = "Đỏ"; assert.equal(scLuu(d3, U, g3, id, 999).status, 409, "đổi màu khi màu cũ đã giao");
});

test("phiếu cũ trừ cả NVL lúc cắt: NVL tính lại theo số cái mới, phiếu vẫn là kiểu cũ; thêm mã khác thì báo", () => {
  const cu = () => { const db = DB(); delete db.mprod[P].nv; db.matmv.u1.lines.push({ mat: "C1", qty: 240, price: 500 }); db.matmv.u1.bycode.A1.m.C1 = 240; db.mats.C1.stock = 760; return db; };
  const db = cu(); ghi(db, scLuu(db, U, goi(db, 60), id, 999)); assert.equal(db.mats.C1.stock, 700); assert.deepEqual(db.matmv.u1.lines.map((l) => [l.mat, l.qty]), [["V1", 60], ["C1", 300]]); assert.deepEqual(db.matmv.u1.bycode.A1, { n: 60, m: { V1: 60, C1: 300 } }); assert.equal("nv" in db.mprod[P], false);
  const d2 = cu(), g = goi(d2, 48); g.doc.lines.push({ code: "A2", color: "Đen", qty: 1, to: "CUT" }); g.doc.fbal.V1.per.A2 = 1; assert.equal(scLuu(d2, U, g, id, 999).status, 422);
});

test("phiếu không ghi vải: sửa số cái được, không bắt chọn vải", () => {
  const db = DB(); for (const k of ["fbal", "fabs"]) delete db.mprod[P][k]; delete db.matmv.u1; delete db.matmv.l1; const g = goi(db, 70); delete g.doc.fbal; g.doc.fabs = []; g.use = []; g.bom = {};
  const r = scLuu(db, U, g, id, 999); assert.equal(r.error, undefined); ghi(db, r); assert.equal(db.mprod[P].lines[0].qty, 70); assert.equal(db.mats.V1.stock, 150);
});
