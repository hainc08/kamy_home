// Sổ công nợ dạng bảng ở giao diện mới (CR-070): số trong bảng phải bằng số app đang tính, chỗ bấm cũ còn nguyên
import { tc, eq, has } from "./tc.mjs";
import { DB2 } from "./t-tongthe.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
const GD = { env: { KAMY_GD: "moi" }, gd: 1, ms: 60000 }, N = 864e5, B = { by: "demo-owner", byName: "Demo" };
const l = (color, qty, to, o) => ({ code: "AO-01", color, qty, to, ...o }), h = (size, qty, unit, color = "Đen") => ({ code: "AO-01", color, size, qty, unit, cost: 90000 });
const mp = (op, stage, from, lines, ngay, o = {}) => ({ op, stage, from, lines, nv: 1, at: Date.now() - ngay * N, ...B, ...o });
export const D = () => { const d = DB2(), t = (n) => Date.now() - n * N;
  d.mprod = { n1: mp("in", "may", "", [l("Đen", 60, "m1"), l("Trắng", 40, "m1")], 9), n2: mp("in", "may", "", [l("Đen", 50, "m1")], 6), t1: mp("move", "may", "m1", [l("Đen", 70, "g1", { wage: 20000 }), l("Trắng", 10, "g1", { wage: 22000 }), l("Đen", 2, "LOSS")], 3, { wage: 1620000 }) };
  d.mpay = { a: { unit: "m1", amount: 1300000, method: "cash", note: "đợt 1", at: t(2), ...B }, b: { unit: "m1", amount: 90000, method: "pen", kind: "pen", prod: "t1", note: "Đền 2 cái", lines: [{ code: "AO-01", qty: 2, per: 45000 }], at: t(1), ...B } };
  d.partners = { ...d.partners, k1: { ...d.partners.k1, nd: 100000, ndAt: t(20) } };
  d.moves = { ...d.moves, o: { type: "out", reason: "store", partner: "k1", lines: [h("S", 2, 230000), h("M", 1, 230000), h("S", 1, 250000, "Trắng")], at: t(5), ...B }, r: { type: "ret", partner: "k1", restock: true, lines: [h("S", 1, 230000)], at: t(3), ...B } };
  d.payments = { p: { partner: "k1", dir: "in", amount: 300000, method: "cash", move: "o", at: t(5), ...B }, q: { partner: "k1", dir: "in", amount: 50000, method: "transfer", note: "trả bớt", at: t(1), ...B } };
  d.matmv = { ...d.matmv, z: { type: "buy", supId: "v1", supplier: "NCC Chỉ", lines: [{ mat: "CHI", qty: 10, price: 20000 }], paid: 50000, method: "cash", at: t(2), ...B } }; d.msupay = { s: { sup: "v1", amount: 70000, method: "cash", at: t(1), ...B } };
  d.bmoves = { ...d.bmoves, y: { br: "b1", type: "out", partner: "k3", lines: [h("S", 1, 210000)], at: t(4), ...B } }; d.bpays = { x: { br: "b1", partner: "k3", dir: "in", amount: 60000, method: "cash", bmove: "", at: t(1), ...B } };
  return d; };
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded&&MP.length>=3&&MPY.length>=2&&PY.length>=2&&MSPAY.length>=1&&BPY.length>=1&&!!MU.m1"), 9000, "dữ liệu"));
const mo = (p, f) => p.run(async (f) => { __ev("close()"); __ev(f); await T.sl(400); }, f);
const bang = (p, s) => p.run((s) => T.qa(s + " .sotb tr").filter((r) => r.offsetParent).map((r) => [...r.cells].map((c) => c.innerText.replace(/\s+/g, " ").trim())), s);
const so = (s) => +String(s).replace(/[^\d−-]/g, "").replace("−", "-");
const gon = (p) => p.run(() => { const e = T.q("#sh"); return [document.documentElement.scrollWidth <= innerWidth, e.scrollWidth <= e.clientWidth + 1, T.qa("#sh .sotab button,#sh .somd").every((x) => x.getBoundingClientRect().height >= 44)]; });
for (const vp of ["pc", "phone"]) tc("SO-01" + (vp === "pc" ? "a" : "b"), "CR-070", "Cao", "Nhà gia công: mục Đang cầm và Tổng thể, bảng khớp số đang cầm và tiền công (" + vp + ")", { ...GD, vp, seed: D(), given: "Xưởng May nhận 100 rồi 50, trả 80, hỏng 2, đã trả 1.300.000, trừ đền 90.000", steps: "Mở nhà gia công; bấm Tổng thể công nợ; bấm một dòng", expect: "Mục đầu: còn cầm 68; mục sau: đã trả ở trên, chưa trả ở dưới, tổng 1.620.000; dòng mở phiếu" }, async ({ p }) => {
  await san(p); await mo(p, "mUnitView('m1')"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/so-xuong-cam-${vp}.png`);
  eq((await bang(p, "[data-sop=cam]")).map((r) => r.slice(1, 5)), [["Mã hàng", "SL nhận", "Đã trả", "Còn cầm"], ["AO-01 Đen 38", "50", "12", "38"], ["AO-01 Trắng 30", "40", "10", "30"], ["", "90", "22", "68"]], "đang cầm"); eq(await gon(p), [true, true, true], "vừa màn, đủ chạm");
  eq(await p.run(() => T.qa("#muv .somd span").map((x) => T.n(x))), ["Trừ đền hàng hỏng, thiếu", "Trả tiền công · Tiền mặt", "Trả 82 cái AO-01"], "biến động gần nhất");
  await p.run(async () => { await T.sel("#muv [data-sotab=tong]"); T.q("#muv .sotab").scrollIntoView(); await T.sl(100); }); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/so-xuong-tong-${vp}.png`); const R = await bang(p, "[data-sop=tong]"), i = R.findIndex((r) => /^Tổng$/.test(r[0]));
  eq(R.slice(1, i + 1).map((r) => (r.length < 3 ? r[0] : r.filter((_, k) => k !== 0 && k !== 3).join("|"))), ["Đã trả hàng (80 cái)", "AO-01 Đen 10|10|10|20.000|200.000 còn nợ 200.000", "AO-01 Đen 2|2|hỏng, thiếu 2|—|0", "AO-01 Đen 60|60|60|20.000|1.200.000 đã trả đủ", "AO-01 Trắng 10|10|10|22.000|220.000 còn nợ 30.000", "Chưa trả hàng (68 cái)", "AO-01 Đen 38|38|—||", "AO-01 Trắng 30|30|—||", "|150|80||1.620.000"], "bảng tổng");
  eq([R.findIndex((r) => /^Đã trả hàng/.test(r[0])) < R.findIndex((r) => /^Chưa trả hàng \(68/.test(r[0])), R.slice(0, i).flatMap((r) => (/còn nợ/.test(r[6] || "") ? [so(r[6].split("còn nợ")[1])] : [])).reduce((a, x) => a + x, 0)], [true, await p.ev("mOwe('m1')")], "thứ tự; phần còn nợ cộng lại bằng nợ app tính"); eq(await gon(p), [true, true, true], "vừa màn");
  has(await p.run(() => T.text("[data-sop=tong]")), /đợt 1.*1\.300\.000.*1\.390\.000.*Thừa, thiếu, hỏng/s, "lần trả tiền"); await p.run(async () => { await T.sel("#muv [data-sop=tong] tr[data-mdoc2=t1]"); await T.sl(300); }); eq(await p.run(() => !T.q("#muv") && /70/.test(T.text("#sh"))), true, "mở phiếu");
});
const CU = (p) => bang(p, "#sh");
for (const vp of ["pc", "phone"]) tc("SO-02" + (vp === "pc" ? "a" : "b"), "CR-070", "Cao", "Khách, nhà cung cấp hàng, NCC vải và NVL, khách chi nhánh: bảng có số nợ sau từng giao dịch (" + vp + ")", { ...GD, vp, seed: D(), given: "Mỗi người có mua, trả, thanh toán, khách một có nợ đầu kỳ", steps: "Mở từng người", expect: "Mới nhất trên cùng; Còn nợ dòng đầu bằng công nợ app tính; tổng thành tiền trừ đã trả cũng bằng số đó" }, async ({ p }) => {
  await san(p); const bad = [];
  for (const [n, f, no] of [["khách", "openPartner('k1')", "balance('k1')"], ["NCC hàng", "openPartner('n1')", "-balance('n1')"], ["NCC NVL", "supView('v1')", "supStat('v1').owe"], ["chi nhánh", "brPartner('b1','k3')", "brBal('b1','k3')"]]) {
    await mo(p, f); if (process.env.SHOT) { await p.run(() => T.q("#sh .sokh").scrollIntoView({ block: "center" })); await p.shot(`${process.env.SHOT}/so-${n.replace(/\W/g, "")}-${vp}.png`); } const R = await CU(p), v = await p.ev(no), c = R.at(-1), g = await gon(p);
    if (so(R[1]?.[7]) !== v) bad.push(`${n}: dòng đầu ${R[1]?.[7]}, app ${v}`); if (so(c[2]) - so(c[3]) !== v) bad.push(`${n}: tổng ${c}, app ${v}`); if (g.includes(false)) bad.push(`${n}: bố cục ${g}`);
  }
  eq(bad, [], "sai"); await mo(p, "openPartner('k1')"); const R = await CU(p);
  eq(R.slice(1).map((r) => r.slice(1).join("|")), [R[1].slice(1).join("|"), "Khách trả hàng|AO-01 Đen 1|1|230.000|−230.000||510.000", "Bán / Xuất|AO-01 Đen 3|3|230.000|940.000|300.000|740.000", "1|250.000", "Nợ đầu kỳ (trước khi dùng app)|100.000||100.000", "|810.000|350.000|"], "bảng khách");
  has(R[1].join("|"), /Khách trả tiền Chuyển khoản · trả bớt.*50\.000\|460\.000$/, "dòng trả tiền");
  await p.run(async () => { await T.sel("#sh .sotb [data-payid=q]"); await T.sl(250); }); eq(await p.run(() => !!T.q("#vp-a")), true, "mở lần trả"); await mo(p, "openPartner('k1','tien')"); eq((await CU(p)).length, 4, "mục tiền"); await mo(p, "openPartner('k1','hang')"); eq((await CU(p)).some((r) => /Khách trả tiền/.test(r.join())), false, "mục hàng");
  await mo(p, "brPartner('b1','k3')"); await p.run(async () => { await T.sel("#sh [data-bydel=x]"); await T.asks(2); await T.sl(500); }); eq(await p.ev("brBal('b1','k3')"), 210000, "xóa lần trả ở chi nhánh");
});
tc("SO-03", "CR-070", "Cao", "Nhân viên không có quyền tiền công xưởng: bảng nhà gia công không có tiền", { ...ON, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, raw: true, ms: 60000, given: "Nhân viên chỉ có quyền xem sản xuất", steps: "Mở nhà gia công, mục Tổng thể", expect: "Có mã, số lượng, ngày; không có đơn giá, tiền, lần trả tiền" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("m_view"), D()), p = await page({ cookie: nv }); await p.run(() => T.until(() => __ev("permReady&&loaded&&MP.length>=3&&!!MU.m1"), 9000, "dữ liệu"));
  await mo(p, "mUnitView('m1')"); await p.run(() => T.sel("#muv [data-sotab=tong]")); const t = await p.run(() => T.text("#muv")); eq([/1\.620\.000|20\.000|1\.300\.000|Đơn giá|trả tiền/i.test(t), /AO-01/.test(t)], [false, true], "không lộ tiền");
});

// ---------- sửa ngay trên bảng (CR-082) ----------
const moSuaBang = (p, u) => p.run(async (u) => { __ev("sheetDirty=false;close()"); __ev(`mUnitView('${u}')`); await T.sl(400); await T.sel("#muv [data-sotab=tong]"); await T.sel("#muv [data-ssmo]"); await T.until(() => T.q("[data-sosua]"), 6000, "bảng sửa"); await T.sl(150); }, u);
for (const vp of ["pc", "phone"]) tc("SO-07" + (vp === "pc" ? "a" : "b"), "CR-082", "Cao", "Nhà gia công: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng (" + vp + ")", { ...GD, vp, seed: D(), given: "Xưởng May trả Đen 70 × 20.000, Trắng 10 × 22.000, đã trả 1.300.000", steps: "Tổng thể công nợ › Sửa số lượng, đơn giá; mật mã; Đen 65 × 21.000, đã trả 1.200.000; Lưu", expect: "Tiền công 1.585.000, còn nợ 295.000; kho và các phiếu khác giữ nguyên" }, async ({ s, p }) => {
  await san(p); const kho = JSON.stringify(s.all("products")["AO-01"].stock), n1 = JSON.stringify(s.all("mprod").n1); await moSuaBang(p, "m1"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/so-sua-${vp}.png`);
  eq(await p.run(() => T.qa("[data-ss]").map((r) => [T.n(r.cells[1]), r.querySelector("[data-ssq]").value, r.querySelector("[data-ssg]").value])), [["AO-01Đen", "70", "20.000"], ["AO-01Trắng", "10", "22.000"]], "các dòng"); eq(await gon(p), [true, true, true], "vừa màn, đủ chạm");
  has(await p.run(async () => { const r = T.q('[data-ss="0"]'); T.set(r.querySelector("[data-ssq]"), 65); T.set(r.querySelector("[data-ssg]"), 21000); T.set(T.q("[data-ssa]"), 1200000); await T.sl(100); return T.text("[data-ssn]"); }), /Đổi 2 dòng\. Còn nợ 230\.000 → 295\.000/, "xem trước");
  await p.run(async () => { await T.sel("[data-ssok]"); await T.sl(1300); });
  eq([await p.ev("Math.round(mOwe('m1'))"), s.all("mprod").t1.wage, s.all("mpay").a.amount, JSON.stringify(s.all("products")["AO-01"].stock) === kho, JSON.stringify(s.all("mprod").n1) === n1], [295000, 1585000, 1200000, true, true], "nợ app tính, tiền công, đã trả, tồn, phiếu giao");
  has(await p.run(() => T.text("#muv [data-sop=tong]")), /1\.585\.000/, "bảng mở lại ở mục Tổng thể");
});
tc("SO-08", "CR-082", "Cao", "Hoàn thiện: sửa số nhập kho trên bảng không đổi tồn; xóa phiếu sau đó trừ đúng số đã vào kho", { ...GD, seed: (() => { const d = D(); d.mprod.k = mp("done", "ht", "h1", [{ ...l("Đen", 20, "KHO", { wage: 2000 }), size: "S" }], 2, { wage: 40000, moveId: "kk" }); d.mprod.w = mp("move", "giat", "g1", [l("Đen", 20, "h1", { wage: 4000 })], 2.5, { wage: 80000 }); d.moves.kk = { type: "in", reason: "prod", partner: "", restock: null, lines: [h("S", 20, 0)], at: Date.now() - 2 * N, ...B }; return d; })(), given: "Hoàn thiện nhập kho 20 cái", steps: "Sửa 20 thành 18 trên bảng; xóa phiếu nhập kho", expect: "Công 36.000, tồn như cũ, giá vốn không đổi; xóa phiếu thì kho trừ 20" }, async ({ s, p }) => {
  await san(p); const ton = () => +s.all("products")["AO-01"].stock["Đen__S"] || 0, gv = () => p.ev("(RCOST=null,Math.round(Object.values(rcBuild().imp.kk||{})[0]||0))"), t0 = ton(), g0 = await gv(); await moSuaBang(p, "h1");
  await p.run(async () => { T.set(T.q("[data-ssq]"), 18); await T.sel("[data-ssok]"); await T.sl(1300); }); eq([await p.ev("Math.round(mOwe('h1'))"), ton(), await gv()], [36000, t0, g0], "công, tồn, giá vốn");
  await p.run(async () => { __ev("sheetDirty=false;close()"); await T.openProd("k"); await T.click(/^Xóa/); await T.asks(2); await T.sl(1000); }); eq([!!s.all("mprod").k, ton()], [false, t0 - 20], "xóa phiếu");
});
tc("SO-09", "CR-082", "Cao", "Sửa trên bảng: máy khác vừa sửa thì không ghi đè; server luôn đòi mật mã", { ...GD, ...ON, seed: undefined, raw: true, given: "Đang mở bảng sửa", steps: "Gọi server không có vé; gửi số cũ sai", expect: "428; 409" }, async ({ s }) => {
  const { own } = await shop(s, null, D()), b = (o) => ({ unit: "m1", rows: [{ id: "t1", i: 0, code: "AO-01", color: "Đen", was: [70, 20000], qty: 65, gia: 20000, ...o }] });
  eq((await s.raw("/api/suaso", b(), own)).status, 428, "không vé"); eq((await s.raw("/api/suaso", b({ was: [71, 20000] }), own)).status, 409, "số cũ sai"); eq(s.all("mprod").t1.lines[0].qty, 70, "chưa đổi");
});

// ---------- sửa ngay trên bảng: khách, nhà cung cấp, khách chi nhánh (CR-082 mục 61, 63) ----------
const VAI = () => ({ type: "buy", supId: "v2", supplier: "NCC Vải", method: "cash", paid: 0, at: Date.now() - 2 * N, ...B, lines: [{ mat: "V1", qty: 100, price: 40000, bq: 100, bu: "m", bp: 40000 }], fab: { unit: "m", factor: 1, cny: 35000, rate: 1, cur: "vnd", vnd: 3500000, ship: 500000, kg: 0, kgp: 0, total: 4000000, rolls: 1, q: 100, cols: [{ color: "Đen", rolls: 1, q: 100, rl: [100], m: 100 }] } });
const DS = () => { const d = D(), t = (n) => Date.now() - n * N; d.mats.CHI.stock = 110; d.mats.V1.stock = 250; d.matmv.w = VAI();
  d.products["AO-01"].cost = 93333; d.moves.i = { type: "in", partner: "n1", lines: [{ ...h("S", 10, 100000), cost: 100000 }, { ...h("M", 5, 80000), cost: 80000 }], at: t(6), ...B };
  d.moves.pr = { type: "in", reason: "prod", partner: "n1", lines: [h("S", 1, 0)], at: t(7), ...B }; return d; };
const moBang = (p, f) => p.run(async (f) => { __ev("sheetDirty=false;close()"); __ev(f); await T.sl(400); await T.sel("#sh [data-ssmo]"); await T.until(() => T.q("[data-sosua]"), 6000, "bảng sửa"); await T.sl(150); }, f);
const dien = (p, L) => p.run(async (L) => { for (const [ngay, i, k, v] of L) { const e = ngay === "tra" ? T.qa("[data-ssa]")[i] : T.qa(`[data-ssp="${ngay}"] [data-${k}]`)[i]; if (!e) throw Error("không có ô " + [ngay, i, k]); T.set(e, v); } await T.sl(100); return T.text("[data-ssn]"); }, L);
const luu = (p) => p.run(async () => { await T.sel("[data-ssok]"); await T.sl(1800); return T.q("[data-sosua]") ? "còn mở" : ""; });
const ton = (s, k) => +s.all("products")["AO-01"].stock[k] || 0;
for (const vp of ["pc", "phone"]) tc("SO-10" + (vp === "pc" ? "a" : "b"), "CR-082", "Cao", "Khách: sửa số lượng, đơn giá, tiền đã trả ngay trên bảng, tồn và công nợ theo (" + vp + ")", { ...GD, vp, seed: DS(), given: "Khách một mua 940.000, trả hàng 230.000, đã trả 350.000, nợ 460.000", steps: "Mở khách › Sửa số lượng, đơn giá; đơn mua: Đen S 2 thành 1, giá 220.000, đã trả 350.000; lần trả riêng 50.000 thành 60.000; Lưu", expect: "Nợ 160.000, kho Đen S cộng 1; ngày đơn, đơn khác giữ nguyên" }, async ({ s, p }) => {
  await san(p); const a = ton(s, "Đen__S"), r0 = JSON.stringify(s.all("moves").r), at = s.all("moves").o.at; await moBang(p, "openPartner('k1')"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/so-khach-${vp}.png`);
  eq(await p.run(() => T.qa("[data-ssp]").map((b) => [T.qa("[data-ssq]", b).length || b.querySelectorAll("[data-ssq]").length, b.querySelector("[data-ssd]")?.value])), [[1, "0"], [3, "300.000"]], "các phiếu"); eq(await gon(p), [true, true, true], "vừa màn");
  has(await dien(p, [[1, 0, "ssq", 1], [1, 0, "ssg", 220000], [1, 0, "ssd", 350000], ["tra", 0, "", 60000]]), /Đổi 1 phiếu, 1 lần trả\. Còn nợ 460\.000 → 160\.000/, "xem trước"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/so-khach-doi-${vp}.png`); eq(await luu(p), "", "đã lưu");
  const o = s.all("moves").o; eq([await p.ev("balance('k1')"), ton(s, "Đen__S") - a, o.lines[0].qty, o.lines[0].unit, o.lines[0].cost, o.at === at, s.all("payments").q.amount, JSON.stringify(s.all("moves").r) === r0], [160000, 1, 1, 220000, 90000, true, 60000, true], "nợ, tồn, phiếu"); eq(s.list("payments").filter((y) => y.move === "o").map((y) => [y.amount, y.at === at]), [[350000, true]], "tiền trả kèm đơn");
  eq((await CU(p))[1].at(-1), "160.000", "bảng vẽ lại");
});
tc("SO-11", "CR-082", "Cao", "Nhà cung cấp hàng: sửa trên bảng thì tồn, giá vốn, nợ theo; số lượng 0 là bỏ dòng; phiếu từ sản xuất không sửa ở đây", { ...GD, seed: DS(), given: "Nhập S 10 × 100.000, M 5 × 80.000", steps: "S thành 12 × 110.000, M thành 0; Lưu", expect: "Nợ tăng 1.320.000 − 1.400.000, kho S +2, M −5, giá vốn đổi như sửa phiếu" }, async ({ s, p }) => {
  await san(p); const a = [ton(s, "Đen__S"), ton(s, "Đen__M"), await p.ev("balance('n1')")]; await moBang(p, "openPartner('n1')"); has(await p.run(() => T.text("[data-sosua]")), /Hàng từ khu sản xuất/, "phiếu sản xuất khóa");
  const i = await p.run(() => T.qa("[data-ssp]").findIndex((b) => b.querySelector("[data-ssg]")?.value === "100.000")); await dien(p, [[i, 0, "ssq", 12], [i, 0, "ssg", 110000], [i, 1, "ssq", 0]]); eq(await luu(p), "", "đã lưu");
  eq([ton(s, "Đen__S") - a[0], ton(s, "Đen__M") - a[1], await p.ev("balance('n1')") - a[2], s.all("moves").i.lines.map((l) => [l.size, l.qty, l.unit, l.cost])], [2, -5, 80000, [["S", 12, 110000, 110000]]], "tồn, nợ, phiếu"); eq(s.all("products")["AO-01"].cost !== 93333, true, "giá vốn tính lại");
});
tc("SO-12", "CR-082", "Cao", "NCC NVL và vải: sửa số lượng, đơn giá, tiền trả trên bảng; vải sửa đơn giá, số cây giữ nguyên", { ...GD, seed: DS(), given: "Chỉ 10 × 20.000 trả 50.000, trả riêng 70.000; vải 100 m × 35.000 + cước 500.000", steps: "Chỉ thành 8 × 25.000, trả riêng 60.000; vải 36.000", expect: "Tồn chỉ −2; nợ NCC Chỉ +10.000; phiếu vải 4.100.000, vẫn 100 m; giá bình quân tính lại" }, async ({ s, p }) => {
  await san(p); const n1 = await p.ev("supStat('v1').owe"); await moBang(p, "supView('v1')"); await dien(p, [[0, 0, "ssq", "8"], [0, 0, "ssg", 25000], ["tra", 0, "", 60000]]); eq(await luu(p), "", "đã lưu");
  eq([s.all("mats").CHI.stock, await p.ev("supStat('v1').owe") - n1, s.all("matmv").z.lines[0].price, s.all("matmv").z.paid, s.all("msupay").s.amount, s.all("mats").CHI.price], [108, 10000, 25000, 50000, 60000, 20370], "tồn, nợ, phiếu, giá bình quân");
  const n2 = await p.ev("supStat('v2').owe"); await moBang(p, "supView('v2')"); await dien(p, [[0, 0, "ssg", 36000]]); eq(await p.run(() => T.qa('[data-ssp="0"] [data-ssq]').length), 0, "vải không có ô số lượng"); eq(await luu(p), "", "đã lưu vải");
  const w = s.all("matmv").w; eq([w.fab.total, w.fab.vnd, w.fab.cny, w.lines[0].qty, w.lines[0].price, w.fab.cols, s.all("mats").V1.stock, await p.ev("supStat('v2').owe") - n2], [4100000, 3600000, 36000, 100, 41000, VAI().fab.cols, 250, 100000], "phiếu vải");
});
tc("SO-13", "CR-082", "Cao", "Khách chi nhánh: sửa trên bảng, tồn chi nhánh và nợ theo", { ...GD, seed: DS(), given: "Chi nhánh bán 1 × 210.000, khách trả riêng 60.000", steps: "Thành 2 × 200.000, đã trả 100.000, trả riêng 50.000", expect: "Nợ 250.000, tồn chi nhánh giảm 1" }, async ({ s, p }) => {
  await san(p); const t = () => p.ev("+((brStock('b1')['AO-01']||{})['Đen__S'])||0"), a = await t(); await moBang(p, "brPartner('b1','k3')"); await dien(p, [[0, 0, "ssq", 2], [0, 0, "ssg", 200000], [0, 0, "ssd", 100000], ["tra", 0, "", 50000]]);
  await p.run(async () => { await T.sel("[data-ssok]"); await T.sl(400); await T.asks(1); await T.sl(1500); }); eq([await p.ev("brBal('b1','k3')"), await t() - a, s.all("bmoves").y.lines.map((l) => [l.qty, l.unit])], [250000, -1, [[2, 200000]]], "nợ, tồn, phiếu"); eq(await p.ev("BS"), null, "không còn phiếu đang soạn");
});
tc("SO-14", "CR-082", "Cao", "Bảng sửa: máy khác vừa sửa đơn thì không ghi đè; Hủy thì về bảng cũ", { ...GD, seed: DS(), given: "Đang mở bảng sửa của khách", steps: "Đơn đổi ở máy khác rồi Lưu; mở lại, sửa rồi Hủy", expect: "Báo vừa đổi, số máy kia còn nguyên; Hủy không đổi gì" }, async ({ s, p }) => {
  await san(p); await moBang(p, "openPartner('k1')"); await dien(p, [[1, 0, "ssq", 1]]); await p.run(async () => { const m = __ev("MV.find(x=>x.id==='o')"); await __ev("db").doc("moves/o").update({ lines: m.lines.map((l, i) => (i ? l : { ...l, unit: 240000 })) }); await T.sl(500); });
  await p.run(async () => { if (!T.q("[data-sosua]")) throw Error("bảng sửa bị vẽ đè"); await T.sel("[data-ssok]"); await T.sl(900); }); eq([s.all("moves").o.lines[0].qty, s.all("moves").o.lines[0].unit], [2, 240000], "số máy kia"); has(await p.run(() => T.text("#toast")), /máy khác/, "báo");
  const k = JSON.stringify(s.all("moves")); await moBang(p, "openPartner('k1')"); await dien(p, [[1, 0, "ssq", 9]]); await p.run(async () => { await T.sel("[data-sshuy]"); await T.sl(200); }); eq([await p.run(() => !!T.q("#sh .sotb tfoot") && !T.q("[data-sosua]")), JSON.stringify(s.all("moves")) === k], [true, true], "hủy");
});
