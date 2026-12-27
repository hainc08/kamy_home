// Tồn đầu kỳ đủ khu vực: hàng đang sản xuất, tạo mã ngay trong màn nhập (CR-006 B)
import { tc, eq, has, yes, base, prod, units, move } from "./tc.mjs";
import { ON, SALES, shop } from "./c-quyen.mjs";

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
  yes(await p.run(() => { const src = __ev("rcBuild1.toString()"), old = src.replace("+(d.op==='ot'?+l.ov||0:0)", ""); if (old === src) return false; __ev(`rcBuild1=eval(${JSON.stringify("(" + old + ")")})`); return true; }), "không thấy chỗ vá");
  eq([await cogs(p), await nums(p)], a, "so với công thức gốc"); eq(a[0], 23000, "giá vốn theo tiền công thật (không có vải dùng)");
});

/* ---------- màn nhập ---------- */
const UI = (o = {}) => DB({ products: { "AO-01": prod("AO-01", { cost: 88000, stock: { "Đen__S": 5 } }), B07: prod("B07", { cost: 0 }) }, branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } }, mats: { V1, NVL01: { code: "NVL01", name: "Cúc", unit: "cái", buyUnit: "cái", per: 1, price: 500, stock: 100, at: 1 } }, ...o });
// Mở màn, chuyển tab
const open = (p, tab) => p.run(async (tab) => { await T.until(() => __ev("!!P['AO-01']&&!!MU.m1&&!!MATS.V1&&!!BOM['AO-01']")); __ev("otView()"); await T.sl(100); if (tab) await T.sel(`#otw [data-ott="${tab}"]`); await T.sl(80); }, tab);
const luu = (p) => p.run(async () => { await T.sel("#otw [data-otsv]"); await T.until(() => document.querySelector("#ov2").classList.contains("on")); const t = T.n(document.querySelector("#sh2")); await T.sel("#sh2 [data-y]"); await T.toast(/Đã lưu tồn đầu kỳ/); await T.sl(200); return t; });
const tao = (p, o, k = "") => p.run(async (o, k) => { await T.sel(`#otw [data-kponew${k ? `="${k}"` : ""}]`); for (const [f, v] of Object.entries(o)) T.set(`#otw [data-kpof="${f}"]`, v); if (T.q("#otw [data-kpong=nvMay]")) T.set("#otw [data-kpong=nvMay]", true); await T.sl(60); const off = document.querySelector("#otw [data-kpoadd]").disabled; await T.sel("#otw [data-kpoadd]"); await T.sl(150); return { off, act: Object.keys(document.activeElement?.dataset || {}).join() }; }, o, k);

tc("DK-10", "CR-006 B", "Cao", "Tab Đang sản xuất: chọn công đoạn, xưởng, điền theo màu, lưu, xóa", { given: "Đã tắt công đoạn In thêu, có công đoạn tự tạo", steps: "Mở tab, chọn Nhà may, Xưởng May 2, AO-01 Đen 100; lưu; xóa dòng", expect: "Chỉ hiện công đoạn đang bật; Sẽ nhập 6.500.000 đ; xưởng giữ 100; xóa xong về 0", seed: UI({ settings: { stages: { list: [{ k: "dinh", name: "Đính đá", ic: "💎" }], order: ["cat", "may", "dinh", "giat", "ht"], off: ["theu"], links: [] } } }) }, async ({ s, p }) => {
  await open(p, "sx"); const st = await p.run(async () => { await T.until(() => /Đính đá/.test(T.text("#otw [data-kpostages]")), 5000, "công đoạn tự tạo").catch(() => __ev("otDraw()")); return T.qa("#otw [data-kpost]").map((x) => x.dataset.kpost); }); eq(st, ["cat", "may", "dinh", "giat", "ht"], "công đoạn");
  const r = await p.run(async () => { await T.sel('#otw [data-kpost="may"]'); await T.sel('#otw [data-kpou="m2"]'); await T.sel('#otw [data-otop="AO-01"]'); const e = T.q("#otw .kpogia"), v = T.n(e), pos = getComputedStyle(e).position; T.set('#otw [data-kposx="AO-01"][data-c="Đen"]', 100); await T.sl(60); return { v, pos, sum: T.text("#otsum") }; }); eq(r.pos, "static", "dòng giá trị che màn");
  has(r.v, "65.000 đ", "giá trị mỗi cái"); has(r.sum, /Sẽ nhập: 6\.500\.000.*đang sản xuất 100 cái/, "tổng"); has(await luu(p), "đang sản xuất 100 cái", "hộp xác nhận");
  const m = s.list("mprod"); eq([m.length, m[0].op, m[0].stage, m[0].lines], [1, "ot", "may", [{ code: "AO-01", color: "Đen", qty: 100, to: "m2", ov: 6500000 }]], "phiếu"); has(await p.run(() => T.text("#otw")), "Đang ở Xưởng May 2: AO-01 100 cái", "lịch sử");
  await p.run(async () => { await T.sel("#otw [data-otdel]"); if (await T.until(() => document.querySelector("#sh2 [data-y]") && document.querySelector("#ov2").classList.contains("on"), 4000)) await T.sel("#sh2 [data-y]"); await T.toast(/Đã xóa mục tồn đầu kỳ/); }); eq([s.list("mprod").length, s.all("settings").openstock.rows.length], [0, 0], "xóa");
});
tc("DK-11", "CR-006 B", "Cao", "Tạo mã hàng, vải, NVL, xưởng ngay trong màn; lưu một lần", { given: "Đang điền dở AO-01 ở kho chính", steps: "Tạo B05, điền; qua tab vải, NVL, sản xuất tạo thêm; lưu", expect: "Ô số lượng mở sẵn trên đầu; số đang điền còn nguyên; lưu một lần đủ tất cả", seed: UI() }, async ({ s, p }) => {
  await open(p, "p"); await p.run(async () => { await T.sel('#otw [data-otop="AO-01"]'); T.set('#otw [data-otp="AO-01"][data-k="Đen__S"]', 7); });
  const a = await tao(p, { code: "b05", name: "Áo mới", colors: "Đỏ, Xanh", sizes: "S, M", cost: 50000 }); eq(a, { off: false, act: "otp,k" }, "con trỏ ở ô số lượng"); eq(await p.run(() => [T.q("#otw .otp [data-otop]").dataset.otop, T.q('#otw [data-otp="AO-01"][data-k="Đen__S"]').value]), ["B05", "7"], "mã mới trên đầu, số cũ còn");
  await p.run(async () => { T.set('#otw [data-otp="B05"][data-k="Đỏ__S"]', 10); await T.sel('#otw [data-ott="f"]'); }); await tao(p, { code: "V05", name: "Vải thô", colors: "Kem", price: 30000 }); await p.run(async () => { T.set('#otw [data-otf="V05"][data-f="m"]', "20"); await T.sel('#otw [data-ott="m"]'); });
  await tao(p, { code: "NVL05", name: "Chỉ", unit: "cuộn" }); await p.run(async () => { T.set('#otw [data-otm="NVL05"]', "4"); await T.sel('#otw [data-ott="sx"]'); await T.sel('#otw [data-kpost="giat"]'); }); await tao(p, { name: "Giặt B", phone: "0909" }, "u");
  await p.run(async () => { await T.sel('#otw [data-otop="B05"]').catch(() => {}); if (!T.q('#otw [data-kposx="B05"]')) await T.sel('#otw [data-otop="B05"]'); T.set('#otw [data-kposx="B05"][data-c="Xanh"]', 3); await T.sl(50); });
  const t = await luu(p); has(t, "Tạo mới: B05, V05, NVL05, Giặt B", "hộp xác nhận"); has(t, "Chưa có giá, giá trị 0 đ: NVL05, B05", "mã chưa có giá");
  const P = s.all("products"), M = s.all("mats"), u = s.list("munits").find((x) => x.name === "Giặt B"); eq([P.B05.stock, P.B05.cost, P["AO-01"].stock["Đen__S"], M.V05.stock, M.V05.fab, M.NVL05.stock, M.NVL05.unit, u.stage], [{ "Đỏ__S": 10 }, 50000, 12, 20, true, 4, "cuộn", "giat"], "đã lưu"); eq(s.list("mprod").map((x) => x.lines[0].to), [u.id], "phiếu ở xưởng mới"); yes(!("kpn" in P.B05), "lưu nhầm trường tạm");
  eq(await p.run(() => __ev("Object.keys(P).sort().join()")), "AO-01,B05,B07", "app thấy mã mới");
});
tc("DK-12", "CR-006 B", "Cao", "Tạo mã rồi đóng, không lưu: không có gì được tạo", { given: "Màn đang mở", steps: "Tạo B06, đóng, mở lại", expect: "Kho không có B06; mở lại màn sạch", seed: UI() }, async ({ s, p }) => {
  await open(p, "p"); await tao(p, { code: "B06", colors: "Đen", sizes: "S" }); const r = await p.run(async () => { await T.sel("#otw .btn[data-x]"); const q = document.querySelector("#ov2").classList.contains("on") ? T.n(document.querySelector("#sh2")) : ""; await T.sel("#sh2 [data-y]"); await T.sl(100); const has = __ev("!!P.B06"); __ev("otView()"); await T.sl(80); return { q, has, t: T.text("#otw") }; });
  has(r.q, "chưa lưu sẽ mất", "câu hỏi"); eq([r.has, /B06/.test(r.t), !!s.all("products").B06], [false, false, false], "B06");
});
tc("DK-13", "CR-006 B", "Cao", "Gõ mã đã có: báo trùng, dùng mã đang có", { given: "Có AO-01, NVL01, Xưởng May", steps: "Tạo mã, gõ ao-01, bấm Dùng mã đang có; NVL gõ v1 (mã vải); xưởng gõ tên cũ", expect: "Báo và khóa nút; mở đúng mã; mã vải không cho dùng ở tab NVL", seed: UI() }, async ({ p }) => {
  await open(p, "p"); const f = (o) => p.run(async (o) => { for (const [k, v] of Object.entries(o)) T.set(`#otw [data-kpof="${k}"]`, v); await T.sl(50); return { m: T.text("#kpofe"), off: document.querySelector("#otw [data-kpoadd]").disabled, use: !!T.q("#kpofe [data-kpouse]") }; }, o);
  await p.run(() => T.sel("#otw [data-kponew]")); const a = await f({ code: " ao-01 ", colors: "Đen" }); has(a.m, "Mã AO-01 đã có (Hàng AO-01)", "báo"); eq([a.off, a.use], [true, true], "nút"); eq(await p.run(async () => { await T.sel("#kpofe [data-kpouse]"); await T.sl(100); return [...new Set(T.qa("#otw [data-otp]").map((x) => x.dataset.otp))]; }), ["AO-01"], "mở đúng mã");
  await p.run(async () => { await T.sel('#otw [data-ott="m"]'); await T.sel("#otw [data-kponew]"); }); const b = await f({ code: "v1" }); has(b.m, "Mã V1 đã có", "mã vải"); eq([b.off, b.use], [true, false], "NVL trùng mã vải"); await p.run(async () => { await T.sel("#otw [data-kpoff]"); await T.sel('#otw [data-ott="sx"]'); await T.sel('#otw [data-kpost="may"]'); await T.sel('#otw [data-kponew="u"]'); });
  const c = await f({ name: "xưởng  may 2" }); has(c.m, "Tên này đã có, thêm ký tự để phân biệt.", "tên xưởng"); yes(c.off, "nút thêm xưởng chưa khóa"); eq(await p.run(async () => { await T.sel("#kpofe [data-kpouse]"); return T.q("#otw [data-kpou].on").dataset.kpou; }), "m2", "dùng xưởng đang có");
});
tc("DK-14", "CR-006 B", "Cao", "Chưa có giá: báo rõ, vẫn lưu được; dòng 0 đ cũ cập nhật tay", { given: "B07 giá vốn 0; dòng NVL01 0 đ lưu từ trước", steps: "Mở B07; bấm Cập nhật theo giá hiện nay", expect: "Có câu báo; dòng cũ thành 5.000 đ một lần, hết nút", seed: UI({ settings: { openstock: { rows: [{ id: "otcu", k: "m", mat: "NVL01", qty: 10, price: 0, val: 0, at: AT, ed: AT }] } } }) }, async ({ s, p }) => {
  await open(p, "p"); has(await p.run(async () => { await T.until(() => __ev("OT.rows.length===1")); await T.sel('#otw [data-otop="B07"]'); return T.text("#otw .otg"); }), "Chưa có giá, giá trị tồn đầu kỳ của mã này sẽ là 0 đ", "câu báo");
  await p.run(async () => { await T.sel("#otw [data-kpoup]"); await T.sel("#sh2 [data-y]"); await T.toast(/Đã cập nhật giá trị/); }); const r = s.all("settings").openstock.rows[0]; eq([r.val, r.price, await p.run(() => T.qa("#otw [data-kpoup]").length)], [5000, 500, 0], "dòng cũ");
});
tc("DK-15", "CR-006 B", "Cao", "Không có quyền thì không thấy nút, tab", { ...ON, given: "Nhân viên có i_edit, s_in, không p_add, không m_edit", steps: "Mở màn", expect: "Không có nút tạo mã hàng, không có tab Đang sản xuất; vẫn tạo được NVL", raw: true }, async ({ s, page }) => {
  const n = await shop(s, { ...SALES, s_in: true, i_view: true, i_edit: true }, UI());
  const p = await page({ cookie: n.nv }); const r = await p.run(async () => { await T.until(() => __ev("!!P['AO-01']")); __ev("otView()"); await T.sl(150); const a = { tab: T.qa("#otw [data-ott]").map((x) => x.dataset.ott), p: T.qa("#otw [data-kponew]").length }; await T.sel('#otw [data-ott="m"]'); return { ...a, m: T.qa("#otw [data-kponew]").length }; }); eq([r.tab.includes("sx"), r.tab.includes("p"), r.p, r.m], [false, true, 0, 1], "nút và tab");
});
tc("DK-16", "CR-006 B", "Cao", "Mất mạng lúc lưu, bấm lại: tồn cộng một lần", { given: "AO-01 còn 5", steps: "Lưu 10 cái, server ghi xong nhưng trả lời bị rớt; bấm Lưu lại", expect: "Tồn 15, một dòng, một phiếu", seed: UI(), okErr: /./ }, async ({ s, p }) => {
  await open(p, "p"); await p.run(async () => { await T.sel('#otw [data-otop="AO-01"]'); T.set('#otw [data-otp="AO-01"][data-k="Đen__S"]', 10); const f = window.fetch; let n = 0; window.fetch = async (u, o) => { const r = await f(u, o); if (String(u) === "/api/openstock" && r.status === 200 && n++ === 0) throw new TypeError("mất mạng"); return r; }; await T.sel("#otw [data-otsv]"); await T.sel("#sh2 [data-y]"); await T.toast(/không bị cộng hai lần/); });
  eq(await p.run(() => T.q('#otw [data-otp="AO-01"][data-k="Đen__S"]').value), "10", "số còn nguyên"); await luu(p); eq([s.all("products")["AO-01"].stock["Đen__S"], s.all("settings").openstock.rows.length, s.list("moves").length], [15, 1, 1], "tồn, dòng, phiếu");
});
tc("DK-17", "CR-006 B", "Vừa", "Màn 360 px không tràn ngang ở cả năm mục", { given: "Tên xưởng, tên màu dài", steps: "Mở từng tab ở 360 px, mở form tạo", expect: "Không tràn ngang", seed: UI({ munits: { ...units.munits, m3: { stage: "may", name: "Xưởng may gia công Nguyễn Thị Phương Thảo Bình Chánh" } }, products: { "AO-01": prod("AO-01", { cost: 1, colors: ["Xanh rêu đậm phối trắng", "Đen", "Be", "Nâu đất"] }) } }) }, async ({ p }) => {
  await p.vp({ width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await open(p); const r = await p.run(async () => { const out = {}; for (const t of ["p", "b", "m", "f", "sx"]) { await T.sel(`#otw [data-ott="${t}"]`); const b = T.q("#otw [data-otop]"); if (b && !T.q("#otw .otz,#otw .kpog")) b.click(); const a = T.q("#otw [data-kponew]"); if (a) await T.sel("#otw [data-kponew]"); await T.sl(60); const s = document.querySelector("#sh"); out[t] = [s.scrollWidth - s.clientWidth, document.documentElement.scrollWidth - innerWidth].map((x) => Math.max(0, x)); const f = T.q("#otw [data-kpoff]"); if (f) await T.sel("#otw [data-kpoff]"); } return out; });
  eq(r, { p: [0, 0], b: [0, 0], m: [0, 0], f: [0, 0], sx: [0, 0] }, "tràn ngang");
});
tc("DK-18", "CR-006 B", "Cao", "Bớt mét vải đầu kỳ, NVL âm vẫn làm được như trước", { given: "Vải V1 đen 100 m đầu kỳ, NVL01 còn 100", steps: "Nhập −10 m, −5 cái", expect: "Vải còn 90, NVL 95, đúng cây bị trừ", seed: UI() }, async ({ s, p }) => {
  await save(s, 18, [{ k: "f", mat: "V1", cols: [{ color: "Đen", m: 100, n: 2 }] }]); await open(p, "f"); await p.run(async () => { await T.until(() => __ev("+MATS.V1.stock===100")); T.set('#otw [data-otf="V1"][data-f="m"]', "-10"); await T.sel('#otw [data-ott="m"]'); T.set('#otw [data-otm="NVL01"]', "-5"); }); await luu(p);
  const M = s.all("mats"), r = s.all("settings").openstock.rows; eq([M.V1.stock, M.NVL01.stock], [90, 95], "tồn"); eq(r.filter((x) => x.adj).map((x) => [x.k, x.val]).sort(), [["f", -400000], ["m", -2500]], "điều chỉnh"); eq(await p.run(async () => { await T.sl(200); return __ev("fabRolls('V1').map(x=>x.left).sort()"); }), [40, 50], "cây vải");
});
const N1 = (o = {}) => ({ N1: { code: "N1", name: "Chỉ", unit: "cuộn", buyUnit: "cuộn", per: 1, price: 0, stock: 0, at: 1, ...o } });
tc("DK-19", "CR-006 B", "Cao", "Gõ nhầm giá phiếu mua NVL đầu tiên: sửa hoặc xóa phiếu thì giá, Vốn ban đầu đúng lại", { lost: true, given: "10 cuộn đầu kỳ chưa có giá", steps: "Mua 10 cuộn 300.000, sửa phiếu thành 30.000, xóa phiếu", expect: "Sửa: giá 30.000, Vốn ban đầu +300.000; xóa: giá 0, về chờ giá", seed: DB({ mats: { V1, ...N1() } }) }, async ({ s, p }) => {
  await save(s, 19, [{ k: "m", mat: "N1", qty: 10 }]); await seen(p, "OT.rows.length===1&&+MATS.N1.stock===10&&INV_FULL"); const m = () => { const r = s.all("settings").openstock.rows[0]; return [s.all("mats").N1.price, s.all("mats").N1.stock, r.val, r.np || 0]; };
  await p.run(async () => { __ev("ask=async()=>true"); await __ev("(async()=>{const doc={type:'buy',lines:[{mat:'N1',qty:10,price:300000}],supId:'v9',supplier:'NCC',method:'debt',at:Date.now(),by:me};await db.doc('matmv/bb1').set(doc);MMV=[{...doc,id:'bb1'}];await matStock({N1:10},{N1:3000000})})()"); });
  await seen(p, "+OT.rows[0].val===3000000"); await p.run(() => T.sl(300)); eq(m(), [300000, 20, 3000000, 0], "giá gõ nhầm");
  await p.run(async () => { await __ev("(async()=>{const x=MMV.find(y=>y.id==='bb1');await matSaveEdit(x,[{mat:'N1',qty:10,price:30000}],{N1:10},{N1:300000},{type:'buy',method:'debt',supId:'v9',supplier:'NCC',at:x.at},{})})()"); await T.sl(3000); }); eq(m(), [30000, 20, 300000, 0], "sau khi sửa phiếu");
  const v = await nums(p); eq(v.nvl, 600000, "giá trị NVL");
  await p.run(async () => { await __ev("(async()=>{const x=MMV.find(y=>y.id==='bb1'),snap=JSON.parse(JSON.stringify(MATS)),before=MMV.slice();await matRev(x);await db.doc('matmv/bb1').delete();MMV=[];await matReprice(['N1'],before,MMV,snap)})()"); await T.sl(3000); }); eq(m(), [0, 10, 0, 1], "sau khi xóa phiếu");
});
tc("DK-20", "CR-006 B", "Cao", "Gõ nhầm giá phiếu nhập hàng đầu tiên: sửa hoặc hủy phiếu thì giá vốn, Vốn ban đầu đúng lại", { lost: true, given: "B07 có 10 cái đầu kỳ chưa có giá vốn", steps: "Nhập 10 cái 500.000, bán 5, sửa phiếu thành 50.000, hủy phiếu", expect: "Sửa: giá vốn 50.000, Vốn ban đầu +500.000; hủy: giá vốn 0, về chờ giá", seed: DB({ products: { B07: prod("B07", { cost: 0 }) }, bom: {} }) }, async ({ s, p }) => {
  await save(s, 20, [{ k: "p", code: "B07", lines: [{ color: "Đen", size: "S", qty: 10 }] }]); await seen(p, "OT.rows.length===1&&P.B07.stock['Đen__S']===10");
  const st = () => { const r = s.all("settings").openstock.rows[0], b = s.all("products").B07; return [b.cost, b.stock["Đen__S"], r.val, r.np || 0, s.all("moves")[r.mv].lines[0].cost]; };
  await p.run(() => __ev("ask=async()=>true;apply({type:'in',partner:'n1',note:'',paid:0},[{code:'B07',color:'Đen',size:'S',qty:10,unit:500000}])")); await seen(p, "+OT.rows[0].val===5000000"); eq(st(), [500000, 20, 5000000, 0, 500000], "giá gõ nhầm");
  await p.run(() => __ev("stockApply({B07:{'Đen__S':-5}})")); await seen(p, "P.B07.stock['Đen__S']===15");
  await p.run(async () => { await __ev("applyEdit({edit:MV.find(m=>m.id===LAST_MV),type:'in',partner:'n1',note:'',paid:0},[{code:'B07',color:'Đen',size:'S',qty:10,unit:50000}])"); await T.sl(3000); }); eq(st(), [50000, 15, 500000, 0, 50000], "sau khi sửa phiếu");
  await p.run(async () => { __ev("window.__b=document.createElement('button');__b.dataset.undo=LAST_MV"); await __ev("histClick(__b)"); await T.sl(3000); }); eq(st(), [0, 5, 0, 1, 0], "sau khi hủy phiếu");
});
tc("DK-21", "CR-006 B", "Cao", "Đổi quy đổi NVL khi tồn đầu kỳ chưa có giá", { given: "10 cuộn đầu kỳ chưa có giá", steps: "Sửa NVL: 1 cuộn = 5000 m, giá một cuộn 30.000", expect: "Vốn ban đầu +300.000, bằng giá trị tồn", seed: DB({ mats: { V1, ...N1() } }) }, async ({ s, p }) => {
  await save(s, 21, [{ k: "m", mat: "N1", qty: 10 }]); await seen(p, "OT.rows.length===1&&+MATS.N1.stock===10"); const a = await nums(p);
  await p.run(async () => { __ev("ask=async()=>true;matForm('N1')"); await T.sl(200); T.set("#imu", "cuộn"); T.set("#imbu", "m"); T.set("#imper", "5000"); T.set("#imp", "30000"); await T.sel("#sh [data-imok]"); }); await seen(p, "+OT.rows[0].val===300000");
  const b = await nums(p); eq([b.vo - a.vo, b.nvl - a.nvl, s.all("mats").N1.stock], [300000, 300000, 50000], "vốn, tồn");
});
tc("DK-22", "CR-006 B", "Vừa", "Tab Đang sản xuất: gõ số âm, số lẻ thì báo đỏ, không lưu, không hiểu thành số dương", { given: "Xưởng May 2, AO-01", steps: "Gõ Đen -5 rồi Lưu; gõ 1,5; gõ 1.000", expect: "-5 và 1,5 báo đỏ, không tính, không lưu; 1.000 là một nghìn", seed: UI() }, async ({ s, p }) => {
  await open(p, "sx"); await p.run(async () => { await T.sel('#otw [data-kpost="may"]'); await T.sel('#otw [data-kpou="m2"]'); await T.sel('#otw [data-otop="AO-01"]'); });
  const go = (v, luu) => p.run(async (v, luu) => { const o = () => T.q('#otw [data-kposx="AO-01"][data-c="Đen"]'); T.set(o(), v); await T.sl(60); const a = [o().getAttribute("aria-invalid"), T.text("#otsum")]; __ev("otDraw()"); await T.sl(60); a.push(o().value); if (luu) { T.toasts.length = 0; await T.sel("#otw [data-otsv]"); await T.sl(200); a.push(T.toasts.map((x) => x.s).join("|"), T.ov2()); } return a; }, v, luu);
  const a = await go("-5", true); eq([a[0], a[2], a[4]], ["true", "-5", false], "số âm"); has(a[3], /AO-01 Đen: .*-5/, "báo"); yes(!/đang sản xuất 5/.test(a[1]), a[1]);
  eq((await go("1,5"))[0], "true", "số lẻ"); const c = await go("1.000"); eq(c[0], null, "một nghìn"); has(c[1], /đang sản xuất 1000 cái/, "tổng"); eq(s.list("mprod").length, 0, "chưa ghi gì");
});
