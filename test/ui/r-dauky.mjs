// Tồn đầu kỳ đủ khu vực: hàng đang sản xuất, tạo mã ngay trong màn nhập (CR-006 B)
import { tc, eq, has, yes, base, prod, units, move } from "./tc.mjs";

const AT = Date.now() - 9e8, KEY = (n) => "DKTEST" + String(n).padStart(4, "0");
const V1 = { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 40000, stock: 0, fab: true, colors: ["Đen"], at: 1 };
const BOM = { mats: [{ mat: "V1", qty: 1.5 }], wage: { cat: 5000, may: 20000, ht: 3000 }, other: 0, lock: true };
const DB = (o = {}) => ({ ...base({}, { cost: 88000, costLock: true }), ...units, mats: { V1 }, bom: { "AO-01": BOM }, ...o });
const SX = (qty, o = {}) => ({ k: "sx", unit: "m1", code: "AO-01", lines: [{ color: "Đen", qty }], ...o });
const save = async (s, n, rows, o = {}) => { const r = await s.post("/api/openstock", { a: "save", key: KEY(n), at: AT, rows, ...o }); eq(r.status, 200, "lưu tồn đầu kỳ " + JSON.stringify(r.body)); };
const put = async (s, c, id, data) => eq((await s.post("/api/set", { c, id, data })).status, 200, `ghi ${c}/${id}`);
const ln = (qty, o) => ({ code: "AO-01", color: "Đen", qty, ...o });
// Các con số cần theo dõi, đọc từ chính app
const nums = (p) => p.run(async () => {
  await T.sl(500); __ev("RCOST=null"); const j = (c) => JSON.parse(__ev(`JSON.stringify(${c})`)), vo = j("voData()"), vt = j("vtData()");
  return { vo: vo.all, net: vt.net, diff: vt.diff, wip: vt.wip, tq: vt.tq, xuong: vt.xuong, fab: vt.fab, nvl: vt.nvl, kh: vt.kh, giu: j("MH") };
});
const seen = (p, code) => p.run(async (code) => { await T.until(() => __ev(code), 9000, code); }, code);
const minus = (a, b) => Object.fromEntries(["vo", "net", "diff", "wip", "tq", "xuong", "fab", "nvl"].map((k) => [k, a[k] - b[k]]));

tc("DK-01", "CR-006 B", "Cao", "100 cái đang ở xưởng may: giá trị đúng bằng vải và công đã làm", { given: "1,5 m vải 40.000, công cắt 5.000", steps: "Nhập 100 cái ở Xưởng May", expect: "65.000 một cái; Vốn ban đầu, Vốn thực tế cùng +6.500.000; vải, quỹ, nợ xưởng không đổi", seed: DB() }, async ({ s, p }) => {
  await seen(p, "!!BOM['AO-01']&&!!MATS.V1&&!!MU.m1"); const a = await nums(p);
  eq(await p.run(() => [window.kpOt.per("AO-01", "may"), window.kpOt.per("AO-01", "ht").v]), [{ v: 65000, ok: true }, 85000], "giá một cái");
  await save(s, 1, [SX(100, { per: 65000 })]); await seen(p, "MP.length===1&&OT.rows.length===1");
  const b = await nums(p); eq(minus(b, a), { vo: 6500000, net: 6500000, diff: 0, wip: 6500000, tq: 0, xuong: 0, fab: 0, nvl: 0 }, "chênh sau khi nhập");
  eq([b.giu.m1, await p.ev("mWage('m1')")], [{ "AO-01": { "Đen": 100 } }, 0], "xưởng giữ, tiền công");
  const v = await p.run(async () => { __ev("voView()"); await T.sl(100); const t = T.text("#sh"); __ev("viewMDoc(MP[0])"); await T.sl(100); const d = T.text("#sh"); __ev("close();mUnitView('m1')"); await T.sl(200); return { t, d, u: T.text("#uvx") }; });
  has(v.t, /Hàng đang sản xuất.{0,4}6\.500\.000/, "Vốn ban đầu"); has(v.d, "TỒN ĐẦU KỲ", "phiếu"); has(v.u, "Tồn đầu kỳ", "sổ xưởng"); yes(!/trả hàng/i.test(v.d), "phiếu ghi nhầm là trả hàng");
});
const FLOW = { t: { op: "move", stage: "may", from: "m1", lines: [ln(95, { to: "h1", wage: 20000 })], wage: 1900000, at: AT + 1e6 }, d: { op: "done", stage: "ht", from: "h1", lines: [ln(95, { to: "KHO", size: "S", wage: 3000 })], wage: 285000, moveId: "mv1", at: AT + 2e6 } };
const MVS = (q) => ({ mv1: move("in", [["Đen", "S", 95, 0, 88000]], { reason: "prod", at: AT + 2e6 }), x: move("out", [["Đen", "S", q, 200000, 88000]], { at: AT + 3e6 }) });
const cogs = (p) => p.run(async () => { await T.sl(300); __ev("RCOST=null"); return Math.round(__ev("MV.filter(m=>m.type==='out').map(m=>lcost(m.lines[0],m))")[0]); });
tc("DK-02", "CR-006 B", "Cao", "Hàng đầu kỳ ở xưởng làm xong, bán ra: giá vốn đủ vải và công", { given: "100 cái đầu kỳ ở Xưởng May", steps: "Trả 95 sang hoàn thiện, xuất kho 95, bán 10", expect: "Xưởng còn 5; giá vốn 88.000 một cái", seed: DB({ products: { "AO-01": prod("AO-01", { stock: { "Đen__S": 85 }, cost: 88000, costLock: true }) }, mprod: FLOW, moves: MVS(10) }) }, async ({ s, p }) => {
  await save(s, 2, [SX(100, { per: 65000 })]); await seen(p, "MP.length===3&&MV.length===2&&!!BOM['AO-01']&&OT.rows.length===1");
  eq(await cogs(p), 88000, "giá vốn"); eq((await nums(p)).giu.m1, { "AO-01": { "Đen": 5 } }, "xưởng còn");
  eq(await p.ev("JSON.stringify(f14Up('m1','AO-01','Đen'))"), "{}", "công bình quân không bị hàng đầu kỳ kéo thấp");
});
tc("DK-03", "CR-006 B", "Cao", "Chưa có giá: 0 đ, có giá lần đầu thì tự cập nhật, sau đó đứng yên", { given: "B07 chưa có giá, 10 cái ở kho chính", steps: "Lưu; điền giá vốn 50.000; đổi thành 70.000", expect: "+0, rồi +500.000, rồi không đổi", seed: DB({ products: { B07: prod("B07", { cost: 0 }) }, bom: {} }) }, async ({ s, p }) => {
  await seen(p, "!!P.B07"); const a = await nums(p); await save(s, 3, [{ k: "p", code: "B07", lines: [{ color: "Đen", size: "S", qty: 10 }] }]); await seen(p, "OT.rows.length===1");
  eq((await nums(p)).vo - a.vo, 0, "chưa có giá"); await put(s, "products", "B07", { ...s.all("products").B07, cost: 50000 });
  await seen(p, "+OT.rows[0].val===500000"); const b = await nums(p); eq([b.vo - a.vo, b.diff], [500000, a.diff], "có giá lần đầu");
  await put(s, "products", "B07", { ...s.all("products").B07, cost: 70000 }); await p.run(() => T.sl(5000)); eq((await nums(p)).vo - a.vo, 500000, "đổi giá lần sau");
});
tc("DK-04", "CR-006 B", "Cao", "Hàng ở xưởng đã chuyển, đã bán rồi mới có định mức", { given: "100 cái ở may, chưa định mức; đã xuất 95, bán 10", steps: "Lưu định mức thiếu giá NVL, rồi đủ giá", expect: "Thiếu giá thì vẫn 0 đ; đủ giá thì chênh lệch vốn giảm đúng bằng giá vốn 10 cái đã bán", seed: DB({ products: { "AO-01": prod("AO-01", { stock: { "Đen__S": 85 }, cost: 0 }) }, bom: {}, mats: { V1, N1: { code: "N1", name: "Cúc", unit: "cái", buyUnit: "cái", per: 1, price: 0, stock: 0, at: 1 } }, mprod: FLOW, moves: MVS(10) }) }, async ({ s, p }) => {
  await save(s, 4, [SX(100, { np: 1 })]); await seen(p, "MP.length===3&&MV.length===2&&!!MATS.N1&&OT.rows.length===1"); eq(await p.ev("+OT.rows[0].val"), 0, "chưa định mức");
  await put(s, "bom", "AO-01", { ...BOM, mats: [{ mat: "V1", qty: 1.5 }, { mat: "N1", qty: 2 }] }); await p.run(() => T.sl(5000)); eq(await p.ev("+OT.rows[0].val"), 0, "NVL chưa có giá");
  await put(s, "bom", "AO-01", BOM); await seen(p, "+OT.rows[0].val===6500000"); const b = await nums(p);
  eq([await cogs(p), b.wip, b.xuong], [88000, 5 * 65000, 2185000], "giá vốn đã bán, hàng còn ở xưởng, nợ công");
  eq(b.diff - b.tq - b.kh, -880000, "chênh lệch giảm đúng bằng giá vốn 10 cái đã bán"); // tiền bán (quỹ, khách nợ) tính riêng
});
tc("DK-05", "CR-006 B", "Cao", "NVL đầu kỳ 0 đ, lần mua đầu tiên quyết định giá", { given: "Chỉ 10 cuộn, chưa có giá", steps: "Mua 10 cuộn giá 30.000, rồi mua 20 cuộn giá 60.000", expect: "Giá 30.000, Vốn ban đầu +300.000; lần sau bình quân 45.000, Vốn ban đầu đứng yên", seed: DB({ mats: { V1, N1: { code: "N1", name: "Chỉ", unit: "cuộn", buyUnit: "cuộn", per: 1, price: 0, stock: 0, at: 1 } } }) }, async ({ s, p }) => {
  await save(s, 5, [{ k: "m", mat: "N1", qty: 10 }]); await seen(p, "OT.rows.length===1&&+MATS.N1.stock===10"); const a = await nums(p);
  await p.run(() => __ev("matStock({N1:10},{N1:300000})")); await seen(p, "+OT.rows[0].val===300000");
  const m = s.all("mats").N1; eq([m.price, m.stock], [30000, 20], "giá, tồn"); const b = await nums(p); eq([b.vo - a.vo, b.nvl - a.nvl], [300000, 600000], "vốn"); // mua chịu 300.000 nên chênh lệch không đổi
  await p.run(() => __ev("matStock({N1:20},{N1:1200000})")); await p.run(() => T.sl(3000)); eq([s.all("mats").N1.price, await p.ev("+OT.rows[0].val")], [45000, 300000], "lần mua sau vẫn bình quân");
});
tc("DK-05hang", "CR-006 B", "Cao", "Hàng thành phẩm đầu kỳ chưa có giá vốn, nhập mua lần đầu", { given: "10 cái đầu kỳ 0 đ", steps: "Nhập mua 10 cái giá 50.000", expect: "Giá vốn 50.000, không bị chia đôi", seed: DB({ products: { B07: prod("B07", { cost: 0 }) }, bom: {} }) }, async ({ s, p }) => {
  await save(s, 6, [{ k: "p", code: "B07", lines: [{ color: "Đen", size: "S", qty: 10 }] }]); await seen(p, "OT.rows.length===1&&P.B07.stock['Đen__S']===10");
  await p.run(() => __ev("stockApply({B07:{'Đen__S':10}},{B07:{dq:10,damt:500000}})")); eq(s.all("products").B07.cost, 50000, "giá vốn"); await seen(p, "+OT.rows[0].val===500000");
});
tc("DK-06", "CR-006 B", "Cao", "Không có hàng đầu kỳ ở xưởng: mọi số giữ nguyên", { given: "Dữ liệu sản xuất, bán hàng thường", steps: "So số của app sau khi vá với cách tính gốc", expect: "Giống hệt", seed: DB({ products: { "AO-01": prod("AO-01", { stock: { "Đen__S": 85 }, cost: 88000 }) }, mprod: { c: { op: "in", stage: "cat", from: "", lines: [ln(100, { to: "m1" })], wage: 0, at: AT }, ...FLOW }, moves: MVS(10) }) }, async ({ p }) => {
  await seen(p, "MP.length===3&&MV.length===2&&!!BOM['AO-01']"); const a = [await cogs(p), await nums(p)];
  yes(await p.run(() => { const src = __ev("rcBuild.toString()"), old = src.replace("+(d.op==='ot'?+l.ov||0:0)", ""); if (old === src) return false; __ev(`rcBuild=eval(${JSON.stringify("(" + old + ")")})`); return true; }), "không thấy chỗ vá");
  eq([await cogs(p), await nums(p)], a, "so với công thức gốc"); eq(a[0], 23000, "giá vốn theo tiền công thật (không có vải dùng)");
});
