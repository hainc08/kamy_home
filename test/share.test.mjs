// CR-014 phần A: mỗi khách, đơn vị vận chuyển thuộc một nơi; Admin, Chủ shop đánh dấu dùng chung.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN, homeOf, usableAt, legacyShare, legacyIndex, shareBad, placeBlock } from "../local/share.mjs";

const db = () => ({
  branches: { b: { name: "B" }, c: { name: "C" }, x: { name: "X", status: "deleted" } },
  partners: {
    hoa: { kind: "customer", name: "Chị Hoa" }, lan: { kind: "customer", name: "Lan Q1", branch: "b" },
    mai: { kind: "customer", name: "Mai", branch: "b", share: [MAIN] }, ncc: { kind: "supplier", name: "NCC" },
  },
  carriers: { xt: { name: "Xe Tùng" }, xb: { name: "Xe B", br: "b" }, xs: { name: "Xe chung", br: "b", share: [MAIN, "c"] } },
  moves: {}, payments: {}, bmoves: {}, bpays: {},
});

test("homeOf, usableAt: tạo ở đâu thì thuộc nơi đó, dùng chung thì thêm nơi được tích", () => {
  const d = db();
  assert.deepEqual([homeOf(d.partners.hoa, "partners"), homeOf(d.partners.lan, "partners"), homeOf(d.carriers.xb, "carriers")], [MAIN, "b", "b"]);
  assert.deepEqual(["hoa", "lan", "mai"].map((k) => [MAIN, "b", "c"].map((pl) => usableAt(d.partners[k], pl, "partners"))), [[true, false, false], [false, true, false], [true, true, false]]);
  assert.deepEqual([MAIN, "b", "c"].map((pl) => usableAt(d.carriers.xs, pl, "carriers")), [true, true, true]);
  assert.equal(usableAt(undefined, MAIN, "partners"), false);
});

test("legacyShare: khách đã có phiếu, thanh toán ở nơi khác thì dùng chung đúng những nơi đó; phiếu chi nhánh đã hủy không tính", () => {
  const d = db();
  d.bmoves = { m1: { br: "c", partner: "hoa" }, m2: { br: "b", partner: "hoa", status: "deleted" } };
  d.bpays = { y1: { br: "b", partner: "lan" } };
  d.moves = { v1: { partner: "lan" } };
  d.payments = { p1: { partner: "mai" } };
  assert.deepEqual(legacyShare(d, "hoa", d.partners.hoa), ["c"]);
  assert.deepEqual(legacyShare(d, "lan", d.partners.lan), [MAIN]);
  assert.deepEqual(legacyShare(d, "ncc", d.partners.ncc), []);
});

test("shareBad: chỉ Admin, Chủ shop đổi được; nơi phải là cửa hàng chính hoặc chi nhánh còn hoạt động", () => {
  const d = db(), p = d.partners.lan;
  assert.equal(shareBad(d, "partners", p, { ...p, share: [MAIN] }, true), "");
  assert.equal(shareBad(d, "partners", p, { ...p, share: [MAIN] }, false), 403);
  assert.equal(shareBad(d, "partners", p, { ...p, name: "Lan Q1 0912" }, false), "", "đổi chỗ khác thì không xét");
  assert.equal(shareBad(d, "partners", p, { ...p, share: ["zz"] }, true), 400);
  assert.equal(shareBad(d, "partners", p, { ...p, share: ["x"] }, true), 400, "chi nhánh đã xóa");
  assert.equal(shareBad(d, "partners", p, { ...p, share: "main" }, true), 400);
  assert.equal(shareBad(d, "partners", undefined, { kind: "customer", name: "Mới", share: [MAIN] }, false), 403, "tạo mới kèm dùng chung cũng phải là chủ shop");
  assert.equal(shareBad(d, "partners", undefined, { kind: "customer", name: "Mới" }, false), "");
  assert.equal(shareBad(d, "carriers", d.carriers.xb, { ...d.carriers.xb, share: [MAIN] }, false), 403);
  assert.equal(shareBad(d, "products", {}, { share: 1 }, false), "");
});

test("placeBlock: phiếu bán, phiếu chi nhánh, phiếu trở hàng chỉ chọn được khách, đơn vị vận chuyển của nơi đó", () => {
  const d = db();
  assert.match(placeBlock(d, "moves", undefined, { type: "out", partner: "lan" }), /Lan Q1.*không dùng ở cửa hàng chính/);
  assert.equal(placeBlock(d, "moves", undefined, { type: "out", partner: "mai" }), "");
  assert.equal(placeBlock(d, "moves", undefined, { type: "in", partner: "ncc" }), "", "NCC chưa chia theo nơi");
  assert.equal(placeBlock(d, "moves", { partner: "lan", note: "" }, { partner: "lan", note: "sửa" }), "", "phiếu cũ không đổi khách thì không xét");
  assert.match(placeBlock(d, "bmoves", undefined, { br: "c", type: "out", partner: "lan" }), /không dùng ở chi nhánh C/);
  assert.equal(placeBlock(d, "bmoves", undefined, { br: "b", type: "out", partner: "lan" }), "");
  assert.match(placeBlock(d, "ships", undefined, { tp: "lan", fee: 1, car: "xt" }), /Lan Q1/);
  assert.match(placeBlock(d, "picks", undefined, { partner: "hoa", car: "xb" }), /Xe B.*không dùng ở cửa hàng chính/);
  assert.equal(placeBlock(d, "picks", undefined, { partner: "hoa", car: "xs" }), "");
  assert.equal(placeBlock(d, "moves", undefined, { type: "out", partner: "khongco" }), "", "người đã xóa: luật khác lo");
});

test("legacyIndex: đi qua phiếu một lần; phiếu sắp hàng, phiếu trở hàng ở cửa hàng chính cũng tính", () => {
  const d = db();
  d.picks = { k1: { partner: "lan" }, k2: { br: "b", partner: "" } };
  d.ships = { s1: { tp: "lan" } };
  d.bmoves = { m1: { br: "c", partner: "hoa" } };
  const idx = legacyIndex(d);
  assert.deepEqual(legacyShare(d, "lan", d.partners.lan, idx), [MAIN]);
  assert.deepEqual(legacyShare(d, "hoa", d.partners.hoa, idx), ["c"]);
  assert.deepEqual(legacyShare(d, "hoa", d.partners.hoa), ["c"], "không truyền idx thì tự dựng");
});

test("shareBad: đổi nơi tạo của khách, đơn vị vận chuyển đã có cũng chỉ Admin, Chủ shop", () => {
  const d = db();
  assert.equal(shareBad(d, "partners", d.partners.hoa, { ...d.partners.hoa, branch: "b" }, false), 403);
  assert.equal(shareBad(d, "carriers", d.carriers.xt, { ...d.carriers.xt, br: "b" }, false), 403);
  assert.equal(shareBad(d, "partners", d.partners.hoa, { ...d.partners.hoa, branch: "b" }, true), "");
  assert.equal(shareBad(d, "partners", d.partners.lan, { ...d.partners.lan, branch: "b" }, false), "", "gán lại đúng nơi cũ");
  assert.equal(shareBad(d, "partners", d.partners.hoa, { ...d.partners.hoa, branch: "" }, false), "");
});
