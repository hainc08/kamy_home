// Màn cài đặt bot Zalo trong app: sửa nội dung bot trả lời, bật tắt, trạng thái bot (CR-081, docs/zalo-ai-bot-spec/03)
import http from "node:http";
import { tc, eq, has, yes } from "./tc.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";

const CR = "CR-081", KHOA = "k".repeat(40), SHOT = process.env.SHOT; // khóa giả, chỉ dùng cho server tạm
const O = { ...ON, raw: true, env: { ...ON.env, KAMY_GUARD: "on", KAMY_BOT_TOKEN: KHOA } };
const D = (o = {}) => ({ on: true, gio: null, shop: { ten: "Kamy", phiGiao: "30.000đ" }, kmDen: "", hoiDap: [{ h: "Cắt vải lẻ?", d: "Dạ có", on: true }],
  noi: { xung: "", chao: "", ban: "", anh: "", ngoaiGio: "" }, imPhut: 120, chuyenThem: "", ...o });
const vao = async (page, ck, o = {}) => { const p = await page({ cookie: ck, ...o }); await p.run(() => T.until(() => __ev("permReady&&loaded"), 9000, "app")); return p; };
const mo = (p) => p.run(async () => { __ev("openSettings()"); await T.sel("#kpbotnut [data-kpbot]"); await T.until(() => T.q("#kpbot [data-bz=luu]"), 5000, "khung bot"); await T.sl(150); });
// Mở thẻ chứa phần tử (CR-095): màn chia năm thẻ, chỉ thẻ đang mở mới bấm được
const den = (p, sel) => p.run(async (sel) => { const t = document.querySelector(sel)?.closest("[data-bzp]"); if (t?.hidden) await T.sel(`#kpbot [data-bztab="${t.dataset.bzp}"]`); }, sel);
const bam = async (p, k) => { await den(p, `#kpbot [data-bz=${k}]`); await p.run(async (k) => { await T.sel(`#kpbot [data-bz=${k}]`); await T.sl(250); }, k); };
const o = (p, k) => p.run((k) => document.querySelector(`#kpbot [data-o="${k}"]`).value, k);
const go = async (p, k, v) => { await den(p, `#kpbot [data-o="${k}"]`); await p.run((k, v) => T.set(`#kpbot [data-o="${k}"]`, v), k, v); };
const THE = ["chung", "hoi", "shop", "hang", "noi"];
const cf = (s) => s.all("botcf").khach;
const luuApi = async (s, ck, v, data) => { const r = await s.post("/api/botcauhinh", { v, data }, ck); eq(r.status, 200, "lưu qua API"); };
const tinHieu = (s, b) => fetch(s.base + "/api/bot/trangthai", { method: "POST", headers: { Authorization: "Bearer " + KHOA, "Content-Type": "application/json" }, body: JSON.stringify(b) });

tc("BZ-01", CR, "Cao", "Chủ shop điền phí giao hàng, thêm hỏi đáp, lưu; mở lại còn đủ", { ...O, given: "Chưa có cấu hình; Cài đặt đã có tên shop", steps: "Cài đặt → Cài đặt bot → điền phí giao, thêm hai câu hỏi đáp, đổi thứ tự → Lưu; đóng, mở lại", expect: "Tên shop điền sẵn; lưu bản 1 không hỏi mật mã; mở lại đủ chữ, đúng thứ tự" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, { a_staff: true }); await s.post("/api/set", { c: "settings", id: "app", data: { shop: { name: "Kamy Shop", phone: "0912", addr: "1 Hàng Bông" } } }, own);
  const p = await vao(page, nv); await mo(p); eq([await o(p, "shop.ten"), await o(p, "shop.dienThoai"), await o(p, "shop.diaChi")], ["Kamy Shop", "0912", "1 Hàng Bông"], "điền sẵn");
  await go(p, "shop.phiGiao", " 30.000đ nội thành "); await bam(p, "them"); await go(p, "hd.0.h", "Cắt vải lẻ?"); await go(p, "hd.0.d", "Dạ có"); await bam(p, "them"); await go(p, "hd.1.h", "Có sỉ không?"); await go(p, "hd.1.d", "Dạ có ạ");
  await p.run(async () => { await T.sel('#kpbot [data-bz=len][data-i="1"]'); }); if (SHOT) await p.shot(SHOT + "/bz-01.png");
  await bam(p, "luu"); await p.run(() => T.until(() => /Đã lưu bản 1/.test(T.text("#kpbot")), 5000, "đã lưu")); yes(!(await p.run(() => !!T.q("#kppin"))), "lần đầu hỏi mật mã");
  const x = cf(s); eq([x.v, x.data.shop.phiGiao, x.data.hoiDap.map((q) => q.h), x.data.on, x.data.imPhut], [1, "30.000đ nội thành", ["Có sỉ không?", "Cắt vải lẻ?"], true, 120], "đã lưu");
  await bam(p, "dong"); yes(!(await p.run(() => !!T.q("#kpbot"))), "không đóng được"); await mo(p); eq([await o(p, "shop.phiGiao"), await o(p, "hd.0.h"), await o(p, "hd.1.d")], ["30.000đ nội thành", "Có sỉ không?", "Dạ có"], "mở lại");
});
tc("BZ-02", CR, "Cao", "Lưu lần hai hỏi mật mã; bấm Hủy thì chữ còn nguyên, chưa lưu; khôi phục bản trước", { ...O, init: "window.__pinTay=1", given: "Đã có bản 1", steps: "Sửa phí giao → Lưu → Hủy ở hộp mật mã → Lưu lại, nhập mật mã; bấm Dùng lại ở bản 1", expect: "Hủy: vẫn bản 1, chữ còn; sau đó lên bản 2; bản 1 đổ vào khung, chưa lưu" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p); await go(p, "shop.phiGiao", "35.000đ"); await bam(p, "luu");
  await p.run(async () => { await T.until(() => T.q("#kppin [data-no]"), 4000, "hộp mật mã"); document.querySelector("#kppin [data-no]").click(); await T.sl(300); });
  eq([await o(p, "shop.phiGiao"), cf(s).v], ["35.000đ", 1], "sau khi hủy"); await bam(p, "luu"); await p.run(async () => { await T.until(() => T.q("#kppin"), 4000, "hộp mật mã"); T.pin(); await T.until(() => /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "đã lưu"); });
  eq([cf(s).v, cf(s).data.shop.phiGiao], [2, "35.000đ"], "bản 2"); await den(p, "#kpbot details"); await p.run(async () => { const d = document.querySelector("#kpbot details"); d.open = true; await T.sel('#kpbot [data-bz=cu][data-i="0"]'); await T.sl(200); }); eq([await o(p, "shop.phiGiao"), cf(s).v], ["30.000đ", 2], "đổ bản 1, chưa lưu");
});
tc("BZ-03", CR, "Cao", "Người khác lưu trước: báo có bản mới, chữ đang gõ còn; Xem bản mới thì thay", { ...O, given: "Hai người cùng mở bản 1", steps: "Người kia lưu bản 2; mình sửa rồi Lưu; bấm Xem bản mới, Không, rồi bấm lại, Đồng ý", expect: "Báo tên người vừa lưu, không mất chữ; hỏi trước khi thay" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p); await go(p, "shop.phiGiao", "40.000đ"); await luuApi(s, own, 1, D({ shop: { phiGiao: "50.000đ" } }));
  await bam(p, "luu"); await p.run(() => T.until(() => T.q("#kpbot [data-bz=moi]"), 6000, "nút Xem bản mới")); has(await p.run(() => T.text("#kpbot [role=alert]")), /vừa lưu bản khác/, "báo"); eq([await o(p, "shop.phiGiao"), cf(s).v], ["40.000đ", 2], "chữ còn");
  await bam(p, "moi"); await p.run(async () => { await T.until(() => T.q("#sh2 [data-n]"), 3000, "hỏi"); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); }); eq(await o(p, "shop.phiGiao"), "40.000đ", "bấm Không");
  await bam(p, "moi"); await p.run(() => T.ok2()); await p.run(() => T.sl(300)); eq(await o(p, "shop.phiGiao"), "50.000đ", "đã thay"); yes(!(await p.run(() => !!T.q("#kpbot [data-bz=moi]"))), "còn báo");
  await go(p, "shop.phiGiao", "45.000đ"); await bam(p, "luu"); await p.run(() => T.until(() => /Đã lưu bản 3/.test(T.text("#kpbot")), 6000, "lưu tiếp được"));
});
tc("BZ-04", CR, "Cao", "Bán hàng không thấy khung Bot Zalo, tìm nhanh không ra", { ...O, given: "Tài khoản bán hàng", steps: "Mở Cài đặt; gõ bot zalo ở Hỏi AI", expect: "Không có khung, không có nút; Admin thì có cả hai" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, SALES);
  const xem = async (ck) => { const p = await vao(page, ck); return p.run(async () => { await T.until(() => window.kpTn, 5000, "tìm nhanh"); __ev("openSettings()"); await T.sl(500); const a = !!T.q("#kpbotnut"); __ev("close();musOpen('chat')"); await T.sl(300); T.set("#mci", "bot zalo"); await T.sl(250); return [a, T.qa('.kptnl[data-for="mci"]:not([hidden]) .kptn b').map(T.n).includes("Bot Zalo")]; }); };
  eq(await xem(nv), [false, false], "bán hàng"); eq(await xem(own), [true, true], "Admin");
});
tc("BZ-05", CR, "Cao", "Trạng thái bot: Chưa từng kết nối, rồi Đang chạy kèm bản đang nhận và lỗi gần nhất", { ...O, given: "Bản 1, bot chưa chạy", steps: "Mở khung; bot gửi tín hiệu bản 1; lưu bản 2", expect: "Chưa từng kết nối → Đang chạy, nhận bản 1 → báo bot sẽ nhận trong khoảng một phút" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own), tt = () => p.run(() => T.text("#kpbot [data-bz-tt]")); await mo(p); has(await tt(), /Chưa từng kết nối/, "chưa chạy"); if (SHOT) { await p.run(() => { document.querySelector("#kpbot").style.display = "none"; T.q("#kpbotnut").scrollIntoView({ block: "center" }); }); await p.shot(SHOT + "/bz-05.png"); await p.run(() => { document.querySelector("#kpbot").style.display = ""; }); } await bam(p, "dong");
  eq((await tinHieu(s, { v: 1, ten: "Kamy bot", ai: "gemini", loi: "Gemini HTTP 429", tin: 7 })).status, 200, "tín hiệu"); await mo(p); const a = await tt(); for (const re of [/Đang chạy, nhận bản 1/, /Kamy bot/, /7 tin/, /Gemini HTTP 429/]) has(a, re, "đang chạy"); yes(!/một phút/.test(a), "bot đã nhận bản mới nhất");
  await go(p, "shop.phiGiao", "1"); await bam(p, "luu"); await p.run(() => T.until(() => /khoảng một phút/.test(T.text("#kpbot [data-bz-tt]")), 6000, "chờ bot nhận"));
  await p.run(async () => { await T.sel("#kpbot [data-bz=dong]"); __ev("openSettings()"); await T.until(() => /Đang chạy/.test(T.text("#kpbotnut")), 4000, "trạng thái ở Cài đặt"); });
});
tc("BZ-06", CR, "Cao", "375px: không cuộn ngang, nút cao từ 44px; đóng khi chưa lưu thì hỏi; báo ô quá dài", { ...O, given: "Bản 1", steps: "Mở ở 375px, xem cả năm thẻ; bật giờ hoạt động; gõ dài quá; đóng → Không → đóng → Đồng ý", expect: "Bố cục vừa màn; không mất chữ khi bấm Không; giá cạnh mã hàng được nhắc" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); if (p.vp) await p.vp({ width: 375, height: 740, deviceScaleFactor: 1, mobile: true }); await mo(p);
  await den(p, "#kpbot [data-o=theoGio]"); await p.run(async () => { T.set("#kpbot [data-o=theoGio]", true); await T.sl(100); T.set('#kpbot [data-o="ngoai"][value=bao]', true); await T.sl(100); });
  for (const k of THE) { await p.run((k) => T.sel(`#kpbot [data-bztab="${k}"]`), k);
    const r = await p.run(() => { const b = T.q("#kpbot .kpbox"), t = T.q("#kpbot .bzb"); return { ngang: document.documentElement.scrollWidth > innerWidth + 1 || t.scrollWidth > t.clientWidth + 1, thap: T.qa("#kpbot button,#kpbot summary,#kpbot input:not([type=checkbox]):not([type=radio]),#kpbot select,#kpbot .bzk").filter((e) => e.getBoundingClientRect().height < 43.5).map(T.n), rong: b.getBoundingClientRect().right <= innerWidth }; }); eq(r, { ngang: false, thap: [], rong: true }, "bố cục thẻ " + k); if (SHOT) await p.shot(`${SHOT}/bz-06-${k}.png`); }
  if (SHOT) { await p.vp({ width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); for (const k of THE) { await p.run((k) => T.sel(`#kpbot [data-bztab="${k}"]`), k); await p.shot(`${SHOT}/bz-06pc-${k}.png`); } }
  await go(p, "shop.phiGiao", "x".repeat(950)); has(await p.run(() => T.text("#kpbot")), /còn 50 ký tự/, "đếm"); await go(p, "shop.phiGiao", "x".repeat(1003)); has(await p.run(() => T.text("#kpbot")), /quá 3 ký tự/, "quá");
  await bam(p, "dong"); await p.run(async () => { await T.until(() => T.q("#sh2 [data-n]"), 3000, "hỏi khi đóng"); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); }); eq((await o(p, "shop.phiGiao")).length, 1003, "chữ còn");
  await p.run(() => T.set("#kpbot [data-o=theoGio]", false)); await go(p, "shop.phiGiao", "AO-01 giá 185.000đ"); await bam(p, "luu"); await p.run(() => T.until(() => /Giá mã AO-01 lấy từ mã hàng/.test(T.text("#kpbot")), 6000, "nhắc giá")); eq(cf(s).v, 2, "vẫn lưu");
  await go(p, "shop.phiGiao", "abc"); await bam(p, "dong"); await p.run(() => T.ok2()); yes(!(await p.run(() => !!T.q("#kpbot"))), "đã đóng"); eq(cf(s).v, 2, "không lưu");
});
tc("BZ-07", CR, "Cao", "Người khác lưu trước: Lưu bản của tôi thì giữ chữ mình gõ, bản kia vào Bản trước", { ...O, given: "Hai người cùng mở bản 1, người kia lưu bản 2", steps: "Lưu → Lưu bản của tôi → Đồng ý", expect: "Lên bản 3 theo chữ mình gõ; bản 2 của người kia còn trong Bản trước" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p); await go(p, "shop.phiGiao", "40.000đ"); await luuApi(s, own, 1, D({ shop: { phiGiao: "50.000đ" } }));
  await bam(p, "luu"); await bam(p, "de"); await p.run(() => T.ok2()); await p.run(() => T.until(() => /Đã lưu bản 3/.test(T.text("#kpbot")), 6000, "đã lưu")); eq([cf(s).v, cf(s).data.shop.phiGiao, cf(s).cu[0].v, cf(s).cu[0].data.shop.phiGiao], [3, "40.000đ", 2, "50.000đ"], "dữ liệu");
});
tc("BZ-08", CR, "Cao", "Nút Quay lại của điện thoại, tải lại trang khi chưa lưu: hỏi trước, không mất chữ", { ...O, given: "Bản 1", steps: "Gõ phí giao → Quay lại → Không → Quay lại → Đồng ý; mở lại, đóng bằng nút", expect: "Khung còn khi bấm Không; chỉ đóng khung bot, Cài đặt vẫn mở; tải lại trang thì trình duyệt hỏi" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p); const tai = () => p.run(() => { const e = new Event("beforeunload", { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; }), lui = () => p.run(async () => { history.back(); await T.sl(400); });
  const con = () => p.run(() => [!!T.q("#kpbot"), T.q("#ov.on") ? !!T.q("#setw") : false]);
  eq(await tai(), false, "chưa sửa thì không hỏi"); await go(p, "shop.phiGiao", "40.000đ"); eq(await tai(), true, "đang sửa thì hỏi");
  await lui(); await p.run(async () => { await T.until(() => T.q("#sh2 [data-n]"), 3000, "hỏi khi quay lại"); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); }); eq([await o(p, "shop.phiGiao"), await con()], ["40.000đ", [true, true]], "bấm Không");
  await lui(); await p.run(() => T.ok2()); await p.run(() => T.sl(400)); eq(await con(), [false, true], "đóng khung, còn Cài đặt"); await p.run(() => T.sel("#kpbotnut [data-kpbot]")); await p.run(() => T.until(() => T.q("#kpbot"), 4000, "mở lại")); await lui(); eq(await con(), [false, true], "chưa sửa thì đóng luôn");
  await p.run(() => T.sel("#kpbotnut [data-kpbot]")); await p.run(() => T.until(() => T.q("#kpbot"), 4000, "mở lần ba")); await bam(p, "dong"); await p.run(() => T.sl(400)); eq([await con(), await p.run(() => !!history.state?.kpbot)], [[false, true], false], "đóng bằng nút không để lại mốc quay lại"); eq(cf(s).v, 1, "không lưu gì");
});
tc("BZ-09", "CR-096", "Cao", "Bảng số đo theo size: có sẵn S, M, L, hiện luôn cả vòng; thêm size, lưu, mở lại còn đủ", { ...O, given: "Chưa có cấu hình", steps: "Mở khung → gõ vòng mông S 45, thêm size XL bụng 37-38, thêm một dòng trống → Lưu; mở lại; xóa hết → Lưu", expect: "Cả vòng tự nhân đôi; dòng trống bị bỏ; xóa hết thì lưu bảng rỗng" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await vao(page, own); await mo(p); const cv = (i) => p.run((i) => T.text(`#kpbot [data-cv="${i}"]`), i);
  eq([await o(p, "sd.0.size"), await o(p, "sd.0.bung"), await o(p, "sd.2.bung")], ["S", "31-32", "35-36"], "có sẵn"); has(await cv(0), /62-64/, "cả vòng bụng");
  await go(p, "sd.0.mong", "45"); has(await cv(0), /90/, "cả vòng mông"); await bam(p, "sdthem"); await go(p, "sd.3.size", "XL"); await go(p, "sd.3.bung", "37 - 38 cm"); has(await cv(3), /74-76/, "cả vòng dòng mới"); await bam(p, "sdthem");
  if (SHOT) { const chup = async (ten) => { await p.run(() => T.q('#kpbot [data-o="sd.0.size"]').scrollIntoView({ block: "center" })); await p.shot(`${SHOT}/${ten}.png`); }; await p.vp({ width: 375, height: 740, deviceScaleFactor: 1, mobile: true }); await chup("bz-09a"); await p.vp({ width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await chup("bz-09pc"); }
  await bam(p, "luu"); await p.run(() => T.until(() => /Đã lưu bản 1/.test(T.text("#kpbot")), 5000, "đã lưu"));
  eq(cf(s).data.soDo, [{ size: "S", bung: "31-32", mong: "45" }, { size: "M", bung: "33-34", mong: "" }, { size: "L", bung: "35-36", mong: "" }, { size: "XL", bung: "37-38", mong: "" }], "đã lưu");
  await bam(p, "dong"); await mo(p); await den(p, "#kpbot [data-sd]"); eq([await o(p, "sd.0.mong"), await o(p, "sd.3.bung"), await p.run(() => T.qa('#kpbot [data-o^="sd."][data-o$=".size"]').length)], ["45", "37-38", 4], "mở lại");
  for (let i = 0; i < 4; i++) await bam(p, "sdxoa"); await bam(p, "luu"); await p.run(async () => { await T.sl(300); if (T.q("#kppin")) T.pin(); await T.until(() => /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "lưu bảng rỗng"); }); eq(cf(s).data.soDo, [], "xóa hết");
});
tc("BZ-10", "CR-096", "Cao", "Số đo ghi nhầm cả vòng thì hỏi lại; ghi sai thì báo đúng size; dùng lại bản chưa có bảng thì giữ bảng đang hiện", { ...O, given: "Bản 1 lưu từ trước khi có bảng số đo", steps: "Gõ vòng bụng S 64 → Lưu → Không; gõ 32-31 → Lưu; gõ 30-31 → Lưu; bấm Dùng lại ở bản 1", expect: "Hỏi có phải số cả vòng không, bấm Không thì chưa lưu; báo lỗi ở Size S; bảng vẫn 30-31" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p); eq(await o(p, "sd.0.bung"), "31-32", "chưa có bảng thì hiện mặc định");
  await go(p, "sd.0.bung", "64"); await bam(p, "luu"); await p.run(async () => { await T.until(() => T.q("#sh2 [data-n]"), 3000, "hỏi lại"); if (!/cả vòng/.test(T.text("#sh2"))) throw new Error("câu hỏi: " + T.text("#sh2")); document.querySelector("#sh2 [data-n]").click(); await T.sl(300); });
  eq([await o(p, "sd.0.bung"), cf(s).v, await p.run(() => T.q("#kpbot [data-bz=luu]").disabled)], ["64", 1, false], "bấm Không");
  const luuPin = (re) => p.run(async (re) => { await T.sel("#kpbot [data-bz=luu]"); await T.until(() => T.q("#kppin") || new RegExp(re).test(T.text("#kpbot .bzf")), 5000, re); if (T.q("#kppin")) T.pin(); await T.until(() => new RegExp(re).test(T.text("#kpbot .bzf")), 5000, re); }, re);
  await go(p, "sd.0.bung", "32-31"); await luuPin("Size S: vòng bụng"); eq(cf(s).v, 1, "chưa lưu"); await go(p, "sd.0.bung", "30-31"); await luuPin("Đã lưu bản 2"); eq(cf(s).data.soDo[0].bung, "30-31", "đã lưu");
  await den(p, "#kpbot details"); await p.run(async () => { document.querySelector("#kpbot details").open = true; await T.sel('#kpbot [data-bz=cu][data-i="0"]'); await T.sl(200); }); eq(await o(p, "sd.0.bung"), "30-31", "bảng giữ nguyên");
});
tc("BZ-11", "CR-094", "Cao", "Câu bot chưa trả lời được: điền câu trả lời rồi Lưu thì thành hỏi đáp và rời danh sách; Bỏ qua thì mất", { ...O, given: "Bản 1; khách hỏi ship Lào 2 lần, hỏi giặt máy 1 lần, bot đều không biết", steps: "Mở Cài đặt; mở khung bot; Trả lời câu ship Lào, điền, Lưu; Bỏ qua câu giặt máy; mở lại", expect: "Khung Cài đặt ghi 2 câu; câu hỏi nhiều đứng trước; lưu xong còn 1 câu, có trong Hỏi đáp; bỏ qua xong hết câu" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D());
  const hoi = (h, ly) => fetch(s.base + "/api/bot/cauhoi", { method: "POST", headers: { Authorization: "Bearer " + KHOA, "Content-Type": "application/json" }, body: JSON.stringify({ h, ly }) });
  for (const [h, ly] of [["Có ship Lào không?", "Khách hỏi ship Lào"], ["Giặt máy được không?", ""], ["có ship lào không ạ", ""]]) eq((await hoi(h, ly)).status, 200, "bot gửi");
  const p = await vao(page, own), cq = () => p.run(() => T.qa("#kpbot .bzcq span").map((e) => e.firstChild.textContent));
  await p.run(async () => { __ev("openSettings()"); await T.until(() => /2 câu bot chưa trả lời được/.test(T.text("#kpbotnut")), 4000, "số câu ở Cài đặt"); }); await mo(p); has(await p.run(() => T.text('#kpbot [data-bztab="hoi"]')), /2/, "số câu trên thẻ"); await den(p, "#kpbot [data-cq]");
  eq(await cq(), ["có ship lào không ạ", "Giặt máy được không?"], "thứ tự"); has(await p.run(() => T.text("#kpbot [data-cq]")), /2 lần.*Bot ghi: Khách hỏi ship Lào/s, "số lần, bot ghi");
  if (SHOT) { const chup = async (ten, vp) => { await p.vp(vp); await den(p, "#kpbot [data-cq]"); await p.run(() => T.q("#kpbot [data-cq]").scrollIntoView({ block: "start" })); await p.shot(`${SHOT}/${ten}.png`); }; await chup("bz-11pc", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await chup("bz-11", { width: 375, height: 740, deviceScaleFactor: 1, mobile: true }); yes(await p.run(() => { const b = T.q("#kpbot .bzb"); return b.scrollWidth <= b.clientWidth; }), "cuộn ngang"); }
  await p.run(async () => { T.qa("#kpbot [data-bz=cqtl]")[0].click(); await T.sl(200); }); eq([await o(p, "hd.1.h"), await cq()], ["có ship lào không ạ", ["Giặt máy được không?"]], "đưa xuống Hỏi đáp");
  yes(await p.run(() => document.activeElement?.dataset.o === "hd.1.d"), "con trỏ ở ô câu trả lời"); eq(Object.keys(s.all("botq")).length, 2, "chưa lưu thì chưa mất");
  await go(p, "hd.1.h", "Có gửi hàng sang Lào không?"); await go(p, "hd.1.d", "Dạ có ạ"); await p.run(async () => { await T.sel("#kpbot [data-bz=luu]"); await T.until(() => T.q("#kppin") || /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "lưu"); if (T.q("#kppin")) T.pin(); await T.until(() => /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "đã lưu"); });
  eq([cf(s).data.hoiDap[1], Object.values(s.all("botq")).map((x) => x.h), await cq()], [{ h: "Có gửi hàng sang Lào không?", d: "Dạ có ạ", on: true }, ["Giặt máy được không?"], ["Giặt máy được không?"]], "sau khi lưu");
  await p.run(async () => { T.qa("#kpbot [data-bz=cqbo]")[0].click(); await T.ok2(); await T.until(() => !T.q("#kpbot .bzcq"), 4000, "đã bỏ"); }); eq(Object.keys(s.all("botq") || {}).length, 0, "đã xóa");
  await bam(p, "dong"); yes(!(await p.run(() => !!T.q("#kpbot"))), "đóng không hỏi vì đã lưu hết");
});
tc("BZ-13", "CR-094", "Cao", "Câu đã có trong Hỏi đáp thì không thêm câu trùng: câu đã trả lời tự rời danh sách, câu đang tắt thì bấm Trả lời mở lại đúng câu cũ", { ...O, given: "Bản 1 có hỏi đáp 0302 dài bao nhiêu đang tắt; khách hỏi lại câu đó", steps: "Mở khung; bấm Trả lời; Lưu; khách hỏi lại câu đó lần nữa; mở lại", expect: "Không sinh câu hỏi 2; câu cũ được bật, con trỏ ở ô trả lời, có dòng báo; lưu xong câu đó không hiện trong danh sách nữa" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D({ hoiDap: [{ h: "0302 dài bao nhiêu?", d: "1m2 ạ", on: false }] }));
  const hoi = () => fetch(s.base + "/api/bot/cauhoi", { method: "POST", headers: { Authorization: "Bearer " + KHOA, "Content-Type": "application/json" }, body: JSON.stringify({ h: "0302 dài bao nhiêu", ly: "" }) });
  eq((await hoi()).status, 200, "bot gửi"); const p = await vao(page, own), so = () => p.run(() => [T.qa('#kpbot [data-o^="hd."][data-o$=".h"]').length, T.qa("#kpbot .bzcq").length]);
  await mo(p); await den(p, "#kpbot [data-cq]"); eq(await so(), [1, 1], "lúc mở");
  await p.run(async () => { T.q("#kpbot [data-bz=cqtl]").click(); await T.sl(200); }); eq(await so(), [1, 0], "không thêm câu trùng");
  yes(await p.run(() => T.q('#kpbot [data-o="hd.0.on"]').checked && document.activeElement?.dataset.o === "hd.0.d"), "bật câu cũ, con trỏ ở ô trả lời"); has(await p.run(() => T.text("#kpbot .bzbao")), /đã có ở Câu hỏi 1/, "dòng báo");
  await p.run(async () => { await T.sel("#kpbot [data-bz=luu]"); await T.until(() => T.q("#kppin") || /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "lưu"); if (T.q("#kppin")) T.pin(); await T.until(() => /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "đã lưu"); });
  await hoi(); await bam(p, "dong"); await mo(p); await den(p, "#kpbot [data-cq]"); eq(await so(), [1, 0], "hỏi lại thì không hiện nữa");
});
tc("BZ-12", "CR-095", "Cao", "Màn chia năm thẻ: chuyển thẻ không mất chữ, một nút Lưu cho cả năm; ô sai ở thẻ khác thì tự mở thẻ đó", { ...O, given: "Bản 1", steps: "Mở khung; gõ phí giao ở thẻ Shop, sang Cách nói gõ xưng hô quá dài, về Chung → Lưu; sửa lại → Lưu; phím mũi tên trên hàng thẻ", expect: "Mỗi lúc chỉ hiện một thẻ; ghi Có thay đổi chưa lưu; Lưu báo lỗi thì mở thẻ Cách nói, con trỏ ở ô sai; lưu đủ cả hai thẻ" }, async ({ s, page }) => {
  const { own } = await shop(s); await luuApi(s, own, 0, D()); const p = await vao(page, own); await mo(p);
  const hien = () => p.run(() => [T.qa("#kpbot [data-bzp]").map((e) => e.dataset.bzp).join(), T.qa("#kpbot [data-bztab][aria-selected=true]").map((e) => e.dataset.bztab).join()]), the = (k) => p.run((k) => T.sel(`#kpbot [data-bztab="${k}"]`), k), chan = () => p.run(() => T.text("#kpbot .bzf"));
  eq(await hien(), ["chung", "chung"], "mở ra ở thẻ Chung"); yes(!/chưa lưu/.test(await chan()), "chưa sửa gì"); for (const k of THE) { await the(k); eq(await hien(), [k, k], "thẻ " + k); }
  await the("shop"); await go(p, "shop.phiGiao", "45.000đ"); has(await chan(), /Có thay đổi chưa lưu/, "nhắc chưa lưu"); await the("noi"); await go(p, "noi.xung", "x".repeat(51)); await the("chung");
  await p.run(async () => { await T.sel("#kpbot [data-bz=luu]"); await T.until(() => /Cách xưng hô tối đa 50/.test(T.text("#kpbot .bzf")), 5000, "báo lỗi"); await T.sl(150); }); eq([await hien(), await p.run(() => document.activeElement?.dataset.o)], [["noi", "noi"], "noi.xung"], "mở thẻ có ô sai");
  await go(p, "noi.xung", "em"); await the("chung"); await p.run(async () => { await T.sel("#kpbot [data-bz=luu]"); await T.until(() => T.q("#kppin") || /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "lưu"); if (T.q("#kppin")) T.pin(); await T.until(() => /Đã lưu bản 2/.test(T.text("#kpbot")), 5000, "đã lưu"); });
  eq([cf(s).data.shop.phiGiao, cf(s).data.noi.xung, (await hien())[0]], ["45.000đ", "em", "chung"], "lưu đủ, thẻ giữ nguyên"); yes(!/Có thay đổi chưa lưu/.test(await chan()), "hết nhắc");
  await p.run(async () => { const b = T.q('#kpbot [data-bztab="chung"]'); b.focus(); b.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await T.sl(100); }); eq([(await hien())[0], await p.run(() => document.activeElement?.dataset.bztab)], ["hoi", "hoi"], "phím mũi tên");
});

/* ---------- bot chạy trong app (CR-120): Zalo giả ở 127.0.0.1, mỗi ca một token ---------- */
const ZL = {}, may = http.createServer(async (req, res) => {
  let s = ""; for await (const c of req) s += c; const [, tk, m] = /^\/bot([^/]+)\/(\w+)/.exec(req.url) || [], z = (ZL[tk] ||= { url: "" }), tra = (x) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
  if (m === "setWebhook") z.url = JSON.parse(s).url; if (m === "deleteWebhook") z.url = "";
  if (m === "getWebhookInfo") return tra(z.url ? { ok: true, result: { url: z.url } } : { ok: false, error_code: 404 });
  tra({ ok: true, result: m === "getMe" ? { account_name: "bot.Gia" } : {} });
});
await new Promise((r) => may.listen(0, "127.0.0.1", r)); may.unref();
const Zo = (tk, o = {}) => ({ ...O, env: { ...O.env, ZALO_API_URL: `http://127.0.0.1:${may.address().port}`, ZALO_BOT_TOKEN: tk, GEMINI_API_KEY: "KEY-GIA", STAFF_CHAT_ID: "nv1", ...o } });
const chu = (p, sel) => p.run((s) => T.text("#kpbot " + s), sel), cho = (p, sel, re) => p.run((s, re) => T.until(() => new RegExp(re).test(T.text("#kpbot " + s)), 6000, re), sel, re);
for (const vp of ["phone", "pc"]) tc("BZ-14" + (vp === "pc" ? "b" : "a"), "CR-120", "Cao", `Nối, ngắt Zalo ngay trong app (${vp === "pc" ? "máy tính" : "điện thoại"})`, { ...Zo("T14" + vp), vp, given: "Đã khai khóa, chưa nối", steps: "Cài đặt bot → Nối Zalo → đồng ý; Ngắt Zalo; cho Zalo nối trang khác → bấm Nối Zalo, Không, rồi đồng ý; Chủ shop mở", expect: "Chưa nối → Đang chạy trong app; nối trang khác thì báo và hỏi trước khi giành; Chủ shop chỉ xem; chữ đang gõ còn nguyên" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, { a_staff: true }), z = (ZL["T14" + vp] ||= { url: "" }), p = await vao(page, own); await mo(p); await cho(p, "[data-bz-tt]", "Chưa nối Zalo"); await go(p, "shop.phiGiao", "45.000đ");
  await bam(p, "noi"); await p.run(() => T.ok2()); await cho(p, "[data-bz-tt]", "Đang chạy trong app"); eq(z.url, s.base + "/api/bot/zalo", "địa chỉ gửi Zalo"); has(await chu(p, "[data-bz-tt]"), /bot\.Gia/, "tên bot"); eq(await o(p, "shop.phiGiao"), "45.000đ", "chữ đang gõ"); if (SHOT) await p.shot(`${SHOT}/bz-14-${vp}.png`);
  await bam(p, "ngat"); await p.run(() => T.ok2()); await cho(p, "[data-bz-tt]", "Chưa nối Zalo"); eq(z.url, "", "đã ngắt");
  z.url = "https://khac.test/api/bot/zalo"; await s.restart(); const q = await vao(page, own); await mo(q); await cho(q, "[data-bz-tt]", "Bot đang nối với trang khác"); await tinHieu(s, { v: 1, ten: "bot.Cu", ai: "gemini", tin: 1 }); await bam(q, "dong"); await mo(q); await cho(q, "[data-bz-tt]", "Bot đang nối với trang khác"); await q.run(() => T.sl(800)); has(await chu(q, "[data-bz-tt]"), /trang khác/, "bot Python còn báo về thì vẫn nói đúng"); yes(!(await q.run(() => document.body.innerHTML.includes("khac.test"))), "lộ địa chỉ");
  await bam(q, "noi"); has(await q.run(() => T.text("#sh2")), /trang khác/, "câu hỏi"); await q.run(async () => { document.querySelector("#sh2 [data-n]").click(); await T.sl(300); }); eq(z.url, "https://khac.test/api/bot/zalo", "bấm Không"); await bam(q, "noi"); await q.run(() => T.ok2()); await cho(q, "[data-bz-tt]", "Đang chạy trong app");
  const c = await vao(page, nv); await mo(c); await cho(c, "[data-bz-tt]", "Đang chạy trong app"); yes(!(await c.run(() => !!T.q("#kpbot [data-bz=noi],#kpbot [data-bz=ngat]"))), "Chủ shop thấy nút nối");
});
const KH = { k1: { chat: "chat-an", ten: "Lan <b>đậm</b>", sdt: "0912345678", nhuCau: "Mua 2 cái 7732", at: Date.now() - 60e3 }, k2: { chat: "chat-an2", ten: "", sdt: "0987654321", nhuCau: "", at: Date.now() } };
for (const vp of ["phone", "pc"]) tc("BZ-15" + (vp === "pc" ? "b" : "a"), "CR-120", "Cao", `Khách để lại số cho bot: xem, gọi, xuất Excel, xóa (${vp === "pc" ? "máy tính" : "điện thoại"})`, { ...Zo("T15" + vp), vp, files: () => ({ botkh: KH }), given: "Hai khách đã nhắn số cho bot", steps: "Cài đặt bot → thẻ Câu hỏi → Excel; Xóa khách đầu: Không, rồi Xóa", expect: "Khách mới ở trên, số bấm gọi được, tên có ký tự lạ hiện nguyên; file Excel giữ số 0 ở đầu; xóa phải hỏi" }, async ({ s, page }) => {
  const { nv } = await shop(s, { a_staff: true, x_pdf: true }), p = await vao(page, nv); await mo(p); await den(p, "#kpbot [data-kh]"); await cho(p, "[data-kh]", "0912345678"); if (SHOT) await p.shot(`${SHOT}/bz-15-${vp}.png`);
  const r = await p.run(() => ({ t: T.text("#kpbot [data-kh]"), tel: T.qa("#kpbot [data-kh] a").map((a) => a.getAttribute("href")), b: !!document.querySelector("#kpbot [data-kh] span b"), ngang: document.querySelector("#kpbot .bzb").scrollWidth - document.querySelector("#kpbot .bzb").clientWidth }));
  eq([r.tel, r.b, r.ngang], [["tel:0987654321", "tel:0912345678"], false, 0], "số, tên, tràn ngang"); has(r.t, /Lan <b>đậm<\/b>/, "tên"); has(r.t, /Mua 2 cái 7732/, "nhu cầu"); yes(!/chat-an/.test(r.t), "lộ mã chat");
  await bam(p, "khxl"); const x = await p.run(async () => { await T.until(() => window.kpBot.cuoi, 4000, "Excel"); return window.kpBot.cuoi.sheets[0].rows; }); eq(x.map((c) => c[1]), ["Số điện thoại", "0987654321", "0912345678"], "Excel");
  await bam(p, "khxoa"); await p.run(async () => { document.querySelector("#sh2 [data-n]").click(); await T.sl(200); }); eq(Object.keys(s.all("botkh")).length, 2, "bấm Không"); await bam(p, "khxoa"); await p.run(() => T.ok2()); await p.run(() => T.until(() => T.qa("#kpbot [data-kh] a").length === 1, 4000, "còn một")); eq(Object.keys(s.all("botkh")), ["k1"], "đã xóa");
});
tc("BZ-16", "CR-120", "Trung bình", "Máy chủ thiếu khóa: nói rõ tên biến còn thiếu", { ...Zo(""), given: "Chưa khai ZALO_BOT_TOKEN", steps: "Admin mở Cài đặt bot", expect: "Ghi tên biến thiếu, không có nút Nối, không hiện giá trị biến nào" }, async ({ s, page }) => {
  const { own } = await shop(s), p = await vao(page, own); await mo(p); await cho(p, "[data-bz-zl]", "ZALO_BOT_TOKEN"); const t = await chu(p, ".bzb"); yes(!/GEMINI_API_KEY|KEY-GIA/.test(t), "hiện thứ không thiếu"); yes(!(await p.run(() => !!T.q("#kpbot [data-bz=noi]"))), "có nút nối");
});
