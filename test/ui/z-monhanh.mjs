// CR-057: mở app nhanh, nút không nhấp nháy, cập nhật giữa các máy
import { tc, eq, yes, base } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";

// Ghi lại mọi lần nút Nguyên vật liệu / chi phí đổi trạng thái, theo từng khung hình, từ lúc trang bắt đầu dựng
const THEO = `window.__nut=[];(()=>{let x;const f=()=>{const b=document.querySelector("#ginv");if(b){const v=b.hidden||getComputedStyle(b).display==="none"?"ẩn":"hiện";if(v!==x)__nut.push(x=v)}requestAnimationFrame(f)};requestAnimationFrame(f)})()`;
const mo = async (s, page, role) => {
  const { own } = await shop(s, null), a = role === "admin" ? { cookie: own } : await mkAcc(s.base, own, { user: "u" + role, role, email: role + "@shop.vn" });
  const p = await page({ cookie: a.cookie }); await p.run(() => T.sl(1500)); return { own, p, nut: () => p.run(() => __nut) };
};
for (const [i, role, ten] of [[1, "acct", "Kế toán"], [2, "shop", "Chủ shop"], [3, "admin", "Admin"]])
  tc("MN-0" + i, "Yêu cầu 47", "Cao", `${ten}: nút Nguyên vật liệu / chi phí hiện một lần rồi giữ nguyên`, { ...ON, raw: true, init: THEO, given: `Tài khoản ${ten}`, steps: "Mở app, theo dõi nút theo từng khung hình", expect: "Chỉ ẩn lúc chưa có quyền, rồi hiện hẳn; không mất rồi hiện lại" }, async ({ s, page }) => { const { nut } = await mo(s, page, role), L = await nut(); eq(L.filter((x) => x === "hiện").length, 1, "số lần hiện " + L); eq(L.at(-1), "hiện", "cuối cùng"); });
tc("MN-04", "Yêu cầu 47", "Cao", "Người không có quyền xem chi phí: nút không lóe lên lúc mở app", { ...ON, raw: true, init: THEO, given: "Quản lý sản xuất", steps: "Mở app", expect: "Nút không hiện lần nào" }, async ({ s, page }) => { const { nut } = await mo(s, page, "prod"); eq(await nut(), ["ẩn"], "nút"); });
tc("MN-05", "Yêu cầu 47", "Cao", "Đang mở mà được cấp hoặc bị tắt quyền: nút đổi theo ngay", { ...ON, raw: true, init: THEO, given: "Quản lý sản xuất đang mở app", steps: "Admin bật rồi tắt quyền Xem chi phí", expect: "Nút hiện rồi mất, không cần tải lại" }, async ({ s, page }) => {
  const { own } = await shop(s, null), a = await mkAcc(s.base, own, { user: "sx", role: "prod" }), p = await page({ cookie: a.cookie }), co = () => p.run(() => T.vis(document.querySelector("#ginv")));
  const dat = async (v) => { const r = await s.post("/api/accounts/update", { uid: a.uid, rights: { ...s.all("staff")[a.uid].rights, i_view: v } }, own); eq(r.status, 200, r.body.error); await p.run(() => T.sl(900)); };
  eq(await co(), false, "lúc đầu"); await dat(true); eq(await co(), true, "vừa bật"); await dat(false); eq(await co(), false, "vừa tắt");
});
tc("MN-06", "Yêu cầu 47, NFR-07", "Cao", "Mất mạng đúng lúc server vừa lưu xong: màn hình tự lấy lại đúng số trên máy chủ", { okErr: /writeErr|network|Failed|unavailable|Không lưu được/i, seed: base(), given: "Đang mở app", steps: "Thêm khách, server đã lưu nhưng câu trả lời bị mất", expect: "Trong 3 giây màn hình có khách đó như trên máy chủ" }, async ({ s, p }) => {
  await p.run(async () => { const f = window.fetch; window.fetch = async (u, o) => { const r = await f(u, o); if (u !== "/api/set" || r.status !== 200) return r; window.fetch = f; throw new TypeError("mất mạng"); }; await __ev("db.doc('partners/kz').set({kind:'customer',name:'Khách Zét',createdAt:9}).catch(()=>{})"); });
  await p.run(() => T.until(() => __ev("PA.kz&&PA.kz.name") === "Khách Zét", 3000)); eq(s.all("partners").kz.name, "Khách Zét", "máy chủ");
});
tc("MN-07", "Yêu cầu 47, NFR-06", "Cao", "Server khởi động lại (cập nhật bản mới): máy đang mở tự nối lại và nhận số mới", { okErr: /ERR_|network|Failed/i, seed: base({ "Đen__S": 10 }), given: "App đang mở", steps: "Khởi động lại server, máy khác sửa tồn thành 7", expect: "App thành 7, không cần tải lại" }, async ({ s, p }) => {
  await p.run(() => T.until(() => __ev("!!P['AO-01']"))); await s.restart(); const d = s.all("products")["AO-01"]; const r = await s.post("/api/set", { c: "products", id: "AO-01", data: { ...d, stock: { "Đen__S": 7 } }, bulk: true }); eq(r.status, 200, "ghi");
  await p.run(() => T.until(() => __ev("P['AO-01'].stock['Đen__S']") === 7, 12000)); yes(true, "");
});
