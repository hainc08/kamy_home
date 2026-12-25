// CR-045: chọn vải và định mức ngay ở form tạo mã, mã mới có đủ giá vốn
import { tc, eq, has, yes, prod, units } from "./tc.mjs";

const V = (code, price) => ({ code, name: "Vải " + code, unit: "m", buyUnit: "m", per: 1, price, stock: 500, fab: true, colors: ["Đen", "Trắng"], at: 1 });
const MATS = { VA: V("VA", 40000), VB: V("VB", 50000), LOT: V("LOT", 10000), NUT: { code: "NUT", name: "Cúc", unit: "cái", buyUnit: "cái", per: 1, price: 500, stock: 9000, at: 1 } };
const KH = { main: [{ f: "VA", q: 1.3 }, { f: "LOT", q: 0.5, p: 1 }], cols: { Trắng: [{ f: "VB", q: 1.2 }] } };
const seed = (o = {}) => ({ products: {}, mats: MATS, ...units, ...o });
const CO = (o = {}) => seed({ products: { A1: prod("A1", { cost: 86000, costLock: true, mrates: { cat: 3000, may: 20000, giat: {}, col: {}, giat0: 0 }, cfab: { Đen: [{ f: "VA", fc: "" }, { f: "LOT", fc: "" }], Trắng: [{ f: "VB", fc: "" }, { f: "LOT", fc: "" }] } }) }, bom: { A1: { wage: {}, other: 0, lock: true, mats: [{ mat: "NUT", qty: 4 }], vkh: KH, at: 1 } }, ...o });
// Mở hộp vải (k: tên màu, rỗng là vải chung), chọn từng vải kèm định mức rồi bấm Xong
const chon = (p, mau, L) => p.run(async (mau, L) => {
  const b = mau ? [...document.querySelectorAll("#frgl tr")].find((t) => t.querySelector("td b")?.textContent === mau).querySelector("[data-kpvk]") : T.q("#kpvk [data-kpvk]");
  b.click(); await T.until(() => T.q("#kpvkbox"));
  for (const [f, q] of L) { await T.sel(`#kpvkbox [data-add="${f}"]`); T.set([...document.querySelectorAll("#kpvkbox [data-i]")].pop(), q); }
  await T.sel("#kpvkbox [data-ok]"); await T.sl(120); return [!!T.q("#kpvkbox"), T.text("#kpvksum"), T.q("#fcost").value, T.toasts.map((x) => x.s).join("|")];
}, mau, L);

tc("VM-01", "CR-045", "Cao", "Tạo mã có vải chung, vải phụ, vải riêng của màu: giá vốn đủ vải, NVL, công; hàng tồn mang đúng giá vốn", { given: "Vải VA 40.000, VB 50.000, LOT 10.000 đ/m; cúc 500 đ", steps: "Tạo A01 màu Đen, Trắng; vải chung VA 1,3 + LOT 0,5; màu Trắng VB 1,2; cúc 4; cắt 3.000, may 20.000; tồn 10; Lưu", expect: "Vải 61.000 + NVL 2.000 + công 23.000 = 86.000; phiếu tồn đầu, giá vốn mã đều 86.000, không trừ kho vải", seed: seed() }, async ({ s, p }) => {
  await p.run(async () => {
    await T.until(() => __ev("loaded&&!!MATS.VA"), 8000, "app"); await T.click("+ Tạo mã"); T.set("#fcode", "A01"); T.set("#fname", "Áo một"); T.set("#fprice", 200000);
    for (const c of ["Đen", "Trắng"]) { T.set("#fcolx", c); await T.sel("#fcoladd"); } await T.sl(150);
  });
  await chon(p, "", [["VA", "1,3"], ["LOT", "0,5"]]); await chon(p, "Trắng", [["VB", "1,2"]]);
  const r = await p.run(async () => {
    T.set('#fratew [data-frt="cat"]', "3.000"); T.set('#fratew [data-frt="may"]', "20.000"); T.set('#fmatl [data-fmq="NUT"]', "4"); await T.sl(150);
    const z = __ev("fSizes[0]"); T.set(T.cell("#v-them", "Đen", z), 10); await T.sl(100);
    const o = [T.text("#kpvksum"), T.q("#fcost").value, T.q("#fcost").disabled, T.text("#frgl")]; await T.sel("#fsave"); await T.asks(2); await T.until(() => T.q("#kpagain"), 6000, "lưu"); return o;
  });
  has(r[0], /61\.000[\s\S]*2\.000[\s\S]*23\.000[\s\S]*86\.000/, "bảng giá vốn"); eq([r[1], r[2]], ["86000", true], "ô giá vốn"); has(r[3], /Theo vải chung[\s\S]*VB · 1,2 m/, "ô vải theo màu");
  // Có, tạo tiếp: vải giữ lại
  const n = await p.run(async () => { await T.sel('#kpagain [data-a="more"]'); await T.sl(400); return [T.text("#kpvk"), T.text("#frgl"), T.q("#fcost").value]; });
  has(n[0], /VA · 1,3 m[\s\S]*LOT · 0,5 m/, "tạo tiếp giữ vải chung"); has(n[1], /VB · 1,2/, "giữ vải riêng"); eq(n[2], "86000", "tạo tiếp giá vốn");
  await p.run(() => T.sl(1800));
  const b = s.all("bom").A01, a = s.all("products").A01; eq(b.vkh, KH, "lưu vải"); eq(b.mats.map((x) => x.mat), ["NUT"], "NVL");
  eq([a.cost, a.costLock], [86000, true], "giá vốn mã"); eq(a.cfab.Trắng.map((x) => x.f), ["VB", "LOT"], "nhớ màu → vải");
  eq(s.list("moves").map((m) => m.lines.map((l) => [l.qty, l.cost])), [[[10, 86000]]], "phiếu tồn"); eq([s.all("mats").VA.stock, s.list("matmv").length], [500, 0], "kho vải không đổi");
});
tc("VM-02", "CR-045", "Cao", "Sửa mã: đổi định mức thì giá vốn đổi theo; bỏ hết vải thì mở lại ô giá vốn", { given: "A1 đã khai vải, giá vốn 86.000", steps: "Sửa mã, vải chung VA 1,3 → 2; Lưu. Sửa tiếp, bỏ hết vải; Lưu", expect: "Trung bình các màu tính lại: 100.000; bỏ vải thì còn NVL", seed: CO() }, async ({ s, p }) => {
  const mo = () => p.run(async () => { await T.until(() => __ev("loaded&&!!BOM.A1&&!!P.A1"), 8000, "app"); __ev("editProduct('A1')"); await T.until(() => T.q("#kpvk")); await T.sl(200); });
  const luu = () => p.run(async () => { await T.sel("#fsave"); await T.asks(2); await T.sl(2300); });
  await mo(); eq(await p.run(() => [T.q("#fcost").value, /86\.000/.test(T.text("#kpvksum"))]), ["86000", true], "mở form");
  await p.run(async () => { await T.sel("#kpvk [data-kpvk]"); T.set('#kpvkbox [data-i="0"]', "2"); await T.sel("#kpvkbox [data-ok]"); }); await luu();
  eq([s.all("bom").A1.vkh.main[0].q, s.all("products").A1.cost], [2, 100000], "sau khi đổi");
  await mo(); for (const c of ["", "Trắng"]) await p.run(async (c) => { const b = c ? [...document.querySelectorAll("#frgl [data-kpvk]")][1] : T.q("#kpvk [data-kpvk]"); b.click(); await T.until(() => T.q("#kpvkbox")); for (let x; (x = T.q("#kpvkbox [data-rm]")); ) x.click(); await T.sel("#kpvkbox [data-ok]"); }, c); await luu();
  eq([s.all("bom").A1.vkh, s.all("products").A1.cost], [undefined, 2000], "bỏ hết vải");
});
tc("VM-03", "CR-045", "Cao", "Lập phiếu cắt: tự chọn vải, điền sẵn định mức dự tính đã khai", { given: "A1 đã khai vải, chưa cắt lần nào", steps: "Cắt hàng, thêm mã A1", expect: "Đủ ba vải; định mức VA 1,3, VB 1,2, LOT 0,5", seed: CO() }, async ({ p }) => {
  eq(await p.run(async () => { await T.until(() => __ev("loaded&&!!BOM.A1&&!!P.A1"), 8000, "app"); await __ev("coEdit(null)"); await T.sl(300); __ev("mAdd('A1')"); await T.sl(500); return [__ev("[...PRD.fabs].sort()"), __ev("['VA','VB','LOT'].map(f=>fabPerOf('A1',f))")]; }), [["LOT", "VA", "VB"], [1.3, 1.2, 0.5]], "màn cắt");
});
tc("VM-04", "CR-045", "Cao", "Đã có phiếu cắt thật thì giá vốn lấy vải thực tế, không cộng vải khai lúc tạo mã", { given: "A1 khai vải 61.000; một phiếu cắt 100 cái dùng 150 m VA", steps: "Xem giá thành A1", expect: "Vải thực tế 60.000, tổng 85.000; lưu lại giá thành không mất vải đã khai", seed: CO({ mprod: { c9: { op: "in", stage: "cat", from: "", at: 5, by: "x", byName: "X", lines: [{ code: "A1", color: "Đen", to: "CUT", qty: 100 }], fabs: ["VA"], fper: { VA: { A1: 1.5 } }, fbal: { VA: { t: 150, need: 150, price: 40000, per: { A1: 1.5 } } } } }, matmv: { u9: { type: "use", auto: true, prod: "c9", at: 5, by: "x", lines: [{ mat: "VA", qty: 150, price: 40000 }] } } }) }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("loaded&&!!BOM.A1&&MP.length>0&&MMV.length>0"), 8000, "app"); await T.sl(300); const c = __ev("(()=>{const c=costOf('A1');return [c.ft,c.kh||0,Math.round(c.mt),c.wt,c.total]})()"); __ev("bomForm('A1')"); await T.sl(200); const t = T.text("#bmt"); await T.sel("#sh [data-bok]"); await T.asks(2); await T.sl(600); return [c, t]; });
  eq(r[0], [60000, 0, 2000, 23000, 85000], "giá thành"); has(r[1], /85\.000/, "màn giá thành"); eq(s.all("bom").A1.vkh, KH, "vải đã khai còn nguyên");
});
tc("VM-05", "CR-045", "TB", "Thiếu định mức, chỉ có vải phụ thì báo; người không có quyền giá thành không thấy ô vải", { given: "", steps: "Chọn VA không gõ mét, Xong; đổi VA thành vải phụ, Xong", expect: "Báo rõ thiếu gì, hộp còn mở", seed: seed() }, async ({ p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("loaded&&!!MATS.VA"), 8000, "app"); await T.click("+ Tạo mã"); T.set("#fcolx", "Đen"); await T.sel("#fcoladd"); await T.sel("#kpvk [data-kpvk]"); await T.sel('#kpvkbox [data-add="VA"]'); await T.sel("#kpvkbox [data-ok]"); T.set('#kpvkbox [data-i="0"]', "1,3"); await T.sel('#kpvkbox [data-p="0|1"]'); await T.sel("#kpvkbox [data-ok]"); return [T.toasts.map((x) => x.s).join("|"), !!T.q("#kpvkbox")]; });
  has(r[0], /Nhập định mức của vải VA[\s\S]*ít nhất một vải là vải chính/, "báo"); yes(r[1], "hộp phải còn mở");
});
// CR-053: tiêu hao NVL theo màu (bom.cmats). Tem 1.000 đ, chỉ màu Trắng dùng 4 cái: trung bình hai màu là 2.000 đ/cái
const CM = { Trắng: [{ mat: "TEM", qty: 4 }] };
const CMS = (o = {}) => { const d = CO(o); d.mats = { ...d.mats, TEM: { code: "TEM", name: "Tem", unit: "cái", buyUnit: "cái", per: 1, price: 1000, stock: 900, at: 1 } }; d.bom.A1 = { ...d.bom.A1, cmats: CM }; return d; };
const CUT = { mprod: { c9: { op: "in", stage: "cat", from: "", at: 5, by: "x", byName: "X", lines: [{ code: "A1", color: "Đen", to: "CUT", qty: 100 }], fabs: ["VA"], fper: { VA: { A1: 1.5 } }, fbal: { VA: { t: 150, need: 150, price: 40000, per: { A1: 1.5 } } } } } };
for (const [id, cat, o, vai, tong] of [["VM-06", "đã có phiếu cắt thật", CUT, 60000, 87000], ["VM-07", "chưa cắt lần nào", {}, 0, 88000]])
  tc(id, "CR-053", "Cao", `NVL khai riêng theo màu, mã ${cat}: vẫn tính vào giá vốn, lưu Giá thành không mất`, { given: "A1 dùng cúc 2.000 đ; màu Trắng thêm 4 tem 1.000 đ (trung bình 2.000 đ/cái)", steps: "Xem Giá thành A1, sửa cúc 4 → 6, Lưu", expect: `Trước khi sửa ${tong.toLocaleString("vi-VN")} đ, sau khi sửa thêm 1.000 đ; giá vốn mã theo đúng số đó; phần theo màu còn nguyên`, seed: CMS(o) }, async ({ s, p }) => {
    const r = await p.run(async (cat) => {
      await T.until(() => __ev("loaded&&!!BOM.A1&&!!MATS.TEM" + (cat ? "&&MP.length>0" : "")), 8000, "app"); await T.sl(300);
      const c = __ev("(()=>{const c=costOf('A1');return [c.ft||0,c.total]})()"); __ev("bomForm('A1')"); await T.sl(200); const t = T.text("#bmt");
      T.set('#sh [data-bi="0"][data-f="qty"]', "6"); await T.sl(100); const t2 = T.text("#bmt"); await T.sel("#sh [data-bok]"); await T.asks(2); await T.sl(900); return [c, t, t2];
    }, vai > 0);
    eq(r[0], [vai, tong], "giá thành"); has(r[1], new RegExp(tong.toLocaleString("vi-VN").replace(".", "\\.")), "màn Giá thành"); has(r[1], /theo màu[\s\S]*2\.000/, "ghi rõ phần theo màu"); has(r[2], new RegExp((tong + 1000).toLocaleString("vi-VN").replace(".", "\\.")), "xem trước khi sửa");
    eq(s.all("bom").A1.cmats, CM, "phần theo màu còn nguyên"); eq(s.all("bom").A1.vkh, KH, "vải đã khai còn nguyên"); eq(s.all("products").A1.cost, tong + 1000, "giá vốn mã");
  });
tc("VM-08", "CR-053", "Cao", "Đổi quy đổi đơn vị NVL: định mức theo màu tính lại cùng định mức chung, giá thành không đổi", { given: "Tem mua theo cái, 1.000 đ/cái; A1 màu Trắng dùng 4 cái theo màu", steps: "Sửa tem: mua theo cái, dùng theo mảnh, 1 cái = 10 mảnh; Lưu", expect: "Định mức theo màu thành 40 mảnh, tồn 9.000 mảnh, giá thành A1 vẫn 88.000", seed: CMS() }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("loaded&&!!BOM.A1&&!!MATS.TEM"), 8000, "app"); const a = __ev("costOf('A1').total"); __ev("matForm('TEM')"); await T.sl(200); T.set("#imu", "cái"); T.set("#imbu", "mảnh"); await T.sl(60); T.set("#imper", "10"); T.set("#imp", "1000"); await T.sel("#sh [data-imok]"); const h = await T.until(() => T.q("#ov2.on [data-y]") && T.text("#sh2"), 3000, "hỏi"); await T.asks(2); await T.sl(900); return [a, h, __ev("costOf('A1').total")]; });
  has(r[1], /định mức của\s*1\s*mã hàng/, "báo số mã"); eq([r[0], r[2]], [88000, 88000], "giá thành"); eq([s.all("bom").A1.cmats, s.all("bom").A1.mats, s.all("mats").TEM.stock], [{ Trắng: [{ mat: "TEM", qty: 40 }] }, [{ mat: "NUT", qty: 4 }], 9000], "định mức, tồn");
});
