// Tách tệp khách, đơn vị vận chuyển theo nơi; dùng chung do Admin, Chủ shop tích (CR-014 phần A)
import { tc, eq, has, base, units } from "./tc.mjs";

const L = (unit) => [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit }];
const SEED = (o = {}) => ({
  ...base({ "Đen__S": 20 }), ...units,
  branches: { b1: { name: "Q1", createdAt: 1 }, b2: { name: "Q2", createdAt: 2 } },
  partners: {
    hoa: { kind: "customer", name: "Chị Hoa" }, lan: { kind: "customer", name: "Lan Q1", branch: "b1" },
    mai: { kind: "customer", name: "Mai chung", branch: "b1", share: ["main"] },
  },
  ...o,
});
const ready = (p) => p.run(() => T.until(() => __ev("Object.keys(BRS).length>1&&!!PA.lan&&!!P['AO-01']"), 8000, "dữ liệu"));
const names = () => T.qa("#klist .pr .nm").map((x) => x.textContent.trim());

tc("CHG-01", "CR-014 A điều 1, 2; nghiệm thu 1", "Cao", "Khách tạo ở chi nhánh Q1 không hiện ở cửa hàng chính và Q2, tìm cũng không ra; khách dùng chung thì hiện", { given: "Chị Hoa (cửa hàng chính), Lan Q1 (Q1), Mai chung (Q1, dùng chung cửa hàng chính)", steps: "Mở Khách / nhà cung cấp › Khách xưởng; tìm “lan”; xem ô chọn khách của Q1, Q2", expect: "Cửa hàng chính thấy Chị Hoa, Mai chung, không thấy Lan Q1; tìm “lan” không ra; Q1 thấy Lan Q1 và Mai chung; Q2 không thấy ai", seed: SEED() }, async ({ p }) => {
  await ready(p);
  const r = await p.run(async (names) => {
    __ev("show('khach');KK='customer';renderPartners()"); await T.sl(200);
    const all = eval(names)(); T.set("#kq", "lan"); __ev("renderPartners()"); await T.sl(150);
    const q = eval(names)(); T.set("#kq", ""); __ev("renderPartners()");
    const at = (b) => __ev(`(()=>{const f=paInG('customer','${b}');return Object.entries(PA).filter(([i,x])=>f(i,x)).map(([,x])=>x.name).sort()})()`);
    return { all: all.sort(), q, b1: at("b1"), b2: at("b2") };
  }, String(names));
  eq(r.all, ["Chị Hoa", "Mai chung"], "khách xưởng");
  eq(r.q, [], "tìm “lan” ở cửa hàng chính");
  eq([r.b1, r.b2], [["Lan Q1", "Mai chung"], []], "ô chọn khách Q1, Q2");
});

tc("CHG-02", "CR-014 A điều 3; nghiệm thu 2", "Cao", "Chủ shop bật Dùng chung cho Lan Q1 ở cửa hàng chính: cửa hàng chính thấy, Q2 vẫn không thấy", { given: "Lan Q1 thuộc Q1", steps: "Khách chi nhánh › Lan Q1 › Dùng chung › tích Cửa hàng chính › Lưu (mật mã, lý do)", expect: "Thẻ ghi “Dùng ở: Chi nhánh Q1 (nơi tạo), Cửa hàng chính”; khách xưởng có Lan Q1; Q2 không có", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  const r = await p.run(async () => {
    __ev("brPartner('b1','lan')"); await T.until(() => T.q("#kpchung"), 4000, "dòng Dùng ở");
    const before = T.text("#kpchung");
    await T.sel("#kpchung [data-kpchung]"); await T.until(() => T.q("#kpchungov"), 3000, "hộp dùng chung");
    const box = T.q('#kpchungov input[data-pl="main"]'); box.click();
    await T.sel("#kpchungov [data-kpcsave]");
    await T.until(() => (kpRaw("partners").lan?.share || []).includes("main"), 6000, "đã lưu dùng chung");
    await T.until(() => T.q("#kpchung") && /Cửa hàng chính/.test(T.text("#kpchung")), 4000, "thẻ vẽ lại");
    return { before, after: T.text("#kpchung"), b2: __ev("paInG('customer','b2')('lan',PA.lan)"), main: __ev("paInG('customer','')('lan',PA.lan)") };
  });
  has(r.before, /Dùng ở: Chi nhánh Q1 \(nơi tạo\)/, "trước khi bật");
  has(r.after, /Chi nhánh Q1 \(nơi tạo\), Cửa hàng chính/, "sau khi bật");
  eq([r.main, r.b2], [true, false], "cửa hàng chính, Q2");
  eq(s.list("partners").find((x) => x.name === "Lan Q1").share, ["main"], "lưu trên server");
});

tc("CHG-03", "CR-014 A điều 3 (tự chốt)", "Cao", "Không bỏ dùng chung ở nơi khách còn nợ", { given: "Mai chung (Q1, dùng chung cửa hàng chính) nợ 300.000 ở cửa hàng chính", steps: "Mở thẻ Mai chung › Dùng chung › bỏ tích Cửa hàng chính › Lưu", expect: "Báo cửa hàng chính còn công nợ 300.000 đ, không lưu", seed: SEED({ moves: { v1: { type: "out", reason: "store", partner: "mai", lines: L(300000), at: 5000 } } }) }, async ({ s, p }) => {
  await ready(p);
  const r = await p.run(async () => {
    await T.until(() => __ev("balance('mai')") === 300000, 5000, "công nợ");
    __ev("openPartner('mai')"); await T.until(() => T.q("#kpchung [data-kpchung]"), 4000, "nút Dùng chung");
    await T.sel("#kpchung [data-kpchung]"); await T.until(() => T.q("#kpchungov"), 3000, "hộp");
    T.q('#kpchungov input[data-pl="main"]').click(); await T.sel("#kpchungov [data-kpcsave]"); await T.sl(500);
    return { open: !!T.q("#kpchungov"), t: T.toasts.map((x) => x.s).join("|") };
  });
  eq(r.open, true, "hộp vẫn mở");
  has(r.t, /Cửa hàng chính còn công nợ 300\.000 đ/, "câu báo");
  eq(s.list("partners").find((x) => x.name === "Mai chung").share, ["main"], "không đổi");
});

tc("CHG-04", "CR-014 A điều 5; nghiệm thu 13, 14", "Cao", "Danh bạ đơn vị vận chuyển ở cửa hàng chính lọc theo nơi; tổng Tất cả bằng các nơi cộng lại", { given: "Xe Tùng (cửa hàng chính) nợ 100.000, Xe Q1 (Q1) nợ 200.000, Xe Q2 (Q2) nợ 50.000", steps: "Mở 🚚 Đơn vị vận chuyển; bấm Tất cả, Cửa hàng chính, Q1, Q2", expect: "Tất cả 350.000; Cửa hàng chính 100.000; Q1 200.000; Q2 50.000; mỗi dòng ghi nơi", seed: SEED({
  carriers: { xt: { name: "Xe Tùng", at: 1 }, x1: { name: "Xe Q1", br: "b1", at: 2 }, x2: { name: "Xe Q2", br: "b2", at: 3 } },
  capital: { c1: { kind: "exp", cat: "Chuyển hàng chi nhánh", amount: 100000, paid: false, car: "xt", trip: "t1", at: 10 }, c2: { kind: "exp", cat: "Chuyển hàng chi nhánh", amount: 200000, paid: false, car: "x1", trip: "t2", at: 11 }, c3: { kind: "exp", cat: "Chuyển hàng chi nhánh", amount: 50000, paid: false, car: "x2", trip: "t3", at: 12 } },
}) }, async ({ p }) => {
  await ready(p);
  const r = await p.run(async () => {
    await T.until(() => Object.keys(kpRaw("carriers")).length === 3, 5000, "đơn vị");
    kpVc.open(); await T.until(() => T.q("#kpvcf"), 3000, "bộ lọc");
    const out = {};
    for (const k of ["all", "main", "b1", "b2"]) { await T.sel(`#sh [data-kpvcf="${k}"]`); await T.sl(120); out[k] = T.text("#kpvctot"); }
    await T.sel('#sh [data-kpvcf="all"]'); await T.sl(120); out.rows = T.qa("#sh [data-kpvcv]").map((x) => x.textContent.replace(/\s+/g, " ").trim());
    return out;
  });
  eq([r.all, r.main, r.b1, r.b2].map((x) => x.replace(/\D/g, "")), ["350000", "100000", "200000", "50000"], "tổng từng bộ lọc");
  has(r.rows.join("|"), /Xe Q1.*· Q1/, "nhãn nơi");
});

tc("CHG-05", "CR-014 A điều 5; nghiệm thu 14", "Trung bình", "Danh bạ khách ở cửa hàng chính: ô Khách cả shop đang nợ bằng khách kho chính cộng khách các chi nhánh", { given: "Chị Hoa nợ 300.000 ở cửa hàng chính, Lan Q1 nợ 200.000 ở Q1", steps: "Mở Khách / nhà cung cấp", expect: "Khách xưởng đang nợ 300.000, khách chi nhánh đang nợ 200.000, khách cả shop đang nợ 500.000", seed: SEED({ moves: { v1: { type: "out", reason: "store", partner: "hoa", lines: L(300000), at: 5000 } }, bmoves: { m1: { br: "b1", type: "out", partner: "lan", lines: L(200000), at: 5000 } } }) }, async ({ p }) => {
  await ready(p);
  const t = await p.run(async () => {
    await T.until(() => __ev("BM.length") > 0, 5000, "phiếu chi nhánh");
    __ev("show('khach');KK='customer';renderPartners()"); await T.until(() => T.q("#kpallkh"), 4000, "ô cả shop");
    return T.text("#kkp");
  });
  has(t.replace(/\s+/g, " "), /300\.000.*khách xưởng đang nợ.*200\.000.*khách chi nhánh đang nợ.*500\.000.*khách cả shop đang nợ/, "các ô công nợ");
});

tc("CHG-06", "CR-014 A điều 3 (soát 23/12)", "Cao", "Phiếu bán chi nhánh chọn khách dùng chung của cửa hàng chính: khách vẫn thuộc cửa hàng chính", { given: "Chị Hoa (cửa hàng chính) dùng chung cho Q1", steps: "Lập phiếu bán ở Q1, bấm chọn khách, chọn Chị Hoa", expect: "Ô chọn của Q1 có Chị Hoa; chọn xong Chị Hoa vẫn thuộc cửa hàng chính (không bị gán sang Q1), vẫn hiện ở Khách xưởng", seed: SEED({ partners: { hoa: { kind: "customer", name: "Chị Hoa", share: ["b1"] }, lan: { kind: "customer", name: "Lan Q1", branch: "b1" } } }) }, async ({ s, p }) => {
  await ready(p);
  const r = await p.run(async () => {
    __ev("brNew('out','b1')"); await T.until(() => T.q("#sh [data-bspick]"), 4000, "phiếu chi nhánh");
    await T.sel("#sh [data-bspick]"); await T.until(() => T.q('[data-pick="hoa"]'), 3000, "Chị Hoa trong ô chọn Q1");
    T.q('[data-pick="hoa"]').click(); await T.sl(600);
    return { br: __ev("PA.hoa.branch||''"), main: __ev("paInG('customer','')('hoa',PA.hoa)") };
  });
  eq([r.br, r.main], ["", true], "nơi tạo, hiện ở cửa hàng chính");
  eq(s.list("partners").find((x) => x.name === "Chị Hoa").branch || "", "", "trên server");
});
