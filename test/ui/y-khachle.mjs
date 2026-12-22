// Khách lẻ phải trả đủ (CR-033): phiếu bán không chọn khách chỉ xác nhận được khi tiền khách trả bằng tiền hàng; muốn bán nợ thì chọn khách có tên
import { tc, eq, has, yes, base, move } from "./tc.mjs";

const SEED = (o = {}) => ({ ...base(), branches: { b1: { name: "Cửa hàng Q1", createdAt: 1 } }, ...o });
// Lập phiếu bán đến màn kiểm tra, điền tiền trả, trả về: nút Tiếp còn khóa không, chữ báo
const chk = (p, o) => p.run(async (o) => { await T.slipFill({ type: "out", cells: { "Đen|S": 2 }, ...o }); await T.slipMoney({ unit: 200000, ...o }); await T.sl(150); const b = T.q("#sh [data-ok]"); return { off: !!b?.disabled, txt: T.n(document.querySelector("#sh")) }; }, o);
const save = (p) => p.run(async () => T.slipSave());

tc("KL-01", "CR-033", "Cao", "Khách lẻ không điền tiền trả: không lưu được, báo phải trả đủ", { given: "Kho có Đen S", steps: "Phiếu bán, không chọn khách, 2 cái × 200.000, không điền tiền khách trả", expect: "Nút Tiếp bị khóa, báo Khách lẻ phải trả đủ 400.000 đ; không có phiếu", seed: SEED() }, async ({ s, p }) => {
  const r = await chk(p, { nopay: true }); eq(r.off, true, "nút Tiếp khóa"); has(r.txt, /Khách lẻ phải trả đủ 400\.000/, "chữ báo"); eq(s.list("moves").length, 0, "số phiếu");
});
tc("KL-02", "CR-033", "Cao", "Khách lẻ trả thiếu: không lưu được", { given: "Kho có Đen S", steps: "Phiếu bán khách lẻ 2 × 200.000, khách trả 300.000", expect: "Nút Tiếp bị khóa, báo phải trả đủ 400.000 đ", seed: SEED() }, async ({ s, p }) => {
  const r = await chk(p, { paid: 300000 }); eq(r.off, true, "nút Tiếp khóa"); has(r.txt, /Khách lẻ phải trả đủ 400\.000/, "chữ báo"); eq(s.list("moves").length, 0, "số phiếu");
});
tc("KL-03", "CR-033", "Cao", "Khách lẻ trả đủ: lưu được, tiền vào quỹ, không có nợ", { given: "Kho có Đen S", steps: "Phiếu bán khách lẻ 2 × 200.000, khách trả 400.000 → Lưu", expect: "Có phiếu bán, có khoản thu 400.000, phiếu ghi đã trả 400.000", seed: SEED() }, async ({ s, p }) => {
  const r = await chk(p, { paid: 400000 }); eq(r.off, false, "nút Tiếp mở"); await save(p);
  const m = s.list("moves"), y = s.list("payments"); eq([m.length, m[0]?.paidNow, y.length, y[0]?.amount, y[0]?.move === m[0]?.id], [1, 400000, 1, 400000, true], "phiếu, tiền trả ghi trên phiếu, khoản thu");
});
tc("KL-04", "CR-033", "Vừa", "Khách có tên không trả: vẫn lưu, ghi nợ", { given: "Có Khách Một", steps: "Phiếu bán chọn Khách Một 2 × 200.000, không trả → Lưu", expect: "Lưu được, Khách Một nợ 400.000", seed: SEED() }, async ({ s, p }) => {
  const r = await chk(p, { partner: "k1", nopay: true }); eq(r.off, false, "nút Tiếp mở"); await save(p);
  eq([s.list("moves").length, await p.ev("balance('k1')")], [1, 400000], "phiếu, nợ khách");
});
tc("KL-05", "CR-033", "Vừa", "Phiếu khách lẻ cũ còn thiếu tiền vẫn sửa được ghi chú; chi nhánh bán khách lẻ trả thiếu bị chặn", { given: "Phiếu bán khách lẻ cũ 1 × 200.000 chưa trả; Q1 có hàng", steps: "Sửa ghi chú phiếu cũ → Lưu; Q1 bán khách lẻ 1 × 150.000 trả 100.000", expect: "Phiếu cũ lưu ghi chú mới; phiếu chi nhánh không lưu, báo phải trả đủ 150.000 đ", seed: SEED({ moves: { c: move("out", [["Đen", "S", 1, 200000]], { at: Date.now() - 864e5 }) }, bmoves: { x: { br: "b1", type: "in", partner: "", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 5, unit: 0, cost: 100000 }], by: "demo-owner", at: Date.now() - 864e5 } } }) }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("MV.length===1&&BM.length===1&&!!BRS.b1"), 8000, "dữ liệu"));
  await p.run(async () => { await T.home(); __ev(`viewOrder('c')`); await T.click(/^Sửa/); await T.until(() => T.q("#ct-n"), 4000, "ô ghi chú"); T.set("#ct-n", "Khách quen"); await T.sl(100); await T.slipSave(); });
  eq(s.all("moves").c.note, "Khách quen", "ghi chú phiếu cũ");
  const r = await p.run((o) => T.br(o), { type: "out", cells: { "Đen|S": 1 }, price: 150000, paid: 100000 });
  yes(s.list("bmoves").filter((m) => m.type === "out").length === 0, "phiếu chi nhánh không được lưu");
  has([...(r.toasts || []), r.txt || ""].join(" | ") + " | " + (await p.ev("T.toasts.map(x=>x.s).join(' / ')")), /Khách lẻ phải trả đủ 150\.000/, "chữ báo");
});
