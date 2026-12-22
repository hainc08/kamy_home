// Xóa được khi chưa phát sinh (CR-029): còn tồn, còn phiếu đang hiệu lực thì báo lý do, không xóa
import { tc, eq, has, yes, base } from "./tc.mjs";

const AT = Date.now() - 3600e3;
const DB = () => ({ ...base(), mats: { CHI: { code: "CHI", name: "Chỉ", unit: "cuộn", buyUnit: "cuộn", per: 1, price: 2000, stock: 12, createdAt: 1 }, KHUY: { code: "KHUY", name: "Khuy", unit: "cái", buyUnit: "cái", per: 1, price: 0, stock: 0, createdAt: 1 }, V9: { code: "V9", name: "Vải thử", unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, colors: [], createdAt: 1 } } });
const toastTxt = () => T.n(document.querySelector("#toast") || document.body);

tc("XO-01", "CR-029", "Cao", "Xóa mã NVL còn tồn bị chặn và báo lý do", { given: "NVL CHI còn 12 cuộn", steps: "Mở NVL CHI → Xóa", expect: "Báo Còn tồn 12 cuộn, mã vẫn còn", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!MATS.CHI"), 8000, "dữ liệu"));
  const t = await p.run(async () => { __ev("matView('CHI')"); await T.sl(250); await T.sel("#sh [data-md]"); await T.sl(400); return document.body.innerText; });
  has(t, /Còn tồn 12 cuộn/, "lý do"); yes(!!s.all("mats").CHI, "mã bị xóa mất");
});
tc("XO-02", "CR-029", "Cao", "NVL tồn 0, chưa có phiếu thì xóa được", { given: "NVL KHUY tồn 0, chưa có phiếu", steps: "Mở NVL KHUY → Xóa → xác nhận", expect: "Mã KHUY không còn", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!MATS.KHUY"), 8000, "dữ liệu"));
  await p.run(async () => { __ev("matView('KHUY')"); await T.sl(250); await T.sel("#sh [data-md]"); await T.asks(1); await T.sl(600); });
  eq(!!s.all("mats").KHUY, false, "mã còn sau khi xóa");
});
tc("XO-03", "CR-029", "Vừa", "Màn chi tiết vải có nút Xóa mã vải, chưa phát sinh thì xóa được", { given: "Mã vải V9 chưa nhập lần nào", steps: "Mở vải V9 → Xóa mã vải → xác nhận", expect: "Mã V9 không còn", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!MATS.V9"), 8000, "dữ liệu"));
  await p.run(async () => { __ev("fabView('V9')"); await T.sl(250); await T.sel("#sh [data-fvdel]"); await T.sl(250); await T.asks(1); await T.sl(600); });
  eq(!!s.all("mats").V9, false, "mã vải còn sau khi xóa");
});
tc("XO-04", "CR-029", "Cao", "Server từ chối xóa thẳng thứ đang dùng (409)", { given: "NVL CHI còn tồn, khách k1 có phiếu bán", steps: "Gọi thẳng server xóa CHI, xóa k1", expect: "Cả hai 409 kèm lý do, dữ liệu còn nguyên", seed: { ...DB(), moves: { o: { type: "out", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 200000, cost: 100000 }], note: "", at: AT, by: "demo-owner" } } } }, async ({ s }) => {
  const a = await s.post("/api/delete", { c: "mats", id: "CHI" }), b = await s.post("/api/delete", { c: "partners", id: "k1" });
  eq([a.status, b.status], [409, 409], "mã NVL, khách"); has(a.body.error, /Còn tồn 12 cuộn/, "lý do NVL"); has(b.body.error, /phiếu kho/, "lý do khách");
  yes(!!s.all("mats").CHI && !!s.all("partners").k1, "dữ liệu bị xóa");
});
tc("XO-05", "CR-029 mục 4", "Cao", "Mã hàng tạo nhầm, chưa có hàng, chưa có phiếu thì xóa hẳn được; mã đã có phiếu vẫn chỉ dừng kinh doanh", { given: "Mã NHAM vừa tạo, chưa có gì; mã AO-01 còn hàng", steps: "Mở NHAM → Xóa mã → xác nhận; gọi thẳng server xóa AO-01", expect: "NHAM không còn; AO-01 bị từ chối 409", seed: { ...DB(), products: { ...base().products, NHAM: { code: "NHAM", name: "Tạo nhầm", price: 1, cost: 0, colors: ["Đen"], sizes: ["S"], stock: {} } } } }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!P.NHAM"), 8000, "dữ liệu"));
  const t = await p.run(async () => { __ev("openProduct('NHAM')"); await T.sl(300); await T.sel("#sh [data-delp]"); await T.sl(250); const x = T.n(document.querySelector("#ov2") || document.body); await T.asks(1); await T.sl(600); return x; });
  has(t, /Xóa hẳn/, "câu hỏi xóa hẳn"); eq(!!s.all("products").NHAM, false, "mã còn sau khi xóa");
  eq((await s.post("/api/delete", { c: "products", id: "AO-01" })).status, 409, "xóa mã còn hàng");
});
