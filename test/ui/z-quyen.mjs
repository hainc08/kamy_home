// Quyền tách ra, vai trò Quản lý sản xuất, Kế toán (CR-031)
import { tc, eq, has, yes, base } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, only } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => ({ ...base(), mats: { v1: { code: "V1", name: "Kaki", unit: "m", stock: 5, price: 10000, allQty: 5, at: 1 } } });
const vao = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady"), 8000, "app")); return p; };
const hien = (p, L) => p.run((L) => L.map((q) => { const e = document.querySelector(q); return !!e && !e.hidden; }), L);
const NAV = ["#nav [data-v=khach]", "#nav [data-v=don]", "#nav [data-v=baocao]", "#gks"];

tc("QS-01", "CR-031", "Cao", "Admin tạo tài khoản Quản lý sản xuất, Kế toán ở màn Nhân viên; mở ra thấy đúng quyền mẫu", { ...O, given: "Admin ở màn Nhân viên", steps: "Tạo hai tài khoản bằng hộp Tạo tài khoản, mở từng người", expect: "Có đủ hai vai trò; Kế toán không có ô Rút tiền; quyền tích đúng mẫu" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), kt = await mkAcc(s.base, own, { user: "ketoan", role: "acct" }), p = await vao(page, own);
  await p.run(async () => { __ev("show('nhanvien')"); await T.sel('[data-kpa="new"]'); });
  const ro = await p.run(async () => { const f = await T.until(() => T.q("form.kpbox"), 4000, "hộp tạo"); const o = [...f.role.options].map((x) => x.textContent); T.set(f.user, "qlsx"); T.set(f.pw, "matkhau99"); f.role.value = "prod"; f.role.dispatchEvent(new Event("change")); const h = T.text("form.kpbox [data-rh]"); f.requestSubmit(); await T.toast(/Đã tạo qlsx/); return [o, h]; });
  yes(ro[0].includes("Quản lý sản xuất") && ro[0].includes("Kế toán"), "vai trò: " + ro[0]); has(ro[1], /Không thấy bán hàng/, "mô tả");
  const r = await p.run(async (kt) => { const O = {}; for (const u of ["qlsx", "ketoan"]) { const o = T.q('[data-kpa="list"]'); if (o) await T.sel('[data-kpa="list"]'); await T.acc(u === "ketoan" ? kt : (await T.until(() => [...document.querySelectorAll("[data-kpu]")].find((x) => /qlsx/.test(x.textContent)), 5000, "dòng qlsx")).dataset.kpu); await T.until(() => T.q('[data-blk="quyen"] [data-rt="f_edit"]'), 5000, "ô quyền"); O[u] = ["f_edit", "m_edit", "i_edit", "k_pay", "y_fund", "s_out"].map((k) => T.q(`[data-blk="quyen"] [data-rt="${k}"]`).checked); O[u].push(!!T.q('[data-blk="quyen"] [data-rt="y_draw"]')); } return O; }, kt.uid);
  if (process.env.SHOT) { await p.run(() => { document.querySelector('[data-rt="s_pickok"]').scrollIntoView({ block: "center" }); }); await p.shot(process.env.SHOT + "/quyen.png"); }
  eq(r, { qlsx: [true, true, false, false, false, false, false], ketoan: [false, false, true, true, true, false, false] }, "quyền");
});
tc("QS-02", "CR-031", "Cao", "Quản lý sản xuất: mở được Vải, NVL, sản xuất; không có Khách, Đơn hàng, Báo cáo, Kết sổ, Bán hàng", { ...O, given: "Đăng nhập tài khoản Quản lý sản xuất", steps: "Xem trang chủ, mở NVL", expect: "Đúng các mục" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await mkAcc(s.base, own, { user: "qlsx", role: "prod" }), p = await vao(page, a.cookie);
  eq(await hien(p, NAV), [false, false, false, false], "Khách, Đơn, Báo cáo, Kết sổ");
  eq(await p.ev("[canType('out'),canType('prod'),R('f_edit'),khOk('npl'),fabCan(),CAPS.length]"), [false, true, true, true, true, 0], "loại phiếu, NVL");
  const m = await p.run(async () => { __ev("matForm(null)"); await T.sl(300); return T.vis(document.querySelector("#sh")); }); yes(m, "form tạo NVL không mở");
});
tc("QS-03", "CR-031", "Cao", "Kế toán: có Khách, Báo cáo, Kết sổ, Tồn quỹ, ghi chi phí; không mở được kiểm kê, tạo NVL", { ...O, given: "Đăng nhập tài khoản Kế toán", steps: "Xem trang chủ, Kết sổ, Tồn quỹ, form chi phí; mở kiểm kê, tạo NVL", expect: "Phần tiền mở được, phần kho báo chưa được cấp quyền" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await mkAcc(s.base, own, { user: "ketoan", role: "acct" }), p = await vao(page, a.cookie);
  eq(await hien(p, NAV), [true, true, true, true], "Khách, Đơn, Báo cáo, Kết sổ");
  const r = await p.run(async () => {
    const mo = async (x) => { __ev("close()"); await T.sl(100); __ev(x); await T.sl(300); return document.querySelector("#ov").classList.contains("on"); };
    return [await mo("ksView()"), await mo("tqView()"), !!T.q("[data-tqrut]"), await mo("capForm('exp')"), await mo("adjust('AO-01','count')"), await mo("matForm(null)")];
  });
  eq(r, [true, true, false, true, false, false], "Kết sổ, Tồn quỹ, nút Rút tiền, chi phí, kiểm kê, tạo NVL");
});
tc("QS-04", "CR-031", "Cao", "Không có quyền Sửa giá bán: ô giá trên phiếu bán khóa, bán đúng giá tự điền vẫn được", { ...O, given: "Nhân viên bán hàng bị tắt Sửa giá bán", steps: "Mở phiếu bán AO-01, bấm vào ô giá", expect: "Ô giá chỉ đọc, có câu báo; nhân viên có quyền thì sửa được" }, async ({ s, page }) => {
  const R = only("s_out", "k_view", "o_view");
  const { own, nv } = await shop(s, { ...R, s_price: false }, SEED()), p = await vao(page, nv);
  const mo = (p) => p.run(async () => { __ev("openConfirm({type:'out',items:[{code:'AO-01',color:'Đen',size:'S',qty:1}]})"); const e = await T.until(() => T.q('#sh [data-f="unit"]'), 4000, "ô giá"); e.focus(); await T.sl(100); return e.readOnly; });
  eq(await mo(p), true, "ô giá khóa");
  const b = await mkAcc(s.base, own, { user: "nv2", role: "sales" });
  eq(await mo(await vao(page, b.cookie)), false, "có quyền thì sửa được");
});
