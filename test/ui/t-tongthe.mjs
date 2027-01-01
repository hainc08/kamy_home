// Vòng đời doanh nghiệp (CR-024): đi qua giao diện thật, sau mỗi bước soi quỹ, kho, chi nhánh, đang sản xuất, NVL, vải, nợ các bên, doanh thu, giá vốn, lãi.
// Đẳng thức để soi: Vốn thực tế trừ vốn ban đầu phải bằng lãi ròng (lech = 0). Bước ghi null là bước ước giá hàng đang làm, chỉ soi ở số chốt cuối.
import { tc, eq, yes, base, prod, units } from "./tc.mjs";
const DB = () => ({ ...units, products: { "AO-01": prod("AO-01", { cost: 0 }), B02: prod("B02", { cost: 0, price: 180000 }) },
  partners: { ...base().partners, k3: { kind: "customer", name: "Khách Quận Một", phone: "0903", branch: "b1", createdAt: 4 } },
  branches: { b1: { name: "Cửa hàng Q1", createdAt: 1 } }, matskip: {},
  msup: { v1: { name: "NCC Chỉ", fab: false, createdAt: 1 }, v2: { name: "NCC Vải", fab: true, createdAt: 1 } },
  mats: { CHI: { code: "CHI", name: "Chỉ", unit: "cuộn", buyUnit: "cuộn", per: 1, price: 0, stock: 0, norm: 0, createdAt: 1 }, V1: { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, colors: ["Đen", "Trắng"], createdAt: 1 } },
  bom: { "AO-01": { mats: [{ mat: "V1", qty: 1.5 }, { mat: "CHI", qty: 0.5 }], wage: { cat: 5000, may: 20000, giat: 1000, ht: 3000 }, other: 0, lock: true } } });
const snap = (p) => p.run(async () => { await T.sl(500); return __ev(`(()=>{RCOST=null;const v=vtData(),i=invProfit(0,Date.now()+1e6),e=capSum(CAPS,'exp'),q=tqData(Date.now()+1e6);const n=Math.round(i.rev-i.cogs-i.loss-e);return {cash:q.cash,bank:q.bank,kho:v.kho,br:v.brT,wip:v.wip,nvl:v.nvl,fab:v.fab,kh:v.kh,nccH:v.nccH,nccM:v.nccM,xuong:v.xuong,vo:v.vo,diff:v.diff,rev:i.rev,cogs:Math.round(i.cogs),loss:Math.round(i.loss),exp:e,lai:n,lech:v.diff-n,ton:JSON.stringify(P['AO-01']?.stock),q1:JSON.stringify(brStock('b1')['AO-01']||{})}})()`); });
const mm = (p, kind, rows, sup, paid) => p.run(async (kind, rows, sup, paid) => { __ev(`matMove('${kind}')`); await T.sl(250); const R = (f) => [...document.querySelectorAll(`#sh [data-f="${f}"]`)]; for (let i = 0; i < rows.length; i++) { const [m, q, pr] = rows[i]; T.set(R("mat")[i], m); await T.sl(120); T.set(R("qty")[i], q); if (pr != null) T.set(R("price")[i], pr); await T.sl(60); } if (sup) T.set("#mmsup", sup); if (paid != null && T.q("#mmpaid")) T.set("#mmpaid", paid); await T.sel("#sh [data-mmok]"); await T.asks(3); await T.sl(400); }, kind, rows, sup, paid);
const cap = (p, k, a, m, paid = true) => p.run(async (k, a, m, paid) => { __ev(`capForm('${k}')`); await T.sl(250); if (T.q("#ica")) T.set("#ica", a); else T.set(T.qa("#exmw [data-exa]")[0], a); if (T.q(`#icm [data-m=${m}]`)) await T.sel(`#icm [data-m=${m}]`); if (k !== "cap" && paid) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(400); }, k, a, m, paid);
const sup = (p, id, a) => p.run(async (id, a) => { __ev(`supPay('${id}')`); await T.sl(200); T.set("#ipya", a); await T.sel("#sh [data-pyok]"); await T.asks(2); await T.sl(400); }, id, a);
const slip = (p, o) => p.run((o) => T.slip(o), o), pr = (p, o) => p.run((o) => T.prod(o), o), br = (p, o) => p.run((o) => T.br(o), o);
const LAM = (s, p) => [
  ["quỹ đầu 50+100tr", () => p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&!!MATS.V1&&!!MSUP.v2&&!!BRS.b1&&!!BOM['AO-01']&&!!MU.h1")); __ev("foForm()"); await T.sl(200); T.set("#foc", 50000000); T.set("#fob", 100000000); await T.sel("#sh [data-fosv]"); await T.sl(500); }), { cash: 50000000, bank: 100000000, vo: 150000000 }],
  ["góp vốn 20tr CK", () => cap(p, "cap", 20000000, "transfer"), { bank: 20000000, vo: 20000000 }],
  ["mua chỉ 100×20k nợ", () => mm(p, "buy", [["CHI", 100, 20000]], "v1"), { nvl: 2000000, nccM: 2000000 }],
  ["mua vải 150m×40k nợ", () => p.run(async () => { __ev("fabForm('')"); await T.sl(300); T.set("#fbc", "V1"); await T.sl(80); await T.sel('#sh [data-fu="m"]'); await T.sl(120); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); await T.sl(80); await T.roll([100, 50]); T.set("#fby", 40000); if (T.q("#fbr")) T.set("#fbr", 1); const e = T.q("#fbsup"); T.set(e, e.tagName === "SELECT" ? "v2" : "NCC Vải"); await T.sl(200); await T.sel("#sh [data-fbok]"); await T.asks(3); await T.sl(600); }), { fab: 6000000, nccM: 6000000 }],
  ["cắt 50", () => pr(p, { tab: "cat", op: "in", cells: { "Đen|CUT": 50 } }), { wip: 3000000, fab: -3000000 }],
  ["giao thêu 50", () => p.run(async () => { __ev("close()"); show("phieu"); setType("prod"); __ev("mReset()"); await T.sel('#prodw [data-mt="cat"]'); await T.sel('#prodw [data-mop="out"]'); await T.sl(150); if (T.q('#prodw [data-msrc="CUT"]')) await T.sel('#prodw [data-msrc="CUT"]'); await T.sl(150); if (!T.q('#prodw [data-mdst="t1"]')) throw new Error(T.text("#prodw").slice(0, 700)); await T.sel('#prodw [data-mdst="t1"]'); await T.sl(200); T.set(T.qa("#mlines input").find((x) => x.dataset.k === "AO-01|Đen|t1"), 50); await T.sel("#msave"); await T.asks(2, 250); T.set("#mnw", true); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(500); }), null],
  ["thêu xong giao may", () => pr(p, { tab: "theu", op: "out", src: "t1", dst: ["m1"], cells: { "Đen|m1": 50 } }), { wip: 500000, nvl: -500000 }], // NVL trừ lúc giao may (CR-068)
  ["may trả 48 hỏng 2 đền", () => pr(p, { tab: "may", op: "out", src: "m1", dst: ["g1"], cells: { "Đen|g1": 48, "Đen|LOSS": 2 }, rate: 20000, pen: true }), { wip: 810000, xuong: 810000 }],
  ["giặt trả 48", () => pr(p, { tab: "giat", op: "out", src: "g1", dst: ["h1"], cells: { "Đen|h1": 48 } }), null],
  ["hoàn thiện nhập kho 48", () => pr(p, { tab: "ht", op: "out", src: "h1", sizes: { "Đen|S": 24, "Đen|M": 24 } }), null],
  ["trả công may 500k", () => p.run(async () => { __ev("mUnitView('m1')"); await T.sel("#sh [data-mpay]"); T.set("#mwpa", 500000); await T.sel("#sh [data-m=cash]"); await T.sel("#sh [data-mpok]"); await T.asks(2); await T.sl(400); }), { cash: -500000, xuong: -500000 }],
  ["trả NCC chỉ 1tr", () => sup(p, "v1", 1000000), { cash: -1000000, nccM: -1000000 }],
  ["trả NCC vải 6tr", () => sup(p, "v2", 6000000), { cash: -6000000, nccM: -6000000 }],
];
const BAN = (s, p) => [
  ["mua hàng B02 10×110k trả 500k", () => slip(p, { type: "in", partner: "n1", code: "B02", cells: { "Đen|S": 10 }, unit: 110000, paid: 500000 }), { cash: -500000, kho: 1100000, nccH: 600000 }],
  ["trả NCC 2 cái B02", () => slip(p, { type: "rets", partner: "n1", code: "B02", cells: { "Đen|S": 2 }, unit: 110000, paid: 0 }), { kho: -220000, nccH: -220000 }],
  ["bán k1 10×200k trả đủ", () => slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 10 }, unit: 200000, paid: 2000000 }), { cash: 2000000, kho: -900000, rev: 2000000, cogs: 900000 }],
  ["bán k2 10×200k nợ", () => slip(p, { type: "out", partner: "k2", cells: { "Đen|M": 10 }, unit: 200000, paid: 0 }), { kho: -900000, kh: 2000000, rev: 2000000, cogs: 900000 }],
  ["k2 trả lại 2", () => slip(p, { type: "ret", partner: "k2", cells: { "Đen|M": 2 }, unit: 200000, paid: 0 }), { kho: 180000, kh: -400000, rev: -400000, cogs: -180000 }],
  ["k2 trả hàng hỏng 1 không nhập", () => slip(p, { type: "ret", partner: "k2", cells: { "Đen|M": 1 }, unit: 200000, paid: 0, restock: false }), { kh: -200000, rev: -200000 }],
  ["tặng 1", () => slip(p, { type: "out", reason: "other", cells: { "Đen|S": 1 }, note: "Tặng khách" }), { kho: -90000, loss: 90000 }],
  ["thu nợ k2 1tr", () => p.run(async () => { __ev("openPartner('k2')"); await T.sel("#sh [data-pay=in]"); T.set("#pf-a", 1000000); await T.sel("#sh [data-m=transfer]"); await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(400); }), { bank: 1000000, kh: -1000000 }],
  ["chuyển Q1 10 phí 30k", () => br(p, { type: "in", cells: { "Đen|S": 10 }, fee: 30000, xong: true }), { cash: -30000, kho: -900000, br: 900000, exp: 30000 }],
  ["Q1 bán lẻ 4×220k", () => br(p, { type: "out", cells: { "Đen|S": 4 }, price: 220000 }), { cash: 880000, br: -360000, rev: 880000, cogs: 360000 }],
  ["Q1 bán nợ k3 3×220k", () => br(p, { type: "out", cells: { "Đen|S": 3 }, price: 220000, partner: "k3" }), { br: -270000, kh: 660000, rev: 660000, cogs: 270000 }],
  ["Q1 k3 trả 1", () => br(p, { type: "ret", cells: { "Đen|S": 1 }, price: 220000, partner: "k3" }), { br: 90000, kh: -220000, rev: -220000, cogs: -90000 }],
  ["Q1 xuất hỏng 1", () => br(p, { type: "xout", cells: { "Đen|S": 1 }, note: "Rách" }), { br: -90000, loss: 90000 }],
  ["Q1 trả kho tốt 1", () => br(p, { type: "back", dest: "good", cells: { "Đen|S": 1 }, xong: true }), { kho: 90000, br: -90000 }],
  ["chi phí 2tr TM", () => cap(p, "exp", 2000000, "cash"), { cash: -2000000, exp: 2000000 }],
];
// Kho có sẵn hàng, chi nhánh có hàng, NVL có tồn: để kiểm tạo rồi hủy
const L = (code, size, qty, unit, cost) => ({ code, color: "Đen", size, qty, unit, cost }), AT = Date.now() - 864e5 * 2;
const DB2 = () => { const d = DB(); d.products["AO-01"] = prod("AO-01", { cost: 90000, stock: { "Đen__S": 30, "Đen__M": 20 } }); d.mats.CHI = { ...d.mats.CHI, price: 20000, stock: 100 }; d.mats.V1 = { ...d.mats.V1, price: 40000, stock: 150 };
  return { ...d, moves: { i: { type: "in", reason: "", partner: "n1", lines: [L("AO-01", "S", 40, 90000, 90000), L("AO-01", "M", 20, 90000, 90000)], by: "demo-owner", at: AT } }, bmoves: { x: { br: "b1", type: "in", partner: "", lines: [L("AO-01", "S", 10, 0, 90000)], by: "demo-owner", at: AT + 1e6 } },
    matmv: { a: { type: "buy", lines: [{ mat: "CHI", qty: 100, price: 20000 }], supId: "v1", supName: "NCC Chỉ", paid: 0, method: "cash", at: AT, by: "demo-owner" }, b: { type: "buy", lines: [{ mat: "V1", qty: 150, price: 40000 }], supId: "v2", supName: "NCC Vải", paid: 0, method: "cash", at: AT, by: "demo-owner" } }, mprod: { g: { op: "in", stage: "ht", from: "", lines: [{ code: "AO-01", color: "Đen", qty: 20, to: "h1" }], at: AT, by: "demo-owner" } } }; };
const newest = (s, c, f = () => true) => s.list(c).filter(f).sort((a, b) => b.at - a.at)[0]?.id;
const delOrd = (p, id) => p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); await T.asks(2); await T.sl(400); }, id);
const delProd = (p, id) => p.run(async (id) => { __ev("close()"); await T.openProd(id); await T.click(/^Xóa/); await T.asks(2); await T.sl(500); }, id);
const delCap = (p, id) => p.run(async (id) => { __ev(`invDoc('c','${id}')`); await T.sel("#sh [data-idel]"); await T.asks(1, 500); await T.sl(400); }, id);
const delMat = (p, id) => p.run(async (id) => { __ev(`invDoc('m','${id}')`); await T.sl(200); const b = T.q("#sh [data-idel]"); if (!b) throw new Error(T.text("#sh").slice(0, 300)); b.click(); await T.asks(2, 500); await T.sl(500); }, id);
const brd = (s) => (p) => p.run((i) => T.brAct(i, "del"), newest(s, "bmoves"));
const BACK = (s) => [
  ["bán có thu tiền", (p) => slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 5 }, unit: 200000, paid: 300000 }), (p) => delOrd(p, newest(s, "moves")), "huy"],
  ["nhập có trả tiền", (p) => slip(p, { type: "in", partner: "n1", cells: { "Đen|S": 5 }, unit: 120000, paid: 300000 }), (p) => delOrd(p, newest(s, "moves")), "huy"],
  ["khách trả", (p) => slip(p, { type: "ret", partner: "k1", cells: { "Đen|S": 2 }, unit: 200000, paid: 100000 }), (p) => delOrd(p, newest(s, "moves")), "huy"],
  ["trả NCC", (p) => slip(p, { type: "rets", partner: "n1", cells: { "Đen|S": 2 }, unit: 90000, paid: 0 }), (p) => delOrd(p, newest(s, "moves")), "huy"],
  ["xuất khác", (p) => slip(p, { type: "out", reason: "other", cells: { "Đen|S": 2 }, note: "Hỏng" }), (p) => delOrd(p, newest(s, "moves")), "huy"],
  ["báo cắt", (p) => pr(p, { tab: "cat", op: "in", cells: { "Đen|CUT": 30 } }), (p) => delProd(p, newest(s, "mprod")), "xoa"],
  ["hoàn thiện về kho", (p) => pr(p, { tab: "ht", op: "out", src: "h1", sizes: { "Đen|S": 6, "Đen|M": 4 } }), (p) => delProd(p, newest(s, "mprod")), ""],
  ["chi phí", (p) => cap(p, "exp", 500000, "cash"), (p) => delCap(p, newest(s, "capital")), "xoa"],
  ["mua NVL có trả", (p) => mm(p, "buy", [["CHI", 50, 32000]], "v1"), (p) => delMat(p, newest(s, "matmv")), "xoa"],
];
const BACK2 = (s) => [
  ["Q1 bán lẻ", (p) => br(p, { type: "out", cells: { "Đen|S": 3 }, price: 200000 }), brd(s), "xoa"],
  ["Q1 bán nợ", (p) => br(p, { type: "out", cells: { "Đen|S": 3 }, price: 200000, partner: "k3", paid: 100000 }), brd(s), "xoa"],
  ["Q1 khách trả", (p) => br(p, { type: "ret", cells: { "Đen|S": 1 }, price: 200000, partner: "k3" }), brd(s), "xoa"],
  ["Q1 nhập khác", (p) => br(p, { type: "xin", cells: { "Đen|S": 2 }, note: "Tìm thấy" }), brd(s), "xoa"],
  ["Q1 xuất khác", (p) => br(p, { type: "xout", cells: { "Đen|S": 2 }, note: "Rách" }), brd(s), "xoa"],
  ["Q1 gửi xưởng", (p) => br(p, { type: "wsh", cells: { "Đen|S": 2 }, unit: "h1" }), brd(s), "xoa"],
];
const NUM = ["cash", "bank", "kho", "br", "wip", "nvl", "fab", "kh", "nccH", "nccM", "xuong", "vo", "rev", "cogs", "loss", "exp"];
const walk = async (p, S, lech) => {
  let a = await snap(p);
  for (const [n, f, want] of S) {
    await f(); const b = await snap(p); if (want) { eq(Object.fromEntries(NUM.filter((k) => b[k] !== a[k]).map((k) => [k, b[k] - a[k]])), Object.fromEntries(NUM.filter((k) => want[k]).map((k) => [k, want[k]])), n); if (lech) eq(b.lech - a.lech, 0, n + ": Vốn thực tế lệch với lãi"); }
    a = b;
  }
  return a;
};
const FULL = (p) => p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MATS.V1&&!!MSUP.v2&&!!BRS.b1&&!!MU.h1&&MV.length===1&&BM.length===1&&MMV.length===2"), 8000, "dữ liệu"));
tc("TT-01", "Yêu cầu 20, CR-024", "Cao", "Vòng đời xưởng: vốn, mua vải và NVL, cắt, thêu, may, giặt, hoàn thiện, trả nợ", { given: "Shop mới, chưa có gì ngoài danh mục và định mức", steps: "Tồn quỹ đầu kỳ 150 triệu, góp 20 triệu; mua chỉ, vải ghi nợ; cắt 50; thêu, may (hỏng 2, đền), giặt, hoàn thiện nhập kho 48; trả công, trả NCC", expect: "Sau từng bước quỹ, tồn, nợ đổi đúng số; cuối: quỹ 162,5 triệu, 48 cái giá 90.000, nợ NCC 1.000.000, nợ xưởng 310.000", seed: DB(), ms: 120000 }, async ({ s, p }) => {
  const z = await walk(p, LAM(s, p)); eq([z.cash + z.bank, z.kho, z.wip, z.nvl, z.fab, z.nccM, z.xuong, z.ton], [162500000, 4320000, 0, 1500000, 3000000, 1000000, 310000, JSON.stringify({ "Đen__S": 24, "Đen__M": 24 })], "quỹ, kho, đang làm, NVL, vải, nợ NCC, nợ xưởng, tồn");
});
tc("TT-02", "Yêu cầu 20, CR-024", "Cao", "Vòng đời bán hàng: nhập, trả NCC, bán, khách trả, tặng, chi nhánh, chi phí", { given: "Kho có 40 cái, Q1 có 10 cái, giá vốn 90.000", steps: "Mua hàng trả một phần, trả lại NCC, bán trả đủ, bán nợ, khách trả tốt và hỏng, tặng, thu nợ, chuyển Q1 có phí, Q1 bán lẻ, bán nợ, khách trả, xuất hỏng, trả kho, chi phí", expect: "Sau từng bước mọi số đổi đúng; Vốn thực tế luôn khớp lãi ròng từng đồng", seed: DB2(), ms: 150000 }, async ({ s, p }) => { await FULL(p); await walk(p, BAN(s, p), true); });
const diff = (a, b) => Object.fromEntries(Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => [k, [a[k], b[k]]]));
for (const [id, F, ten, viec] of [["TT-03", BACK, "Kho tổng, xưởng, tiền", "bán, nhập, khách trả, trả NCC, xuất khác, báo cắt, hoàn thiện, chi phí, mua NVL"], ["TT-04", BACK2, "Chi nhánh", "bán lẻ, bán nợ, khách trả, nhập khác, xuất khác, gửi lại xưởng"]])
  tc(id, "Yêu cầu 20, CR-024", "Cao", ten + ": tạo rồi hủy thì mọi số về như cũ, khôi phục thì về như lúc tạo", { given: "Có sẵn hàng, vải, NVL, nợ NCC", steps: "Lần lượt " + viec + ": tạo, hủy hoặc xóa, khôi phục", expect: "Quỹ, tồn, nợ, vốn, doanh thu, giá vốn, lãi trở lại đúng từng đồng; kết sổ khớp tồn quỹ", seed: DB2(), ms: 180000 }, async ({ s, p }) => {
    await FULL(p); const bad = [];
    for (const [n, mk, rm, tab] of F(s)) { const a = await snap(p); await mk(p); const b = await snap(p); if (!Object.keys(diff(a, b)).length) bad.push(n + ": tạo mà không số nào đổi"); await rm(p); const c = diff(a, await snap(p)); if (Object.keys(c).length) bad.push(n + ", sau hủy: " + JSON.stringify(c)); if (tab) { await p.run((x) => T.restore(x), tab); const d = diff(b, await snap(p)); if (Object.keys(d).length) bad.push(n + ", sau khôi phục: " + JSON.stringify(d)); } }
    eq(bad, [], "số lệch"); const r = await p.ev("(()=>{const f=new Date().setHours(0,0,0,0),k=ksData(f,Date.now()+1e6),q=tqData(Date.now()+1e6),o=tqData(f-1),S=x=>x.cash+x.transfer;return [S(k.cin)-S(k.cout)+(k.br?k.br.cin-k.br.cout:0),q.all-o.all]})()"); eq(r[0], r[1], "kết sổ hôm nay so với tồn quỹ");
  });
// CR-024 mục 1–3 (khách chốt 22/12/2026): giá vốn đi theo hàng chi nhánh gửi lại xưởng; hàng hỏng chi nhánh giữ giá vốn chờ thanh lý; tiền thanh lý vào quỹ
// DB4: 20 cái đang ở Hoàn Thiện A, giá vốn lô 96.000 một cái, bằng giá ước theo định mức ở hoàn thiện (để Vốn thực tế soi được lệch 0)
const DB4 = () => { const d = DB2(); d.mprod.g.wage = 1920000; return d; };
const LOSS1 = { op: "out", stage: "ht", from: "h1", lines: [{ code: "AO-01", color: "Đen", qty: 1, to: "LOSS" }], at: AT + 2e6, by: "demo-owner" };
const DB3 = (pen) => { const d = DB4(); d.mprod.l = LOSS1; if (pen) d.mpay = { y: { unit: "h1", amount: pen, method: "pen", kind: "pen", prod: "l", lines: [], at: AT + 2e6, by: "demo-owner" } }; return d; };
const xs = (p) => p.ev("(()=>{RCOST=null;const v=vtData(),f=new Date().setHours(0,0,0,0),k=ksData(f,Date.now()+1e6);return {dmg:Math.round(v.dmg||0),cho:Object.values(dmgPool()).reduce((a,q)=>a+Math.max(0,q),0),ksIn:k.cin.cash+k.cin.transfer}})()");
const dt = (p) => p.ev("tqDetail(Date.now()+1e6).reduce((a,r)=>a+r.cash,0)");
const tl = (p, k, q, price) => p.run(async (k, q, price) => { __ev("close()"); __ev("tlView()"); await T.sl(300); const i = T.q(`#sh [data-tlq="${k}"]`); if (!i) throw new Error(T.text("#sh").slice(0, 400)); T.set(i, q); T.set(T.q(`#sh [data-tlp="${k}"]`), price); await T.sl(100); await T.sel("#sh [data-tlsell]"); await T.asks(2); await T.sl(500); }, k, q, price);
tc("TT-05", "CR-024 mục 1", "Cao", "Hàng chi nhánh gửi lại xưởng về kho mang theo giá vốn, cộng tiền công", { given: "Q1 có 10 cái giá vốn 90.000, xưởng hoàn thiện chưa giữ hàng nào", steps: "Q1 gửi 4 cái cho Hoàn Thiện A; xưởng hoàn thiện xong nhập kho 4 cái", expect: "Giá vốn mỗi cái nhập kho = 90.000 + tiền công hoàn thiện; Vốn thực tế cuối bằng lúc đầu, lãi không đổi", seed: (() => { const d = DB2(); d.mprod = {}; return d; })(), ms: 90000 }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!BRS.b1&&!!MU.h1&&BM.length===1"), 8000, "dữ liệu"));
  const a = await snap(p); await br(p, { type: "wsh", cells: { "Đen|S": 4 }, unit: "h1" }); await pr(p, { tab: "ht", op: "out", src: "h1", sizes: { "Đen|S": 4 } }); const b = await snap(p);
  eq([b.br - a.br, b.kho - a.kho - (b.xuong - a.xuong), b.lai - a.lai, b.lech - a.lech], [-360000, 360000, 0, 0], "chi nhánh, kho trừ tiền công, lãi, lệch");
});
tc("TT-06", "CR-024 mục 2, 3", "Cao", "Chi nhánh trả hàng hỏng: giữ giá vốn chờ thanh lý; bán thanh lý tiền vào quỹ, lãi lỗ = tiền bán − giá vốn", { given: "Q1 có 10 cái giá vốn 90.000", steps: "Q1 trả 2 cái hỏng về mục hàng hỏng; bán thanh lý 2 cái × 30.000 tiền mặt", expect: "Lúc trả: lãi, Vốn thực tế không đổi, hàng hỏng chờ thanh lý +2 giá trị 180.000. Lúc bán: tiền mặt và Kết sổ +60.000, lãi −120.000, lệch 0", seed: DB2(), ms: 90000 }, async ({ s, p }) => {
  await FULL(p); const a = await snap(p), ax = await xs(p);
  await br(p, { type: "back", dest: "dmg", cells: { "Đen|S": 2 }, xong: true }); const b = await snap(p), bx = await xs(p);
  eq([b.br - a.br, b.kho - a.kho, b.lai - a.lai, b.lech - a.lech, bx.dmg - ax.dmg, bx.cho - ax.cho], [-180000, 0, 0, 0, 180000, 2], "sau khi trả hỏng: chi nhánh, kho, lãi, lệch, giá trị hàng hỏng, số chờ thanh lý");
  await tl(p, "AO-01|Đen", 2, 30000); const c = await snap(p), cx = await xs(p);
  eq([c.cash - b.cash, cx.ksIn - bx.ksIn, c.lai - b.lai, c.lech - b.lech, cx.dmg - bx.dmg, cx.cho - bx.cho], [60000, 60000, -120000, 0, -180000, -2], "sau bán thanh lý: quỹ, kết sổ, lãi, lệch, giá trị hàng hỏng, số chờ");
  const tab = await p.run(async () => { show("baocao"); await T.sl(250); T.qa("#v-baocao [data-rg=rp]").find((x) => x.dataset.d === "1").click(); await T.sl(400); const d = [...document.querySelectorAll("#rkp div")].find((x) => !x.querySelector("div") && /(lợi nhuận|Lãi kho tổng) sau hao hụt/i.test(x.textContent)); if (!d) return T.n(document.querySelector("#rkp")); const t = d ? d.querySelector("b").textContent : ""; return (/[-−]/.test(t) ? -1 : 1) * +t.replace(/\D/g, ""); });
  eq(tab, -120000, "tab Báo cáo hôm nay: lợi nhuận sau hao hụt");
});
tc("TT-07", "CR-024 mục 2, câu 1 22/12", "Cao", "Hàng hỏng ở hoàn thiện bán thanh lý: tiền vào quỹ, lãi = tiền bán − giá vốn hàng hỏng", { given: "Hoàn thiện đã báo hỏng 1 cái giá vốn 96.000, đang chờ thanh lý", steps: "Bán thanh lý 1 cái × 20.000", expect: "Tiền mặt và Kết sổ +20.000, lãi −76.000, hàng hỏng chờ thanh lý −96.000, lệch 0", seed: DB3(), ms: 60000 }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===2"), 8000, "dữ liệu"));
  const a = await snap(p), ax = await xs(p), d0 = await dt(p); await tl(p, "AO-01|Đen", 1, 20000); const b = await snap(p), bx = await xs(p);
  eq([b.cash - a.cash, bx.ksIn - ax.ksIn, b.lai - a.lai, b.lech - a.lech, bx.cho - ax.cho, bx.dmg - ax.dmg], [20000, 20000, -76000, 0, -1, -96000], "quỹ, kết sổ, lãi, lệch, số chờ, giá trị hàng hỏng");
  eq(await dt(p) - d0, 20000, "dòng chi tiết Tồn quỹ cộng thêm tiền thanh lý");
});
tc("TT-09", "CR-024 câu 1 22/12", "Cao", "Báo hỏng ở hoàn thiện: chưa tính lỗ, hàng hỏng giữ giá vốn chờ thanh lý", { given: "Hoàn Thiện A giữ 20 cái, mỗi cái giá vốn 96.000", steps: "Hoàn thiện báo hỏng 1 cái (không trừ đền)", expect: "Lãi không đổi; hàng hỏng chờ thanh lý +1, giá trị +96.000; lệch 0", seed: DB4(), ms: 60000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===1"), 8000, "dữ liệu"));
  const a = await snap(p), ax = await xs(p); await pr(p, { tab: "ht", op: "out", src: "h1", sizes: { "Đen|LOSS": 1 }, pen: false }); const b = await snap(p), bx = await xs(p);
  eq([b.lai - a.lai, b.loss - a.loss, b.lech - a.lech, bx.cho - ax.cho, bx.dmg - ax.dmg], [0, 0, 0, 1, 96000], "lãi, hao hụt, lệch, số chờ, giá trị hàng hỏng");
});
tc("TT-10", "CR-024 câu 1 22/12", "Cao", "Hàng hỏng ở hoàn thiện có xưởng đền: giá vốn chờ thanh lý trừ tiền đền, không âm", { given: "Báo hỏng 1 cái giá vốn 96.000; lần một xưởng đền 40.000, lần hai đền 150.000", steps: "Mở Vốn thực tế", expect: "Hàng hỏng chờ thanh lý: 56.000 khi đền 40.000; 0 khi đền 150.000; hao hụt sản xuất 0 cả hai lần", seed: DB3(40000), ms: 60000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===2&&MPY.length===1"), 8000, "dữ liệu"));
  const pl = () => p.ev("Math.round(f14ProdLoss(0,Date.now()+1e6).prod)");
  eq([await p.ev("penPer('AO-01','ht')"), (await xs(p)).dmg, await pl()], [96000, 56000, 0], "giá ước; đền 40.000: giá trị hàng hỏng, hao hụt sản xuất");
  await p.ev("(MPY[0].amount=150000,RCOST=null,1)"); // chỉ đổi trong bộ nhớ trình duyệt để tính lại
  eq([(await xs(p)).dmg, await pl()], [0, 0], "đền 150.000: giá trị hàng hỏng, hao hụt sản xuất");
});
// CR-018: đối chiếu lúc nhập kho. Vốn thực tế trừ vốn đầu vẫn khớp lãi ròng khi ghi mất, đền, tìm thấy lại
const noX = (p) => p.ev("Object.keys(MU).reduce((a,u)=>a+Math.round(mOwe(u)),0)"); // cộng cả phần xưởng còn nợ shop
const dc = (p, sizes, o) => p.run(async (sizes, o) => { T.prod({ tab: "ht", op: "out", src: "h1", sizes }).catch(() => {}); await T.until(() => T.q("#sh [data-mxskip]") || T.q("#kpdc"), 12000, "bảng"); if (T.q("#sh [data-mxskip]")) { await T.sel("#sh [data-mxskip]"); await T.until(() => T.q("#kpdc"), 6000, "bảng"); } await T.sl(300); for (const [k, v] of Object.entries(o)) T.set(T.qa("#kpdc [data-dq]").find((x) => x.dataset.dq === k), v); await T.sl(150); await T.sel("#sh [data-dcsave]"); await T.sl(900); if (T.ov2()) T.q("#sh2 [data-n]")?.click(); }, sizes, o);
tc("TT-13", "CR-018 C1, B5", "Cao", "Đối chiếu: hàng mất shop chịu là lỗ ngay, hàng hỏng có người đền thì giá vốn chờ thanh lý trừ tiền đền", { given: "Hoàn Thiện A giữ 20 cái, mỗi cái giá vốn 96.000", steps: "Báo thiếu 2: một cái mất shop chịu, một cái hỏng hoàn thiện chịu", expect: "Lãi −96.000, nợ xưởng −96.000, chờ thanh lý +1 giá trị 0, lệch 0", seed: DB4(), ms: 60000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===1"), 8000, "dữ liệu")); const a = await snap(p), ax = await xs(p), n = await noX(p);
  await dc(p, { "Đen|LOSS": 2 }, { "0|shop|mat": 1, "0|h1|hong": 1 }); const b = await snap(p), bx = await xs(p);
  eq([b.lai - a.lai, (await noX(p)) - n, bx.cho - ax.cho, bx.dmg - ax.dmg, b.lech - a.lech], [-96000, -96000, 1, 0, 0], "lãi, nợ xưởng, chờ thanh lý, giá trị, lệch");
});
tc("TT-14", "CR-018 D2", "Cao", "Đối chiếu: tìm thấy hàng đã đền, hoàn tiền thì giá vốn hàng tìm thấy bằng tiền hoàn, lãi không đổi", { given: "Nhà may làm mất 2 cái đã đền 100.000; hoàn thiện giữ 20 cái giá vốn 96.000", steps: "Nhập kho 22, thừa 2 bù cho nhà may, không tính công", expect: "Nợ nhà may +100.000, giá trị kho + hàng đang làm +100.000, lãi không đổi, lệch 0", seed: (() => { const d = DB4(), l = (to) => [{ code: "AO-01", color: "Đen", qty: 2, to }]; d.mprod.q = { op: "in", stage: "may", from: "", lines: l("m1"), wage: 100000, at: AT + 1e6, by: "demo-owner" }; d.mprod.x = { op: "move", stage: "may", from: "m1", lines: l("LOSS"), at: AT + 2e6, by: "demo-owner" }; d.mpay = { y: { unit: "m1", amount: 100000, method: "pen", kind: "pen", prod: "x", lines: [{ code: "AO-01", qty: 2, per: 50000, cols: ["Đen 2"] }], at: AT + 2e6, by: "demo-owner" } }; return d; })(), ms: 60000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===3&&MPY.length===1"), 8000, "dữ liệu")); const a = await snap(p), n = await noX(p);
  await dc(p, { "Đen|S": 22, "Đen|EXTRA": 2 }, { "0|m1|": 2, "0|m1|w": 0 }); const b = await snap(p);
  eq([(await noX(p)) - n, b.kho + b.wip - a.kho - a.wip, b.lai - a.lai, b.lech - a.lech], [100000, 100000, 0, 0], "nợ xưởng, giá trị hàng, lãi, lệch");
});
tc("TT-08", "CR-024 mục 4", "Vừa", "Vốn thực tế giải thích các khoản làm lệch so với lãi: đầu tư đã chi, chi phí chưa trả, nhập khác ở chi nhánh, hàng hỏng chờ thanh lý", { given: "Đã chi đầu tư 1.000.000, chi phí 500.000 chưa trả, Q1 nhập khác 2 cái giá 90.000, Q1 trả 1 cái hỏng", steps: "Mở Vốn thực tế", expect: "Có dòng Hàng hỏng chờ thanh lý 90.000 trong phần hàng; phần giải thích có đầu tư 1.000.000, chi phí chưa trả 500.000, nhập khác 180.000", seed: (() => { const d = DB2(); d.capital = { v: { kind: "inv", amount: 1000000, cat: "Máy may", method: "cash", at: AT, by: "demo-owner" }, e: { kind: "exp", amount: 500000, cat: "Điện", paid: false, method: "cash", at: AT, by: "demo-owner" } }; d.bmoves.y = { br: "b1", type: "xin", partner: "", lines: [L("AO-01", "S", 2, 0, 90000)], note: "Tìm thấy", by: "demo-owner", at: AT + 2e6 }; d.bmoves.z = { br: "b1", type: "back", dest: "dmg", partner: "", lines: [L("AO-01", "S", 1, 0, 90000)], by: "demo-owner", at: AT + 3e6 }; return d; })(), ms: 60000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!BRS.b1&&BM.length===3&&CAPS.length===2"), 8000, "dữ liệu"));
  const t = await p.run(async () => { __ev("vtView()"); await T.sl(400); return T.n(document.querySelector("#sh")); });
  for (const [w, re] of [["hàng hỏng", /Hàng hỏng chờ thanh lý[^0-9]*90\.000/], ["đầu tư", /Đã chi đầu tư[^0-9]*1\.000\.000/], ["chưa trả", /Chi phí chưa trả[^0-9]*500\.000/], ["nhập khác", /Nhập khác[^0-9]*180\.000/]]) yes(re.test(t), "thiếu dòng " + w + ": " + t.slice(0, 900));
});
tc("TT-11", "CR-024 câu 1 22/12", "Vừa", "Giá vốn FIFO tính lỗi: hàng hỏng ở hoàn thiện quay về tính hao hụt như cũ", { given: "Báo hỏng 1 cái ở hoàn thiện, giá ước 96.000", steps: "Giả lập rcBuild báo lỗi, tính hao hụt sản xuất", expect: "Hao hụt sản xuất 96.000 (không mất khỏi cả hai nơi)", seed: DB3(40000) }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.h1&&MP.length===2&&MPY.length===1"), 8000, "dữ liệu"));
  eq(await p.ev("(RCOST={err:'giả lập',line:{},imp:{},loss:{},D:{},dmg:{}},Math.round(f14ProdLoss(0,Date.now()+1e6).prod))"), 56000, "hao hụt sản xuất khi rcBuild lỗi (đã trừ tiền đền 40.000)");
  await p.ev("(RCOST=null,1)");
});
export { DB2, snap, slip, pr, br, mm, cap, sup, newest, delOrd, delProd, delMat, brd, NUM, diff, FULL }; // dùng lại ở z-congno.mjs
