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
