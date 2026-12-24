// Việc nhỏ còn lại của CR-001, CR-003, CR-004, CR-029 (24/12/2026)
import { tc, eq, has, yes, base, stock as st } from "./tc.mjs";
import { shop, ON } from "./c-quyen.mjs";
import { mkAcc } from "../helpers.mjs";

const AT = Date.now() - 3600e3, D = "Đen__S";
const DB = () => ({ ...base({ [D]: 20 }), branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } }, munits: { m1: { stage: "may", name: "Xưởng May", phone: "0909", note: "gần chợ", at: AT } },
  mats: { KHUY: { code: "KHUY", name: "Khuy", unit: "cái", buyUnit: "cái", per: 1, price: 50, stock: 0, createdAt: 1 }, V9: { code: "V9", name: "Vải 9", unit: "m", buyUnit: "m", per: 1, price: 0, stock: 0, fab: true, kind: "fab", colors: ["Đen"], createdAt: 1 } }, msup: { s1: { name: "NCC Khuy", phone: "0911", at: AT } } });
const pdf = (p, open) => p.run(async (src) => { window.__lastPdf = null; await (0, eval)("(" + src + ")")(); await T.until(() => window.__lastPdf, 25000, "file PDF"); return window.__lastPdf.size; }, open.toString());

tc("VN-01", "CR-003", "Cao", "Chủ shop đổi tên cửa hàng trong Cài đặt và lưu được", { ...ON, raw: true, ms: 90000, given: "Tài khoản Chủ shop", steps: "Cài đặt → tên cửa hàng → Lưu cài đặt", expect: "Báo Đã lưu cài đặt; server có tên mới" }, async ({ s, page }) => {
  const { nv } = await shop(s, { a_staff: true }, DB()); const p = await page({ cookie: nv }); await p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "dữ liệu"));
  const r = await p.run(async () => { __ev("openSettings()"); await T.sl(300); const lock = !!document.querySelector("#setw .lock"); T.set("#ssn", "Shop Mới"); await T.sel("#sh [data-setok]"); await T.sl(700); return [lock, T.toasts.map((x) => x.s).join("|")]; });
  eq(r[0], false, "phần khóa"); has(r[1], /Đã lưu cài đặt/, "báo"); eq(s.all("settings").app.shop.name, "Shop Mới", "tên trên server");
});
tc("VN-02", "CR-029", "Cao", "Xóa xưởng rồi khôi phục được, đủ thông tin", { given: "Xưởng May chưa có phiếu", steps: "Xóa xưởng → Phiếu đã hủy, xóa, sửa → Đã xóa → Khôi phục", expect: "Xưởng có lại đúng mã, tên, số điện thoại, ghi chú", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!MU.m1"), 8000, "dữ liệu")); const cu = s.all("munits").m1;
  await p.run(async () => { __ev("mUnitForm('m1','may')"); await T.sl(250); await T.sel("#sh2 [data-del]"); await T.sl(200); await T.asks(1); await T.sl(600); }); yes(!s.all("munits").m1, "chưa xóa");
  has(await p.run(() => T.slips("xoa")), /Xưởng May/, "nội dung"); await p.run(() => T.restore("xoa")); eq(s.all("munits").m1, cu, "xưởng sau khôi phục");
  yes(await p.run(() => __ev("MU.m1&&MU.m1.name==='Xưởng May'")), "màn hình");
});
tc("VN-03", "CR-029", "Cao", "Xóa rồi khôi phục mã NVL, mã vải, NCC vải NVL", { given: "Mã KHUY, vải V9, NCC Khuy chưa phát sinh", steps: "Xóa từng thứ rồi khôi phục", expect: "Cả ba có lại y như cũ", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!MATS.KHUY&&!!MSUP.s1"), 8000, "dữ liệu")); const bo = ({ id, ...x }) => x;
  for (const [c, id, open, del] of [["mats", "KHUY", "matView('KHUY')", "[data-md]"], ["mats", "V9", "fabView('V9')", "[data-fvdel]"], ["msup", "s1", "supView('s1')", "[data-sdel]"]]) {
    const cu = s.all(c)[id]; await p.run(async (o, d) => { __ev(o); await T.sl(300); await T.sel("#sh " + d); await T.sl(300); await T.asks(1); await T.sl(600); }, open, del); yes(!s.all(c)[id], "chưa xóa " + id);
    await p.run(() => T.restore("xoa")); yes(s.all(c)[id], "chưa khôi phục " + id); eq(bo(s.all(c)[id]), bo(cu), id);
  }
});
tc("VN-04", "CR-004", "Cao", "Mất mạng lúc gửi rồi sửa số: báo phiếu trước đã tới nơi, không thành hai phiếu", { okErr: /ERR_|Failed/, given: "Server nhận phiếu 10 cái nhưng trả lời bị mất", steps: "Sửa thành 4 cái, gửi lại; quay lại, rồi gửi lần nữa và chọn Gửi thêm", expect: "Lần đầu vẫn một phiếu, kho 10; chọn Gửi thêm thì hai phiếu, kho 6", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!BRS.b1&&!!P['AO-01']"), 8000, "dữ liệu"));
  const r = await p.run(async () => {
    const f = window.fetch; let n = 0; window.fetch = async (u, o) => { const x = await f(u, o); if (u === "/api/transfer" && !n++) throw new TypeError("mất mạng"); return x; };
    const BS = { type: "in", br: "b1", note: "" }, L = (q) => [{ code: "AO-01", color: "Đen", size: "S", qty: q }], out = [];
    out.push(await kpXf.create(BS, L(10)));
    for (const nut of ["[data-n]", "[data-y]"]) { const w = kpXf.create(BS, L(4)); await T.until(() => T.ov2(), 4000, "hộp hỏi"); out.push(T.text("#sh2")); T.q("#sh2 " + nut).click(); out.push(await w); }
    return out;
  });
  eq([r[0], r[2]], [null, null], "hai lần đầu chưa có phiếu mới"); has(r[1], /đã tới nơi.*10 cái/s, "câu hỏi"); yes(r[4], "gửi thêm");
  eq(s.list("transfers").map((t) => t.lines[0].qty).sort(), [10, 4], "các phiếu"); eq(st(s)[D], 6, "kho");
});
tc("VN-05", "CR-004, CR-001", "Vừa", "Xuất PDF phiếu chuyển hàng và lịch sử chỉnh sửa", { ms: 90000, given: "Một phiếu chuyển 10 cái; mã AO-01 vừa đổi tên", steps: "Mở phiếu → Xuất PDF; mở Lịch sử chỉnh sửa → Xuất PDF", expect: "Có hai file PDF; mở lịch sử còn nguyên", seed: DB() }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!BRS.b1&&!!P['AO-01']"), 8000, "dữ liệu"));
  await p.run(async () => { await kpXf.create({ type: "in", br: "b1" }, [{ code: "AO-01", color: "Đen", size: "S", qty: 10 }]); });
  const id = s.list("transfers")[0].id; await s.post("/api/update", { c: "products", id: "AO-01", data: { name: "Áo mới" } });
  await p.run((i) => { window.__xid = i; }, id);
  yes((await pdf(p, async () => { kpXf.open(window.__xid); await T.sel("#sh [data-xpdf]"); })) > 3000, "PDF phiếu chuyển");
  yes((await pdf(p, async () => { __ev("close()"); kpOpenHistory(); await T.until(() => document.querySelector("#kph .kpg"), 6000, "dòng lịch sử"); document.querySelector("#kph [data-kppdf]").click(); })) > 3000, "PDF lịch sử");
  yes(await p.run(() => !!document.querySelector("#kph .kpg") && !!document.querySelector("#kph .kpold")), "màn lịch sử bị đổi");
});
tc("VN-06", "CR-003", "Cao", "Chủ shop nhập, sửa được tồn quỹ đầu kỳ; Kế toán chỉ xem; máy nhân viên bán hàng không giữ bảng lương", { ...ON, raw: true, ms: 90000, given: "Tài khoản Chủ shop, Kế toán, Bán hàng; đã lưu bảng lương", steps: "Chủ shop: Tồn quỹ → nhập đầu kỳ 5.000.000 tiền mặt, 7.000.000 tài khoản → Lưu; Kế toán mở Tồn quỹ; Bán hàng mở app khi máy còn bản chép bảng lương cũ", expect: "Server lưu đúng, Tồn quỹ 12.000.000; Kế toán không có nút nhập, sửa, gọi thẳng server bị từ chối; máy Bán hàng xóa bản chép bảng lương" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, { a_staff: true }, DB()), mo = async (ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "dữ liệu")); return p; };
  await s.post("/api/set", { c: "settings", id: "expmulti", data: { cats: [], emps: [{ name: "Lan", base: 7000000 }], wd: 26 } }, own);
  const p = await mo(nv); has(await p.run(async () => { __ev("tqView()"); await T.sl(300); await T.sel("#sh [data-foadd]"); await T.sl(200); T.set("#foc", 5000000); T.set("#fob", 7000000); await T.sel("#sh [data-fosv]"); await T.sl(900); return T.toasts.map((x) => x.s).join("|"); }), /Đã lưu tồn quỹ đầu kỳ/, "báo");
  eq(s.all("settings").fundopen.rows.map((r) => [r.cash, r.bank]), [[5000000, 7000000]], "trên server"); eq(await p.ev("tqData(Date.now()+1e6).all"), 12000000, "Tồn quỹ");
  const kt = await mkAcc(s.base, own, { user: "ketoan1", name: "Kế toán", role: "acct" }), q = await mo(kt.cookie);
  eq(await q.run(async () => { __ev("tqView()"); await T.sl(300); return [/Tồn quỹ đầu kỳ/.test(T.text("#sh")), !!T.q("#sh [data-foadd]"), !!T.q("#sh [data-foed]")]; }), [true, false, false], "Kế toán: thấy số, không có nút"); eq((await s.raw("/api/set", { c: "settings", id: "fundopen", data: { rows: [] } }, kt.cookie)).status, 403, "Kế toán gọi thẳng");
  const bh = await mkAcc(s.base, own, { user: "banhang1", name: "Bán hàng", role: "sales" }), b = await mo(bh.cookie);
  await b.run(async () => { localStorage.setItem("expmulti:kamyhome", '{"emps":[{"name":"Lan","base":7000000}]}'); }); const b2 = await mo(bh.cookie); eq(await b2.ev("localStorage.getItem('expmulti:kamyhome')"), null, "bản chép bảng lương");
});
