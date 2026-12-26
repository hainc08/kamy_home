// Giao diện mới (CR-062): KAMY_GD=moi. Nền, menu, Trang chủ, Kho; hình chuẩn ở design/mockups.
import path from "node:path";
import assert from "node:assert/strict";
import { FIXTURE_DIR } from "../../vai/test/fixtures/shop-basic/index.mjs";
import { snapshotNumbers } from "../../vai/test/golden/so-lieu.mjs";
import fs from "node:fs";
import { ON, shop, only } from "./c-quyen.mjs";
import { mkAcc } from "../helpers.mjs";
import { env, PHONE } from "./lib.mjs";
import { DB as CATDB, team, give } from "./z-nguoicat.mjs";
import { tc, eq, yes, has, base, prod, units, move } from "./tc.mjs";

const DO = fs.readFileSync(new URL("./do-giaodien.js", import.meta.url), "utf8");
const GD = { env: { KAMY_GD: "moi" }, gd: 1 }; // gd: ca của giao diện mới, --gd=moi không đụng tới
export const RONG = [320, 375, 640, 768, 1024, 1440, 1920];
const doi = (p, w, h = 900) => p.vp({ width: w, height: h, deviceScaleFactor: 1, mobile: w < 1024 });
// Shop nhỏ có đủ tên dài, số tiền lớn, mã nhiều size, tồn âm
const now = Date.now(), DAI = "Công ty TNHH Sản xuất và Thương mại Dệt may Xuất nhập khẩu Hoàng Phát Biên Hòa";
export const SEED = () => {
  const b = base();
  return { ...b, ...units,
    products: { ...b.products,
      "AT-2601": prod("AT-2601", { name: "Áo thun cổ tròn tay lỡ vải cotton hai chiều dày dặn form rộng", stock: { "Đen__S": 3, "Đen__M": 0, "Trắng__S": 40, "Trắng__M": 80 }, createdAt: 5 }),
      "QJ-12": prod("QJ-12", { name: "Quần jean", colors: ["Xanh đậm", "Xanh nhạt wash loang"], sizes: ["26", "27", "28", "29", "30", "31", "32", "33", "34", "35", "36", "38"], stock: { "Xanh đậm__26": 1250, "Xanh đậm__27": -4 }, createdAt: 4 }),
      "HET-01": prod("HET-01", { stock: {}, createdAt: 3 }) },
    partners: { ...b.partners, kd: { kind: "customer", name: DAI, phone: "0903", createdAt: 4 } },
    moves: {
      b1: move("out", [["Đen", "S", 2, 200000]], { partner: "k1", at: now - 1000 }),
      b2: move("out", [["Trắng", "M", 9988, 125000, 60000, "AT-2601"]], { partner: "kd", at: now - 2000 }),
      n1: move("in", [["Đen", "S", 10, 100000]], { partner: "n1", at: now - 3000 }) } };
};
const nap = (p) => p.run(DO);
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded&&MV.length>=3&&Object.keys(P).length>=4"), 8000, "dữ liệu"));

tc("GDM-01", "CR-062", "Cao", "Giao diện mới: mọi màn không tràn ngang, chữ trong ô nhập từ 16px", { ...GD, seed: SEED(), ms: 110000, given: "Shop có tên dài, số tiền hàng tỷ", steps: "Mở 9 màn, 6 loại phiếu, 5 bảng trượt ở 7 bề rộng", expect: "Không cuộn ngang, ô nhập từ 16px" }, async ({ p }) => {
  await san(p); await nap(p); const bad = [];
  const mo = [...["kho", "khach", "don", "tien", "baocao", "chat", "nhanvien"].map((v) => `show('${v}')`), ...["in", "out", "ret", "rets", "pick", "prod"].map((t) => `show('phieu');setType('${t}')`), "openSettings()", "openProduct('QJ-12')", "viewOrder('b2')", "openPartner('kd')", "tqView()"];
  for (const m of mo) {
    await p.ev("sheetDirty=false;close()"); await p.ev(m + ";0"); await p.run(() => T.sl(250));
    for (const w of RONG) { await doi(p, w); const o = await p.run(async () => { await T.sl(30); const sh = document.querySelector("#ov.on #sh"); return { ...gdDo(sh || document.body), sh: sh ? sh.scrollWidth - sh.clientWidth : 0 }; }); if (o.tran || o.sh > 1) bad.push(`${m} @${w} tràn ${o.tran}/${o.sh} ${o.cat.slice(0, 2)}`); const c = o.chu.filter((x) => x.startsWith("ô ")); if (c.length) bad.push(`${m} @${w} ${c.slice(0, 3)}`); }
  }
  yes(!bad.length, bad.length + " lỗi: " + bad.slice(0, 14).join(" | "));
});
tc("GDM-02", "CR-062", "Thường", "Hàm đo bắt được nút nhỏ, chữ nhạt, tràn ngang, emoji", { ...GD, given: "Trang có một nút hỏng cố ý", steps: "Đo", expect: "Đủ các lỗi" }, async ({ p }) => {
  await nap(p); const o = await p.run(() => { document.querySelector("#v-kho").insertAdjacentHTML("beforeend", '<div id="hong" style="width:3000px;position:relative"><button style="width:20px;height:20px;padding:0;color:#bbb;background:#fff;border-radius:12px">🧵 a</button><span style="font:11px Arial">nhỏ</span></div>'); document.documentElement.style.overflow = "auto"; document.body.style.overflowX = "visible"; return gdDo(document.querySelector("#hong")); });
  yes(o.tran > 1000, "tràn " + o.tran); for (const k of ["nho", "chu", "tp", "cat", "bo", "emoji"]) yes(o[k].length, k + " phải bắt được");
});

/* ---------- khung menu ---------- */


const GA = { ...ON, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, raw: true };
const PC = { vp: "pc" };
const co = (p) => p.run(() => T.until(() => window.kpGd && T.q("#nav .gdnav,#nav [data-v]"), 6000, "khung").then(() => T.sl(700)));
const vao = async (page, ck, o = {}) => { const p = await page({ cookie: ck, ...o }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&loaded"), 9000, "app")); await co(p); return p; };
// Chữ các mục đang thấy của menu
const muc = (p, goc = "#nav") => p.run((goc) => T.qa("button,[data-gdn]", document.querySelector(goc)).map((b) => T.n(b.querySelector(".gdt") || b)), goc);
const HOP = "#gdtam";

tc("GDM-10", "CR-062", "Cao", "Máy tính: menu trái đủ mục, bấm mục nào mở đúng màn đó và mục đó được đánh dấu", { ...GD, ...PC, seed: SEED(), given: "Chủ shop, 1440px", steps: "Mở hết nhóm, bấm lần lượt", expect: "Đúng thứ tự, đúng màn" }, async ({ p }) => {
  await san(p); await co(p);
  await p.run(() => T.qa("#nav .gdgrp[aria-expanded=false]").forEach((b) => b.click()));
  eq(await muc(p), ["Trang chủ", "Kho", "Bán, nhập hàng", "Bán / Xuất", "Nhập hàng", "Phiếu sắp hàng", "Khách trả hàng", "Trả hàng NCC", "Bán thanh lý", "Chi tiết hàng tồn kho", "Sản xuất, vải, NVL", "Khu vực sản xuất", "Nhập NVL", "Nhập vải · tồn vải", "Nguyên vật liệu / chi phí / lương công nhân", "Đơn hàng", "Khách, nhà cung cấp", "Thu chi", "Báo cáo", "Chi nhánh, sổ sách", "Tổng quan kinh doanh", "Kết sổ cuối ngày", "Chi nhánh cửa hàng", "Nhập tồn đầu kỳ", "Lịch sử chỉnh sửa", "Bàn giao", "Nhân viên"], "menu");
  for (const [t, v, pt] of [["Bán / Xuất", "phieu", "out"], ["Nhập hàng", "phieu", "in"], ["Phiếu sắp hàng", "phieu", "pick"], ["Khách trả hàng", "phieu", "ret"], ["Trả hàng NCC", "phieu", "rets"], ["Khu vực sản xuất", "phieu", "prod"], ["Nguyên vật liệu / chi phí / lương công nhân", "phieu", "inv"], ["Đơn hàng", "don"], ["Khách, nhà cung cấp", "khach"], ["Thu chi", "tien"], ["Báo cáo", "baocao"], ["Bàn giao", "chat"], ["Nhân viên", "nhanvien"], ["Kho", "kho"], ["Trang chủ", "kho"]]) {
    const r = await p.run(async (t) => { await T.click(t, document.querySelector("#nav")); await T.sl(250); return [__ev("cur()"), document.querySelector("#v-phieu").dataset.pt, T.qa('#nav [aria-current="page"]').map((b) => T.n(b.querySelector(".gdt")))]; }, t);
    eq([r[0], r[2]], [v, [t]], t); if (pt) eq(r[1], pt, "loại phiếu " + t);
  }
  for (const [t, thay] of [["Bán thanh lý", /thanh lý/i], ["Nhập NVL", /NVL|nguyên/i], ["Nhập vải · tồn vải", /vải/i], ["Kết sổ cuối ngày", /Kết sổ/], ["Chi nhánh cửa hàng", /chi nhánh/i], ["Nhập tồn đầu kỳ", /đầu kỳ/], ["Lịch sử chỉnh sửa", /Lịch sử/]]) {
    has(await p.run(async (t) => { __ev("close()"); await T.click(t, document.querySelector("#nav")); await T.sl(500); return (T.q("#ov.on") ? T.text("#sh") : "") + (document.querySelector("#kph") ? T.text("#kph") : ""); }, t).catch((e) => { throw new Error(t + ": " + e.message); }), thay, t);
    await p.run(() => { document.querySelector("#kph [data-kpx]")?.click(); });
  }
});
tc("GDM-11", "CR-062", "Cao", "Điện thoại: thanh dưới 5 mục, Lập phiếu và Thêm mở đủ phần còn lại", { ...GD, seed: SEED(), given: "Chủ shop, 375px", steps: "Bấm Lập phiếu, Thêm", expect: "Đủ mục, bấm mở đúng màn" }, async ({ p }) => {
  await san(p); await doi(p, 375, 812); await co(p);
  eq(await muc(p), ["Trang chủ", "Kho", "Lập phiếu", "Đơn hàng", "Thêm"], "thanh dưới");
  await p.run(() => T.click("Lập phiếu", document.querySelector("#nav"))); eq(await muc(p, HOP), ["", "Bán / Xuất", "Nhập hàng", "Phiếu sắp hàng", "Khách trả hàng", "Trả hàng NCC", "Bán thanh lý", "Chi tiết hàng tồn kho"], "Lập phiếu");
  await p.run(async () => { await T.click("Nhập hàng", document.querySelector("#gdtam")); await T.sl(250); }); eq(await p.run(() => [__ev("cur()"), document.querySelector("#v-phieu").dataset.pt, !!T.q("#gdtam")]), ["phieu", "in", false], "mở phiếu nhập");
  eq(await p.run(() => T.text("#gdten")), "Nhập hàng", "tên màn ở thanh đầu");
  await p.run(() => T.click("Thêm", document.querySelector("#nav")));
  eq(await muc(p, HOP), ["", "Khách, nhà cung cấp", "Thu chi", "Báo cáo", "Bàn giao", "Nhân viên", "Khu vực sản xuất", "Nhập NVL", "Nhập vải · tồn vải", "Nguyên vật liệu / chi phí / lương công nhân", "Tổng quan kinh doanh", "Kết sổ cuối ngày", "Chi nhánh cửa hàng", "Nhập tồn đầu kỳ", "Lịch sử chỉnh sửa", "Hướng dẫn sử dụng", "Tiện ích, nghe nhạc"], "Thêm");
  eq(await p.run(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await T.sl(80); return [!!T.q("#gdtam"), T.n(document.activeElement)]; }), [false, "Thêm"], "Esc đóng, trả focus");
  eq(await p.run(async () => { await T.click("Thêm", document.querySelector("#nav")); await T.click("Báo cáo", document.querySelector("#gdtam")); await T.sl(250); return __ev("cur()"); }), "baocao", "mở báo cáo");
});
tc("GDM-12", "CR-062", "Cao", "Nhân viên ít quyền chỉ thấy mục được dùng, thanh dưới không có ô trống", { ...GA, given: "Nhân viên chỉ bán hàng, không xem đơn, không nhập hàng", steps: "Đăng nhập ở điện thoại rồi máy tính", expect: "Không có Nhập hàng, Đơn hàng thay bằng mục kế tiếp" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "s_pick", "c_view", "c_send")), p = await vao(page, nv); await doi(p, 375, 812); await p.run(() => T.sl(300));
  eq(await muc(p), ["Trang chủ", "Kho", "Lập phiếu", "Bàn giao", "Thêm"], "thanh dưới"); eq(await p.run(() => T.qa("#nav button").every((b) => b.getBoundingClientRect().width > 60)), true, "ô đều");
  await p.run(() => T.click("Lập phiếu", document.querySelector("#nav"))); const L = await muc(p, HOP); yes(L.includes("Bán / Xuất") && !L.includes("Nhập hàng") && !L.includes("Trả hàng NCC"), "Lập phiếu: " + L);
  await p.run(() => T.q("#gdtam [data-gdx]").click()); await doi(p, 1440); await p.run(() => T.sl(300)); await p.run(() => T.qa("#nav .gdgrp[aria-expanded=false]").forEach((b) => b.click())); const M = await muc(p);
  // Mục của menu = đúng các nút trang chủ app cho người này thấy, không hơn không kém
  const G = await p.run(() => [...document.querySelectorAll("#hgo>.btn:not(.gdo)")].filter((b) => !b.hidden && getComputedStyle(b).display !== "none").map((b) => T.n(b.querySelector(".hgt,span") || b)).sort());
  eq(M.filter((x) => !["Trang chủ", "Kho", "Bán, nhập hàng", "Chi nhánh, sổ sách", "Bàn giao"].includes(x)).sort(), G, "mục theo quyền"); yes(!M.some((x) => /Nhập hàng|Đơn hàng|Báo cáo|Thu chi|Sản xuất|NVL|Nhân viên/.test(x)), "menu trái: " + M);
});
tc("GDM-13", "CR-062", "Cao", "Đổi tên, ẩn mục trong Cài đặt thì menu mới theo đúng", { ...GD, ...PC, seed: { ...SEED(), settings: { app: { names: { out: "Xuất bán" }, hide: { views: ["don"], types: ["rets"] } } } }, given: "Tên Bán / Xuất đổi thành Xuất bán, ẩn Đơn hàng, Trả hàng NCC", steps: "Mở app", expect: "Menu theo Cài đặt" }, async ({ p }) => {
  await san(p); await co(p); await p.run(() => T.sl(600)); const L = await muc(p); yes(L.includes("Xuất bán") && !L.includes("Bán / Xuất") && !L.includes("Đơn hàng") && !L.includes("Trả hàng NCC"), "menu: " + L);
});
tc("GDM-14", "CR-062", "Cao", "Đang gõ dở phiếu mà bấm menu: hỏi đúng một lần, ở lại thì không mất gì", { ...GD, seed: SEED(), given: "Phiếu bán đã gõ số lượng", steps: "Bấm Đơn hàng, chọn ở lại; bấm Nhập hàng trong Lập phiếu, chọn đi", expect: "Một hộp hỏi mỗi lần" }, async ({ p }) => {
  await san(p); await doi(p, 375, 812); await co(p);
  const r = await p.run(async () => {
    await T.click("Lập phiếu", document.querySelector("#nav")); await T.click("Bán / Xuất", document.querySelector("#gdtam")); await T.until(() => T.q("#pq")); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), 3);
    await T.click("Đơn hàng", document.querySelector("#nav")); await T.until(() => T.ov2(), 3000, "hộp hỏi"); document.querySelector("#sh2 [data-n]").click(); await T.sl(300);
    const o = [__ev("cur()"), T.cell("#plines", "Đen", "S").value, T.ov2()];
    await T.click("Lập phiếu", document.querySelector("#nav")); await T.click("Nhập hàng", document.querySelector("#gdtam")); await T.until(() => T.ov2(), 3000, "hộp hỏi 2"); document.querySelector("#sh2 [data-y]").click(); await T.sl(500);
    return [...o, T.ov2(), document.querySelector("#v-phieu").dataset.pt];
  }); eq(r, ["phieu", "3", false, false, "in"], "giữ phiếu, rồi đi");
});
tc("GDM-15", "CR-062", "Cao", "Cỡ chữ Rất to: menu cao đúng một màn, thanh dưới không che nút cuối", { ...GD, init: "localStorage.setItem('lset:kamyhome',JSON.stringify({font:'1.25'}))", seed: SEED(), given: "Cỡ chữ Rất to", steps: "Xem ở 1440×900 và 375×812", expect: "Không tràn, không che" }, async ({ p }) => {
  await san(p); await nap(p); await co(p); eq(await p.run(() => document.body.style.zoom), "1.25", "đang phóng"); const o = [];
  for (const [w, h] of [[1440, 900], [375, 812]]) { await doi(p, w, h); o.push(await p.run(async (w) => { const o = []; for (const v of ["kho", "don", "baocao"]) { show(v); await T.sl(250); scrollTo(0, 1e6); await T.sl(120); const n = document.querySelector("#nav").getBoundingClientRect(), m = document.querySelector("main").getBoundingClientRect(); o.push([gdDo(document.body, w).tran, Math.round(n.bottom) <= innerHeight + 1, w >= 1024 ? Math.round(n.top) === 0 && n.right <= m.left + 1 : m.bottom - parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom) <= n.top + 1]); } return o; }, w)); }
  eq(o.flat(), Array(6).fill([0, true, true]), "[tràn, trong màn, không che]");
});
tc("GDM-16", "CR-062", "Cao", "Tài khoản chi nhánh không có khung mới, màn chi nhánh vẫn dùng được", { ...GA, given: "Nhân viên chi nhánh", steps: "Đăng nhập", expect: "Như bản cũ" }, async ({ s, page }) => {
  const { own } = await shop(s, null, { ...base(), branches: { q1: { name: "Cửa hàng Q1", createdAt: 1 } } }); const n = await mkAcc(s.base, own, { user: "cn1", role: "branch", br: "q1" }), p = await page({ cookie: n.cookie, raw: true }); await p.goto(); await p.run(() => T.until(() => T.q("#brw,.cnnav"), 12000, "màn chi nhánh")); await p.run(() => T.sl(900));
  eq(await p.run(() => [!!T.q("#nav"), !!T.q("#gdten"), getComputedStyle(document.body).paddingLeft, document.documentElement.scrollWidth <= innerWidth + 1]), [false, false, "0px", true], "khung");
});
tc("GDM-17", "CR-062", "Thường", "Tin bàn giao mới: số đếm hiện ở menu trái và ở Thêm", { ...GA, given: "Người khác vừa gửi 2 tin", steps: "Mở menu", expect: "Số 2 ở mục Bàn giao" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, only("s_out", "o_view", "c_view", "c_send")), p = await vao(page, own, { vp: "pc" }); for (const i of [1, 2]) await s.post("/api/set", { c: "chat", id: "t" + i, data: { text: "Tin " + i, by: uid, byName: "Nhân viên", at: Date.now() + i } }, nv);
  await p.run(() => T.until(() => /2/.test(T.text("#cbadge")) && T.q("#cbadge"), 5000, "số ở menu trái")); await doi(p, 375, 812); await p.run(() => T.sl(300)); await p.run(() => T.click("Thêm", document.querySelector("#nav"))); has(await p.run(() => T.n(T.qa("#gdtam [data-gdn]").find((b) => /Bàn giao/.test(T.n(b))))), /2/, "số ở Thêm");
});

/* ---------- hai chế độ Trang chủ, Kho ---------- */
const the = (p) => p.run(() => [kpGd.mode(), !!T.q("#hgo"), !!T.q("#list")]);
const HOME = ["home", true, false], KHO = ["kho", false, true];
const bamMenu = (p, t) => p.run(async (t) => { await T.click(t, document.querySelector("#nav")); await T.sl(300); }, t);
tc("GDM-20", "CR-062", "Cao", "Mở app là Trang chủ, bấm Kho ra danh sách hàng", { ...GD, seed: SEED(), given: "Mới mở app", steps: "Bấm Kho, bấm Trang chủ", expect: "Mỗi chế độ chỉ hiện phần của mình" }, async ({ p }) => {
  await san(p); await co(p); eq(await the(p), HOME, "mở app"); await bamMenu(p, "Kho"); eq(await the(p), KHO, "Kho"); await bamMenu(p, "Trang chủ"); eq(await the(p), HOME, "Trang chủ");
});
tc("GDM-21", "CR-062", "Cao", "Quay lại về đúng nơi đã đứng: Kho hoặc Trang chủ", { ...GD, seed: SEED(), given: "Đứng ở Kho đã cuộn xuống, rồi ở Trang chủ", steps: "Mở phiếu bán, bấm Quay lại", expect: "Về đúng chế độ, đúng chỗ cuộn" }, async ({ p }) => {
  await san(p); await co(p); await bamMenu(p, "Kho");
  const y = await p.run(async () => { scrollTo(0, 500); await T.sl(80); const y = scrollY; T.qa('#list [data-kq="out"]')[1].click(); await T.sl(400); return [y, __ev("cur()")]; }); eq(y[1], "phieu", "mở phiếu"); yes(y[0] > 200, "đã cuộn");
  await p.run(async () => { document.querySelector("#back").click(); await T.sl(200); if (T.ov2()) document.querySelector("#sh2 [data-y]").click(); await T.sl(500); }); eq(await the(p), KHO, "về Kho"); yes(Math.abs((await p.run(() => scrollY)) - y[0]) < 60, "chỗ cuộn");
  await bamMenu(p, "Trang chủ"); await p.run(async () => { await T.sel('#hgo [data-ht="out"]'); await T.sl(200); document.querySelector("#back").click(); await T.sl(300); }); eq(await the(p), HOME, "về Trang chủ");
});
tc("GDM-22", "CR-062", "Cao", "Gõ mã ở Trang chủ thì sang Kho đã lọc; gõ câu lệnh hay lệnh ghim thì ở lại", { ...GD, seed: SEED(), given: "Đang ở Trang chủ", steps: "Gõ bán cho Khách Một AO-01; gõ AT-2601; về Trang chủ", expect: "Chỉ tìm mã mới chuyển" }, async ({ p }) => {
  await san(p); await co(p); const go = (t) => p.run(async (t) => { T.set("#q", t); await T.sl(500); }, t);
  await go("bán cho Khách Một AO-01 đen S 2"); eq((await the(p))[0], "home", "câu lệnh"); await p.run(() => { window.kpPinOn = 1; }); await go("Tạo mã theo ảnh"); eq((await the(p))[0], "home", "lệnh ghim"); await p.run(() => { window.kpPinOn = 0; });
  await go("AT-2601"); eq(await the(p), KHO, "tìm mã"); eq(await p.run(() => T.qa("#list article .cd").map(T.n)), ["AT-2601"], "đã lọc");
  await bamMenu(p, "Trang chủ"); await p.run(async () => { __ev("renderKho()"); await T.sl(300); }); eq(await the(p), HOME, "về Trang chủ không bị kéo lại Kho"); eq(await p.run(() => document.querySelector("#q").value), "", "ô tìm đã xóa");
});
tc("GDM-23", "CR-062", "Cao", "Chi tiết hàng tồn kho mở từ Trang chủ thì sang Kho và cuộn tới bảng", { ...GD, seed: SEED(), given: "Trang chủ, rồi màn Báo cáo", steps: "Bấm Chi tiết hàng tồn kho ở Lập phiếu", expect: "Thấy bảng tồn" }, async ({ p }) => {
  await san(p); await co(p); const thay = () => p.run(async () => { await T.sl(1200); const r = document.querySelector("#tonw").getBoundingClientRect(); return [kpGd.mode(), __ev("cur()"), r.height > 50 && r.top < innerHeight && r.bottom > 0]; });
  await p.run(() => T.sel("#tjump")); eq(await thay(), ["kho", "kho", true], "từ Trang chủ");
  await bamMenu(p, "Trang chủ"); await p.run(async () => { show("baocao"); await T.sl(200); await T.click("Lập phiếu", document.querySelector("#nav")); await T.click("Chi tiết hàng tồn kho", document.querySelector("#gdtam")); }); eq(await thay(), ["kho", "kho", true], "từ Báo cáo");
});
tc("GDM-24", "CR-062", "Cao", "Lệnh AI lọc tồn, xem chi tiết tồn: sang Kho", { ...GD, seed: SEED(), given: "Đang ở Trang chủ", steps: "Chạy hai lệnh như AI trả về", expect: "Thấy đúng danh sách, đúng bảng" }, async ({ p }) => {
  await san(p); await co(p); await p.ev('runAction({action:"stock_filter",level:"0"})'); await p.run(() => T.sl(500)); eq(await the(p), KHO, "lọc hết hàng"); eq(await p.run(() => T.qa("#list article .cd").map(T.n)), ["HET-01"], "mã hết");
  await bamMenu(p, "Trang chủ"); await p.ev('runAction({action:"stock_detail",filter:{}})'); await p.run(() => T.sl(500)); eq(await p.run(() => [kpGd.mode(), !!T.q("#tonw")]), ["kho", true], "chi tiết tồn");
});
const VAI = () => ({ ...SEED(), msup: { v2: { name: "NCC Vải", fab: true, createdAt: 1 } },
  mats: { CHI: { code: "CHI", name: "Chỉ may", unit: "cuộn", stock: 100, price: 20000, createdAt: 1 }, V01: { code: "V01", name: "Cotton 2 chiều", unit: "kg", fab: true, stock: 50, price: 100000, cols: [{ n: "Đen", q: 50, r: 2 }], createdAt: 2 } } });
for (const [n, m, h] of [["a", "home", 0], ["b", "home", 1], ["c", "kho", 0], ["d", "kho", 1]]) tc("GDM-25" + n, "CR-062", "Cao", "Chỉ đường từng bước mở được mọi màn khi đang ở " + (m === "home" ? "Trang chủ" : "Kho") + `, nửa ${h + 1}`, { ...GD, seed: VAI(), ms: 90000, given: "Shop đủ dữ liệu", steps: "Chạy lần lượt mọi bài chỉ đường", expect: "Không bài nào báo chưa mở được màn" }, async ({ p }) => {
  await san(p); await co(p); const bad = await p.run(async ([m, h]) => {
    const bad = []; for (const id of __ev("TOURS").map((x) => x.id).filter((_, i) => i % 2 === h)) { __ev("sheetDirty=false;close();PL.length=0"); document.querySelector("#ov2").classList.remove("on"); if (__ev("cur()") !== "kho") show("kho"); kpGd.mode(m); const k = T.toasts.length; await __ev("tourStart(" + JSON.stringify(id) + ")"); await T.sl(60); if (T.toasts.slice(k).some((x) => /Chưa mở được/.test(x.s)) || !document.querySelector("#tourP")) bad.push(id); __ev("tourStop()"); } return bad;
  }, [m, h]); eq(bad, [], "bài không mở được");
});

/* ---------- Trang chủ ---------- */
export const SEEDH = () => { const t = Date.now(), b = VAI(); return { ...b, branches: { q1: { name: "Cửa hàng Q1", createdAt: 1 } },
  moves: { ...b.moves, th1: move("out", [["Đen", "S", 1, 0]], { partner: "k1", at: t - 4000 }), th2: move("out", [["Đen", "M", 1, 0]], { partner: "k1", at: t - 5000 }), cu: move("out", [["Đen", "M", 3, 200000]], { partner: "k1", at: t - 3 * 864e5 }) },
  mprod: { tl: { op: "dmg", kind: "sell", lines: [{ code: "AO-01", color: "Đen", qty: 1 }], total: 150000, at: t - 6000 } },
  picks: { p1: { status: "open", partner: "k1", by: "x", at: t, lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1 }] }, p2: { status: "open", partner: "k1", by: "x", at: t, lines: [{ code: "AO-01", color: "Đen", size: "M", qty: 1 }] } } }; };
// Đủ hàng ở xưởng, vải, NVL, khoản chi, thu chi, chi nhánh: dùng cho các màn sản xuất, tiền, chi nhánh
export const SEEDG = () => { const t = Date.now(), b = SEEDH(), L = (c, q, to, o = {}) => ({ code: "AO-01", color: c, qty: q, to, ...o }), D = 864e5;
  return { ...b, products: { ...b.products, "AO-01": { ...b.products["AO-01"], bom: undefined } },
    munits: { ...b.munits, mx: { stage: "may", name: "Xưởng may gia công Hoàng Phát Biên Hòa Đồng Nai" } },
    mprod: { ...b.mprod, c1: { op: "in", stage: "cat", from: "", lines: [L("Đen", 300, "CUT"), L("Trắng", 120, "CUT")], at: t - 5 * D }, m1: { op: "in", stage: "may", from: "CUT", lines: [L("Đen", 180, "m1", { rate: 22000 }), L("Trắng", 60, "mx", { rate: 22000 })], at: t - 4 * D }, g1: { op: "move", stage: "may", from: "m1", lines: [L("Đen", 90, "g1", { wage: 22000 })], wage: 1980000, at: t - 2 * D } },
    cutords: { k1: { lines: [{ code: "AO-01", color: "Đen", qty: 50 }], status: "open", at: t - D } },
    capital: { e1: { kind: "exp", cat: "Điện, nước, mạng", amount: 2450000, paid: false, at: t - D }, e2: { kind: "exp", cat: "Mặt bằng", amount: 18000000, method: "bank", at: t - 9 * D }, v1: { kind: "cap", cat: "Góp vốn", amount: 350000000, method: "bank", at: t - 20 * D }, l1: { kind: "exp", cat: "Lương nhân viên", emp: "Lan", amount: 7800000, method: "cash", at: t - 3 * D } },
    payments: { y1: { partner: "k1", amount: 300000, dir: "in", method: "cash", at: t - D }, y2: { partner: "kd", amount: 1000000000, dir: "in", method: "bank", at: t - 2 * D }, y3: { partner: "n1", amount: 400000, dir: "out", method: "bank", at: t - 3 * D } },
    bmoves: { x1: { br: "q1", type: "in", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 26, cost: 100000, unit: 0 }], at: t - 6 * D, by: "x" }, x2: { br: "q1", type: "out", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 4, cost: 100000, unit: 185000 }], paidNow: 740000, method: "cash", at: t - 1000, by: "x" } } }; };
const O6 = [
  ["Bán hàng", ["Bán / Xuất", "Phiếu sắp hàng", "Đơn hàng", "Khách, nhà cung cấp", "Khách trả hàng", "Bán thanh lý"]],
  ["Kho", ["Kho, mã hàng", "Chi tiết hàng tồn kho", "Nhập hàng", "Trả hàng NCC", "Nhập tồn đầu kỳ"]],
  ["Sản xuất, vải, nguyên vật liệu", ["Khu vực sản xuất", "Hàng cắt giao đi", "Nhập vải · tồn vải", "Nhập NVL", "Nguyên vật liệu / chi phí / lương công nhân"]],
  ["Tiền, sổ sách", ["Thu chi", "Báo cáo", "Tổng quan kinh doanh", "Kết sổ cuối ngày"]],
  ["Chi nhánh, nhân viên", ["Chi nhánh cửa hàng", "Bàn giao", "Nhân viên", "Lịch sử chỉnh sửa"]],
  ["Trợ giúp, cài đặt", ["Hướng dẫn sử dụng", "Chỉ đường từng bước", "Tiện ích, nghe nhạc", "Cài đặt"]]];
// Đọc theo vị trí thật trên màn: tiêu đề rồi các ô dưới nó, trái qua phải
const luoi = (p) => p.run(() => { const L = T.qa("#hgo>.gdh,#hgo>.btn").map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), r.left, e.matches(".gdh"), T.n(e.querySelector(".gdtt") || e.querySelector(".hgt,span") || e).replace(/\s*\(.*\)$/, "").replace(/\s*↓$/, "")]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]); const o = []; for (const [, , h, t] of L) h ? o.push([t, []]) : o.at(-1)[1].push(t); return o; });
const bamO = (p, t) => p.run(async (t) => { __ev("sheetDirty=false;close()"); if (__ev("cur()") !== "kho") show("kho"); kpGd.mode("home"); await T.sl(120); T.qa("#hgo>.btn").find((b) => T.n(b.querySelector(".gdtt,.hgt,span")).startsWith(t)).click(); await T.sl(550); return [kpGd.mode(), __ev("cur()"), document.querySelector("#v-phieu").dataset.pt || "", (T.q("#ov.on") ? document.querySelector("#sh").innerText : "").slice(0, 600), T.q("#kph,#v-nhac.musov") ? "lop" : ""]; }, t);

for (const [n, vp] of [["a", "pc"], ["b", "phone"]]) tc("GDM-30" + n, "CR-062", "Cao", "Trang chủ: sáu nhóm đúng thứ tự, đủ ô (" + (vp === "pc" ? "máy tính" : "điện thoại") + ")", { ...GD, vp, seed: SEEDH(), given: "Chủ shop", steps: "Mở app", expect: "Như hình đã duyệt" }, async ({ p }) => { await san(p); await co(p); await p.run(() => T.sl(900)); eq(await luoi(p), O6, "lưới"); });
tc("GDM-30c", "CR-062", "Cao", "Trang chủ: bấm từng ô mở đúng màn", { ...GD, seed: SEEDH(), ms: 60000, given: "Chủ shop", steps: "Bấm lần lượt 28 ô", expect: "Đúng màn" }, async ({ p }) => {
  await san(p); await co(p); const bad = [];
  for (const [t, v, x] of [["Bán / Xuất", "phieu", "out"], ["Phiếu sắp hàng", "phieu", "pick"], ["Đơn hàng", "don"], ["Khách, nhà cung cấp", "khach"], ["Khách trả hàng", "phieu", "ret"], ["Bán thanh lý", "", /thanh lý/i], ["Kho, mã hàng", "kho", "kho"], ["Chi tiết hàng tồn kho", "kho", "kho"], ["Nhập hàng", "phieu", "in"], ["Trả hàng NCC", "phieu", "rets"], ["Nhập tồn đầu kỳ", "", /đầu kỳ/], ["Khu vực sản xuất", "phieu", "prod"], ["Hàng cắt giao đi", "", /cắt/i], ["Nhập vải", "", /vải/i], ["Nhập NVL", "", /NVL|nguyên/i], ["Nguyên vật liệu / chi phí", "phieu", "inv"], ["Thu chi", "tien"], ["Báo cáo", "baocao"], ["Tổng quan kinh doanh", "phieu", "inv"], ["Kết sổ", "", /Kết sổ/], ["Chi nhánh cửa hàng", "", /chi nhánh/i], ["Bàn giao", "chat"], ["Nhân viên", "nhanvien"], ["Hướng dẫn", "", /Hướng dẫn/i], ["Cài đặt", "", /Cài đặt/i]]) {
    const r = await bamO(p, t).catch((e) => ["lỗi " + e.message]), ok = v === "phieu" ? r[1] === v && r[2] === x : v === "kho" ? r[0] === x : v ? r[1] === v : x.test(r[3] || "");
    if (!ok) bad.push([t, ...r]);
  } eq(bad, [], "ô mở sai");
});
tc("GDM-30d", "CR-062", "Cao", "Mục ẩn trong Cài đặt không hiện ở Trang chủ", { ...GD, ...PC, seed: { ...SEEDH(), settings: { app: { hide: { views: ["don", "tien"], types: ["rets", "prod"] } } } }, given: "Ẩn Đơn hàng, Thu chi, Trả hàng NCC, Khu vực sản xuất", steps: "Mở app", expect: "Bốn ô đó không có" }, async ({ p }) => {
  await san(p); await co(p); await p.run(() => T.sl(900)); const L = (await luoi(p)).flatMap((g) => g[1]); eq(["Đơn hàng", "Thu chi", "Trả hàng NCC", "Khu vực sản xuất"].filter((x) => L.includes(x)), [], "ô phải ẩn"); eq(L.length, 24, "ô còn lại");
});
tc("GDM-31", "CR-062", "Cao", "Bốn số ở Trang chủ bằng đúng số ở Báo cáo, Tồn quỹ, Khách đang nợ, Shop đang nợ; bấm vào mở đúng màn", { ...GD, seed: SEEDH(), given: "Có bán hôm nay, 3 ngày trước, bán thanh lý, một chi nhánh", steps: "Đọc số, bấm từng số", expect: "Khớp từng đồng" }, async ({ p }) => {
  await san(p); await co(p); await p.run(() => T.until(() => T.qa("#gdso button").length === 4, 5000, "bốn số"));
  const S = await p.run(() => T.qa("#gdso button").map((b) => [T.n(b.querySelector("span")), T.n(b.querySelector("b"))])); eq(S.map((x) => x[0]), ["Doanh thu hôm nay", "Tồn quỹ, tiền đang có", "Khách đang nợ", "Shop đang nợ"], "tên");
  const G = await p.run(async () => { const o = []; for (let i = 0; i < 4; i++) { __ev("sheetDirty=false;close()"); if (__ev("cur()") !== "kho") show("kho"); kpGd.mode("home"); await T.sl(150); T.qa("#gdso button")[i].click(); await T.sl(500); o.push(i ? T.text("#sh").slice(0, 900) : [__ev("cur()"), T.text("#v-baocao [data-rg].on"), [...document.querySelectorAll("#rkp .rpk>div")].map(T.n).filter((x) => /doanh thu/i.test(x)).join(" | ")]); } return o; });
  eq(G[0].slice(0, 2), ["baocao", "Hôm nay"], "mở báo cáo hôm nay"); has(G[0][2], S[0][1], "doanh thu"); has(G[1], "Tồn quỹ: " + S[1][1], "tồn quỹ"); has(G[2], S[2][1], "khách nợ"); has(G[3], S[3][1], "shop nợ");
  eq(await p.run(() => [T.n(document.querySelector("#kp [data-rcv] b")), T.n(document.querySelector("#kp [data-dtall] b"))]), [S[2][1], S[3][1]], "bằng ô cũ của app");
});
tc("GDM-32", "CR-062", "Cao", "Thủ kho không thấy số tiền nào ở Trang chủ", { ...GA, given: "Nhân viên chỉ xem kho, nhập hàng", steps: "Đăng nhập", expect: "Không có số tiền, không có khung trống, nhóm không có quyền thì ẩn" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_in", "s_pick"), SEED()), p = await vao(page, nv); await p.run(() => T.sl(900));
  eq(await p.run(() => [!!T.q("#gdso"), /\d\s*đ(\s|$)|₫/.test(document.querySelector("#v-kho").innerText)]), [false, false], "số tiền"); const L = await luoi(p); yes(L.every((g) => g[1].length), "nhóm trống: " + JSON.stringify(L)); yes(!L.some((g) => /Tiền/.test(g[0])), "nhóm Tiền phải ẩn: " + JSON.stringify(L)); yes(!L.flat(2).some((t) => /Bán \/ Xuất|Báo cáo|Thu chi|Nhân viên$/.test(t)), "ô ngoài quyền: " + JSON.stringify(L));
});
tc("GDM-33", "CR-062", "Cao", "Thanh việc cần xử lý: đủ, bấm mở đúng; không có việc thì không có thanh", { ...GD, seed: SEEDH(), given: "Hai phiếu thiếu giá, hai phiếu sắp hàng chờ", steps: "Xem, bấm; duyệt hết", expect: "Đúng" }, async ({ p, s }) => {
  await san(p); await co(p); await p.run(() => T.until(() => T.q("#kpbbar") && T.q("#kpxpick"), 6000, "hai thanh"));
  has(await p.run(() => T.text("#kpbbar")), /2 phiếu còn thiếu/, "thiếu giá"); has(await p.run(() => T.text("#kpxpick")), /2 phiếu sắp hàng/, "sắp hàng"); eq(await p.run(() => T.qa("#kpbbar svg.ic,#kpxpick svg.ic").length), 2, "icon hai thanh");
  await p.run(async () => { document.querySelector("#kpxpick").click(); await T.sl(500); }); eq(await p.run(() => [__ev("cur()"), document.querySelector("#v-phieu").dataset.pt]), ["phieu", "pick"], "mở phiếu sắp hàng");
  await p.run(async () => { await __ev("Promise.all(['p1','p2'].map(k=>db.doc('picks/'+k).update({status:'done'})))"); show("kho"); await T.sl(1500); }); eq(await p.run(() => !!T.q("#kpxpick")), false, "hết việc");
});
tc("GDM-34", "CR-062", "Cao", "Máy khác lập phiếu bán thì số ở Trang chủ tự đổi", { ...GD, seed: SEEDH(), given: "Trang chủ đang mở", steps: "Máy khác ghi một phiếu bán 777.000", expect: "Doanh thu tăng trong 3 giây" }, async ({ p, s }) => {
  await san(p); await co(p); const so = () => p.run(() => +T.text("#gdso button b").replace(/\D/g, "")); await p.run(() => T.until(() => T.q("#gdso button"), 5000, "số")); const a = await so();
  await s.post("/api/set", { c: "moves", id: "may2", data: move("out", [["Đen", "S", 1, 777000]], { partner: "k1", at: Date.now() }), bulk: true });
  await p.run((v) => T.until(() => +T.text("#gdso button b").replace(/\D/g, "") === v, 3000, "số mới"), a + 777000);
});
for (const [n, m] of [["35", "home"]]) tc("GDM-" + n, "CR-062", "Cao", "Trang chủ ở 7 bề rộng: không tràn, đủ vùng chạm, tương phản, không emoji", { ...GD, seed: SEEDH(), given: "Đủ dữ liệu", steps: "Đo từ 320 đến 1920", expect: "Không lỗi" }, async ({ p }) => {
  await san(p); await co(p); await nap(p); await p.run(() => T.until(() => T.q("#gdso button") && T.q("#kpbbar"), 6000, "xong")); const bad = [];
  for (const w of RONG) { await doi(p, w); const o = await p.run(async (w) => { await T.sl(300); return gdDo(document.querySelector("#v-kho"), w); }, w); for (const k in o) if (Array.isArray(o[k]) ? o[k].length : o[k]) bad.push(`${w} ${k}: ${JSON.stringify(o[k])}`); } yes(!bad.length, bad.join("\n"));
});
tc("GDM-36", "CR-062", "Thường", "Đổi sang tiếng Anh: Trang chủ không lỗi, bấm vẫn đúng", { ...GD, seed: SEEDH(), init: "localStorage.setItem('lset:kamyhome',JSON.stringify({lang:'en'}))", given: "Ngôn ngữ English", steps: "Mở app, bấm ô bán hàng", expect: "Mở phiếu bán" }, async ({ p }) => {
  await san(p); await co(p); await p.run(() => T.sl(900)); const r = await p.run(async () => { const n = T.qa("#hgo>.btn").length, t = T.n(document.querySelector("#hgo [data-ht=out]")); document.querySelector("#hgo [data-ht=out]").click(); await T.sl(400); return [n, /Sell/.test(t), __ev("cur()")]; }); eq(r, [28, true, "phieu"], "ô");
});

/* ---------- màn Kho ---------- */
const vaoKho = async (p) => { await san(p); await co(p); await p.run(async () => { kpGd.mode("kho"); await T.sl(500); }); };
tc("GDM-40", "CR-062", "Cao", "Kho: Hàng đang có chỉ còn bốn số, đúng số app tính", { ...GD, ...PC, seed: SEEDH(), given: "Chủ shop", steps: "Mở Kho, bấm từng số", expect: "Bốn số; bấm vốn mở bảng vốn trong kho" }, async ({ p }) => {
  await vaoKho(p); eq(await p.run(() => T.qa("#kp>button").map((b) => Object.keys(b.dataset)[0]).sort()), ["brv", "kall", "kcap", "kton"], "bốn số"); eq(await p.run(() => T.text("#kp [data-kall] b")), String(Object.keys(SEEDH().products).length), "mã hàng");
  has(await p.run(async () => { T.q("#kp [data-kcap]").click(); await T.sl(400); return T.text("#sh"); }), /Tiền vốn đang nằm trong kho/, "bấm vốn");
});
tc("GDM-41", "CR-062", "Cao", "Kho: bộ lọc hết hàng, sắp hết, dưới 50, dưới 100 ra đúng danh sách; điện thoại là ô chọn", { ...GD, ...PC, seed: SEEDH(), given: "4 mã", steps: "Bấm từng bộ lọc ở máy tính, chọn ở điện thoại", expect: "Số và danh sách khớp app" }, async ({ p }) => {
  await vaoKho(p); const ds = () => p.run(() => T.qa("#list article .cd").map((e) => T.n(e).split(" ")[0]).sort());
  for (const k of ["0", "low", "50", "100"]) { const r = await p.run(async (k) => { T.q(`#gdloc [data-gdk="${k}"]`).click(); await T.sl(350); return [T.n(T.q(`#gdloc [data-gdk="${k}"] b`)), T.q(`#gdloc [data-gdk="${k}"]`).getAttribute("aria-pressed"), __ev(`Object.values(P).filter(p=>KFS[${JSON.stringify(k)}][1](total(p),p)).map(p=>p.code).sort()`)]; }, k); eq(await ds(), r[2], "danh sách " + k); eq([r[0], r[1]], [String(r[2].length), "true"], "số " + k); }
  await p.run(async () => { T.q('#gdloc [data-gdk=""]').click(); await T.sl(350); }); eq((await ds()).length, 4, "tất cả");
  await doi(p, 375, 812); await p.run(async () => { await T.sl(200); const s = T.q("#gdloc select"); s.value = "0"; s.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(350); }); eq(await ds(), ["HET-01"], "ô chọn");
});
// CR-066: thẻ mã trong Kho chỉ còn Sửa, Bán / Xuất, Nhập hàng (ảnh khách gạch các nút còn lại)
for (const [n, set, L] of [["a", {}, ["ed", "in", "out"]], ["b", { hide: { types: ["in"] } }, ["ed", "out"]]]) tc("GDM-42" + n, "CR-066", "Cao", "Thẻ mã trong Kho chỉ còn Sửa, Bán / Xuất, Nhập hàng" + (n === "b" ? " (đã ẩn Nhập hàng trong Cài đặt)" : ""), { ...GD, seed: { ...SEEDH(), settings: { app: set } }, given: "Chủ shop, có xưởng ở mọi công đoạn", steps: "Xem nút trên từng thẻ, bấm từng nút", expect: "Đúng các nút đó, mở đúng màn, có sẵn mã" }, async ({ p }) => {
  await vaoKho(p); const R = await p.run(() => T.qa("#list article").map((a) => T.qa("button,summary", a).map((b) => b.dataset.kq || ("ed" in b.dataset ? "ed" : T.n(b))).sort())); eq(R, Array(4).fill(L), "nút trên thẻ"); eq(await p.run(() => new Set([...document.querySelector("#list article .kq").children].filter(T.vis).map((b) => b.offsetTop)).size), 1, "các nút cùng một hàng"); if (n === "b") return;
  for (const [k, v, pt] of [["[data-kq=out]", "phieu", "out"], ["[data-kq=in]", "phieu", "in"], ["[data-ed]", "them", null]]) {
    const r = await p.run(async (k) => { __ev("sheetDirty=false;PL.length=0;close()"); if (__ev("cur()") !== "kho") show("kho"); kpGd.mode("kho"); await T.sl(250); document.querySelector("#list article " + k).click(); await T.sl(600); return [__ev("cur()"), document.querySelector("#v-phieu").dataset.pt]; }, k); eq(r[0], v, k); if (pt) eq(r[1], pt, k);
  }
});
tc("GDM-43", "CR-062", "Cao", "Ô rời khỏi Kho vẫn mở được từ chỗ mới", { ...GD, seed: SEEDH(), given: "Chủ shop", steps: "Mở Khu vực sản xuất, bấm các nút theo dõi, tạo công đoạn", expect: "Mở đúng bảng" }, async ({ p }) => {
  await san(p); await co(p); const D = await p.run(async () => { show("phieu"); setType("prod"); await T.sl(600); document.querySelector("#gdsx .gdvk")?.click(); await T.sl(80); return T.qa("#gdsx button:not(.gdvk)").map((b) => [b.dataset.gdtap, T.n(b)]); });
  eq(D.map((x) => x[0]), ["#kp [data-trk=cat]", "#kp [data-trk=theu]", "#kp [data-trk=may]", "#kp [data-trk=giat]", "#kp [data-trk=ht]", "#kp [data-cutv]", "#kcst"], "dải nút");
  for (const [s, t] of D) { const h = await p.run(async (s) => { __ev("sheetDirty=false;close()"); T.qa("#gdsx button").find((b) => b.dataset.gdtap === s).click(); await T.sl(450); return T.q("#ov.on") || T.ov2() ? T.text(T.ov2() ? "#sh2" : "#sh").slice(0, 200) : ""; }, s); yes(h, t + " phải mở bảng"); }
  eq(await p.run(async () => { __ev("sheetDirty=false;close()"); document.querySelector("#sh2 [data-n],#sh2 [data-x]")?.click(); __ev("$('#ov2').classList.remove('on')"); document.querySelector("#gtab [data-mt=may]").click(); await T.sl(400); return !!T.q("#gdsx"); }), false, "chỉ ở Tổng quan");
});
tc("GDM-44", "CR-066", "Cao", "80 mã: thẻ nạp thêm khi cuộn cũng chỉ có ba nút", { ...GD, seed: { ...SEED(), products: Object.fromEntries(Array.from({ length: 80 }, (_, i) => ["MA-" + (100 + i), prod("MA-" + (100 + i), { stock: { "Đen__S": i }, createdAt: i })])) }, given: "80 mã", steps: "Cuộn hết", expect: "80 thẻ, mỗi thẻ ba nút" }, async ({ p }) => {
  await p.run(() => T.until(() => __ev("permReady&&loaded&&Object.keys(P).length>=80"), 8000, "dữ liệu")); await co(p); eq(await p.run(async () => { kpGd.mode("kho"); __ev("renderKho()"); await T.sl(300); __ev("kmoreAll()"); await T.sl(400); const A = [...document.querySelectorAll("#list article")]; return [A.length, A.filter((a) => T.qa("button,summary", a).length === 3).length]; }), [80, 80], "thẻ, đủ ba nút");
});
tc("GDM-45", "CR-062", "Cao", "Kho ở 7 bề rộng: không tràn, đủ vùng chạm, tương phản, không emoji", { ...GD, seed: SEEDH(), given: "Tên dài, 12 size, tồn âm", steps: "Đo từ 320 đến 1920", expect: "Không lỗi" }, async ({ p }) => {
  await vaoKho(p); await nap(p); await p.run(async () => { document.querySelector("#kptv")?.scrollIntoView(); await T.sl(700); scrollTo(0, 0); }); const bad = [];
  for (const w of RONG) { await doi(p, w); const o = await p.run(async (w) => { await T.sl(300); return { ...gdDo(document.querySelector("#v-kho"), w), trannut: T.qa("#v-kho .kq>button,#gdnh .btn").filter((b) => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > 60).map(T.n).slice(0, 4) }; }, w); for (const k in o) if (Array.isArray(o[k]) ? o[k].length : o[k]) bad.push(`${w} ${k}: ${JSON.stringify(o[k])}`); }
  yes(!bad.length, bad.join("\n"));
});

/* ---------- số liệu hai giao diện ---------- */
tc("GDM-50", "CR-062", "Cao", "Cùng dữ liệu, giao diện cũ và mới ra cùng tồn, giá vốn, công nợ, tồn quỹ, báo cáo", { ...GD, seed: SEEDH(), given: "Hai server cùng dữ liệu bịa, một bật một tắt KAMY_GD", steps: "Tính ở cả hai", expect: "Bằng nhau" }, async ({ p, C }) => {
  const s2 = await env(); try {
    await s2.seed(SEEDH()); const p2 = await C.page(s2.base, { vp: PHONE }); await p2.open();
    const tinh = async (p) => { await san(p); return p.run(async () => { await T.sl(1200); show("baocao"); await T.sl(400); document.querySelector("#v-baocao [data-rg=rp][data-d='0']").click(); await T.sl(600); const q = __ev("tqData(Date.now())"); return {
      ton: __ev("Object.fromEntries(Object.values(P).map(p=>[p.code,total(p)]))"), von: __ev("JSON.stringify(rcBuild().dmg||{})+capAll()"), no: __ev("[debtTotal(),rcvTotal(),...Object.keys(PA).sort().map(balance)]"), quy: [q.cash, q.bank, q.all],
      bc: [...document.querySelectorAll("#rkp b,#v-baocao table td")].map(T.n), kp: [...document.querySelectorAll("#kp b")].map(T.n) }; }); };
    const [a, b] = [await tinh(p2), await tinh(p)]; yes(a.bc.length > 8 && a.kp.length > 8, "phải có số để so"); eq(b, a, "số liệu"); await p2.close();
  } finally { await s2.stop(); }
});
tc("GDM-51", "CR-062, CR-005, CR-058", "Cao", "Thay SU-01, MN-08, MN-09: ô Lịch sử chỉnh sửa theo quyền; mục Nguyên vật liệu / chi phí từng bị ẩn vẫn hiện, tên mới, bấm mở đúng màn", { ...ON, ...GD, env: { ...ON.env, ...GD.env }, raw: true, given: "Cài đặt đang lưu ẩn Nguyên vật liệu / chi phí, Trả hàng NCC và tên cũ của mục", steps: "Admin và nhân viên mở Trang chủ; Admin bật, tắt quyền xem lịch sử; bấm hai ô", expect: "Ô hiện, mất theo quyền không cần tải lại; Trả hàng NCC vẫn ẩn; tiêu đề màn là tên mới" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { p_view: true, s_out: true }, base()); await s.post("/api/set", { c: "settings", id: "app", data: { hide: { views: [], types: ["inv", "rets"] }, names: { inv: "Nguyên vật liệu / chi phí" } }, bulk: true }, own);
  const p = await page({ cookie: own }), n = await page({ cookie: nv }), ten = "Nguyên vật liệu / chi phí / lương công nhân";
  const r = await p.run(async () => { await T.sl(1500); const v = (q) => T.vis(document.querySelector(q)); return [v("#gkph"), v("#ginv"), v("#gopen"), v('#hgo [data-ht="rets"]'), T.n(document.querySelector("#ginv .hgt")), document.documentElement.scrollWidth <= innerWidth]; });
  eq(r, [true, true, true, false, ten, true], "Admin");
  const co = () => n.run(() => { const b = document.querySelector("#gkph"); return !!b && T.vis(b); }); await n.run(() => T.sl(1200)); eq(await co(), false, "nhân viên chưa có quyền");
  for (const v of [true, false]) { const k = await s.post("/api/accounts/update", { uid, rights: { ...s.all("staff")[uid].rights, h_view: v } }, own); eq(k.status, 200, k.body.error); await n.run(() => T.sl(1500)); eq(await co(), v, v ? "vừa bật" : "vừa tắt"); }
  eq(await p.run(async () => { document.querySelector("#ginv").click(); await T.sl(700); return T.n(T.q("#v-phieu > h2")); }), ten, "tiêu đề màn");
});

/* ---------- lỗi tìm ra ở lượt soát toàn nhánh ---------- */
const CN = { ...SEEDH(), branches: { b1: { name: "Cửa hàng Q1", staff: [], emails: [], at: 1 } } };
tc("GDM-52", "CR-062", "Cao", "Chi nhánh: các nút việc đọc được, có khung; vẫn có Hướng dẫn, Nghe nhạc", { ...GA, given: "Tài khoản chi nhánh trên điện thoại", steps: "Mở app", expect: "Nút Bán hàng nền đậm chữ trắng, nút khác có viền, đủ hai nút tiện ích" }, async ({ s, page }) => {
  const { own } = await shop(s, null, CN), n = await mkAcc(s.base, own, { user: "nvq1", role: "branch", br: "b1" }), p = await page({ cookie: n.cookie });
  const r = await p.run(async () => { await T.until(() => T.q("#brw [data-cnact] button"), 6000, "màn chi nhánh"); await T.sl(500);
    const sang = (c) => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a < 0.5 ? 255 : (r * 299 + g * 587 + b * 114) / 1000; };
    return { mo: T.qa("#brw [data-cnact] button").filter((b) => { const c = getComputedStyle(b); return Math.abs(sang(getComputedStyle(b.querySelector(".cnl") || b).color) - sang(c.backgroundColor)) < 100 || parseFloat(c.borderTopWidth) < 1; }).map(T.n), tien: ["#ghelp", "#mus"].map((x) => T.vis(document.querySelector(x))) }; });
  eq(r, { mo: [], tien: [true, true] }, "nút khó đọc, nút tiện ích");
});
tc("GDM-53", "CR-062", "Cao", "PDF danh sách kho từ máy tính: tên hàng, bảng size không bị ép, đủ số tổng", { ...GD, vp: "pc", seed: SEEDH(), given: "Màn Kho ở 1440px", steps: "Dựng khung PDF như exportPdf", expect: "Tên rộng trên 150px, bảng không bị cắt, không có vạch trống" }, async ({ p }) => {
  await san(p); for (const m of ["home", "kho"]) { const r = await p.run(async (m) => { if (m === "kho") document.querySelector('#nav [data-v="kho"]').click(); await T.sl(900);
    const k = document.querySelector("#v-kho"), c = k.cloneNode(true), b = document.createElement("div"); b.className = "pdfdoc"; c.removeAttribute("id"); c.classList.remove("on"); c.style.display = "block"; c.querySelectorAll("input,select,textarea,.seg,.sbar,.bar,[data-rgw],.btn,.ib,label.chip,.sug,h2,[data-x],[hidden],.md,.nopdf").forEach((e) => e.remove()); b.append(c); document.body.append(b);
    const o = { ten: [...b.querySelectorAll("#list .nm")].filter((e) => e.offsetWidth < 150).length, bang: [...b.querySelectorAll("#list .wrapx")].filter((e) => e.scrollWidth > e.clientWidth + 1).length, ma: b.querySelectorAll("#list .tag").length > 2, vach: [...b.querySelectorAll(".gdh,.gdkh")].filter((e) => e.offsetHeight).length, so: [...b.querySelectorAll("#kp>*")].filter((e) => !e.offsetHeight).length }; b.remove(); return o; }, m); eq(r, { ten: 0, bang: 0, ma: true, vach: 0, so: 0 }, m); }
});
tc("GDM-54", "CR-062", "Cao", "Máy tính hẹp, chữ To và Rất to: số tiền, tiêu đề, nút ở Trang chủ không đè nhau", { ...GD, seed: SEEDH(), given: "Số tiền hàng tỷ", steps: "1024, 1100, 1280 và 320, 360px × ba cỡ chữ", expect: "Không số nào tràn ô, không cuộn ngang" }, async ({ p }) => {
  await san(p); const L = []; for (const w of [320, 360, 1024, 1100, 1280]) for (const z of ["", "1.12", "1.25"]) { await doi(p, w); const r = await p.run(async (z) => { document.body.style.zoom = z; await T.sl(350); const H = [...document.querySelectorAll("#gdso b,#gdhd h1,#gdnh .btn")].filter(T.vis).map((e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(); return [T.n(e), a]; }), o = [];
    for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) { const [m, a] = H[i], [n, b] = H[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push(m + " × " + n); }
    if (document.documentElement.scrollWidth > innerWidth) o.push("cuộn ngang " + (document.documentElement.scrollWidth - innerWidth) + " " + [...document.querySelectorAll("#v-kho *,header *,#nav *")].filter((e) => T.vis(e) && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map((e) => e.tagName + "#" + e.id + "." + e.className).join(" ")); return o; }, z); if (r.length) L.push(`${w}/${z}: ${r.join("; ")}`); }
  eq(L, [], "chỗ đè, tràn");
});
tc("GDM-55", "CR-062", "Cao", "Màn Nhân viên đang sửa dở: mở nhóm menu, tấm Thêm không hỏi và không mất phần đang sửa", { ...GA, vp: "pc", given: "Admin đang sửa quyền một người, chưa lưu", steps: "Bấm nhóm Sản xuất, vải, NVL; ở điện thoại bấm Thêm", expect: "Không có hộp hỏi, phần đang sửa còn nguyên" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, { p_view: true }, SEEDH()), p = await page({ cookie: own });
  const r = await p.run(async (u) => { show("nhanvien"); await T.acc(u); const c = T.q("[data-rt]:not(:disabled)"); c.click(); await T.sl(200); document.querySelector('#nav [data-gdg="sx"]').click(); await T.sl(500); const a = [!!T.q("#ov2.on"), !!T.q("[data-kpd]")]; document.querySelector('#nav [data-gdm="them"]').click(); await T.sl(500); return [...a, !!T.q("#ov2.on"), !!T.q("[data-kpd]"), !!T.q("#gdtam")]; }, uid);
  eq(r, [false, true, false, true, true], "hỏi, còn phần sửa, hỏi, còn phần sửa, tấm Thêm");
});
tc("GDM-56", "CR-062", "Cao", "Gõ câu lệnh từng chữ ở Trang chủ thì ở lại Trang chủ; gõ mã thì sang Kho", { ...GD, seed: SEEDH(), given: "Trang chủ", steps: "Gõ từng chữ 'bán cho Khách Một AO-01 đen S 1', có lúc ngừng; xóa, gõ 'AO-01'", expect: "Lệnh: Trang chủ. Mã: Kho" }, async ({ p }) => {
  await san(p); const go = (t, nghi) => p.run(async (t, nghi) => { const q = document.querySelector("#q"); q.value = ""; for (const c of t) { q.value += c; q.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(c === nghi ? 1100 : 60); } await T.sl(1300); return document.querySelector("#v-kho").dataset.gd; }, t, nghi);
  eq([await go("bán cho Khách Một AO-01 đen S 1", ""), await go("bán cho Khách Một", "b"), await go("AO-01", "")], ["home", "home", "kho"], "chế độ");
});
tc("GDM-57", "CR-062", "Cao", "Ẩn Báo cáo trong Cài đặt thì Trang chủ không hiện Doanh thu hôm nay", { ...GD, seed: { ...SEEDH(), settings: { app: { hide: { views: ["baocao"], types: [] } } } }, given: "Báo cáo bị ẩn", steps: "Mở Trang chủ", expect: "Còn ba số" }, async ({ p }) => {
  await san(p); eq(await p.run(async () => { await T.sl(2500); return [...document.querySelectorAll("#gdso span")].map(T.n); }), ["Tồn quỹ, tiền đang có", "Khách đang nợ", "Shop đang nợ"], "các số");
});

/* ---------- lớp dùng chung cho mọi màn (kamy-man.js, man.css) ---------- */
const MAN = [["Bán", "show('phieu');setType('out')"], ["Nhập", "setType('in')"], ["Khách trả", "setType('ret')"], ["Trả NCC", "setType('rets')"], ["Sắp hàng", "setType('pick')"], ["Sản xuất", "setType('prod')"], ["Chi phí", "setType('inv')"], ["Khách", "show('khach')"], ["Tạo mã", "show('them')"], ["Đơn", "show('don')"], ["Thu chi", "show('tien')"], ["Báo cáo", "show('baocao')"], ["Bàn giao", "show('chat')"], ["Nhân viên", "show('nhanvien')"],
  ["Chi tiết mã", "openProduct('AO-01')"], ["Sửa mã", "editProduct('AO-01')"], ["Khách Một", "openPartner('k1')"], ["Đơn b2", "viewOrder('b2')"], ["Cài đặt", "openSettings()"], ["Tồn quỹ", "tqView()"], ["Chi nhánh", "brHome()"], ["Kết sổ", "ksView()"], ["Vốn ban đầu", "voView()"], ["Vốn thực tế", "vtView()"], ["Hàng cắt", "cutView()"], ["Thanh lý", "tlView()"], ["Tồn đầu kỳ", "otView()"]];
for (const [n, w] of [["a", 375], ["b", 1440]]) tc("GDM-60" + n, "CR-062", "Cao", `Mọi màn và bảng trượt ở ${w}px: không emoji, số không đè nhau, không cuộn ngang`, { ...GD, seed: SEEDH(), ms: 90000, given: "Số tiền hàng tỷ, tên dài", steps: MAN.map((x) => x[0]).join(", "), expect: "Không lỗi nào" }, async ({ p }) => {
  await san(p); await doi(p, w); const L = [];
  for (const [t, m] of MAN) { await p.ev("sheetDirty=false;close()"); await p.ev(m + ";0"); const r = await p.run(async () => { await T.sl(450); const o = [], g = document.querySelector("#ov.on #sh") || document.querySelector("main>section.on"), W = document.createTreeWalker(g, NodeFilter.SHOW_TEXT);
    for (let n; (n = W.nextNode());) { const e = n.data.match(/(?![☑☐✕✓✗↗▶◀©®™])\p{Extended_Pictographic}/u); if (e && T.vis(n.parentElement) && !n.parentElement.closest("option,textarea,.nhx,#v-nhac")) o.push("emoji " + n.data.trim().slice(0, 30)); }
    for (const k of g.querySelectorAll(".kp")) { const B = [...k.querySelectorAll("b")].filter(T.vis).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [T.n(e), r.getBoundingClientRect()]; }); B.forEach(([s, a], i) => B.slice(i + 1).forEach(([u, b]) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push("đè " + s + " × " + u); })); }
    if (document.documentElement.scrollWidth > innerWidth || g.scrollWidth > g.clientWidth + 1) o.push("cuộn ngang"); return [...new Set(o)]; }); if (r.length) L.push(`${t}: ${r.join("; ")}`); }
  eq(L, [], "các màn");
});
tc("GDM-61", "CR-062", "Cao", "Điện thoại: nhóm nút lọc là ô chọn, chọn thì lọc đúng như bấm nút", { ...GD, seed: SEEDH(), given: "Màn Đơn hàng ở 375px", steps: "Chọn Nhập ở ô chọn; đổi về Tất cả; mở máy tính", expect: "Danh sách lọc theo; máy tính vẫn là nhóm nút" }, async ({ p }) => {
  await san(p); await doi(p, 375); const r = await p.run(async () => { show("don"); await T.sl(400); const s = [...document.querySelectorAll("#v-don select.gdchon")][0], n = () => document.querySelectorAll("#v-don [data-ord]").length, a = n(), chon = async (rx) => { s.selectedIndex = [...s.options].findIndex((o) => rx.test(o.text)); s.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(400); };
    await chon(/Nhập/); const b = n(), on = T.n(document.querySelector("#v-don .seg button.on")); await chon(/Tất cả/); return [a > b && b > 0, on, n() === a, T.vis(s)]; });
  eq(r, [true, "Nhập", true, true], "lọc"); await doi(p, 1440); eq(await p.run(async () => { await T.sl(300); return [T.vis(document.querySelector("#v-don select.gdchon")), T.vis(document.querySelector("#v-don .seg"))]; }), [false, true], "máy tính");
});

/* ---------- phiếu và đơn hàng (phieu.css) ---------- */
const FI = "openConfirm({type:'out',reason:'store',partner:'k1',items:[{code:'AO-01',color:'Đen',size:'S',qty:2,price:200000},{code:'AO-01',color:'Đen',size:'M',qty:99,price:200000}],fixed:true,fromPhieu:true})";
tc("GDM-62", "CR-062", "Cao", "Đơn hàng: máy tính xếp cột, điện thoại xếp dòng; chữ, số trong từng đơn như bản cũ", { ...GD, seed: SEEDH(), given: "Đơn còn nợ, đơn không tiền, tên khách dài", steps: "Mở Đơn hàng ở 7 bề rộng", expect: "Từ 1280px có đầu cột và các cột thẳng hàng; hẹp hơn thì không; không tràn; bấm mở đúng đơn" }, async ({ p }) => {
  await san(p); await p.ev("show('don');0"); const L = [];
  for (const w of RONG) { await doi(p, w); const o = await p.run(async (w) => { await T.sl(350); const o = [], D = T.qa("#dlist .gddon"), x = (s) => new Set(D.map((d) => d.querySelector(s)).filter((e) => e && T.vis(e)).map((e) => Math.round(e.getBoundingClientRect().left))).size;
    if (T.vis(document.querySelector("#dlist .gddh")) !== w >= 1280) o.push("đầu cột"); if (w >= 1280 && [".gdt", ".gdl", ".gdn", ".gdtt"].some((s) => x(s) !== 1)) o.push("cột lệch " + [".gdt", ".gdl", ".gdn", ".gdtt"].map(x));
    if (document.documentElement.scrollWidth > innerWidth) o.push("cuộn ngang"); for (const d of D) { const B = [...d.querySelectorAll(".gdn,.gdt,.gds,.gdl,.bl b,.gdtt")].filter(T.vis).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [T.n(e), r.getBoundingClientRect()]; }); B.forEach(([s, a], i) => B.slice(i + 1).forEach(([u, b]) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o.push("đè " + s + " × " + u); })); } return o; }, w); if (o.length) L.push(w + ": " + o.join("; ")); }
  eq(L, [], "bố cục"); const r = await p.run(async () => { const d = document.querySelector('#dlist [data-ord="b2"]') || document.querySelector("#dlist [data-ord]"), t = d.textContent.replace(/\s+/g, " ").trim(); d.click(); await T.sl(400); return [t, !!T.q("#ov.on #sh .inv")]; }); has(r[0], /^Bán \/ Xuất · .+ \d+:\d+ \d+\/\d+\/\d+ · \d+ sp/, "chữ như bản cũ"); eq(r[1], true, "mở đơn");
});
tc("GDM-63", "CR-062", "Cao", "Lập phiếu: tên màn theo loại phiếu, đủ ô, đủ vùng chạm ở 7 bề rộng; nút ±1 và − + ghi đúng số", { ...GD, seed: SEEDH(), given: "Phiếu bán có AO-01", steps: "Đổi loại phiếu, đo; bấm +1 cả hàng, +, −", expect: "Không ô nào bị che, tràn; số đúng" }, async ({ p }) => {
  await san(p); const L = []; await p.ev("show('phieu');setType('out');addLine('AO-01');0");
  for (const t of ["in", "out", "ret", "rets", "pick"]) { await p.ev(`setType('${t}');0`); for (const w of RONG) { await doi(p, w); const o = await p.run(async () => { await T.sl(250); const o = [], q = document.querySelector("#v-phieu>h2").textContent, on = T.n(document.querySelector("#ptype .on")); if (q !== on) o.push("tên màn " + q);
      const E = [...document.querySelectorAll("#v-phieu :is(#pq,#ppartn,#ppart,#preason,#pclear,#psave,[data-rm],.mxa,.stp button,.stp input,.kpgc textarea)")].filter(T.vis); for (const e of E) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) o.push("tràn " + (e.id || e.className)); if (r.height < 43.5 || (r.width < 35.5)) o.push(`nhỏ ${e.id || e.dataset.stp || e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); }
      E.forEach((a, i) => { const r = a.getBoundingClientRect(); E.slice(i + 1).forEach((b) => { const s = b.getBoundingClientRect(); if (r.left < s.right - 2 && s.left < r.right - 2 && r.top < s.bottom - 2 && s.top < r.bottom - 2) o.push(`đè ${a.id || a.className} × ${b.id || b.className}`); }); });
      if (document.documentElement.scrollWidth > innerWidth) o.push("cuộn ngang"); return [...new Set(o)]; }); if (o.length) L.push(`${t} ${w}: ${o.join("; ")}`); } }
  eq(L, [], "bố cục"); await p.ev("setType('out');0"); eq(await p.run(async () => { await T.sl(300); const r = document.querySelector("#plines tbody tr"), I = () => [...r.querySelectorAll("input")].filter(T.vis).map((i) => +i.value || 0); r.querySelector('.mxa[data-mxa="1"]').click(); await T.sl(200); const a = I(); r.querySelector('.stp [data-stp="1"]').click(); await T.sl(200); const b = I(); r.querySelector('.stp [data-stp="-1"]').click(); await T.sl(200); return [a.every((x) => x === 1), b[0] - a[0], I()[0]]; }), [true, 1, 1], "số");
});
tc("GDM-64", "CR-062", "Cao", "Kiểm tra phiếu, biên lai: đủ ô, nút Tiếp luôn thấy, không tràn ở 7 bề rộng", { ...GD, seed: SEEDH(), given: "Phiếu bán hai dòng, một dòng vượt tồn", steps: "Mở bước kiểm tra, đo; mở đơn, đo", expect: "Ô số lượng đọc được, nút chính trong màn hình" }, async ({ p }) => {
  await san(p); const L = []; for (const [t, m, nut] of [["kiểm tra", FI, "[data-ok]"], ["đơn", "viewOrder('b2')", "[data-edm]"]]) { await p.ev("sheetDirty=false;close();show('don');0"); await p.ev(m + ";0"); for (const w of RONG) { await doi(p, w); const o = await p.run(async (nut) => { await T.sl(300); const g = document.querySelector("#ov.on #sh"), o = []; if (!g) return ["không mở"]; if (g.scrollWidth > g.clientWidth + 1) o.push("tràn " + (g.scrollWidth - g.clientWidth)); g.scrollTop = 0; await T.sl(60); const b = g.querySelector(nut).getBoundingClientRect(); if (b.bottom > innerHeight + 1 || b.top < 0) o.push("nút chính ngoài màn");
      for (const e of [...g.querySelectorAll("#ct-lines :is(input,select,button)")].filter(T.vis)) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 35.5) o.push(`nhỏ ${e.dataset.f || e.className} ${Math.round(r.width)}×${Math.round(r.height)}`); if (e.tagName === "INPUT" && e.scrollWidth > e.clientWidth + 1) o.push("số bị cắt " + e.value); } if (T.vis(g.querySelector("#ct-t") || document.createElement("i"))) o.push("hàng loại phiếu app đã ẩn"); return [...new Set(o)]; }, nut); if (o.length) L.push(`${t} ${w}: ${o.join("; ")}`); } }
  eq(L, [], "bố cục");
});
tc("GDM-65", "CR-062", "Cao", "Điện thoại: Chỉ đường khoanh ô chọn khi nút nằm trong nhóm đã gom", { ...GD, seed: SEEDH(), given: "Màn Chi phí ở 375px", steps: "Tìm nút Nguyên vật liệu theo cách của Chỉ đường", expect: "Trả ô chọn để khoanh, nút gốc để bấm; máy tính thì không can thiệp" }, async ({ p }) => {
  await san(p); await doi(p, 375); await p.ev("show('phieu');setType('inv');0"); const f = () => p.run(async () => { await T.sl(400); return [kpGd.coc('[data-it="mat"]')?.tagName || "", kpGd.coc('[data-it="mat"]', 1)?.dataset.it || ""]; }); eq(await f(), ["SELECT", "mat"], "điện thoại"); await doi(p, 1440); eq(await f(), ["", ""], "máy tính");
});

/* ---------- khách, tiền, sản xuất, chi nhánh, trang ngoài app (tien.css, sanxuat.css, ngoai.css) ---------- */
const PR = (t, o = "out") => `show('phieu');setType('prod');PRD.tab='${t}';PRD.op='${o}';renderProd()`, IV = (t) => `show('phieu');setType('inv');IV.tab='${t}';renderInv()`;
const DU = [["Khách", "show('khach')"], ["Thu chi", "show('tien')"], ["Báo cáo", "show('baocao')"], ["Nhân viên", "show('nhanvien')"], ["Tạo mã", "show('them')"], ["Bàn giao", "show('chat')"], ["SX tổng quan", PR("all")], ["SX cắt", PR("cat", "in")], ["SX may giao", PR("may", "in") + ";mAdd('AO-01')"], ["SX may trả", PR("may")], ["SX giặt", PR("giat")], ["SX hoàn thiện", PR("ht")],
  ["CP tổng quan", IV("all")], ["CP khoản chi", IV("cap")], ["CP NVL", IV("mat")], ["CP giá thành", IV("cost")], ["Khách Một", "openPartner('k1')"], ["NCC Một", "openPartner('n1')"], ["Thu tiền", "payForm('k1','in')"], ["Tồn quỹ", "tqView()"], ["Kết sổ", "ksView()"], ["Vốn thực tế", "vtView()"], ["Vốn ban đầu", "voView()"], ["Khách đang nợ", "recvAll()"], ["Shop đang nợ", "debtAll()"],
  ["Cài đặt", "openSettings()"], ["Các chi nhánh", "brHome()"], ["Một chi nhánh", "brView('q1')"], ["Chi tiết mã", "openProduct('AO-01')"], ["Sửa mã", "editProduct('AO-01')"], ["Tồn đầu kỳ", "otView()"], ["Sửa khách", "editPartner('k1')"]];
for (const [n, w] of [["a", 375], ["b", 1440]]) tc("GDM-66" + n, "CR-062", "Cao", `Màn khách, tiền, sản xuất, chi nhánh, cài đặt ở ${w}px: vùng chạm, cỡ chữ, bo góc, viền đúng quy tắc`, { ...GD, seed: SEEDG(), ms: 110000, given: "Có hàng ở xưởng, khoản chi, chi nhánh", steps: DU.map((x) => x[0]).join(", "), expect: "Nút từ 44px, chữ từ 13px, bo góc tới 8px, không viền nét đứt, không vạch màu bên trái, không cuộn ngang" }, async ({ p }) => {
  await san(p); await nap(p); await doi(p, w); const L = [];
  for (const [t, m] of DU) { await p.ev("sheetDirty=false;close()"); await p.ev(m + ";0"); const r = await p.run(async () => { await T.sl(380); const g = document.querySelector("#ov.on #sh") || document.querySelector("main>section.on"), d = gdDo(g), o = [], X = [...g.querySelectorAll("*")].filter(T.vis), c = (e) => getComputedStyle(e), ten = (e) => e.tagName + "." + (e.id || e.className);
    if (d.tran || g.scrollWidth > g.clientWidth + 1) o.push("cuộn ngang"); for (const k of ["nho", "tp", "cat", "bo"]) if (d[k].length) o.push(k + " " + d[k].slice(0, 4)); const chu = d.chu.filter((x) => x !== "Đóng 0px"); if (chu.length) o.push("chữ " + chu.slice(0, 4)); // nút đóng là dấu ×, chữ giữ cho máy đọc
    for (const e of X) { if (c(e).borderTopStyle === "dashed" && parseFloat(c(e).borderTopWidth)) o.push("nét đứt " + ten(e)); if (parseFloat(c(e).borderLeftWidth) > 2 && !e.matches(".sw")) o.push("vạch trái " + ten(e)); } return [...new Set(o)]; }); if (r.length) L.push(`${t}: ${r.join("; ")}`); }
  eq(L, [], "các màn");
});
tc("GDM-67", "CR-062", "Cao", "Điện thoại: đầu màn còn nút chính và Việc khác; bấm thì hiện đủ nút gốc, Chỉ đường vẫn tìm được", { ...GD, seed: SEEDG(), given: "Màn Khách ở 375px", steps: "Bấm Việc khác, bấm Đơn vị vận chuyển; mở máy tính", expect: "Mở đúng màn; máy tính hiện sẵn mọi nút, không có Việc khác" }, async ({ p }) => {
  await san(p); await doi(p, 375); const r = await p.run(async () => { show("khach"); await T.sl(500); const h = document.querySelector("#v-khach .hrow"), th = () => [...h.children].filter(T.vis).map(T.n), a = th(), n = [...h.querySelectorAll(".btn:not(.gdvk)")].filter((b) => !b.hidden).length, b = [...h.querySelectorAll(".btn")].find((x) => /vận chuyển/.test(x.textContent)); b.id ||= "thu-vc";
    const c = kpGd.coc("#" + b.id)?.className || "", d = kpGd.coc("#" + b.id, 1) === b; h.querySelector(".gdvk").click(); await T.sl(100); const e = th().length === n + 1; b.click(); await T.sl(500); return [a.length, a.some((x) => /Thêm mới/.test(x)), a.some((x) => /Việc khác/.test(x)), /gdvk/.test(c), d, e, /vận chuyển/i.test(document.querySelector("#sh").innerText)]; });
  eq(r, [2, true, true, true, true, true, true], "điện thoại"); await p.ev("sheetDirty=false;close()"); await doi(p, 1440);
  eq(await p.run(async () => { await T.sl(300); const h = document.querySelector("#v-khach .hrow"); return [T.vis(h.querySelector(".gdvk")), [...h.querySelectorAll(".btn:not(.gdvk)")].filter((b) => !b.hidden).every(T.vis)]; }), [false, true], "máy tính");
});
tc("GDM-68", "CR-062", "Cao", "Máy tính: màn chi nhánh vẫn có menu trái, bấm mục nào sang đúng màn đó", { ...GD, ...PC, seed: SEEDG(), given: "Chủ shop đang xem Cửa hàng Q1", steps: "Bấm Báo cáo ở menu trái", expect: "Đóng màn chi nhánh, mở Báo cáo" }, async ({ p }) => {
  await san(p); await co(p); eq(await p.run(async () => { __ev("brView('q1')"); await T.sl(500); const b = document.querySelector('#nav [data-v="baocao"]'), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + 20, r.top + 10)?.closest("button") === b; b.click(); await T.sl(500); return [t, __ev("cur()"), !!T.q("#ov.on #brw")]; }), [true, "baocao", false], "menu");
});
tc("GDM-69", "CR-062", "Cao", "Đăng nhập, không tìm thấy trang, trang việc giao, việc cắt: đúng màu, đủ vùng chạm, không emoji, không tràn", { ...GA, given: "Có đăng nhập, một phiếu cắt đã giao", steps: "Mở từng trang ở 320, 375, 768, 1440px", expect: "Không lỗi nào" }, async ({ s, page }) => {
  const t = await team(s, CATDB()), g = await mkAcc(s.base, t.own, { user: "giao", name: "Bạn giao", role: "ship" }); await give(s, t, "k1", "cat1"); const L = [];
  for (const [ten, url, ck, lam] of [["đăng nhập", "/", ""], ["404", "/khong-co", ""], ["việc giao", "/", g.cookie], ["tìm mã", "/", g.cookie, async () => { await T.sel('[data-tab="kho"]'); await T.until(() => T.q('[data-k="q"]')); T.set('[data-k="q"]', "ao-01"); await T.sel('[data-pd="AO-01"]'); await T.sl(200); }], ["việc cắt", "/", t.cat1.cookie], ["màn cắt", "/viec/cat?id=k1", t.cat1.cookie]]) {
    const p = await page({ raw: true, ...(ck ? { cookie: ck } : {}) }); await p.goto(url); if (ten === "màn cắt") await p.run(() => T.until(() => document.querySelectorAll("#mlines input").length, 15000, "màn cắt")); else await p.run(() => T.until(() => T.q("form,.st,#m .empty"), 8000, "trang")); await p.run(() => T.sl(400)); if (lam) await p.run(lam); await nap(p);
    for (const w of [320, 375, 768, 1440]) { await doi(p, w); const r = await p.run(async () => { await T.sl(200); const d = gdDo(document.body), o = []; if (!document.documentElement.classList.contains("gd")) o.push("thiếu lớp gd"); if (d.tran) o.push("tràn " + d.tran); d.nho = d.nho.filter((x) => !x.startsWith("attf ")); for (const k of ["nho", "chu", "tp", "cat", "bo", "emoji"]) if (d[k].length) o.push(k + " " + d[k].slice(0, 4)); if (/216, 27, 96/.test([...document.querySelectorAll("body *")].map((e) => getComputedStyle(e).backgroundColor + getComputedStyle(e).color).join())) o.push("còn màu hồng"); return o; }); if (r.length) L.push(`${ten} ${w}: ${r.join("; ")}`); }
    if (process.env.GD_ANH) { await doi(p, 375); await p.shot(`${process.env.GD_ANH}/${ten.replace(/\s/g, "-")}-375.png`); await doi(p, 1440); await p.shot(`${process.env.GD_ANH}/${ten.replace(/\s/g, "-")}-1440.png`); }
  }
  eq(L, [], "các trang");
});

/* ---------- phần Bán vải (vai.css, kamy-vaikhung.js) ---------- */
const GV = { ...GA, env: { ...GA.env, VAI_DB: "file" }, ms: 110000 }, ngu = (ms) => new Promise((r) => setTimeout(r, ms));
// Mở /vai/ với bộ dữ liệu mẫu shop-basic, quyền Admin
async function moVai(s, page) {
  const { own } = await shop(s, null, base()), on = async () => { for (let i = 0; i < 100; i++) { if ((await (await fetch(s.base + "/healthz")).json()).vai === "on") return; await ngu(100); } throw new Error("Bán vải không chạy"); };
  await on(); const db = path.join(s.dir, "vai", "db"); for (const f of fs.readdirSync(FIXTURE_DIR)) fs.copyFileSync(path.join(FIXTURE_DIR, f), path.join(db, f)); await s.restart(); await on();
  const p = await page({ cookie: own, raw: true }); await p.S("Page.navigate", { url: s.base + "/vai/" });
  for (let i = 0; !(await p.run(() => !!window.T && window.__kamy?.loaded === true && document.querySelector("#who").textContent.includes("·")).catch(() => false)); i++) { if (i > 150) throw new Error("Bán vải không nạp xong"); await ngu(100); } await nap(p); return { p, own };
}
const VM = [["Kho", "#nav [data-v=kho]"], ["Bán", "[data-go=ban]"], ["Nhập", "[data-go=nhap]"], ["Khách trả", "#hq [data-q=ret]"], ["Trả NCC", "#hq [data-q=rs]"], ["Chốt sổ", "#hq [data-q=close]"], ["Chi nhánh", "#hbr"], ["Số dư kỳ trước", "#fob"], ["Kiểm kê", "#fkk"], ["Thêm mẫu", "#fnew"], ["Chi tiết mẫu", "#klist [data-fab]"], ["Khách", "#nav [data-v=khach]"], ["Phiếu", "#nav [data-v=don]"], ["Thu chi", "#nav [data-v=thuchi]"], ["Báo cáo", "#nav [data-v=baocao]"], ["Bàn giao", "#nav [data-v=bangiao]"], ["Tài khoản", "#nav [data-v=nhanvien]"], ["Cài đặt", "#gear"], ["Tài khoản của tôi", "#who"], ["Hướng dẫn", "#help"]];
for (const [n, W] of [["a", [320, 375]], ["b", [768, 1440]]]) tc("GDM-70" + n, "CR-062", "Cao", `Bán vải: ${VM.length} màn ở ${W.join(", ")}px đúng quy tắc`, { ...GV, given: "Dữ liệu mẫu Bán vải", steps: VM.map((x) => x[0]).join(", "), expect: "Vùng chạm, cỡ chữ, tương phản, bo góc đạt; không emoji, không tràn, không lỗi" }, async ({ s, page }) => {
  const { p } = await moVai(s, page), L = [];
  for (const w of W) { await doi(p, w); for (const [t, q] of VM) { const r = await p.run(async (q) => {
    document.querySelector("#nav [data-v=kho]").click(); await T.sl(60); const b = document.querySelector(q); if (!b) return ["thiếu " + q]; b.click(); await T.sl(230);
    const g = document.querySelector("#ov2.on #sh2") || document.querySelector("#ov.on .shw") || document.querySelector("main>section.on"), d = gdDo(g), o = []; if (d.tran || document.documentElement.scrollWidth > innerWidth) o.push("tràn");
    for (const k of ["nho", "chu", "tp", "cat", "bo", "emoji"]) if (d[k].length) o.push(k + " " + d[k].slice(0, 4)); return o; }, q); if (r.length) L.push(`${w} ${t}: ${r.join("; ")}`); } }
  eq(L, [], "các màn"); eq(p.errors || [], [], "lỗi trang");
});
tc("GDM-71", "CR-062", "Cao", "Bán vải: menu trái, thanh dưới, tấm Lập phiếu và Thêm mở đúng màn như nút gốc", { ...GV, given: "Admin mở Bán vải", steps: "Máy tính bấm từng mục; điện thoại mở Lập phiếu, Thêm", expect: "Đúng màn, đúng mục đang mở, đúng tên trên thanh đầu; Esc đóng tấm và trả focus" }, async ({ s, page }) => {
  const { p } = await moVai(s, page); await doi(p, 1440);
  eq(await p.run(async () => { const o = [], cur = () => document.querySelector("main>section.on").id.slice(2), n = (t) => [...document.querySelectorAll("#nav .gdnav")].find((b) => b.textContent.trim() === t && !b.hidden);
    for (const t of ["Bán vải", "Nhập vải", "Khách trả lại", "Phiếu", "Khách, công nợ", "Thu chi", "Báo cáo", "Bàn giao", "Tài khoản", "Kho vải"]) { n(t).click(); await T.sl(150); o.push([t, cur(), document.querySelector("#nav [aria-current]")?.textContent.trim() === t]); }
    n("Đơn đặt hàng NCC").click(); await T.sl(250); o.push(["po", cur(), /đặt hàng/i.test(document.querySelector("#ov.on #sh")?.textContent || "")]); document.querySelector('#nav [data-gdg="so"]').click(); await T.sl(50); n("Chốt sổ").click(); await T.sl(250); o.push(["chot", cur(), /Chốt sổ/.test(document.querySelector("#ov.on #sh")?.textContent || "")]); return o; }),
  [["Bán vải", "ban", true], ["Nhập vải", "nhap", true], ["Khách trả lại", "nhap", true], ["Phiếu", "don", true], ["Khách, công nợ", "khach", true], ["Thu chi", "thuchi", true], ["Báo cáo", "baocao", true], ["Bàn giao", "bangiao", true], ["Tài khoản", "nhanvien", true], ["Kho vải", "kho", true], ["po", "nhap", true], ["chot", "kho", true]], "máy tính");
  await doi(p, 375);
  eq(await p.run(async () => { document.querySelector("#nav [data-v=kho]").click(); await T.sl(150); const d = [...document.querySelectorAll("#nav>.gdday")].filter(T.vis).map((b) => b.innerText.trim()), l = document.querySelector('[data-gdm="lap"]'); l.click(); await T.sl(80); const m = [...document.querySelectorAll("#gdtam .gdmuc")].map((b) => b.textContent.trim()); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); const e = [!document.querySelector("#gdtam"), document.activeElement === l];
    document.querySelector('[data-gdm="them"]').click(); await T.sl(80); [...document.querySelectorAll("#gdtam .gdmuc")].find((b) => /Báo cáo/.test(b.textContent)).click(); await T.sl(200); return [d, m, e, document.querySelector("main>section.on").id, document.querySelector("#gdten").textContent]; }),
  [["Kho vải", "Phiếu", "Lập phiếu", "Khách", "Thêm"], ["Bán vải", "Nhập vải", "Khách trả lại", "Trả vải lỗi NCC", "Đơn đặt hàng NCC"], [true, true], "v-baocao", "Báo cáo"], "điện thoại");
});
tc("GDM-72", "CR-062", "Cao", "Bán vải giao diện mới: số liệu khớp từng số bản gốc", { ...GV, given: "Dữ liệu mẫu Bán vải", steps: "Mở Bán vải, so bộ số chuẩn", expect: "Tồn, công nợ, quỹ, vốn, lãi lỗ, lương không đổi" }, async ({ s, page }) => {
  const { p } = await moVai(s, page), want = JSON.parse(fs.readFileSync(new URL("../../vai/test/golden/shop-basic.snapshot.json", import.meta.url), "utf8")), { errors, ...w } = want.chinh; { const { errors: e, ...g } = await p.run(`(${snapshotNumbers})(window.__kamy)`); assert.deepEqual(g, w); }
});
tc("GDM-73", "CR-062", "Cao", "Bán vải: bảng đang nhập dở mà bấm menu trái thì hỏi trước; ở lại giữ nguyên chữ đã gõ", { ...GV, given: "Màn 1440px, đang mở Thêm mẫu vải", steps: "Gõ mã, bấm Phiếu, chọn ở lại; bấm Bán vải, chọn Chuyển; mở bảng không gõ, bấm Phiếu", expect: "Hỏi khi có chữ, giữ nguyên hoặc chuyển đúng; không gõ thì đi luôn" }, async ({ s, page }) => {
  const { p } = await moVai(s, page); await doi(p, 1440);
  eq(await p.run(async () => { const o = [], cur = () => document.querySelector("main>section.on").id, hoi = () => !!document.querySelector("#ov2.on"), mo = () => !!document.querySelector("#ov.on"), nv = (q) => document.querySelector("#nav " + q);
    document.querySelector("#fnew").click(); await T.sl(200); const i = document.querySelector("#sh input"); T.set(i, "K99"); nv("[data-v=don]").click(); await T.sl(200); o.push([hoi(), mo()]); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); o.push([mo(), i.isConnected && i.value, cur()]);
    nv('[data-gdtap="phieu.0"]').click(); await T.sl(200); o.push(hoi()); [...document.querySelectorAll("#sh2 button")].find((b) => /Chuyển/.test(b.textContent)).click(); await T.sl(300); o.push([mo(), cur()]);
    nv("[data-v=kho]").click(); document.querySelector("#fnew").click(); await T.sl(200); nv("[data-v=don]").click(); await T.sl(200); o.push([hoi(), mo(), cur()]); return o; }),
  [[true, true], [true, "K99", "v-kho"], true, [false, "v-ban"], [false, false, "v-don"]], "hỏi trước khi bỏ");
});
tc("GDM-74", "CR-062", "Cao", "Bán vải trên điện thoại: hướng dẫn từng bước chỉ đúng nút đã gom; người giao còn nút nghe nhạc; in nhiệt không thêm lề", { ...GV, given: "Màn 375px", steps: "Hỏi vị trí của Kiểm kê, nhóm khách; bật chế độ trang việc; bật chế độ in", expect: "Trả Việc khác và ô chọn; nút nhạc hiện; lề in bằng 0" }, async ({ s, page }) => {
  const { p } = await moVai(s, page); await doi(p, 375);
  eq(await p.run(async () => { const e = (q) => window.__kvt.tEl(q), o = []; document.querySelector("#nav [data-v=kho]").click(); await T.sl(200); o.push(!!e("#fkk")?.classList.contains("gdvk")); document.querySelector("#v-kho .gdvk").click(); await T.sl(80); o.push(e("#fkk")?.id); document.querySelector("#nav [data-v=khach]").click(); await T.sl(200); o.push(e("#kkind")?.tagName);
    document.body.classList.add("work", "giao"); o.push(T.vis(document.querySelector("#mus"))); document.body.classList.remove("work", "giao"); return o; }), [true, "fkk", "SELECT", true], "chỉ nút");
  await p.S("Emulation.setEmulatedMedia", { media: "print" }); eq(await p.run(() => { document.body.classList.add("thon"); const r = getComputedStyle(document.body).padding; document.body.classList.remove("thon"); return r; }), "0px", "lề in");
});
tc("GDM-75", "CR-062", "Cao", "Màn cắt của người cắt không thừa lề của menu", { ...GA, given: "Người cắt mở phiếu", steps: "Đo lề ở 375 và 1440px", expect: "Lề bằng 0" }, async ({ s, page }) => {
  const t = await team(s, CATDB()); await give(s, t, "k1", "cat1"); const p = await page({ raw: true, cookie: t.cat1.cookie }); await p.goto("/viec/cat?id=k1"); await p.run(() => T.until(() => document.querySelector("#kpcatbar"), 15000, "màn cắt"));
  for (const w of [375, 1440]) { await doi(p, w); eq(await p.run(() => getComputedStyle(document.body).padding), "0px", w + "px"); }
});
tc("GDM-76", "CR-062", "Cao", "Bán vải: đang soạn Khách trả lại thì mở Đơn đặt hàng NCC không mất gì, bấm Nhập vải thì hỏi trước rồi mới đổi loại", { ...GV, given: "Khách trả lại đã chọn khách, gõ tiền trả", steps: "Mở Đơn đặt hàng NCC, đóng; bấm Nhập vải, chọn Không; bấm lại, chọn Bỏ; bấm Khách trả lại khi phiếu trống", expect: "Giữ khách và tiền tới khi đồng ý bỏ; phiếu trống thì đổi luôn" }, async ({ s, page }) => {
  const { p } = await moVai(s, page); await doi(p, 1440);
  eq(await p.run(async () => { const o = [], $ = (q) => document.querySelector(q), n = (j) => $(`#nav [data-gdtap="phieu.${j}"]`).click(), xem = () => [$("#v-nhap").dataset.m, !!$("#npart").value, $("#npay").value.replace(/\D/g, ""), !!$("#ov2.on")];
    n(2); await T.sl(250); const c = $("#npart"); c.value = [...c.options].find((x) => x.value && !x.value.startsWith("_")).value; c.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(150); T.set($("#npay"), "50000"); o.push(xem());
    n(4); await T.sl(300); o.push(/đặt hàng/i.test($("#ov.on #sh")?.textContent || ""), xem()); $("#sh [data-x]").click(); await T.sl(200);
    n(1); await T.sl(300); o.push(xem()); $("#sh2 [data-n]").click(); await T.sl(200); o.push(xem());
    n(1); await T.sl(300); $("#sh2 [data-y]").click(); await T.sl(300); o.push(xem()); n(2); await T.sl(300); o.push(xem()); return o; }),
  [["ret", true, "50000", false], true, ["ret", true, "50000", false], ["ret", true, "50000", true], ["ret", true, "50000", false], ["in", false, "", false], ["ret", false, "", false]], "đổi loại phiếu");
});
// CR-066: thanh xanh cố định ở Trang chủ điện thoại
const p0 = () => [...document.querySelectorAll("header button")].filter((b) => b.offsetWidth && getComputedStyle(b).visibility !== "hidden").sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((b) => b.id);
tc("GDM-77", "CR-066", "Cao", "Thanh xanh Trang chủ: đúng thứ tự, cuộn vẫn đứng yên, bấm mở đúng chỗ; màn khác giữ thanh tiêu đề", { ...GD, seed: SEEDH(), given: "Chủ shop, điện thoại 390px", steps: "Xem thanh, cuộn xuống, bấm từng nút, sang Kho", expect: "Tìm kiếm, Cài đặt, Hướng dẫn, Chỉ đường, Nghe nhạc, +" }, async ({ p }) => {
  await san(p); await co(p); eq(await p.run(p0), ["gdtim", "gear", "ghelp", "tqbtn", "mus", "gdma"], "thứ tự");
  eq(await p.run(async () => { const h = document.querySelector("header"), t = document.createElement("i"); t.style.color = "var(--ac)"; document.body.append(t); const ac = getComputedStyle(t).color; t.remove(); scrollTo(0, 600); await T.sl(100); const r = [scrollY > 200, Math.round(h.getBoundingClientRect().top), getComputedStyle(h).backgroundColor === ac, T.n(document.querySelector("#gdtim"))]; scrollTo(0, 0); return r; }), [true, 0, true, "Tìm kiếm"], "đã cuộn, vị trí, màu nhấn, chữ");
  const M = await p.run(async () => { const o = [], b = (s) => document.querySelector(s).click();
    b("#gdtim"); await T.sl(300); const i = document.querySelector("#mci"); o.push(T.vis(i), document.activeElement === i, T.vis(document.querySelector("#appgo")), parseFloat(getComputedStyle(i).paddingLeft) >= 44); i.value = "báo cáo"; i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(200); o.push(T.qa(".kptnl [data-kptn]").some((x) => /Báo cáo/.test(x.textContent))); i.value = ""; window.musClose(false); await T.sl(500); b("#mus"); await T.sl(300); o.push(T.vis(document.querySelector("#appgo")), T.n(document.querySelector(".mushd h2"))); window.musClose(false); await T.sl(500);
    b("#ghelp"); await T.sl(400); o.push(!!T.q("#ov.on"), T.vis(document.querySelector("#back")), T.vis(document.querySelector("#gdtim"))); __ev("sheetDirty=false;close()"); await T.sl(200); o.push(T.vis(document.querySelector("#gdtim")));
    b("#gdma"); await T.sl(500); o.push(__ev("cur()"), T.vis(document.querySelector("#gdtim"))); show("kho"); kpGd.mode("kho"); await T.sl(200); o.push(T.vis(document.querySelector("#gdtim")), document.querySelector("#gdten").textContent); kpGd.mode("home"); await T.sl(200); o.push(T.vis(document.querySelector("#gdtim"))); return o; });
  eq(M, [true, true, false, true, true, true, "Tiện ích", true, true, false, true, "them", false, false, "Kho", true], "bấm từng nút");
});
tc("GDM-79", "CR-066", "Cao", "Thanh xanh ở mọi bề rộng, cỡ chữ Rất to: không tràn, đủ vùng chạm; máy tính có Tìm kiếm và + ở mọi màn", { ...GD, seed: SEEDH(), given: "320 đến 1440px, cỡ chữ Vừa và Rất to", steps: "Đo từng nút", expect: "Không tràn, không đè nhau, nút tối thiểu 44px" }, async ({ p }) => {
  await san(p); await co(p); const bad = [];
  for (const w of [320, 360, 375, 390, 414, 768, 1024, 1440]) for (const z of ["", "1.25"]) { await doi(p, w); const o = await p.run(async (z) => { document.body.style.zoom = z; await T.sl(250); const B = [...document.querySelectorAll("header button")].filter(T.vis), R = B.map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left), o = []; if (B.length !== 6) o.push("số nút " + B.length); if (R.at(-1).right > innerWidth + 1 || document.documentElement.scrollWidth > innerWidth) o.push("tràn"); R.forEach((r, i) => { if (r.width < 43.5 || r.height < 43.5) o.push("nhỏ " + r.width + "x" + r.height); if (i && r.left < R[i - 1].right - 1) o.push("đè"); }); return o; }, z); if (o.length) bad.push(w + "/" + z + ": " + o); }
  await doi(p, 1440); eq(await p.run(async () => { document.body.style.zoom = ""; show("tien"); await T.sl(300); const r = ["#gdtim", "#gdma"].map((s) => T.vis(document.querySelector(s))); document.querySelector("#gdma").click(); await T.sl(400); return [...r, __ev("cur()")]; }), [true, true, "them"], "máy tính, màn Thu chi"); yes(!bad.length, bad.join("\n"));
});
tc("GDM-80", "CR-066", "Cao", "Thanh xanh theo quyền: người không được tạo mã không có dấu +; nhân viên chi nhánh giữ thanh cũ", { ...GA, given: "Bán hàng không có quyền sửa mã; nhân viên chi nhánh", steps: "Đăng nhập, xem thanh trên", expect: "Không có +; chi nhánh có tên KAMY, không có thanh xanh" }, async ({ s, page }) => {
  const { own } = await shop(s, null, CN), a = await mkAcc(s.base, own, { user: "ban1", role: "sales" }), n = await mkAcc(s.base, own, { user: "nvq1", role: "branch", br: "b1" });
  const x = await page({ cookie: a.cookie }); await x.run(() => T.until(() => __ev("permReady&&loaded"), 9000, "app")); await co(x);
  eq(await x.run(p0), ["gdtim", "gear", "ghelp", "tqbtn", "mus"], "Bán hàng không có quyền tạo mã");
  const y = await page({ cookie: n.cookie }); await y.run(() => T.until(() => document.body.classList.contains("bronly") && T.q("#ov.on"), 9000, "màn chi nhánh")); await y.run(() => T.sl(600));
  eq(await y.run(() => [T.n(document.querySelector("header h1")), T.vis(document.querySelector("header h1")), T.vis(document.querySelector("#gdtim")), T.vis(document.querySelector("#gdma"))]), ["KAMY", true, false, false], "chi nhánh");
});
tc("GDM-78", "CR-062", "Thường", "Shop chọn màu riêng: chữ, viền, nền nhấn viết thẳng trong app đổi theo; không chọn thì vẫn xanh chàm", { ...GD, seed: SEEDH(), given: "Màu mặc định rồi màu tím", steps: "Mở Báo cáo, đổi màu, tìm chỗ còn xanh chàm", expect: "Mặc định có xanh chàm; đổi màu thì không còn" }, async ({ p }) => {
  await san(p); const r = await p.run(async () => { const o = [], dem = () => { const L = []; for (const e of document.querySelectorAll("main *,#ov.on #sh *")) if (T.vis(e) && !e.closest("svg,.sw")) { const c = getComputedStyle(e); if ([c.color, c.backgroundColor].includes("rgb(26, 86, 184)")) L.push(e.tagName + "." + e.className + " " + e.textContent.trim().slice(0, 20)); } return L; };
    for (const v of ["", "#7c3aed"]) { if (v) { const s = document.documentElement.style; s.setProperty("--ac", v); s.setProperty("--acs", v + "1f"); } const L = []; for (const m of ["show('baocao')", "show('tien')", "show('khach')", "show('don')", "show('nhanvien')", "openSettings()", "openProduct('AO-01')", "tqView()", "trkView('may')", "fabHub('ton')"]) { __ev("sheetDirty=false;close();" + m + ";0"); await T.sl(300); L.push(...dem()); } o.push(L); } return o; });
  yes(r[0].length > 3, "mặc định có màu nhấn"); eq(r[1], [], "còn xanh chàm");
});
