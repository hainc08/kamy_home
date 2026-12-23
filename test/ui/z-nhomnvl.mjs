// Bảng tiêu hao NVL: hay dùng lên đầu, khối Đã chọn, nhóm phụ kiện (CR-032)
import { tc, eq, has, base, prod } from "./tc.mjs";

const mat = (code) => ({ code, name: "NVL " + code, unit: "cái", buyUnit: "cái", per: 1, price: 500, stock: 100, norm: 2, at: 1 }), bom = (...L) => ({ mats: L.map((m) => ({ mat: m, qty: 1 })), wage: {}, other: 0, lock: true });
const DB = (o = {}) => ({ ...base(), products: Object.fromEntries(["AO-01", "A2", "A3", "MOI"].map((c) => [c, prod(c)])), mats: Object.fromEntries(["CHI", "BANG", "KHOA", "KHUY"].map((c) => [c, mat(c)])), bom: { "AO-01": bom("KHUY"), A2: bom("KHUY", "CHI"), A3: bom("KHUY"), CU: bom("BANG", "BANG") }, ...o });
const G = { g1: { name: "Quần bò", mats: ["KHUY", "KHOA", "CHI", "DAXOA"], at: 1, by: "x" }, g2: { name: "Áo", mats: ["CHI", "BANG"], at: 1, by: "x" } };
const mo = (p, code = "MOI") => p.run(async (code) => { await T.until(() => __ev("Object.keys(MATS).length===4&&Object.keys(BOM).length>=4&&!!P.MOI")); __ev(`bomEdit('${code}')`); await T.sl(150); }, code);
const thu = (p) => p.run(() => ({ on: T.qa("#maskl [data-mk]").filter((k) => k.checked).map((k) => k.dataset.mk), all: T.qa("#maskl [data-mk]").map((k) => k.dataset.mk), t: T.q("#kpnna") ? T.text("#kpnna") : "" }));

tc("NN-01", "CR-032", "Cao", "NVL hay dùng lên đầu, tích thì dồn lên khối Đã chọn", { given: "KHUY dùng ở 3 mã, CHI 1 mã; định mức của mã đã xóa không tính", steps: "Mở tiêu hao mã mới; tích KHOA; điền số 3; bỏ tích", expect: "KHUY, CHI, BANG, KHOA; KHOA lên đầu, điền được ngay; bỏ tích về chỗ cũ", seed: DB() }, async ({ s, p }) => {
  await mo(p); eq((await thu(p)).all, ["KHUY", "CHI", "BANG", "KHOA"], "thứ tự"); const t = await p.run(() => T.text("#maskl")); has(t, "dùng ở 3 mã", "số mã"); eq(/dùng ở 2 mã/.test(t), false, "mã đã xóa");
  await p.run(() => T.sel('#maskl [data-mk="KHOA"]')); eq(await thu(p), { on: ["KHOA"], all: ["KHOA", "KHUY", "CHI", "BANG"], t: "Đã chọn (1)" }, "đã tích");
  await p.run(async () => { const i = T.q('#maskl [data-mq="BANG"]'); T.set(i, 3); const giu = document.activeElement === i; i.blur(); await T.sl(80); if (!giu) throw new Error("mất con trỏ khi đang gõ"); }); eq((await thu(p)).all, ["BANG", "KHOA", "KHUY", "CHI"], "gõ số tự tích, rời ô mới xếp");
  await p.run(() => T.sel('#maskl [data-mk="KHOA"]')); eq((await thu(p)).all, ["BANG", "KHUY", "CHI", "KHOA"], "bỏ tích");
  await p.run(async () => { await T.sel("#sh [data-meok]"); await T.toast(/Đã lưu 1/); }); eq(s.all("bom").MOI.mats, [{ mat: "BANG", qty: 3 }], "đã lưu");
});
tc("NN-02", "CR-032", "Cao", "Bấm nhóm: tích sẵn, cộng dồn nhóm thứ hai, lưu theo định mức chung", { given: "Nhóm Quần bò có 1 NVL đã xóa; nhóm Áo", steps: "Bấm Quần bò, rồi Áo, Lưu", expect: "Quần bò tích 3; thêm Áo thành 4, không trùng; số lượng theo định mức chung 2", seed: DB({ matgroups: G }) }, async ({ s, p }) => {
  await mo(p); const bam = (n) => p.run(async (n) => { await T.click(n, document.querySelector("#kpnng")); }, n);
  await bam("Quần bò"); eq((await thu(p)).on, ["KHUY", "CHI", "KHOA"], "Quần bò"); await bam("Áo"); eq((await thu(p)).on, ["KHUY", "CHI", "BANG", "KHOA"], "cộng Áo");
  await p.run(async () => { await T.sel("#sh [data-meok]"); await T.toast(/Đã lưu 4/); }); eq(s.all("bom").MOI.mats.map((x) => [x.mat, x.qty, x.def]), [["KHUY", 2, true], ["CHI", 2, true], ["BANG", 2, true], ["KHOA", 2, true]], "định mức");
});
tc("NN-03", "CR-032", "Cao", "Tạo, sửa, xóa nhóm mà không mất phần đang nhập", { given: "Chưa có nhóm", steps: "Tích KHUY, KHOA; Tạo nhóm Quần bò; tạo trùng tên; sửa thêm CHI; xóa", expect: "Nhóm có đúng NVL; trùng tên bị báo; xóa nhóm không đổi định mức, không mất ô đang tích", seed: DB() }, async ({ s, p }) => {
  const B = JSON.stringify(s.all("bom")); await mo(p); const gr = () => s.list("matgroups").map((x) => [x.name, x.mats]);
  await p.run(async () => { await T.sel('#maskl [data-mk="KHUY"]'); await T.sel('#maskl [data-mk="KHOA"]'); await T.sel("[data-kpnnew]"); T.set("#kpnnn", "Quần bò"); await T.sel("#sh2 [data-y]"); await T.toast(/Đã lưu nhóm Quần bò/); }); eq(gr(), [["Quần bò", ["KHUY", "KHOA"]]], "tạo"); eq((await thu(p)).on, ["KHUY", "KHOA"], "bảng còn nguyên");
  await p.run(async () => { await T.sel("[data-kpnnew]"); T.set("#kpnnn", "quần bò"); await T.sel("#sh2 [data-y]"); await T.toast(/Đã có nhóm tên này/); await T.sel("#sh2 [data-n]"); }); eq(gr().length, 1, "không trùng tên");
  await p.run(async () => { await T.sel("[data-kpnnfix]"); await T.sel("[data-kpnn]"); await T.sel('#sh2 [data-kpnm="CHI"]'); await T.sel("#sh2 [data-y]"); await T.sl(500); }); eq(gr()[0][1].slice().sort(), ["CHI", "KHOA", "KHUY"], "sửa");
  await p.run(async () => { await T.sel("[data-kpnn]"); await T.sel("#sh2 [data-del]"); await T.sel("#sh2 [data-del]"); await T.toast(/Đã xóa nhóm/); }); eq([gr(), (await thu(p)).on, JSON.stringify(s.all("bom")) === B], [[], ["KHUY", "KHOA"], true], "xóa");
});
tc("NN-04", "CR-032, CR-008", "Cao", "Sao lưu, xóa toàn bộ rồi khôi phục giữ nhóm phụ kiện và giá riêng chi nhánh", { given: "Có 2 nhóm, 1 giá riêng", steps: "Sao lưu; xóa toàn bộ; khôi phục", expect: "Hai nhóm và giá riêng còn đủ", seed: DB({ matgroups: G, branches: { b1: { name: "Q1", staff: [], at: 1 } }, bprice: { "b1__AO-01": { br: "b1", code: "AO-01", r: 230000, w: null, at: 1 } } }), ms: 60000 }, async ({ s, p }) => {
  const d = () => [s.all("matgroups"), s.all("bprice")], a = JSON.stringify(d());
  await p.run(async () => { await T.until(() => __ev("!!P.MOI")); __ev("openSettings()"); await T.sl(400); await T.sel("#sh [data-pw=set]"); await T.sl(150); T.set("#pw1", "baomat1"); T.set("#pw2", "baomat1"); await T.sel("#sh [data-y]"); await T.toast(/Đã lưu mật khẩu bảo mật/); await T.sl(200); __ev("close();openSettings()"); await T.sl(400); await T.sel("#bkreset"); await T.asks(1, 500); await T.sl(200); T.set("#bkx", "baomat1"); await T.sel("#sh [data-y]"); await T.toast(/Đã xóa toàn bộ dữ liệu/, 30000); }); eq(d().map((x) => Object.keys(x || {}).length), [0, 0], "sau xóa");
  const id = s.list("backups").find((b) => b.kind === "before-reset").id; await p.run(async (id) => { __ev("close();openSettings()"); await T.sl(600); await T.sel(`#bklist [data-bkr="${id}"]`); await T.asks(1, 600); await T.toast(/Đã khôi phục dữ liệu|Khôi phục chưa xong/, 30000); }, id); eq(JSON.stringify(d()), a, "sau khôi phục");
});
