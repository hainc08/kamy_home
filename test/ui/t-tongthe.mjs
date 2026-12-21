// Vòng đời doanh nghiệp (CR-024): đi qua giao diện thật, sau mỗi bước soi quỹ, kho, chi nhánh, đang sản xuất, NVL, vải, nợ các bên, doanh thu, giá vốn, lãi.
// Đẳng thức để soi: Vốn thực tế trừ vốn ban đầu phải bằng lãi ròng (lech = 0). Bước ghi null là bước ước giá hàng đang làm, chỉ soi ở số chốt cuối.
import { tc, eq, base, prod, units } from "./tc.mjs";
const DB = () => ({ ...units, products: { "AO-01": prod("AO-01", { cost: 0 }), B02: prod("B02", { cost: 0, price: 180000 }) },
  partners: { ...base().partners, k3: { kind: "customer", name: "Khách Quận Một", phone: "0903", branch: "b1", createdAt: 4 } },
  branches: { b1: { name: "Cửa hàng Q1", createdAt: 1 } }, matskip: {},
  msup: { v1: { name: "NCC Chỉ", fab: false, createdAt: 1 }, v2: { name: "NCC Vải", fab: true, createdAt: 1 } },
  mats: { CHI: { code: "CHI", name: "Chỉ", unit: "cuộn", buyUnit: "cuộn", per: 1, price: 0, stock: 0, norm: 0, createdAt: 1 }, V1: { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, colors: ["Đen", "Trắng"], createdAt: 1 } },
  bom: { "AO-01": { mats: [{ mat: "V1", qty: 1.5 }, { mat: "CHI", qty: 0.5 }], wage: { cat: 5000, may: 20000, giat: 1000, ht: 3000 }, other: 0, lock: true } } });
const snap = (p) => p.run(async () => { await T.sl(500); return __ev(`(()=>{RCOST=null;const v=vtData(),i=invProfit(0,Date.now()+1e6),e=capSum(CAPS,'exp'),q=tqData(Date.now()+1e6);const n=Math.round(i.rev-i.cogs-i.loss-e);return {cash:q.cash,bank:q.bank,kho:v.kho,br:v.brT,wip:v.wip,nvl:v.nvl,fab:v.fab,kh:v.kh,nccH:v.nccH,nccM:v.nccM,xuong:v.xuong,vo:v.vo,diff:v.diff,rev:i.rev,cogs:Math.round(i.cogs),loss:Math.round(i.loss),exp:e,lai:n,lech:v.diff-n,ton:JSON.stringify(P['AO-01']?.stock),q1:JSON.stringify(brStock('b1')['AO-01']||{})}})()`); });
const mm = (p, kind, rows, sup, paid) => p.run(async (kind, rows, sup, paid) => { __ev(`matMove('${kind}')`); await T.sl(250); const R = (f) => T.qa(`#sh [data-f="${f}"]`); for (let i = 0; i < rows.length; i++) { const [m, q, pr] = rows[i]; T.set(R("mat")[i], m); await T.sl(120); T.set(R("qty")[i], q); if (pr != null) T.set(R("price")[i], pr); await T.sl(60); } if (sup) T.set("#mmsup", sup); if (paid != null && T.q("#mmpaid")) T.set("#mmpaid", paid); await T.sel("#sh [data-mmok]"); await T.asks(3); await T.sl(400); }, kind, rows, sup, paid);
const cap = (p, k, a, m, paid = true) => p.run(async (k, a, m, paid) => { __ev(`capForm('${k}')`); await T.sl(250); if (T.q("#ica")) T.set("#ica", a); else T.set(T.qa("#exmw [data-exa]")[0], a); if (T.q(`#icm [data-m=${m}]`)) await T.sel(`#icm [data-m=${m}]`); if (k !== "cap" && paid) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(400); }, k, a, m, paid);
const sup = (p, id, a) => p.run(async (id, a) => { __ev(`supPay('${id}')`); await T.sl(200); T.set("#ipya", a); await T.sel("#sh [data-pyok]"); await T.asks(2); await T.sl(400); }, id, a);
const slip = (p, o) => p.run((o) => T.slip(o), o), pr = (p, o) => p.run((o) => T.prod(o), o), br = (p, o) => p.run((o) => T.br(o), o);
const LAM = (s, p) => [
  ["quỹ đầu 50+100tr", () => p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&!!MATS.V1&&!!MSUP.v2&&!!BRS.b1&&!!BOM['AO-01']&&!!MU.h1")); __ev("foForm()"); await T.sl(200); T.set("#foc", 50000000); T.set("#fob", 100000000); await T.sel("#sh [data-fosv]"); await T.sl(500); }), { cash: 50000000, bank: 100000000, vo: 150000000 }],
  ["góp vốn 20tr CK", () => cap(p, "cap", 20000000, "transfer"), { bank: 20000000, vo: 20000000 }],
  ["mua chỉ 100×20k nợ", () => mm(p, "buy", [["CHI", 100, 20000]], "v1"), { nvl: 2000000, nccM: 2000000 }],
  ["mua vải 150m×40k nợ", () => p.run(async () => { __ev("fabForm('')"); await T.sl(300); T.set("#fbc", "V1"); await T.sl(80); await T.sel('#sh [data-fu="m"]'); await T.sl(120); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); await T.sl(80); await T.roll([100, 50]); T.set("#fby", 40000); if (T.q("#fbr")) T.set("#fbr", 1); const e = T.q("#fbsup"); T.set(e, e.tagName === "SELECT" ? "v2" : "NCC Vải"); await T.sl(200); await T.sel("#sh [data-fbok]"); await T.asks(3); await T.sl(600); }), { fab: 6000000, nccM: 6000000 }],
  ["cắt 50", () => pr(p, { tab: "cat", op: "in", cells: { "Đen|CUT": 50 } }), { wip: 3500000, nvl: -500000, fab: -3000000 }],
  ["giao thêu 50", () => p.run(async () => { __ev("close()"); show("phieu"); setType("prod"); __ev("mReset()"); await T.sel('#prodw [data-mt="cat"]'); await T.sel('#prodw [data-mop="out"]'); await T.sl(150); if (T.q('#prodw [data-msrc="CUT"]')) await T.sel('#prodw [data-msrc="CUT"]'); await T.sl(150); if (!T.q('#prodw [data-mdst="t1"]')) throw new Error(T.text("#prodw").slice(0, 700)); await T.sel('#prodw [data-mdst="t1"]'); await T.sl(200); T.set(T.qa("#mlines input").find((x) => x.dataset.k === "AO-01|Đen|t1"), 50); await T.sel("#msave"); await T.asks(2, 250); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(500); }), null],
  ["thêu xong giao may", () => pr(p, { tab: "theu", op: "out", src: "t1", dst: ["m1"], cells: { "Đen|m1": 50 } }), {}],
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
