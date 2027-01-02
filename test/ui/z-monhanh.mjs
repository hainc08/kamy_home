// CR-057: mở app nhanh, nút không nhấp nháy, cập nhật giữa các máy
import { tc, eq, yes, base } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";
import { SEED } from "./z-rieng.mjs";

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
tc("MN-08", "CR-058", "Cao", "Mục Nguyên vật liệu / chi phí từng bị tích ẩn trong Cài đặt: vẫn hiện ở trang chủ, đúng chỗ cũ", { ...ON, raw: true, cu: 1, given: "Cài đặt đang lưu ẩn Nguyên vật liệu / chi phí và Trả hàng NCC", steps: "Mở app, xem trang chủ; mở Cài đặt, bấm Lưu", expect: "Nút nằm sau Nhập NVL, trước Nhập tồn đầu kỳ; Trả hàng NCC vẫn ẩn; danh sách ẩn không còn mục này" }, async ({ s, page }) => {
  const { own } = await shop(s, null); await s.post("/api/set", { c: "settings", id: "app", data: { hide: { views: [], types: ["inv", "rets"] } }, bulk: true }, own);
  const p = await page({ cookie: own }), xem = () => p.run(async () => { await T.sl(1200); const L = [...document.querySelectorAll("#hgo > .btn")].filter(T.vis).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((b) => b.id || b.dataset.ht); const i = L.indexOf("ginv"); return [L.slice(i - 1, i + 2), L.includes("rets")]; });
  eq(await xem(), [["gnvl", "ginv", "gopen"], false], "trang chủ");
  const c = await p.run(async () => { __ev("openSettings()"); await T.until(() => T.q("#setw [data-ht]")); const L = [...document.querySelectorAll("#setw [data-ht],#setw [data-hp]")].map((b) => b.dataset.ht || b.dataset.hp); await T.sel("#setw [data-setok]"); await T.asks(2, 800); await T.sl(900); return L; });
  eq(c, ["in", "out", "ret", "rets", "pick", "sx", "vai", "nvl", "gc", "gt"], "ô ẩn trong Cài đặt"); eq(s.all("settings").app.hide.types, ["rets"], "đã lưu"); eq(await xem(), [["gnvl", "ginv", "gopen"], false], "sau khi lưu");
});
tc("MN-09", "CR-058", "Cao", "Nút Nguyên vật liệu / chi phí / lương công nhân và Nhập tồn đầu kỳ nổi bật ở trang chủ", { ...ON, raw: true, cu: 1, given: "Admin; Cài đặt đang lưu tên cũ của mục", steps: "Mở trang chủ, bấm nút", expect: "Tên mới; hai nút trải hết hàng, nền đậm chữ trắng, không tràn ngang; tiêu đề màn cũng là tên mới", vp: 360 }, async ({ s, page }) => {
  const { own } = await shop(s, null); await s.post("/api/set", { c: "settings", id: "app", data: { names: { inv: "Nguyên vật liệu / chi phí" } }, bulk: true }, own);
  const p = await page({ cookie: own }), ten = "Nguyên vật liệu / chi phí / lương công nhân";
  const r = await p.run(async () => { await T.sl(1500); const w = T.q("#hgo").getBoundingClientRect().width; return ["ginv", "gopen"].map((id) => { const b = T.q("#" + id), c = getComputedStyle(b), t = b.querySelector(".hgt"); return [T.n(t), c.color, c.backgroundImage !== "none", Math.abs(b.getBoundingClientRect().width - w) < 2, t.scrollHeight <= t.clientHeight + 1]; }).concat([[document.documentElement.scrollWidth <= innerWidth]]); });
  eq(r, [[ten, "rgb(255, 255, 255)", true, true, true], ["Nhập tồn đầu kỳ (hàng, chi nhánh, xưởng, NVL, vải)", "rgb(255, 255, 255)", true, true, true], [true]], "hai nút");
  eq(await p.run(async () => { T.q("#ginv").click(); await T.sl(700); return T.n(T.q("#v-phieu > h2")); }), ten, "tiêu đề màn");
});
// CR-124: chi nhánh tải dữ liệu có nén như tài khoản khác; rớt mạng nối lại chỉ nhận phần đã lỡ
tc("MN-10", "CR-124", "Cao", "Nhân viên chi nhánh mở app: dữ liệu tải nén một lần; rớt mạng nối lại vẫn nhận phiếu mới, không tải lại từ đầu", { ...ON, raw: true, okErr: /ERR_|network|Failed/i, init: `window.__sk=[];{const E=EventSource;window.EventSource=class extends E{constructor(u){super(u);__sk.push(this);this.addEventListener("snapshot",()=>{window.__full=(window.__full||0)+1});this.addEventListener("open",()=>{window.__noi=(window.__noi||0)+1})}}}`, given: "Nhân viên Q1", steps: "Mở app, mất mạng, chi nhánh có phiếu mới, có mạng lại", expect: "Vào được ngay, phiếu mới hiện, không nhận lại toàn bộ" }, async ({ s, page }) => {
  const { own } = await shop(s, null, SEED()), a = await mkAcc(s.base, own, { user: "cnq1", name: "Hoa", role: "branch", br: "b1" }), p = await page({ cookie: a.cookie });
  await p.run(() => T.until(() => T.q("#brw") && __ev("BM.length"), 12000, "màn chi nhánh")); eq(await p.run(() => [performance.getEntriesByType("resource").filter((e) => /api\/snapshot/.test(e.name)).length, window.__full || 0]), [1, 0], "một lần tải nén, không nhận lại qua kênh tin");
  const n = await p.run(() => __ev("BM.length")); await p.run(async () => { const e = __sk[__sk.length - 1]; await T.until(() => e.readyState === 1, 4000, "nối"); });
  await p.run(() => __sk[__sk.length - 1].close());
  const r = await s.post("/api/set", { c: "bmoves", id: "moiq1", data: { br: "b1", type: "in", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2, unit: 0, cost: 5 }], at: Date.now(), by: "x", byName: "Chủ" }, bulk: true }, own); eq(r.status, 200, r.body.error);
  await p.run(() => T.sl(500)); eq(await p.run(() => __ev("BM.length")), n, "đang đứt kết nối thì chưa có phiếu mới"); await p.run(() => { __sk[__sk.length - 1].onerror(); });
  await p.run((n) => T.until(() => __ev("BM.length") === n + 1, 12000, "phiếu mới"), n); eq(await p.run(() => window.__full || 0), 0, "không tải lại từ đầu"); yes(await p.run(() => __noi) >= 2, "đã nối lại");
});
