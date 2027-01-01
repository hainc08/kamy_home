// Rà soát công nợ (CR-069): mỗi loại nợ đi hết vòng đời tạo, sửa, trả tiền, sửa lần trả, xóa, khôi phục. Sau mỗi bước quỹ, nợ, kho đổi đúng số, Vốn thực tế khớp lãi.
import { tc, eq } from "./tc.mjs";
import { DB2, snap, slip, pr, br, mm, sup, newest, delProd, delMat, NUM, FULL } from "./t-tongthe.mjs";
const D0 = () => { const d = DB2(); d.mprod.g = { ...d.mprod.g, wage: 0 }; d.mprod.m = { op: "in", stage: "may", from: "", lines: [{ code: "AO-01", color: "Đen", qty: 30, to: "m1", rate: 20000 }], nv: 1, at: Date.now() - 1728e5, by: "demo-owner" }; return d; };
const pick = (o) => Object.fromEntries(NUM.filter((k) => o[k]).map((k) => [k, o[k]]));
// Bước: [tên, việc, số đổi mong đợi (null: chỉ soi lệch), "=tên" là về đúng như sau bước tên đó]
export const di = async (p, S) => {
  const at = {}, bad = []; let a = at.dau = await snap(p);
  for (const [n, f, want] of S) {
    try { await f(); } catch (e) { bad.push(n + ": " + e.message.slice(0, 260)); continue; }
    const b = at[n] = await snap(p), d = pick(Object.fromEntries(NUM.map((k) => [k, b[k] - a[k]])));
    if (want === "~") ; else if (typeof want === "string") { const o = at[want.slice(1)], x = NUM.concat("ton", "q1").filter((k) => b[k] !== o[k]).map((k) => `${k} ${o[k]} → ${b[k]}`); if (x.length) bad.push(`${n}: khác lúc “${want.slice(1)}”: ${x.join(", ")}`); }
    else if (want && JSON.stringify(d) !== JSON.stringify(pick(want))) bad.push(`${n}: mong ${JSON.stringify(pick(want))}, thực ${JSON.stringify(d)}`);
    if (want !== "~" && Math.abs(b.lech - a.lech) > 1) bad.push(`${n}: Vốn thực tế lệch lãi ${b.lech - a.lech}`);
    a = b;
  }
  eq(bad, [], "bước sai");
};
const suaDon = (p, id, q, paid, unit) => p.run(async (id, q, paid, unit) => { await T.home(); __ev(`editOrder('${id}')`); await T.until(() => T.q('#ct-lines input[data-f="qty"]')); T.set('#ct-lines input[data-f="qty"]', q); await T.sl(80); if (unit) T.set('#ct-lines input[data-f="unit"]', unit); T.set("#ct-paid", paid); await T.sl(80); await T.slipSave(); await T.sl(300); }, id, q, paid, unit);
const huyDon = (p, id) => p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); await T.asks(2); await T.sl(400); }, id);
export const lai = (p, t = "xoa") => p.run((t) => T.restore(t), t);
export const tra = (p, id, dir, a) => p.run(async (id, dir, a) => { __ev(`openPartner('${id}')`); await T.sel(`#sh [data-pay=${dir}]`); T.set("#pf-a", a); await T.sel("#sh [data-m=cash]"); await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(400); }, id, dir, a);
const suaTra = (p, id, a) => p.run(async (id, a) => { __ev(`viewPay('${id}')`); await T.sl(200); T.set("#vp-a", a); await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(400); }, id, a);
const xoaTra = (p, id) => p.run(async (id) => { __ev(`viewPay('${id}')`); await T.sl(200); await T.sel("#sh [data-delpay]"); await T.asks(2); await T.sl(400); }, id);
const last = (s, c, f) => newest(s, c, f), tr = (s) => (y) => !y.move;
tc("CNO-01", "CR-069", "Cao", "Khách và nhà cung cấp hàng: sửa phiếu, trả tiền, sửa và xóa lần trả, khôi phục", { given: "Kho có 50 cái giá vốn 90.000", steps: "Bán nợ, sửa phiếu, thu nợ, sửa lần thu, xóa, khôi phục, khách trả hàng rồi sửa, hủy; nhập hàng nợ, sửa, trả nhà cung cấp, sửa, xóa, khôi phục, trả hàng rồi sửa, hủy", expect: "Sau từng bước quỹ, kho, nợ đúng số", seed: D0(), ms: 300000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); let ban, nhap;
  await di(p, [
    ["bán 5 × 200k trả 300k", async () => { await slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 5 }, unit: 200000, paid: 300000 }); ban = last(s, "moves"); }, { cash: 300000, kho: -450000, kh: 700000, rev: 1000000, cogs: 450000 }],
    ["sửa bán còn 3, trả 100k", () => suaDon(p, ban, 3, 100000), { cash: -200000, kho: 180000, kh: -200000, rev: -400000, cogs: -180000 }],
    ["sửa giá bán 250k", () => suaDon(p, ban, 3, 100000, 250000), { kh: 150000, rev: 150000 }],
    ["khách trả nợ 400k", () => tra(p, "k1", "in", 400000), { cash: 400000, kh: -400000 }],
    ["sửa lần thu 250k", () => suaTra(p, last(s, "payments", tr()), 250000), { cash: -150000, kh: 150000 }],
    ["xóa lần thu", () => xoaTra(p, last(s, "payments", tr())), { cash: -250000, kh: 250000 }],
    ["khôi phục lần thu", () => lai(p), "=sửa lần thu 250k"],
    ["khách trả 1 cái", () => slip(p, { type: "ret", partner: "k1", cells: { "Đen|S": 1 }, unit: 250000, paid: 0 }), { kho: 90000, kh: -250000, rev: -250000, cogs: -90000 }],
    ["sửa thành 2 cái", () => suaDon(p, last(s, "moves"), 2, 0), { kho: 90000, kh: -150000, rev: -250000, cogs: -90000 }],
    ["hủy phiếu khách trả", () => huyDon(p, last(s, "moves")), "=khôi phục lần thu"],
    ["nhập 10 × 90k trả 200k", async () => { await slip(p, { type: "in", partner: "n1", cells: { "Đen|M": 10 }, unit: 90000, paid: 200000 }); nhap = last(s, "moves"); }, { cash: -200000, kho: 900000, nccH: 700000 }],
    ["sửa nhập còn 6, trả 100k", () => suaDon(p, nhap, 6, 100000), { cash: 100000, kho: -360000, nccH: -260000 }],
    ["trả nhà cung cấp 300k", () => tra(p, "n1", "out", 300000), { cash: -300000, nccH: -300000 }],
    ["sửa lần trả 200k", () => suaTra(p, last(s, "payments", tr()), 200000), { cash: 100000, nccH: 100000 }],
    ["xóa lần trả", () => xoaTra(p, last(s, "payments", tr())), { cash: 200000, nccH: 200000 }],
    ["khôi phục lần trả", () => lai(p), "=sửa lần trả 200k"],
    ["trả hàng nhà cung cấp 1", () => slip(p, { type: "rets", partner: "n1", cells: { "Đen|M": 1 }, unit: 90000, paid: 0 }), { kho: -90000, nccH: -90000 }],
    ["sửa thành 2", () => suaDon(p, last(s, "moves"), 2, 0), { kho: -90000, nccH: -90000 }],
    ["hủy phiếu trả hàng", () => huyDon(p, last(s, "moves")), "=khôi phục lần trả"],
    ["hủy phiếu nhập đã sửa", () => huyDon(p, nhap), null],
    ["khôi phục phiếu nhập", () => lai(p, "huy"), "=khôi phục lần trả"],
  ]);
});
const cong = (p, id, v) => p.run(async (id, v) => { await T.openProd(id); await T.sel("#sh [data-mwed]"); T.qa("#sh [data-wage]").forEach((i) => T.set(i, v)); await T.sel("#sh [data-mwok]"); await T.asks(2); await T.sl(500); }, id, v);
const traX = (p, a) => p.run(async (a) => { __ev("mUnitView('m1')"); await T.sel("#sh [data-mpay]"); T.set("#mwpa", a); await T.sel("#sh [data-m=cash]"); await T.sel("#sh [data-mpok]"); await T.asks(2); await T.sl(400); }, a);
const xoaX = (p, id) => p.run(async (id) => { __ev("mUnitView('m1')"); await T.sel(`#sh [data-mpy="${id}"]`); await T.asks(2); await T.sl(400); }, id);
tc("CNO-02", "CR-069", "Cao", "Nhà gia công: tiền công, đền, trả công; sửa, xóa, khôi phục", { given: "Xưởng May cầm 30 cái, công 20.000", steps: "Trả 10 cái, sửa tiền công, trả công, xóa lần trả, khôi phục; trả 8 hỏng 2 có đền, xóa phiếu, khôi phục", expect: "Nợ xưởng và quỹ đúng từng bước", seed: D0(), ms: 240000 }, async ({ s, p }) => {
  let f, g; await p.run(() => T.until(() => __ev("!!MU.m1&&MP.length===2")));
  await di(p, [
    ["xưởng trả 10 cái công 20k", async () => { await pr(p, { tab: "may", op: "out", src: "m1", dst: ["g1"], cells: { "Đen|g1": 10 }, rate: 20000 }); f = last(s, "mprod"); }, { wip: 200000, xuong: 200000 }],
    ["sửa công 25k", async () => { await cong(p, f, 25000); eq(await p.ev("mOwe('m1')"), 250000, "nợ xưởng sau khi sửa công"); }, "~"], // hàng đang làm ước theo định mức nên không soi lệch
    ["trả công 100k", () => traX(p, 100000), { cash: -100000, xuong: -100000 }],
    ["xóa lần trả công", () => xoaX(p, last(s, "mpay")), { cash: 100000, xuong: 100000 }],
    ["khôi phục lần trả công", () => lai(p), "=trả công 100k"],
    ["trả 8 hỏng 2 có đền", async () => { await pr(p, { tab: "may", op: "out", src: "m1", dst: ["g1"], cells: { "Đen|g1": 8, "Đen|LOSS": 2 }, rate: 20000, pen: true }); g = last(s, "mprod"); }, null],
    ["xóa phiếu có đền", () => delProd(p, g), "=khôi phục lần trả công"],
    ["khôi phục phiếu có đền", () => lai(p), "=trả 8 hỏng 2 có đền"],
  ]);
  eq(await p.ev("mOwe('m1')"), await p.ev("Math.round(MP.filter(d=>d.from==='m1').reduce((a,d)=>a+(+d.wage||0),0)-MPY.filter(y=>y.unit==='m1').reduce((a,y)=>a+(+y.amount||0),0))"), "nợ xưởng");
});
const suaNvl = (p, id, q, paid) => p.run(async (id, q, paid) => { __ev(`invDoc('m','${id}')`); await T.sel("#sh [data-ied]"); await T.sl(250); T.set(T.qa('#sh [data-f="qty"]')[0], q); if (paid != null) T.set("#mmpaid", paid); await T.sel("#sh [data-mmok]"); await T.asks(3); await T.sl(500); }, id, q, paid);
const xoaNcc = (p, id) => p.run(async (id) => { __ev(`supPayDoc('${id}')`); await T.sel("#sh [data-pydel]"); await T.asks(2); await T.sl(400); }, id);
const xuat = (p, k, q, a) => p.run(async (k, q, a) => { __ev("matMove('use')"); await T.sl(250); await T.sel(`#sh [data-mxk=${k}]`); T.set([...document.querySelectorAll('#sh [data-f="mat"]')][0], "CHI"); await T.sl(120); T.set(T.qa('#sh [data-f="qty"]')[0], q); if (k === "ret") T.set("#mxsup", "v1"); else T.set("#mxto", "Chợ"); T.set("#mxamt", a); await T.sl(80); await T.sel("#sh [data-mmok]"); await T.asks(3); await T.sl(500); }, k, q, a);
tc("CNO-03", "CR-069", "Cao", "Nhà cung cấp NVL: mua có trả trước một phần, sửa, trả tiền, trả hàng, bán lại; xóa, khôi phục", { given: "Chỉ còn 100 cuộn giá 20.000, nợ 2.000.000", steps: "Mua 10 trả 50k, sửa còn 5, trả nợ, xóa lần trả, khôi phục, trả lại NCC 4 cuộn, xóa, khôi phục, bán lại 2, xóa, khôi phục", expect: "Nợ, quỹ, NVL đúng từng bước", seed: D0(), ms: 240000 }, async ({ s, p }) => {
  let f; await FULL(p).catch(() => {});
  await di(p, [
    ["mua 10 × 20k trả 50k", async () => { await mm(p, "buy", [["CHI", 10, 20000]], "v1", 50000); f = last(s, "matmv"); }, { cash: -50000, nvl: 200000, nccM: 150000 }],
    ["sửa còn 5", () => suaNvl(p, f, 5, 50000), { nvl: -100000, nccM: -100000 }],
    ["trả nợ 500k", () => sup(p, "v1", 500000), { cash: -500000, nccM: -500000 }],
    ["xóa lần trả", () => xoaNcc(p, last(s, "msupay")), { cash: 500000, nccM: 500000 }],
    ["khôi phục lần trả", () => lai(p), "=trả nợ 500k"],
    ["trả lại 4 cuộn", () => xuat(p, "ret", 4, 80000), { nvl: -80000, nccM: -80000 }],
    ["xóa phiếu trả lại", () => delMat(p, last(s, "matmv")), "=khôi phục lần trả"],
    ["khôi phục phiếu trả lại", () => lai(p), "=trả lại 4 cuộn"],
    ["bán lại 2 cuộn 50k", () => xuat(p, "sell", 2, 50000), { cash: 50000, nvl: -40000, rev: 50000, cogs: 40000 }],
    ["xóa phiếu bán lại", () => delMat(p, last(s, "matmv")), "=khôi phục phiếu trả lại"],
    ["khôi phục phiếu bán lại", () => lai(p), "=bán lại 2 cuộn 50k"],
    ["xóa phiếu mua", () => delMat(p, f), { cash: 50000, nvl: -100000, nccM: -50000 }],
    ["khôi phục phiếu mua", () => lai(p), "=khôi phục phiếu bán lại"],
  ]);
});
const suaCn = (p, id, q, paid) => p.run(async (id, q, paid) => { __ev(`brDoc('${id}')`); await T.sel("#sh [data-bded]"); await T.sl(300); const i = T.qa("#sh [data-bq]").find((x) => x.value); T.set(i, q); if (paid != null) T.set("#bs-pd", paid); await T.sel("#sh [data-bsok]"); await T.asks(3, 500); await T.sl(500); }, id, q, paid);
const thuCn = (p, a) => p.run(async (a) => { __ev("brPartner('b1','k3')"); await T.sel("#sh [data-bcol]"); await T.sl(200); T.set("#bc-a", a); await T.sel("#sh2 [data-y]"); await T.sl(500); }, a);
const xoaCn = (p, id) => p.run(async (id) => { __ev("brPartner('b1','k3')"); await T.sel(`#sh [data-bydel="${id}"]`); await T.asks(2); await T.sl(500); }, id);
const song = (y) => y.status !== "deleted";
tc("CNO-04", "CR-069", "Cao", "Chi nhánh: bán nợ, sửa, thu nợ, xóa, khôi phục; khách trả hàng rồi sửa", { given: "Q1 có 10 cái giá vốn 90.000", steps: "Bán 4 nợ trả 100k, sửa còn 3, thu nợ 200k, xóa, khôi phục, khách trả 1, sửa thành 2, xóa, khôi phục", expect: "Nợ, quỹ, tồn chi nhánh đúng từng bước", seed: D0(), ms: 240000 }, async ({ s, p }) => {
  let f, r; await FULL(p).catch(() => {});
  await di(p, [
    ["bán 4 × 200k trả 100k", async () => { await br(p, { type: "out", cells: { "Đen|S": 4 }, price: 200000, partner: "k3", paid: 100000 }); f = last(s, "bmoves"); }, { cash: 100000, br: -360000, kh: 700000, rev: 800000, cogs: 360000 }],
    ["sửa còn 3", () => suaCn(p, f, 3), { br: 90000, kh: -200000, rev: -200000, cogs: -90000 }],
    ["thu nợ 200k", () => thuCn(p, 200000), { cash: 200000, kh: -200000 }],
    ["xóa lần thu", () => xoaCn(p, last(s, "bpays", (y) => song(y) && !y.bmove)), { cash: -200000, kh: 200000 }],
    ["khôi phục lần thu", () => lai(p), "=thu nợ 200k"],
    ["khách trả 1", async () => { await br(p, { type: "ret", cells: { "Đen|S": 1 }, price: 200000, partner: "k3" }); r = last(s, "bmoves"); }, { br: 90000, kh: -200000, rev: -200000, cogs: -90000 }],
    ["sửa thành 2", () => suaCn(p, r, 2), { br: 90000, kh: -100000, rev: -200000, cogs: -90000 }],
    ["xóa phiếu khách trả", () => p.run((i) => T.brAct(i, "del"), r), "=khôi phục lần thu"],
    ["khôi phục phiếu khách trả", () => lai(p), "=sửa thành 2"],
    ["xóa phiếu bán", () => p.run((i) => T.brAct(i, "del"), f), null],
    ["khôi phục phiếu bán", () => lai(p), "=khôi phục phiếu khách trả"],
  ]);
});
// Chi nhánh nhập hàng nhà cung cấp; mọi màn cùng một số nợ
const nhapCn = (s, o) => s.post("/api/nhapcn", { br: "b1", sup: "n1", method: "cash", ...o }).then(async (r) => { if (r.status !== 200) throw new Error(r.status + " " + JSON.stringify(await r.json?.().catch(() => "") || "")); });
tc("CNO-05", "CR-069", "Cao", "Chi nhánh nhập hàng nhà cung cấp có nợ: sửa, trả nợ, hủy", { given: "Q1 có 10 cái", steps: "Q1 nhập 5 × 90.000 trả 50.000; sửa còn 4; trả nợ 100.000; hủy phiếu", expect: "Nợ nhà cung cấp, quỹ, tồn chi nhánh đúng từng bước", seed: D0(), ms: 120000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); const L = (q) => [{ code: "AO-01", color: "Đen", size: "S", qty: q, unit: 90000 }], cho = () => p.run(() => T.sl(900));
  await di(p, [
    ["nhập 5 trả 50k", async () => { await nhapCn(s, { a: "save", id: "cn1", lines: L(5), paid: 50000 }); await cho(); }, { cash: -50000, br: 450000, nccH: 400000 }],
    ["sửa còn 4", async () => { await nhapCn(s, { a: "edit", id: "cn1", lines: L(4), paid: 50000 }); await cho(); }, { br: -90000, nccH: -90000 }],
    ["trả nợ 100k", () => tra(p, "n1", "out", 100000), { cash: -100000, nccH: -100000 }],
    ["hủy phiếu", async () => { await nhapCn(s, { a: "cancel", id: "cn1" }); await cho(); }, null],
  ]);
});
tc("CNO-06", "CR-069", "Cao", "Mọi màn hiện cùng một số nợ của từng người", { given: "Khách, NCC hàng, NCC NVL, xưởng, khách chi nhánh đều đang nợ", steps: "Mở lần lượt danh bạ, chi tiết, tổng công nợ, Vốn thực tế", expect: "Cùng một số", seed: (() => { const d = D0(); d.payments = { p: { partner: "k1", dir: "in", amount: 30000, method: "cash", at: Date.now() - 5e6, by: "demo-owner" } }; d.moves.o = { type: "out", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 230000, cost: 90000 }], at: Date.now() - 6e6, by: "demo-owner" }; d.mprod.w = { op: "move", stage: "may", from: "m1", lines: [{ code: "AO-01", color: "Đen", qty: 5, to: "g1", wage: 20000 }], wage: 100000, nv: 1, at: Date.now() - 4e6, by: "demo-owner" }; d.bmoves.y = { br: "b1", type: "out", partner: "k3", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 210000, cost: 90000 }], by: "demo-owner", at: Date.now() - 3e6 }; return d; })(), ms: 90000 }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']&&!!MU.m1&&MV.length===2&&BM.length===2&&PY.length===1&&MP.length===3&&MMV.length===2")));
  const man = await p.run(async () => { const o = {}, m = async (k, f) => { __ev("close()"); __ev(f); await T.sl(350); o[k] = T.text("#sh"); };
    await m("khách", "openPartner('k1')"); await m("NCC hàng", "openPartner('n1')"); await m("NCC NVL", "supView('v1')"); await m("NCC NVL, tổng", "debtSup('v1')"); await m("xưởng", "mUnitView('m1')"); await m("xưởng, tổng", "debtUnit('m1')"); await m("tổng công nợ", "debtAll()"); await m("khách chi nhánh", "brPartner('b1','k3')"); await m("vốn", "vtView()"); return o; });
  const co = (k, ...L) => L.filter((v) => !man[k].includes(v)).map((v) => `${k} thiếu ${v}: ${man[k].slice(0, 160)}`);
  eq([...co("khách", "200.000"), ...co("NCC hàng", "5.400.000"), ...co("NCC NVL", "2.000.000"), ...co("NCC NVL, tổng", "2.000.000"), ...co("xưởng", "100.000"), ...co("xưởng, tổng", "100.000"), ...co("tổng công nợ", "5.400.000", "2.000.000", "6.000.000", "100.000", "13.500.000"), ...co("khách chi nhánh", "210.000"), ...co("vốn", "410.000", "5.400.000", "8.000.000", "100.000", "13.500.000")], [], "màn hiện sai");
});
tc("CNO-07", "CR-069", "Cao", "Ô Đã trả ngay lớn hơn tổng phiếu mua NVL, nhập vải: báo, không tự cắt bớt", { given: "Mua 10 cuộn 200.000, đã trả đủ", steps: "Sửa phiếu còn 5 cuộn, giữ số đã trả 200.000, Lưu; rồi sửa Đã trả thành 100.000", expect: "Lần đầu báo số trả lớn hơn tiền hàng, phiếu giữ nguyên; lần sau lưu được", seed: D0(), ms: 90000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await mm(p, "buy", [["CHI", 10, 20000]], "v1", 200000); const f = last(s, "matmv"), a = await snap(p);
  await suaNvl(p, f, 5); eq([s.all("matmv")[f].lines[0].qty, s.all("matmv")[f].paid], [10, 200000], "chưa lưu"); eq(await p.run(() => T.toasts.some((x) => /Số tiền trả lớn hơn tiền hàng 100\.000/.test(x.s))), true, "câu báo");
  await p.run(() => { __ev("sheetDirty=false;close()"); }); await suaNvl(p, f, 5, 100000); const b = await snap(p); eq([b.cash - a.cash, b.nvl - a.nvl, b.nccM - a.nccM, s.all("matmv")[f].paid], [100000, -100000, 0, 100000], "quỹ, NVL, nợ, đã trả");
  const r = await p.run(async () => { __ev("fabForm('V1')"); await T.sl(300); await T.sel('#sh [data-fu="m"]'); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); await T.sl(80); await T.roll([10]); T.set("#fby", 40000); if (T.q("#fbr")) T.set("#fbr", 1); const e = T.q("#fbsup"); T.set(e, e.tagName === "SELECT" ? "v2" : "NCC Vải"); await T.sl(150); T.set("#fbpaid", 500000); await T.sel("#sh [data-fbok]"); await T.sl(500); return T.toasts.at(-1).s; }); eq([/lớn hơn tiền hàng 400\.000/.test(r), s.list("matmv").length], [true, 3], "nhập vải trả quá: " + r);
});
tc("CNO-08", "CR-069", "Cao", "Đổi khách trên phiếu đã lưu, thanh toán ngay trên phiếu mua, bán và trả vải theo cây", { given: "Kho, NVL, vải có sẵn", steps: "Bán nợ khách một rồi đổi sang khách hai; mua chỉ nợ, bấm Thanh toán, sửa thêm số lượng, xóa, khôi phục; bán vải, trả vải, xóa, khôi phục", expect: "Nợ chuyển đúng người, quỹ và nợ đúng từng bước", seed: (() => { const d = D0(); d.matmv.b.fab = { unit: "m", factor: 1, total: 6000000, rolls: 2, q: 150, cols: [{ color: "Đen", rolls: 2, q: 150, rl: [100, 50], m: 150 }] }; return d; })(), ms: 240000 }, async ({ s, p }) => {
  let f, h; await FULL(p).catch(() => {});
  const vai = (k, a) => p.run(async (k, a) => { __ev("fabXOut('V1')"); await T.sl(250); await T.sel(`#sh [data-fxk="${k}"]`); await T.sel("#sh [data-fxr]"); T.set("#sh [data-fxm]", 10); if (k === "ret") T.set("#fxs", "v2"); else T.set("#fxto", "Chợ vải"); if (k === "sell") await T.sel('#sh [data-fxmm="transfer"]'); T.set("#fxa", a); await T.sel("#sh [data-fxok]"); await T.asks(2); await T.sl(500); }, k, a);
  await di(p, [
    ["bán k1 nợ 400k", async () => { await slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 2 }, unit: 200000, paid: 0 }); h = last(s, "moves"); }, { kho: -180000, kh: 400000, rev: 400000, cogs: 180000 }],
    ["đổi sang k2", async () => { await p.run(async (id) => { await T.home(); __ev(`editOrder('${id}')`); await T.until(() => T.q("#ct-lines")); await T.sel("#sh [data-cpart],#sh #ct-p,#sh [data-part]"); await T.sel('#sh2 [data-pick="k2"]'); await T.sl(150); await T.slipSave(); await T.sl(300); }, h); eq(await p.ev("[balance('k1'),balance('k2')]"), [0, 400000], "nợ hai khách"); }, {}],
    ["mua chỉ 10 nợ", async () => { await mm(p, "buy", [["CHI", 10, 20000]], "v1", 0); f = last(s, "matmv"); }, { nvl: 200000, nccM: 200000 }],
    ["thanh toán 150k trên phiếu", () => p.run(async (id) => { __ev(`invDoc('m','${id}')`); await T.sel("#sh [data-ipay]"); T.set("#ipxa", 150000); await T.sel("#sh [data-pxok]"); await T.asks(2); await T.sl(500); }, f), { cash: -150000, nccM: -150000 }],
    ["sửa thành 12", () => suaNvl(p, f, 12), { nvl: 40000, nccM: 40000 }],
    ["xóa phiếu mua", () => delMat(p, f), { cash: 150000, nvl: -240000, nccM: -90000 }],
    ["khôi phục phiếu mua", () => lai(p), "=sửa thành 12"],
    // tiền mặt đang thiếu 150.000 nên quỹ tự bù từ tài khoản (CR-036)
    ["bán 10 m vải 500k chuyển khoản", () => vai("sell", 500000), { cash: 150000, bank: 350000, fab: -400000, rev: 500000, cogs: 400000 }],
    ["trả 10 m vải 400k", () => vai("ret", 400000), { fab: -400000, nccM: -400000 }],
    ["xóa phiếu trả vải", () => delMat(p, last(s, "matmv")), "=bán 10 m vải 500k chuyển khoản"],
    ["khôi phục phiếu trả vải", () => lai(p), "=trả 10 m vải 400k"],
  ]);
});
