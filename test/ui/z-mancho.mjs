// CR-059: màn chờ lúc mở app
import { tc, eq, has, yes, base } from "./tc.mjs";
import { DB, O, team, give } from "./z-nguoicat.mjs";

// Giữ lại dữ liệu mở app trong ms rồi mới trả, như mạng chậm
const cham = (ms) => `{const f=window.fetch;window.fetch=async(u,o)=>{if(/^\\/api\\/(snapshot|viec\\/cut\\?)/.test(u))await new Promise(r=>setTimeout(r,${ms}));return f(u,o)}}`;
// Màn chờ: đang che cả trang không, chữ gì, có nút Tải lại không
const xem = (p) => p.run(() => { const e = document.querySelector("#kptai"); if (!e) return null;
  const top = (x, y) => !!document.elementFromPoint(x, y)?.closest("#kptai"), b = e.querySelector("button");
  return { che: top(innerWidth / 2, 20) && top(innerWidth / 2, innerHeight - 20) && top(20, innerHeight / 2), chu: e.innerText, nut: !!b && T.vis(b), cao: b ? Math.round(b.getBoundingClientRect().height) : 0, tran: document.documentElement.scrollWidth > innerWidth }; });
const het = (p, ms) => p.run((ms) => T.until(() => !document.querySelector("#kptai"), ms), ms);

tc("MC-01", "CR-059", "Cao", "Mở app: hiện tên app và Đang tải dữ liệu, xong thì tự mất và số đã có sẵn", { raw: true, seed: base(), init: cham(1500), given: "Mạng hơi chậm", steps: "Mở app", expect: "Màn chờ che cả trang, chưa có nút Tải lại; có dữ liệu thì mất hẳn, danh sách kho đã có mã" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); const a = await xem(p); yes(a, "có màn chờ"); eq([a.che, a.nut, a.tran], [true, false, false], "che, nút, tràn"); has(a.chu, /kamyhome/i, "tên app"); has(a.chu, "Đang tải dữ liệu…", "chữ");
  await het(p, 6000); yes(await p.ev("!!P['AO-01']"), "có mã hàng ngay khi màn chờ mất"); eq(await p.run(() => /Đang tải/.test(document.body.innerText)), false, "còn chữ Đang tải");
});
tc("MC-02", "CR-059", "Cao", "Mạng chậm quá 8 giây: báo mạng chậm, có nút Tải lại, tải xong vẫn tự vào", { raw: true, seed: base(), init: cham(10500), given: "Dữ liệu 10 giây mới về", steps: "Mở app, chờ", expect: "Trước 8 giây chưa báo; sau 8 giây báo và có nút; dữ liệu về thì vào app, không phải bấm" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); await p.run(() => T.sl(5500)); eq((await xem(p)).nut, false, "giây thứ 6");
  await p.run(() => T.sl(3000)); const a = await xem(p); eq([a.che, a.nut, a.tran], [true, true, false], "giây thứ 9"); has(a.chu, "Mạng đang chậm", "báo"); has(a.chu, "Tải lại", "nút"); yes(a.cao >= 44, "nút cao " + a.cao);
  await het(p, 6000); yes(await p.ev("!!P['AO-01']"), "đã vào app");
});
tc("MC-03", "CR-059", "Cao", "Mất mạng ngay lúc mở: báo liền, bấm Tải lại thì vào được", { raw: true, seed: base(), okErr: /mất mạng|Failed|fetch/i, init: `if(!sessionStorage.lan){sessionStorage.lan=1;window.fetch=async()=>{throw new TypeError("mất mạng")}}`, given: "Lần mở đầu mất mạng, lần sau có mạng", steps: "Mở app, bấm Tải lại", expect: "Báo ngay, không chờ 8 giây; không để lộ app chưa có dữ liệu; tải lại thì vào bình thường" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); await p.run(() => T.sl(2000)); const a = await xem(p); yes(a, "màn chờ còn đó"); eq([a.che, a.nut], [true, true], "che, nút"); has(a.chu, "Không kết nối được", "báo");
  await p.run(() => document.querySelector("#kptai button").click()); await p.run(() => new Promise((r) => setTimeout(r, 1500))).catch(() => {}); await p.goto(); await het(p, 6000); yes(await p.ev("!!P['AO-01']"), "đã vào app");
});
tc("MC-04", "CR-059", "Cao", "Đang dùng mà mất mạng: màn chờ không hiện lại, chỉ có dải báo", { seed: base(), given: "App đang mở", steps: "Mất mạng rồi có lại", expect: "Chỉ hiện dải đỏ trên cùng, vẫn xem được app" }, async ({ p }) => {
  eq(await xem(p), null, "vừa mở xong"); eq(await p.run(async () => { dispatchEvent(new Event("offline")); await T.sl(300); const r = [!!document.querySelector("#kpnet"), !!document.querySelector("#kptai")]; dispatchEvent(new Event("online")); await T.sl(200); return [...r, !!document.querySelector("#kpnet")]; }), [true, false, false], "dải báo, màn chờ, có mạng lại");
});
tc("MC-05", "CR-059, CR-011", "Trung bình", "Nhân viên cắt mở phiếu: cũng có màn chờ rồi vào thẳng phiếu", { ...O, init: cham(1500), given: "Phiếu đã giao cho người cắt", steps: "Mở phiếu", expect: "Màn chờ hiện, xong thì mất và phiếu mở ra" }, async ({ s, page }) => {
  const t = await team(s, DB()); eq((await give(s, t, "k1", "cat1")).status, 200, "giao"); const p = await page({ raw: true, cookie: t.cat1.cookie }); await p.goto("/viec/cat?id=k1"); const a = await xem(p); yes(a?.che, "có màn chờ"); has(a.chu, "Đang tải dữ liệu…", "chữ");
  await het(p, 6000); await p.run(() => T.until(() => document.querySelectorAll("#mlines input").length > 0, 6000));
});
