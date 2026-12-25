// CR-055: trong chi nhánh, sửa mã hàng chỉ còn sửa giá bán của chi nhánh
import { tc, eq, has, yes } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, SALES, shop } from "./c-quyen.mjs";
import { SEED } from "./z-rieng.mjs";

const O = { ...ON, raw: true };
const vao = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&BM.length>0"), 8000, "app")); return p; };
const mo = (p) => p.run(async () => { __ev("close()"); __ev("brCode('b1','AO-01')"); await T.until(() => T.q("#sh [data-bnew]"), 4000, "mã hàng ở chi nhánh"); await T.sl(200); return [T.n(T.q("#sh")), T.qa("#sh button").map(T.n)]; });
const nv = async (s, own, o) => { const a = await mkAcc(s.base, own, { user: "nv", role: "sales", ...o }); const r = await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [a.uid] } }, own); eq(r.status, 200, "gán chi nhánh"); return a; };
const gia = (p, v) => p.run(async (v) => { await T.sel("#sh [data-bpe]"); await T.until(() => T.q("#kpgr"), 3000, "hộp giá"); const o = [T.q("#kpgr").value, T.q("#kpgw").value, T.text(".kpov")]; if (v != null) { T.set("#kpgr", v); await T.sel(".kpov [data-s]"); await T.asks(2, 400); await T.until(() => !T.q(".kpov"), 4000, "lưu xong"); await T.sl(400); } return o; }, v);

tc("GCN-01", "Yêu cầu 45", "Cao", "Nhân viên chi nhánh sửa mã hàng: chỉ sửa được giá bán, giá mặc định điền sẵn", { ...O, given: "Nhân viên Q1 có quyền Sửa mã và Đổi giá bán; AO-01 giá lẻ 200.000", steps: "Q1 → AO-01 → Sửa giá bán → 180.000 → Lưu", expect: "Ô giá có sẵn 200.000; lưu xong Q1 bán 180.000, cửa hàng chính vẫn 200.000; không thấy giá vốn, màu, size" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await nv(s, own, { rights: { ...SALES, p_edit: true, b_price: true, p_cost: true } }), p = await vao(page, a.cookie), [t, n] = await mo(p);
  yes(!n.some((x) => /Sửa mã/.test(x)), "còn nút Sửa mã: " + n); yes(n.some((x) => /Sửa giá bán/.test(x)), "nút Sửa giá bán: " + n); yes(!/giá vốn|100\.000/i.test(t), "lộ giá vốn: " + t);
  const o = await gia(p, 180000); eq(o[0], "200.000", "giá điền sẵn"); yes(!/giá vốn|100\.000|Màu|Size/i.test(o[2]), "hộp giá: " + o[2]);
  const d = s.all("bprice")["b1__AO-01"]; eq([d.r, d.w], [180000, null], "giá Q1"); eq(s.all("products")["AO-01"].price, 200000, "giá cửa hàng chính");
  has(await p.run(() => T.n(T.q("#sh"))), /giá bán 180\.000/, "mã hàng ở Q1 hiện giá mới"); eq(await p.ev("kpGia.unit({code:'AO-01',br:'b1',partner:''})"), 180000, "phiếu bán Q1");
});
tc("GCN-02", "Yêu cầu 45", "Cao", "Mở hộp giá rồi lưu mà không đổi: chi nhánh vẫn theo giá cửa hàng chính", { ...O, given: "Q1 chưa có giá riêng", steps: "Sửa giá bán → Lưu ngay; rồi đặt 180.000; rồi gõ lại 200.000", expect: "Không tạo giá riêng; gõ lại đúng giá mặc định thì bỏ giá riêng, sau này cửa hàng chính đổi giá thì Q1 theo" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await nv(s, own, { rights: { ...SALES, b_price: true } }), p = await vao(page, a.cookie);
  await mo(p); await gia(p, 200000); eq(Object.keys(s.all("bprice")), [], "lưu không đổi"); await gia(p, 180000); eq(s.all("bprice")["b1__AO-01"].r, 180000, "giá riêng"); eq((await gia(p, 200000))[0], "180.000", "mở lại hiện giá riêng"); eq(Object.keys(s.all("bprice")), [], "về mặc định");
});
tc("GCN-03", "Yêu cầu 45", "Cao", "Admin đứng trong chi nhánh cũng chỉ sửa giá; cửa hàng chính vẫn sửa mã như cũ", { ...O, given: "Admin", steps: "Mở AO-01 trong Q1, rồi mở AO-01 ở Kho", expect: "Trong Q1 là Sửa giá bán; ở Kho vẫn có Sửa mã, màu, size, ảnh" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), p = await vao(page, own), [, n] = await mo(p); yes(n.some((x) => /Sửa giá bán/.test(x)) && !n.some((x) => /Sửa mã/.test(x)), "trong Q1: " + n);
  const k = await p.run(async () => { __ev("close()"); __ev("openProduct('AO-01')"); await T.sl(400); const b = T.qa("#sh button").map(T.n); await T.sel("#sh [data-edit]"); await T.sl(400); return [b, __ev("editing")]; }); yes(k[0].some((x) => /Sửa mã, màu, size/.test(x)), "ở Kho: " + k[0]); eq(k[1], "AO-01", "form sửa mã");
});
tc("GCN-04", "Yêu cầu 45", "Cao", "Nhân viên chi nhánh gọi thẳng form sửa mã (qua AI, bản nháp): vẫn ra hộp giá; không có quyền đổi giá thì không có nút, server chặn", { ...O, given: "Nhân viên Q1", steps: "Mở form sửa mã bằng đường khác; gửi thẳng lệnh sửa mã, sửa giá", expect: "Hộp giá thay cho form; server trả 403" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await nv(s, own, { rights: { ...SALES, p_edit: true, b_price: true } }), p = await vao(page, a.cookie);
  const r = await p.run(async () => { __ev("editProduct('AO-01')"); await T.sl(400); return [!!T.q("#kpgr"), __ev("editing||''")]; }); eq(r, [true, ""], "hộp giá thay form");
  eq((await s.post("/api/update", { c: "products", id: "AO-01", data: { name: "Đổi" } }, a.cookie)).status, 403, "sửa mã");
  const x = await s.post("/api/accounts/update", { uid: a.uid, rights: { ...SALES, p_edit: true, b_price: false } }, own); eq(x.status, 200, "tắt quyền"); await p.run(() => T.sl(900)); await p.run(() => document.querySelector(".kpov")?.remove());
  yes(!(await mo(p))[1].some((n) => /Sửa giá|Sửa mã/.test(n)), "không quyền mà còn nút"); eq((await s.post("/api/set", { c: "bprice", id: "b1__AO-01", data: { br: "b1", code: "AO-01", r: 1000, w: null, rAt: 1, wAt: 1, at: 1 } }, a.cookie)).status, 403, "đổi giá");
});
