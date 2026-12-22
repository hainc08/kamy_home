// Tự bù tiền mặt và tài khoản (CR-036): khoản chi vượt bên đã chọn thì phần thiếu tự trừ sang bên kia, tổng tồn quỹ không đổi
import { tc, eq, yes, base } from "./tc.mjs";

const AT = Date.now() - 600e3, TR = 1e6;
const open = (cash, bank) => ({ fundopen: { rows: [{ id: "o1", at: AT - 1000, cash, bank, note: "" }], at: AT - 1000, by: "demo-owner" } });
const py = (dir, partner, amount, method, at) => ({ dir, partner, amount, method, note: "", at, by: "demo-owner" });
const SEED = (o = {}) => ({ ...base(), settings: open(100e6, 100e6), payments: { a: py("out", "n1", 150e6, "cash", AT) }, ...o });
const q = (p) => p.ev(`(()=>{const T=Date.now()+${TR},r=tqData(T);return {cash:r.cash,bank:r.bank,all:r.all,toCash:(r.xf||{}).toCash||0,toBank:(r.xf||{}).toBank||0}})()`);
const ready = (p, n) => p.run((n) => T.until(() => __ev(`PY.length===${n}&&(FO.rows||[]).length===1`), 8000, "dữ liệu"), n);

tc("QB-01", "CR-036", "Cao", "Trả NCC 150tr tiền mặt khi tiền mặt chỉ có 100tr: phần thiếu tự trừ vào tài khoản", { given: "Tồn quỹ đầu kỳ tiền mặt 100.000.000, tài khoản 100.000.000; đã trả NCC Một 150.000.000 tiền mặt", steps: "Mở Tồn quỹ", expect: "Tiền mặt 0, tài khoản 50.000.000, tổng 50.000.000; đã tự trừ 50.000.000 từ tài khoản", seed: SEED() }, async ({ p }) => {
  await ready(p, 1);
  eq(await q(p), { cash: 0, bank: 50e6, all: 50e6, toCash: 50e6, toBank: 0 }, "tồn quỹ");
});
tc("QB-02", "CR-036", "Cao", "Thu tiền mặt sau khi đã tự trừ: vào tiền mặt, không trả lại tài khoản", { given: "Như QB-01, sau đó Khách Một trả 80.000.000 tiền mặt", steps: "Mở Tồn quỹ", expect: "Tiền mặt 80.000.000, tài khoản 50.000.000", seed: SEED({ payments: { a: py("out", "n1", 150e6, "cash", AT), b: py("in", "k1", 80e6, "cash", AT + 1000) } }) }, async ({ p }) => {
  await ready(p, 2);
  eq(await q(p), { cash: 80e6, bank: 50e6, all: 130e6, toCash: 50e6, toBank: 0 }, "tồn quỹ");
});
tc("QB-03", "CR-036", "Vừa", "Cả hai bên đều hết tiền: phần còn thiếu để âm ở bên đã chọn, không bù vượt số đang có", { given: "Tiền mặt 10.000.000, tài khoản 5.000.000; trả NCC 30.000.000 tiền mặt; rồi trả 1.000.000 chuyển khoản", steps: "Mở Tồn quỹ", expect: "Tiền mặt −15.000.000, tài khoản −1.000.000; đã tự trừ 5.000.000 từ tài khoản", seed: SEED({ settings: open(10e6, 5e6), payments: { a: py("out", "n1", 30e6, "cash", AT), b: py("out", "n1", 1e6, "transfer", AT + 1000) } }) }, async ({ p }) => {
  await ready(p, 2);
  eq(await q(p), { cash: -15e6, bank: -1e6, all: -16e6, toCash: 5e6, toBank: 0 }, "tồn quỹ");
});
tc("QB-04", "CR-036", "Cao", "Chi tiết Tồn quỹ và Kết sổ có dòng tự trừ; lưu khoản chi vượt quỹ thì báo đã trừ sang bên kia", { given: "Như QB-01", steps: "Mở chi tiết Tồn quỹ, Kết sổ ngày đó; ghi chi phí 30.000.000 tiền mặt", expect: "Chi tiết có dòng Tự trừ từ tài khoản bù tiền mặt 50.000.000, cộng đủ bằng tồn quỹ; Kết sổ có khoản cùng tên; lưu chi phí báo đã trừ 30.000.000 từ tài khoản", seed: SEED() }, async ({ p }) => {
  await ready(p, 1);
  const d = await p.ev(`(()=>{const T=Date.now()+${TR},D=tqDetail(T),r=tqData(T),f=new Date(${AT}).setHours(0,0,0,0),k=ksData(f,f+864e5-1);return {row:D.find(x=>x.l==='Tự trừ từ tài khoản bù tiền mặt')||null,cash:D.reduce((a,x)=>a+x.cash,0)-r.cash,bank:D.reduce((a,x)=>a+x.bank,0)-r.bank,ks:k.outs.filter(x=>x.kind==='Tự trừ từ tài khoản bù tiền mặt').map(x=>[x.a,x.k]),cin:k.cin.cash}})()`);
  eq([d.row, d.cash, d.bank, d.ks, d.cin], [{ l: "Tự trừ từ tài khoản bù tiền mặt", cash: 50e6, bank: -50e6 }, 0, 0, [[50e6, "transfer"]], 50e6], "dòng chi tiết, chi tiết cộng khớp tiền mặt, tài khoản, Kết sổ");
  const t = await p.run(async () => { const k = T.toasts.length; __ev("capForm('exp')"); await T.sl(250); T.set(T.q("#ica") || T.qa("#exmw [data-exa]")[0], 30000000); if (T.q("#icm [data-m=cash]")) await T.sel("#icm [data-m=cash]"); if (T.q("#icp [data-pd='1']")) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(1200); return T.toasts.slice(k).map((x) => x.s).join(" / "); });
  yes(/Tiền mặt không đủ, đã trừ 30\.000\.000 đ từ tài khoản/.test(t), "thông báo: " + t);
});
