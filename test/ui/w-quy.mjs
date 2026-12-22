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
tc("QB-04", "CR-036", "Cao", "Chi tiết Tồn quỹ và Kết sổ có dòng tự trừ; lưu khoản chi vượt quỹ thì báo đã trừ sang bên kia", { given: "Như QB-01", steps: "Mở chi tiết Tồn quỹ, Kết sổ ngày đó; ghi chi phí 30.000.000 tiền mặt", expect: "Chi tiết có dòng Tự trừ từ tài khoản bù tiền mặt 50.000.000, cộng đủ bằng tồn quỹ; Kết sổ ghi riêng phần tự trừ 50.000.000, không cộng vào thu, chi; lưu chi phí báo đã trừ 30.000.000 từ tài khoản", seed: SEED() }, async ({ p }) => {
  await ready(p, 1);
  const d = await p.ev(`(()=>{const T=Date.now()+${TR},D=tqDetail(T),r=tqData(T),f=new Date(${AT}).setHours(0,0,0,0),k=ksData(f,f+864e5-1);return {row:D.find(x=>x.l==='Tự trừ từ tài khoản bù tiền mặt')||null,cash:D.reduce((a,x)=>a+x.cash,0)-r.cash,bank:D.reduce((a,x)=>a+x.bank,0)-r.bank,ks:k.outs.filter(x=>/^Tự trừ/.test(x.kind)).length,xf:[(k.xf||{}).toCash,(k.xf||{}).toBank],cin:k.cin.cash}})()`);
  eq([d.row, d.cash, d.bank, d.ks, d.xf, d.cin], [{ l: "Tự trừ từ tài khoản bù tiền mặt", cash: 50e6, bank: -50e6 }, 0, 0, 0, [50e6, 0], 0], "dòng chi tiết, chi tiết cộng khớp tiền mặt, tài khoản; Kết sổ để tự trừ riêng, không cộng vào thu, chi");
  const t = await p.run(async () => { const k = T.toasts.length; __ev("capForm('exp')"); await T.sl(250); T.set(T.q("#ica") || T.qa("#exmw [data-exa]")[0], 30000000); if (T.q("#icm [data-m=cash]")) await T.sel("#icm [data-m=cash]"); if (T.q("#icp [data-pd='1']")) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(1200); return T.toasts.slice(k).map((x) => x.s).join(" / "); });
  yes(/Tiền mặt không đủ, đã trừ 30\.000\.000 đ từ tài khoản/.test(t), "thông báo: " + t);
});
// Soát cuối: mốc thời gian của từng khoản phải giống nhau dù xem tồn quỹ ở ngày nào
const qt = (p, t) => p.ev(`(()=>{const r=tqData(${t});return {cash:r.cash,bank:r.bank,toCash:(r.xf||{}).toCash||0,toBank:(r.xf||{}).toBank||0}})()`);
const NVL = { mats: { CHI: { code: "CHI", name: "Chỉ", unit: "cuộn", per: 1, price: 50e6, stock: 1, createdAt: 1 } } };
tc("QB-05", "CR-036", "Cao", "Mua NVL ghi nợ rồi trả sau bằng tiền mặt đã thu: không tự trừ tài khoản", { given: "Tiền mặt 0, tài khoản 100.000.000; mua NVL 50.000.000 ghi nợ; sau đó thu khách 50.000.000 tiền mặt; rồi trả phiếu mua 50.000.000 tiền mặt", steps: "Mở Tồn quỹ", expect: "Tiền mặt 0, tài khoản 100.000.000, không tự trừ", seed: SEED({ settings: open(0, 100e6), ...NVL, payments: { b: py("in", "k1", 50e6, "cash", AT + 1000) }, matmv: { x: { type: "buy", lines: [{ mat: "CHI", qty: 1, price: 50e6 }], paid: 50e6, method: "cash", pays: [{ amount: 50e6, method: "cash", at: AT + 2000 }], at: AT } } }) }, async ({ p }) => {
  await ready(p, 1); await p.run(() => T.until(() => __ev("MMV.length===1"), 8000, "phiếu mua"));
  eq(await qt(p, Date.now() + TR), { cash: 0, bank: 100e6, toCash: 0, toBank: 0 }, "tồn quỹ");
});
tc("QB-06", "CR-036", "Vừa", "Tồn quỹ đầu kỳ ghi ngày sau khoản chi: xem hôm đó chưa bù, hôm nay đã bù", { given: "Chi 50.000.000 tiền mặt lúc chưa có gì; sau đó mới ghi tồn quỹ đầu kỳ tài khoản 100.000.000", steps: "Xem Tồn quỹ ngay sau khoản chi và hôm nay", expect: "Lúc chi: tiền mặt −50.000.000, chưa tự trừ; hôm nay: tài khoản có tiền từ đầu kỳ nên bù ngay, tiền mặt 0, tài khoản 50.000.000", seed: SEED({ settings: { fundopen: { rows: [{ id: "o1", at: AT + 5000, cash: 0, bank: 100e6, note: "" }], at: AT + 5000, by: "demo-owner" } }, payments: { a: py("out", "n1", 50e6, "cash", AT) } }) }, async ({ p }) => {
  await ready(p, 1);
  eq([await qt(p, AT + 1000), await qt(p, Date.now() + TR)], [{ cash: -50e6, bank: 0, toCash: 0, toBank: 0 }, { cash: 0, bank: 50e6, toCash: 50e6, toBank: 0 }], "lúc chi, hôm nay");
});
tc("QB-07", "CR-036", "Vừa", "Chi phí ghi chưa trả rồi trả sau: xem trước ngày trả không có dòng tự trừ", { given: "Tiền mặt 0, tài khoản 100.000.000; chi phí 60.000.000 tiền mặt ghi chưa trả, trả sau 5 phút", steps: "Xem Tồn quỹ trước lúc trả và hôm nay", expect: "Trước lúc trả: chưa tự trừ; hôm nay: tự trừ 60.000.000, tiền mặt 0, tài khoản 40.000.000", seed: SEED({ settings: { fundopen: { rows: [{ id: "o1", at: AT - 400e3, cash: 0, bank: 100e6, note: "" }], at: AT - 400e3, by: "demo-owner" } }, payments: {}, capital: { c: { kind: "exp", cat: "Thuê nhà", amount: 60e6, method: "cash", note: "", paid: true, paidAt: AT, at: AT - 300e3, by: "demo-owner" } } }) }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("CAPS.length===1&&(FO.rows||[]).length===1"), 8000, "dữ liệu"));
  eq([(await qt(p, AT - 100e3)).toCash, await qt(p, Date.now() + TR)], [0, { cash: 0, bank: 40e6, toCash: 60e6, toBank: 0 }], "trước lúc trả, hôm nay");
});
tc("QB-08", "CR-036", "Vừa", "Tiền mặt đang âm vì hai bên đều hết, sau đó tài khoản có tiền: bù ngay phần âm", { given: "Tiền mặt 10.000.000, tài khoản 5.000.000; trả NCC 30.000.000 tiền mặt; sau đó khách chuyển khoản 100.000.000", steps: "Mở Tồn quỹ", expect: "Tiền mặt 0, tài khoản 85.000.000; đã tự trừ 20.000.000 từ tài khoản", seed: SEED({ settings: open(10e6, 5e6), payments: { a: py("out", "n1", 30e6, "cash", AT), b: py("in", "k1", 100e6, "transfer", AT + 1000) } }) }, async ({ p }) => {
  await ready(p, 2);
  eq(await q(p), { cash: 0, bank: 85e6, all: 85e6, toCash: 20e6, toBank: 0 }, "tồn quỹ");
});
tc("QB-09", "CR-036", "Vừa", "Máy khác vừa ghi khoản làm tự trừ: máy này lưu khoản khác chỉ báo phần của mình", { given: "Như QB-01; máy khác vừa ghi chi phí 10.000.000 tiền mặt", steps: "Máy này ghi chi phí 5.000.000 tiền mặt", expect: "Chỉ báo đã trừ 5.000.000 đ từ tài khoản, không báo 10.000.000 của máy khác", seed: SEED() }, async ({ s, p }) => {
  await ready(p, 1); await p.run(() => T.sl(1500)); const k0 = await p.run(() => T.toasts.length);
  const r = await s.post("/api/set", { c: "capital", id: "r1", data: { kind: "exp", cat: "Điện", amount: 10e6, method: "cash", note: "", paid: true, paidAt: Date.now(), at: Date.now(), by: "may-khac" } }); eq(r.status, 200, "máy khác ghi");
  await p.run(() => T.until(() => __ev("CAPS.length===1"), 8000, "nhận khoản của máy khác")); await p.run(() => T.sl(2000));
  const t = await p.run(async (k) => { __ev("capForm('exp')"); await T.sl(250); T.set(T.q("#ica") || T.qa("#exmw [data-exa]")[0], 5000000); if (T.q("#icm [data-m=cash]")) await T.sel("#icm [data-m=cash]"); if (T.q("#icp [data-pd='1']")) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(1200); return T.toasts.slice(k).map((x) => x.s).join(" / "); }, k0);
  yes(/đã trừ 5\.000\.000 đ từ tài khoản/.test(t) && !/10\.000\.000/.test(t), "thông báo: " + t);
});
tc("QB-10", "CR-036", "Vừa", "Ghi lùi ngày một khoản chi làm phần tự trừ về sau tăng thêm: vẫn báo", { given: "Như QB-01 (đã tự trừ 50.000.000)", steps: "Ghi chi phí 5.000.000 tiền mặt, ngày hôm qua", expect: "Báo đã trừ 5.000.000 đ từ tài khoản (phần tự trừ tăng thêm do khoản này)", seed: SEED() }, async ({ p }) => {
  await ready(p, 1); await p.run(() => T.sl(1500));
  const t = await p.run(async () => { const k = T.toasts.length; __ev("capForm('exp')"); await T.sl(250); T.set(T.q("#ica") || T.qa("#exmw [data-exa]")[0], 5000000); const d = new Date(Date.now() - 864e5); T.set("#icd", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); if (T.q("#icm [data-m=cash]")) await T.sel("#icm [data-m=cash]"); if (T.q("#icp [data-pd='1']")) await T.sel("#icp [data-pd='1']"); await T.sel("#sh [data-icok]"); await T.asks(2); await T.sl(1200); return T.toasts.slice(k).map((x) => x.s).join(" / "); });
  yes(/đã trừ 5\.000\.000 đ từ tài khoản/.test(t), "thông báo: " + t);
  eq(await p.ev("kpTq(Date.now()+864e5).xf.toCash"), 55e6, "tổng đã tự trừ"); yes(await p.ev("CAPS.length===1&&CAPS[0].at<new Date().setHours(0,0,0,0)"), "khoản chi ghi ngày hôm qua: " + await p.ev("JSON.stringify(CAPS.map(x=>[x.at,x.paidAt]))"));
});
