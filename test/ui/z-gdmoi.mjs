// Giao diện mới (CR-062): KAMY_GD=moi. Nền, menu, Trang chủ, Kho; hình chuẩn ở design/mockups.
import fs from "node:fs";
import { ON, shop, only } from "./c-quyen.mjs";
import { mkAcc } from "../helpers.mjs";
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
  await nap(p); const o = await p.run(() => { document.querySelector("#v-kho").insertAdjacentHTML("beforeend", '<div id="hong" style="width:3000px;position:relative"><button style="width:20px;height:20px;padding:0;color:#bbb;background:#fff;border-radius:12px">🧵 a</button><span style="font-size:11px">nhỏ</span></div>'); document.documentElement.style.overflow = "auto"; document.body.style.overflowX = "visible"; return gdDo(document.querySelector("#hong")); });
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
  const G = await p.run(() => [...document.querySelectorAll("#hgo>.btn")].filter((b) => !b.hidden && getComputedStyle(b).display !== "none").map((b) => T.n(b.querySelector(".hgt,span") || b)).sort());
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
