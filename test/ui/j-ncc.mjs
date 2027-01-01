// Nhập hàng phải ghi nhà cung cấp; tiền trả dư, trả trước tính vào vốn (CR-021)
import { tc, eq, has, yes, base, move, units } from "./tc.mjs";

const mat = (code, o = {}) => ({ code, name: "NVL " + code, unit: "cuộn", buyUnit: "cuộn", per: 1, price: 20000, stock: 10, norm: 0, createdAt: 1, ...o });
const SEED = (o = {}) => ({ ...base(), matskip: {}, mats: { CHI: mat("CHI") }, msup: { v1: { name: "NCC Chỉ", fab: false, createdAt: 1 }, v2: { name: "NCC Vải", fab: true, createdAt: 1 } }, ...o });
const ready = (p) => p.run(() => T.until(() => __ev("!!P['AO-01']&&Object.keys(MATS).length>0&&Object.keys(MSUP).length>1"), 8000, "dữ liệu"));
// Lập phiếu nhập hàng đến màn kiểm tra: nút Tiếp còn khóa không, chữ trên màn
const nhap = (p, o) => p.run(async (o) => { await T.slipFill({ type: "in", cells: { "Đen|S": 2 }, ...o }); await T.slipMoney({ unit: 100000, paid: 0 }); await T.sl(150); const b = T.q("#sh [data-ok]"); return { off: !!b?.disabled, txt: T.n(document.querySelector("#sh")) }; }, o);
const muaNvl = (p, sup) => p.run(async (sup) => {
  __ev("matMove('buy')"); await T.sl(250); const R = (f) => [...document.querySelectorAll(`#sh [data-f="${f}"]`)];
  T.set(R("mat")[0], "CHI"); await T.sl(120); T.set(R("qty")[0], 5); T.set(R("price")[0], 30000); await T.sl(60);
  if (sup) { T.set("#mmsup", sup); await T.sl(80); }
  const k = T.toasts.length; await T.sel("#sh [data-mmok]"); await T.asks(3); await T.sl(500); return T.toasts.slice(k).map((x) => x.s).join("|") + " | " + T.n(document.querySelector("#sh") || document.body);
}, sup);
const nhapVai = (p, sup) => p.run(async (sup) => {
  __ev("fabForm('')"); await T.sl(300); T.set("#fbc", "V01"); T.set("#fbn", "Vải"); await T.sel('#sh [data-fu="m"]'); await T.sl(100); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); await T.sl(80); await T.roll([60, 40]); T.set("#fby", 40000); if (T.q("#fbr")) T.set("#fbr", 1);
  if (sup) T.set("#fbsup", sup); await T.sl(150);
  const k = T.toasts.length; await T.sel("#sh [data-fbok]"); await T.asks(3); await T.sl(700); return T.toasts.slice(k).map((x) => x.s).join("|") + " | " + T.n(document.querySelector("#sh") || document.body);
}, sup);

tc("NC-01", "CR-021 A", "Cao", "Nhập hàng chưa chọn nhà cung cấp: không lưu được; chọn rồi thì lưu", { given: "Có NCC Một", steps: "Phiếu nhập 2 cái × 100.000, không chọn NCC; rồi chọn NCC Một", expect: "Không chọn: nút Tiếp khóa, báo Chưa chọn nhà cung cấp; chọn NCC Một: lưu được, nợ NCC 200.000", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  const r = await nhap(p, { nosup: true }); eq(r.off, true, "nút Tiếp khóa"); has(r.txt, /Chưa chọn nhà cung cấp/, "chữ báo"); eq(s.list("moves").length, 0, "số phiếu");
  const r2 = await nhap(p, { partner: "n1" }); eq(r2.off, false, "nút Tiếp mở"); await p.run(() => T.slipSave());
  eq([s.list("moves").length, s.list("moves")[0]?.partner, await p.ev("balance('n1')")], [1, "n1", -200000], "phiếu, NCC, nợ NCC");
});
tc("NC-02", "CR-021 A", "Cao", "Mua NVL chưa chọn nhà cung cấp: không lưu được", { given: "Có NCC Chỉ", steps: "Mua 5 cuộn chỉ × 30.000, không chọn NCC; rồi chọn NCC Chỉ", expect: "Không chọn: báo Chưa chọn nhà cung cấp, không có phiếu; chọn: lưu được", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  const t = await muaNvl(p, ""); has(t, /Chưa chọn nhà cung cấp/, "chữ báo"); eq(s.list("matmv").length, 0, "số phiếu");
  await p.ev("(close(),sheetDirty=false,1)"); await muaNvl(p, "v1"); eq([s.list("matmv").length, s.list("matmv")[0]?.supId], [1, "v1"], "phiếu, NCC");
});
tc("NC-03", "CR-021 A", "Cao", "Nhập vải chưa chọn nhà cung cấp: không lưu được, không còn coi là đã trả đủ", { given: "Có NCC Vải", steps: "Nhập vải 2 cây, không chọn NCC; rồi chọn NCC Vải", expect: "Không chọn: báo Chưa chọn nhà cung cấp, không có phiếu, Tồn quỹ không đổi; chọn: lưu được", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  const t = await nhapVai(p, ""); has(t, /Chưa chọn nhà cung cấp/, "chữ báo"); eq([s.list("matmv").length, await p.ev("tqData(Date.now()+1e6).all")], [0, 0], "số phiếu, tồn quỹ");
  await p.ev("(close(),sheetDirty=false,1)"); await nhapVai(p, "v2"); eq([s.list("matmv").length, s.list("matmv")[0]?.supId], [1, "v2"], "phiếu, NCC");
});
tc("NC-04", "CR-021 A", "Vừa", "Phiếu cũ không ghi nhà cung cấp hiện trong Phiếu còn thiếu thông tin", { given: "Phiếu nhập hàng cũ và phiếu mua NVL cũ không có NCC", steps: "Mở Phiếu còn thiếu thông tin", expect: "Có 2 phiếu, ghi chưa chọn nhà cung cấp", seed: SEED({ moves: { a: move("in", [["Đen", "S", 1, 100000]], { at: Date.now() - 864e5 }) }, matmv: { b: { type: "buy", lines: [{ mat: "CHI", qty: 1, price: 20000 }], paid: 20000, method: "cash", at: Date.now() - 864e5, by: "demo-owner" } } }) }, async ({ p }) => {
  await ready(p); await p.run(() => T.until(() => __ev("MV.length===1&&MMV.length===1"), 8000, "phiếu cũ"));
  const t = await p.run(async () => { await T.home(); await T.sl(600); const b = T.q("#kpbbar"); const bar = b ? T.n(b) : ""; if (b) { b.click(); await T.sl(400); } return bar + " | " + T.n(document.querySelector("#kpbl") || document.body); });
  has(t, /2 phiếu còn thiếu/, "thanh báo"); has(t, /chưa chọn nhà cung cấp/i, "lý do"); has(t, /Mua NVL/, "tên phiếu NVL");
});

// Phần B: đọc vtData() trước, sau một lần ghi tiền
const vt = (p) => p.ev("(()=>{const v=vtData();return {net:v.net,tq:v.tq,pre:v.pre,khDu:v.khDu,nccH:v.nccH,nccM:v.nccM,xuong:v.xuong}})()");
const pay = (o) => ({ method: "cash", note: "", at: Date.now() - 1000, by: "demo-owner", byName: "Chủ", ...o });
const wait = (p, code) => p.run((code) => T.until(() => __ev(code), 8000, code), code);
const SB = (o = {}) => SEED({ ...units, partners: { ...base().partners, n2: { kind: "supplier", name: "NCC Hai", createdAt: 4 } }, moves: { a: move("in", [["Đen", "S", 60, 100000]], { partner: "n1", at: Date.now() - 864e5 }) }, ...o });

tc("NC-05", "CR-021 B", "Cao", "Trả NCC hàng nhiều hơn số nợ: vốn sau khi trả hết nợ không đổi", { given: "Nợ NCC Một 6.000.000", steps: "Trả NCC Một 10.000.000", expect: "Tồn quỹ −10.000.000, nợ NCC 0, đã trả trước 4.000.000, Sau khi trả hết nợ không đổi", seed: SB() }, async ({ s, p }) => {
  await ready(p); await wait(p, "MV.length===1"); const a = await vt(p); eq([a.nccH, a.pre], [6000000, 0], "trước khi trả");
  await s.post("/api/set", { c: "payments", id: "y1", data: pay({ partner: "n1", dir: "out", amount: 10000000 }) }); await wait(p, "PY.length===1");
  const b = await vt(p); eq([b.tq - a.tq, b.nccH, b.pre, b.net], [-10000000, 0, 4000000, a.net], "tồn quỹ đổi, nợ, trả trước, vốn sau khi trả hết nợ");
});
tc("NC-06", "CR-021 B", "Cao", "Trả trước NCC NVL khi chưa mua gì, rồi mua chịu đúng số đó: hết nợ", { given: "NCC Chỉ chưa có phiếu nào", steps: "Trả trước 5.000.000; rồi có phiếu mua chịu 5.000.000", expect: "Sau khi trả: trả trước 5.000.000, vốn không đổi; sau khi mua: trả trước 0, nợ 0", seed: SB() }, async ({ s, p }) => {
  await ready(p); const a = await vt(p);
  await s.post("/api/set", { c: "msupay", id: "q1", data: pay({ sup: "v1", supName: "NCC Chỉ", amount: 5000000 }) }); await wait(p, "MSPAY.length===1");
  const b = await vt(p); eq([b.pre, b.nccM, b.net], [5000000, 0, a.net], "sau khi trả trước");
  await s.post("/api/set", { c: "matmv", id: "b1", data: { type: "buy", lines: [{ mat: "CHI", qty: 250, price: 20000 }], supId: "v1", supplier: "NCC Chỉ", method: "cash", paid: 0, at: Date.now(), by: "demo-owner" } }); await wait(p, "MMV.length===1");
  const c = await vt(p); eq([c.pre, c.nccM], [0, 0], "sau khi mua chịu");
});
tc("NC-07", "CR-021 B", "Cao", "Khách đang hết nợ trả dư: shop còn nợ khách, vốn không đổi", { given: "Khách Một hết nợ", steps: "Khách Một trả 1.000.000", expect: "Tồn quỹ +1.000.000, Khách trả trước, trả dư 1.000.000, Sau khi trả hết nợ không đổi", seed: SB() }, async ({ s, p }) => {
  await ready(p); await wait(p, "MV.length===1"); const a = await vt(p);
  await s.post("/api/set", { c: "payments", id: "y2", data: pay({ partner: "k1", dir: "in", amount: 1000000 }) }); await wait(p, "PY.length===1");
  const b = await vt(p); eq([b.tq - a.tq, b.khDu, b.net], [1000000, 1000000, a.net], "tồn quỹ đổi, khách trả dư, vốn");
});
tc("NC-08", "CR-021 B", "Cao", "Nợ người này, trả dư người kia: không bù trừ; màn Vốn thực tế hiện hai dòng mới", { given: "Nợ NCC Một 6.000.000; xưởng May đang 0", steps: "Trả NCC Hai 2.000.000, trả trước xưởng May 500.000; mở Vốn thực tế", expect: "Nợ NCC 6.000.000, trả trước 2.500.000; màn có dòng Đã trả trước cho nhà cung cấp, xưởng và Khách trả trước, trả dư", seed: SB({ mpay: { z1: pay({ unit: "m1", amount: 500000 }) }, payments: { y3: pay({ partner: "n2", dir: "out", amount: 2000000 }) } }) }, async ({ p }) => {
  await ready(p); await wait(p, "MV.length===1&&PY.length===1&&MPY.length===1"); const a = await vt(p); eq([a.nccH, a.pre], [6000000, 2500000], "nợ, trả trước");
  const t = await p.run(async () => { __ev("vtView()"); await T.sl(300); return T.n(document.querySelector("#sh")); });
  has(t, /Đã trả trước cho nhà cung cấp, xưởng\s*2\.500\.000/, "dòng trả trước"); has(t, /Khách trả trước, trả dư/, "dòng khách trả dư");
});
tc("NC-09", "CR-021 B", "Vừa", "Màn Shop đang nợ NCC, tiền công có tổng Đang trả trước", { given: "Nợ NCC Một 6.000.000; trả dư NCC Hai 2.000.000, xưởng May 500.000", steps: "Mở Shop đang nợ NCC, tiền công", expect: "Tổng đang nợ 6.000.000; Đang trả trước 2.500.000, ghi NCC Hai, Xưởng May", seed: SB({ mpay: { z1: pay({ unit: "m1", amount: 500000 }) }, payments: { y3: pay({ partner: "n2", dir: "out", amount: 2000000 }) } }) }, async ({ p }) => {
  await ready(p); await wait(p, "MV.length===1&&PY.length===1&&MPY.length===1");
  const t = await p.run(async () => { __ev("debtAll()"); await T.sl(300); return T.n(document.querySelector("#dtall")); });
  has(t, /Tổng đang nợ\s*6\.000\.000/, "tổng nợ"); has(t, /Đang trả trước\s*2\.500\.000/, "tổng trả trước"); has(t, /NCC Hai/, "tên NCC"); has(t, /Xưởng May/, "tên xưởng");
});
