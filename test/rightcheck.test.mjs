// Mỗi lần ghi cần quyền nào (local/rightcheck.mjs, CR-023). Hàm thuần.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lacks } from "../local/rightcheck.mjs";
import { RIGHT_KEYS } from "../local/accounts.mjs";

const P = { code: "AO", name: "Áo", price: 10, stock: { a: 1 }, cost: 5 };
const db = { moves: { m1: { type: "out" }, sx: { type: "in", reason: "prod" } }, mprod: { d1: { op: "in", moveId: "sx" } }, bmoves: { c1: { type: "out" } } };
// người có mọi quyền trừ các quyền trong off
const ok = (off, ...a) => !lacks((k) => !off.includes(k), ...a, db);
const only = (on, ...a) => !lacks((k) => on.includes(k), ...a, db);

// [tên, tham số ghi, quyền tắt thì bị chặn]
const CHAN = [
  ["thêm mã", ["set", "products", "AO", undefined, P], ["p_add"]],
  ["sửa giá bán", ["update", "products", "AO", P, { ...P, price: 11 }], ["p_edit"]],
  ["dừng kinh doanh", ["update", "products", "AO", P, { ...P, stop: 1 }], ["p_del"]],
  ["phiếu nhập", ["set", "moves", "x", undefined, { type: "in" }], ["s_in"]],
  ["khách trả", ["set", "moves", "x", undefined, { type: "ret" }], ["s_ret"]],
  ["phiếu bán", ["set", "moves", "x", undefined, { type: "out" }], ["s_out"]],
  ["trả NCC", ["set", "moves", "x", undefined, { type: "rets" }], ["s_rets"]],
  ["kiểm kê", ["set", "moves", "x", undefined, { type: "adj" }], ["s_count"]],
  ["hoàn thiện về kho", ["set", "moves", "x", undefined, { type: "in", reason: "prod" }], ["m_done"]],
  ["sửa phiếu", ["set", "moves", "m1", { type: "out", note: "" }, { type: "out", note: "a" }], ["o_edit"]],
  ["hủy phiếu", ["del", "moves", "m1", { type: "out" }, undefined], ["o_cancel"]],
  ["chốt sổ ngày (CR-034)", ["set", "ksclose", "2026-12-22", undefined, { day: "2026-12-22", book: 1, counted: 1 }], ["k_pay"]],
  ["phiếu sắp hàng", ["set", "picks", "x", undefined, { status: "open" }], ["s_pick"]],
  ["phiếu trở hàng", ["set", "ships", "x", undefined, { status: "open" }], ["s_pick"]],
  ["thu tiền riêng", ["set", "payments", "x", undefined, { amount: 1, move: "" }], ["k_pay"]],
  ["thu tiền của phiếu không có thật", ["set", "payments", "x", undefined, { amount: 1, move: "khong" }], ["k_pay"]],
  ["sửa khoản thu", ["update", "payments", "y", { amount: 1 }, { amount: 2 }], ["k_pay"]],
  ["xóa khoản thu", ["del", "payments", "y", { amount: 1, move: "" }, undefined], ["y_del"]],
  ["sửa khách", ["update", "partners", "k", { name: "a" }, { name: "b" }], ["k_edit"]],
  ["xóa khách", ["del", "partners", "k", { name: "a" }, undefined], ["k_del"]],
  ["sửa đơn vị vận chuyển", ["update", "carriers", "v", { name: "a" }, { name: "b" }], ["k_edit"]],
  ["xóa đơn vị vận chuyển", ["del", "carriers", "v", { name: "a" }, undefined], ["k_del"]],
  ["thêm đơn vị vận chuyển lúc lập phiếu", ["set", "carriers", "v", undefined, { name: "a" }], ["k_edit", "s_in", "s_ret", "s_out", "s_rets", "s_pick"]],
  ["phiếu cắt", ["set", "cutords", "x", undefined, { status: "open" }], ["m_edit"]],
  ["phiếu may", ["set", "mprod", "x", undefined, { op: "out", lines: [] }], ["m_edit"]],
  ["trả tiền công", ["set", "mpay", "x", undefined, { amount: 1 }], ["m_pay"]],
  ["chi phí", ["set", "capital", "x", undefined, { kind: "exp" }], ["i_edit"]],
  ["sửa NVL", ["update", "mats", "x", { name: "a" }, { name: "b" }], ["f_edit"]],
  ["nhập NVL", ["set", "matmv", "x", undefined, { type: "buy" }], ["f_edit"]],
  ["sửa giá thành", ["set", "bom", "x", { wage: 1, mats: [] }, { wage: 2, mats: [] }], ["f_edit"]],
  ["NCC vải", ["set", "msup", "x", undefined, { name: "a" }], ["f_edit"]],
  ["trả NCC vải", ["set", "msupay", "x", undefined, { amount: 1 }], ["i_edit"]],
  // CR-043: phiếu, khoản thu của chi nhánh theo đúng quyền như cửa hàng chính
  ["bán ở chi nhánh", ["set", "bmoves", "x", undefined, { type: "out" }], ["s_out"]],
  ["khách trả ở chi nhánh", ["set", "bmoves", "x", undefined, { type: "ret" }], ["s_ret"]],
  ["xuất khác ở chi nhánh", ["set", "bmoves", "x", undefined, { type: "xout" }], ["s_out"]],
  ["sửa phiếu chi nhánh", ["update", "bmoves", "c1", { type: "out", note: "" }, { type: "out", note: "a", hist: [1] }], ["o_edit"]],
  ["hủy phiếu chi nhánh", ["update", "bmoves", "c1", { type: "out" }, { type: "out", status: "deleted" }], ["o_cancel"]],
  ["khôi phục phiếu chi nhánh", ["update", "bmoves", "c1", { type: "out", status: "deleted" }, { type: "out", status: "" }], ["o_cancel"]],
  ["thu nợ ở chi nhánh", ["set", "bpays", "x", undefined, { amount: 1, bmove: "" }], ["k_pay"]],
  ["thu tiền của phiếu chi nhánh không có thật", ["set", "bpays", "x", undefined, { amount: 1, bmove: "khong" }], ["k_pay"]],
  ["sửa khoản thu chi nhánh", ["update", "bpays", "y", { amount: 1 }, { amount: 2 }], ["k_pay"]],
  ["xóa khoản thu chi nhánh", ["update", "bpays", "y", { amount: 1, bmove: "" }, { amount: 1, bmove: "", status: "deleted" }], ["y_del"]],
  ["nhắn bàn giao", ["set", "chat", "x", undefined, { text: "chào" }], ["c_send"]],
];
for (const [ten, a, off] of CHAN) test(`tắt ${off} thì không ${ten} được`, () => {
  assert.equal(ok([], ...a), true, "đủ quyền thì ghi được");
  assert.equal(ok(off, ...a), false, "tắt quyền thì bị chặn");
  assert.equal(ok(RIGHT_KEYS.filter((k) => !off.includes(k)), ...a), true, "chỉ cần đúng quyền đó");
});

test("phần app tự ghi kèm việc chính không đòi thêm quyền", () => {
  const sua = (c, a, b) => ["update", c, "AO", a, b];
  assert.equal(only(["s_out"], ...sua("products", P, { ...P, stock: { a: 0 }, updatedAt: 2 })), true, "bán trừ tồn");
  assert.equal(only(["s_out"], "set", "payments", "y", undefined, { amount: 1, move: "m1" }), true, "thu tiền ngay trên phiếu bán");
  assert.equal(only(["s_in"], ...sua("products", P, { ...P, stock: { a: 3 }, cost: 6, costPrev: {} })), true, "nhập cộng tồn, đổi giá vốn");
  assert.equal(only(["m_edit"], "set", "matmv", "x", undefined, { type: "use", auto: true }), true, "may trừ vải");
  assert.equal(only(["m_edit"], ...sua("products", P, { ...P, stages: ["may", "giat"] })), true, "giao sang công đoạn đã ẩn thì thêm vào mã (CR-020)");
  assert.equal(only(["m_edit"], ...sua("mats", { stock: 3 }, { stock: 2 })), true, "trừ tồn vải");
  assert.equal(only(["m_edit"], "del", "moves", "sx", db.moves.sx, undefined), true, "xóa phiếu hoàn thiện thì bỏ phiếu nhập của nó");
  assert.equal(only(["o_cancel"], "del", "payments", "y", { amount: 1, move: "m1" }, undefined), true, "hủy phiếu thì bỏ khoản thu của phiếu");
  assert.equal(only(["s_pickok"], ...sua("picks", { status: "open" }, { status: "done", moveId: "m" })), true, "bán từ phiếu sắp hàng");
  assert.equal(only(["m_edit"], "set", "chat", "x", undefined, { text: "✂️ Phiếu cắt hàng mới" }), true, "tin báo tự động");
  assert.equal(only(["s_pick"], "set", "chat", "x", undefined, { text: "tin tự gõ", pick: "" }), false, "tin tự gõ vẫn cần quyền nhắn");
});
test("chi nhánh: khoản thu, phí ghi kèm phiếu đi theo quyền của phiếu (CR-043)", () => {
  const y = { amount: 1, bmove: "c1" }, x = { ...y, status: "deleted" };
  assert.equal(only(["s_out"], "set", "bpays", "y", undefined, y), true, "thu tiền ngay trên phiếu bán");
  assert.equal(only(["s_ret"], "set", "bpays", "y", undefined, { ...y, dir: "out" }), true, "hoàn tiền trên phiếu khách trả");
  assert.deepEqual([only(["o_edit"], "set", "bpays", "y", undefined, y), only(["o_edit"], "update", "bpays", "y", y, x)], [true, true], "sửa phiếu: bỏ khoản cũ, ghi khoản mới");
  assert.deepEqual([only(["o_cancel"], "update", "bpays", "y", y, x), only(["o_cancel"], "update", "bpays", "y", x, y)], [true, true], "hủy, khôi phục phiếu");
  assert.equal(only(["s_out"], "update", "bpays", "y", y, x), false, "chỉ có quyền bán thì không xóa được khoản thu");
  assert.equal(only(["s_out"], "update", "bmoves", "c1", { type: "out" }, { type: "out", fee: 5, feeM: "cash", feeCap: "c" }), true, "phí chuyển hàng ghi kèm");
});
test("không có quyền ghi nào thì không đổi được tồn; dữ liệu cá nhân, nhật ký không cần quyền", () => {
  assert.equal(only(["p_view", "k_view"], "update", "products", "AO", P, { ...P, stock: { a: 9 } }), false);
  for (const c of ["reads", "nreads", "members", "logs", "notifs"]) assert.equal(only([], "set", c, "x", undefined, { at: 1 }), true, c);
});
test("đổi mã: app xóa lại mã cũ đã bỏ thì không cần quyền; nợ đầu kỳ của khách theo quyền sửa hoặc thu chi như app", () => {
  assert.equal(only(["p_edit"], "del", "products", "CU", undefined, undefined), true);
  const nd = ["update", "partners", "k", { name: "a" }, { name: "a", nd: 5, ndAt: 1, ndH: [] }];
  assert.deepEqual([only(["k_pay"], ...nd), only(["k_edit"], ...nd), only(["s_out"], ...nd)], [true, true, false]);
});
test("vừa sửa vừa dừng kinh doanh thì cần cả hai quyền", () => {
  const a = ["set", "products", "AO", P, { ...P, name: "b", stop: 1 }];
  assert.deepEqual([ok(["p_del"], ...a), ok(["p_edit"], ...a), ok([], ...a)], [false, false, true]);
});
test("CR-024 mục 7: chỉ người nhập hàng, sửa mã, sản xuất, giá thành hoặc hủy phiếu mới đổi được giá vốn mã; bán chỉ trừ tồn", () => {
  const sua = (c, a, b) => ["update", c, "AO", a, b];
  assert.equal(only(["s_out", "o_edit"], ...sua("products", P, { ...P, cost: 1 })), false, "Bán hàng đổi giá vốn");
  assert.equal(only(["s_out", "o_edit"], ...sua("products", P, { ...P, stock: { a: 0 } })), true, "Bán hàng trừ tồn");
  for (const k of ["s_in", "p_edit", "m_done", "m_edit", "i_edit", "o_cancel"]) assert.equal(only([k], ...sua("products", P, { ...P, cost: 6, costPrev: {} })), true, k + " đổi giá vốn");
});
test("CR-024 mục 7: lưu công đoạn cần quyền ghi sản xuất, cài đặt khác vẫn cần quyền ghi vốn", () => {
  assert.equal(only(["m_edit"], "set", "settings", "stages", undefined, { list: [] }), true, "m_edit lưu công đoạn");
  assert.equal(only(["i_edit"], "set", "settings", "stages", undefined, { list: [] }), false, "i_edit không lưu công đoạn");
  assert.equal(only(["m_edit"], "set", "settings", "openstock", undefined, { rows: [] }), false, "m_edit không ghi tồn đầu kỳ");
});
test("CR-032: tạo, sửa, xóa nhóm phụ kiện cần quyền ghi vốn, NVL", () => {
  const G = { name: "Quần bò", mats: ["KHUY"] };
  for (const a of [["set", "matgroups", "g", undefined, G], ["set", "matgroups", "g", G, { ...G, name: "Quần" }], ["del", "matgroups", "g", G, undefined]]) assert.deepEqual([only(["f_edit"], ...a), only(["m_edit", "p_edit", "s_in"], ...a)], [true, false], a[0]);
});
