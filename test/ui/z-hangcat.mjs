// Hàng cắt tồn đầu kỳ: hiện ở Trang chủ, giao đi thì hết ở khu vực cắt (CR-092)
import { tc, eq, has } from "./tc.mjs";
import { S0 } from "./d-sanxuat.mjs";
import { LK } from "./z-nvlgiao.mjs";

const GD = { env: { KAMY_GD: "moi" }, gd: 1 }, SEED = (o) => S0({ settings: { stages: LK }, ...o }), AT = Date.now() - 5 * 864e5;
const san = (p, n = 0) => p.run((n) => T.until(() => __ev(`permReady&&loaded&&Object.keys(MU).length>5&&(CST.links||[]).includes("cat|may")&&MP.length>=${n}`), 9000, "dữ liệu"), n);
const cam = (p) => p.ev("JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(MH).map(([u,o])=>[u,mSum(o)]).filter(([,q])=>q))))"), von = (p) => p.run(() => { __ev("RCOST=null"); return Math.round(__ev("Object.values(rcBuild().P).flatMap((o)=>Object.values(o)).flat().reduce((a,x)=>a+x.q*x.c,0)")); }); // giá trị thật của hàng đang ở các nơi gia công
const luu = (p) => p.run(async () => { await T.sel("#msave"); await T.asks(2, 250); await T.until(() => T.q("#sh [data-mok]"), 4000, "xác nhận"); if (T.q("#mnw")) T.set("#mnw", true); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(900); __ev("sheetDirty=false;close()"); });
const home = (p) => p.run(async () => { __ev("sheetDirty=false;close()"); show("kho"); kpGd.mode("home"); await T.sl(400); return ["cat", "may"].map((k) => T.text(`#gdds [data-r=${k}] small`)); });

for (const [n, g] of [["a", {}], ["b", GD]]) tc("HC-01" + n, "CR-092", "Cao", "Hàng cắt đầu kỳ: nhập ở khâu Cắt, giao hết cho nhà may thì khu vực cắt về 0 (" + (n === "a" ? "giao diện cũ" : "giao diện mới") + ")", { ...g, seed: SEED(), ms: 60000, given: "Có Tổ cắt A, chưa có hàng", steps: "Nhập tồn đầu kỳ → Đang sản xuất → Cắt hàng → AO-01 Đen 30; giao hết cho Xưởng May", expect: "Trang chủ hiện 30 cái cắt xong; giao xong cắt 0, may 30; không ghi thừa" }, async ({ s, p }) => {
  await san(p); await p.run(async () => { __ev("otView()"); await T.sl(200); await T.sel('#otw [data-ott="sx"]'); await T.sel('#otw [data-kpost="cat"]'); });
  eq(await p.run(() => [T.qa("#otw [data-kpou]").map((x) => T.n(x)), !!T.q('#otw [data-kponew="u"]')]), [["Hàng cắt chờ giao"], false], "một nơi giữ hàng cắt");
  await p.run(async () => { await T.sel('#otw [data-otop="AO-01"]'); T.set('#otw [data-kposx="AO-01"][data-c="Đen"]', "30"); await T.sl(150); T.qa("#otw button").find((b) => /^Lưu/.test(T.n(b))).click(); await T.asks(3, 400); await T.until(() => __ev("mSum(MH.CUT)") === 30, 6000, "đã lưu"); });
  eq(await cam(p), { CUT: 30 }, "nằm ở kho cắt");
  if (g.gd) { has((await home(p))[0], /^30 cái cắt xong chờ giao/, "Trang chủ"); eq(await p.run(() => T.text("#gdds [data-r=cat] em")), "1", "số đỏ"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/hc-truoc.png`);
    await p.run(async () => { document.querySelector("#gdds [data-r=cat]").click(); await T.until(() => T.q("#loview .lod"), 4000, "lô"); }); has(await p.run(() => T.text("#loview .lod:not(.loall)")), /AO-01.*Đen 30/, "mã đã cắt"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/hc-lo.png`);
    await p.run(async () => { T.set(T.q("#loview .lod input"), true); await T.sl(100); await T.sel('#loview [data-log="m1"]'); await T.until(() => T.q("#mlines input"), 4000, "phiếu"); }); }
  else { await p.run(async () => { __ev("sheetDirty=false;close()"); __ev("cutView()"); await T.sl(200); }); has(await p.run(() => T.text("#cutw")), /30 ?cái đã cắt.*30 ?còn ở phiếu nháp/, "màn Hàng cắt giao đi"); await p.run(async () => { await __ev("cutGo('AO-01')"); await T.sl(200); await T.sel('#mtop [data-mdst="m1"]'); await T.sl(100); __ev("mAllSet('AO-01','m1',true);renderProd()"); await T.sl(150); }); }
  await luu(p); eq(await cam(p), { m1: 30 }, "sau khi giao"); const d = s.list("mprod").find((x) => x.from === "CUT"); eq([d.lines[0].qty, !!d.extra], [30, false], "không ghi thừa");
  if (g.gd) { eq(await home(p), ["Chưa có hàng cắt, chưa có phiếu chờ cắt", "1 phiếu đang ở 1 nhà may (30 cái)"], "Trang chủ sau"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/hc-sau.png`); }
});
const CU = { mprod: { o1: { op: "ot", stage: "cat", from: "", lines: [{ code: "AO-01", color: "Đen", qty: 30, to: "c1", ov: 1500000 }], wage: 0, ot: "r1", note: "Tồn đầu kỳ", at: AT, by: "x" }, g1: { op: "in", stage: "may", from: "CUT", lines: [{ code: "AO-01", color: "Đen", qty: 20, to: "m1" }], extra: [{ code: "AO-01", color: "Đen", qty: 20 }], at: AT + 864e5, by: "x" } } };
tc("HC-02", "CR-092", "Cao", "Dữ liệu đã nhập sai từ trước tự về đúng khi server khởi động", { ...GD, raw: true, files: () => SEED({ ...CU, settings: { stages: LK, openstock: { rows: [{ id: "r1", k: "sx", unit: "c1", code: "AO-01", lines: [{ color: "Đen", qty: 30, cost: 50000 }], mp: "o1", val: 1500000, at: AT, by: "x", ed: AT }] } } }), given: "Đầu kỳ 30 cái ở Tổ cắt A, đã giao 20 cho Xưởng May, phiếu ghi nhầm thừa 20", steps: "Mở app", expect: "Cắt còn 10, may 20, tổ cắt 0; tổng giá trị vẫn 1.500.000" }, async ({ page }) => {
  const p = await page(); await san(p, 2); eq(await cam(p), { CUT: 10, m1: 20 }, "số đang cầm"); eq(await von(p), 1500000, "giá trị"); has((await home(p))[0], /^10 cái cắt xong/, "Trang chủ");
});
for (const [st, u, sang] of [["theu", "t1", "m1"], ["may", "m1", "g1"], ["giat", "g1", "h1"]]) tc("HC-03" + st, "CR-092", "Cao", "Hàng đầu kỳ ở công đoạn khác: giao đi thì nơi cũ về 0 (" + st + ")", { ...GD, seed: SEED(), ms: 60000, given: "Đầu kỳ 30 cái ở " + u, steps: "Chọn lô, giao sang " + sang, expect: "Nơi cũ 0, nơi mới 30" }, async ({ s, p }) => {
  eq((await s.post("/api/openstock", { a: "save", key: "HANGCAT" + st + "00", at: AT, rows: [{ k: "sx", unit: u, code: "AO-01", lines: [{ color: "Đen", qty: 30 }], per: 50000 }] })).status, 200, "lưu"); await san(p, 1); await home(p);
  await p.run(async ([st, u, sang]) => { document.querySelector(`#gdds [data-r="${st}"]`).click(); await T.sel(`#loview [data-log="${u}"]`); await T.until(() => T.q("#loview .lod input"), 4000, "lô"); T.set(T.q("#loview .lod input"), true); await T.sl(100); await T.sel(`#loview [data-log="${sang}"]`); await T.until(() => T.q("#mlines input"), 4000, "phiếu"); }, [st, u, sang]); await luu(p); eq(await cam(p), { [sang]: 30 }, "sau khi giao");
});
