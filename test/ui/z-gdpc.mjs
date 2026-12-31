// Giao diện mới trên máy tính (CR-080): Trang chủ là lưới chức năng, bốn số tiền, ô gõ; dưới 1024px giữ danh sách.
import fs from "node:fs";
import { tc, eq, yes, has } from "./tc.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
import { SEED, SEEDH, SEEDG, SEEDL } from "./z-gdmoi.mjs";
const DO = fs.readFileSync(new URL("./do-giaodien.js", import.meta.url), "utf8");
const GD = { env: { KAMY_GD: "moi" }, gd: 1, vp: "pc" }, GA = { ...ON, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, raw: true, vp: "pc" };
const doi = (p, w, h = 900) => p.vp({ width: w, height: h, deviceScaleFactor: 1, mobile: w < 1024 });
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded") && window.kpGd && T.qa("#gdluoi button,#gdds button").length > 1, 9000, "Trang chủ").then(() => T.sl(900)));
const luoi = (p) => p.run(() => T.qa("#gdluoi section").map((s) => [T.n(s.querySelector("h2")), T.qa("button", s).map((b) => T.n(b.querySelector("b")))]));

tc("GPC-01", "CR-080", "Cao", "Máy tính: Trang chủ là lưới chia nhóm, có ô gõ, bốn số tiền; thu nhỏ dưới 1024px thì về danh sách", { ...GD, seed: SEEDL(), given: "Chủ shop", steps: "Mở app ở 1440px, thu còn 768px, mở rộng lại", expect: "Như mockup; điện thoại không đổi" }, async ({ p }) => {
  await san(p); const M = [
    ["Bán hàng", ["Bán / Xuất", "Phiếu sắp hàng", "Đơn hàng", "Khách, nhà cung cấp", "Khách trả hàng", "Bán thanh lý"]],
    ["Kho", ["Kho, mã hàng", "Chi tiết hàng tồn kho", "Nhập hàng", "Nhập hàng thành phẩm", "Trả hàng NCC", "Nhập tồn đầu kỳ"]],
    ["Sản xuất, vải, nguyên vật liệu", ["Khu vực sản xuất", "Cắt hàng", "In thêu", "Nhà may", "Giặt", "Hoàn thiện", "Hàng cắt giao đi", "Nhập vải · tồn vải", "Nhập NVL", "Nguyên vật liệu / chi phí / lương công nhân"]],
    ["Tiền, sổ sách", ["Thu chi", "Báo cáo", "Tổng quan kinh doanh", "Kết sổ cuối ngày"]],
    ["Chi nhánh, nhân viên", ["Chi nhánh cửa hàng", "Chấm công", "Bàn giao", "Nhân viên", "Lịch sử chỉnh sửa"]],
    ["Trợ giúp, cài đặt", ["Hướng dẫn sử dụng", "Chỉ đường từng bước", "Ứng dụng hay dùng, nghe nhạc", "Cài đặt"]]];
  eq(await luoi(p), M, "lưới");
  const xem = () => p.run(() => ["#gdluoi", "#gdso2", "#q", "#qpin", "#gddb", "#gdds", "#list", "#hgo"].map((s) => T.vis(document.querySelector(s))));
  eq(await xem(), [true, true, true, true, true, false, false, false], "máy tính");
  eq(await p.run(() => new Set(T.qa("#gdluoi section:first-child button").map((b) => Math.round(b.getBoundingClientRect().left))).size), 4, "bốn cột");
  eq(await p.run(() => Object.fromEntries(T.qa("#gdluoi button:has(em)").map((b) => [b.dataset.k, T.n(b.querySelector("em"))]))), { tp: "2", sx: "9", cat: "3", theu: "1", may: "2", giat: "1", ht: "2" }, "số đỏ");
  await doi(p, 768); await p.run(() => T.until(() => T.qa("#gdds>button").length === 16, 4000, "danh sách")); eq(await xem(), [false, false, false, false, true, true, false, false], "768px");
  await doi(p, 1440); await p.run(() => T.sl(600)); eq(await xem(), [true, true, true, true, true, false, false, false], "mở rộng lại");
});
tc("GPC-02", "CR-080", "Cao", "Máy tính: bấm từng ô ở Trang chủ mở đúng màn", { ...GD, seed: SEEDL(), ms: 100000, given: "Chủ shop", steps: "Bấm lần lượt mọi ô", expect: "Đúng màn" }, async ({ p }) => {
  await san(p); const bad = [], T0 = { out: "phieu/out", pick: "phieu/pick", don: "don", khach: "khach", ret: "phieu/ret", tl: /thanh lý/i, kho: "kho/kho", ton: "kho/kho", in: "phieu/in", tp: /Mở phiếu nhập kho/, rets: "phieu/rets", dauky: /đầu kỳ/i, sx: "phieu/prod", cat: /chờ cắt/i, theu: /In thêu Sơn/, may: /May Hà/, giat: /Giặt Bình/, ht: /Hoàn thiện Tâm/, cutv: /giao/i, vai: /vải/i, nvl: /NVL|nguyên/i, inv: "phieu/inv", tien: "tien", baocao: "baocao", tov: "phieu/inv", ks: /Kết sổ/i, cn: /chi nhánh/i, cong: /công/i, chat: "chat", nhanvien: "nhanvien", lsu: /Lịch sử/i, help: /hướng dẫn/i, tq: /./, mus: /./, gear: /cài đặt/i };
  const K = await p.run(() => T.qa("#gdluoi button").map((b) => b.dataset.k)); eq(K.slice().sort(), Object.keys(T0).sort(), "đủ ô");
  for (const k of K) { const o = await p.run(async (k) => {
    __ev("sheetDirty=false;close();try{tourStop()}catch{}"); document.querySelector("#kph [data-kpx]")?.click(); document.querySelector("#v-nhac.musov")?.classList.remove("musov"); for (const x of T.qa("#kplgw [data-x],#kplgw .kpx,#kplgw [aria-label=Đóng]")) x.click(); document.querySelector("#kplgw")?.remove();
    if (__ev("cur()") !== "kho") show("kho"); kpGd.mode("home"); await T.sl(150); const t0 = document.body.innerText; document.querySelector(`#gdluoi [data-k="${k}"]`).click(); await T.sl(650);
    const v = __ev("cur()"); return [v === "phieu" ? "phieu/" + document.querySelector("#v-phieu").dataset.pt : v === "kho" ? "kho/" + kpGd.mode() : v, (T.q("#ov.on") ? T.text("#sh") : "") + ["#kph", "#kplgw", "#v-nhac.musov", "#tourP"].map((s) => (T.q(s) ? T.text(s) : "")).join(" "), document.body.innerText !== t0]; }, k).catch((e) => ["lỗi " + e.message, ""]);
    const m = T0[k]; if (!(typeof m === "string" ? o[0] === m : m.test(o[1]) || (["tq", "mus"].includes(k) && o[2]))) bad.push([k, o[0], (o[1] || "").slice(0, 120)]); }
  eq(bad, [], "mở sai");
});
tc("GPC-03", "CR-080", "Cao", "Máy tính: bốn số tiền ở Trang chủ bằng đúng số ở Báo cáo; bấm mở đúng chỗ", { ...GD, seed: SEEDH(), given: "Có bán hôm nay, một chi nhánh", steps: "Đọc, so với Báo cáo, bấm từng số", expect: "Khớp từng đồng" }, async ({ p }) => {
  await san(p); const doc = (s) => p.run((s) => T.qa(s + " button").map((b) => [T.n(b.querySelector("span")), T.n(b.querySelector("b"))]), s), A = await doc("#gdso2"); eq(A.length, 4, "bốn số");
  await p.run(() => show("baocao")); await p.run(() => T.until(() => T.qa("#gdso button").length === 4, 5000, "Báo cáo")); eq(await doc("#gdso"), A, "bằng nhau");
  for (const [i, m] of [[0, "baocao"], [1, "Tồn quỹ"], [2, A[2][1]], [3, A[3][1]]]) has(await p.run(async (i) => { __ev("sheetDirty=false;close()"); show("kho"); kpGd.mode("home"); await T.sl(250); T.qa("#gdso2 button")[i].click(); await T.sl(500); return i ? T.text("#sh") : __ev("cur()"); }, i), m, "bấm số " + i);
});
tc("GPC-04", "CR-080", "Cao", "Máy tính: nhân viên ít quyền không thấy số tiền, không thấy ô ngoài quyền, không có nhóm trống", { ...GA, given: "Nhân viên chỉ nhập hàng, sắp hàng", steps: "Đăng nhập", expect: "Chỉ có ô được dùng" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_in", "s_pick"), SEEDL()), p = await page({ cookie: nv }); await san(p);
  const L = await luoi(p), t = L.flatMap((x) => x[1]); yes(L.every((x) => x[1].length), "nhóm trống"); yes(t.includes("Nhập hàng") && t.includes("Phiếu sắp hàng"), "có ô được dùng: " + t);
  yes(!t.some((x) => /Bán \/ Xuất|Đơn hàng|Khách|Báo cáo|Thu chi|Sản xuất|Nhà may|NVL|Nhân viên|Kết sổ|Tổng quan|Chấm công|thành phẩm/i.test(x)), "ô ngoài quyền: " + t);
  eq(await p.run(() => [T.vis(document.querySelector("#gdso2")), /\d\s*đ(\s|$)|₫/.test(document.querySelector("#v-kho").innerText)]), [false, false], "số tiền");
});
tc("GPC-05", "CR-080", "Cao", "Máy tính: mục ẩn, đổi tên, ẩn phần sản xuất trong Cài đặt thì lưới theo đúng", { ...GD, seed: { ...SEED(), settings: { app: { names: { out: "Xuất bán" }, hide: { views: ["don"], types: ["rets"], parts: ["sx"] } } } }, given: "Đổi tên Bán / Xuất, ẩn Đơn hàng, Trả hàng NCC, phần sản xuất", steps: "Mở app", expect: "Theo Cài đặt" }, async ({ p }) => {
  await san(p); const t = (await luoi(p)).flatMap((x) => x[1]); yes(t.includes("Xuất bán"), "tên mới"); yes(!t.some((x) => /Bán \/ Xuất|Đơn hàng|Trả hàng NCC|sản xuất|Nhà may|Cắt hàng|thành phẩm/i.test(x)), "còn mục đã ẩn: " + t);
});
tc("GPC-06", "CR-080", "Cao", "Máy tính: gõ mã ở Trang chủ thì sang Kho đã lọc, chữ đang gõ và con trỏ còn nguyên", { ...GD, seed: SEED(), given: "Đang ở Trang chủ", steps: "Gõ AT-2601", expect: "Ra đúng mã, gõ tiếp được" }, async ({ p }) => {
  await san(p); eq(await p.run(async () => { const q = document.querySelector("#q"); q.focus(); T.set("#q", "AT-2601"); await T.sl(800); return [kpGd.mode(), q.value, document.activeElement === q, T.qa("#list article .cd").map(T.n)]; }), ["kho", "AT-2601", true, ["AT-2601"]], "tìm");
});
tc("GPC-07", "CR-080", "Cao", "Máy tính: việc cần xử lý xếp một hàng ngang, bấm mở đúng", { ...GD, seed: SEEDH(), given: "Hai phiếu thiếu giá, hai phiếu sắp hàng chờ", steps: "Xem, bấm phiếu sắp hàng", expect: "Hai thanh cùng hàng" }, async ({ p }) => {
  await san(p); await p.run(() => T.until(() => T.q("#kpbbar") && T.q("#kpxpick"), 6000, "hai thanh")); const r = await p.run(() => ["#kpbbar", "#kpxpick"].map((s) => document.querySelector(s).getBoundingClientRect()).map((b) => [Math.round(b.top), Math.round(b.width)]));
  eq(r[0], r[1], "cùng hàng, bằng nhau"); eq(await p.run(async () => { document.querySelector("#kpxpick").click(); await T.sl(500); return __ev("cur()") + "/" + document.querySelector("#v-phieu").dataset.pt; }), "phieu/pick", "bấm");
});
tc("GPC-08", "CR-080", "Cao", "Máy tính 1024–1920px, ba cỡ chữ: Trang chủ, Sản xuất, Báo cáo, Khách, Kho không tràn, không đè, đủ vùng chạm", { ...GD, seed: SEEDG(), ms: 110000, given: "Tên dài, tiền hàng tỷ", steps: "Đo", expect: "Không lỗi" }, async ({ p }) => {
  await san(p); await p.run(DO); const bad = []; for (const [n, c, q] of [["home", "show('kho')", "#v-kho"], ["kho", "show('kho')", "#v-kho"], ["sx", "show('phieu');setType('prod')", "#v-phieu"], ["bc", "show('baocao')", "#v-baocao"], ["khach", "show('khach')", "#v-khach"]]) for (const w of [1024, 1366, 1920]) for (const z of ["", "1.25"]) {
    await doi(p, w); await p.ev(c); const o = await p.run(async ([n, w, z, q]) => { if (n === "home" || n === "kho") kpGd.mode(n); document.body.style.zoom = z; await T.sl(400); const a = gdDo(document.querySelector(q), w); if (z) delete a.nho; const r = {}; for (const k of ["tran", "nho", "cat", "emoji"]) if (Array.isArray(a[k]) ? a[k].length : a[k]) r[k] = a[k];
      r.de = T.qa("#gdluoi button").filter((b) => b.scrollWidth > b.clientWidth + 1 || [...b.children].some((e) => e.getBoundingClientRect().right > b.getBoundingClientRect().right + 1)).map((b) => b.dataset.k); if (!r.de.length) delete r.de; return r; }, [n, w, z, q]); if (Object.keys(o).length) bad.push(`${n} ${w}/${z}: ${JSON.stringify(o)}`); }
  yes(!bad.length, bad.join("\n"));
});
tc("GPC-09", "CR-080", "Cao", "Máy tính: Kho chỉ còn một nút Xuất Excel; Khách để nút cùng hàng tiêu đề; Báo cáo, Sản xuất gọn; các nút vẫn bấm được", { ...GD, seed: SEEDG(), given: "Chủ shop, 1440px", steps: "Xem bốn màn", expect: "Như mockup" }, async ({ p }) => {
  await san(p); await p.run(async () => { kpGd.mode("kho"); await T.sl(400); }); eq(await p.run(() => [...document.querySelectorAll("#v-kho button")].filter((b) => T.vis(b) && !b.closest("#tonw") && /Xuất Excel/.test(b.textContent)).length), 1, "một nút Excel");
  await p.run(async () => { show("khach"); await T.sl(500); }); yes(await p.run(() => { const t = document.querySelector("#v-khach h2").getBoundingClientRect(); return [...document.querySelectorAll("#v-khach .hrow>.btn")].filter(T.vis).every((b) => { const r = b.getBoundingClientRect(); return r.top < t.bottom && r.bottom > t.top; }); }), "nút Khách cùng hàng");
  await p.run(async () => { show("baocao"); await T.sl(600); }); yes(await p.run(() => { const [a, b, c] = [...document.querySelectorAll("#rkp>.rptq")].map((e) => e.getBoundingClientRect()); return a.width > b.width * 1.8 && b.top === c.top && b.height === c.height; }), "Tồn quỹ một hàng, hai vốn cạnh nhau");
  await p.run(async () => { show("phieu"); __ev("setType('prod')"); await T.sl(700); }); const X = await p.run(() => [...document.querySelectorAll("#mov>div[class^=stc-] .card table")].filter((t) => !t.querySelector(".btn")).map((t) => { const c = t.querySelectorAll("tbody tr:first-child td"); return [...c].slice(0, 2).map((e) => Math.round(e.getBoundingClientRect().left)); })); yes(X.length >= 3 && X.every((x) => x[0] === X[0][0] && x[1] === X[0][1]), "các cột thẳng hàng: " + JSON.stringify(X));
  has(await p.run(async () => { document.querySelector("#mov [data-medit=mx].card").click(); await T.sl(500); return T.text("#sh"); }), "Hoàng Phát", "bấm nơi đang cầm");
});
tc("GPC-10", "CR-080", "Cao", "Máy tính: công đoạn tắt thì mất ô, công đoạn tự tạo có ô riêng đúng thứ tự; máy khác chuyển hàng thì số đỏ tự đổi", { ...GD, seed: { ...SEEDL(), settings: { stages: { list: [{ k: "dinh", name: "Đính đá", ic: "💎", c: 0 }], order: ["cat", "theu", "may", "giat", "dinh", "ht"], off: ["theu"] } } }, given: "Tắt In thêu, thêm Đính đá", steps: "Mở app; máy khác chuyển 20 cái từ nhà may sang giặt", expect: "Theo Cài đặt, số đỏ Giặt tăng" }, async ({ p, s }) => {
  await san(p); await p.run(() => T.until(() => T.q("#gdluoi [data-k=dinh]"), 6000, "ô Đính đá")); eq((await luoi(p)).find((x) => /^Sản xuất/.test(x[0]))[1].slice(0, 6), ["Khu vực sản xuất", "Cắt hàng", "Nhà may", "Giặt", "Đính đá", "Hoàn thiện"], "ô");
  const so = () => p.run(() => T.n(document.querySelector("#gdluoi [data-k=giat] em"))); eq(await so(), "1", "trước");
  await s.post("/api/set", { c: "mprod", id: "z1", data: { op: "move", stage: "may", from: "m1", lines: [{ code: "AO-01", color: "Đen", qty: 20, to: "g1", wage: 1000 }], wage: 20000, at: Date.now() }, bulk: true }); await p.run(() => T.until(() => T.n(document.querySelector("#gdluoi [data-k=giat] em")) === "2", 5000, "số đỏ tăng"));
});
