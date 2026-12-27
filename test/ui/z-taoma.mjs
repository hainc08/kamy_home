// Tạo mã vải không cần nhập lô (CR-026), tồn đầu kỳ ngay ở form tạo mã vải, NVL, xưởng (CR-030)
import { tc, eq, has, yes, near, base, prod, units } from "./tc.mjs";

const V1 = { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 40000, stock: 0, fab: true, colors: ["Đen"], at: 1 };
const DB = (o = {}) => ({ ...base({}, { cost: 88000, costLock: true }), ...units, mats: { V1 }, msup: { v2: { name: "NCC Vải", fab: true, createdAt: 1 } }, bom: { "AO-01": { mats: [{ mat: "V1", qty: 1.5 }], wage: { cat: 5000, may: 20000, ht: 3000 }, other: 0, lock: true } }, ...o });
const ot = (s) => s.all("settings").openstock?.rows || [];
// Mở màn Vải, bấm "+ Tạo mã vải", điền form; cols: [[màu, [số từng cây]]]
const mo = (p, o) => p.run(async (o) => {
  await T.until(() => __ev("!!MSUP.v2&&!!MATS.V1")); __ev("fabHub('ma')"); await T.sl(150); await T.sel("#sh [data-kpfbm]"); await T.until(() => T.q("#kpmv"));
  T.set("#fbc", o.code); if (o.name) T.set("#fbn", o.name); await T.sel('#sh [data-fu="m"]');
  for (let i = 0; i < (o.cols || []).length; i++) { const [c, L] = o.cols[i]; if (i) await T.sel("#sh [data-fbadd]"); T.set(T.q(`#sh [data-fr="${i}|color"]`), c); if (L.length) { T.set(T.q(`#sh [data-frp="${i}"]`), L.join(" ")); await T.sl(60); } }
  if (o.cny) { T.set("#fby", o.cny); T.set("#fbr", o.rate || 1); } if (o.sup) T.set("#fbsup", o.sup); await T.sl(120);
  return { kind: T.q("#kpmvk .on")?.dataset.kpmvk || "", pay: !!T.q("#fbpaid"), btn: T.text("#sh [data-fbok]"), dup: T.q("#sh .kpdup") ? T.text("#sh .kpdup") : "", off: document.querySelector("#sh [data-fbok]").disabled };
}, o);
const luu = (p) => p.run(async () => { await T.sel("#sh [data-fbok]"); await T.sl(900); return { t: T.toasts.map((x) => x.s).join("|"), sh: T.text("#sh").slice(0, 200) }; });

tc("TM-01", "CR-026", "Cao", "Tạo mã vải để trống số lượng", { given: "Có NCC Vải", steps: "Màn Vải, + Tạo mã vải: V05, màu Đen, Be, không điền cây; Tạo mã vải", expect: "Có mã V05 tồn 0; không có phiếu nhập, không nợ, không có dòng đầu kỳ; mở chi tiết V05", seed: DB() }, async ({ s, p }) => {
  const a = await mo(p, { code: "v05", name: "Kaki", cols: [["Đen", []], ["Be", []]], cny: 12, rate: 3500 }); eq([a.kind, a.pay, a.btn, a.off], ["", false, "Tạo mã vải", false], "form");
  const r = await luu(p), m = s.all("mats").V05; yes(m, "chưa lưu: " + r.t); eq([m.stock, m.price, m.fab, m.colors, m.name], [0, 42000, true, ["Đen", "Be"], "Kaki"], "mã vải"); eq([s.list("matmv").length, ot(s).length], [0, 0], "phiếu, đầu kỳ"); has(r.sh, "V05", "mở chi tiết");
});
tc("TM-02", "CR-026, CR-030", "Cao", "Tạo mã vải có số cây, chưa chọn NCC: tồn đầu kỳ, giữ độ dài từng cây", { given: "", steps: "V06 Đen 2 cây 60, 40,5 m; Be 1 cây 20 m; giá 40.000", expect: "Tồn 120,5; không phiếu nhập, không nợ; Vốn ban đầu +4.820.000; ba cây đúng độ dài; có dòng ở màn Nhập tồn đầu kỳ", seed: DB() }, async ({ s, p }) => {
  const v0 = await p.run(async () => { await T.until(() => __ev("!!MATS.V1")); return __ev("voData().all"); });
  const a = await mo(p, { code: "V06", cols: [["Đen", ["60", "40,5"]], ["Be", ["20"]]], cny: 40000 }); eq([a.kind, a.pay, a.btn], ["dk", false, "Tạo mã vải"], "form"); const r = await luu(p);
  yes(s.all("mats").V06, "chưa lưu: " + r.t); eq([s.all("mats").V06.stock, s.all("mats").V06.price, s.list("matmv").length, ot(s)[0]?.val], [120.5, 40000, 0, 4820000], "tồn, giá, phiếu, giá trị");
  eq(await p.ev("fabRolls('V06').map(r=>[r.color,r.left])"), [["Đen", 60], ["Be", 20], ["Đen", 40.5]], "từng cây"); eq((await p.ev("voData().all")) - v0, 4820000, "Vốn ban đầu");
  has(await p.run(async () => { __ev("close();otView()"); await T.sl(200); return T.text("#otw"); }), "V06", "màn Nhập tồn đầu kỳ");
});
tc("TM-03", "CR-026, CR-030", "Cao", "Chọn NCC thì là hàng mua, tự chọn lại Tồn đầu kỳ thì không ghi nợ", { given: "Có NCC Vải", steps: "V07 100 m giá 40.000, NCC Vải, lưu; V08 như vậy nhưng bấm Tồn đầu kỳ", expect: "V07 ra phiếu nhập, nợ 4.000.000; V08 không đổi nợ", seed: DB() }, async ({ s, p }) => {
  const a = await mo(p, { code: "V07", cols: [["Đen", ["100"]]], cny: 40000, sup: "v2" }); eq([a.kind, a.pay, a.btn], ["mua", true, "Lưu nhập vải"], "form"); const r = await luu(p);
  eq([s.all("mats").V07?.stock, s.list("matmv").length, ot(s).length, await p.ev("supStat('v2').owe")], [100, 1, 0, 4000000], "hàng mua " + r.t);
  await p.run(() => { __ev("close()"); }); await mo(p, { code: "V08", cols: [["Đen", ["100"]]], cny: 40000, sup: "v2" }); const k = await p.run(async () => { await T.sel('#sh [data-kpmvk="dk"]'); return [!!T.q("#fbpaid"), T.text("#sh [data-fbok]")]; }); eq(k, [false, "Tạo mã vải"], "chọn tay"); await luu(p);
  eq([s.all("mats").V08?.stock, s.list("matmv").length, ot(s).length, await p.ev("supStat('v2').owe")], [100, 1, 1, 4000000], "đầu kỳ");
});
tc("TM-04", "CR-026, CR-006 A", "Cao", "Mã vải trùng bị khóa; form Nhập vải vẫn nhập thêm được mã cũ", { given: "Đã có V1", steps: "Tạo mã vải gõ v1; mở + Nhập vải gõ V1", expect: "Tạo mã: báo đã có, khóa nút. Nhập vải: không khóa", seed: DB() }, async ({ s, p }) => {
  const a = await mo(p, { code: "v1", cols: [["Đen", []]] }); has(a.dup, "đã có", "báo trùng"); eq(a.off, true, "khóa nút");
  eq(await p.run(async () => { __ev("sheetDirty=false;fabForm(null)"); await T.sl(150); T.set("#fbc", "V1"); await T.sl(900); return [document.querySelector("#sh [data-fbok]").disabled, document.querySelectorAll("#sh .kpdup,#kpmv,#kpmvk").length, T.text("#sh [data-fbok]")]; }), [false, 0, "Lưu nhập vải"], "form Nhập vải"); eq(Object.keys(s.all("mats")).length, 1, "số mã");
});
tc("TM-05", "CR-030", "Cao", "Tạo NVL có tồn đầu kỳ: tính vào Vốn ban đầu, giữ quy đổi", { given: "", steps: "CUC: 1 hộp = 100 cái, 50.000/hộp, tồn đầu kỳ 3 hộp, báo khi còn 50", expect: "Tồn 300 cái giá 500; Vốn ban đầu +150.000, chênh lệch vốn không đổi", seed: DB() }, async ({ s, p }) => {
  const f = () => p.ev("[voData().all,vtData().diff]"); await p.run(() => T.until(() => __ev("!!MATS.V1&&!!MU.m1"))); const a = await f();
  const t = await p.run(async () => { __ev("matForm('')"); await T.sl(200); for (const [i, v] of [["imc", "CUC"], ["imn", "Cúc áo"], ["imu", "hộp"], ["imbu", "cái"], ["imper", 100], ["imp", 50000], ["imst", 3], ["imlow", 50]]) T.set("#" + i, v); T.set('#ngw [data-ngm="nvMay"]', true); const t = T.text("#sh"); await T.sel("#sh [data-imok]"); await T.toast(/Đã tạo mã CUC/); await T.sl(300); return t; }); has(t, "Tồn đầu kỳ", "nhãn ô");
  const m = s.all("mats").CUC; eq([m.stock, m.price, m.per, m.buyUnit, m.unit, m.minStock], [300, 500, 100, "hộp", "cái", 50], "mã NVL"); eq(ot(s).map((r) => [r.k, r.mat, r.qty, r.val]), [["m", "CUC", 300, 150000]], "dòng đầu kỳ"); const b = await f(); eq([b[0] - a[0], b[1] - a[1]], [150000, 0], "vốn");
});
tc("TM-06", "CR-030", "Cao", "Thêm xưởng kèm hàng đang giữ", { given: "AO-01 có định mức", steps: "Thêm nhà may Xưởng Hòa, AO-01 Đen 40; thêm Xưởng Bình không có hàng", expect: "Xưởng Hòa giữ 40, giá trị 65.000 một cái, không nợ công; Xưởng Bình tạo như cũ", seed: DB() }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&!!MU.m1&&!!BOM['AO-01']&&!!MATS.V1")); __ev("window.__u=null;void mUnitForm(null,'may').then(x=>window.__u=x)"); await T.sl(150); T.set("#mu-n", "Xưởng Hòa"); T.set("#mu-o", "gần chợ"); T.set("#kpuoq", "ao"); await T.sl(80); await T.sel('#sh2 [data-kpuop="AO-01"]'); T.set('#kpuol [data-kpuoc="AO-01"][data-c="Đen"]', 40); const t = T.text("#kpuo"); await T.sel("#sh2 [data-y]"); await T.until(() => window.__u); return { t, id: window.__u, open: document.querySelector("#ov2").classList.contains("on") }; });
  has(r.t, "65.000 đ", "giá trị mỗi cái"); eq(r.open, false, "đóng form"); const u = s.all("munits")[r.id]; eq([u.name, u.stage, u.note], ["Xưởng Hòa", "may", "gần chợ"], "xưởng"); eq(ot(s).map((x) => [x.k, x.unit, x.code, x.val]), [["sx", r.id, "AO-01", 2600000]], "đầu kỳ");
  eq(await p.run(async (id) => { await T.until(() => __ev(`!!MH[${JSON.stringify(id)}]`)); return [__ev(`mSum(MH[${JSON.stringify(id)}])`), __ev(`mWage(${JSON.stringify(id)})`)]; }, r.id), [40, 0], "đang giữ, tiền công");
  await p.run(async () => { __ev("void mUnitForm(null,'may')"); await T.sl(150); T.set("#mu-n", "Xưởng Bình"); await T.sel("#sh2 [data-y]"); await T.toast(/Đã thêm Xưởng Bình/); await T.sl(200); }); eq([Object.values(s.all("munits")).some((x) => x.name === "Xưởng Bình"), ot(s).length], [true, 1], "không hàng");
});
