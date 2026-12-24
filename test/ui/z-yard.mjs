// Tồn vải hiện cả yard và mét (CR-039 mục 4); tồn đầu kỳ: tìm mã vải, NVL, nhập từng cây theo yard (CR-040)
import { tc, eq, has, yes, base, units } from "./tc.mjs";

const vai = (code, name, o = {}) => ({ code, name, unit: "m", buyUnit: "m", per: 1, price: 40000, stock: 0, fab: true, colors: ["Đen"], at: 1, ...o });
const nvl = (code, name) => ({ code, name, unit: "cái", buyUnit: "cái", per: 1, price: 500, stock: 0, at: 1 });
const MATS = { V1: vai("V1", "Kaki", { colors: ["Đen", "Be"] }), V2: vai("V2", "Thô đũi"), K1: nvl("K1", "Kẹp tóc"), C1: nvl("C1", "Cúc áo") };
const DB = (o = {}) => ({ ...base({}, { cost: 88000, costLock: true }), ...units, mats: MATS, msup: { v2: { name: "NCC Vải", fab: true, createdAt: 1 } }, ...o });
const ot = (s) => s.all("settings").openstock?.rows || [];
const mo = (p, t) => p.run(async (t) => { await T.until(() => __ev("!!MATS.V1&&!!MATS.K1&&INV_FULL")); __ev("ask=async()=>true;otView()"); await T.sl(150); await T.sel(`#otw [data-ott="${t}"]`); await T.sl(100); return T.text("#otw"); }, t);
const luu = (p) => p.run(async () => { T.toasts.length = 0; await T.sel("#otw [data-otsv]"); await T.sl(1200); return T.toasts.map((x) => x.s).join("|"); });
// Phiếu nhập theo yard: cây 109 y, 100 y; đã cắt 49,84 m ở cây 109 y
const BUY = { type: "buy", at: Date.now() - 9e7, by: "x", byName: "X", supId: "v2", supplier: "NCC Vải", method: "cash", paid: 0, lines: [{ mat: "V1", qty: 191.11, price: 40000 }], fab: { unit: "y", factor: 0.9144, cny: 10, rate: 3500, cur: "vnd", total: 7644400, rolls: 2, q: 209, cols: [{ color: "Đen", rolls: 2, q: 209, rl: [109, 100], m: 191.11 }] } };
const USE = { type: "use", at: Date.now() - 8e7, by: "x", byName: "X", lines: [{ mat: "V1", qty: 49.84, price: 40000 }], fcol: { V1: { "Đen": 49.84 } }, froll: { V1: { "b1:0:0": 49.84 } } };
const CAT = { mats: { ...MATS, V1: { ...MATS.V1, stock: 141.27 } }, matmv: { b1: BUY, u1: USE } };

tc("YD-01", "CR-039", "Cao", "Vải nhập theo yard: từng cây và tổng đều hiện yard, mét", { given: "V1 Đen: cây 109 y và 100 y, đã cắt 49,84 m ở cây 109 y", steps: "Xem chi tiết mã, Từng cây, Tồn theo màu, Mã vải, bản in", expect: "Cây 109 y còn 54,49 y / 49,83 m; tổng 154,49 y / 141,27 m ở mọi màn", seed: DB(CAT) }, async ({ p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("!!MATS.V1&&MMV.length===2&&INV_FULL")); const o = {}; __ev("fabView('V1')"); await T.sl(150); o.v = T.text("#sh");
    for (const t of ["cay", "ton", "ma"]) { __ev(`fabHub('${t}')`); await T.sl(150); o[t] = T.text("#sh"); } __ev("fabHub('ton')"); await T.sl(100); const d = document.createElement("div"); d.innerHTML = __ev("fbPdf()"); o.pdf = d.innerText; o.cells = [...d.querySelectorAll("tr")].map((x) => [...x.children].reduce((a, c) => a + c.colSpan, 0)); return o; });
  has(r.v, "54,49 y / 49,83 m", "cây trong chi tiết"); has(r.v, "154,49 y / 141,27 m", "tổng trong chi tiết"); has(r.cay, "Còn 54,49 y / 49,83 m", "từng cây"); has(r.cay, "Tổng còn 154,49 y / 141,27 m", "tổng mã"); has(r.ton, "154,49 y / 141,27 m", "tổng kho"); has(r.ton, /Yard còn/i, "cột"); has(r.ma, "154,49 y / 141,27 m", "thẻ mã"); has(r.pdf, "154,49", "bản in"); eq([...new Set(r.cells)], [12], "số cột bản in");
});
tc("YD-02", "CR-039", "Cao", "Mã có cả vải theo yard và theo mét: tổng yard chỉ tính cây theo yard", { given: "Thêm một lô 50 m nhập theo mét", steps: "Xem chi tiết V1 và mã V2 chỉ nhập theo mét", expect: "191,27 m (trong đó 154,49 y); V2 chỉ hiện mét", seed: DB({ mats: { ...MATS, V1: { ...MATS.V1, stock: 191.27 }, V2: { ...MATS.V2, stock: 30 } }, matmv: { ...CAT.matmv, b2: { ...BUY, lines: [{ mat: "V1", qty: 50, price: 40000 }], fab: { unit: "m", factor: 1, cols: [{ color: "Đen", rolls: 1, q: 50, rl: [50], m: 50 }] } }, b3: { ...BUY, lines: [{ mat: "V2", qty: 30, price: 1 }], fab: { unit: "m", factor: 1, cols: [{ color: "Đen", rolls: 1, q: 30, rl: [30], m: 30 }] } } } }) }, async ({ p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("MMV.length===4&&INV_FULL")); __ev("fabView('V1')"); await T.sl(150); const a = T.text("#sh"); __ev("fabView('V2')"); await T.sl(150); return [a, T.text("#sh .tot"), T.text("#sh .fcg")]; });
  has(r[0], "191,27 m (trong đó 154,49 y)", "tổng lẫn"); has(r[1], /Còn\s*30 m/, "mã theo mét"); yes(!/ y\b/.test(r[1] + r[2]), "mã theo mét lại hiện yard: " + r[2]);
});
tc("YD-03", "CR-039", "TB", "Màn chọn cây khi cắt và phiếu cắt hiện yard", { given: "Như YD-01", steps: "Mở chọn cây lấy ra cắt; xem phần vải của phiếu cắt", expect: "Cây hiện 54,49 y / 49,83 m; phiếu có dòng yard dưới số mét; phiếu cũ không có quy đổi thì giữ nguyên", seed: DB(CAT) }, async ({ p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("MMV.length===2&&INV_FULL")); __ev("PRD.fabs=['V1'];fabRollPick('V1','Đen')"); await T.sl(150); const a = T.text("#frpl"), h = (k) => { const d = document.createElement("div"); d.innerHTML = __ev(`fabBalHTML({V1:{code:'V1',name:'',per:{},need:1,pulled:99.67,t:49.84,left:0,short:0,over:0,price:1,rolls:[{key:'a',color:'Đen',yard:109,unit:'y',${k}start:99.67,used:49.84}]}})`); return d.textContent; }; return [a, h("k:0.9144,"), h("")]; });
  has(r[0], "còn 54,49 y / 49,83 m", "chọn cây"); has(r[1], "54,51 y", "phiếu cắt"); yes(!/54,51/.test(r[2]), "phiếu cũ");
});
tc("YD-04", "CR-040", "Cao", "Tồn đầu kỳ: gõ nhiều cây theo yard, quy đổi sửa được", { given: "V1 giá 40.000", steps: "Màu Đen gõ 109 98,5 102; đổi quy đổi 0,9 rồi về 0,9144; Lưu", expect: "3 cây, 309,5 y, 283,01 m; 0,9 ra 278,55 m; lưu xong tồn có đúng 3 cây; Vốn ban đầu +11.320.280", seed: DB() }, async ({ s, p }) => {
  await mo(p, "f"); const v0 = await p.ev("voData().all");
  const r = await p.run(async () => { const y = '#otw [data-kpoyd="V1"][data-c="Đen"]', k = '#otw [data-kpoyk="V1"][data-c="Đen"]', B = T.q(y).closest("[data-kpoyb]"), st = () => B.querySelector("[data-kpoys]").innerText, k0 = T.q(k).value; T.set(y, "109 98,5 102"); const a = st(), m = B.nextElementSibling.querySelector('[data-f="m"]'), off = m.disabled; T.set(k, "0,9"); const b = st(); T.set(k, "0,9144"); __ev("otDraw()"); await T.sl(80); return { k0, a, off, b, giu: T.q(y).value, sum: T.text("#otsum"), scroll: document.querySelector("#otw").scrollWidth - document.querySelector("#otw").clientWidth }; });
  eq([r.k0, r.a, r.off, r.giu], ["0,9144", "3 cây · 309,5 y = 283,01 m", true, "109 98,5 102"], "ô yard"); has(r.b, "278,55 m", "đổi quy đổi"); has(r.sum, "11.320.280", "tổng"); yes(r.scroll <= 0, "tràn ngang " + r.scroll);
  const t = await luu(p); yes(s.all("mats").V1.stock === 283.007, "chưa lưu: " + t); eq(ot(s).map((x) => [x.yk, x.val, x.cols]), [[0.9144, 11320280, [{ color: "Đen", m: 283.007, n: 3, yd: [109, 98.5, 102] }]]], "dòng đầu kỳ");
  const e = await p.run(async () => { await T.until(() => __ev("OT.rows.length===1")); const h = T.text("#otw"); __ev("fabView('V1')"); await T.sl(150); return { h, v: T.text("#sh"), r: __ev("fabRolls('V1').map(r=>[r.q,r.unit,r.left])"), o: __ev("voData().all") }; });
  eq(e.r, [[109, "y", 99.67], [98.5, "y", 90.068], [102, "y", 93.269]], "từng cây"); has(e.v, "309,5 y / 283,01 m", "chi tiết"); has(e.h, "3 cây, 309,5 y", "lịch sử"); eq(e.o - v0, 11320280, "Vốn ban đầu");
});
tc("YD-05", "CR-040", "Cao", "Chỉ điền tổng mét thì như cũ; xóa số yard thì mở lại ô mét", { given: "", steps: "Gõ yard rồi xóa; điền 120 m, 2 cây; Lưu", expect: "Hai cây 60 m, không có yard", seed: DB() }, async ({ s, p }) => {
  await mo(p, "f"); const r = await p.run(async () => { const y = '#otw [data-kpoyd="V1"][data-c="Đen"]', m = '#otw [data-otf="V1"][data-c="Đen"][data-f="m"]', n = '#otw [data-otf="V1"][data-c="Đen"][data-f="n"]'; T.set(y, "50"); const a = [T.q(m).value, T.q(n).value]; T.set(y, ""); const b = [T.q(m).value, T.q(m).disabled]; T.set(m, "120"); T.set(n, "2"); return [a, b]; });
  eq(r, [["45,72", "1"], ["", false]], "ô mét"); await luu(p); eq([ot(s)[0].cols, "yk" in ot(s)[0], s.all("mats").V1.stock], [[{ color: "Đen", m: 120, n: 2 }], false, 120], "đã lưu"); eq(await p.ev("fabRolls('V1').map(r=>[r.unit,r.left])"), [["m", 60], ["m", 60]], "từng cây");
});
tc("YD-06", "CR-040", "Cao", "Gõ sai số yard hoặc quy đổi: báo đúng chỗ sai, không lưu", { given: "", steps: "Gõ 109 9a 0; rồi 109 với quy đổi trống", expect: "Báo đỏ, bấm Lưu không ghi gì", seed: DB() }, async ({ s, p }) => {
  await mo(p, "f"); const y = '#otw [data-kpoyd="V1"][data-c="Be"]', k = '#otw [data-kpoyk="V1"][data-c="Be"]';
  has(await p.run((y) => { T.set(y, "109 9a 0"); return T.q(y).closest("[data-kpoyb]").innerText; }, y), "“9a” không đúng", "báo tại ô"); has(await luu(p), "V1 Be", "báo khi lưu"); eq(ot(s).length, 0, "không lưu");
  await p.run((y, k) => { T.set(y, "109"); T.set(k, ""); }, y, k); has(await luu(p), "1 yard", "thiếu quy đổi"); eq(ot(s).length, 0, "không lưu");
});
tc("YD-07", "CR-040", "Cao", "Tìm mã vải, NVL không dấu; số đã điền vẫn còn", { given: "Vải Kaki, Thô đũi; NVL Kẹp tóc, Cúc áo", steps: "Điền V1; tìm tho; xóa chữ tìm; sang NVL tìm kep", expect: "Lọc đúng mã, số ở V1 còn nguyên và vẫn được lưu", seed: DB() }, async ({ s, p }) => {
  await mo(p, "f"); const L = (c) => `[...document.querySelectorAll("#otw .${c}")].map(x=>x.querySelector("b").textContent)`;
  const r = await p.run(async (L) => { T.set('#otw [data-kpoyd="V1"][data-c="Đen"]', "100"); T.set("#otq", "tho"); await T.sl(80); const a = eval(L[0]); T.set("#otq", "zzz"); await T.sl(80); const z = T.text("#otw"); T.set("#otq", ""); await T.sl(80); const b = [eval(L[0]), T.q('#otw [data-kpoyd="V1"][data-c="Đen"]').value]; T.set("#otq", "tho"); await T.sl(50); await T.sel('#otw [data-ott="m"]'); await T.sl(80); T.set("#otq", "kep"); await T.sl(80); return [a, z, b, eval(L[1])]; }, [L("otf"), L("otm")]);
  eq([r[0], r[2], r[3]], [["V2"], [["V1", "V2"], "100"], ["K1"]], "lọc"); has(r[1], "Không có mã vải nào khớp", "không khớp"); await luu(p); eq(s.all("mats").V1.stock, 91.44, "số bị ẩn vẫn lưu");
});
tc("YD-08", "CR-040, CR-030", "TB", "Form Tạo mã vải nhập theo yard: tồn đầu kỳ giữ số yard", { given: "", steps: "Tạo mã V09 theo yard, Đen 100 và 50 y", expect: "Hai cây 100 y, 50 y; 137,16 m", seed: DB() }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("!!MATS.V1&&INV_FULL")); __ev("fabHub('ma')"); await T.sl(150); await T.sel("#sh [data-kpfbm]"); await T.until(() => T.q("#kpmv")); T.set("#fbc", "V09"); await T.sel('#sh [data-fu="y"]'); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); T.set(T.q('#sh [data-frp="0"]'), "100 50"); await T.sl(80); T.set("#fby", "10"); T.set("#fbr", "3500"); await T.sl(100); await T.sel("#sh [data-fbok]"); await T.sl(1200); });
  eq([s.all("mats").V09?.stock, ot(s)[0]?.yk, ot(s)[0]?.cols], [137.16, 0.9144, [{ color: "Đen", m: 137.16, n: 2, yd: [100, 50] }]], "đã lưu");
});
