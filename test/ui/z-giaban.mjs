// Hỏi tạo mã tiếp, nhớ giá bán theo khách, giá lẻ và giá buôn từng nơi (CR-008)
import { tc, eq, has, yes, base, move } from "./tc.mjs";

const N = { steps: "", expect: "" };
const BR = { branches: { b1: { name: "Q1", createdAt: 1 }, b2: { name: "Q2", createdAt: 2 } } };
const ban = (partner, unit, o = {}) => move("out", [["Đen", "S", 1, unit]], { partner, ...o });
const SEED = (o = {}) => { const d = { ...base({ "Đen__S": 10, "Đen__M": 20 }, o.po), ...BR }; d.partners.k1.share = ["b1"]; d.partners.k2.share = ["b1"]; if (o.buon) d.partners.k2.ctype = "w"; d.moves = o.moves || {}; d.bmoves = { x0: { br: "b1", type: "xin", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 9, unit: 0, cost: 100000 }], at: 1, hist: [] }, ...(o.bmoves || {}) }; if (o.bprice) d.bprice = o.bprice; return d; };
// Mở phiếu bán ở cửa hàng chính cho khách, trả giá tự điền và dòng nguồn giá của dòng đầu
const giaXuong = (p, partner) => p.run(async (partner) => {
  await T.until(() => __ev("!!P['AO-01']&&loaded"), 8000, "app"); __ev("sheetDirty=false;close()"); await T.sl(150);
  __ev(`openConfirm({type:'out',reason:'store',partner:'${partner}',items:[{code:'AO-01',color:'Đen',size:'S',qty:1}]})`);
  const i = await T.until(() => T.q('#sh input[data-i="0"][data-f="unit"]'), 4000, "ô giá");
  return { v: i.value, h: T.q("#sh .kpgh")?.textContent || "" };
}, partner);
const giaCN = (p, partner) => p.run(async (partner) => {
  await T.until(() => __ev("BM.length>0&&!!BRS.b1"), 8000, "chi nhánh");
  const r = await T.br({ type: "out", cells: { "Đen|S": 1 }, partner, dry: true });
  return { v: T.q('#sh [data-bsp="AO-01"]').value, h: T.q("#sh .kpgh")?.textContent || "" };
}, partner);

tc("GB-01", "CR-008 A", "Cao", "Tạo mã mới xong hỏi tạo tiếp; chọn Có giữ giá, màu, size, để trống mã, tên, tồn; chọn Không về trang chủ", { ...N, given: "Kho trống", steps: "Tạo A01 (2 màu, 2 size, giá 200.000, tồn 10) → Có → tạo A02 → Không", expect: "Form mới còn màu, size, giá; mã, tên, ô tồn trống; A02 lưu đủ, A01 không đổi; chọn Không thì về trang chủ", seed: { products: {} } }, async ({ s, p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("loaded"), 8000, "app"); await T.click("+ Tạo mã");
    T.set("#fcode", "A01"); T.set("#fname", "Áo một"); T.set("#fprice", 200000); T.set("#fpricew", 170000); T.set("#fmin", 7);
    for (const c of ["Đen", "Trắng"]) { T.set("#fcolx", c); await T.sel("#fcoladd"); }
    for (;;) { const i = [...document.querySelectorAll("#v-them [data-zi]")].find((x) => !["S", "M"].includes(x.value)); if (!i) break; document.querySelector(`#v-them [data-zdel="${i.dataset.zi}"]`).click(); await T.asks(1, 80); }
    await T.sl(100); T.set(T.cell("#v-them", "Đen", "S"), 10);
    await T.sel("#fsave"); await T.asks(2);
    const box = await T.until(() => T.q("#kpagain"), 5000, "hộp hỏi tạo tiếp"); const t = box.textContent;
    await T.sel('#kpagain [data-a="more"]'); await T.sl(300);
    const f = { code: T.q("#fcode").value, name: T.q("#fname").value, price: T.q("#fprice").value, w: T.q("#fpricew").value, min: T.q("#fmin").value, colors: __ev("fColors()"), sizes: __ev("[...fSizes]"), st: T.qa("#fstock input").map((i) => i.value).join(""), view: T.vis(T.q("#v-them")) };
    T.set("#fcode", "A02"); T.set("#fname", "Áo hai"); await T.sel("#fsave"); await T.asks(2);
    await T.until(() => T.q("#kpagain"), 5000, "hộp lần hai"); await T.sel('#kpagain [data-a="home"]'); await T.sl(300);
    return { t, f, kho: T.vis(T.q("#v-kho")), q: T.q("#q").value };
  });
  has(r.t, /Đã tạo mã A01[\s\S]*tạo mã mới tiếp/, "hộp hỏi");
  eq([r.f.code, r.f.name, r.f.st, r.f.view], ["", "", "", true], "mã, tên, tồn trống");
  eq([r.f.price.replace(/\D/g, ""), r.f.w.replace(/\D/g, ""), r.f.min, r.f.colors, r.f.sizes], ["200000", "170000", "7", ["Đen", "Trắng"], ["S", "M"]], "giữ lại");
  const P = s.all("products");
  eq([P.A01.price, P.A01.priceW, P.A01.name, P.A01.stock["Đen__S"]], [200000, 170000, "Áo một", 10], "A01");
  eq([P.A02.price, P.A02.priceW, P.A02.colors, P.A02.sizes, Object.values(P.A02.stock).reduce((a, v) => a + v, 0)], [200000, 170000, ["Đen", "Trắng"], ["S", "M"], 0], "A02");
  yes(P.A01.priceAt > 0 && P.A01.priceWAt > 0, "lúc đặt giá");
  eq([r.kho, r.q], [true, ""], "về trang chủ, ô tìm trống");
});

tc("GB-02", "CR-008 B1–B8", "Cao", "Bán cho Lan 180.000 rồi 175.000 (sửa phiếu): lần sau tự điền giá gần nhất; khách khác giá lẻ", { ...N, given: "AO-01 giá lẻ 200.000; Khách Một đã mua 180.000, phiếu sau sửa thành 175.000", steps: "Mở phiếu bán, chọn Khách Một; rồi Khách Hai", expect: "Khách Một tự điền 175.000, ghi “Giá bán cho khách này ngày …”; Khách Hai 200.000", seed: SEED({ moves: { m1: ban("k1", 180000, { at: Date.now() - 9e6 }), m2: ban("k1", 175000, { at: Date.now() - 2e7, editedAt: Date.now() - 5e6 }), m3: ban("k1", 150000, { at: Date.now() - 1e6, status: "deleted" }) } }) }, async ({ p }) => {
  const a = await giaXuong(p, "k1"); eq(a.v, "175.000", "Khách Một"); has(a.h, /Giá bán cho khách này ngày \d\d\/\d\d\/\d{4}: 175\.000/, "nguồn giá");
  const b = await giaXuong(p, "k2"); eq(b.v, "200.000", "Khách Hai");
});

tc("GB-03", "CR-008 B9, D1–D2", "Cao", "Đổi giá lẻ sau lần bán: khách cũ vẫn giá cũ kèm dòng cam, bấm để dùng giá mới; khách buôn tự điền giá buôn", { ...N, given: "AO-01 giá lẻ 220.000 (đổi sau lần Khách Một mua 175.000), giá buôn 170.000; Khách Hai là khách buôn", steps: "Phiếu bán Khách Một → bấm giá mới; phiếu bán Khách Hai", expect: "Khách Một 175.000, dòng cam “Giá lẻ đã đổi thành 220.000”, bấm thì ô giá thành 220.000; Khách Hai 170.000", seed: SEED({ buon: 1, po: { price: 220000, priceAt: Date.now() - 1000, priceW: 170000 }, moves: { m1: ban("k1", 175000, { at: Date.now() - 9e6 }) } }) }, async ({ p }) => {
  const a = await giaXuong(p, "k1"); eq(a.v, "175.000", "Khách Một"); has(a.h, /Giá lẻ đã đổi thành 220\.000/, "dòng cam");
  const v = await p.run(async () => { T.q("#sh .kpgh [data-kpgu]").click(); await T.sl(250); return [T.q('#sh input[data-i="0"][data-f="unit"]').value, T.q('#sh input[data-i="0"][data-f="line"]').value]; });
  eq(v, ["220.000", "220.000"], "dùng giá mới");
  const b = await giaXuong(p, "k2"); eq(b.v, "170.000", "khách buôn"); has(b.h, /Giá buôn \(khách buôn\): 170\.000/, "nguồn");
});

tc("GB-04", "CR-008 B4, D3–D5", "Cao", "Chi nhánh nhớ riêng và có giá riêng: Q1 giá lẻ 230.000; Khách Một mua ở Q1 190.000; cửa hàng chính không theo", { ...N, given: "Q1 đặt giá lẻ AO-01 230.000; Khách Một mua ở Q1 190.000, ở cửa hàng chính 175.000; Khách Hai chưa mua", steps: "Phiếu bán ở Q1: Khách Một, Khách Hai; phiếu bán cửa hàng chính: Khách Hai", expect: "Q1: Khách Một 190.000, Khách Hai 230.000; cửa hàng chính Khách Hai 200.000", seed: SEED({ moves: { m1: ban("k1", 175000) }, bmoves: { o1: { br: "b1", type: "out", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 190000, cost: 100000 }], at: Date.now() - 5e6, hist: [] } }, bprice: { "b1__AO-01": { br: "b1", code: "AO-01", r: 230000, w: null, rAt: 5, wAt: 5, at: 5 } } }) }, async ({ p }) => {
  eq((await giaCN(p, "k1")).v, "190.000", "Q1 Khách Một");
  eq((await giaCN(p, "k2")).v, "230.000", "Q1 Khách Hai");
  eq((await giaXuong(p, "k2")).v, "200.000", "cửa hàng chính");
  eq((await giaXuong(p, "k1")).v, "175.000", "cửa hàng chính Khách Một");
});

tc("GB-05", "CR-008 D3, D4, D8", "Cao", "Thẻ mã hàng có mục Giá bán; Chủ shop đặt giá riêng cho Q1 rồi dùng lại giá xưởng", { ...N, given: "AO-01 giá lẻ 200.000; chưa có giá chi nhánh", steps: "Mở AO-01 → Giá bán → Q1 Đổi → giá lẻ 230.000 → Lưu; Đổi → Dùng lại giá xưởng", expect: "Bảng ghi Q1 230.000 (riêng), Q2 200.000 (theo xưởng); dùng lại giá xưởng thì Q1 về 200.000", seed: SEED() }, async ({ s, p }) => {
  const t = await p.run(async () => {
    await T.until(() => __ev("!!BRS.b1"), 8000, "chi nhánh"); __ev("openProduct('AO-01')");
    await T.until(() => T.q("#kpgia"), 4000, "mục Giá bán"); const t0 = T.text("#kpgia");
    await T.sel('#kpgia [data-kpgb="b1|AO-01"]'); T.set("#kpgr", 230000); await T.sel(".kpov [data-s]"); await T.asks(2, 400);
    await T.until(() => /230\.000/.test(T.text("#kpgia")), 4000, "bảng cập nhật"); return [t0, T.text("#kpgia")];
  });
  has(t[0], /Cửa hàng chính\s*200\.000/, "cửa hàng chính"); has(t[0], /Chi nhánh Q1\s*200\.000[\s\S]*theo xưởng/, "Q1 trước");
  has(t[1], /Chi nhánh Q1\s*230\.000[\s\S]*riêng[\s\S]*Chi nhánh Q2\s*200\.000/, "sau khi đổi");
  eq(s.all("bprice")["b1__AO-01"].r, 230000, "lưu giá");
  await p.run(async () => { await T.sel('#kpgia [data-kpgb="b1|AO-01"]'); await T.sel(".kpov [data-d]"); await T.asks(2, 400); await T.until(() => !/230\.000/.test(T.text("#kpgia")), 4000, "về giá xưởng"); });
  eq(Object.keys(s.all("bprice")).length, 0, "đã bỏ giá riêng");
});

tc("GB-06", "CR-008 D2", "Vừa", "Thẻ khách có Loại khách; đổi Khách Hai thành khách buôn; đổi nhiều khách cùng lúc", { ...N, given: "Khách Một, Khách Hai là khách lẻ", steps: "Mở thẻ Khách Hai → Loại khách Đổi → Khách buôn → Lưu; Đổi → Đổi nhiều khách → chọn tất cả → Khách lẻ", expect: "Khách Hai thành khách buôn; sau đó cả hai về khách lẻ", seed: SEED() }, async ({ s, p }) => {
  const t = await p.run(async () => {
    await T.until(() => __ev("!!PA.k2"), 8000, "khách"); __ev("openPartner('k2')");
    await T.until(() => T.q("#kpctype"), 4000, "dòng loại khách"); const t0 = T.text("#kpctype");
    await T.sel('#kpctype [data-kpct="k2"]'); T.q('.kpov input[value="w"]').click(); await T.sel(".kpov [data-s]"); await T.asks(2, 400);
    await T.until(() => /Khách buôn/.test(T.text("#kpctype")), 4000, "đã đổi"); return t0;
  });
  has(t, /Loại khách: Khách lẻ/, "lúc đầu"); eq(s.all("partners").k2.ctype, "w", "Khách Hai");
  await p.run(async () => { await T.sel('#kpctype [data-kpct="k2"]'); await T.sel(".kpov [data-m]"); T.set("#kpctall", true); await T.sel('.kpov [data-t="r"]'); await T.asks(2, 400); await T.sl(500); });
  eq([s.all("partners").k1.ctype || "", s.all("partners").k2.ctype], ["", ""], "về khách lẻ");
});
