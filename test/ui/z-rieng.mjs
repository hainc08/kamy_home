// Chi nhánh như cửa hàng riêng (CR-009, docs/spec/04 mục 4.1)
import { tc, eq, yes, base, units, move } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";

const O = { ...ON, raw: true }, T0 = Date.now() - 9e6;
const L = (q, o = {}) => [{ code: "AO-01", color: "Đen", size: "S", qty: q, unit: 0, cost: 100000, ...o }];
const bm = (br, type, q, i, o = {}) => ({ br, type, partner: "", lines: L(q, o.l), note: "", by: "x", byName: "Demo", at: T0 + i * 1000, ...o });
const SEED = () => ({
  ...base({ "Đen__S": 60 }), ...units, branches: { b1: { name: "Cửa hàng Q1", at: 1 }, b2: { name: "Cửa hàng Q2", at: 2 } },
  partners: { k1: { kind: "customer", name: "Khách Q1", branch: "b1", createdAt: 1 }, k2: { kind: "customer", name: "Khách Q2", branch: "b2", createdAt: 1 }, kc: { kind: "customer", name: "Khách chính", createdAt: 1 } },
  moves: {
    n1: { type: "in", reason: "buy", partner: "", lines: L(20, { unit: 90000, cost: 90000 }), by: "x", at: T0 }, n2: { type: "in", reason: "buy", partner: "", lines: L(20, { unit: 130000, cost: 130000 }), by: "x", at: T0 + 500 },
    x1: { type: "out", reason: "store", partner: "kc", lines: L(15, { unit: 200000 }), by: "x", at: T0 + 900 }, r1: { type: "ret", reason: "", partner: "kc", restock: true, lines: L(2, { unit: 200000 }), by: "x", at: T0 + 4500 },
  },
  bmoves: {
    a1: bm("b1", "in", 12, 1), a2: bm("b1", "out", 5, 2, { partner: "k1", l: { unit: 250000 } }), a3: bm("b2", "in", 6, 3), a4: bm("b1", "ret", 1, 5, { partner: "k1", restock: true, l: { unit: 250000 } }),
    a5: bm("b1", "back", 2, 6, { dest: "good" }), a6: bm("b1", "xin", 3, 7), a7: bm("b1", "xout", 1, 8), a8: bm("b2", "out", 2, 9, { partner: "k2", l: { unit: 240000 } }), a9: bm("b1", "out", 6, 10, { partner: "k1", l: { unit: 250000 } }),
  },
});
const gan = async (s, own, uid) => { const r = await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own); eq(r.status, 200, "gán chi nhánh"); };
const vao = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&BM.length>0"), 8000, "app")); return p; };
const LAI = "(()=>{const x=brRepData(['b1'],0,Infinity),z=brStat('b1',0,Infinity);return [x.sold,x.retQ,x.rev,Math.round(x.cogs),z.q,z.debt,Math.round(z.cogs),fifoVal('Bb1','b1')]})()";

tc("CR-01", "CR-009 A6", "Cao", "Lãi gộp, giá vốn, tồn, nợ của chi nhánh trên máy nhân viên chi nhánh khớp máy Chủ shop", { ...O, given: "Q1 có đủ loại phiếu, hai lô giá khác nhau ở cửa hàng chính; nhân viên Q1 được xem lợi nhuận", steps: "Mở báo cáo Q1 trên hai máy; bán thêm một phiếu", expect: "Mọi số bằng nhau, trước và sau" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { ...SALES, r_view: true, r_profit: true }, SEED()); await gan(s, own, uid);
  const p = await vao(page, nv), o = await vao(page, own);
  await p.run(() => T.until(() => window.kpBrc(), 5000, "giá vốn từ server"));
  const a = await o.ev(LAI); eq(await p.ev(LAI), a, "trước"); yes(a[3] > 0 && a[3] !== a[0] * 100000, "giá vốn theo lô thật: " + a[3]);
  eq(await p.ev("[MV.length,CAPS.length,Object.keys(PA).length]"), [0, 0, 1], "không có phiếu, vốn, khách nơi khác");
  const r = await s.post("/api/set", { c: "bmoves", id: "z1", data: bm("b1", "out", 1, 20, { partner: "k1", l: { unit: 250000 } }) }, nv); eq(r.status, 200, "bán");
  for (const q of [p, o]) await q.run(() => T.until(() => __ev("BM.some(m=>m.id==='z1')"), 4000, "phiếu mới"));
  await p.run(() => T.until(() => window.kpBrc().line["bz1#0"] != null, 4000, "giá vốn phiếu mới"));
  eq(await p.ev(LAI), await o.ev(LAI), "sau");
});
tc("CR-02", "CR-009 A2, A3", "Cao", "Nhân viên chi nhánh bán hàng bình thường, máy không có giá vốn, thấy tồn cửa hàng chính", { ...O, given: "Nhân viên bán hàng gán vào Q1", steps: "Mở chi nhánh, bán 2 cái cho Khách Q1", expect: "Lưu được; phiếu trên server có giá vốn; máy không có giá vốn" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES, SEED()); await gan(s, own, uid); const p = await vao(page, nv);
  eq(await p.ev("[P['AO-01'].cost??null,P['AO-01'].stock['Đen__S'],BM.every(m=>m.br==='b1'&&m.lines.every(l=>l.cost===undefined)),R('p_cost'),R('r_profit'),brList().length]"), [null, 60, true, false, false, 1], "dữ liệu trên máy");
  const n = s.list("bmoves").length; await p.run((o) => T.br(o), { type: "out", cells: { "Đen|S": 2 }, price: 250000, partner: "k1" });
  const L2 = s.list("bmoves"); eq(L2.length, n + 1, "có phiếu"); const m = L2.sort((a, b) => b.at - a.at)[0]; eq([m.br, m.lines[0].qty, m.lines[0].cost], ["b1", 2, s.all("products")["AO-01"].cost], "phiếu trên server");
});
