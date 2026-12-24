// CR-041: cước nhập vải nợ bên vận chuyển riêng; nợ nhà cung cấp vải bằng tệ hiện cả tệ và đồng
import { tc, eq, has, yes, near, base } from "./tc.mjs";

const V1 = { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, colors: ["Đen"], at: 1 };
const DB = (o = {}) => ({ ...base({}, { cost: 0 }), mats: { V1 }, msup: { v: { name: "NCC Vải", fab: true, createdAt: 1 } }, carriers: { xt: { name: "Xe Tùng", at: 1 }, xh: { name: "Xe Hải", at: 2 } }, ...o });
const ready = (p) => p.run(() => T.until(() => __ev("!!MATS.V1&&!!MSUP.v&&!!P['AO-01']") && Object.keys(kpRaw("carriers")).length > 1).then(() => T.sl(3200)));
// Nợ NCC, nợ bên vận chuyển, tồn quỹ, chi phí, vốn sau khi trả hết nợ, lãi
const so = (p) => p.ev("(()=>{const v=vtData(),q=tqData(Date.now()+864e5);return {ncc:supStat('v').owe,xt:kpVc.stat('xt').owe,xh:kpVc.stat('xh').owe,tq:q.cash+q.bank,chi:capSum(CAPS,'exp'),net:v.net,owe:v.owe,vc:v.vc}})()");
const nhap = (p, o) => p.run(async (o) => {
  __ev(o.edit ? "close();matEdit(MMV.find(x=>x.type==='buy'))" : "close();fabForm('V1')"); await T.sl(250);
  if (!o.edit) { await T.sel('#sh [data-fu="m"]'); await T.sel(`#sh [data-tgf="${o.rate ? "cny" : "vnd"}"]`); T.set(T.q('#sh [data-fr="0|color"]'), "Đen"); T.set(T.q('#sh [data-frl="0|0"]'), "100"); T.set("#fbsup", "v"); T.set("#fby", o.gia); if (o.rate) T.set("#fbr", o.rate); if (o.shipTe) await T.sel('#sh [data-tgk="cny"]'); }
  if (o.ship) T.set("#fbs", o.ship); await T.sl(120);
  if (o.car) { await T.sel("#kpfr-b"); await T.sl(150); await T.sel(`#kpvcov [data-kpvcto="${o.car}"]`); await T.sl(150); }
  if (o.tra) T.set("#kpfr-pd", o.tra); if (o.du) await T.sel("#sh [data-kpfrf]"); if (o.nccDu) await T.sel("#sh [data-fbpf]"); await T.sl(120);
  const t = [T.q("#fbowe").textContent, T.q("#kpfr").textContent, T.q("#fbt").value, document.documentElement.scrollWidth <= innerWidth && T.q("#sh").scrollWidth <= T.q("#sh").clientWidth + 1], k = T.toasts.length;
  await T.sel("#sh [data-fbok]"); await T.sl(150); if (o.edit) await T.asks(2); await T.sl(1700); return { t, toast: T.toasts.slice(k).map((x) => x.s).join("|") };
}, o);

tc("CU-01", "CR-041 nghiệm thu 1, 2", "Cao", "Nhập vải 3.500.000, cước 500.000: hai khoản nợ riêng; trả cước 200.000 chỉ trừ nợ bên vận chuyển", { given: "NCC Vải, Xe Tùng, Xe Hải", steps: "Nhập V1 100 m × 35.000, cước 500.000; lưu khi chưa chọn bên vận chuyển; chọn Xe Tùng, lưu; trả Xe Tùng 200.000; hủy lần trả", expect: "Lần đầu báo chọn, không có phiếu; nợ NCC 3.500.000, Xe Tùng 500.000, giá vốn lô 4.000.000, chi phí 0; trả xong quỹ −200.000, Xe Tùng 300.000; hủy thì về cũ", seed: DB() }, async ({ s, p }) => {
  await ready(p); const a = await so(p);
  const r = await nhap(p, { gia: "35000", ship: "500000" }); has(r.toast, /chọn đơn vị vận chuyển/, "câu báo"); eq(s.list("matmv").length, 0, "chưa có phiếu");
  const r2 = await nhap(p, { gia: "35000", ship: "500000", car: "xt" }); has(r2.t[0], "3.500.000", "nợ NCC ở form"); has(r2.t[1], /còn nợ 500\.000 đ với Xe Tùng/, "nợ cước ở form"); has(r2.t[2], "4.000.000", "tổng tiền"); yes(r2.t[3], "form tràn ngang");
  const m = s.list("matmv")[0]; eq([m.lines[0].price, m.paid, m.frt], [40000, 0, { car: "xt", paid: 0, method: "cash" }], "phiếu"); eq(s.all("mats").V1.price, 40000, "giá vốn");
  const b = await so(p); eq([b.ncc, b.xt, b.xh, b.tq - a.tq, b.chi, b.net - a.net, b.owe - a.owe], [3500000, 500000, 0, 0, 0, 0, 4000000], "sau khi nhập");
  const doc = await p.run(async () => { __ev("close();invDoc('m',MMV[0].id)"); await T.sl(200); return T.text("#ivdoc"); }); has(doc, /cước 500\.000 đ.*Xe Tùng/s, "phiếu"); has(doc, /Còn nợ nhà cung cấp\s*3\.500\.000/, "nợ trên phiếu");
  const all = await p.run(async () => { __ev("close();debtAll()"); await T.sl(200); return T.text("#dtall"); }); has(all, "4.000.000", "tổng công nợ"); has(all, "Xe Tùng", "có bên vận chuyển");
  const v = await p.run(async () => { __ev("close();kpVc.view('xt')"); await T.sl(200); const t = T.text("#sh"); await T.sel('#sh [data-kpvcpay="xt"]'); T.set("#kpvc-amt", 200000); await T.sel("#sh [data-kpvcpaid]"); await T.sl(900); return t; }); has(v, /Nhập vải V1/, "chuyến");
  const c = await so(p); eq([c.ncc, c.xt, c.tq - b.tq, c.chi, c.net - b.net], [3500000, 300000, -200000, 0, 0], "sau khi trả cước");
  has(await p.run(() => JSON.stringify(__ev("tqDetail(Date.now()+864e5)"))), "Trả cước nhập vải", "chi tiết Tồn quỹ");
  await p.run(async () => { await T.until(() => T.q("#sh [data-kpvcun]"), 4000, "nút Hủy"); await T.sel("#sh [data-kpvcun]"); await T.asks(3, 500); await T.sl(1000); }); const d = await so(p); eq([d.xt, d.tq], [500000, a.tq], "hủy lần trả");
});
tc("CU-02", "CR-041 nghiệm thu 3", "Cao", "Sửa cước, xóa phiếu, khôi phục: hai công nợ, giá vốn về đúng số", { given: "Phiếu vải 3.500.000, cước 500.000, trả ngay 200.000 cho Xe Tùng", steps: "Sửa cước thành 700.000; xóa phiếu; khôi phục", expect: "Sửa: nợ Xe Tùng 500.000, NCC không đổi, giá 42.000; xóa: NCC 0, trả trước Xe Tùng 200.000; khôi phục về như trước khi xóa", seed: DB() }, async ({ s, p }) => {
  await ready(p); const a = await so(p); await nhap(p, { gia: "35000", ship: "500000", car: "xt", tra: "200000" });
  let b = await so(p); eq([b.ncc, b.xt, b.tq - a.tq, b.net - a.net], [3500000, 300000, -200000, 0], "nhập, trả ngay 200.000");
  await nhap(p, { edit: true, ship: "700000" }); b = await so(p); eq([b.ncc, b.xt, b.tq - a.tq, s.list("matmv")[0].lines[0].price, s.all("mats").V1.price], [3500000, 500000, -200000, 42000, 42000], "sau khi sửa");
  const ask = await p.run(async () => { __ev("close();invDoc('m',MMV[0].id)"); await T.sl(200); await T.sel("#sh [data-idel]"); await T.sl(200); const t = document.body.innerText; await T.asks(3); await T.sl(1500); return t; }); has(ask, /giữ là tiền trả trước/, "câu hỏi khi xóa");
  b = await so(p); eq([b.ncc, b.xt, b.tq - a.tq, b.net - a.net, s.list("matmv").length], [0, -200000, -200000, 0, 0], "sau khi xóa");
  await p.run(async () => { const L = await __ev("db.collection('logs').get()"); const d = L.docs.map((x) => ({ id: x.id, ...x.data() })).find((x) => x.kind === "matmv"); window.__lg = d; __ev("restoreLog(window.__lg)"); await T.sl(200); await T.asks(3); await T.sl(1800); });
  b = await so(p); eq([b.ncc, b.xt, b.tq - a.tq, s.all("mats").V1.stock], [3500000, 500000, -200000, 100], "sau khi khôi phục");
});
tc("CU-03", "CR-041 nghiệm thu 4", "Cao", "Nợ 1.000 tệ, trả 400 tệ × 3.600: quỹ giảm 1.440.000, mọi màn cùng ghi còn 600 tệ", { given: "", steps: "Nhập V1 100 m × 10 tệ × 3.500, cước 500.000 nợ Xe Tùng; trả NCC 400 tệ × 3.600; xem các màn công nợ", expect: "Ô trả mở sẵn ở tệ; quỹ −1.440.000; nợ 600 tệ ≈ 2.100.000 đ ở danh sách, chi tiết, công nợ, bảng nợ, file xuất; giá vốn 40.400", seed: DB() }, async ({ s, p }) => {
  await ready(p); const a = await so(p); await nhap(p, { gia: "10", rate: "3500", ship: "500000", car: "xt" }); eq([(await so(p)).ncc, (await so(p)).xt], [3500000, 500000], "nợ lúc nhập");
  const on = await p.run(async () => { __ev("close();supPay('v')"); await T.sl(200); const on = !!T.q("#tpc"); T.set("#tpc", "400"); T.set("#tpr", "3600"); await T.sel("#sh [data-pyok]"); await T.asks(1); await T.sl(1600); return on; }); yes(on, "ô trả mở sẵn ở tệ");
  const b = await so(p); eq([b.ncc, b.xt, a.tq - b.tq], [2100000, 500000, 1440000], "sau khi trả"); near(s.list("matmv")[0].lines[0].price, 40400, "giá vốn", 0.01);
  const M = await p.run(async () => { const o = {}; const at = async (k, js, sel) => { __ev(js); await T.sl(350); o[k] = T.text(sel); }; await at("chi tiết", "close();supView('v')", "#isvw"); await at("công nợ", "close();debtSup('v')", "#dtv"); await at("tổng công nợ", "close();debtAll()", "#dtall"); await at("bảng nợ", "close();dbList('fab')", "#dblw"); await at("sổ nợ", "close();dbOpen('fab','v')", "#dbdw"); await at("màn trả", "close();supPay('v')", "#sh"); __ev("close();KK='fab';renderPartners()"); await T.sl(300); o["danh sách vải"] = document.getElementById("klist").textContent; return o; });
  for (const [k, t] of Object.entries(M)) has(t, /600 tệ/, k); for (const k of ["chi tiết", "công nợ", "tổng công nợ", "bảng nợ", "sổ nợ", "danh sách vải"]) has(M[k], /600 tệ ≈ 2\.100\.000/, k);
});
tc("CU-04", "CR-041 cước bằng tệ", "Cao", "Cước 100 tệ nợ Xe Tùng: hiện tệ và đồng, trả theo tỷ giá hôm trả, giá vốn theo tiền thực trả", { given: "", steps: "Nhập V1 100 m × 10 tệ × 3.500, cước 100 tệ; trả Xe Tùng 40 tệ × 3.600; mở sửa phiếu, lưu", expect: "Nợ NCC 3.500.000, Xe Tùng 350.000 (100 tệ); trả xong quỹ −144.000, còn 60 tệ, giá 38.540; sửa không lệch", seed: DB() }, async ({ s, p }) => {
  await ready(p); const a = await so(p); await nhap(p, { gia: "10", rate: "3500", shipTe: true, ship: "100", car: "xt" }); let b = await so(p); eq([b.ncc, b.xt], [3500000, 350000], "nợ");
  const v = await p.run(async () => { __ev("close();kpVc.view('xt')"); await T.sl(200); const t = T.text("#sh"); await T.sel('#sh [data-kpvcpay="xt"]'); T.set("#kpvc-cny", "40"); T.set("#kpvc-rate", "3600"); await T.sl(80); const r = T.text("#kpvc-ra"); await T.sel("#sh [data-kpvcpaid]"); await T.sl(1600); return [t, r]; }); has(v[0], "100 tệ", "màn chi tiết"); has(v[1], "144.000", "số đồng");
  b = await so(p); eq([b.ncc, b.xt, a.tq - b.tq], [3500000, 210000, 144000], "sau khi trả"); near(s.list("matmv")[0].lines[0].price, 38540, "giá vốn", 0.01); near(b.net, a.net, "vốn", 1);
  await nhap(p, { edit: true }); b = await so(p); eq([b.ncc, b.xt], [3500000, 210000], "sửa không đổi gì"); near(s.list("matmv")[0].lines[0].price, 38540, "giá sau sửa", 0.01);
});
const OLD = { type: "buy", supId: "v", supplier: "NCC Vải", method: "cash", paid: 0, at: 1000, by: "demo-owner", byName: "A", lines: [{ mat: "V1", qty: 100, price: 40000, bq: 100, bu: "m", bp: 40000 }], fab: { unit: "m", factor: 1, cny: 35000, rate: 1, cur: "vnd", vnd: 3500000, ship: 500000, kg: 0, kgp: 0, total: 4000000, rolls: 1, q: 100, cols: [{ color: "Đen", rolls: 1, q: 100, rl: [100], m: 100 }] } };
tc("CU-05", "CR-041 nghiệm thu 5", "Cao", "Phiếu cũ giữ cước trong nợ NCC; sửa phiếu và chọn bên vận chuyển thì mới tách", { given: "Phiếu cũ 4.000.000 gồm cước 500.000", steps: "Xem số; mở sửa, lưu không chọn; mở sửa, chọn Xe Hải, lưu", expect: "Nợ NCC 4.000.000 tới khi chọn Xe Hải; rồi 3.500.000 và 500.000", seed: DB({ mats: { V1: { ...V1, stock: 100, price: 40000 } }, matmv: { b1: OLD } }) }, async ({ s, p }) => {
  await ready(p); let b = await so(p); eq([b.ncc, b.vc], [4000000, 0], "phiếu cũ"); const r = await nhap(p, { edit: true }); has(r.t[1], /đang tính chung trong nợ nhà cung cấp/, "lời nhắc"); b = await so(p); eq([b.ncc, b.vc, "frt" in s.all("matmv").b1], [4000000, 0, false], "lưu không chọn");
  await nhap(p, { edit: true, car: "xh" }); const c = await so(p); eq([c.ncc, c.xh, c.net], [3500000, 500000, b.net], "đã tách");
});
tc("CU-06", "CR-041 trả đủ ngay", "TB", "Trả đủ cước lúc nhập, không chọn bên vận chuyển: quỹ trừ ngay, không vào chi phí, không sửa thẳng được khoản tiền", { given: "", steps: "Nhập vải cước 500.000 bấm Trả đủ cước; mở khoản tiền ở Chi phí, vốn", expect: "Quỹ −500.000, chi phí 0, nợ NCC 3.500.000; khoản tiền không có nút Sửa, Xóa", seed: DB() }, async ({ p }) => {
  await ready(p); const a = await so(p); await nhap(p, { gia: "35000", ship: "500000", du: true }); const b = await so(p); eq([b.ncc, a.tq - b.tq, b.chi, b.vc, b.net - a.net], [3500000, 500000, 0, 0, 0], "số");
  const t = await p.run(async () => { __ev("close();invDoc('c',CAPS.find(x=>x.kind==='frt').id)"); await T.sl(200); return [T.text("#sh"), !!T.q("#sh [data-ied]"), !!T.q("#sh [data-idel]")]; }); has(t[0], /TRẢ CƯỚC NHẬP VẢI/, "tên khoản"); eq(t.slice(1), [false, false], "nút");
});
